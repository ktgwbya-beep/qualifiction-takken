import { describe, expect, it } from 'vitest';
import { createReviewState, recordResult } from './review';
import { buildWeaknessReport, drillQuestions } from './weakness';
import type { Question, Topic } from '../game/types';

const q = (id: string, topics: string[]): Question =>
  ({ id, subject: 'gyoho', topics, stem: '', choices: ['a', 'b', 'c', 'd'], answerIndex: 0 }) as unknown as Question;
const questions = [q('a1', ['a']), q('a2', ['a']), q('b1', ['b', 'a'])];
const topics: Topic[] = [
  { code: 'a', subject: 'gyoho', name: '論点A' },
  { code: 'b', subject: 'gyoho', name: '論点B' },
];
const subjects = [
  { code: 'gyoho' as const, name: '宅建業法' },
  { code: 'kenri' as const, name: '権利関係' },
];
const ok = { correct: true, hinted: false, ms: 1000, source: 'review' as const };
const ng = { ...ok, correct: false };

describe('弱点レポート', () => {
  it('何も答えていなければ正答率は null、習得まで全問・各3回', () => {
    const r = buildWeaknessReport(createReviewState(), questions, topics, subjects);
    expect(r.total.accuracy).toBeNull();
    expect(r.total.remainingQuestions).toBe(3);
    expect(r.total.remainingCorrect).toBe(9);
    expect(r.weakTopics).toEqual([]);
    // 問題のない科目は出さない
    expect(r.subjects.map((s) => s.code)).toEqual(['gyoho']);
  });

  it('論点別・科目別の正答率と、複数論点の問題の数え方', () => {
    let st = createReviewState();
    st = recordResult(st, 'a1', ok, 0);
    st = recordResult(st, 'a2', ng, 0);
    st = recordResult(st, 'b1', ng, 0);
    const r = buildWeaknessReport(st, questions, topics, subjects);
    const a = r.subjects[0].topics.find((t) => t.code === 'a')!;
    const b = r.subjects[0].topics.find((t) => t.code === 'b')!;
    expect(a.questionCount).toBe(3); // b1 は論点Aにも入る
    expect(a.accuracy).toBeCloseTo(1 / 3);
    expect(b.accuracy).toBe(0);
    expect(r.total.answers).toBe(3); // 全体では1回ずつ
    expect(r.weakTopics.map((t) => t.code)).toEqual(['b', 'a']);
  });

  it('習得した問題は「あと何問」から外れる', () => {
    let st = createReviewState();
    for (const t of [0, 1, 2]) st = recordResult(st, 'b1', ok, t * 86_400_000 * 10);
    const r = buildWeaknessReport(st, questions, topics, subjects);
    const b = r.subjects[0].topics.find((t) => t.code === 'b')!;
    expect(b.mastered).toBe(1);
    expect(b.remainingQuestions).toBe(0);
    expect(r.weakTopics.find((t) => t.code === 'b')).toBeUndefined();
  });

  it('特訓は習熟度の低い問題から出す', () => {
    let st = createReviewState();
    st = recordResult(st, 'a1', ok, 0);
    const r = buildWeaknessReport(st, questions, topics, subjects);
    const a = r.subjects[0].topics.find((t) => t.code === 'a')!;
    expect(drillQuestions(a, st, 2)).toEqual(['a2', 'b1']);
  });
});
