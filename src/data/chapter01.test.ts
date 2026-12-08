import { describe, expect, it } from 'vitest';
import chapter from './chapter01.json';
import chapters from './chapters.json';

describe('chapter01 data', () => {
  it('has unique step ids and all 5 phases', () => {
    const ids = chapter.steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const phases = new Set(chapter.steps.map((s) => s.phase));
    expect(phases).toEqual(
      new Set(['導入', '聞き取り', '探索・調査', '解決', '結末・確認']),
    );
  });

  it('questions have 4 options and a valid answerIndex', () => {
    for (const step of chapter.steps) {
      if (step.type === 'question') {
        expect(step.options).toHaveLength(4);
        expect(step.answerIndex).toBeGreaterThanOrEqual(0);
        expect(step.answerIndex).toBeLessThan(4);
        expect(step.explanation?.length ?? 0).toBeGreaterThan(0);
      }
    }
  });

  it('staging fields use known background/character/expression/bgm ids', () => {
    const backgrounds = new Set(['office', 'office-evening', 'room', 'town', 'cityhall']);
    const characters = new Set(['hero', 'azusa', 'yamada', 'fumi', 'president']);
    const expressions = new Set(['normal', 'smile', 'troubled', 'surprised']);
    const bgms = new Set(['bright', 'quiet', 'tense', 'warm']);
    const check = (o: Record<string, unknown>) => {
      if ('background' in o) expect(backgrounds.has(o.background as string)).toBe(true);
      if ('character' in o) expect(characters.has(o.character as string)).toBe(true);
      if ('expression' in o) expect(expressions.has(o.expression as string)).toBe(true);
      if ('bgm' in o) expect(bgms.has(o.bgm as string)).toBe(true);
    };
    for (const step of chapter.steps) {
      check(step as Record<string, unknown>);
      if (step.type === 'dialogue') {
        for (const line of step.lines ?? []) {
          check(line as Record<string, unknown>);
          // 会話行には立ち絵指定を必須にする（サウンドノベル演出）
          expect(line).toHaveProperty('character');
        }
      }
      if (step.type === 'explore') {
        for (const spot of step.spots ?? []) check(spot as Record<string, unknown>);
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
