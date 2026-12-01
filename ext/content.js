/* 먼백업 확장 — AI 사이트에서: 글을 긁으면 [바로 내보내기 · 편집 · 사이트로] 라벨이 뜬다 */
(function () {
  if (window.__mmContent) return;
  window.__mmContent = true;
  let host = null, root = null, box = null, cfg = { enabled: true, labels: { quick: true, edit: true, site: true }, pick: true, favs: [] }, clipNow = null, hideT = 0, themeNow = '';

  chrome.runtime.sendMessage({ type: 'labels' }).then(r => { if (r) cfg = r; }).catch(() => {});
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && ch.settings) chrome.runtime.sendMessage({ type: 'labels' }).then(r => { if (r) cfg = r; }).catch(() => {});
  });

  function ui() {
    if (host) return;
    host = document.createElement('mm-mongmongup');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;left:0;top:0;width:0;height:0';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' +
      ':host{all:initial}' +
      '.bar{position:fixed;display:flex;gap:4px;align-items:center;padding:4px;border-radius:12px;background:rgba(30,30,34,.94);' +
      'box-shadow:0 8px 28px rgba(0,0,0,.28);font:600 12.5px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#fff;' +
      'animation:in .14s ease-out;max-width:calc(100vw - 16px);flex-wrap:wrap}' +
      '@keyframes in{from{opacity:0;transform:translateY(4px)}}' +
      'button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px;border-radius:9px;color:#fff;white-space:nowrap}' +
      'button:hover{background:rgba(255,255,255,.14)}' +
      'button.pri{background:#0a84ff}button.pri:hover{background:#2a94ff}' +
      'button.x{width:26px;padding:0;justify-content:center;opacity:.6}' +
      '.mark{width:18px;height:18px;border-radius:6px;margin:0 3px 0 4px;background:conic-gradient(from 200deg,#8bb6ff,#ffc2d6,#ffe69a,#9ee6cf,#8bb6ff)}' +
      '.msg{padding:6px 8px;font-weight:500;line-height:1.45;max-width:300px}' +
      '.msg b{font-weight:700}' +
      '.sep{width:1px;height:18px;background:rgba(255,255,255,.2);margin:0 2px}' +
      'button.th{background:rgba(255,255,255,.1)}button.th:hover{background:rgba(255,255,255,.2)}button.th.def{box-shadow:inset 0 0 0 1.5px #0a84ff}' +
      'button.th b{color:#ffd43b;font-weight:700}' +
      '</style><div class="bar" hidden></div>';
    box = root.querySelector('.bar');
    (document.documentElement || document.body).appendChild(host);
    box.addEventListener('mousedown', e => e.preventDefault());   /* 라벨을 눌러도 선택이 풀리지 않게 */
  }
  function hide() { if (box) box.hidden = true; clipNow = null; themeNow = ''; }
  function place(rect) {
    const bw = box.offsetWidth || 300, bh = box.offsetHeight || 40;
    let x = Math.min(Math.max(8, rect.right - bw), innerWidth - bw - 8);
    let y = rect.bottom + 8;
    if (y + bh > innerHeight - 8) y = Math.max(8, rect.top - bh - 8);
    box.style.left = x + 'px'; box.style.top = y + 'px';
  }
  function btn(label, fn, cls) {
    const b = document.createElement('button'); if (cls) b.className = cls; b.textContent = label;
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(); });
    return b;
  }
  function show(rect) {
    ui();
    box.innerHTML = '';
    const m = document.createElement('span'); m.className = 'mark'; box.appendChild(m);
    if (cfg.labels.quick !== false) box.appendChild(btn('바로 내보내기', () => pickOrQuick(), 'pri'));
    if (cfg.labels.edit !== false) box.appendChild(btn('발췌 이미지 편집', () => send('edit')));
    if (cfg.labels.site !== false) box.appendChild(btn('발췌짤 사이트로', () => send('open-site')));
    box.appendChild(btn('✕', hide, 'x'));
    box.hidden = false;
    place(rect);
  }
  function note(html, buttons, ms) {
    ui();
    box.innerHTML = '';
    const m = document.createElement('span'); m.className = 'msg'; m.innerHTML = html; box.appendChild(m);
    (buttons || []).forEach(b => box.appendChild(b));
    box.hidden = false;
    clearTimeout(hideT);
    if (ms) hideT = setTimeout(hide, ms);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  /* 고른 글 → 표시 글 (기울임 = *지문*, 굵게 = **…**, 문단 = 줄바꿈) */
  function capture() {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const div = document.createElement('div');
    for (let i = 0; i < sel.rangeCount; i++) div.appendChild(sel.getRangeAt(i).cloneContents());
    let out = '';
    (function walk(n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/[ \t\r\n]+/g, ' '); return; }
      if (n.nodeType !== 1) return;
      const t = n.tagName;
      if (/^(SCRIPT|STYLE|BUTTON|SVG|NOSCRIPT|TEXTAREA|INPUT|MM-MONGMONGUP)$/.test(t)) return;
      if (n.getAttribute && (n.getAttribute('aria-hidden') === 'true' || n.hasAttribute('data-search-ignore'))) return;
      if (t === 'BR') { out += '\n'; return; }
      if (t === 'IMG') return;
      const block = /^(P|DIV|LI|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR|PRE|DETAILS|SUMMARY|UL|OL|TABLE)$/.test(t);
      if (block && out && !/\n$/.test(out)) out += '\n';
      const it = t === 'EM' || t === 'I';
      const bd = t === 'B' || t === 'STRONG';
      if (it) out += '*'; if (bd) out += '**';
      n.childNodes.forEach(walk);
      if (bd) out += '**'; if (it) out += '*';
      if (block && !/\n$/.test(out)) out += '\n';
    })(div);
    const text = out.replace(/\*\*\s*\*\*/g, '').replace(/(^|[^*])\*\s*\*(?!\*)/g, '$1').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) return null;
    return { text, title: document.title.replace(/\s*[|·\-–—]\s*[^|·\-–—]*$/, '').trim() || document.title, url: location.href };
  }

  async function send(type, extra) {
    const clip = clipNow || capture();
    if (!clip) { hide(); return; }
    try { await chrome.runtime.sendMessage(Object.assign({ type, clip }, extra || {})); } catch (e) { note('확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.', [], 3500); return; }
    hide();
  }
  /* ★ 테마가 둘 이상이면 먼저 고른다 */
  function pickOrQuick() {
    const favs = (cfg.pick !== false && cfg.favs) || [];
    if (favs.length < 2) { themeNow = favs.length === 1 ? favs[0].id : ''; quick(); return; }
    const clip = clipNow || capture();
    if (!clip) { hide(); return; }
    clipNow = clip;
    const bs = favs.map(f => {
      const b = btn('', () => { themeNow = f.id; quick(); }, 'th' + (f.id === cfg.quickTheme ? ' def' : ''));
      b.innerHTML = '<b>★</b>' + esc(f.name);
      return b;
    });
    bs.push(btn('✕', hide, 'x'));
    note('어느 테마로?', bs);
  }
  async function quick(noMissing) {
    const clip = clipNow || capture();
    if (!clip) { hide(); return; }
    clipNow = clip;
    note('이미지를 만드는 중…');
    let r;
    try { r = await chrome.runtime.sendMessage({ type: 'quick', clip, noMissing: !!noMissing, theme: themeNow }); }
    catch (e) { note('확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.', [], 3500); return; }
    if (r && r.need === 'choice') {
      note('<b>' + esc(r.themeName) + '</b> 테마는 프로필 사진이 들어갑니다.<br>사진이 없는 캐릭터: <b>' + esc(r.missing.slice(0, 6).join(', ')) + (r.missing.length > 6 ? ' 외' : '') + '</b>', [
        btn('프로필 사진 없이 내보내기', () => quick(true), 'pri'),
        btn('지금 설정', () => send('edit')),
        btn('✕', hide, 'x')
      ]);
      return;
    }
    if (r && r.error) { note('만들지 못했습니다 — ' + esc(r.error), [btn('✕', hide, 'x')], 6000); return; }
    note('저장했습니다' + (r && r.n > 1 ? ' (' + r.n + '장)' : '') + ' · 다운로드 폴더의 먼백업', [], 2600);
    clipNow = null; themeNow = '';
  }

  function editable(n) {
    for (let e = n && (n.nodeType === 1 ? n : n.parentElement); e; e = e.parentElement) {
      if (e.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.tagName)) return true;
    }
    return false;
  }
  function check() {
    if (!cfg.enabled) return;
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { if (box && !box.hidden && !box.querySelector('.msg')) hide(); return; }
    const txt = sel.toString().trim();
    if (txt.length < 2 || editable(sel.anchorNode)) return;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (!r.width && !r.height) return;
    clipNow = null;
    show(r);
  }
  document.addEventListener('mouseup', e => { if (host && e.composedPath().includes(host)) return; setTimeout(check, 10); }, true);
  document.addEventListener('keyup', e => { if (e.shiftKey || e.key === 'Shift') setTimeout(check, 10); }, true);
  let selT = 0;
  document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(() => { if (matchMedia('(pointer:coarse)').matches) check(); }, 450); });
  document.addEventListener('mousedown', e => { if (host && e.composedPath().includes(host)) return; if (box && !box.hidden && !box.querySelector('.msg')) hide(); }, true);
  window.addEventListener('scroll', () => { if (box && !box.hidden && !box.querySelector('.msg')) hide(); }, { passive: true });
})();
