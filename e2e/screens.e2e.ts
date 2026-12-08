// 目視確認用のスクリーンショット（390px幅・高精細）。e2e-results/screens/ に保存する。
import { test } from '@playwright/test';
import { button, chapter, openChapter1, placeCards, playStep, questionOf } from './helpers';

test.use({ deviceScaleFactor: 2 });

const DIR = 'e2e-results/screens';

test('第1章の各フェーズを撮影する', async ({ page }) => {
  await page.goto('/');
  await page.screenshot({ path: `${DIR}/00-title.png`, fullPage: true });
  await button(page, '事件ファイルを開く').click();
  await page.screenshot({ path: `${DIR}/01-chapters.png`, fullPage: true });
  await page.goto('/');
  await openChapter1(page);

  let n = 2;
  for (const step of chapter.steps) {
    const name = `${String(n).padStart(2, '0')}-${step.phase}-${step.id}`;
    // 回答・調査後の状態（解説やスポット本文が出た状態）も撮る
    if (step.type === 'question') {
      await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
      const q = questionOf(step);
      if (step.id === 'resolve-2') {
        for (let h = 1; h <= 3; h++) await button(page, `ヒントを見る（${h} / 3）`).click();
        await page.screenshot({ path: `${DIR}/${name}-hints.png`, fullPage: true });
      }
      if (step.id === 'resolve-1') {
        await button(page, q.choices[(q.answerIndex + 1) % 4]).click();
        await page.screenshot({ path: `${DIR}/${name}-wrong-reaction.png`, fullPage: true });
        await button(page, 'もう一度考える').click();
        await page.screenshot({ path: `${DIR}/${name}-retry.png`, fullPage: true });
      }
      if (step.id === 'confirm-1') {
        await button(page, q.choices[(q.answerIndex + 1) % 4]).click();
        await page.screenshot({ path: `${DIR}/${name}-wrong.png`, fullPage: true });
        await button(page, '次へ').click();
        n++;
        continue;
      }
      await button(page, q.choices[q.answerIndex]).click();
      await page.screenshot({ path: `${DIR}/${name}-answered.png`, fullPage: true });
      await button(page, '次へ').click();
    } else if (step.type === 'present') {
      await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
      await playStep(page, step);
    } else if (step.type === 'order') {
      await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
      await placeCards(page, step, step.answer.slice(0, 2));
      await page.screenshot({ path: `${DIR}/${name}-placing.png`, fullPage: true });
      await placeCards(page, step, step.answer.slice(2));
      await button(page, 'この順で決める').click();
      await page.screenshot({ path: `${DIR}/${name}-solved.png`, fullPage: true });
      await button(page, '次へ').click();
    } else if (step.type === 'explore') {
      for (const spot of step.spots) {
        await page.locator('button.option', { hasText: spot.label }).click();
      }
      await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
      await button(page, '解決パートへ').click();
    } else {
      await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true });
      await playStep(page, step);
    }
    n++;
  }
  await page.screenshot({ path: `${DIR}/${n}-clear.png`, fullPage: true });
});
