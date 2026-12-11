import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { APP_SHORT_TITLE, APP_TITLE_EN, CATCH_COPY, EDITION_NAME, EDITION_SUBTITLE, SERIES_TITLE } from './config';
import series from './data/series.json';
import {
  FIRST_CHAPTER_ID,
  LAST_CHAPTER_KEY,
  chapterById,
  chapterMap,
  nextPlayableChapter,
  saveKeyOf,
} from './game/chapterData';
import {
  addEvidence as addEvidenceTo,
  advance,
  canLeaveExplore,
  choiceOrder,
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
  storyScore,
  takeHint,
  visitSpot,
} from './game/engine';
import {
  AUTO_KEY,
  CHAPTER_STATUS_LABEL,
  GLOW_KEY,
  IDLE_GLOW_MS,
  READ_KEY,
  isRead,
  markRead,
  parseFlag,
  parseReadMap,
  TEXT_SCALE,
  TEXT_SIZES,
  TEXT_SIZE_KEY,
  TEXT_SIZE_LABEL,
  buildGlossary,
  chapterStatus,
  parseTextSize,
  readLog,
  recapOf,
  type TextSize,
} from './game/assist';
import { DocumentCard } from './components/DocumentCard';
import { OrderView } from './components/OrderView';
import { PresentView } from './components/PresentView';
import { QuestionView } from './components/QuestionView';
import { Stage } from './components/Stage';
import { preloadStageImages } from './components/Character';
import TextBox from './components/TextBox';
import { sound, type SeName, type SoundSettings } from './audio/sound';
import { resolveQuestion } from './game/questionBank';
import { dueItems, recordResult, type ReviewResult, type ReviewState } from './learning/review';
import { ReviewSession } from './components/ReviewSession';
import { WeaknessReport } from './components/WeaknessReport';
import { MockExam } from './components/MockExam';
import { HERO_NAME_MAX, HERO_SPEAKER, displaySpeaker, loadHeroName, normalizeHeroName, saveHeroName } from './game/heroName';
import { formatClock } from './learning/mock';
import mockExam from './data/mockExam.json';
import about from './data/about.json';
import lookup from './data/lookup.json';
import { searchUrl } from './learning/lookup';
import { loadReviewState, saveReviewState } from './learning/storage';
import { bank, questions, subjects, topics } from './game/questionData';
import { buildWeaknessReport } from './learning/weakness';
import {
  PRACTICE_SIZE,
  TRUST_MAX,
  chapterQuestionIds,
  nextAction,
  rateChapter,
  studyStreak,
  subjectTestQuestions,
  takkenLevel,
  townState,
} from './learning/progress';
import townJson from './data/town.json';
import {
  BACKGROUND_IDS,
  CHARACTER_IDS,
  characterOfSpeaker,
  sceneOf,
  splitSpeaker,
  type Scene,
  type SpotStaging,
  type StagedCharacter,
} from './game/staging';
import type { AttemptStatus } from './game/engine';
import type {
  BgmMood,
  Evidence,
  ExploreSpot,
  Expression,
  SaveData,
} from './game/types';

const PHASES = ['導入', '聞き取り', '探索・調査', '解決', '結末・確認'] as const;

// 章ごとの保存データを読む。壊れていたら空のデータ（消しはしない）
function loadSave(chapterId: string): SaveData {
  try {
    const raw = localStorage.getItem(saveKeyOf(chapterId));
    if (!raw) return createEmptySave(chapterId);
    return normalizeSave(JSON.parse(raw), chapterId);
  } catch {
    return createEmptySave(chapterId);
  }
}

// 文字サイズ（読めなければ「中」）
function loadTextSize(): TextSize {
  try {
    return parseTextSize(localStorage.getItem(TEXT_SIZE_KEY));
  } catch {
    return 'medium';
  }
}

// オン・オフの設定（読めなければ既定値）
function loadFlag(key: string, fallback: boolean): boolean {
  try {
    return parseFlag(localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}
function storeFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? 'on' : 'off');
  } catch {
    // 覚えておけなくても遊べる
  }
}

// 最後に遊んだ章（なければ第1章）
function loadLastChapter(): string {
  try {
    const id = localStorage.getItem(LAST_CHAPTER_KEY);
    if (id && chapterById[id]) return id;
  } catch {
    // 読めなくても第1章から始める
  }
  return FIRST_CHAPTER_ID;
}

// 解きかけ・解いた後の立ち絵の表情（間違えたら困り顔、解けたら笑顔）
function moodOf(status: AttemptStatus, lastCorrect: boolean): Expression | undefined {
  if (status === 'retry') return 'troubled';
  if (status === 'solved') return 'smile';
  if (status === 'finished') return lastCorrect ? 'smile' : 'troubled';
  return undefined;
}


// 宅建編のトップは落ち着いた表情（ノーマル）で立たせる
const PAIR_NORMAL: StagedCharacter[] = [
  { id: 'hero', expression: 'normal', active: true },
  { id: 'azusa', expression: 'normal', active: true },
];
const PAIR: StagedCharacter[] = [
  { id: 'hero', expression: 'smile', active: true },
  { id: 'azusa', expression: 'smile', active: true },
];

