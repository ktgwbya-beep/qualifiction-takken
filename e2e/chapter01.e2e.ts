// 第1章プロトタイプの画面確認（390px幅）
import { CATCH_COPY, DRAFT_EXPLANATION_NOTE, EDITION_NAME, SERIES_TITLE } from '../src/config';
import { expect, test } from '@playwright/test';
import {
  SAVE_KEY,
  button,
  chapter,
  expectNoHorizontalOverflow,
  openChapter1,
  evidenceLabel,
  openEvidence,
  placeCards,
  playStep,
  presentEvidence,
  questionOf,
  visitSpot,
  closeRecap,
  openEdition,
} from './helpers';
import { splitSpeaker } from '../src/game/staging';
import about from '../src/data/about.json' with { type: 'json' };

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
  await expect(page.getByText('物語の中の一発正解：5 / 5')).toBeVisible();
  // この章で出会った用語が一覧で出る
  await expect(page.getByRole('heading', { name: `この章で出会った用語（${chapter.terms!.length}語）` })).toBeVisible();
  for (const t of chapter.terms!) await expect(page.locator('.terms dt', { hasText: t.word }).first()).toBeVisible();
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
  const hearingIndex = chapter.steps.findIndex((s) => s.type === 'choice');
  for (const step of chapter.steps.slice(0, hearingIndex)) await playStep(page, step);
  const hearing = chapter.steps[hearingIndex];
  if (hearing.type !== 'choice') throw new Error('聞き取りがない');
  const wrong = hearing.options.find((o) => !o.correct)!;

  await button(page, wrong.text).click();
  // 反応はテキストボックスに出る（頭の「話者：」は名前プレートに分かれる）
  await expect(page.getByText(splitSpeaker(wrong.feedback).text)).toBeVisible();
  await expect(button(page, '次へ')).toHaveCount(0);
  await button(page, 'もう一度聞く').click();
  await playStep(page, hearing);
  // 次の場面へ進めている
  const nextStep = chapter.steps[hearingIndex + 1];
  if (nextStep.type !== 'choice') throw new Error('聞き取りが続く想定');
  await expect(page.getByText(nextStep.prompt)).toBeVisible();
});

test('必須スポットを調べ終えるまで解決パートへ進めない', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, exploreIndex)) await playStep(page, step);
  const explore = chapter.steps[exploreIndex];
  if (explore.type !== 'explore') throw new Error('explore がない');

  // 任意スポットだけ調べても進めない
  for (const spot of explore.spots.filter((s) => !s.required)) await visitSpot(page, spot.label, spot.text);
  await expect(button(page, '解決パートへ')).toHaveCount(0);
  await expect(page.getByText('まだ確認していないことがあるわ')).toBeVisible();

  // 必須スポットをすべて調べると進める
  for (const spot of explore.spots.filter((s) => s.required)) await visitSpot(page, spot.label, spot.text);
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
  await openEdition(page);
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
  const readSave = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), SAVE_KEY);
  const before = await readSave();

  await page.reload();
  await openEdition(page);
  await button(page, '続きから（第1章）').click();
  for (const opt of q.choices) {
    await expect(page.locator('button.option', { hasText: opt })).toBeDisabled();
  }
  await expect(page.locator('button.option.correct')).toContainText('✓ 正解');
  await expect(page.locator('.feedback')).toContainText(q.explanation);
  // 選択肢は押せないので、回答数は再読み込み前から増えていない
  const after = await readSave();
  expect(after.answeredCount).toBe(before.answeredCount);
  expect(after.attempts[step0.id]).toEqual([q.answerIndex]);
});

test('「最初からやり直す」は確認を取り、キャンセルなら保存データを消さない', async ({ page }) => {
  await openChapter1(page);
  await playStep(page, chapter.steps[0]);
  const before = await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY);

  await button(page, '最初からやり直す').click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await button(page, 'やめる').click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  expect(await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY)).toBe(before);

  await button(page, '最初からやり直す').click();
  await button(page, '消してやり直す').click();
  const after = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), SAVE_KEY);
  expect(after.stepIndex).toBe(0);
});

