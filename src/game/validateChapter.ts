// 章JSONの検証（.claude/skills/chapter-validator の観点を機械化したもの）。
// errors：直さないと遊べない／ルール違反。warnings：分量基準外れなど、人が判断するもの。
import forbiddenPhrases from '../data/forbidden-phrases.json';
import type { QuestionBank } from './questionBank';
import { bank as defaultBank } from './questionData';
import { BACKGROUND_IDS, BGM_MOODS, CHARACTER_IDS, EXPRESSIONS } from './staging';
import type { Chapter, ChapterSummary, Phase, QuestionStep, StepHints } from './types';

export const PHASE_ORDER: Phase[] = ['導入', '聞き取り', '探索・調査', '解決', '結末・確認'];

// 分量基準（docs/spec-summary.md。企画書 v1.0 の提案値＝仮置き値）
export const VOLUME_RULES = {
  dialogueChars: { min: 6000, max: 9000 },
  spots: { min: 5, max: 8 },
  storyQuestions: { min: 6, max: 10 },
  confirmationQuestions: { min: 2, max: 3 },
  terms: { min: 8, max: 12 },
} as const;

// 効果を保証する表現（CLAUDE.md 禁止事項）。一覧は JSON に置き、書き込み前のフック（.claude/hooks）とも共有する
export const FORBIDDEN_PHRASES: string[] = forbiddenPhrases;

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  stats: {
    dialogueChars: number;
    spots: number;
    storyQuestions: number;
    confirmationQuestions: number;
  };
}

const isBlank = (v: unknown) => typeof v !== 'string' || v.trim() === '';

