---
name: image-generation
description: 立ち絵・背景などの画像を生成・差し替えるときに使う。無料経路（Hugging Face MCP / Cloudflare Workers AI / SVG描画）を優先し、有料APIは事前承認なしに使わない。
---

# 画像生成スキル

手順の詳細は `docs/image-generation.md` を先に読むこと。

## ルール

1. **無料経路を優先する。**
   - イラスト（立ち絵・背景）: Hugging Face MCP
     （`claude mcp add hf-mcp-server -t http "https://huggingface.co/mcp?login"`）
     または Cloudflare Workers AI。どちらも1日あたり無料枠の範囲内。
   - 図解・アイコン・文字入り画像: SVG を書いて PNG/WebP に変換。
2. **有料API（Gemini / fal.ai / OpenAI 等）は、実行前に必ず
   ユーザーの承認を取る。** 承認なしに課金が発生する呼び出しをしない。
   Gemini 画像モデルに無料枠はない。Google AI Pro 契約とは別物。
3. APIキーはチャットに貼らせない。環境変数で渡す。
   キーをリポジトリにコミットしない。
4. 著作権のあるキャラクター・作品・画風の模倣はしない。
   オリジナルで生成する。
5. 商用利用の可能性がある場合は、モデルのライセンスを確認して報告する。

## 作業手順

1. 生成する画像の用途・サイズ・保存先を確認する。
   - 立ち絵: `public/images/characters/`、背景透過 PNG、
     表情差分（通常／笑顔／困り顔／驚き）を同じ画風で揃える。
   - 背景: `public/images/backgrounds/`、場面名で保存する。
2. 使ったプロンプトを `docs/image-prompts.md` に記録する
   （なければ作成する）。再生成・差分追加で再現できるようにする。
3. MCP 経由の生成物はプロジェクト外に保存されるため、
   上記保存先へコピーしてから使う。
4. 生成画像へ差し替える場合は `src/components/Character.tsx` /
   `src/components/Background.tsx` を更新し、データ側の
   `character` / `background` フィールドは維持する。
5. `npm run build` と `npm test` を実行し、結果を報告する。