// ---- C-1：解決パートの誤答と再挑戦 ----

async function goToFirstQuestion(page: import('@playwright/test').Page) {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, firstQuestionIndex)) await playStep(page, step);
  const step = chapter.steps[firstQuestionIndex];
  if (step.type !== 'question' || step.confirmation) throw new Error('最初の問題は物語内の問題の想定');
  return { step, q: questionOf(step) };
}

const optionTexts = async (page: import('@playwright/test').Page) =>
  page.locator('button.option').allInnerTexts();

test('解決パートで誤答すると、「不正解」と出さずに依頼人の反応と先輩のひとことが出る', async ({ page }) => {
  const { step, q } = await goToFirstQuestion(page);
  const wrong = q.choices.findIndex((_, i) => i !== q.answerIndex);
  await button(page, q.choices[wrong]).click();

  const lines = step.wrongFeedback![String(wrong)];
  for (const line of lines) await expect(page.getByText(line.text)).toBeVisible();
  await expect(page.getByText('不正解')).toHaveCount(0);
  // 反応の間は選択肢も解説も出さない
  await expect(page.locator('button.option')).toHaveCount(0);
  await expect(page.getByText(q.explanation)).toHaveCount(0);
  await expect(button(page, '次へ')).toHaveCount(0);
});

test('「もう一度考える」で選択肢の並びが変わり、正解すると印と解説が出る', async ({ page }) => {
  const { q } = await goToFirstQuestion(page);
  const before = await optionTexts(page);
  const wrong = q.choices.findIndex((_, i) => i !== q.answerIndex);
  await button(page, q.choices[wrong]).click();
  await button(page, 'もう一度考える').click();

  const after = await optionTexts(page);
  expect([...after].sort()).toEqual([...before].sort());
  expect(after).not.toEqual(before);

  await button(page, q.choices[q.answerIndex]).click();
  await expect(page.locator('button.option.correct')).toContainText(q.choices[q.answerIndex]);
  await expect(page.locator('button.option.correct')).toContainText('✓ 正解');
  await expect(page.locator('.feedback')).toContainText('正解。');
  await expect(page.locator('.feedback')).toContainText(q.explanation);
});

test('誤答の反応が出ている途中で再読み込みしても、反応から続けられる', async ({ page }) => {
  const { step, q } = await goToFirstQuestion(page);
  const wrong = q.choices.findIndex((_, i) => i !== q.answerIndex);
  await button(page, q.choices[wrong]).click();

  await page.reload();
  await openEdition(page);
  await button(page, '続きから（第1章）').click();
  await expect(page.getByText(step.wrongFeedback![String(wrong)][0].text)).toBeVisible();
  await expect(button(page, 'もう一度考える')).toBeVisible();
});

test('再挑戦して正解しても、一発正解には数えない', async ({ page }) => {
  await openChapter1(page);
  for (const [i, step] of chapter.steps.entries()) {
    if (i === firstQuestionIndex && step.type === 'question') {
      const q = questionOf(step);
      await button(page, q.choices[(q.answerIndex + 1) % 4]).click();
      await button(page, 'もう一度考える').click();
      await button(page, q.choices[q.answerIndex]).click();
      await button(page, '次へ').click();
    } else {
      await playStep(page, step);
    }
  }
  await expect(page.getByText('物語の中の一発正解：4 / 5')).toBeVisible();
});

test('確認問題は再挑戦なしで、正解と自分の答えに印が付く', async ({ page }) => {
  await openChapter1(page);
  const confirmIndex = chapter.steps.findIndex((s) => s.type === 'question' && s.confirmation);
  for (const step of chapter.steps.slice(0, confirmIndex)) await playStep(page, step);
  const step = chapter.steps[confirmIndex];
  if (step.type !== 'question') throw new Error('確認問題がない');
  const q = questionOf(step);
  const wrong = (q.answerIndex + 1) % 4;
  await button(page, q.choices[wrong]).click();

  await expect(button(page, 'もう一度考える')).toHaveCount(0);
  await expect(page.locator('button.option.wrong-pick')).toContainText(q.choices[wrong]);
  await expect(page.locator('button.option.wrong-pick')).toContainText('✗ あなたの答え');
  await expect(page.locator('button.option.correct')).toContainText(q.choices[q.answerIndex]);
  await expect(page.locator('.feedback')).toContainText(q.explanation);
  await expect(button(page, '次へ')).toBeVisible();

  // 選択肢ごとの解説を開くと、自分が選んだ誤答の理由が読める
  await page.getByText('選択肢ごとの解説').click();
  await expect(page.locator('.choice-explanations')).toContainText(q.choiceExplanations[wrong]);
});

