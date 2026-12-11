import { useState } from 'react';
import assets from '../data/imageAssets.json';
import layout from '../data/characterLayout.json';
import { EXPRESSIONS } from '../game/staging';
import type { CharacterId, Expression } from '../game/types';

interface Look {
  skin: string;
  hair: string;
  outfit: string;
  outfitDark: string;
  inner: string;
  hairStyle: 'short' | 'long' | 'bun' | 'scarf' | 'bald';
  glasses?: boolean;
  mustache?: boolean;
  apron?: boolean;
  tie?: string;
}

/** オリジナルキャラクターの見た目定義（外部素材不使用、SVGで描画） */
const LOOKS: Record<CharacterId, Look> = {
  hero: {
    skin: '#f6cfa8', hair: '#2e2a3a', outfit: '#2c4a7c', outfitDark: '#213a63',
    inner: '#ffffff', hairStyle: 'short', tie: '#c98a2d',
  },
  azusa: {
    skin: '#f9d7b8', hair: '#6b4632', outfit: '#1f7a6d', outfitDark: '#176357',
    inner: '#fdf6e3', hairStyle: 'long',
  },
  yamada: {
    skin: '#f2c9a4', hair: '#b8b4ac', outfit: '#7a5a8a', outfitDark: '#624873',
    inner: '#f3ead8', hairStyle: 'bun', glasses: true,
  },
  fumi: {
    skin: '#f6cfa8', hair: '#8a8a8a', outfit: '#c65b4e', outfitDark: '#a84a3f',
    inner: '#fdf6e3', hairStyle: 'scarf', apron: true,
  },
  // 買主の佐々木 健（若い会社員。明るい茶髪・ジャケットなし・眼鏡）
  sasaki: {
    skin: '#f4cca6', hair: '#7a5233', outfit: '#4f7f9c', outfitDark: '#3e6680',
    inner: '#ffffff', hairStyle: 'short', glasses: true,
  },
  // 第3章〜：畑を守ってきた田村 耕作（高齢・日焼け・作業着）
  tamura: {
    skin: '#d9a77c', hair: '#d8d4cc', outfit: '#5c6e3a', outfitDark: '#48582c',
    inner: '#efe8d6', hairStyle: 'short',
  },
  // 第4章〜：パン屋の店子・小野 さくら（若い・エプロン）
  sakura: {
    skin: '#f8d5b5', hair: '#4a2f24', outfit: '#e0a25a', outfitDark: '#c48743',
    inner: '#ffffff', hairStyle: 'bun', apron: true,
  },
  // 第6章〜：高校生の森 陽斗（制服）
  haruto: {
    skin: '#f6cfa8', hair: '#1f1c26', outfit: '#2b2f3a', outfitDark: '#1f222b',
    inner: '#ffffff', hairStyle: 'short', tie: '#3a5a9c',
  },
  // 第8章〜：となり町の不動産屋・黒田（派手なスーツ）
  kuroda: {
    skin: '#eec39c', hair: '#3a2e28', outfit: '#5a2f5e', outfitDark: '#46234a',
    inner: '#f0e8ff', hairStyle: 'short', glasses: true, tie: '#d4a017',
  },
  // 第11章〜：町工場の中井（作業着・ひげ）
  nakai: {
    skin: '#e8b98f', hair: '#55504a', outfit: '#3d5a73', outfitDark: '#2f475c',
    inner: '#dfe6ec', hairStyle: 'short', mustache: true,
  },
  president: {
    skin: '#eec39c', hair: '#9a958c', outfit: '#6a5138', outfitDark: '#55402b',
    inner: '#ffffff', hairStyle: 'bald', mustache: true, tie: '#7a2e2e',
  },
};

