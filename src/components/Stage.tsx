// 舞台（背景・立ち絵・その上の中身）。章の画面と後日談の画面で共通に使う
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Scene } from '../game/staging';
import Background from './Background';
import Character from './Character';

// 立ち絵の並び（1人＝中央、2人＝左右、3人＝左・中央・右）
const slotClass = (i: number, total: number) =>
  total === 1 ? 'center' : total === 2 ? (i === 0 ? 'left' : 'right') : ['left', 'center', 'right'][i];

// 舞台：背景の上に立ち絵を並べ、その上に画面ごとの中身を重ねる
export function Stage({
  scene,
  headerHeight,
  children,
}: {
  scene: Pick<Scene, 'background' | 'characters'>;
  headerHeight?: number;
  children: ReactNode;
}) {
  // 下に出す選択肢の枠（.overlay）の高さを測る。低い枠なら立ち絵を持ち上げ、顔が枠の上に見えるようにする
  // （立ち絵の下の切れ目は枠の後ろに隠れる）。高い枠のときは持ち上げない（見出しにぶつかるため）
  const ref = useRef<HTMLElement>(null);
  const [overlayH, setOverlayH] = useState(0);
  useLayoutEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const measure = () => {
      const o = stage.querySelector<HTMLElement>(':scope > .overlay');
      const h = o && getComputedStyle(o).bottom !== 'auto' && o.offsetHeight < stage.clientHeight * 0.5 ? o.offsetHeight : 0;
      setOverlayH((prev) => (prev === h ? prev : h));
    };
    measure();
    const ro = new ResizeObserver(measure);
    const mo = new MutationObserver(() => {
      ro.disconnect();
      stage.querySelectorAll(':scope > .overlay').forEach((el) => ro.observe(el));
      measure();
    });
    stage.querySelectorAll(':scope > .overlay').forEach((el) => ro.observe(el));
    mo.observe(stage, { childList: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  // 重ねて出す枠（.overlay）は、見出しの高さ（--header-h）までに収める
  const style = {
    ...(headerHeight ? { '--header-h': `${Math.ceil(headerHeight) + 8}px` } : {}),
    ...(overlayH ? { '--overlay-h': `${overlayH}px` } : {}),
  } as CSSProperties;
  return (
    <main ref={ref} className={`stage${overlayH ? ' with-low-overlay' : ''}`} style={style}>
      <Background id={scene.background} />
      <div className="characters">
        {scene.characters.map((c, i) => (
          <div key={c.id} className={`character-slot ${slotClass(i, scene.characters.length)}`}>
            <Character id={c.id} expression={c.expression} dimmed={!c.active} />
          </div>
        ))}
      </div>
      {children}
    </main>
  );
}
