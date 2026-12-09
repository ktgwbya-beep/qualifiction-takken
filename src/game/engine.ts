// 進行ロジック（画面から独立した純粋関数）。保存データを受け取り、新しい保存データを返す。
import type { Chapter, Evidence, ExploreStep, SaveData } from './types';

// 確認問題でこの数以上正解すると「習得」（仕様：3問中2問以上。仮置き値）
export const MASTERY_THRESHOLD = 2;
// ヒントの段階数（方向 → 根拠の場所 → 2択化）
export const MAX_HINT_LEVEL = 3;

export function createEmptySave(chapterId: string): SaveData {
  return {
    chapterId,
    stepIndex: 0,
    evidenceIds: [],
    correctCount: 0,
    answeredCount: 0,
    confirmationCorrect: 0,
    confirmationTotal: 0,
    cleared: false,
    attempts: {},
    hintsUsed: {},
    orderAttempts: {},
    presentAttempts: {},
    visitedSpotIds: [],
  };
}

// localStorage から読んだ値を安全に保存データへ整える。壊れていれば空データ。
export function normalizeSave(raw: unknown, chapterId: string): SaveData {
  const empty = createEmptySave(chapterId);
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Partial<Record<keyof SaveData, unknown>>;
  if (r.chapterId !== undefined && r.chapterId !== chapterId) return empty;
  const num = (v: unknown, d: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
  const strList = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  const isIndex = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
  const isRecord = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === 'object' && !Array.isArray(v);
  const attempts: Record<string, number[]> = {};
  // 前の形式（answers：1回分の回答）からの読み替え
  const legacy = (raw as { answers?: unknown }).answers;
  if (isRecord(legacy)) {
    for (const [k, v] of Object.entries(legacy)) if (isIndex(v)) attempts[k] = [v];
  }
  if (isRecord(r.attempts)) {
    for (const [k, v] of Object.entries(r.attempts)) {
      const list = Array.isArray(v) ? v.filter(isIndex) : [];
      if (list.length > 0) attempts[k] = list;
    }
  }
  const hintsUsed: Record<string, number> = {};
  if (isRecord(r.hintsUsed)) {
    for (const [k, v] of Object.entries(r.hintsUsed)) {
      if (isIndex(v) && v > 0) hintsUsed[k] = Math.min(v, MAX_HINT_LEVEL);
    }
  }
  const orderAttempts: Record<string, string[][]> = {};
  if (isRecord(r.orderAttempts)) {
    for (const [k, v] of Object.entries(r.orderAttempts)) {
      const list = Array.isArray(v)
        ? v.filter((a): a is string[] => Array.isArray(a) && a.every((x) => typeof x === 'string'))
        : [];
      if (list.length > 0) orderAttempts[k] = list;
    }
  }
  const presentAttempts: Record<string, string[]> = {};
  if (isRecord(r.presentAttempts)) {
    for (const [k, v] of Object.entries(r.presentAttempts)) {
      const list = strList(v);
      if (list.length > 0) presentAttempts[k] = list;
    }
  }
  return {
    chapterId,
    stepIndex: num(r.stepIndex, 0),
    evidenceIds: strList(r.evidenceIds),
    correctCount: num(r.correctCount, 0),
    answeredCount: num(r.answeredCount, 0),
    confirmationCorrect: num(r.confirmationCorrect, 0),
    confirmationTotal: num(r.confirmationTotal, 0),
    cleared: r.cleared === true,
    attempts,
    hintsUsed,
    orderAttempts,
    presentAttempts,
    visitedSpotIds: strList(r.visitedSpotIds),
  };
}

export function advance(save: SaveData, totalSteps: number): SaveData {
  const stepIndex = Math.min(save.stepIndex + 1, totalSteps);
  return { ...save, stepIndex, cleared: save.cleared || stepIndex >= totalSteps };
}

export function addEvidence(save: SaveData, evidenceId: string): SaveData {
  if (save.evidenceIds.includes(evidenceId)) return save;
  return { ...save, evidenceIds: [...save.evidenceIds, evidenceId] };
}

// 問題の状態。unanswered：未回答 / retry：誤答して再挑戦待ち（物語内の問題）/
// solved：正解済み / finished：回答済み（確認問題は1回で終わり）
export type AttemptStatus = 'unanswered' | 'retry' | 'solved' | 'finished';

export function statusOf(attempts: number[], answerIndex: number, confirmation: boolean): AttemptStatus {
  if (attempts.length === 0) return 'unanswered';
  if (attempts.includes(answerIndex)) return 'solved';
  return confirmation ? 'finished' : 'retry';
}

export function attemptStatus(
  save: SaveData,
  stepId: string,
  answerIndex: number,
  confirmation: boolean,
): AttemptStatus {
  return statusOf(save.attempts[stepId] ?? [], answerIndex, confirmation);
}

// 回答を1回記録する。成績（正解数・確認問題の数）は1回目だけで数える。
// 正解済み・確認問題の2回目は記録しない（再読み込み後の二重回答防止）
export function recordAttempt(
  save: SaveData,
  stepId: string,
  choiceIndex: number,
  answerIndex: number,
  confirmation: boolean,
): SaveData {
  const status = attemptStatus(save, stepId, answerIndex, confirmation);
  if (status === 'solved' || status === 'finished') return save;
  const list = save.attempts[stepId] ?? [];
  const next = { ...save, attempts: { ...save.attempts, [stepId]: [...list, choiceIndex] } };
  if (list.length > 0) return next;
  const correct = choiceIndex === answerIndex;
  return {
    ...next,
    answeredCount: save.answeredCount + 1,
    correctCount: save.correctCount + (correct ? 1 : 0),
    confirmationTotal: save.confirmationTotal + (confirmation ? 1 : 0),
    confirmationCorrect: save.confirmationCorrect + (confirmation && correct ? 1 : 0),
  };
}

// 物語の中の問題（解決の4択・証拠提示・並べ替え）だけの成績。確認問題は別に数えるので引く
export function storyScore(save: SaveData): { correct: number; total: number } {
  return {
    correct: Math.max(0, save.correctCount - save.confirmationCorrect),
    total: Math.max(0, save.answeredCount - save.confirmationTotal),
  };
}

export function isFirstTryCorrect(save: SaveData, stepId: string, answerIndex: number): boolean {
  return save.attempts[stepId]?.[0] === answerIndex;
}

// 選択肢の表示順（元の番号の並び）。attemptNo=0 は元の並び。
// 同じステップ・同じ回数なら必ず同じ並びになり（再読み込みしても変わらない）、直前の回とは違う並びになる
export function choiceOrder(stepId: string, attemptNo: number, count: number): number[] {
  const identity = Array.from({ length: count }, (_, i) => i);
  if (count < 2) return identity;
  const n = Math.max(0, attemptNo);
  // 1回目はデータの並び（正解が先頭に寄りがち）と同じにしない。2回目以降は直前の回と同じにしない。
  // 同じになったら混ぜ直す（回して避けると、正解が最後に寄るため）
  const prev = n === 0 ? identity : choiceOrder(stepId, n - 1, count);
  const rand = seededRandom(`${stepId}#${n}`);
  let order = identity;
  for (let tries = 0; tries < 20 && order.every((v, i) => v === prev[i]); tries++) {
    order = [...identity];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  if (order.every((v, i) => v === prev[i])) order = [...order.slice(1), order[0]];
  return order;
}

// 文字列から決まる疑似乱数（FNV-1a ハッシュ ＋ 仕上げの混ぜ ＋ mulberry32）
function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // 似た文字列（step-1 と step-2 など）でも結果がばらけるよう、最後によく混ぜる
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ヒントを1段階進める。正解済みなら何もしない（solved：その問題が正解済みか）
export function takeHint(save: SaveData, stepId: string, solved: boolean): SaveData {
  if (solved) return save;
  const level = save.hintsUsed[stepId] ?? 0;
  if (level >= MAX_HINT_LEVEL) return save;
  return { ...save, hintsUsed: { ...save.hintsUsed, [stepId]: level + 1 } };
}

export function hintedQuestionCount(save: SaveData): number {
  return Object.values(save.hintsUsed).filter((v) => v > 0).length;
}

// ヒント3（2択化）で残す選択肢：正解と、まだ選んでいない誤答のうち番号が一番小さいもの。
// まだ選んでいない誤答がなければ、最後に選んだ誤答を残す
export function twoChoiceKeep(attempts: number[], answerIndex: number, count: number): number[] {
  const wrongs = Array.from({ length: count }, (_, i) => i).filter((i) => i !== answerIndex);
  const untried = wrongs.find((i) => !attempts.includes(i));
  const keepWrong = untried ?? attempts.filter((i) => i !== answerIndex).at(-1) ?? wrongs[0];
  return [answerIndex, keepWrong].sort((a, b) => a - b);
}

// ---- 手順組み立て ----

const sameOrder = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

export function orderStatus(attempts: string[][], answer: string[]): AttemptStatus {
  if (attempts.length === 0) return 'unanswered';
  return attempts.some((a) => sameOrder(a, answer)) ? 'solved' : 'retry';
}

// 最初に間違えた位置（すべて合っていれば -1）
export function firstWrongSlot(order: string[], answer: string[]): number {
  return answer.findIndex((id, i) => order[i] !== id);
}

// 並べた順を1回記録する。成績は1回目だけで数える（物語内の出題として）。正解済みなら記録しない
export function recordOrderAttempt(
  save: SaveData,
  stepId: string,
  order: string[],
  answer: string[],
): SaveData {
  const list = save.orderAttempts[stepId] ?? [];
  if (orderStatus(list, answer) === 'solved') return save;
  const next = { ...save, orderAttempts: { ...save.orderAttempts, [stepId]: [...list, order] } };
  if (list.length > 0) return next;
  return {
    ...next,
    answeredCount: save.answeredCount + 1,
    correctCount: save.correctCount + (sameOrder(order, answer) ? 1 : 0),
  };
}

// ---- 証拠提示 ----

export function presentStatus(attempts: string[], answerId: string): AttemptStatus {
  if (attempts.length === 0) return 'unanswered';
  return attempts.includes(answerId) ? 'solved' : 'retry';
}

// 突きつけた証拠を1回記録する。成績は1回目だけで数える。正解済みなら記録しない
export function recordPresentAttempt(
  save: SaveData,
  stepId: string,
  evidenceId: string,
  answerId: string,
): SaveData {
  const list = save.presentAttempts[stepId] ?? [];
  if (presentStatus(list, answerId) === 'solved') return save;
  const next = { ...save, presentAttempts: { ...save.presentAttempts, [stepId]: [...list, evidenceId] } };
  if (list.length > 0) return next;
  return {
    ...next,
    answeredCount: save.answeredCount + 1,
    correctCount: save.correctCount + (evidenceId === answerId ? 1 : 0),
  };
}

// ヒント3（2択化・ID版）：正解と、まだ選んでいない候補のうち先頭のものを残す（候補の並び順を保つ）
export function keepTwoIds(candidates: string[], attempts: string[], answerId: string): string[] {
  const wrongs = candidates.filter((id) => id !== answerId);
  const keepWrong =
    wrongs.find((id) => !attempts.includes(id)) ?? attempts.filter((id) => id !== answerId).at(-1) ?? wrongs[0];
  return candidates.filter((id) => id === answerId || id === keepWrong);
}

// ヒント3で固定するカードの枚数（最初の2枚。カードが3枚以下なら1枚）
export function lockedCardCount(cardCount: number): number {
  return cardCount <= 3 ? 1 : 2;
}

export function visitSpot(save: SaveData, spotId: string): SaveData {
  if (save.visitedSpotIds.includes(spotId)) return save;
  return { ...save, visitedSpotIds: [...save.visitedSpotIds, spotId] };
}

export function canLeaveExplore(step: ExploreStep, visitedSpotIds: string[]): boolean {
  return step.spots.every((s) => !s.required || visitedSpotIds.includes(s.id));
}

export function isMastered(save: SaveData): boolean {
  return save.confirmationCorrect >= MASTERY_THRESHOLD;
}

export function collectEvidence(chapter: Chapter): Evidence[] {
  const list: Evidence[] = [];
  for (const step of chapter.steps) {
    if (step.type === 'choice' && step.evidence) list.push(step.evidence);
    if (step.type === 'explore') {
      for (const spot of step.spots) if (spot.evidence) list.push(spot.evidence);
    }
  }
  return list;
}
