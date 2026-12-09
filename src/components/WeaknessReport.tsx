// 弱点レポートの画面。計算は src/learning/weakness.ts。ここは表示と「特訓」の入口だけ。
import type { ReactNode } from 'react';
import reviewJson from '../data/review.json';
import { questions, subjects, topics } from '../game/questionData';
import { HISTORY_LIMIT, MASTERED_LEVEL, SESSION_SIZE, type ReviewState } from '../learning/review';
import { buildWeaknessReport, drillQuestions, type Stats, type TopicReport } from '../learning/weakness';
import type { CharacterId, Expression } from '../game/types';
import { Stage } from './Stage';
import TextBox from './TextBox';

interface Line {
  speaker: string;
  character: CharacterId;
  expression: Expression;
  text: string;
}
const text = (reviewJson as unknown as { report: { title: string; intro: Line; empty: Line; drillTitle: string } })
  .report;

const TOP_BAR_HEIGHT = 52;

const percent = (s: Stats) => (s.accuracy === null ? '—' : `${Math.round(s.accuracy * 100)}%`);

function Meter({ stats, label }: { stats: Stats; label: string }) {
  const width = stats.accuracy === null ? 0 : Math.round(stats.accuracy * 100);
  return (
    <div className="meter" role="img" aria-label={`${label} 正答率 ${percent(stats)}`}>
      <span className={`meter-fill${width < 60 ? ' low' : ''}`} style={{ width: `${width}%` }} />
    </div>
  );
}

function StatLine({ s }: { s: Stats }) {
  return (
    <p className="stat-line">
      正答率 <strong>{percent(s)}</strong>
      <span>
        （{s.correct} / {s.answers}回）
      </span>
      <span>
        習得 {s.mastered} / {s.questionCount}問
      </span>
    </p>
  );
}

function remainingText(s: Stats) {
  if (s.remainingQuestions === 0) return '習得ずみ';
  return `習得まで あと${s.remainingQuestions}問（ヒントなしの正解 あと${s.remainingCorrect}回が目安）`;
}

interface Props {
  review: ReviewState;
  topBar: ReactNode;
  onDrill: (drill: { title: string; questionIds: string[] }) => void;
  onExit: () => void;
}

export function WeaknessReport({ review, topBar, onDrill, onExit }: Props) {
  const report = buildWeaknessReport(review, questions, topics, subjects);
  const empty = report.total.answers === 0;
  const line = empty ? text.empty : text.intro;
  const drill = (t: TopicReport) =>
    onDrill({ title: `${text.drillTitle}：${t.name}`, questionIds: drillQuestions(t, review, SESSION_SIZE) });

  return (
    <Stage
      headerHeight={TOP_BAR_HEIGHT}
      scene={{ background: 'office', characters: [{ id: line.character, expression: line.expression, active: true }] }}
    >
      {topBar}
      <section className="overlay report-panel" aria-label={text.title}>
        <h2>{text.title}</h2>
        <section className="card">
          <h3>全体</h3>
          <StatLine s={report.total} />
          <Meter stats={report.total} label="全体" />
          <p className="note">{remainingText(report.total)}</p>
        </section>

        {report.weakTopics.length > 0 && (
          <section className="card weak">
            <h3>特訓のおすすめ（正答率の低い順）</h3>
            <ol className="weak-list">
              {report.weakTopics.slice(0, 3).map((t) => (
                <li key={t.code}>
                  <span>
                    {t.name}：<strong>{percent(t)}</strong>
                  </span>
                  <button className="small-button drill" onClick={() => drill(t)}>
                    特訓する
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}

        {report.subjects.map((s) => (
          <section className="card" key={s.code}>
            <h3>{s.name}</h3>
            <StatLine s={s} />
            <Meter stats={s} label={s.name} />
            <ul className="topic-list">
              {s.topics.map((t) => (
                <li key={t.code}>
                  <p className="topic-name">{t.name}</p>
                  <StatLine s={t} />
                  <Meter stats={t} label={t.name} />
                  <p className="note">{remainingText(t)}</p>
                  {t.remainingQuestions > 0 && (
                    <button className="drill" onClick={() => drill(t)}>
                      この論点を特訓する（{Math.min(SESSION_SIZE, t.questionCount)}問）
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="note">
          正答率は、問題ごとに最近{HISTORY_LIMIT}回までの答えで計算しています。習得＝習熟度{MASTERED_LEVEL}以上。
          ヒントを使った正解は正答率には数えますが、習熟度は1つ下がります。
        </p>
        <button className="primary" onClick={onExit}>
          章選択へ
        </button>
      </section>
      <TextBox speaker={line.speaker} text={line.text} />
    </Stage>
  );
}
