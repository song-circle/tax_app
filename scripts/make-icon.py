"""Draw the app icon (a receipt with a won sign) and write every size Android and the Play Store need.
usage: python scripts/make-icon.py   (from the repo root; needs Pillow and the Malgun Gothic Bold font on Windows)
writes android/app/src/main/res/mipmap-*/ic_launcher*.png, values/ic_launcher_background.xml, store/icon-512.png, store/feature-1024x500.png"""
import os
from PIL import Image, ImageDraw, ImageFont

BG = (31, 111, 235)      # blue
PAPER = (255, 255, 255)
INK = (31, 111, 235)
FONT = "C:/Windows/Fonts/malgunbd.ttf"
RES = "android/app/src/main/res"


def receipt(size: int, scale: float) -> Image.Image:
    """Transparent square with the receipt centred; `scale` is the receipt height as a share of the square."""
    im = Image.new("RGBA", (size * 4, size * 4), (0, 0, 0, 0))  # draw 4x, then shrink for smooth edges
    d = ImageDraw.Draw(im)
    S = size * 4
    h = S * scale; w = h * 0.72
    x0, y0 = (S - w) / 2, (S - h) / 2
    teeth, r = 6, w / 12
    # paper with a zigzag bottom edge
    pts = [(x0, y0), (x0 + w, y0), (x0 + w, y0 + h - r)]
    for i in range(teeth, 0, -1):
        pts += [(x0 + w * (i - 0.5) / teeth, y0 + h), (x0 + w * (i - 1) / teeth, y0 + h - r)]
    d.polygon(pts, fill=PAPER)
    f = ImageFont.truetype(FONT, int(h * 0.46))
    d.text((S / 2, y0 + h * 0.40), "₩", font=f, fill=INK, anchor="mm")
    for k, frac in enumerate((0.70, 0.80)):
        y = y0 + h * frac; lw = w * (0.56 if k == 0 else 0.38)
        d.rounded_rectangle((S / 2 - lw / 2, y - h * 0.025, S / 2 + lw / 2, y + h * 0.025), radius=h * 0.025, fill=INK)
    return im.resize((size, size), Image.LANCZOS)


def full(size: int, scale: float, round_: bool = False) -> Image.Image:
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    mask = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(mask)
    if round_: md.ellipse((0, 0, size - 1, size - 1), fill=255)
    else: md.rounded_rectangle((0, 0, size - 1, size - 1), radius=size * 0.18, fill=255)
    im.paste(Image.new("RGBA", (size, size), BG + (255,)), (0, 0), mask)
    return Image.alpha_composite(im, receipt(size, scale))


DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for name, k in DENS.items():
    folder = f"{RES}/mipmap-{name}"
    full(round(48 * k), 0.62).save(f"{folder}/ic_launcher.png")
    full(round(48 * k), 0.58, round_=True).save(f"{folder}/ic_launcher_round.png")
    receipt(round(108 * k), 0.40).save(f"{folder}/ic_launcher_foreground.png")  # inside the 66dp safe zone of 108dp
open(f"{RES}/values/ic_launcher_background.xml", "w", encoding="utf8").write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % BG)
os.makedirs("store", exist_ok=True)
store = Image.new("RGB", (512, 512), BG)
store.paste(receipt(512, 0.62), (0, 0), receipt(512, 0.62))
store.save("store/icon-512.png")  # Play masks the corners itself, so a full square

feat = Image.new("RGB", (1024, 500), BG)
ic = receipt(400, 0.80)
feat.paste(ic, (60, 50), ic)
d = ImageDraw.Draw(feat)
d.text((470, 190), "내 세금 한눈에", font=ImageFont.truetype(FONT, 74), fill=PAPER, anchor="lm")
d.text((474, 285), "연말정산 미리 계산 · 놓친 공제 찾기", font=ImageFont.truetype("C:/Windows/Fonts/malgun.ttf", 30), fill=PAPER, anchor="lm")
d.text((474, 335), "서버 없이 내 폰에만 저장", font=ImageFont.truetype("C:/Windows/Fonts/malgun.ttf", 30), fill=PAPER, anchor="lm")
feat.save("store/feature-1024x500.png")
assert Image.open("store/icon-512.png").size == (512, 512) and feat.size == (1024, 500)
print("icons written")
