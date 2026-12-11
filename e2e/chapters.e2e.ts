// 第2章以降の画面確認（390px幅）。章を足すと、通しプレイのテストが自動で増える。
import { expect, test } from '@playwright/test';
import { allChapters, button, chapter, chapter2, expectNoHorizontalOverflow, openChapter, playStep, openCaseFiles } from './helpers';

for (const ch of allChapters.filter((c) => c.number >= 2)) {
  const confirmCount = ch.steps.filter((s) => s.type === 'question' && s.confirmation).length;
  test(`第${ch.number}章「${ch.title}」を通しで遊べ、全問正解で「習得」になる`, async ({ page }) => {
    await openChapter(page, ch);
    for (const step of ch.steps) {
      await expectNoHorizontalOverflow(page);
      await playStep(page, step, undefined, ch);
    }
    await expect(page.getByRole('heading', { name: 'チャプタークリア' })).toBeVisible();
    await expect(page.getByText(`確認問題：${confirmCount} / ${confirmCount}（習得）`)).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: `e2e-results/screens/ch${String(ch.number).padStart(2, '0')}-clear.png` });
    await button(page, '章選択へ').click();
    await expect(page.locator('button.chapter', { hasText: ch.title })).toContainText('✓');
  });
}

test('第1章のクリア画面から第2章へ進め、第1章の保存は残る', async ({ page }) => {
  await openChapter(page, chapter);
  for (const step of chapter.steps) await playStep(page, step);
  await button(page, `第2章「${chapter2.title}」へ進む`).click();
  const first = chapter2.steps[0];
  if (first.type !== 'dialogue') throw new Error('第2章の最初は台詞のはず');
  await expect(page.getByRole('button', { name: first.lines[0].text, exact: true })).toBeVisible();
  await page.goto('/');
  await openCaseFiles(page);
  await expect(page.locator('button.chapter', { hasText: chapter.title })).toContainText('✓');
  await expect(page.locator('button.chapter', { hasText: chapter2.title })).not.toContainText('✓');
});
