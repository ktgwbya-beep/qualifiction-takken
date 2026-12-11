export type Phase = '導入' | '聞き取り' | '探索・調査' | '解決' | '結末・確認';

// ---- サウンドノベル演出（学習ロジックとは独立した演出層） ----
/** 背景シーンID（src/components/Background.tsx が描画） */
export type BackgroundId = 'office' | 'office-evening' | 'room' | 'town' | 'cityhall';
/** 立ち絵キャラクターID（src/components/Character.tsx が描画） */
export type CharacterId =
  | 'hero' | 'azusa' | 'yamada' | 'fumi' | 'president' | 'sasaki'
  | 'tamura' | 'sakura' | 'haruto' | 'kuroda' | 'nakai';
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
  // 調査で見つけた書類の中身（任意）。あると、調査の場面と事件ファイルで書類カードとして見せる
  document?: EvidenceDocument;
}

// 書類カードの中身。物語の中の書類（架空）なので、実在の人・会社の名前は書かない
export interface EvidenceDocument {
  title: string;
  rows: { label: string; value: string }[];
  note?: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
  // 立ち絵（会話ステップの行では必須。姿の見えない話者＝電話の声などは offscreen: true にする）
  character?: CharacterId;
  offscreen?: boolean;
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

export interface ExploreStep extends Staging {
  type: 'explore';
  id: string;
  phase: Phase;
  prompt: string;
  spots: ExploreSpot[];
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

// 物語の中で問題を出す場面。問題の中身は問題データ（src/data/questions/）から questionId で引く
export interface QuestionStep extends Staging {
  type: 'question';
  id: string;
  phase: Phase;
  questionId: string;
  // 物語の中での問いかけ。省略時は問題データの stem を表示する
  prompt?: string;
  confirmation?: boolean;
  // 誤答したときの反応（物語内の問題のみ）。キーは問題データ上の誤答の選択肢番号（"1" など）。
  // 依頼人などの反応 → 先輩のひとこと（答えは言わず見直す場所だけ）の順に書く
  wrongFeedback?: Record<string, DialogueLine[]>;
  // 3段階ヒント（物語内の問題のみ）。1：考える方向 / 2：根拠の場所（evidenceId の証拠を目立たせる）/
  // 3：2択化（データ不要。正解とまだ選んでいない誤答1つを残す）
  hints?: StepHints;
}

// 3段階ヒント（共通）。1：考える方向 / 2：根拠の場所（evidenceId の証拠を目立たせる）/ 3：形式ごとの絞り込み
export interface StepHints {
  direction: DialogueLine;
  location: DialogueLine & { evidenceId?: string };
}

// 手順組み立て：手続きカードを正しい順に並べる（物語内の出題）
export interface OrderStep extends Staging {
  type: 'order';
  id: string;
  phase: Phase;
  prompt: string;
  cards: { id: string; text: string }[];
  // 正しい順のカードID
  answer: string[];
  // 誤答時の反応。キーは「最初に間違えた位置に本来入るカードのID」
  wrongFeedback: Record<string, DialogueLine[]>;
  hints: StepHints;
  // 正解後の解説（物語の言葉 → 試験の言葉）
  explanation: string;
}

// 証拠提示：相手の主張に対し、事件ファイルから正しい証拠を選んで突きつける（物語内の出題）
export interface PresentStep extends Staging {
  type: 'present';
  id: string;
  phase: Phase;
  // 相手の主張（崩すべき思い込み）
  claim: DialogueLine;
  prompt: string;
  // 正解の証拠ID（それより前の聞き取り正解か必須スポットで必ず手に入るもの）
  answerEvidenceId: string;
  // 誤答時の反応。default は必須。とくに引っかかりやすい証拠には証拠IDをキーにした専用の反応を書ける
  wrongFeedback: { default: DialogueLine[] } & Record<string, DialogueLine[]>;
  hints: StepHints;
  explanation: string;
}

export type Step = DialogueStep | ChoiceStep | ExploreStep | QuestionStep | OrderStep | PresentStep;

// 章で新しく出会う用語（用語手帳の元データ）
export interface Term {
  id: string;
  word: string;
  meaning: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  subject: string;
  topic: string;
  reviewed: boolean;
  draftNotice: string;
  sourceMemo: string;
  // 新出用語（基準 8〜12語）
  terms?: Term[];
  // 確認問題に目安の時間を出す（最終章の本番形式の練習）。時間をすぎても止めない
  timedConfirmation?: { minutes: number; note: string };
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
  // 問題ごとの回答履歴（ステップID → 選んだ選択肢の番号を古い順に。番号は問題データ上の元の番号）。
  // 成績は1回目で数える。再挑戦の記録は復習キュー（Phase 2）で使う
  attempts: Record<string, number[]>;
  // 問題ごとに使ったヒントの段階（ステップID → 1〜3）。罰はなく、復習の優先度に使う学習データ
  hintsUsed: Record<string, number>;
  // 手順組み立ての回答履歴（ステップID → 並べたカードIDの列を古い順に）
  orderAttempts: Record<string, string[][]>;
  // 証拠提示の回答履歴（ステップID → 突きつけた証拠IDを古い順に）
  presentAttempts: Record<string, string[]>;
  // 調査済みスポットID（章内で一意）
  visitedSpotIds: string[];
}

// ---- 問題データ（学習資産。物語・模試・復習から参照する） ----

export type SubjectCode = 'kenri' | 'gyoho' | 'seigen' | 'zei';

export interface Topic {
  code: string;
  subject: SubjectCode;
  name: string;
}

export interface Question {
  // 資格-科目-論点-連番（例：takken-gyoho-juyo-jiko-001）
  id: string;
  subject: SubjectCode;
  topics: string[];
  // 物語なしで成立する問題文（通常形式）
  stem: string;
  choices: string[];
  answerIndex: number;
  explanation: {
    // 正解の根拠
    summary: string;
    // 選択肢ごとの「なぜ正しいか／なぜ違うか」（choices と同じ数）
    choices: string[];
  };
  // 難易度 1〜5（仮置き 3。実測で補正）
  difficulty: number;
  source: {
    memo: string;
    // 関係する条文の参照先（断定ではない）
    lawRefs: string[];
    // 対象年度。未確定は null
    targetYear: number | null;
    // 数値・期限・税率を含む（法改正時に優先して見直す）
    numeric: boolean;
  };
  review: {
    reviewed: boolean;
    reviewedAt: string | null;
    note: string;
  };
}
