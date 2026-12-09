import type { CharacterId, Expression } from '../game/types';

const CHARACTER_LABEL: Record<CharacterId, string> = {
  hero: '主人公',
  azusa: '三島 梓',
  yamada: '山田夫妻',
  fumi: '久保ふみ',
  president: '大林社長',
};

const PNG_SPRITES = new Set<string>(['azusa_normal', 'azusa_smile', 'azusa_surprised', 'azusa_troubled', 'fumi_normal', 'fumi_smile', 'fumi_surprised', 'fumi_troubled', 'hero_normal', 'hero_smile', 'hero_surprised', 'hero_troubled', 'president_normal', 'president_smile', 'president_surprised', 'president_troubled', 'yamada_normal', 'yamada_smile', 'yamada_surprised', 'yamada_troubled']);

/**
 * 立ち絵イラスト表示コンポーネント。
 * public/images/characters/ に透過PNGがある場合はPNGを、未生成の差分はSVGを表示する。
 */
export default function Character({
  id,
  expression = 'normal',
  dimmed = false,
}: {
  id: CharacterId;
  expression?: Expression;
  dimmed?: boolean;
}) {
  const key = `${id}_${expression}`;
  const ext = PNG_SPRITES.has(key) ? 'png' : 'svg';
  return (
    <img
      className={`character${dimmed ? ' dimmed' : ''}`}
      src={`/images/characters/${key}.${ext}`}
      alt={CHARACTER_LABEL[id]}
      draggable={false}
    />
  );
}
