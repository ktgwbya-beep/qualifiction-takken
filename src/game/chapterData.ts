// 章JSONの読み込みと、章ごとの保存キー。章を足すときは src/data/chapterNN.json を置き、chapters.json で playable にする。
import { SAVE_KEY } from '../config';
import chaptersJson from '../data/chapters.json';
import type { Chapter, ChapterSummary } from './types';

const files = import.meta.glob<{ default: unknown }>('../data/chapter[0-9]*.json', { eager: true });

export const chapterMap: ChapterSummary[] = chaptersJson as ChapterSummary[];
export const chapterById: Record<string, Chapter> = Object.fromEntries(
  Object.values(files).map((m) => {
    const c = m.default as Chapter;
    return [c.id, c];
  }),
);
export const FIRST_CHAPTER_ID = 'ch01';

// 第1章は以前からのキーをそのまま使う（遊んでいた人の保存データを消さない・移さない）
export function saveKeyOf(chapterId: string): string {
  return chapterId === FIRST_CHAPTER_ID ? SAVE_KEY : `${SAVE_KEY}:${chapterId}`;
}

// 最後に遊んだ章（「続きから」で開く章）
export const LAST_CHAPTER_KEY = `${SAVE_KEY}:last-chapter`;

// 遊べる章のうち、この章の次の章（なければ undefined）
export function nextPlayableChapter(chapterId: string): ChapterSummary | undefined {
  const i = chapterMap.findIndex((c) => c.id === chapterId);
  const next = chapterMap[i + 1];
  return next && next.playable && chapterById[next.id] ? next : undefined;
}
