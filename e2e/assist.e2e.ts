// 遊びやすさの機能：会話ログ・文字サイズ・これまでのあらすじ・用語手帳・章選択の進み具合
import { expect, test, type Page } from '@playwright/test';
import { button, chapter, expectNoHorizontalOverflow, openChapter1, playStep, readLine, SAVE_KEY } from './helpers';
import type { DialogueStep } from '../src/game/types';

const firstDialogue = chapter.steps[0] as DialogueStep;

// 1回だけ保存データを入れてから開く（再読み込みで入れ直さない）
async function seed(page: Page, data: Record<string, unknown>) {
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [SAVE_KEY, JSON.stringify({ chapterId: 'ch01', ...data })] as const,
  );
}

test('会話ログに、読んだ行だけが出る', async ({ page }) => {
  await openChapter1(page);
  await readLine(page, firstDialogue.lines[0].text);
  await button(page, 'ログ').click();
  const log = page.getByRole('region', { name: '会話ログ' });
  await expect(log).toContainText(firstDialogue.lines[0].text);
  await expect(log).toContainText(firstDialogue.lines[1].text);
  await expect(log).not.toContainText(firstDialogue.lines[2].text);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/assist-log.png' });
  await log.getByRole('button', { name: '閉じる' }).click();
  await expect(log).toBeHidden();
});

test('文字サイズを「大」にすると会話の文字が大きくなり、次に開いても覚えている', async ({ page }) => {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await page.locator('button.chapter', { hasText: chapter.title }).click();
  const text = page.locator('.textbox-text');
  const before = await text.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await button(page, '章選択へ').click();
  await button(page, '大').click();
  await expect(button(page, '大')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await button(page, '事件ファイルを開く').click();
  await expect(button(page, '大')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('button.chapter', { hasText: chapter.title }).click();
  const after = await text.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(after).toBeGreaterThan(before);
  await expectNoHorizontalOverflow(page);
});

test('途中から開くと、これまでのあらすじが出る', async ({ page }) => {
  // 最初の2ステップを終えたところまで進める
  await openChapter1(page);
  await playStep(page, chapter.steps[0]);
  await playStep(page, chapter.steps[1]);
  await page.reload();
  await button(page, '事件ファイルを開く').click();
  await page.locator('button.chapter', { hasText: chapter.title }).click();
  const recap = page.getByRole('dialog', { name: 'これまでのあらすじ' });
  await expect(recap).toBeVisible();
  await expect(recap).toContainText(`「${chapter.steps[2].phase}」の途中`);
  // 直前の会話（ここまでの会話ステップの最後の行）
  const lastLine = chapter.steps
    .slice(0, 2)
    .flatMap((s) => (s.type === 'dialogue' ? s.lines : []))
    .at(-1)!;
  await expect(recap).toContainText(lastLine.text);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/assist-recap.png' });
  await recap.getByRole('button', { name: '続きを遊ぶ' }).click();
  await expect(recap).toBeHidden();
});

test('最初から始めるときは、あらすじを出さない', async ({ page }) => {
  await openChapter1(page);
  await expect(page.getByRole('dialog', { name: 'これまでのあらすじ' })).toHaveCount(0);
});

test('章選択に進み具合が出て、用語手帳にはクリアした章の用語だけが載る', async ({ page }) => {
  await seed(page, { stepIndex: chapter.steps.length, cleared: true, confirmationCorrect: 3, confirmationTotal: 3 });
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await expect(page.locator('button.chapter', { hasText: chapter.title }).locator('.chapter-status')).toHaveText('習得');
  await expect(page.locator('button.chapter').nth(1).locator('.chapter-status')).toHaveText('未着手');
  await page.screenshot({ path: 'e2e-results/screens/assist-chapters.png' });
  await button(page, '用語手帳').click();
  const book = page.getByRole('region', { name: '用語手帳' });
  await expect(book).toContainText(chapter.terms![0].word);
  await expect(book).toContainText('第2章をクリアすると載ります。');
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/assist-glossary.png' });
});
