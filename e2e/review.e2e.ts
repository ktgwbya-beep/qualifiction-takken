// 後日談（復習）の画面確認（390px幅）
import { expect, test, type Page } from '@playwright/test';
import reviewJson from '../src/data/review.json' with { type: 'json' };
import gyoho from '../src/data/questions/takken/gyoho.json' with { type: 'json' };
import { createBank } from '../src/game/questionBank';
import { REVIEW_KEY } from '../src/config';
import { button, chapter, expectNoHorizontalOverflow, readLine } from './helpers';
import type { Question, QuestionStep } from '../src/game/types';

const bank = createBank(gyoho as Question[]);

const review = reviewJson as unknown as {
  topics: Record<string, { lines: { text: string }[] }>;
  default: { lines: { text: string }[] };
  empty: { text: string }[];
  end: { text: string }[];
};
const confirmIds = chapter.steps
  .filter((s): s is QuestionStep => s.type === 'question' && s.confirmation === true)
  .map((s) => s.questionId!)
  // 後日談では同じ習熟度・同じ期限なら問題ID順に出る
  .sort((a, b) => a.localeCompare(b));

// 確認問題を「今日やる」状態で復習記録に入れておく
async function seedDue(page: Page) {
  const items = Object.fromEntries(
    confirmIds.map((id) => [id, { questionId: id, level: 0, dueAt: 0, lastAnsweredAt: 0, history: [] }]),
  );
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [REVIEW_KEY, JSON.stringify({ version: 1, items })] as const,
  );
}

function linesFor(questionId: string) {
  const q = bank.get(questionId)!;
  const topic = q.topics.find((t) => review.topics[t]);
  return (topic ? review.topics[topic] : review.default).lines;
}

async function openReview(page: Page, count: number) {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  const entry = button(page, `後日談（復習）：今日 ${count}件`);
  await expect(entry).toBeVisible();
  await entry.click();
}

test('期限が来た問題が後日談で出て、正解すると今日の件数から消える', async ({ page }) => {
  await seedDue(page);
  await openReview(page, confirmIds.length);

  for (const [i, id] of confirmIds.entries()) {
    for (const l of linesFor(id)) await readLine(page, l.text);
    await expect(page.getByText(`${i + 1} / ${confirmIds.length}`)).toBeVisible();
    const q = bank.get(id)!;
    // 最初の1問だけ間違える
    const pick = i === 0 ? (q.answerIndex + 1) % q.choices.length : q.answerIndex;
    await page.locator('button.option', { hasText: q.choices[pick] }).first().click();
    await expect(page.locator('button.option.correct')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await button(page, '次へ').click();
  }

  await expect(page.getByText(`正解：${confirmIds.length - 1} / ${confirmIds.length}`)).toBeVisible();
  await expect(page.getByRole('button', { name: review.end[review.end.length - 1].text })).toBeVisible();
  await button(page, '章選択へ').click();
  // 間違えた1問だけが、今日もう一度出る
  await expect(button(page, '後日談（復習）：今日 1件')).toBeVisible();

  // 正解した問題は次の日以降。保存されていることも確かめる
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), REVIEW_KEY);
  expect(saved.items[confirmIds[0]].level).toBe(0);
  expect(saved.items[confirmIds[1]].level).toBe(1);
  expect(saved.items[confirmIds[1]].dueAt).toBeGreaterThan(Date.now());
});

test('今日の後日談がないときは、0件と表示して章選択に戻れる', async ({ page }) => {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await button(page, '後日談（復習）：今日 0件').click();
  await expect(page.getByText('今日の後日談：0件')).toBeVisible();
  await expect(page.getByRole('button', { name: review.empty[0].text })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await button(page, '章選択へ').click();
  await expect(page.locator('.chapter-panel')).toBeVisible();
});

test('途中で「やめる」と章選択に戻れる', async ({ page }) => {
  await seedDue(page);
  await openReview(page, confirmIds.length);
  await button(page, 'やめる').click();
  await expect(page.locator('.chapter-panel')).toBeVisible();
  await page.screenshot({ path: 'e2e-results/screens/review-entry.png' });
});

test('画面写真：後日談の会話と問題', async ({ page }) => {
  await seedDue(page);
  await openReview(page, confirmIds.length);
  await page.screenshot({ path: 'e2e-results/screens/review-talk.png' });
  for (const l of linesFor(confirmIds[0])) await readLine(page, l.text);
  await page.screenshot({ path: 'e2e-results/screens/review-question.png' });
});
