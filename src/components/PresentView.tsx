// 証拠提示の画面。相手の主張に対し、集めた証拠から1つ選んで突きつける。
// 証拠は題名だけ並べ、押すと説明と「突きつける」ボタンが開く（一度に開くのは1つ）。
// 誤答 → 反応（「不正解」とは出さない）→ 先輩のひとこと → 並べ替えて再挑戦。正解後に解説。
import { useState } from 'react';
import { MAX_HINT_LEVEL, choiceOrder, keepTwoIds, presentStatus } from '../game/engine';
import { DraftNote } from './DraftNote';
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
  // 章が監修前なら、解説の下に共通の注意書きを出す
  draft?: boolean;
}

export function PresentView({ step, evidence, attempts, hintLevel, onPresent, onHint, onNext, draft = false }: Props) {
  const [retrying, setRetrying] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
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
      <div className="evidence-list">
        {shown.map((id) => {
          const e = evidence.find((x) => x.id === id)!;
          const isCorrect = answered && id === step.answerEvidenceId;
          const open = !answered && openId === id;
          return (
            <div key={id} className={`evidence-item${open ? ' open' : ''}`}>
              <button
                className={`option evidence-choice${isCorrect ? ' correct' : ''}`}
                aria-expanded={answered ? undefined : open}
                disabled={answered}
                onClick={() => setOpenId(open ? null : id)}
              >
                <span className="evidence-title">▣ {e.label}</span>
                {!answered && <span className="evidence-toggle" aria-hidden="true">{open ? '▲' : '▼'}</span>}
                {isCorrect && (
                  <>
                    <small className="evidence-summary">{e.summary}</small>
                    <span className="mark">✓ これで反論できた</span>
                  </>
                )}
              </button>
              {open && (
                <div className="evidence-detail">
                  <p>{e.summary}</p>
                  <button
                    className="primary present-button"
                    onClick={() => {
                      setRetrying(false);
                      setOpenId(null);
                      onPresent(id);
                    }}
                  >
                    この証拠を突きつける
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {answered && (
        <>
          <p className="feedback">{'正解。その⬜︎、埋まった。\n' + step.explanation}</p>
          {draft && <DraftNote />}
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
