// 弱点レポートの計算。復習の記録（ReviewState）から、科目別・論点別の正答率と
// 「習得まであと何問か」を出す。画面や物語からは独立した純粋関数だけを置く。
import { MASTERED_LEVEL, type ReviewState } from './review';
import type { Question, SubjectCode, Topic } from '../game/types';

export interface Stats {
  questionCount: number; // 対象の問題数
  answeredQuestions: number; // 1回以上答えた問題数
  answers: number; // 記録に残っている答えの回数（問題ごとに最近の分だけ）
  correct: number; // そのうち正解（ヒントを使った正解も含む）
  accuracy: number | null; // correct / answers。まだ答えていなければ null
  mastered: number; // 習得した問題数（習熟度が MASTERED_LEVEL 以上）
  remainingQuestions: number; // 習得まで残っている問題数
  remainingCorrect: number; // 習得までに必要な「ヒントなしの正解」の回数の合計（目安）
}

export interface TopicReport extends Stats {
  code: string;
  name: string;
  subject: SubjectCode;
  questionIds: string[];
}

export interface SubjectReport extends Stats {
  code: SubjectCode;
  name: string;
  topics: TopicReport[];
}

export interface WeaknessReport {
  total: Stats;
  subjects: SubjectReport[];
  // 特訓のおすすめ（答えたことがあり、まだ習得していない論点）。正答率の低い順
  weakTopics: TopicReport[];
}

function statsOf(questionIds: string[], state: ReviewState): Stats {
  let answeredQuestions = 0;
  let answers = 0;
  let correct = 0;
  let mastered = 0;
  let remainingCorrect = 0;
  for (const id of questionIds) {
    const item = state.items[id];
    const level = item?.level ?? 0;
    if (item && item.history.length > 0) {
      answeredQuestions += 1;
      answers += item.history.length;
      correct += item.history.filter((h) => h.correct).length;
    }
    if (level >= MASTERED_LEVEL) mastered += 1;
    else remainingCorrect += MASTERED_LEVEL - level;
  }
  return {
    questionCount: questionIds.length,
    answeredQuestions,
    answers,
    correct,
    accuracy: answers > 0 ? correct / answers : null,
    mastered,
    remainingQuestions: questionIds.length - mastered,
    remainingCorrect,
  };
}

export function buildWeaknessReport(
  state: ReviewState,
  questions: Question[],
  topics: Topic[],
  subjects: { code: SubjectCode; name: string }[],
): WeaknessReport {
  // 1つの問題が複数の論点に入ることがある（論点別では両方に数え、科目・全体では1回だけ数える）
  const topicReports: TopicReport[] = topics.map((t) => {
    const ids = questions.filter((q) => q.topics.includes(t.code)).map((q) => q.id);
    return { code: t.code, name: t.name, subject: t.subject, questionIds: ids, ...statsOf(ids, state) };
  });
  const subjectReports: SubjectReport[] = subjects
    .map((s) => {
      const ids = questions.filter((q) => q.subject === s.code).map((q) => q.id);
      return {
        code: s.code,
        name: s.name,
        topics: topicReports.filter((t) => t.subject === s.code && t.questionCount > 0),
        ...statsOf(ids, state),
      };
    })
    .filter((s) => s.questionCount > 0);
  const weakTopics = topicReports
    .filter((t) => t.accuracy !== null && t.remainingQuestions > 0)
    .sort((a, b) => a.accuracy! - b.accuracy! || b.remainingCorrect - a.remainingCorrect || a.code.localeCompare(b.code));
  return { total: statsOf(questions.map((q) => q.id), state), subjects: subjectReports, weakTopics };
}

// 特訓に出す問題：その論点の問題を、習熟度の低い順（同じなら期限の早い順）に max 問
export function drillQuestions(topic: TopicReport, state: ReviewState, max: number): string[] {
  const levelOf = (id: string) => state.items[id]?.level ?? 0;
  const dueOf = (id: string) => state.items[id]?.dueAt ?? 0;
  return [...topic.questionIds]
    .sort((a, b) => levelOf(a) - levelOf(b) || dueOf(a) - dueOf(b) || a.localeCompare(b))
    .slice(0, max);
}
