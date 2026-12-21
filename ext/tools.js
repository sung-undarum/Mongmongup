/* 먼백업 확장 — 스크린샷 · 선택 범위 삭제 (라벨 맨 아래, 가로줄 아래 단추)
   · 스크린샷: 화면 아래 막대 — [시작 · 종료] [시작점] [종료점] [스크린샷 저장] / [삭제] [가리기] [형광펜] [⚙] [✕]
     시작점 · 종료점은 끌어 고른 곳으로 찍는다(라벨에서 고른 범위가 처음 값). 지운 곳 · 가린 곳 · 형광펜은 페이지 글은 그대로 두고
     칠로만 보이다가, 찍을 때 복제본에 입힌다. 표시를 누르면 풀린다(위층부터: 삭제 → 가리기 → 형광펜).
     설정(⚙): 배경 사진 · 위아래 여백 · 형광펜 투명도 · 형광펜 색 다섯 · 자동 가림 키워드(넣기 · 켜고 끄기 · 빼기)
   · 선택 범위 삭제(wrtn 채팅 · 로판만 — 사이트가 지우는 길을 아는 곳): 사이트가 하는 그대로, 아래(최신)부터 하나씩.
     wrtn 채팅은 메시지마다 「메시지 옵션」 메뉴 → 「삭제」 → 확인창 「삭제」, 로판은 턴마다 휴지통.
     누르기 전마다 그 메시지가 고를 때와 같은 글인지 보고, 메뉴 · 확인창이 예상과 다르거나 다른 메시지가 같이 사라지면 그 자리에서 멈춘다.
   content.js 가 window.__mmTools(api) 를 불러 쓴다 (같은 격리 공간) */
