import { describe, expect, it } from 'vitest';
import assets from '../data/imageAssets.json';
import { EXPRESSIONS } from './staging';

const ALL = ['hero', 'azusa', 'yamada', 'fumi', 'president', 'sasaki', 'tamura', 'sakura', 'haruto', 'kuroda', 'nakai'];
// public/ の立ち絵ファイル名の一覧（ビルド道具の機能で集める）
const files = Object.keys(import.meta.glob('/public/images/characters/*.webp'));
const existsSync = (f: string) => files.includes(`/${f}`);
const missingExpressions: Record<string, string[]> = assets.missingExpressions ?? {};

describe('立ち絵の画像ファイル', () => {
  it('画像を使う人は、使う表情の画像がそろっている', () => {
    expect(files.length).toBeGreaterThan(0);
    const lacking: string[] = [];
    for (const id of ALL.filter((c) => !(assets.missingCharacters as string[]).includes(c))) {
      for (const e of EXPRESSIONS) {
        if (missingExpressions[id]?.includes(e)) continue;
        const f = `public/images/characters/${id}-${e}.webp`;
        if (!existsSync(f)) lacking.push(f);
      }
      if (missingExpressions[id] && !existsSync(`public/images/characters/${id}-normal.webp`)) lacking.push(`${id}-normal（代わりの画像）`);
    }
    expect(lacking).toEqual([]);
  });
});
