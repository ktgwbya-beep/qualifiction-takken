# イラスト制作・画像生成プロンプト集

『クオリフィクション 宅建編 ― まちの⬜︎事件簿』の背景・キャラクター立ち絵のアートディレクションと、
再生成・追加差分にそのまま使えるプロンプト記録です。

## 現在のアセット状況（このブランチ・2026-12-09）

画面は `public/images/` の **webp** を読む（`src/components/Character.tsx`：`characters/{id}-{表情}.webp`、背景：`backgrounds/{id}.webp`）。

| 種別 | ID | 配置ファイル | 出どころ |
|---|---|---|---|
| 背景 | `town` | `backgrounds/town.webp` | main の `town.jpg`（AI生成・アニメ水彩）を 576×1024 の webp に変換 |
| 背景 | `office` / `office-evening` / `room` / `cityhall` | `backgrounds/*.webp` | 以前からの画像のまま（main の SVG 版より描き込みが多いため据え置き） |
| 立ち絵 | `hero` / `azusa` / `yamada` / `fumi` / `president` × 4表情 | `characters/{id}-{表情}.webp` | main の透過PNG（768×1018）を、640×800 の透明な枠に下ぞろえで収めて webp に変換 |
| 立ち絵 | `sasaki` / `sakura` / `haruto` / `nakai` × 4表情、`kuroda` × 3表情 | `characters/{id}-{表情}.webp` | 2026-12-10 にチャットで受け取った透過画像（1376×1824）を、640×800 の透明な枠に下ぞろえで収めて webp に変換 |
| 立ち絵 | `kuroda` の troubled | （まだない） | 画像が届くまで、troubled のときは normal の画像を出す（`imageAssets.json` の `missingExpressions`） |
| 立ち絵 | `tamura` | `characters/tamura-troubled.webp` だけある | 4表情そろうまで、コード内の仮SVG で描く（`imageAssets.json` の `missingCharacters`） |

> main の `scripts/generate-illustrations.py` は `--apply` で `Background.tsx` / `Character.tsx` を書き換えるため、
> このブランチには取り込んでいない（画面の部品の作りが違う）。使うときは画像の保存だけにし、上の変換をかけること。
> 有料のAPIを使う生成は、事前に人の承認を取る（docs/image-generation.md）。

## 共通アートディレクション

- **世界観**: 架空の町「ひかり町」と小さな不動産屋「あおぞら不動産」。温かい人情劇×推理アドベンチャー。
- **画風**: 日本の現代サウンドノベル／アニメ水彩調。くっきりした温かい主線（真っ黒ではなく濃い茶・紺系）＋柔らかい光と影。
- **カラーパレット**:
  - ネイビー `#1c2b4a`（誠実・UI基調）
  - アンバー `#c98a2d`（温かみ・主人公ネクタイ・ネームプレート）
  - ティール `#1f7a6d`（知性・三島先輩ジャケット・習得）
  - クリーム `#fffdf8`（光・書類・清潔感）
- **構図ルール**:
  - 背景はスマホ縦画面（`9:16`）を前提に、下部25%はテキストボックスを重ねやすくなるよう情報量を抑える。
  - 立ち絵は `3:4` バストアップ〜ウエストアップ、透過背景（生成時は純白 `#FFFFFF` 無地背景＋輪郭線ありで生成して背景透過処理する）。

---

## 背景プロンプト（9:16）

### `town`（生成済み: `public/images/backgrounds/town.jpg`）
```text
Japanese visual novel background illustration, anime watercolor style like a warm slice-of-life adventure game. A charming sunny Japanese neighborhood shopping street in a small town called Hikari-machi. Clear bright blue sky with soft white cumulus clouds. Along the street are cozy local shops with red and green awnings, and in the center is a welcoming small neighborhood real estate office with a bright blue signboard (no readable text, abstract clean graphic shapes only), large glass display windows with neat property cards, wooden door, and potted plants outside. Warm afternoon sunlight, clean paved sidewalk and quiet street in the lower foreground with simple clean composition at the bottom for dialogue box readability. No people, no characters, no text, no watermark, crisp painterly anime background art.
```

