# 監修のお願い（確認リスト）

> **2026-12-11 に制作者（開発者本人）が監修し、全210問・全15章・後日談・模試の設定を `reviewed: true` にした。**
> 下のリストは監修の前に開発AIが作った確認リスト（記録として残す）。法改正があったときの見直しにも使う。

## お願いしたいこと

1. 下の「優先A」から順に、問題文・正解・選択肢ごとの解説が法令と合っているかを見る
2. 合っていれば、問題データの `review` を次のように変える（開発側で代わりに入力してもよい）
   - `reviewed: true` / `reviewedAt: 確認した日` / `note: 確認した人の役割（例：監修者A）`
3. 直すところがあれば、問題IDと直し方をメモで返す

## 先に見てほしい点（法改正・原文未照合）

| 章 | 内容 | 記録 |
|---|---|---|
| 12 | 不動産取得税の免税点が2026年4月1日に改正（土地16万円・建築66万円・その他34万円）。特例の期限 | docs/factcheck/ch12.md |
| 13 | 報酬告示の原文と未照合。速算式（3%＋6万円）と低廉な空家等の特例 | docs/factcheck/ch13.md |
| 14 | 区分所有法の2026年4月1日施行の改正（出席者基準の決議、建替えの4/5と、耐震不足などの場合の3/4） | docs/factcheck/ch14.md |
| 3〜8 | 判例による整理（時効と登記、二重譲渡など）の言い回し | docs/factcheck/ch03.md〜ch08.md |

## AIによる事前チェック（2026-12-11）

全210問の形の確認、条文照合、法改正などのウェブ確認を行った記録：[factcheck/web-check-2026-12.md](factcheck/web-check-2026-12.md)

## 追加した120問（問題追加1〜4回目）

章の中では使わず、問題モード・科目別テスト・模試で出る問題です。1問ずつの照合記録と「特に見てほしい点」は次のファイルにあります。

- [1回目（30問）](factcheck/questions-round1.md)：法令上の制限・税その他・宅建業法
- [2回目（30問）](factcheck/questions-round2.md)：権利関係・宅建業法
- [3回目（30問）](factcheck/questions-round3.md)：法令上の制限・税その他・宅建業法（法令外の5問は e-Gov で照合できない）
- [4回目（30問）](factcheck/questions-round4.md)：権利関係・各科目の補強

## 確認リスト（最初の90問。優先A 44問 → 優先B）

優先A＝第12〜14章で使う問題、または数値・期限を含む問題。

