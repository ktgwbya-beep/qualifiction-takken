export type Phase = '導入' | '聞き取り' | '探索・調査' | '解決' | '結末・確認';

/** サウンドノベル演出: 背景シーンID（src/components/Background.tsx が描画） */
export type BackgroundId = 'office' | 'office-evening' | 'room' | 'town' | 'cityhall';

/** サウンドノベル演出: 立ち絵キャラクターID（src/components/Character.tsx が描画） */
export type CharacterId = 'hero' | 'azusa' | 'yamada' | 'fumi' | 'president';

/** 表情差分 */
export type Expression = 'normal' | 'smile' | 'troubled' | 'surprised';

/** BGMムード（src/audio/sound.ts がWebAudioで生成） */
export type BgmMood = 'bright' | 'quiet' | 'tense' | 'warm';

/** 各ステップ共通の演出指定。未指定時はフェーズから既定値を引く */
export interface Staging {
  background?: BackgroundId;
  bgm?: BgmMood;
  /** その場面に立つキャラクター（会話以外で使う） */
  character?: CharacterId;
  expression?: Expression;
}

export interface Evidence {
  id: string;
  label: string;
  summary: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
  character?: CharacterId;
  expression?: Expression;
  background?: BackgroundId;
}

export interface DialogueStep extends Staging {
  type: 'dialogue';
  id: string;
  phase: Phase;
  lines: DialogueLine[];
}

export interface ChoiceStep extends Staging {
  type: 'choice';
  id: string;
  phase: Phase;
  prompt: string;
  options: { text: string; correct: boolean; feedback: string }[];
  evidence?: Evidence;
}

export interface ExploreSpot {
  id: string;
  label: string;
  required: boolean;
  text: string;
  evidence?: Evidence;
  background?: BackgroundId;
  character?: CharacterId;
  expression?: Expression;
}

export interface ExploreStep extends Staging {
  type: 'explore';
  id: string;
  phase: Phase;
  prompt: string;
  spots: ExploreSpot[];
}

export interface QuestionStep extends Staging {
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
}
