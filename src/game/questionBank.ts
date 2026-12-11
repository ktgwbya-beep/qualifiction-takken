// 物語の場面（QuestionStep）から表示用の問題を組み立てる純粋関数。
// JSON の読み込みは questionData.ts に分けている（E2E からもこのファイルを使えるようにするため）。
import type { Chapter, Question, QuestionStep } from './types';

export type QuestionBank = Map<string, Question>;

export function createBank(list: Question[]): QuestionBank {
  return new Map(list.map((q) => [q.id, q]));
}

export interface ResolvedQuestion {
  questionId: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  // 選択肢ごとの「なぜ正しいか／なぜ違うか」（choices と同じ並び）
  choiceExplanations: string[];
  // 監修済みか（false のあいだ、解説の下に共通の注意書きを出す）
  reviewed: boolean;
  // 「詳しく調べる」に使う出典と論点コード
  lawRefs: string[];
  topics: string[];
}

// 場面の問いかけ（prompt）があればそれを、なければ通常形式の stem を出す
export function resolveQuestion(step: QuestionStep, b: QuestionBank): ResolvedQuestion {
  const q = b.get(step.questionId);
  if (!q) throw new Error(`問題データに ${step.questionId} がありません（${step.id}）`);
  return {
    questionId: q.id,
    prompt: step.prompt ?? q.stem,
    choices: q.choices,
    answerIndex: q.answerIndex,
    explanation: q.explanation.summary,
    choiceExplanations: q.explanation.choices,
    reviewed: q.review.reviewed,
    lawRefs: q.source.lawRefs,
    topics: q.topics,
  };
}

// 問題がどの章・場面で使われているか（仕様の story_ref）。データに書かず、シナリオから数える
export function computeStoryRefs(chapters: Chapter[]): Map<string, { chapterId: string; stepId: string }[]> {
  const refs = new Map<string, { chapterId: string; stepId: string }[]>();
  for (const c of chapters) {
    for (const s of c.steps) {
      if (s.type !== 'question') continue;
      const list = refs.get(s.questionId) ?? [];
      list.push({ chapterId: c.id, stepId: s.id });
      refs.set(s.questionId, list);
    }
  }
  return refs;
}
