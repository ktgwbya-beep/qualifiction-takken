---
name: chapter-validator
description: 章JSON（src/data/chapter*.json）を検証する時に使う。章データを追加・変更したら必ずこの観点で確認し、直さずに報告する。
---

# 章JSONの検証観点

報告のみ行い、勝手に修正しない。問題は重大度順に、該当ファイルとステップID付きで出す。

1. 必須項目：章ID、科目、論点、5フェーズすべてのステップ、出典メモ（sourceMemo）、
   監修フラグ（reviewed）、監修前ドラフト表記（draftNotice）
2. ID一意性：ステップID・証拠IDが章内で重複していない
3. 参照切れ：証拠ID、章IDの参照先が存在する
4. 問題の整合：4択であること、answerIndex が範囲内、正解と解説が対応している
5. 進行可能性：必須スポットをすべて集めれば解決へ進める。行き止まり分岐がない
6. 分量：会話量・出題数が docs/spec-summary.md の基準から大きく外れていない
7. 禁止表現：「合格保証」等の効果保証、過去問本文の転載らしき文面がない
8. 断定チェック：条文・数値・期限の断定に出典メモと監修フラグが付いている
9. 演出：background / character / expression / bgm が既知のID（src/game/staging.ts）で、
   会話の各行に立ち絵がある（姿の見えない話者は offscreen: true）

検証コマンド: `npm test`（データ検証テスト）と `npm run typecheck`

自動検証の実装: `src/game/validateChapter.ts`（章JSON）と `src/game/validateQuestions.ts`（問題データ）。
観点1〜7と9を機械でチェックし、分量外れや選択肢ごとの説明の未記入は警告として表示する。
`src/data/chapter*.json` は `npm test` で自動的に対象になる。
観点7の「過去問転載らしさ」と観点8の「断定の妥当性」は機械では判定できないため、人が読んで確認する。