// ---- C-2：3段階ヒント ----

test('ヒントは方向 → 根拠の場所（証拠を目立たせる）→ 2択化の順に出る', async ({ page }) => {
  const { step, q } = await goToFirstQuestion(page);
  const hints = step.hints!;

  await button(page, 'ヒントを見る（1 / 3）').click();
  await expect(page.getByText(hints.direction.text)).toBeVisible();
  await expect(page.locator('button.option')).toHaveCount(4);

  await button(page, 'ヒントを見る（2 / 3）').click();
  await expect(page.getByText(hints.location.text)).toBeVisible();
  // 事件ファイルのボタンに印が付き、開くと根拠の証拠が目立っている
  await openEvidence(page);
  await expect(page.locator('.evidence li.hinted')).toHaveCount(1);
  await expect(page.locator('.evidence li.hinted')).toContainText('← ヒント2の証拠');
  await button(page, '閉じる').click();

  await button(page, 'ヒントを見る（3 / 3）').click();
  await expect(page.locator('button.option')).toHaveCount(2);
  await expect(page.locator('button.option', { hasText: q.choices[q.answerIndex] })).toBeVisible();
  await expect(page.locator('.hint-button')).toHaveCount(0);

  // 正解すると選択肢は4つに戻り、証拠の強調も消える
  await button(page, q.choices[q.answerIndex]).click();
  await expect(page.locator('button.option')).toHaveCount(4);
  await openEvidence(page);
  await expect(page.locator('.evidence li')).not.toHaveCount(0);
  await expect(page.locator('.evidence li.hinted')).toHaveCount(0);
});

test('ヒントは再読み込みしても残り、成績は減らさずに使用数だけ数える', async ({ page }) => {
  await openChapter1(page);
  for (const [i, step] of chapter.steps.entries()) {
    if (i === firstQuestionIndex) {
      await button(page, 'ヒントを見る（1 / 3）').click();
      await page.reload();
      await openEdition(page);
      await button(page, '続きから（第1章）').click();
      await closeRecap(page);
      if (step.type !== 'question') throw new Error('question がない');
      await expect(page.getByText(step.hints!.direction.text)).toBeVisible();
      await expect(button(page, 'ヒントを見る（2 / 3）')).toBeVisible();
    }
    await playStep(page, step);
  }
  await expect(page.getByText('物語の中の一発正解：5 / 5')).toBeVisible();
  await expect(page.getByText('ヒント使用：1問')).toBeVisible();
});

test('確認問題にはヒントボタンが出ない', async ({ page }) => {
  await openChapter1(page);
  const confirmIndex = chapter.steps.findIndex((s) => s.type === 'question' && s.confirmation);
  for (const step of chapter.steps.slice(0, confirmIndex)) await playStep(page, step);
  await expect(page.locator('button.option')).toHaveCount(4);
  await expect(page.locator('.hint-button')).toHaveCount(0);
});

// ---- C-3：手順組み立て ----

const orderIndex = chapter.steps.findIndex((s) => s.type === 'order');

async function goToOrder(page: import('@playwright/test').Page) {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, orderIndex)) await playStep(page, step);
  const step = chapter.steps[orderIndex];
  if (step.type !== 'order') throw new Error('order がない');
  return step;
}

