#!/usr/bin/env python3
"""몽몽업 아이콘 — 둥근 네모 위 구름(몽몽) 말풍선. python3 tools/make_icons.py"""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons')


def make(size):
    S = 512
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    # 배경: 하늘 → 분홍 그라데이션 둥근 네모
    grad = Image.new('RGBA', (S, S))
    gd = ImageDraw.Draw(grad)
    a, b = (124, 166, 255), (255, 164, 196)
    for y in range(S):
        t = y / (S - 1)
        gd.line([(0, y), (S, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,))
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([16, 16, S - 16, S - 16], radius=120, fill=255)
    im.paste(grad, (0, 0), mask)
    # 구름 말풍선
    cloud = Image.new('L', (S, S), 0)
    cd = ImageDraw.Draw(cloud)
    for (x, y, r) in [(176, 250, 86), (262, 206, 104), (346, 254, 82), (256, 290, 110)]:
        cd.ellipse([x - r, y - r, x + r, y + r], fill=255)
    cd.polygon([(170, 330), (150, 410), (232, 352)], fill=255)
    shadow = cloud.filter(ImageFilter.GaussianBlur(10))
    sh = Image.new('RGBA', (S, S), (40, 50, 110, 70))
    im.paste(sh, (0, 10), shadow)
    im.paste(Image.new('RGBA', (S, S), (255, 255, 255, 255)), (0, 0), cloud)
    # 따옴표 두 점
    d = ImageDraw.Draw(im)
    for x in (214, 300):
        d.ellipse([x - 22, 236, x + 22, 280], fill=(124, 140, 230, 255))
    return im.resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    for s in (16, 32, 48, 128, 192):
        make(s).save(os.path.join(OUT, 'icon-%d.png' % s))
    print('icons written')


if __name__ == '__main__':
    main()
