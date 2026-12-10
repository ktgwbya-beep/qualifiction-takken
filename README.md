# クオリフィクション 宅建編 ― まちの⬜︎事件簿

> ⬜︎を埋めたら、合格していた。

ストーリー仕立て資格学習ゲーム『クオリフィクション』（QualiFiction）の第1弾・宅建編。
コンセプトは「試験問題が、事件になる。」不動産会社の新人として、町の依頼人の
トラブルを、宅建試験の論点を使って解決していくチャプター制アドベンチャーです。

現在は **第1章〜第15章（最終章）まで全章を通しで遊べるプロトタイプ** の段階です。
田村の立ち絵だけは、まだ仮のSVG描画です（4表情の画像がそろったら差し替え）。黒田の「困り顔」は、画像が届くまで「ふつう」の顔で代わりにしています。
画面はサウンドノベル形式（背景シーン＋キャラクター立ち絵＋BGM/SE）で、
素材はすべてオリジナル生成（SVG描画＋WebAudio合成、外部画像・音源なし）です。
シナリオは監修前ドラフトであり、条文・数値・期限の最終確定は監修者確認を経ます。

## 起動方法

```bash
npm install
npm run dev      # 開発サーバ（表示されたURLを開く。スマホ390px幅を第一優先）
npm test         # データ検証テスト（Vitest）
npm run e2e      # 画面テスト（Playwright・390px幅。撮影結果は e2e-results/screens/）
npm run build    # 型確認 + 本番ビルド
npm run preview  # ビルド結果の確認
```

初めて画面テストを動かすPCでは、先に `npx playwright install chromium` でブラウザを入れてください。

## 試遊用プレビュー（非公開）

スマホなどからいつでも遊べるように、最新版を claude.ai の非公開ページ（アーティファクト）に置いている。
見られるのは持ち主だけ。共有設定は変えない（公開・配信はハードストップ）。

- ページ: https://claude.ai/artifact/GCzCQqBPqARnrQx4bHmtm5（slug: 7b258296-c04e-445f-a035-3ac0b4ae2088）
- 作り方: `npm run preview:build` → `preview-dist/` を同じ slug に publish し直す
  （JS と CSS は index.html に埋め込み、画像は images/ に添える）
- プレビューの枠ではブラウザの confirm が使えないため、確認は画面内のダイアログで出す
- セーブ（localStorage）はプレビューを開いたブラウザにだけ残る

## 構成

```
qualifiction-takken/
  CLAUDE.md            # Claude Code 常時ルール
  docs/
    title.md           # 決定タイトル表記一覧（正）
    spec-summary.md    # 企画書・仕様書の要約
    prompts.md         # Claude Code 用プロンプト集 P-00〜P-12
    playtest/          # プレイテストの記録（TEMPLATE.md をコピーして使う）
    roadmap.md         # Phase 0〜4・チェックリスト・未決定事項・ハードストップ
    image-generation.md # 画像生成の手順（無料経路優先）
    review-ch01.md / review-ch02.md # 章ごとの監修確認リスト
    factcheck/         # 章ごとのファクトチェック（e-Gov の現行条文との照合記録。ch01〜ch15）
  src/
    config.ts          # APP_TITLE 等の定数（タイトルはここに集約）
    App.tsx            # 画面・進行ロジック（サウンドノベル形式）
    components/        # Background / Character / TextBox / Stage（演出）、QuestionView / OrderView / PresentView（出題）、ReviewSession（後日談・特訓）、WeaknessReport（弱点レポート）
    audio/sound.ts     # WebAudio生成BGM/SEエンジン
    game/types.ts      # シナリオデータの型（演出フィールド含む）
    game/engine.ts     # 進行・採点・ヒントなどの純粋関数
    game/chapterData.ts # 章データの読み込み・章ごとの保存キー・次の章
    game/staging.ts    # 演出の定数と、場面の背景・BGM・立ち絵の決め方
    game/validate*.ts  # 章データ・問題データの検証
    learning/review.ts # 復習（間隔反復）の計算。習熟度・次に出す日・今日出す問題
    learning/weakness.ts # 弱点レポートの計算（科目別・論点別の正答率、習得まであと何問）
    learning/storage.ts # 復習記録の保存（章の保存とは別のキー）
    data/
      chapters.json    # 全14章＋最終章マップ
      forbidden-phrases.json # 効果を保証する表現の一覧（検証とフックで共有）
      chapter01.json   # 第1章シナリオ（台詞・聞き取り・証拠・どの問題をどの場面で出すか）
      chapter02.json   # 第2章「消えた手付金」（クーリング・オフ・手付）
      chapter03〜15.json # 第3章〜第15章（最終章）。章ごとの論点は chapters.json を参照
      review.json      # 後日談（復習）の短い会話（論点ごと）
      questions/takken/
        subjects.json  # 科目の一覧（科目コード・名前）
        topics.json    # 論点の一覧（論点コード・科目・名前）
        gyoho.json     # 宅建業法の問題（問題文・4択・正解・解説・出典・監修フラグ・対象年度）
        kenri.json / seigen.json / zei.json # 権利関係・法令上の制限・税その他の問題（置けば自動で読み込む）
  .claude/settings.json # フックの設定（書き込み前後の自動チェック）
  .claude/hooks/       # guard-write.mjs（外部・秘密・禁止表現を止める）／check-data.mjs（データ検証）
  .claude/skills/      # question-converter / scenario-writer / chapter-validator / image-generation / playtest-reviewer
```

設計の3原則：①シナリオはコードに書かず JSON に置く ②タイトル・資格名は定数に集約
③学習ロジックは物語から独立させる。

## 進め方

1. Claude Code でこのフォルダを開き、`docs/prompts.md` の P-00 から順に使う。
2. 大きな変更は Plan → Implement → Test → Commit の順で、小さく回す。
3. 章を追加する時は P-04（論点→事件変換）→ P-05（シナリオ）→ P-06（実装）を省略しない。
4. 公開・課金・データ削除・フォルダ外変更・法令内容の最終確定はハードストップ
   （`docs/roadmap.md` 参照）。必ず人間の確認を取る。

## Git / GitHub への push（接続後）

このリポジトリはローカルで `git init` 済みです。GitHub に上げる時は：

```bash
# 初回のみ（自分の名前・メールに置き換える）
git config user.name "Your Name"
git config user.email "you@example.com"

# GitHub で空のリポジトリ qualifiction-takken を作った後
git remote add origin https://github.com/<username>/qualifiction-takken.git
git branch -M main
git push -u origin main
```

## 資料

- 企画書・仕様書 v1.0（32p）と決定タイトル＋Claude Code開発パック（24p）は
  Google ドライブ「クオリフィクション」フォルダに保管。要約は `docs/spec-summary.md`。