test('手順組み立て：カードは⬜︎枠に入り、タップで外せる。全部入れると決定できる', async ({ page }) => {
  const step = await goToOrder(page);
  await expect(page.locator('.slot-empty')).toHaveCount(step.answer.length);
  await placeCards(page, step, [step.answer[1]]);
  await expect(page.locator('.slot-empty')).toHaveCount(step.answer.length - 1);
  await expect(button(page, 'この順で決める')).toHaveCount(0);

  await page.locator('.slot-card').first().click();
  await expect(page.locator('.slot-empty')).toHaveCount(step.answer.length);

  await placeCards(page, step, step.answer);
  await button(page, 'この順で決める').click();
  await expect(page.locator('.order-slots li.solved')).toHaveCount(step.answer.length);
  await expect(page.locator('.feedback')).toContainText(step.explanation);
});

test('手順組み立て：誤答すると最初に間違えた位置の反応が出て、再読み込みしても続けられる', async ({ page }) => {
  const step = await goToOrder(page);
  const [a, b, ...rest] = step.answer;
  await placeCards(page, step, [b, a, ...rest]);
  await button(page, 'この順で決める').click();

  const lines = step.wrongFeedback[a];
  await expect(page.getByText(lines[0].text)).toBeVisible();
  await expect(page.getByText('不正解')).toHaveCount(0);

  await page.reload();
  await openEdition(page);
  await button(page, '続きから（第1章）').click();
  await closeRecap(page);
  await expect(page.getByText(lines[0].text)).toBeVisible();
  await button(page, 'もう一度考える').click();
  await expect(page.locator('.slot-empty')).toHaveCount(step.answer.length);
  await placeCards(page, step, step.answer);
  await button(page, 'この順で決める').click();
  await expect(page.locator('.order-slots li.solved')).toHaveCount(step.answer.length);
});

test('手順組み立て：ヒント3で最初の2枚が正しい位置に固定される', async ({ page }) => {
  const step = await goToOrder(page);
  for (let h = 1; h <= 3; h++) await button(page, `ヒントを見る（${h} / 3）`).click();
  await openEvidence(page);
  await expect(page.locator('.evidence li.hinted')).toHaveCount(1);
  await button(page, '閉じる').click();
  const slots = page.locator('.slot-card');
  await expect(slots).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    const text = step.cards.find((c) => c.id === step.answer[i])!.text;
    await expect(slots.nth(i)).toContainText(text);
    await expect(slots.nth(i)).toBeDisabled();
  }
  await placeCards(page, step, step.answer.slice(2));
  await button(page, 'この順で決める').click();
  await expect(page.locator('.order-slots li.solved')).toHaveCount(step.answer.length);
});

// ---- C-4：証拠提示 ----

const presentIndex = chapter.steps.findIndex((s) => s.type === 'present');

async function goToPresent(page: import('@playwright/test').Page) {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, presentIndex)) await playStep(page, step);
  const step = chapter.steps[presentIndex];
  if (step.type !== 'present') throw new Error('present がない');
  return step;
}

test('証拠提示：相手の主張と集めた証拠が出て、正しい証拠で反論できる', async ({ page }) => {
  const step = await goToPresent(page);
  await expect(page.getByText(step.claim.text)).toBeVisible();
  await openEvidence(page);
  const collected = await page.locator('.evidence li').count();
  expect(collected).toBeGreaterThan(1);
  await button(page, '閉じる').click();
  await expect(page.locator('button.evidence-choice')).toHaveCount(collected);

  await presentEvidence(page, evidenceLabel(step.answerEvidenceId));
  await expect(page.locator('button.evidence-choice.correct')).toContainText('✓ これで反論できた');
  await expect(page.locator('.feedback')).toContainText(step.explanation);
});

test('証拠提示：専用の反応がある証拠と、共通の反応になる証拠で返しが変わる', async ({ page }) => {
  const step = await goToPresent(page);
  const special = Object.keys(step.wrongFeedback).find((k) => k !== 'default')!;
  await presentEvidence(page, evidenceLabel(special));
  await expect(page.getByText(step.wrongFeedback[special][0].text)).toBeVisible();
  await expect(page.getByText('不正解')).toHaveCount(0);

  await button(page, 'もう一度考える').click();
  const ids = ['ev-repair', 'ev-documents', 'ev-checklist'];
  await presentEvidence(page, evidenceLabel(ids[0]));
  await expect(page.getByText(step.wrongFeedback.default[0].text)).toBeVisible();
});

