#!/usr/bin/env python3
"""
『クオリフィクション 宅建編 ― まちの⬜︎事件簿』
Google AI Studio (Gemini API) を使った背景・立ち絵イラスト一括生成＆透過PNG化スクリプト。

使い方:
  1. 環境変数 GEMINI_API_KEY を設定して実行する（キーはコードに書かないこと）。
  2. デフォルトは `public/images/backgrounds/town.jpg` を画風リファレンスにして、
     残り背景4点（office / office-evening / room / cityhall）と
     キャラクター立ち絵（5名×4表情＝20点、背景透過PNG）を生成する。

オプション例:
  python3 scripts/generate-illustrations.py --dry-run
  python3 scripts/generate-illustrations.py --only backgrounds
  python3 scripts/generate-illustrations.py --only ch01
  python3 scripts/generate-illustrations.py --only all --apply
"""

from __future__ import annotations

import argparse
import base64
import collections
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BG_DIR = ROOT / "public" / "images" / "backgrounds"
CHAR_DIR = ROOT / "public" / "images" / "characters"
STYLE_REF = BG_DIR / "town.jpg"

DEFAULT_MODEL = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")
API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

BG_PROMPTS: dict[str, dict[str, str | None]] = {
    "office": {
        "ref": "town.jpg",
        "prompt": (
            "Match the exact Japanese anime watercolor art style, warm natural lighting, "
            "soft painterly shading, and delicate dark-brown linework of the reference image. "
            "9:16 vertical mobile visual novel background illustration of the interior of a cozy, "
            "bright, trustworthy small Japanese neighborhood real estate office ('Aozora Real Estate') "
            "during daytime. Large sunlit mullioned windows along the back wall showing clear blue sky, "
            "soft white clouds, and small town roofs outside. Warm cream plaster walls, a neat corkboard "
            "displaying small property photos and floor plans (abstract, no readable text), a framed "
            "green-and-gold plaque, wooden bookshelf with colorful binders, lush potted ficus plant, "
            "and a clean warm oak consultation desk in the lower foreground with neat folders and two teacups. "
            "Keep the lower 25% uncluttered for a dialogue box. No people, no characters, no text, no watermark."
        ),
    },
    "office-evening": {
        "ref": "office.jpg",
        "prompt": (
            "Transform this exact same Japanese real estate office interior into warm golden-hour sunset, "
            "keeping the exact room layout, window, corkboard, bookshelf, plant, and wooden desk identical. "
            "Rich purple, coral-orange, and golden amber evening sky visible through the large back windows "
            "with a low glowing sun. Warm diagonal orange sunbeams casting soft long shadows across the desk "
            "and walls. Hanging pendant lamp softly glowing warm amber overhead. Nostalgic, heartfelt sense of "
            "resolution. 9:16 vertical composition. No people, no characters, no text, no watermark."
        ),
    },
    "room": {
        "ref": "town.jpg",
        "prompt": (
            "Match the exact Japanese anime watercolor art style, warm sunlight, and delicate linework "
            "of the reference image. 9:16 vertical mobile visual novel background illustration of the interior "
            "of a sunlit traditional Japanese tatami living room in a well-cared-for older family detached house. "
            "Large sliding glass veranda doors in the back with gently parted sky-blue curtains looking out onto "
            "a sunlit green garden and wooden engawa. Warm sand-plaster walls with cedar pillars, a framed "
            "watercolor mountain landscape, shoji screen on the side, perspective woven tatami mats, and a low "
            "wooden zataku table in the lower foreground with neat document folders and a ceramic green tea set. "
            "Uncluttered lower 25% for a dialogue box. No people, no characters, no text, no watermark."
        ),
    },
    "cityhall": {
        "ref": "town.jpg",
        "prompt": (
            "Match the exact Japanese anime watercolor art style, sky palette, and delicate linework "
            "of the reference image. 9:16 vertical mobile visual novel background illustration of the exterior "
            "of a clean, welcoming Japanese municipal city hall building on a bright sunny day. Clear blue sky "
            "with soft cumulus clouds, light cream-stone civic building with slate-blue roof, central clock tower, "
            "orderly rows of sunlit glass windows, sheltered portico with wide stone steps, trimmed hedges with "
            "small flowers, lush green keyaki street trees framing both sides, and a clean sunlit paved plaza in "
            "the lower foreground. Uncluttered lower 25% for a dialogue box. No people, no characters, no text, no watermark."
        ),
    },
}

