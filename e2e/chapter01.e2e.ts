// 第1章プロトタイプの画面確認（390px幅）
import { expect, test } from '@playwright/test';
import {
  SAVE_KEY,
  button,
  chapter,
  expectNoHorizontalOverflow,
  openChapter1,
  playStep,
  questionOf,
} from './helpers';

const exploreIndex = chapter.steps.findIndex((s) => s.type === 'explore');
const firstQuestionIndex = chapter.steps.findIndex((s) => s.type === 'question');

test('第1章を最初から最後まで通しで遊べ、全問正解で「習得」になる', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps) {
    await expectNoHorizontalOverflow(page);
    await playStep(page, step);
  }
  await expect(page.getByRole('heading', { name: 'チャプタークリア' })).toBeVisible();
  await expect(page.getByText('確認問題：3 / 3（習得）')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // 章選択では第1章が ✓（解決）になる
  await button(page, '章選択へ').click();
  await expect(page.locator('button.chapter', { hasText: chapter.title })).toContainText('✓');
});

test('確認問題を2問以上まちがえると、未習得（復習キュー登録）と表示される', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps) {
    const wrong =
      step.type === 'question' && step.confirmation ? (questionOf(step).answerIndex + 1) % 4 : undefined;
    await playStep(page, step, wrong);
  }
  await expect(page.getByText('確認問題：0 / 3（復習キュー登録：次章へは進めます）')).toBeVisible();
});

test('聞き取りで誤答してもゲームオーバーにならず、聞き直せる', async ({ page }) => {
  await openChapter1(page);
  await playStep(page, chapter.steps[0]);
  const hearing = chapter.steps[1];
  if (hearing.type !== 'choice') throw new Error('2番目は聞き取りの想定');
  const wrong = hearing.options.find((o) => !o.correct)!;

  await button(page, wrong.text).click();
  await expect(page.getByText(wrong.feedback)).toBeVisible();
  await expect(button(page, '次へ')).toHaveCount(0);
  await button(page, 'もう一度聞く').click();
  await playStep(page, hearing);
  const nextStep = chapter.steps[2];
  if (nextStep.type !== 'choice') throw new Error('3番目は聞き取りの想定');
  await expect(page.getByText(nextStep.prompt)).toBeVisible();
});

test('必須スポットを調べ終えるまで解決パートへ進めない', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, exploreIndex)) await playStep(page, step);
  const explore = chapter.steps[exploreIndex];
  if (explore.type !== 'explore') throw new Error('explore がない');

  // 任意スポットだけ調べても進めない
  for (const spot of explore.spots.filter((s) => !s.required)) {
    await page.locator('button.option', { hasText: spot.label }).click();
  }
  await expect(button(page, '解決パートへ')).toHaveCount(0);
  await expect(page.getByText('まだ確認していないことがあるわ')).toBeVisible();

  // 必須スポットをすべて調べると進める
  for (const spot of explore.spots.filter((s) => s.required)) {
    await page.locator('button.option', { hasText: spot.label }).click();
  }
  await expect(button(page, '解決パートへ')).toBeVisible();
});

test('調査の途中で再読み込みしても、調べたスポットは残る', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, exploreIndex)) await playStep(page, step);
  const explore = chapter.steps[exploreIndex];
  if (explore.type !== 'explore') throw new Error('explore がない');
  const first = explore.spots[0];
  await page.locator('button.option', { hasText: first.label }).click();

  await page.reload();
  await button(page, '続きから（第1章）').click();
  await expect(page.locator('button.option', { hasText: first.label })).toContainText('✓');
});

test('回答直後に再読み込みしても、二重に答えられない', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, firstQuestionIndex)) await playStep(page, step);
  const step0 = chapter.steps[firstQuestionIndex];
  if (step0.type !== 'question') throw new Error('question がない');
  const q = questionOf(step0);
  await button(page, q.choices[q.answerIndex]).click();

  await page.reload();
  await button(page, '続きから（第1章）').click();
  for (const opt of q.choices) await expect(button(page, opt)).toBeDisabled();
  await expect(page.locator('.feedback')).toContainText(q.explanation);
  const save = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), SAVE_KEY);
  expect(save.answeredCount).toBe(1);
});

test('「最初からやり直す」は確認を取り、キャンセルなら保存データを消さない', async ({ page }) => {
  await openChapter1(page);
  await playStep(page, chapter.steps[0]);
  const before = await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY);

  page.once('dialog', (d) => d.dismiss());
  await button(page, '最初からやり直す').click();
  expect(await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY)).toBe(before);

  page.once('dialog', (d) => d.accept());
  await button(page, '最初からやり直す').click();
  const after = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), SAVE_KEY);
  expect(after.stepIndex).toBe(0);
});
