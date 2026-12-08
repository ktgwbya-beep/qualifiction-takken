import { describe, expect, it } from 'vitest';
import chapter01 from '../data/chapter01.json';
import {
  MASTERY_THRESHOLD,
  addEvidence,
  advance,
  canLeaveExplore,
  collectEvidence,
  createEmptySave,
  isMastered,
  normalizeSave,
  recordAnswer,
  visitSpot,
} from './engine';
import type { Chapter, ExploreStep } from './types';

const chapter = chapter01 as unknown as Chapter;

describe('advance', () => {
  it('次のステップへ進み、最後で cleared になる', () => {
    let s = createEmptySave('ch01');
    s = advance(s, 2);
    expect(s.stepIndex).toBe(1);
    expect(s.cleared).toBe(false);
    s = advance(s, 2);
    expect(s.stepIndex).toBe(2);
    expect(s.cleared).toBe(true);
  });

  it('最後より先には進まない', () => {
    const s = advance({ ...createEmptySave('ch01'), stepIndex: 2 }, 2);
    expect(s.stepIndex).toBe(2);
  });
});

describe('addEvidence', () => {
  it('同じ証拠は二重に追加しない', () => {
    let s = addEvidence(createEmptySave('ch01'), 'ev-a');
    s = addEvidence(s, 'ev-a');
    expect(s.evidenceIds).toEqual(['ev-a']);
  });
});

describe('recordAnswer / isMastered', () => {
  it('物語内の問題と確認問題を分けて数える', () => {
    let s = createEmptySave('ch01');
    s = recordAnswer(s, 'q1', 0, true, false);
    s = recordAnswer(s, 'q2', 1, false, true);
    s = recordAnswer(s, 'q3', 2, true, true);
    expect(s.answeredCount).toBe(3);
    expect(s.correctCount).toBe(2);
    expect(s.confirmationTotal).toBe(2);
    expect(s.confirmationCorrect).toBe(1);
  });

  it('同じ問題への2回目の回答は数えない（再読み込み後の二重カウント防止）', () => {
    let s = recordAnswer(createEmptySave('ch01'), 'q1', 0, true, true);
    s = recordAnswer(s, 'q1', 2, false, true);
    expect(s.answeredCount).toBe(1);
    expect(s.correctCount).toBe(1);
    expect(s.confirmationTotal).toBe(1);
    expect(s.answers).toEqual({ q1: 0 });
  });

  it(`確認問題 ${MASTERY_THRESHOLD} 問以上の正解で習得`, () => {
    const base = createEmptySave('ch01');
    expect(isMastered({ ...base, confirmationCorrect: MASTERY_THRESHOLD - 1 })).toBe(false);
    expect(isMastered({ ...base, confirmationCorrect: MASTERY_THRESHOLD })).toBe(true);
  });
});

describe('canLeaveExplore', () => {
  const explore = chapter.steps.find((s) => s.type === 'explore') as ExploreStep;
  const required = explore.spots.filter((s) => s.required).map((s) => s.id);

  it('必須スポットが1つでも未調査なら進めない', () => {
    expect(canLeaveExplore(explore, required.slice(1))).toBe(false);
  });

  it('必須スポットをすべて調べれば任意スポットなしで進める', () => {
    expect(canLeaveExplore(explore, required)).toBe(true);
  });
});

describe('visitSpot', () => {
  it('調べたスポットを保存データに残し、重複させない', () => {
    let s = visitSpot(createEmptySave('ch01'), 'spot-a');
    s = visitSpot(s, 'spot-a');
    expect(s.visitedSpotIds).toEqual(['spot-a']);
  });

  it('次のステップへ進んでも調査記録は消えない', () => {
    const s = advance(visitSpot(createEmptySave('ch01'), 'spot-a'), 5);
    expect(s.visitedSpotIds).toEqual(['spot-a']);
  });
});

describe('normalizeSave', () => {
  it('旧形式（answers・visitedSpotIds なし）の保存データも読める', () => {
    const s = normalizeSave({ chapterId: 'ch01', stepIndex: 4, evidenceIds: ['ev-a'] }, 'ch01');
    expect(s.stepIndex).toBe(4);
    expect(s.answers).toEqual({});
    expect(s.visitedSpotIds).toEqual([]);
  });

  it('answers の不正な値は捨てる', () => {
    const s = normalizeSave({ chapterId: 'ch01', answers: { q1: 2, q2: 'x', q3: -1 } }, 'ch01');
    expect(s.answers).toEqual({ q1: 2 });
  });

  it('壊れた値や別章のデータは空データにする', () => {
    expect(normalizeSave(null, 'ch01')).toEqual(createEmptySave('ch01'));
    expect(normalizeSave('x', 'ch01')).toEqual(createEmptySave('ch01'));
    expect(normalizeSave({ chapterId: 'ch99', stepIndex: 3 }, 'ch01')).toEqual(
      createEmptySave('ch01'),
    );
  });

  it('不正な型の項目は既定値に戻す', () => {
    const s = normalizeSave(
      { chapterId: 'ch01', stepIndex: -1, evidenceIds: ['ev-a', 3], cleared: 'yes' },
      'ch01',
    );
    expect(s.stepIndex).toBe(0);
    expect(s.evidenceIds).toEqual(['ev-a']);
    expect(s.cleared).toBe(false);
  });
});

describe('collectEvidence', () => {
  it('第1章の聞き取りと調査の証拠をすべて集める', () => {
    const ids = collectEvidence(chapter).map((e) => e.id);
    expect(ids).toEqual(['ev-repair', 'ev-loan', 'ev-registry', 'ev-documents', 'ev-checklist']);
  });
});
