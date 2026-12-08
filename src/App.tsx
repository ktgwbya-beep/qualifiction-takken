import { useEffect, useMemo, useRef, useState } from 'react';
import { APP_SHORT_TITLE, APP_TITLE, CATCH_COPY, SAVE_KEY } from './config';
import chapter01Json from './data/chapter01.json';
import chaptersJson from './data/chapters.json';
import type {
  BackgroundId,
  BgmMood,
  Chapter,
  ChapterSummary,
  CharacterId,
  Evidence,
  Expression,
  Phase,
  SaveData,
} from './game/types';
import Background from './components/Background';
import Character from './components/Character';
import TextBox from './components/TextBox';
import { sound, type SoundSettings } from './audio/sound';

const chapter = chapter01Json as unknown as Chapter;
const chapters = chaptersJson as ChapterSummary[];
const PHASES = ['導入', '聞き取り', '探索・調査', '解決', '結末・確認'] as const;

/** 演出の既定値（データ側の background / bgm 指定が優先） */
const PHASE_BACKGROUND: Record<Phase, BackgroundId> = {
  導入: 'office',
  聞き取り: 'office',
  '探索・調査': 'town',
  解決: 'room',
  '結末・確認': 'office-evening',
};
const PHASE_BGM: Record<Phase, BgmMood> = {
  導入: 'bright',
  聞き取り: 'bright',
  '探索・調査': 'quiet',
  解決: 'tense',
  '結末・確認': 'warm',
};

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

