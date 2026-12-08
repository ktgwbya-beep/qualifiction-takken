export type Phase = '導入' | '聞き取り' | '探索・調査' | '解決' | '結末・確認';

export interface Evidence {
  id: string;
  label: string;
  summary: string;
}

export interface DialogueStep {
  type: 'dialogue';
  id: string;
  phase: Phase;
  lines: { speaker: string; text: string }[];
}

export interface ChoiceStep {
  type: 'choice';
  id: string;
  phase: Phase;
  prompt: string;
  options: { text: string; correct: boolean; feedback: string }[];
  evidence?: Evidence;
}

export interface ExploreStep {
  type: 'explore';
  id: string;
  phase: Phase;
  prompt: string;
  spots: {
    id: string;
    label: string;
    required: boolean;
    text: string;
    evidence?: Evidence;
  }[];
}

export interface QuestionStep {
  type: 'question';
  id: string;
  phase: Phase;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  confirmation?: boolean;
}

export type Step = DialogueStep | ChoiceStep | ExploreStep | QuestionStep;

export interface Chapter {
  id: string;
  number: number;
  title: string;
  subject: string;
  topic: string;
  reviewed: boolean;
  draftNotice: string;
  sourceMemo: string;
  steps: Step[];
}

export interface ChapterSummary {
  id: string;
  number: number;
  title: string;
  subject: string;
  topic: string;
  playable: boolean;
}

export interface SaveData {
  chapterId: string;
  stepIndex: number;
  evidenceIds: string[];
  correctCount: number;
  answeredCount: number;
  confirmationCorrect: number;
  confirmationTotal: number;
  cleared: boolean;
  // 回答済みの問題（ステップID → 選んだ選択肢の番号）。二重カウント防止と再読み込み後の表示復元に使う
  answers: Record<string, number>;
  // 調査済みスポットID（章内で一意）
  visitedSpotIds: string[];
}