CHAR_BASE_STYLE = (
    "Japanese visual novel character standing portrait (waist-up / bust-up facing slightly forward), "
    "clean modern anime cel-shaded illustration with warm dark-brown ink linework and soft watercolor-inspired "
    "shading that harmonizes with anime watercolor backgrounds. Completely isolated on a pure flat solid white "
    "#FFFFFF background with crisp continuous outer outline, NO cast shadow, NO floor shadow, NO background "
    "elements, NO text, NO watermark. Vertical 3:4 portrait framing with generous margin around the head and shoulders."
)

CHAR_DESCRIPTIONS: dict[str, str] = {
    "hero": (
        "Earnest early-20s Japanese young man, rookie real estate agent. Short layered dark-indigo hair "
        "with natural side-swept bangs, warm brown eyes, wearing a crisp navy tailored business suit, "
        "white collared dress shirt, and amber-gold diagonally striped necktie."
    ),
    "azusa": (
        "Dependable, kind late-20s Japanese woman, senior real estate specialist (Takken-shi). "
        "Silky chestnut-brown long hair with soft side-parted bangs framing her cheeks, intelligent "
        "emerald-hazel eyes, wearing a tailored deep-teal blazer over a soft ivory draped blouse, "
        "delicate gold pendant necklace, and a small gold-and-navy lapel badge."
    ),
    "yamada": (
        "Gentle, dignified 70s Japanese elderly woman client. Neat pearl-silver hair gathered into a "
        "soft high bun with an amber tortoiseshell hairpin, kind dark-brown eyes behind thin round "
        "brown-rimmed glasses, tiny pearl stud earrings, wearing a soft dusty-plum knit cardigan with "
        "pearl buttons over a cream rounded-collar blouse."
    ),
    "fumi": (
        "Warm-hearted, lively 60s Japanese neighborhood landlady. Short salt-and-pepper hair neatly "
        "tucked under a folded forest-teal patterned bandana tied cleanly at the side, bright warm amber eyes, "
        "wearing a terracotta-red knit top under a forest-green canvas apron with a front pocket holding "
        "a small notepad and pen."
    ),
    "president": (
        "Warm, trustworthy late-50s Japanese veteran real estate company president. Broad reassuring shoulders, "
        "neat silver-grey side hair with high forehead, expressive silver eyebrows, well-groomed curved silver "
        "mustache, gentle wise eyes, wearing a warm walnut-brown tweed suit jacket, white dress shirt, "
        "deep burgundy striped necktie, and cream pocket square."
    ),
}

EXPRESSION_PROMPTS: dict[str, str] = {
    "normal": "Expression: calm, attentive, gentle closed-mouth smile, clear bright eyes.",
    "smile": "Expression: warm, joyful smile with softly curved happy eyes and light rosy cheeks.",
    "troubled": (
        "Expression: genuinely worried and puzzled (NOT angry), inner eyebrows gently raised in concern, "
        "slightly uncertain eyes, small hesitant mouth, tiny subtle anime sweatdrop."
    ),
    "surprised": "Expression: surprised, lifted eyebrows, wide bright eyes, small open O-shaped mouth.",
}

CH01_CHAR_EXPRS: list[tuple[str, str]] = [
    ("hero", "normal"),
    ("hero", "smile"),
    ("hero", "troubled"),
    ("hero", "surprised"),
    ("azusa", "normal"),
    ("azusa", "smile"),
    ("azusa", "troubled"),
    ("yamada", "normal"),
    ("yamada", "smile"),
    ("yamada", "troubled"),
    ("fumi", "smile"),
]


def encode_image(path: Path) -> tuple[str, str]:
    suffix = path.suffix.lower()
    mime = "image/jpeg" if suffix in (".jpg", ".jpeg") else "image/png"
    return mime, base64.b64encode(path.read_bytes()).decode("ascii")


def call_gemini_image(
    api_key: str,
    model: str,
    prompt: str,
    aspect_ratio: str,
    ref_path: Path | None = None,
) -> bytes:
    parts: list[dict] = []
    if ref_path and ref_path.exists():
        mime, data = encode_image(ref_path)
        parts.append({"inlineData": {"mimeType": mime, "data": data}})
    parts.append({"text": prompt})

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": aspect_ratio},
        },
    }

    url = f"{API_BASE}/{model}:generateContent"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Gemini API HTTP {exc.code}: {detail[:500]}") from exc

    for cand in body.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"])

    raise RuntimeError(f"No image returned from Gemini API: {json.dumps(body)[:400]}")


