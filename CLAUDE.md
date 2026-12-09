# クオリフィクション 宅建編 - Claude Code 開発ルール

## プロジェクト概要
ストーリー仕立て資格学習ゲーム『クオリフィクション 宅建編 ― まちの⬜︎事件簿』。第1弾は宅建編。
コンセプト: 試験問題が、事件になる。
1章の流れ: 導入 -> 聞き取り -> 探索・調査 -> 解決 -> 結末・確認
正の参照: docs/spec-summary.md（企画書要約）, docs/title.md（決定タイトル表記）,
docs/roadmap.md（進め方・ハードストップ）, docs/image-generation.md（画像生成の手順）

## 技術構成
- TypeScript + React + Vite / テスト: Vitest（+ 画面確認は Playwright を後段で）
- シナリオと問題は src/data/ 配下の JSON。コードに台詞を直書きしない
- タイトル・資格名は src/config.ts の定数を使う。直接文字列を書かない
- 保存は localStorage（プロトタイプ）。サーバやアカウントは作らない

## 作業の進め方
- 大きな変更は先に計画を出し、承認後に実装する（Plan -> Implement -> Test -> Commit）
- 1回の変更は小さく。終わるごとにテストを実行し、結果を報告する
- 章データを変えたら chapter-validator の観点で自己確認する
- フック（.claude/settings.json → .claude/hooks/）が自動で次を行う。止められたら理由を読んで直す
  - 書き込み前：プロジェクト外は確認、秘密情報のファイルは拒否、src/data の効果保証表現は拒否
  - 書き込み後：src/data の JSON を変えたらデータ検証テストを実行し、失敗を返す
- プレイテストのメモは docs/playtest/ に置き、/playtest-reviewer で整理する（P-10）

## 禁止事項
- 過去問の本文をそのまま転載しない。論点を自分の言葉で事件化する
- 条文・数値・期限を根拠なく断定しない。不確かなら出典メモと
  「監修確認待ち」フラグ（reviewed: false）を付ける
- 「合格保証」等の効果を保証する表現を使わない
- プロジェクトフォルダ外への書き込み、秘密情報の記載

## ハードストップ（必ず人間の確認を取る）
公開・配信 / 課金・有料アイテムの作成と価格 / プレイヤーデータの削除 /
プロジェクトフォルダ外の変更 / 法令・試験内容の最終確定

## コマンド
- 開発: npm run dev / テスト: npm test / 型確認: npm run typecheck / ビルド: npm run build
- 画面テスト: npm run e2e（Playwright・390px幅。スクリーンショットは e2e-results/screens/）
- 画面確認: 390px幅を第一優先にする
- 試遊プレビュー: npm run preview:build のあと、README の slug に publish し直す（非公開のまま。共有設定は変えない）
