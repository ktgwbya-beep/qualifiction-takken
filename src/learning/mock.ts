// 本番形式の模試の計算（出題・残り時間・採点・保存データの読みなおし）。画面からは独立させる。
// 問題数・時間・科目ごとの問題数は src/data/mockExam.json（監修確認待ち）。合否の判定はしない。
import type { Question, SubjectCode } from '../game/types';

export const MOCK_KEY = 'qualifiction-takken-mock-v1';

export interface MockSession {
  questionIds: string[];
  // 選んだ選択肢の番号（問題データ上の元の番号）。まだなら null
  answers: (number | null)[];
  // 見直しフラグ
  flags: boolean[];
  startedAt: number;
  minutes: number;
  // 解答を終えた時刻（まだなら null）
  finishedAt: number | null;
}

// 決まった種から並べかえる（同じ種なら同じ並び）
function seededShuffle<T>(list: T[], seed: number): T[] {
  let x = seed >>> 0 || 1;
  const rand = () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 出題する問題を選ぶ。種（開始時刻）が変われば、毎回ちがう問題がランダムに選ばれる。
 * - quotas（科目ごとの問題数）があれば、その数ずつ選ぶ。手持ちが足りない科目の不足分は、
 *   余っている科目から科目の順に埋める。
 * - quotas がなければ、科目ごとの手持ちの問題数に比例して割り振る（端数は大きい順）。
 * 並びは科目の順。
 */
export function pickMockQuestions(
  questions: Question[],
  subjectOrder: SubjectCode[],
  count: number,
  seed: number,
  quotas?: Partial<Record<SubjectCode, number>>,
): string[] {
  const total = Math.min(count, questions.length);
  const groups = subjectOrder.map((code) => questions.filter((q) => q.subject === code));
  const pool = groups.reduce((n, g) => n + g.length, 0);
  if (pool === 0) return [];
  let quota: number[];
  if (quotas) {
    quota = subjectOrder.map((code, i) => Math.min(quotas[code] ?? 0, groups[i].length));
  } else {
    const exact = groups.map((g) => (g.length / pool) * total);
    quota = exact.map(Math.floor);
    const order = exact.map((e, i) => ({ i, frac: e - Math.floor(e) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
    let rest = total - quota.reduce((a, b) => a + b, 0);
    for (const { i } of order) {
      if (rest <= 0) break;
      if (quota[i] < groups[i].length) {
        quota[i] += 1;
        rest -= 1;
      }
    }
  }
  // 合計が total に足りなければ、余りのある科目から順に足す（多すぎれば後ろの科目から減らす）
  let diff = total - quota.reduce((a, b) => a + b, 0);
  for (let i = 0; diff > 0 && i < groups.length; i++) {
    const add = Math.min(diff, groups[i].length - quota[i]);
    quota[i] += add;
    diff -= add;
  }
  for (let i = groups.length - 1; diff < 0 && i >= 0; i--) {
    const cut = Math.min(-diff, quota[i]);
    quota[i] -= cut;
    diff += cut;
  }
  return groups.flatMap((g, i) => seededShuffle(g, seed + i * 7919).slice(0, quota[i]).map((q) => q.id));
}

export function startMock(questionIds: string[], minutes: number, now: number): MockSession {
  return {
    questionIds,
    answers: questionIds.map(() => null),
    flags: questionIds.map(() => false),
    startedAt: now,
    minutes,
    finishedAt: null,
  };
}

/** 残り時間（ミリ秒）。0 より小さくはしない */
export function remainingMs(session: MockSession, now: number): number {
  return Math.max(0, session.startedAt + session.minutes * 60_000 - now);
}

export function formatClock(ms: number): string {
  const sec = Math.ceil(ms / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export interface MockSubjectScore {
  code: SubjectCode;
  name: string;
  correct: number;
  total: number;
}

export interface MockScore {
  correct: number;
  total: number;
  unanswered: number;
  bySubject: MockSubjectScore[];
  wrongIds: string[];
}

/** 採点。答えていない問題は不正解として数える */
export function scoreMock(
  session: MockSession,
  getQuestion: (id: string) => Question | undefined,
  subjects: { code: SubjectCode; name: string }[],
): MockScore {
  const bySubject = new Map<SubjectCode, MockSubjectScore>();
  for (const s of subjects) bySubject.set(s.code, { code: s.code, name: s.name, correct: 0, total: 0 });
  let correct = 0;
  let unanswered = 0;
  const wrongIds: string[] = [];
  session.questionIds.forEach((id, i) => {
    const q = getQuestion(id);
    if (!q) return;
    const sub = bySubject.get(q.subject);
    const ans = session.answers[i];
    if (ans === null) unanswered += 1;
    const ok = ans === q.answerIndex;
    if (ok) correct += 1;
    else wrongIds.push(id);
    if (sub) {
      sub.total += 1;
      if (ok) sub.correct += 1;
    }
  });
  return {
    correct,
    total: session.questionIds.length,
    unanswered,
    bySubject: [...bySubject.values()].filter((s) => s.total > 0),
    wrongIds,
  };
}

/** 保存データを読みなおす。形がおかしければ null（消しはしない） */
export function normalizeMock(raw: unknown): MockSession | null {
  const v = raw as Partial<MockSession> | null;
  if (!v || !Array.isArray(v.questionIds) || typeof v.startedAt !== 'number' || typeof v.minutes !== 'number') return null;
  const ids = v.questionIds.filter((x): x is string => typeof x === 'string');
  const answers = ids.map((_, i) => {
    const a = Array.isArray(v.answers) ? v.answers[i] : null;
    return typeof a === 'number' && a >= 0 && a <= 3 ? a : null;
  });
  const flags = ids.map((_, i) => (Array.isArray(v.flags) ? v.flags[i] === true : false));
  return {
    questionIds: ids,
    answers,
    flags,
    startedAt: v.startedAt,
    minutes: v.minutes,
    finishedAt: typeof v.finishedAt === 'number' ? v.finishedAt : null,
  };
}
