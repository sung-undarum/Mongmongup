#!/usr/bin/env python3
"""
몽몽업 — 묶어 두는 글꼴을 unicode-range 조각으로 자른다.

한글 글꼴 하나는 2~5MB 이지만 발췌 한 장에 쓰이는 글자는 몇백 자다. 그래서
글꼴마다 KS X 1001 자주 쓰는 2,350자를 네 조각, 나머지 한글을 여덟 조각, 라틴·
자모·기호를 따로 잘라 둔다. 미리보기에서는 브라우저가 화면에 나온 글자의 조각만
받아 가고, PNG 로 내보낼 때는 그 장에 쓰인 글자가 든 조각만 SVG 에 심는다 —
저장 속도가 여기서 나온다.

    pip install fonttools brotli
    python3 tools/slice_fonts.py SRC_DIR           # 전부
    python3 tools/slice_fonts.py SRC_DIR pretendard # 하나만

SRC_DIR 에는 아래 FONTS 의 원본 파일이 있어야 한다(원본은 저장소에 넣지 않는다).
결과: fonts/<key>/<key>-<조각>.woff2 와 fonts/fonts.json
"""
from __future__ import annotations

import json
import sys
from multiprocessing import Pool
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "fonts"

OFL = "SIL Open Font License 1.1"

# key: (CSS family, 원본 파일, weight, 화면 이름, 분류, 라이선스)
FONTS = {
    "pretendard": ("MM Pretendard", "PretendardVariable.woff2", "45 920", "프리텐다드", "고딕",
                   {"name": OFL, "holder": "© 2021 Kil Hyung-jin (길형진)",
                    "url": "https://github.com/orioncactus/pretendard"}),
    "chosunmj": ("MM Chosun Myeongjo", "ChosunIlboMyeongjo.woff2", "400", "조선일보명조", "명조",
                 {"name": "조선일보 무료 배포 서체", "holder": "© ㈜조선일보",
                  "url": "https://www.chosun.com", "note": "무료 사용(상업 포함). 글꼴 자체의 판매·수정 배포 금지."}),
    "kopubdotum": ("MM KoPub Dotum", "KoPub_Dotum_Pro_Medium.otf", "400", "KoPub 돋움", "고딕",
                   {"name": "KoPubWorld 서체 사용 조건", "holder": "© 한국출판인회의(KOPUS)",
                    "url": "https://www.kopus.org", "note": "무료 사용(상업 포함). 글꼴 자체의 판매 금지."}),
    "kopubbatang": ("MM KoPub Batang", "KoPub_Batang_Pro_Medium.otf", "400", "KoPub 바탕", "명조",
                    {"name": "KoPubWorld 서체 사용 조건", "holder": "© 한국출판인회의(KOPUS)",
                     "url": "https://www.kopus.org", "note": "무료 사용(상업 포함). 글꼴 자체의 판매 금지."}),
    "galmuri": ("MM Galmuri", "Galmuri11.woff2", "400", "갈무리11", "픽셀",
                {"name": OFL, "holder": "© 2019- Minseo Lee (quiple)",
                 "url": "https://github.com/quiple/galmuri"}),
    "blackhansans": ("MM Black Han Sans", "BlackHanSans-Regular.ttf", "400", "검은고딕", "제목",
                     {"name": OFL, "holder": "© 2015 The Black Han Sans Project Authors (Zess Type)",
                      "url": "https://fonts.google.com/specimen/Black+Han+Sans"}),
}
CHOSUN_SERIES = [
    ("chosunsm", "ChosunSm/ChosunSm.TTF", "조선신명조", "명조"),
    ("chosunkm", "ChosunKm/ChosunKm.TTF", "조선굵은명조", "명조"),
    ("chosunsg", "ChosunSg/ChosunSg.TTF", "조선가는고딕", "고딕"),
    ("chosunkg", "ChosunKg/ChosunKg.TTF", "조선굵은고딕", "고딕"),
    ("chosunbg", "ChosunBg/ChosunBg.TTF", "조선견고딕", "제목"),
    ("chosungu", "ChosunGu/ChosunGu.TTF", "조선굴림체", "고딕"),
    ("chosungs", "ChosunGs/ChosunGs.TTF", "조선궁서체", "손글씨"),
    ("chosunlo", "ChosunLo/ChosunLo.TTF", "조선로고체", "제목"),
]
for key, src, label, cat in CHOSUN_SERIES:
    FONTS[key] = ("MM " + key, src, "400", label, cat,
                  {"name": "조선일보 무료 배포 서체", "holder": "© ㈜조선일보",
                   "url": "https://www.chosun.com", "note": "무료 사용(상업 포함). 글꼴 자체의 판매·수정 배포 금지."})


def ks_x_1001() -> list[int]:
    found = []
    for cp in range(0xAC00, 0xD7A4):
        try:
            chr(cp).encode("iso2022_kr")
            found.append(cp)
        except UnicodeEncodeError:
            pass
    assert len(found) == 2350, len(found)
    return found


