// 手順組み立ての画面。カードをタップして上の⬜︎枠に順に入れる。入れたカードをタップすると外れる。
// 誤答 → 反応（「不正解」とは出さない）→ 先輩のひとこと → カードを並べ替えて再挑戦。正解後に解説。
import { useState } from 'react';
import {
  MAX_HINT_LEVEL,
  choiceOrder,
  firstWrongSlot,
  lockedCardCount,
  orderStatus,
} from '../game/engine';
import { DraftNote } from './DraftNote';
import type { OrderStep } from '../game/types';

interface Props {
  step: OrderStep;
  attempts: string[][];
  hintLevel: number;
  onSubmit: (order: string[]) => void;
  onHint: () => void;
  onNext: () => void;
  // 章が監修前なら、解説の下に共通の注意書きを出す
  draft?: boolean;
}

export function OrderView({ step, attempts, hintLevel, onSubmit, onHint, onNext, draft = false }: Props) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [retrying, setRetrying] = useState(false);
  const status = orderStatus(attempts, step.answer);
  const last = attempts[attempts.length - 1];
  const textOf = (id: string) => step.cards.find((c) => c.id === id)?.text ?? id;

  // 誤答の直後：自分の並びと、反応・先輩のひとこと
  if (status === 'retry' && !retrying) {
    const wrongAt = firstWrongSlot(last, step.answer);
    const lines = step.wrongFeedback[step.answer[wrongAt]] ?? [];
    return (
      <section className="card">
        <h2>{step.prompt}</h2>
        <p className="note">あなたの並び：</p>
        <ol className="order-slots compact">
          {last.map((id) => (
            <li key={id}>{textOf(id)}</li>
          ))}
        </ol>
        <div className="reaction">
          {lines.map((line, i) => (
            <p key={i}>
              <strong>{line.speaker}</strong>
              <br />
              {line.text}
            </p>
          ))}
        </div>
        <button
          className="primary"
          onClick={() => {
            setPlaced([]);
            setRetrying(true);
          }}
        >
          もう一度考える
        </button>
      </section>
    );
  }

  if (status === 'solved') {
    return (
      <section className="card">
        <h2>{step.prompt}</h2>
        <ol className="order-slots">
          {step.answer.map((id) => (
            <li key={id} className="filled solved">
              <span className="slot-mark" aria-hidden="true">✓</span>
              {textOf(id)}
            </li>
          ))}
        </ol>
        <p className="feedback">{'正解。その⬜︎、埋まった。\n' + step.explanation}</p>
          {draft && <DraftNote />}
        <button className="primary" onClick={onNext}>
          次へ
        </button>
      </section>
    );
  }

  // 並べている途中。ヒント3では最初の数枚を正しい位置に固定する
  const locked = hintLevel >= MAX_HINT_LEVEL ? step.answer.slice(0, lockedCardCount(step.answer.length)) : [];
  const current = [...locked, ...placed.filter((id) => !locked.includes(id))];
  // カードの表示順は回ごとに変える（attemptNo+1 で、最初から正解順に見えないようにする）
  const pool = choiceOrder(`${step.id}#cards`, attempts.length + 1, step.cards.length)
    .map((i) => step.cards[i].id)
    .filter((id) => !current.includes(id));
  const hints = step.hints;

  return (
    <section className="card">
      <h2>{step.prompt}</h2>
      {hintLevel > 0 && (
        <div className="hints" aria-live="polite">
          {[hints.direction, hints.location].slice(0, hintLevel).map((line, i) => (
            <p key={i}>
              <span className="hint-label">ヒント{i + 1}</span>
              <strong>{line.speaker}</strong>
              <br />
              {line.text}
            </p>
          ))}
          {locked.length > 0 && (
            <p>
              <span className="hint-label">ヒント3</span>最初の{locked.length}枚を正しい位置に置きました。
            </p>
          )}
        </div>
      )}
      <ol className="order-slots">
        {step.answer.map((_, slot) => {
          const id = current[slot];
          const isLocked = id !== undefined && locked.includes(id);
          return (
            <li key={slot} className={id ? 'filled' : 'empty'}>
              {id ? (
                <button
                  className="slot-card"
                  disabled={isLocked}
                  onClick={() => setPlaced((p) => p.filter((x) => x !== id))}
                >
                  {textOf(id)}
                  {isLocked && <span className="mark">ヒント3で固定</span>}
                </button>
              ) : (
                <span className="slot-empty" aria-label={`${slot + 1}番目（空き）`}>⬜︎</span>
              )}
            </li>
          );
        })}
      </ol>
      {pool.map((id) => (
        <button key={id} className="option card-choice" onClick={() => setPlaced((p) => [...p, id])}>
          {textOf(id)}
        </button>
      ))}
      {current.length === step.answer.length && (
        <button
          className="primary"
          onClick={() => {
            setRetrying(false);
            onSubmit(current);
          }}
        >
          この順で決める
        </button>
      )}
      {hintLevel < MAX_HINT_LEVEL && (
        <button className="hint-button" onClick={onHint}>
          ヒントを見る（{hintLevel + 1} / {MAX_HINT_LEVEL}）
        </button>
      )}
    </section>
  );
}
