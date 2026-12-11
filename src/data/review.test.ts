// 後日談（復習）の台詞データの検証
import { describe, expect, it } from 'vitest';
import review from './review.json';
import topics from './questions/takken/topics.json';
import { CHARACTER_IDS, BACKGROUND_IDS, EXPRESSIONS } from '../game/staging';
import { FORBIDDEN_PHRASES } from '../game/validateChapter';

type Line = { speaker: string; text: string; character?: string; expression?: string };
const scenes = [...Object.values(review.topics), review.default];
const allLines: Line[] = [...scenes.flatMap((s) => s.lines), ...review.empty, ...review.end];

describe('review.json（後日談の台詞）', () => {
  it('監修済みで、ドラフト表記は残っていない', () => {
    expect(review.reviewed).toBe(true);
    expect(review.draftNotice).not.toContain('監修前ドラフト');
  });

  it('論点コードは topics.json にあるもの', () => {
    const codes = new Set(topics.map((t) => t.code));
    for (const code of Object.keys(review.topics)) expect(codes.has(code), code).toBe(true);
  });

  it('背景・立ち絵・表情は既知のIDで、台詞は空でなく、禁止表現がない', () => {
    for (const s of scenes) expect(BACKGROUND_IDS).toContain(s.background);
    for (const l of allLines) {
      expect(l.speaker.trim(), l.text).not.toBe('');
      expect(l.text.trim()).not.toBe('');
      expect(CHARACTER_IDS, l.text).toContain(l.character);
      if (l.expression) expect(EXPRESSIONS).toContain(l.expression);
      for (const p of FORBIDDEN_PHRASES) expect(l.text).not.toContain(p);
    }
  });
});
