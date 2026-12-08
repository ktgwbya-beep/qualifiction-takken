// E2E 共通の操作。正解は章JSONから読むので、台詞を変えてもテストは壊れにくい。
import { expect, type Page } from '@playwright/test';
import chapter01 from '../src/data/chapter01.json' with { type: 'json' };
import gyoho from '../src/data/questions/takken/gyoho.json' with { type: 'json' };
import { createBank, resolveQuestion } from '../src/game/questionBank';
import type { Chapter, OrderStep, Question, QuestionStep, Step } from '../src/game/types';

export const chapter = chapter01 as unknown as Chapter;
const bank = createBank(gyoho as Question[]);

// 場面の問題を、問題データから表示用に組み立てる（選択肢・正解・解説）
export function questionOf(step: QuestionStep) {
  return resolveQuestion(step, bank);
}
export const SAVE_KEY = 'qualifiction-takken-save-v1';

export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

// タイトル → 章選択 → 第1章を開く
export async function openChapter1(page: Page) {
  await page.goto('/');
  await button(page, '事件ファイルを開く').click();
  await page.locator('button.chapter', { hasText: chapter.title }).click();
}

// 1ステップを「正しく」進める（question は answerOverride で誤答も選べる）
export async function playStep(page: Page, step: Step, answerOverride?: number) {
  switch (step.type) {
    case 'dialogue':
      await expect(page.getByText(step.lines[0].text)).toBeVisible();
      await button(page, '次へ').click();
      break;
    case 'choice': {
      const correct = step.options.find((o) => o.correct)!;
      await button(page, correct.text).click();
      await button(page, '次へ').click();
      break;
    }
    case 'explore':
      for (const spot of step.spots) {
        await page.locator('button.option', { hasText: spot.label }).click();
      }
      await button(page, '解決パートへ').click();
      break;
    case 'order':
      await placeCards(page, step, step.answer);
      await button(page, 'この順で決める').click();
      await button(page, '次へ').click();
      break;
    case 'present': {
      const label = evidenceLabel(step.answerEvidenceId);
      await page.locator('button.evidence-choice', { hasText: label }).click();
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
export function evidenceLabel(id: string): string {
  for (const s of chapter.steps) {
    if (s.type === 'choice' && s.evidence?.id === id) return s.evidence.label;
    if (s.type === 'explore') {
      const spot = s.spots.find((sp) => sp.evidence?.id === id);
      if (spot?.evidence) return spot.evidence.label;
    }
  }
  throw new Error(`証拠 ${id} がない`);
}