interface PresentCharacter {
  id: CharacterId;
  expression: Expression;
  active: boolean;
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'chapters' | 'game'>('title');
  const [save, setSave] = useState<SaveData>(loadSave);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [visitedSpots, setVisitedSpots] = useState<string[]>([]);
  const [spotText, setSpotText] = useState<string | null>(null);
  const [spotStaging, setSpotStaging] = useState<{
    background?: BackgroundId;
    character?: CharacterId;
    expression?: Expression;
  } | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [showEvidence, setShowEvidence] = useState(false);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(sound.settings);
  const clearSePlayed = useRef(false);

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  }, [save]);

  const step = chapter.steps[save.stepIndex];

  // ステップが変わったら会話行を先頭に戻す
  useEffect(() => {
    setLineIndex(0);
  }, [save.stepIndex]);

  // BGMムードを場面に合わせる（開始自体はユーザー操作後の ensure で）
  const bgmMood: BgmMood =
    screen !== 'game'
      ? 'bright'
      : !step
        ? 'warm'
        : (step.bgm ?? PHASE_BGM[step.phase]);
  useEffect(() => {
    sound.setBgm(bgmMood);
  }, [bgmMood]);

  // クリア画面でファンファーレ（1回だけ）
  useEffect(() => {
    if (screen === 'game' && !step && !clearSePlayed.current) {
      clearSePlayed.current = true;
      sound.playSe('clear');
    }
    if (step) clearSePlayed.current = false;
  }, [screen, step]);

  const evidence = useMemo(
    () => allEvidence().filter((e) => save.evidenceIds.includes(e.id)),
    [save.evidenceIds],
  );

  /** ユーザー操作のタイミングでサウンドを開始する（自動再生制限対策） */
  const startSound = () => {
    sound.ensure();
    sound.startBgmIfNeeded();
  };

  const addEvidence = (e?: Evidence): boolean => {
    if (!e || save.evidenceIds.includes(e.id)) return false;
    setSave((s) =>
      s.evidenceIds.includes(e.id) ? s : { ...s, evidenceIds: [...s.evidenceIds, e.id] },
    );
    return true;
  };

  const next = () => {
    sound.playSe('advance');
    setFeedback(null);
    setPicked(null);
    setVisitedSpots([]);
    setSpotText(null);
    setSpotStaging(null);
    setSave((s) => {
      const stepIndex = Math.min(s.stepIndex + 1, chapter.steps.length);
      return { ...s, stepIndex, cleared: s.cleared || stepIndex >= chapter.steps.length };
    });
  };

  const restart = () => {
    startSound();
    sound.playSe('select');
    setSave(emptySave);
    setFeedback(null);
    setPicked(null);
    setVisitedSpots([]);
    setSpotText(null);
    setSpotStaging(null);
    setScreen('game');
  };

  const goScreen = (nextScreen: typeof screen) => {
    startSound();
    sound.playSe('select');
    setScreen(nextScreen);
  };

  const updateSound = (nextSettings: SoundSettings) => {
    setSoundSettings(nextSettings);
    sound.setSettings(nextSettings);
  };

  const soundControl = (
    <div className="sound-control">
      <button
        className="icon-button"
        aria-label={soundSettings.muted ? '音を出す' : 'ミュート'}
        onClick={() => {
          startSound();
          updateSound({ ...soundSettings, muted: !soundSettings.muted });
        }}
      >
        {soundSettings.muted ? '🔇' : '🔊'}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(soundSettings.volume * 100)}
        aria-label="音量"
        onChange={(e) => {
          startSound();
          updateSound({
            muted: false,
            volume: Number(e.target.value) / 100,
          });
        }}
      />
    </div>
  );

  if (screen === 'title') {
    return (
      <main className="stage">
        <Background id="town" />
        <div className="characters">
          <div className="character-slot left">
            <Character id="hero" expression="smile" />
          </div>
          <div className="character-slot right">
            <Character id="azusa" expression="smile" />
          </div>
        </div>
        <div className="top-bar">
          <span className="top-title">{APP_SHORT_TITLE}</span>
          {soundControl}
        </div>
        <section className="title-panel">
          <div className="blank-mark" aria-hidden="true">⬜︎</div>
          <h1>{APP_TITLE}</h1>
          <p className="catch">{CATCH_COPY}</p>
          <p className="note">{chapter.draftNotice}</p>
          <button className="primary" onClick={() => goScreen('chapters')}>
            はじめる（事件ファイルを開く）
          </button>
          {save.stepIndex > 0 && !save.cleared && (
            <button onClick={() => goScreen('game')}>続きから（第1章）</button>
          )}
        </section>
      </main>
    );
  }

  if (screen === 'chapters') {
    return (
      <main className="stage">
        <Background id="office" />
        <div className="top-bar">
          <span className="top-title">{APP_SHORT_TITLE}</span>
          {soundControl}
        </div>
        <section className="panel chapter-panel">
          <h1>{APP_SHORT_TITLE}</h1>
          <p className="catch">章の⬜︎を埋めていこう。</p>
          <ul className="chapter-list">
            {chapters.map((c) => (
              <li key={c.id}>
                <button
                  className="chapter"
                  disabled={!c.playable}
                  onClick={() => goScreen('game')}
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
          <button onClick={() => goScreen('title')}>タイトルへ戻る</button>
        </section>
      </main>
    );
  }

  // チャプタークリア
  if (!step) {
    const mastered = save.confirmationCorrect >= 2;
    return (
      <main className="stage">
        <Background id="office-evening" />
        <div className="characters">
          <div className="character-slot left">
            <Character id="hero" expression="smile" />
          </div>
          <div className="character-slot right">
            <Character id="azusa" expression="smile" />
          </div>
        </div>
        <div className="top-bar">
          <span className="top-title">{APP_SHORT_TITLE}</span>
          {soundControl}
        </div>
        <section className="panel clear-panel">
          <div className="blank-mark solved" aria-hidden="true">✓</div>
          <h1>チャプタークリア</h1>
          <p>第{chapter.number}章「{chapter.title}」解決。その⬜︎、埋まった。</p>
          <h2>結果</h2>
          <p>物語内の正解：{save.correctCount} / {save.answeredCount}</p>
          <p>
            確認問題：{save.confirmationCorrect} / {save.confirmationTotal}
            {mastered ? '（習得）' : '（復習キュー登録：次章へは進めます）'}
          </p>
          <p className="note">{chapter.draftNotice}</p>
          <button className="primary" onClick={() => goScreen('chapters')}>
            章選択へ
          </button>
          <button onClick={restart}>第1章を最初から</button>
        </section>
      </main>
    );
  }

  const phaseIndex = PHASES.indexOf(step.phase);

  // 背景: 会話行 > 探索スポット > ステップ > フェーズ既定
  const currentLine = step.type === 'dialogue' ? step.lines[lineIndex] : undefined;
  const backgroundId: BackgroundId =
    currentLine?.background ??
    spotStaging?.background ??
    step.background ??
    PHASE_BACKGROUND[step.phase];

  // 登場キャラクター
  let present: PresentCharacter[] = [];
  if (step.type === 'dialogue') {
    const seen = new Map<CharacterId, Expression>();
    for (const line of step.lines) {
      if (line.character) seen.set(line.character, line.expression ?? 'normal');
    }
    if (currentLine?.character) {
      seen.set(currentLine.character, currentLine.expression ?? 'normal');
    }
    present = [...seen.entries()].map(([id, expression]) => ({
      id,
      expression,
      active: id === currentLine?.character,
    }));
  } else {
    const id = spotStaging?.character ?? step.character ?? 'azusa';
    let expression: Expression = spotStaging?.expression ?? step.expression ?? 'normal';
    if (feedback && picked !== null && step.type === 'choice') {
      expression = step.options[picked].correct ? 'smile' : 'troubled';
    }
    if (feedback && picked !== null && step.type === 'question') {
      expression = picked === step.answerIndex ? 'smile' : 'troubled';
    }
    present = [{ id, expression, active: true }];
  }
  const slotClass = (i: number, total: number) =>
    total === 1 ? 'center' : total === 2 ? (i === 0 ? 'left' : 'right') : ['left', 'center', 'right'][i];

  const advanceDialogue = () => {
    if (step.type !== 'dialogue') return;
    sound.playSe('advance');
    if (lineIndex < step.lines.length - 1) {
      setLineIndex(lineIndex + 1);
    } else {
      next();
    }
  };

  return (
    <main className="stage">
      <Background id={backgroundId} />
      <div className="characters">
        {present.map((c, i) => (
          <div key={c.id} className={`character-slot ${slotClass(i, present.length)}`}>
            <Character id={c.id} expression={c.expression} dimmed={!c.active} />
          </div>
        ))}
      </div>

      <header className="game-header">
        <div className="header-row">
          <p className="chapter-name">第{chapter.number}章「{chapter.title}」</p>
          {soundControl}
        </div>
        <ol className="phases" aria-label="フェーズ進行">
          {PHASES.map((p, i) => (
            <li key={p} className={i < phaseIndex ? 'done' : i === phaseIndex ? 'current' : ''}>
              {i < phaseIndex ? '✓' : '⬜︎'} {p}
            </li>
          ))}
        </ol>
        <div className="header-actions">
          <button className="small-button" onClick={() => setShowEvidence(true)}>
            事件ファイル（証拠 {evidence.length}件）
          </button>
          <button className="small-button" onClick={() => goScreen('chapters')}>
            章選択へ
          </button>
          <button className="small-button" onClick={restart}>
            最初から
          </button>
        </div>
      </header>

      {step.type === 'dialogue' && currentLine && (
        <TextBox
          key={`${step.id}-${lineIndex}`}
          speaker={currentLine.speaker}
          text={currentLine.text}
          onAdvance={advanceDialogue}
        />
      )}

      {step.type === 'choice' && !feedback && (
        <section className="overlay">
          <h2>{step.prompt}</h2>
          {step.options.map((opt, i) => (
            <button
              key={i}
              className="option"
              onClick={() => {
                startSound();
                setPicked(i);
                setFeedback(opt.feedback);
                if (opt.correct) {
                  const got = addEvidence(step.evidence);
                  sound.playSe(got ? 'evidence' : 'correct');
                } else {
                  sound.playSe('wrong');
                }
              }}
            >
              {opt.text}
            </button>
          ))}
        </section>
      )}

      {step.type === 'explore' && !spotText && (
        <section className="overlay">
          <h2>{step.prompt}</h2>
          {step.spots.map((spot) => (
            <button
              key={spot.id}
              className="option"
              onClick={() => {
                startSound();
                setVisitedSpots((v) => (v.includes(spot.id) ? v : [...v, spot.id]));
                setSpotText(spot.text);
                setSpotStaging({
                  background: spot.background,
                  character: spot.character,
                  expression: spot.expression,
                });
                const got = addEvidence(spot.evidence);
                sound.playSe(got ? 'evidence' : 'select');
              }}
            >
              {visitedSpots.includes(spot.id) ? '✓ ' : '⬜︎ '}
              {spot.label}
            </button>
          ))}
          {step.spots.some((s) => s.required && !visitedSpots.includes(s.id)) ? (
            <p className="note">三島先輩：まだ確認していないことがあるわ。</p>
          ) : (
            <button className="primary" onClick={next}>解決パートへ</button>
          )}
        </section>
      )}

      {step.type === 'explore' && spotText && (
        <TextBox
          key={spotText}
          speaker="調査メモ"
          text={spotText}
          onAdvance={() => {
            sound.playSe('advance');
            setSpotText(null);
            setSpotStaging(null);
          }}
        />
      )}

      {step.type === 'question' && !feedback && (
        <section className="overlay">
          <h2>{step.prompt}</h2>
          {step.options.map((opt, i) => (
            <button
              key={i}
              className="option"
              onClick={() => {
                startSound();
                setPicked(i);
                const correct = i === step.answerIndex;
                sound.playSe(correct ? 'correct' : 'wrong');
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
        </section>
      )}

      {feedback && (step.type === 'choice' || step.type === 'question') && (
        <>
          <TextBox key={feedback} speaker="三島 梓（先輩）" text={feedback} />
          <div className="action-row">
            {step.type === 'choice' && picked !== null && !step.options[picked].correct ? (
              <button
                className="primary"
                onClick={() => {
                  sound.playSe('select');
                  setPicked(null);
                  setFeedback(null);
                }}
              >
                もう一度聞く
              </button>
            ) : (
              <button className="primary" onClick={next}>次へ</button>
            )}
          </div>
        </>
      )}

      {showEvidence && (
        <section className="overlay evidence-panel" aria-label="事件ファイル">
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
          <button
            className="primary"
            onClick={() => {
              sound.playSe('select');
              setShowEvidence(false);
            }}
          >
            閉じる
          </button>
        </section>
      )}
    </main>
  );
}
