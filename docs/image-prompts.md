# 画像生成の記録（立ち絵・背景）

再生成や表情の追加ができるように、使ったモデル・指示文・手順をここに残す。
指示文の正本は `scripts/image-gen/prompts.json`（このファイルの表はその要約）。

## 使ったモデルとライセンス

| 項目 | 内容 |
| --- | --- |
| モデル | FLUX.1-schnell（black-forest-labs） |
| ライセンス | Apache-2.0（商用利用可。Hub のモデル情報で確認：2026-12-08） |
| 実行場所 | Hugging Face の公開 Space `black-forest-labs/FLUX.1-schnell`（ZeroGPU・無料枠） |
| 設定 | 4ステップ、seed 固定（`randomize_seed: false`） |
| 背景透過 | 自前の処理（`scripts/process-images.py`。外側につながった白だけを透明にする） |

商用で出す前に、もう一度モデルのライセンスと Space の利用条件を確かめること（公開はハードストップ）。

## 手順

1. 作業用の空フォルダで `node <リポジトリ>/scripts/image-gen/batch.mjs` を実行する。
   `raw/` に `bg-<id>.webp` と `ch-<id>-<表情>.webp` ができる（すでにあるものは飛ばす）。
2. `python3 scripts/process-images.py <作業フォルダ>/raw` を実行する。
   - 背景 → `public/images/backgrounds/<id>.webp`
   - 立ち絵 → 白背景を透明にし、余白を切って 640×800 にそろえて `public/images/characters/<id>-<表情>.webp`
   - 背景が白くない立ち絵（街などが描き込まれたもの）は透明にできないので使わず、作り直しの対象として表示する
   - `src/data/imageAssets.json`（画面が使ってよい画像の一覧）を書き直す
3. 立ち絵は **6人×4表情の24枚がそろったときだけ** 画像に切り替わる（絵柄を混ぜないため）。
   そろうまでは SVG の簡易描画のまま。背景は1枚ずつ切り替わる。

### 無料枠について
- 匿名で呼ぶと ZeroGPU の回数制限にかかる（「You have exceeded your ZeroGPU runs limit」）。
  時間をおくと回復するので、`batch.mjs` を再実行すれば足りない分だけ作る。
- Hugging Face のトークンで認証すると枠は増えるが、現在は使っていない（ユーザー判断）。
- Claude.ai の Hugging Face 連携（MCP）は `gradio=none` の設定で Space の実行が止められており、
  今回は Space の公開 API を直接呼んだ。

## 共通の指示文

- 立ち絵：`Visual novel character sprite, upper body from the waist up, front view, facing the viewer, centered, clean anime style, soft cel shading, thin clean outlines, plain solid pure white background, no text, no logo`
- 背景：`Visual novel game background illustration, clean anime style background art, soft cel shading, gentle pastel colors, detailed but calm, no people, blank signs without lettering, no text, no letters, no logo`

## 表情（立ち絵の指示文の最後に付ける）

| 表情 | 指示文 |
| --- | --- |
| normal | neutral calm expression, closed mouth |
| smile | warm happy smile |
| troubled | troubled worried expression, eyebrows drawn together, slight frown |
| surprised | surprised expression, wide open eyes, small open mouth |

## 人物（すべてオリジナル。実在の人物・既存作品のキャラクターや画風は指定しない）

| ID | 人物 | seed | 見た目の指示 |
| --- | --- | --- | --- |
| hero | 主人公（新人） | 3101 | 20代前半の男性、短い黒髪、紺のスーツ、白シャツ、からし色のネクタイ |
| azusa | 三島 梓（先輩） | 3201 | 20代後半の女性、肩までの暗い茶色のボブ、ティール色のジャケットにクリーム色のブラウス |
| president | 大林 源造（社長） | 3301 | 60代のがっしりした男性、頭頂がはげて横は白髪、白い口ひげ、茶色のスーツ、えんじ色のネクタイ |
| yamada | 山田さん（依頼人） | 3401 | 60代後半の女性、白髪のおだんご、丸めがね、紫のカーディガン |
| fumi | 久保ふみ（商店街の大家） | 3502 | 70代の女性、緑のスカーフ、赤いカーディガンに白いエプロン（「商店街」という語を入れると背景に街が描かれるため外した） |
| sasaki | 佐々木 健（買主） | 3601 | 30歳前後の男性、短い明るい茶髪、丸めがね、水色のシャツに青いジャケット |

## 背景

| ID | 場面 | seed | 内容 |
| --- | --- | --- | --- |
| office | 事務所（昼） | 4101 | 町の小さな不動産事務所。木の机、物件チラシのボード、観葉植物、大きな窓 |
| office-evening | 事務所（夕方） | 4101 | 同じ事務所を夕日の光で（seed を同じにして部屋の作りを近づける） |
| room | 山田さんの家 | 4301 | 築40年ほどの家の居間。庭に柿の木が見える掃き出し窓 |
| town | 商店街 | 4402 | 小さな店が並ぶ昼の商店街（大きな看板に偽の文字が出たため、看板なし・のれんと日よけの指示で作り直した） |
| cityhall | 市役所・法務局 | 4501 | 役所の窓口と待合。法務局の場面でも使い回す |

## 既知の課題
- 表情を変えると、服のボタンや肩の位置が少し変わる（seed と指示文を固定しても完全には一致しない）。
  気になる場合は、画像編集モデル（例：Qwen-Image-Edit、Apache-2.0）で基準の1枚から表情だけ変える方法に切り替える。
- 背景の看板・掲示物に、意味のない文字のような模様が出ることがある（商店街の看板に小さく残っている）。
- 白い服・エプロンが絵の下の端に接していると、背景の白と一緒に透明になる（ふみのエプロンの下の端）。
  立ち絵の下の端なので目立ちにくいが、気になる場合は背景を薄い灰色などにして作り直す。
- 2026-12-09：24枚そろい、立ち絵を画像に切り替えた。
- **保留中（2026-12-09 試遊の指摘）**：立ち絵の品質がそろっていない。表情ごとに目の描き方が変わる、
  キャラごとに大きさ（頭の大きさ・体の入り方）が違う。直し方の候補：基準の1枚から表情だけ編集する方式に切り替える、
  頭の位置と大きさをそろえる切り抜き処理を足す。他の作業を先に進めるため、今は手を付けない。
