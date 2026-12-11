import { describe, expect, it } from 'vitest';
import { DEFAULT_SOUND_SETTINGS, normalizeSoundSettings } from './sound';

describe('音の設定', () => {
  it('以前の保存データ（全体の音量だけ）も読めて、BGM・効果音は既定値になる', () => {
    expect(normalizeSoundSettings({ muted: true, volume: 0.3 })).toEqual({ muted: true, volume: 0.3, bgm: 1, se: 1 });
  });

  it('範囲外の値は 0〜1 に収め、なければ既定値', () => {
    expect(normalizeSoundSettings({ volume: 2, bgm: -1, se: 0.4 })).toEqual({ muted: false, volume: 1, bgm: 0, se: 0.4 });
    expect(normalizeSoundSettings(null)).toEqual(DEFAULT_SOUND_SETTINGS);
  });
});