export function validateChapter(
  chapter: Chapter,
  chapterMap: ChapterSummary[] = [],
  questionBank: QuestionBank = defaultBank,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const where = (id?: string) => `${chapter.id ?? '(章IDなし)'}${id ? ` / ${id}` : ''}`;

  // 1. 必須項目
  for (const key of ['id', 'title', 'subject', 'topic', 'sourceMemo', 'draftNotice'] as const) {
    if (isBlank(chapter[key])) errors.push(`${where()}: 必須項目 ${key} が空です`);
  }
  if (typeof chapter.number !== 'number') errors.push(`${where()}: number がありません`);
  if (typeof chapter.reviewed !== 'boolean') errors.push(`${where()}: reviewed（監修フラグ）がありません`);
  if (chapter.reviewed === false && !chapter.draftNotice?.includes('監修前ドラフト')) {
    errors.push(`${where()}: 未監修なのに draftNotice に「監修前ドラフト」の表記がありません`);
  }
  // 「監修前ドラフト」は draftNotice と画面の共通の注意書きにまとめる。台詞・解説などの本文には書かない
  if (JSON.stringify(chapter.steps ?? []).includes('監修前ドラフト')) {
    errors.push(`${where()}: 本文に「監修前ドラフト」が書かれています。共通の注意書き（draftNotice・解説の下の注記）にまとめてください`);
  }
  if (!Array.isArray(chapter.steps) || chapter.steps.length === 0) {
    errors.push(`${where()}: steps がありません`);
    return { errors, warnings, stats: { dialogueChars: 0, spots: 0, storyQuestions: 0, confirmationQuestions: 0 } };
  }

  // 5フェーズがそろい、順番が逆戻りしない
  const phases = chapter.steps.map((s) => s.phase);
  for (const p of PHASE_ORDER) {
    if (!phases.includes(p)) errors.push(`${where()}: フェーズ「${p}」のステップがありません`);
  }
  let last = -1;
  for (const step of chapter.steps) {
    const idx = PHASE_ORDER.indexOf(step.phase);
    if (idx === -1) errors.push(`${where(step.id)}: 不明なフェーズ「${step.phase}」です`);
    else if (idx < last) errors.push(`${where(step.id)}: フェーズの順番が逆戻りしています（${step.phase}）`);
    else last = idx;
  }

  // 2. ID一意性（ステップ・スポット・証拠）
  const dup = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (isBlank(id)) errors.push(`${where()}: ${label}IDが空のものがあります`);
      else if (seen.has(id)) errors.push(`${where()}: ${label}ID「${id}」が重複しています`);
      seen.add(id);
    }
  };
  dup('ステップ', chapter.steps.map((s) => s.id));
  const spotIds: string[] = [];
  const evidenceIds: string[] = [];
  for (const step of chapter.steps) {
    if (step.type === 'choice' && step.evidence) evidenceIds.push(step.evidence.id);
    if (step.type === 'explore') {
      for (const spot of step.spots) {
        spotIds.push(spot.id);
        if (spot.evidence) evidenceIds.push(spot.evidence.id);
      }
    }
  }
  const evidenceTexts: string[] = [];
  for (const step of chapter.steps) {
    if (step.type === 'choice' && step.evidence) evidenceTexts.push(step.evidence.label, step.evidence.summary);
    if (step.type === 'explore') {
      for (const spot of step.spots) {
        evidenceTexts.push(spot.label);
        if (spot.evidence) {
          evidenceTexts.push(spot.evidence.label, spot.evidence.summary);
          const doc = spot.evidence.document;
          if (doc) evidenceTexts.push(doc.title, ...doc.rows.flatMap((r) => [r.label, r.value]), doc.note ?? '');
        }
      }
    }
  }
  dup('スポット', spotIds);
  dup('証拠', evidenceIds);

  // 3. 参照切れ（章マップ）
  if (chapterMap.length > 0) {
    const entry = chapterMap.find((c) => c.id === chapter.id);
    if (!entry) errors.push(`${where()}: chapters.json に章ID「${chapter.id}」がありません`);
    else {
      if (entry.number !== chapter.number) errors.push(`${where()}: chapters.json と章番号が違います`);
      if (entry.title !== chapter.title) errors.push(`${where()}: chapters.json と章タイトルが違います`);
      if (!entry.playable) warnings.push(`${where()}: chapters.json で playable が false です`);
    }
  }

  // 4. 問題の整合 / 5. 進行可能性
  let dialogueChars = 0;
  let spots = 0;
  let storyQuestions = 0;
  let confirmationQuestions = 0;
  const allText: { id: string; text: string }[] = [];

  // 3段階ヒントの確認（物語内の出題で必須）
  const checkHints = (stepId: string, hints: StepHints | undefined) => {
    if (!hints) {
      errors.push(`${where(stepId)}: 物語内の出題に3段階ヒント（hints）がありません`);
      return;
    }
    for (const [key, line] of Object.entries(hints)) {
      if (isBlank(line?.speaker) || isBlank(line?.text)) {
        errors.push(`${where(stepId)}: ヒント ${key} の話者か台詞が空です`);
      } else {
        dialogueChars += line.text.length;
        allText.push({ id: stepId, text: line.text });
      }
    }
    const evId = hints.location?.evidenceId;
    if (evId !== undefined && !evidenceIds.includes(evId)) {
      errors.push(`${where(stepId)}: ヒントの証拠「${evId}」が章内にありません（参照切れ）`);
    }
  };

  const checkLines = (stepId: string, label: string, lines: { speaker: string; text: string }[]) => {
    for (const line of lines ?? []) {
      if (isBlank(line.speaker) || isBlank(line.text)) errors.push(`${where(stepId)}: ${label}に話者か台詞が空のものがあります`);
      dialogueChars += line.text?.length ?? 0;
      allText.push({ id: stepId, text: line.text });
    }
  };

  // その時点までに必ず手に入っている証拠（証拠提示の正解に使えるもの）
  const guaranteedEvidence = new Set<string>();

  for (const step of chapter.steps) {
    switch (step.type) {
      case 'dialogue':
        if (!step.lines?.length) errors.push(`${where(step.id)}: 台詞がありません`);
        for (const line of step.lines ?? []) {
          if (isBlank(line.speaker) || isBlank(line.text)) errors.push(`${where(step.id)}: 話者か台詞が空です`);
          dialogueChars += line.text?.length ?? 0;
          allText.push({ id: step.id, text: line.text });
        }
        break;
      case 'choice':
        // 聞き取りは正解するまで先へ進めないので、その証拠は必ず手に入る
        if (step.evidence) guaranteedEvidence.add(step.evidence.id);
        storyQuestions += 1;
        if (isBlank(step.prompt)) errors.push(`${where(step.id)}: prompt が空です`);
        if ((step.options?.length ?? 0) < 2) errors.push(`${where(step.id)}: 選択肢が2つ未満です`);
        if (!step.options?.some((o) => o.correct)) errors.push(`${where(step.id)}: 正解の選択肢がありません（先へ進めません）`);
        for (const o of step.options ?? []) {
          if (isBlank(o.feedback)) errors.push(`${where(step.id)}: 選択肢「${o.text}」の反応文が空です`);
          dialogueChars += o.feedback?.length ?? 0;
          allText.push({ id: step.id, text: `${o.text} ${o.feedback}` });
        }
        allText.push({ id: step.id, text: step.prompt });
        break;
      case 'explore':
        if (!step.spots?.length) errors.push(`${where(step.id)}: スポットがありません`);
        if (!step.spots?.some((s) => s.required)) {
          warnings.push(`${where(step.id)}: 必須スポットがありません（証拠なしで解決へ進めます）`);
        }
        for (const spot of step.spots ?? []) {
          if (spot.required && spot.evidence) guaranteedEvidence.add(spot.evidence.id);
          spots += 1;
          if (isBlank(spot.text)) errors.push(`${where(spot.id)}: スポットの本文が空です`);
          if (spot.required && !spot.evidence) {
            warnings.push(`${where(spot.id)}: 必須スポットなのに証拠が付いていません`);
          }
          dialogueChars += spot.text?.length ?? 0;
          allText.push({ id: spot.id, text: spot.text });
        }
        break;
      case 'question': {
        if (step.confirmation) confirmationQuestions += 1;
        else storyQuestions += 1;
        // 問題の中身（4択・正解・解説）は validateQuestionBank で検証する。ここでは参照と監修の整合を見る
        const q = questionBank.get(step.questionId);
        if (isBlank(step.questionId)) errors.push(`${where(step.id)}: questionId が空です`);
        else if (!q) errors.push(`${where(step.id)}: 問題データに「${step.questionId}」がありません（参照切れ）`);
        else {
          if (chapter.reviewed && !q.review.reviewed) {
            errors.push(`${where(step.id)}: 監修済みの章が未監修の問題「${q.id}」を使っています`);
          }
          if (step.confirmation && step.prompt !== undefined) {
            warnings.push(`${where(step.id)}: 確認問題は通常形式なので prompt を付けず stem を使うのが基本です`);
          }
          if (step.confirmation) {
            if (step.hints) warnings.push(`${where(step.id)}: 確認問題ではヒントを出さないため hints は使われません`);
          } else {
            checkHints(step.id, step.hints);
          }
          const fb = step.wrongFeedback ?? {};
          if (step.confirmation) {
            if (Object.keys(fb).length > 0) {
              warnings.push(`${where(step.id)}: 確認問題は再挑戦しないため wrongFeedback は使われません`);
            }
          } else {
            // 物語内の問題：誤答すべてに反応文が必要（誤答はゲームオーバーにせず、反応で返す）
            for (const key of Object.keys(fb)) {
              const idx = Number(key);
              if (!/^\d+$/.test(key) || idx >= q.choices.length) {
                errors.push(`${where(step.id)}: wrongFeedback の番号「${key}」が選択肢の範囲外です`);
              } else if (idx === q.answerIndex) {
                errors.push(`${where(step.id)}: wrongFeedback の番号「${key}」は正解の選択肢です`);
              }
            }
            q.choices.forEach((choice, idx) => {
              if (idx === q.answerIndex) return;
              const lines = fb[String(idx)];
              if (!lines?.length) {
                errors.push(`${where(step.id)}: 誤答「${choice}」（${idx}）の反応文 wrongFeedback がありません`);
              }
            });
          }
          for (const lines of Object.values(fb)) {
            for (const line of lines ?? []) {
              if (isBlank(line.speaker) || isBlank(line.text)) {
                errors.push(`${where(step.id)}: wrongFeedback に話者か台詞が空のものがあります`);
              }
              dialogueChars += line.text?.length ?? 0;
              allText.push({ id: step.id, text: line.text });
            }
          }
        }
        if (step.prompt !== undefined) {
          if (isBlank(step.prompt)) errors.push(`${where(step.id)}: prompt が空文字です（省略するか文を入れる）`);
          allText.push({ id: step.id, text: step.prompt });
        }
        break;
      }
      case 'order': {
        storyQuestions += 1;
        if (isBlank(step.prompt)) errors.push(`${where(step.id)}: prompt が空です`);
        if (isBlank(step.explanation)) errors.push(`${where(step.id)}: 解説（explanation）が空です`);
        const cardIds = (step.cards ?? []).map((c) => c.id);
        if (cardIds.length < 3) errors.push(`${where(step.id)}: 手順カードが3枚未満です`);
        if (new Set(cardIds).size !== cardIds.length) errors.push(`${where(step.id)}: カードIDが重複しています`);
        for (const c of step.cards ?? []) {
          if (isBlank(c.text)) errors.push(`${where(step.id)}: カード「${c.id}」の文が空です`);
          allText.push({ id: step.id, text: c.text });
        }
        const answer = step.answer ?? [];
        const isPermutation =
          answer.length === cardIds.length &&
          new Set(answer).size === answer.length &&
          answer.every((id) => cardIds.includes(id));
        if (!isPermutation) errors.push(`${where(step.id)}: answer がカードIDの並べ替えになっていません`);
        else {
          // 最初に間違える位置は 0〜(枚数-2)。そこに本来入るカードごとに反応文が必要
          for (const id of answer.slice(0, -1)) {
            if (!step.wrongFeedback?.[id]?.length) {
              errors.push(`${where(step.id)}: カード「${id}」の位置を間違えたときの反応文 wrongFeedback がありません`);
            }
          }
        }
        for (const key of Object.keys(step.wrongFeedback ?? {})) {
          if (!cardIds.includes(key)) errors.push(`${where(step.id)}: wrongFeedback のキー「${key}」がカードIDにありません`);
        }
        for (const lines of Object.values(step.wrongFeedback ?? {})) checkLines(step.id, 'wrongFeedback ', lines);
        checkHints(step.id, step.hints);
        allText.push({ id: step.id, text: `${step.prompt} ${step.explanation}` });
        break;
      }
      case 'present': {
        storyQuestions += 1;
        if (isBlank(step.prompt)) errors.push(`${where(step.id)}: prompt が空です`);
        if (isBlank(step.explanation)) errors.push(`${where(step.id)}: 解説（explanation）が空です`);
        checkLines(step.id, '相手の主張 ', step.claim ? [step.claim] : []);
        if (!step.claim) errors.push(`${where(step.id)}: 相手の主張（claim）がありません`);
        if (!evidenceIds.includes(step.answerEvidenceId)) {
          errors.push(`${where(step.id)}: 正解の証拠「${step.answerEvidenceId}」が章内にありません（参照切れ）`);
        } else if (!guaranteedEvidence.has(step.answerEvidenceId)) {
          errors.push(
            `${where(step.id)}: 正解の証拠「${step.answerEvidenceId}」が、この場面までに必ず手に入るとは限りません（任意スポットや後の場面の証拠）`,
          );
        }
        const fb = step.wrongFeedback ?? { default: [] };
        if (!fb.default?.length) errors.push(`${where(step.id)}: 誤答時の共通の反応（wrongFeedback.default）がありません`);
        for (const [key, lines] of Object.entries(fb)) {
          if (key !== 'default') {
            if (!evidenceIds.includes(key)) errors.push(`${where(step.id)}: wrongFeedback のキー「${key}」が章内の証拠IDにありません`);
            if (key === step.answerEvidenceId) errors.push(`${where(step.id)}: wrongFeedback に正解の証拠「${key}」が入っています`);
          }
          checkLines(step.id, 'wrongFeedback ', lines);
        }
        checkHints(step.id, step.hints);
        allText.push({ id: step.id, text: `${step.prompt} ${step.explanation}` });
        break;
      }
      default:
        errors.push(`${where((step as { id?: string }).id)}: 不明なステップ種別です`);
    }
  }

  // 確認問題は仕様で2〜3問必須（章末の通常形式チェック）
  const cq = VOLUME_RULES.confirmationQuestions;
  if (confirmationQuestions < cq.min || confirmationQuestions > cq.max) {
    errors.push(`${where()}: 確認問題が ${confirmationQuestions} 問です（基準 ${cq.min}〜${cq.max} 問）`);
  }

  // 6. 分量（基準外れは警告）
  const range = (label: string, value: number, r: { min: number; max: number }, unit: string) => {
    if (value < r.min || value > r.max) {
      warnings.push(`${where()}: ${label}が ${value}${unit} です（基準 ${r.min}〜${r.max}${unit}）`);
    }
  };
  range('会話・反応テキスト', dialogueChars, VOLUME_RULES.dialogueChars, '字');
  range('調査スポット', spots, VOLUME_RULES.spots, 'か所');
  range('物語内の出題', storyQuestions, VOLUME_RULES.storyQuestions, '問');

  // 新出用語：数（警告）、重複、意味の空欄、本文か問題に実際に出てくるか
  const terms = chapter.terms ?? [];
  range('新出用語', terms.length, VOLUME_RULES.terms, '語');
  const questionText = chapter.steps
    .filter((st): st is QuestionStep => st.type === 'question')
    .map((st) => {
      const q = questionBank.get(st.questionId);
      return q ? `${q.stem} ${q.choices.join(' ')} ${q.explanation.summary}` : '';
    })
    .join(' ');
  const corpus = `${allText.map((t) => t.text).join(' ')} ${questionText} ${evidenceTexts.join(' ')}`;
  const termIds = new Set<string>();
  for (const t of terms) {
    if (termIds.has(t.id)) errors.push(`${where()}: 用語ID「${t.id}」が重複しています`);
    termIds.add(t.id);
    if (isBlank(t.word) || isBlank(t.meaning)) errors.push(`${where()}: 用語「${t.id}」の語か意味が空です`);
    else if (!corpus.includes(t.word)) errors.push(`${where()}: 用語「${t.word}」が章の本文にも問題にも出てきません`);
    allText.push({ id: `term:${t.id}`, text: t.meaning });
  }

  // 7. 禁止表現
  const texts = [
    { id: 'draftNotice', text: chapter.draftNotice },
    { id: 'title', text: chapter.title },
    ...allText,
  ];
  for (const { id, text } of texts) {
    for (const phrase of FORBIDDEN_PHRASES) {
      if (text?.includes(phrase)) errors.push(`${where(id)}: 禁止表現「${phrase}」が含まれています`);
    }
  }

  // ---- サウンドノベル演出：知らない背景・立ち絵・表情・BGM を使っていないか ----
  const checkStaging = (o: object, at: string) => {
    const v = o as Record<string, unknown>;
    const bad = (key: string, list: readonly string[]) =>
      key in v && !list.includes(v[key] as string) && errors.push(`${where(at)}: 不明な ${key}「${String(v[key])}」です`);
    bad('background', BACKGROUND_IDS);
    bad('character', CHARACTER_IDS);
    bad('expression', EXPRESSIONS);
    bad('bgm', BGM_MOODS);
  };
  for (const step of chapter.steps) {
    checkStaging(step, step.id);
    if (step.type === 'dialogue') {
      for (const line of step.lines ?? []) {
        checkStaging(line, step.id);
        // 会話の行には立ち絵が必須。姿の見えない話者（電話の声など）は offscreen: true
        if (!line.character && !line.offscreen) {
          errors.push(`${where(step.id)}: 「${line.speaker}」の行に立ち絵（character）がありません（姿が見えない話者なら offscreen: true）`);
        }
      }
    }
    if (step.type === 'explore') for (const spot of step.spots ?? []) checkStaging(spot, spot.id);
  }

  return { errors, warnings, stats: { dialogueChars, spots, storyQuestions, confirmationQuestions } };
}