(function () {
  window.__mmTools = function (A) {
    const S = { mode: '', a: null, z: null, ak: null, zk: null, marks: [], arm: '', cfg: null, mo: null, moT: 0, seen: new WeakSet(), busy: false, stop: false };
    let bar = null, pal = null, pop = null, tst = null, tstT = 0, res = null, shadeEl = null;
    const KEY = 'local:shot';
    const DEF = { vis: 0.7, vpad: 30, hpad: 18, hlOp: 0.55, hl: ['#FFE066', '#7FB2D6', '#FFB3C7', '#B4F0C0', '#E9EDF1'], words: [] };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const esc = A.esc;
    const P = (n, o) => ({ node: n, offset: o });
    const R = () => A.root();
    function el(tag, cls, html) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
    function B(label, fn, cls, title) { const b = A.btn(label, fn, 'tk' + (cls ? ' ' + cls : '')); if (title) b.title = title; return b; }
    const hexOk = c => /^#[0-9a-f]{6}$/i.test(String(c || ''));
    function rgba(hex, a) { const h = hexOk(hex) ? hex : '#ffe066'; return 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + (+a).toFixed(2) + ')'; }

    async function loadCfg() {
      let o = {};
      try { o = (await chrome.storage.local.get(KEY))[KEY] || {}; } catch (e) { o = {}; }
      S.cfg = Object.assign({}, DEF, o);
      if (!Array.isArray(S.cfg.hl) || S.cfg.hl.length !== 5 || !S.cfg.hl.every(hexOk)) S.cfg.hl = DEF.hl.slice();
      if (!Array.isArray(S.cfg.words)) S.cfg.words = [];
      S.cfg.words = S.cfg.words.map(w => typeof w === 'string' ? { w, on: true } : w).filter(w => w && String(w.w || '').trim()).slice(0, 40);
      return S.cfg;
    }
    async function saveCfg() { try { await chrome.storage.local.set({ [KEY]: S.cfg }); } catch (e) { } }

    /* ---------- 모양 ---------- */
    const STY =
      '.tbar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:16px;background:rgba(30,30,34,.96);color:#fff;' +
      'box-shadow:0 10px 32px rgba(0,0,0,.32);font:600 12.5px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;max-width:calc(100vw - 16px);z-index:3;animation:in .14s ease-out}' +
      '.trow{display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:center}' +
      '.tk{height:32px;padding:0 13px;border-radius:10px;background:rgba(255,255,255,.1);font-size:12.5px}.tk:hover{background:rgba(255,255,255,.18)}' +
      '.tk.pri{background:#0a84ff}.tk.pri:hover{background:#2a94ff}.tk.dng{background:#ff453a}.tk.dng:hover{background:#ff6259}.tk.on{background:rgba(10,132,255,.3);box-shadow:inset 0 0 0 1.5px #0a84ff}' +
      '.tk.x{width:32px;padding:0;justify-content:center;background:none;opacity:.75}' +
      '.st{display:inline-flex;gap:8px;padding:0 6px 0 4px;font-weight:600;color:#a1a1aa}.st b{font-weight:700}.st b.ok{color:#7ee2a0}' +
      '.cnt{font-size:12px;font-weight:500;color:#c7c7cc;text-align:center;padding:0 4px 2px}.cnt b{color:#fff;font-weight:700}' +
      '.pal{position:fixed;display:flex;gap:7px;padding:7px 9px;border-radius:99px;background:rgba(30,30,34,.96);box-shadow:0 8px 24px rgba(0,0,0,.3);z-index:3;animation:in .12s ease-out}' +
      '.pal button{width:26px;height:26px;padding:0;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}.pal button.on{box-shadow:0 0 0 2px #1e1e22,0 0 0 4px #0a84ff}' +
      '.ttoast{position:fixed;left:50%;transform:translateX(-50%);max-width:min(520px,calc(100vw - 24px));padding:9px 14px;border-radius:12px;background:rgba(30,30,34,.96);color:#fff;' +
      'font:500 12.5px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28);z-index:4;text-align:center;animation:in .12s ease-out}' +
      '.tres{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:12px;align-items:center;padding:10px 10px 10px 12px;border-radius:14px;background:rgba(30,30,34,.96);color:#fff;' +
      'font:500 12.5px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;box-shadow:0 10px 32px rgba(0,0,0,.32);z-index:4;max-width:calc(100vw - 16px)}' +
      '.tres img{max-width:110px;max-height:140px;border-radius:6px;box-shadow:0 0 0 1px rgba(255,255,255,.15)}.tres small{color:#a1a1aa;font-size:11px}.tres small.warn{color:#ffd43b}' +
      '.tshade{position:fixed;inset:0;background:rgba(72,72,72,.7);z-index:5;display:flex;align-items:flex-end;justify-content:center;padding-bottom:28px}' +
      '.tshade .tpg{position:fixed;left:50%;top:22px;transform:translateX(-50%);padding:9px 16px;border-radius:99px;background:rgba(20,20,22,.85);color:#fff;font:700 13px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}' +
      '.tshade .tk{height:40px;padding:0 22px;border-radius:99px;background:rgba(20,20,20,.78);box-shadow:0 0 0 1px rgba(255,255,255,.45);font-size:14px;font-weight:700}' +
      '.tscrim{position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:6;display:grid;place-items:center}' +
      '.tdlg{width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;border-radius:16px;background:#1f1f23;color:#fff;box-shadow:0 20px 60px rgba(0,0,0,.45);' +
      'font:500 13px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;padding:18px 18px 14px}' +
      '.tdlg h2{margin:0 0 8px;font-size:16px;font-weight:700}.tdlg .warn{color:#ff9f8a;margin:0 0 10px}.tdlg .thint{color:#a1a1aa;font-size:12px;margin:2px 0 10px}' +
      '.tdlg .cntl{margin:0 0 10px}.tdlg .cntl b{font-size:15px}' +
      '.tdlg .pv{display:flex;gap:8px;margin:6px 0;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.06)}.tdlg .pv span{flex:0 0 auto;color:#7cc0ff;font-weight:700;font-size:12px}.tdlg .pv p{margin:0;font-size:12px;color:#e5e5ea;word-break:break-all}' +
      '.tdlg .acts{display:flex;gap:6px;justify-content:flex-end;margin-top:14px}.tdlg .acts .tk{height:34px}' +
      '.tdlg .tfl{display:flex;align-items:center;gap:10px;margin:10px 0}.tdlg .tfl>label{flex:0 0 92px;color:#c7c7cc;font-size:12.5px;font-weight:600}.tdlg .tfl input[type=range]{flex:1 1 auto;accent-color:#0a84ff}' +
      '.tdlg .tfl .v{min-width:46px;text-align:right;color:#fff;font-size:12px}.tdlg .num{all:unset;box-sizing:border-box;width:54px;height:28px;padding:0 6px;border-radius:7px;background:rgba(255,255,255,.1);color:#fff;font:500 12px/28px inherit;text-align:right}' +
      '.tdlg .sw{display:flex;gap:8px}.tdlg .sw button{width:30px;height:30px;padding:0;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}.tdlg .sw button.on{box-shadow:0 0 0 2px #1f1f23,0 0 0 4px #0a84ff}' +
      '.hsv{margin:8px 0 4px 102px;display:flex;flex-direction:column;gap:8px}.hsv .sv{position:relative;width:100%;max-width:240px;height:130px;border-radius:10px;cursor:crosshair;touch-action:none}' +
      '.hsv .sv i{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:99px;box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(0,0,0,.4);pointer-events:none}' +
      '.hsv .hue{-webkit-appearance:none;appearance:none;width:100%;max-width:240px;height:12px;border-radius:99px;background:linear-gradient(90deg,red,#ff0,lime,cyan,blue,#f0f,red);outline:none}' +
      '.hsv .hue::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:99px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.35)}' +
      '.hsv .hr{display:flex;gap:6px;align-items:center}.inp2{all:unset;box-sizing:border-box;height:30px;padding:0 9px;border-radius:8px;background:rgba(255,255,255,.1);color:#fff;font:500 12.5px/30px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;cursor:text;min-width:0}' +
      '.inp2:focus{box-shadow:inset 0 0 0 1.5px #0a84ff}.inp2::placeholder{color:#8e8e93}' +
      '.kw{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 0 102px}.kw span{display:inline-flex;align-items:center;gap:2px;height:26px;padding:0 3px 0 4px;border-radius:99px;background:rgba(255,255,255,.1);font-size:12px}' +
      '.kw span.off{opacity:.5}.kw button{height:22px;padding:0 6px;border-radius:99px;font-size:11.5px}' +
      ':host(.light) .tbar,:host(.light) .pal,:host(.light) .ttoast,:host(.light) .tres{background:rgba(255,255,255,.98);color:#1c1c1e;box-shadow:0 10px 32px rgba(0,0,0,.16),0 0 0 1px rgba(0,0,0,.08)}' +
      ':host(.light) .tk{background:rgba(0,0,0,.06);color:#1c1c1e}:host(.light) .tk:hover{background:rgba(0,0,0,.1)}:host(.light) .tk.pri,:host(.light) .tk.dng{color:#fff}:host(.light) .tk.pri{background:#0a84ff}:host(.light) .tk.dng{background:#ff3b30}' +
      ':host(.light) .tk.x{background:none}:host(.light) .st{color:#8e8e93}:host(.light) .st b.ok{color:#1f8a43}:host(.light) .cnt{color:#6e6e73}:host(.light) .cnt b{color:#1c1c1e}' +
      ':host(.light) .pal button.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #0a84ff}:host(.light) .tres small{color:#6e6e73}' +
      ':host(.light) .tdlg{background:#fff;color:#1c1c1e;box-shadow:0 20px 60px rgba(0,0,0,.25)}:host(.light) .tdlg .warn{color:#d70015}:host(.light) .tdlg .thint{color:#6e6e73}' +
      ':host(.light) .tdlg .pv{background:rgba(0,0,0,.05)}:host(.light) .tdlg .pv span{color:#0a6fd6}:host(.light) .tdlg .pv p{color:#1c1c1e}:host(.light) .tdlg .tfl>label{color:#6e6e73}:host(.light) .tdlg .tfl .v{color:#1c1c1e}' +
      ':host(.light) .tdlg .num,:host(.light) .inp2{background:rgba(0,0,0,.06);color:#1c1c1e}:host(.light) .kw span{background:rgba(0,0,0,.06)}:host(.light) .tdlg .sw button.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #0a84ff}' +
      ':host(.light) .tshade .tk{background:rgba(20,20,20,.78);color:#fff}';
    function ensureCss() {
      A.ui();
      if (R().querySelector('style[data-tools]')) return;
      const st = document.createElement('style'); st.setAttribute('data-tools', ''); st.textContent = STY; R().appendChild(st);
    }
    /* 페이지 칠 (CSS Highlight) — 범위 · 지움 · 가림 · 형광펜 색 다섯 */
    const HL_NAMES = ['mm-range', 'mm-del', 'mm-mask', 'mm-hl0', 'mm-hl1', 'mm-hl2', 'mm-hl3', 'mm-hl4'];
    function pageCss() {
      let s = document.getElementById('mm-tools-hl');
      if (!s) { s = document.createElement('style'); s.id = 'mm-tools-hl'; (document.head || document.documentElement).appendChild(s); }
      const cfg = S.cfg || DEF;
      let t = '::highlight(mm-range){background-color:rgba(10,132,255,.13)}::highlight(mm-del){background-color:rgba(235,120,120,.45);color:#c22f2f}::highlight(mm-mask){background-color:rgba(150,170,190,.6);color:rgba(110,120,130,.9)}';
      cfg.hl.forEach((c, i) => { t += '::highlight(mm-hl' + i + '){background-color:' + rgba(c, Math.max(0.25, cfg.hlOp)) + '}'; });
      s.textContent = t;
    }
    const live = r => { try { return r.startContainer.isConnected && r.endContainer.isConnected && !r.collapsed; } catch (e) { return false; } };
    function paintHL() {
      if (!(window.CSS && CSS.highlights && window.Highlight)) return;
      pageCss();
      const set = (n, rs, pr) => { rs = rs.filter(live); if (rs.length) { const h = new Highlight(...rs); h.priority = pr; CSS.highlights.set(n, h); } else CSS.highlights.delete(n); };
      set('mm-range', S.mode ? (pieces() || []) : [], 0);
      for (let i = 0; i < 5; i++) set('mm-hl' + i, S.marks.filter(m => m.kind === 'hl' && m.c === i).flatMap(m => m.rs), 10 + i);
      set('mm-mask', S.marks.filter(m => m.kind === 'mask').flatMap(m => m.rs), 20);
      set('mm-del', S.marks.filter(m => m.kind === 'del').flatMap(m => m.rs), 30);
    }
    function clearPaint() { try { HL_NAMES.forEach(n => CSS.highlights.delete(n)); } catch (e) { } }

    /* ---------- 알림 ---------- */
    function toast(msg, ms) {
      ensureCss();
      if (!tst) { tst = el('div', 'ttoast'); R().appendChild(tst); }
      tst.textContent = msg; tst.hidden = false;
      const q = bar && bar.isConnected ? bar.getBoundingClientRect() : null;
      /* 막대 위(자리가 없으면 아래), 막대 가운데에 맞춰 */
      if (q && q.top < 90) { tst.style.bottom = 'auto'; tst.style.top = Math.round(q.bottom + 10) + 'px'; }
      else { tst.style.top = 'auto'; tst.style.bottom = (q ? innerHeight - q.top + 10 : 24) + 'px'; }
      const tw = tst.offsetWidth || 300;
      tst.style.left = Math.round(q ? clamp(q.left + q.width / 2, tw / 2 + 8, innerWidth - tw / 2 - 8) : innerWidth / 2) + 'px';
      clearTimeout(tstT);
      if (ms !== 0) tstT = setTimeout(() => { if (tst) tst.hidden = true; }, ms || 2800);
    }

    /* ---------- 시작점 · 종료점 ---------- */
    function livePt(p, k) { if (p && p.node && p.node.isConnected) return p; return k ? A.posFind(k) : null; }
    function setFromPieces(ps) {
      const a = ps[0], z = ps[ps.length - 1];
      S.a = P(a.startContainer, a.startOffset); S.z = P(z.endContainer, z.endOffset);
      S.ak = A.posKey(S.a); S.zk = A.posKey(S.z);
    }
    function pieces() { const a = livePt(S.a, S.ak), z = livePt(S.z, S.zk); if (!a || !z) return null; S.a = a; S.z = z; return A.spans(a, z); }
    /* 지금 끌어 고른 곳(화면 차례 조각) */
    function selPieces() {
      const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
      const h = A.host(); if (h && (h.contains(s.anchorNode) || h === s.anchorNode)) return null;
      const v = s.anchorNode && s.focusNode ? A.spans(P(s.anchorNode, s.anchorOffset), P(s.focusNode, s.focusOffset)) : null;
      return v && v.length ? v.map(r => r.cloneRange()) : [s.getRangeAt(0).cloneRange()];
    }
    function setPoint(which) {
      const ps = selPieces();
      if (!ps) { toast('먼저 원하는 문구를 드래그해 주세요.'); return; }
      if (which === 'a') { const r = ps[0]; S.a = P(r.startContainer, r.startOffset); S.ak = A.posKey(S.a); toast('시작점을 저장했어요.'); }
      else { const r = ps[ps.length - 1]; S.z = P(r.endContainer, r.endOffset); S.zk = A.posKey(S.z); toast('종료점을 저장했어요.'); }
      try { getSelection().removeAllRanges(); } catch (e) { }
      if (S.mode === 'shot') autoMask(false);   /* 범위가 옮겨 가면 그 둘레의 가림 키워드도 */
      paintBar(); paintHL();
    }

    /* ---------- 막대 ---------- */
    function open(mode, ps, at) {
      if (S.busy) return;
      if (at) S.at = at;   /* 막대는 라벨이 떠 있던 자리에 (없으면 화면 아래 가운데) */
      ensureCss();
      if (mode !== S.mode) { S.marks = []; S.arm = ''; }
      S.mode = mode;
      if (ps && ps.length) setFromPieces(ps);
      A.hide(); A.clearHL();
      loadCfg().then(() => {
        paintBar(); paintHL();
        if (mode === 'shot') {
          const n = autoMask(true); watch(true);
          toast(n ? '등록된 키워드 ' + n + '곳을 자동으로 가렸습니다. 구역을 눌러 뺄 수 있어요.' : '찍을 범위예요(파란 칠). 지울 곳 · 가릴 곳 · 형광펜은 드래그한 뒤 아래 단추로.', 4200);
        } else toast('삭제할 범위예요(파란 칠). 다른 곳을 지우려면 시작 · 끝 문장을 드래그해 시작점 · 종료점을 다시 찍으세요.', 4200);
      });
    }
    function close() {
      S.mode = ''; S.marks = []; S.arm = ''; watch(false);
      [bar, pal, pop].forEach(x => { if (x) x.remove(); }); bar = pal = pop = null;
      if (tst) tst.hidden = true;
      clearPaint();
    }
    function paintBar() {
      if (!S.mode) return;
      if (!bar || !bar.isConnected) {
        bar = el('div', 'tbar'); R().appendChild(bar);
        bar.addEventListener('mousedown', e => { const t = e.composedPath()[0]; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return; e.preventDefault(); });   /* 단추를 눌러도 끌어 고른 글이 풀리지 않게 */
      }
      const nb = el('div');   /* 새로 그려 보고, 달라졌을 때만 바꾼다 — 사이트가 자주 다시 그려도 막대가 깜빡이지 않게 */
      const a = livePt(S.a, S.ak), z = livePt(S.z, S.zk);
      const r1 = el('div', 'trow');
      r1.appendChild(el('span', 'st', '<b class="' + (a ? 'ok' : '') + '">시작 ' + (a ? '✓' : '·') + '</b><b class="' + (z ? 'ok' : '') + '">종료 ' + (z ? '✓' : '·') + '</b>'));
      r1.appendChild(B('시작점', () => setPoint('a'), '', '끌어 고른 곳의 처음을 시작점으로'));
      r1.appendChild(B('종료점', () => setPoint('z'), '', '끌어 고른 곳의 끝을 종료점으로'));
      if (S.mode === 'shot') r1.appendChild(B('스크린샷 저장', shoot, 'pri'));
      else { r1.appendChild(B('삭제 시작', runDel, 'dng')); r1.appendChild(B('✕', close, 'x', '닫기')); }
      nb.appendChild(r1);
      if (S.mode === 'del') {
        const ps = pieces(), n = ps ? delTargets(ps).length : 0;
        nb.appendChild(el('div', 'cnt', ps ? '선택 <b>' + n + '</b>' + (A.isTeapot ? '개 응답 턴 · 고른 응답부터 대화 끝까지 한 번에 지웁니다' : (A.isRofan ? '개 응답 턴' : '개 메시지') + ' · 아래(최신)부터 하나씩 지웁니다') : '시작점과 종료점을 찍어 주세요'));
      } else {
        const r2 = el('div', 'trow');
        r2.appendChild(B('삭제', () => addMark('del'), '', '고른 곳을 없던 문장처럼 지웁니다 (스크린샷에서만 — 사이트 글은 그대로)'));
        r2.appendChild(B('가리기', () => addMark('mask'), '', '고른 곳의 글자를 가립니다'));
        r2.appendChild(B('형광펜', togglePal, pal ? 'on' : '', '색을 고르고 칠할 곳을 드래그'));
        r2.appendChild(B('⚙', openCfg, '', '스크린샷 설정'));
        r2.appendChild(B('✕', close, 'x', '닫기 (표시도 모두 지움)'));
        nb.appendChild(r2);
      }
      { const sig = nb.innerHTML; if (sig !== bar._sig) { bar._sig = sig; bar.replaceChildren(...nb.childNodes); } }
      placeAt(bar);
      const q = bar.getBoundingClientRect(); A.lookApply(q.left + q.width / 2, q.top + q.height / 2);
      if (pal) placePal();
    }
    /* 라벨 자리(왼쪽 위)에 맞춰 — 화면 밖으로 나가지 않게 */
    function placeAt(x) {
      if (!x) return;
      const at = S.at;
      if (!at) { x.style.left = x.style.top = x.style.bottom = x.style.transform = ''; return; }
      const w = x.offsetWidth || 340, h = x.offsetHeight || 80;
      x.style.transform = 'none'; x.style.bottom = 'auto';
      x.style.left = Math.round(clamp(at.left, 8, Math.max(8, innerWidth - w - 8))) + 'px';
      x.style.top = Math.round(clamp(at.top, 8, Math.max(8, innerHeight - h - 8))) + 'px';
    }

    /* ---------- 표시: 삭제 · 가리기 · 형광펜 ---------- */
    function addMark(kind) {
      const ps = selPieces();
      if (!ps) { toast(kind === 'del' ? '지울 부분을 먼저 드래그해 주세요.' : '가릴 부분을 먼저 드래그해 주세요.'); return; }
      S.marks.push({ kind, rs: ps });
      try { getSelection().removeAllRanges(); } catch (e) { }
      paintHL();
      toast(kind === 'del' ? '삭제할 부분을 표시했습니다. 표시를 누르면 풀 수 있어요.' : '가린 영역을 추가했습니다. 표시를 누르면 풀 수 있어요.');
    }
    function addHL(ci) {
      const ps = selPieces(); if (!ps) return false;
      S.marks.push({ kind: 'hl', c: ci, rs: ps });
      try { getSelection().removeAllRanges(); } catch (e) { }
      paintHL(); toast('형광펜을 칠했습니다. 표시를 누르면 지워집니다.');
      return true;
    }
    function togglePal() {
      if (pal) { pal.remove(); pal = null; S.arm = ''; paintBar(); return; }
      pal = el('div', 'pal'); R().appendChild(pal);
      pal.addEventListener('mousedown', e => e.preventDefault());   /* 칩을 눌러도 끌어 고른 글이 풀리지 않게 */
      paintPal(); paintBar();
    }
    function paintPal() {
      if (!pal) return;
      pal.innerHTML = '';
      S.cfg.hl.forEach((c, i) => {
        const b = A.btn('', () => chip(i), S.arm === String(i) ? 'on' : '');
        b.style.background = c; b.title = '형광펜 ' + (i + 1) + (S.arm === String(i) ? ' (켜짐 — 다시 누르면 끔)' : '');
        pal.appendChild(b);
      });
      placePal();
    }
    function placePal() {
      if (!pal || !bar) return;
      const q = bar.getBoundingClientRect(), w = pal.offsetWidth || 170;
      pal.style.left = Math.round(clamp(q.left + q.width / 2 - w / 2, 8, innerWidth - w - 8)) + 'px';
      const ph = pal.offsetHeight || 40;
      pal.style.top = Math.round(q.top - ph - 8 < 8 ? q.bottom + 8 : q.top - ph - 8) + 'px';
    }
    /* 칩: 끌어 고른 곳이 있으면 그 색으로 칠하고, 없으면 그 색을 켠다(켜 둔 동안 드래그하면 칠함) */
    function chip(i) {
      if (addHL(i)) return;
      S.arm = S.arm === String(i) ? '' : String(i);
      paintPal();
      toast(S.arm ? '형광펜을 켰어요. 칠할 곳을 드래그해 주세요.' : '형광펜을 껐어요.');
    }
    /* 표시를 누르면 푼다 — 위층부터 */
    function hitMark(x, y) {
      let c = null;
      try { const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null; if (r) c = { n: r.startContainer, o: r.startOffset }; } catch (e) { c = null; }
      if (!c) return -1;
      const inR = r => { try { return live(r) && r.isPointInRange(c.n, c.o) && Array.from(r.getClientRects()).some(q => x >= q.left - 2 && x <= q.right + 2 && y >= q.top - 2 && y <= q.bottom + 2); } catch (e) { return false; } };
      for (const kind of ['del', 'mask', 'hl']) {
        for (let i = S.marks.length - 1; i >= 0; i--) { const m = S.marks[i]; if (m.kind === kind && m.rs.some(inR)) return i; }
      }
      return -1;
    }

    /* ---------- 자동 가림 키워드 ---------- */
    function autoMask(reset) {
      if (reset) { S.marks = S.marks.filter(m => !m.auto); S.seen = new WeakSet(); }
      const ws = (S.cfg.words || []).filter(w => w && w.on !== false && String(w.w || '').trim()).map(w => String(w.w).trim().toLowerCase());
      if (!ws.length) { paintHL(); return 0; }
      const scope = maskScope();
      let n = 0;
      for (const root of scope) {
        const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => (!t.nodeValue.trim() || S.seen.has(t) || !t.parentElement || t.parentElement.closest('script,style,noscript,textarea,input,button,[role=button],[contenteditable=true],mm-mongmongup')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
        for (let t = tw.nextNode(); t && n < 400; t = tw.nextNode()) {
          S.seen.add(t);
          const low = t.nodeValue.toLowerCase();
          for (const w of ws) {
            for (let i = low.indexOf(w); i >= 0 && n < 400; i = low.indexOf(w, i + w.length)) {
              const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + w.length);
              if (r.getClientRects().length) { S.marks.push({ kind: 'mask', rs: [r], auto: true, w }); n++; }
            }
          }
        }
      }
      paintHL();
      return n;
    }
    /* 가림 키워드는 찍을 범위 앞뒤 5턴(메시지 10개)까지만 훑는다 — 방 전체를 훑으면 오래 걸린다.
       범위가 없으면 화면에 보이는 응답 앞뒤로. 새로 불러온 응답 · 시작점 · 종료점을 옮기면 그 둘레를 더 (이미 본 글은 다시 안 봄) */
    function maskScope() {
      const ms = A.msgNodes(); if (!ms.length) return [document.body];
      let lo = -1, hi = -1;
      const ps = pieces();
      if (ps && ps.length) ms.forEach((m, i) => { if (ps.some(r => { try { return r.intersectsNode(m); } catch (e) { return false; } })) { if (lo < 0) lo = i; hi = i; } });
      if (lo < 0) ms.forEach((m, i) => { const q = m.getBoundingClientRect(); if (q.bottom > 0 && q.top < innerHeight) { if (lo < 0) lo = i; hi = i; } });
      if (lo < 0) return ms.slice(-10);
      return ms.slice(Math.max(0, lo - 10), Math.min(ms.length, hi + 11));
    }
    /* 막대가 떠 있는 동안 새로 불러온 응답 · 다시 그린 응답에도 */
    function watch(on) {
      if (S.mo) { S.mo.disconnect(); S.mo = null; }
      clearTimeout(S.moT);
      if (!on) return;
      try {
        S.mo = new MutationObserver(() => { clearTimeout(S.moT); S.moT = setTimeout(() => { if (S.mode === 'shot' && !S.busy) { autoMask(false); paintBar(); } }, 600); });
        S.mo.observe(document.body, { childList: true, subtree: true, characterData: true });
      } catch (e) { S.mo = null; }
    }

    /* ---------- 설정 ---------- */
    function openCfg() {
      if (pop) pop.remove();
      const D = JSON.parse(JSON.stringify(S.cfg));
      pop = el('div', 'tscrim');
      const d = el('div', 'tdlg'); pop.appendChild(d);
      pop.addEventListener('mousedown', e => { if (e.target === pop) { pop.remove(); pop = null; } });
      ['keydown', 'keyup', 'keypress'].forEach(ev => d.addEventListener(ev, e => e.stopPropagation()));   /* 사이트 단축키가 입력을 가져가지 않게 */
      d.appendChild(el('h2', null, '스크린샷 설정'));
      const slider = (lab, val, min, max, step, fmt, set, hint) => {
        const f = el('div', 'tfl'); f.appendChild(el('label', null, lab));
        const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = val;
        const v = el('span', 'v', fmt(val)); r.addEventListener('input', () => { set(+r.value); v.textContent = fmt(+r.value); });
        f.appendChild(r); f.appendChild(v); d.appendChild(f);
        if (hint) d.appendChild(el('div', 'thint', hint));
        return r;
      };
      slider('배경 사진', Math.round(D.vis * 100), 0, 100, 5, v => v + '%', v => { D.vis = v / 100; }, '찍는 곳 뒤에 채팅 배경 사진이 있으면 — 100은 사진 그대로, 0은 사진 없이 배경색만');
      /* 여백: 위 · 아래, 왼쪽 · 오른쪽 — 밀대 + 숫자 */
      const padRow = (lab, key) => {
        if (!(D[key] >= 0)) D[key] = DEF[key];
        const f = el('div', 'tfl'); f.appendChild(el('label', null, lab));
        const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 150; r.step = 1; r.value = D[key];
        const n = document.createElement('input'); n.className = 'num'; n.inputMode = 'numeric'; n.value = D[key];
        r.addEventListener('input', () => { D[key] = +r.value; n.value = r.value; });
        n.addEventListener('input', () => { const v = clamp(parseInt(n.value, 10) || 0, 0, 150); D[key] = v; r.value = v; });
        f.appendChild(r); f.appendChild(n); f.appendChild(el('span', 'v', 'px')); d.appendChild(f);
      };
      padRow('위·아래 여백', 'vpad');
      padRow('좌·우 여백', 'hpad');
      slider('형광펜 투명도', Math.round(D.hlOp * 100), 0, 100, 5, v => v + '%', v => { D.hlOp = v / 100; });
      /* 형광펜 색 다섯 — 누르면 색 고르기(사이트와 같은 손수 만든 고르개) */
      const fc = el('div', 'tfl'); fc.appendChild(el('label', null, '형광펜 색상'));
      const sw = el('div', 'sw'); fc.appendChild(sw); d.appendChild(fc);
      const pk = el('div', 'hsv'); pk.hidden = true; d.appendChild(pk);
      let cur = -1;
      const paintSw = () => { sw.innerHTML = ''; D.hl.forEach((c, i) => { const b = A.btn('', () => { cur = cur === i ? -1 : i; paintSw(); openPick(); }, cur === i ? 'on' : ''); b.style.background = c; b.title = '색 ' + (i + 1) + ' 고치기'; sw.appendChild(b); }); };
      const openPick = () => {
        pk.innerHTML = ''; pk.hidden = cur < 0; if (cur < 0) return;
        pk.appendChild(hsvPicker(D.hl[cur], c => { D.hl[cur] = c; const b = sw.children[cur]; if (b) b.style.background = c; }));
        const rs = A.btn('선택 색 초기화', () => { D.hl[cur] = DEF.hl[cur]; paintSw(); openPick(); }, 'tk'); rs.style.alignSelf = 'flex-start'; pk.appendChild(rs);
      };
      paintSw();
      /* 자동 가림 키워드 */
      const fk = el('div', 'tfl'); fk.appendChild(el('label', null, '자동 가림 키워드'));
      const ki = document.createElement('input'); ki.className = 'inp2'; ki.placeholder = '단어 입력 후 추가'; ki.style.flex = '1 1 auto';
      const add = () => { const w = ki.value.trim(); if (!w) return; if (D.words.some(x => x.w === w)) { ki.value = ''; return; } if (D.words.length >= 40) return; D.words.push({ w, on: true }); ki.value = ''; paintKw(); };
      ki.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      fk.appendChild(ki); fk.appendChild(A.btn('추가', add, 'tk')); d.appendChild(fk);
      d.appendChild(el('div', 'thint', '저장할 때 이 단어가 들어간 글자는 자동으로 가려집니다 (대소문자 가리지 않음). ●/○ 로 켜고 끕니다.'));
      const kw = el('div', 'kw'); d.appendChild(kw);
      const paintKw = () => {
        kw.innerHTML = '';
        D.words.forEach((x, i) => {
          const s = el('span', x.on === false ? 'off' : '');
          s.appendChild(A.btn((x.on === false ? '○ ' : '● ') + x.w, () => { x.on = x.on === false; paintKw(); }, ''));
          const rm = A.btn('✕', () => { D.words.splice(i, 1); paintKw(); }, ''); rm.title = x.w + ' 지우기'; s.appendChild(rm);
          kw.appendChild(s);
        });
      };
      paintKw();
      const acts = el('div', 'acts');
      acts.appendChild(A.btn('취소', () => { pop.remove(); pop = null; }, 'tk'));
      acts.appendChild(A.btn('저장', async () => {
        S.cfg = D; await saveCfg(); pop.remove(); pop = null;
        if (pal) paintPal();
        const n = S.mode === 'shot' ? autoMask(true) : 0; paintHL();
        toast(n ? '설정을 저장하고 ' + n + '곳을 다시 가렸습니다.' : '스크린샷 설정을 저장했습니다.');
      }, 'tk pri'));
      d.appendChild(acts);
      R().appendChild(pop);
    }
    /* 색 고르개: 채도 · 명도 판 + 색상 띠 + #RRGGBB (기본 색 고르개 창은 쓰지 않는다) */
    function hsvPicker(hex, onChange) {
      const toHsv = h => { const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn; let hu = 0; if (dd) { hu = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; hu *= 60; if (hu < 0) hu += 360; } return [hu, mx ? dd / mx : 0, mx]; };
      const toHex = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return '#' + [f(5), f(3), f(1)].map(x => ('0' + Math.round(x * 255).toString(16)).slice(-2)).join(''); };
      let [h, s, v] = toHsv(hexOk(hex) ? hex : '#ffe066');
      const w = el('div', null); w.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      const sv = el('div', 'sv'), dot = el('i'); sv.appendChild(dot);
      const hue = document.createElement('input'); hue.type = 'range'; hue.className = 'hue'; hue.min = 0; hue.max = 360; hue.step = 1;
      const hr = el('div', 'hr'), hx = document.createElement('input'); hx.className = 'inp2'; hx.maxLength = 7; hx.style.width = '96px';
      const sample = el('span'); sample.style.cssText = 'width:28px;height:28px;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.2)';
      hr.appendChild(sample); hr.appendChild(hx);
      w.appendChild(sv); w.appendChild(hue); w.appendChild(hr);
      const upd = fromHex => {
        sv.style.background = 'linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,hsl(' + Math.round(h) + ',100%,50%))';
        dot.style.left = (s * 100) + '%'; dot.style.top = ((1 - v) * 100) + '%'; dot.style.background = toHex(h, s, v);
        hue.value = Math.round(h);
        const c = toHex(h, s, v); sample.style.background = c;
        if (!fromHex) hx.value = c.toUpperCase();
        onChange(c);
      };
      const at = e => { const q = sv.getBoundingClientRect(); s = clamp((e.clientX - q.left) / q.width, 0, 1); v = clamp(1 - (e.clientY - q.top) / q.height, 0, 1); upd(); };
      sv.addEventListener('pointerdown', e => { e.preventDefault(); try { sv.setPointerCapture(e.pointerId); } catch (er) { } at(e); });
      sv.addEventListener('pointermove', e => { if (e.buttons) at(e); });
      hue.addEventListener('input', () => { h = +hue.value; upd(); });
      hx.addEventListener('input', () => { let t = hx.value.trim(); if (!t.startsWith('#')) t = '#' + t; if (hexOk(t)) { [h, s, v] = toHsv(t.toLowerCase()); upd(true); } });
      upd();
      return w;
    }

    /* ================= 스크린샷 ================= */
    /* 복제본에 그대로 옮길 모양 (복제본은 클래스가 없다 — 계산된 값을 글자 그대로) */
    const PROPS = ['display', 'box-sizing', 'width', 'max-width', 'min-width',
      'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
      'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
      'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
      'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
      'background-color', 'background-image', 'color', '-webkit-text-fill-color', 'opacity',
      'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-indent', 'text-transform',
      'text-decoration-line', 'text-decoration-color', 'text-decoration-style', 'text-shadow', 'white-space', 'word-break', 'overflow-wrap', 'vertical-align',
      'flex-direction', 'flex-wrap', 'align-items', 'align-self', 'align-content', 'justify-content', 'justify-items', 'justify-self', 'row-gap', 'column-gap', 'flex-grow', 'flex-shrink', 'flex-basis', 'order',
      'grid-template-columns', 'grid-template-rows', 'grid-auto-flow', 'grid-auto-columns', 'grid-auto-rows', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end',
      'object-position', 'text-decoration-thickness', 'text-underline-offset', 'font-variant-numeric',
      'list-style-type', 'list-style-position', 'box-shadow', 'filter'];
    const SKIP = { 'margin-top': '0px', 'margin-right': '0px', 'margin-bottom': '0px', 'margin-left': '0px', 'padding-top': '0px', 'padding-right': '0px', 'padding-bottom': '0px', 'padding-left': '0px',
      'border-top-width': '0px', 'border-right-width': '0px', 'border-bottom-width': '0px', 'border-left-width': '0px', 'border-top-style': 'none', 'border-right-style': 'none', 'border-bottom-style': 'none', 'border-left-style': 'none',
      'border-top-left-radius': '0px', 'border-top-right-radius': '0px', 'border-bottom-right-radius': '0px', 'border-bottom-left-radius': '0px',
      'background-color': 'rgba(0, 0, 0, 0)', 'background-image': 'none', opacity: '1', 'letter-spacing': 'normal', 'word-spacing': '0px', 'text-indent': '0px', 'text-transform': 'none',
      'text-decoration-line': 'none', 'text-shadow': 'none', 'vertical-align': 'baseline', 'flex-grow': '0', 'flex-shrink': '1', 'flex-basis': 'auto', order: '0', 'row-gap': 'normal', 'column-gap': 'normal',
      'grid-template-columns': 'none', 'grid-template-rows': 'none', 'grid-column-start': 'auto', 'grid-column-end': 'auto', 'grid-row-start': 'auto', 'grid-row-end': 'auto', 'box-shadow': 'none', filter: 'none', 'min-width': 'auto', 'max-width': 'none',
      'align-items': 'normal', 'align-self': 'auto', 'align-content': 'normal', 'justify-content': 'normal', 'justify-items': 'normal', 'justify-self': 'auto', 'flex-direction': 'row', 'flex-wrap': 'nowrap',
      'grid-auto-flow': 'row', 'grid-auto-columns': 'auto', 'grid-auto-rows': 'auto', 'object-position': '50% 50%', 'text-decoration-thickness': 'auto', 'text-underline-offset': 'auto', 'font-variant-numeric': 'normal' };
    /* 위 SKIP 값은 그리는 쪽(오프스크린)이 복제본 모든 상자에 깔아 두는 바탕 규칙과 같다 — 건너뛰어도 그 값으로 그려진다 */
    const elOf = n => n && n.nodeType === 1 ? n : (n && n.parentElement);
    const bgOn = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return false; const v = m[1].split(/[\s,\/]+/).filter(Boolean); return v.length < 4 || parseFloat(v[3]) > 0.02; };
    function clipTo(p, root) {
      const r = document.createRange(); r.selectNodeContents(root);
      try {
        const a = r.comparePoint(p.startContainer, p.startOffset); if (a > 0) return null; if (a === 0) r.setStart(p.startContainer, p.startOffset);
        const z = r.comparePoint(p.endContainer, p.endOffset); if (z < 0) return null; if (z === 0) r.setEnd(p.endContainer, p.endOffset);
      } catch (e) { return null; }
      return r.collapsed ? null : r;
    }
    function inter(r, box) {
      const x = box.cloneRange();
      try {
        const a = x.comparePoint(r.startContainer, r.startOffset); if (a > 0) return null; if (a === 0) x.setStart(r.startContainer, r.startOffset);
        const z = x.comparePoint(r.endContainer, r.endOffset); if (z < 0) return null; if (z === 0) x.setEnd(r.endContainer, r.endOffset);
      } catch (e) { return null; }
      return x.collapsed ? null : x;
    }
    function mapPt(root, clone, n, o) {
      const path = [];
      for (let x = n; x !== root; x = x.parentNode) { if (!x || !x.parentNode) return null; path.unshift(Array.prototype.indexOf.call(x.parentNode.childNodes, x)); }
      let c = clone; for (const i of path) { c = c.childNodes[i]; if (!c) return null; }
      return { n: c, o };
    }
    function mapRange(root, clone, r) {
      const a = mapPt(root, clone, r.startContainer, r.startOffset), z = mapPt(root, clone, r.endContainer, r.endOffset);
      if (!a || !z) return null;
      const x = document.createRange();
      try { x.setStart(a.n, a.o); x.setEnd(z.n, z.o); } catch (e) { return null; }
      return x;
    }
    /* 계산된 모양을 복제본에 (원본 · 복제본을 나란히 걷는다 — 아직 아무것도 자르기 전이라 모양이 같다) */
    function inline(o, c, pc, isRoot) {
      if (o.nodeType !== 1 || !c || c.nodeType !== 1) return;
      if (!isRoot && !pc.intersectsNode(o)) return;   /* 범위 밖: 잘려 나간다 */
      const s = getComputedStyle(o);
      if (s.display === 'none' || s.visibility === 'hidden' || (s.position === 'fixed')) { c.setAttribute('data-mm-drop', ''); return; }
      if (s.position === 'absolute') { const q = o.getBoundingClientRect(); if (q.width < 3 || q.height < 3 || !(o.textContent || '').trim()) { c.setAttribute('data-mm-drop', ''); return; } }
      let css = '';
      const blockish = !/^inline($|-flex|-grid)?$/.test(s.display) || o.tagName === 'IMG';
      for (const p of PROPS) {
        let v = s.getPropertyValue(p);
        if (!v || SKIP[p] === v) continue;
        /* 테두리는 변마다 셋이 한 몸 — 사이트 바탕 규칙(모든 상자 solid · 두께 0)에서 모양만 옮기면 기본 두께로 회색 칸이 그려진다 */
        const bs = /^border-(top|right|bottom|left)-/.exec(p);
        if (bs && (s.getPropertyValue('border-' + bs[1] + '-style') === 'none' || !(parseFloat(s.getPropertyValue('border-' + bs[1] + '-width')) > 0))) continue;
        if (p === 'width' && !blockish && o.tagName !== 'IMG') continue;
        if (p === 'background-image' && /url\(/i.test(v)) continue;   /* 바깥 사진은 못 싣는다 */
        if (p === '-webkit-text-fill-color' && v === s.color) continue;
        css += p + ':' + v + ';';
      }
      /* 글꼴: 사이트 글꼴 그대로(그 글꼴 파일은 찍을 때 그림에 심는다 — siteFonts), 못 심으면 먼백업 프리텐다드로 — 일반 글꼴 이름(serif …) 앞에 */
      const ff = s.fontFamily || '';
      css += 'font-family:' + fontStack(ff) + ';';
      noteFont(ff, s);
      if (s.position === 'relative' || s.position === 'sticky' || s.position === 'absolute') css += 'position:relative;';
      if (!o.firstChild && !/^(IMG|BR|HR|WBR)$/.test(o.tagName) && (bgOn(s.backgroundColor) || ['top', 'right', 'bottom', 'left'].some(k => parseFloat(s.getPropertyValue('border-' + k + '-width')) > 0 && s.getPropertyValue('border-' + k + '-style') !== 'none'))) css += 'height:' + s.height + ';' + (blockish ? '' : 'width:' + s.width + ';');
      if (o.tagName === 'IMG') {
        const q = o.getBoundingClientRect();
        if (q.width < 16 || q.height < 16) { c.setAttribute('data-mm-drop', ''); return; }
        css += 'width:' + q.width + 'px;height:' + q.height + 'px;object-fit:' + s.objectFit + ';';
        c.setAttribute('data-mm-src', o.currentSrc || o.src || '');
      }
      c.setAttribute('style', css);
      const oc = o.childNodes, cc = c.childNodes;
      for (let i = 0; i < oc.length; i++) inline(oc[i], cc[i], pc, false);
    }
    /* ---------- 사이트 글꼴을 그림에 ----------
       복제본이 쓰는 글꼴 이름 · 굵기 · 기울임을 적어 두고, 페이지의 @font-face 가운데 그 이름 · 굵기에 맞고 찍을 글자에 닿는
       조각(unicode-range)만 받아 data: 로 심는다 — 한글 웹글꼴은 수십 조각이라 다 받으면 무겁다 */
    const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|emoji|math|fangsong|-apple-system|blinkmacsystemfont|inherit|initial|unset)$/i;
    const famList = ff => String(ff || '').split(',').map(x => x.trim().replace(/^["']|["']$/g, '').trim()).filter(Boolean);
    function fontStack(ff) {
      const L = famList(ff);
      if (!L.length) return '"MM Pretendard",sans-serif';
      if (L.some(f => /mono|courier|consolas|menlo/i.test(f))) return ff;
      const out = L.map(f => GENERIC.test(f) ? f : '"' + f.replace(/"/g, '') + '"');
      const i = L.findIndex(f => GENERIC.test(f));
      out.splice(i < 0 ? out.length : i, 0, '"MM Pretendard"');
      return out.join(',');
    }
    let fontUse = new Map();
    function noteFont(ff, s) {
      const w = parseInt(s.fontWeight, 10) || 400, it = /italic|oblique/.test(s.fontStyle) ? 'italic' : 'normal';
      famList(ff).filter(f => !GENERIC.test(f)).slice(0, 4).forEach(f => {
        const k = f.toLowerCase(); let u = fontUse.get(k); if (!u) fontUse.set(k, u = { name: f, w: new Set(), it: new Set() });
        u.w.add(w); u.it.add(it);
      });
    }
    /* 선언 나누기 — data: 주소 안의 ; 에서 자르지 않게 괄호 · 따옴표 안은 건너뛴다 */
    function decls(body) {
      const d = {}; let cur = '', dep = 0, q = '';
      const put = () => { const i = cur.indexOf(':'); if (i > 0) d[cur.slice(0, i).trim().toLowerCase()] = cur.slice(i + 1).trim(); cur = ''; };
      for (const ch of body) {
        if (q) { if (ch === q) q = ''; cur += ch; continue; }
        if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
        if (ch === '(') dep++; else if (ch === ')') dep = Math.max(0, dep - 1);
        if (ch === ';' && !dep) { put(); continue; }
        cur += ch;
      }
      put(); return d;
    }
    function facesIn(css, base, out) {
      const re = /@font-face\s*\{([^}]*)\}/gi; let m;
      while ((m = re.exec(css))) {
        const d = decls(m[1]); const fam = famList(d['font-family'])[0];
        if (!fam || !d.src) continue;
        const srcs = []; const sr = /url\(\s*(['"]?)([^'")]+)\1\s*\)\s*(?:format\(\s*['"]?([\w-]+)['"]?\s*\))?/g; let u;
        while ((u = sr.exec(d.src))) srcs.push({ url: u[2], fmt: (u[3] || '').toLowerCase() });
        if (srcs.length) out.push({ fam, w: d['font-weight'] || '400', st: /italic|oblique/i.test(d['font-style'] || '') ? 'italic' : 'normal', ur: d['unicode-range'] || '', srcs, base });
      }
    }
    async function pageFaces() {
      const out = [], seen = new Set();
      const walk = async (rules, base) => {
        for (const r of Array.from(rules || [])) {
          try {
            if (r.type === 5) facesIn(r.cssText, base, out);   /* CSSFontFaceRule */
            else if (r.type === 3 && r.styleSheet) await sheet(r.styleSheet, r.href ? new URL(r.href, base).href : base);   /* @import */
            else if (r.cssRules) await walk(r.cssRules, base);   /* @media · @supports · @layer */
          } catch (e) { }
        }
      };
      const sheet = async (sh, base) => {
        const href = sh.href || base; if (seen.has(sh)) return; seen.add(sh);
        let rules = null; try { rules = sh.cssRules; } catch (e) { rules = null; }
        if (rules) { await walk(rules, href); return; }
        if (sh.href) { try { const t = await (await fetch(sh.href, { credentials: 'omit' })).text(); facesIn(t, sh.href, out); } catch (e) { } }   /* 다른 곳 글꼴 CSS — 규칙을 못 읽으면 글로 받아 읽는다 */
      };
      for (const sh of Array.from(document.styleSheets)) await sheet(sh, location.href);
      return out;
    }
    const wRange = w => { w = String(w || '400').trim().toLowerCase(); if (w === 'normal') return [400, 400]; if (w === 'bold') return [700, 700]; const p = w.split(/\s+/).map(x => parseInt(x, 10)).filter(x => x > 0); return p.length ? [p[0], p[p.length - 1]] : [400, 400]; };
    function urHits(ur, cps) {
      if (!ur) return true;
      const rs = ur.split(',').map(x => x.trim().replace(/^u\+/i, '')).filter(Boolean).map(x => {
        if (/\?/.test(x)) return [parseInt(x.replace(/\?/g, '0'), 16), parseInt(x.replace(/\?/g, 'F'), 16)];
        const p = x.split('-'); const a = parseInt(p[0], 16), b = p[1] ? parseInt(p[1], 16) : a; return [a, b];
      }).filter(r => r[0] >= 0 && r[1] >= r[0]);
      for (const c of cps) for (const r of rs) if (c >= r[0] && c <= r[1]) return true;
      return false;
    }
    const MIME = { woff2: 'font/woff2', woff: 'font/woff', truetype: 'font/ttf', opentype: 'font/otf' };
    async function fontData(src, base) {
      let url = ''; try { url = new URL(src.url, base).href; } catch (e) { return null; }
      if (/^data:/i.test(url)) return url;
      const mime = MIME[src.fmt] || (/\.woff2(\?|$)/i.test(url) ? 'font/woff2' : /\.woff(\?|$)/i.test(url) ? 'font/woff' : /\.otf(\?|$)/i.test(url) ? 'font/otf' : /\.ttf(\?|$)/i.test(url) ? 'font/ttf' : 'font/woff2');
      try {
        const r = await fetch(url, { credentials: 'omit' });
        if (r.ok) { const b = await r.blob(); if (b.size > 6e6) return null; const d = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); return String(d).replace(/^data:[^;,]*/, 'data:' + mime); }
      } catch (e) { }
      try { const r = await chrome.runtime.sendMessage({ type: 'font-fetch', url, mime }); if (r && r.data) return r.data; } catch (e) { }   /* 페이지에서 못 받으면 확장앱이 */
      return null;
    }
    async function siteFonts(text) {
      if (!fontUse.size) return '';
      const cps = new Set(); for (const ch of String(text)) cps.add(ch.codePointAt(0));
      const faces = await pageFaces();
      const pick = [];
      fontUse.forEach(u => {
        const mine = faces.filter(f => f.fam.toLowerCase() === u.name.toLowerCase());
        if (!mine.length) return;
        u.it.forEach(it => u.w.forEach(w => {
          let c = mine.filter(f => f.st === it); if (!c.length) c = mine.filter(f => f.st === 'normal'); if (!c.length) c = mine;
          let hit = c.filter(f => { const r = wRange(f.w); return w >= r[0] && w <= r[1]; });
          if (!hit.length) { const dist = f => { const r = wRange(f.w); return w < r[0] ? r[0] - w : w - r[1]; }; const best = Math.min.apply(null, c.map(dist)); hit = c.filter(f => dist(f) === best); }
          hit.filter(f => urHits(f.ur, cps)).forEach(f => { if (pick.indexOf(f) < 0) pick.push(f); });
        }));
      });
      let css = '', total = 0;
      for (const f of pick.slice(0, 60)) {
        const src = f.srcs.find(s => s.fmt === 'woff2') || f.srcs.find(s => /\.woff2(\?|$)/i.test(s.url)) || f.srcs.find(s => s.fmt === 'woff') || f.srcs[0];
        const d = await fontData(src, f.base); if (!d) continue;
        total += d.length; if (total > 14e6) break;
        css += '@font-face{font-family:"' + f.fam.replace(/["\\]/g, '') + '";src:url(' + d + ');font-weight:' + wRange(f.w).join(' ') + ';font-style:' + f.st + ';' + (f.ur ? 'unicode-range:' + f.ur + ';' : '') + '}';
      }
      return css;
    }
    /* 걸친 글자만 감싸 칠하기 (뒤에서부터 — 앞쪽 글자 노드가 쪼개져도 남은 자리가 그대로) */
    function wrapRange(r, style) {
      if (!r || r.collapsed) return;
      const root = r.commonAncestorContainer, list = [];
      if (root.nodeType === 3) list.push(root);
      else { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let t = tw.nextNode(); t; t = tw.nextNode()) { try { if (r.intersectsNode(t)) list.push(t); } catch (e) { } } }
      const jobs = list.map(t => ({ t, a: t === r.startContainer ? r.startOffset : 0, z: t === r.endContainer ? r.endOffset : t.nodeValue.length }));
      for (let i = jobs.length - 1; i >= 0; i--) {
        const j = jobs[i]; if (j.a >= j.z || !j.t.nodeValue.slice(j.a, j.z).trim() && !/\S/.test(j.t.nodeValue)) continue;
        let t = j.t;
        if (j.z < t.nodeValue.length) t.splitText(j.z);
        if (j.a > 0) t = t.splitText(j.a);
        const sp = document.createElement('span'); sp.setAttribute('style', style);
        t.parentNode.insertBefore(sp, t); sp.appendChild(t);
      }
    }
    const DROP = 'script,style,link,meta,iframe,object,embed,video,audio,canvas,input,textarea,select,option,button,[role=button],svg,noscript,template,picture>source,mm-mongmongup,[aria-hidden=true],[data-mm-drop]';
    function tidy(c) {
      c.querySelectorAll(DROP).forEach(x => x.remove());
      /* 지우고 잘라 글이 비어 버린 상자는 걷는다 (원래 비어 있던 상자 — 줄 · 여백 — 는 둔다) */
      Array.from(c.querySelectorAll('[data-mm-t]')).reverse().forEach(x => { if (!(x.textContent || '').trim() && !x.querySelector('img')) x.remove(); });
      const keep = /^(style|src|alt|colspan|rowspan|dir|data-mm-src)$/;
      [c].concat(Array.from(c.querySelectorAll('*'))).forEach(x => { Array.from(x.attributes).forEach(a => { if (!keep.test(a.name)) x.removeAttribute(a.name); }); });
      c.querySelectorAll('a').forEach(a => { const s = document.createElement('span'); s.setAttribute('style', a.getAttribute('style') || ''); while (a.firstChild) s.appendChild(a.firstChild); a.replaceWith(s); });
    }
    async function images(c) {
      for (const im of Array.from(c.querySelectorAll('img'))) {
        const src = im.getAttribute('data-mm-src'); im.removeAttribute('data-mm-src');
        let d = null;
        try { d = src ? await A.picData(new URL(src, location.href).href) : null; } catch (e) { d = null; }
        if (d && d.data) im.setAttribute('src', d.data); else im.remove();
      }
    }
    /* 고른 곳 밖 장식은 빼기: 첫 글 위 · 마지막 글 아래로 걸친 가로줄(위 · 아래 테두리)과 바깥 여백 — 응답 사이 줄은 그대로.
       상자(옆 테두리 · 바탕 · 그림자가 있는 말풍선 등)의 제 테두리 · 안 여백은 둔다 */
    function trimEdge(clone, top) {
      const side = top ? 'top' : 'bottom', hit = n => n.nodeType === 3 ? !!n.nodeValue.trim() : n.tagName === 'IMG';
      const tw = document.createTreeWalker(clone, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let target = null;
      for (let n = tw.nextNode(); n; n = tw.nextNode()) if (hit(n)) { target = n; if (top) break; }
      if (!target) return;
      for (let e = target.nodeType === 1 ? target : target.parentElement; e; e = e === clone ? null : e.parentElement) {
        const st = e.style;
        const box = (parseFloat(st.getPropertyValue('border-left-width')) || 0) + (parseFloat(st.getPropertyValue('border-right-width')) || 0) > 0 || !!st.getPropertyValue('background-color') || !!st.getPropertyValue('box-shadow') || !!st.getPropertyValue('background-image');
        if (!box) { st.setProperty('border-' + side + '-width', '0px'); st.setProperty('padding-' + side, '0px'); }
        st.setProperty('margin-' + side, '0px');
      }
    }
    async function cloneOne(root, piece, marks, edge) {
      const pc = clipTo(piece, root); if (!pc) return null;
      const rr = root.getBoundingClientRect();
      const clone = root.cloneNode(true);
      const P0 = mapRange(root, clone, pc); if (!P0) return null;
      const mk = [];
      for (const m of marks) for (const r of m.rs) { const x = inter(r, pc); const y = x && mapRange(root, clone, x); if (y && !y.collapsed) mk.push({ kind: m.kind, c: m.c, r: y }); }
      /* 원래 글이 있던 상자 표시 — 지운 뒤 빈 상자를 걷을 때 */
      [clone].concat(Array.from(clone.querySelectorAll('*'))).forEach(x => { if ((x.textContent || '').trim()) x.setAttribute('data-mm-t', ''); });
      inline(root, clone, pc, true);
      /* 범위 밖을 자르고 → 지울 곳 → 형광펜 → 가리기(위) */
      try { const a = document.createRange(); a.setStart(clone, 0); a.setEnd(P0.startContainer, P0.startOffset); a.deleteContents(); } catch (e) { }
      try { const z = document.createRange(); z.setStart(P0.endContainer, P0.endOffset); z.setEnd(clone, clone.childNodes.length); z.deleteContents(); } catch (e) { }
      mk.filter(x => x.kind === 'del').reverse().forEach(x => { try { x.r.deleteContents(); } catch (e) { } });
      mk.filter(x => x.kind === 'hl').reverse().forEach(x => wrapRange(x.r, 'background-color:' + rgba(S.cfg.hl[x.c], S.cfg.hlOp) + ';border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone'));
      mk.filter(x => x.kind === 'mask').reverse().forEach(x => wrapRange(x.r, 'color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;background-color:rgba(128,128,128,.22);border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone'));
      tidy(clone);
      if (edge && edge.first) trimEdge(clone, true);
      if (edge && edge.last) trimEdge(clone, false);
      if (!(clone.textContent || '').trim() && !clone.querySelector('img')) return null;
      await images(clone);
      /* 뿌리: 화면에서 쓰던 폭 그대로, 바깥 좌우 여백은 뺀다 */
      clone.style.marginLeft = '0px'; clone.style.marginRight = '0px'; clone.style.width = Math.round(rr.width) + 'px'; clone.style.maxWidth = 'none';
      return { el: clone, w: rr.width };
    }
    function listGap(root) {
      for (let x = root.parentElement, d = 0; x && d < 3; x = x.parentElement, d++) { const g = parseFloat(getComputedStyle(x).rowGap); if (g > 0) return g; }
      return 0;
    }
    async function build(ps) {
      let lost = 0;
      fontUse = new Map();
      const marks = S.marks.map(m => ({ kind: m.kind, c: m.c, rs: m.rs.filter(live) })).filter(m => { if (!m.rs.length) { lost++; return false; } return true; });
      const groups = [];
      if (ps.length > 1) ps.forEach(p => groups.push({ root: A.msgOf(p.startContainer) || elOf(p.commonAncestorContainer), piece: p }));
      else {
        let root = elOf(ps[0].commonAncestorContainer);
        while (root && root !== document.body && /^inline/.test(getComputedStyle(root).display)) root = root.parentElement;
        groups.push({ root, piece: ps[0] });
      }
      const outs = [];
      for (let gi = 0; gi < groups.length; gi++) { const g = groups[gi]; if (!g.root) continue; const o = await cloneOne(g.root, g.piece, marks, { first: gi === 0, last: gi === groups.length - 1 }); if (o) outs.push(o); }
      if (!outs.length) return { empty: true, lost };
      const W = clamp(Math.round(Math.max.apply(null, outs.map(o => o.w))), 240, 1100);
      const gap = groups.length > 1 ? listGap(groups[0].root) : 0;
      const hp = clamp(Math.round(S.cfg.hpad >= 0 ? S.cfg.hpad : DEF.hpad), 0, 150);
      const wrap = document.createElement('div');
      wrap.setAttribute('style', 'width:' + W + 'px;box-sizing:content-box;padding:0 ' + hp + 'px;display:flex;flex-direction:column;gap:' + gap + 'px;font-family:"MM Pretendard",sans-serif;-webkit-text-size-adjust:100%');
      outs.forEach(o => wrap.appendChild(o.el));
      const q = groups[0].root.getBoundingClientRect();
      const bg = 'rgb(' + A.pageRGB(clamp(q.left + 6, 1, innerWidth - 2), clamp(q.top + 6, 1, innerHeight - 2)).join(',') + ')';
      let fontCss = '';
      try { fontCss = await siteFonts(wrap.textContent || ''); } catch (e) { fontCss = ''; }
      return { html: wrap.outerHTML, width: W + hp * 2, bg, lost, fontCss };
    }
    /* 찍는 곳 뒤의 채팅 배경 사진 (응답 안 사진은 아님) */
    async function findPhoto(ps) {
      let r = null; try { r = ps[0].getBoundingClientRect(); } catch (e) { r = null; }
      const x = clamp(r ? r.left + 10 : innerWidth / 2, 1, innerWidth - 2), y = clamp(r ? r.top + 6 : innerHeight / 2, 1, innerHeight - 2);
      let best = null;
      for (const e of document.elementsFromPoint(x, y)) {
        if (A.host() && (A.host() === e || A.host().contains(e))) continue;
        if (A.msgOf(e)) continue;
        const q = e.getBoundingClientRect(); if (q.width < 160 || q.height < 160) continue;
        let src = '';
        if (e.tagName === 'IMG') src = e.currentSrc || e.src;
        else { const m = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(e).backgroundImage || ''); if (m) src = m[1]; }
        if (src && (!best || q.width * q.height > best.a)) best = { src, a: q.width * q.height };
      }
      if (!best) return '';
      try { const d = await A.picData(new URL(best.src, location.href).href); return (d && d.data) || ''; } catch (e) { return ''; }
    }
    function fileName() {
      const t = String(A.title() || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 60) || '스크린샷';
      const d = new Date(), p = n => ('0' + n).slice(-2);
      return t + '_' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + '-' + p(d.getMinutes()) + '-' + p(d.getSeconds()) + '.png';
    }
    async function shoot() {
      if (S.busy) return;
      const ps = pieces() || selPieces();
      if (!ps || !ps.length) { toast('시작점과 종료점을 설정하거나 문구를 드래그해 주세요.'); return; }
      S.busy = true;
      toast('스크린샷 저장 중…', 0);
      try {
        const b = await build(ps);
        if (b.empty) { toast(S.marks.some(m => m.kind === 'del') ? '삭제 표시가 캡처할 부분을 전부 덮고 있어요. 표시를 눌러 푼 뒤 다시 해 주세요.' : '내용이 모두 삭제되었습니다.', 5000); return; }
        const photo = S.cfg.vis > 0 ? await findPhoto(ps) : '';
        const r = await chrome.runtime.sendMessage({ type: 'shot', html: b.html, width: b.width, bg: b.bg, photo, vis: S.cfg.vis, vpad: S.cfg.vpad, fontCss: b.fontCss || '', name: fileName() });
        if (!r || !r.ok) throw new Error((r && r.error) || '그리지 못했습니다');
        close();
        result(r, b.lost, !!photo);
      } catch (e) { toast('스크린샷을 만들지 못했습니다 — ' + ((e && e.message) || e), 6000); }
      finally { S.busy = false; }
    }
    function result(r, lost, photo) {
      ensureCss();
      if (res) res.remove();
      res = el('div', 'tres');
      res.innerHTML = (r.thumb ? '<img alt="" src="' + r.thumb + '">' : '') + '<span>스크린샷을 PNG로 저장했습니다' + (photo ? ' (배경 사진 포함)' : '') + '<br><small>' + esc(r.where || '다운로드/먼백업_이미지') + (r.w ? ' · ' + r.w + '×' + r.h : '') + '</small>' +
        (lost ? '<br><small class="warn">표시 ' + lost + '개는 그 자리를 못 찾아 빠졌어요 — 화면이 다시 그려진 것 같아요</small>' : '') +
        (r.dirPerm ? '<br><small class="warn">고른 폴더(' + esc(r.dirPerm) + ')에 쓸 권한이 끊겨 다운로드 폴더에 저장했습니다</small>' : '') + '</span>';
      res.appendChild(A.btn('✕', () => { res.remove(); res = null; }, 'tk x'));
      R().appendChild(res);
      placeAt(res);
      const q = res.getBoundingClientRect(); A.lookApply(q.left + q.width / 2, q.top + q.height / 2);
      setTimeout(() => { if (res) { res.remove(); res = null; } }, lost || r.dirPerm ? 14000 : 8000);
    }

    /* ================= 선택 범위 삭제 ================= */
    const TURN_SEL = '[data-message-group-id],[data-search-message-id]';
    const outerTurn = g => !(g.parentElement && g.parentElement.closest(TURN_SEL));
    const crackId = g => g.getAttribute('data-message-group-id') || g.getAttribute('data-search-message-id') || '';
    function turnText(n) {
      let out = '';
      const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, { acceptNode: t => { const p = t.parentElement; return !p || p.closest('button,[role=button],[data-search-ignore],svg,script,style,textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
      for (let t = tw.nextNode(); t; t = tw.nextNode()) out += t.nodeValue + ' ';
      return out.replace(/\s+/g, ' ').trim();
    }
    function sameText(cur, want) {
      const L = String(cur || '').replace(/\s+/g, ' ').trim(), W = String(want || '').replace(/\s+/g, ' ').trim();
      if (!L || !W) return false;
      return L.includes(W.slice(0, Math.min(56, W.length))) && (W.length < 80 || L.includes(W.slice(-40)));
    }
    /* 고른 글자가 실제로 든 것만 (단추 · 이름표 줄 · 빈 조각은 안 센다) */
    function pickedIn(ps, n) {
      for (const p of ps) {
        const box = document.createRange(); box.selectNodeContents(n);
        const x = inter(p, box); if (!x) continue;
        const f = x.cloneContents(); f.querySelectorAll('button,[role=button],[data-search-ignore],svg,script,style').forEach(e => e.remove());
        if ((f.textContent || '').trim()) return true;
      }
      return false;
    }
    function delTargets(ps) {
      if (A.isRofan) {
        return A.rfTurns().filter(t => !t.first && pickedIn(ps, t.node)).map(t => ({ node: t.node, text: turnText(t.node) }))
          .sort((a, b) => a.node.getBoundingClientRect().top - b.node.getBoundingClientRect().top);
      }
      if (A.isTeapot) {   /* 티팟: 턴(내 글 + 응답) 상자 — 아직 저장 안 된 턴(c_…)은 빼고 */
        const seen = new Set(), out = [];
        for (const n of A.tpNodes()) {
          const turn = n.closest('[data-turn-key]'), it = turn && turn.querySelector('[data-message-id]'), id = it && it.getAttribute('data-message-id');
          if (!turn || !id || /^c_/.test(id) || seen.has(turn) || !pickedIn(ps, turn)) continue;
          seen.add(turn); out.push({ id, node: turn, text: turnText(turn) });
        }
        return out.sort((a, b) => a.node.getBoundingClientRect().top - b.node.getBoundingClientRect().top);
      }
      if (A.isCrack) {
        return Array.from(document.querySelectorAll(TURN_SEL)).filter(g => outerTurn(g) && crackId(g) && !/^(temp|error-message)/.test(crackId(g)) && pickedIn(ps, g))
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
          .map(g => ({ id: crackId(g), node: g, text: turnText(g) }));
      }
      return [];
    }
    /* 화면이 바뀌는 즉시(MutationObserver) · 50ms 마다 다시 본다 */
    function waitFor(fn, ms) {
      return new Promise(resolve => {
        let done = false, iv = 0, tm = 0, mo = null, q = false;
        const fin = v => { if (done) return; done = true; clearInterval(iv); clearTimeout(tm); try { if (mo) mo.disconnect(); } catch (e) { } resolve(v); };
        const chk = () => { q = false; if (done) return; let v = null; try { v = fn(); } catch (e) { v = null; } if (v) fin(v); };
        chk(); if (done) return;
        try { mo = new MutationObserver(() => { if (!q) { q = true; requestAnimationFrame(chk); } }); mo.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true }); } catch (e) { }
        iv = setInterval(chk, 50); tm = setTimeout(() => fin(null), ms);
      });
    }
    function confirmDel(ts) {
      return new Promise(resolve => {
        ensureCss();
        const sc = el('div', 'tscrim'), d = el('div', 'tdlg'); sc.appendChild(d);
        const unit = A.isRofan || A.isTeapot ? '개 응답 턴' : '개 메시지';
        const cut = (t, end) => { t = String(t || '').replace(/\s+/g, ' '); return t.length <= 170 ? t : end ? '…' + t.slice(-170) : t.slice(0, 170) + '…'; };
        d.innerHTML = '<h2>선택 범위 삭제</h2><p class="warn">' + (A.isTeapot ? '선택한 문장이 든 응답 턴(내 글 · 응답)부터 대화 끝까지 모두 삭제합니다.' : A.isRofan ? '선택한 문장이 포함된 지문과 응답 턴을 모두 삭제합니다.' : '선택한 문장이 든 메시지(유저 · 캐릭터)를 하나씩 모두 삭제합니다.') + ' 삭제한 내용은 되돌릴 수 없습니다.</p>' +
          '<div class="cntl">삭제 대상 <b>' + ts.length + unit + '</b></div>' +
          '<div class="pv"><span>시작</span><p>' + esc(cut(ts[0].text, false)) + '</p></div><div class="pv"><span>종료</span><p>' + esc(cut(ts[ts.length - 1].text, true)) + '</p></div>' +
          (A.isTeapot ? '<p class="thint">티팟의 「삭제」(이 응답부터 끝까지)와 같은 요청을 한 번 보내고, 끝나면 페이지를 새로 불러와요.</p>' :
          '<p class="thint">사이트에서 지우는 그대로 아래(최신)부터 하나씩 누릅니다. 메뉴 · 확인창이 예상과 다르면 그 자리에서 멈춰요. 지우는 동안 화면이 회색으로 덮이고 <b>멈추기</b>로 설 수 있어요.' + (A.isCrack ? ' 처음이면 버려도 되는 방에서 한두 개로 먼저 해 보세요.' : '') + '</p>');
        const acts = el('div', 'acts');
        const fin = v => { sc.remove(); resolve(v); };
        acts.appendChild(A.btn('취소', () => fin(false), 'tk'));
        acts.appendChild(A.btn('정말 삭제', () => fin(true), 'tk dng'));
        d.appendChild(acts);
        sc.addEventListener('mousedown', e => { if (e.target === sc) fin(false); });
        R().appendChild(sc);
      });
    }
    /* 지우는 동안: 회색 판(사용자의 손만 막는다 — 매크로는 요소에 직접 보낸다) + 진행 + 멈추기 */
    function shade(on, done, total) {
      if (!on) { if (shadeEl) shadeEl.remove(); shadeEl = null; return; }
      ensureCss();
      if (!shadeEl) {
        shadeEl = el('div', 'tshade');
        shadeEl.appendChild(el('div', 'tpg', ''));
        const st = A.btn('멈추기', () => { S.stop = true; st.textContent = '멈추는 중…'; }, 'tk'); shadeEl.appendChild(st);
        ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click'].forEach(t => shadeEl.addEventListener(t, e => { if (!(e.composedPath()[0] && e.composedPath()[0].closest && e.composedPath()[0].closest('button'))) { e.stopPropagation(); if (t !== 'wheel' && t !== 'touchstart') e.preventDefault(); } }, { capture: false }));
        R().appendChild(shadeEl);
      }
      const pg = shadeEl.querySelector('.tpg'); if (pg) pg.textContent = '선택 범위 삭제 중 · ' + (done || 0) + '/' + (total || 0);
    }
    const mainConfirm = on => chrome.runtime.sendMessage({ type: 'main-confirm', on: !!on }).catch(() => null);

    /* --- wrtn 채팅: 메시지 하나 (실측한 사이트 순서: 메시지 옵션 메뉴 → 삭제 → 확인창 삭제) --- */
    const own = n => { const h = A.host(); return !!(h && n && (h === n || h.contains(n))); };
    function crackFindConfirm() {
      const ok = new Set();
      for (const d of document.querySelectorAll('[role="dialog"],[role="alertdialog"]')) {
        if (own(d) || !/삭제하시겠어요|되돌릴 수 없어요/.test(d.textContent || '')) continue;
        const bs = Array.from(d.querySelectorAll('button')), del = bs.filter(b => (b.textContent || '').trim() === '삭제');
        if (del.length === 1 && bs.some(b => (b.textContent || '').trim() === '취소')) ok.add(del[0]);
      }
      if (ok.size === 1) return Array.from(ok)[0];
      if (ok.size > 1) return null;
      /* 역할 표시가 없는 확인창: 문구에서 위로 올라가 「삭제」 · 「취소」 를 함께 가진 상자 */
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (!/삭제하시겠어요|되돌릴 수 없어요/.test(n.data)) continue;
        const e0 = n.parentElement; if (!e0 || e0.closest(TURN_SEL) || own(e0)) continue;
        let box = e0;
        for (let up = 0; box && box !== document.body && up < 10; up++, box = box.parentElement) {
          const bs = Array.from(box.querySelectorAll('button')), del = bs.filter(b => (b.textContent || '').trim() === '삭제');
          if (del.length > 1) break;
          if (del.length === 1 && bs.some(b => (b.textContent || '').trim() === '취소')) { ok.add(del[0]); break; }
        }
      }
      return ok.size === 1 ? Array.from(ok)[0] : null;
    }
    function crackFindBar() {
      const oks = Array.from(document.querySelectorAll('button')).filter(b => (b.textContent || '').trim() === '메시지 삭제' && !b.closest(TURN_SEL) && !own(b) &&
        b.parentElement && Array.from(b.parentElement.querySelectorAll('button')).some(x => (x.textContent || '').trim() === '취소'));
      return oks.length === 1 ? oks[0] : null;
    }
    function crackLeaveBar() { const ok = crackFindBar(); const c = ok && Array.from(ok.parentElement.querySelectorAll('button')).find(x => (x.textContent || '').trim() === '취소'); if (c) { try { c.click(); } catch (e) { } } }
    const isTrashIcon = b => { const p = b.querySelector('path'); return !!p && /^M15\.44 3\.9H8\.56V2\.3/.test(p.getAttribute('d') || '') && !(b.textContent || '').trim() && !b.getAttribute('aria-label'); };
    /* 이 묶음의 단추: 바깥 묶음이 이 묶음이고 화면에 보이는 것만 (다시 생성한 다른 판의 숨은 단추는 빼고) */
    const outerOf = n => { let g = n.closest(TURN_SEL); while (g && g.parentElement && g.parentElement.closest(TURN_SEL)) g = g.parentElement.closest(TURN_SEL); return g; };
    const mine = (g, n) => outerOf(n) === g && n.getClientRects().length > 0;
    const SITE = {
      story: { item: '삭제', triggers: g => Array.from(g.querySelectorAll('button[aria-label="메시지 옵션"]')).filter(b => mine(g, b)).map(b => b.closest('[aria-haspopup="menu"]') || b), direct: () => [], confirm: crackFindConfirm, leave: () => { } },
      character: { item: '삭제하기', triggers: g => Array.from(g.querySelectorAll('[aria-haspopup="menu"]')).filter(b => mine(g, b)), direct: g => Array.from(g.querySelectorAll('button')).filter(b => mine(g, b) && isTrashIcon(b)), confirm: crackFindBar, leave: crackLeaveBar }
    };
    async function closeMenus() {
      if (!document.querySelector('[role="menu"]')) return true;
      try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); } catch (e) { }
      if (await waitFor(() => !document.querySelector('[role="menu"]'), 600)) return true;
      const t = document.querySelector('[aria-haspopup="menu"][aria-expanded="true"]');
      if (t) { try { t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerType: 'mouse', isPrimary: true })); } catch (e) { } }
      return !!(await waitFor(() => !document.querySelector('[role="menu"]'), 600));
    }
    async function openMenu(tr) {
      const opened = () => {
        if (tr.getAttribute('aria-expanded') !== 'true') return null;
        const ms = Array.from(document.querySelectorAll('[role="menu"]')).filter(m => { const by = m.getAttribute('aria-labelledby'); return !tr.id || !by || by === tr.id; });
        return ms.length === 1 ? ms[0] : null;
      };
      try { tr.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerType: 'mouse', isPrimary: true })); } catch (e) { }
      let m = await waitFor(opened, 700);
      if (!m && tr.getAttribute('aria-expanded') !== 'true') { try { tr.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); } catch (e) { } m = await waitFor(opened, 700); }
      if (!m && tr.getAttribute('aria-expanded') !== 'true') { try { tr.click(); } catch (e) { } m = await waitFor(opened, 700); }
      return m;
    }
    const groupIds = () => Array.from(document.querySelectorAll(TURN_SEL)).filter(outerTurn).map(crackId).filter(Boolean);
    async function crackOne(t, site) {
      const sel = '[data-message-group-id="' + CSS.escape(t.id) + '"],[data-search-message-id="' + CSS.escape(t.id) + '"]';
      const g = Array.from(document.querySelectorAll(sel)).find(outerTurn);
      if (!g) return { stop: '지울 메시지를 화면에서 찾지 못했어요' };
      const before0 = turnText(g);
      if (!sameText(before0, t.text)) return { stop: '지울 메시지의 글이 고를 때와 달라요' };
      const trs = site.triggers(g), direct = trs.length ? [] : site.direct(g);
      if (!trs.length && !direct.length) return { skip: '메뉴 없음' };
      if (trs.length > 1 || direct.length > 1) return { stop: '한 메시지에 메뉴 단추가 여러 개예요(구조가 예상과 달라요)' };
      try { g.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { }
      if (!(await closeMenus())) return { stop: '열린 메뉴가 닫히지 않아요' };
      /* 다른 메시지로 열려 있던 확인은 먼저 닫는다 — 남겨 두면 빗나간 누름이 그 묵은 「삭제」 를 누른다 */
      if (site.confirm()) { site.leave(); if (!(await waitFor(() => !site.confirm(), 800))) return { stop: '이미 열린 삭제 확인이 있어요 — 닫고 다시 해 주세요' }; }
      let items;
      if (trs.length) {
        const menu = await openMenu(trs[0]);
        if (!menu) { await closeMenus(); return { stop: '메시지 메뉴가 열리지 않았어요' }; }
        items = Array.from(menu.querySelectorAll('[role="menuitem"]')).filter(i => (i.textContent || '').trim() === site.item);
        if (items.length !== 1) { await closeMenus(); return { stop: '메뉴에서 「' + site.item + '」 를 찾지 못했어요' }; }
      } else items = direct;
      if (items[0].hasAttribute('data-disabled') || items[0].getAttribute('aria-disabled') === 'true' || items[0].disabled) { await closeMenus(); return { skip: '생성 중' }; }
      const before = groupIds();
      items[0].click();
      const ok = await waitFor(() => site.confirm() || (!g.isConnected && !document.querySelector(sel) && 'gone'), 2500);
      if (!ok) { await closeMenus(); site.leave(); return { stop: '삭제 확인창이 뜨지 않았어요' }; }
      if (ok !== 'gone') ok.click();
      const r = await waitFor(() => {
        const now = Array.from(document.querySelectorAll(sel)).find(outerTurn);
        if (!now) return 'gone';
        const tx = turnText(now);
        return tx && !sameText(tx, before0) ? 'swapped' : null;   /* 묶음은 남고 다시 생성한 다른 판이 보인다 */
      }, 8000);
      if (!r) { site.leave(); return { stop: '눌렀는데도 메시지가 그대로예요(사이트가 삭제를 받지 않았을 수 있어요)' }; }
      await sleep(150);
      const now = new Set(groupIds()), lostN = before.filter(x => x !== t.id && !now.has(x)).length;
      if (lostN) return { done: true, swapped: r === 'swapped', stop: '다른 메시지 ' + lostN + '개가 같이 사라졌어요' };
      return { done: true, swapped: r === 'swapped' };
    }
    /* --- 로판: 턴 하나 (턴마다 휴지통 하나 — 사이트의 확인은 MAIN 쪽에서 미리 예로) --- */
    function rofanConfirmBtn() {
      for (const d of document.querySelectorAll('[role="dialog"],[role="alertdialog"]')) {
        if (own(d)) continue;
        const bs = Array.from(d.querySelectorAll('button')), ok = bs.filter(b => /^(삭제|확인|예|네)$/.test((b.textContent || '').trim()));
        if (ok.length === 1 && bs.some(b => /^(취소|아니(오|요))$/.test((b.textContent || '').trim()))) return ok[0];
      }
      return null;
    }
    async function rofanOne(t) {
      let node = document.querySelector('[data-mm-del="' + t.mk + '"]');
      if (!node) { const hits = A.rfTurns().filter(x => !x.first && sameText(turnText(x.node), t.text)); if (hits.length === 1) node = hits[0].node; }
      if (!node) return { stop: '지울 턴을 화면에서 찾지 못했어요' };
      if (!sameText(turnText(node), t.text)) return { stop: '지울 턴의 글이 고를 때와 달라요' };
      const bs = Array.from(node.querySelectorAll('button')).filter(A.rfIsTrash);
      if (bs.length !== 1) return { stop: '그 턴의 휴지통 단추를 찾지 못했어요' };
      try { node.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { }
      await sleep(45);
      const n0 = A.rfTurns().length;
      bs[0].click();
      let r = await waitFor(() => !node.isConnected || A.rfTurns().length < n0 || (rofanConfirmBtn() && 'dlg'), 8000);
      if (r === 'dlg') { rofanConfirmBtn().click(); r = await waitFor(() => !node.isConnected || A.rfTurns().length < n0, 8000); }
      if (!r) return { stop: '눌렀는데도 턴이 그대로예요(사이트가 삭제를 받지 않았을 수 있어요)' };
      return { done: true };
    }
    async function runDel() {
      if (S.busy) return;
      const ps = pieces() || selPieces();
      if (!ps) { toast('시작점과 종료점을 모두 설정해 주세요.'); return; }
      const ts = delTargets(ps);
      if (!ts.length) { toast(A.isRofan || A.isTeapot ? '선택 문장이 포함된 삭제 가능한 응답 턴을 찾지 못했습니다.' : '고른 글이 든 메시지를 찾지 못했습니다.'); return; }
      if (A.isTeapot) return tpDel(ts);
      if (!(await confirmDel(ts))) return;
      S.busy = true; S.stop = false;
      const mk = Math.random().toString(36).slice(2, 8);
      ts.forEach((t, i) => { t.mk = mk + i; try { t.node.setAttribute('data-mm-del', t.mk); } catch (e) { } });
      if (bar) bar.hidden = true; if (pal) pal.hidden = true; if (tst) tst.hidden = true; clearPaint();
      shade(true, 0, ts.length);
      await mainConfirm(true);
      const site = A.isCrack ? SITE[/character-chats/.test((A.crackRoute() || {}).chat || '') ? 'character' : 'story'] : null;
      let done = 0, skipped = 0, swapped = 0, stop = '';
      try {
        for (const t of ts.slice().reverse()) {   /* 아래(최신)부터 */
          if (S.stop) { stop = '멈추기를 눌렀어요'; break; }
          const r = A.isRofan ? await rofanOne(t) : await crackOne(t, site);
          if (r.done) { done++; if (r.swapped) swapped++; shade(true, done, ts.length); }
          if (r.skip) skipped++;
          if (r.stop) { stop = r.stop; break; }
          await sleep(A.isRofan ? 150 : 40);
        }
      } catch (e) { stop = (e && e.message) || String(e); }
      finally {
        await mainConfirm(false);
        try { if (A.isCrack) await closeMenus(); } catch (e) { }
        document.querySelectorAll('[data-mm-del]').forEach(n => n.removeAttribute('data-mm-del'));
        shade(false); S.busy = false;
      }
      close();
      const unit = A.isRofan ? '개 응답 턴' : '개 메시지';
      const extra = (skipped ? ' · ' + skipped + '개는 건너뜀(생성 중이거나 메뉴 없음)' : '') + (swapped ? ' · ' + swapped + '개는 다시 생성한 다른 판이 남아 있어요' : '');
      toast(stop ? done + '개 삭제 후 멈췄어요 — ' + stop + '. 남은 ' + (ts.length - done - skipped) + '개는 그대로예요.' + extra : done + unit + (A.isRofan ? '을' : '를') + ' 삭제했습니다.' + extra, stop ? 9000 : 5000);
    }

    /* 티팟: 서버가 「이 메시지부터 끝까지」 만 지운다 — 고른 범위가 끝까지일 때 첫 턴에 한 번 */
    async function tpDel(ts) {
      S.busy = true;
      let chk = null;
      try { chk = await A.tpDelCheck(ts.map(x => x.id)); } catch (e) { chk = { why: (e && e.status === 401 ? '티팟 로그인이 풀렸어요 — 페이지를 새로 고쳐 주세요' : '티팟 기록을 받지 못했어요' + (e && e.status ? ' (HTTP ' + e.status + ')' : '')) }; }
      S.busy = false;
      if (!chk || !chk.ok) { toast((chk && chk.why) || '지울 수 없어요', 9000); return; }
      const n = Math.max(chk.n, ts.length);
      if (!(await confirmDel(ts, n))) return;
      S.busy = true;
      if (bar) bar.hidden = true; if (pal) pal.hidden = true; if (tst) tst.hidden = true; clearPaint();
      shade(true, 0, n);
      let err = '';
      try { await A.tpDelFrom(ts[0].id); } catch (e) { err = e && e.status ? 'HTTP ' + e.status : String((e && e.message) || e); }
      shade(false); S.busy = false;
      close();
      if (err) { toast('삭제하지 못했어요 — ' + err, 9000); return; }
      toast(n + '개 응답 턴을 삭제했습니다. 페이지를 새로 불러와요.', 4000);
      setTimeout(() => location.reload(), 900);
    }

    /* ---------- 페이지 입력 ---------- */
    /* 형광펜을 켜 둔 동안 끌어 고르면 칠한다 */
    document.addEventListener('mouseup', e => {
      if (S.mode !== 'shot' || S.arm === '' || S.busy) return;
      const h = A.host(); if (h && e.composedPath().includes(h)) return;
      setTimeout(() => { if (S.mode === 'shot' && S.arm !== '') addHL(+S.arm); }, 40);
    }, true);
    /* 표시를 누르면 푼다 (끌어 고른 것이 아닐 때) */
    let downXY = null;
    document.addEventListener('pointerdown', e => { downXY = S.mode === 'shot' ? [e.clientX, e.clientY, Date.now()] : null; }, true);
    document.addEventListener('click', e => {
      if (S.mode !== 'shot' || S.busy || !downXY) return;
      const h = A.host(); if (h && e.composedPath().includes(h)) return;
      if (Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 10 || Date.now() - downXY[2] > 700) return;
      const s = getSelection(); if (s && !s.isCollapsed) return;
      const i = hitMark(e.clientX, e.clientY); if (i < 0) return;
      e.preventDefault(); e.stopPropagation();
      const k = S.marks[i].kind; S.marks.splice(i, 1); paintHL();
      toast(k === 'del' ? '삭제 표시를 한 곳 풀었습니다.' : k === 'mask' ? '가리기를 한 곳 풀었습니다.' : '형광펜을 한 곳 지웠습니다.');
    }, true);
    addEventListener('resize', () => { if (bar) paintBar(); }, { passive: true });

    return {
      open, close,
      active: () => !!S.mode || S.busy,
      busy: () => S.busy,
      esc: () => { if (pop) { pop.remove(); pop = null; return; } if (pal && S.arm !== '') { S.arm = ''; paintPal(); return; } if (!S.busy) close(); }
    };
  };
})();