export default function App() {
  const [showAbout, setShowAbout] = useState(false);
  const [screen, setScreen] = useState<'title' | 'select' | 'edition' | 'chapters' | 'game' | 'review' | 'report' | 'glossary' | 'practice' | 'mock'>('title')
  // 弱点レポートから始めた特訓（ないときは通常の後日談）
  // from：終わったら戻る画面。plain：会話を出さず問題だけ（問題モード）
  const [drill, setDrill] = useState<{
    title: string;
    questionIds: string[];
    from: 'report' | 'practice';
    plain?: boolean;
  } | null>(null);
  // 問題モードで選んだ章（その章の要点を見せてから問題へ）
  const [practiceChapterId, setPracticeChapterId] = useState<string | null>(null);
  // 遊んでいる章。章ごとに保存データを分ける
  const [chapterId, setChapterId] = useState<string>(loadLastChapter);
  const chapter = chapterById[chapterId];
  const [save, setSave] = useState<SaveData>(() => loadSave(chapterId));
  const emptySave = useMemo(() => createEmptySave(chapter.id), [chapter]);
  const chapterEvidence = useMemo(() => collectEvidence(chapter), [chapter]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  // 調べている最中のスポット（本文をテキストボックスに出している間）
  const [spot, setSpot] = useState<ExploreSpot | null>(null);
  // 会話の何行目か。ステップが変わったら 0 行目から（会話の途中は保存しない）
  const [line, setLine] = useState({ step: save.stepIndex, index: 0 });
  const [showEvidence, setShowEvidence] = useState(false);
  // 会話ログ・これまでのあらすじを開いているか
  const [showLog, setShowLog] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  // 「最初からやり直す」の確認ダイアログを開いているか
  const [askingRestart, setAskingRestart] = useState(false);
  // オート送り・既読スキップ・調査の光るヒント
  const [autoPlay, setAutoPlay] = useState(() => loadFlag(AUTO_KEY, false));
  const [glowOn, setGlowOn] = useState(() => loadFlag(GLOW_KEY, true));
  useEffect(() => storeFlag(AUTO_KEY, autoPlay), [autoPlay]);
  useEffect(() => storeFlag(GLOW_KEY, glowOn), [glowOn]);
  const [skipping, setSkipping] = useState(false);
  const [read, setRead] = useState(() => {
    try {
      return parseReadMap(localStorage.getItem(READ_KEY));
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(READ_KEY, JSON.stringify(read));
    } catch {
      // 覚えておけなくても遊べる
    }
  }, [read]);
  const [idleGlow, setIdleGlow] = useState(false);
  // 主人公の名前（表示だけ。章データの話者名は変えない）
  const [heroName, setHeroName] = useState(loadHeroName);
  const [heroDraft, setHeroDraft] = useState(() => (loadHeroName() === HERO_SPEAKER ? '' : loadHeroName()));
  // 文字サイズ（会話・選択肢・パネルの文字に効く。CSS の --text-scale）
  const [textSize, setTextSize] = useState<TextSize>(loadTextSize);
  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', String(TEXT_SCALE[textSize]));
    try {
      localStorage.setItem(TEXT_SIZE_KEY, textSize);
    } catch {
      // 覚えておけなくても遊べる
    }
  }, [textSize]);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(sound.settings);
  const clearSePlayed = useRef(false);
  // 復習の記録（章の進行とは別に保存する）
  const [review, setReview] = useState<ReviewState>(loadReviewState);
  useEffect(() => saveReviewState(review), [review]);
  const recordReview = (questionId: string, r: ReviewResult) =>
    setReview((st) => recordResult(st, questionId, r, Date.now()));
  // 問題を出した時刻（答えるまでの時間を記録するため）
  const shownAt = useRef(Date.now());
  useEffect(() => {
    shownAt.current = Date.now();
  }, [save.stepIndex, screen]);
  // 見出しの高さ（画面幅でフェーズの折り返しが変わるので、実際の高さを測る）
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    setHeaderHeight(el.getBoundingClientRect().height);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setHeaderHeight(el.getBoundingClientRect().height));
    ro.observe(el);
    return () => ro.disconnect();
  }, [screen, save.stepIndex >= chapter.steps.length]);

  useEffect(() => {
    try {
      localStorage.setItem(saveKeyOf(save.chapterId), JSON.stringify(save));
    } catch {
      // 保存できない環境でも遊びは止めない
    }
  }, [save]);

  // 章に出てくる立ち絵と背景を先に読み込む（最初の1回だけ）
  useEffect(() => {
    preloadStageImages([...CHARACTER_IDS], [...BACKGROUND_IDS]);
  }, []);

  const step = chapter.steps[save.stepIndex];
  const lineIndex = line.step === save.stepIndex ? line.index : 0;
  const visitedSpots = save.visitedSpotIds;
  // 問題ステップは回答を保存データから復元する（再読み込みしても二重に答えられない）
  const question = step?.type === 'question' ? resolveQuestion(step, bank) : null;

  const questionAttempts = step?.type === 'question' ? (save.attempts[step.id] ?? []) : [];
  const questionStatus =
    step?.type === 'question' && question
      ? statusOf(questionAttempts, question.answerIndex, step.confirmation === true)
      : 'unanswered';
  const orderAttempts = step?.type === 'order' ? (save.orderAttempts[step.id] ?? []) : [];
  const orderSt = step?.type === 'order' ? orderStatus(orderAttempts, step.answer) : 'unanswered';
  const presentAttempts = step?.type === 'present' ? (save.presentAttempts[step.id] ?? []) : [];
  const presentSt =
    step?.type === 'present' ? presentStatus(presentAttempts, step.answerEvidenceId) : 'unanswered';

  // ヒント2を使った解きかけの問題では、根拠の証拠を事件ファイルの中で目立たせる
  const unsolvedWithHint2 =
    !!step &&
    (save.hintsUsed[step.id] ?? 0) >= 2 &&
    ((step.type === 'question' && questionStatus !== 'solved') ||
      (step.type === 'order' && orderSt !== 'solved') ||
      (step.type === 'present' && presentSt !== 'solved'));
  const hintedEvidenceId =
    unsolvedWithHint2 && (step.type === 'question' || step.type === 'order' || step.type === 'present')
      ? step.hints?.location.evidenceId
      : undefined;
  const evidence = useMemo(
    () => chapterEvidence.filter((e) => save.evidenceIds.includes(e.id)),
    [chapterEvidence, save.evidenceIds],
  );

  // ---- 今の場面の演出（背景・BGM・立ち絵） ----
  let scene: Scene | null = null;
  if (step) {
    let staging: SpotStaging | undefined;
    let mood: Expression | undefined;
    if (step.type === 'explore' && spot) staging = spot;
    if (step.type === 'choice' && feedback && picked !== null) {
      // 反応文の話者（「山田夫妻：」など）を立たせる
      staging = { character: characterOfSpeaker(splitSpeaker(feedback).speaker) };
      mood = step.options[picked].correct ? 'smile' : 'troubled';
    }
    if (step.type === 'question' && question) {
      mood = moodOf(questionStatus, questionAttempts[questionAttempts.length - 1] === question.answerIndex);
    }
    if (step.type === 'order') mood = moodOf(orderSt, true);
    if (step.type === 'present') mood = moodOf(presentSt, true);
    scene = sceneOf(step, lineIndex, staging, mood);
  }

  // BGM を場面に合わせる（鳴らし始めはユーザーの操作のあと）
  const bgmMood: BgmMood = screen === 'mock' ? 'quiet' : screen === 'review' || screen === 'report' ? 'warm' : screen !== 'game' ? 'bright' : (scene?.bgm ?? 'warm');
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

  // ユーザー操作のタイミングで音を始める（ブラウザの自動再生制限のため）
  const startSound = () => {
    sound.ensure();
    sound.startBgmIfNeeded();
  };
  const se = (name: SeName) => sound.playSe(name);

  // 証拠を加える。新しく手に入ったら true
  const addEvidence = (e?: Evidence): boolean => {
    if (!e || save.evidenceIds.includes(e.id)) return false;
    setSave((s) => addEvidenceTo(s, e.id));
    return true;
  };

  const resetView = () => {
    setFeedback(null);
    setPicked(null);
    setSpot(null);
    setShowEvidence(false);
    setShowLog(false);
  };

  const next = () => {
    se('advance');
    resetView();
    setSave((s) => advance(s, chapter.steps.length));
  };

  const advanceDialogue = () => {
    if (step?.type !== 'dialogue') return;
    if (lineIndex < step.lines.length - 1) {
      se('advance');
      setLine({ step: save.stepIndex, index: lineIndex + 1 });
    } else {
      setRead((r) => markRead(r, chapter.id, step.id));
      next();
    }
  };

  // 既読スキップ：読んだことのある会話ステップを飛ばす。読んでいない会話や会話以外の場面で止まる
  const overlayOpen = showLog || showEvidence || showRecap || askingRestart;
  const skippable = step?.type === 'dialogue' && isRead(read, chapter.id, step.id);
  useEffect(() => {
    if (!skipping) return;
    if (screen !== 'game' || !skippable || overlayOpen) {
      setSkipping(false);
      return;
    }
    const t = window.setTimeout(next, 150);
    return () => window.clearTimeout(t);
    // next は毎回作り直されるので、場面が変わったときだけ動かす
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipping, screen, save.stepIndex, skippable, overlayOpen]);

  // 最終章の確認問題：目安の時間を出す（止めはしない）。確認問題に入った時刻から数える
  const timed = chapter.timedConfirmation;
  const inTimedConfirm = screen === 'game' && !!timed && step?.type === 'question' && step.confirmation === true;
  const [confirmStart, setConfirmStart] = useState<{ chapterId: string; at: number } | null>(null);
  const [clockNow, setClockNow] = useState(() => Date.now());
  useEffect(() => {
    if (!inTimedConfirm) return;
    if (confirmStart?.chapterId !== chapter.id) setConfirmStart({ chapterId: chapter.id, at: Date.now() });
    const t = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [inTimedConfirm, chapter.id, confirmStart?.chapterId]);
  const confirmLeftMs =
    inTimedConfirm && timed && confirmStart?.chapterId === chapter.id
      ? Math.max(0, confirmStart.at + timed.minutes * 60_000 - clockNow)
      : null;

  // 調査の画面でしばらく操作がないと、調べていない場所をほのかに光らせる（設定でオフにできる）
  const exploring = screen === 'game' && step?.type === 'explore' && !spot;
  useEffect(() => {
    setIdleGlow(false);
    if (!exploring || !glowOn) return;
    const t = window.setTimeout(() => setIdleGlow(true), IDLE_GLOW_MS);
    return () => window.clearTimeout(t);
  }, [exploring, glowOn, save.stepIndex, save.visitedSpotIds.length]);

  // 保存データを消す操作なので、必ず確認を取る（CLAUDE.md ハードストップ：プレイヤーデータの削除）。
  // ブラウザの confirm はプレビュー環境で使えないため、画面内の確認ダイアログを出す
  const restart = () => {
    se('select');
    setAskingRestart(true);
  };
  const doRestart = () => {
    setAskingRestart(false);
    startSound();
    se('select');
    setSave(emptySave);
    setConfirmStart(null);
    setLine({ step: 0, index: 0 });
    resetView();
    setScreen('game');
  };
  const restartDialog = askingRestart && (
    <div className="dialog-backdrop">
      <section className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="restart-title">
        <h2 id="restart-title">最初からやり直しますか？</h2>
        <p>第{chapter.number}章の進行と結果を消して、最初からやり直します。消した記録は戻せません。</p>
        <p className="note">後日談（復習）の記録は消えません。</p>
        <button className="primary danger" onClick={doRestart}>
          消してやり直す
        </button>
        <button onClick={() => setAskingRestart(false)}>やめる</button>
      </section>
    </div>
  );

  const goScreen = (nextScreen: typeof screen) => {
    startSound();
    se('select');
    resetView();
    setScreen(nextScreen);
  };

  // 章を開く（その章の保存データの続きから）
  const openChapter = (id: string) => {
    const nextSave = loadSave(id);
    setChapterId(id);
    setSave(nextSave);
    setLine({ step: nextSave.stepIndex, index: 0 });
    setShowRecap(recapOf(chapterById[id], nextSave, collectEvidence(chapterById[id])) !== null);
    try {
      localStorage.setItem(LAST_CHAPTER_KEY, id);
    } catch {
      // 覚えておけなくても遊べる
    }
    goScreen('game');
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
          updateSound({ ...soundSettings, muted: false, volume: Number(e.target.value) / 100 });
        }}
      />
    </div>
  );

  const topBar = (
    <div className="top-bar">
      <span className="top-title">{APP_SHORT_TITLE}</span>
      {soundControl}
    </div>
  );

  const textSizeControl = (
    <div className="text-size-control" role="group" aria-label="文字サイズ">
      <span>文字サイズ</span>
      {TEXT_SIZES.map((t) => (
        <button
          key={t}
          className={`small-choice${t === textSize ? ' selected' : ''}`}
          aria-pressed={t === textSize}
          onClick={() => {
            se('select');
            setTextSize(t);
          }}
        >
          {TEXT_SIZE_LABEL[t]}
        </button>
      ))}
    </div>
  );

  const volumeSlider = (label: string, key: 'bgm' | 'se') => (
    <label className="setting-row">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(soundSettings[key] * 100)}
        aria-label={label}
        onChange={(e) => {
          startSound();
          updateSound({ ...soundSettings, [key]: Number(e.target.value) / 100 });
        }}
      />
    </label>
  );
  const flagToggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <div className="setting-row">
      <span>{label}</span>
      <button
        className={`small-choice${value ? ' selected' : ''}`}
        aria-pressed={value}
        aria-label={label}
        onClick={() => {
          se('select');
          set(!value);
        }}
      >
        {value ? 'オン' : 'オフ'}
      </button>
    </div>
  );
  const settingsCard = (
    <section className="card settings" aria-label="設定">
      <h2>設定</h2>
      {textSizeControl}
      {volumeSlider('BGMの音量', 'bgm')}
      {volumeSlider('効果音の音量', 'se')}
      {flagToggle('オート送り', autoPlay, setAutoPlay)}
      {flagToggle('調べていない場所を光らせる', glowOn, setGlowOn)}
      <form
        className="setting-row hero-name"
        onSubmit={(e) => {
          e.preventDefault();
          se('select');
          const name = normalizeHeroName(heroDraft);
          saveHeroName(name);
          setHeroName(name);
          setHeroDraft(name === HERO_SPEAKER ? '' : name);
        }}
      >
        <label htmlFor="hero-name">主人公の名前</label>
        <input
          id="hero-name"
          value={heroDraft}
          maxLength={HERO_NAME_MAX}
          placeholder={HERO_SPEAKER}
          onChange={(e) => setHeroDraft(e.target.value)}
        />
        <button type="submit" className="small-choice">
          決める
        </button>
      </form>
      <p className="note">いまの名前：{heroName}（会話の名前の欄に出ます。空にすると「{HERO_SPEAKER}」）</p>
    </section>
  );

  const aboutDialog = showAbout && (

          <div className="dialog-backdrop">
            <section className="dialog about-dialog" role="dialog" aria-modal="true" aria-labelledby="about-title">
              <h2 id="about-title">{about.title}</h2>
              <div className="about-body">
                {about.sections.map((sec) => (
                  <section key={sec.heading}>
                    <h3>{sec.heading}</h3>
                    <p>{sec.body}</p>
                  </section>
                ))}
              </div>
              <button className="primary" onClick={() => setShowAbout(false)}>
                {about.closeLabel}
              </button>
            </section>
          </div>
  );

  // シリーズのタイトル（最初の画面）：シリーズ名とキャッチコピーだけを出す
  if (screen === 'title') {
    return (
      <Stage scene={{ background: 'town', characters: [] }}>
        <div className="top-bar over-series">
          <span />
          {soundControl}
        </div>
        <section className="series-title" aria-label={SERIES_TITLE}>
          <div className="series-logo">
            <span className="logo-square" aria-hidden="true" />
            <h1 className="series-name">{SERIES_TITLE}</h1>
            <p className="series-en">{APP_TITLE_EN}</p>
            <p className="series-catch">{CATCH_COPY}</p>
          </div>
          <div className="series-actions">
            <button className="primary" onClick={() => goScreen('select')}>
              {series.startLabel}
            </button>
            <p className="series-notice">{about.shortNotice}</p>
            <button className="about-entry" onClick={() => setShowAbout(true)}>
              {about.buttonLabel}
            </button>
          </div>
        </section>
        {aboutDialog}
      </Stage>
    );
  }

  // 資格を選ぶ
  if (screen === 'select') {
    return (
      <Stage scene={{ background: 'town', characters: [] }}>
        {topBar}
        <section className="panel select-panel" aria-label={series.selectHeading}>
          <h1>{series.selectHeading}</h1>
          <p className="note">{series.selectIntro}</p>
          {series.editions.map((e) =>
            e.available ? (
              <button key={e.id} className="edition-card" onClick={() => goScreen('edition')}>
                <span className="edition-name">{EDITION_NAME}</span>
                <span className="edition-desc">{e.description}</span>
              </button>
            ) : (
              <div key={e.id} className="edition-card disabled" aria-disabled="true">
                <span className="edition-name">
                  {e.name} <span className="badge">{series.comingSoonBadge}</span>
                </span>
                <span className="edition-desc">{e.description}</span>
              </div>
            ),
          )}
          <button onClick={() => goScreen('title')}>{series.backToTitleLabel}</button>
        </section>
      </Stage>
    );
  }

  // 宅建編のトップ（ここから章選択・続きから）
  if (screen === 'edition') {
    return (
      <Stage scene={{ background: 'town', characters: PAIR_NORMAL }}>
        {topBar}
        <section className="title-panel edition-panel">
          <h1 className="edition-title">
            {EDITION_NAME}
            <span className="edition-subtitle">{EDITION_SUBTITLE}</span>
          </h1>
          <button className="primary" onClick={() => goScreen('chapters')}>
            {series.editionOpenLabel}
          </button>
          {save.stepIndex > 0 && !save.cleared && (
            <button
              onClick={() => {
                setShowRecap(true);
                goScreen('game');
              }}
            >
              続きから（第{chapter.number}章）
            </button>
          )}
          {textSizeControl}
          <button className="about-entry" onClick={() => goScreen('select')}>
            {series.backToSelectLabel}
          </button>
        </section>
      </Stage>
    );
  }

  // 今日の後日談（期限が来た復習）の件数
  const dueCount = dueItems(review, Date.now()).length;
  const reviewButton = (
    <button
      className="review-entry"
      onClick={() => {
        setDrill(null);
        goScreen('review');
      }}
    >
      後日談（復習）：今日 {dueCount}件
    </button>
  );

  const reportButton = (
    <button className="review-entry" onClick={() => goScreen('report')}>
      弱点レポート
    </button>
  );
  const practiceButton = (
    <button
      className="review-entry"
      onClick={() => {
        setPracticeChapterId(null);
        goScreen('practice');
      }}
    >
      問題モード（問題だけ解く）
    </button>
  );

  // 宅建士レベル（習得した論点の数で上がる肩書き）
  const level = takkenLevel(buildWeaknessReport(review, questions, topics, subjects));
  const levelLine = (
    <p className="takken-level">
      宅建士レベル：<strong>{level.title}</strong>
      <small>
        （習得した論点 {level.masteredTopics} / {level.totalTopics}
        {level.toNext !== null ? `・次の肩書きまで あと${level.toNext}論点` : ''}）
      </small>
    </p>
  );

  // 連続学習日数（途切れても失うものはない）
  const streak = studyStreak(review, Date.now());
  const streakLine = (
    <p className="streak-line">
      連続学習：<strong>{streak.days}日</strong>
      {streak.days > 0 && !streak.studiedToday ? '（今日はまだ）' : ''}
    </p>
  );

  // 町の評判（クリアした章の数で商店街が元気になる）
  const clearedCount = chapterMap.filter((c) => c.playable && loadSave(c.id).cleared).length;
  const town = townState(clearedCount, townJson.stages);
  const townCard = (
    <section className="card town-card" aria-label={townJson.title}>
      <h2>
        {townJson.title}
        <span className="town-meter" aria-label={`${town.level} / ${town.maxLevel}`}>
          {'●'.repeat(town.level)}
          {'○'.repeat(town.maxLevel - town.level)}
        </span>
      </h2>
      <p className="town-label">{town.stage.label}</p>
      <p>{town.stage.text}</p>
      <p className="note">
        {town.toNext !== null ? `次の変化まで あと${town.toNext}章。` : ''}
        {townJson.note}
      </p>
    </section>
  );

  // 次にやること（1つだけ）
  const action = nextAction(chapterMap, loadSave, dueCount, chapterId);
  const actionButton = (
    <button
      className="primary next-action"
      onClick={() => {
        if (action.kind === 'review') {
          setDrill(null);
          goScreen('review');
        } else if (action.kind === 'report') goScreen('report');
        else openChapter(action.chapterId);
      }}
    >
      次にやること：
      {action.kind === 'review'
        ? `今日の後日談（${action.count}件）`
        : action.kind === 'report'
          ? '弱点レポートで苦手を特訓'
          : `第${chapterById[action.chapterId].number}章「${chapterById[action.chapterId].title}」${action.kind === 'continue' ? 'の続き' : 'を始める'}`}
    </button>
  );

  // 後日談・特訓・レポートの上部バー（やめる／音量）
  const quitBar = (to: typeof screen) => (
    <div className="top-bar">
      <button
        className="small-button"
        onClick={() => {
          setDrill(null);
          goScreen(to);
        }}
      >
        やめる
      </button>
      {soundControl}
    </div>
  );

  if (screen === 'review') {
    const back = drill ? drill.from : 'chapters';
    return (
      <ReviewSession
        key={drill?.title ?? 'review'}
        review={review}
        topBar={quitBar(back)}
        onRecord={recordReview}
        onExit={() => {
          setDrill(null);
          goScreen(back);
        }}
        exitLabel={drill ? (drill.from === 'report' ? '弱点レポートへ' : '問題モードへ') : '章選択へ'}
        drill={drill ?? undefined}
        plain={drill?.plain}
        se={se}
      />
    );
  }

  if (screen === 'report') {
    return (
      <WeaknessReport
        review={review}
        topBar={quitBar('chapters')}
        onDrill={(d) => {
          setDrill({ ...d, from: 'report' });
          goScreen('review');
        }}
        onExit={() => goScreen('chapters')}
      />
    );
  }

  if (screen === 'mock') {
    return <MockExam topBar={quitBar('chapters')} onRecord={recordReview} onExit={() => goScreen('chapters')} se={se} />;
  }

  if (screen === 'practice') {
    const startDrill = (title: string, ids: string[]) => {
      setDrill({ title, questionIds: ids, from: 'practice', plain: true });
      goScreen('review');
    };
    const picked = practiceChapterId ? chapterById[practiceChapterId] : null;
    if (picked) {
      // 章の要点（物語をとばす人向け）：集められる証拠の1行まとめと、新出用語
      const ids = chapterQuestionIds(picked);
      return (
        <Stage scene={{ background: 'office', characters: [] }}>
          {quitBar('chapters')}
          <section className="panel chapter-panel practice-panel" aria-label="この章の要点">
            <h1>
              第{picked.number}章「{picked.title}」の要点
            </h1>
            <p className="note">
              {picked.subject}／{picked.topic}
            </p>
            <section className="card">
              <h2>事件の手がかり</h2>
              <ul className="point-list">
                {collectEvidence(picked).map((e) => (
                  <li key={e.id}>
                    <strong>{e.label}</strong>：{e.summary}
                  </li>
                ))}
              </ul>
            </section>
            {(picked.terms?.length ?? 0) > 0 && (
              <section className="card terms">
                <h2>この章の用語</h2>
                <dl>
                  {picked.terms!.map((t) => (
                    <div key={t.id}>
                      <dt>{t.word}</dt>
                      <dd>
                        {t.meaning}{' '}
                        <a className="term-search" href={searchUrl(t.word)} target="_blank" rel="noopener noreferrer">
                          {lookup.glossarySearchLabel}
                        </a>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <p className="note">{picked.draftNotice}</p>
            <button className="primary" onClick={() => startDrill(`第${picked.number}章の問題`, ids)}>
              この章の問題を解く（{ids.length}問）
            </button>
            <button
              onClick={() => {
                se('select');
                setPracticeChapterId(null);
              }}
            >
              問題モードの一覧へ
            </button>
          </section>
        </Stage>
      );
    }
    return (
      <Stage scene={{ background: 'office', characters: [] }}>
        {quitBar('chapters')}
        <section className="panel chapter-panel practice-panel" aria-label="問題モード">
          <h1>問題モード</h1>
          <p className="note">物語をとばして、通常形式の問題だけを解きます。答えは後日談（復習）の記録に入ります。</p>
          <h2>科目別テスト（{PRACTICE_SIZE}問まで）</h2>
          {subjects.map((sub) => {
            const ids = questions.filter((q) => q.subject === sub.code).map((q) => q.id);
            if (ids.length === 0) return null;
            return (
              <button
                key={sub.code}
                className="review-entry"
                onClick={() => startDrill(`${sub.name}のテスト`, subjectTestQuestions(ids, review, PRACTICE_SIZE, Date.now()))}
              >
                {sub.name}（全{ids.length}問から）
              </button>
            );
          })}
          <h2>章ごとの問題</h2>
          <ul className="chapter-list">
            {chapterMap
              .filter((c) => c.playable)
              .map((c) => (
                <li key={c.id}>
                  <button
                    className="chapter"
                    onClick={() => {
                      se('select');
                      setPracticeChapterId(c.id);
                    }}
                  >
                    <span className="chapter-text">
                      第{c.number}章「{c.title}」
                      <small>
                        {c.subject}／{chapterQuestionIds(chapterById[c.id]).length}問
                      </small>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
          <button onClick={() => goScreen('chapters')}>章選択へ</button>
        </section>
      </Stage>
    );
  }

  if (screen === 'glossary') {
    const glossary = buildGlossary(Object.values(chapterById), loadSave);
    const count = glossary.reduce((n, g) => n + g.terms.length, 0);
    return (
      <Stage scene={{ background: 'office', characters: [] }}>
        {quitBar('chapters')}
        <section className="panel chapter-panel glossary-panel" aria-label="用語手帳">
          <h1>用語手帳（{count}語）</h1>
          <p className="note">章をクリアすると、その章で出会った用語が載ります。</p>
          {glossary.map((g) => (
            <section key={g.number} className="card terms">
              <h2>
                第{g.number}章「{g.title}」
              </h2>
              {g.unlocked ? (
                <dl>
                  {g.terms.map((t) => (
                    <div key={t.id}>
                      <dt>{t.word}</dt>
                      <dd>
                        {t.meaning}{' '}
                        <a className="term-search" href={searchUrl(t.word)} target="_blank" rel="noopener noreferrer">
                          {lookup.glossarySearchLabel}
                        </a>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="note">第{g.number}章をクリアすると載ります。</p>
              )}
            </section>
          ))}
          <button className="primary" onClick={() => goScreen('chapters')}>
            章選択へ
          </button>
        </section>
      </Stage>
    );
  }

  if (screen === 'chapters') {
    return (
      <Stage scene={{ background: 'office', characters: [] }}>
        {topBar}
        <section className="panel chapter-panel">
          <h1>{APP_SHORT_TITLE}</h1>
          <p className="catch">章の⬜︎を埋めていこう。</p>
          {levelLine}
          {streakLine}
          {actionButton}
          <ul className="chapter-list">
            {chapterMap.map((c) => {
              const status = c.playable ? chapterStatus(loadSave(c.id)) : null;
              return (
                <li key={c.id}>
                  <button className="chapter" disabled={!c.playable} onClick={() => openChapter(c.id)}>
                    <span className="blank-state">{status === 'cleared' || status === 'mastered' ? '✓' : '⬜︎'}</span>
                    <span className="chapter-text">
                      第{c.number}章「{c.title}」
                      <small>
                        {c.subject}／{c.topic}
                        {c.playable ? '' : '（準備中）'}
                      </small>
                    </span>
                    {status && (
                      <span className={`chapter-status status-${status}`}>{CHAPTER_STATUS_LABEL[status]}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="note">習得＝クリアして、確認問題に基準以上正解した章</p>
          {townCard}
          {reviewButton}
          {reportButton}
          {practiceButton}
          <button className="review-entry" onClick={() => goScreen('mock')}>
            {mockExam.title}
          </button>
          <button className="review-entry" onClick={() => goScreen('glossary')}>
            用語手帳
          </button>
          {settingsCard}
          <button onClick={() => goScreen('edition')}>{series.editionTopLabel}</button>
        </section>
      </Stage>
    );
  }

  // チャプタークリア
  if (!step || !scene) {
    const mastered = isMastered(save);
    const nextChapter = nextPlayableChapter(chapter.id);
    const rated = rateChapter(chapter, save, (id) => bank.get(id)?.answerIndex ?? -1);
    return (
      <Stage scene={{ background: 'office-evening', characters: PAIR }}>
        {topBar}
        <section className="panel clear-panel">
          <div className="blank-mark solved" aria-hidden="true">✓</div>
          <h1>チャプタークリア</h1>
          <p>第{chapter.number}章「{chapter.title}」解決。その⬜︎、埋まった。</p>
          <section className="card">
            <h2>結果</h2>
            <p className="rating-line">
              評価：<strong className={`rating rating-${rated.rating}`}>{rated.rating}</strong>（{rated.points}点）
            </p>
            <p>
              依頼人の信頼：
              <span aria-label={`${rated.trust} / ${TRUST_MAX}`}>
                {'★'.repeat(rated.trust)}
                {'☆'.repeat(TRUST_MAX - rated.trust)}
              </span>
            </p>
            <p>
              物語の中の一発正解：{storyScore(save).correct} / {storyScore(save).total}
            </p>
            <p>ヒント使用：{hintedQuestionCount(save)}問</p>
            <p>
              確認問題：{save.confirmationCorrect} / {save.confirmationTotal}
              {mastered ? '（習得）' : '（復習キュー登録：次章へは進めます）'}
            </p>
            <p className="note">評価は「一発正解・信頼・確認問題」から出す目安です（ヒントを使っても下がりません）。</p>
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
          {nextChapter && (
            <button className="primary" onClick={() => openChapter(nextChapter.id)}>
              第{nextChapter.number}章「{nextChapter.title}」へ進む
            </button>
          )}
          <button className={nextChapter ? undefined : 'primary'} onClick={() => goScreen('chapters')}>
            章選択へ
          </button>
          {reviewButton}
          <button onClick={restart}>第{chapter.number}章を最初から</button>
        </section>
        {restartDialog}
      </Stage>
    );
  }

  const phaseIndex = PHASES.indexOf(step.phase);
  const currentLine = step.type === 'dialogue' ? step.lines[lineIndex] : undefined;
  const choiceFeedback = feedback ? splitSpeaker(feedback) : null;
  const hintedInFile = !!hintedEvidenceId && save.evidenceIds.includes(hintedEvidenceId);
  const gameLog = showLog ? readLog(chapter, save.stepIndex, step.type === 'dialogue' ? lineIndex : -1) : [];
  const recap = showRecap ? recapOf(chapter, save, chapterEvidence) : null;

  return (
    <Stage scene={scene} headerHeight={headerHeight}>
      <header className="game-header" ref={headerRef}>
        <div className="header-row">
          <p className="chapter-name" title={`第${chapter.number}章「${chapter.title}」`}>
            第{chapter.number}章「{chapter.title}」
          </p>
          {soundControl}
        </div>
        <ol className="phases" aria-label="フェーズ進行">
          {PHASES.map((p, i) => (
            <li key={p} className={i < phaseIndex ? 'done' : i === phaseIndex ? 'current' : ''}>
              {i < phaseIndex ? '✓' : '⬜︎'} {p}
            </li>
          ))}
        </ol>
        {confirmLeftMs !== null && timed && (
          <p className={`confirm-timer${confirmLeftMs === 0 ? ' over' : ''}`} role="timer" aria-label="確認問題の目安の時間">
            {confirmLeftMs > 0
              ? `確認問題 目安の残り時間 ${formatClock(confirmLeftMs)}（${timed.minutes}分）`
              : '目安の時間をすぎました。このまま解けます。'}
          </p>
        )}
        <div className="header-actions">
          <button
            className={`small-button${hintedInFile ? ' hinted' : ''}`}
            onClick={() => {
              se('select');
              setShowEvidence(true);
            }}
          >
            事件ファイル（証拠 {evidence.length}件）{hintedInFile ? ' ★' : ''}
          </button>
          <button
            className="small-button"
            onClick={() => {
              se('select');
              setShowLog(true);
            }}
          >
            ログ
          </button>
          <button className="small-button" onClick={() => goScreen('chapters')}>
            章選択へ
          </button>
          <button className="small-button" aria-label="最初からやり直す" onClick={restart}>
            やり直す
          </button>
        </div>
      </header>

      {step.type === 'dialogue' && currentLine && (
        <>
          <div className="novel-controls">
            <button
              className={`small-button${autoPlay ? ' on' : ''}`}
              aria-pressed={autoPlay}
              onClick={() => {
                se('select');
                setAutoPlay(!autoPlay);
              }}
            >
              オート
            </button>
            {skippable && (
              <button
                className={`small-button${skipping ? ' on' : ''}`}
                aria-pressed={skipping}
                onClick={() => {
                  se('select');
                  setSkipping(!skipping);
                }}
              >
                既読スキップ
              </button>
            )}
          </div>
          <TextBox
            key={`${step.id}-${lineIndex}`}
            speaker={currentLine.speaker}
            text={currentLine.text}
            onAdvance={advanceDialogue}
            auto={autoPlay && !overlayOpen && !skipping}
          />
        </>
      )}

      {step.type === 'choice' && !feedback && (
        <section className="overlay">
          <h2>{step.prompt}</h2>
          {choiceOrder(`${step.id}#options`, 0, step.options.length).map((i) => ({ opt: step.options[i], i })).map(({ opt, i }) => (
            <button
              key={i}
              className="option"
              onClick={() => {
                setPicked(i);
                setFeedback(opt.feedback);
                if (opt.correct) se(addEvidence(step.evidence) ? 'evidence' : 'correct');
                else se('wrong');
              }}
            >
              {opt.text}
            </button>
          ))}
        </section>
      )}

      {step.type === 'choice' && choiceFeedback && picked !== null && (
        <>
          <TextBox key={feedback} speaker={choiceFeedback.speaker} text={choiceFeedback.text} />
          <div className="action-row">
            {!step.options[picked].correct ? (
              <button
                className="primary"
                onClick={() => {
                  se('select');
                  setPicked(null);
                  setFeedback(null);
                }}
              >
                もう一度聞く
              </button>
            ) : (
              <button className="primary" onClick={next}>
                次へ
              </button>
            )}
          </div>
        </>
      )}

      {step.type === 'explore' && !spot && (
        <section className="overlay">
          <h2>{step.prompt}</h2>
          {step.spots.map((sp) => (
            <button
              key={sp.id}
              className={`option${idleGlow && !visitedSpots.includes(sp.id) ? ' glow' : ''}`}
              onClick={() => {
                setSave((s) => visitSpot(s, sp.id));
                setSpot(sp);
                se(addEvidence(sp.evidence) ? 'evidence' : 'select');
              }}
            >
              {visitedSpots.includes(sp.id) ? '✓ ' : '⬜︎ '}
              {sp.label}
            </button>
          ))}
          {!canLeaveExplore(step, visitedSpots) ? (
            <p className="note">三島先輩：まだ確認していないことがあるわ。</p>
          ) : (
            <button className="primary" onClick={next}>
              解決パートへ
            </button>
          )}
        </section>
      )}

      {step.type === 'explore' && spot?.evidence && (
        <div className="doc-overlay">
          <DocumentCard key={spot.id} evidence={spot.evidence} stamp />
        </div>
      )}

      {step.type === 'explore' && spot && (
        <TextBox
          key={spot.id}
          speaker={spot.evidence ? `調査メモ：${spot.evidence.label}` : '調査メモ'}
          text={spot.text}
          onAdvance={() => {
            se('advance');
            setSpot(null);
          }}
        />
      )}

      {step.type === 'question' && question && (
        <div className="overlay learning">
          <QuestionView
            key={step.id}
            step={step}
            question={question}
            attempts={questionAttempts}
            hintLevel={save.hintsUsed[step.id] ?? 0}
            onHint={() => {
              se('select');
              setSave((s) =>
                takeHint(s, step.id, statusOf(s.attempts[step.id] ?? [], question.answerIndex, false) === 'solved'),
              );
            }}
            onAttempt={(i) => {
              se(i === question.answerIndex ? 'correct' : 'wrong');
              // 最初の答えだけを復習の記録に渡す（物語側は結果を渡すだけ。判定は src/learning/）
              if (questionAttempts.length === 0) {
                recordReview(question.questionId, {
                  correct: i === question.answerIndex,
                  hinted: (save.hintsUsed[step.id] ?? 0) > 0,
                  ms: Date.now() - shownAt.current,
                  source: step.confirmation ? 'confirmation' : 'story',
                });
              }
              setSave((s) => recordAttempt(s, step.id, i, question.answerIndex, step.confirmation === true));
            }}
            onNext={next}
          />
        </div>
      )}

      {step.type === 'order' && (
        <div className="overlay learning">
          <OrderView
            key={step.id}
            draft={chapter.reviewed === false}
            step={step}
            attempts={orderAttempts}
            hintLevel={save.hintsUsed[step.id] ?? 0}
            onSubmit={(order) => {
              se(order.join() === step.answer.join() ? 'correct' : 'wrong');
              setSave((s) => recordOrderAttempt(s, step.id, order, step.answer));
            }}
            onHint={() => {
              se('select');
              setSave((s) =>
                takeHint(s, step.id, orderStatus(s.orderAttempts[step.id] ?? [], step.answer) === 'solved'),
              );
            }}
            onNext={next}
          />
        </div>
      )}

      {step.type === 'present' && (
        <div className="overlay learning">
          <PresentView
            key={step.id}
            draft={chapter.reviewed === false}
            step={step}
            evidence={evidence}
            attempts={presentAttempts}
            hintLevel={save.hintsUsed[step.id] ?? 0}
            onPresent={(id) => {
              se(id === step.answerEvidenceId ? 'correct' : 'wrong');
              setSave((s) => recordPresentAttempt(s, step.id, id, step.answerEvidenceId));
            }}
            onHint={() => {
              se('select');
              setSave((s) =>
                takeHint(
                  s,
                  step.id,
                  presentStatus(s.presentAttempts[step.id] ?? [], step.answerEvidenceId) === 'solved',
                ),
              );
            }}
            onNext={next}
          />
        </div>
      )}

      {showEvidence && (
        <section className="overlay evidence-panel evidence" aria-label="事件ファイル">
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
                  {e.document && <DocumentCard evidence={e} />}
                </li>
              ))}
            </ul>
          )}
          <button
            className="primary"
            onClick={() => {
              se('select');
              setShowEvidence(false);
            }}
          >
            閉じる
          </button>
        </section>
      )}
      {showLog && (
        <section className="overlay evidence-panel log-panel" aria-label="会話ログ">
          <h2>会話ログ</h2>
          {gameLog.length === 0 ? (
            <p className="note">まだ会話はない。</p>
          ) : (
            <ol className="log-list">
              {gameLog.map((l, i) => (
                <li key={i}>
                  <strong>{displaySpeaker(l.speaker, heroName)}</strong>
                  <br />
                  {l.text}
                </li>
              ))}
            </ol>
          )}
          <button
            className="primary"
            onClick={() => {
              se('select');
              setShowLog(false);
            }}
          >
            閉じる
          </button>
        </section>
      )}
      {recap && (
        <div className="dialog-backdrop">
          <section className="dialog recap-panel" role="dialog" aria-modal="true" aria-label="これまでのあらすじ">
            <h2>これまでのあらすじ</h2>
            <p>
              第{chapter.number}章「{chapter.title}」 いまは<strong>「{recap.phase}」</strong>の途中。
            </p>
            <h3>集めた証拠（{recap.evidence.length}件）</h3>
            {recap.evidence.length === 0 ? (
              <p className="note">まだ証拠はない。</p>
            ) : (
              <ul>
                {recap.evidence.map((e) => (
                  <li key={e.id}>
                    <strong>▣ {e.label}</strong>
                    <br />
                    {e.summary}
                  </li>
                ))}
              </ul>
            )}
            {recap.lastLines.length > 0 && (
              <>
                <h3>直前の会話</h3>
                <ol className="log-list">
                  {recap.lastLines.map((l, i) => (
                    <li key={i}>
                      <strong>{displaySpeaker(l.speaker, heroName)}</strong>
                      <br />
                      {l.text}
                    </li>
                  ))}
                </ol>
              </>
            )}
            <button
              className="primary"
              onClick={() => {
                se('select');
                setShowRecap(false);
              }}
            >
              続きを遊ぶ
            </button>
          </section>
        </div>
      )}
      {restartDialog}
    </Stage>
  );
}
