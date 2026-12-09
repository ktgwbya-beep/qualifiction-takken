// 舞台（背景・立ち絵・その上の中身）。章の画面と後日談の画面で共通に使う
import type { CSSProperties, ReactNode } from 'react';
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
  // 重ねて出す枠（.overlay）は、見出しの高さ（--header-h）の下から始める
  const style = headerHeight ? ({ '--header-h': `${Math.ceil(headerHeight) + 8}px` } as CSSProperties) : undefined;
  return (
    <main className="stage" style={style}>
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
