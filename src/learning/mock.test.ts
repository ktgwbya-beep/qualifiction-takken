import { describe, expect, it } from 'vitest';
import mockExam from '../data/mockExam.json';
import { bank, questions, subjects } from '../game/questionData';
import type { Question } from '../game/types';
import { formatClock, normalizeMock, pickMockQuestions, remainingMs, scoreMock, startMock } from './mock';

const order = subjects.map((s) => s.code);

describe('模試の出題', () => {
  it('決まった数を、重ならず、科目の順に選ぶ', () => {
    const ids = pickMockQuestions(questions, order, mockExam.questionCount, 42);
    expect(ids).toHaveLength(Math.min(mockExam.questionCount, questions.length));
    expect(new Set(ids).size).toBe(ids.length);
    const subjectIndex = ids.map((id) => order.indexOf(bank.get(id)!.subject));
    expect([...subjectIndex].sort((a, b) => a - b)).toEqual(subjectIndex);
  });

  it('科目ごとの問題数に比例して割り振る', () => {
    const q = (id: string, subject: Question['subject']) => ({ id, subject }) as Question;
    const pool = [...Array(6)].map((_, i) => q(`k${i}`, 'kenri')).concat([...Array(3)].map((_, i) => q(`g${i}`, 'gyoho')));
    const ids = pickMockQuestions(pool, ['kenri', 'gyoho'], 3, 1);
    expect(ids.filter((id) => id.startsWith('k'))).toHaveLength(2);
    expect(ids.filter((id) => id.startsWith('g'))).toHaveLength(1);
  });

  it('種が同じなら同じ問題、ちがえば並びが変わりうる', () => {
    expect(pickMockQuestions(questions, order, 20, 7)).toEqual(pickMockQuestions(questions, order, 20, 7));
  });

  it('模試の設定は監修確認待ち（仮の値）になっている', () => {
    expect(mockExam.reviewed).toBe(false);
    expect(mockExam.sourceMemo).toContain('確認');
  });
});

describe('模試の時間と採点', () => {
  const ids = pickMockQuestions(questions, order, 10, 3);

  it('残り時間は0より小さくならない', () => {
    const s = startMock(ids, 120, 0);
    expect(remainingMs(s, 60_000)).toBe(119 * 60_000);
    expect(remainingMs(s, 999 * 60_000)).toBe(0);
    expect(formatClock(119 * 60_000 + 5_000)).toBe('1:59:05');
    expect(formatClock(65_000)).toBe('01:05');
  });

  it('答えていない問題は不正解として数え、科目別に集計する', () => {
    const s = startMock(ids, 120, 0);
    s.answers[0] = bank.get(ids[0])!.answerIndex;
    s.answers[1] = (bank.get(ids[1])!.answerIndex + 1) % 4;
    const score = scoreMock(s, (id) => bank.get(id), subjects);
    expect(score.correct).toBe(1);
    expect(score.total).toBe(10);
    expect(score.unanswered).toBe(8);
    expect(score.wrongIds).toHaveLength(9);
    expect(score.bySubject.reduce((n, b) => n + b.total, 0)).toBe(10);
  });

  it('壊れた保存データは null、足りない答えは null で埋める', () => {
    expect(normalizeMock(null)).toBeNull();
    expect(normalizeMock({ questionIds: 'x' })).toBeNull();
    const s = normalizeMock({ questionIds: ['a', 'b'], answers: [2, 9], startedAt: 1, minutes: 120 })!;
    expect(s.answers).toEqual([2, null]);
    expect(s.flags).toEqual([false, false]);
    expect(s.finishedAt).toBeNull();
  });
});
