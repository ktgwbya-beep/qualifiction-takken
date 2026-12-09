# 画像生成の手順（Claude Code 用）

Claude Code 単体では画像を生成できない。外部の画像モデルをつないで使う。
このプロジェクトでは **無料で使える経路を優先** する。

## 経路の選び方

| 用途 | 経路 | 費用 |
| --- | --- | --- |
| 立ち絵・背景イラスト（試作） | Hugging Face MCP（FLUX / Qwen 等の Spaces） | 1日あたり無料枠の範囲内 |
| 立ち絵・背景イラスト（代替） | Cloudflare Workers AI | 1日あたり無料枠の範囲内 |
| 図解・アイコン・文字入り画像 | SVG を書いて PNG/WebP に変換 | 無料 |
| 本格生成（製品化判断時） | Gemini / fal.ai / OpenAI 等の画像API | 従量課金（要・事前承認） |

注意:
- Gemini の画像モデルには無料枠がなく、API の課金有効化が必要。
  Google AI Pro の契約とは別物なので混同しないこと。
- 有料APIを使う場合は、実行前に必ずユーザーの承認を取る（ハードストップ）。
- APIキーはチャットに貼らない。環境変数で渡す。

## 手順1: Hugging Face MCP を追加する（推奨）

```bash
claude mcp add hf-mcp-server -t http "https://huggingface.co/mcp?login"
```

1. 上記コマンドを実行する（zsh では URL を引用符で囲む）。
2. `claude` を起動して Hugging Face の認証を済ませる。
3. https://huggingface.co/settings/mcp で画像生成の Spaces
   （FLUX / Qwen の画像 Spaces など）を追加する。
4. Claude Code で「○○の画像を生成して」と依頼する。

生成された画像はプロジェクト外（`~/.claude/projects/` 配下の
セッション用ディレクトリ）に保存されるため、続けて
「そのファイルを `public/images/` にコピーして」と依頼すること。

### クラウド版 Claude Code（claude.ai/code）で使うとき

- `claude mcp add` は自分のパソコン用。クラウドでは claude.ai の「コネクタ」で Hugging Face をつなぐ。
- ネットワークは環境「qualifiction-takken」で huggingface.co と
  `black-forest-labs-flux-1-schnell.hf.space` を許可している。
- 2026-12-08 時点、コネクタ経由の Space 実行は `gradio=none` の設定で止まっていた。
  そのため `scripts/image-gen/`（FLUX.1-schnell の公開 Space を直接呼ぶ）で生成した。
  手順・指示文・ライセンスは `docs/image-prompts.md`。

## 手順2: Cloudflare Workers AI（代替）

Cloudflare アカウントを用意し、Workers AI の画像モデル
（FLUX 等）を API から呼ぶ。無料枠は1日あたりの割当制。
トークンは環境変数で渡し、リポジトリにコミットしない。

## 手順3: SVG 描画（図解・アイコン用）

図解、アイコン、文字入りの画像は、Claude が SVG を書いて
PNG/WebP に変換する。文字が正確に出て、費用もかからない。
現在の立ち絵・背景の SVG 簡易描画もこの方式。

## このゲームでの使い方

- 生成先: `public/images/characters/`（立ち絵）、
  `public/images/backgrounds/`（背景）
- 立ち絵は背景透過 PNG、表情差分（通常／笑顔／困り顔／驚き）を
  同じキャラ・同じ画風で揃える。生成プロンプトは
  `docs/image-prompts.md` に記録して再現できるようにする。
- 生成したら `python3 scripts/process-images.py <生成フォルダ>` で整える。
  `src/components/Character.tsx` / `Background.tsx` は `src/data/imageAssets.json`
  を見て画像を出す（立ち絵は全員・全表情そろったときだけ。なければ SVG 描画）。
  データ側の `character` / `background` フィールドはそのまま使う。
- 著作権のあるキャラクター・画風の模倣はしない。オリジナルで生成する。
- 商用利用する場合は、使ったモデルのライセンスを事前に確認する。

## 参考

- Claude Code で画像生成する方法（経路の比較）:
  https://blog.laozhang.ai/ja/posts/claude-code-image-generation
