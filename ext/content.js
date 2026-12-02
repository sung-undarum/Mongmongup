/* 먼백업 확장 — AI 사이트에서: 글을 긁으면 [바로 내보내기 · 텍스트 발췌 · 편집 · 사이트로 · 범위 지정] 라벨이 뜬다
   · 범위 지정: 시작점 · 끝점을 따로 드래그(또는 클릭)해서, 화면을 넘는 긴 글도 한 번에 고른다
   · 긴 글을 바로 내보내면: 한 장 / 응답마다 / N장 / 장 높이에 맞춰 — 어디서 잘리는지 보고 고친다 */
(function () {
  if (window.__mmContent) return;
  window.__mmContent = true;
  let host = null, root = null, box = null, hintEl = null, panel = null;
  let cfg = { enabled: true, labels: { quick: true, text: true, edit: true, site: true, range: true }, pick: true, favs: [], quickTheme: '' };
  let clipNow = null, hideT = 0, themeNow = '', breaksNow = null, rng = null;
  /* 라벨: 맨 위 [이미지 | 텍스트] (처음은 늘 이미지), 이미지에서 고른 ★ 테마, 텍스트의 방제 · 유저 이름 */
  let tabNow = 'img', themeSel = '', lastRect = null, lastRanged = false, rangeNow = null, profSeq = 0;
  const meta = { title: '', user: '', typed: {} };

  const loadCfg = () => chrome.runtime.sendMessage({ type: 'labels' }).then(r => { if (r) cfg = Object.assign(cfg, r, { labels: Object.assign({}, cfg.labels, r.labels || {}) }); }).catch(() => {});
  loadCfg();
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.settings) loadCfg(); });

  function ui() {
    if (host) return;
    host = document.createElement('mm-mongmongup');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;left:0;top:0;width:0;height:0';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' +
      ':host{all:initial}' +
      '*{box-sizing:border-box}[hidden]{display:none!important}' +
      '.bar,.hint,.pnl{font:600 12.5px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#fff}' +
      '.bar{position:fixed;display:flex;gap:4px;align-items:center;padding:4px;border-radius:12px;background:rgba(30,30,34,.94);' +
      'box-shadow:0 8px 28px rgba(0,0,0,.28);animation:in .14s ease-out;max-width:calc(100vw - 16px);flex-wrap:wrap}' +
      '@keyframes in{from{opacity:0;transform:translateY(4px)}}' +
      'button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px;border-radius:9px;color:#fff;white-space:nowrap}' +
      'button:hover{background:rgba(255,255,255,.14)}' +
      'button.pri{background:#0a84ff}button.pri:hover{background:#2a94ff}' +
      'button.x{width:26px;padding:0;justify-content:center;opacity:.6}' +
      'button.th{background:rgba(255,255,255,.1)}button.th:hover{background:rgba(255,255,255,.2)}button.th.def{box-shadow:inset 0 0 0 1.5px #0a84ff}' +
      'button.th b{color:#ffd43b;font-weight:700}' +
      '.mark{width:20px;height:20px;margin:0 3px 0 4px;background:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAFLUlEQVR42q2Xa4hVVRTHf2ufc+5jRkdnGh9ImqlpPoqMpAyKSMFeSFSC9kCiwiI/SB+CKPRbaF+il0FWRKF9UKIHhuKjyKCSmvA1pimipuZjfM3z3nPP3n1Y53ju3HndCx0Y7pl7z17rv9b/v/97HcE5QcQBPL3DPeuEF2zErVjqAGGQSwBHVZcTjy4R9jv4ZMM8WaffOpFVq5xpvY+6oMQXfo5HbQmicPDIAohAyYJn9NkhgQh4AZgASj1sDh1PbZzPVcE5WbKVr/PNLOy+QMmBEcGUrzXSu9rIQSGChgA6QvCNPjNkG8BisXWj8LsusDW6ysOyeKtbmqnns2InoUBQmdjGyUo2/S5jYOl0uHMM7LkA61qH4KoSiCPMDicodvCiL47lNsTh8IgrTcrtCCHvw/RGmDICxg2DxiyMzsMNwzXY/dfD8Xb45hgMCxQwQ9PhRSEWx3LfwawoREQQEYgsWKvtXjABHpwAExv6xrBO/4zA+GF6X20XBExUAITpvgg54sWFEozIatDnZsBdY3ondGXbwkjK+9h6CIxqQwScq5oNz0+CdZXg7rGaOGOgPkirEukrsos9Sk/Og1lN8PIt8N5eyPngSZVUgKrdOV302GTlOEluRJNXBita2HkKzvfo75FTLbxym8YqRBqvmstPSLEOukINYOkdoLL6wMATk8v6GIO4Z5wK9O098G8XDA/0+yE7IPHe/vGUVlSeryOE749DaPs6YHnsBMS0RnhzLsxuhivF1EMGBWAd1PsKoPViuv8Tem5uVLNxqaGoNioVFa9rysLKObBoinY16agMBCBpc9HCnxfSJADDMzCpoXfCQSuSeK3AM9NgRayL9lA7VEmnX2aT+AaOXunLe/n2sw7aemBkVrUw0FmRWPa946A5B18dhRMdujbnp1vVlO/zbAygrae395ffn+uGt1pSTQymsYSSGU3wxhxYPVfpLJRUa70AEHfgUgF+P5eCqqxqVB5evR3q/KHpuEaJU8BNOXhyamxY9APAxVvsh39SH+ivqlF5arskpetk+wAiTCrO+3DoMvxxXlH252iuhtyJm17sgQ/3w/rD6p7W9QOgvG2bjgxsItUeOonq24uwugW+O5aeF/12IEFc58PBS7DtpAaIXG0dd3FyT+BUJ6zcDUcuQ3N+EB/oD8SGw3C2SwNVe8IlLfcEdp+F13+FE+16vpRslQAST+gowgf74uQyNPeJcEMLn/8Fa1qgu6S6GqiLpj/+EzerD2BvG3zUmtryQImTtfvb4LVfYNNRNRx/iKPZr6y8M9RPTxR5yeqU1J8rJv+beEL+8m8dzXAwIlOddvyKYZFlM3XU/um0VvPIRFg2K61eykAknwcuassPXtIjWGoQ7jUAyTw4eQTcNBLmj4djV/UgKjelth64Lqc8+wa2n4R390LWS6uuYSTDOCgk5YiocH47qz9Oaki5PdOpglyxS1UdGK1+ywm9z3m1b1cg8gUOeAGzSwVc1mDOdSuPd4zWJ853w7fH4OczcLWoVa9pgYU36ul2vF3FVktyB9bLQFTkkC+w1gR8TEHfigIDgaQj2Tt7dEZoyurc72JQa/dpZ+r82loeI4j8DEFUZK2scs4c3sLm/Cge6D5PyQnGGMzjk7TCXaf7moiUDR62lsodDkdU14zf3cbOqVkWCM7Jou00ZIQNXo6HbFFfTjtD3Q15r7bDZ9CXgAC8DIQFtoUhizcu4JKUv54v2eFe8oTnrWWmsWQciP1/sjsxhOLRiuPT9fN4H8ThnPwHhEEwQT0eW84AAAAASUVORK5CYII=) center/contain no-repeat}' +
      '.msg{padding:6px 8px;font-weight:500;line-height:1.45;max-width:300px}' +
      /* 여러 줄 라벨 */
      '.bar.lb{flex-direction:column;align-items:stretch;gap:5px;padding:6px;width:min(410px,calc(100vw - 16px))}' +
      '.r{display:flex;flex-wrap:wrap;gap:4px;align-items:center;min-width:0}.r .sp{flex:1 1 auto}' +
      '.tabs{display:inline-flex;gap:2px;padding:2px;border-radius:9px;background:rgba(255,255,255,.1)}' +
      '.tabs button{height:24px;padding:0 12px;border-radius:7px;color:#c7c7cc;font-size:12px}.tabs button.on{background:#3a3a40;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3)}' +
      '.lab{font-size:11px;color:#a1a1aa;font-weight:600;margin:0 2px 0 4px;white-space:nowrap}' +
      '.chip{height:24px;padding:0 9px;border-radius:99px;background:rgba(255,255,255,.1);font-size:11.5px;font-weight:600}.chip:hover{background:rgba(255,255,255,.2)}' +
      '.chip.on{background:rgba(10,132,255,.28);box-shadow:inset 0 0 0 1.5px #0a84ff}.chip b{color:#ffd43b;font-weight:700}' +
      '.who{height:24px;padding:0 9px 0 3px;border-radius:99px;background:rgba(255,255,255,.1);font-size:11.5px;font-weight:600;gap:5px}.who:hover{background:rgba(255,255,255,.2)}' +
      '.who img,.who i{width:18px;height:18px;border-radius:99px;flex:0 0 18px;object-fit:cover;display:grid;place-items:center;font-style:normal;font-size:9px;color:#fff}' +
      '.who.miss i{box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.55);background:transparent!important;color:#c7c7cc}' +
      '.dim2{font-size:11px;color:#8e8e93;font-weight:500;padding:0 4px}' +
      '.inp{all:unset;box-sizing:border-box;height:26px;padding:0 8px;border-radius:7px;background:rgba(255,255,255,.1);color:#fff;font:500 12px/26px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;min-width:0;flex:1 1 90px;cursor:text}' +
      '.inp:focus{box-shadow:inset 0 0 0 1.5px #0a84ff}.inp::placeholder{color:#8e8e93}' +
      '.saved{display:flex;gap:10px;align-items:center;padding:4px;font-weight:500;line-height:1.45}.saved small{color:#a1a1aa;font-size:11px}.saved small.warn{color:#ffd43b}' +
      '.shot{display:block;max-width:120px;max-height:150px;border-radius:6px;box-shadow:0 0 0 1px rgba(255,255,255,.15)}' +
      '.msg b{font-weight:700}' +
      '.sep{width:1px;height:18px;background:rgba(255,255,255,.2);margin:0 2px}' +
      /* 범위 지정 안내 */
      '.hint{position:fixed;left:50%;top:14px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:5px 5px 5px 14px;border-radius:99px;' +
      'background:rgba(30,30,34,.95);box-shadow:0 8px 28px rgba(0,0,0,.3);font-weight:500;max-width:calc(100vw - 20px)}' +
      '.hint b{font-weight:700;color:#7cc0ff}.hint i{font-style:normal;opacity:.6;font-size:11.5px}' +
      /* 나누기 창 */
      '.dim{position:fixed;inset:0;background:rgba(0,0,0,.28)}' +
      '.pnl{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));max-height:min(720px,calc(100vh - 40px));' +
      'display:flex;flex-direction:column;background:#1f1f23;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.45);overflow:hidden;font-weight:500}' +
      '.ph{padding:16px 18px 10px;line-height:1.4}.ph b{font-size:15px;font-weight:700;display:block}.ph small{display:block;margin-top:3px;color:#a1a1aa;font-size:12px}' +
      '.seg{display:flex;gap:2px;margin:0 18px;padding:2px;background:rgba(255,255,255,.08);border-radius:10px;flex-wrap:wrap}' +
      '.seg button{flex:1 1 auto;justify-content:center;height:30px;font-size:12px;color:#c7c7cc;padding:0 8px}.seg button.on{background:#3a3a40;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3)}' +
      '.nrow{display:flex;align-items:center;gap:6px;margin:8px 18px 0;color:#c7c7cc;font-size:12px}.nrow button{width:30px;padding:0;justify-content:center;background:rgba(255,255,255,.1);font-size:15px}.nrow b{min-width:22px;text-align:center;color:#fff;font-size:14px}' +
      '.list{margin:10px 0 0;padding:4px 12px 8px;overflow:auto;flex:1 1 auto;border-top:1px solid rgba(255,255,255,.08)}' +
      '.pg{font-size:10.5px;color:#7cc0ff;font-weight:700;margin:10px 6px 4px;letter-spacing:.02em}' +
      '.pr{display:flex;gap:8px;padding:4px 8px;border-radius:8px;line-height:1.45;font-size:12.5px;color:#e5e5ea}' +
      '.pr .w{flex:0 0 auto;max-width:5.5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#a1a1aa;font-weight:600}' +
      '.pr .t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.cut{display:flex;height:12px;width:100%;padding:0;justify-content:center;align-items:center;border-radius:6px;font-size:10.5px;color:transparent;position:relative}' +
      '.cut::before{content:"";position:absolute;left:8px;right:8px;top:50%;border-top:1px dashed rgba(255,255,255,.0)}' +
      '.cut:hover{color:#a1a1aa}.cut:hover::before{border-top-color:rgba(255,255,255,.25)}' +
      '.cut span{position:relative;background:#1f1f23;padding:0 6px}' +
      '.cut.on{height:22px;color:#ffd43b}.cut.on::before{border-top:1.5px dashed #ffd43b}' +
      '.pf{display:flex;align-items:center;gap:6px;padding:12px 14px 14px 18px;border-top:1px solid rgba(255,255,255,.08)}' +
      '.pf .n{flex:1 1 auto;color:#c7c7cc;font-size:12.5px}.pf .n b{color:#fff}' +
      '</style><div class="bar" hidden></div>';
    box = root.querySelector('.bar');
    (document.documentElement || document.body).appendChild(host);
    box.addEventListener('mousedown', e => { const t = e.composedPath()[0]; if (t && t.tagName === 'INPUT') return; e.preventDefault(); });   /* 라벨을 눌러도 선택이 풀리지 않게 (입력 칸만 빼고) */
  }
  function hide() { if (box) { box.hidden = true; box.className = 'bar'; } clipNow = null; themeNow = ''; breaksNow = null; rangeNow = null; clearHL(); }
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
  function row(cls) { const r = document.createElement('div'); r.className = 'r' + (cls ? ' ' + cls : ''); box.appendChild(r); return r; }
  function el2(tag, cls, html) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function show(rect, ranged, keepTab) {
    ui();
    if (!keepTab) tabNow = 'img';
    clearTimeout(hideT);   /* 앞서 띄운 알림의 ‘잠시 뒤 닫기’ 가 새 라벨을 닫지 않게 */
    lastRect = rect; lastRanged = !!ranged;
    box.innerHTML = ''; box.className = 'bar lb';
    /* 맨 위: [이미지 | 텍스트] */
    const top = row();
    top.appendChild(el2('span', 'mark'));
    const tabs = el2('span', 'tabs');
    [['img', '이미지'], ['txt', '텍스트']].forEach(t => tabs.appendChild(btn(t[1], () => { if (tabNow === t[0]) return; clipNow = clipNow || capture(); tabNow = t[0]; show(lastRect, lastRanged, true); }, tabNow === t[0] ? 'on' : '')));
    top.appendChild(tabs);
    top.appendChild(el2('span', 'sp'));
    top.appendChild(btn('✕', hide, 'x'));
    if (tabNow === 'img') imgRows(ranged); else txtRows(ranged);
    box.hidden = false;
    place(rect);
  }
  /* 이미지: ★ 테마 고르기 · 글에서 찾은 프로필(누르면 고치기) · 내보내기 */
  function imgRows(ranged) {
    const L = cfg.labels || {}, favs = (cfg.pick !== false && cfg.favs) || [];
    if (!themeSel || !favs.some(f => f.id === themeSel)) themeSel = favs.some(f => f.id === cfg.quickTheme) ? cfg.quickTheme : (favs[0] ? favs[0].id : '');
    if (favs.length > 1) {
      const r = row(); r.appendChild(el2('span', 'lab', '테마'));
      favs.forEach(f => { const c = btn('', () => { themeSel = f.id; show(lastRect, lastRanged, true); }, 'chip' + (f.id === themeSel ? ' on' : '')); c.innerHTML = '<b>★</b> ' + esc(f.name); r.appendChild(c); });
    }
    const pr = row(); pr.appendChild(el2('span', 'lab', '프로필')); pr.appendChild(el2('span', 'dim2', '읽는 중…'));
    loadProfiles(pr);
    const a = row();
    if (L.quick !== false) a.appendChild(btn('바로 내보내기', () => { themeNow = themeSel; breaksNow = null; quick(); }, 'pri'));
    if (L.edit !== false) a.appendChild(btn('편집', () => send('edit', { theme: themeSel })));
    if (L.site !== false) a.appendChild(btn('사이트로', () => send('open-site', { theme: themeSel })));
    if (L.range !== false) { a.appendChild(el2('span', 'sep')); a.appendChild(btn(ranged ? '다시 지정' : '범위 지정', rangeBegin)); }
  }
  async function loadProfiles(r) {
    const seq = ++profSeq, clip = clipNow || capture();
    if (!clip) { r.lastChild.textContent = '고른 글이 없습니다'; return; }
    clipNow = clip;
    let a = null;
    try { a = await chrome.runtime.sendMessage({ type: 'analyze', clip, theme: themeSel }); } catch (e) { a = null; }
    if (seq !== profSeq || !r.isConnected) return;
    r.lastChild.remove();
    const chips = (a && a.chips) || [];
    if (!chips.length) { r.appendChild(el2('span', 'dim2', a && a.error ? '읽지 못했습니다' : '글에서 찾은 화자가 없습니다')); return; }
    chips.slice(0, 8).forEach(c => {
      const miss = a.avatar && c.missing;
      const b = btn('', () => send('edit', { theme: themeSel, prof: c.name }), 'who' + (miss ? ' miss' : ''));
      b.innerHTML = (c.av ? '<img alt="" src="' + c.av + '">' : '<i style="background:' + esc(c.color || '#636366') + '">' + esc(c.ini || '') + '</i>') + esc(c.name);
      b.title = c.name + (miss ? ' — 프로필 사진 없음' : '') + ' · 눌러서 프로필 고치기';
      r.appendChild(b);
    });
    if (chips.length > 8) r.appendChild(el2('span', 'dim2', '외 ' + (chips.length - 8)));
  }
  /* 텍스트: 방제 · 유저 이름을 채워 텍스트 발췌기로 */
  function txtRows(ranged) {
    const L = cfg.labels || {};
    const mk = (k, ph) => {
      const i = document.createElement('input'); i.className = 'inp'; i.placeholder = ph; i.value = meta[k] || ''; i.dataset.k = k;
      i.addEventListener('input', () => { meta[k] = i.value; meta.typed[k] = true; });
      ['keydown', 'keyup', 'keypress'].forEach(ev => i.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') sendText(); }));
      return i;
    };
    const r1 = row(); r1.appendChild(el2('span', 'lab', '방제')); r1.appendChild(mk('title', '방 제목'));
    const r2 = row(); r2.appendChild(el2('span', 'lab', '유저')); r2.appendChild(mk('user', '내 이름 (유저)'));
    const a = row();
    if (L.text !== false) a.appendChild(btn('텍스트 발췌기로', sendText, 'pri'));
    if (L.range !== false) { a.appendChild(el2('span', 'sep')); a.appendChild(btn(ranged ? '다시 지정' : '범위 지정', rangeBegin)); }
    loadMeta();
  }
  function fillMeta() { if (!box) return; box.querySelectorAll('input.inp').forEach(i => { const k = i.dataset.k; if (!meta.typed[k] && document.activeElement !== host) i.value = meta[k] || ''; }); }
  async function loadMeta() {
    const m = await pageMeta().catch(() => ({}));
    if (!meta.typed.title && m.title) meta.title = m.title;
    if (!meta.typed.user && m.user) meta.user = m.user;
    fillMeta();
  }
  async function sendText() {
    const base = clipNow || capture();
    if (!base) { hide(); return; }
    const clip = Object.assign({}, base);
    const crack = rangeNow && crackHtml(rangeNow, meta.title || base.title);
    if (crack) clip.html = crack;
    clip.title = (meta.title || base.title || '').trim();
    clip.user = (meta.user || '').trim();
    try { if (clip.user) await chrome.runtime.sendMessage({ type: 'txmeta-set', host: location.hostname, user: clip.user }); } catch (e) { }
    clipNow = clip;
    send('text');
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

  /* 고른 글 → 표시 글 (기울임 = *지문*, 굵게 = **…**, 문단 = 줄바꿈) + 서식째 HTML (텍스트 발췌가 응답 · 화자를 나눌 때 씀) */
  /* 줄바꿈: 화면에 보이는 것만 남긴다.
     글자 노드의 \n 은 white-space 가 pre · pre-wrap · pre-line 일 때만 진짜 줄바꿈이고,
     보통 문단 안의 \n(소스 줄맞춤)은 띄어쓰기 — 그대로 넘기면 한 문장이 두 줄로 쪼개진다 */
  const nlCache = new WeakMap();
  function keepNL(t) {
    const p = t.parentElement; if (!p) return false;
    if (nlCache.has(p)) return nlCache.get(p);
    let v = false;
    try { const cs = getComputedStyle(p); v = /^(preserve|preserve-breaks|break-spaces)$/.test(cs.whiteSpaceCollapse || '') || /^(pre|pre-wrap|pre-line|break-spaces)$/.test(cs.whiteSpace || ''); } catch (e) { v = false; }
    nlCache.set(p, v); return v;
  }
  /* 범위에 걸린 원본 글자 노드들(문서 순서) — 복제본의 글자 노드와 하나씩 짝이 맞는다 */
  function nlMap(range) {
    const out = [];
    try {
      const root = range.commonAncestorContainer;
      if (root.nodeType === 3) return [keepNL(root)];
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) if (range.intersectsNode(t)) out.push(keepNL(t));
    } catch (e) { return null; }
    return out;
  }
  function fixNL(frag, map) {
    const w = document.createTreeWalker(frag, NodeFilter.SHOW_TEXT), ts = [];
    for (let t = w.nextNode(); t; t = w.nextNode()) ts.push(t);
    const ok = !!map && map.length === ts.length;
    ts.forEach((t, i) => {
      const v = t.nodeValue; if (!/[\r\n]/.test(v)) return;
      t.nodeValue = ok && map[i] ? v.replace(/\r\n?/g, '\n') : v.replace(/[ \t]*[\r\n]+[ \t]*/g, ' ');
    });
  }
  /* 고른 범위의 처음 · 끝에 걸린 빈 문단 · 빈 줄(앞 문단 끝에서 시작했거나 다음 문단 첫머리에서 끝난 경우) */
  function trimEdges(el) {
    const empty = n => n.nodeType === 3 ? !n.nodeValue.trim() : n.nodeType === 1 ? (n.tagName === 'BR' || (!n.textContent.trim() && !n.querySelector('img,br,hr'))) : true;
    for (const side of ['firstChild', 'lastChild']) {
      let host = el;
      for (let d = 0; host && d < 12; d++) {
        while (host[side] && empty(host[side]) && !(host[side].nodeType === 1 && /^(IMG|HR)$/.test(host[side].tagName))) host[side].remove();
        const c = host[side];
        if (!c) break;
        if (c.nodeType === 3) { c.nodeValue = side === 'firstChild' ? c.nodeValue.replace(/^\s+/, '') : c.nodeValue.replace(/\s+$/, ''); break; }
        host = c;
      }
    }
  }
  function capture() {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const div = document.createElement('div');
    let map = [];
    for (let i = 0; i < sel.rangeCount; i++) { const r = sel.getRangeAt(i); const m = nlMap(r); map = map && m ? map.concat(m) : null; div.appendChild(r.cloneContents()); }
    fixNL(div, map);
    try { rangeNow = sel.getRangeAt(0).cloneRange(); } catch (e) { rangeNow = null; }
    let out = '';
    (function walk(n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/[ \t]+/g, ' '); return; }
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
    /* 고른 곳을 감싼 상자들(누가 보낸 말인지 표시가 붙은)도 껍데기만 함께 */
    let html = '';
    try {
      let wrap = div, a = sel.getRangeAt(0).commonAncestorContainer;
      if (a && a.nodeType !== 1) a = a.parentElement;
      for (let d = 0; a && a !== document.body && a !== document.documentElement && d < 30; a = a.parentElement, d++) {
        const c = a.cloneNode(false); c.removeAttribute('id'); c.appendChild(wrap.nodeName === 'DIV' && wrap === div ? div : wrap); wrap = c;
      }
      html = wrap === div ? div.innerHTML : wrap.outerHTML;
      if (html.length > 6e6) html = '';
    } catch (e) { html = ''; }
    return { text, html, title: document.title.replace(/\s*[|·\-–—]\s*[^|·\-–—]*$/, '').trim() || document.title, url: location.href };
  }

  /* ---------- 방제 · 유저 이름 ----------
     wrtn 채팅: 방 정보(사이트가 쓰는 것과 같은 요청 · 같은 토큰 쿠키)의 제목 · 내 프로필 이름, 안 되면 문서 제목.
     다른 사이트: 문서 제목에서 사이트 이름을 뗀 것. 유저 이름은 이 사이트에서 마지막으로 쓴 이름 */
  const isCrack = /(^|\.)wrtn\.ai$/.test(location.hostname);
  function cookie(n) { const m = String(document.cookie || '').match(new RegExp('(?:^|;\\s*)' + n + '=([^;]*)')); if (!m) return ''; try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
  function crackRoute() {
    const p = String(location.pathname || ''); let m;
    if ((m = p.match(/^\/stories\/([^/]+)\/episodes\/([^/?#]+)/))) return { id: m[2], chat: '/v3/chats/' + m[2] };
    if ((m = p.match(/^\/characters\/([^/]+)\/chats\/([^/?#]+)/))) return { id: m[2], chat: '/character-chats/' + m[2] };
    if ((m = p.match(/^\/u\/([^/]+)\/c\/([^/?#]+)/))) return { id: m[2], chat: '/v3/chats/' + m[2] };
    return null;
  }
  const crackInfo = {};
  async function crackChat(r) {
    if (crackInfo[r.id]) return crackInfo[r.id];
    const h = { 'wrtn-locale': 'ko-KR' }, a = cookie('access_token'), rf = cookie('refresh_token');
    if (a) h.Authorization = 'Bearer ' + a; if (rf) h.Refresh = rf;
    const res = await fetch('https://crack-api.wrtn.ai/character-chat' + r.chat, { headers: h, credentials: 'include' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const b = await res.json(); const o = b && typeof b === 'object' && 'data' in b ? b.data : b;
    return (crackInfo[r.id] = o || {});
  }
  function docTitle() {
    const t = String(document.title || '').replace(/\s*[|·\-–—]\s*(\uD06C\uB799|crack|wrtn|\uB93C\uD2BC)\s*$/i, '').replace(/\s*[|·\-–—]\s*[^|·\-–—]{1,20}$/, '').trim();
    return /^(\uD06C\uB799|crack)$/i.test(t) ? '' : t;
  }
  async function pageMeta() {
    const out = { title: docTitle(), user: '' };
    try { const r = await chrome.runtime.sendMessage({ type: 'txmeta-get', host: location.hostname }); if (r && r.user) out.user = r.user; } catch (e) { }
    if (isCrack) {
      const r = crackRoute();
      if (r) {
        try {
          const o = await crackChat(r);
          const t = String(o.title || (o.story && o.story.name) || (o.character && o.character.name) || o.name || '').trim();
          const u = String((o.chatProfile && o.chatProfile.name) || (o.userChatProfile && o.userChatProfile.name) || (o.profile && o.profile.name) || '').trim();
          if (!out.title && t) out.title = t;
          if (u) out.user = u;
        } catch (e) { /* 방 정보를 못 받아도 문서 제목으로 */ }
      }
    }
    return out;
  }
  /* wrtn 채팅: 고른 범위에 걸친 메시지마다 한 덩어리(유저 / 캐릭터) — 메시지끼리 붙지 않고, 처음 · 끝 메시지는 고른 곳까지만.
     텍스트 발췌기가 덩어리마다 화자를 나눈다 */
  function crackHtml(range, title) {
    if (!isCrack || !range) return '';
    let nodes = [];
    try { nodes = Array.from(document.querySelectorAll('[data-search-message-id]')).filter(n => { const id = n.getAttribute('data-search-message-id') || ''; return id && !/^(temp|error-message)/.test(id) && !(n.parentElement && n.parentElement.closest('[data-search-message-id]')); }); } catch (e) { return ''; }
    const picked = nodes.filter(n => { try { return range.intersectsNode(n); } catch (e) { return false; } });
    if (!picked.length) return '';
    const out = [];
    picked.forEach((n, i) => {
      const r = document.createRange(); r.selectNodeContents(n);
      try {
        if (range.compareBoundaryPoints(Range.START_TO_START, r) > 0) r.setStart(range.startContainer, range.startOffset);
        if (range.compareBoundaryPoints(Range.END_TO_END, r) < 0) r.setEnd(range.endContainer, range.endOffset);
      } catch (e) { }
      const m = nlMap(r);
      const d = document.createElement('div'); d.appendChild(r.cloneContents());
      fixNL(d, m);
      d.querySelectorAll('script,style,noscript,template,svg,canvas,iframe,video,audio,input,textarea,select,button,[role=button],[data-search-ignore],img,mm-mongmongup').forEach(x => x.remove());
      d.querySelectorAll('details').forEach(x => x.setAttribute('open', ''));
      d.querySelectorAll('[hidden],[aria-hidden]').forEach(x => { x.removeAttribute('hidden'); x.removeAttribute('aria-hidden'); });
      trimEdges(d);
      if (!d.textContent.replace(/\s+/g, '')) return;
      const owner = /(^|\s)items-end(\s|$)/.test(String(n.className || '')) ? 'user' : 'character';
      out.push('<div class="rofan-block" data-block-id="selected-' + i + '-' + owner + '" data-owner="' + owner + '" data-kind="html">' + d.innerHTML + '</div>');
    });
    if (!out.length) return '';
    return '<main data-rofan-export="selection-dom"><h1>' + esc(title || '') + '</h1>' + out.join('') + '</main>';
  }

  async function send(type, extra) {
    const clip = clipNow || capture();
    if (!clip) { hide(); return; }
    try { await chrome.runtime.sendMessage(Object.assign({ type, clip }, extra || {})); } catch (e) { note('확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.', [], 3500); return; }
    hide();
  }
  async function quick(noMissing) {
    const clip = clipNow || capture();
    if (!clip) { hide(); return; }
    clipNow = clip;
    /* 긴 글이면 먼저 어디서 나눌지 */
    if (breaksNow === null && !noMissing) {
      note('글 길이를 재는 중…');
      let p = null;
      try { p = await chrome.runtime.sendMessage({ type: 'plan', clip, theme: themeNow }); } catch (e) { p = null; }
      if (p && p.long && p.paras && p.paras.length > 1) { splitPanel(p); return; }
      breaksNow = [];
    }
    note('이미지를 만드는 중…');
    let r;
    try { r = await chrome.runtime.sendMessage({ type: 'quick', clip, noMissing: !!noMissing, theme: themeNow, breaks: breaksNow }); }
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
    /* 작게 미리보기 — 이렇게 저장됐습니다 */
    note('<div class="saved">' + (r && r.thumb ? '<img class="shot" alt="" src="' + r.thumb + '">' : '') +
      '<span>이렇게 저장했습니다' + (r && r.n > 1 ? ' (' + r.n + '장 중 첫 장)' : '') + '<br><small>' + esc((r && r.where) || '다운로드/먼백업_이미지') + (r && r.w ? ' · ' + r.w + '×' + r.h : '') + '</small>' +
      (r && r.dirPerm ? '<br><small class="warn">고른 폴더(' + esc(r.dirPerm) + ')에 쓸 권한이 끊겨 다운로드 폴더에 저장했습니다</small>' : '') + '</span></div>',
      (r && r.dirPerm ? [btn('폴더 다시 잇기', () => { try { chrome.runtime.sendMessage({ type: 'open-manage' }); } catch (e) { } hide(); })] : []).concat([btn('✕', hide, 'x')]), r && r.dirPerm ? 15000 : 8000);
    clipNow = null; themeNow = ''; breaksNow = null; clearHL();
  }

  /* ---------- 긴 글 나누기 창 ---------- */
  function splitPanel(P) {
    ui();
    box.hidden = true;
    const paras = P.paras, H = paras.map(p => Math.max(1, +p.h || 1)), N = paras.length;
    const usable = Math.max(1, (P.total || H.reduce((a, b) => a + b, 0)) - (P.top || 0));
    const guess = Math.max(2, Math.min(10, Math.round(usable / Math.max(600, (P.pageW || 1080) * 1.25))));
    const hasResp = Array.isArray(P.resp) && new Set(P.resp).size > 1;
    let mode = P.fit && P.fit.length ? 'fit' : hasResp ? 'resp' : 'n', n = guess, cuts = new Set();
    const keyIdx = {}; paras.forEach((p, i) => { keyIdx[p.k] = i; });
    function compute() {
      cuts = new Set();
      if (mode === 'resp') for (let i = 0; i < N - 1; i++) { if (P.resp[i] !== P.resp[i + 1]) cuts.add(i); }
      else if (mode === 'fit') (P.fit || []).forEach(k => { if (keyIdx[k] != null) cuts.add(keyIdx[k]); });
      else if (mode === 'n') {
        const tot = H.reduce((a, b) => a + b, 0), target = tot / n; let acc = 0, k = 1;
        for (let i = 0; i < N - 1 && cuts.size < n - 1; i++) { acc += H[i]; if (acc >= target * k) { cuts.add(i); k++; } }
      }
    }
    compute();
    const wrap = document.createElement('div');
    const dim = document.createElement('div'); dim.className = 'dim';
    const pnl = document.createElement('div'); pnl.className = 'pnl';
    wrap.appendChild(dim); wrap.appendChild(pnl);
    root.appendChild(wrap); panel = wrap;
    const close = () => { wrap.remove(); panel = null; };
    dim.addEventListener('click', () => { close(); hide(); });
    function paint() {
      pnl.innerHTML = '';
      const ph = document.createElement('div'); ph.className = 'ph';
      ph.innerHTML = '<b>긴 글이에요 — 어떻게 나눌까요?</b><small>' + esc(P.themeName || '') + ' · 문단 ' + N + '개 · 사이를 누르면 자르는 곳을 더하거나 뺍니다</small>';
      pnl.appendChild(ph);
      const seg = document.createElement('div'); seg.className = 'seg';
      const opts = [['one', '한 장으로']].concat(hasResp ? [['resp', '응답마다']] : []).concat([['n', '장 수로']]).concat(P.fit && P.fit.length ? [['fit', '장 높이에 맞춰']] : []);
      if (mode === 'custom') opts.push(['custom', '직접']);
      opts.forEach(o => { const b = btn(o[1], () => { mode = o[0]; if (mode !== 'custom') compute(); paint(); }, mode === o[0] ? 'on' : ''); seg.appendChild(b); });
      pnl.appendChild(seg);
      if (mode === 'n') {
        const r = document.createElement('div'); r.className = 'nrow';
        r.appendChild(document.createTextNode('장 수'));
        r.appendChild(btn('−', () => { n = Math.max(2, n - 1); compute(); paint(); }));
        const v = document.createElement('b'); v.textContent = n; r.appendChild(v);
        r.appendChild(btn('+', () => { n = Math.min(20, n + 1); compute(); paint(); }));
        r.appendChild(document.createTextNode('— 문단 높이를 재서 고르게'));
        pnl.appendChild(r);
      }
      const list = document.createElement('div'); list.className = 'list';
      let page = 1;
      const pg = () => { const g = document.createElement('div'); g.className = 'pg'; g.textContent = page + '장'; list.appendChild(g); };
      pg();
      paras.forEach((p, i) => {
        const row = document.createElement('div'); row.className = 'pr';
        row.innerHTML = '<span class="w">' + esc(p.w || (p.u ? '유저' : '')) + '</span><span class="t">' + esc(p.t || '') + '</span>';
        list.appendChild(row);
        if (i < N - 1) {
          const on = cuts.has(i);
          const c = btn('', () => { if (cuts.has(i)) cuts.delete(i); else cuts.add(i); mode = 'custom'; paint(); }, 'cut' + (on ? ' on' : ''));
          c.innerHTML = '<span>' + (on ? '✂ 여기서 자름' : '＋ 여기서 자르기') + '</span>';
          list.appendChild(c);
          if (on) { page++; pg(); }
        }
      });
      pnl.appendChild(list);
      const pf = document.createElement('div'); pf.className = 'pf';
      const cnt = document.createElement('span'); cnt.className = 'n'; cnt.innerHTML = '모두 <b>' + (cuts.size + 1) + '장</b>'; pf.appendChild(cnt);
      pf.appendChild(btn('취소', () => { close(); hide(); }));
      pf.appendChild(btn('이대로 내보내기', () => {
        breaksNow = Array.from(cuts).sort((a, b) => a - b).map(i => paras[i].k);
        close(); quick();
      }, 'pri'));
      pnl.appendChild(pf);
    }
    paint();
  }

  /* ---------- 범위 지정: 시작점 → 끝점 ---------- */
  function hlStyle() {
    if (document.getElementById('mm-hl-style')) return;
    const s = document.createElement('style'); s.id = 'mm-hl-style';
    s.textContent = '::highlight(mm-pick){background-color:rgba(10,132,255,.24)}::highlight(mm-start){background-color:rgba(255,196,0,.55)}';
    (document.head || document.documentElement).appendChild(s);
  }
  function setHL(name, r) { try { if (window.CSS && CSS.highlights && window.Highlight) { hlStyle(); CSS.highlights.set(name, new Highlight(r)); } } catch (e) { } }
  function clearHL() { try { if (window.CSS && CSS.highlights) { CSS.highlights.delete('mm-pick'); CSS.highlights.delete('mm-start'); } } catch (e) { } }
  function hint(html) {
    ui();
    if (!hintEl) { hintEl = document.createElement('div'); hintEl.className = 'hint'; root.appendChild(hintEl); }
    hintEl.innerHTML = '<span>' + html + '</span>';
    hintEl.appendChild(btn('그만두기', rangeEnd, 'x'));
    hintEl.lastChild.style.width = 'auto'; hintEl.lastChild.style.padding = '0 10px'; hintEl.lastChild.style.opacity = '.8';
    hintEl.hidden = false;
  }
  function rangeBegin() {
    const sel = getSelection(); if (sel) sel.removeAllRanges(); rangeNow = null;
    box && (box.hidden = true); clipNow = null; clearHL();
    rng = { step: 1, start: null };
    hint('<b>시작할 곳</b>을 드래그하거나 누르세요 <i>· 스크롤해도 됩니다 · Esc 그만두기</i>');
  }
  function rangeEnd() { rng = null; if (hintEl) hintEl.hidden = true; clearHL(); }
  function caretAt(x, y) {
    try {
      if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r ? { node: r.startContainer, offset: r.startOffset } : null; }
      if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p ? { node: p.offsetNode, offset: p.offset } : null; }
    } catch (e) { }
    return null;
  }
  function rangeUp(e) {
    const sel = getSelection(); let pos = null;
    if (sel && !sel.isCollapsed && sel.rangeCount) {
      const r = sel.getRangeAt(0);
      pos = rng.step === 1 ? { node: r.startContainer, offset: r.startOffset } : { node: r.endContainer, offset: r.endOffset };
    } else {
      /* 그냥 누르면 그 문단의 처음(시작점) · 끝(끝점)으로 */
      pos = caretAt(e.clientX, e.clientY);
      const n = pos && (pos.node.nodeType === 3 ? pos.node.parentElement : pos.node);
      const blk = n && n.closest && n.closest('p,li,blockquote,pre,h1,h2,h3,h4,h5,h6,td,div');
      if (blk && blk !== document.body) pos = rng.step === 1 ? { node: blk, offset: 0 } : { node: blk, offset: blk.childNodes.length };
    }
    if (!pos || (host && host.contains(pos.node))) return;
    if (rng.step === 1) {
      rng.start = pos; rng.step = 2;
      try {
        const r = document.createRange(); r.setStart(pos.node, pos.offset);
        if (pos.node.nodeType === 3) r.setEnd(pos.node, Math.min(pos.node.nodeValue.length, pos.offset + 24)); else r.setEnd(pos.node, pos.offset);
        setHL('mm-start', r);
      } catch (e2) { }
      if (sel) sel.removeAllRanges();
      hint('시작점을 잡았습니다. <b>끝낼 곳</b>까지 내려가 드래그하거나 누르세요 <i>· Esc 그만두기</i>');
      return;
    }
    let a = rng.start, b = pos;
    try {
      const t = document.createRange(); t.setStart(a.node, a.offset); t.setEnd(a.node, a.offset);
      if (t.comparePoint(b.node, b.offset) < 0) { const x = a; a = b; b = x; }
      const r = document.createRange(); r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset);
      sel.removeAllRanges(); sel.addRange(r);
      rng = null; if (hintEl) hintEl.hidden = true;
      clearHL(); setHL('mm-pick', r);
      clipNow = capture();
      if (!clipNow) { note('고른 곳에 글이 없습니다', [], 2400); return; }
      const rc = r.getClientRects(), last = rc[rc.length - 1] || { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY };
      const saved = clipNow;
      show({ left: last.left, right: Math.min(innerWidth - 8, last.right), top: Math.max(0, Math.min(innerHeight - 60, last.top)), bottom: Math.max(40, Math.min(innerHeight - 50, last.bottom)) }, true, true);   /* 고르던 탭 그대로 */
      clipNow = saved;
      const m = box.querySelector('.mark'); if (m) m.title = clipNow.text.length.toLocaleString() + '자';
    } catch (e3) { rangeEnd(); note('범위를 잡지 못했습니다 — 다시 해 주세요', [], 2600); }
  }

  function editable(n) {
    for (let e = n && (n.nodeType === 1 ? n : n.parentElement); e; e = e.parentElement) {
      if (e.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.tagName)) return true;
    }
    return false;
  }
  function check() {
    if (!cfg.enabled || rng || panel) return;
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { if (box && !box.hidden && !box.querySelector('.msg')) hide(); return; }
    const txt = sel.toString().trim();
    if (txt.length < 2 || editable(sel.anchorNode)) return;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (!r.width && !r.height) return;
    clipNow = null; clearHL();
    show(r);
  }
  const ours = e => host && e.composedPath().includes(host);
  document.addEventListener('mouseup', e => { if (ours(e)) return; if (rng) { setTimeout(() => rangeUp(e), 10); return; } setTimeout(check, 10); }, true);
  document.addEventListener('click', e => { if (rng && !ours(e)) { e.preventDefault(); e.stopPropagation(); } }, true);   /* 범위를 잡는 동안 링크 · 단추가 눌리지 않게 */
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (rng) rangeEnd(); else if (panel) { panel.remove(); panel = null; hide(); } } }, true);
  document.addEventListener('keyup', e => { if (e.shiftKey || e.key === 'Shift') setTimeout(check, 10); }, true);
  let selT = 0;
  document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(() => { if (matchMedia('(pointer:coarse)').matches) check(); }, 450); });
  document.addEventListener('mousedown', e => { if (ours(e) || rng || panel) return; if (box && !box.hidden && !box.querySelector('.msg')) hide(); }, true);
  window.addEventListener('scroll', () => { if (rng || panel) return; if (box && !box.hidden && !box.querySelector('.msg')) hide(); }, { passive: true });
})();
