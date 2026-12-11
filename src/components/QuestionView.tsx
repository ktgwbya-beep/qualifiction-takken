// 解決パート・確認問題の画面。
// 物語内の問題：誤答 → 反応（「不正解」とは出さない）→ 先輩のひとこと → 並べ替えて再挑戦。正解後に解説。
// 確認問題：1回だけ。答え合わせで正解と自分の答えに印を付けて解説。
import { useState } from 'react';
import { MAX_HINT_LEVEL, choiceOrder, statusOf, twoChoiceKeep } from '../game/engine';
import { DraftNote } from './DraftNote';
import { LookupLinks } from './LookupLinks';
import { topicNameOf } from '../game/questionData';
import type { ResolvedQuestion } from '../game/questionBank';
import type { QuestionStep } from '../game/types';

interface Props {
  step: QuestionStep;
  question: ResolvedQuestion;
  attempts: number[];
  // 使ったヒントの段階（0〜3）
  hintLevel: number;
  onAttempt: (choiceIndex: number) => void;
  onHint: () => void;
  onNext: () => void;
}

export function QuestionView({ step, question, attempts, hintLevel, onAttempt, onHint, onNext }: Props) {
  // 誤答の反応を読んだあと「もう一度考える」を押したか（再読み込み時は反応から表示し直す）
  const [retrying, setRetrying] = useState(false);
  const confirmation = step.confirmation === true;
  const status = statusOf(attempts, question.answerIndex, confirmation);
  const last = attempts[attempts.length - 1];
  const count = question.choices.length;

  const choiceButtons = (order: number[], answered: boolean) =>
    order.map((idx) => {
      const isCorrect = answered && idx === question.answerIndex;
      const isWrongPick = answered && idx === last && idx !== question.answerIndex;
      return (
        <button
          key={idx}
          className={`option${isCorrect ? ' correct' : ''}${isWrongPick ? ' wrong-pick' : ''}`}
          disabled={answered}
          onClick={() => {
            setRetrying(false);
            onAttempt(idx);
          }}
        >
          {question.choices[idx]}
          {isCorrect && <span className="mark">✓ 正解</span>}
          {isWrongPick && <span className="mark">✗ あなたの答え</span>}
        </button>
      );
    });

  // 誤答の直後：反応と先輩のひとこと（選択肢と解説は出さない）
  if (status === 'retry' && !retrying) {
    const lines = step.wrongFeedback?.[String(last)] ?? [];
    return (
      <section className="card">
        <h2>{question.prompt}</h2>
        <p className="note">あなたの答え：{question.choices[last]}</p>
        <div className="reaction">
          {lines.map((line, i) => (
            <p key={i}>
              <strong>{line.speaker}</strong>
              <br />
              {line.text}
            </p>
          ))}
        </div>
        <button className="primary" onClick={() => setRetrying(true)}>
          もう一度考える
        </button>
      </section>
    );
  }

  const answered = status === 'solved' || status === 'finished';
  // 表示順：回答中は「これまでの回数」番目の並び、回答後は最後に答えたときの並び
  const fullOrder = choiceOrder(step.id, answered ? attempts.length - 1 : attempts.length, count);
  // ヒント3（2択化）：回答中だけ、正解とまだ選んでいない誤答1つに絞る
  const hints = !confirmation ? step.hints : undefined;
  const twoChoice = !answered && hints && hintLevel >= MAX_HINT_LEVEL;
  const keep = twoChoiceKeep(attempts, question.answerIndex, count);
  const order = twoChoice ? fullOrder.filter((i) => keep.includes(i)) : fullOrder;

  return (
    <section className="card">
      <h2>{question.prompt}</h2>
      {hints && !answered && hintLevel > 0 && (
        <div className="hints" aria-live="polite">
          {[hints.direction, hints.location].slice(0, hintLevel).map((line, i) => (
            <p key={i}>
              <span className="hint-label">ヒント{i + 1}</span>
              <strong>{line.speaker}</strong>
              <br />
              {line.text}
            </p>
          ))}
          {twoChoice && (
            <p>
              <span className="hint-label">ヒント3</span>選択肢を2つに絞りました。
            </p>
          )}
        </div>
      )}
      {choiceButtons(order, answered)}
      {hints && !answered && hintLevel < MAX_HINT_LEVEL && (
        <button className="hint-button" onClick={onHint}>
          ヒントを見る（{hintLevel + 1} / {MAX_HINT_LEVEL}）
        </button>
      )}
      {answered && (
        <>
          <p className="feedback">
            {(status === 'solved'
              ? '正解。その⬜︎、埋まった。'
              : '答え合わせ') +
              '\n' +
              question.explanation}
          </p>
          {question.choiceExplanations.some((t) => t.trim() !== '') && (
            <details className="choice-explanations">
              <summary>選択肢ごとの解説</summary>
              <ul>
                {fullOrder.map((idx) => (
                  <li key={idx}>
                    <strong>{question.choices[idx]}</strong>
                    <br />
                    {question.choiceExplanations[idx]}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {!question.reviewed && <DraftNote />}
          <LookupLinks lawRefs={question.lawRefs} topicNames={question.topics.map(topicNameOf)} />
          <button className="primary" onClick={onNext}>
            次へ
          </button>
        </>
      )}
    </section>
  );
}
