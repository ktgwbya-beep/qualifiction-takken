# 『クオリフィクション 宅建編 ― まちの⬜︎事件簿』プレイレビュー & イラスト制作レポート

第1章「初めての契約書」をモバイル第一優先幅（**390×844px**）でタイトル画面からチャプタークリアまで通しプレイしたレビューと、仮SVGから差し替えた背景・立ち絵イラストの制作報告です。

---

## 1. プレイレビュー（第1章「初めての契約書」）

### 総合評価（P-10 プレイテスト分類）
- **現状の分類**：**「解けるがやや淡白（プロトタイプ最小形）」〜「両立の芽がある」**
- **ひとこと総評**：コンセプト（「試験問題が、事件になる。」「⬜︎を埋めたら、合格していた。」）と5フェーズ構造の骨格が極めて明快です。学習ゲーム特有の「問題集をやらされている感」を、不動産屋の新人×事件ファイルという枠組みで上手く和らげています。一方、現在は最小バーティカルスライスのため、会話の厚み・証拠を使う手触り・誤答選択肢の「ひっかけ度」を強化すると、一気に「続きが気になる」体験へ化けます。

### 特に良かった点
1. **コンセプトとUI記号（`⬜︎` → `▣` → `✓`）の統一感**
   フェーズ進行ピル・探索スポット・章選択・クリア演出まで「⬜︎を埋める」モチーフが一貫しており、直感的に達成感が伝わります。
2. **「実務の切り分け」を体験させる任意スポット設計**
   探索フェーズの「商店街で噂話を聞く（任意）」で久保ふみさんの生活感ある話を聞きつつ「契約判断の証拠にはならない」と返す設計は、法的事実と雑談を分ける感覚が自然に身につく好アイデアです。
3. **場面転換とWebAudio BGM/SEの心地よさ**
   昼の事務所 → 街並み・物件和室・市役所 → 夕方の事務所という時間帯の変化と、4ムードのBGM切替・証拠入手SEがサウンドノベルとしての没入感を支えています。

### 実プレイで見つかった課題（重大度順）

