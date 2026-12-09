import type { BackgroundId } from '../game/types';

/**
 * 背景シーン画像マッピング。
 * public/images/backgrounds/ 配下のイラストを参照する。
 * 今後の高精細PNG/JPG差し替え時はここのパスだけ更新すれば反映される。
 */
const BACKGROUND_SRC: Record<BackgroundId, string> = {
  office: '/images/backgrounds/office.svg',
  'office-evening': '/images/backgrounds/office-evening.svg',
  room: '/images/backgrounds/room.svg',
  town: '/images/backgrounds/town.jpg',
  cityhall: '/images/backgrounds/cityhall.svg',
};

export default function Background({ id }: { id: BackgroundId }) {
  return (
    <img
      className="bg-scene"
      src={BACKGROUND_SRC[id]}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}
