// 弱点レポートと特訓の画面確認（390px幅）
import { expect, test, type Page } from '@playwright/test';
import reviewJson from '../src/data/review.json' with { type: 'json' };
import gyoho from '../src/data/questions/takken/gyoho.json' with { type: 'json' };
import topicsJson from '../src/data/questions/takken/topics.json' with { type: 'json' };
import { createBank } from '../src/game/questionBank';
import { REVIEW_KEY } from '../src/config';
import { button, expectNoHorizontalOverflow, readLine, openCaseFiles } from './helpers';
import type { Question } from '../src/game/types';

const bank = createBank(gyoho as Question[]);
const review = reviewJson as unknown as {
  topics: Record<string, { lines: { text: string }[] }>;
  default: { lines: { text: string }[] };
  report: { title: string; intro: { text: string }; empty: { text: string }; drillTitle: string };
};
const topicName = (code: string) => topicsJson.find((t) => t.code === code)!.name;
const WRONG = 'takken-gyoho-keiyaku-shomen-002';
const RIGHT = 'takken-gyoho-juyo-jiko-003';

// 37条の問題を1回まちがえ、35条の問題を1回正解した記録を入れておく
async function seedHistory(page: Page) {
  const entry = (correct: boolean) => ({ correct, hinted: false, ms: 1000, source: 'confirmation', at: 0 });
  const items = {
    [WRONG]: { questionId: WRONG, level: 0, dueAt: 0, lastAnsweredAt: 0, history: [entry(false)] },
    [RIGHT]: { questionId: RIGHT, level: 1, dueAt: Date.now() + 86_400_000, lastAnsweredAt: 0, history: [entry(true)] },
  };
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

async function openReport(page: Page) {
  await page.goto('/');
  await openCaseFiles(page);
  await button(page, '弱点レポート').click();
  await expect(page.getByRole('heading', { name: review.report.title })).toBeVisible();
}

function linesFor(questionId: string) {
  const q = bank.get(questionId)!;
  const topic = q.topics.find((t) => review.topics[t]);
  return (topic ? review.topics[topic] : review.default).lines;
}

test('記録がないときは、まず章を解くよう案内する', async ({ page }) => {
  await openReport(page);
  await expect(page.getByRole('button', { name: review.report.empty.text })).toBeVisible();
  await expect(page.locator('.weak-list')).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
});

test('正答率と苦手な論点が出て、特訓で解き直すとレポートに反映される', async ({ page }) => {
  await seedHistory(page);
  await openReport(page);
  await expect(page.getByRole('button', { name: review.report.intro.text })).toBeVisible();
  await expect(page.getByRole('img', { name: '全体 正答率 50%' })).toBeVisible();
  // 苦手な論点の先頭は、まちがえた37条書面
  const weak = page.locator('.weak-list li');
  await expect(weak.first()).toContainText(`${topicName('keiyaku-shomen')}：0%`);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/report.png' });

  // 特訓：37条書面の問題（習熟度の低い順・同じなら問題ID順）
  await weak.first().getByRole('button', { name: '特訓する' }).click();
  const ids = (gyoho as Question[])
    .filter((q) => q.topics.includes('keiyaku-shomen'))
    .map((q) => q.id)
    .sort((a, b) => a.localeCompare(b));
  for (const [i, id] of ids.entries()) {
    for (const l of linesFor(id)) await readLine(page, l.text);
    await expect(page.getByText(`${i + 1} / ${ids.length}`)).toBeVisible();
    const q = bank.get(id)!;
    await page.locator('button.option', { hasText: q.choices[q.answerIndex] }).first().click();
    await button(page, '次へ').click();
  }
  await expect(
    page.getByRole('heading', { name: `${review.report.drillTitle}：${topicName('keiyaku-shomen')}：おわり` }),
  ).toBeVisible();
  await expect(page.getByText(`正解：${ids.length} / ${ids.length}`)).toBeVisible();
  await button(page, '弱点レポートへ').click();

  // 37条書面：1回まちがい＋特訓で全問正解（問題数が増えても通るように計算する）
  const rate = Math.round((ids.length / (ids.length + 1)) * 100);
  await expect(page.getByRole('img', { name: `${topicName('keiyaku-shomen')} 正答率 ${rate}%` })).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), REVIEW_KEY);
  expect(saved.items[WRONG].history.at(-1).source).toBe('drill');
});
