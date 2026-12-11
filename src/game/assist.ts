// 遊びやすさの機能（会話ログ・あらすじ・章の進み具合・用語手帳）の計算。
// 画面には関係しない。新しい台詞は作らず、章データと保存データから組み立てる。
import { isMastered } from './engine';
import type { Chapter, DialogueLine, Evidence, Phase, SaveData, Term } from './types';

/**
 * ここまで読んだ会話。終わった会話ステップの全行と、今の会話ステップの lineIndex 行目までを古い順に返す。
 * lineIndex に -1 を渡すと、今のステップの行は入れない（途中から再開した直後など）。
 */
export function readLog(chapter: Chapter, stepIndex: number, lineIndex: number): DialogueLine[] {
  const log: DialogueLine[] = [];
  chapter.steps.forEach((step, i) => {
    if (step.type !== 'dialogue' || i > stepIndex) return;
    if (i < stepIndex) log.push(...step.lines);
    else if (lineIndex >= 0) log.push(...step.lines.slice(0, lineIndex + 1));
  });
  return log;
}

/** あらすじに出す「直前の会話」の行数 */
export const RECAP_LINES = 3;

export interface Recap {
  phase: Phase;
  evidence: Evidence[];
  lastLines: DialogueLine[];
}

/** 途中から再開したときの「これまでのあらすじ」。始めていない章・クリアした章は null */
export function recapOf(chapter: Chapter, save: SaveData, chapterEvidence: Evidence[]): Recap | null {
  const step = chapter.steps[save.stepIndex];
  if (!step || save.stepIndex === 0 || save.cleared) return null;
  return {
    phase: step.phase,
    evidence: chapterEvidence.filter((e) => save.evidenceIds.includes(e.id)),
    lastLines: readLog(chapter, save.stepIndex, -1).slice(-RECAP_LINES),
  };
}

export type ChapterStatus = 'new' | 'playing' | 'cleared' | 'mastered';

export const CHAPTER_STATUS_LABEL: Record<ChapterStatus, string> = {
  new: '未着手',
  playing: '途中',
  cleared: 'クリア',
  mastered: '習得',
};

/** 章の進み具合。習得＝クリアして、確認問題が基準以上 */
export function chapterStatus(save: SaveData): ChapterStatus {
  if (save.cleared) return isMastered(save) ? 'mastered' : 'cleared';
  return save.stepIndex > 0 ? 'playing' : 'new';
}

export interface GlossaryChapter {
  number: number;
  title: string;
  // クリアした章だけ用語が載る（出会った用語を自動で登録する）
  unlocked: boolean;
  terms: Term[];
}

/** 用語手帳。全章を章の順に並べ、クリアした章だけ用語を載せる */
export function buildGlossary(chapters: Chapter[], saveOf: (id: string) => SaveData): GlossaryChapter[] {
  return [...chapters]
    .sort((a, b) => a.number - b.number)
    .filter((c) => (c.terms?.length ?? 0) > 0)
    .map((c) => {
      const unlocked = saveOf(c.id).cleared;
      return { number: c.number, title: c.title, unlocked, terms: unlocked ? c.terms! : [] };
    });
}

// ---- 文字サイズ ----
export type TextSize = 'small' | 'medium' | 'large';
export const TEXT_SIZES: TextSize[] = ['small', 'medium', 'large'];
export const TEXT_SIZE_LABEL: Record<TextSize, string> = { small: '小', medium: '中', large: '大' };
export const TEXT_SCALE: Record<TextSize, number> = { small: 0.9, medium: 1, large: 1.15 };
export const TEXT_SIZE_KEY = 'qualifiction-takken-text-size';

export function parseTextSize(raw: string | null): TextSize {
  return TEXT_SIZES.includes(raw as TextSize) ? (raw as TextSize) : 'medium';
}

// ---- 既読（会話ステップを最後まで読んだか）。既読スキップに使う ----
/** 章ID → 最後まで読んだ会話ステップID。「最初からやり直す」でも消さない（読んだことは変わらないため） */
export type ReadMap = Record<string, string[]>;
export const READ_KEY = 'qualifiction-takken-read';

export function markRead(read: ReadMap, chapterId: string, stepId: string): ReadMap {
  const list = read[chapterId] ?? [];
  if (list.includes(stepId)) return read;
  return { ...read, [chapterId]: [...list, stepId] };
}

export function isRead(read: ReadMap, chapterId: string, stepId: string): boolean {
  return (read[chapterId] ?? []).includes(stepId);
}

export function parseReadMap(raw: string | null): ReadMap {
  try {
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: ReadMap = {};
    for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
      if (Array.isArray(list)) out[k] = list.filter((x): x is string => typeof x === 'string');
    }
    return out;
  } catch {
    return {};
  }
}

// ---- オート送り ----
export const AUTO_KEY = 'qualifiction-takken-auto';
/** 全文が出てから次の行へ進むまでの時間。長い台詞ほど長く待つ（提案値） */
export function autoDelayMs(text: string): number {
  return Math.min(6000, 1200 + text.length * 45);
}

// ---- 調べていない場所がほのかに光る弱いヒント ----
export const GLOW_KEY = 'qualifiction-takken-glow';
/** 調査の画面で、この時間なにも操作しないと光る（提案値） */
export const IDLE_GLOW_MS = 15000;

/** オン・オフの設定を読む。読めなければ既定値 */
export function parseFlag(raw: string | null, fallback: boolean): boolean {
  return raw === 'on' ? true : raw === 'off' ? false : fallback;
}
