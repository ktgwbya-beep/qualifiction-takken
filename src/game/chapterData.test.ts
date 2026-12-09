import { describe, expect, it } from 'vitest';
import { SAVE_KEY } from '../config';
import { chapterById, chapterMap, nextPlayableChapter, saveKeyOf } from './chapterData';

describe('章の読み込みと保存キー', () => {
  it('遊べる章はすべて読み込まれている', () => {
    for (const c of chapterMap.filter((c) => c.playable)) expect(chapterById[c.id]?.id).toBe(c.id);
  });
  it('第1章は以前と同じ保存キー、ほかの章は別のキー', () => {
    expect(saveKeyOf('ch01')).toBe(SAVE_KEY);
    expect(saveKeyOf('ch02')).not.toBe(SAVE_KEY);
    expect(saveKeyOf('ch02')).not.toBe(saveKeyOf('ch03'));
  });
  it('次の章は遊べるときだけ返す', () => {
    expect(nextPlayableChapter('ch01')?.id).toBe('ch02');
    const last = chapterMap.filter((c) => c.playable).at(-1)!;
    const after = chapterMap[chapterMap.indexOf(last) + 1];
    if (after && !after.playable) expect(nextPlayableChapter(last.id)).toBeUndefined();
  });
});
