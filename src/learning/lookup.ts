// 「詳しく調べる」のリンクを作る。条文（e-Gov法令検索）と、ネット検索。
// 法令名 → e-Gov の法令ID と条文の位置は src/data/lawLinks.json（scripts/build-law-links.py で作る）。
import lawLinks from '../data/lawLinks.json';
import lookup from '../data/lookup.json';

export interface LawLink {
  law: string; // 問題データでの書き方（例：宅建業法）
  article: string | null; // 例：34条の2。法令全体なら null
  label: string; // 画面に出す名前（例：宅地建物取引業法 34条の2）
  url: string;
}

type LawEntry = { id: string; title: string; anchors: Record<string, string> };
const LAWS = lawLinks.laws as Record<string, LawEntry>;
const NAMES = Object.keys(LAWS).sort((a, b) => b.length - a.length);

/** 出典（lawRefs）から、e-Gov の条文へのリンクを作る。判例・告示など e-Gov にないものは出さない */
export function lawLinksOf(lawRefs: string[]): LawLink[] {
  const out: LawLink[] = [];
  const seen = new Set<string>();
  let prev: string | null = null;
  const push = (law: string, article: string | null, key: string | null) => {
    const entry = LAWS[law];
    const id = `${law}:${article ?? ''}`;
    if (seen.has(id)) return;
    seen.add(id);
    const anchor = key ? entry.anchors[key] : undefined;
    out.push({
      law,
      article,
      label: article ? `${entry.title} ${article}` : entry.title,
      url: `${lawLinks.baseUrl}${entry.id}${anchor ? `#${anchor}` : ''}`,
    });
  };
  for (const ref of lawRefs) {
    for (const raw of ref.split('、')) {
      const part = raw.replace(/（[^）]*）/g, '').trim();
      let law = NAMES.find((n) => part.startsWith(n)) ?? null;
      let rest = law ? part.slice(law.length) : '';
      if (!law && part.startsWith('同法') && prev) {
        const base: string = prev;
        const full: string = base + part.slice(2);
        law = NAMES.find((n) => n.startsWith(base) && full.startsWith(n)) ?? null;
        rest = law ? full.slice(law.length) : '';
      }
      if (!law) continue;
      prev = law.replace(/(施行令|施行規則)$/, '');
      const articles = [...rest.matchAll(/(附則)?(\d+)条((?:の\d+)*)/g)];
      if (articles.length === 0) push(law, null, null);
      for (const m of articles) {
        const text = `${m[1] ?? ''}${m[2]}条${m[3]}`;
        push(law, text, m[1] ? null : m[2] + m[3].replace(/の/g, '_'));
      }
    }
  }
  return out;
}

/** ネット検索のリンク（例：「宅建 媒介契約の規制」） */
export function searchUrl(words: string): string {
  return lookup.searchBaseUrl + encodeURIComponent(`${lookup.searchPrefix} ${words}`.trim());
}
