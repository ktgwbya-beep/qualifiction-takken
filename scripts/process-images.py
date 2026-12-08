"""生成した画像を、ゲームで使う形に整える（docs/image-prompts.md の手順 3）。

- 背景: そのまま WebP で public/images/backgrounds/<id>.webp へ
- 立ち絵: 白い背景のうち「外側からつながっている白」だけを透明にし（服やシャツの白は残す）、
  余白を切って高さを揃え、同じ大きさの透明キャンバスの下中央に置いて
  public/images/characters/<id>-<表情>.webp へ

使い方: python3 scripts/process-images.py <生成画像のフォルダ>
（フォルダには bg-<id>.webp と ch-<id>-<表情>.webp を置く）
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT_BG = ROOT / 'public/images/backgrounds'
OUT_CH = ROOT / 'public/images/characters'
MANIFEST = ROOT / 'src/data/imageAssets.json'
CHARACTERS = ['hero', 'azusa', 'yamada', 'fumi', 'president', 'sasaki']
EXPRESSIONS = ['normal', 'smile', 'troubled', 'surprised']
CANVAS = (640, 800)  # 立ち絵の出力サイズ（幅, 高さ）
WHITE = 236  # この値以上の明るさを「背景の白」の候補にする


def cut_out(im: Image.Image) -> Image.Image:
    rgb = im.convert('RGB')
    w, h = rgb.size
    # 白っぽい画素を 255、それ以外を 0 にした下書き
    mask = Image.new('L', (w, h), 0)
    px_src = rgb.load()
    px = mask.load()
    for y in range(h):
        for x in range(w):
            p = px_src[x, y]
            if min(p) >= WHITE:
                px[x, y] = 255
    # 外周から塗りつぶして、外側とつながった白だけを 128 にする
    for x in range(w):
        for y in (0, h - 1):
            if px[x, y] == 255:
                ImageDraw.floodfill(mask, (x, y), 128)
    for y in range(h):
        for x in (0, w - 1):
            if px[x, y] == 255:
                ImageDraw.floodfill(mask, (x, y), 128)
    alpha = mask.point(lambda v: 0 if v == 128 else 255)
    # 縁の白いにじみを1画素削って、少しだけなめらかにする
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    out = rgb.convert('RGBA')
    out.putalpha(alpha)
    return out


def fit(sprite: Image.Image) -> Image.Image:
    box = sprite.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox()
    sprite = sprite.crop(box)
    scale = CANVAS[1] / sprite.height
    if sprite.width * scale > CANVAS[0]:
        scale = CANVAS[0] / sprite.width
    sprite = sprite.resize((round(sprite.width * scale), round(sprite.height * scale)), Image.LANCZOS)
    canvas = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    canvas.paste(sprite, ((CANVAS[0] - sprite.width) // 2, CANVAS[1] - sprite.height), sprite)
    return canvas


def main(src: Path) -> None:
    OUT_BG.mkdir(parents=True, exist_ok=True)
    OUT_CH.mkdir(parents=True, exist_ok=True)
    for f in sorted(src.glob('bg-*.webp')):
        Image.open(f).convert('RGB').save(OUT_BG / f'{f.stem[3:]}.webp', 'WEBP', quality=82)
        print('bg', f.stem[3:])
    for f in sorted(src.glob('ch-*.webp')):
        sprite = cut_out(Image.open(f))
        # 背景が白でない（街などが描き込まれた）画像は透明にできないので使わない
        clear = sprite.getchannel('A').histogram()[0] / (sprite.width * sprite.height)
        if clear < 0.15:
            print('SKIP（背景が白くない。作り直しが必要）', f.stem[3:], f'{clear:.0%}')
            (OUT_CH / f'{f.stem[3:]}.webp').unlink(missing_ok=True)
            continue
        fit(sprite).save(OUT_CH / f'{f.stem[3:]}.webp', 'WEBP', quality=85)
        print('ch', f.stem[3:], f'透明 {clear:.0%}')
    write_manifest()


def write_manifest() -> None:
    # 画面が使ってよい画像の一覧。立ち絵は全員・全表情がそろったときだけ画像に切り替える
    # （絵柄が混ざらないようにするため）
    backgrounds = sorted(f.stem for f in OUT_BG.glob('*.webp'))
    have = {f.stem for f in OUT_CH.glob('*.webp')}
    missing = [f'{c}-{e}' for c in CHARACTERS for e in EXPRESSIONS if f'{c}-{e}' not in have]
    data = {'backgrounds': backgrounds, 'characterImages': not missing, 'missingCharacters': missing}
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('manifest', 'characterImages =', not missing, 'missing', len(missing))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
