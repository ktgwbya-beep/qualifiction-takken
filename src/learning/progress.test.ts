import { describe, expect, it } from 'vitest';
import chapter01 from '../data/chapter01.json';
import { createEmptySave } from '../game/engine';
import { bank } from '../game/questionData';
import type { Chapter, ChapterSummary, Question, Topic } from '../game/types';
import {
  chapterQuestionIds,
  nextAction,
  rateChapter,
  resolutionMistakes,
  subjectTestQuestions,
  studyStreak,
  takkenLevel,
  townState,
  trustOf,
} from './progress';
import { MASTERED_LEVEL, createReviewState, type ReviewState } from './review';
import { buildWeaknessReport } from './weakness';

const ch = chapter01 as unknown as Chapter;
const answerOf = (id: string) => bank.get(id)!.answerIndex;
const resolveQuestion = ch.steps.find((s) => s.phase === '解決' && s.type === 'question' && !s.confirmation);

describe('依頼人の信頼', () => {
  it('解決パートの間違い1回ごとに1つ下がり、1より下にはならない', () => {
    expect(trustOf(0)).toBe(5);
    expect(trustOf(2)).toBe(3);
    expect(trustOf(10)).toBe(1);
  });

  it('解決パートの問題の誤答を数える', () => {
    if (resolveQuestion?.type !== 'question') throw new Error('解決パートの問題がない');
    const wrong = (answerOf(resolveQuestion.questionId) + 1) % 4;
    const save = { ...createEmptySave(ch.id), attempts: { [resolveQuestion.id]: [wrong, answerOf(resolveQuestion.questionId)] } };
    expect(resolutionMistakes(ch, save, answerOf)).toBe(1);
  });
});

describe('章の評価', () => {
  const base = createEmptySave(ch.id);
  it('全部一発正解・確認問題も全問正解なら S', () => {
    const save = { ...base, correctCount: 8, answeredCount: 8, confirmationCorrect: 3, confirmationTotal: 3 };
    expect(rateChapter(ch, save, answerOf)).toEqual({ rating: 'S', points: 100, trust: 5 });
  });

  it('一発正解が少なく確認問題も外すと C', () => {
    const save = { ...base, correctCount: 1, answeredCount: 8, confirmationCorrect: 0, confirmationTotal: 3 };
    expect(rateChapter(ch, save, answerOf).rating).toBe('C');
  });
});

describe('宅建士レベル', () => {
  const q = (id: string, topic: string): Question =>
    ({ id, subject: 'gyoho', topics: [topic], stem: '', choices: [], answerIndex: 0 }) as unknown as Question;
  const questions = ['a', 'b', 'c'].map((t) => q(`${t}1`, t));
  const topics: Topic[] = ['a', 'b', 'c'].map((t) => ({ code: t, subject: 'gyoho', name: t }));
  const subjects = [{ code: 'gyoho' as const, name: '宅建業法' }];
  const masteredOn = (ids: string[]): ReviewState => {
    const st = createReviewState();
    for (const id of ids) st.items[id] = { questionId: id, level: MASTERED_LEVEL, dueAt: 0, lastAnsweredAt: 0, history: [] };
    return st;
  };
  const level = (ids: string[]) => takkenLevel(buildWeaknessReport(masteredOn(ids), questions, topics, subjects));

  it('習得した論点の数で肩書きが上がる', () => {
    expect(level([])).toMatchObject({ title: '見習い', masteredTopics: 0, totalTopics: 3, toNext: 1 });
    expect(level(['a1'])).toMatchObject({ title: '一人前', toNext: 1 });
    expect(level(['a1', 'b1'])).toMatchObject({ title: '町の頼れる宅建士', toNext: null });
  });
});

