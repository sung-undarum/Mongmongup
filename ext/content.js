/* 먼백업 확장 — AI 사이트에서: 글을 긁으면 고른 글 옆에 [바로 내보내기 · 텍스트 발췌 · 편집 · 사이트로] 라벨이 뜬다
   · 범위 — 응답 단위: 응답마다 옆에 뜨는 (여기부터) → (여기까지) 알약으로. 사이트에서 응답이 어떻게 나뉘는지 읽는다
     (wrtn 채팅은 그대로, 다른 사이트는 처음에 허락을 받아 내 메시지 · 캐릭터 메시지를 한 번 눌러 알려 주고 확인한 뒤 등록)
   · 범위 — 직접 설정: 시작 위치 · 끝 위치를 따로 드래그(또는 눌러 그 문단)해서, 화면을 넘는 긴 글도 원하는 곳만
   · 긴 글을 바로 내보내면: 한 장 / 응답마다 / N장 / 장 높이에 맞춰 — 어디서 잘리는지 보고 고친다 */
(function () {
  /* 확장앱을 새로 깔거나 다시 읽으면 전에 걸린 스크립트는 연결이 끊긴 채 남는다 — 같은 판이 살아 있으면 그대로 두고,
     끊긴 것만 있으면 그 라벨을 치우고 새로 건다 (끊긴 쪽은 다음 움직임에 스스로 물러난다) */
  const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } };
  /* 1.13.26 웨일 사이드바 등 페이지를 틀(iframe) 안에 띄우는 곳에서도 뜨게 모든 틀에 걸리지만, 광고 · 작은 틀에서는 물러난다 */
  if (window.top !== window && (innerWidth < 260 || innerHeight < 320)) return;
  const prev = window.__mmContent;
  if (typeof prev === 'function') { let ok = false; try { ok = prev(); } catch (e) { ok = false; } if (ok) return; }
  try { document.querySelectorAll('mm-mongmongup').forEach(x => x.remove()); } catch (e) { }
  window.__mmContent = alive;
  let host = null, root = null, box = null, hintEl = null, panel = null;
  let cfg = { enabled: true, labels: { quick: true, text: true, edit: true, site: true, range: true }, pick: true, favs: [], quickTheme: '' };
  let clipNow = null, hideT = 0, themeNow = '', breaksNow = null, rng = null;
  /* 고정된 라벨: 응답 단위 · 직접 설정 · 전체로 고른 범위 — 다른 데를 누르거나 드래그가 풀려도 사라지지 않고, 선택 취소로만 풀린다 */
  let pinned = false, pinSig = '', rangeKind = '';
  const isPinned = () => !!(pinned && box && !box.hidden && clipNow);
  /* 라벨: 맨 위 [이미지 | 텍스트] (처음은 늘 이미지), 이미지에서 고른 ★ 테마, 텍스트의 방제 · 유저 이름 */
  let tabNow = 'img', themeSel = '', lastRect = null, lastRanged = false, rangeNow = null, profSeq = 0;
  const meta = { title: '', user: '', char: '', typed: {} };
  /* 사이트 규칙: 처음 들어간 채팅에서 사용자가 알려 준 대로 (메시지 · 유저/캐릭터 구분 · 방제 · 이름 자리) */
  let rule = null, ruleSkip = false, teach = null;
  let shownSig = '', gone = false;
  /* 연결이 끊겼으면(확장앱을 다시 읽음) 화면에서 물러난다 — 새로 걸린 스크립트가 맡는다 */
  function dead() {
    if (gone) return true;
    if (alive()) return false;
    gone = true;
    try { if (host) host.remove(); } catch (e) { }
    try { clearHL(); } catch (e) { }
    return true;
  }
  const isCoarse = () => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const loadRule = () => chrome.runtime.sendMessage({ type: 'rule-get', host: location.hostname }).then(r => { rule = (r && r.rule) || null; ruleSkip = !!(r && r.skip); }).catch(() => {});
  const ruleReady = loadRule();   /* 1.13.7 뷰어 설정이 규칙(응답 상자)을 안 뒤에 칠하게 */

  const loadCfg = () => chrome.runtime.sendMessage({ type: 'labels' }).then(r => { if (r) cfg = Object.assign(cfg, r, { labels: Object.assign({}, cfg.labels, r.labels || {}) }); lookApply(); }).catch(() => {});
  /* 라벨 색: 어둡게(기본) · 흰색 */
  /* 라벨 색: 흰색 · 어둡게 · 자동(라벨이 뜨는 자리의 페이지 배경 — 밝으면 흰 라벨, 어두우면 어두운 라벨) */
  let lookXY = null;
  function lookApply(x, y) {
    if (!host) return;
    if (x != null) lookXY = [x, y];
    let light = cfg.look === 'light';
    if (cfg.look !== 'light' && cfg.look !== 'dark') { const p = lookXY || [innerWidth / 2, innerHeight / 2]; light = pageLum(p[0], p[1]) > 0.55; }
    host.classList.toggle('light', light);
  }
  /* 그 자리 페이지의 밝기(0~1): 라벨 밑에 깔린 것부터 거슬러 올라가며 처음 만나는 (거의) 불투명한 배경색. 없으면 문서의 색 구성표 */
  function pageLum(x, y) { const c = pageRGB(x, y); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  /* 그 자리 페이지의 바탕색 [r,g,b] */
  function pageRGB(x, y) {
    let list = [];
    try { list = document.elementsFromPoint(clamp(x, 0, innerWidth - 1), clamp(y, 0, innerHeight - 1)).filter(n => n !== host && !(host && host.contains(n))); } catch (er) { list = []; }
    const rgbOf = n => {
      let c = ''; try { c = getComputedStyle(n).backgroundColor; } catch (er) { c = ''; }
      const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null;
      const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat), a = v.length > 3 ? v[3] : 1;
      return a > 0.5 ? [v[0], v[1], v[2]] : null;
    };
    /* 감싼 조상만 거슬러 오르면 옆에서 깔린 흰 판(위치를 잡은 형제 상자)을 놓치고 문서 바탕(어두운 색)을 읽는다 — 1.13.6.
       반투명(opacity < .5)한 상자 · 작은 단추는 바탕이 아니다 */
    const faint = n => { try { for (let k = n; k && k.nodeType === 1; k = k.parentElement) if (parseFloat(getComputedStyle(k).opacity) < 0.5) return true; } catch (er) { } return false; };
    for (const n of list) {
      const c = rgbOf(n); if (!c) continue;
      let q = null; try { q = n.getBoundingClientRect(); } catch (er) { q = null; }
      if (q && q.width < 60 && q.height < 60) continue;
      if (!faint(n)) return c;
    }
    /* 문서 바탕: html 이 투명하면 body 배경이 화면 전체에 깔린다 */
    if (document.body) { const c = rgbOf(document.body); if (c) return c; }
    let cs = ''; try { cs = getComputedStyle(document.documentElement).colorScheme || ''; } catch (er) { cs = ''; }
    const dark = /dark/.test(cs) && (!/light/.test(cs) || matchMedia('(prefers-color-scheme: dark)').matches);
    return dark ? [26, 26, 28] : [255, 255, 255];
  }
  loadCfg();
  chrome.storage.onChanged.addListener((ch, area) => { if (area !== 'local') return; if (ch.settings || ch['local:update']) loadCfg(); if (ch.siterules || ch['local:ruleskip']) loadRule().then(() => vwRe()); });

  function ui() {
    if (host) return;
    host = document.createElement('mm-mongmongup');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;left:0;top:0;width:0;height:0';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' +
      ':host{all:initial}' +
      '*{box-sizing:border-box}[hidden]{display:none!important}' +
      'svg.gi{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;display:block;flex:none;pointer-events:none}' +
      '.gi-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
      '.bar,.hint,.pnl{font:600 12.5px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#fff}' +
      '.bar{position:fixed;display:flex;gap:4px;align-items:center;padding:4px;border-radius:12px;background:rgba(30,30,34,.94);' +
      'box-shadow:0 8px 28px rgba(0,0,0,.28);animation:in .14s ease-out;max-width:calc(100vw - 16px);flex-wrap:wrap}' +
      '@keyframes in{from{opacity:0;transform:translateY(4px)}}' +
      'button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px;border-radius:9px;color:#fff;white-space:nowrap}' +
      'button:hover{background:rgba(255,255,255,.14)}' +
      'button.pri{background:#0a84ff}button.pri:hover{background:#2a94ff}' +
      'button.x{width:26px;padding:0;justify-content:center;opacity:.6}' +
      'button.vwg{width:26px;padding:0;justify-content:center;opacity:.75}button.vwg.on{opacity:1;color:#0a84ff}' +
      'svg.vi{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none;pointer-events:none}' +
      '.vw-ttl{font-weight:700;font-size:13px;padding:0 4px}' +
      '.vw-r{display:flex;align-items:center;gap:8px;padding:5px 6px;min-width:268px}.vw-r .lab{min-width:54px}' +
      '.vw-r input[type=range]{flex:1;min-width:110px;accent-color:#0a84ff;cursor:pointer}' +
      '.vw-r .vv{min-width:58px;text-align:right;font-variant-numeric:tabular-nums;opacity:.85}' +
      '.vw-r select{flex:1;min-width:150px;height:30px;border-radius:8px;border:0;padding:0 8px;font:inherit;background:rgba(255,255,255,.12);color:inherit}' +
      ':host(.light) .vw-r select{background:rgba(0,0,0,.06)}.vw-r select option{color:#1c1c1e;background:#fff}' +
      'button.th{background:rgba(255,255,255,.1)}button.th:hover{background:rgba(255,255,255,.2)}button.th.def{box-shadow:inset 0 0 0 1.5px #0a84ff}' +
      'button.th b{color:#ffd43b;font-weight:700}' +
      '.mark{width:22px;height:22px;margin:0 3px 0 3px;border-radius:6px;background:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAANsUlEQVR42u1Ze5BU1Zn/fefce/s9MzRMM0+Y4aWM44gDDD6QBhEXKWNVynQeulSyro+yjLrlJsFys25t4ibR2kpli1otTGorkTwMLb5lwMeyLWXYWcugLIITIOIMAjPg9EzPdPe93eecb//ohwNCFlxNdmv9qm51dfe9536/c36/7/vO+YDP7DP7/230SYwRj8dlLBZjAEgmk/r/EgACwKf8JuPx+GnHjcVinEwmufwM/69YvXg83tDWNvv7TU1tv7jwwgVfOMeVsxKJhCyPRR9nQul/4vzSpaunHTt26DeXXnrpnDlzZuPJJ5/G0NDQt4tFN83M9czwAWyIRJaI0lLKY35/cHDu3LZD27dv/8AYc7qxBQBzto5YH8f7eDwuU6mUGhg4sG7Jkp45jz32Ly4Aq729TfzsZ4890NzchHA4DMexYQzD8zxkMhmk02mcOHEChw4NjMRiDfuVUv8RCPheXrZs2b+Nj49zQ0OD++ijjxbPQM1PljobNmywW1tn7X/mmec0M2vP87hsipmLp7uUUsVjx46Z119/nTdu/Dnfc89fczy+gltbZw62tbUfnj17Tn9nZ2e89Jq/E58qgE2bNjnt7fMOvfLKdmZmrZRirQ0zMxtjWGvNSmnWunQZY3iSGWbWzFwcHx9Xvb1beceOHfy9732fZ8xo37dhw632JxQhzwzgxhtvrGltnXX0xRdfLjCzUUpVnT+TGWMmgVOstT4JUH//7/Ts2XMzS5curT9bjYqPw38A2LHjN9e1tbU2LF16mQJAQpSGIjrzO4kIRAQhBKSUEEKAmVEoFAgA9uzZQ7lc/ujatWtHP80VEEIIxGKNqQcffKhKn9PN9NlY5V6lVCGR+BI3NjY/UJ4o61NxHgC6uro6zz+/Q/X392tmnkyFjzj3hxyvUImZzdat21RjY8tgIpGInktOEOdIHwEAQ0PDX1m0aJGcN2+eZmZU6FMxpdRZ0UkIUXnWZDIZCZgjmzdvHinfwp84gFQqpZlZAuLzV1+9CgBkJRkxl96Xy+WKn/vcde7ChYvN3r17XQA4XcJyXZffffddk8/nGQBZlgUAfq31OeWAcwEgAfD8+fMvisXqz4/HlxkAojLLlU/HceT99/+t+PrX7yiGw+GT/jPGoFgswhhj7rnnG9mFCxebZPKJCWMMRkdHYQznPsEi8yP0sQCgvr7x3i9/+QZm5sLZCLVyz6k6GRsbKw4PH68kPbV+/T9zNFr/CwDo6OhwykWhVblKNVNCnjrp1jnQx5TCoFnR07MYAIQxBlLK6j3MXKWLEKIaNivf+/r6ijt3/rtlWZKZ2dLaIJvNGmO0TqVeFaFQcObKlYlwMpmcKL/zv62CrXNIXub2228PP//8lgXd3d0foR8zg4iqgIrFIpRSVW3s3r1br137VVFfPx2hUAhEZKSUQkqLiGA1NbVqQFy+c2dfb3d3918NDQ1FAEzTWvullB6ALJGdDYV8x/r7+/srIOgctGJmz57dXVNT98aWLc+bhoYGUXG68jkyMmIefvgR7Ny5E+n0KBmjy+MTDw0N8cqVq3jdum8L13VpUgSCMQwpJY4fH1I//OFD1r59ezB1aj1CoRCktKC1QqFQQKHgYWJiwhSLxfveeWfvg4lEQtLZ8j+VSqlYrOHPe3p6Nj733DOqsnqVGXZdl6+/PqGPHRsS11xzLTU2NsHn8xEzQ0rJtbW1aG2dyT6fTziOAyKCUhoAQ0oLxmgAhHw+p44ePULR6FQKBoNGCAFjDDzPI7/fb15+eZv9yCPrhxct6m5LJpP5c8p2WuvzZ8xorUaUyuBEhC1benHgwEGxcePjVF8fI9f1yjQtrbTWGrZtUzo9wjt3vsb79r2NDz44TsYwRaNTTWdnF1100cUUjUatQGAOtFYwxoiSpgg+nw8+n192dnZxIBCYumvX3iYAB88aABFAhPaWltaT4n5FoHv27OHu7oUUizXQiRPDsCy7Si8AsG0b27ZtQTL5Kxw5coQAoopetNait/d5NDY24Ytf/AouueRyFAqFaqI7JSGS4zjSdUeDZy3iVCplSgPJxoaG6SVScwmElJK3bOnVTz31tJw+vZEGBwdYKUXZbBaFQgGe54GIePv2l8xLL22Vfn8QdXVRMsZUI1apsJMYGUnzj370j1i48FV16aXLLK0VTQZg2zbGxsbYGEO2bZ9TGDVaa9Hc3No4ffr0U6sE7u3dmlu8eFFoeHhY3nffN821135eFItFMsbA7w/gjTf6dF/fazIarYcxmlw3B9t22HFsZma4bl54nodwuJb8fj927Xrd8vn8pru7R3peHkQlqiqlkM/niZmhtdRnAnBqKicAfPHFF08NBoONLS3NZQDVGC/Wr/+nCADatm2bueOOu6ickSGlhRMnjpu3335LTpkylZQqglmb+voGhEIRsm1bZDJjWghhLr98GV599V+FzxdCOFxLu3a9Llpb28y0adOEUsUynSSIwMYYtm0unqmU4FN+JwAYGZmoD4fDNfX19VwBwMxgZvT19RVfeGFL8TvfeQCdnV3G5/ORUgpCCOzduxtKKSoJX/H06U1cWxsVVEY/OHiIrrzyKurouAD5vAtAg0hAKU3vvPOfEEKepDdjNDGz0dpWpwWwevVqX/lUgCYD0DofCQQCFAwGebKIi0Wl1627l7/2tb+wHMePyy5bJj3Pg5QS+XyOjx17n2zbB6UKiERqORSKSKVKAs1kRk0w6Kdly5bzE088Ts3NM+A4PmhdhOP4cPTo++S6eRZCVgIJG8NghrFt/SGA8tkM5s+/4G8OHRrY19XVdTEALtc/Ih6PW8YYx7IsSGmdtLuyLCk2bfq1vWLFctTVTYHP56dKiZHLZZHP56uzGAqFqQScIITgw4ff4zVrrqNDh97F4cOHKRZrgM/nhzG6/HwO2exEdef2IUHYFAqWqQCgZDJpAEghxFfb29vbXbfw1NKlS6ekUikFoJhKpZTjOBMlp0/hGzPFYjHR2tqKdDpdlU8pUalqpCnV/7ISuTA+noHP59Dy5SvNk09uounTGyvAqgtfFi5/GDGoXM1qt67OcSdTiBcsWBD1PK/+u9/9e71kyZKZ/f37H1y9enX93LlzL2pqav2S6xb/4Ux1OjMjHA6jUPCoMlHMDNu2y7VRSStaq6qT778/wKtWXUODgwM4ePAg1dc3wBgNpVSVolJKOI5DldknArQ2YOaCbduF6goAgOd5QSmlv7W1VX7rW99QtbV1t+zf//sDjuPf1dV14ePLli29ppTuP6obIkJtbQ0KhUK1LtJaIxQKIxgMwZiSMCcmMlymFgOGrrrqan7mmc00dWoMUkoopTiXm+BK/RMKhREKhaG1nhS3Gcxg27ZPrkY7OzvHX3ttZ/HNN99yrr56ldy2bQun06M1dXV1PHPmDLVnzx7cfPOt8kzbxGg0ikKhUHa2tPyBQIBaWmaY3bt3UTAYwcTEOGWzGTU0dFTE4yuRzeawd+/b1NHRBWbwyMhxUygUpN8fguuOoaXlAnYcn3DdfBlAJbOziUQiJQ0kEgkiIvz2t2/ef95554W7ui70APCsWbOKCxd28+zZs0hKaSmlpNaaPc/jU+nDzJg2rR7FYgGV8FnRQEdHF/x+vzFGw7Z9NDR0RGaz49TTcwn39j6HUCgMYxhHjw5yJjMqHSeAQsGD4zjmggu6SGs1eW/BWmsww4yPjxsAsJLJpO7p6Wn/4IP03bfc8pecy+UCzz77LB5/fJNz8803Fa+88koiItnS0gJjDI2OjmHKlClVqpT3smhubgLAmJgY52AwRMwGnuchEomIxYsvU6+80kuRSC0JYVEwGMYjj6wXnpcnKS0MDBwEM4Tj+KFUEdlsBnff/U264orllMtlIaWE1hqBQACAhtaqeMMNN+hUKgULAA0NDaXD4ZrUD37w0GWu66pcLndYKfX7t956688SiS9g1aqrMGXKFAhBZmBggNrb26oFajabhW3bsG0HQgiaOXOmmDNnbpW3zIwVK1bIjo75/NOf/gRaK0hpsecVIIRtjGEIYXFpxYogYr7zzntozZprkclkqOQ0wGwwbdo0HQwGhNZa3Xrrreq2224raeC9994bBbB8xoy5s8LhGvX00z8/unjx4mI0Wrd6w4Yf3/HYYxsX1dTURNPptJPL5YwxhphZ33TTzbq/v98JBoPI5XLwPA/BYEDNmjULY2NjUEqR53mUyYxRd/cikc/nsXnzr6GUIillldeVKEUERCI16Ovbia1bX4DW+qQTjWAwJF03h0Ag8DYR8eQNzWk7LQA0EWHNmjVTBgeP1w0PH/7l3XffteTee9e5mzc/6bvzzrtyjuNf63lZ1+fzuX5/8JfNzS2N0ehU5PM55PN5uG4e+bwL181p23byzJxVSk8IgXFmzgA0BvAYEY0RibFCwc2k0+mM4zgTAPJEpCsbi0JBByKRSIPPF3p2795dBwAIOqXmocnprnKUUmk4zJlz/qpg0P/iqlWrsGPHDoyMjNxx4MDvHq4M0NGxoMN1M1fkcrkwkRwXQqalRNqyrFG/3z+az+fHMxkn19nZkC8nyT9aj4wSiYRIJpN63rz512Qymesjkcgr+/e/86t4PG6Vel8AcM4NPpFIJGh4ePiMflSahwBQuS+VSpnKpNLHAMx/4LuoHD+e0tjDaRp7f7Imn5zUnPvMPrPP7E9s/wXauic1X48hjwAAAABJRU5ErkJggg==) center/contain no-repeat}' +
      '.msg{padding:6px 8px;font-weight:500;line-height:1.45;max-width:300px}' +
      '.hr2{height:1px;margin:2px 2px 0;background:rgba(255,255,255,.12)}:host(.light) .hr2{background:rgba(0,0,0,.08)}.r.tl{gap:5px}.chip.dl{color:#ff8a80}:host(.light) .chip.dl{color:#d70015}' +
      '.chip.unpin{background:rgba(255,69,58,.16);color:#ff6961}.chip.unpin:hover{background:rgba(255,69,58,.26)}:host(.light) .chip.unpin{background:rgba(255,59,48,.1);color:#d70015}' +
      /* 끌어 고른 직후: 동그란 단추 하나 */
      '.bar.peek{padding:0!important;background:transparent!important;box-shadow:none!important;border-radius:99px;animation:pk .16s ease-out}' +
      'button.pk{width:40px;height:40px;padding:0;border-radius:99px;justify-content:center;transition:transform .12s,filter .12s}button.pk:hover{transform:scale(1.07);filter:brightness(.97)}' +
      'button.pk .mark{margin:0;width:23px;height:23px}@keyframes pk{from{opacity:0;transform:scale(.6)}}' +
      /* 테마 고르기: 눌러서 펼치는 목록 */
      '.chip.dd{gap:4px;max-width:170px}.chip.dd .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.chip.dd .cv{font-style:normal;opacity:.65;font-size:9.5px;margin-left:1px}.chip.dd.one{cursor:default}' +
      '.ddl{position:absolute;z-index:5;min-width:170px;max-height:260px;overflow:auto;padding:4px;border-radius:11px;background:#2c2c31;box-shadow:0 12px 32px rgba(0,0,0,.38),0 0 0 1px rgba(255,255,255,.09);display:flex;flex-direction:column;gap:1px;animation:in .12s ease-out}' +
      '.ddo{height:30px;padding:0 10px;border-radius:7px;font-size:12px;font-weight:600;justify-content:flex-start}.ddo b{color:#ffd43b;font-weight:700}.ddo.on{background:rgba(10,132,255,.26)}.ddo small{margin-left:auto;padding-left:10px;color:#8e8e93;font-size:10.5px;font-weight:500}' +
      ':host(.light) .ddl{background:#fff;box-shadow:0 12px 32px rgba(0,0,0,.18),0 0 0 1px rgba(0,0,0,.08)}:host(.light) .ddo b{color:#e0a100}:host(.light) .ddo.on{background:rgba(10,132,255,.12)}' +
      /* 여러 줄 라벨 */
      '.bar.lb{flex-direction:column;align-items:stretch;gap:5px;padding:6px;width:min(410px,calc(100vw - 16px))}' +
      '.r{display:flex;flex-wrap:wrap;gap:4px;align-items:center;min-width:0}.r .sp{flex:1 1 auto}' +
      '.tabs{display:inline-flex;gap:2px;padding:2px;border-radius:9px;background:rgba(255,255,255,.1)}' +
      '.tabs button{height:24px;padding:0 12px;border-radius:7px;color:#c7c7cc;font-size:12px}.tabs button.on{background:#3a3a40;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3)}' +
      '.lab{font-size:11px;color:#a1a1aa;font-weight:600;margin:0 2px 0 4px;white-space:nowrap}' +
      '.chip{height:24px;padding:0 9px;border-radius:99px;background:rgba(255,255,255,.1);font-size:11.5px;font-weight:600}.chip:hover{background:rgba(255,255,255,.2)}' +
      '.chip.on{background:rgba(10,132,255,.28);box-shadow:inset 0 0 0 1.5px #0a84ff}.chip b{color:#ffd43b;font-weight:700}' +
      '.pml{max-height:300px}.pmh .fi{width:12px;color:#8e8e93;font-size:10px}.pmi{padding-left:14px;gap:6px}.pmi i{width:16px;height:16px;border-radius:99px;flex:0 0 16px;display:grid;place-items:center;font-style:normal;font-size:8px;color:#fff}.pmi b{margin-left:4px;font-size:10px}.pme{padding:4px 14px;font-size:11px}' +
      '.who{height:24px;padding:0 9px 0 3px;border-radius:99px;background:rgba(255,255,255,.1);font-size:11.5px;font-weight:600;gap:5px}.who:hover{background:rgba(255,255,255,.2)}' +
      '.who img,.who i{width:18px;height:18px;border-radius:99px;flex:0 0 18px;object-fit:cover;display:grid;place-items:center;font-style:normal;font-size:9px;color:#fff}' +
      '.who.miss i{box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.55);background:transparent!important;color:#c7c7cc}' +
      '.dim2{font-size:11px;color:#8e8e93;font-weight:500;padding:0 4px}' +
      '.inp{all:unset;box-sizing:border-box;height:26px;padding:0 8px;border-radius:7px;background:rgba(255,255,255,.1);color:#fff;font:500 12px/26px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;min-width:0;flex:1 1 90px;cursor:text}' +
      '.inp:focus{box-shadow:inset 0 0 0 1.5px #0a84ff}.inp::placeholder{color:#8e8e93}' +
      '.saved{display:flex;gap:10px;align-items:center;padding:4px;font-weight:500;line-height:1.45}.saved small{color:#a1a1aa;font-size:11px}.saved small.warn{color:#ffd43b}' +
      '.r.nb{flex:1 1 100%;justify-content:flex-end}.lab{min-width:3.4em}.msg:has(.saved){max-width:430px}.saved>span{flex:1 1 150px;min-width:150px}' +
      '.txp{flex:0 0 180px;width:180px;margin:0;max-width:230px;max-height:160px;overflow:hidden;padding:8px 9px;border-radius:7px;background:rgba(255,255,255,.07);box-shadow:0 0 0 1px rgba(255,255,255,.12);font:500 11px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;white-space:pre-wrap;word-break:break-all;color:#e5e5ea}' +
      ':host(.light) .txp{background:#f5f5f7;box-shadow:0 0 0 1px rgba(0,0,0,.08);color:#1c1c1e}' +
      '.shot{display:block;max-width:120px;max-height:150px;border-radius:6px;box-shadow:0 0 0 1px rgba(255,255,255,.15)}' +
      '.msg b{font-weight:700}.msg small{color:#a1a1aa;font-size:11.5px;font-weight:500}' +
      '.inp.guess{box-shadow:inset 0 0 0 1.5px #ffd43b}.r.guess{margin-top:-3px}.r.guess .dim2{line-height:1.4;padding:0 4px 0 calc(3.4em + 6px)}.dim2.warn{color:#ffd43b}' +
      ':host(.light) .inp.guess{box-shadow:inset 0 0 0 1.5px #e0a100}:host(.light) .dim2.warn{color:#b26a00}' +
      '.chip.upd{background:rgba(48,209,88,.22);color:#7ee2a0}:host(.light) .chip.upd{background:rgba(48,209,88,.16);color:#1f8a43}' +
      '.chip.upd.ux{width:24px;padding:0;justify-content:center;margin-left:-2px;font-size:10.5px}' +
      '.r.ask{padding:2px 2px 4px;border-bottom:1px solid rgba(255,255,255,.1);margin-bottom:2px}.r.ask .dim2{flex:1 1 200px;line-height:1.4;padding:2px 4px}' +
      '.r.dimrow{margin-top:-2px}' +
      '.hint .tb{height:26px;padding:0 10px;border-radius:99px;background:rgba(255,255,255,.12);font-size:12px}.hint .tb:hover{background:rgba(255,255,255,.2)}.hint .tb.pri{background:#0a84ff}.hint .tb.x2{background:none;opacity:.7}' +
      '.hint.teach{top:auto;bottom:18px;flex-wrap:wrap;justify-content:flex-end;border-radius:16px;padding:12px 12px 10px 16px;width:min(560px,calc(100vw - 20px));gap:6px}' +
      '.hint.teach>span{flex:1 1 100%;font-size:13px}.hint.teach .inp{flex:1 1 160px}' +
      '.hint .inp{flex:0 1 160px}.hint .warn{color:#ffd43b}.hint span{line-height:1.45}' +
      '.hov{position:fixed;pointer-events:none;border:2px solid #0a84ff;border-radius:6px;background:rgba(10,132,255,.08);transition:all .06s}' +
      '.fl{position:fixed;pointer-events:none;border:2.5px solid;border-radius:8px;animation:fl 1.4s ease-out}@keyframes fl{0%{opacity:0}15%{opacity:1}100%{opacity:.85}}' +
      ':host(.light) .r.ask{border-color:rgba(0,0,0,.08)}:host(.light) .hint .tb{background:rgba(0,0,0,.06)}:host(.light) .hint .tb.pri{background:#0a84ff;color:#fff}:host(.light) .hint .warn{color:#b26a00}:host(.light) .msg small{color:#6e6e73}' +
      '.sep{width:1px;height:18px;background:rgba(255,255,255,.2);margin:0 2px}' +
      /* 범위 지정 안내 */
      /* 응답 옆 알약: (여기부터) · (여기까지) · 시작 표시 */
      '.pills{position:fixed;left:0;top:0;width:0;height:0}' +
      'button.pill{position:fixed;height:24px;padding:0 11px;border-radius:99px;background:#0a84ff;color:#fff;font:700 11.5px/24px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.28),0 0 0 1.5px rgba(255,255,255,.9);z-index:2}' +
      'button.pill:hover{background:#2a94ff}button.pill.to{background:#ff9f0a;color:#1c1c1e}button.pill.to:hover{background:#ffb340}' +
      'button.pill.st{background:#ffd43b;color:#1c1c1e;font-weight:700}button.pill.st:hover{background:#ffe066}' +
      'button.pill.en{background:#ffd43b;color:#1c1c1e}' +
      /* 마우스가 올라간 응답: 그 응답 쪽을 가리키는 동그란 화살표 · 다른 응답의 알약은 조금 흐리게 */
      'button.pill{transition:opacity .12s,transform .12s}.pills.phov button.pill:not(.hv){opacity:.5}button.pill.hv{transform:scale(1.05)}' +
      '.parr{position:fixed;width:24px;height:24px;border-radius:99px;display:grid;place-items:center;pointer-events:none;background:#0a84ff;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.28),0 0 0 1.5px rgba(255,255,255,.9);animation:parr .14s ease-out}' +
      '.parr svg{width:14px;height:14px;display:block}.parr.r svg{transform:rotate(180deg)}.parr.u svg{transform:rotate(90deg)}.parr.d svg{transform:rotate(-90deg)}' +
      '.parr.to{background:#ff9f0a;color:#1c1c1e}.parr.st{background:#ffd43b;color:#1c1c1e}' +
      '@keyframes parr{from{opacity:0;transform:scale(.6)}}' +
      '.hint .tb.on{background:rgba(10,132,255,.3);box-shadow:inset 0 0 0 1.5px #0a84ff}' +
      /* 좁은 화면: 범위 안내는 아래쪽 카드 (글자가 세로로 쪼개지지 않게 · 위쪽 응답을 가리지 않게) */
      '@media (max-width:600px){.hint:not(.teach){top:auto;bottom:14px;left:8px;right:8px;transform:none;max-width:none;border-radius:16px;flex-wrap:wrap;justify-content:flex-end;gap:6px;padding:10px 10px 8px 14px}.hint:not(.teach)>span{flex:1 1 100%;font-size:13px}}' +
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
      /* 흰 라벨 (관리 → 확장앱 → 라벨 색) */
      ':host(.light) .bar,:host(.light) .hint,:host(.light) .pnl{color:#1c1c1e}' +
      ':host(.light) .bar,:host(.light) .hint{background:rgba(255,255,255,.97);box-shadow:0 8px 28px rgba(0,0,0,.16),0 0 0 1px rgba(0,0,0,.08)}' +
      ':host(.light) button{color:#1c1c1e}:host(.light) button:hover{background:rgba(0,0,0,.06)}' +
      ':host(.light) button.pri{background:#0a84ff;color:#fff}:host(.light) button.pri:hover{background:#2a94ff}' +
      ':host(.light) .tabs{background:rgba(0,0,0,.06)}:host(.light) .tabs button{color:#6e6e73}:host(.light) .tabs button.on{background:#fff;color:#1c1c1e;box-shadow:0 1px 3px rgba(0,0,0,.16)}' +
      ':host(.light) .lab,:host(.light) .dim2{color:#8e8e93}' +
      ':host(.light) .chip,:host(.light) .who,:host(.light) button.th{background:rgba(0,0,0,.06)}:host(.light) .chip:hover,:host(.light) .who:hover,:host(.light) button.th:hover{background:rgba(0,0,0,.1)}' +
      ':host(.light) .chip.on{background:rgba(10,132,255,.12)}:host(.light) .chip b,:host(.light) button.th b{color:#e0a100}' +
      ':host(.light) .who.miss i{box-shadow:inset 0 0 0 1.2px rgba(0,0,0,.35);color:#8e8e93}' +
      ':host(.light) .inp{background:rgba(0,0,0,.05);color:#1c1c1e}:host(.light) .inp::placeholder{color:#a1a1aa}' +
      ':host(.light) .saved small{color:#6e6e73}:host(.light) .saved small.warn{color:#b26a00}:host(.light) .shot{box-shadow:0 0 0 1px rgba(0,0,0,.12)}' +
      ':host(.light) .sep{background:rgba(0,0,0,.12)}:host(.light) .hint b{color:#0a6fd6}' +
      ':host(.light) .pnl{background:#fff}:host(.light) .ph small,:host(.light) .pr .w{color:#6e6e73}' +
      ':host(.light) .seg{background:rgba(0,0,0,.06)}:host(.light) .seg button{color:#6e6e73}:host(.light) .seg button.on{background:#fff;color:#1c1c1e;box-shadow:0 1px 3px rgba(0,0,0,.16)}' +
      ':host(.light) .nrow{color:#6e6e73}:host(.light) .nrow button{background:rgba(0,0,0,.06)}:host(.light) .nrow b,:host(.light) .pf .n b{color:#1c1c1e}' +
      ':host(.light) .list,:host(.light) .pf{border-color:rgba(0,0,0,.08)}:host(.light) .pr{color:#1c1c1e}:host(.light) .pg{color:#0a6fd6}' +
      ':host(.light) .cut span{background:#fff}:host(.light) .cut:hover{color:#8e8e93}:host(.light) .cut:hover::before{border-top-color:rgba(0,0,0,.25)}:host(.light) .cut.on{color:#b26a00}:host(.light) .cut.on::before{border-top-color:#e0a100}' +
      ':host(.light) .pf .n{color:#6e6e73}' +
      /* 라벨 다듬기 — 읽기 쉽게: 글자 크게 · 대비 높게 · 단추 높이 · 폭 고르게, 범위는 한 상자(요약 + 세 갈래) */
      '.bar.lb{width:min(380px,calc(100vw - 16px));padding:10px;gap:9px;border-radius:16px;background:rgba(28,28,30,.97);color:#f2f2f7;font-size:13px}' +
      '.bar.lb .r{gap:6px}.bar.lb .mark{width:24px;height:24px}' +
      '.bar.lb .tabs{padding:3px;border-radius:10px;background:rgba(255,255,255,.08)}.bar.lb .tabs button{height:28px;padding:0 15px;border-radius:8px;font-size:13px;font-weight:600;color:#aeaeb2}.bar.lb .tabs button.on{background:#48484a;color:#fff}' +
      '.bar.lb .lab{font-size:12px;font-weight:600;color:#aeaeb2}.bar.lb .dim2{font-size:12px;color:#aeaeb2}' +
      '.bar.lb .chip{height:28px;padding:0 11px;border-radius:9px;font-size:12.5px;background:rgba(255,255,255,.09)}.bar.lb .chip:hover{background:rgba(255,255,255,.15)}' +
      '.bar.lb .chip.dd{background:transparent;box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.24);padding:0 10px 0 11px}.bar.lb .chip.dd:hover{background:rgba(255,255,255,.08)}' +
      '.bar.lb .who{height:28px;padding:0 10px 0 4px;font-size:12.5px;background:rgba(255,255,255,.09)}.bar.lb .who img,.bar.lb .who i{width:20px;height:20px;flex-basis:20px}.bar.lb .sep{height:20px}' +
      '.bar.lb .inp{height:30px;line-height:30px;font-size:12.5px;border-radius:8px}' +
      '.r.acts{flex-wrap:nowrap;gap:6px}.r.acts button{flex:1 1 0;min-width:0;justify-content:center;height:36px;padding:0 8px;border-radius:10px;background:rgba(255,255,255,.09);font-size:13px;font-weight:650}' +
      '.r.acts button:hover{background:rgba(255,255,255,.15)}.r.acts button.pri{flex:1.5 1 0;background:#0a84ff;color:#fff}.r.acts button.pri:hover{background:#2a94ff}' +
      '.r.rg{flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:8px;padding:9px;border-radius:12px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}' +
      '.rhead{display:flex;align-items:center;gap:8px;min-height:22px;padding:0 1px}.rhead .sp{flex:1 1 auto}.rlab{font-size:12px;font-weight:700;color:#aeaeb2}.rsum{font-size:13px;font-weight:600;color:#f2f2f7;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      'button.lnk{height:24px;padding:0 9px;border-radius:7px;font-size:12px;font-weight:650;color:#ff6961;background:rgba(255,69,58,.15)}button.lnk:hover{background:rgba(255,69,58,.26)}' +
      '.rseg{display:flex;gap:2px;padding:2px;border-radius:9px;background:rgba(0,0,0,.3)}.rseg button{flex:1 1 0;justify-content:center;height:29px;padding:0 6px;border-radius:7px;font-size:12.5px;font-weight:600;color:#d1d1d6}' +
      '.rseg button:hover{background:rgba(255,255,255,.08)}.rseg button.on{background:#48484a;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.35)}' +
      '.bar.lb .hr2{margin:0 2px}' +
      '.r.tl{flex-wrap:nowrap;gap:6px}.r.tl button{flex:1 1 0;justify-content:center;height:32px;padding:0 8px;border-radius:10px;background:transparent;box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.16);font-size:12.5px;font-weight:600;color:#f2f2f7;gap:6px}' +
      '.r.tl button:hover{background:rgba(255,255,255,.08)}.r.tl button svg{width:15px;height:15px;flex:0 0 15px}.r.tl button.dl{color:#ff8a80}' +
      ':host(.light) .bar.lb{background:#fff;color:#1c1c1e}:host(.light) .bar.lb .tabs{background:rgba(0,0,0,.06)}:host(.light) .bar.lb .tabs button{color:#6e6e73}:host(.light) .bar.lb .tabs button.on{background:#fff;color:#1c1c1e;box-shadow:0 1px 3px rgba(0,0,0,.16)}' +
      ':host(.light) .bar.lb .lab,:host(.light) .bar.lb .dim2,:host(.light) .rlab{color:#6e6e73}:host(.light) .rsum{color:#1c1c1e}' +
      ':host(.light) .bar.lb .chip,:host(.light) .bar.lb .who{background:rgba(0,0,0,.055)}:host(.light) .bar.lb .chip:hover,:host(.light) .bar.lb .who:hover{background:rgba(0,0,0,.1)}:host(.light) .bar.lb .chip.dd{background:transparent;box-shadow:inset 0 0 0 1.2px rgba(0,0,0,.2)}' +
      ':host(.light) .r.acts button{background:rgba(0,0,0,.055);color:#1c1c1e}:host(.light) .r.acts button:hover{background:rgba(0,0,0,.1)}:host(.light) .r.acts button.pri{background:#0a84ff;color:#fff}:host(.light) .r.acts button.pri:hover{background:#2a94ff}' +
      ':host(.light) .r.rg{background:rgba(0,0,0,.035);box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}:host(.light) .rseg{background:rgba(0,0,0,.07)}:host(.light) .rseg button{color:#3a3a3c}:host(.light) .rseg button:hover{background:rgba(0,0,0,.05)}:host(.light) .rseg button.on{background:#fff;color:#1c1c1e;box-shadow:0 1px 3px rgba(0,0,0,.16)}' +
      ':host(.light) button.lnk{color:#d70015;background:rgba(255,59,48,.1)}:host(.light) button.lnk:hover{background:rgba(255,59,48,.18)}' +
      ':host(.light) .r.tl button{box-shadow:inset 0 0 0 1.2px rgba(0,0,0,.14);color:#1c1c1e}:host(.light) .r.tl button:hover{background:rgba(0,0,0,.05)}:host(.light) .r.tl button.dl{color:#d70015}' +
      '</style><div class="bar" hidden></div>';
    box = root.querySelector('.bar');
    lookApply();
    (document.documentElement || document.body).appendChild(host);
    box.addEventListener('mousedown', e => { const t = e.composedPath()[0]; if (t && /^(INPUT|SELECT|OPTION)$/.test(t.tagName)) return; e.preventDefault(); });   /* 라벨을 눌러도 선택이 풀리지 않게 (입력 칸만 빼고) */
    try { new ResizeObserver(() => { if (!box.hidden && box.classList.contains('lb') && lastRect) place(lastRect); }).observe(box); } catch (e) { }
  }
  function hide() { pinned = false; pinSig = ''; if (box) { box.hidden = true; box.className = 'bar'; } clipNow = null; themeNow = ''; breaksNow = null; rangeNow = null; shownSig = ''; clearHL(); }
  /* 글상자 가로 자리: 고른 곳을 감싼 응답(없으면 문단 상자)의 글자 폭 — 짧게 고른 한 줄 가운데여도 그 글 옆으로 */
  function colOf(rect, node) {
    let n = node || null;
    if (!n) { try { const s = getSelection(); if (s && s.rangeCount) n = s.getRangeAt(0).endContainer; } catch (e) { n = null; } }
    if (n && n.nodeType !== 1) n = n.parentElement;
    let L = rect.left, R = rect.right;
    const m = n && msgOf(n);
    let e = m || (n && n.closest && n.closest('p,li,blockquote,pre,article,section,div'));
    if (e && e !== document.body && e !== document.documentElement) {
      let r = m ? textRect(e) : null;
      /* 응답 상자를 모르는 사이트: 문단에서 거슬러 올라가 화면 폭의 80%보다 좁은 가장 바깥 상자(말풍선 · 글 기둥) — 라벨이 말풍선을 덮지 않게 */
      if (!m) {
        for (let x = e.parentElement; x && x !== document.body && x !== document.documentElement; x = x.parentElement) { const q = x.getBoundingClientRect(); if (!q.width || q.width >= innerWidth * 0.8) break; e = x; }
        r = e.getBoundingClientRect();
      }
      if (r && r.width && r.width < innerWidth) { L = Math.min(L, r.left); R = Math.max(R, r.right); }
    }
    return { L, R };
  }
  function place(rect) {
    const bw = box.offsetWidth || 300, bh = box.offsetHeight || 40, vw = innerWidth, vh = innerHeight;
    const col = rect.col || (rect.col = colOf(rect));
    let x = null, y;
    /* 넓은 화면: 글상자 오른쪽(자리가 없으면 왼쪽) — 고른 곳 높이에 맞춰 */
    if (vw >= 720) {
      if (col.R + 14 + bw <= vw - 8) x = col.R + 14;
      else if (col.L - 14 - bw >= 8) x = col.L - 14 - bw;
    }
    if (x != null) y = clamp(Math.max(rect.top, rect.bottom - bh), 8, Math.max(8, vh - bh - 8));
    else {
      /* 좁은 화면(폰) · 옆자리가 없으면: 고른 곳 아래, 안 되면 위 (폰은 선택 손잡이만큼 더 띄움) */
      const gap = isCoarse() ? 30 : 10;
      x = clamp(rect.left + rect.width / 2 - bw / 2, 8, Math.max(8, vw - bw - 8));
      y = rect.bottom + gap;
      if (y + bh > vh - 8) { y = rect.top - bh - gap; if (y < 8) y = Math.max(8, vh - bh - 8); }
    }
    box.style.left = Math.round(x) + 'px'; box.style.top = Math.round(y) + 'px';
    lookApply(x + bw / 2, y + bh / 2);
  }
  function btn(label, fn, cls) {
    const b = document.createElement('button'); if (cls) b.className = cls;
    /* 1.11.9 ✕ 는 글자 대신 그림(글꼴마다 위아래로 치우쳐) — 글자는 보이지 않게 남긴다 */
    if (label === '✕') { b.innerHTML = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span class="gi-t">✕</span>'; b.setAttribute('aria-label', '닫기'); }
    else b.textContent = label;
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
    if (cfg.update) {
      const u = btn('새 버전 ' + cfg.update, () => { try { chrome.runtime.sendMessage({ type: 'open-update' }); } catch (e) { } hide(); }, 'chip upd'); u.title = '확장앱 새 버전이 있어요 — 눌러서 받는 법 보기'; top.appendChild(u);
      /* ✕: 이 판 알림은 그만 (더 새 판이 나오면 다시) */
      const ux = btn('✕', async () => { cfg.update = ''; u.remove(); ux.remove(); try { await chrome.runtime.sendMessage({ type: 'update-dismiss' }); } catch (e) { } }, 'chip upd ux'); ux.title = '새 버전 알림 닫기'; top.appendChild(ux);
    }
    top.appendChild(vwGear());   /* 1.13.7 뷰어 설정(✕ 왼쪽) */
    top.appendChild(btn('✕', hide, 'x'));
    if (!isCrack && !isRofan && !isTeapot && (!rule || rule.partial) && !ruleSkip) {   /* 처음 온 채팅 사이트: 응답 나뉨 · 방제 · 이름 받는 법을 알려 달라고 (한 번) — 로판은 규칙이 들어 있다 */
      const o = row('ask');
      o.appendChild(el2('span', 'dim2', rule ? '방제 · 이름 자리도 알려 주면 텍스트 발췌에 알아서 채워요' : '처음 온 사이트예요 — 응답이 어떻게 나뉘는지 · 방제 · 이름 자리를 알려 주면 다음부터 알아서 받아요'));
      o.appendChild(btn('알려 주기', () => teachStart(rule ? 'names' : 'full'), 'chip on'));
      o.appendChild(btn('괜찮아요', async () => { ruleSkip = true; try { await chrome.runtime.sendMessage({ type: 'rule-skip', host: location.hostname }); } catch (e) { } show(lastRect, lastRanged, true); }, 'chip'));
    }
    if (tabNow === 'img') imgRows(ranged); else txtRows(ranged);
    rangeRow(ranged);
    toolsRow();
    box.hidden = false;
    place(rect);
  }
  /* 범위: 지금은 드래그한 곳(또는 고른 범위) — 응답 단위로 다시 고르기 · 직접 설정 */
  function rangeRow(ranged) {
    if ((cfg.labels || {}).range === false) return;
    const r = row('rg');
    const head = el2('div', 'rhead'); r.appendChild(head);
    head.appendChild(el2('span', 'rlab', '범위'));
    let n = 0; try { n = clipNow ? clipNow.text.length : String(getSelection() || '').trim().length; } catch (e) { n = 0; }
    const wh = clipNow && clipNow.whole;
    head.appendChild(el2('span', 'rsum', (wh ? '대화 전체' + (wh === 'dom' ? ' (불러온 응답' + ((isCrack || isTeapot) && crackAllErr ? ' · 기록을 못 받음 ' + crackAllErr : '') + ')' : '') + (clipNow.partial ? ' · 일부' : '') : ranged ? '고른 범위' : '드래그한 곳') + (n ? ' · ' + n.toLocaleString() + '자' : '')));
    head.appendChild(el2('span', 'sp'));
    if (pinned) { const x = btn('선택 취소', unpin, 'lnk unpin'); x.title = '고른 범위를 풀고 보통 라벨로 (다른 데를 누르면 사라지는)'; head.appendChild(x); }
    const seg = el2('div', 'rseg'); r.appendChild(seg);
    const how = wh ? 'all' : ranged ? rangeKind : '';
    const all = btn('전체', rangeAll, how === 'all' ? 'on' : ''); all.title = isCrack || isTeapot ? '이 방 대화를 처음부터 끝까지' : '이 화면에 불러온 응답 전부'; seg.appendChild(all);
    const a = btn('응답 단위', () => rangeBegin('msg'), how === 'msg' ? 'on' : ''); a.title = '응답 옆 (여기부터) → (여기까지) 로 고르기'; seg.appendChild(a);
    const b = btn('직접 설정', () => rangeBegin('free'), how === 'free' ? 'on' : ''); b.title = '시작 위치 · 끝 위치를 드래그해서 원하는 곳만'; seg.appendChild(b);
  }
  const ICO_CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4z"/><circle cx="12" cy="13.3" r="3.4"/></svg>';
  const ICO_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.3 11v5.5M13.7 11v5.5"/></svg>';
  /* 라벨 맨 아래 — 가로줄 아래: 스크린샷(형광펜 · 삭제 · 가리기 · 설정) · 선택 범위 삭제(wrtn 채팅 · 로판: 지우는 길을 아는 곳만) */
  function toolsRow() {
    if ((cfg.labels || {}).tools === false || !window.__mmTools) return;
    box.appendChild(el2('div', 'hr2'));
    const r = row('tl');
    const sh = btn('스크린샷', () => openTools('shot'), ''); sh.title = '고른 범위를 사이트 모습 그대로 PNG 로 — 형광펜 · 삭제 · 가리기 · 설정'; sh.insertAdjacentHTML('afterbegin', ICO_CAM); r.appendChild(sh);
    if (isCrack || isRofan || isTeapot) { const d = btn('선택 범위 삭제', () => openTools('del'), 'dl'); d.insertAdjacentHTML('afterbegin', ICO_DEL); d.title = isTeapot ? '고른 응답부터 대화 끝까지 티팟에서 지웁니다 (되돌릴 수 없음)' : '고른 범위의 ' + (isRofan ? '응답 턴' : '메시지') + '을 사이트에서 하나씩 지웁니다 (되돌릴 수 없음)'; r.appendChild(d); }
  }
  /* 지금 라벨의 범위(고른 범위 · 끌어 고른 곳) — 화면 차례 조각 */
  function curPieces() {
    if (rangeNow) return (Array.isArray(rangeNow) ? rangeNow : [rangeNow]).map(r => r.cloneRange());
    const s = getSelection();
    if (s && !s.isCollapsed && s.rangeCount) { const v = s.anchorNode && s.focusNode ? spans({ node: s.anchorNode, offset: s.anchorOffset }, { node: s.focusNode, offset: s.focusOffset }) : null; return v && v.length ? v : [s.getRangeAt(0).cloneRange()]; }
    return null;
  }
  let T = null;
  function tools() {
    if (T || !window.__mmTools) return T;
    T = window.__mmTools({
      root: () => { ui(); return root; }, host: () => host, ui, btn, esc, hide, clearHL,
      msgNodes, msgOf, spans, posKey, posFind, pageRGB, lookApply, picData,
      isCrack, isRofan, crackRoute, rfTurns, rfIsTrash,
      isTeapot, tpNodes, tpDelCheck, tpDelFrom,
      title: () => { metaRoom(); return meta.title || docTitle() || document.title; }
    });
    return T;
  }
  function openTools(mode) {
    const t = tools(); if (!t) return;
    const ps = curPieces();
    let at = null; if (box && !box.hidden) { const q = box.getBoundingClientRect(); if (q.width) at = { left: q.left, top: q.top, right: q.right, bottom: q.bottom }; }
    t.open(mode, ps, at);
  }
  /* 선택 취소: 고른 범위를 풀고 — 그사이 다른 곳을 끌어 골라 두었으면 그 라벨로, 아니면 닫는다 */
  function unpin() {
    const keep = pinSig;
    pinned = false; pinSig = ''; clearHL(); clipNow = null; rangeNow = null; lastRanged = false; shownSig = '';
    const s = getSelection(), sig = selSig();
    if (s && sig && sig !== keep && s.toString().trim().length >= 2) {
      const r = s.getRangeAt(0).getBoundingClientRect();
      if (r.width || r.height) { shownSig = sig; show(r); return; }
    }
    if (s) s.removeAllRanges();
    hide();
  }
  /* 이미지: ★ 테마 고르기 · 글에서 찾은 프로필(누르면 고치기) · 내보내기 */
  function imgRows(ranged) {
    const L = cfg.labels || {}, favs = (cfg.pick !== false && cfg.favs) || [];
    if (!themeSel || !favs.some(f => f.id === themeSel)) themeSel = favs.some(f => f.id === cfg.quickTheme) ? cfg.quickTheme : (favs[0] ? favs[0].id : '');
    /* 한 줄: [테마 ▾] | 프로필들 — 테마는 펼쳐 놓지 않고 눌러서 고른다 */
    const pr = row();
    const cur = favs.find(f => f.id === themeSel);
    if (cur) {
      const dd = btn('', () => themeMenu(dd, favs), 'chip dd' + (favs.length > 1 ? '' : ' one'));
      dd.innerHTML = '<span class="nm">' + esc(cur.name) + '</span>' + (favs.length > 1 ? '<i class="cv">▼</i>' : '');
      dd.title = '내보낼 테마' + (favs.length > 1 ? ' — 눌러서 고르기' : '');
      pr.appendChild(dd); pr.appendChild(el2('span', 'sep'));
    } else pr.appendChild(el2('span', 'lab', '프로필'));
    pr.appendChild(el2('span', 'dim2', '읽는 중…'));
    loadProfiles(pr);
    const a = row('acts');
    if (L.quick !== false) a.appendChild(btn('바로 내보내기', () => { themeNow = themeSel; breaksNow = null; quick(); }, 'pri'));
    if (L.edit !== false) a.appendChild(btn('편집', () => send('edit', { theme: themeSel })));
    if (L.site !== false) a.appendChild(btn('사이트로', () => send('open-site', { theme: themeSel })));
    roomCopyRow();
  }
  /* 「이 방 링크 복사」 — 먼백업 프사 연결 설정의 링크 칸에 붙여 넣는 용 */
  function roomCopyRow() {
    const u = roomLink(); if (!u) return;
    const rr = row('dimrow');
    const b = btn('이 방 링크 복사', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(u); ok = true; } catch (e) {
        try { const t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;opacity:0'; document.documentElement.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch (e2) { ok = false; }
      }
      b.textContent = ok ? '복사했어요 ✓' : '복사 못 함'; setTimeout(() => { if (b.isConnected) b.textContent = '이 방 링크 복사'; }, 1600);
    }, 'chip');
    b.title = u + ' — 먼백업 프사 연결 설정의 링크 칸에 붙여 넣으세요';
    rr.appendChild(b);
  }
  function themeMenu(a, favs) {
    let m = box.querySelector('.ddl'); if (m) { m.remove(); return; }
    if (favs.length < 2) return;
    m = el2('div', 'ddl');
    favs.forEach(f => { const o = btn('', () => { themeSel = f.id; show(lastRect, lastRanged, true); }, 'ddo' + (f.id === themeSel ? ' on' : '')); o.innerHTML = esc(f.name) + (f.id === cfg.quickTheme ? '<small>기본</small>' : ''); m.appendChild(o); });
    box.appendChild(m);
    const br = box.getBoundingClientRect(), ar = a.getBoundingClientRect(), mh = m.offsetHeight;
    m.style.left = Math.round(ar.left - br.left) + 'px';
    m.style.top = Math.round(ar.bottom + 4 + mh > innerHeight - 6 ? ar.top - br.top - mh - 4 : ar.bottom - br.top + 4) + 'px';   /* 아래 자리가 없으면 위로 */
  }
  /* 프로필 목록: 폴더 머리를 누르면 그 폴더 프로필이 펼쳐진다 (폴더가 없으면 바로 전부) */
  let pmOpen = null;
  function profMenu(a, A) {
    let m = box.querySelector('.ddl'); if (m) { m.remove(); if (m.classList.contains('pml')) return; }
    m = el2('div', 'ddl pml');
    const P = A.profs || [], F = (A.folders || []).slice();
    if (P.some(p => !p.folder) && F.length) F.push('');
    const item = p => { const o = btn('', () => { m.remove(); send('edit', { theme: themeSel, prof: p.name }); }, 'ddo pmi');
      o.innerHTML = '<i style="background:' + esc(p.color || '#636366') + '">' + esc(p.ini || '') + '</i>' + esc(p.name) + (p.fav ? '<b>★</b>' : ''); o.title = p.name + ' · 눌러서 프로필 고치기'; m.appendChild(o); };
    const draw = () => {
      m.innerHTML = '';
      if (!F.length) { P.forEach(item); return; }
      F.forEach(f => {
        const L = P.filter(p => p.folder === f), open = pmOpen === f;
        const h = btn('', () => { pmOpen = open ? null : f; draw(); }, 'ddo pmh' + (open ? ' on' : ''));
        h.innerHTML = '<span class="fi">' + (open ? '▾' : '▸') + '</span>' + esc(f || '폴더 없음') + '<small>' + L.length + '</small>';
        m.appendChild(h);
        if (open) { L.forEach(item); if (!L.length) m.appendChild(el2('span', 'dim2 pme', '비어 있음')); }
      });
    };
    draw();
    box.appendChild(m);
    const br = box.getBoundingClientRect(), ar = a.getBoundingClientRect(), mh = Math.min(300, m.offsetHeight);
    m.style.left = Math.round(Math.min(ar.left - br.left, Math.max(0, br.width - m.offsetWidth))) + 'px';
    m.style.top = Math.round(ar.bottom + 4 + mh > innerHeight - 6 ? ar.top - br.top - mh - 4 : ar.bottom - br.top + 4) + 'px';
  }
  async function loadProfiles(r) {
    const seq = ++profSeq;
    let clip = clipNow || capture();
    if (!clip) { r.lastChild.textContent = '고른 글이 없습니다'; return; }
    clipNow = clip;
    clip = await meReady(clip); if (seq !== profSeq || !r.isConnected) return;
    let a = null;
    try { a = await chrome.runtime.sendMessage({ type: 'analyze', clip, theme: themeSel }); } catch (e) { a = null; }
    if (seq !== profSeq || !r.isConnected) return;
    r.lastChild.remove();
    const chips = (a && a.chips) || [];
    /* 프로필 목록(폴더별) — 누르면 그 프로필 고치기 */
    if (a && a.profs && a.profs.length) {
      const pm = btn('', () => profMenu(pm, a), 'chip dd pmb');
      pm.innerHTML = '<span class="nm">' + ((a.folders || []).length ? '폴더' : '프로필') + '</span><i class="cv">▼</i>';
      pm.title = '프로필 목록' + ((a.folders || []).length ? ' (폴더별)' : '') + ' — 눌러서 고치기';
      r.appendChild(pm);
    }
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
      i.addEventListener('input', () => { meta[k] = i.value; meta.typed[k] = true; if (k === 'user') fillMeta(); });
      ['keydown', 'keyup', 'keypress'].forEach(ev => i.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') txQuickGo(); }));
      return i;
    };
    const r1 = row(); r1.appendChild(el2('span', 'lab', '방제')); r1.appendChild(mk('title', '방 제목'));
    const r2 = row(); r2.appendChild(el2('span', 'lab', '유저')); r2.appendChild(mk('user', '이 방의 내 이름 (유저)'));
    const rg = row('guess'); rg.hidden = true; rg.appendChild(el2('span', 'dim2 warn', '다른 방에서 쓴 이름이에요 — 이 방 이름이 다르면 고쳐 주세요 (고친 이름은 이 방에 기억)'));
    const rn = row('guess unote'); rn.hidden = true; rn.appendChild(el2('span', 'dim2 warn', ''));
    /* 1:1 대화의 상대 — 이름 없이 들어간 캐릭터 대사가 이 이름으로. 비우면 여러 캐릭터(스토리챗) */
    const r3 = row(); r3.appendChild(el2('span', 'lab', '캐릭터')); r3.appendChild(mk('char', '1:1 상대 (비우면 여러 캐릭터)'));
    const a = row('acts');
    if (L.text !== false) {
      a.appendChild(btn('바로 내보내기', txQuickGo, 'pri'));
      a.appendChild(btn('편집', () => sendText('tx-edit')));
      a.appendChild(btn('발췌기로', () => sendText('text')));
    }
    if (isRofan) { const rr = row('dimrow'); rr.appendChild(el2('span', 'dim2', '로판 규칙으로 채웠어요 (1:1)')); }
    if (isTeapot) { const rr = row('dimrow'); rr.appendChild(el2('span', 'dim2', '티팟 규칙으로 채웠어요 (캐릭터 이름은 응답 글에서)')); }
    if (!isCrack && !isRofan && !isTeapot && rule && !rule.partial) { const rr = row('dimrow'); rr.appendChild(el2('span', 'dim2', '이 사이트 규칙으로 채웠어요')); rr.appendChild(btn('다시 알려 주기', () => teachStart('full'), 'chip')); }
    loadMeta();
  }
  function fillMeta() {
    if (!box) return;
    box.querySelectorAll('input.inp').forEach(i => { const k = i.dataset.k; if (!meta.typed[k] && root.activeElement !== i) i.value = meta[k] || ''; });
    /* 다른 방에서 쓴 이름을 빌려 왔으면: 이 방 이름이 맞는지 확인해 달라고 */
    const u = box.querySelector('input.inp[data-k="user"]'), g = box.querySelector('.r.guess');
    const on_ = !!(u && meta.userGuess && !meta.typed.user);
    if (u) u.classList.toggle('guess', on_);
    if (g) g.hidden = !on_;
    /* 유저 이름을 못 읽은 까닭 */
    const nt = box.querySelector('.r.unote');
    if (nt) { const show = !!(meta.userNote && !meta.user && !meta.typed.user); nt.hidden = !show; if (show) nt.firstChild.textContent = meta.userNote; }
  }
  async function loadMeta() {
    metaRoom(); const k0 = metaKey;
    const m = await pageMeta().catch(() => ({}));
    if (metaKey !== k0) return;   /* 받는 사이 다른 방으로 옮겼다 */
    if (!meta.typed.title && m.title) meta.title = m.title;
    if (!meta.typed.user) { meta.user = m.user || ''; meta.userGuess = m.userFrom === 'guess'; }
    meta.userNote = m.userNote || '';
    if (!meta.typed.char && m.char != null) meta.char = m.char;
    fillMeta();
  }
  /* 텍스트 탭에서 보낼 글: 메시지마다 덩어리 + 방제 · 유저 · 캐릭터 */
  async function textClip() {
    let base = clipNow || capture();
    if (!base) return null;
    base = await meReady(base);   /* 메시지마다 덩어리의 유저 · 캐릭터도 역할표로 */
    const clip = Object.assign({}, base); delete clip.imgs;
    const byMsg = rangeNow && (isCrack ? crackHtml(rangeNow, meta.title || base.title) : isRofan ? rofanHtml(Array.isArray(rangeNow) ? rangeNow[0] : rangeNow, meta.title || base.title) : isTeapot ? tpHtml(rangeNow, meta.title || base.title) : ruleHtml(rangeNow, meta.title || base.title));
    if (byMsg) clip.html = byMsg;
    clip.title = (meta.title || base.title || '').trim();
    clip.user = (meta.user || '').trim();
    clip.char = (meta.char || '').trim();
    /* 이 방에서 고쳐 쓴 방제 · 캐릭터, 이 사이트의 내 이름은 기억해 둔다 */
    try { await chrome.runtime.sendMessage({ type: 'txmeta-set', host: location.hostname, user: clip.user, room: roomKey(), title: meta.typed.title ? clip.title : null, char: meta.typed.char ? clip.char : null, roomUser: clip.user || null, userTyped: !!meta.typed.user }); } catch (e) { }
    return clip;
  }
  async function sendText(type) {
    const clip = await textClip();
    if (!clip) { hide(); return; }
    clipNow = clip;
    send(type || 'text');
  }
  /* 텍스트 바로 내보내기: 만든 파일의 첫머리를 작게 보여 주고 어디에 저장했는지 */
  async function txQuickGo() {
    const clip = await textClip();
    if (!clip) { hide(); return; }
    clipNow = clip;
    note('텍스트를 만드는 중…');
    let r;
    try { r = await chrome.runtime.sendMessage({ type: 'tx-quick', clip }); } catch (e) { r = { error: '확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.' }; }
    if (!r || !r.ok) { note(esc((r && r.error) || '만들지 못했습니다'), [btn('✕', hide, 'x')], 5000); return; }
    const pv = String(r.preview || '').split('\n').slice(0, 9).join('\n');
    note('<div class="saved"><pre class="txp">' + esc(pv) + (String(r.preview || '').split('\n').length > 9 ? '\n…' : '') + '</pre><span>이렇게 저장했습니다<br><small>' + esc(r.name || '') + '<br>' + esc(r.where || '다운로드/먼백업_텍스트') + ' · ' + (r.paras || 0) + '문단' + (r.preset ? ' · 편집에서 정한 설정' : ' · 기본 설정') + '</small>' +
      (r.dirPerm ? '<br><small class="warn">고른 폴더(' + esc(r.dirPerm) + ')에 쓸 권한이 끊겨 다운로드 폴더에 저장했습니다</small>' : '') + '</span></div>',
      (r.dirPerm ? [btn('폴더 다시 잇기', () => { try { chrome.runtime.sendMessage({ type: 'open-manage' }); } catch (e) { } hide(); })] : []).concat([btn('설정 고치기', () => { send('tx-edit'); }), btn('✕', hide, 'x')]), r.dirPerm ? 15000 : 9000);
    if (!pinned) clearHL();   /* 고정된 범위는 칠도 그대로 */
  }
  function note(html, buttons, ms) {
    ui();
    box.innerHTML = '';
    const m = document.createElement('span'); m.className = 'msg'; m.innerHTML = html; box.appendChild(m);
    const bs = buttons || [];
    if (bs.length > 1) { const rb = document.createElement('div'); rb.className = 'r nb'; bs.forEach(b => rb.appendChild(b)); box.appendChild(rb); }   /* 단추가 여럿이면 한 줄로 */
    else bs.forEach(b => box.appendChild(b));
    box.hidden = false;
    { const q = box.getBoundingClientRect(); if (q.width) lookApply(q.left + q.width / 2, q.top + q.height / 2); }
    clearTimeout(hideT);
    if (ms) hideT = setTimeout(() => { if (pinned && clipNow && lastRect) show(lastRect, true, true); else hide(); }, ms);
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
  function capture(given) {
    let rs = given && given.length ? given : null;
    if (!rs) {
      const sel = getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      /* 뒤집어 그린 목록에서 여러 응답을 끌어 고르면: 누른 곳(anchor) → 뗀 곳(focus) 을 화면 차례로 다시 잡는다 */
      if (sel.rangeCount === 1 && sel.anchorNode && sel.focusNode) { const v = spans({ node: sel.anchorNode, offset: sel.anchorOffset }, { node: sel.focusNode, offset: sel.focusOffset }); if (v && v.length > 1) rs = v; }
      if (!rs) { rs = []; for (let i = 0; i < sel.rangeCount; i++) rs.push(sel.getRangeAt(i)); }
    }
    const div = document.createElement('div');
    let map = [];
    rs.forEach(r => {
      const m = nlMap(r); map = map && m ? map.concat(m) : null;
      if (rs.length > 1) { const w = document.createElement('div'); w.appendChild(r.cloneContents()); div.appendChild(w); } else div.appendChild(r.cloneContents());
    });
    fixNL(div, map);
    try { rangeNow = rs.length > 1 ? rs.map(r => r.cloneRange()) : rs[0].cloneRange(); } catch (e) { rangeNow = null; }
    /* 본문 사진 — 글 사이 자리표(\u0001번호\u0001)를 두었다가 앞 글과 함께 넘긴다. 아이콘 · 프로필처럼 작은 그림은 빼고 */
    const pics = [];
    const pic = n => {
      if (pics.length >= 12) return '';
      const src = n.src || ''; if (!/^(https?:|data:image\/)/.test(src)) return '';
      const o = Array.from(document.images).find(im => im.src === src && rs.some(r => { try { return r.intersectsNode(im); } catch (e) { return false; } }));
      const q = o ? o.getBoundingClientRect() : null;
      if (!o || !q || q.width < 60 || q.height < 40) return '';
      const w = o.naturalWidth || Math.round(q.width), h = o.naturalHeight || Math.round(q.height);
      if (w < 64 || h < 64) return '';
      pics.push({ src, w, h });
      return '\n\u0001' + (pics.length - 1) + '\u0001\n';
    };
    let text = tidyText(fragText(div, pic));
    /* 사진 자리표를 걷으며: 사진마다 바로 앞 글(끝 부분) — 사이트가 그 글이 든 문단 뒤에 사진을 넣는다 */
    const imgs = [];
    if (pics.length) {
      let acc = '';
      text.split(/\u0001(\d+)\u0001/).forEach((part, i) => { if (i % 2) { const p = pics[+part]; if (p) imgs.push(Object.assign({}, p, { prev: acc.replace(/\s+/g, ' ').trim().slice(-160) })); } else acc += part; });
      text = acc.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    }
    if (!text) return null;
    let meWait = false;
    if (isCrack) { const me = crackMe(rs, text); text = me.text; meWait = me.wait; }
    if (isRofan && rangeNow) { try { const t2 = rofanImgText(Array.isArray(rangeNow) ? rangeNow[0] : rangeNow); if (t2) text = t2; } catch (e) { } }
    if (isTeapot) { try { const t2 = tpImgText(rs); if (t2) text = t2; } catch (e) { } if (!String(meta.user || '').trim() && tpPickedUser(rs)) meWait = true; }
    /* 고른 곳을 감싼 상자들(누가 보낸 말인지 표시가 붙은)도 껍데기만 함께 */
    let html = '';
    try {
      let wrap = div, a = rs[0].commonAncestorContainer;
      if (rs.length > 1) { const z = rs[rs.length - 1].commonAncestorContainer; while (a && !a.contains(z)) a = a.parentNode; }
      if (a && a.nodeType !== 1) a = a.parentElement;
      for (let d = 0; a && a !== document.body && a !== document.documentElement && d < 30; a = a.parentElement, d++) {
        const c = a.cloneNode(false); c.removeAttribute('id'); c.appendChild(wrap.nodeName === 'DIV' && wrap === div ? div : wrap); wrap = c;
      }
      html = wrap === div ? div.innerHTML : wrap.outerHTML;
      if (html.length > 6e6) html = '';
    } catch (e) { html = ''; }
    const clip = { text, html, title: docTitle() || document.title, url: location.href };
    if (imgs.length) clip.imgs = imgs;
    if (meWait) clip.meWait = true;
    try { clipRs.set(clip, rs.map(r => r.cloneRange())); } catch (e) { }
    return clip;
  }
  /* 고른 조각(복제본) → 글: 문단은 줄로, 기울임 *…* · 굵게 **…**. pic 이 있으면 본문 사진 자리표 */
  function fragText(root, pic) {
    let out = '';
    (function walk(n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/[ \t]+/g, ' '); return; }
      if (n.nodeType !== 1) return;
      const t = n.tagName;
      if (/^(SCRIPT|STYLE|BUTTON|SVG|NOSCRIPT|TEXTAREA|INPUT|MM-MONGMONGUP)$/.test(t)) return;
      if (n.getAttribute && (n.getAttribute('aria-hidden') === 'true' || n.hasAttribute('data-search-ignore'))) return;
      if (isTeapot && n.matches && n.matches(TP_STRIP.join(','))) return;
      if (t === 'BR') { out += '\n'; return; }
      if (t === 'IMG') { if (pic) out += pic(n); return; }
      const block = /^(P|DIV|LI|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR|PRE|DETAILS|SUMMARY|UL|OL|TABLE)$/.test(t);
      if (block && out && !/\n$/.test(out)) out += '\n';
      const has = /\S/.test(n.textContent || '');   /* 빈 기울임 · 굵게는 표시 없이 (** 가 굵게와 헷갈리지 않게) */
      const it = has && (t === 'EM' || t === 'I' || n.getAttribute('data-capture-role') === 'italic');   /* 티팟 지문은 <em> 이 아니라 span */
      const bd = has && (t === 'B' || t === 'STRONG');
      if (it) out += '*'; if (bd) out += '**';
      n.childNodes.forEach(walk);
      if (bd) out += '**'; if (it) out += '*';
      if (block && !/\n$/.test(out)) out += '\n';
    })(root);
    return out;
  }
  /* 빈 짝(* * · ** **)만 걷는다 — 붙은 ** 는 굵게, 줄을 건너 *가.*\n*나.* 는 두 지문이라 그대로 */
  const tidyText = s => String(s).replace(/\*\*[ \t]*\*\*/g, '').replace(/(^|[^*])\*[ \t]+\*(?!\*)/g, '$1').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const clipRs = new WeakMap();   /* 담은 글 → 고른 범위(복제) — 역할 · 이름을 받은 뒤 다시 담을 때 */
  /* 범위 하나에서 응답 상자 n 에 든 부분 */
  function partIn(range, n) {
    try {
      if (!range.intersectsNode(n)) return null;
      const r = document.createRange(); r.selectNodeContents(n);
      if (range.compareBoundaryPoints(Range.START_TO_START, r) > 0) r.setStart(range.startContainer, range.startOffset);
      if (range.compareBoundaryPoints(Range.END_TO_END, r) < 0) r.setEnd(range.endContainer, range.endOffset);
      return r.collapsed ? null : r;
    } catch (e) { return null; }
  }
  /* 유저 줄에 이름(**이름 |** 대사): 이미 「이름 | 」 · 「이름: 」 · 「[이름] 」 꼴이면 그 이름으로, 묘사(*…*) · 제목 · 인용 · OOC · 괄호 글은 그대로 */
  const ME_SKIP = /^(\*|#|>|-{3,}|—|―|\u2063|〈|《|<|【|〔|\||•|·|ooc\b)/i;
  function crackLabelMe(L, name) {
    const t = L.trim();
    if (!t || ME_SKIP.test(t)) return L;
    if (/^(\*\*)?[^\s|*"“「『]{1,20}(?: [^\s|*"“「『]{1,10})?\s*\|(\*\*)?\s/.test(t)) return L;
    let m = /^([^\s:：|*"“「『\[\]()（）]{1,14}(?: [^\s:：|*"“「『\[\]()（）]{1,8})?)\s*[:：]\s+(\S.*)$/.exec(t);
    if (m && !/^\d+$/.test(m[1])) return '**' + m[1] + ' |** ' + m[2];
    m = /^[\[［【]([^\s\]］】]{1,12})[\]］】]\s*(\S.*)$/.exec(t);
    if (m) return '**' + m[1] + ' |** ' + m[2];
    if (/^[\[［(（]/.test(t)) return L;
    return '**' + name + ' |** ' + t;   /* 이 꼴은 줄 하나여도 화자로 읽힌다 (이름 | 는 두 줄 넘게 같은 꼴이어야 배운다) */
  }
  /* 고른 곳의 유저 메시지 줄을 찾아 이름을 붙인다. 역할표 · 방의 유저 이름을 아직 모르면 wait */
  function crackMe(rs, text) {
    const out = { text, wait: false };
    let picked = [];
    try { picked = visSort(crackNodes()).filter(n => rs.some(r => { try { return r.intersectsNode(n); } catch (e) { return false; } })); } catch (e) { picked = []; }
    if (!picked.length) return out;
    const mine = picked.filter(n => crackOwner(n) === 'user');
    const who = String(meta.user || '').trim();
    out.wait = picked.some(n => !crackRoles.has(crackIdOf(n)) && !crackMeHit(n)) || (mine.length > 0 && !who);
    if (!mine.length || !who) return out;
    const lines = String(text).split('\n'); let at = 0;
    for (const n of mine) for (const r of rs) {
      const part = partIn(r, n); if (!part) continue;
      const d = document.createElement('div'), mp = nlMap(part); d.appendChild(part.cloneContents()); fixNL(d, mp);
      tidyText(fragText(d)).split('\n').map(s => s.trim()).filter(Boolean).forEach(L => {
        for (let j = at; j < lines.length; j++) if (lines[j].trim() === L) { lines[j] = crackLabelMe(lines[j], who); at = j + 1; return; }
      });
    }
    out.text = lines.join('\n');
    return out;
  }
  /* 역할 · 이름을 (잠깐) 기다렸다가 다시 담는다 — 처음 긁을 때 방 기록이 아직 안 왔으면 */
  /* 프사 방 연결: 넘기는 글에 이 방 { 주소, 방제, 채팅 제목 } — 사이트가 방마다 정한 프사를 고른다. 방이 아니면 붙이지 않는다 */
  const cl = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  function roomLink() {
    if (isCrack && !crackRoute()) return '';
    if (isRofan && !rfChatId()) return '';
    if (isTeapot && !tpChatId()) return '';
    try { const u = new URL(location.href); return (u.origin + u.pathname).replace(/\/+$/, ''); } catch (e) { return ''; }
  }
  async function roomOf() {
    const url = roomLink(); if (!url) return null;
    let room = '', chat = '', title = '';
    try {
      if (isCrack) { const o = await crackChat(crackRoute()); room = cl(o.title); chat = cl((o.story && o.story.name) || (o.character && o.character.name) || o.appliedCharacterName); }
      else if (isRofan) { const o = await rofanMeta(); room = cl(o.title); chat = cl(o.char); }
      else if (isTeapot) { const o = await tpMeta(); room = cl(o.title); chat = cl(o.chat); }
      else if (rule && !rule.partial) { const m = ruleMeta(rule); room = cl(m.title); chat = cl(m.char); }
    } catch (e) { }
    /* 직접 고쳐 쓴 방제가 있으면 그것 */
    try { const r = await chrome.runtime.sendMessage({ type: 'txmeta-get', host: location.hostname, room: roomKey() }); if (r && r.room && r.room.title) room = title = cl(r.room.title); } catch (e) { }
    /* 글 제목(이미지 발췌도 텍스트 탭의 방제와 같게): 고쳐 쓴 방제 > wrtn 은 문서 제목(방마다 바뀐다), 다른 곳은 방 정보 */
    title = (meta.typed.title && cl(meta.title)) || title || (isCrack ? cl(docTitle()) || room : room);
    return { url, room, chat, title };
  }
  async function withRoom(clip) {
    if (!clip || clip.roomTried) return clip;
    let r = null; try { r = await roomOf(); } catch (e) { r = null; }
    const c = Object.assign({}, clip, { roomTried: true }); if (r) { c.room = { url: r.url, room: r.room, chat: r.chat }; if (r.title) c.title = r.title; }
    if (clipRs.has(clip)) clipRs.set(c, clipRs.get(clip));
    if (clipNow === clip) clipNow = c;
    return c;
  }
  async function meReady(clip) { return withRoom(await meReady0(clip)); }
  async function meReady0(clip) {
    metaRoom();
    if (!(isCrack || isTeapot) || !clip || !clip.meWait || clip.meTried) return clip;
    const rs = clipRs.get(clip); if (!rs || !rs.length) return clip;
    if (isTeapot) await (meta.user || meta.typed.user ? null : waitMax(loadMeta(), 3500)); else await crackPrepFor(rs);
    let c = null; try { c = capture(rs); } catch (e) { c = null; }
    if (!c) return clip;
    c.meTried = true; delete c.meWait;
    if (clip.picsDone) { c.imgs = clip.imgs; c.picsDone = true; c.picsMiss = clip.picsMiss; }
    if (clipNow === clip) clipNow = c;
    return c;
  }
  const waitMax = (p, ms) => Promise.race([Promise.resolve(p).catch(() => { }), new Promise(r => setTimeout(r, ms))]);
  /* 고른 응답들의 역할(방 기록을 쪽마다 — 최대 10쪽)과 이 방의 유저 이름 */
  async function crackPrepFor(rs) {
    let picked = [];
    try { picked = crackNodes().filter(n => rs.some(r => { try { return r.intersectsNode(n); } catch (e) { return false; } })); } catch (e) { picked = []; }
    await Promise.all([waitMax(crackEnsureRoles(picked), 3500), meta.user || meta.typed.user ? null : waitMax(loadMeta(), 3500)]);
  }
  async function crackEnsureRoles(nodes) {
    const r = crackRoute(); if (!r || /^c:/.test(r.id)) return;
    const need = () => nodes.some(n => { const id = crackIdOf(n); return id && !crackRoles.has(id) && !crackMeHit(n); });
    if (!need()) return;
    let cursor = '';
    for (let pg = 0; pg < 10 && need(); pg++) {
      let page = null;
      try { page = await crackGet(r.chat + '/messages?limit=100' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')); } catch (e) { return; }
      const list = (page && (page.messages || page.list || page.items)) || [];
      crackRolesAdd(list);
      cursor = page && page.nextCursor;
      if (!cursor || !list.length) return;
    }
  }
  /* 고른 곳의 본문 사진을 받아 data: 로 — 편집 창 · 사이트 · 바로 내보내기는 다른 곳이라 사진 주소만으로는 그리지 못한다.
     이 페이지에서 먼저 받아 보고(같은 사이트 사진), 막히면 확장앱이 받는다(사진 서버가 다른 곳) */
  async function withPics(clip) {
    if (!clip || !clip.imgs || !clip.imgs.length || clip.picsDone) return clip;
    note('본문 사진 ' + clip.imgs.length + '장을 받는 중…');
    const got = [];
    for (const x of clip.imgs) { let d = null; try { d = await picData(x.src); } catch (e) { d = null; } if (d && d.data) got.push(Object.assign({}, x, d)); }
    const c = Object.assign({}, clip, { imgs: got, picsDone: true, picsMiss: clip.imgs.length - got.length });
    if (clipNow === clip) clipNow = c;
    return c;
  }
  async function picData(src) {
    if (/^data:image\//.test(src)) return await shrinkPic(await (await fetch(src)).blob());
    let blob = null;
    try { const r = await fetch(src, { credentials: 'omit' }); if (r.ok) blob = await r.blob(); } catch (e) { blob = null; }
    if (blob && /^image\//.test(blob.type)) { try { return await shrinkPic(blob); } catch (e) { } }
    try { const r = await chrome.runtime.sendMessage({ type: 'img-fetch', url: src }); if (r && r.data) return r; } catch (e) { }
    return null;
  }
  async function shrinkPic(blob) {
    const bm = await createImageBitmap(blob), s = Math.min(1, 1600 / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bm.width * s)); c.height = Math.max(1, Math.round(bm.height * s));
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const alpha = /png|webp|gif/.test(blob.type);
    return { data: c.toDataURL(alpha ? 'image/png' : 'image/jpeg', 0.9), w: c.width, h: c.height };
  }
  const picsWarn = c => c && c.picsMiss ? '본문 사진 ' + c.picsMiss + '장은 사진 서버가 막아 받지 못했어요 — 글과 다른 사진만 넘겼어요' : '';

  /* ---------- 방제 · 유저 이름 ----------
     wrtn 채팅: 방 정보(사이트가 쓰는 것과 같은 요청 · 같은 토큰 쿠키)의 제목 · 내 프로필 이름, 안 되면 문서 제목.
     다른 사이트: 문서 제목에서 사이트 이름을 뗀 것. 유저 이름은 이 사이트에서 마지막으로 쓴 이름 */
  const isCrack = /(^|\.)wrtn\.ai$/.test(location.hostname);
  /* 로판AI 규칙(기본으로 든 것 — 알려 줄 필요 없음). 로판 뷰어앱(Appbuilding) 위젯과 같은 길:
     · 방제 · 유저 · 캐릭터 = 그 방 페이지 데이터(__NEXT_DATA__ 의 oriChatData.chat_title · user · char, 없으면 봇 · 유저 캐릭터 이름,
       그래도 없으면 문서 제목 「캐릭터 x 유저 | 로판AI」). 방을 사이트 안에서 옮겨 데이터가 다른 방 것이면 지금 주소의 페이지를 다시 받아 읽는다
     · 1:1 — 캐릭터는 늘 그 방의 캐릭터(텍스트 발췌 1:1 상대)
     · 메시지 = 턴(휴지통 단추가 하나인 층)의 유저 글(P) · 캐릭터 응답. 첫 인사(휴지통 없음)는 캐릭터
     · 이미지 탭 글: 대사 줄(따옴표로 여는 줄) 앞에 그 사람 이름 「이름 | 」 — 지문은 그대로 */
  const isRofan = /(^|\.)rofan\.ai$/.test(location.hostname);
  const isTeapot = /(^|\.)teapotchat\.com$/.test(location.hostname);   /* 1.13.55 티팟 — 규칙이 들어 있다(아래 「티팟」) */
  const RF_TRASH_HEAD = 'm14.749-.3469', RF_TRASH_TAIL = 'l4.7725.79';
  function rfIsTrash(b) {
    const l = String(b.getAttribute('aria-label') || b.getAttribute('title') || '').trim();
    if (/^(삭제|delete)$/i.test(l)) return true;
    return Array.from(b.querySelectorAll('path')).some(p => { const d = String(p.getAttribute('d') || '').toLowerCase().replace(/[\s,]/g, ''); return d.includes(RF_TRASH_HEAD) && d.includes(RF_TRASH_TAIL); });
  }
  function rfText(node) {
    let out = '';
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, { acceptNode(t) {
      for (let e = t.parentElement; e && e !== node.parentElement; e = e.parentElement) {
        if (/^(BUTTON|SVG|INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE)$/i.test(e.tagName)) return NodeFilter.FILTER_REJECT;
        if (e.getAttribute && (e.getAttribute('role') === 'button' || e.getAttribute('contenteditable') === 'true')) return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT; } });
    for (let t = w.nextNode(); t; t = w.nextNode()) out += t.nodeValue;
    return out.replace(/\s+/g, ' ').trim();
  }
  /** 턴들(문서 순서) + 첫 인사 — [{node, first}] */
  function rfTurns() {
    const seen = new Set(), out = [];
    for (const b of document.querySelectorAll('button')) {
      if (!rfIsTrash(b)) continue;
      let n = b.parentElement, hit = null;
      while (n && n !== document.body) {
        let c = 0; for (const x of n.querySelectorAll('button')) { if (rfIsTrash(x) && ++c > 1) break; }
        if (c === 1 && rfText(n).length >= 12) { hit = n; break; }
        n = n.parentElement;
      }
      if (hit && !seen.has(hit)) { seen.add(hit); out.push({ node: hit, first: false }); }
    }
    out.sort((a, b) => (a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
    const t0 = out[0] && out[0].node, par = t0 && t0.parentElement;
    if (par) {
      const firsts = [];
      for (const c of Array.from(par.children)) { if (c === t0) break; if (c.querySelector('button') || rfText(c).length < 10) continue; firsts.push({ node: c, first: true }); }
      out.unshift(...firsts);
    }
    return out;
  }
  /** 턴 → [{el, owner}] (유저 P · 캐릭터 = 글이 가장 많은 다른 자식) */
  function rfParts(t) {
    if (t.first) return [{ el: t.node, owner: 'character' }];
    const kids = Array.from(t.node.children || []);
    const root = kids.find(c => (c.textContent || '').trim() && !c.querySelector('button')) || t.node;
    const direct = Array.from(root.children || []).filter(c => (c.textContent || '').trim());
    const u = direct.find(c => c.tagName === 'P') || null;
    const ch = direct.filter(c => c !== u).sort((a, b) => (b.textContent || '').trim().length - (a.textContent || '').trim().length)[0] || null;
    const out = [];
    if (u) out.push({ el: u, owner: 'user' });
    if (ch) out.push({ el: ch, owner: 'character' });
    if (!out.length) out.push({ el: root, owner: 'character' });
    return out;
  }
  const rfMeta = { id: '', o: null, pending: null };
  function rfChatId() { const m = /^\/chat\/([^/?#]+)/.exec(location.pathname || ''); try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return m ? m[1] : ''; } }
  function rfProps(doc) {
    try { const el = (doc || document).getElementById('__NEXT_DATA__'); const j = el ? JSON.parse(el.textContent || '{}') : null; return (j && j.props && j.props.pageProps) || {}; } catch (e) { return {}; }
  }
  function rfNamesOf(p) {
    const nm = o => o && (o.name || o.bot_name || o.character_name || o.nickname) || '';
    const t = String(document.title || '').replace(/ *[|] *로판 *AI *$/i, '').trim();
    const parts = t.split(/ +x +/i);
    const title = String((p.oriChatData && p.oriChatData.chat_title) || (p.chatData && p.chatData.chat_title) || t || '').trim();
    const char = String((p.oriChatData && p.oriChatData.char) || (p.chatData && p.chatData.char) || nm(p.botDetail) || nm(p.oriBotDetail) || nm(p.botData) || nm(p.oriBotData) || (parts.length > 1 ? parts[0] : '') || '').trim();
    const user = String((p.oriChatData && p.oriChatData.user) || (p.chatData && p.chatData.user) || nm(p.userCharacter) || nm(p.oriUserCharacter) || nm(p.chatUser) || (parts.length > 1 ? parts[1] : '') || '').trim();   /* 1.13.7 화자는 그 방의 {{user}} — 계정 닉네임(userDetail)은 쓰지 않는다 */
    return { title, char, user };
  }
  /** 지금 방의 방제 · 유저 · 캐릭터. 페이지 데이터가 다른 방 것(사이트 안 이동)이면 지금 주소의 페이지를 받아 읽는다 */
  async function rofanMeta() {
    const id = rfChatId();
    if (rfMeta.o && rfMeta.id === id) return rfMeta.o;
    if (rfMeta.pending && rfMeta.id === id) return rfMeta.pending;
    rfMeta.id = id;
    rfMeta.pending = (async () => {
      let p = rfProps(document);
      const inData = String(p.chatId || (p.oriChatData && p.oriChatData.chat_id) || (p.chatData && p.chatData.chat_id) || '');
      /* 1.13.7 — 목록에서 방으로 들어오면 페이지 데이터가 목록 것(방 번호 없음)이라 이름이 비었다: 방 번호가 없거나 다르거나 이름이 비면 지금 주소의 페이지를 받아 */
      const n0 = rfNamesOf(p);
      if (id && (inData !== id || !n0.user || !n0.char)) {
        try {
          const html = await (await fetch(location.href, { credentials: 'include' })).text();
          p = rfProps(new DOMParser().parseFromString(html, 'text/html'));
        } catch (e) { p = {}; }
      }
      const o = rfNamesOf(p);
      if (rfMeta.id === id) { rfMeta.o = o; rfMeta.pending = null; }
      return o;
    })();
    return rfMeta.pending;
  }
  if (isRofan) { try { rofanMeta(); } catch (e) { } }
  const RF_QUOTE = /^["“”'‘「『≪《〈]/, RF_SKIP = /^(\*|#|>|-{3,}|—|―|〈|《|<|【|〔|\||•|·)/;
  /* 1.13.20 — 그 방의 이름 꼴(뷰어앱 v389 와 같은 규칙). 사이트 기본 테마(붙여넣은 그대로)는 글에 적힌 이름을 그대로 보이는데,
     캐릭터가 「루카스: "…"」 · 「루카스 ⸾ "…"」 · 「[루카스] "…"」 처럼 쓰는 방에서 내 응답에 붙이는 이름은 늘 「세라 | 」 라 이름 모양이 달랐다.
     캐릭터 응답(넘기는 글, 없으면 화면에 불러온 그 방 응답)에서 대사 앞 이름 꼴을 읽어, 붙이는 이름(내 응답 · 이름 없는 캐릭터 대사)을 그 꼴로.
     이름이 적혀 있던 줄은 적힌 그대로. 찾은 꼴이 없으면 예전처럼 「이름 | 」 */
  function rfStyleOf(L) {
    const t = String(L || '').trim();
    let m = /^([\[［【])([^\]］】\s]{1,12})([\]］】])(\s*)(?=["“「『'‘≪《〈])/.exec(t);
    if (m) return { pre: m[1], post: m[3] + m[4] };
    m = /^(\*\*)?([^\s"“”「」『』'‘’*|:：\[\]()（）]{1,14}(?: [^\s"“”「」『』'‘’*|:：\[\]()（）]{1,8})?)(\*\*)?(\s*)([^\p{L}\p{N}\s"“”「」『』'‘’≪《〈(（\[*]{1,2})(\s*)(?=["“「『'‘≪《〈])/u.exec(t);
    if (!m || /^\d+$/.test(m[2]) || /[다요]$/.test(m[2])) return null;
    return { pre: m[1] || '', post: (m[3] || '') + m[4] + m[5] + m[6] };
  }
  function rfNameStyle(parts) {
    const count = new Map();
    const add = text => String(text || '').split('\n').forEach(L => { const st = rfStyleOf(L); if (st) { const k = st.pre + '\u0000' + st.post; count.set(k, (count.get(k) || 0) + 1); } });
    (parts || []).forEach(p => { if (p.owner === 'character') add(p.t); });
    if (!count.size) { try { for (const t of rfTurns()) for (const p of rfParts(t)) if (p.owner === 'character') add(p.el.innerText || p.el.textContent); } catch (e) { } }
    let best = '', n = 0; count.forEach((v, k) => { if (v > n) { n = v; best = k; } });
    if (!n) return null;
    const k = best.split('\u0000'); return { pre: k[0], post: k[1] };
  }
  function rfLabel(text, name, style) {
    const named = (n, t) => style ? style.pre + n + style.post + t : n + ' | ' + t;
    return String(text).split('\n').map(L => {
      const t = L.trim();
      if (!t || RF_SKIP.test(t)) return L;
      if (/^(\*\*)?[^\s|*"“「『]{1,20}(?: [^\s|*"“「『]{1,10})?\s*\|(\*\*)?\s/.test(t)) return L;
      if (style && rfStyleOf(t)) return L;
      let m = /^([^\s:：|*"“「『\[\]()（）]{1,14}(?: [^\s:：|*"“「『\[\]()（）]{1,8})?)\s*[:：]\s+(\S.*)$/.exec(t);
      if (m && !/^\d+$/.test(m[1]) && RF_QUOTE.test(m[2])) return m[1] + ' | ' + m[2];
      if (RF_QUOTE.test(t)) return name ? named(name, t) : L;
      return L;
    }).join('\n');
  }
  function rfFragText(frag) {
    let out = '';
    (function walk(n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/[ \t]+/g, ' '); return; }   /* 줄바꿈은 fixNL 이 글자 그대로 둘 것만 남겨 두었다 */
      if (n.nodeType !== 1 && n.nodeType !== 11) return;
      if (n.nodeType === 1) {
        const t = n.tagName;
        if (/^(SCRIPT|STYLE|BUTTON|SVG|NOSCRIPT|TEXTAREA|INPUT|MM-MONGMONGUP|IMG)$/i.test(t)) return;
        if (n.getAttribute('aria-hidden') === 'true') return;
        if (t === 'BR') { out += '\n'; return; }
        const block = /^(P|DIV|LI|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR|PRE|DETAILS|SUMMARY|UL|OL|TABLE)$/.test(t);
        if (block && out && !/\n$/.test(out)) out += '\n';
        const it = t === 'EM' || t === 'I', bd = t === 'B' || t === 'STRONG';
        if (it) out += '*'; if (bd) out += '**';
        n.childNodes.forEach(walk);
        if (bd) out += '**'; if (it) out += '*';
        if (block && !/\n$/.test(out)) out += '\n';
        return;
      }
      n.childNodes.forEach(walk);
    })(frag);
    return out.replace(/\*\*\s*\*\*/g, '').replace(/(^|[^*])\*\s*\*(?!\*)/g, '$1').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  /* 1.10.5 — 대사 앞에 학습할 이름이 없는 방이면 캐릭터 응답의 화자 = 방의 캐릭터, 유저 응답 = 방의 유저(로판 뷰어앱 v385 와 같은 규칙).
     조각마다 맨 앞에 이름표 줄 「■ 이름」 — 사이트 파서가 화자 이름표로 읽고(그림에는 안 나온다) 그 아래 이름 없는 줄(지문처럼 쓴 줄 ·
     지문 섞인 대사 · 두 줄 대사의 뒷줄)을 모두 그 사람 말로 놓는다. 대사 앞에 적은 이름 · 예시로 배운 꼴이 이긴다.
     캐릭터 응답에 다른 이름을 단 대사가 있는 방(여러 인물) · 이름을 모르는 방은 예전처럼 따옴표 줄에만 */
  function rfLeadName(L) {
    const t = String(L || '').trim().replace(/^\*\*/, '');
    let m = /^([^\s|*"“「『]{1,20}(?: [^\s|*"“「『]{1,10})?)\s*\|(\*\*)?\s/.exec(t);
    if (m) return m[1];
    m = /^([^\s:：|*"“「『\[\]()（）]{1,14}(?: [^\s:：|*"“「『\[\]()（）]{1,8})?)\s*[:：]\s+(\S.*)$/.exec(t);
    if (m && !/^\d+$/.test(m[1]) && RF_QUOTE.test(m[2])) return m[1];
    m = /^[\[［【]([^\s\]］】]{1,12})[\]］】]\s*(\S.*)$/.exec(t);
    if (m && RF_QUOTE.test(m[2])) return m[1];
    return '';
  }
  /* 1.10.6 — 지문 별표가 여러 문단에 걸치면(*첫 문단 ⏎⏎ 둘째 문단*) 문단마다 닫고 다시 연다(사이트 파서 balanceStars 와 같은 규칙, 응답 안에서만) */
  function rfStarBalance(text) {
    const cnt = t => { let n = 0; for (let i = 0; i < t.length; i++) if (t[i] === '*' && t[i + 1] !== '*' && t[i - 1] !== '*') n++; return n; };
    const L = String(text).split('\n');
    for (let i = 0; i < L.length; i++) {
      if (cnt(L[i]) % 2 === 0) continue;
      let j = i + 1; while (j < L.length && cnt(L[j]) % 2 === 0) j++;
      if (j >= L.length) continue;
      L[i] = L[i].replace(/\s*$/, m => '*' + m);
      for (let k = i + 1; k < j; k++) if (L[k].trim()) L[k] = L[k].replace(/^(\s*)([\s\S]*?)(\s*)$/, (m, a, b, c) => a + '*' + b + '*' + c);
      L[j] = L[j].replace(/^(\s*)/, '$1*');
      i = j;
    }
    return L.join('\n');
  }
  function rfSpeakerText(parts, o) {
    const nameOf = w => o ? (w === 'user' ? o.user : o.char) : '';
    const own = String((o && o.char) || '').trim();
    const named = parts.some(p => p.owner === 'character' && p.t.split('\n').some(L => { const n = rfLeadName(L).trim(); return !!n && n !== own; }));
    const label = !!(o && o.user && o.char) && !named;
    let style = null; try { style = rfNameStyle(parts); } catch (e) { style = null; }
    return parts.map(p => { const nm = nameOf(p.owner), t = rfLabel(p.t, nm, style); return label && nm ? '■ ' + nm + '\n' + t : t; }).join('\n\n').trim();
  }
  /** 지금 방 이름을 바로(기다리지 않고): 읽어 둔 것 → 이 방의 페이지 데이터 → 「캐릭터 x 유저」 꼴 방제. 사이트 안에서 방을 옮긴 직후 첫 발췌에 이름이 비던 것 */
  function rfMetaNow() {
    const id = rfChatId();
    if (rfMeta.o && rfMeta.id === id) return rfMeta.o;
    try { rofanMeta(); } catch (e) { }
    const p = rfProps(document), inData = String(p.chatId || (p.oriChatData && p.oriChatData.chat_id) || (p.chatData && p.chatData.chat_id) || '');
    if (id && inData === id) { const o = rfNamesOf(p); if (o.char || o.user) return o; }
    const parts = String(document.title || '').replace(/ *[|] *로판 *AI *$/i, '').trim().split(/ +x +/i);
    return parts.length === 2 && parts[0].trim() && parts[1].trim() ? { title: '', char: parts[0].trim(), user: parts[1].trim() } : null;
  }
  /** 이미지 탭 글(로판): 턴마다 유저 · 캐릭터 조각으로 잘라 대사 줄에 이름 + 이름 없는 방은 조각마다 이름표 줄. 이름을 모르면 붙이지 않는다 */
  function rofanImgText(range) {
    const o = rfMetaNow();
    const pieces = [];
    for (const t of rfTurns()) {
      for (const p of rfParts(t)) {
        let r = null;
        try { if (!range.intersectsNode(p.el)) continue; r = document.createRange(); r.selectNodeContents(p.el);
          if (range.compareBoundaryPoints(Range.START_TO_START, r) > 0) r.setStart(range.startContainer, range.startOffset);
          if (range.compareBoundaryPoints(Range.END_TO_END, r) < 0) r.setEnd(range.endContainer, range.endOffset);
        } catch (e) { r = null; }
        if (!r || r.collapsed) continue;
        /* 줄바꿈을 글자 그대로 두는 말풍선(white-space: pre-wrap)은 줄을 지킨다 — capture 와 같은 nlMap · fixNL */
        const div = document.createElement('div'), mp = nlMap(r);
        div.appendChild(r.cloneContents()); fixNL(div, mp);
        const txt = rfFragText(div);
        if (txt) pieces.push({ owner: p.owner, t: rfStarBalance(txt) });
      }
    }
    return rfSpeakerText(pieces, o);
  }
  /** 텍스트 탭(로판): 메시지(유저 · 캐릭터 조각)마다 덩어리 */
  function rofanHtml(range, title) {
    if (!isRofan || !range) return '';
    const own = new Map(), nodes = [];
    for (const t of rfTurns()) for (const p of rfParts(t)) { own.set(p.el, p.owner); nodes.push(p.el); }
    return nodes.length ? blocksHtml(range, title, nodes, n => own.get(n) || 'character', []) : '';
  }

  /* ---------- 티팟(teapotchat.com) — 1.13.55 ----------
     티팟 뷰어앱과 같은 길(PC 진단 2026-12-18 실측):
     · 응답 = 사이트가 캡처용으로 단 [data-capture-speaker="user|llm"] 칸(한 턴 = 내 글 칸 + 응답 칸, 문서 순서 = 화면 순서)
     · 지문 = span[data-capture-role="italic"](<em> 이 아니다) · 대사 = span[data-capture-role="dialog"] · 캐릭터 대사 앞 이름은 글에 **이름 |**
     · 방제 = 방 정보 chat_name, 채팅 제목 = oc_name, 내 이름 = 방 상태 user_profile.user_name — 사이트가 쓰는 api.teapotchat.com 요청에
       파이어베이스 로그인 토큰(이 사이트 IndexedDB, 읽기만)을 붙여 받는다. 못 받으면 방 머리 제목(h1)
     · 대화 전체 = 사이트처럼 메시지를 500개씩 위로(+ 시작 메시지)
     · 삭제 = 티팟 서버는 「이 메시지부터 끝까지」(delete-from) 만 지운다 → 고른 범위가 대화 끝까지일 때만 */
  const TP_API = 'https://api.teapotchat.com';
  function tpChatId() { const m = /^\/chat\/([^/?#]+)/.exec(location.pathname || ''); if (!m || m[1] === 'new') return ''; try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
  const tpP = id => '/v1/chat/chats/' + encodeURIComponent(id);
  /* 파이어베이스 로그인 기록 — 읽기만: DB 가 없으면 열지 않고(열면 만들어진다) 연결은 늘 닫는다 · 파이어베이스가 DB 를 바꾸려 하면 비켜 준다 */
  function tpRecord() {
    return new Promise(async res => {
      let done = false, db = null; const fin = v => { if (!done) { done = true; try { db && db.close(); } catch (e) { } res(v); } };
      try {
        if (indexedDB.databases) { const l = await indexedDB.databases(); if (!l.some(d => d.name === 'firebaseLocalStorageDb')) return fin(null); }
        const rq = indexedDB.open('firebaseLocalStorageDb');
        rq.onupgradeneeded = () => { try { rq.transaction.abort(); } catch (e) { } fin(null); };
        rq.onerror = () => fin(null); rq.onblocked = () => fin(null);
        rq.onsuccess = () => {
          db = rq.result; db.onversionchange = () => { try { db.close(); } catch (e) { } };
          if (done) { try { db.close(); } catch (e) { } return; }
          try {
            const g = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAll();
            g.onsuccess = () => fin((g.result || []).find(x => x && /^firebase:authUser:/.test(String(x.fbase_key || ''))) || null);
            g.onerror = () => fin(null);
          } catch (e) { fin(null); }
        };
        setTimeout(() => fin(null), 4000);
      } catch (e) { fin(null); }
    });
  }
  let tpTok = null;
  async function tpToken() {
    if (tpTok && tpTok.exp > Date.now() + 60000) return tpTok.v;
    const rec = await tpRecord();
    if (!rec || !rec.value) { const e = new Error('티팟 로그인 정보를 찾지 못했어요'); e.status = 401; throw e; }
    const st = rec.value.stsTokenManager || {};
    let v = st.accessToken, exp = st.expirationTime || 0;
    if (!v || exp < Date.now() + 60000) {   /* 사이트가 곧 새로 받겠지만, 기다리지 않고 같은 방법으로 */
      const key = (String(rec.fbase_key).match(/^firebase:authUser:([^:]+):/) || [])[1] || '';
      const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(st.refreshToken || '') });
      const j = await r.json().catch(() => ({}));
      if (!j.id_token) { const e = new Error('티팟 로그인 토큰을 새로 받지 못했어요'); e.status = 401; throw e; }
      v = j.id_token; exp = Date.now() + (+j.expires_in || 3600) * 1000;
    }
    tpTok = { v, exp }; return v;
  }
  async function tpApi(method, path, query) {
    let url = TP_API + path;
    if (query) { const q = new URLSearchParams(); for (const [k, x] of Object.entries(query)) if (x != null && x !== '') q.append(k, String(x)); const s = q.toString(); if (s) url += '?' + s; }
    const h = { 'X-Request-Id': (crypto.randomUUID && crypto.randomUUID()) || String(Math.random()).slice(2), Authorization: 'Bearer ' + await tpToken() };
    const r = await fetch(url, { method, headers: h, credentials: 'omit' });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
    if (!r.ok) { if (r.status === 401) tpTok = null; const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return j;
  }
  /* 응답 칸: 사이트의 캡처 표식 그대로 — 바깥 칸만 */
  function tpNodes() {
    try { return Array.from(document.querySelectorAll('[data-capture-speaker]')).filter(n => !(n.parentElement && n.parentElement.closest('[data-capture-speaker]'))); } catch (e) { return []; }
  }
  const tpOwner = n => n && n.getAttribute && n.getAttribute('data-capture-speaker') === 'user' ? 'user' : 'character';
  const TP_STRIP = ['.select-none', '[data-capture-ignore]'];   /* 내 글의 「/명령」 딱지 · 사이트가 캡처에서 빼는 것 */
  const tpHead = () => { try { const h = document.querySelector('header h1[title]'); return cl((h && (h.getAttribute('title') || h.textContent)) || ''); } catch (e) { return ''; } };
  /* 방제 · 채팅 제목 · 내 이름 · 시작 메시지 — 방마다 한 번(못 받았으면 다음에 다시) */
  const tpInfo = { id: '', o: null, p: null };
  function tpMeta() {
    const id = tpChatId();
    if (!id) return Promise.resolve({ title: tpHead(), user: '', chat: '', start: '', err: 0 });
    if (tpInfo.id === id && tpInfo.o) return Promise.resolve(tpInfo.o);
    if (tpInfo.id === id && tpInfo.p) return tpInfo.p;
    tpInfo.id = id; tpInfo.o = null;
    const P = tpP(id);
    tpInfo.p = (async () => {
      const o = { title: '', user: '', chat: '', start: '', err: 0 };
      const bad = e => { o.err = o.err || (e && e.status) || -1; return null; };
      const [c, s] = await Promise.all([tpApi('GET', P).catch(bad), tpApi('GET', P + '/states').catch(bad)]);
      if (c) { o.title = cl(c.chat_name); o.chat = cl(c.oc_name || (c.start_setting && c.start_setting.setting_name)); o.start = String((c.start_setting && c.start_setting.start_message) || ''); }
      const up = s && s.states && s.states.user && s.states.user.user_profile;
      if (up && up.user_name) o.user = String(up.user_name).trim();
      if (!o.title) o.title = tpHead();
      if (tpInfo.id === id) { if (!o.err) tpInfo.o = o; tpInfo.p = null; }
      return o;
    })();
    return tpInfo.p;
  }
  /* 이미지 탭 글: 칸마다 끊고(칸끼리 빈 줄) 내 글의 대사 줄에 내 이름 — 지문(*…*) · 괄호 · OOC 는 그대로. 캐릭터 대사는 글에 이름이 있다 */
  function tpPickedUser(rs) { return tpNodes().some(n => tpOwner(n) === 'user' && rs.some(r => { try { return r.intersectsNode(n); } catch (e) { return false; } })); }
  function tpImgText(rs) {
    const who = String(meta.user || '').trim(), out = [];
    for (const n of tpNodes()) for (const r of rs) {
      const part = partIn(r, n); if (!part) continue;
      const d = document.createElement('div'), mp = nlMap(part); d.appendChild(part.cloneContents()); fixNL(d, mp);
      let s = rfStarBalance(tidyText(fragText(d)));
      if (!s) continue;
      if (tpOwner(n) === 'user' && who) s = s.split('\n').map(L => crackLabelMe(L, who)).join('\n');
      out.push(s);
    }
    return out.join('\n\n').trim();
  }
  /** 텍스트 탭: 칸(내 글 · 응답)마다 덩어리 */
  function tpHtml(range, title) {
    if (!isTeapot || !range) return '';
    const nodes = tpNodes();
    return nodes.length ? blocksHtml(range, title, nodes, tpOwner, TP_STRIP) : '';
  }
  /* 방의 메시지 전부(사이트와 같은 방식: 500개씩 위로) — 오래된 차례 */
  async function tpMessages(tell) {
    const cid = tpChatId(); if (!cid) throw new Error('방 주소가 아니에요');
    const pages = []; let before = null, n = 0;
    for (let i = 0; i < 400; i++) {
      const j = await tpApi('GET', tpP(cid) + '/messages', { limit: 500, before_index: before });
      const l = (j && j.messages) || []; pages.unshift(l); n += l.length; if (tell) tell(n);
      if (!j || j.next_before_index == null || !l.length) break;
      before = j.next_before_index;
    }
    return pages.flat().filter(m => m && !m.is_deleted).sort((a, b) => (a.index || 0) - (b.index || 0));
  }
  /* 대화 전체(시작 메시지 + 모든 턴의 내 글 · 고른 응답) */
  async function tpAll(tell) {
    if (!tpChatId()) return null;
    metaRoom();
    const ms = await tpMessages(tell);
    const o = await tpMeta().catch(() => ({}));
    const user = (meta.typed.user && meta.user) || o.user || meta.user || '';
    const fill = s => user ? s.replace(/\{\{\s*user\s*\}\}/gi, user) : s;
    const md = s => esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    const T = [], H = [], imgs = [];
    const add = (raw, owner, key) => {
      let s = fill(String(raw == null ? '' : raw));
      if (owner === 'user') s = s.replace(/⟦cmd:[^⟧]*⟧[\s\S]*?⟦\/cmd⟧/g, '');   /* 「/명령」(사이트는 딱지로만 보인다) */
      const loc = [];
      s = s.replace(/\{\{\s*img::\s*(https?:\/\/[^}\s]+)\s*\}\}|!\[[^\]]*\]\(\s*(https?:\/\/[^)\s]+)[^)]*\)/g, (m, a, b) => { loc.push(a || b); return '\n\u0001' + (loc.length - 1) + '\u0001\n'; });
      s = s.replace(/\{\{\s*img::[^}]*\}\}/g, '').replace(/^[^\S\n]*`{3,}[^\n]*$/gm, '');
      let acc = '';
      s.split(/\u0001(\d+)\u0001/).forEach((part, j) => { if (j % 2) { if (imgs.length < 30) imgs.push({ src: loc[+part], prev: (T.join('\n\n') + '\n\n' + acc).replace(/\s+/g, ' ').trim().slice(-160) }); } else acc += part; });
      s = rfStarBalance(acc.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
      if (!s) return;
      T.push(owner === 'user' && user ? s.split('\n').map(L => crackLabelMe(L, user)).join('\n') : s);
      H.push('<div class="rofan-block" data-block-id="all-' + key + '-' + owner + '" data-owner="' + owner + '" data-kind="html">' + s.split('\n').filter(l => l.trim()).map(l => '<p>' + md(l) + '</p>').join('') + '</div>');
    };
    if (o.start) add(o.start, 'character', 's');
    ms.forEach((m, i) => {
      add(m.user_chat, 'user', i);
      const r = m.selected_response && m.selected_response.response;
      add(Array.isArray(r) ? r.join('\n') : r, 'character', i);
    });
    if (!T.length) throw new Error('기록에 글이 없어요');
    const title = meta.title || o.title || tpHead() || docTitle() || document.title;
    const clip = { text: T.join('\n\n'), html: '<main data-rofan-export="chat-all"><h1>' + esc(title) + '</h1>' + H.join('') + '</main>', title, url: location.href, whole: 'api' };
    if (imgs.length) clip.imgs = imgs;
    return clip;
  }
  /* 선택 범위 삭제(도구가 부른다): 고른 턴 ids(화면 차례)가 대화 끝까지인지 보고, 맞으면 첫 턴부터 끝까지 지운다(사이트 「삭제」 와 같은 요청) */
  async function tpDelCheck(ids) {
    const cid = tpChatId(); if (!cid) return { why: '방 화면이 아니에요' };
    const gen = await tpApi('GET', tpP(cid) + '/generation').catch(() => null);
    if (gen && /pending|stream|running|detached|generat/i.test(String(gen.status || gen.state || ''))) return { why: '답변을 만드는 중이에요 — 다 나온 뒤에 지워 주세요' };
    const ms = await tpMessages();
    const k = ms.findIndex(m => m.id === ids[0]), e = ms.findIndex(m => m.id === ids[ids.length - 1]);
    if (k < 0 || e < 0) return { why: '고른 응답을 티팟 기록에서 찾지 못했어요(이미 지워졌을 수 있어요) — 페이지를 새로 고쳐 주세요' };
    if (e !== ms.length - 1) return { why: '티팟은 고른 응답부터 대화 끝까지만 지울 수 있어요 — 마지막 응답까지 골라 주세요 (뒤에 ' + (ms.length - 1 - e) + '개 응답이 더 있어요)' };
    return { ok: true, n: ms.length - k };
  }
  async function tpDelFrom(id) {
    const cid = tpChatId(); if (!cid) throw new Error('방 화면이 아니에요');
    await tpApi('POST', tpP(cid) + '/messages/' + encodeURIComponent(id) + '/delete-from');
    return true;
  }
  /* 방 열쇠: 경로 + 방을 가리키는 주소 값(id · chat · room …) + #/ 경로 — 방마다 이름이 다르니 방마다 기억한다 */
  function roomKey() {
    try {
      const u = new URL(location.href);
      const keep = Array.from(u.searchParams.keys()).filter(k => /(^|[_-])(id|chat|room|conv|conversation|thread|session|c)$/i.test(k) || /id$/i.test(k)).sort().map(k => k + '=' + u.searchParams.get(k));
      const h = /^#\/./.test(u.hash) ? u.hash.split('?')[0] : '';
      return u.pathname + (keep.length ? '?' + keep.join('&') : '') + h;
    } catch (e) { return location.pathname; }
  }
  function cookie(n) { const m = String(document.cookie || '').match(new RegExp('(?:^|;\\s*)' + n + '=([^;]*)')); if (!m) return ''; try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
  function crackRoute() {
    const p = String(location.pathname || ''); let m;
    if ((m = p.match(/^\/stories\/([^/]+)\/episodes\/([^/?#]+)/))) return { id: m[2], chat: '/v3/chats/' + m[2] };
    if ((m = p.match(/^\/characters\/([^/]+)\/chats\/([^/?#]+)/))) return { id: m[2], chat: '/character-chats/' + m[2] };
    /* 방 id 없이 캐릭터의 채팅(사이트가 이어지는 방을 연다) — 사이트처럼 캐릭터로 방 정보를 받는다 */
    if ((m = p.match(/^\/characters\/([^/]+)\/chats\/?$/))) return { id: 'c:' + m[1], chat: '/character-chats/characters/' + m[1] };
    if ((m = p.match(/^\/u\/([^/]+)\/c\/([^/?#]+)/))) return { id: m[2], chat: '/v3/chats/' + m[2] };
    return null;
  }
  /* 방 정보에서 이 방의 대화 프로필 이름(유저) — 사이트가 쓰는 chatProfile.name. 감싼 꼴 · 목록이어도 찾는다 */
  function crackUser(o) {
    const seen = new Set(), q = [[o, 0]];
    while (q.length) {
      const [x, d] = q.shift();
      if (!x || typeof x !== 'object' || seen.has(x) || d > 4) continue; seen.add(x);
      for (const k of ['chatProfile', 'userChatProfile', 'persona', 'userPersona']) { const p = x[k], n = p && (p.name || p.nickname); if (typeof n === 'string' && n.trim()) return n.trim(); }
      (Array.isArray(x) ? x : Object.values(x)).forEach(v => { if (v && typeof v === 'object') q.push([v, d + 1]); });
    }
    return '';
  }
  const crackInfo = {};
  async function crackChat(r) {
    if (crackInfo[r.id]) return crackInfo[r.id];
    let o = await crackGet(r.chat);
    /* 목록으로 오면 첫 방, 방이 한 겹 더 싸여 오면 그 방 */
    if (Array.isArray(o)) o = o[0] || {};
    else if (o && typeof o === 'object' && o.chat && typeof o.chat === 'object' && !o.chatProfile) o = Object.assign({}, o, o.chat);
    return (crackInfo[r.id] = o || {});
  }
  /* 문서 제목에서 끝의 사이트 이름만 뗀다 — 이름을 아는 사이트이거나 이미 뗐으면 더 자르지 않는다 (「겨울 - 3화」 가 「겨울」 로 잘리던 것) */
  function docTitle() {
    const raw = String(document.title || '').trim();
    const cut = raw.replace(/\s*[|·\-–—]\s*(\uD06C\uB799|crack|wrtn|\uB93C\uD2BC|\uB85C\uD310 *AI|rofan(\.?ai)?|teapot( ?chat)?|\uD2F0\uD31F(\uCC57)?)\s*$/i, '');
    const t = (cut !== raw || isCrack || isRofan || isTeapot ? cut : raw.replace(/\s*[|·\-–—]\s*[^|·\-–—]{1,20}$/, '')).trim();
    return /^(\uD06C\uB799|crack|\uB85C\uD310 *AI|teapot( ?chat)?|\uD2F0\uD31F(\uCC57)?)$/i.test(t) ? '' : t;
  }
  /* 방을 옮기면(페이지를 새로 읽지 않는 이동) 앞 방의 방제 · 이름 · 직접 고친 값을 버린다 */
  let metaKey = '';
  function metaRoom() {
    const k = roomKey(); if (metaKey === k) return;
    if (metaKey) { meta.title = ''; meta.user = ''; meta.char = ''; meta.userNote = ''; meta.userGuess = false; meta.typed = {}; }
    metaKey = k;
  }
  async function pageMeta() {
    const out = { title: docTitle(), user: '', char: null, userFrom: '' };
    let room = null, last = '';
    try { const r = await chrome.runtime.sendMessage({ type: 'txmeta-get', host: location.hostname, room: roomKey() }); last = (r && r.user) || ''; room = r && r.room; } catch (e) { }
    if (isCrack) {
      const r = crackRoute();
      if (r) {
        try {
          const o = await crackChat(r);
          const t = String(o.title || (o.story && o.story.name) || (o.character && o.character.name) || o.name || '').trim();
          const u = crackUser(o);
          if (!out.title && t) out.title = t;
          if (u) { out.user = u; out.userFrom = 'page'; }
          else out.userNote = '이 방에 고른 대화 프로필이 없어 유저 이름을 못 읽었어요 — 적어 주면 이 방에 기억해요';
          /* 1:1 캐릭터 채팅이면 그 캐릭터 (스토리챗은 비움) */
          out.char = /character-chats/.test(r.chat) ? String((o.character && o.character.name) || '').trim() : '';
        } catch (e) {
          /* 방 정보를 못 받아도 문서 제목으로 — 유저 이름은 왜 비었는지 알려 준다 */
          out.userNote = e && (e.status === 401 || e.status === 403) ? '크랙 로그인이 풀려 유저 이름을 못 읽었어요 — 페이지를 새로 고친 뒤 다시 긁어 주세요' : '크랙 방 정보를 못 받아 유저 이름을 못 읽었어요' + (e && e.status ? ' (HTTP ' + e.status + ')' : '') + ' — 적어 주면 이 방에 기억해요';
        }
      } else out.userNote = '이 화면 주소에서는 크랙 방 정보를 못 찾았어요 — 유저 이름을 적어 주면 이 방에 기억해요';
    } else if (isRofan) {
      try {
        const o = await rofanMeta();
        if (o.title) out.title = o.title;
        if (o.user) { out.user = o.user; out.userFrom = 'page'; }
        out.char = o.char || '';           /* 로판은 1:1 — 그 방의 캐릭터 */
      } catch (e) { }
    } else if (isTeapot) {
      try {
        const o = await tpMeta();
        if (o.title) out.title = o.title;
        if (o.user) { out.user = o.user; out.userFrom = 'page'; }
        else out.userNote = o.err === 401 || o.err === 403 ? '티팟 로그인이 풀려 내 이름을 못 읽었어요 — 페이지를 새로 고친 뒤 다시 긁어 주세요' : o.err ? '티팟 방 정보를 못 받아 내 이름을 못 읽었어요' + (o.err > 0 ? ' (HTTP ' + o.err + ')' : '') + ' — 적어 주면 이 방에 기억해요' : '이 방에 고른 페르소나 이름이 없어요 — 적어 주면 이 방에 기억해요';
      } catch (e) { }
    } else if (rule) {
      const m = ruleMeta(rule);
      if (m.title) out.title = m.title;
      if (m.user) { out.user = m.user; out.userFrom = 'page'; }
      out.char = m.char;
    }
    /* 이 방에서 직접 고쳐 쓴 값이 가장 앞선다 */
    if (room) {
      if (room.title) out.title = room.title;
      if (room.char != null) out.char = room.char;
      /* 유저 이름: 이 방에서 고쳐 쓴 이름 > 화면 · 방 정보 > 이 방에서 지난번에 쓴 이름 */
      if (room.user && (room.userTyped || !out.user)) { out.user = room.user; out.userFrom = 'room'; }
    }
    /* 아무것도 없으면 이 사이트의 다른 방에서 쓴 이름 — 방마다 다를 수 있으니 ‘확인해 주세요’ 표시 */
    if (!out.user && last) { out.user = last; out.userFrom = 'guess'; }
    return out;
  }
  /* wrtn 채팅: 고른 범위에 걸친 메시지마다 한 덩어리(유저 / 캐릭터) — 메시지끼리 붙지 않고, 처음 · 끝 메시지는 고른 곳까지만.
     텍스트 발췌기가 덩어리마다 화자를 나눈다 */
  /* wrtn 채팅의 메시지 묶음 — PC 크롬 실측: data-message-group-id 는 있고 data-search-message-id 는 없을 때가 있다(0개). 둘 다 보고 바깥 것만 */
  const CRACK_SEL = '[data-message-group-id],[data-search-message-id]';
  const crackIdOf = n => (n && n.getAttribute && (n.getAttribute('data-message-group-id') || n.getAttribute('data-search-message-id'))) || '';
  function crackNodes() {
    try {
      crackRolesSoon();
      return Array.from(document.querySelectorAll(CRACK_SEL)).filter(n => { const id = crackIdOf(n); return id && !/^(temp|error-message)/.test(id) && !(n.parentElement && n.parentElement.closest(CRACK_SEL)); });
    } catch (e) { return []; }
  }
  /* 유저 · 캐릭터: 방 기록(최신 100개, 방마다 한 번)의 role 이 먼저, 없으면 모양으로 —
     말풍선 배치의 유저 칸(flex-col + items-end), 줄 배치의 유저 칸(border-y + flex-row). 줄 배치는 모든 칸이 items-end 라 그것만으로는 못 가른다 */
  const crackRoles = new Map(); let crackRolesFor = '';
  function crackRolesSoon() {
    const r = crackRoute(); if (!r || /^c:/.test(r.id) || crackRolesFor === r.id) return;
    crackRolesFor = r.id;
    crackGet(r.chat + '/messages?limit=100').then(page => crackRolesAdd((page && (page.messages || page.list || page.items)) || [])).catch(() => { });
  }
  const crackMeKeys = new Set();
  const meKey = s => String(s || '').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 28);
  function crackRolesAdd(list) {
    (list || []).forEach(m => {
      const k = m && (m._id || m.id); if (k && m.role) crackRoles.set(k, m.role);
      if (m && m.role === 'user') { const t = meKey(typeof m.content === 'string' ? m.content : ''); if (t.length >= 4) crackMeKeys.add(t); }
    });
  }
  /* 묶음 id 로 역할을 못 찾으면: 그 상자 글의 머리가 기록 속 유저 메시지 머리와 같은가 */
  function crackMeHit(n) {
    if (!crackMeKeys.size) return false;
    let t = '';
    try { const c = n.cloneNode(true); c.querySelectorAll('button,[role=button],[data-search-ignore],svg,script,style,[aria-hidden="true"]').forEach(x => x.remove()); t = meKey(c.textContent); } catch (e) { t = ''; }
    if (t.length < 4) return false;
    for (const k of crackMeKeys) if (t.startsWith(k) || k.startsWith(t)) return true;
    return false;
  }
  function crackOwner(n) {
    const role = crackRoles.get(crackIdOf(n));
    if (role) return role === 'user' ? 'user' : 'character';
    if (crackMeHit(n)) return 'user';
    try {
      if (n.matches('.flex-col.items-end') || n.querySelector('.flex-col.items-end.mb-5')) return 'user';
      if (n.querySelector('.flex-row.border-y')) return 'user';
    } catch (e) { }
    return 'character';
  }

  function crackHtml(range, title) {
    if (!isCrack || !range) return '';
    const nodes = visSort(crackNodes());
    if (!nodes.length) return '';
    return blocksHtml(range, title, nodes, crackOwner, []);
  }
  /* 이 화면의 응답(메시지) 상자들 — 화면에 보이는 차례(위 → 아래).
     목록을 뒤집어 그리는 사이트(문서에는 최신 응답이 먼저 · 화면은 column-reverse)도 있어, 문서 순서를 그대로 쓰면 턴이 거꾸로 나온다 */
  function msgNodes() {
    let ns = [];
    if (isCrack) ns = crackNodes();
    else if (isRofan) { for (const t of rfTurns()) for (const p of rfParts(t)) ns.push(p.el); }   /* 로판: 유저 응답 · 캐릭터 응답(규칙이 들어 있다) */
    else if (isTeapot) ns = tpNodes();   /* 티팟: 사이트의 말한 이 칸 */
    else if (rule && rule.messages && rule.messages.sel) ns = ruleMsgs(rule);
    return visSort(ns);
  }
  function visSort(ns) {
    if (!ns || ns.length < 2) return ns || [];
    let last = -Infinity, any = 0;
    const a = ns.map((n, i) => { let y = null; try { const r = n.getBoundingClientRect(); if (r.width || r.height) { y = r.top; any++; } } catch (e) { y = null; } return { n, i, y }; });
    if (any < 2) return ns;
    a.forEach(x => { if (x.y == null) x.y = last; else last = x.y; });   /* 크기가 없는(숨은) 상자는 문서에서 앞 상자 바로 뒤로 */
    return a.sort((p, q) => (p.y - q.y) || (p.i - q.i)).map(x => x.n);
  }
  /* 화면에서 위인 m1 이 문서에서는 m2 보다 뒤인가 (뒤집어 그린 목록) */
  function flipped(m1, m2) { try { return !!(m1.compareDocumentPosition(m2) & Node.DOCUMENT_POSITION_PRECEDING); } catch (e) { return false; } }
  function msgOf(n, ms) { if (!n) return null; ms = ms || msgNodes(); for (const m of ms) if (m === n || m.contains(n)) return m; return null; }
  /* 시작 · 끝 두 점 → 담을 조각들(화면 차례). 보통은 한 범위(문서 순서로 앞뒤를 맞춘다).
     뒤집어 그린 목록에서 여러 응답에 걸치면 응답마다 한 조각 — 한 범위로는 ‘위 응답의 뒷부분 ~ 아래 응답의 앞부분’ 을 담지 못한다 */
  function spans(a, b) {
    if (!a || !b || !a.node || !b.node) return null;
    try {
      const ms = msgNodes();
      const ma = ms.length ? msgOf(a.node, ms) : null, mb = ma ? msgOf(b.node, ms) : null;
      if (ma && mb && ma !== mb) {
        let ia = ms.indexOf(ma), ib = ms.indexOf(mb);
        if (ia > ib) { const x = a; a = b; b = x; const y = ia; ia = ib; ib = y; }
        if (flipped(ms[ia], ms[ib])) {
          const out = [];
          for (let k = ia; k <= ib; k++) {
            const r = document.createRange(); r.selectNodeContents(ms[k]);
            if (k === ia) r.setStart(a.node, a.offset);
            if (k === ib) r.setEnd(b.node, b.offset);
            if (!r.collapsed) out.push(r);
          }
          if (out.length) return out;
        }
      }
      const t = document.createRange(); t.setStart(a.node, a.offset); t.collapse(true);
      if (t.comparePoint(b.node, b.offset) < 0) { const x = a; a = b; b = x; }
      const r = document.createRange(); r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset);
      return [r];
    } catch (e) { return null; }
  }
  /* 시작 자리를 응답 id · 응답 안 글자 수로도 적어 둔다 — 사이트가 응답 상자를 새로 그려도(맨 아래로 이동 · 새 응답) 같은 자리를 다시 찾게 */
  const msgId = m => (m && m.getAttribute && (m.getAttribute('data-message-group-id') || m.getAttribute('data-search-message-id') || m.getAttribute('data-message-id') || m.getAttribute('data-id') || m.id)) || '';
  function posKey(pos) {
    try {
      const m = msgOf(pos.node); if (!m) return null;
      const r = document.createRange(); r.selectNodeContents(m); r.setEnd(pos.node, pos.offset);
      return { id: msgId(m), n: r.toString().length, whole: pos.node === m && pos.offset === 0, head: (m.textContent || '').replace(/\s+/g, ' ').slice(0, 80) };
    } catch (e) { return null; }
  }
  function posFind(k, ms) {
    if (!k) return null;
    ms = ms || msgNodes();
    let m = k.id ? ms.find(x => msgId(x) === k.id) : null;
    if (!m && k.head) m = ms.find(x => (x.textContent || '').replace(/\s+/g, ' ').slice(0, 80) === k.head);
    if (!m) return null;
    if (k.whole) return { node: m, offset: 0 };
    const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT); let left = k.n;
    for (let t = w.nextNode(); t; t = w.nextNode()) { const L = t.nodeValue.length; if (left <= L) return { node: t, offset: left }; left -= L; }
    return { node: m, offset: m.childNodes.length };
  }
  /* 상자 안 글자가 차지한 자리 (넓은 줄 상자여도 말풍선 · 글 폭만) */
  /* 응답 상자 안 글자가 차지한 자리 — 보이는 글자 · 본문 사진만 모은다.
     상자 전체(Range 한 번)로 재면 화면 읽기용 숨은 글(1px · 저 위 구석에 붙은 것) · 메뉴 · 단추 줄까지 들어가,
     자리가 화면 위쪽이나 가장자리까지 늘어나 알약이 응답 옆이 아닌 곳에 떴다 */
  const SKIP_TXT = '[data-search-ignore],[aria-hidden="true"],[hidden],button,[role=button],[role=menu],[role=tooltip],script,style,noscript,template,svg,mm-mongmongup';
  function textRect(e) {
    let box0 = null;
    try { box0 = e.getBoundingClientRect(); } catch (x) { return null; }
    /* 화면 밖 상자는 대충 재도 된다 (알약을 그리지 않는다) */
    if (!box0 || box0.bottom < -innerHeight || box0.top > innerHeight * 2) return box0;
    let L = Infinity, T = Infinity, R = -Infinity, B = -Infinity, n = 0;
    const add = q => { if (q.width < 2 || q.height < 2) return; L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom); n++; };
    try {
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: t => (!t.nodeValue.trim() || !t.parentElement || t.parentElement.closest(SKIP_TXT)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      const r = document.createRange();
      for (let t = w.nextNode(); t && n < 3000; t = w.nextNode()) {
        const p = t.parentElement, q0 = p.getBoundingClientRect();
        if (q0.width < 3 && q0.height < 3) continue;   /* 1px 로 숨긴 글(화면 읽기용) */
        r.selectNodeContents(t); for (const q of r.getClientRects()) add(q);
      }
      e.querySelectorAll('img,video,canvas').forEach(im => { if (!im.closest(SKIP_TXT.replace(',svg', ''))) { const q = im.getBoundingClientRect(); if (q.width >= 40 && q.height >= 40) add(q); } });
    } catch (x) { n = 0; }
    if (n) return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T, x: L, y: T };
    return box0;
  }
  /* 알려 준 규칙이 있는 사이트: 같은 방식으로 메시지마다 (이름표 자리는 빼고) */
  function ruleHtml(range, title) {
    if (!rule || !rule.messages || !range) return '';
    const nodes = visSort(ruleMsgs(rule));
    if (!nodes.length) return '';
    const strip = [rule.char, rule.user].filter(s => s && s.in && s.sel).map(s => s.sel);
    return blocksHtml(range, title, nodes, n => isUserMsg(n, rule.messages.user) ? 'user' : 'character', strip);
  }
  function blocksHtml(ranges, title, nodes, ownerOf, strip) {
    const rs = (Array.isArray(ranges) ? ranges : [ranges]).filter(Boolean);
    const hit = n => rs.find(r => { try { return r.intersectsNode(n); } catch (e) { return false; } });
    const picked = nodes.filter(n => hit(n));
    if (!picked.length) return '';
    const out = [];
    picked.forEach((n, i) => {
      const range = hit(n);
      const r = document.createRange(); r.selectNodeContents(n);
      try {
        if (range.compareBoundaryPoints(Range.START_TO_START, r) > 0) r.setStart(range.startContainer, range.startOffset);
        if (range.compareBoundaryPoints(Range.END_TO_END, r) < 0) r.setEnd(range.endContainer, range.endOffset);
      } catch (e) { }
      const m = nlMap(r);
      const d = document.createElement('div'); d.appendChild(r.cloneContents());
      fixNL(d, m);
      d.querySelectorAll('script,style,noscript,template,svg,canvas,iframe,video,audio,input,textarea,select,button,[role=button],[data-search-ignore],img,mm-mongmongup').forEach(x => x.remove());
      (strip || []).forEach(s => { try { d.querySelectorAll(s).forEach(x => x.remove()); } catch (e) { } });
      d.querySelectorAll('span[data-capture-role="italic"]').forEach(s => { const em = document.createElement('em'); while (s.firstChild) em.appendChild(s.firstChild); s.replaceWith(em); });   /* 티팟 지문 */
      d.querySelectorAll('details').forEach(x => x.setAttribute('open', ''));
      d.querySelectorAll('[hidden],[aria-hidden]').forEach(x => { x.removeAttribute('hidden'); x.removeAttribute('aria-hidden'); });
      trimEdges(d);
      if (!d.textContent.replace(/\s+/g, '')) return;
      const owner = ownerOf(n);
      out.push('<div class="rofan-block" data-block-id="selected-' + i + '-' + owner + '" data-owner="' + owner + '" data-kind="html">' + d.innerHTML + '</div>');
    });
    if (!out.length) return '';
    return '<main data-rofan-export="selection-dom"><h1>' + esc(title || '') + '</h1>' + out.join('') + '</main>';
  }

  async function send(type, extra) {
    let clip = clipNow || capture();
    if (!clip) { hide(); return; }
    clip = await meReady(clip);
    if (/^(edit|open-site)$/.test(type)) clip = await withPics(clip);
    else if (clip.imgs) { clip = Object.assign({}, clip); delete clip.imgs; }   /* 텍스트 발췌는 사진을 쓰지 않는다 */
    try { await chrome.runtime.sendMessage(Object.assign({ type, clip }, extra || {})); } catch (e) { note('확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.', [], 3500); return; }
    if (box && !box.hidden && !box.querySelector('.msg') && clipNow !== clip) return;   /* 사진을 받는 사이 새로 긁어 라벨이 다시 떴다 — 그건 두고 */
    hide();
    const w = picsWarn(clip); if (w) note(esc(w), [btn('✕', hide, 'x')], 5000);
  }
  async function quick(noMissing) {
    let clip = clipNow || capture();
    if (!clip) { hide(); return; }
    clipNow = clip;
    clip = clipNow = await meReady(clip);
    clip = clipNow = await withPics(clip);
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
      (picsWarn(clip) ? '<br><small class="warn">' + esc(picsWarn(clip)) + '</small>' : '') +
      (r && r.dirPerm ? '<br><small class="warn">고른 폴더(' + esc(r.dirPerm) + ')에 쓸 권한이 끊겨 다운로드 폴더에 저장했습니다</small>' : '') + '</span></div>',
      (r && r.dirPerm ? [btn('폴더 다시 잇기', () => { try { chrome.runtime.sendMessage({ type: 'open-manage' }); } catch (e) { } hide(); })] : []).concat([btn('✕', hide, 'x')]), r && r.dirPerm ? 15000 : 8000);
    if (pinned) { themeNow = ''; breaksNow = null; return; }   /* 고른 범위는 그대로 — 알림이 닫히면 라벨로 돌아온다 */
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
    s.textContent = '::highlight(mm-pick){background-color:rgba(10,132,255,.24)}::highlight(mm-start){background-color:rgba(255,196,0,.55)}' +
      'html[data-mm-live] ::selection{background-color:transparent!important}html[data-mm-live]::selection{background-color:transparent!important}';
    (document.head || document.documentElement).appendChild(s);
  }
  function setHL(name, r) { try { if (window.CSS && CSS.highlights && window.Highlight) { hlStyle(); CSS.highlights.set(name, new Highlight(...(Array.isArray(r) ? r : [r]))); } } catch (e) { } }
  function clearHL() { try { if (window.CSS && CSS.highlights) { CSS.highlights.delete('mm-pick'); CSS.highlights.delete('mm-start'); } } catch (e) { } }
  function hint(html, buttons) {
    ui();
    if (!hintEl) { hintEl = document.createElement('div'); root.appendChild(hintEl); }
    hintEl.className = 'hint';
    hintEl.innerHTML = '<span>' + html + '</span>';
    (buttons || []).forEach(b => hintEl.appendChild(btn(b[0], b[1], b[2] || 'tb')));
    hintEl.appendChild(btn('그만두기', rangeEnd, 'x'));
    hintEl.lastChild.style.width = 'auto'; hintEl.lastChild.style.padding = '0 10px'; hintEl.lastChild.style.opacity = '.8';
    hintEl.hidden = false;
    { const q = hintEl.getBoundingClientRect(); lookApply(q.left + q.width / 2, q.top + q.height / 2); }
  }
  /* 범위 고르기 — mode 'msg': 응답 옆 알약(여기부터 → 여기까지) + 드래그 / 'free': 드래그(또는 눌러 그 문단)로 위치를 직접 */
  function rangeBegin(mode) {
    mode = mode === 'free' ? 'free' : 'msg';
    if (mode === 'msg' && !msgNodes().length) {
      if (!isCrack && !isTeapot && (!rule || !rule.messages)) { askLearn(); return; }
      note('이 화면에서 응답을 찾지 못했어요' + (isCrack || isTeapot ? '' : ' <small>— 사이트 모양이 바뀌었으면 다시 알려 주세요</small>'),
        (isCrack || isTeapot ? [] : [btn('다시 알려 주기', () => teachStart('msgs', () => rangeBegin('msg')), 'pri')]).concat([btn('직접 설정', () => rangeBegin('free')), btn('✕', hide, 'x')]), 9000);
      return;
    }
    const sel = getSelection(); if (sel) sel.removeAllRanges(); rangeNow = null;
    if (box) box.hidden = true; clipNow = null; clearHL(); shownSig = '';
    rng = { step: 1, start: null, startMsg: null, end: null, endMsg: null, endKey: null, endFirst: false, pills: mode === 'msg' };
    rangeHint();
    if (rng.pills) pillsOn(); else pillsOff();
  }
  function rangeHint(warn) {
    if (!rng) return;
    const other = rng.pills ? ['직접 설정', () => rangeMode('free')] : (msgNodes().length || (!isCrack && !(rule && rule.messages)) ? ['응답 단위', () => rangeMode('msg')] : null);
    const bs = [];
    if (rng.step === 2) bs.push([rng.endFirst ? '← 끝 다시' : '← 시작 다시', rangeReset]);
    if (other) bs.push(other);
    const tail = isCoarse() ? ' <i>· 스크롤해도 돼요 · 폰은 길게 눌러 고르기</i>' : ' <i>· 스크롤해도 돼요 · Esc 그만두기</i>';
    const w0 = warn ? '<span class="warn">' + warn + '</span><br>' : '';
    if (rng.pills) hint(w0 + (rng.step === 1 ? '<b>시작 · 끝</b> — 응답 옆 <b>여기부터</b>(시작)나 <b>여기까지</b>(끝)를 먼저 누르거나, 시작할 글을 드래그하세요'
      : rng.endFirst ? '<b>시작</b> — 끝을 골랐어요. 시작할 응답의 <b>여기부터</b>를 누르거나, 시작할 글을 드래그하세요'
      : '<b>끝</b> — 끝낼 응답의 <b>여기까지</b>를 누르거나, 끝낼 글을 드래그하세요') + tail, bs);
    else hint(w0 + (rng.step === 1 ? '<b>시작 위치</b> — 시작할 글을 드래그하세요 <i>(누르면 그 문단 처음부터)</i>' : '시작을 잡았어요. <b>끝 위치</b>까지 내려가 드래그하세요 <i>(누르면 그 문단 끝까지)</i>') + tail, bs);
  }
  /* 고르는 중에 방식만 바꾸기 (잡아 둔 시작은 그대로) */
  function rangeMode(mode) {
    if (!rng) return;
    if (mode === 'msg' && !msgNodes().length) { const keep = rng; rangeEnd(); if (!isCrack && !isTeapot && (!rule || !rule.messages)) askLearn(); else { rng = keep; rng.pills = false; rangeHint(); } return; }
    rng.pills = mode === 'msg'; rangeHint();
    if (rng.pills) pillsOn(); else pillsOff();
  }
  let rangeKindNext = '';
  function rangeEnd() { if (rng) rangeKindNext = rng.pills ? 'msg' : 'free'; rng = null; if (hintEl) hintEl.hidden = true; clearHL(); pillsOff(); }
  /* 대화 전체 — wrtn 채팅은 사이트가 쓰는 기록 요청으로 처음부터(안 되면 화면에 불러온 응답), 다른 사이트는 화면에 불러온 응답 전부 */
  async function rangeAll() {
    const keep = lastRect;
    if (isCrack && crackRoute()) {
      note('대화 전체를 받는 중…');
      try {
        const c = await crackAll(n => { const m = box && box.querySelector('.msg'); if (m) m.textContent = '대화 전체를 받는 중… ' + n + '개'; });
        if (c) { clearHL(); const s = getSelection(); if (s) s.removeAllRanges(); clipNow = c; rangeNow = null; shownSig = ''; pinned = true; pinSig = ''; show(keep || { left: innerWidth / 2, right: innerWidth / 2, top: 80, bottom: 120, width: 0 }, true, true); return; }
      } catch (e) { crackAllErr = e && e.status ? 'HTTP ' + e.status : String((e && e.message) || e); }
    }
    if (isTeapot && tpChatId()) {
      note('대화 전체를 받는 중…');
      try {
        const c = await tpAll(n => { const m = box && box.querySelector('.msg'); if (m) m.textContent = '대화 전체를 받는 중… ' + n + '개'; });
        if (c) { crackAllErr = ''; clearHL(); const s = getSelection(); if (s) s.removeAllRanges(); clipNow = c; rangeNow = null; shownSig = ''; pinned = true; pinSig = ''; show(keep || { left: innerWidth / 2, right: innerWidth / 2, top: 80, bottom: 120, width: 0 }, true, true); return; }
      } catch (e) { crackAllErr = e && e.status ? 'HTTP ' + e.status : String((e && e.message) || e); }
    }
    const ms = msgNodes();
    if (!ms.length) {
      if (!isCrack && !isTeapot && (!rule || !rule.messages)) { askLearn(); return; }
      note('이 화면에서 응답을 찾지 못했어요', [btn('✕', hide, 'x')], 4000); return;
    }
    const z = ms[ms.length - 1];
    rangeFinish({ node: ms[0], offset: 0 }, { node: z, offset: z.childNodes.length }, null);
    if (clipNow) { clipNow.whole = 'dom'; show(lastRect, true, true); }
  }
  let crackAllErr = '';
  async function crackGet(path) {
    const h = { 'wrtn-locale': 'ko-KR' }, a = cookie('access_token'), rf = cookie('refresh_token');
    if (a) h.Authorization = 'Bearer ' + a; if (rf) h.Refresh = rf;
    const res = await fetch('https://crack-api.wrtn.ai/character-chat' + path, { headers: h, credentials: 'include' });
    if (!res.ok) { const e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
    const b = await res.json(); return b && typeof b === 'object' && 'data' in b ? b.data : b;
  }
  /* wrtn 채팅: 방의 기록을 커서를 따라 끝까지 → 시간 차례 → 다시 생성한 판은 화면에 보이는 판(없으면 마지막) 하나만 */
  async function crackAll(tell) {
    const r = crackRoute(); if (!r) return null;
    let id = r.id;
    if (/^c:/.test(id)) { const o = await crackChat(r); id = String((o && (o._id || o.id || o.chatId)) || ''); if (!id) throw new Error('방을 못 찾았어요'); }
    const path = (/character-chats/.test(r.chat) ? '/character-chats/' : '/v3/chats/') + encodeURIComponent(id) + '/messages';
    const got = [], seen = new Set(); let cursor = '', limit = 100, low = false, partial = false;
    for (let g = 0; g < 500; g++) {
      let page;
      try { page = await crackGet(path + '?limit=' + limit + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')); }
      catch (e) { if (e.status === 400 && !low) { low = true; limit = 20; continue; } if (got.length) { partial = true; break; } throw e; }
      const list = (page && (page.messages || page.list || page.items)) || (Array.isArray(page) ? page : []);
      let add = 0;
      list.forEach(m => { const k = m && (m._id || m.id); if (k && !seen.has(k)) { seen.add(k); got.push(m); add++; } });
      if (tell) tell(got.length);
      const nx = page && page.nextCursor;
      if (!nx || !list.length) break;
      if (!add) { partial = true; break; }
      cursor = nx;
    }
    if (!got.length) throw new Error('기록이 비어 있어요');
    const tm = m => { const v = Date.parse((m && m.createdAt) || ''); return isFinite(v) ? v : NaN; };
    let ms = got.every(m => isFinite(tm(m))) ? got.map((m, i) => [m, i]).sort((x, y) => (tm(x[0]) - tm(y[0])) || (y[1] - x[1])).map(x => x[0]) : got.slice().reverse();
    const shown = new Set(crackNodes().map(crackIdOf));
    const out = []; let grp = [];
    const flush = () => { if (grp.length) out.push(grp.find(m => shown.has(m._id || m.id)) || grp[grp.length - 1]); grp = []; };
    ms.forEach(m => { const ai = m && m.role !== 'user' && m.parentTurnId; if (ai && grp.length && grp[0].parentTurnId === m.parentTurnId) { grp.push(m); return; } flush(); if (ai) grp = [m]; else out.push(m); });
    flush();
    ms = out;
    metaRoom();
    const pm = await pageMeta().catch(() => ({}));
    const user = (meta.typed.user && meta.user) || pm.user || meta.user || '', char = (meta.typed.char && meta.char) || pm.char || meta.char || '';
    const fill = t => { if (user) t = t.replace(/\{{1,2}\s*user\s*\}{1,2}/gi, user); if (char) t = t.replace(/\{{1,2}\s*char\s*\}{1,2}/gi, char); return t; };
    const md = s => esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    const T = [], H = [], imgs = [];
    ms.forEach((m, i) => {
      let t = fill(String((m && (m.content != null ? m.content : m.message != null ? m.message : m.text)) || ''));
      t = t.replace(/^[^\S\n]*`{3,}[^\n]*$/gm, '');   /* 코드 상자 울타리 줄 */
      /* 사진 줄: 글에서 빼고 사진으로 — 바로 앞 글과 함께 */
      let acc = '';
      t.split(/!\[[^\]]*\]\(\s*([^)\s]+)[^)]*\)/).forEach((part, j) => {
        if (j % 2) { if (imgs.length < 30) imgs.push({ src: part, prev: (T.join('\n\n') + '\n\n' + acc).replace(/\s+/g, ' ').trim().slice(-160) }); }
        else acc += part;
      });
      t = acc.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      if (!t) return;
      T.push(t);
      const owner = m.role === 'user' ? 'user' : 'character';
      H.push('<div class="rofan-block" data-block-id="all-' + i + '-' + owner + '" data-owner="' + owner + '" data-kind="html">' + t.split('\n').filter(l => l.trim()).map(l => '<p>' + md(l) + '</p>').join('') + '</div>');
    });
    if (!T.length) throw new Error('기록에 글이 없어요');
    const title = meta.title || pm.title || docTitle() || document.title;
    const clip = { text: T.join('\n\n'), html: '<main data-rofan-export="chat-all"><h1>' + esc(title) + '</h1>' + H.join('') + '</main>', title, url: location.href, whole: 'api', partial };
    if (imgs.length) clip.imgs = imgs;
    return clip;
  }
  /* 처음 온 사이트에서 응답 단위로 고르려면: 응답이 어떻게 나뉘는지 먼저 (허락을 받고) */
  function askLearn() {
    ui();
    note('<b>이 사이트는 응답이 어떻게 나뉘는지 아직 몰라요</b><br><small>내 메시지 하나 · 캐릭터 메시지 하나를 눌러 알려 주면, 찾은 응답을 보여 드리고 맞으면 이 사이트 규칙으로 등록해요 (관리 화면에서 보고 고칠 수 있어요)</small>',
      [btn('알려 주기', () => teachStart('msgs', () => rangeBegin('msg')), 'pri'), btn('직접 설정', () => rangeBegin('free')), btn('✕', hide, 'x')]);
    if (lastRect) place(lastRect); else { box.style.left = Math.max(8, innerWidth / 2 - box.offsetWidth / 2) + 'px'; box.style.top = '64px'; }
  }

  /* ---------- 응답 옆 알약 ---------- */
  let pillWrap = null, pillMap = new Map(), pillRaf = 0, pillTick = 0, pillHov = null, pillArr = null, pillRows = [];
  const ARR = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3.6M7.6 3.6 3.2 8l4.4 4.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* 마우스가 어느 응답 줄에 있나 (지난번에 그린 자리로) */
  function pillRowAt(x, y) { for (const q of pillRows) if (y >= q.t && y <= q.b && x >= q.l && x <= q.r) return q.m; return null; }
  function pillHover(m) { if (m === pillHov) return; pillHov = m; pillsSoon(); }
  function pillsOn() {
    ui();
    if (!pillWrap) { pillWrap = el2('div', 'pills'); root.appendChild(pillWrap); }
    pillWrap.hidden = false;
    clearInterval(pillTick); pillTick = setInterval(pillsSoon, 700);   /* 새 응답이 들어오거나 사이트가 지난 응답을 다시 그려도 따라가게 */
    pillsDraw();
  }
  function pillsOff() { clearInterval(pillTick); pillTick = 0; if (pillWrap) { pillWrap.innerHTML = ''; pillWrap.hidden = true; pillWrap.classList.remove('phov'); } pillMap = new Map(); pillArr = null; pillHov = null; pillRows = []; }
  function pillsSoon() { if (pillRaf || !pillWrap || pillWrap.hidden) return; pillRaf = requestAnimationFrame(() => { pillRaf = 0; pillsDraw(); }); }
  function pillFor(m, k) {
    let o = pillMap.get(m); if (!o) { o = {}; pillMap.set(m, o); }
    if (o[k]) return o[k];
    const lab = k === 'from' ? '여기부터' : k === 'to' ? '여기까지' : k === 'en' ? '끝 ✓' : '시작 ✓';
    const p = btn(lab, () => pillClick(m, k), 'pill' + (k === 'to' ? ' to' : k === 'st' ? ' st' : k === 'en' ? ' st en' : ''));
    p.title = k === 'from' ? '이 응답부터' : k === 'to' ? '이 응답까지' : k === 'en' ? '누르면 끝을 다시 골라요' : '누르면 시작을 다시 골라요';
    p.addEventListener('mousedown', e => e.preventDefault());
    p.addEventListener('mouseenter', () => pillHover(m));
    pillWrap.appendChild(p);
    return (o[k] = p);
  }
  /* 알약을 둘 세로 구간: 응답 목록을 담은 스크롤 상자 안, 그 위 · 아래를 덮는 사이트 막대(머리줄 · 방 머리 · 입력 칸) 밖.
     1.13.10 — 고정 · 붙박이만 찾던 때는 목록 위에 겹쳐 놓은(absolute) 방 머리를 놓쳐 여기부터가 머리줄에 올라탔다 → 화면을 훑어 목록이 보이는 곳부터 */
  function pillBand(ms) {
    let top = 0, bot = innerHeight, scBox = null;
    const m0 = ms.find(m => m.isConnected);
    for (let e = m0 && m0.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      let s = null; try { s = getComputedStyle(e); } catch (er) { break; }
      if (/(auto|scroll|overlay)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2) { const q = e.getBoundingClientRect(); top = Math.max(top, q.top); bot = Math.min(bot, q.bottom); scBox = e; break; }
    }
    const sc = scBox;
    /* 그 점이 응답 목록이 보이는 곳인가: 응답 글 · 응답을 품은 바탕(목록 · 틈)이면 예, 목록 스크롤 상자 안의 붙박이 · 고정 막대는 아니오.
       그 밖(사이트 머리줄 · 방 머리 · 상태 줄 · 입력 칸 — 고정이든, 목록 위에 겹쳐 놓은 absolute 든, 그냥 줄이든)도 아니오 */
    const listAt = (x, y) => {
      let e = null; try { e = document.elementsFromPoint(x, y).find(n => n !== host && !(host && host.contains(n))); } catch (er) { e = null; }
      if (!e || e === document.body || e === document.documentElement) return true;
      for (const m of ms) if (m === e || m.contains(e) || e.contains(m)) return true;
      if (sc && sc.contains(e)) {
        for (let n = e; n && n !== sc; n = n.parentElement) { let p = ''; try { p = getComputedStyle(n).position; } catch (er) { p = ''; } if (p === 'fixed' || p === 'sticky') return false; }
        return true;
      }
      return false;
    };
    /* 위에서부터 · 아래에서부터 훑어 목록이 처음 보이는 높이 (응답 글 기둥 가운데 · 왼쪽 안쪽) */
    const q0 = m0 ? m0.getBoundingClientRect() : null;
    const xs = q0 && q0.width ? [clamp((q0.left + q0.right) / 2, 4, innerWidth - 4), clamp(q0.left + 24, 4, innerWidth - 4)] : [innerWidth / 2];
    for (const x of xs) {
      let y = top + 1; while (y < innerHeight * 0.45 && !listAt(x, y)) y += 5;
      if (y < innerHeight * 0.45) top = Math.max(top, y);
      let z = bot - 1; while (z > innerHeight * 0.55 && !listAt(x, z)) z -= 5;
      if (z > innerHeight * 0.55) bot = Math.min(bot, z);
    }
    return { top, bot };
  }
  function pillsDraw() {
    if (!pillWrap) return;
    if (!rng || !rng.pills) { pillsOff(); return; }
    const ms = msgNodes(), vw = innerWidth, vh = innerHeight, used = new Set();
    /* 안내 막대(위 · 폰은 아래)에 가리지 않는 높이만 */
    let minY = 4, maxY = vh - 4;
    { const b = pillBand(ms); minY = Math.max(minY, b.top + 6); maxY = Math.min(maxY, b.bot - 6); }
    if (hintEl && !hintEl.hidden) { const hb = hintEl.getBoundingClientRect(); if (hb.height) { if (hb.top < vh / 2) minY = Math.max(minY, hb.bottom + 6); else maxY = Math.min(maxY, hb.top - 6); } }
    if (rng.step === 2) { if (rng.endFirst) endFix(ms); else startFix(ms); }
    let si = rng.startMsg ? ms.indexOf(rng.startMsg) : -1;
    if (rng.step === 2 && si < 0 && rng.start) { const m = msgOf(rng.start.node, ms); si = m ? ms.indexOf(m) : -1; }
    let ei = rng.endMsg ? ms.indexOf(rng.endMsg) : -1;
    if (rng.endFirst && ei < 0 && rng.end) { const m = msgOf(rng.end.node, ms); ei = m ? ms.indexOf(m) : -1; }
    const rows = [], A = 30;   /* A: 화살표 자리 (원 24 + 틈) — 늘 비워 둬서 마우스를 올려도 알약이 움직이지 않게 */
    let arr = null;
    ms.forEach((m, i) => {
      const r = textRect(m);
      if (!r || (!r.width && !r.height) || r.bottom < minY || r.top > maxY) return;
      const kinds = rng.step === 1 ? ['from', 'to']
        : rng.endFirst ? (i === ei && rng.endMsg === m ? ['from', 'en'] : i <= ei ? ['from'] : ['to'])
        : (i === si && rng.startMsg === m ? ['st', 'to'] : i >= si ? ['to'] : ['from']);
      const vt = Math.max(r.top, minY), vb = Math.min(r.bottom, maxY);
      const ps = kinds.map(k => { const p = pillFor(m, k); used.add(p); return { k, p, w: p.offsetWidth || 72, h: p.offsetHeight || 24 }; });
      /* 처음(둘 다 고를 수 있을 때): 여기부터 아래에 여기까지 — 위아래로 */
      const stack = rng.step === 1 && ps.length === 2;
      const W = stack ? Math.max(ps[0].w, ps[1].w) : ps.reduce((s, q) => s + q.w, 0) + (ps.length - 1) * 6, H = stack ? ps[0].h + 4 + ps[1].h : ps[0].h;
      /* 응답 옆(오른쪽, 자리가 없으면 왼쪽) — 시작 알약은 응답 위쪽, 끝 알약은 아래쪽. 둘 다면 나란히 */
      let x, side = true, dir;
      if (r.right + 10 + A + W <= vw - 6) { x = r.right + 10 + A; dir = 'l'; }
      else if (r.left - 10 - A - W >= 6) { x = r.left - 10 - A - W; dir = 'r'; }
      else { side = false; x = clamp(r.right - W, 6 + A, vw - W - 6); }
      const lone = ps.length === 1 && ps[0].k === 'to';
      let y;
      if (side) y = lone ? clamp(vb - H, vt, maxY - H) : clamp(vt, minY, maxY - H);
      else { y = lone ? clamp(r.bottom + 3, minY, maxY - H) : clamp(r.top - H - 3, minY, maxY - H); dir = y > r.top ? 'u' : 'd'; }   /* 좁은 화면: 응답 위 · 아래 틈에 */
      const x0 = x, hv = m === pillHov;
      if (stack) ps.forEach((q, j) => { q.p.style.left = Math.round(dir === 'r' ? x + W - q.w : x) + 'px'; q.p.style.top = Math.round(y + (j ? ps[0].h + 4 : 0)) + 'px'; q.p.classList.toggle('hv', hv); });
      else ps.forEach(q => { q.p.style.left = Math.round(x) + 'px'; q.p.style.top = Math.round(y) + 'px'; q.p.classList.toggle('hv', hv); x += q.w + 6; });
      rows.push({ m, t: Math.min(vt, y) - 4, b: Math.max(vb, y + H) + 4, l: Math.min(r.left, x0 - A) - 16, r: Math.max(r.right, x0 + W) + 16 });
      if (hv) arr = { x: dir === 'r' ? x0 + W + 6 : x0 - A, y: y + (H - 24) / 2, dir, k: ps[0].k };
    });
    pillRows = rows;
    if (arr && !isCoarse()) {
      if (!pillArr || !pillArr.isConnected) { pillArr = el2('div', 'parr', ARR); pillWrap.appendChild(pillArr); }
      pillArr.className = 'parr ' + arr.dir + ' ' + arr.k;
      pillArr.style.left = Math.round(arr.x) + 'px'; pillArr.style.top = Math.round(arr.y) + 'px';
      pillArr.hidden = false;
    } else if (pillArr) pillArr.hidden = true;
    pillWrap.classList.toggle('phov', !!arr);   /* 'hov' 는 가르치기 상자의 이름(pointer-events:none) — 겹쳐서 알약이 안 눌렸다 */
    pillWrap.querySelectorAll('button.pill').forEach(p => { if (!used.has(p)) { p.remove(); pillMap.forEach(o => { Object.keys(o).forEach(k => { if (o[k] === p) delete o[k]; }); }); } });
  }
  function pillClick(m, k) {
    if (!rng) return;
    if (!m.isConnected) { pillsDraw(); return; }
    if (k === 'st' || k === 'en') { rangeReset(); return; }
    if (k === 'from') {
      if (rng.step === 2 && rng.endFirst) { rangeFinish({ node: m, offset: 0 }, rng.end, null); return; }   /* 끝을 먼저 골랐으면 시작을 고르는 순간 범위 */
      rangeStart({ node: m, offset: 0 }, m); return;
    }
    if (rng.step === 1) { rangeEndFirst({ node: m, offset: m.childNodes.length }, m); return; }   /* 여기까지를 먼저 */
    const r = textRect(m);
    rangeFinish(rng.start, { node: m, offset: m.childNodes.length }, r);
  }
  /* 처음부터 다시(시작 · 끝 모두 풀기) */
  function rangeReset() {
    if (!rng) return;
    rng.step = 1; rng.start = null; rng.startMsg = null; rng.end = null; rng.endMsg = null; rng.endKey = null; rng.endFirst = false;
    clearHL(); rangeHint(); pillsDraw();
  }
  /* 끝을 먼저 고르기 — 그 위 응답에 여기부터(또는 시작할 글 드래그) */
  function rangeEndFirst(pos, msg, dragged) {
    rng.end = pos; rng.endMsg = msg || null; rng.endKey = posKey(pos); rng.step = 2; rng.endFirst = true;
    rng.start = null; rng.startMsg = null;
    endHL(pos, msg, dragged);
    const sel = getSelection(); if (sel) sel.removeAllRanges();
    rangeHint(); pillsDraw();
  }
  function endHL(pos, msg, dragged) {
    if (dragged && dragged.length && dragged.every(r => r.startContainer.isConnected && r.endContainer.isConnected)) { setHL('mm-start', dragged); return; }
    try {
      const r = document.createRange();
      if (msg && msg.isConnected) r.selectNodeContents(msg); else r.setStart(pos.node, pos.node.nodeType === 3 ? Math.max(0, pos.offset - 24) : 0);
      r.setEnd(pos.node, pos.offset);
      setHL('mm-start', r);
    } catch (e) { }
  }
  /* 사이트가 끝낸 응답을 새로 그렸으면 같은 자리를 다시 찾는다 */
  function endFix(ms) {
    if (!rng || !rng.end || (rng.end.node && rng.end.node.isConnected)) return true;
    const p = posFind(rng.endKey, ms); if (!p) return false;
    rng.end = p; if (rng.endMsg) rng.endMsg = msgOf(p.node, ms) || null;
    endHL(p, rng.endMsg);
    return true;
  }
  function rangeStart(pos, msg, dragged) {
    rng.start = pos; rng.step = 2; rng.startMsg = msg || null; rng.startKey = posKey(pos);
    rng.startDrag = dragged && dragged.length ? dragged.map(r => r.cloneRange()) : null;
    startHL(pos, msg, rng.startDrag);
    const sel = getSelection(); if (sel) sel.removeAllRanges();
    rangeHint(); pillsDraw();
  }
  function startHL(pos, msg, dragged) {
    /* 드래그로 잡은 시작: 끈 곳 그대로 칠한다 (예전엔 시작점부터 24자) */
    if (dragged && dragged.length && dragged.every(r => r.startContainer.isConnected && r.endContainer.isConnected)) { setHL('mm-start', dragged); return; }
    try {
      const r = document.createRange(); r.setStart(pos.node, pos.offset);
      if (msg && msg.isConnected) r.setEnd(msg, msg.childNodes.length);
      else if (pos.node.nodeType === 3) r.setEnd(pos.node, Math.min(pos.node.nodeValue.length, pos.offset + 24)); else r.setEnd(pos.node, pos.offset);
      setHL('mm-start', r);
    } catch (e2) { }
  }
  /* 사이트가 시작한 응답을 새로 그렸으면(맨 아래로 이동 · 새 응답이 들어옴) 같은 자리를 다시 찾는다. 못 찾으면 false */
  function startFix(ms) {
    if (!rng || !rng.start || (rng.start.node && rng.start.node.isConnected)) return true;
    const p = posFind(rng.startKey, ms); if (!p) return false;
    rng.start = p; if (rng.startMsg) rng.startMsg = msgOf(p.node, ms) || null;
    startHL(p, rng.startMsg);
    return true;
  }
  /* 시작 · 끝으로 범위를 만들어 라벨을 끝 쪽 옆에 */
  function rangeFinish(a, b, near) {
    const sel = getSelection();
    try {
      if (rng && a === rng.start && !startFix()) a = rng.start;
      if (rng && rng.endFirst && b === rng.end) {
        endFix(); b = rng.end;
        if (!b || !b.node || !b.node.isConnected) { rangeHint('끝낸 응답을 화면에서 찾지 못했어요 — 내려가 그 응답이 다시 보이게 한 뒤 시작을 고르거나, ← 끝 다시'); return; }
      }
      if (!a || !a.node || !a.node.isConnected) {
        /* 시작한 응답이 화면에서 내려갔다(사이트가 지난 응답을 치움) — 고르기는 그대로 두고 알린다 */
        if (rng) { rangeHint('시작한 응답을 화면에서 찾지 못했어요 — 위로 올려 그 응답이 다시 보이게 한 뒤 끝을 고르거나, ← 시작 다시'); return; }
        note('시작한 곳이 화면에서 사라졌어요 — 다시 해 주세요', [btn('✕', hide, 'x')], 5000); return;
      }
      const rs = spans(a, b);
      if (!rs || !rs.length) throw new Error('span');
      sel.removeAllRanges(); if (rs.length === 1) sel.addRange(rs[0]);   /* 여러 조각(뒤집어 그린 목록)이면 칠로만 보인다 */
      rangeEnd();
      setHL('mm-pick', rs);
      clipNow = capture(rs);
      shownSig = selSig();
      if (!clipNow) { note('고른 곳에 글이 없습니다', [], 2400); return; }
      const r = rs[rs.length - 1]; b = { node: r.endContainer, offset: r.endOffset };
      const rc = r.getClientRects(), last = near || rc[rc.length - 1] || { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2 };
      const top = Math.max(0, Math.min(innerHeight - 60, near ? Math.max(near.top, near.bottom - 120) : last.top)), bottom = Math.max(40, Math.min(innerHeight - 50, last.bottom));
      const saved = clipNow;
      pinned = true; pinSig = selSig();
      rangeKind = (a && a.node && rangeKindNext) || 'free'; rangeKindNext = '';
      show({ left: last.left, right: Math.min(innerWidth - 8, last.right), top, bottom, width: Math.max(0, Math.min(innerWidth - 8, last.right) - last.left), col: colOf(last, b.node) }, true, true);   /* 고르던 탭 그대로 */
      clipNow = saved;
      const mk = box.querySelector('.mark'); if (mk) mk.title = clipNow.text.length.toLocaleString() + '자';
    } catch (e3) { rangeEnd(); note('범위를 잡지 못했습니다 — 다시 해 주세요', [], 2600); }
  }
  function caretAt(x, y) {
    try {
      if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r ? { node: r.startContainer, offset: r.startOffset } : null; }
      if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p ? { node: p.offsetNode, offset: p.offset } : null; }
    } catch (e) { }
    return null;
  }
  /* 사이트의 단추 · 링크(맨 아래로 · 더 보기 · 다시 생성 …) */
  const CTRL = 'button,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],a[href],input,select,textarea,label,summary';
  function ctrlOf(t) {
    if (t && t.nodeType !== 1) t = t.parentElement;
    if (!t || !t.closest) return null;
    let c = t.closest(CTRL);
    if (!c && !msgOf(t)) {   /* 응답 밖에서 손가락 모양 커서인 상자(단추처럼 쓰는 div) */
      for (let x = t, d = 0; x && x !== document.body && d < 4; x = x.parentElement, d++) { try { if (getComputedStyle(x).cursor === 'pointer') { c = x; break; } } catch (er) { } }
    }
    if (!c) return null;
    if (msgNodes().some(m => c.contains(m))) return null;   /* 응답을 감싼 큰 상자는 단추로 치지 않는다 */
    return c;
  }
  /* 범위를 고르는 중 눌러도 되는 것: 사이트의 단추 (응답 안 링크는 막는다 — 다른 페이지로 넘어가지 않게) */
  function passCtrl(t) { const c = ctrlOf(t); return !!c && !(c.tagName === 'A' && msgOf(c)); }
  function rangeUp(e) {
    if (!rng) return;
    if (e && ctrlOf(e.target)) return;   /* 사이트 단추를 누른 것 — 시작 · 끝이 아니다 */
    const sel = getSelection(); let pos = null, dragged = null;
    if (sel && !sel.isCollapsed && sel.rangeCount) {
      const r = sel.getRangeAt(0);
      /* 끈 곳을 화면 차례 조각으로 — 뒤집어 그린 목록에서 여러 응답을 끌면 문서의 처음 · 끝이 화면의 처음 · 끝과 다르다 */
      dragged = (sel.anchorNode && sel.focusNode && spans({ node: sel.anchorNode, offset: sel.anchorOffset }, { node: sel.focusNode, offset: sel.focusOffset })) || [r];
      const vs = dragged[0], ve = dragged[dragged.length - 1];
      pos = rng.step === 1 || rng.endFirst ? { node: vs.startContainer, offset: vs.startOffset } : { node: ve.endContainer, offset: ve.endOffset };
    } else {
      if (rng.pills || !e || !(e.clientX || e.clientY)) return;   /* 응답 단위: 그냥 누르기는 넘긴다 (알약 · 드래그만) */
      /* 그냥 누르면 그 문단의 처음(시작점) · 끝(끝점)으로 */
      pos = caretAt(e.clientX, e.clientY);
      const n = pos && (pos.node.nodeType === 3 ? pos.node.parentElement : pos.node);
      const blk = n && n.closest && n.closest('p,li,blockquote,pre,h1,h2,h3,h4,h5,h6,td,div');
      if (blk && blk !== document.body) pos = rng.step === 1 || rng.endFirst ? { node: blk, offset: 0 } : { node: blk, offset: blk.childNodes.length };
    }
    if (!pos || (host && host.contains(pos.node))) return;
    if (rng.step === 1) { rangeStart(pos, null, dragged); return; }
    if (rng.endFirst) { rangeFinish(pos, rng.end, null); return; }
    rangeFinish(rng.start, pos, null);
  }
  /* 폰: 길게 눌러 고른 글 — 손을 떼고 선택이 멈추면 */
  function rangeSel() { const s = getSelection(); if (!rng || !s || s.isCollapsed || !s.rangeCount) return; rangeUp(null); }


  /* ================= 사이트 규칙 =================
     처음 온 채팅 사이트에서: 내 메시지 · 캐릭터 메시지 · 캐릭터 이름 · 방 제목 · 내 이름 자리를 한 번씩 눌러 알려 주면
     ‘어느 상자가 메시지인지 / 그중 무엇이 내 것인지 / 이름은 어디서 읽는지’ 를 규칙으로 남긴다 (관리 화면에서 읽고 고칠 수 있다) */
  const STATE_CLS = /^(is-|has-)?(active|hover|hovered|focus|focused|selected|open|opened|closed|visible|hidden|show|shown|animate|animated|loading|streaming|last|first|new)$/i;
  function goodCls(e) {
    return Array.from((e && e.classList) || []).filter(c => c.length <= 48 && !/\d{3,}/.test(c) && !STATE_CLS.test(c) &&
      !(/[_-][a-zA-Z0-9]{5,9}$/.test(c) && /[0-9]/.test(c.slice(-9)) && /[A-Z]/.test(c.slice(-9))));
  }
  function sigOf(e, n) { let s = e.tagName.toLowerCase(); goodCls(e).slice(0, n || 3).forEach(c => { s += '.' + CSS.escape(c); }); return s; }
  function stableId(e) { return e.id && !/\d{3,}|[:]/.test(e.id) && e.id.length < 40 ? '#' + CSS.escape(e.id) : ''; }
  function qsa(sel, root) { try { return Array.from((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function nth(e) { let i = 1; for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) i++; return ':nth-of-type(' + i + ')'; }
  /* 이 요소 하나만 가리키는 선택자 (id → 이름표 → 자리 번호 순) */
  function uniqSel(E) {
    const id = stableId(E); if (id && qsa(id).length === 1) return id;
    for (const useNth of [false, true]) {
      let path = sigOf(E) + (useNth ? nth(E) : ''), cur = E;
      for (let d = 0; d < 7; d++) {
        const l = qsa(path); if (l.length === 1 && l[0] === E) return path;
        const p = cur.parentElement; if (!p || p === document.documentElement) break;
        path = (stableId(p) || sigOf(p, 2) + (useNth ? nth(p) : '')) + ' > ' + path; cur = p;
      }
    }
    return '';
  }
  /* 메시지 상자 안에서의 자리 (메시지마다 같은 자리에 있는 이름표 등) */
  function relSel(M, E) {
    for (const useNth of [false, true]) {
      const segs = []; for (let e = E; e && e !== M; e = e.parentElement) segs.unshift(sigOf(e, 2) + (useNth ? nth(e) : ''));
      if (!segs.length) return '';
      const sel = ':scope > ' + segs.join(' > ');
      try { if (M.querySelector(sel) === E) return sel; } catch (e) { }
    }
    return '';
  }
  function lcaOf(a, b) { const s = new Set(); for (let x = a; x; x = x.parentElement) s.add(x); for (let y = b; y; y = y.parentElement) if (s.has(y)) return y; return null; }
  function childUnder(L, t) { let x = t; while (x && x.parentElement !== L) x = x.parentElement; return x; }
  function attrsOf(e) { const o = {}; Array.from(e.attributes || []).forEach(a => { if ((/^data-/.test(a.name) || a.name === 'role') && a.value.length <= 30 && !/\d{4,}/.test(a.value) && !/^data-(id|key|index|testid-\d)/.test(a.name)) o[a.name] = a.value; }); return o; }
  /* 글자들의 가운데가 상자 폭의 어디쯤인지 (오른쪽 말풍선 = 내 것) */
  function sideOf(m) {
    const r = m.getBoundingClientRect(); if (!r.width) return 0.5;
    /* 글자 줄의 상자만 (꽉 찬 블록 상자는 빼고) */
    const rs = [], w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT), rg = document.createRange();
    for (let t = w.nextNode(); t && rs.length < 200; t = w.nextNode()) { if (!t.nodeValue.trim()) continue; rg.selectNodeContents(t); Array.from(rg.getClientRects()).forEach(x => { if (x.width > 2) rs.push(x); }); }
    if (!rs.length) return 0.5;
    const l = Math.min.apply(null, rs.map(x => x.left)), rr = Math.max.apply(null, rs.map(x => x.right));
    return ((l + rr) / 2 - r.left) / r.width;
  }
  /* 안쪽에서 처음 갈리는 class (겉 상자는 같고 안쪽 말풍선만 다른 사이트) */
  function deepDiff(mu, ma) {
    let u = mu, a = ma; const path = [];
    for (let d = 0; d < 5; d++) {
      u = u.firstElementChild; a = a.firstElementChild; if (!u || !a || u.tagName !== a.tagName) return null;
      path.push(u.tagName.toLowerCase());
      const only = goodCls(u).filter(c => !a.classList.contains(c));
      if (only.length) return { sub: ':scope > ' + path.join(' > '), subCls: only[0] };
    }
    return null;
  }
  function msgRuleFrom(U, A) {
    const L = lcaOf(U, A); if (!L || L === U || L === A) return null;
    const mu = childUnder(L, U), ma = childUnder(L, A); if (!mu || !ma || mu === ma) return null;
    const has = sel => { const l = qsa(sel); return l.includes(mu) && l.includes(ma); };
    const at = attrsOf(mu), bt = attrsOf(ma);
    /* 1) 같은 이름표에 값만 다른 속성 (data-role="user" / "assistant" 등) */
    for (const k of Object.keys(at)) if (k in bt && at[k] !== bt[k]) { const sel = mu.tagName.toLowerCase() + '[' + k + ']'; if (has(sel)) return { sel, user: { attr: k, is: at[k] } }; }
    /* 2) 둘 다 가진 class 로 메시지 상자, 아니면 목록의 바로 아래 */
    let sel = '';
    const cc = goodCls(mu).filter(c => ma.classList.contains(c));
    if (mu.tagName === ma.tagName && cc.length) { sel = mu.tagName.toLowerCase() + cc.slice(0, 3).map(c => '.' + CSS.escape(c)).join(''); if (!has(sel)) sel = ''; }
    if (!sel) { const ls = uniqSel(L); if (ls) { sel = ls + ' > *'; if (!has(sel)) sel = ''; } }
    if (!sel) return null;
    /* 내 것 가르기: 한쪽에만 있는 속성 → 한쪽에만 있는 class → 안쪽 class → 좌우 자리 */
    const pref = /user|me|mine|self|right|end|human|out|sent|own|person/i;
    let user = null;
    for (const k of Object.keys(at)) if (!(k in bt)) { user = { has: k }; break; }
    if (!user) for (const k of Object.keys(bt)) if (!(k in at)) { user = { hasNot: k }; break; }
    const onlyU = goodCls(mu).filter(c => !ma.classList.contains(c)), onlyA = goodCls(ma).filter(c => !mu.classList.contains(c));
    if (!user && onlyU.length) user = { cls: onlyU.sort((x, y) => pref.test(y) - pref.test(x))[0] };
    if (!user && onlyA.length) user = { notCls: onlyA[0] };
    if (!user) user = deepDiff(mu, ma);
    if (!user) { const su = sideOf(mu), sa = sideOf(ma); if (Math.abs(su - sa) > 0.08) user = { pos: +((su + sa) / 2).toFixed(3), right: su > sa }; }
    if (!user) return null;
    return { sel, user };
  }
  function isUserMsg(n, u) {
    if (!u) return false;
    try {
      if (u.attr) return n.getAttribute(u.attr) === u.is;
      if (u.has) return n.hasAttribute(u.has);
      if (u.hasNot) return !n.hasAttribute(u.hasNot);
      if (u.cls) return n.classList.contains(u.cls);
      if (u.notCls) return !n.classList.contains(u.notCls);
      if (u.sub) { const s = n.querySelector(u.sub); return !!s && s.classList.contains(u.subCls); }
      if (u.pos != null) { const r = sideOf(n); return u.right ? r > u.pos : r < u.pos; }
    } catch (e) { }
    return false;
  }
  function ruleMsgs(R) {
    const l = qsa(R.messages.sel).filter(n => !(host && host.contains(n)));
    const set = new Set(l);
    return l.filter(n => { for (let p = n.parentElement; p; p = p.parentElement) if (set.has(p)) return false; return true; });
  }
  function firstLine(e) { const t = String((e && (e.innerText || e.textContent)) || '').split('\n').map(s => s.trim()).filter(Boolean)[0] || ''; return t.slice(0, 60); }
  function readSpec(R, spec) {
    if (!spec || spec.story || spec.ask) return '';
    if (spec.fixed) return spec.fixed;
    if (spec.doc) return docTitle();
    if (spec.in && spec.sel && R.messages) {
      const want = spec.in === 'user';
      for (const m of ruleMsgs(R)) { if (isUserMsg(m, R.messages.user) !== want) continue; let e = null; try { e = m.querySelector(spec.sel); } catch (x) { } const t = firstLine(e); if (t) return t; }
      return '';
    }
    if (spec.sel) { const e = qsa(spec.sel)[0]; return firstLine(e); }
    return '';
  }
  function ruleMeta(R) {
    return { title: readSpec(R, R.title) || docTitle(), user: readSpec(R, R.user), char: R.char && R.char.story ? '' : readSpec(R, R.char) };
  }

  /* ---------- 알려 주기 (누르며 고르기) ---------- */
  let hovBox = null;
  /* mode — 'full': 응답 나뉨 → 확인 → 캐릭터 · 방 제목 · 내 이름 / 'msgs': 응답 나뉨 → 확인 → 등록(then 으로 이어서) / 'names': 이미 아는 응답 나뉨으로 이름 자리만 */
  function teachStart(mode, then) {
    mode = mode === 'msgs' || mode === 'names' ? mode : 'full';
    hide(); rangeEnd(); if (panel) { panel.remove(); panel = null; }
    const sel = getSelection(); if (sel) sel.removeAllRanges();
    teach = { mode, then: then || null, step: 'user', u: null, msg: null, char: null, title: null, user: null, seen: {} };
    if (mode === 'names' && rule && rule.messages) { teach.msg = rule.messages; teach.step = 'char'; }
    teachStep();
  }
  function teachEnd() { teach = null; if (hintEl) hintEl.hidden = true; if (hovBox) hovBox.hidden = true; flashClear(); }
  const TEACH_TXT = {
    user: '1/5 · <b>내(유저) 메시지</b> 하나를 누르세요',
    ai: '2/5 · 이제 <b>캐릭터(AI) 메시지</b> 하나를 누르세요',
    confirm: '응답이 이렇게 나뉘었나요? <i>(파랑 = 내 메시지 · 주황 = 캐릭터 — 스크롤해서 더 봐도 돼요)</i>',
    char: '3/5 · <b>캐릭터 이름</b>이 보이는 곳을 누르세요 <i>(채팅 머리 · 메시지 이름표)</i>',
    title: '4/5 · <b>방 제목</b>이 보이는 곳을 누르세요',
    uname: '5/5 · <b>내 이름(유저)</b>이 보이는 곳을 누르세요'
  };
  function teachHint(html, buttons, input) {
    ui();
    if (!hintEl) { hintEl = document.createElement('div'); root.appendChild(hintEl); }
    hintEl.className = 'hint teach';   /* 아래쪽 카드 — 누를 메시지를 가리지 않게 */
    hintEl.innerHTML = '<span>' + html + '</span>';
    if (input) hintEl.appendChild(input);
    (buttons || []).forEach(b => { const x = btn(b[0], b[1], b[2] || 'tb'); hintEl.appendChild(x); });
    hintEl.appendChild(btn('그만두기', teachEnd, 'tb x2'));
    hintEl.hidden = false;
    { const q = hintEl.getBoundingClientRect(); lookApply(q.left + q.width / 2, q.top + q.height / 2); }
    if (input) setTimeout(() => input.focus(), 30);
  }
  function teachStep(msg) {
    const s = teach.step, bs = [];
    if (s === 'confirm') { bs.push(['맞아요' + (teach.mode === 'msgs' ? ', 등록' : ''), teachConfirm, 'tb pri']); bs.push(['아니요, 다시 고르기', () => teachStart(teach.mode, teach.then)]); }
    let txt = TEACH_TXT[s];
    if (teach.mode === 'msgs') txt = txt.replace(/^1\/5 · /, '1/2 · ').replace(/^2\/5 · /, '2/2 · ');
    if (s === 'char') { bs.push(['직접 적기', () => teachType('char')]); bs.push(['스토리챗이라 없음', () => { teach.char = { story: true }; teach.seen.char = ''; teach.step = 'title'; teachStep(); }]); }
    if (s === 'title') { const dt = docTitle(); if (dt) bs.push(['문서 제목 「' + dt.slice(0, 14) + (dt.length > 14 ? '…' : '') + '」', () => { teach.title = { doc: true }; teach.seen.title = dt; teach.step = 'uname'; teachStep(); }]); bs.push(['직접 적기', () => teachType('title')]); }
    if (s === 'uname') { bs.push(['직접 적기', () => teachType('uname')]); bs.push(['방마다 달라서 건너뛰기', () => { teach.user = { ask: true }; teachDone(); }]); }
    if (s === 'ai' || s === 'char' || s === 'title' || s === 'uname') bs.unshift(['← 처음부터', () => teachStart(teach.mode === 'names' ? 'full' : teach.mode, teach.then)]);
    teachHint((msg ? msg + '<br>' : '') + txt + ' <i>· Esc 그만두기</i>', bs);
  }
  /* 응답 나뉨이 맞다 — 응답만 알려 주는 길이면 바로 등록, 아니면 이름 자리로 */
  function teachConfirm() {
    if (!teach) return;
    flashClear(); teach.sticky = false;
    if (teach.mode === 'msgs') { teachSaveMsgs(); return; }
    teach.step = 'char'; teachStep();
  }
  async function teachSaveMsgs() {
    const T = teach; teachEnd();
    /* 이미 이름 자리까지 아는 규칙이면 그대로 두고 응답 나뉨만 바꾼다 */
    const R = Object.assign({ v: 1, host: location.hostname, made: new Date().toISOString(), example: location.pathname, title: { doc: true }, char: { ask: true }, user: { ask: true }, seen: {}, partial: true },
      rule && !rule.partial ? { title: rule.title, char: rule.char, user: rule.user, seen: rule.seen, partial: false } : {}, { messages: T.msg });
    try { await chrome.runtime.sendMessage({ type: 'rule-set', host: location.hostname, rule: R }); } catch (e) { note('확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.', [], 3500); return; }
    rule = R;
    if (T.then) { T.then(); return; }
    note('<b>응답 나뉨을 이 사이트 규칙으로 등록했어요</b><br><small>관리 화면 → 사이트 규칙에서 보고 고칠 수 있어요</small>', [btn('✕', hide, 'x')], 5000);
  }
  function teachType(k) {
    const inp = document.createElement('input'); inp.className = 'inp'; inp.style.flex = '0 1 160px';
    inp.placeholder = k === 'char' ? '캐릭터 이름' : k === 'title' ? '방 제목' : '내 이름';
    ['keydown', 'keyup', 'keypress'].forEach(ev => inp.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') ok(); }));
    const ok = () => {
      const v = inp.value.trim(); if (!v) return;
      if (k === 'char') { teach.char = { ask: true }; teach.seen.char = v; teach.typed = Object.assign({}, teach.typed, { char: v }); teach.step = 'title'; }
      else if (k === 'title') { teach.title = { doc: true }; teach.seen.title = v; teach.typed = Object.assign({}, teach.typed, { title: v }); teach.step = 'uname'; }
      else { teach.user = all ? { fixed: v } : { ask: true }; teach.seen.user = v; teach.typed = Object.assign({}, teach.typed, { user: v }); teachDone(); return; }
      teachStep();
    };
    let all = false;
    const allB = k === 'uname' ? ['모든 방에서 같은 이름', () => { all = !all; const b = hintEl && Array.from(hintEl.querySelectorAll('button')).find(x => /모든 방/.test(x.textContent)); if (b) b.textContent = (all ? '✓ ' : '') + '모든 방에서 같은 이름'; inp.focus(); }] : null;
    teachHint(k === 'char' ? '이 방의 캐릭터 이름 <i>(이 방에만 기억 · 다른 방은 그때 물어요)</i>' : k === 'title' ? '이 방의 제목 <i>(이 방에만 기억)</i>' : '이 방의 내 이름 <i>(이 방에만 기억 — 모든 방에서 같으면 아래를 켜세요)</i>', [['확인', ok, 'tb pri']].concat(allB ? [allB] : []).concat([['← 뒤로', () => teachStep()]]), inp);
  }
  function teachClick(t) {
    const s = teach.step;
    if (s === 'user') { teach.u = t; teach.step = 'ai'; teachStep(); flashEl(t, '#0a84ff'); return; }
    if (s === 'ai') {
      const m = msgRuleFrom(teach.u, t);
      if (!m) { teach.step = 'user'; teachStep('<span class="warn">두 메시지를 따로 찾지 못했어요 — 말풍선 글자 위를 눌러 다시 해 주세요</span>'); return; }
      teach.msg = m;
      const ms = ruleMsgs({ messages: m }), nu = ms.filter(n => isUserMsg(n, m.user)).length;
      /* 등록하기 전에 찾은 응답을 칠해 보이고 맞는지 묻는다 (확인할 동안 칠한 것이 남아 스크롤을 따라감) */
      teach.step = 'confirm'; teach.sticky = true;
      flashMsgs({ messages: m }, true);
      teachStep('응답 ' + ms.length + '개를 찾았어요 — <b style="color:#7cc0ff">내 것 ' + nu + '</b> · <b style="color:#ffb340">캐릭터 ' + (ms.length - nu) + '</b>');
      return;
    }
    if (s === 'confirm') return;   /* 확인은 아래 단추로 */
    const name = firstLine(t);
    if (!name) { teachStep('<span class="warn">글자가 없는 곳이에요 — 이름 글자 위를 눌러 주세요</span>'); return; }
    let spec = null;
    const ms = ruleMsgs({ messages: teach.msg }), inM = ms.find(m => m.contains(t));
    if (inM && s !== 'title') { const rel = relSel(inM, t); if (rel) spec = { in: isUserMsg(inM, teach.msg.user) ? 'user' : 'ai', sel: rel }; }
    if (!spec) { const sel = uniqSel(t); if (sel) spec = { sel }; }
    if (!spec) { teachStep('<span class="warn">이 자리는 다음에 다시 찾을 수 없어요 — 다른 곳을 누르거나 직접 적어 주세요</span>'); return; }
    flashEl(t, '#30d158');
    if (s === 'char') { teach.char = spec; teach.seen.char = name; teach.step = 'title'; teachStep('캐릭터: <b>' + esc(name) + '</b>'); }
    else if (s === 'title') { teach.title = spec; teach.seen.title = name; teach.step = 'uname'; teachStep('방 제목: <b>' + esc(name) + '</b>'); }
    else { teach.user = spec; teach.seen.user = name; teachDone(); }
  }
  async function teachDone() {
    const T = teach; teachEnd();
    const R = {
      v: 1, host: location.hostname, made: new Date().toISOString(), example: location.pathname,
      messages: T.msg, title: T.title || { doc: true }, char: T.char || { ask: true }, user: T.user || { ask: true }, seen: T.seen, partial: false
    };
    try { await chrome.runtime.sendMessage({ type: 'rule-set', host: location.hostname, rule: R }); } catch (e) { note('확장앱과 연결이 끊겼습니다. 페이지를 새로 고쳐 주세요.', [], 3500); return; }
    rule = R;
    try { await chrome.runtime.sendMessage({ type: 'txmeta-set', host: location.hostname, user: T.seen.user || '', room: roomKey(), title: (T.typed && T.typed.title) || null, char: (T.typed && T.typed.char) || null, roomUser: (T.typed && T.typed.user) || T.seen.user || null, userTyped: !!(T.typed && T.typed.user) }); } catch (e) { }
    const m = ruleMeta(R);
    note('<b>이 사이트 규칙을 저장했어요</b><br><small>방제 ' + esc(m.title || (T.typed && T.typed.title) || '—') + ' · 캐릭터 ' + esc(R.char.story ? '여러 캐릭터' : (m.char || (T.typed && T.typed.char) || '—')) + ' · 유저 ' + esc(m.user || (T.typed && T.typed.user) || '—') + (R.user.ask ? ' (방마다)' : '') +
      '<br>다음부터 묻지 않고 이대로 받아요 · 관리 화면 → 사이트 규칙에서 보고 고칠 수 있어요</small>', [btn('관리에서 보기', () => { try { chrome.runtime.sendMessage({ type: 'open-manage', hash: 'rules' }); } catch (e) { } hide(); }), btn('✕', hide, 'x')], 9000);
    box.style.left = Math.max(8, innerWidth / 2 - box.offsetWidth / 2) + 'px'; box.style.top = '64px';
  }
  /* 고른 것들 잠깐 칠해 보이기 */
  let flashT = 0;
  function flashClear() { if (root) root.querySelectorAll('.fl').forEach(x => x.remove()); clearTimeout(flashT); }
  function flashBox(r, color) { const d = document.createElement('div'); d.className = 'fl'; d.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-color:' + color; root.appendChild(d); }
  function flashEl(e, color) { ui(); flashClear(); flashBox(e.getBoundingClientRect(), color); flashT = setTimeout(flashClear, 1400); }
  function flashMsgs(R, sticky) {
    ui(); flashClear();
    ruleMsgs(R).slice(0, 200).forEach(n => { const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return; flashBox(r, isUserMsg(n, R.messages.user) ? '#0a84ff' : '#ff9f0a'); });
    if (!sticky) flashT = setTimeout(flashClear, 2600);
  }
  function hov(e) {
    if (!teach) return;
    const t = e.target; if (!t || t === document.documentElement || (host && host.contains(t))) return;
    ui();
    if (!hovBox) { hovBox = document.createElement('div'); hovBox.className = 'hov'; root.appendChild(hovBox); }
    const r = t.getBoundingClientRect();
    hovBox.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    hovBox.hidden = false;
  }
  document.addEventListener('mousemove', hov, true);
  document.addEventListener('click', e => { if (!teach || ours(e)) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); teachClick(e.target); }, true);
  ['mousedown', 'pointerdown', 'mouseup', 'pointerup'].forEach(ev => document.addEventListener(ev, e => { if (!teach || ours(e)) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }, true));

  /* 글을 쓰는 칸(입력 칸 · 지금 쓰고 있는 편집 칸) 안이면 띄우지 않는다 — 메시지를 편집 칸 모양으로 보여 주는 사이트도 있어서, 편집 칸은 초점이 있을 때만 */
  function editable(n) {
    const a = document.activeElement;
    for (let e = n && (n.nodeType === 1 ? n : n.parentElement); e; e = e.parentElement) {
      if (/^(INPUT|TEXTAREA)$/.test(e.tagName)) return true;
      if (e.isContentEditable && a && a !== document.body && (a === e || a.contains(e) || e.contains(a))) return true;
    }
    return false;
  }
  function selSig() {
    try { const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return ''; const r = s.getRangeAt(0); return s.toString().length + '|' + String(r.startContainer.nodeValue || r.startContainer.nodeName).slice(0, 24) + '|' + r.startOffset + '|' + String(r.endContainer.nodeValue || r.endContainer.nodeName).slice(-24) + '|' + r.endOffset; } catch (e) { return ''; }
  }
  let mePrepAt = '';
  function check() {
    if (dead() || !cfg.enabled || rng || panel || teach || isPinned() || vwOpen() || (T && T.active())) return;   /* 1.13.7 뷰어 설정 창은 선택이 풀려도 그대로 · 고정된 라벨은 새로 끌어 골라도 그대로 (선택 취소로 푼다) */
    if (host && document.activeElement === host) return;   /* 라벨의 입력 칸에 쓰는 중 */
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { if (box && !box.hidden && !box.querySelector('.msg') && !(lastRanged && clipNow)) hide(); return; }
    const txt = sel.toString().trim();
    if (txt.length < 2 || editable(sel.anchorNode)) return;
    const sig = selSig();
    if (box && !box.hidden && sig && sig === shownSig) return;   /* 이미 이 선택으로 떠 있다 (mouseup · 선택 멈춤이 둘 다 부를 때) */
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (!r.width && !r.height) return;
    clipNow = null; clearHL();
    shownSig = sig; metaRoom();
    if (isCrack) { crackRolesSoon(); if (!meta.user && !meta.typed.user && mePrepAt !== location.pathname) { mePrepAt = location.pathname; loadMeta(); } }
    if (isTeapot && !meta.user && !meta.typed.user && mePrepAt !== location.pathname) { mePrepAt = location.pathname; loadMeta(); }
    let ranged = false;
    if (sel.rangeCount === 1 && sel.anchorNode && sel.focusNode) {
      const v = spans({ node: sel.anchorNode, offset: sel.anchorOffset }, { node: sel.focusNode, offset: sel.focusOffset });
      if (v && v.length > 1) {
        clipNow = capture(v);
        if (clipNow) { ranged = true; sel.removeAllRanges(); setHL('mm-pick', v); shownSig = ''; }
      }
    }
    peek(r, ranged);
  }
  /* 끌어 고르면 먼저 라벨 자리에 작은 동그란 단추(먼백업 표시)만 — 페이지 바탕과 비슷한 색. 누르면 라벨이 펼쳐진다 */
  function peek(rect, ranged) {
    ui();
    clearTimeout(hideT);
    lastRect = rect; lastRanged = !!ranged;
    box.innerHTML = ''; box.className = 'bar peek';
    const b = btn('', () => show(lastRect, lastRanged), 'pk'); b.title = '먼백업 — 눌러서 펼치기';
    b.appendChild(el2('span', 'mark'));
    box.appendChild(b);
    box.hidden = false;
    place(rect);
    const q = box.getBoundingClientRect(), c = pageRGB(q.left + q.width / 2, q.top + q.height / 2);
    const L = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255, dark = L < 0.5;
    const t = dark ? 255 : 0, k = dark ? 0.12 : 0.05;   /* 바탕에서 조금만 띄운 색 */
    b.style.background = 'rgb(' + c.map(v => Math.round(v + (t - v) * k)).join(',') + ')';
    b.style.boxShadow = dark ? '0 3px 12px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.16)' : '0 3px 12px rgba(0,0,0,.14),0 0 0 1px rgba(0,0,0,.08)';
  }
  const ours = e => host && e.composedPath().includes(host);
  /* 누르고 있는지 — 창 단계에서 먼저 본다 (사이트가 문서의 mouseup 을 막아도) */
  let down = false, touching = false;
  window.addEventListener('pointerdown', e => { if (!ours(e)) down = true; }, true);
  ['pointerup', 'pointercancel', 'mouseup', 'dragend'].forEach(ev => window.addEventListener(ev, () => { down = false; }, true));
  window.addEventListener('touchstart', () => { touching = true; }, { capture: true, passive: true });
  ['touchend', 'touchcancel'].forEach(ev => window.addEventListener(ev, () => { touching = false; }, { capture: true, passive: true }));
  window.addEventListener('mouseup', e => { if (dead() || ours(e) || teach) { liveEnd(); return; } if (rng) { setTimeout(() => rangeUp(e), 10); return; } setTimeout(() => { check(); liveEnd(); }, 10); }, true);
  /* 뒤집어 그린 목록(최신이 문서 맨 앞)에서 여러 응답에 걸쳐 끌면 브라우저 선택은 문서 차례라 엉뚱한 곳이 칠해지며 튄다 —
     끄는 동안은 브라우저 칠을 감추고, 라벨이 담을 화면 차례 조각을 바로 칠한다. 손을 떼면 check 가 이어받는다.
     스크린샷 · 삭제 도구가 떠 있으면 손을 뗀 뒤에도 (도구가 고른 글을 쓸 때까지) */
  let liveOn = false, liveRaf = 0;
  function liveSel() {
    liveRaf = 0;
    const tl = !!(T && T.active());
    if (dead() || !cfg.enabled || rng || panel || teach || (isPinned() && !tl) || (!down && !tl)) return;
    const s = getSelection(); let v = null;
    try { if (s && !s.isCollapsed && s.rangeCount && s.anchorNode && s.focusNode && !editable(s.anchorNode)) v = spans({ node: s.anchorNode, offset: s.anchorOffset }, { node: s.focusNode, offset: s.focusOffset }); } catch (e) { v = null; }
    if (v && v.length > 1) { liveOn = true; hlStyle(); document.documentElement.setAttribute('data-mm-live', ''); setHL('mm-pick', v); }
    else if (liveOn) { liveOn = false; document.documentElement.removeAttribute('data-mm-live'); try { CSS.highlights.delete('mm-pick'); } catch (e) { } }
  }
  function liveEnd() {
    if (!liveOn || (T && T.active())) return;
    liveOn = false; document.documentElement.removeAttribute('data-mm-live');
    /* check 가 이 선택을 조각 칠로 넘겨받지 못했으면(라벨을 안 띄움) 칠도 걷는다 */
    if (!(box && !box.hidden && lastRanged) && !isPinned()) { try { CSS.highlights.delete('mm-pick'); } catch (e) { } }
  }
  document.addEventListener('click', e => { if (rng && !ours(e) && !passCtrl(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);   /* 범위를 잡는 동안: 글 · 링크는 눌리지 않게, 사이트 단추(맨 아래로 등)는 그대로 */
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (T && T.active()) T.esc(); else if (teach) teachEnd(); else if (rng) rangeEnd(); else if (panel) { panel.remove(); panel = null; hide(); } } }, true);
  document.addEventListener('keyup', e => { if (e.shiftKey || e.key === 'Shift') setTimeout(check, 10); }, true);
  /* 선택이 멈추면 — 폰(길게 눌러 고르기)과, mouseup 이 오지 않는 사이트를 위해 PC 에서도 */
  let selT = 0;
  document.addEventListener('selectionchange', () => {
    if ((down || liveOn || (T && T.active())) && !liveRaf) liveRaf = requestAnimationFrame(liveSel);
    clearTimeout(selT);
    selT = setTimeout(() => {
      if (dead()) return;
      if (rng) { if (isCoarse() && !touching) rangeSel(); return; }
      if (down || touching) return;   /* 아직 끄는 중 — 손을 떼면 다시 */
      check();
    }, isCoarse() ? 450 : 320);
  });
  document.addEventListener('mousedown', e => { if (ours(e) || rng || panel || teach || isPinned()) return; if (box && !box.hidden && !box.querySelector('.msg')) hide(); }, true);
  window.addEventListener('scroll', () => { if (hovBox && teach) hovBox.hidden = true; if (rng || panel || teach || isPinned() || vwOpen()) return; if (box && !box.hidden && !box.querySelector('.msg')) hide(); }, { passive: true });
  /* 채팅 목록이 안쪽 상자에서 스크롤돼도: 알약 · 확인 칠을 따라 옮긴다 */
  document.addEventListener('scroll', () => {
    if (rng && rng.pills) pillsSoon();
    if (teach && teach.sticky && teach.msg) { clearTimeout(teach._fl); teach._fl = setTimeout(() => { if (teach && teach.sticky) flashMsgs({ messages: teach.msg }, true); }, 60); }
  }, { capture: true, passive: true });
  window.addEventListener('resize', () => { if (rng && rng.pills) pillsSoon(); }, { passive: true });
  let hovXY = null, hovRaf = 0;
  document.addEventListener('mousemove', e => {
    if (!rng || !rng.pills || ours(e)) return;
    hovXY = [e.clientX, e.clientY];
    if (!hovRaf) hovRaf = requestAnimationFrame(() => { hovRaf = 0; if (rng && rng.pills && hovXY) pillHover(pillRowAt(hovXY[0], hovXY[1])); });
  }, { capture: true, passive: true });

  /* ── 1.13.7 뷰어 설정: 이 사이트의 채팅 글에만 글꼴 · 글자 크기 · 굵기 · 굵은 글 (뷰어앱의 뷰어 설정처럼) ──
     사용자: 확장앱에도 뷰어 설정 · ✕ 왼쪽 · 글꼴 · 글자 크기는 채팅창 안의 내용만.
     대상 = 이 확장이 아는 응답(메시지) 상자(msgNodes: 크랙 · 로판 · 알려 준 사이트 규칙)뿐 — 사이트 머리 · 입력칸 · 목록은 그대로.
     글자 크기는 글이 든 요소마다 원래 크기를 재 두고(--mm-fz · --mm-lh) 그 배율로 — 제목 · 작은 글의 크기 차이가 그대로 남는다.
     새로 그려진 메시지는 MutationObserver 로(타이머 없이) 이어서 칠한다. 사이트(host)마다 chrome.storage.local 'viewer' 에 기억 */
  const VW_BASE = 'https://sung-undarum.github.io/Mongmongup/';
  const VW0 = { font: '', size: 100, wt: 0, bold: 0 };
  let VW = Object.assign({}, VW0), vwObs = null, vwRaf = 0, vwPend = new Set(), vwFonts = null, vwFaces = {}, vwFontsHooked = false;
  const vwMidC = {}, vwFam = { body: '', strong: '' }, vwBase = { body: 400 };
  const vwHost = () => String(location.hostname || '').replace(/^www\./, '');
  const vwOn = () => !!(VW.font || VW.size !== 100 || VW.wt || VW.bold);
  const vwOpen = () => !!(box && !box.hidden && box.querySelector('.vw-r'));
  function vwRe() { if (vwOn()) vwApply(); }
  async function vwLoad() {
    try { await ruleReady; } catch (e) { }
    try { const r = await chrome.storage.local.get('viewer'); const v = r && r.viewer && r.viewer[vwHost()]; if (v) VW = Object.assign({}, VW0, v); } catch (e) { }
    vwApply();
  }
  let vwSaveT = 0;
  function vwSave() {
    clearTimeout(vwSaveT);
    vwSaveT = setTimeout(async () => { try { const r = await chrome.storage.local.get('viewer'); const all = (r && r.viewer) || {}; if (vwOn()) all[vwHost()] = Object.assign({}, VW); else delete all[vwHost()]; await chrome.storage.local.set({ viewer: all }); } catch (e) { } }, 250);
  }
  function vwStyle() {
    let st = document.getElementById('mm-vw-style');
    if (!st) { st = document.createElement('style'); st.id = 'mm-vw-style'; (document.head || document.documentElement).appendChild(st); }
    return st;
  }
  async function vwFontList() {
    if (vwFonts) return vwFonts;
    try { const r = await fetch(VW_BASE + 'fonts/fonts.json'); vwFonts = ((await r.json()).fonts || []).filter(f => f && f.key && f.family && f.slices); }
    catch (e) { vwFonts = []; }
    return vwFonts;
  }
  /* 글꼴 조각(유니코드 범위마다) — 먼백업 사이트의 묶음 글꼴을 그 주소에서. 사이트 정책(CSP)이 막으면 자주 쓰는 조각만 받아 FontFace 로 */
  /* 조각마다 유니코드 범위 — 먼백업 편집기(src/js/02_fonts.js FontScheme)와 같은 나눔. 한글은 KS X 1001 자주 쓰는 글자 표(tools/ksx1001.b64 와 같은 값)로
     자주 쓰는 글자 4조각 · 드문 글자 8조각 — 브라우저가 화면 글자에 든 조각만 받는다 */
  const VW_RANGES = (function () {
    const bin = atob('kwf/PhGwAxMBKBARAACTBXseEbADlwE7EhGgAJOVazBRsAIRATIwEbACEQEKMHm4BhMBMBAAgAATAQsQEQAAkwMrEAAAAJMFa3RRsCMTATswEAAAAAAAcBGwAxMAKRARgCEBAAAwFbAOAwEwMAAAAhEBIxAAAAATgWsQEAADEwETEBEwAAEAADBVuCIAAAAwEbAClwf7OhGwAxMBIQAAAAAbDTs4EbADEwEzEQEAABMFKxwRAAEAAAAQEbAAEwEqMBmwAgEAEBAAAAARAQMwEDACEwdrFBEAABMFK3T5uI8TATsQAAAAAAAAcNmwShMBOxARAAMRAAAwWbEqEQEAEAAAAREBCxAAAAATASsQAAABAQAgEBGgAhEBITBZsAIBAAAwGbAHEwE7OBGwAwAAAAAAAAATDTs4EbADAQAQAAAAABMBIBAQAAABAAAQAQAAAAAAMBEYAgAAABAAAAARASMAAAAAkwELEBEwABEBKzARsMcTATswAYACAAAAMBGwgxMBKzARsAMRAAowEbACEQAgAAAAAREBKxARoAITASsQAAABAQAAMBGQAhMBKzARsGYAAAAwEbAC0wdrOhGwBwMBIAAAAAATBWs4EbADEwG4EAAAABsFKxABAAMAAAAQEaACEQEKcHmwohEBChAAAAARAQAQEZAAEQEJAAAAAJMFu/L5sCITATsyASAAAAAAMFmwBpMBOzARoCMRAABwEbACEQAQEAAAARMBAxABAACTBysWEAABAQAAMBEAAhEBKTARsAAAAAAwUbAOEwU7OBGwAwMAAQAAAACTATkQAAACAwA7AAAAABMBIwAAAAAAAAAQAAAAAQAgMBGQAgAAAAAAAAAAAAAQAAACEQEDAAAAABMBK7B5sCMTATswEbACEQEh8NmwQxMBOzARsAMRASBwUbAiEwEgEBGQAREBCzARsAKTAasWAAABEwEhMBGwAgMBKTAxsAIAAAAwGbhCGwEzOBEwAwAAIAAAAAATBTMQEQAAAAAAAAEAAJMFIzABAAEBABAQETAAAQAAMBEwAgEAEBAAAAARAAAAAAACE4UDEBEQABMBKzB3uGMTATswkbCiEQECMHvwVxMBK3DR8OMRARswcbkKEwE7MAGQAhMBKzARsAITByswETADEwEjMBGwAhMBqzARtP4RAQkwcbhH0wV7MBGwA1MBIRARAAATBWswEbACEQEzEAAAABMF6zgQoAIBADAQEbACEwAgMHGwAgEAEBAAAAATAQsQERAAEwErAAAAAJMFazaVsAMTATsQAQACAAAAMBGwAwEAIBAAAAEAAAAwEbAKAwEQEAAAAREBAwAAAAITASMQAAADAAAAEAAAAAEAABAAkAIAAAAwETCGUwF7MBGwA1EBIQAAAAATATswEbACEQAQEAEAAhMBKxARAAIAAAAQEbACAQABMBGwAgEAEBABAAARASsQERACEwErAAAAAJMDKzARsAITATswAAACAAAAMBmwAxMBKxARsAMBAAAwEbACEwEhEAAAAgEBABAAAAATASsQEQACAQAgMBGwAhEBATARMAIAAAAwEbACEwM7MBGwAwEAIAAAAAATBTswEbACEQAQEAEAABMBKxQBAAABAAAQAYACAQAAMBGwAgEAEBAAAAATASMQERACkwULEBEwABMBK3BRsCMTATswAAAAAAAAMBGwAxMBKxARMAMBAQowEbACAQAgAAAAABEAABARoACTBSsQAAACAAAAEBGQABEBKRARsAAAAAAwEbACEyErMBGwAwEAIAAAAAATBSswEbACEwE7EBEgABMhKzIRgAITACgwEaACEQEKMBGSAhEBITARAAITASswEZAC0wMrEhEwAhMBKwA='), C = [], Rr = [];
    for (let i = 0; i < 11172; i++) (((bin.charCodeAt(i >> 3) >> (i & 7)) & 1) ? C : Rr).push(0xAC00 + i);
    const CS = Math.ceil(C.length / 4), RS = Math.ceil(Rr.length / 8), JS = Math.ceil((0xA000 - 0x4E00) / 6);
    const toR = cps => { const o = []; cps.forEach(c => { const l = o[o.length - 1]; if (l && c === l[1] + 1) l[1] = c; else o.push([c, c]); }); return o; };
    const R = { 'latin': [[0x0, 0x24F]], 'latin-ext': [[0x250, 0x52F]], 'jamo': [[0x1100, 0x11FF], [0x3000, 0x303F], [0x3130, 0x318F], [0xA960, 0xA97F], [0xD7B0, 0xD7FF], [0xFF00, 0xFFEF]], 'kana': [[0x3040, 0x30FF], [0x3190, 0x33FF]], 'marks': [[0x2000, 0x2BFF]] };
    for (let i = 0; i < 6; i++) R['cjk-' + (i + 1)] = [[0x4E00 + i * JS, Math.min(0x9FFF, 0x4E00 + (i + 1) * JS - 1)]];
    for (let i = 0; i < 4; i++) R['hangul-common-' + (i + 1)] = toR(C.slice(i * CS, (i + 1) * CS));
    for (let i = 0; i < 8; i++) R['hangul-rare-' + (i + 1)] = toR(Rr.slice(i * RS, (i + 1) * RS));
    const taken = []; Object.keys(R).forEach(k => R[k].forEach(r => taken.push(r))); taken.sort((a, b) => a[0] - b[0]);
    const sym = []; let cur = 0x20; taken.forEach(r => { if (r[0] > cur) sym.push([cur, r[0] - 1]); cur = Math.max(cur, r[1] + 1); }); if (cur <= 0x10FFFF) sym.push([cur, 0x10FFFF]);
    R.symbols = sym;
    const out = {}; Object.keys(R).forEach(k => { out[k] = R[k].map(p => p[0] === p[1] ? 'U+' + p[0].toString(16) : 'U+' + p[0].toString(16) + '-' + p[1].toString(16)).join(','); });
    return out;
  })();
  function vwFaceCss(f) {
    if (vwFaces[f.key]) return vwFaces[f.key];
    const css = f.slices.map(n => VW_RANGES[n] ? '@font-face{font-family:"' + f.family + '";font-weight:' + (f.weight || 400) + ';font-display:swap;src:url("' + VW_BASE + 'fonts/' + f.key + '/' + f.key + '-' + n + '.woff2") format("woff2");unicode-range:' + VW_RANGES[n] + '}' : '').join('');
    vwFaces[f.key] = css;
    return css;
  }
  /* 사이트가 글꼴 주소를 막았으면(securitypolicyviolation) 자주 쓰는 조각을 받아 FontFace 로 넣는다(데이터라 막히지 않는다) */
  const vwFF = {};
  document.addEventListener('securitypolicyviolation', e => {
    const u = String(e.blockedURI || ''); if (u.indexOf(VW_BASE + 'fonts/') !== 0) return;
    const m = /fonts\/([^/]+)\//.exec(u); if (!m || vwFF[m[1]]) return; vwFF[m[1]] = true;
    const f = (vwFonts || []).find(x => x.key === m[1]); if (!f) return;
    f.slices.filter(n => /^(latin|hangul-common|marks|jamo)/.test(n) && VW_RANGES[n]).forEach(async n => {
      try { const b = await (await fetch(VW_BASE + 'fonts/' + f.key + '/' + f.key + '-' + n + '.woff2')).arrayBuffer();
        const ff = new FontFace(f.family, b, { weight: String(f.weight || 400), unicodeRange: VW_RANGES[n] }); await ff.load(); document.fonts.add(ff); } catch (x) { }
    });
  });
  function vwCss() {
    const o = 'html:not(.mm-vw-off) ', A = '[data-mm-vw]', out = [];
    const f = VW.font && (vwFonts || []).find(x => x.key === VW.font);
    if (f) { out.push(vwFaceCss(f)); out.push(o + A + ',' + o + A + ' *:not(svg):not(svg *){font-family:"' + f.family + '",' + (/명조|바탕|궁서/.test((f.cat || '') + f.label) ? 'serif' : 'sans-serif') + '!important}'); }
    if (VW.size !== 100) {
      const k = (VW.size / 100).toFixed(3);
      out.push(o + A + '[data-mm-fz],' + o + A + ' [data-mm-fz]{font-size:calc(var(--mm-fz) * ' + k + ')!important}');
      out.push(o + A + '[data-mm-lh],' + o + A + ' [data-mm-lh]{line-height:calc(var(--mm-lh) * ' + k + ')!important}');
    }
    /* 굵기 · 굵은 글: 글꼴에 그 굵기 꼴이 진짜 있으면 font-weight, 없으면(보통 · 굵게 둘뿐 · 먼백업 묶음 글꼴은 한 꼴) 가까운 아래 꼴 + 나머지는 글자 테두리
       — 티팟(pretendard 한 꼴 · 나눔고딕 400/700/800 · 리디바탕 400)에서 슬라이더가 안 먹던 것 (뷰어앱 v12 와 같은 셈: 100 당 0.025em) */
    const se = n => (Math.max(0, n) / 100 * 0.025).toFixed(4) + 'em';
    let bodyD = 0;
    if (VW.wt) {
      const b = vwBase.body || 400;
      if (VW.wt <= b || vwMid(vwFam.body)) out.push(o + A + ',' + o + A + ' *:not(b):not(strong):not(svg):not(svg *){font-weight:' + VW.wt + '!important}');
      else { bodyD = VW.wt - b; out.push(o + A + ',' + o + A + ' *:not(b):not(strong):not(svg):not(svg *){font-weight:' + b + '!important;-webkit-text-stroke-width:' + se(bodyD) + '!important}'); }
    }
    const S = o + A + ' :is(b,strong),' + o + A + ' :is(b,strong) *';
    if (VW.bold) {
      if (vwMid(vwFam.strong)) out.push(S + '{font-weight:' + VW.bold + '!important' + (bodyD ? ';-webkit-text-stroke-width:' + se(bodyD) + '!important' : '') + '}');
      else { const b = VW.bold >= 700 ? 700 : 400; out.push(S + '{font-weight:' + b + '!important;-webkit-text-stroke-width:' + se(bodyD + VW.bold - b) + '!important}'); }
    } else if (bodyD) out.push(S + '{-webkit-text-stroke-width:' + se(bodyD) + '!important}');
    return out.join('\n');
  }
  /* 글꼴에 중간 굵기가 진짜 있는지 — 캔버스 글 폭으로(굵기마다 꼴이 다르면 폭이 다르다). 글꼴을 다 받은 뒤의 값만 기억 */
  function vwMid(fam) {
    if (!fam) return true;
    if (fam in vwMidC) return vwMidC[fam];
    let res = true;
    try {
      const c = document.createElement('canvas').getContext('2d');
      const w = wt => { c.font = wt + ' 40px ' + fam; return c.measureText('가나다라마 굵은 글 Bold WWW 0123').width; };
      res = Math.abs(w(800) - w(700)) > 0.25 || Math.abs(w(500) - w(400)) > 0.25;
    } catch (e) { }
    try { if (!document.fonts || document.fonts.status === 'loaded') vwMidC[fam] = res; } catch (e) { }
    return res;
  }
  /* 지금 채팅 글의 글꼴(본문 · 굵은 글)과 본문 굵기 — 그 굵기 꼴들을 먼저 받아 둔다 */
  async function vwFamRead() {
    let ms = []; try { ms = msgNodes(); } catch (e) { }
    const H = document.documentElement; H.classList.add('mm-vw-off');
    let body = null, strong = null;
    for (const n of ms) {
      if (!strong) strong = n.querySelector('b,strong');
      if (!body) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { const p = t.parentElement; if (t.nodeValue.trim() && p && !p.closest('b,strong')) { body = p; break; } } }
      if (body && strong) break;
    }
    const cs = body ? getComputedStyle(body) : null;
    vwBase.body = cs ? (parseInt(cs.fontWeight, 10) || 400) : 400;
    const f = VW.font && (vwFonts || []).find(x => x.key === VW.font);
    vwFam.body = f ? '"' + f.family + '"' : (cs ? cs.fontFamily : '');
    vwFam.strong = f ? vwFam.body : (strong ? getComputedStyle(strong).fontFamily : vwFam.body);
    H.classList.remove('mm-vw-off');
    if (document.fonts) {
      const fams = Array.from(new Set([vwFam.body, vwFam.strong].filter(Boolean)));
      try { await Promise.all(fams.flatMap(fm => [400, 500, 700, 800].map(w => document.fonts.load(w + ' 40px ' + fm, '가나다 Bold').catch(() => null)))); } catch (e) { }
    }
  }
  /* 글이 든 요소마다 원래 크기 · 줄 높이를 재 둔다 — 잴 때는 배율을 잠깐 끈다(새 글이 이미 키운 부모를 물려받아 두 번 커지지 않게) */
  function vwMeasure(roots) {
    const todo = [];
    roots.forEach(r => { [r].concat(Array.from(r.querySelectorAll('*'))).forEach(e => {
      if (e.hasAttribute('data-mm-fz') || /^(svg|path|img|video|canvas|script|style|button|input|textarea)$/i.test(e.tagName)) return;
      for (const c of e.childNodes) if (c.nodeType === 3 && c.nodeValue.trim()) { todo.push(e); break; }
    }); });
    if (!todo.length) return;
    const H = document.documentElement; H.classList.add('mm-vw-off');
    const got = todo.map(e => { const cs = getComputedStyle(e); return [e, cs.fontSize, cs.lineHeight]; });
    got.forEach(([e, fz, lh]) => { e.style.setProperty('--mm-fz', fz); e.setAttribute('data-mm-fz', ''); if (lh && lh !== 'normal') { e.style.setProperty('--mm-lh', lh); e.setAttribute('data-mm-lh', ''); } });
    H.classList.remove('mm-vw-off');
  }
  /* pend 가 있으면(새로 그려진 것만) — 응답이 흘러나오는 동안 매 장면 모든 응답을 다시 훑지 않게: 새 응답 상자 + 응답 안에 새로 붙은 요소만 잰다 */
  function vwMark(pend) {
    let ms = []; try { ms = msgNodes(); } catch (e) { ms = []; }
    const fresh = [];
    ms.forEach(n => { if (!n.hasAttribute('data-mm-vw')) { n.setAttribute('data-mm-vw', ''); fresh.push(n); } });
    if (VW.size === 100) return;
    if (!pend) { vwMeasure(ms); return; }
    const roots = fresh.slice();
    pend.forEach(e => { if (!e.isConnected) return; const m = e.closest('[data-mm-vw]'); if (m && fresh.indexOf(m) < 0) roots.push(e); });
    vwMeasure(roots);
  }
  async function vwApply() {
    if (!vwOn()) {
      const st = document.getElementById('mm-vw-style'); if (st) st.remove();
      if (vwObs) { vwObs.disconnect(); vwObs = null; }
      document.querySelectorAll('[data-mm-vw]').forEach(n => n.removeAttribute('data-mm-vw'));
      return;
    }
    if (VW.font) await vwFontList();
    vwMark();
    vwStyle().textContent = vwCss();
    if (VW.wt || VW.bold) {
      await vwFamRead();
      if (!vwOn()) return;
      vwStyle().textContent = vwCss();
      if (!vwFontsHooked && document.fonts) { vwFontsHooked = true; document.fonts.addEventListener('loadingdone', () => { if (vwOn() && (VW.wt || VW.bold) && document.getElementById('mm-vw-style')) vwStyle().textContent = vwCss(); }); }
    }
    if (!vwObs && document.body) {
      vwObs = new MutationObserver(recs => {
        let any = false;
        recs.forEach(r => {
          if (host && (r.target === host || host.contains(r.target))) return;
          if (r.removedNodes.length) any = true;
          r.addedNodes.forEach(n => { any = true; const e = n.nodeType === 1 ? n : n.parentElement; if (e) vwPend.add(e); });
        });
        if (!any || vwRaf) return;
        vwRaf = requestAnimationFrame(() => { vwRaf = 0; const p = vwPend; vwPend = new Set(); if (vwOn()) vwMark(p); });
      });
      vwObs.observe(document.body, { childList: true, subtree: true });
    }
  }
  function vwGear() {
    const b = btn('', () => vwPanel(), 'vwg' + (vwOn() ? ' on' : ''));
    b.innerHTML = '<svg class="vi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg><span class="gi-t">뷰어 설정</span>';
    b.title = '뷰어 설정 — 이 사이트 채팅 글의 글꼴 · 글자 크기 · 굵기'; b.setAttribute('aria-label', '뷰어 설정');
    return b;
  }
  async function vwPanel() {
    ui(); clearTimeout(hideT);
    try { if (!clipNow) clipNow = capture(); } catch (e) { }   /* 돌아가기 — 슬라이더를 만지면 페이지 선택이 풀리니 고른 글을 먼저 담아 둔다(탭 바꿀 때처럼) */
    box.innerHTML = ''; box.className = 'bar lb';
    const top = row(); top.appendChild(el2('span', 'mark')); top.appendChild(el2('span', 'vw-ttl', '뷰어 설정')); top.appendChild(el2('span', 'sp'));
    if (lastRect) top.appendChild(btn('돌아가기', () => show(lastRect, lastRanged, true), 'chip'));
    top.appendChild(btn('✕', hide, 'x'));
    let known = 0; try { known = msgNodes().length; } catch (e) { }
    row('dimrow').appendChild(el2('span', 'dim2', known ? '이 사이트의 채팅 글에만 — 사이트 머리 · 입력칸은 그대로'
      : '이 사이트는 아직 응답 상자를 몰라요 — 라벨의 「응답 단위」 로 한 번 알려 주면 채팅 글에 적용돼요'));
    const fr = row('vw-r'); fr.appendChild(el2('span', 'lab', '글꼴'));
    const sel = document.createElement('select'); sel.setAttribute('aria-label', '글꼴'); sel.dataset.vw = 'font';
    const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
    add('', '사이트 그대로');
    (await vwFontList()).forEach(f => add(f.key, f.label + (f.cat ? ' · ' + f.cat : '')));
    sel.value = VW.font || '';
    sel.addEventListener('change', () => { VW.font = sel.value; vwSave(); vwApply(); vwGearPaint(); });
    fr.appendChild(sel);
    const slider = (lab, key, min, max, step, fmt) => {
      const r = row('vw-r'); r.appendChild(el2('span', 'lab', lab));
      const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.dataset.vw = key; i.setAttribute('aria-label', lab);
      i.value = key === 'size' ? VW.size : (VW[key] || min);
      const v = el2('span', 'vv', fmt(+i.value));
      i.addEventListener('input', () => { const n = +i.value; VW[key] = key === 'size' ? n : (n <= min ? 0 : n); v.textContent = fmt(n); vwApply(); vwGearPaint(); });
      i.addEventListener('change', vwSave);
      ['pointerdown', 'mousedown', 'touchstart'].forEach(t => i.addEventListener(t, e => e.stopPropagation()));
      r.appendChild(i); r.appendChild(v);
    };
    slider('글자 크기', 'size', 80, 160, 5, n => n + '%');
    slider('굵기', 'wt', 250, 900, 50, n => n <= 250 ? '사이트' : String(n));
    slider('굵은 글', 'bold', 450, 900, 50, n => n <= 450 ? '사이트' : String(n));
    const a = row(); a.appendChild(el2('span', 'sp'));
    a.appendChild(btn('기본으로', () => { VW = Object.assign({}, VW0); vwSave(); vwApply(); vwPanel(); }, 'chip'));
    box.hidden = false;
    if (lastRect) place(lastRect); else { box.style.left = '12px'; box.style.top = '12px'; }
  }
  function vwGearPaint() { if (!box) return; const g = box.querySelector('button.vwg'); if (g) g.classList.toggle('on', vwOn()); }
  vwLoad();
})();
