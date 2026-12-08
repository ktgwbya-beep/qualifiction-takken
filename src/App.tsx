import { useEffect, useMemo, useState } from 'react';
import { APP_SHORT_TITLE, APP_TITLE, CATCH_COPY, SAVE_KEY } from './config';
import chapter01Json from './data/chapter01.json';
import chaptersJson from './data/chapters.json';
import type { Chapter, ChapterSummary, Evidence, SaveData } from './game/types';

const chapter = chapter01Json as unknown as Chapter;
const chapters = chaptersJson as ChapterSummary[];
const PHASES = ['導入', '聞き取り', '探索・調査', '解決', '結末・確認'] as const;

const emptySave: SaveData = {
  chapterId: chapter.id,
  stepIndex: 0,
  evidenceIds: [],
  correctCount: 0,
  answeredCount: 0,
  confirmationCorrect: 0,
  confirmationTotal: 0,
  cleared: false,
};

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return emptySave;
    return { ...emptySave, ...(JSON.parse(raw) as SaveData) };
  } catch {
    return emptySave;
  }
}

function allEvidence(): Evidence[] {
  const list: Evidence[] = [];
  for (const step of chapter.steps) {
    if (step.type === 'choice' && step.evidence) list.push(step.evidence);
    if (step.type === 'explore') {
      for (const spot of step.spots) if (spot.evidence) list.push(spot.evidence);
    }
  }
  return list;
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'chapters' | 'game'>('title');
  const [save, setSave] = useState<SaveData>(loadSave);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [visitedSpots, setVisitedSpots] = useState<string[]>([]);
  const [spotText, setSpotText] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  }, [save]);

  const step = chapter.steps[save.stepIndex];
  const evidence = useMemo(
    () => allEvidence().filter((e) => save.evidenceIds.includes(e.id)),
    [save.evidenceIds],
  );

  const addEvidence = (e?: Evidence) => {
    if (!e) return;
    setSave((s) =>
      s.evidenceIds.includes(e.id) ? s : { ...s, evidenceIds: [...s.evidenceIds, e.id] },
    );
  };

  const next = () => {
    setFeedback(null);
    setPicked(null);
    setVisitedSpots([]);
    setSpotText(null);
    setSave((s) => {
      const stepIndex = Math.min(s.stepIndex + 1, chapter.steps.length);
      return { ...s, stepIndex, cleared: s.cleared || stepIndex >= chapter.steps.length };
    });
  };

  const restart = () => {
    setSave(emptySave);
    setFeedback(null);
    setPicked(null);
    setVisitedSpots([]);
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
    const mastered = save.confirmationCorrect >= 2;
    return (
      <main className="app">
        <div className="blank-mark solved" aria-hidden="true">✓</div>
        <h1>チャプタークリア</h1>
        <p>第{chapter.number}章「{chapter.title}」解決。その⬜︎、埋まった。</p>
        <section className="card">
          <h2>結果</h2>
          <p>物語内の正解：{save.correctCount} / {save.answeredCount}</p>
          <p>
            確認問題：{save.confirmationCorrect} / {save.confirmationTotal}
            {mastered ? '（習得）' : '（復習キュー登録：次章へは進めます）'}
          </p>
          <p className="note">{chapter.draftNotice}</p>
        </section>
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
                setVisitedSpots((v) => (v.includes(spot.id) ? v : [...v, spot.id]));
                setSpotText(spot.text);
                addEvidence(spot.evidence);
              }}
            >
              {visitedSpots.includes(spot.id) ? '✓ ' : '⬜︎ '}
              {spot.label}
            </button>
          ))}
          {spotText && <p className="feedback">{spotText}</p>}
          {step.spots.some((s) => s.required && !visitedSpots.includes(s.id)) ? (
            <p className="note">三島先輩：まだ確認していないことがあるわ。</p>
          ) : (
            <button className="primary" onClick={next}>解決パートへ</button>
          )}
        </section>
      )}

      {step.type === 'question' && (
        <section className="card">
          <h2>{step.prompt}</h2>
          {step.options.map((opt, i) => (
            <button
              key={i}
              className="option"
              disabled={picked !== null}
              onClick={() => {
                setPicked(i);
                const correct = i === step.answerIndex;
                setFeedback(
                  (correct ? '正解。その⬜︎、埋まった。' : '三島先輩：どこで引っかかったか、解説で確認して。') +
                    '\n' + step.explanation,
                );
                setSave((s) => ({
                  ...s,
                  answeredCount: s.answeredCount + 1,
                  correctCount: s.correctCount + (correct ? 1 : 0),
                  confirmationTotal: s.confirmationTotal + (step.confirmation ? 1 : 0),
                  confirmationCorrect:
                    s.confirmationCorrect + (step.confirmation && correct ? 1 : 0),
                }));
              }}
            >
              {opt}
            </button>
          ))}
          {feedback && (
            <>
              <p className="feedback">{feedback}</p>
              <button className="primary" onClick={next}>次へ</button>
            </>
          )}
        </section>
      )}

      <section className="card evidence">
        <h2>事件ファイル（証拠 {evidence.length}件）</h2>
        {evidence.length === 0 ? (
          <p className="note">まだ証拠はない。聞き取りと調査で集めよう。</p>
        ) : (
          <ul>
            {evidence.map((e) => (
              <li key={e.id}>
                <strong>▣ {e.label}</strong>
                <br />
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
