// 章の評価・依頼人の信頼・宅建士レベル・「次にやること」・問題モードの出題の計算。
// 画面からは独立した純粋関数だけを置く。数値の区切りはすべて提案値（プロトタイプで見直す）。
import { storyScore } from '../game/engine';
import type { Chapter, ChapterSummary, SaveData } from '../game/types';
import { MASTERED_LEVEL, startOfDay, type ReviewState } from './review';
import type { WeaknessReport } from './weakness';

// ---- 依頼人の信頼（解決パートの判断で上下する演出パラメータ） ----
export const TRUST_MAX = 5;
export const TRUST_MIN = 1;

/** 解決パートで間違えた回数。問題・手順組み立て・証拠提示の、正解以外の回答を数える */
export function resolutionMistakes(chapter: Chapter, save: SaveData, answerOf: (questionId: string) => number): number {
  let n = 0;
  for (const step of chapter.steps) {
    if (step.phase !== '解決') continue;
    if (step.type === 'question' && !step.confirmation) {
      const ans = answerOf(step.questionId);
      n += (save.attempts[step.id] ?? []).filter((a) => a !== ans).length;
    }
    if (step.type === 'order') {
      n += (save.orderAttempts[step.id] ?? []).filter((o) => o.join() !== step.answer.join()).length;
    }
    if (step.type === 'present') {
      n += (save.presentAttempts[step.id] ?? []).filter((e) => e !== step.answerEvidenceId).length;
    }
  }
  return n;
}

/** 信頼（1〜5）。満点から、解決パートの間違い1回ごとに1つ下がる。ゲームオーバーにはしない */
export function trustOf(mistakes: number): number {
  return Math.max(TRUST_MIN, TRUST_MAX - mistakes);
}

// ---- 章の評価（S/A/B/C）。結末の会話と評価にだけ使い、学習の中身の解放には使わない ----
export type Rating = 'S' | 'A' | 'B' | 'C';

export interface ChapterRating {
  rating: Rating;
  points: number; // 0〜100
  trust: number;
}

/**
 * 点数＝物語の中の一発正解の割合 60点 ＋ 信頼 20点 ＋ 確認問題の正解の割合 20点。
 * ヒントの使用は減点しない（罰にしない。復習の優先度にだけ使う）。
 */
export function rateChapter(chapter: Chapter, save: SaveData, answerOf: (questionId: string) => number): ChapterRating {
  const story = storyScore(save);
  const storyRatio = story.total > 0 ? story.correct / story.total : 1;
  const confRatio = save.confirmationTotal > 0 ? save.confirmationCorrect / save.confirmationTotal : 1;
  const trust = trustOf(resolutionMistakes(chapter, save, answerOf));
  const points = Math.round(storyRatio * 60 + (trust / TRUST_MAX) * 20 + confRatio * 20);
  const rating: Rating = points >= 90 ? 'S' : points >= 75 ? 'A' : points >= 55 ? 'B' : 'C';
  return { rating, points, trust };
}

// ---- 宅建士レベル（習得した論点の数で上がる肩書き） ----
export const LEVEL_TITLES = ['見習い', '一人前', '町の頼れる宅建士'] as const;

export interface TakkenLevel {
  title: (typeof LEVEL_TITLES)[number];
  masteredTopics: number;
  totalTopics: number;
  // 次の肩書きまでに習得が必要な論点の数（いちばん上なら null）
  toNext: number | null;
}

/** 論点の習得＝その論点の問題をすべて習得（習熟度 MASTERED_LEVEL 以上）。全論点の 1/3 で一人前、2/3 で町の頼れる宅建士 */
export function takkenLevel(report: WeaknessReport): TakkenLevel {
  const topics = report.subjects.flatMap((s) => s.topics);
  const totalTopics = topics.length;
  const masteredTopics = topics.filter((t) => t.questionCount > 0 && t.remainingQuestions === 0).length;
  const steps = [Math.ceil(totalTopics / 3), Math.ceil((totalTopics * 2) / 3)];
  const index = masteredTopics >= steps[1] ? 2 : masteredTopics >= steps[0] ? 1 : 0;
  return {
    title: LEVEL_TITLES[index],
    masteredTopics,
    totalTopics,
    toNext: index < 2 ? steps[index] - masteredTopics : null,
  };
}

