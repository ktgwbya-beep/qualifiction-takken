import type { CharacterId, Expression } from '../game/types';

const CHARACTER_LABEL: Record<CharacterId, string> = {
  hero: '主人公',
  azusa: '三島 梓',
  yamada: '山田夫妻',
  fumi: '久保ふみ',
  president: '大林社長',
};

/**
 * 立ち絵イラスト表示コンポーネント。
 * public/images/characters/{id}_{expression}.svg を参照する。
 * 今後、透過PNG等へ差し替える場合は拡張子・パスを差し替えるだけで反映できる。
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
  return (
    <img
      className={`character${dimmed ? ' dimmed' : ''}`}
      src={`/images/characters/${id}_${expression}.svg`}
      alt={CHARACTER_LABEL[id]}
      draggable={false}
    />
  );
}
