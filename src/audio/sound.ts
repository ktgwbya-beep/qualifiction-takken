import { SOUND_KEY } from '../config';
import type { BgmMood } from '../game/types';

/**
 * 外部音源ファイルなしで WebAudio API により BGM / SE を生成するエンジン。
 * ブラウザの自動再生制限のため、ensure() はユーザー操作後に呼ぶこと。
 */

export type SeName = 'advance' | 'select' | 'evidence' | 'correct' | 'wrong' | 'clear';

export interface SoundSettings {
  muted: boolean;
  volume: number; // 全体の音量 0..1
  bgm: number; // BGM の音量 0..1（全体の音量にかける）
  se: number; // 効果音の音量 0..1（全体の音量にかける）
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = { muted: false, volume: 0.7, bgm: 1, se: 1 };

const clamp01 = (v: unknown, fallback: number) => (typeof v === 'number' && !Number.isNaN(v) ? Math.min(1, Math.max(0, v)) : fallback);

/** 保存されていた設定を読みなおす。足りない項目・おかしな値は既定値にする（以前の保存データもそのまま読める） */
export function normalizeSoundSettings(parsed: Partial<SoundSettings> | null): SoundSettings {
  const d = DEFAULT_SOUND_SETTINGS;
  if (!parsed) return { ...d };
  return {
    muted: Boolean(parsed.muted),
    volume: clamp01(parsed.volume, d.volume),
    bgm: clamp01(parsed.bgm, d.bgm),
    se: clamp01(parsed.se, d.se),
  };
}

export function loadSoundSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    return normalizeSoundSettings(raw ? (JSON.parse(raw) as Partial<SoundSettings>) : null);
  } catch {
    return { ...DEFAULT_SOUND_SETTINGS };
  }
}

interface MoodSpec {
  /** 1拍の長さ（秒） */
  beat: number;
  /** コード進行（各コードは周波数配列） */
  chords: number[][];
  /** メロディ用スケール（周波数） */
  melody: number[];
  wave: OscillatorType;
  /** メロディを鳴らす確率 */
  density: number;
  bass: boolean;
}

