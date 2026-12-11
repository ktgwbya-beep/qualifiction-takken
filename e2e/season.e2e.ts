// 大きいしくみ：本番形式の模試・町の評判・連続学習日数・「今日はここまで」・最終章の確認問題の目安時間
import { expect, test, type Page } from '@playwright/test';
import mockExam from '../src/data/mockExam.json' with { type: 'json' };
import reviewJson from '../src/data/review.json' with { type: 'json' };
import townJson from '../src/data/town.json' with { type: 'json' };
import gyoho from '../src/data/questions/takken/gyoho.json' with { type: 'json' };
import { MOCK_KEY } from '../src/learning/mock';
import { REVIEW_KEY, SAVE_KEY } from '../src/config';
import { createBank } from '../src/game/questionBank';
import type { Question } from '../src/game/types';
import { allChapters, button, expectNoHorizontalOverflow, readLine } from './helpers';

const bank = createBank(gyoho as Question[]);

async function seedOnce(page: Page, entries: [string, string][]) {
  await page.addInitScript((list) => {
    if (sessionStorage.getItem('seeded')) return;
    for (const [k, v] of list) localStorage.setItem(k, v);
    sessionStorage.setItem('seeded', '1');
  }, entries);
}

async function openChapters(page: Page) {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
}

test('模試：解いて見直しフラグを付け、途中でやめても続きから解けて、終えると科目別の結果が出る', async ({ page }) => {
  await openChapters(page);
  await button(page, mockExam.title).click();
  await expect(page.getByRole('region', { name: mockExam.title })).toContainText(`${mockExam.minutes}分`);
  await button(page, '模試を始める').click();
  await expect(page.getByRole('timer', { name: '残り時間' })).toContainText('残り');
  await expect(page.getByText(`問 1 / ${mockExam.questionCount}`, { exact: true })).toBeVisible();
  // 1問目に答えて見直しフラグ
  await page.locator('.mock-choices button.option').first().click();
  await button(page, '☆ 見直す').click();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/season-mock.png' });
  // 読み込み直しても続きから
  await page.reload();
  await button(page, '事件ファイルを開く').click();
  await button(page, mockExam.title).click();
  await expect(page.getByText('解答 1')).toBeVisible();
  await expect(button(page, '★ 見直す')).toBeVisible();
  // 一覧から2問目へ
  await button(page, '一覧').click();
  await page.getByRole('button', { name: '問2', exact: true }).click();
  await expect(page.getByText(/^問 2 \/ \d+$/)).toBeVisible();
  // 終える
  await button(page, '解答を終える').click();
  await button(page, '終えて採点する').click();
  const result = page.getByRole('region', { name: '模試の結果' });
  await expect(result).toContainText('合否の判定は出しません');
  await expect(result.locator('.mock-table tbody tr')).not.toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/season-mock-result.png' });
  // 答えた1問だけが後日談の記録に入る（答えなかった問題は入れない）
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), REVIEW_KEY);
  expect(Object.keys(saved.items)).toHaveLength(1);
});

test('模試：時間が来たら自動で採点する', async ({ page }) => {
  await page.clock.install();
  await openChapters(page);
  await button(page, mockExam.title).click();
  await button(page, '模試を始める').click();
  await expect(page.getByRole('timer', { name: '残り時間' })).toBeVisible();
  // 時計を一気に進めて（1秒ごとの数え直しは1回だけ動く）時間切れにする
  await page.clock.fastForward(mockExam.minutes * 60_000 + 2_000);
  await page.clock.runFor(1_500);
  await expect(page.getByRole('region', { name: '模試の結果' })).toBeVisible();
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), MOCK_KEY);
  expect(saved.finishedAt).not.toBeNull();
});