### `office`（あおぞら不動産・昼）
```text
Japanese visual novel background illustration, anime watercolor style matching town.jpg. Interior of a cozy, bright, trustworthy small neighborhood real estate office in Japan during daytime. Large sunlit mullioned windows along the back wall showing clear blue sky, soft clouds, and small town roofs outside. Warm cream plaster walls, a neat corkboard displaying small property photos and floor plans (abstract, no readable text), a framed green-and-gold plaque, wooden bookshelf with colorful law binders, lush potted ficus plant, and a clean warm oak consultation desk in the lower foreground with neat folders and two teacups. Warm natural sunlight streaming in, uncluttered bottom area for dialogue box. No people, no text, no watermark.
```

### `office-evening`（あおぞら不動産・夕方／`office` を参照画像に指定推奨）
```text
Same cozy small Japanese real estate office interior as office, transformed into warm golden-hour sunset. Rich purple, coral-orange, and golden amber evening sky visible through the large back windows with a low glowing sun. Warm diagonal orange sunbeams casting soft long shadows across the wooden desk, corkboard, and floor. Hanging pendant lamp softly glowing warm amber overhead. Nostalgic, heartfelt sense of resolution after solving a case. No people, no text, no watermark.
```

### `room`（物件の部屋／山田夫妻の自宅和室）
```text
Japanese visual novel background illustration, anime watercolor style matching town.jpg. Interior of a sunlit traditional Japanese tatami living room in a well-cared-for older family detached house. Large sliding glass veranda doors in the back with gently parted sky-blue curtains, looking out onto bright green garden foliage and wooden engawa. Warm sand-plaster walls with cedar pillars, a framed watercolor mountain landscape, shoji screen on the side, perspective woven tatami mats, and a low wooden zataku table in the lower foreground with neat document folders and a ceramic green tea set. Warm nostalgic daylight, uncluttered bottom area. No people, no text, no watermark.
```

### `cityhall`（ひかり町 市役所）
```text
Japanese visual novel background illustration, anime watercolor style matching town.jpg. Exterior of a clean, welcoming Japanese municipal city hall building on a bright sunny day. Clear blue sky with soft painted cumulus clouds. Light cream-stone civic building with a slate-blue pitched roof, central clock tower, orderly rows of sunlit blue glass windows, sheltered portico with wide stone steps, trimmed hedges with small flowers, lush green keyaki street trees framing both sides, and a clean paved plaza in the lower foreground. Crisp pleasant daylight, uncluttered bottom area. No people, no text, no watermark.
```

---

## キャラクター立ち絵プロンプト（3:4・純白背景→透過PNG化）

共通ベース（末尾に付与）:
```text
Japanese visual novel character sprite, bust-up standing portrait facing slightly front, clean anime cel-shaded illustration with warm dark-brown linework, soft painterly shading, isolated on a completely flat pure solid white #FFFFFF background, no cast shadow, no background objects, no text, no watermark, high clarity on mobile screens.
```

表情サフィックス（各キャラ共通で差し替え）:
- `normal`: `calm, attentive, gentle closed-mouth smile, clear bright eyes`
- `smile`: `warm, joyful smile with softly curved happy eyes and light rosy cheeks`
- `troubled`: `genuinely worried and puzzled expression, inner eyebrows gently raised in concern (not angry), slight hesitant mouth, small anime sweatdrop`
- `surprised`: `surprised expression, lifted eyebrows, wide bright eyes, small open O-shaped mouth`

### `hero`（主人公・入社したての新人）
```text
Earnest early-20s Japanese young man, rookie real estate agent. Short layered dark-indigo hair with natural side-swept bangs, warm brown eyes, wearing a crisp navy tailored business suit, white collared dress shirt, and amber-gold diagonally striped necktie.
```

### `azusa`（三島 梓・先輩宅建士）
```text
Dependable, kind late-20s Japanese woman, senior real estate specialist (Takken-shi). Silky chestnut-brown long hair with soft side-parted bangs framing her face, intelligent emerald-hazel eyes, wearing a tailored deep-teal blazer over a soft ivory draped blouse, delicate gold pendant necklace, and a small gold-and-navy lapel badge.
```