COMMON = ks_x_1001()
_COMMON = set(COMMON)
RARE = [cp for cp in range(0xAC00, 0xD7A4) if cp not in _COMMON]


def chunks(seq, n):
    size = -(-len(seq) // n)
    return [seq[i:i + size] for i in range(0, len(seq), size)]


def pairs(cps):
    out = []
    for cp in sorted(cps):
        if out and cp == out[-1][1] + 1:
            out[-1][1] = cp
        else:
            out.append([cp, cp])
    return out


def given(path: Path):
    out = {}
    for name, spec in json.loads(path.read_text(encoding="utf-8")).items():
        cps = []
        for part in spec.replace("U+", "").split(","):
            part = part.strip()
            if not part:
                continue
            lo, _, hi = part.partition("-")
            cps.extend(range(int(lo, 16), int(hi or lo, 16) + 1))
        out[name] = cps
    return out


def plan(src_dir: Path, key: str, source: Path):
    have = set(TTFont(source, lazy=True).getBestCmap())
    written = src_dir / f"{key}-slices.json"
    if False and written.exists():
        slices = [(name, [cp for cp in cps if cp in have]) for name, cps in given(written).items()]
        taken = {cp for _, cps in slices for cp in cps}
        slices.append(("rest", sorted(cp for cp in have if cp not in taken and cp > 0x1F)))
        return [(n, c) for n, c in slices if c]

    def block(lo, hi):
        return [cp for cp in range(lo, hi + 1) if cp in have]

    def keep(cps):
        return [cp for cp in cps if cp in have]

    slices = [("latin", block(0x0000, 0x024F)), ("latin-ext", block(0x0250, 0x052F)),
              ("jamo", block(0x1100, 0x11FF) + block(0x3000, 0x303F) + block(0x3130, 0x318F)
               + block(0xA960, 0xA97F) + block(0xD7B0, 0xD7FF) + block(0xFF00, 0xFFEF)),
              ("kana", block(0x3040, 0x30FF) + block(0x3190, 0x33FF))]
    for i, part in enumerate(chunks(list(range(0x4E00, 0xA000)), 6), 1):
        slices.append((f"cjk-{i}", keep(part)))
    for i, part in enumerate(chunks(COMMON, 4), 1):
        slices.append((f"hangul-common-{i}", keep(part)))
    for i, part in enumerate(chunks(RARE, 8), 1):
        slices.append((f"hangul-rare-{i}", keep(part)))
    slices.append(("marks", block(0x2000, 0x2BFF)))
    taken = {cp for _, cps in slices for cp in cps}
    slices.append(("symbols", sorted(cp for cp in have if cp not in taken and cp > 0x1F)))
    return [(n, c) for n, c in slices if c]


def cut(job):
    key, source, out_dir, name, cps = job
    font = TTFont(source)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.hinting = False
    opts.desubroutinize = False
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=cps)
    sub.subset(font)
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{key}-{name}.woff2"
    font.save(path)
    return name, len(cps), path.stat().st_size


def build(src_dir: Path, key: str):
    family, filename, weight, label, cat, lic = FONTS[key]
    source = src_dir / filename
    if not source.exists():
        sys.exit(f"missing source: {source}")
    out_dir = OUT / key
    p = plan(src_dir, key, source)
    with Pool(4) as pool:
        done = pool.map(cut, [(key, source, out_dir, n, c) for n, c in p])
    total = sum(s for _, _, s in done)
    print(f"  {key}: {total / 1024:.0f} KB / {len(done)} slices", file=sys.stderr)
    return {
        "key": key, "family": family, "label": label, "cat": cat, "weight": weight,
        "license": lic,
        "slices": [n for n, c in p],
    }


def manifest_only(key):
    family, filename, weight, label, cat, lic = FONTS[key]
    names = sorted(f.stem[len(key) + 1:] for f in (OUT / key).glob(f"{key}-*.woff2"))
    return {"key": key, "family": family, "label": label, "cat": cat, "weight": weight,
            "license": lic, "slices": names}


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == "--manifest-only":
        ordered = [manifest_only(k) for k in FONTS if (OUT / k).exists()]
        (OUT / "fonts.json").write_text(json.dumps({"v": 2, "fonts": ordered}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print("wrote manifest", file=sys.stderr)
        return
    src_dir = Path(sys.argv[1]).resolve()
    keys = sys.argv[2:] or list(FONTS)
    manifest_path = OUT / "fonts.json"
    manifest = {k: manifest_only(k) for k in FONTS if (OUT / k).exists()}
    for key in keys:
        print(f"{key}…", file=sys.stderr)
        manifest[key] = build(src_dir, key)
    ordered = [manifest[k] for k in FONTS if k in manifest]
    manifest_path.write_text(json.dumps({"v": 2, "fonts": ordered}, ensure_ascii=False, separators=(",", ":")),
                             encoding="utf-8")
    print(f"wrote {manifest_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
