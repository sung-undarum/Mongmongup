#!/usr/bin/env python3
"""먼백업 아이콘 — 파란 둥근 네모 위 흰 동물. 모양은 icons/mark.png(이름 앞 파란 아이콘)에서 가져온다.
python3 tools/make_icons.py  → icons/icon-16 · 32 · 48 · 128 · 192.png"""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons')
BLUE = (89, 185, 255, 255)


def make(size):
    S = 1024
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    # 바탕: 파란 둥근 네모 (아주 작은 크기는 가장자리를 덜 깎아 꽉 차게)
    inset = 24 if size >= 48 else 0
    radius = 230 if size >= 48 else 200
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([inset, inset, S - inset, S - inset], radius=radius, fill=255)
    im.paste(Image.new('RGBA', (S, S), BLUE), (0, 0), mask)
    # 흰 동물: 이름 앞 아이콘의 모양(투명도)을 그대로 — 작을수록 조금 크게
    shape = Image.open(os.path.join(OUT, 'mark.png')).convert('RGBA').split()[3]
    k = 0.80 if size >= 48 else 0.90
    w = int(S * k)
    shape = shape.resize((w, w), Image.LANCZOS)
    off = ((S - w) // 2, (S - w) // 2 + int(S * 0.01))
    shadow = shape.filter(ImageFilter.GaussianBlur(14))
    if size >= 48:
        im.paste(Image.new('RGBA', (w, w), (30, 90, 160, 60)), (off[0], off[1] + 12), shadow)
    im.paste(Image.new('RGBA', (w, w), (255, 255, 255, 255)), off, shape)
    # 둥근 네모 밖으로 나간 부분은 자른다
    clip = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    clip.paste(im, (0, 0), mask)
    return clip.resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    for s in (16, 32, 48, 128, 192):
        make(s).save(os.path.join(OUT, 'icon-%d.png' % s), optimize=True)
    print('icons written')


if __name__ == '__main__':
    main()