describe('次にやること', () => {
  const chapters: ChapterSummary[] = [1, 2, 3].map((n) => ({
    id: `ch0${n}`, number: n, title: '', subject: '', topic: '', playable: true,
  }));
  const saves: Record<string, ReturnType<typeof createEmptySave>> = {};
  const saveOf = (id: string) => saves[id] ?? createEmptySave(id);

  it('後日談が先、次に途中の章、次にクリアしていない章、最後は弱点レポート', () => {
    expect(nextAction(chapters, saveOf, 2, 'ch01')).toEqual({ kind: 'review', count: 2 });
    expect(nextAction(chapters, saveOf, 0, 'ch01')).toEqual({ kind: 'start', chapterId: 'ch01' });
    saves.ch01 = { ...createEmptySave('ch01'), cleared: true, stepIndex: 9 };
    saves.ch03 = { ...createEmptySave('ch03'), stepIndex: 2 };
    expect(nextAction(chapters, saveOf, 0, 'ch01')).toEqual({ kind: 'continue', chapterId: 'ch03' });
    saves.ch03 = { ...createEmptySave('ch03'), cleared: true, stepIndex: 9 };
    expect(nextAction(chapters, saveOf, 0, 'ch01')).toEqual({ kind: 'start', chapterId: 'ch02' });
    saves.ch02 = { ...createEmptySave('ch02'), cleared: true, stepIndex: 9 };
    expect(nextAction(chapters, saveOf, 0, 'ch01')).toEqual({ kind: 'report' });
  });
});

describe('問題モード', () => {
  it('章の問題を、出てくる順に重ならないように集める', () => {
    const ids = chapterQuestionIds(ch);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(bank.get(id)).toBeDefined();
  });

  it('科目別テストは習熟度の低い問題を先に、上限まで出す', () => {
    const st = createReviewState();
    st.items.x = { questionId: 'x', level: 3, dueAt: 0, lastAnsweredAt: 0, history: [] };
    const picked = subjectTestQuestions(['x', 'y', 'z'], st, 2, 1);
    expect(picked).toHaveLength(2);
    expect(picked).not.toContain('x');
  });
});

describe('連続学習日数', () => {
  const DAY = 86_400_000;
  const noon = new Date(2026, 11, 11, 12).getTime();
  const answeredOn = (times: number[]): ReviewState => {
    const st = createReviewState();
    st.items.q = {
      questionId: 'q',
      level: 1,
      dueAt: 0,
      lastAnsweredAt: times[times.length - 1],
      history: times.map((at) => ({ correct: true, hinted: false, ms: 0, source: 'review' as const, at })),
    };
    return st;
  };

  it('今日まで3日続けていれば3日', () => {
    expect(studyStreak(answeredOn([noon - 2 * DAY, noon - DAY, noon]), noon)).toEqual({ days: 3, studiedToday: true });
  });

  it('今日まだでも、昨日まで続いていれば数える。2日あくと0から', () => {
    expect(studyStreak(answeredOn([noon - 2 * DAY, noon - DAY]), noon)).toEqual({ days: 2, studiedToday: false });
    expect(studyStreak(answeredOn([noon - 3 * DAY]), noon)).toEqual({ days: 0, studiedToday: false });
    expect(studyStreak(createReviewState(), noon)).toEqual({ days: 0, studiedToday: false });
  });
});

describe('町の評判', () => {
  const stages = [
    { minCleared: 0, label: 'a', text: '' },
    { minCleared: 2, label: 'b', text: '' },
    { minCleared: 5, label: 'c', text: '' },
  ];
  it('クリアした章の数で段階が上がる', () => {
    expect(townState(0, stages)).toMatchObject({ level: 1, toNext: 2, maxLevel: 3 });
    expect(townState(3, stages)).toMatchObject({ level: 2, toNext: 2 });
    expect(townState(9, stages)).toMatchObject({ level: 3, toNext: null });
  });

  it('町の評判のデータは、0章から始まり、最後は全15章クリア', async () => {
    const town = (await import('../data/town.json')).default;
    const mins = town.stages.map((s) => s.minCleared);
    expect(mins[0]).toBe(0);
    expect(mins[mins.length - 1]).toBe(15);
    expect([...mins].sort((a, b) => a - b)).toEqual(mins);
  });
});
