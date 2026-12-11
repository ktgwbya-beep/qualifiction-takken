// 後日談（復習）の画面。期限が来た問題を、短い後日談の会話 → 通常形式の問題の順で出す。
// どの問題を出すか・習熟度の上げ下げは src/learning/review.ts。この画面は結果を渡すだけ。
import { useState, type ReactNode } from 'react';
import reviewJson from '../data/review.json';
import { resolveQuestion } from '../game/questionBank';
import { bank } from '../game/questionData';
import { sceneOf } from '../game/staging';
import type { BackgroundId, DialogueLine, DialogueStep, QuestionStep } from '../game/types';
import { SESSION_SIZE, dueItems, nextDueAt, type ReviewResult, type ReviewState } from '../learning/review';
import type { SeName } from '../audio/sound';
import { QuestionView } from './QuestionView';
import { Stage } from './Stage';
import TextBox from './TextBox';

// 上部バー（やめる・音量）の高さ。重ねる枠はこの下から出す
const TOP_BAR_HEIGHT = 52;

interface Scene {
  background: BackgroundId;
  lines: DialogueLine[];
}
const data = reviewJson as unknown as {
  title: string;
  draftNotice: string;
  topics: Record<string, Scene>;
  default: Scene;
  empty: DialogueLine[];
  end: DialogueLine[];
  doneForToday: string;
};

// 後日談の会話を、章の会話と同じ形（DialogueStep）にして演出の決め方を使い回す
const talk = (id: string, s: Scene): DialogueStep => ({
  type: 'dialogue',
  id,
  phase: '結末・確認',
  background: s.background,
  bgm: 'warm',
  lines: s.lines,
});

function sceneForQuestion(questionId: string): Scene {
  const q = bank.get(questionId);
  const topic = q?.topics.find((t) => data.topics[t]);
  return topic ? data.topics[topic] : data.default;
}

interface Props {
  review: ReviewState;
  topBar: ReactNode;
  onRecord: (questionId: string, r: ReviewResult) => void;
  onExit: () => void;
  se: (name: SeName) => void;
  // 特訓（弱点レポートから）のときに渡す。期限に関係なく、この問題を出す
  drill?: { title: string; questionIds: string[] };
  // 問題モード：後日談の会話を出さず、問題だけを続けて出す
  plain?: boolean;
  exitLabel?: string;
}

export function ReviewSession({ review, topBar, onRecord, onExit, se, drill, plain = false, exitLabel = '章選択へ' }: Props) {
  const title = drill?.title ?? data.title;
  // 始めた時点で期限が来ている問題を、上限まで（途中で記録が変わっても並びは変えない）
  const [queue] = useState(
    () => drill?.questionIds ?? dueItems(review, Date.now()).slice(0, SESSION_SIZE).map((i) => i.questionId),
  );
  const [index, setIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [part, setPart] = useState<'talk' | 'question'>(plain ? 'question' : 'talk');
  const [attempts, setAttempts] = useState<number[]>([]);
  const [correct, setCorrect] = useState(0);
  const [shownAt, setShownAt] = useState(() => Date.now());

  const lines = (list: DialogueLine[], onLast: () => void, bg: BackgroundId = 'office-evening') => {
    const step = talk('review-talk', { background: bg, lines: list });
    const i = Math.min(lineIndex, list.length - 1);
    return (
      <Stage headerHeight={TOP_BAR_HEIGHT} scene={sceneOf(step, i)}>
        {topBar}
        <TextBox
          key={`${index}-${part}-${i}`}
          speaker={list[i].speaker}
          text={list[i].text}
          onAdvance={() => {
            se('advance');
            if (i < list.length - 1) setLineIndex(i + 1);
            else onLast();
          }}
        />
      </Stage>
    );
  };

  // 今日の後日談がない
  if (queue.length === 0) {
    const next = nextDueAt(review, Date.now());
    return (
      <Stage headerHeight={TOP_BAR_HEIGHT} scene={sceneOf(talk('review-empty', { background: 'office-evening', lines: data.empty }), 0)}>
        {topBar}
        <TextBox speaker={data.empty[0].speaker} text={data.empty[0].text} />
        <section className="overlay review-panel">
          <h2>{title}</h2>
          <p>今日の後日談：0件</p>
          {next !== null && <p className="note">次の後日談：{new Date(next).toLocaleDateString('ja-JP')} から</p>}
          <button className="primary" onClick={onExit}>
            {exitLabel}
          </button>
        </section>
      </Stage>
    );
  }

  // 全部終わった
  if (index >= queue.length) {
    const last = data.end[data.end.length - 1];
    return (
      <Stage headerHeight={TOP_BAR_HEIGHT} scene={sceneOf(talk('review-end', { background: 'office-evening', lines: data.end }), data.end.length - 1)}>
        {topBar}
        <TextBox speaker={last.speaker} text={last.text} />
        <section className="overlay review-panel">
          <h2>{title}：おわり</h2>
          <p>
            正解：{correct} / {queue.length}
          </p>
          {!drill && dueItems(review, Date.now()).length === 0 && <p className="done-today">{data.doneForToday}</p>}
          <p className="note">{data.draftNotice}</p>
          <button className="primary" onClick={onExit}>
            {exitLabel}
          </button>
        </section>
      </Stage>
    );
  }

  const questionId = queue[index];
  const scene = sceneForQuestion(questionId);

  if (part === 'talk') {
    return lines(
      scene.lines,
      () => {
        setPart('question');
        setShownAt(Date.now());
      },
      scene.background,
    );
  }

  // 通常形式の問題（物語の問いかけではなく stem を出す。1回だけ答える）
  const step: QuestionStep = {
    type: 'question',
    id: `review-${questionId}`,
    phase: '結末・確認',
    questionId,
    confirmation: true,
  };
  const question = resolveQuestion(step, bank);
  const solved = attempts.length > 0;
  const lastCorrect = attempts[0] === question.answerIndex;
  const stageScene = sceneOf(talk('review-q', scene), scene.lines.length - 1, undefined);
  // 答えたら先輩の表情を変える
  const mood = solved ? (lastCorrect ? 'smile' : 'troubled') : 'normal';

  return (
    <Stage
      headerHeight={TOP_BAR_HEIGHT}
      scene={{
        background: stageScene.background,
        characters: [{ id: 'azusa', expression: mood, active: true }],
      }}
    >
      {topBar}
      <div className="overlay learning">
        <p className="note review-progress">
          {title} {index + 1} / {queue.length}
        </p>
        <QuestionView
          key={step.id + index}
          step={step}
          question={question}
          attempts={attempts}
          hintLevel={0}
          onHint={() => undefined}
          onAttempt={(i) => {
            if (solved) return;
            const ok = i === question.answerIndex;
            se(ok ? 'correct' : 'wrong');
            setAttempts([i]);
            if (ok) setCorrect((c) => c + 1);
            onRecord(questionId, { correct: ok, hinted: false, ms: Date.now() - shownAt, source: drill ? 'drill' : 'review' });
          }}
          onNext={() => {
            se('advance');
            setIndex(index + 1);
            setLineIndex(0);
            setPart(plain ? 'question' : 'talk');
            setShownAt(Date.now());
            setAttempts([]);
          }}
        />
      </div>
    </Stage>
  );
}
