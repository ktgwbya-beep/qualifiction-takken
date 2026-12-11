// 解説の下に出す「詳しく調べる」。条文・ネット検索・公式の案内へのリンク（別のタブで開く）
import lookup from '../data/lookup.json';
import { lawLinksOf, searchUrl } from '../learning/lookup';

interface Props {
  lawRefs: string[];
  // 論点の名前（例：媒介契約の規制）。ネット検索の言葉に使う
  topicNames: string[];
}

export function LookupLinks({ lawRefs, topicNames }: Props) {
  const laws = lawLinksOf(lawRefs);
  return (
    <details className="lookup">
      <summary>{lookup.heading}</summary>
      <p className="note">{lookup.intro}</p>
      {laws.length > 0 && (
        <>
          <h4>{lookup.lawLabel}</h4>
          <ul>
            {laws.map((l) => (
              <li key={l.url + l.label}>
                <a href={l.url} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <h4>{lookup.searchLabel}</h4>
      <ul>
        {topicNames.map((t) => (
          <li key={t}>
            <a href={searchUrl(t)} target="_blank" rel="noopener noreferrer">
              「{lookup.searchPrefix} {t}」で検索
            </a>
          </li>
        ))}
      </ul>
      <h4>{lookup.officialLabel}</h4>
      <ul>
        {lookup.official.map((o) => (
          <li key={o.url}>
            <a href={o.url} target="_blank" rel="noopener noreferrer">
              {o.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
