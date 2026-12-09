// 書類カード：調査で証拠を見つけると、書類の形で中身が見える（390px幅）
import { expect, test } from '@playwright/test';
import { allChapters, chapter, chapter2, openChapter, expectNoHorizontalOverflow, openChapter1, openEvidence, playStep } from './helpers';
import type { ExploreStep } from '../src/game/types';

test('第1章：登記簿を調べると書類カードが出て、事件ファイルでも見られる', async ({ page }) => {
  await openChapter1(page);
  const exploreAt = chapter.steps.findIndex((s) => s.type === 'explore');
  for (const step of chapter.steps.slice(0, exploreAt)) await playStep(page, step);

  const explore = chapter.steps[exploreAt] as ExploreStep;
  const registry = explore.spots.find((s) => s.evidence?.id === 'ev-registry')!;
  await page.locator('button.option', { hasText: registry.label }).click();

  const card = page.locator('.doc-overlay figure.doc-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText(registry.evidence!.document!.title);
  await expect(card).toContainText('【乙区】抵当権設定');
  await expect(card).toContainText('事件ファイルに追加');
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/doc-card-registry.png' });

  // 文章を読み終えると書類カードは消え、事件ファイルの中で見られる
  await page.getByRole('button', { name: registry.text, exact: true }).click();
  await expect(card).toHaveCount(0);
  await openEvidence(page);
  await expect(page.locator('.evidence-panel figure.doc-card')).toContainText('【甲区】所有権');
});

test('書類の中身がない証拠（第2章）は、題名と要約だけのカードになる', async ({ page }) => {
  await openChapter(page, chapter2);
  const exploreAt = chapter2.steps.findIndex((s) => s.type === 'explore');
  for (const step of chapter2.steps.slice(0, exploreAt)) await playStep(page, step, undefined, chapter2);
  const explore = chapter2.steps[exploreAt] as ExploreStep;
  const plain = explore.spots.find((s) => s.evidence && !s.evidence.document)!;
  await page.locator('button.option', { hasText: plain.label }).click();
  await expect(page.locator('.doc-overlay figure.doc-card')).toContainText(plain.evidence!.summary);
});

// 全章：書類カードが出て、下のテキストボックスに重ならず、横にはみ出さない
for (const ch of allChapters) {
  test(`第${ch.number}章：調査の書類カードが文章に重ならない`, async ({ page }) => {
    await openChapter(page, ch);
    const exploreAt = ch.steps.findIndex((s) => s.type === 'explore');
    for (const step of ch.steps.slice(0, exploreAt)) await playStep(page, step, undefined, ch);
    const explore = ch.steps[exploreAt] as ExploreStep;
    let tallest = { h: 0, id: '' };
    for (const spot of explore.spots.filter((s) => s.evidence)) {
      await page.locator('button.option', { hasText: spot.label }).click();
      const card = page.locator('.doc-overlay figure.doc-card');
      await expect(card).toContainText(spot.evidence!.document?.title ?? spot.evidence!.label);
      const cardBox = (await card.boundingBox())!;
      const textBox = (await page.getByRole('button', { name: spot.text, exact: true }).boundingBox())!;
      expect(cardBox.y + cardBox.height, `${spot.id} の書類カードが文章に重なる`).toBeLessThanOrEqual(textBox.y);
      await expectNoHorizontalOverflow(page);
      if (cardBox.height > tallest.h) {
        tallest = { h: cardBox.height, id: spot.id };
        await page.screenshot({ path: `e2e-results/screens/doc-card-ch${String(ch.number).padStart(2, '0')}.png` });
      }
      await page.getByRole('button', { name: spot.text, exact: true }).click();
    }
  });
}