function Face({ expression, skin }: { expression: Expression; skin: string }) {
  const ink = '#33302e';
  return (
    <g>
      {/* 眉 */}
      {expression === 'troubled' ? (
        <g stroke={ink} strokeWidth="3.4" strokeLinecap="round">
          <path d="M62 96 l20 7" />
          <path d="M138 96 l-20 7" />
        </g>
      ) : expression === 'surprised' ? (
        <g stroke={ink} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M60 92 q12 -8 24 -2" />
          <path d="M140 92 q-12 -8 -24 -2" />
        </g>
      ) : (
        <g stroke={ink} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M60 96 q12 -6 24 -1" />
          <path d="M140 96 q-12 -6 -24 -1" />
        </g>
      )}
      {/* 目 */}
      {expression === 'smile' ? (
        <g stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M62 114 q10 -10 20 0" />
          <path d="M118 114 q10 -10 20 0" />
        </g>
      ) : expression === 'surprised' ? (
        <g>
          <circle cx="72" cy="112" r="8" fill="#ffffff" stroke={ink} strokeWidth="2.6" />
          <circle cx="128" cy="112" r="8" fill="#ffffff" stroke={ink} strokeWidth="2.6" />
          <circle cx="72" cy="113" r="3.4" fill={ink} />
          <circle cx="128" cy="113" r="3.4" fill={ink} />
        </g>
      ) : (
        <g fill={ink}>
          <ellipse cx="72" cy="112" rx="4.6" ry="6.4" />
          <ellipse cx="128" cy="112" rx="4.6" ry="6.4" />
          <circle cx="73.6" cy="109.6" r="1.6" fill="#ffffff" />
          <circle cx="129.6" cy="109.6" r="1.6" fill="#ffffff" />
        </g>
      )}
      {/* 鼻 */}
      <path d="M100 118 q3 8 -2 12" stroke="#d99a6c" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {/* 口 */}
      {expression === 'smile' ? (
        <path d="M84 140 q16 14 32 0 q-4 16 -16 16 q-12 0 -16 -16" fill="#a84a3f" />
      ) : expression === 'troubled' ? (
        <path d="M86 148 q7 -6 14 0 q7 6 14 0" stroke={ink} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      ) : expression === 'surprised' ? (
        <ellipse cx="100" cy="146" rx="8" ry="10" fill="#a84a3f" />
      ) : (
        <path d="M86 144 q14 8 28 0" stroke={ink} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      )}
      {expression === 'smile' && (
        <g fill="#f2a0a0" opacity="0.55">
          <ellipse cx="56" cy="134" rx="11" ry="6" />
          <ellipse cx="144" cy="134" rx="11" ry="6" />
        </g>
      )}
      {/* 肌色の参照（将来の差分用に保持） */}
      <circle cx="-10" cy="-10" r="1" fill={skin} opacity="0" />
    </g>
  );
}

interface Props {
  id: CharacterId;
  expression?: Expression;
  dimmed?: boolean;
}

// 立ち絵の画像（Hugging Face で生成。生成手順とプロンプトは docs/image-prompts.md）
// 一部の表情だけ画像がない人は、その表情のときだけ「ふつう」の画像で代わりにする
const missingExpressions: Partial<Record<string, string[]>> = assets.missingExpressions ?? {};
// 画像がまだない人（全員そろったら空の一覧）
const missingCharacters: string[] = assets.missingCharacters;
export const imageExpression = (id: CharacterId, expression: Expression): Expression =>
  missingExpressions[id]?.includes(expression) ? 'normal' : expression;
export const characterImage = (id: CharacterId, expression: Expression) =>
  `${import.meta.env.BASE_URL}images/characters/${id}-${imageExpression(id, expression)}.webp`;

// 表情が変わる瞬間にちらつかないよう、使う立ち絵と背景を先に読み込んでおく
export function preloadStageImages(characters: CharacterId[], backgrounds: string[]) {
  if (typeof Image === 'undefined') return;
  const urls = backgrounds
    .filter((b) => assets.backgrounds.includes(b))
    .map((b) => `${import.meta.env.BASE_URL}images/backgrounds/${b}.webp`);
  if (assets.characterImages) {
    for (const c of characters.filter((x) => !missingCharacters.includes(x))) for (const e of new Set(EXPRESSIONS.map((x) => imageExpression(c, x)))) urls.push(characterImage(c, e));
  }
  for (const u of urls) {
    const img = new Image();
    img.src = u;
  }
}

/**
 * 立ち絵。public/images/characters/ の画像を出す。画像がそろっていない・読み込めないときは SVG の簡易描画。
 */
export default function Character({ id, expression = 'normal', dimmed = false }: Props) {
  const src = characterImage(id, expression);
  const [failed, setFailed] = useState<string | null>(null);
  // 全員・全表情の画像がそろうまでは SVG で描く（絵柄を混ぜない）
  if (!assets.characterImages || missingCharacters.includes(id) || failed === src) return <CharacterSvg id={id} expression={expression} dimmed={dimmed} />;
  // 主人公を基準に、頭の大きさと頭のてっぺんの高さをそろえる（src/data/characterLayout.json）
  const fit = (layout.characters as Record<string, { scale: number; shiftY: number }>)[id];
  const style = fit && (fit.scale !== 1 || fit.shiftY !== 0) ? { transform: `translateY(${fit.shiftY}%) scale(${fit.scale})` } : undefined;
  return (
    <img
      className={`character character-image${dimmed ? ' dimmed' : ''}`}
      style={style}
      src={src}
      alt=""
      data-character={id}
      data-expression={expression}
      onError={() => setFailed(src)}
    />
  );
}

