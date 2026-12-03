#!/bin/bash
# 먼백업 확장앱 업데이트 (맥) — 더블클릭하면 사이트에서 새 판을 받아 확장앱 폴더를 통째로 바꿉니다.
# 처음 한 번만 확장앱 폴더(manifest.json 이 든 폴더)를 물어보고 기억합니다.
URL="https://sung-undarum.github.io/Mongmongup/dist/mongmongup-extension.zip"
CONF="$HOME/.mongmongup-ext-folder"
NAME="먼백업"
pause() { echo; read -r -n 1 -p "아무 키나 누르면 닫힙니다…" _; echo; }
fail() { echo; echo "✗ $1"; pause; exit 1; }
isext() { [ -f "$1/manifest.json" ] && grep -q "\"short_name\": *\"$NAME\"" "$1/manifest.json"; }

DIR=""
[ -f "$CONF" ] && DIR="$(cat "$CONF")"
if ! isext "$DIR"; then
  echo "크롬에 ‘압축해제된 확장 프로그램’으로 불러온 먼백업 폴더를 이 창에 끌어다 놓고 Enter 를 누르세요:"
  read -r DIR
  DIR="$(printf '%s' "$DIR" | sed -e "s/^[[:space:]]*//" -e "s/[[:space:]]*$//" -e "s/^'//" -e "s/'$//" -e 's/^"//' -e 's/"$//' -e 's/\\ / /g')"
  DIR="${DIR%/}"
  isext "$DIR" || fail "먼백업 확장앱 폴더가 아니에요 (manifest.json 이 없거나 다른 확장이에요): $DIR"
  printf '%s' "$DIR" > "$CONF"
fi
OLD="$(grep -o '"version": *"[^"]*"' "$DIR/manifest.json" | grep -o '[0-9][0-9.]*')"
echo "확장앱 폴더: $DIR  (지금 v$OLD)"
TMP="$(mktemp -d)" || fail "임시 폴더를 못 만들었어요"
trap 'rm -rf "$TMP"' EXIT
echo "새 판 받는 중…"
curl -fsSL --retry 3 -o "$TMP/x.zip" "$URL?t=$(date +%s)" || fail "내려받지 못했어요 (인터넷 연결 확인)"
unzip -q "$TMP/x.zip" -d "$TMP/x" || fail "압축을 풀지 못했어요"
SRC="$TMP/x/mongmongup-extension"
isext "$SRC" || fail "받은 파일이 이상해요"
NEW="$(grep -o '"version": *"[^"]*"' "$SRC/manifest.json" | grep -o '[0-9][0-9.]*')"
find "$DIR" -mindepth 1 -maxdepth 1 -exec rm -rf {} + || fail "기존 파일을 지우지 못했어요"
cp -R "$SRC"/. "$DIR"/ || fail "새 파일을 넣지 못했어요"
echo
echo "✓ v$OLD → v$NEW 로 바꿨어요. 크롬이 1분 안에 스스로 다시 불러옵니다(안 되면 크롬 확장 프로그램 페이지에서 새로고침)."
pause
