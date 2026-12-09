// src/data/ の章JSON（chapterNN.json）をすべて自動で検証する。章を追加すれば自動で対象になる。
import { describe, expect, it } from 'vitest';
import { computeStoryRefs } from '../game/questionBank';
import { questions, topics } from '../game/questionData';
import { validateChapter } from '../game/validateChapter';
import { validateQuestionBank } from '../game/validateQuestions';
import type { Chapter, ChapterSummary } from '../game/types';
import chapters from './chapters.json';

const files = import.meta.glob<{ default: unknown }>('./chapter[0-9]*.json', { eager: true });
const map = chapters as ChapterSummary[];

describe('章JSONの検証（chapter-validator 観点）', () => {
  it('検証対象の章ファイルが1つ以上ある', () => {
    expect(Object.keys(files).length).toBeGreaterThan(0);
  });

  for (const [path, mod] of Object.entries(files)) {
    it(`${path} にエラーがない`, () => {
      const result = validateChapter(mod.default as Chapter, map);
      if (result.warnings.length > 0) {
        // 分量基準外れなどは失敗にせず、一覧として表示する（人が判断する）
        console.warn(`[${path}] 警告 ${result.warnings.length}件\n- ${result.warnings.join('\n- ')}`);
      }
      expect(result.errors).toEqual([]);
    });
  }

  it('playable な章には章JSONがある', () => {
    const ids = Object.values(files).map((m) => (m.default as Chapter).id);
    for (const c of map.filter((c) => c.playable)) expect(ids).toContain(c.id);
  });
});

describe('問題データの検証', () => {
  it('src/data/questions/ にエラーがない', () => {
    const chaptersData = Object.values(files).map((m) => m.default as Chapter);
    const used = new Set(computeStoryRefs(chaptersData).keys());
    const result = validateQuestionBank(questions, topics, used);
    if (result.warnings.length > 0) {
      console.warn(`[問題データ] 警告 ${result.warnings.length}件\n- ${result.warnings.join('\n- ')}`);
    }
    expect(result.errors).toEqual([]);
  });
});
