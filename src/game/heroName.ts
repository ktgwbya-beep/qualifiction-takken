// 主人公の名前（プレイヤーが変えられる）。章データの話者名「主人公」は変えず、表示するときだけ置きかえる
export const HERO_SPEAKER = '主人公';
export const HERO_NAME_KEY = 'qualifiction-takken-hero-name';
export const HERO_NAME_MAX = 10;

/** 前後の空白を取り、長すぎたら切る。空なら「主人公」 */
export function normalizeHeroName(raw: string | null | undefined): string {
  const name = (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, HERO_NAME_MAX);
  return name || HERO_SPEAKER;
}

export function loadHeroName(): string {
  try {
    return normalizeHeroName(localStorage.getItem(HERO_NAME_KEY));
  } catch {
    return HERO_SPEAKER;
  }
}

export function saveHeroName(name: string) {
  try {
    localStorage.setItem(HERO_NAME_KEY, normalizeHeroName(name));
  } catch {
    // 覚えておけなくても遊べる
  }
}

/** 表示用の話者名。「主人公」だけを決めた名前にする */
export function displaySpeaker(speaker: string | undefined, heroName: string = loadHeroName()): string | undefined {
  return speaker === HERO_SPEAKER ? heroName : speaker;
}