test('証拠提示：ヒント3で証拠が2つに絞られる', async ({ page }) => {
  const step = await goToPresent(page);
  for (let h = 1; h <= 3; h++) await button(page, `ヒントを見る（${h} / 3）`).click();
  await expect(page.locator('button.evidence-choice')).toHaveCount(2);
  await expect(page.locator('button.evidence-choice', { hasText: evidenceLabel(step.answerEvidenceId) })).toBeVisible();
});

test('確認問題を間違えても、物語の中の一発正解には入らず、確認問題の行だけが減る', async ({ page }) => {
  await openChapter1(page);
  const confirmIndex = chapter.steps.findIndex((s) => s.type === 'question' && s.confirmation);
  for (const [i, step] of chapter.steps.entries()) {
    if (i === confirmIndex && step.type === 'question') {
      await playStep(page, step, (questionOf(step).answerIndex + 1) % 4);
    } else {
      await playStep(page, step);
    }
  }
  await expect(page.getByText('物語の中の一発正解：5 / 5')).toBeVisible();
  await expect(page.getByText(/確認問題：2 \/ 3/)).toBeVisible();
});

test('監修済みの解説には下書きの注意書きが出ず、「詳しく調べる」で条文・検索・公式の案内へ行ける', async ({ page }) => {
  await openChapter1(page);
  for (const step of chapter.steps.slice(0, firstQuestionIndex)) await playStep(page, step);
  const step = chapter.steps[firstQuestionIndex];
  if (step.type !== 'question') throw new Error('question がない');
  const q = questionOf(step);
  await button(page, q.choices[q.answerIndex]).click();
  await expect(page.locator('.draft-note')).toHaveCount(0);
  await expect(page.locator('.feedback')).not.toContainText(DRAFT_EXPLANATION_NOTE);
  await expect(page.locator('.feedback')).not.toContainText('監修前ドラフト');

  const lookupBox = page.locator('details.lookup');
  await lookupBox.locator('summary').click();
  const law = lookupBox.getByRole('link', { name: /宅地建物取引業法 35条/ });
  await expect(law).toHaveAttribute('href', /^https:\/\/laws\.e-gov\.go\.jp\/law\/.+#.*At_35$/);
  await expect(law).toHaveAttribute('target', '_blank');
  await expect(lookupBox.getByRole('link', { name: /で検索/ }).first()).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=/);
  await expect(lookupBox.getByRole('link', { name: /e-Gov法令検索/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('タイトル画面から「このアプリについて・免責事項」を開け、AI画像生成と合格を約束しないことが書いてある', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(about.shortNotice)).toBeVisible();
  await button(page, about.buttonLabel).click();
  const dialog = page.getByRole('dialog', { name: about.title });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('AI画像生成');
  await expect(dialog).toContainText('合格を約束するものではありません');
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: 'e2e-results/screens/00-about.png', fullPage: true });
  await dialog.getByRole('button', { name: about.closeLabel }).click();
  await expect(dialog).toHaveCount(0);
});

test('最初の画面はシリーズ名とキャッチコピー。はじめる→資格を選ぶ→宅建編のトップ→章選択と進み、戻れる', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(SERIES_TITLE);
  await expect(page.getByText(CATCH_COPY)).toBeVisible();
  await expect(page.getByText(EDITION_NAME)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  await button(page, 'はじめる').click();
  await expect(page.getByRole('button', { name: /^宅建編/ })).toContainText('宅地建物取引士について学べます');
  // 追加予定の資格は押せない（ボタンではない）
  await expect(page.getByText('ほかの資格')).toBeVisible();
  await expect(page.getByRole('button', { name: /ほかの資格/ })).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  await page.getByRole('button', { name: /^宅建編/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(EDITION_NAME);
  await button(page, '事件ファイルを開く').click();
  await expect(page.locator('button.chapter').first()).toBeVisible();
  await button(page, '宅建編のトップへ戻る').click();
  await button(page, '資格を選び直す').click();
  await button(page, 'タイトルへ戻る').click();
  await expect(page.getByText(CATCH_COPY)).toBeVisible();
});
