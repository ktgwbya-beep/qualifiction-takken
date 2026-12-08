// E2E 共通の操作。正解は章JSONから読むので、台詞を変えてもテストは壊れにくい。
import { expect, type Page } from '@playwright/test';
import chapter01 from '../src/data/chapter01.json' with { type: 'json' };
import type { Chapter, Step } from '../src/game/types';

export const chapter = chapter01 as unknown as Chapter;
export const SAVE_KEY = 'qualifiction-takken-save-v1';

export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

// タイトル → 章選択 → 第1章を開く
export async function openChapter1(page: Page) {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await page.locator('button.chapter', { hasText: chapter.title }).click();
}

// 1ステップを「正しく」進める（question は answerOverride で誤答も選べる）
export async function playStep(page: Page, step: Step, answerOverride?: number) {
  switch (step.type) {
    case 'dialogue':
      await expect(page.getByText(step.lines[0].text)).toBeVisible();
      await button(page, '次へ').click();
      break;
    case 'choice': {
      const correct = step.options.find((o) => o.correct)!;
      await button(page, correct.text).click();
      await button(page, '次へ').click();
      break;
    }
    case 'explore':
      for (const spot of step.spots) {
        await page.locator('button.option', { hasText: spot.label }).click();
      }
      await button(page, '解決パートへ').click();
      break;
    case 'question':
      await button(page, step.options[answerOverride ?? step.answerIndex]).click();
      await button(page, '次へ').click();
      break;
  }
}

// ページ幅が390pxを超えて横スクロールが出ていないか
export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, '横にはみ出している').toBeLessThanOrEqual(clientWidth);
}