def remove_white_bg_floodfill(raw_bytes: bytes, threshold: int = 242, feather: int = 20) -> Image.Image:
    """
    純白背景から外周フラッドフィルで背景のみ透過PNG化する。
    白シャツや白目など、輪郭線の内側の白色は保持される。
    """
    im = Image.open(io.BytesIO(raw_bytes)).convert("RGBA")
    w, h = im.size
    px = im.load()

    def is_bg(r: int, g: int, b: int) -> bool:
        return r >= threshold and g >= threshold and b >= threshold and (max(r, g, b) - min(r, g, b)) <= 18

    visited = bytearray(w * h)
    q: collections.deque[tuple[int, int]] = collections.deque()

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y * w + x]:
                r, g, b, _ = px[x, y]
                if is_bg(r, g, b):
                    visited[y * w + x] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (255, 255, 255, 0)
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # 1px境界の白フリンジを優しくフェザー処理
    if feather > 0:
        edge_pixels = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if visited[y * w + x]:
                    continue
                if (
                    visited[y * w + (x - 1)]
                    or visited[y * w + (x + 1)]
                    or visited[(y - 1) * w + x]
                    or visited[(y + 1) * w + x]
                ):
                    r, g, b, a = px[x, y]
                    lum = (r + g + b) // 3
                    if lum >= threshold - feather:
                        alpha = max(0, min(255, int(255 * (threshold - lum) / max(1, feather))))
                        edge_pixels.append((x, y, (r, g, b, alpha)))
        for x, y, rgba in edge_pixels:
            px[x, y] = rgba

    return im


