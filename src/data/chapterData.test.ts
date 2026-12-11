import { describe, expect, it } from 'vitest';
import chapters from './chapters.json';
import { bank } from '../game/questionData';
import { BACKGROUND_IDS, BGM_MOODS, CHARACTER_IDS, EXPRESSIONS } from '../game/staging';
import type { Chapter } from '../game/types';

// src/data/chapterNN.json をすべて対象にする（章を足すと自動でテストされる）
const files = import.meta.glob<{ default: unknown }>('./chapter[0-9]*.json', { eager: true });
const all = Object.entries(files).map(([path, m]) => [path, m.default as Chapter] as const);

for (const [path, chapter] of all) describe(`${path} data`, () => {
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

  it('staging fields use known background/character/expression/bgm ids', () => {
    const backgrounds = new Set<string>(BACKGROUND_IDS);
    const characters = new Set<string>(CHARACTER_IDS);
    const expressions = new Set<string>(EXPRESSIONS);
    const bgms = new Set<string>(BGM_MOODS);
    const check = (o: Record<string, unknown>) => {
      if ('background' in o) expect(backgrounds.has(o.background as string)).toBe(true);
      if ('character' in o) expect(characters.has(o.character as string)).toBe(true);
      if ('expression' in o) expect(expressions.has(o.expression as string)).toBe(true);
      if ('bgm' in o) expect(bgms.has(o.bgm as string)).toBe(true);
    };
    for (const step of chapter.steps) {
      check(step as unknown as Record<string, unknown>);
      if (step.type === 'dialogue') {
        for (const line of step.lines ?? []) {
          check(line as unknown as Record<string, unknown>);
          // 会話行には立ち絵指定を必須にする（姿の見えない話者は offscreen: true）
          if (!('offscreen' in line)) expect(line, `${step.id}: ${line.text}`).toHaveProperty('character');
        }
      }
      if (step.type === 'explore') {
        for (const spot of step.spots ?? []) check(spot as unknown as Record<string, unknown>);
      }
    }
  });

  it('is marked as reviewed by the author (no draft wording)', () => {
    expect(chapter.reviewed).toBe(true);
    expect(chapter.draftNotice).not.toContain('監修前ドラフト');
  });
});

describe('chapter map', () => {
  it('has 14 chapters plus finale, and playable chapters are exactly the ones with chapter JSON', () => {
    expect(chapters).toHaveLength(15);
    expect(chapters.filter((c) => c.playable).map((c) => c.id).sort()).toEqual(all.map(([, c]) => c.id).sort());
  });
});
