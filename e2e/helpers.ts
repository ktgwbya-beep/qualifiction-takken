// E2E 共通の操作。正解は章JSONから読むので、台詞を変えてもテストは壊れにくい。
import { expect, type Page } from '@playwright/test';
import chapter01 from '../src/data/chapter01.json' with { type: 'json' };
import chapter02 from '../src/data/chapter02.json' with { type: 'json' };
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createBank, resolveQuestion } from '../src/game/questionBank';
import type { Chapter, OrderStep, Question, QuestionStep, Step } from '../src/game/types';

export const chapter = chapter01 as unknown as Chapter;
export const chapter2 = chapter02 as unknown as Chapter;
const qdir = new URL('../src/data/questions/takken/', import.meta.url);
const allQuestions = ['kenri', 'gyoho', 'seigen', 'zei']
  .map((s) => new URL(`${s}.json`, qdir))
  .filter((u) => existsSync(u))
  .flatMap((u) => JSON.parse(readFileSync(u, 'utf8')) as Question[]);
const bank = createBank(allQuestions);
// 遊べる章をすべて（章JSONの番号順）
const dataDir = new URL('../src/data/', import.meta.url);
export const allChapters: Chapter[] = readdirSync(dataDir)
  .filter((f) => /^chapter\d+\.json$/.test(f))
  .sort()
  .map((f) => JSON.parse(readFileSync(new URL(f, dataDir), 'utf8')) as Chapter);

// 場面の問題を、問題データから表示用に組み立てる（選択肢・正解・解説）
export function questionOf(step: QuestionStep) {
  return resolveQuestion(step, bank);
}
export const SAVE_KEY = 'qualifiction-takken-save-v1';

export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

// シリーズのタイトル → 資格を選ぶ（宅建編）→ 宅建編のトップ
export async function openEdition(page: Page) {
  await button(page, 'はじめる').click();
  await page.getByRole('button', { name: /^宅建編/ }).click();
}
// タイトルから章選択まで進む
export async function openCaseFiles(page: Page) {
  await openEdition(page);
  await button(page, '事件ファイルを開く').click();
}

// タイトル → 章選択 → 指定の章を開く（省略時は第1章）
export async function openChapter(page: Page, ch: Chapter = chapter) {
  await page.goto('/');
  await openCaseFiles(page);
  await page.locator('button.chapter', { hasText: ch.title }).click();
}
export const openChapter1 = (page: Page) => openChapter(page, chapter);

// 1ステップを「正しく」進める（question は answerOverride で誤答も選べる）
export async function playStep(page: Page, step: Step, answerOverride?: number, ch: Chapter = chapter) {
  switch (step.type) {
    case 'dialogue':
      // テキストボックスを1行ずつタップして読み進める
      for (const line of step.lines) await readLine(page, line.text);
      break;
    case 'choice': {
      const correct = step.options.find((o) => o.correct)!;
      await button(page, correct.text).click();
      await button(page, '次へ').click();
      break;
    }
    case 'explore':
      for (const spot of step.spots) await visitSpot(page, spot.label, spot.text);
      await button(page, '解決パートへ').click();
      break;
    case 'order':
      await placeCards(page, step, step.answer);
      await button(page, 'この順で決める').click();
      await button(page, '次へ').click();
      break;
    case 'present': {
      const label = evidenceLabel(step.answerEvidenceId, ch);
      await presentEvidence(page, label);
      await button(page, '次へ').click();
      break;
    }
    case 'question':
    {
      const q = questionOf(step);
      await expect(page.getByRole('heading', { name: q.prompt })).toBeVisible();
      await button(page, q.choices[answerOverride ?? q.answerIndex]).click();
    }
      await button(page, '次へ').click();
      break;
  }
}

// 証拠提示：題名を押して説明を開き、「この証拠を突きつける」を押す
export async function presentEvidence(page: Page, label: string) {
  await page.locator('button.evidence-choice', { hasText: label }).click();
  await page.getByRole('button', { name: 'この証拠を突きつける' }).click();
}

// テキストボックス（名前は台詞の全文）が出ていることを確かめてタップする
export async function readLine(page: Page, text: string) {
  const box = page.getByRole('button', { name: text, exact: true });
  await expect(box).toBeVisible();
  await box.click();
}

// 調査スポットを選び、本文を読んで一覧に戻る
export async function visitSpot(page: Page, label: string, text: string) {
  await page.locator('button.option', { hasText: label }).click();
  await readLine(page, text);
}

// 事件ファイル（証拠一覧）を開く
export async function openEvidence(page: Page) {
  await page.getByRole('button', { name: /^事件ファイル/ }).click();
}

// ページ幅が390pxを超えて横スクロールが出ていないか
export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, '横にはみ出している').toBeLessThanOrEqual(clientWidth);
}

// 手順カードを指定の順にタップして枠に入れる
export async function placeCards(page: Page, step: OrderStep, order: string[]) {
  for (const id of order) {
    const text = step.cards.find((c) => c.id === id)!.text;
    await page.locator('button.card-choice', { hasText: text }).click();
  }
}

// 章内の証拠IDからラベルを引く
export function evidenceLabel(id: string, ch: Chapter = chapter): string {
  for (const s of ch.steps) {
    if (s.type === 'choice' && s.evidence?.id === id) return s.evidence.label;
    if (s.type === 'explore') {
      const spot = s.spots.find((sp) => sp.evidence?.id === id);
      if (spot?.evidence) return spot.evidence.label;
    }
  }
  throw new Error(`証拠 ${id} がない`);
}

// 途中から開いたときに出る「これまでのあらすじ」を閉じる
export async function closeRecap(page: Page) {
  await page.getByRole('dialog', { name: 'これまでのあらすじ' }).getByRole('button', { name: '続きを遊ぶ' }).click();
}
