// 問題データ（src/data/questions/）の検証。errors はルール違反、warnings は人が判断するもの。
import { FORBIDDEN_PHRASES } from './validateChapter';
import type { Question, SubjectCode, Topic } from './types';

export const QUALIFICATION_PREFIX = 'takken';
export const SUBJECTS: SubjectCode[] = ['kenri', 'gyoho', 'seigen', 'zei'];
export const CHOICE_COUNT = 4;

export interface QuestionValidationResult {
  errors: string[];
  warnings: string[];
}

const isBlank = (v: unknown) => typeof v !== 'string' || v.trim() === '';

export function validateTopics(topics: Topic[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const t of topics) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.code ?? '')) errors.push(`論点コード「${t.code}」の形が不正です（半角英小文字・数字・ハイフン）`);
    if (seen.has(t.code)) errors.push(`論点コード「${t.code}」が重複しています`);
    seen.add(t.code);
    if (!SUBJECTS.includes(t.subject)) errors.push(`論点「${t.code}」の科目「${t.subject}」が不明です`);
    if (isBlank(t.name)) errors.push(`論点「${t.code}」の名前が空です`);
  }
  return errors;
}

// usedIds：シナリオから参照されている問題ID（computeStoryRefs の結果）。どこからも使われない問題を警告する
export function validateQuestionBank(
  questions: Question[],
  topics: Topic[],
  usedIds?: Set<string>,
): QuestionValidationResult {
  const errors: string[] = [...validateTopics(topics)];
  const warnings: string[] = [];
  const topicMap = new Map(topics.map((t) => [t.code, t]));
  const seen = new Set<string>();
  const missingChoiceExplanations: string[] = [];
  const numericWithoutYear: string[] = [];

  for (const q of questions) {
    const at = q.id ?? '(IDなし)';

    // ID：資格-科目-論点-連番、全体で一意
    if (seen.has(q.id)) errors.push(`${at}: 問題IDが重複しています`);
    // 画面に出る文（問題文・選択肢・解説）には「監修前ドラフト」を書かない。監修前の注意は画面の共通の注記で出す
    if (JSON.stringify([q.stem, q.choices, q.explanation]).includes('監修前ドラフト')) {
      errors.push(`${at}: 画面に出る文に「監修前ドラフト」が書かれています（共通の注記にまとめる）`);
    }
    seen.add(q.id);
    const m = /^([a-z]+)-([a-z]+)-([a-z0-9-]+)-(\d{3})$/.exec(q.id ?? '');
    if (!m) errors.push(`${at}: 問題IDの形が「${QUALIFICATION_PREFIX}-科目-論点-3桁連番」になっていません`);
    else {
      if (m[1] !== QUALIFICATION_PREFIX) errors.push(`${at}: 問題IDの資格部分が ${QUALIFICATION_PREFIX} ではありません`);
      if (m[2] !== q.subject) errors.push(`${at}: 問題IDの科目部分と subject が違います`);
      if (!topicMap.has(m[3])) errors.push(`${at}: 問題IDの論点部分「${m[3]}」が topics.json にありません`);
      else if (!q.topics?.includes(m[3])) errors.push(`${at}: 問題IDの論点「${m[3]}」が topics に含まれていません`);
    }

    // 科目・論点
    if (!SUBJECTS.includes(q.subject)) errors.push(`${at}: 科目「${q.subject}」が不明です`);
    if (!q.topics?.length) errors.push(`${at}: topics が空です`);
    for (const code of q.topics ?? []) {
      const t = topicMap.get(code);
      if (!t) errors.push(`${at}: 論点「${code}」が topics.json にありません`);
      else if (t.subject !== q.subject) errors.push(`${at}: 論点「${code}」の科目（${t.subject}）と問題の科目（${q.subject}）が違います`);
    }

    // 問題の整合
    if (isBlank(q.stem)) errors.push(`${at}: stem（問題文）が空です`);
    if (q.choices?.length !== CHOICE_COUNT) errors.push(`${at}: ${CHOICE_COUNT}択ではありません（${q.choices?.length ?? 0}択）`);
    if ((q.choices ?? []).some(isBlank)) errors.push(`${at}: 空の選択肢があります`);
    if (new Set(q.choices ?? []).size !== (q.choices?.length ?? 0)) errors.push(`${at}: 同じ選択肢が重複しています`);
    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex >= (q.choices?.length ?? 0)) {
      errors.push(`${at}: answerIndex が選択肢の範囲外です`);
    }
    if (isBlank(q.explanation?.summary)) errors.push(`${at}: 解説（explanation.summary）が空です`);
    const ce = q.explanation?.choices;
    if (!Array.isArray(ce) || ce.length !== (q.choices?.length ?? 0)) {
      errors.push(`${at}: explanation.choices の数が選択肢の数と合いません`);
    } else if (ce.some(isBlank)) {
      missingChoiceExplanations.push(q.id);
    }

    // 難易度・出典・監修
    if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 5) errors.push(`${at}: difficulty は 1〜5 の整数にしてください`);
    if (isBlank(q.source?.memo)) errors.push(`${at}: 出典メモ（source.memo）が空です`);
    if (!Array.isArray(q.source?.lawRefs)) errors.push(`${at}: source.lawRefs がありません`);
    if (q.source?.targetYear !== null && !Number.isInteger(q.source?.targetYear)) {
      errors.push(`${at}: source.targetYear は年（整数）か null にしてください`);
    }
    if (typeof q.source?.numeric !== 'boolean') errors.push(`${at}: source.numeric がありません`);
    if (q.source?.numeric && q.source.targetYear === null) numericWithoutYear.push(q.id);
    if (typeof q.review?.reviewed !== 'boolean') errors.push(`${at}: review.reviewed（監修フラグ）がありません`);
    if (q.review?.reviewed && isBlank(q.review.reviewedAt)) errors.push(`${at}: 監修済みなのに reviewedAt がありません`);

    // 禁止表現
    const text = [q.stem, ...(q.choices ?? []), q.explanation?.summary, ...(ce ?? [])].join(' ');
    for (const phrase of FORBIDDEN_PHRASES) {
      if (text.includes(phrase)) errors.push(`${at}: 禁止表現「${phrase}」が含まれています`);
    }

    if (usedIds && !usedIds.has(q.id)) warnings.push(`${at}: どの章からも使われていません`);
  }

  if (missingChoiceExplanations.length > 0) {
    warnings.push(`選択肢ごとの説明が未記入の問題 ${missingChoiceExplanations.length}問：${missingChoiceExplanations.join(', ')}`);
  }
  if (numericWithoutYear.length > 0) {
    warnings.push(`数値・期限を含むのに対象年度が未確定の問題：${numericWithoutYear.join(', ')}`);
  }
  return { errors, warnings };
}
