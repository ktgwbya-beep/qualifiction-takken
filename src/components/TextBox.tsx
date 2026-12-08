import { useEffect, useRef, useState } from 'react';

/**
 * サウンドノベルのテキストボックス。
 * タイプライター表示。クリック/タップで全文表示 → もう一度で onAdvance。
 */
export default function TextBox({
  speaker,
  text,
  onAdvance,
  hint = '▼',
}: {
  speaker?: string;
  text: string;
  onAdvance?: () => void;
  hint?: string;
}) {
  const [count, setCount] = useState(0);
  const done = count >= text.length;
  const timer = useRef<number | null>(null);

  useEffect(() => {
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
      {speaker && <span className="name-plate">{speaker}</span>}
      <p className="textbox-text">
        {text.slice(0, count)}
        {done && onAdvance && <span className="next-hint">{hint}</span>}
      </p>
    </div>
  );
}
