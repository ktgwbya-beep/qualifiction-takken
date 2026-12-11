// 復習（間隔反復）の純粋関数。物語側（App）は「問題に答えた結果」を渡すだけにする。
// 仕様：docs/spec-summary.md「学習システム」
//   問題ごとに習熟度0〜4。正解で上がり、誤答・ヒントで下がる。
//   翌日／3日後／1週間後／2週間後の目安で「後日談ミニ事件」として再提示。

// ---- 仮置きの数値（企画書 v1.0 の目安をそのまま使う。プレイテストで見直す） ----
export const MAX_LEVEL = 4;
// 習熟度ごとの「次に出すまでの日数」。
// 0 = 今日のうちにもう一度（誤答した直後に後日談で確かめ直せるように）
// 1〜4 = 企画書の「翌日／3日後／1週間後／2週間後」
export const INTERVAL_DAYS: readonly number[] = [0, 1, 3, 7, 14];
// 習得とみなす習熟度（2週間後の間隔に届いた＝3回以上続けて正解）
export const MASTERED_LEVEL = 3;
// 1回の後日談で出す問題の数の上限（長くしすぎない）
export const SESSION_SIZE = 5;
// 履歴は問題ごとに直近この件数だけ残す（保存データを膨らませない）
export const HISTORY_LIMIT = 20;

const DAY = 24 * 60 * 60 * 1000;

export type ReviewSource = 'story' | 'confirmation' | 'review' | 'drill' | 'mock';

export interface ReviewResult {
  correct: boolean;
  // ヒントを使ったか（使ったら正解でも上げず、1つ下げる）
  hinted: boolean;
  // 問題を出してから最初に答えるまでの時間（ミリ秒）。記録だけで、判定には使っていない
  ms: number;
  source: ReviewSource;
}

export interface ReviewItem {
  questionId: string;
  level: number;
  dueAt: number;
  lastAnsweredAt: number;
  history: (ReviewResult & { at: number })[];
}

export interface ReviewState {
  version: 1;
  items: Record<string, ReviewItem>;
}

export function createReviewState(): ReviewState {
  return { version: 1, items: {} };
}

// 次の習熟度。誤答は 0 に戻す（すぐ後日談で確かめ直す）。ヒント使用は 1 つ下げる。
export function nextLevel(level: number, r: Pick<ReviewResult, 'correct' | 'hinted'>): number {
  if (!r.correct) return 0;
  if (r.hinted) return Math.max(0, level - 1);
  return Math.min(MAX_LEVEL, level + 1);
}

// 今日の始まり（端末の時刻で）。「翌日」は「次の日になったら」出したいので、日付で数える
export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function dueAtFor(level: number, now: number): number {
  const days = INTERVAL_DAYS[Math.min(Math.max(level, 0), MAX_LEVEL)];
  return days === 0 ? now : startOfDay(now) + days * DAY;
}

export function recordResult(state: ReviewState, questionId: string, r: ReviewResult, now: number): ReviewState {
  const prev = state.items[questionId];
  // 初めて出会った問題は、正解なら習熟度1から（=翌日にもう一度）
  const level = nextLevel(prev?.level ?? 0, r);
  const history = [...(prev?.history ?? []), { ...r, at: now }].slice(-HISTORY_LIMIT);
  const item: ReviewItem = { questionId, level, dueAt: dueAtFor(level, now), lastAnsweredAt: now, history };
  return { ...state, items: { ...state.items, [questionId]: item } };
}

// 今出すべき問題（期限が来たもの）。習熟度の低い順 → 期限の古い順
export function dueItems(state: ReviewState, now: number): ReviewItem[] {
  return Object.values(state.items)
    .filter((i) => i.dueAt <= now)
    .sort((a, b) => a.level - b.level || a.dueAt - b.dueAt || a.questionId.localeCompare(b.questionId));
}

// 次に期限が来る時刻（今出せる問題がないときの案内用）
export function nextDueAt(state: ReviewState, now: number): number | null {
  const future = Object.values(state.items).filter((i) => i.dueAt > now).map((i) => i.dueAt);
  return future.length ? Math.min(...future) : null;
}

export function masteredCount(state: ReviewState): number {
  return Object.values(state.items).filter((i) => i.level >= MASTERED_LEVEL).length;
}

// localStorage から読んだ値を安全な形に直す（壊れた値は捨てる）
export function normalizeReviewState(raw: unknown): ReviewState {
  const out = createReviewState();
  const items = (raw as { items?: unknown } | null)?.items;
  if (!items || typeof items !== 'object') return out;
  for (const [id, v] of Object.entries(items as Record<string, unknown>)) {
    const i = v as Partial<ReviewItem>;
    if (typeof i?.level !== 'number' || typeof i.dueAt !== 'number') continue;
    out.items[id] = {
      questionId: id,
      level: Math.min(MAX_LEVEL, Math.max(0, Math.round(i.level))),
      dueAt: i.dueAt,
      lastAnsweredAt: typeof i.lastAnsweredAt === 'number' ? i.lastAnsweredAt : i.dueAt,
      history: Array.isArray(i.history) ? i.history.slice(-HISTORY_LIMIT) : [],
    };
  }
  return out;
}