| 優先度 | 領域 | 事象・原因 | 該当箇所 |
|---|---|---|---|
| **高** | 演出・話者表示 | 聞き取り（`choice`）のフィードバックで、ネームプレートが常に `三島 梓（先輩）` 固定。立ち絵は山田夫妻なのに本文が `山田夫妻：〜` や `三島先輩：〜` となり、**立ち絵・ネームプレート・本文プレフィックスが不一致／二重表記**になっている。 | [App.tsx](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/App.tsx#L511-L514) / [chapter01.json](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/data/chapter01.json#L41-L98) |
| **高** | 390px UI干渉 | タイトル画面のパネルや選択肢モーダル（`.overlay`）がキャラクターの顔に正面から重なり、目から下や顎だけがカードの下から覗く状態になる。また、フィードバック時の「次へ／もう一度聞く」ボタン（`.action-row`）がテキストボックス上辺に重なりやすい。 | [styles.css](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/styles.css#L156-L197) |
| **中** | 学習設計・問題品質 | 「引っ越し先の家具の配置」「商店街の評判づくり」など**知識ゼロでも常識で消せる誤答**が多い。企画の品質基準（[question-converter](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/.claude/skills/question-converter/SKILL.md)）に沿い、「昔は契約後に説明してたぞ」等の**実務の思い込み誤答**へ置き換えたい。 | [chapter01.json](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/data/chapter01.json#L80-L89) / [L280-L285](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/data/chapter01.json#L280-L285) |
| **中** | 解決パートの手触り | ①Phase 2は誤答時に再挑戦（`もう一度聞く`）できるが、Phase 4（解決）は誤答してもそのまま次へ進み挙動が割れている。<br>②せっかく集めた `事件ファイル` の証拠を、解決パートで「根拠として提示する」仕組みがまだ連動していない。 | [App.tsx](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/App.tsx#L479-L530) |
| **中** | スコア集計の表示 | クリア画面の「物語内の正解：`5 / 6`」が、直下に別掲されている「確認問題（3問）」も合算した数になっており、プレイヤーから見ると分母の意味が分かりにくい。 | [App.tsx](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/App.tsx#L299-L304) / [L495-L502](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/App.tsx#L495-L502) |
| **低** | 細部のUI磨き込み | ・章選択で`（準備中）`が途中改行される／「タイトルへ戻る」が15章分の最下部までスクロールしないと見えない。<br>・事件ファイルで `•` と `▣` が二重表示される。<br>・会話・解説文中の `（監修前ドラフト）` が没入感を少し削ぐ（共通フッター表記への集約推奨）。 | [App.tsx](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/App.tsx#L251-L272) / [styles.css](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/styles.css#L178-L202) |

### 次に直すべき優先アクション3選
1. **「常識で解ける選択肢」を「人の思い込み誤答」へ刷新＋証拠提示の導入**
   大林社長の「重要事項説明は契約書を渡す時でいいだろ」のような自然な誤解を誤答にし、集めた証拠（登記簿・修繕記録・35条チェック表）を根拠として選ぶ演出を入れると、学習効果とゲーム性が一気に両立します。
2. **話者表示の統一と390pxレイアウトの整理**
   `choice` の各選択肢に `feedbackSpeaker` / `feedbackCharacter` を持たせて立ち絵・ネームプレートを一致させ、オーバーレイ表示中は背景キャラを軽く暗転または上部へ寄せることで、視認性を劇的に改善できます。また「物語内（解決3問）」と「確認問題（3問）」のスコアを分離します。
3. **導入・探索のストーリー密度とミニ書類演出の強化**
   会話が現状全5行と最小限のため、山田夫妻の「長年住んだ家を手放す寂しさと誠実さ」が伝わる掛け合いや、探索スポットでの簡易「登記簿（乙区）カード」表示を加えると、第2章へ進みたくなる人情劇のフックが強まります。

---

## 2. 制作したイラスト素材と差し替え結果

仮SVG（単純な楕円・矩形パーツ）を刷新し、`public/images/` 配下に**背景5点・キャラクター立ち絵20点（5名×4表情）**を制作・組み込みました。

### キービジュアル背景（AI水彩イラスト：`town.jpg`）
ひかり町の商店街と「あおぞら不動産」外観。アニメ水彩調の温かい光と空気感を本作のアート基準として制作しました（`756×1344`、9:16縦画面設計）。

![ひかり町商店街・あおぞら不動産外観（town.jpg）](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4dab0d5c-9fab-4243-a3e0-6987e436fb73/bg_town_1796813902370.jpg)

> [!NOTE]
> 画像生成モデルのクォータ上限（約95時間のクールダウン）に `town.jpg` 生成直後で到達したため、残りの背景4シーン（`office` / `office-evening` / `room` / `cityhall`）とキャラクター立ち絵20点は、`town.jpg` のカラーパレット・温かい主線・柔らかい光のトーンに合わせて描き起こした高精細オリジナルSVGとして制作・実装しました。
> 今後、Hugging Face MCP や画像生成APIで残りも水彩ラスタ化する際にそのまま使える統一プロンプト集を [docs/image-prompts.md](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/docs/image-prompts.md) にまとめています。

### キャラクター全5名×4表情（全20点）＆ 背景全5シーン 一覧

![キャラクター全20点・背景全5シーン一覧](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4dab0d5c-9fab-4243-a3e0-6987e436fb73/illustration_showcase.png)

### キャラクターデザインのこだわり
- **主人公（`hero`）**：誠実な新人らしさをネイビーのスーツとアンバーの斜めストライプネクタイで表現。爽やかな短髪レイヤー。
- **三島 梓（`azusa`）**：知性と温かみのある先輩宅建士。ティール系テーラードジャケットにクリーム色ブラウス、襟元の**宅建士イメージの金色バッジ**と繊細なネックレスを配置。
- **山田夫妻（`yamada`）**：上品で誠実な高齢の売主。銀髪のお団子にべっ甲風かんざし、レンズにさりげない光沢を入れた丸眼鏡、パールボタンのくすみパープルカーディガン。
- **久保ふみ（`fumi`）**：商店街の元気な大家さん。旧素材で額に帯が出ていた不具合を解消し、深緑のバンダナ（横結び）とメモ帳・ペンを挿したエプロンで人情味を演出。
- **大林社長（`president`）**：頼りがいのあるベテラン社長。整えた口ひげ、ツイード調ブラウンジャケット、エンジのネクタイとポケットチーフ。
- **表情差分の改善**：旧素材で「怒り顔」に見えやすかった `troubled`（困り顔）を、**八の字眉＋控えめな汗マーク**に刷新し、誤答時でも威圧感が出ない優しいトーンに統一しました。

### ゲーム組み込み・検証結果
- **配置先**：
  - `public/images/backgrounds/`（`town.jpg`, `office.svg`, `office-evening.svg`, `room.svg`, `cityhall.svg`）
  - `public/images/characters/`（`{hero,azusa,yamada,fumi,president}_{normal,smile,troubled,surprised}.svg` 全20ファイル）
- **更新ファイル**：[Background.tsx](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/components/Background.tsx)、[Character.tsx](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/components/Character.tsx)、[styles.css](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/src/styles.css)、[docs/image-prompts.md](file:///home/antigravity/ktgwbya-beep/qualifiction-takken/docs/image-prompts.md)
- **検証**：`npm test`（5件すべて通過）、`npm run typecheck`、`npm run build`、および 390×844px 実画面での全シーン描画確認済み（画像欠け・コンソールエラーなし）。