// ---- 次にやること（ホームで1つだけ示す） ----
export type NextAction =
  | { kind: 'review'; count: number }
  | { kind: 'continue'; chapterId: string }
  | { kind: 'start'; chapterId: string }
  | { kind: 'report' };

/** 優先順：期限が来た後日談 → 途中の章（最後に遊んだ章を先に）→ まだクリアしていない最初の章 → 弱点レポート */
export function nextAction(
  chapters: ChapterSummary[],
  saveOf: (id: string) => SaveData,
  dueCount: number,
  lastChapterId: string,
): NextAction {
  if (dueCount > 0) return { kind: 'review', count: dueCount };
  const playable = chapters.filter((c) => c.playable).sort((a, b) => a.number - b.number);
  const playing = (id: string) => {
    const s = saveOf(id);
    return s.stepIndex > 0 && !s.cleared;
  };
  if (playable.some((c) => c.id === lastChapterId) && playing(lastChapterId)) {
    return { kind: 'continue', chapterId: lastChapterId };
  }
  const other = playable.find((c) => playing(c.id));
  if (other) return { kind: 'continue', chapterId: other.id };
  const notCleared = playable.find((c) => !saveOf(c.id).cleared);
  if (notCleared) return { kind: 'start', chapterId: notCleared.id };
  return { kind: 'report' };
}

// ---- 問題モード（物語を飛ばして、通常形式の問題だけを解く） ----
export const PRACTICE_SIZE = 10;

/** 章の中で出てくる問題（物語の中の問題と確認問題。重ならないように、出てくる順） */
export function chapterQuestionIds(chapter: Chapter): string[] {
  const ids: string[] = [];
  for (const s of chapter.steps) if (s.type === 'question' && !ids.includes(s.questionId)) ids.push(s.questionId);
  return ids;
}

/** 科目別テストの出題：その科目の問題から、習熟度の低いものを優先して max 問。同じ習熟度の中は seed で並べかえる */
export function subjectTestQuestions(ids: string[], state: ReviewState, max: number, seed: number): string[] {
  const levelOf = (id: string) => Math.min(state.items[id]?.level ?? 0, MASTERED_LEVEL);
  const mix = (id: string) => {
    let h = seed >>> 0;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 2654435761) >>> 0;
    return h;
  };
  return [...ids].sort((a, b) => levelOf(a) - levelOf(b) || mix(a) - mix(b)).slice(0, max);
}

// ---- 連続学習日数（途切れても失うものはない。表示だけ） ----
export interface Streak {
  days: number; // 今日（今日まだなら昨日）までの連続日数
  studiedToday: boolean;
}

/** 問題に答えた日（端末の日付）を数える。今日まだ答えていなくても、昨日まで続いていれば数を出す */
export function studyStreak(state: ReviewState, now: number): Streak {
  const days = new Set<number>();
  for (const item of Object.values(state.items)) {
    for (const h of item.history) days.add(startOfDay(h.at));
    if (item.history.length > 0) days.add(startOfDay(item.lastAnsweredAt));
  }
  const today = startOfDay(now);
  const prevDay = (t: number) => {
    const d = new Date(t);
    d.setDate(d.getDate() - 1);
    return startOfDay(d.getTime());
  };
  const studiedToday = days.has(today);
  let cursor = studiedToday ? today : prevDay(today);
  let n = 0;
  while (days.has(cursor)) {
    n += 1;
    cursor = prevDay(cursor);
  }
  return { days: n, studiedToday };
}

// ---- 町の評判（章をクリアするたびに商店街が元気になる） ----
export interface TownStage {
  minCleared: number;
  label: string;
  text: string;
}

export interface TownState {
  stage: TownStage;
  level: number; // 1 から
  maxLevel: number;
  // 次の段階まで、あと何章クリアか（いちばん上なら null）
  toNext: number | null;
}

export function townState(clearedCount: number, stages: TownStage[]): TownState {
  const sorted = [...stages].sort((a, b) => a.minCleared - b.minCleared);
  let i = 0;
  while (i + 1 < sorted.length && clearedCount >= sorted[i + 1].minCleared) i += 1;
  return {
    stage: sorted[i],
    level: i + 1,
    maxLevel: sorted.length,
    toNext: i + 1 < sorted.length ? sorted[i + 1].minCleared - clearedCount : null,
  };
}