def update_components_to_raster() -> None:
    """生成されたJPG/PNGが存在するアセットへ Background.tsx / Character.tsx の参照を切り替える。"""
    bg_ext = {
        bg_id: (".jpg" if (BG_DIR / f"{bg_id}.jpg").exists() else ".svg")
        for bg_id in ("office", "office-evening", "room", "town", "cityhall")
    }
    bg_tsx = f"""import type {{ BackgroundId }} from '../game/types';

/**
 * 背景シーン画像マッピング。
 * public/images/backgrounds/ 配下のイラストを参照する。
 */
const BACKGROUND_SRC: Record<BackgroundId, string> = {{
  office: '/images/backgrounds/office{bg_ext["office"]}',
  'office-evening': '/images/backgrounds/office-evening{bg_ext["office-evening"]}',
  room: '/images/backgrounds/room{bg_ext["room"]}',
  town: '/images/backgrounds/town{bg_ext["town"]}',
  cityhall: '/images/backgrounds/cityhall{bg_ext["cityhall"]}',
}};

export default function Background({{ id }}: {{ id: BackgroundId }}) {{
  return (
    <img
      className="bg-scene"
      src={{BACKGROUND_SRC[id]}}
      alt=""
      aria-hidden="true"
      draggable={{false}}
    />
  );
}}
"""
    (ROOT / "src" / "components" / "Background.tsx").write_text(bg_tsx, encoding="utf-8")

    # キャラは透過PNGが存在する (id_expr) のみPNG、未生成はSVGフォールバック
    png_keys = sorted(
        p.stem for p in CHAR_DIR.glob("*.png")
    )
    png_set_literal = ", ".join(f"'{k}'" for k in png_keys)
    char_tsx = f"""import type {{ CharacterId, Expression }} from '../game/types';

const CHARACTER_LABEL: Record<CharacterId, string> = {{
  hero: '主人公',
  azusa: '三島 梓',
  yamada: '山田夫妻',
  fumi: '久保ふみ',
  president: '大林社長',
}};

const PNG_SPRITES = new Set<string>([{png_set_literal}]);

/**
 * 立ち絵イラスト表示コンポーネント。
 * public/images/characters/ に透過PNGがある場合はPNGを、未生成の差分はSVGを表示する。
 */
export default function Character({{
  id,
  expression = 'normal',
  dimmed = false,
}}: {{
  id: CharacterId;
  expression?: Expression;
  dimmed?: boolean;
}}) {{
  const key = `${{id}}_${{expression}}`;
  const ext = PNG_SPRITES.has(key) ? 'png' : 'svg';
  return (
    <img
      className={{`character${{dimmed ? ' dimmed' : ''}}`}}
      src={{`/images/characters/${{key}}.${{ext}}`}}
      alt={{CHARACTER_LABEL[id]}}
      draggable={{false}}
    />
  );
}}
"""
    (ROOT / "src" / "components" / "Character.tsx").write_text(char_tsx, encoding="utf-8")
    print("Updated src/components/Background.tsx and src/components/Character.tsx.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate watercolor backgrounds and character PNGs via Gemini API.")
    parser.add_argument(
        "--only",
        choices=["backgrounds", "ch01", "all"],
        default="ch01",
        help="backgrounds: 残り背景4点のみ / ch01: 背景4点＋第1章登場キャラ11点 / all: 背景4点＋全キャラ20点",
    )
    parser.add_argument("--model", default=DEFAULT_MODEL, help=f"Gemini image model (default: {DEFAULT_MODEL})")
    parser.add_argument("--overwrite", action="store_true", help="既存の .jpg / .png があっても再生成する")
    parser.add_argument("--apply", action="store_true", help="生成後に Background.tsx / Character.tsx の参照も更新する")
    parser.add_argument("--dry-run", action="store_true", help="APIを呼ばず生成予定リストのみ表示する")
    args = parser.parse_args()

    bg_targets = list(BG_PROMPTS.keys())
    if args.only == "backgrounds":
        char_targets: list[tuple[str, str]] = []
    elif args.only == "ch01":
        char_targets = CH01_CHAR_EXPRS
    else:
        char_targets = [(c, e) for c in CHAR_DESCRIPTIONS for e in EXPRESSION_PROMPTS]

    print(f"Model: {args.model}")
    print(f"Backgrounds ({len(bg_targets)}): {', '.join(bg_targets)}")
    print(f"Characters ({len(char_targets)}): {', '.join(f'{c}_{e}' for c, e in char_targets)}")

    if args.dry_run:
        print("Dry-run complete (no API calls made).")
        return 0

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("Error: GEMINI_API_KEY environment variable is not set.", file=sys.stderr)
        return 1

    # 1. Backgrounds (9:16 JPEG)
    for bg_id in bg_targets:
        out = BG_DIR / f"{bg_id}.jpg"
        if out.exists() and not args.overwrite:
            print(f"[skip] {out.relative_to(ROOT)} already exists")
            continue
        spec = BG_PROMPTS[bg_id]
        ref_name = spec["ref"]
        ref_path = (BG_DIR / ref_name) if ref_name else None
        print(f"[gen] background {bg_id} (ref={ref_name})...")
        raw = call_gemini_image(api_key, args.model, str(spec["prompt"]), "9:16", ref_path=ref_path)
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        im.save(out, format="JPEG", quality=90, optimize=True)
        print(f"  -> saved {out.relative_to(ROOT)} ({im.size[0]}x{im.size[1]})")
        time.sleep(1.0)

    # 2. Characters (3:4 transparent PNG; normal first as identity reference!)
    # Ensure base 'normal' is generated before expression variants of the same character.
    char_base_raw: dict[str, Path] = {}
    ordered_chars = sorted(char_targets, key=lambda ce: (ce[0], 0 if ce[1] == "normal" else 1))

    for cid, expr in ordered_chars:
        out = CHAR_DIR / f"{cid}_{expr}.png"
        if out.exists() and not args.overwrite:
            print(f"[skip] {out.relative_to(ROOT)} already exists")
            if expr == "normal":
                char_base_raw[cid] = out
            continue

        ref_path = char_base_raw.get(cid) if expr != "normal" else None
        if ref_path is not None:
            prompt = (
                "Keep the exact same character design, face shape, hairstyle, hair color, outfit, "
                "accessories, framing, pose, and art style as the reference image. Change ONLY the facial "
                f"expression. {EXPRESSION_PROMPTS[expr]} {CHAR_BASE_STYLE}"
            )
        else:
            prompt = f"{CHAR_DESCRIPTIONS[cid]} {EXPRESSION_PROMPTS[expr]} {CHAR_BASE_STYLE}"

        print(f"[gen] character {cid}_{expr} (ref={ref_path.name if ref_path else 'none'})...")
        raw = call_gemini_image(api_key, args.model, prompt, "3:4", ref_path=ref_path)
        rgba = remove_white_bg_floodfill(raw)
        rgba.save(out, format="PNG", optimize=True)
        print(f"  -> saved {out.relative_to(ROOT)} ({rgba.size[0]}x{rgba.size[1]}, transparent PNG)")
        if expr == "normal":
            char_base_raw[cid] = out
        time.sleep(1.0)

    if args.apply:
        update_components_to_raster()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
