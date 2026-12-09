// サウンドノベル演出の定数と、場面ごとの演出（背景・BGM・立ち絵）を決める純粋関数。
// 学習ロジック（engine.ts）とは独立している。
import type { BackgroundId, BgmMood, CharacterId, Expression, Phase, Step } from './types';

export const BACKGROUND_IDS: readonly BackgroundId[] = ['office', 'office-evening', 'room', 'town', 'cityhall'];
export const CHARACTER_IDS: readonly CharacterId[] = [
  'hero', 'azusa', 'yamada', 'fumi', 'president', 'sasaki',
  'tamura', 'sakura', 'haruto', 'kuroda', 'nakai',
];
export const EXPRESSIONS: readonly Expression[] = ['normal', 'smile', 'troubled', 'surprised'];
export const BGM_MOODS: readonly BgmMood[] = ['bright', 'quiet', 'tense', 'warm'];

// 指定がないときのフェーズ既定値（docs/spec-summary.md「サウンドノベル演出仕様」）
export const PHASE_BACKGROUND: Record<Phase, BackgroundId> = {
  導入: 'office',
  聞き取り: 'office',
  '探索・調査': 'town',
  解決: 'room',
  '結末・確認': 'office-evening',
};
export const PHASE_BGM: Record<Phase, BgmMood> = {
  導入: 'bright',
  聞き取り: 'bright',
  '探索・調査': 'quiet',
  解決: 'tense',
  '結末・確認': 'warm',
};

export interface StagedCharacter {
  id: CharacterId;
  expression: Expression;
  // 今話している人（それ以外は少し暗くする）
  active: boolean;
}

export interface SpotStaging {
  background?: BackgroundId;
  character?: CharacterId;
  expression?: Expression;
}

export interface Scene {
  background: BackgroundId;
  bgm: BgmMood;
  characters: StagedCharacter[];
}

// 今の場面の背景・BGM・立ち絵を決める。
// dialogue は lineIndex 行目の話者を明るく、それまでに出た人を並べる（最大3人）。
// それ以外は場面の character（なければ先輩）を1人立たせる。spot は調べている場所の指定。
export function sceneOf(step: Step, lineIndex = 0, spot?: SpotStaging, mood?: Expression): Scene {
  const line = step.type === 'dialogue' ? step.lines[lineIndex] : undefined;
  const background = line?.background ?? spot?.background ?? step.background ?? PHASE_BACKGROUND[step.phase];
  const bgm = step.bgm ?? PHASE_BGM[step.phase];

  if (step.type === 'dialogue') {
    // 行ごとの最新の表情を覚えながら、登場した順に並べる
    const seen = new Map<CharacterId, Expression>();
    step.lines.slice(0, lineIndex + 1).forEach((l) => {
      if (!l.character) return;
      seen.delete(l.character);
      seen.set(l.character, l.expression ?? 'normal');
    });
    const list = [...seen.entries()].slice(-3);
    const characters = list.map(([id, expression]) => ({ id, expression, active: id === line?.character }));
    // 並び順は登場順で固定する（話すたびに入れ替わらないように）
    const order = step.lines.map((l) => l.character).filter((c): c is CharacterId => !!c);
    characters.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    return { background, bgm, characters };
  }

  const id = spot?.character ?? step.character ?? 'azusa';
  const expression = mood ?? spot?.expression ?? step.expression ?? 'normal';
  return { background, bgm, characters: [{ id, expression, active: true }] };
}

// 反応文の頭にある「話者：」を名前プレート用に切り出す（「山田夫妻：……」→ 話者と本文）
export function splitSpeaker(text: string): { speaker?: string; text: string } {
  const m = /^([^：「」\n]{1,12})：([\s\S]*)$/.exec(text);
  return m ? { speaker: m[1], text: m[2] } : { text };
}

// 話者名から立ち絵を引く（反応文・スポット本文など、行に character がない場面用）
const SPEAKER_KEYWORDS: [string, CharacterId][] = [
  ['社長', 'president'],
  ['源造', 'president'],
  ['三島', 'azusa'],
  ['先輩', 'azusa'],
  ['山田', 'yamada'],
  ['佐々木', 'sasaki'],
  ['久保', 'fumi'],
  ['田村', 'tamura'],
  ['小野', 'sakura'],
  ['陽斗', 'haruto'],
  ['黒田', 'kuroda'],
  ['中井', 'nakai'],
  ['主人公', 'hero'],
];
export function characterOfSpeaker(speaker?: string): CharacterId | undefined {
  if (!speaker) return undefined;
  return SPEAKER_KEYWORDS.find(([k]) => speaker.includes(k))?.[1];
}
