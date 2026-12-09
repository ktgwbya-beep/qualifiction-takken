# 本文から外した「監修前ドラフト」表記の一覧（2026-12-09）

台詞・解説の本文に入れていた「（監修前ドラフト）」を外し、画面では次の2か所にまとめた。

- 章の `draftNotice`（タイトル画面・クリア画面）
- 解説の下の共通の注記（`src/config.ts` の `DRAFT_EXPLANATION_NOTE`。問題は `review.reviewed: false`、章は `reviewed: false` のあいだ出る）

外したのは表記だけで、内容は変えていない。「数値は監修確認待ち」などの中身があるかっこ書きは、表記だけを消して残した。
監修の扱いは変わらない（すべて監修前）。以後、本文に書くと検証でエラーになる。

## 外した場所（53か所）

| ファイル | 場所 | 外す前の文（前後） |
|---|---|---|
| chapter01.json | `.steps[9].spots[2].evidence.summary` | 契約の前に説明する項目を並べたチェック表（監修前ドラフト）。 |
| chapter01.json | `.steps[9].spots[2].evidence.document.title` | 35条書面　項目チェック表（監修前ドラフト） |
| chapter01.json | `.steps[9].spots[4].text` | がある。三島先輩「書類にも、説明した人の名前が残るのよ」。（監修前ドラフト） |
| chapter01.json | `.steps[12].explanation` | 断する大事な情報として、重要事項説明で扱う項目の整理に入る（監修前ドラフト）。 |
| chapter01.json | `.steps[19].explanation` | 説明 → 契約 → 37条書面の交付、という流れで整理する（監修前ドラフト）。順番の根拠は、35条書面が契約前の説 |
| chapter02.json | `.steps[12].explanation` | せる。これがクーリング・オフを使える前提になる、という整理（監修前ドラフト）。 |
| chapter02.json | `.steps[21].explanation` | 伝える。業者は受け取った手付金を返す、という流れで整理する（監修前ドラフト）。 |
| chapter03.json | `.steps[12].explanation` | けて使っていたと推定される（民法186条2項）、という整理（監修前ドラフト）。 |
| chapter03.json | `.steps[22].explanation` | 得を原因とする所有権移転の登記をする、という流れで整理する（監修前ドラフト。手続きの細部は監修確認待ち）。 |
| chapter04.json | `.steps[12].explanation` | 条）。今回の契約は、更新のある普通の建物賃貸借、という整理（監修前ドラフト）。 |
| chapter04.json | `.steps[21].explanation` | えは正当事由や立退料も含めて話し合う、という流れで整理する（監修前ドラフト）。 |
| chapter05.json | `.steps[12].explanation` | 条1項）ので、このままでは接道義務を満たさない、という整理（監修前ドラフト。特定行政庁の認定・許可による例外は監修 |
| chapter05.json | `.steps[22].explanation` | う計画を直してから建築確認を申請する、という流れで整理する（監修前ドラフト。手続きの細部は監修確認待ち）。 |
| chapter06.json | `.steps[12].explanation` | 示として取り消すことができる（民法96条1項）、という整理（監修前ドラフト）。 |
| chapter06.json | `.steps[22].explanation` | 定代理人として遺産分割協議をやり直す、という流れで整理する（監修前ドラフト。協議のやり直しの手続きの細部は監修確認 |
| chapter07.json | `.steps[12].explanation` | とづいて登記に必要な書類を受け取れる立場にある、という整理（監修前ドラフト）。 |
| chapter07.json | `.steps[23].explanation` | 移転の登記を申請してから相手に伝える、という流れで整理する（監修前ドラフト。仮登記や処分禁止の仮処分などの手段は監 |
| chapter08.json | `.steps[12].explanation` | ・50条、同施行規則15条の5の2・15条の5の3・19条。監修前ドラフト）。 |
| chapter08.json | `.steps[23].explanation` | たのを確かめてから改めて購入を考える、という流れで整理する（監修前ドラフト）。 |
| chapter09.json | `.steps[12].explanation` | た事実については責任を免れない（民法572条）、という整理（監修前ドラフト）。 |
| chapter09.json | `.steps[23].explanation` | 追完）を求め、修理後に状態を確かめる、という流れで整理する（監修前ドラフト）。 |
| chapter10.json | `.steps[12].explanation` | は都道府県知事等の許可が必要になる（同条1項）、という整理（監修前ドラフト）。 |
| chapter10.json | `.steps[24].explanation` | し、許可が出てから引渡し・転用をする、という流れで整理する（監修前ドラフト）。 |
| chapter11.json | `.steps[12].explanation` | ら、決済の日に借入れを返して抹消することが必要、という整理（監修前ドラフト）。 |
| chapter11.json | `.steps[23].explanation` | と所有権移転の登記を同じ日に申請する、という流れで整理する（監修前ドラフト）。 |
| chapter12.json | `.steps[12].explanation` | 別の税金なので、二重に課されているわけではない、という整理（監修前ドラフト）。 |
| chapter12.json | `.steps[24].explanation` | し、決まった税額を納期限までに納める、という流れで整理する（監修前ドラフト）。 |
| chapter13.json | `.steps[12].explanation` | 業法33条）。申請中であることは理由にならない、という整理（監修前ドラフト）。 |
| chapter13.json | `.steps[23].explanation` | 示と取引態様を明示した広告を出し直す、という流れで整理する（監修前ドラフト）。 |
| chapter14.json | `.steps[12].explanation` | らない（同条8項）。3週間前の通知では足りない、という整理（監修前ドラフト）。 |
| chapter14.json | `.steps[23].explanation` | して議事録に各区分所有者の賛否を残す、という流れで整理する（監修前ドラフト）。 |
| chapter15.json | `.steps[12].explanation` | （39条）でも、保全措置がなければ受け取れない、という整理（監修前ドラフト）。 |
| chapter15.json | `.steps[23].explanation` | よる重要事項の説明をしてから契約する、という流れで整理する（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[0].explanation.summary` | 宅建士が行う業務として位置づけられる、というのが基礎の整理（監修前ドラフト）。だからこそ、説明の段取りを先に整える |
| questions/takken/gyoho.json | `[0].explanation.choices[0]` | 。重要事項の説明は宅地建物取引士が行うものとして整理される（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[1].explanation.summary` | 契約するかどうかを判断できるよう、契約成立前に行うのが基本（監修前ドラフト）。集めた証拠は、この説明のためにあった |
| questions/takken/gyoho.json | `[1].explanation.choices[1]` | きるよう、契約が成立するまでの間に行うものとして整理される（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[2].explanation.summary` | 宅建士が契約成立前に行う、が基本の整理（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[2].explanation.choices[1]` | しい。宅建士が、契約が成立するまでの間に行う、が基本の整理（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[3].explanation.summary` | する大事な材料であり、重要事項の説明の対象として整理される（監修前ドラフト）。返済予定の有無や、乙区かどうかで扱い |
| questions/takken/gyoho.json | `[3].explanation.choices[0]` | 利の種類・内容は、重要事項の説明で扱う項目として整理される（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[4].explanation.summary` | 約成立後に交付する書面」と役割で分けて覚えるのが入門の整理（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[4].explanation.choices[2]` | 明に使い、37条書面は契約成立後に交付する、と役割で分ける（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[5].explanation.summary` | 立したときに、決まった約束の内容を書面で残して交付するもの（監修前ドラフト）。契約前の説明に使う35条書面とは役割 |
| questions/takken/gyoho.json | `[5].explanation.choices[0]` | 。契約が成立したとき、遅滞なく交付する書面として整理される（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[5].explanation.choices[3]` | 買主が要らないと言っても、交付しなくてよいことにはならない（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[6].explanation.summary` | 場所」以外で申込みや契約をした買主を守るしくみ、という整理（監修前ドラフト）。喫茶店はその「以外の場所」にあたる。 |
| questions/takken/gyoho.json | `[6].explanation.choices[1]` | あたらない場所として整理され、クーリング・オフの対象になる（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[7].explanation.summary` | 面で告げられた日から起算して8日を経過するまで、という整理（監修前ドラフト・数値は監修確認待ち）。告げられた日を1 |
| questions/takken/gyoho.json | `[8].explanation.summary` | を速やかに返し、損害賠償や違約金は請求できない、という整理（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[9].explanation.summary` | 全部を支払うと、クーリング・オフはできなくなる、という整理（監修前ドラフト）。買主に不利な特約は効力がないとされる |
| questions/takken/gyoho.json | `[10].explanation.summary` | て、売主は手付の倍額を現実に提供して解除できる、という整理（監修前ドラフト）。 |
| questions/takken/gyoho.json | `[11].explanation.summary` | 代金の額の10分の2を超える手付は受け取れない、という整理（監修前ドラフト・数値は監修確認待ち）。 |
