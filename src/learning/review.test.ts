import { describe, expect, it } from 'vitest';
import {
  INTERVAL_DAYS,
  MAX_LEVEL,
  createReviewState,
  dueItems,
  masteredCount,
  nextDueAt,
  nextLevel,
  normalizeReviewState,
  recordResult,
  startOfDay,
} from './review';

const DAY = 24 * 60 * 60 * 1000;
// 2026-12-09 15:00（端末の時刻）
const NOW = new Date(2026, 11, 9, 15, 0, 0).getTime();
const ok = { correct: true, hinted: false, ms: 5000, source: 'story' as const };
const ng = { correct: false, hinted: false, ms: 5000, source: 'confirmation' as const };

describe('nextLevel（習熟度の上げ下げ）', () => {
  it('正解で上がり、誤答で0に戻り、ヒント使用で1つ下がる。0〜4に収まる', () => {
    expect(nextLevel(0, ok)).toBe(1);
    expect(nextLevel(MAX_LEVEL, ok)).toBe(MAX_LEVEL);
    expect(nextLevel(3, ng)).toBe(0);
    expect(nextLevel(2, { correct: true, hinted: true })).toBe(1);
    expect(nextLevel(0, { correct: true, hinted: true })).toBe(0);
  });
});

describe('recordResult / dueItems（いつ出すか）', () => {
  it('間隔は企画書の目安（今日／翌日／3日後／1週間後／2週間後）', () => {
    expect(INTERVAL_DAYS).toEqual([0, 1, 3, 7, 14]);
  });

  it('誤答した問題は今日のうちに出る。正解した問題は翌日の0時から出る', () => {
    let s = recordResult(createReviewState(), 'q-wrong', ng, NOW);
    s = recordResult(s, 'q-right', ok, NOW);
    expect(dueItems(s, NOW).map((i) => i.questionId)).toEqual(['q-wrong']);
    const tomorrow = startOfDay(NOW) + DAY;
    expect(s.items['q-right'].dueAt).toBe(tomorrow);
    expect(dueItems(s, tomorrow - 1).map((i) => i.questionId)).toEqual(['q-wrong']);
    expect(dueItems(s, tomorrow).map((i) => i.questionId)).toEqual(['q-wrong', 'q-right']);
    expect(nextDueAt(recordResult(s, 'q-wrong', ok, NOW), NOW)).toBe(tomorrow);
  });

  it('続けて正解すると間隔がのび、3回で習得、誤答で最初からになる', () => {
    let s = createReviewState();
    let t = NOW;
    const gaps: number[] = [];
    for (let i = 0; i < 4; i++) {
      s = recordResult(s, 'q', ok, t);
      gaps.push(Math.round((s.items.q.dueAt - startOfDay(t)) / DAY));
      t = s.items.q.dueAt;
    }
    expect(gaps).toEqual([1, 3, 7, 14]);
    expect(masteredCount(s)).toBe(1);
    s = recordResult(s, 'q', ng, t);
    expect(s.items.q.level).toBe(0);
    expect(masteredCount(s)).toBe(0);
    expect(s.items.q.history).toHaveLength(5);
  });

  it('習熟度の低いものから出す', () => {
    let s = recordResult(createReviewState(), 'a', ok, NOW - 3 * DAY);
    s = recordResult(s, 'b', ng, NOW - DAY);
    expect(dueItems(s, NOW).map((i) => i.questionId)).toEqual(['b', 'a']);
  });
});

describe('normalizeReviewState（保存データの読み直し）', () => {
  it('壊れた値は捨て、範囲外の習熟度は直す', () => {
    const s = normalizeReviewState({
      items: { a: { level: 9, dueAt: 1 }, b: { level: 'x' }, c: null },
    });
    expect(Object.keys(s.items)).toEqual(['a']);
    expect(s.items.a.level).toBe(MAX_LEVEL);
    expect(normalizeReviewState('broken').items).toEqual({});
  });
});