| 優先 | 問題ID | 使う章 | ファイル | 根拠の条文など | 数値 | メモ | 確認 |
|---|---|---|---|---|---|---|---|
| A | takken-gyoho-cooling-off-002 | 2 | gyoho.json | 宅建業法37条の2第1項1号（e-Gov照合済み）・同法施行規則16条の6（e-Gov照合済み） | 数値あり | 第2章用に新規作成（監修前ドラフト）。条文・数値・期限は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-tetsuke-002 | 2 | gyoho.json | 宅建業法39条1項（e-Gov照合済み）・宅建業法41条の2第1項（10分の1の比較。e-Gov照合済み） | 数値あり | 第2章用に新規作成（監修前ドラフト）。条文・数値・期限は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-jiko-001 | 3 | kenri.json | 民法162条1項・2項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-jiko-004 | 3 | kenri.json | 民法162条2項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-shakuya-001 | 4 | kenri.json | 借地借家法26条1項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-shakuya-003 | 4 | kenri.json | 借地借家法27条1項・28条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-shakuya-006 | 4 | kenri.json | 借地借家法29条1項・38条1項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kenchiku-001 | 5 | seigen.json | 建築基準法43条1項・2項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kenchiku-002 | 5 | seigen.json | 建築基準法42条1項・2項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kenchiku-003 | 5 | seigen.json | 建築基準法53条1項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kenchiku-004 | 5 | seigen.json | 建築基準法53条3項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-jimusho-001 | 8 | gyoho.json | 宅建業法31条の3（e-Gov照合済み）・同法施行規則15条の5の3（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-jimusho-002 | 8 | gyoho.json | 宅建業法31条の3第1項（e-Gov照合済み）・同法施行規則15条の5の2・15条の5の3（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-jimusho-003 | 8 | gyoho.json | 宅建業法50条2項（e-Gov照合済み）・同法施行規則19条3項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-menkyo-002 | 8 | gyoho.json | 宅建業法3条2項・3項（e-Gov照合済み）・同法施行規則3条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-tanpo-001 | 9 | gyoho.json | 宅建業法40条（e-Gov照合済み）・民法566条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-futekigo-002 | 9 | kenri.json | 民法566条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kokudo-001 | 10 | seigen.json | 国土利用計画法23条、同法施行令17条・6条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kokudo-002 | 10 | seigen.json | 国土利用計画法23条2項1号・47条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-neteito-001 | 11 | kenri.json | 民法398条の19（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-teito-003 | 11 | kenri.json | 民法373条・375条・398条の3（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-teito-004 | 11 | kenri.json | 民法395条・387条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-kouji-001 | 12 | zei.json | 地価公示法1条の2・2条・6条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-shutoku-001 | 12 | zei.json | 地方税法73条の2・73条の17（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-shutoku-002 | 12 | zei.json | 地方税法73条の13・73条の15・73条の21、附則11条の2・11条の5（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-shutoku-003 | 12 | zei.json | 地方税法73条の7・73条の15の2（e-Gov照合済み、2026年4月1日施行の改正を反映） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-toumen-001 | 12 | zei.json | 登録免許税法9条・10条・別表第一、租税特別措置法72条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-toumen-002 | 12 | zei.json | 租税特別措置法72条・72条の2・73条、同法施行令42条3項（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-houshu-001 | 13 | gyoho.json | 宅建業法46条（e-Gov照合済み）・報酬告示（昭和45年建設省告示第1552号、令和6年改正。原文未照合） | 数値あり | 宅建業法46条は 2026-12 に e-Gov で照合済み。報酬の具体的な額は国土交通省告示によるもので、告示の原文とは未照合（docs/factcheck/ch13.md）。監修確認待ち。 | ☐ |
| A | takken-gyoho-houshu-002 | 13 | gyoho.json | 宅建業法46条・47条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-houshu-003 | 13 | gyoho.json | 宅建業法46条（e-Gov照合済み）・報酬告示（令和6年国土交通省告示第949号による改正、令和6年7月1日施行。原文未照合、公的資料の検索で確認） | 数値あり | 宅建業法46条は 2026-12 に e-Gov で照合済み。報酬の具体的な額は国土交通省告示によるもので、告示の原文とは未照合（docs/factcheck/ch13.md）。監修確認待ち。 | ☐ |
| A | takken-gyoho-kokoku-001 | 13 | gyoho.json | 宅建業法32条・81条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-kokoku-002 | 13 | gyoho.json | 宅建業法33条・36条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-kokoku-003 | 13 | gyoho.json | 宅建業法34条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-kubun-001 | 14 | kenri.json | 区分所有法62条（e-Gov照合済み、2026年4月1日施行の改正を反映） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-kubun-002 | 14 | kenri.json | 区分所有法35条・62条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-kubun-003 | 14 | kenri.json | 区分所有法39条（e-Gov照合済み、2026年4月1日施行の改正を反映） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-kubun-004 | 14 | kenri.json | 区分所有法17条（e-Gov照合済み、2026年4月1日施行の改正を反映） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-kubun-005 | 14 | kenri.json | 区分所有法31条（e-Gov照合済み、2026年4月1日施行の改正を反映） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-kenri-kyoyu-001 | 14 | kenri.json | 民法251条・252条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-cooling-off-005 | 15 | gyoho.json | 宅建業法37条の2、同法施行規則16条の5・16条の6（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-gyoho-tetsuke-003 | 15 | gyoho.json | 宅建業法39条・41条、同法施行令3条の5（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-seigen-kokudo-003 | 15 | seigen.json | 国土利用計画法23条（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| A | takken-zei-toumen-003 | 15 | zei.json | 登録免許税法別表第一（e-Gov照合済み） | 数値あり | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-juyo-jiko-001 | 1 | gyoho.json | 宅建業法35条1項（e-Gov照合済み） |  | stem を通常形式に書き直した（D-2）。物語では prompt を使う。監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-juyo-jiko-002 | 1 | gyoho.json | 宅建業法35条1項（e-Gov照合済み） |  | stem を通常形式に書き直した（D-2）。物語では prompt を使う。監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-juyo-jiko-003 | 1 | gyoho.json | 宅建業法35条1項・8項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-juyo-jiko-004 | 1 | gyoho.json | 宅建業法35条1項1号（e-Gov照合済み） |  | D-2 で作り直した（旧版は常識だけで解けたため）。誤答は物語の社長の思い込みと対応。監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-keiyaku-shomen-001 | 1 | gyoho.json | 宅建業法35条1項（e-Gov照合済み）・宅建業法37条1項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-keiyaku-shomen-002 | 1 | gyoho.json | 宅建業法37条1項（e-Gov照合済み） |  | D-2 で作り直した（旧版は誤答が知識なしで外せたため）。「遅滞なく」の表現と、交付を省略できない点は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-cooling-off-001 | 2 | gyoho.json | 宅建業法37条の2第1項（e-Gov照合済み）・同法施行規則16条の5（e-Gov照合済み） |  | 第2章用に新規作成（監修前ドラフト）。条文・数値・期限は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-cooling-off-003 | 2 | gyoho.json | 宅建業法37条の2第1項・2項・3項（e-Gov照合済み） |  | 第2章用に新規作成（監修前ドラフト）。条文・数値・期限は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-cooling-off-004 | 2 | gyoho.json | 宅建業法37条の2第1項2号・4項（e-Gov照合済み） |  | 第2章用に新規作成（監修前ドラフト）。条文・数値・期限は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-tetsuke-001 | 2 | gyoho.json | 宅建業法39条2項・3項（e-Gov照合済み）・民法557条1項（e-Gov照合済み） |  | 第2章用に新規作成（監修前ドラフト）。条文・数値・期限は監修確認待ち。 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-jiko-002 | 3 | kenri.json | 民法187条1項・2項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-jiko-003 | 3 | kenri.json | 民法177条（e-Gov照合済み）・時効完成後の第三者に関する判例（監修確認待ち） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-jiko-005 | 3 | kenri.json | 民法144条・145条・146条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-jiko-006 | 3 | kenri.json | 民法186条・188条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-shakuya-002 | 4 | kenri.json | 借地借家法26条1項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-shakuya-004 | 4 | kenri.json | 借地借家法38条1項・2項・3項・5項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-shakuya-005 | 4 | kenri.json | 借地借家法31条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-seigen-toshi-001 | 5 | seigen.json | 都市計画法7条1項・2項・3項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-seigen-toshi-002 | 5 | seigen.json | 都市計画法9条（e-Gov照合済み）・建築基準法48条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-dairi-001 | 6 | kenri.json | 民法113条・116条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-dairi-002 | 6 | kenri.json | 民法114条・115条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-ishi-001 | 6 | kenri.json | 民法96条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-ishi-002 | 6 | kenri.json | 民法96条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-koui-001 | 6 | kenri.json | 民法4条・5条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-koui-002 | 6 | kenri.json | 民法5条・21条・120条・121条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-taiko-001 | 7 | kenri.json | 民法177条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-taiko-002 | 7 | kenri.json | 民法177条（e-Gov照合済み）・単純悪意者・背信的悪意者に関する判例（監修確認待ち） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-taiko-003 | 7 | kenri.json | 民法177条・605条の2第3項（e-Gov照合済み）・177条の第三者の範囲に関する判例（監修確認待ち） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-taiko-004 | 7 | kenri.json | 民法96条3項・177条（e-Gov照合済み）・取消し後の第三者に関する判例（監修確認待ち） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-taiko-005 | 7 | kenri.json | 不動産登記法105条・106条・107条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-taiko-006 | 7 | kenri.json | 借地借家法10条1項・31条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-jimusho-004 | 8 | gyoho.json | 宅建業法48条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-menkyo-001 | 8 | gyoho.json | 宅建業法3条1項・7条1項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-futekigo-001 | 9 | kenri.json | 民法562条・563条・564条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-futekigo-003 | 9 | kenri.json | 民法572条（e-Gov照合済み）・宅建業法40条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-futekigo-004 | 9 | kenri.json | 民法563条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-futekigo-005 | 9 | kenri.json | 民法562条2項・563条3項（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-seigen-nochi-001 | 10 | seigen.json | 農地法3条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-seigen-nochi-002 | 10 | seigen.json | 農地法5条・51条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-seigen-nochi-003 | 10 | seigen.json | 農地法4条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-seigen-nochi-004 | 10 | seigen.json | 農地法3条・3条の3（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-neteito-002 | 11 | kenri.json | 民法398条の3・398条の7（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-teito-001 | 11 | kenri.json | 民法369条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-teito-002 | 11 | kenri.json | 民法378条・379条・380条・383条・384条・386条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-gyoho-juyo-jiko-005 | 15 | gyoho.json | 宅建業法35条1項6号、同法施行規則16条の2（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
| B | takken-kenri-kubun-006 | 15 | kenri.json | 区分所有法14条・22条（e-Gov照合済み） |  | 2026-12 に e-Gov の現行条文と照合済み（docs/factcheck/）。最終確定は監修者。 | ☐ |
