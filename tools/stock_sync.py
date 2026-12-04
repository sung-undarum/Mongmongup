#!/usr/bin/env python3
"""기본 사진 맞추기 — 구글 드라이브 폴더(링크가 있는 모든 사용자 보기)의 사진을 assets/stock 으로.

  python3 tools/stock_sync.py --folder <폴더 ID>     드라이브 폴더와 똑같이 (새 사진 받기 · 빠진 사진 지우기)
  python3 tools/stock_sync.py --dir <폴더>            이 컴퓨터 폴더의 사진으로 (시험용)

assets/stock/<id>.jpg (긴 변 2400) · assets/stock/t/<id>.jpg (미리보기 480) · assets/stock/index.json
"""
import argparse, html, io, json, os, re, sys, urllib.request
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'stock')
UA = {'User-Agent': 'Mozilla/5.0 (stock-sync)'}
IMG = re.compile(r'\.(jpe?g|png|webp|gif|bmp|tiff?)$', re.I)


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def list_folder(fid):
    """공개 폴더의 파일 목록 (id, 이름) — 폴더 보기 페이지에서"""
    page = get('https://drive.google.com/embeddedfolderview?id=' + fid).decode('utf-8', 'replace')
    out = []
    for m in re.finditer(r'id="entry-([\w-]+)".*?class="flip-entry-title">(.*?)</div>', page, re.S):
        name = html.unescape(re.sub('<[^>]+>', '', m.group(2))).strip()
        if IMG.search(name):
            out.append((m.group(1), name))
    return out


def fetch(fid):
    for u in ('https://drive.google.com/uc?export=download&id=' + fid,
              'https://lh3.googleusercontent.com/d/' + fid + '=w2400'):
        try:
            b = get(u)
            Image.open(io.BytesIO(b)).verify()
            return b
        except Exception:
            continue
    raise RuntimeError('못 받음: ' + fid)


def save(key, data):
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, '#ffffff'); bg.paste(im, mask=im.split()[-1]); im = bg
    im = im.convert('RGB')
    big = im.copy(); big.thumbnail((2400, 2400), Image.LANCZOS)
    big.save(os.path.join(OUT, key + '.jpg'), quality=86, optimize=True, progressive=True)
    t = im.copy(); t.thumbnail((480, 480), Image.LANCZOS)
    t.save(os.path.join(OUT, 't', key + '.jpg'), quality=80, optimize=True)
    return big.size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--folder'); ap.add_argument('--dir')
    a = ap.parse_args()
    os.makedirs(os.path.join(OUT, 't'), exist_ok=True)
    ip = os.path.join(OUT, 'index.json')
    old = {}
    if os.path.exists(ip):
        old = {x['id']: x for x in json.load(open(ip, encoding='utf-8'))}
    if a.folder:
        items = list_folder(a.folder)
        src = lambda k: fetch(k)
    elif a.dir:
        names = sorted(n for n in os.listdir(a.dir) if IMG.search(n))
        items = [(re.sub(r'[^\w-]', '_', os.path.splitext(n)[0]), n) for n in names]
        bykey = dict(zip([k for k, _ in items], names))
        src = lambda k: open(os.path.join(a.dir, bykey[k]), 'rb').read()
    else:
        ap.error('--folder 또는 --dir')
    new = []
    for key, name in items:
        if key in old and os.path.exists(os.path.join(OUT, key + '.jpg')):
            new.append(dict(old[key], name=name)); continue
        try:
            w, h = save(key, src(key))
            new.append({'id': key, 'name': name, 'w': w, 'h': h}); print('+', name)
        except Exception as e:
            print('!', name, e, file=sys.stderr)
    keep = {x['id'] for x in new}
    for k in old:
        if k not in keep:
            for p in (os.path.join(OUT, k + '.jpg'), os.path.join(OUT, 't', k + '.jpg')):
                if os.path.exists(p): os.remove(p)
            print('-', old[k].get('name', k))
    json.dump(new, open(ip, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(new), 'photos')


if __name__ == '__main__':
    main()
