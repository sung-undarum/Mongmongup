#!/usr/bin/env python3
"""
몽몽업 빌드 — src/ 조각 → 저장소 맨 위의 index.html · app.js · app.css

    python3 tools/build.py

저장소 맨 위가 그대로 웹사이트(GitHub Pages)이자 크롬 확장앱 폴더다.
확장앱(MV3)은 인라인 스크립트를 막으므로 JS 는 늘 app.js 한 파일로 뺀다.
"""
import json
import os
import re
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(os.path.join(ROOT, path), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def main():
    ver = time.strftime('%Y%m%d.%H%M', time.gmtime())
    render_css = re.sub(r'/\*.*?\*/', '', read(SRC, 'render.css'), flags=re.S)
    render_css = re.sub(r'\n\s*\n+', '\n', render_css).strip()
    ksx = read(ROOT, 'tools', 'ksx1001.b64').strip()
    js_files = sorted(f for f in os.listdir(os.path.join(SRC, 'js')) if f.endswith('.js'))
    body = '\n'.join(read(SRC, 'js', f) for f in js_files)
    body = (body.replace('__RENDER_CSS__', json.dumps(render_css, ensure_ascii=False))
                .replace('__KSX__', ksx)
                .replace('__VER__', ver))
    js = ('/* 몽몽업 · 발췌 이미지 메이커 — 빌드 ' + ver + ' (src/js 에서 만든 파일. 직접 고치지 마세요) */\n'
          '(function(){\'use strict\';\n' + body + '\n})();\n')
    bad = sorted({c for c in js if ord(c) < 9 or ord(c) in (11, 12) or 14 <= ord(c) <= 31})
    if bad:
        sys.exit('제어 문자: %r' % bad)
    write('app.js', js)
    write('app.css', '/* 몽몽업 — 빌드 ' + ver + ' */\n' + read(SRC, 'app.css'))
    write('index.html', read(SRC, 'index.html').replace('__VER__', ver))
    print('built %s — app.js %.0f KB, app.css %.0f KB' % (ver, len(js.encode()) / 1024, len(read(SRC, 'app.css').encode()) / 1024))


if __name__ == '__main__':
    main()
