import { useEffect, useMemo, useState } from 'react';
import { APP_SHORT_TITLE, APP_TITLE, CATCH_COPY, SAVE_KEY } from './config';
import chapter01Json from './data/chapter01.json';
import chaptersJson from './data/chapters.json';
import {
  addEvidence as addEvidenceTo,
  advance,
  canLeaveExplore,
  collectEvidence,
  createEmptySave,
  isMastered,
  normalizeSave,
  hintedQuestionCount,
  orderStatus,
  presentStatus,
  recordAttempt,
  recordOrderAttempt,
  recordPresentAttempt,
  statusOf,
  takeHint,
  visitSpot,
} from './game/engine';
import { OrderView } from './components/OrderView';
import { PresentView } from './components/PresentView';
import { QuestionView } from './components/QuestionView';
import { resolveQuestion } from './game/questionBank';
import { bank } from './game/questionData';
import type { Chapter, ChapterSummary, Evidence, SaveData } from './game/types';

const chapter = chapter01Json as unknown as Chapter;
const chapters = chaptersJson as ChapterSummary[];
const PHASES = ['導入', '聞き取り', '探索・調査', '解決', '結末・確認'] as const;

const emptySave: SaveData = createEmptySave(chapter.id);
const chapterEvidence = collectEvidence(chapter);

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return emptySave;
    return normalizeSave(JSON.parse(raw), chapter.id);
  } catch {
    return emptySave;
  }
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'chapters' | 'game'>('title');
  const [save, setSave] = useState<SaveData>(loadSave);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [spotText, setSpotText] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  }, [save]);

  const step = chapter.steps[save.stepIndex];
  const visitedSpots = save.visitedSpotIds;
  // 問題ステップは回答を保存データから復元する（再読み込みしても二重に答えられない）
  const question = step?.type === 'question' ? resolveQuestion(step, bank) : null;
  // ヒント2を使った解きかけの問題では、根拠の証拠を事件ファイルの中で目立たせる
  const unsolvedWithHint2 =
    !!step &&
    (save.hintsUsed[step.id] ?? 0) >= 2 &&
    ((step.type === 'question' &&
      !!question &&
      statusOf(save.attempts[step.id] ?? [], question.answerIndex, step.confirmation === true) !==
        'solved') ||
      (step.type === 'order' && orderStatus(save.orderAttempts[step.id] ?? [], step.answer) !== 'solved') ||
      (step.type === 'present' &&
        presentStatus(save.presentAttempts[step.id] ?? [], step.answerEvidenceId) !== 'solved'));
  const hintedEvidenceId =
    unsolvedWithHint2 && (step.type === 'question' || step.type === 'order' || step.type === 'present')
      ? step.hints?.location.evidenceId
      : undefined;
  const evidence = useMemo(
    () => chapterEvidence.filter((e) => save.evidenceIds.includes(e.id)),
    [save.evidenceIds],
  );

  const addEvidence = (e?: Evidence) => {
    if (!e) return;
    setSave((s) => addEvidenceTo(s, e.id));
  };

  const next = () => {
    setFeedback(null);
    setPicked(null);
    setSpotText(null);
    setSave((s) => advance(s, chapter.steps.length));
  };

  // 保存データを消す操作なので、必ず確認を取る（CLAUDE.md ハードストップ：プレイヤーデータの削除）
  const restart = () => {
    const ok = window.confirm(
      `第${chapter.number}章の進行と結果を消して、最初からやり直します。よろしいですか？`,
    );
    if (!ok) return;
    setSave(emptySave);
    setFeedback(null);
    setPicked(null);
    setSpotText(null);
    setScreen('game');
  };

  if (screen === 'title') {
    return (
      <main className="app title-screen">
        <div className="blank-mark" aria-hidden="true">⬜︎</div>
        <h1>{APP_TITLE}</h1>
        <p className="catch">{CATCH_COPY}</p>
        <p className="note">{chapter.draftNotice}</p>
        <button className="primary" onClick={() => setScreen('chapters')}>
          事件ファイルを開く
        </button>
        {save.stepIndex > 0 && !save.cleared && (
          <button onClick={() => setScreen('game')}>続きから（第1章）</button>
        )}
      </main>
    );
  }

  if (screen === 'chapters') {
    return (
      <main className="app">
        <h1>{APP_SHORT_TITLE}</h1>
        <p className="catch">章の⬜︎を埋めていこう。</p>
        <ul className="chapter-list">
          {chapters.map((c) => (
            <li key={c.id}>
              <button
                className="chapter"
                disabled={!c.playable}
                onClick={() => setScreen('game')}
              >
                <span className="blank-state">{c.id === 'ch01' && save.cleared ? '✓' : '⬜︎'}</span>
                <span>
                  第{c.number}章「{c.title}」
                  <small>{c.subject}／{c.topic}{c.playable ? '' : '（準備中）'}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => setScreen('title')}>タイトルへ戻る</button>
      </main>
    );
  }

  // チャプタークリア
  if (!step) {
    const mastered = isMastered(save);
    return (
      <main className="app">
        <div className="blank-mark solved" aria-hidden="true">✓</div>
        <h1>チャプタークリア</h1>
        <p>第{chapter.number}章「{chapter.title}」解決。その⬜︎、埋まった。</p>
        <section className="card">
          <h2>結果</h2>
          <p>一発正解：{save.correctCount} / {save.answeredCount}</p>
          <p>ヒント使用：{hintedQuestionCount(save)}問</p>
          <p>
            確認問題：{save.confirmationCorrect} / {save.confirmationTotal}
            {mastered ? '（習得）' : '（復習キュー登録：次章へは進めます）'}
          </p>
          <p className="note">{chapter.draftNotice}</p>
        </section>
        {(chapter.terms?.length ?? 0) > 0 && (
          <section className="card terms">
            <h2>この章で出会った用語（{chapter.terms!.length}語）</h2>
            <dl>
              {chapter.terms!.map((t) => (
                <div key={t.id}>
                  <dt>{t.word}</dt>
                  <dd>{t.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <button className="primary" onClick={() => setScreen('chapters')}>
          章選択へ
        </button>
        <button onClick={restart}>第1章を最初から</button>
      </main>
    );
  }

  const phaseIndex = PHASES.indexOf(step.phase);

  return (
    <main className="app">
      <header>
        <p className="chapter-name">第{chapter.number}章「{chapter.title}」</p>
        <ol className="phases" aria-label="フェーズ進行">
          {PHASES.map((p, i) => (
            <li key={p} className={i < phaseIndex ? 'done' : i === phaseIndex ? 'current' : ''}>
              {i < phaseIndex ? '✓' : '⬜︎'} {p}
            </li>
          ))}
        </ol>
      </header>

      {step.type === 'dialogue' && (
        <section className="card">
          {step.lines.map((line, i) => (
            <p key={i}>
              <strong>{line.speaker}</strong>
              <br />
              {line.text}
            </p>
          ))}
          <button className="primary" onClick={next}>次へ</button>
        </section>
      )}

      {step.type === 'choice' && (
        <section className="card">
          <h2>{step.prompt}</h2>
          {step.options.map((opt, i) => (
            <button
              key={i}
              className="option"
              disabled={picked !== null}
              onClick={() => {
                setPicked(i);
                setFeedback(opt.feedback);
                if (opt.correct) addEvidence(step.evidence);
              }}
            >
              {opt.text}
            </button>
          ))}
          {feedback && (
            <>
              <p className="feedback">{feedback}</p>
              {picked !== null && !step.options[picked].correct && (
                <button onClick={() => { setPicked(null); setFeedback(null); }}>
                  もう一度聞く
                </button>
              )}
              {picked !== null && step.options[picked].correct && (
                <button className="primary" onClick={next}>次へ</button>
              )}
            </>
          )}
        </section>
      )}

      {step.type === 'explore' && (
        <section className="card">
          <h2>{step.prompt}</h2>
          {step.spots.map((spot) => (
            <button
              key={spot.id}
              className="option"
              onClick={() => {
                setSave((s) => visitSpot(s, spot.id));
                setSpotText(spot.text);
                addEvidence(spot.evidence);
              }}
            >
              {visitedSpots.includes(spot.id) ? '✓ ' : '⬜︎ '}
              {spot.label}
            </button>
          ))}
          {spotText && <p className="feedback">{spotText}</p>}
          {!canLeaveExplore(step, visitedSpots) ? (
            <p className="note">三島先輩：まだ確認していないことがあるわ。</p>
          ) : (
            <button className="primary" onClick={next}>解決パートへ</button>
          )}
        </section>
      )}

      {step.type === 'question' && question && (
        <QuestionView
          key={step.id}
          step={step}
          question={question}
          attempts={save.attempts[step.id] ?? []}
          hintLevel={save.hintsUsed[step.id] ?? 0}
          onHint={() =>
            setSave((s) =>
              takeHint(
                s,
                step.id,
                statusOf(s.attempts[step.id] ?? [], question.answerIndex, false) === 'solved',
              ),
            )
          }
          onAttempt={(i) =>
            setSave((s) =>
              recordAttempt(s, step.id, i, question.answerIndex, step.confirmation === true),
            )
          }
          onNext={next}
        />
      )}

      {step.type === 'order' && (
        <OrderView
          key={step.id}
          step={step}
          attempts={save.orderAttempts[step.id] ?? []}
          hintLevel={save.hintsUsed[step.id] ?? 0}
          onSubmit={(order) => setSave((s) => recordOrderAttempt(s, step.id, order, step.answer))}
          onHint={() =>
            setSave((s) =>
              takeHint(s, step.id, orderStatus(s.orderAttempts[step.id] ?? [], step.answer) === 'solved'),
            )
          }
          onNext={next}
        />
      )}

      {step.type === 'present' && (
        <PresentView
          key={step.id}
          step={step}
          evidence={evidence}
          attempts={save.presentAttempts[step.id] ?? []}
          hintLevel={save.hintsUsed[step.id] ?? 0}
          onPresent={(id) => setSave((s) => recordPresentAttempt(s, step.id, id, step.answerEvidenceId))}
          onHint={() =>
            setSave((s) =>
              takeHint(
                s,
                step.id,
                presentStatus(s.presentAttempts[step.id] ?? [], step.answerEvidenceId) === 'solved',
              ),
            )
          }
          onNext={next}
        />
      )}

      <section className="card evidence">
        <h2>事件ファイル（証拠 {evidence.length}件）</h2>
        {evidence.length === 0 ? (
          <p className="note">まだ証拠はない。聞き取りと調査で集めよう。</p>
        ) : (
          <ul>
            {evidence.map((e) => (
              <li key={e.id} className={e.id === hintedEvidenceId ? 'hinted' : undefined}>
                <strong>▣ {e.label}</strong>
                {e.id === hintedEvidenceId ? <span className="mark">← ヒント2の証拠</span> : <br />}
                {e.summary}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer>
        <button onClick={() => setScreen('chapters')}>章選択へ（進行は保存されます）</button>
        <button onClick={restart}>最初からやり直す</button>
      </footer>
    </main>
  );
}
