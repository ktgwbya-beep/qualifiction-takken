// 第2章の画面確認（390px幅）。第1章のクリア画面から続けて入れることも確かめる。
import { expect, test } from '@playwright/test';
import { button, chapter, chapter2, expectNoHorizontalOverflow, openChapter, playStep } from './helpers';

const confirmCount = chapter2.steps.filter((s) => s.type === 'question' && s.confirmation).length;

test('第2章を最初から最後まで通しで遊べ、全問正解で「習得」になる', async ({ page }) => {
  await openChapter(page, chapter2);
  for (const step of chapter2.steps) {
    await expectNoHorizontalOverflow(page);
    await playStep(page, step, undefined, chapter2);
  }
  await expect(page.getByRole('heading', { name: 'チャプタークリア' })).toBeVisible();
  await expect(page.getByText(`確認問題：${confirmCount} / ${confirmCount}（習得）`)).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/ch02-clear.png' });

  await button(page, '章選択へ').click();
  await expect(page.locator('button.chapter', { hasText: chapter2.title })).toContainText('✓');
});

test('第1章のクリア画面から第2章へ進め、第1章の保存は残る', async ({ page }) => {
  await openChapter(page, chapter);
  for (const step of chapter.steps) await playStep(page, step);
  await button(page, `第2章「${chapter2.title}」へ進む`).click();
  // 第2章の最初の台詞が出る
  const first = chapter2.steps[0];
  if (first.type !== 'dialogue') throw new Error('第2章の最初は台詞のはず');
  await expect(page.getByRole('button', { name: first.lines[0].text, exact: true })).toBeVisible();

  // 章選択に戻ると第1章は ✓ のまま、第2章はまだ ✓ がない
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await expect(page.locator('button.chapter', { hasText: chapter.title })).toContainText('✓');
  await expect(page.locator('button.chapter', { hasText: chapter2.title })).not.toContainText('✓');
});
