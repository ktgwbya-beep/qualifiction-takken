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
  attemptStatus,
  keepTwoIds,
  presentStatus,
  recordPresentAttempt,
  firstWrongSlot,
  lockedCardCount,
  orderStatus,
  recordOrderAttempt,
  hintedQuestionCount,
  twoChoiceKeep,
  takeHint,
  choiceOrder,
  isFirstTryCorrect,
  storyScore,
  recordAttempt,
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

describe('recordAttempt / isMastered', () => {
  // 引数：保存データ, ステップID, 選んだ番号, 正解の番号, 確認問題か
  it('1回目の答えで成績を数え、物語内の問題と確認問題を分ける', () => {
    let s = createEmptySave('ch01');
    s = recordAttempt(s, 'q1', 0, 0, false);
    s = recordAttempt(s, 'q2', 1, 0, true);
    s = recordAttempt(s, 'q3', 2, 2, true);
    expect(s.answeredCount).toBe(3);
    expect(s.correctCount).toBe(2);
    expect(s.confirmationTotal).toBe(2);
    expect(s.confirmationCorrect).toBe(1);
    // 物語内だけの成績は、確認問題を除いた 1問中1問
    expect(storyScore(s)).toEqual({ correct: 1, total: 1 });
  });

  it('物語内の問題は、誤答のあと正解するまで再挑戦でき、再挑戦の正解は成績に数えない', () => {
    let s = recordAttempt(createEmptySave('ch01'), 'q1', 1, 0, false);
    expect(attemptStatus(s, 'q1', 0, false)).toBe('retry');
    s = recordAttempt(s, 'q1', 2, 0, false);
    s = recordAttempt(s, 'q1', 0, 0, false);
    expect(s.attempts.q1).toEqual([1, 2, 0]);
    expect(attemptStatus(s, 'q1', 0, false)).toBe('solved');
    expect(s.answeredCount).toBe(1);
    expect(s.correctCount).toBe(0);
    expect(isFirstTryCorrect(s, 'q1', 0)).toBe(false);
  });

  it('正解したあとの回答は記録しない（再読み込み後の二重回答防止）', () => {
    let s = recordAttempt(createEmptySave('ch01'), 'q1', 0, 0, false);
    s = recordAttempt(s, 'q1', 2, 0, false);
    expect(s.attempts.q1).toEqual([0]);
    expect(s.answeredCount).toBe(1);
  });

  it('確認問題は1回だけ。2回目は記録しない', () => {
    let s = recordAttempt(createEmptySave('ch01'), 'c1', 1, 0, true);
    expect(attemptStatus(s, 'c1', 0, true)).toBe('finished');
    s = recordAttempt(s, 'c1', 0, 0, true);
    expect(s.attempts.c1).toEqual([1]);
    expect(s.confirmationTotal).toBe(1);
    expect(s.confirmationCorrect).toBe(0);
  });

  it('未回答なら unanswered', () => {
    expect(attemptStatus(createEmptySave('ch01'), 'q1', 0, false)).toBe('unanswered');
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
  it('旧形式（attempts・visitedSpotIds なし）の保存データも読める', () => {
    const s = normalizeSave({ chapterId: 'ch01', stepIndex: 4, evidenceIds: ['ev-a'] }, 'ch01');
    expect(s.stepIndex).toBe(4);
    expect(s.attempts).toEqual({});
    expect(s.visitedSpotIds).toEqual([]);
  });

  it('前の形式の answers（1回分の回答）を attempts に読み替える', () => {
    const s = normalizeSave({ chapterId: 'ch01', answers: { q1: 2, q2: 'x', q3: -1 } }, 'ch01');
    expect(s.attempts).toEqual({ q1: [2] });
  });

  it('attempts の不正な値は捨てる', () => {
    const s = normalizeSave(
      { chapterId: 'ch01', attempts: { q1: [1, 'x', 0], q2: 'x', q3: [] } },
      'ch01',
    );
    expect(s.attempts).toEqual({ q1: [1, 0] });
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

describe('ヒント', () => {
  it('1段階ずつ進み、3で止まる', () => {
    let s = createEmptySave('ch01');
    for (let i = 0; i < 5; i++) s = takeHint(s, 'q1', false);
    expect(s.hintsUsed.q1).toBe(3);
  });

  it('正解済みの問題ではヒントは進まない', () => {
    const s = takeHint(createEmptySave('ch01'), 'q1', true);
    expect(s.hintsUsed.q1).toBeUndefined();
  });

  it('ヒントは成績を減らさず、使った問題の数だけ数える', () => {
    let s = takeHint(takeHint(createEmptySave('ch01'), 'q1', false), 'q2', false);
    s = recordAttempt(s, 'q1', 0, 0, false);
    expect(s.correctCount).toBe(1);
    expect(hintedQuestionCount(s)).toBe(2);
  });

  it('2択化：正解と、まだ選んでいない誤答のうち一番小さい番号を残す', () => {
    expect(twoChoiceKeep([], 2, 4)).toEqual([0, 2]);
    expect(twoChoiceKeep([0], 2, 4)).toEqual([1, 2]);
    expect(twoChoiceKeep([0, 1, 3], 2, 4)).toEqual([2, 3]);
  });

  it('保存データの hintsUsed の不正な値は捨て、3を超える値は3にする', () => {
    const s = normalizeSave({ chapterId: 'ch01', hintsUsed: { a: 2, b: 'x', c: 0, d: 9 } }, 'ch01');
    expect(s.hintsUsed).toEqual({ a: 2, d: 3 });
  });
});

describe('手順組み立て', () => {
  const answer = ['a', 'b', 'c', 'd'];

  it('最初に間違えた位置を返す', () => {
    expect(firstWrongSlot(['a', 'c', 'b', 'd'], answer)).toBe(1);
    expect(firstWrongSlot(answer, answer)).toBe(-1);
  });

  it('1回目で成績を数え、誤答のあと正解するまで再挑戦できる', () => {
    let s = recordOrderAttempt(createEmptySave('ch01'), 'o1', ['b', 'a', 'c', 'd'], answer);
    expect(orderStatus(s.orderAttempts.o1, answer)).toBe('retry');
    s = recordOrderAttempt(s, 'o1', answer, answer);
    expect(orderStatus(s.orderAttempts.o1, answer)).toBe('solved');
    expect(s.answeredCount).toBe(1);
    expect(s.correctCount).toBe(0);
  });

  it('正解済みなら記録しない', () => {
    let s = recordOrderAttempt(createEmptySave('ch01'), 'o1', answer, answer);
    s = recordOrderAttempt(s, 'o1', ['d', 'c', 'b', 'a'], answer);
    expect(s.orderAttempts.o1).toEqual([answer]);
    expect(s.correctCount).toBe(1);
  });

  it('ヒント3で固定する枚数', () => {
    expect(lockedCardCount(4)).toBe(2);
    expect(lockedCardCount(3)).toBe(1);
  });

  it('保存データの orderAttempts の不正な値は捨てる', () => {
    const s = normalizeSave(
      { chapterId: 'ch01', orderAttempts: { o1: [['a', 'b'], ['a', 1], 'x'], o2: 'x' } },
      'ch01',
    );
    expect(s.orderAttempts).toEqual({ o1: [['a', 'b']] });
  });
});

describe('証拠提示', () => {
  it('1回目で成績を数え、誤答のあと正解するまで再挑戦できる。正解後は記録しない', () => {
    let s = recordPresentAttempt(createEmptySave('ch01'), 'p1', 'ev-a', 'ev-b');
    expect(presentStatus(s.presentAttempts.p1, 'ev-b')).toBe('retry');
    s = recordPresentAttempt(s, 'p1', 'ev-b', 'ev-b');
    s = recordPresentAttempt(s, 'p1', 'ev-c', 'ev-b');
    expect(s.presentAttempts.p1).toEqual(['ev-a', 'ev-b']);
    expect(presentStatus(s.presentAttempts.p1, 'ev-b')).toBe('solved');
    expect(s.answeredCount).toBe(1);
    expect(s.correctCount).toBe(0);
  });

  it('2択化：正解と、まだ選んでいない候補の先頭を、元の並び順で残す', () => {
    expect(keepTwoIds(['a', 'b', 'c', 'd'], [], 'c')).toEqual(['a', 'c']);
    expect(keepTwoIds(['a', 'b', 'c', 'd'], ['a'], 'c')).toEqual(['b', 'c']);
    expect(keepTwoIds(['a', 'b', 'c'], ['a', 'b'], 'c')).toEqual(['b', 'c']);
  });

  it('保存データの presentAttempts の不正な値は捨てる', () => {
    const s = normalizeSave({ chapterId: 'ch01', presentAttempts: { p1: ['a', 1], p2: 'x' } }, 'ch01');
    expect(s.presentAttempts).toEqual({ p1: ['a'] });
  });
});

describe('choiceOrder（選択肢の並べ替え）', () => {
  it('1回目もデータの並びのままにしない（正解の位置が先頭に固まらない）', () => {
    for (const id of ['resolve-1', 'resolve-2', 'q-a', 'q-b']) {
      const order = choiceOrder(id, 0, 4);
      expect([...order].sort()).toEqual([0, 1, 2, 3]);
      expect(order).not.toEqual([0, 1, 2, 3]);
    }
  });

  it('多くのステップで、元の1番目（正解）が画面の1番目以外にも散らばる', () => {
    const firstPos = Array.from({ length: 100 }, (_, i) => choiceOrder(`step-${i}`, 0, 4).indexOf(0));
    for (const pos of [0, 1, 2, 3]) expect(firstPos.filter((p) => p === pos).length).toBeGreaterThan(10);
  });

  it('同じステップ・同じ回数なら毎回同じ並び（再読み込みしても変わらない）', () => {
    expect(choiceOrder('resolve-1', 1, 4)).toEqual(choiceOrder('resolve-1', 1, 4));
  });

  it('どの回も、4つの番号を1回ずつ含み、直前の回と並びが違う', () => {
    for (const id of ['resolve-1', 'resolve-2', 'resolve-3', 'x']) {
      for (let n = 1; n <= 20; n++) {
        const order = choiceOrder(id, n, 4);
        expect([...order].sort()).toEqual([0, 1, 2, 3]);
        expect(order).not.toEqual(choiceOrder(id, n - 1, 4));
      }
    }
  });
});

describe('collectEvidence', () => {
  it('第1章の聞き取りと調査の証拠をすべて集める', () => {
    const ids = collectEvidence(chapter).map((e) => e.id);
    expect(ids).toEqual(['ev-repair', 'ev-loan', 'ev-owner', 'ev-registry', 'ev-documents', 'ev-checklist']);
  });
});
