import { describe, expect, it } from 'vitest';
import { HERO_NAME_MAX, displaySpeaker, normalizeHeroName } from './heroName';

describe('主人公の名前', () => {
  it('空白を整え、長すぎる名前は切り、空なら「主人公」', () => {
    expect(normalizeHeroName('  青空  太郎 ')).toBe('青空 太郎');
    expect(normalizeHeroName('あ'.repeat(30))).toHaveLength(HERO_NAME_MAX);
    expect(normalizeHeroName('   ')).toBe('主人公');
    expect(normalizeHeroName(null)).toBe('主人公');
  });

  it('話者名「主人公」だけを置きかえる', () => {
    expect(displaySpeaker('主人公', 'ひかり')).toBe('ひかり');
    expect(displaySpeaker('三島 梓（先輩）', 'ひかり')).toBe('三島 梓（先輩）');
    expect(displaySpeaker(undefined, 'ひかり')).toBeUndefined();
  });
});
