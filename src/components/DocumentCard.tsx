// 書類カード：調査で見つけた証拠を、小さな書類の形で見せる。
// document があれば項目の表、なければ証拠の題名と要約だけを書類風に出す。
import type { Evidence } from '../game/types';

interface Props {
  evidence: Evidence;
  // 調査の場面で「事件ファイルに追加」の印を押すか
  stamp?: boolean;
}

export function DocumentCard({ evidence, stamp = false }: Props) {
  const doc = evidence.document;
  return (
    <figure className="doc-card" aria-label={`書類：${doc?.title ?? evidence.label}`}>
      <figcaption className="doc-title">{doc?.title ?? evidence.label}</figcaption>
      {doc ? (
        <dl className="doc-rows">
          {doc.rows.map((row, i) => (
            <div key={i} className="doc-row">
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="doc-summary">{evidence.summary}</p>
      )}
      {doc?.note && <p className="doc-note">{doc.note}</p>}
      {stamp && <span className="doc-stamp">事件ファイルに追加</span>}
    </figure>
  );
}
