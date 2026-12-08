// 進行ロジック（画面から独立した純粋関数）。保存データを受け取り、新しい保存データを返す。
import type { Chapter, Evidence, ExploreStep, SaveData } from './types';

// 確認問題でこの数以上正解すると「習得」（仕様：3問中2問以上。仮置き値）
export const MASTERY_THRESHOLD = 2;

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
    answers: {},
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
  const answers: Record<string, number> = {};
  if (r.answers && typeof r.answers === 'object' && !Array.isArray(r.answers)) {
    for (const [k, v] of Object.entries(r.answers)) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0) answers[k] = v;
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
    answers,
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

// 同じ問題に2回目の回答をしても数えない（最初の回答だけが記録になる）
export function recordAnswer(
  save: SaveData,
  stepId: string,
  pickedIndex: number,
  correct: boolean,
  confirmation: boolean,
): SaveData {
  if (stepId in save.answers) return save;
  return {
    ...save,
    answers: { ...save.answers, [stepId]: pickedIndex },
    answeredCount: save.answeredCount + 1,
    correctCount: save.correctCount + (correct ? 1 : 0),
    confirmationTotal: save.confirmationTotal + (confirmation ? 1 : 0),
    confirmationCorrect: save.confirmationCorrect + (confirmation && correct ? 1 : 0),
  };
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