/** SVG の簡易描画（画像がないときの代わり） */
function CharacterSvg({ id, expression = 'normal', dimmed = false }: Props) {
  const look = LOOKS[id];
  return (
    <svg
      className={`character${dimmed ? ' dimmed' : ''}`}
      viewBox="0 0 200 260"
      role="img"
      aria-label={id}
    >
      {/* 後ろ髪（ロング） */}
      {look.hairStyle === 'long' && (
        <path d="M38 78 q-8 110 14 150 l96 0 q22 -40 14 -150 q-6 -52 -62 -52 q-56 0 -62 52" fill={look.hair} />
      )}
      {/* 体・服 */}
      <path d="M100 168 q-64 6 -78 92 l156 0 q-14 -86 -78 -92" fill={look.outfit} />
      <path d="M100 168 l-26 92 l52 0 z" fill={look.inner} />
      <path d="M74 172 l26 34 l-14 54 l-30 -70 q6 -14 18 -18" fill={look.outfitDark} />
      <path d="M126 172 l-26 34 l14 54 l30 -70 q-6 -14 -18 -18" fill={look.outfitDark} />
      {look.tie && (
        <g>
          <path d="M100 196 l-8 12 l8 44 l8 -44 z" fill={look.tie} />
          <rect x="93" y="186" width="14" height="12" rx="3" fill={look.tie} />
        </g>
      )}
      {look.apron && (
        <g>
          <path d="M64 206 h72 l8 54 h-88 z" fill="#3e7d6e" />
          <rect x="82" y="228" width="36" height="24" rx="4" fill="#35695d" />
        </g>
      )}
      {/* 首と顔 */}
      <rect x="88" y="148" width="24" height="30" rx="8" fill={look.skin} />
      <ellipse cx="100" cy="104" rx="52" ry="58" fill={look.skin} />
      <ellipse cx="48" cy="110" rx="9" ry="13" fill={look.skin} />
      <ellipse cx="152" cy="110" rx="9" ry="13" fill={look.skin} />

      {/* 髪型 */}
      {look.hairStyle === 'short' && (
        <path d="M46 100 q-4 -58 54 -58 q58 0 54 58 q-2 -30 -20 -40 q-34 12 -66 2 q-18 8 -22 38" fill={look.hair} />
      )}
      {look.hairStyle === 'long' && (
        <path d="M44 106 q-6 -64 56 -64 q62 0 56 64 q-4 -34 -24 -44 q-32 14 -64 2 q-20 8 -24 42" fill={look.hair} />
      )}
      {look.hairStyle === 'bun' && (
        <g fill={look.hair}>
          <circle cx="100" cy="34" r="20" />
          <path d="M46 98 q-2 -54 54 -54 q56 0 54 54 q-6 -28 -22 -36 q-32 10 -64 0 q-16 8 -22 36" />
        </g>
      )}
      {look.hairStyle === 'scarf' && (
        <g>
          <path d="M44 102 q-4 -60 56 -60 q60 0 56 60 l-14 6 q2 -40 -42 -40 q-44 0 -42 40 z" fill="#3e7d6e" />
          <circle cx="148" cy="66" r="12" fill="#35695d" />
          <path d="M46 104 q54 -22 108 0 l0 10 q-54 -20 -108 0 z" fill={look.hair} opacity="0.65" />
        </g>
      )}
      {look.hairStyle === 'bald' && (
        <g fill={look.hair}>
          <path d="M46 116 q-4 -44 16 -62 q-6 34 2 62 z" />
          <path d="M154 116 q4 -44 -16 -62 q6 34 -2 62 z" />
        </g>
      )}

      <Face expression={expression} skin={look.skin} />

      {look.glasses && (
        <g fill="none" stroke="#5a4a3a" strokeWidth="3.4">
          <circle cx="72" cy="112" r="19" />
          <circle cx="128" cy="112" r="19" />
          <line x1="91" y1="110" x2="109" y2="110" />
        </g>
      )}
      {look.mustache && (
        <path d="M76 138 q24 -10 48 0 q-6 12 -24 10 q-18 2 -24 -10" fill={look.hair} />
      )}
    </svg>
  );
}
