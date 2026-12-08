import { useState } from 'react';
import assets from '../data/imageAssets.json';
import type { BackgroundId } from '../game/types';

/**
 * オリジナル背景。外部画像を使わず、SVG図形＋グラデーションで描く。
 * viewBox 390x700 を slice で全画面に敷く（390px幅優先、PCでも崩れない）。
 */
// 背景の画像（Hugging Face で生成。生成手順とプロンプトは docs/image-prompts.md）
export const backgroundImage = (id: BackgroundId) => `${import.meta.env.BASE_URL}images/backgrounds/${id}.webp`;

/**
 * 背景。public/images/backgrounds/ の画像を全画面に敷き、読み込めないときは SVG の簡易描画に切り替える。
 */
export default function Background({ id }: { id: BackgroundId }) {
  const src = backgroundImage(id);
  const [failed, setFailed] = useState<string | null>(null);
  if (!assets.backgrounds.includes(id) || failed === src) return <BackgroundSvg id={id} />;
  return <img className="bg-scene bg-image" src={src} alt="" aria-hidden="true" data-background={id} onError={() => setFailed(src)} />;
}

/** SVG の簡易描画（画像がないときの代わり） */
function BackgroundSvg({ id }: { id: BackgroundId }) {
  return (
    <svg
      className="bg-scene"
      viewBox="0 0 390 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky-day" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8d8f0" />
          <stop offset="0.7" stopColor="#e8f4e4" />
          <stop offset="1" stopColor="#f7ecd2" />
        </linearGradient>
        <linearGradient id="sky-evening" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b4a8a" />
          <stop offset="0.55" stopColor="#e07856" />
          <stop offset="1" stopColor="#f7c873" />
        </linearGradient>
        <linearGradient id="wall-office" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf6e3" />
          <stop offset="1" stopColor="#e8dcc0" />
        </linearGradient>
        <linearGradient id="wall-room" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3ead8" />
          <stop offset="1" stopColor="#d9c8a8" />
        </linearGradient>
        <linearGradient id="window-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfeaf7" />
          <stop offset="1" stopColor="#eef9e8" />
        </linearGradient>
        <linearGradient id="window-evening" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5aa0" />
          <stop offset="0.6" stopColor="#e88a5a" />
          <stop offset="1" stopColor="#f9d976" />
        </linearGradient>
      </defs>

      {(id === 'office' || id === 'office-evening') && (
        <g>
          <rect width="390" height="700" fill="url(#wall-office)" />
          {/* 窓 */}
          <rect x="30" y="40" width="330" height="270" rx="8" fill={id === 'office' ? 'url(#window-light)' : 'url(#window-evening)'} stroke="#8a7a5a" strokeWidth="6" />
          <line x1="195" y1="40" x2="195" y2="310" stroke="#8a7a5a" strokeWidth="5" />
          <line x1="30" y1="175" x2="360" y2="175" stroke="#8a7a5a" strokeWidth="5" />
          {id === 'office' ? (
            <g>
              <circle cx="90" cy="95" r="26" fill="#ffd95e" opacity="0.9" />
              <ellipse cx="270" cy="90" rx="42" ry="14" fill="#ffffff" opacity="0.85" />
              <ellipse cx="110" cy="240" rx="52" ry="16" fill="#ffffff" opacity="0.7" />
            </g>
          ) : (
            <g>
              <circle cx="290" cy="250" r="34" fill="#ffdf8e" opacity="0.95" />
              <ellipse cx="110" cy="110" rx="48" ry="13" fill="#4a3a6a" opacity="0.55" />
              <ellipse cx="280" cy="150" rx="56" ry="14" fill="#4a3a6a" opacity="0.45" />
            </g>
          )}
          {/* 物件写真ボード */}
          <rect x="24" y="340" width="120" height="150" rx="6" fill="#fffdf8" stroke="#c9b98f" strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1].map((c) => (
              <g key={`${r}-${c}`}>
                <rect x={36 + c * 54} y={354 + r * 44} width="44" height="30" fill={['#b7d7a8', '#a8c8e8', '#e8c8a8', '#c8b7e0', '#a8d8d0', '#e8b7b7'][r * 2 + c]} />
                <rect x={36 + c * 54} y={386 + r * 44} width="44" height="5" fill="#d8cdb2" />
              </g>
            )),
          )}
          {/* 観葉植物 */}
          <g>
            <path d="M330 520 q-6-70 -34-96 M330 520 q2-78 26-108 M330 520 q-2-60 2-92" stroke="#3e7d4e" strokeWidth="6" fill="none" strokeLinecap="round" />
            <ellipse cx="292" cy="418" rx="20" ry="10" fill="#4e9d5e" transform="rotate(-35 292 418)" />
            <ellipse cx="360" cy="406" rx="20" ry="10" fill="#4e9d5e" transform="rotate(35 360 406)" />
            <ellipse cx="332" cy="422" rx="18" ry="10" fill="#5cb06e" />
            <path d="M306 520 h52 l-6 54 h-40 z" fill="#b0703f" />
          </g>
          {/* 床と机 */}
          <rect y="560" width="390" height="140" fill={id === 'office' ? '#cdbb96' : '#9a7c5c'} />
          <rect x="0" y="540" width="390" height="26" fill="#8a6a48" />
          <rect x="60" y="500" width="90" height="42" rx="4" fill="#fffdf8" stroke="#c9b98f" strokeWidth="2" />
          <rect x="72" y="512" width="66" height="5" fill="#c9d4e0" />
          <rect x="72" y="524" width="50" height="5" fill="#c9d4e0" />
        </g>
      )}

      {id === 'room' && (
        <g>
          <rect width="390" height="700" fill="url(#wall-room)" />
          {/* 掃き出し窓とカーテン */}
          <rect x="90" y="50" width="210" height="360" fill="url(#window-light)" stroke="#9a8668" strokeWidth="6" />
          <line x1="195" y1="50" x2="195" y2="410" stroke="#9a8668" strokeWidth="5" />
          <circle cx="140" cy="110" r="22" fill="#ffd95e" opacity="0.9" />
          <path d="M90 50 h44 v360 q-22 14 -44 0 z" fill="#7fa8c9" opacity="0.9" />
          <path d="M300 50 h-44 v360 q22 14 44 0 z" fill="#7fa8c9" opacity="0.9" />
          {/* 壁の絵 */}
          <rect x="18" y="110" width="56" height="72" fill="#fffdf8" stroke="#8a6a48" strokeWidth="4" />
          <path d="M24 168 l16-26 12 16 10-12 8 22 z" fill="#8fb573" />
          <circle cx="60" cy="128" r="7" fill="#f2c14e" />
          {/* 床（畳風） */}
          <rect y="470" width="390" height="230" fill="#b9c48e" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={i * 130} y1="470" x2={i * 130 - 60} y2="700" stroke="#8a9a5e" strokeWidth="4" />
          ))}
          <line x1="0" y1="560" x2="390" y2="560" stroke="#8a9a5e" strokeWidth="4" />
          {/* 座卓と書類 */}
          <rect x="70" y="520" width="250" height="20" rx="4" fill="#8a6a48" />
          <rect x="92" y="540" width="16" height="46" fill="#75582f" />
          <rect x="282" y="540" width="16" height="46" fill="#75582f" />
          <rect x="130" y="492" width="70" height="30" rx="3" fill="#fffdf8" stroke="#c9b98f" strokeWidth="2" transform="rotate(-4 165 507)" />
          <rect x="205" y="496" width="60" height="26" rx="3" fill="#fffdf8" stroke="#c9b98f" strokeWidth="2" transform="rotate(3 235 509)" />
        </g>
      )}

      {(id === 'town' || id === 'cityhall') && (
        <g>
          <rect width="390" height="700" fill="url(#sky-day)" />
          <circle cx="330" cy="80" r="30" fill="#ffd95e" />
          <ellipse cx="90" cy="90" rx="50" ry="16" fill="#ffffff" opacity="0.9" />
          <ellipse cx="220" cy="140" rx="40" ry="13" fill="#ffffff" opacity="0.8" />
          {/* 遠景の建物 */}
          <g fill="#9db8cc">
            <rect x="-10" y="250" width="70" height="230" />
            <rect x="70" y="300" width="56" height="180" />
            <rect x="280" y="270" width="64" height="210" />
            <rect x="344" y="320" width="56" height="160" />
          </g>
          {id === 'town' ? (
            <g>
              {/* 商店街の店舗 */}
              <rect x="8" y="360" width="120" height="150" fill="#f2e2c4" />
              <path d="M0 360 h136 l-12 -34 h-112 z" fill="#c65b4e" />
              <rect x="24" y="400" width="88" height="66" fill="#bfe0ea" stroke="#8a7a5a" strokeWidth="4" />
              <rect x="262" y="360" width="120" height="150" fill="#e4ecd8" />
              <path d="M254 360 h136 l-12 -34 h-112 z" fill="#3e7d6e" />
              <rect x="278" y="400" width="88" height="66" fill="#bfe0ea" stroke="#8a7a5a" strokeWidth="4" />
              {/* あおぞら不動産の看板 */}
              <rect x="138" y="330" width="114" height="180" fill="#fdf6e3" />
              <rect x="128" y="296" width="134" height="44" rx="8" fill="#1f5fa8" />
              <rect x="146" y="310" width="98" height="8" rx="4" fill="#ffffff" opacity="0.9" />
              <rect x="160" y="324" width="70" height="6" rx="3" fill="#ffffff" opacity="0.7" />
              <rect x="156" y="360" width="78" height="90" fill="#bfe0ea" stroke="#8a7a5a" strokeWidth="4" />
              <rect x="178" y="458" width="34" height="52" fill="#8a6a48" />
            </g>
          ) : (
            <g>
              {/* 市役所 */}
              <rect x="55" y="300" width="280" height="210" fill="#e8e2d2" />
              <rect x="40" y="272" width="310" height="34" fill="#7a8a99" />
              <rect x="160" y="222" width="70" height="52" fill="#e8e2d2" />
              <circle cx="195" cy="248" r="17" fill="#fffdf8" stroke="#7a8a99" strokeWidth="4" />
              <line x1="195" y1="248" x2="195" y2="236" stroke="#1c2b4a" strokeWidth="3" />
              <line x1="195" y1="248" x2="204" y2="252" stroke="#1c2b4a" strokeWidth="3" />
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3, 4].map((c) => (
                  <rect key={`${r}-${c}`} x={78 + c * 50} y={326 + r * 42} width="32" height="26" fill="#a8c8dc" />
                )),
              )}
              <rect x="168" y="452" width="54" height="58" fill="#5a6a7a" />
              {/* 街路樹 */}
              <g>
                <rect x="30" y="440" width="10" height="70" fill="#75582f" />
                <circle cx="35" cy="415" r="34" fill="#4e9d5e" />
                <rect x="350" y="440" width="10" height="70" fill="#75582f" />
                <circle cx="355" cy="415" r="34" fill="#4e9d5e" />
              </g>
            </g>
          )}
          {/* 道路 */}
          <rect y="510" width="390" height="190" fill="#8d9299" />
          <rect y="510" width="390" height="26" fill="#c9c2b2" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={20 + i * 100} y="600" width="52" height="10" fill="#f7f3ea" opacity="0.85" />
          ))}
        </g>
      )}
    </svg>
  );
}
