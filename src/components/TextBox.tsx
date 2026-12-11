import { useEffect, useRef, useState } from 'react';
import { autoDelayMs } from '../game/assist';
import { displaySpeaker } from '../game/heroName';

/**
 * サウンドノベルのテキストボックス。
 * タイプライター表示。クリック/タップで全文表示 → もう一度で onAdvance。
 * 端末が「動きを減らす」設定なら、最初から全文を出す（読みやすさ優先。画面テストもこの設定で動かす）。
 */
const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function TextBox({
  speaker,
  text,
  onAdvance,
  hint = '▼',
  auto = false,
}: {
  speaker?: string;
  text: string;
  onAdvance?: () => void;
  hint?: string;
  // オート送り：全文が出たら、少し待って自動で次へ
  auto?: boolean;
}) {
  const [count, setCount] = useState(() => (reduceMotion() ? text.length : 0));
  const done = count >= text.length;
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (reduceMotion()) {
      setCount(text.length);
      return;
    }
    setCount(0);
    timer.current = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          if (timer.current !== null) window.clearInterval(timer.current);
          return c;
        }
        return c + 1;
      });
    }, 28);
    return () => {
      if (timer.current !== null) window.clearInterval(timer.current);
    };
  }, [text]);

  // 親の再描画で関数が作り直されても、待ち時間を数え直さない
  const advanceRef = useRef(onAdvance);
  advanceRef.current = onAdvance;
  const canAdvance = !!onAdvance;
  useEffect(() => {
    if (!auto || !done || !canAdvance) return;
    const t = window.setTimeout(() => advanceRef.current?.(), autoDelayMs(text));
    return () => window.clearTimeout(t);
  }, [auto, done, canAdvance, text]);

  const handleClick = () => {
    if (!done) {
      if (timer.current !== null) window.clearInterval(timer.current);
      setCount(text.length);
    } else {
      onAdvance?.();
    }
  };

  return (
    <div
      className="textbox"
      role="button"
      tabIndex={0}
      aria-label={text}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {speaker && <span className="name-plate">{displaySpeaker(speaker)}</span>}
      <p className="textbox-text">
        {text.slice(0, count)}
        {done && onAdvance && <span className="next-hint">{hint}</span>}
      </p>
    </div>
  );
}