// 音名→周波数の目安: C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.0,
// A4=440.0, B4=493.88, C5=523.25, E5=659.25, G5=783.99, A3=220.0, F3=174.61,
// G3=196.0, C3=130.81, D3=146.83, E3=164.81
const MOODS: Record<BgmMood, MoodSpec> = {
  // 事務所: 明るい（C - Am - F - G）
  bright: {
    beat: 0.42,
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33],
    wave: 'triangle',
    density: 0.55,
    bass: true,
  },
  // 調査: 静か（Am - F - C - G、ゆっくり）
  quiet: {
    beat: 0.72,
    chords: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
    ],
    melody: [440.0, 523.25, 659.25, 523.25],
    wave: 'sine',
    density: 0.3,
    bass: false,
  },
  // 解決: 緊張感（Am - Am - F - E、低音パルス）
  tense: {
    beat: 0.38,
    chords: [
      [220.0, 261.63, 329.63],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [164.81, 207.65, 246.94],
    ],
    melody: [440.0, 415.3, 440.0, 523.25],
    wave: 'triangle',
    density: 0.35,
    bass: true,
  },
  // 結末: 温かい（F - C - Dm - C、ゆったり）
  warm: {
    beat: 0.62,
    chords: [
      [174.61, 220.0, 261.63],
      [261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
    ],
    melody: [523.25, 659.25, 587.33, 523.25, 440.0],
    wave: 'sine',
    density: 0.45,
    bass: false,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private seGain: GainNode | null = null;
  private timer: number | null = null;
  private mood: BgmMood | null = null;
  private step = 0;
  private nextTime = 0;
  settings: SoundSettings = loadSoundSettings();

  /** ユーザー操作後に呼ぶ。AudioContext を生成/再開する */
  ensure() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.5;
      this.bgmGain.connect(this.master);
      this.seGain = this.ctx.createGain();
      this.seGain.connect(this.master);
      this.applySettings();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setSettings(next: SoundSettings) {
    this.settings = next;
    try {
      localStorage.setItem(SOUND_KEY, JSON.stringify(next));
    } catch {
      // 保存できなくても再生は続ける
    }
    this.applySettings();
  }

  private applySettings() {
    if (!this.ctx || !this.master) return;
    const target = this.settings.muted ? 0 : this.settings.volume;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    // BGM はもともと半分の大きさで鳴らしている
    this.bgmGain?.gain.setTargetAtTime(0.5 * this.settings.bgm, this.ctx.currentTime, 0.05);
    this.seGain?.gain.setTargetAtTime(this.settings.se, this.ctx.currentTime, 0.05);
  }

  /** BGMムードを切り替える（同じムードなら何もしない） */
  setBgm(mood: BgmMood) {
    if (this.mood === mood && this.timer !== null) return;
    this.mood = mood;
    this.step = 0;
    if (!this.ctx) return; // ensure() 後に startBgmIfNeeded で開始
    this.startScheduler();
  }

  /** ensure() の後に、保留中のムードでBGMを開始する */
  startBgmIfNeeded() {
    if (this.ctx && this.mood && this.timer === null) this.startScheduler();
  }

  private startScheduler() {
    if (!this.ctx) return;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.nextTime = this.ctx.currentTime + 0.06;
    this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  private schedule() {
    if (!this.ctx || !this.mood) return;
    const spec = MOODS[this.mood];
    while (this.nextTime < this.ctx.currentTime + 0.28) {
      this.playStep(spec, this.step, this.nextTime);
      this.nextTime += spec.beat;
      this.step += 1;
    }
  }

  private tone(
    freq: number,
    start: number,
    duration: number,
    peak: number,
    wave: OscillatorType,
    destination: GainNode,
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  private playStep(spec: MoodSpec, step: number, time: number) {
    if (!this.bgmGain) return;
    const beatsPerChord = 4;
    const chord = spec.chords[Math.floor(step / beatsPerChord) % spec.chords.length];
    const beatInChord = step % beatsPerChord;
    // コードの頭でパッド
    if (beatInChord === 0) {
      for (const freq of chord) {
        this.tone(freq, time, spec.beat * beatsPerChord, 0.055, spec.wave, this.bgmGain);
      }
      if (spec.bass) {
        this.tone(chord[0] / 2, time, spec.beat * 2, 0.09, 'sine', this.bgmGain);
      }
    }
    // アルペジオ／メロディ
    if (Math.random() < spec.density) {
      const note = spec.melody[step % spec.melody.length];
      this.tone(note, time, spec.beat * 1.6, 0.07, spec.wave, this.bgmGain);
    }
  }

  playSe(name: SeName) {
    if (!this.ctx || !this.seGain) return;
    const t = this.ctx.currentTime + 0.01;
    const out = this.seGain;
    switch (name) {
      case 'advance':
        this.tone(880, t, 0.09, 0.06, 'sine', out);
        break;
      case 'select':
        this.tone(660, t, 0.1, 0.08, 'triangle', out);
        this.tone(990, t + 0.06, 0.12, 0.06, 'triangle', out);
        break;
      case 'evidence':
        [783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.tone(f, t + i * 0.09, 0.28, 0.09, 'sine', out),
        );
        break;
      case 'correct':
        [659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, t + i * 0.1, 0.34, 0.1, 'triangle', out),
        );
        break;
      case 'wrong':
        this.tone(220, t, 0.28, 0.09, 'triangle', out);
        this.tone(185, t + 0.14, 0.34, 0.09, 'triangle', out);
        break;
      case 'clear':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.tone(f, t + i * 0.13, 0.5, 0.1, 'triangle', out),
        );
        break;
    }
  }
}

export const sound = new SoundEngine();
