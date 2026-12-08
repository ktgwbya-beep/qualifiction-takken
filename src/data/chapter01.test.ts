import { describe, expect, it } from 'vitest';
import chapter from './chapter01.json';
import chapters from './chapters.json';
import { bank } from '../game/questionData';

describe('chapter01 data', () => {
  it('has unique step ids and all 5 phases', () => {
    const ids = chapter.steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const phases = new Set(chapter.steps.map((s) => s.phase));
    expect(phases).toEqual(
      new Set(['導入', '聞き取り', '探索・調査', '解決', '結末・確認']),
    );
  });

  it('question steps point to existing questions in the question bank', () => {
    for (const step of chapter.steps) {
      if (step.type === 'question') {
        const q = bank.get(step.questionId ?? '');
        expect(q, step.id).toBeDefined();
        expect(q!.choices).toHaveLength(4);
        expect(q!.explanation.summary.length).toBeGreaterThan(0);
      }
    }
  });

  it('is marked as unreviewed draft', () => {
    expect(chapter.reviewed).toBe(false);
    expect(chapter.draftNotice).toContain('監修前ドラフト');
  });
});

describe('chapter map', () => {
  it('has 14 chapters plus finale, only ch01 playable', () => {
    expect(chapters).toHaveLength(15);
    expect(chapters.filter((c) => c.playable)).toHaveLength(1);
  });
});
