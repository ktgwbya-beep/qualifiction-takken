// 本番形式の模試の画面。物語の演出は入れず、静かな画面にする（企画書 第20章）。
// 出題・採点・時間の計算は src/learning/mock.ts。問題数・時間は src/data/mockExam.json の仮の値。
import { useEffect, useState, type ReactNode } from 'react';
import mockExam from '../data/mockExam.json';
import { bank, questions, subjects, topicNameOf } from '../game/questionData';
import type { SeName } from '../audio/sound';
import type { SubjectCode } from '../game/types';
import type { ReviewResult } from '../learning/review';
import {
  MOCK_KEY,
  formatClock,
  normalizeMock,
  pickMockQuestions,
  remainingMs,
  scoreMock,
  startMock,
  type MockSession,
} from '../learning/mock';
import { DraftNote } from './DraftNote';
import { LookupLinks } from './LookupLinks';

function loadMock(): MockSession | null {
  try {
    const raw = localStorage.getItem(MOCK_KEY);
    return raw ? normalizeMock(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

const percent = (c: number, t: number) => (t > 0 ? `${Math.round((c / t) * 100)}%` : '—');

interface Props {
  topBar: ReactNode;
  onRecord: (questionId: string, r: ReviewResult) => void;
  onExit: () => void;
  se: (name: SeName) => void;
}

export function MockExam({ topBar, onRecord, onExit, se }: Props) {
  const [session, setSession] = useState<MockSession | null>(loadMock);
  const [index, setIndex] = useState(0);
  const [showList, setShowList] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      if (session) localStorage.setItem(MOCK_KEY, JSON.stringify(session));
    } catch {
      // 保存できなくても続けられる
    }
  }, [session]);

  const active = !!session && session.finishedAt === null;
  // 残り時間を1秒ごとに数える
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [active]);

  // 解答を終える。答えた問題は後日談（復習）の記録にも入れる。
  // 答えなかった問題は点数では不正解だが、記録には入れない（時間切れで後日談があふれないように）
  const finish = (s: MockSession, at: number) => {
    s.questionIds.forEach((id, i) => {
      const q = bank.get(id);
      if (!q || s.answers[i] === null) return;
      onRecord(id, { correct: s.answers[i] === q.answerIndex, hinted: false, ms: 0, source: 'mock' });
    });
    setSession({ ...s, finishedAt: at });
    setConfirming(false);
    setShowList(false);
  };

  const left = session && active ? remainingMs(session, now) : 0;
  useEffect(() => {
    if (session && active && left <= 0) finish(session, session.startedAt + session.minutes * 60_000);
    // finish は毎回作り直されるので、時間切れになったときだけ動かす
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0, active]);

  const begin = () => {
    se('select');
    const t = Date.now();
    const ids = pickMockQuestions(
      questions,
      subjects.map((s) => s.code),
      mockExam.questionCount,
      t,
      mockExam.subjectCounts as Partial<Record<SubjectCode, number>>,
    );
    setSession(startMock(ids, mockExam.minutes, t));
    setIndex(0);
    setNow(t);
  };

  // ---- はじめの画面 ----
  if (!session) return intro();

  function intro() {
    return (
      <main className="stage mock-stage">
        {topBar}
        <section className="panel mock-panel" aria-label={mockExam.title}>
          <h1>{mockExam.title}</h1>
          <p>
            {Math.min(mockExam.questionCount, questions.length)}問・{mockExam.minutes}分
          </p>
          <p className="note">{mockExam.note}</p>
          <p className="note">物語の演出は出しません。途中でやめても、次に開くと続きから解けます。</p>
          <button className="primary" onClick={begin}>
            模試を始める
          </button>
          <button onClick={onExit}>章選択へ</button>
        </section>
      </main>
    );
  }

  // ---- 結果 ----
  if (!active) {
    const score = scoreMock(session, (id) => bank.get(id), subjects);
    return (
      <main className="stage mock-stage">
        {topBar}
        <section className="panel mock-panel" aria-label="模試の結果">
          <h1>模試の結果</h1>
          <p className="mock-score">
            <strong>
              {score.correct} / {score.total}
            </strong>
            問 正解（{percent(score.correct, score.total)}）
          </p>
          {score.unanswered > 0 && <p className="note">答えなかった問題：{score.unanswered}問（不正解として数えています）</p>}
          <p className="note">合否の判定は出しません。試験の形式が確定してから検討します。</p>
          <table className="mock-table">
            <thead>
              <tr>
                <th>科目</th>
                <th>正解</th>
                <th>正答率</th>
              </tr>
            </thead>
            <tbody>
              {score.bySubject.map((b) => (
                <tr key={b.code}>
                  <td>{b.name}</td>
                  <td>
                    {b.correct} / {b.total}
                  </td>
                  <td>{percent(b.correct, b.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {score.wrongIds.length > 0 && (
            <section className="card">
              <h2>まちがえた問題（{score.wrongIds.length}問）</h2>
              <p className="note">答えた問題は後日談（復習）に入りました。</p>
              {score.wrongIds.map((id) => {
                const q = bank.get(id)!;
                const i = session.questionIds.indexOf(id);
                const mine = session.answers[i];
                return (
                  <details key={id} className="mock-review">
                    <summary>
                      問{i + 1}：{q.stem}
                    </summary>
                    <p>
                      正解：{q.choices[q.answerIndex]}
                      <br />
                      あなたの答え：{mine === null ? '（答えなし）' : q.choices[mine]}
                    </p>
                    <p>{q.explanation.summary}</p>
                    {!q.review.reviewed && <DraftNote />}
                    <LookupLinks lawRefs={q.source.lawRefs} topicNames={q.topics.map(topicNameOf)} />
                  </details>
                );
              })}
            </section>
          )}
          <button className="primary" onClick={begin}>
            もう一度受ける
          </button>
          <button onClick={onExit}>章選択へ</button>
        </section>
      </main>
    );
  }

  // ---- 解いている最中 ----
  const qid = session.questionIds[index];
  const q = bank.get(qid)!;
  const answered = session.answers.filter((a) => a !== null).length;
  const update = (patch: (s: MockSession) => MockSession) => setSession((s) => (s ? patch(s) : s));

  return (
    <main className="stage mock-stage">
      <header className="mock-header">
        <button className="small-button" onClick={onExit} aria-label="中断して章選択へ">
          中断
        </button>
        <span>
          問 {index + 1} / {session.questionIds.length}
        </span>
        <span className="mock-clock" role="timer" aria-label="残り時間">
          残り {formatClock(left)}
        </span>
        <span>解答 {answered}</span>
      </header>
      <section className="panel mock-panel mock-question" aria-label={`問${index + 1}`}>
        <p className="mock-stem">{q.stem}</p>
        <ol className="mock-choices">
          {q.choices.map((c, i) => (
            <li key={i}>
              <button
                className={`option${session.answers[index] === i ? ' picked' : ''}`}
                aria-pressed={session.answers[index] === i}
                onClick={() => {
                  se('select');
                  update((s) => ({ ...s, answers: s.answers.map((a, k) => (k === index ? i : a)) }));
                }}
              >
                {i + 1}. {c}
              </button>
            </li>
          ))}
        </ol>
        <button
          className={`small-choice flag${session.flags[index] ? ' selected' : ''}`}
          aria-pressed={session.flags[index]}
          onClick={() => update((s) => ({ ...s, flags: s.flags.map((f, k) => (k === index ? !f : f)) }))}
        >
          {session.flags[index] ? '★ 見直す' : '☆ 見直す'}
        </button>
        <div className="mock-nav">
          <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
            前へ
          </button>
          <button onClick={() => setShowList(!showList)}>一覧</button>
          <button disabled={index === session.questionIds.length - 1} onClick={() => setIndex(index + 1)}>
            次へ
          </button>
        </div>
        {showList && (
          <ol className="mock-grid" aria-label="問題一覧">
            {session.questionIds.map((id, i) => (
              <li key={id}>
                <button
                  className={`${session.answers[i] !== null ? 'done' : ''}${i === index ? ' current' : ''}`}
                  aria-label={`問${i + 1}${session.answers[i] !== null ? ' 解答済み' : ''}${session.flags[i] ? ' 見直し' : ''}`}
                  onClick={() => {
                    setIndex(i);
                    setShowList(false);
                  }}
                >
                  {i + 1}
                  {session.flags[i] ? '★' : ''}
                </button>
              </li>
            ))}
          </ol>
        )}
        <button className="primary" onClick={() => setConfirming(true)}>
          解答を終える
        </button>
      </section>
      {confirming && (
        <div className="dialog-backdrop">
          <section className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="mock-finish-title">
            <h2 id="mock-finish-title">解答を終えますか？</h2>
            <p>
              答えた問題：{answered} / {session.questionIds.length}
            </p>
            <button className="primary" onClick={() => finish(session, Date.now())}>
              終えて採点する
            </button>
            <button onClick={() => setConfirming(false)}>解きつづける</button>
          </section>
        </div>
      )}
    </main>
  );
}
