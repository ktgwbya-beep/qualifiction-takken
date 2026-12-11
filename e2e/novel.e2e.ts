// 遊びやすさ（会話）：オート送り・既読スキップ・調べていない場所の光るヒント・設定
import { expect, test } from '@playwright/test';
import { SOUND_KEY } from '../src/config';
import { IDLE_GLOW_MS } from '../src/game/assist';
import type { DialogueStep } from '../src/game/types';
import { button, chapter, expectNoHorizontalOverflow, openChapter1, playStep } from './helpers';

const first = chapter.steps[0] as DialogueStep;
const exploreIndex = chapter.steps.findIndex((s) => s.type === 'explore');

test('オート送りにすると、タップしなくても次の行へ進む', async ({ page }) => {
  await openChapter1(page);
  await expect(page.getByRole('button', { name: first.lines[0].text, exact: true })).toBeVisible();
  await button(page, 'オート').click();
  await expect(button(page, 'オート')).toHaveAttribute('aria-pressed', 'true');
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/novel-auto.png' });
  await expect(page.getByRole('button', { name: first.lines[1].text, exact: true })).toBeVisible({ timeout: 8000 });
});

test('読んだ会話は既読スキップで飛ばせて、読んでいない会話で止まる', async ({ page }) => {
  await openChapter1(page);
  // 初めての会話には既読スキップが出ない
  await expect(button(page, '既読スキップ')).toHaveCount(0);
  await playStep(page, chapter.steps[0]);
  // やり直して、もう一度最初の会話へ
  await page.getByRole('button', { name: '最初からやり直す' }).click();
  await button(page, '消してやり直す').click();
  await button(page, '既読スキップ').click();
  const second = chapter.steps[1];
  if (second.type === 'dialogue') {
    await expect(page.getByRole('button', { name: second.lines[0].text, exact: true })).toBeVisible();
    await expect(button(page, '既読スキップ')).toHaveCount(0);
  } else {
    await expect(page.locator('.textbox')).toHaveCount(0);
  }
});

test('調査の画面で操作しないでいると、調べていない場所が光る', async ({ page }) => {
  await page.clock.install();
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, exploreIndex)) await playStep(page, step);
  await expect(page.locator('button.option.glow')).toHaveCount(0);
  await page.clock.runFor(IDLE_GLOW_MS + 500);
  const explore = chapter.steps[exploreIndex];
  if (explore.type !== 'explore') throw new Error('explore がない');
  await expect(page.locator('button.option.glow')).toHaveCount(explore.spots.length);
  await page.screenshot({ path: 'e2e-results/screens/novel-glow.png' });
});

test('設定でBGM・効果音の音量と光るヒントを変えられて、覚えている', async ({ page }) => {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  const settings = page.getByRole('region', { name: '設定' });
  await settings.scrollIntoViewIfNeeded();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/novel-settings.png' });
  await settings.getByRole('slider', { name: '効果音の音量' }).fill('0');
  await settings.getByRole('slider', { name: 'BGMの音量' }).fill('40');
  await settings.getByRole('button', { name: '調べていない場所を光らせる' }).click();
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), SOUND_KEY);
  expect(saved).toMatchObject({ se: 0, bgm: 0.4 });
  await page.reload();
  await button(page, '事件ファイルを開く').click();
  await expect(page.getByRole('button', { name: '調べていない場所を光らせる' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('slider', { name: '効果音の音量' })).toHaveValue('0');
});