### `yamada`（山田夫妻・依頼人／上品な老婦人）
```text
Gentle, dignified 70s Japanese elderly woman client. Neat pearl-silver hair gathered into a soft high bun with an amber tortoiseshell hairpin, kind dark-brown eyes behind thin round brown-rimmed glasses, tiny pearl stud earrings, wearing a soft dusty-plum knit cardigan with pearl buttons over a cream rounded-collar blouse.
```

### `fumi`（久保ふみ・商店街の大家）
```text
Warm-hearted, lively 60s Japanese neighborhood landlady. Short salt-and-pepper hair neatly tucked under a folded forest-teal patterned bandana tied at the side, bright warm amber eyes, wearing a terracotta-red knit top under a forest-green canvas apron with front pocket holding a small notepad and pen.
```

### `president`（大林源造・あおぞら不動産 社長）
```text
Warm, trustworthy late-50s Japanese veteran real estate company president. Broad reassuring shoulders, neat silver-grey side hair with high forehead, expressive silver eyebrows, well-groomed curved silver mustache, gentle eyes, wearing a warm walnut-brown tweed suit jacket, white dress shirt, deep burgundy striped necktie, and cream pocket square.
```

---

## 追加キャラクター（未制作・2026-12-10 追加）

上の「共通ベース」と「表情サフィックス」をそのまま付けて使う。各キャラ4表情（normal / smile / troubled / surprised）。
人物の設定は章データ（src/data/chapterNN.json）の本文から取った。服の色は今の仮の絵（`src/components/Character.tsx`）に合わせている。
保存名：`{id}_{表情}.png`（生成後、640×800 の webp に変換して `public/images/characters/{id}-{表情}.webp` に置く）。

### `sasaki`（佐々木 健・買主の若い会社員／第1・5・9・11・12章）
```text
Friendly, slightly nervous late-20s Japanese young office worker and first-time home buyer. Short neat light-brown hair, kind brown eyes behind thin rectangular dark-framed glasses, wearing a light steel-blue button-up shirt with sleeves neatly rolled to the forearm and no jacket, a simple wristwatch, approachable everyday look.
```

### `tamura`（田村 耕作・畑を守ってきた高齢の男性／第3・5・9・10・14・15章）
```text
Sturdy, good-natured 70s Japanese elderly farmer. Short cropped white-gray hair, deeply sun-tanned weathered skin with friendly smile lines, kind narrow eyes, wearing a faded olive-green work jacket over a cream henley shirt, a small towel hanging around his neck, honest hardworking countryside look.
```

### `sakura`（小野 さくら・商店街のパン屋さん／第4・6・7・13・14・15章）
```text
Cheerful, hardworking early-30s Japanese woman who runs a small neighborhood bakery. Dark-brown hair tied into a neat low bun with a few loose strands, warm bright eyes, light dusting of flour on one cheek, wearing a white long-sleeve blouse under a warm honey-orange baker's apron, a small bakery pin on the apron strap.
```

### `haruto`（森 陽斗・17歳の高校生／第6章）
```text
Quiet, sincere 17-year-old Japanese high school boy. Short slightly messy black hair, thoughtful dark eyes, wearing a dark charcoal-navy school blazer uniform with a white shirt and a muted blue necktie, slightly reserved posture. Clearly a teenager, wholesome and age-appropriate school uniform.
```

### `kuroda`（黒田 隼人・となり町の不動産屋／第7・8・12・13・15章）
```text
Confident, smooth-talking 40s Japanese businessman who runs a rival real estate agency. Slicked-back dark-brown hair, sharp eyes behind stylish thin gold-rimmed glasses, wearing a flashy plum-purple three-piece suit, lavender shirt, and a shiny mustard-gold necktie, a slightly too-confident salesman smile. Not villainous or scary, more like a showy, ambitious rival.
```

### `nakai`（中井 修・町工場の社長／第8・10・11・14・15章）
```text
Down-to-earth, reliable 50s Japanese small factory owner. Short graying dark hair, a neatly trimmed short mustache, kind but tired eyes, wearing a steel-blue factory work jacket with a name-tag patch over a light gray shirt, practical craftsman look with slightly rolled sleeves.
```
