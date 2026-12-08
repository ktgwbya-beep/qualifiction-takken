import { describe, expect, it } from 'vitest';
import chapter01 from '../data/chapter01.json';
import { computeStoryRefs, resolveQuestion } from './questionBank';
import { bank } from './questionData';
import type { Chapter, QuestionStep } from './types';

const chapter = chapter01 as unknown as Chapter;
const qSteps = chapter.steps.filter((s): s is QuestionStep => s.type === 'question');

describe('resolveQuestion', () => {
  it('場面の prompt があればそれを表示に使う', () => {
    const step = qSteps.find((s) => s.prompt !== undefined)!;
    expect(resolveQuestion(step, bank).prompt).toBe(step.prompt);
  });

  it('prompt がなければ通常形式の stem を使う（確認問題）', () => {
    const step = qSteps.find((s) => s.confirmation)!;
    expect(step.prompt).toBeUndefined();
    expect(resolveQuestion(step, bank).prompt).toBe(bank.get(step.questionId)!.stem);
  });

  it('存在しない問題IDは分かるエラーを出す', () => {
    expect(() => resolveQuestion({ ...qSteps[0], questionId: 'takken-x-y-001' }, bank)).toThrow('takken-x-y-001');
  });
});

describe('computeStoryRefs', () => {
  it('問題ごとに使われている章と場面を数える', () => {
    const refs = computeStoryRefs([chapter]);
    expect(refs.get('takken-gyoho-juyo-jiko-001')).toEqual([{ chapterId: 'ch01', stepId: 'resolve-1' }]);
    expect(refs.size).toBe(6);
  });
});
