// 証拠提示の画面。相手の主張に対し、集めた証拠から1つ選んで突きつける。
// 誤答 → 反応（「不正解」とは出さない）→ 先輩のひとこと → 並べ替えて再挑戦。正解後に解説。
import { useState } from 'react';
import { MAX_HINT_LEVEL, choiceOrder, keepTwoIds, presentStatus } from '../game/engine';
import type { Evidence, PresentStep } from '../game/types';

interface Props {
  step: PresentStep;
  // プレイヤーが集めた証拠（集めた順）
  evidence: Evidence[];
  attempts: string[];
  hintLevel: number;
  onPresent: (evidenceId: string) => void;
  onHint: () => void;
  onNext: () => void;
}

export function PresentView({ step, evidence, attempts, hintLevel, onPresent, onHint, onNext }: Props) {
  const [retrying, setRetrying] = useState(false);
  const status = presentStatus(attempts, step.answerEvidenceId);
  const last = attempts[attempts.length - 1];
  const labelOf = (id: string) => evidence.find((e) => e.id === id)?.label ?? id;

  const claim = (
    <div className="reaction claim">
      <p>
        <strong>{step.claim.speaker}</strong>
        <br />
        {step.claim.text}
      </p>
    </div>
  );

  if (status === 'retry' && !retrying) {
    const lines = step.wrongFeedback[last] ?? step.wrongFeedback.default;
    return (
      <section className="card">
        {claim}
        <p className="note">突きつけた証拠：{labelOf(last)}</p>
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

  const answered = status === 'solved';
  const ids = evidence.map((e) => e.id);
  const order = choiceOrder(step.id, answered ? attempts.length - 1 : attempts.length, ids.length).map(
    (i) => ids[i],
  );
  const twoChoice = !answered && hintLevel >= MAX_HINT_LEVEL;
  const shown = twoChoice ? keepTwoIds(order, attempts, step.answerEvidenceId) : order;
  const hints = step.hints;

  return (
    <section className="card">
      {claim}
      <h2>{step.prompt}</h2>
      {!answered && hintLevel > 0 && (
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
              <span className="hint-label">ヒント3</span>証拠を2つに絞りました。
            </p>
          )}
        </div>
      )}
      {shown.map((id) => {
        const e = evidence.find((x) => x.id === id)!;
        const isCorrect = answered && id === step.answerEvidenceId;
        return (
          <button
            key={id}
            className={`option evidence-choice${isCorrect ? ' correct' : ''}`}
            disabled={answered}
            onClick={() => {
              setRetrying(false);
              onPresent(id);
            }}
          >
            <strong>▣ {e.label}</strong>
            <br />
            <small>{e.summary}</small>
            {isCorrect && <span className="mark">✓ これで反論できた</span>}
          </button>
        );
      })}
      {answered && (
        <>
          <p className="feedback">{'正解。その⬜︎、埋まった。\n' + step.explanation}</p>
          <button className="primary" onClick={onNext}>
            次へ
          </button>
        </>
      )}
      {!answered && hintLevel < MAX_HINT_LEVEL && (
        <button className="hint-button" onClick={onHint}>
          ヒントを見る（{hintLevel + 1} / {MAX_HINT_LEVEL}）
        </button>
      )}
    </section>
  );
}
