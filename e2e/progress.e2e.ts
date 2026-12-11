// 学習とやる気のしくみ：章の評価・宅建士レベル・次にやること・問題モード
import { expect, test, type Page } from '@playwright/test';
import { button, chapter, expectNoHorizontalOverflow, SAVE_KEY, openCaseFiles } from './helpers';

async function openChapters(page: Page) {
  await page.goto('/');
  await openCaseFiles(page);
}

test('章選択に宅建士レベルと「次にやること」が出て、押すと第1章が始まる', async ({ page }) => {
  await openChapters(page);
  await expect(page.locator('.takken-level')).toContainText('見習い');
  const next = page.locator('button.next-action');
  await expect(next).toHaveText(`次にやること：第1章「${chapter.title}」を始める`);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/progress-chapters.png' });
  await next.click();
  await expect(page.locator('.chapter-name')).toContainText(chapter.title);
});

test('問題モードの科目別テストは、会話なしで問題から始まる', async ({ page }) => {
  await openChapters(page);
  await page.getByRole('button', { name: /^問題モード/ }).click();
  await expect(page.getByRole('region', { name: '問題モード' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/progress-practice.png' });
  await page.getByRole('button', { name: /^宅建業法（全/ }).click();
  await expect(page.locator('.review-progress')).toContainText('宅建業法のテスト 1 /');
  await expect(page.locator('button.option')).toHaveCount(4);
  // 会話のテキストボックスは出ない
  await expect(page.locator('.textbox')).toHaveCount(0);
  await page.locator('button.option').first().click();
  await expect(page.getByRole('button', { name: '次へ' })).toBeVisible();
});

test('章ごとの問題は、先に章の要点（手がかり・用語）を見せる', async ({ page }) => {
  await openChapters(page);
  await page.getByRole('button', { name: /^問題モード/ }).click();
  await page.locator('.practice-panel button.chapter', { hasText: chapter.title }).click();
  const points = page.getByRole('region', { name: 'この章の要点' });
  await expect(points).toContainText(chapter.terms![0].word);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/progress-points.png' });
  await page.getByRole('button', { name: /^この章の問題を解く/ }).click();
  await expect(page.locator('.review-progress')).toContainText('第1章の問題 1 /');
});

test('クリア画面に評価と依頼人の信頼が出る', async ({ page }) => {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [
      SAVE_KEY,
      JSON.stringify({
        chapterId: 'ch01',
        stepIndex: chapter.steps.length,
        cleared: true,
        correctCount: 8,
        answeredCount: 8,
        confirmationCorrect: 3,
        confirmationTotal: 3,
      }),
    ] as const,
  );
  await openChapters(page);
  await page.locator('button.chapter', { hasText: chapter.title }).click();
  await expect(page.locator('.rating-line')).toContainText('評価：S（100点）');
  await expect(page.getByText('依頼人の信頼：★★★★★')).toBeVisible();
  await page.screenshot({ path: 'e2e-results/screens/progress-clear.png' });
});
