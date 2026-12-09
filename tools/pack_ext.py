#!/usr/bin/env python3
"""확장앱 꾸러미(zip) 만들기 — 풀어서 크롬 '압축해제된 확장 프로그램 로드'로 바로 설치.

  python3 tools/pack_ext.py          가벼운 꾸러미 (글꼴은 먼백업 사이트에서 받아 옴) → dist/mongmongup-extension.zip
  python3 tools/pack_ext.py --full   글꼴까지 넣은 꾸러미 (인터넷 없이도 됨, 수십 MB) → dist/mongmongup-extension-full.zip
"""
import os, sys, json, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FULL = '--full' in sys.argv
TOP = 'mongmongup-extension'
FILES = ['manifest.json', 'app.js', 'app.css', 'index.html']
DIRS = ['ext', 'icons', 'assets'] + (['fonts'] if FULL else [])
INSTALL = """먼백업 확장앱 설치

1. 이 zip 을 풀면 mongmongup-extension 폴더가 생깁니다. (설치한 뒤에도 폴더는 지우지 말고 두세요)
2. 크롬 주소창에 chrome://extensions 를 열고 오른쪽 위 '개발자 모드'를 켭니다.
3. '압축해제된 확장 프로그램을 로드합니다'를 누르고 mongmongup-extension 폴더를 고릅니다.
4. 주소창 옆 퍼즐 조각 아이콘에서 먼백업을 고정해 두면 편합니다.

%s
업데이트: 새 zip 을 같은 자리에 덮어 풀고, chrome://extensions 에서 먼백업의 새로고침(↻)을 누르세요.
엣지 · 웨일도 확장 관리 화면에서 개발자 모드를 켜고 같은 방법으로 설치합니다.
""" % ('글꼴이 모두 들어 있어 인터넷 없이도 씁니다.' if FULL else '글꼴은 먼백업 사이트(sung-undarum.github.io/Mongmongup)에서 받아 옵니다 — 인터넷이 연결돼 있어야 합니다.')

def main():
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    out = os.path.join(ROOT, 'dist', 'mongmongup-extension%s.zip' % ('-full' if FULL else ''))
    man = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    n = 0
    # 파일 시각 · 순서 · 권한을 고정해, 같은 파일이면 어디서 만들어도 같은 zip (브랜치를 합칠 때 부딪치지 않게)
    def put(z, arc, data):
        zi = zipfile.ZipInfo(arc, date_time=(2020, 1, 1, 0, 0, 0))
        zi.compress_type = zipfile.ZIP_DEFLATED
        zi.external_attr = 0o644 << 16
        z.writestr(zi, data, compresslevel=9)
    paths = [(os.path.join(ROOT, f), TOP + '/' + f) for f in FILES]
    for d in DIRS:
        for base, dirs, names in os.walk(os.path.join(ROOT, d)):
            dirs.sort()
            for name in sorted(names):
                if name.startswith('.'): continue
                p = os.path.join(base, name)
                paths.append((p, TOP + '/' + os.path.relpath(p, ROOT).replace(os.sep, '/')))
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p, arc in paths:
            with open(p, 'rb') as f: put(z, arc, f.read())
            n += 1
        put(z, TOP + '/설치 방법.txt', INSTALL.encode('utf-8'))
    print('%s — v%s, %d files, %.1f MB' % (os.path.relpath(out, ROOT), man.get('version'), n, os.path.getsize(out) / 1048576))

def pack_updater():
    """더블클릭 업데이트 커맨드 묶음 — 맥 .command 는 실행 권한을 달아 넣는다(압축을 풀면 그대로 더블클릭)"""
    src = os.path.join(ROOT, 'tools', 'updater')
    out = os.path.join(ROOT, 'dist', 'mongmongup-updater.zip')
    names = sorted(n for n in os.listdir(src) if not n.startswith('.'))
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in names:
            zi = zipfile.ZipInfo('mongmongup-updater/' + name, date_time=(2020, 1, 1, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = ((0o100755 if name.endswith('.command') else 0o100644) << 16)
            with open(os.path.join(src, name), 'rb') as f: z.writestr(zi, f.read())
    print('%s — %d files' % (os.path.relpath(out, ROOT), len(names)))

main()
pack_updater()
