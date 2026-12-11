import { describe, expect, it } from 'vitest';
import { questions } from '../game/questionData';
import { lawLinksOf, searchUrl } from './lookup';

describe('詳しく調べる（条文へのリンク）', () => {
  it('法令名と条から、e-Gov の条文の位置へのリンクを作る', () => {
    const [l] = lawLinksOf(['宅建業法34条の2第3項・4項']);
    expect(l.label).toBe('宅地建物取引業法 34条の2');
    expect(l.url).toBe('https://laws.e-gov.go.jp/law/327AC1000000176#Mp-Ch_5-Se_1-At_34_2');
  });

  it('「・」で並んだ条をそれぞれリンクにし、「同法」は前の法令として読む', () => {
    const links = lawLinksOf(['国土利用計画法23条、同法施行令6条']);
    expect(links.map((l) => l.label)).toEqual(['国土利用計画法 23条', '国土利用計画法施行令 6条']);
    expect(lawLinksOf(['地方税法343条1項・359条']).map((l) => l.article)).toEqual(['343条', '359条']);
  });

  it('附則は法令のページへ、判例や告示はリンクにしない', () => {
    const [l] = lawLinksOf(['地方税法附則11条の2']);
    expect(l.article).toBe('附則11条の2');
    expect(l.url).not.toContain('#');
    expect(lawLinksOf(['時効完成後の第三者に関する判例（監修確認待ち）'])).toEqual([]);
  });

  it('全問題の出典で、条のリンク先がそろっている（附則以外）', () => {
    for (const q of questions) {
      for (const l of lawLinksOf(q.source.lawRefs)) {
        if (l.article && !l.article.startsWith('附則')) expect(l.url, `${q.id} ${l.label}`).toContain('#Mp-');
      }
    }
  });

  it('ネット検索の言葉は「宅建」＋論点名', () => {
    expect(searchUrl('媒介契約の規制')).toBe('https://www.google.com/search?q=' + encodeURIComponent('宅建 媒介契約の規制'));
  });
});
