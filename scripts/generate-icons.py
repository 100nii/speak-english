#!/usr/bin/env python3
"""Generate the PWA PNG icons from the same design as icon.svg.

The PNGs are build artifacts: they are generated in CI (check and
publish workflows) so the repository only needs text files. Run locally
with: python3 scripts/generate-icons.py  (requires Pillow)
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BG = (239, 248, 255)      # #eff8ff
BLUE = (47, 131, 197)     # #2f83c5
WHITE = (255, 255, 255)

FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
]


def font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def draw_icon(size, maskable=False):
    """Draw the 100NI speech-bubble icon at the given pixel size."""
    scale = size / 512.0
    img = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(img)
    if maskable:
        # Full-bleed background, artwork inside the safe zone.
        inset = 512 * 0.10
    else:
        inset = 0
        d.rounded_rectangle([0, 0, size - 1, size - 1],
                            radius=int(112 * scale), fill=BG)
    x0, y0 = 58 + inset, 128 + inset * 0.6
    x1, y1 = 454 - inset, 370 - inset * 0.6
    d.rounded_rectangle([x0 * scale, y0 * scale, x1 * scale, y1 * scale],
                        radius=int(34 * scale), fill=BLUE)
    # Speech-bubble tail.
    d.polygon([(149 * scale, y1 * scale), (149 * scale, 436 * scale if not maskable else (436 - inset) * scale),
               (245 * scale, y1 * scale)], fill=BLUE)
    text = "100NI"
    f = font(int(104 * scale * (0.9 if maskable else 1.0)))
    box = d.textbbox((0, 0), text, font=f)
    tw, th = box[2] - box[0], box[3] - box[1]
    d.text(((size - tw) / 2 - box[0], (y0 + y1) / 2 * scale - th / 2 - box[1]),
           text, font=f, fill=WHITE)
    return img


def main():
    out = os.path.join(ROOT, "icons")
    os.makedirs(out, exist_ok=True)
    draw_icon(192).save(os.path.join(out, "icon-192.png"))
    draw_icon(512).save(os.path.join(out, "icon-512.png"))
    draw_icon(512, maskable=True).save(os.path.join(out, "icon-maskable-512.png"))
    draw_icon(180).save(os.path.join(out, "apple-touch-icon.png"))
    print("Generated icons/icon-192.png, icon-512.png, "
          "icon-maskable-512.png, apple-touch-icon.png")


if __name__ == "__main__":
    main()