test('章選択に町の評判と連続学習日数が出て、クリアした章の数で評判が変わる', async ({ page }) => {
  const cleared = (id: string) => JSON.stringify({ chapterId: id, stepIndex: 99, cleared: true });
  const at = Date.now();
  const item = { questionId: 'x', level: 1, dueAt: at + 86_400_000, lastAnsweredAt: at, history: [{ correct: true, hinted: false, ms: 0, source: 'review', at }] };
  await seedOnce(page, [
    [SAVE_KEY, cleared('ch01')],
    [`${SAVE_KEY}:ch02`, cleared('ch02')],
    [REVIEW_KEY, JSON.stringify({ version: 1, items: { x: item } })],
  ]);
  await openChapters(page);
  await expect(page.locator('.streak-line')).toHaveText('連続学習：1日');
  const town = page.getByRole('region', { name: townJson.title });
  await town.scrollIntoViewIfNeeded();
  await expect(town).toContainText(townJson.stages[1].label);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/season-town.png' });
});

test('後日談を全部正解して終えると「今日はここまで」と出る', async ({ page }) => {
  const id = 'takken-gyoho-juyo-jiko-003';
  const q = bank.get(id)!;
  await seedOnce(page, [[REVIEW_KEY, JSON.stringify({ version: 1, items: { [id]: { questionId: id, level: 0, dueAt: 0, lastAnsweredAt: 0, history: [] } } })]]);
  await openChapters(page);
  await button(page, '後日談（復習）：今日 1件').click();
  const review = reviewJson as unknown as { topics: Record<string, { lines: { text: string }[] }>; default: { lines: { text: string }[] } };
  const topic = q.topics.find((t) => review.topics[t]);
  for (const l of (topic ? review.topics[topic] : review.default).lines) await readLine(page, l.text);
  await page.locator('button.option', { hasText: q.choices[q.answerIndex] }).first().click();
  await button(page, '次へ').click();
  await expect(page.getByText(reviewJson.doneForToday)).toBeVisible();
});

test('最終章の確認問題では、目安の残り時間が出て、すぎても解ける', async ({ page }) => {
  const final = allChapters.find((c) => c.timedConfirmation)!;
  const confirmIndex = final.steps.findIndex((s) => s.type === 'question' && s.confirmation);
  await page.clock.install();
  await seedOnce(page, [[`${SAVE_KEY}:${final.id}`, JSON.stringify({ chapterId: final.id, stepIndex: confirmIndex })]]);
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await page.locator('button.chapter', { hasText: final.title }).click();
  await page.getByRole('dialog', { name: 'これまでのあらすじ' }).getByRole('button', { name: '続きを遊ぶ' }).click();
  const timer = page.getByRole('timer', { name: '確認問題の目安の時間' });
  await expect(timer).toContainText('目安の残り時間');
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/season-final-timer.png' });
  await page.clock.fastForward(final.timedConfirmation!.minutes * 60_000 + 2_000);
  await page.clock.runFor(1_500);
  await expect(timer).toHaveText('目安の時間をすぎました。このまま解けます。');
  await expect(page.locator('button.option')).toHaveCount(4);
});

test('主人公の名前を決めると、会話の名前の欄に出る', async ({ page }) => {
  const { chapter } = await import('./helpers');
  await openChapters(page);
  const settings = page.getByRole('region', { name: '設定' });
  await settings.getByLabel('主人公の名前').fill('ひかり');
  await settings.getByRole('button', { name: '決める' }).click();
  await expect(settings).toContainText('いまの名前：ひかり');
  await page.locator('button.chapter', { hasText: chapter.title }).click();
  const first = chapter.steps[0];
  if (first.type !== 'dialogue') throw new Error('会話から始まらない');
  const heroAt = first.lines.findIndex((l) => l.speaker === '主人公');
  for (const l of first.lines.slice(0, heroAt)) await readLine(page, l.text);
  await expect(page.locator('.name-plate')).toHaveText('ひかり');
  await button(page, 'ログ').click();
  await expect(page.getByRole('region', { name: '会話ログ' })).toContainText('ひかり');
});
