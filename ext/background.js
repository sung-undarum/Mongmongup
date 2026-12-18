/* 먼백업 확장 — 백그라운드
   · 등록한 AI 사이트에 content.js 를 건다
   · 바로 내보내기: 오프스크린 문서에서 그리고 다운로드
   · 편집: 팝업 창으로 편집기 · 사이트로: 발췌짤 사이트(또는 확장 안 편집기) 열기
   · 오프스크린은 chrome.storage 를 못 쓰므로 저장소 요청을 여기서 받는다 */
const DEFAULT_EXT = {
  enabled: true, quickTheme: '', quickPick: true, favList: [], quickScale: 2,
  sites: ['https://crack.wrtn.ai/*', 'https://rofan.ai/*', 'https://*.rofan.ai/*', 'https://zeta-ai.io/*', 'https://babechat.ai/*',
    'https://character.ai/*', 'https://janitorai.com/*', 'https://teapotchat.com/*'],
  siteUrl: 'https://sung-undarum.github.io/Mongmongup/',
  labels: { quick: true, text: true, edit: true, site: true, range: true }
};
const STATIC_BRIDGE = /^https:\/\/sung-undarum\.github\.io\/Mongmongup\//;

async function extSettings() {
  const o = await chrome.storage.local.get('settings');
  const s = (o.settings && o.settings.ext) || {};
  return Object.assign({}, DEFAULT_EXT, s, { labels: Object.assign({}, DEFAULT_EXT.labels, s.labels || {}) });
}

/* ---------- 콘텐츠 스크립트 등록 ---------- */
async function registerScripts() {
  const X = await extSettings();
  try { await chrome.scripting.unregisterContentScripts({ ids: ['mm-ai', 'mm-bridge'] }); } catch (e) { /* none yet */ }
  const ok = [];
  for (const m of (X.enabled ? X.sites : [])) {
    try { if (await chrome.permissions.contains({ origins: [m] })) ok.push(m); } catch (e) { /* bad pattern */ }
  }
  const scripts = [];
  if (ok.length) scripts.push({ id: 'mm-ai', matches: ok, js: ['ext/tools.js', 'ext/content.js'], runAt: 'document_idle', allFrames: true, persistAcrossSessions: true });   /* 틀 안(웨일 사이드바 등)에 뜬 채팅에도 */
  if (X.siteUrl && !STATIC_BRIDGE.test(X.siteUrl)) {
    try {
      const u = new URL(X.siteUrl);
      const pat = u.origin + '/*';
      if (await chrome.permissions.contains({ origins: [pat] })) scripts.push({ id: 'mm-bridge', matches: [pat], js: ['ext/bridge.js'], runAt: 'document_start', persistAcrossSessions: true });
    } catch (e) { /* not a url */ }
  }
  if (scripts.length) {
    try { await chrome.scripting.registerContentScripts(scripts); } catch (e) { console.warn('register', e); }
  }
}

/* 이미 열려 있던 탭에도 — 확장앱을 새로 깔거나 다시 읽으면 열린 탭에는 스크립트가 없어(또는 연결이 끊겨) 새로 고치기 전까지
   글을 긁어도 라벨이 뜨지 않았다. 등록한 사이트의 열린 탭에 바로 건다 (같은 판이 이미 살아 있으면 스크립트가 알아서 물러남) */
async function injectOpenTabs() {
  const X = await extSettings();
  if (!X.enabled) return;
  const pats = [];
  for (const m of X.sites) { try { if (await chrome.permissions.contains({ origins: [m] })) pats.push(m); } catch (e) { /* bad pattern */ } }
  if (!pats.length) return;
  let tabs = [];
  try { tabs = await chrome.tabs.query({ url: pats }); } catch (e) { return; }
  for (const t of tabs) {
    if (!t.id || t.discarded) continue;
    try { await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, files: ['ext/tools.js', 'ext/content.js'] }); } catch (e) { /* 막힌 탭 */ }
  }
}

/* ---------- 오프스크린 ---------- */
let offReady = null;
async function ensureOffscreen() {
  if (offReady) return offReady;
  offReady = (async () => {
    const has = chrome.offscreen.hasDocument ? await chrome.offscreen.hasDocument() : false;
    if (!has) {
      await chrome.offscreen.createDocument({ url: 'ext/offscreen.html', reasons: ['DOM_PARSER', 'BLOBS'], justification: '발췌 글을 그려 PNG 이미지로 만듭니다' });
    }
    for (let i = 0; i < 40; i++) {
      const r = await chrome.runtime.sendMessage({ type: 'mm-ping' }).catch(() => null);
      if (r && r.ok) return true;
      await new Promise(r2 => setTimeout(r2, 150));
    }
    return true;
  })();
  try { return await offReady; } catch (e) { offReady = null; throw e; }
}
async function toOffscreen(msg) {
  await ensureOffscreen();
  const r = await chrome.runtime.sendMessage(msg);
  if (r && r.error) throw new Error(r.error);
  return r;
}

/* ---------- 클립 ---------- */
async function saveClip(clip) {
  const id = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await chrome.storage.local.set({ ['clip:' + id]: Object.assign({ t: Date.now() }, clip) });
  const all = await chrome.storage.local.get(null);
  const clips = Object.keys(all).filter(k => k.startsWith('clip:')).sort((a, b) => (all[b].t || 0) - (all[a].t || 0));
  if (clips.length > 20) await chrome.storage.local.remove(clips.slice(20));
  return id;
}
async function openEditor(clip, prof) {
  const X = await extSettings();
  const id = await saveClip(clip);
  /* 편집 창은 사이트를 팝업(모바일 화면)으로 연다 — 사이트만 고친 판은 확장앱을 다시 깔지 않아도 바로 쓰임. 사이트 주소가 없으면 확장 안 편집기 */
  const url = X.siteUrl ? X.siteUrl.replace(/#.*$/, '') + '#clip=' + id + '&popup' + (prof ? '&prof=' + encodeURIComponent(prof) : '')
    : chrome.runtime.getURL('index.html?mode=popup&clip=' + id + (prof ? '&prof=' + encodeURIComponent(prof) : ''));
  await chrome.windows.create({ url, type: 'popup', width: 480, height: 860 });
}
/* 텍스트 발췌: 텍스트 발췌기 탭으로 (사이트 주소가 있으면 사이트, 없으면 확장 안 편집기) */
async function openText(clip) {
  const X = await extSettings();
  const id = await saveClip(Object.assign({}, clip, { mode: 'text' }));
  const url = X.siteUrl ? X.siteUrl.replace(/#.*$/, '') + '#clip=' + id + '&tx' : chrome.runtime.getURL('index.html?tx=1&clip=' + id);
  await openTab(url);
}
/* 새 탭은 보통 창에 (편집 창 같은 팝업 창에서 불러도) — 그 창을 앞으로 */
async function openTab(url) {
  let wid;
  try { const w = await chrome.windows.getLastFocused({ windowTypes: ['normal'] }); if (w && w.id != null) wid = w.id; } catch (e) { wid = undefined; }
  let t;
  try { t = await chrome.tabs.create(wid != null ? { url, windowId: wid } : { url }); } catch (e) { t = await chrome.windows.create({ url, type: 'normal' }).then(w => w.tabs && w.tabs[0]); }
  try { if (t && t.windowId != null) await chrome.windows.update(t.windowId, { focused: true }); } catch (e) { }
  return t;
}
async function openSite(clip) {
  const X = await extSettings();
  const id = await saveClip(clip);
  const url = X.siteUrl ? X.siteUrl.replace(/#.*$/, '') + '#clip=' + id : chrome.runtime.getURL('index.html?clip=' + id);
  await openTab(url);
}

/* 다운로드 안의 먼백업_이미지 / 먼백업_텍스트 폴더로. 한글 파일 이름을 거절하는 환경이 있다 — 그러면 영문 이름으로 */
const DIRS = { img: '먼백업_이미지', txt: '먼백업_텍스트' };
async function saveDownload(f, i, kind) {
  const clean = f.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_'), dir = DIRS[kind] || DIRS.img;
  const ext = (/\.[a-z0-9]+$/i.exec(clean) || ['.png'])[0];
  const tries = [dir + '/' + clean, clean, 'mongmongup/mongmongup_' + Date.now().toString(36) + '_' + i + ext];
  for (const name of tries) {
    try { return await chrome.downloads.download({ url: f.url, filename: name, saveAs: false, conflictAction: 'uniquify' }); }
    catch (e) { /* next */ }
  }
  throw new Error('다운로드를 시작하지 못했습니다');
}

/* ---------- 새 버전 알림 ----------
   압축해제로 깐 확장은 저절로 바뀌지 않는다 — 사이트(먼백업 페이지)에 올라간 manifest.json 과 견줘서 새 판이 있으면 알린다 */
const UPD_URL = 'https://sung-undarum.github.io/Mongmongup/';
const verNum = v => String(v || '0').split('.').map(n => parseInt(n, 10) || 0);
const verNewer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function checkUpdate(force) {
  const o = await chrome.storage.local.get('local:update'), u = o['local:update'] || {};
  /* 30분 안에 본 것이면 그대로 — 그래도 아이콘 NEW 는 다시 건다(브라우저를 다시 켜면 아이콘 표시가 지워진다) */
  if (!force && u.t && Date.now() - u.t < 30 * 60e3 && u.mine === chrome.runtime.getManifest().version) { await updBadge(u); return u; }
  let latest = u.latest || '';
  try { const r = await fetch(UPD_URL + 'manifest.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) latest = (await r.json()).version || latest; } catch (e) { /* 오프라인 */ }
  const mine = chrome.runtime.getManifest().version;
  /* seen: 팝업에서 본 판(아이콘의 NEW 를 지움) · hide: ✕ 로 닫은 판(알림을 다시 띄우지 않음) — 더 새 판이 나오면 다시 */
  const v = { t: Date.now(), latest, mine, newer: !!latest && verNewer(latest, mine), seen: u.seen || '', hide: u.hide || '' };
  await chrome.storage.local.set({ 'local:update': v });
  await updBadge(v);
  return v;
}
async function updBadge(v) {
  const on = !!(v && v.newer && v.seen !== v.latest && v.hide !== v.latest);
  try { await chrome.action.setBadgeText({ text: on ? 'NEW' : '' }); if (on) await chrome.action.setBadgeBackgroundColor({ color: '#30d158' }); } catch (e) { }
}
/* 알림을 봤다(seen) · 닫았다(hide) */
async function updMark(k) {
  const o = await chrome.storage.local.get('local:update'), u = o['local:update'] || {};
  if (!u.latest) return u;
  u[k] = u.latest; if (k === 'hide') u.seen = u.latest;
  await chrome.storage.local.set({ 'local:update': u });
  await updBadge(u);
  return u;
}
let analyzeFresh = 0;
/* ---------- 메시지 ---------- */
async function handle(msg, sender) {
  switch (msg && msg.type) {
    case 'store-get': { const o = await chrome.storage.local.get(msg.k); return o[msg.k]; }
    case 'store-all': return chrome.storage.local.get(null);
    case 'store-set': await chrome.storage.local.set(msg.items || {}); return true;
    case 'store-del': await chrome.storage.local.remove(msg.k); return true;
    case 'sites-changed': await registerScripts(); return true;
    case 'labels': {
      const X = await extSettings();
      let up = null; try { up = await checkUpdate(false); } catch (e) { up = null; }
      return { enabled: X.enabled, labels: X.labels, pick: X.quickPick !== false, favs: X.favList || [], quickTheme: X.quickTheme || '', look: X.labelLook === 'light' ? 'light' : (X.labelLook === 'dark' && X.lookV === 1) ? 'dark' : 'auto', update: up && up.newer && up.hide !== up.latest ? up.latest : '' };
    }
    case 'update-check': return await checkUpdate(!!msg.force);
    case 'update-seen': return await updMark('seen');
    case 'update-dismiss': return await updMark('hide');
    case 'open-update': await updMark('seen'); await chrome.tabs.create({ url: chrome.runtime.getURL('index.html?mode=manage#update') }); return true;
    case 'plan': {   /* 긴 글이면 어디서 나눌지 미리 재 본다 */
      const X = await extSettings();
      const clip = Object.assign({}, msg.clip, { theme: msg.theme || X.quickTheme || '' });
      await toOffscreen({ type: 'mm-reload' });
      return await toOffscreen({ type: 'mm-plan', clip });
    }
    case 'quick': {
      const X = await extSettings();
      const clip = Object.assign({}, msg.clip, { theme: msg.theme || X.quickTheme || '' });
      await toOffscreen({ type: 'mm-reload' });
      if (!msg.noMissing) {
        const a = await toOffscreen({ type: 'mm-analyze', clip });
        if (a && a.avatar && a.missing && a.missing.length) return { need: 'choice', missing: a.missing, themeName: a.themeName };
      }
      const files = await toOffscreen({ type: 'mm-render', clip, noMissing: !!msg.noMissing, scale: X.quickScale || 2, doc: Array.isArray(msg.breaks) ? { breaks: msg.breaks } : null });
      /* 관리 화면에서 고른 폴더가 있으면 거기에 (권한이 살아 있을 때) — 아니면 다운로드/먼백업_이미지 */
      let where = null;
      let dirPerm = '';
      try { const r = await toOffscreen({ type: 'mm-savedir', kind: 'img', files: files || [] }); if (r && r.ok) where = r.label; else if (r && r.reason === 'perm') dirPerm = r.name || '고른 폴더'; } catch (e) { where = null; }
      if (!where) { let i = 0; for (const f of (files || [])) await saveDownload(f, ++i, 'img'); where = '다운로드/' + DIRS.img; }
      /* 라벨에 작게 보여 줄 첫 장 */
      let thumb = '';
      try { thumb = (await toOffscreen({ type: 'mm-thumb', url: (files && files[0] && files[0].url) || '', max: 260 })) || ''; } catch (e) { thumb = ''; }
      return { ok: true, n: (files || []).length, where, dirPerm, thumb, w: files && files[0] && files[0].w, h: files && files[0] && files[0].h };
    }
    /* 스크린샷: 라벨 · 도구 막대가 만든 복제본을 오프스크린에서 그림으로(먼백업 글꼴을 심어) → 바로 내보내기와 같은 곳에 저장 */
    case 'shot': {
      const X = await extSettings();
      const files = await toOffscreen({ type: 'mm-shot', html: msg.html, width: msg.width, bg: msg.bg, photo: msg.photo || '', vis: +msg.vis || 0, vpad: +msg.vpad || 0, fontCss: String(msg.fontCss || ''), name: msg.name, scale: X.quickScale || 2 });
      if (!Array.isArray(files) || !files.length) return { ok: false, error: '그리지 못했습니다' };
      let where = null, dirPerm = '';
      try { const r = await toOffscreen({ type: 'mm-savedir', kind: 'img', files }); if (r && r.ok) where = r.label; else if (r && r.reason === 'perm') dirPerm = r.name || '고른 폴더'; } catch (e) { where = null; }
      if (!where) { let i = 0; for (const f of files) await saveDownload(f, ++i, 'img'); where = '다운로드/' + DIRS.img; }
      let thumb = '';
      try { thumb = (await toOffscreen({ type: 'mm-thumb', url: files[0].url, max: 260 })) || ''; } catch (e) { thumb = ''; }
      return { ok: true, where, dirPerm, thumb, w: files[0].w, h: files[0].h };
    }
    /* 선택 범위 삭제 동안: 사이트의 기본 확인창(confirm)에 미리 ‘예’ — 페이지 쪽(MAIN)에서만 바꿀 수 있다. 끝나면 되돌린다 */
    case 'main-confirm': {
      const tabId = sender && sender.tab && sender.tab.id;
      if (tabId == null) return false;
      await chrome.scripting.executeScript({
        target: { tabId, frameIds: [sender.frameId || 0] }, world: 'MAIN', args: [!!msg.on],
        func: on => { try { if (on) { if (!window.__mmConfirm0) window.__mmConfirm0 = window.confirm; window.confirm = () => true; } else if (window.__mmConfirm0) { window.confirm = window.__mmConfirm0; delete window.__mmConfirm0; } } catch (e) { } }
      });
      return true;
    }
    case 'open-manage': await chrome.tabs.create({ url: chrome.runtime.getURL('index.html?mode=manage#' + (msg.hash === 'rules' ? 'rules' : 'save')) }); return true;
    /* 텍스트 탭의 바로 내보내기: 바로 내보내기 설정으로 파일을 만들어 고른 폴더 / 다운로드/먼백업_텍스트 */
    case 'tx-quick': {
      await toOffscreen({ type: 'mm-reload' });
      const r = await toOffscreen({ type: 'mm-txquick', clip: msg.clip });
      if (!r || r.error || !r.files || !r.files.length) return { ok: false, error: (r && r.error) || '글을 만들지 못했습니다' };
      let where = null, dirPerm = '';
      try { const s = await toOffscreen({ type: 'mm-savedir', kind: 'txt', files: r.files }); if (s && s.ok) where = s.label; else if (s && s.reason === 'perm') dirPerm = s.name || '고른 폴더'; } catch (e) { where = null; }
      if (!where) { let i = 0; for (const f of r.files) await saveDownload(f, ++i, 'txt'); where = '다운로드/' + DIRS.txt; }
      return { ok: true, where, dirPerm, name: r.files[0].name, fmt: r.fmt, preset: r.preset, preview: r.preview, paras: r.paras, chars: r.chars };
    }
    /* 텍스트 탭의 편집: 처리 옵션부터 펴 놓은 텍스트 발췌 창 (바로 내보내기 설정을 여기서 정한다) */
    case 'tx-edit': {
      const id = await saveClip(Object.assign({}, msg.clip, { mode: 'text' }));
      const X = await extSettings();
      const url = X.siteUrl ? X.siteUrl.replace(/#.*$/, '') + '#clip=' + id + '&tx&txq&popup' : chrome.runtime.getURL('index.html?tx=1&txq=1&clip=' + id);
      await chrome.windows.create({ url, type: 'popup', width: 1180, height: 880 });
      return true;
    }
    case 'save-files': { let i = 0; for (const f of (msg.files || [])) await saveDownload(f, ++i, msg.kind === 'txt' ? 'txt' : 'img'); return { ok: true }; }
    case 'edit': await openEditor(Object.assign({}, msg.clip, msg.theme ? { theme: msg.theme } : {}), msg.prof || ''); return true;
    case 'text': await openText(msg.clip); return true;
    case 'close-window': { if (sender && sender.tab && sender.tab.windowId != null) { const w = await chrome.windows.get(sender.tab.windowId); if (w && w.type === 'popup') await chrome.windows.remove(sender.tab.windowId); } return true; }
    case 'open-site': await openSite(Object.assign({}, msg.clip, msg.theme ? { theme: msg.theme } : {})); return true;
    /* 라벨의 프로필 줄: 글에서 찾은 화자 · 프사 (고른 ★ 테마 기준) */
    case 'analyze': {
      const X = await extSettings();
      const clip = Object.assign({}, msg.clip, { theme: msg.theme || X.quickTheme || '' });
      if (!analyzeFresh || Date.now() - analyzeFresh > 20000) { await toOffscreen({ type: 'mm-reload' }); analyzeFresh = Date.now(); }
      return await toOffscreen({ type: 'mm-analyze', clip, chips: true });
    }
    /* 텍스트 발췌: 사이트마다 마지막으로 쓴 유저 이름 */
    /* 사이트마다 내 이름, 방(주소)마다 고쳐 쓴 방제 · 캐릭터 */
    case 'txmeta-get': {
      const o = await chrome.storage.local.get('local:txmeta'); const m = (o['local:txmeta'] || {})[msg.host] || {};
      return { user: m.user || '', room: (msg.room && m.rooms && m.rooms[msg.room]) || null };
    }
    case 'txmeta-set': {
      const o = await chrome.storage.local.get('local:txmeta'); const all = o['local:txmeta'] || {};
      const m = all[msg.host] = Object.assign({ rooms: {} }, all[msg.host] || {});
      if (msg.user) m.user = msg.user;
      m.t = Date.now();
      if (msg.room && (msg.title != null || msg.char != null || msg.roomUser)) {
        const r = m.rooms[msg.room] = Object.assign({}, m.rooms[msg.room] || {});
        if (msg.title != null) r.title = msg.title;
        if (msg.char != null) r.char = msg.char;
        /* 방마다 내 이름 — 직접 고쳐 쓴 적이 있으면 그 뒤로는 화면 · 방 정보보다 앞선다 */
        if (msg.roomUser) { r.user = msg.roomUser; if (msg.userTyped) r.userTyped = true; }
        r.t = Date.now();
        const ks = Object.keys(m.rooms).sort((a, b) => (m.rooms[b].t || 0) - (m.rooms[a].t || 0));
        ks.slice(300).forEach(k => { delete m.rooms[k]; });
      }
      await chrome.storage.local.set({ 'local:txmeta': all }); return true;
    }
    /* 사이트 규칙: 처음 온 채팅 사이트에서 알려 준 대로 (동기화 · 깃헙 백업에 같이 간다) */
    case 'rule-get': {
      const o = await chrome.storage.local.get(['siterules', 'local:ruleskip']);
      const rules = (o.siterules && o.siterules.rules) || {}, sk = o['local:ruleskip'] || {};
      return { rule: rules[msg.host] || null, skip: !!sk[msg.host] };
    }
    case 'rule-set': {
      const o = await chrome.storage.local.get('siterules');
      const v = Object.assign({ rules: {} }, o.siterules || {}); v.rules = Object.assign({}, v.rules || {});
      if (msg.rule) v.rules[msg.host] = msg.rule; else delete v.rules[msg.host];
      v.t = Date.now();
      await chrome.storage.local.set({ siterules: v }); return true;
    }
    /* 본문 사진: 페이지가 못 받은 사진(사진 서버가 다른 곳) — 긴 변 1600 까지 줄여 data: 로 */
    /* 스크린샷에 심을 사이트 글꼴 — 페이지에서 못 받은 것만(다른 곳 글꼴 서버) */
    case 'font-fetch': {
      const u = String(msg.url || '');
      if (!/^https?:\/\//.test(u)) return { error: 'url' };
      const r = await fetch(u, { credentials: 'omit' });
      if (!r.ok) return { error: 'HTTP ' + r.status };
      const b = await r.blob();
      if (b.size > 6e6) return { error: 'big' };
      const by = new Uint8Array(await b.arrayBuffer()); let bin = '';
      for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000));
      const mime = /^font\/(woff2|woff|ttf|otf)$/.test(msg.mime || '') ? msg.mime : 'font/woff2';
      return { data: 'data:' + mime + ';base64,' + btoa(bin) };
    }
    case 'img-fetch': {
      const u = String(msg.url || '');
      if (!/^https?:\/\//.test(u)) return { error: 'url' };
      const r = await fetch(u, { credentials: 'omit' });
      if (!r.ok) return { error: 'HTTP ' + r.status };
      const b = await r.blob();
      if (!/^image\//.test(b.type)) return { error: 'not image' };
      const bm = await createImageBitmap(b), s = Math.min(1, 1600 / Math.max(bm.width, bm.height));
      const c = new OffscreenCanvas(Math.max(1, Math.round(bm.width * s)), Math.max(1, Math.round(bm.height * s)));
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      const out = await c.convertToBlob(/png|webp|gif/.test(b.type) ? { type: 'image/png' } : { type: 'image/jpeg', quality: 0.9 });
      const by = new Uint8Array(await out.arrayBuffer()); let bin = '';
      for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000));
      return { data: 'data:' + out.type + ';base64,' + btoa(bin), w: c.width, h: c.height };
    }
    case 'rule-skip': { const o = await chrome.storage.local.get('local:ruleskip'); const sk = o['local:ruleskip'] || {}; sk[msg.host] = true; await chrome.storage.local.set({ 'local:ruleskip': sk }); return true; }
    default: return undefined;
  }
}
chrome.runtime.onMessage.addListener(function (msg, sender, send) {
  if (!msg || !msg.type || /^mm-/.test(msg.type)) return false;   /* mm-* 는 오프스크린 몫 */
  handle(msg, sender).then(send, e => send({ error: String(e && e.message || e) }));
  return true;
});

/* ---------- 우클릭 메뉴 (등록 안 한 사이트에서도) ---------- */
function grabSelection() {
  const sel = getSelection();
  if (!sel || sel.isCollapsed) return null;
  const div = document.createElement('div');
  for (let i = 0; i < sel.rangeCount; i++) div.appendChild(sel.getRangeAt(i).cloneContents());
  let html = '';
  try { html = div.innerHTML.length < 6e6 ? div.innerHTML : ''; } catch (e) { html = ''; }
  let out = '';
  (function walk(n) {
    if (n.nodeType === 3) { out += n.nodeValue.replace(/\s+/g, ' '); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName;
    if (/^(SCRIPT|STYLE|BUTTON|SVG|NOSCRIPT)$/.test(t)) return;
    if (t === 'BR') { out += '\n'; return; }
    const block = /^(P|DIV|LI|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR|PRE)$/.test(t);
    if (block && out && !/\n$/.test(out)) out += '\n';
    const it = t === 'EM' || t === 'I';
    if (it) out += '*';
    n.childNodes.forEach(walk);
    if (it) out += '*';
    if (block && !/\n$/.test(out)) out += '\n';
  })(div);
  return { text: out.replace(/\*\s*\*/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), html: html, title: document.title, url: location.href };
}
chrome.contextMenus.onClicked.addListener(async function (info, tab) {
  let clip = { text: info.selectionText || '', title: tab && tab.title || '' };
  try {
    const r = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: grabSelection });
    if (r && r[0] && r[0].result && r[0].result.text) clip = r[0].result;
  } catch (e) { /* page refuses scripts — plain selection text it is */ }
  const qt = /^mm-q:/.test(info.menuItemId) ? info.menuItemId.slice(5) : '';
  if (info.menuItemId === 'mm-quick' || qt) {
    const res = await handle({ type: 'quick', clip, noMissing: true, theme: qt }).catch(e => ({ error: e.message }));
    if (res && res.error) console.warn(res.error);
  } else if (info.menuItemId === 'mm-site') openSite(clip);
  else if (info.menuItemId === 'mm-text') openText(clip);
  else openEditor(clip);
});

/* 우클릭 메뉴 — ★ 테마 고르기를 켜 두면 ‘테마 골라 내보내기’ 아래에 별표 테마들 */
let menuSig = '';
async function buildMenus(force) {
  const X = await extSettings();
  const favs = X.quickPick !== false ? (X.favList || []) : [];
  const sig = JSON.stringify(favs);
  if (!force && sig === menuSig) return;
  menuSig = sig;
  await new Promise(r => chrome.contextMenus.removeAll(r));
  chrome.contextMenus.create({ id: 'mm-edit', title: '먼백업: 발췌 이미지 편집', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'mm-quick', title: '먼백업: 바로 내보내기', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'mm-text', title: '먼백업: 텍스트 발췌', contexts: ['selection'] });
  if (favs.length) {
    chrome.contextMenus.create({ id: 'mm-qpick', title: '먼백업: 테마 골라 내보내기', contexts: ['selection'] });
    favs.forEach(f => chrome.contextMenus.create({ id: 'mm-q:' + f.id, parentId: 'mm-qpick', title: '★ ' + f.name, contexts: ['selection'] }));
  }
  chrome.contextMenus.create({ id: 'mm-site', title: '먼백업: 발췌짤 사이트로', contexts: ['selection'] });
}
/* 예전 기본 사이트에 있던 범용 AI(ChatGPT · Claude · Gemini)는 저장된 목록에서도 한 번 뺀다 (사이트 · 편집기의 settingsMigrate 와 같은 표시 sitesV) */
async function dropSites() {
  const o = await chrome.storage.local.get('settings'); const S = o.settings;
  if (!S || !S.ext || S.ext.sitesV === 1) return;
  S.ext.sitesV = 1;
  if (Array.isArray(S.ext.sites)) S.ext.sites = S.ext.sites.filter(s => !/^https:\/\/(chatgpt\.com|claude\.ai|gemini\.google\.com)\//.test(String(s)));
  S.t = Date.now();
  await chrome.storage.local.set({ settings: S });
}
/* 1.13.55 기본 사이트에 티팟을 더했다 — 예전에 저장된 목록에도 한 번만 넣는다(그 뒤 사용자가 빼면 그대로) */
async function addSites() {
  const f = await chrome.storage.local.get('local:sites-tp'); if (f['local:sites-tp']) return;
  await chrome.storage.local.set({ 'local:sites-tp': 1 });
  const o = await chrome.storage.local.get('settings'); const S = o.settings;
  if (!S || !S.ext || !Array.isArray(S.ext.sites) || S.ext.sites.some(s => /teapotchat\.com/.test(String(s)))) return;
  S.ext.sites.push('https://teapotchat.com/*'); S.t = Date.now();
  await chrome.storage.local.set({ settings: S });
}
chrome.runtime.onInstalled.addListener(function () {
  buildMenus(true);
  dropSites().catch(() => {}).then(() => addSites().catch(() => {})).then(registerScripts).then(injectOpenTabs).catch(() => {});
  checkUpdate(true).catch(() => {});
});
chrome.runtime.onStartup.addListener(registerScripts);
chrome.runtime.onStartup.addListener(() => { checkUpdate(false).catch(() => {}); });
/* 새 판 확인: 한 시간마다 (브라우저를 오래 켜 두어도 새 판이 나오면 아이콘이 NEW 로) */
function updAlarm() { try { chrome.alarms.create('mm-upd', { periodInMinutes: 60, delayInMinutes: 1 }); } catch (e) { } }
chrome.runtime.onInstalled.addListener(updAlarm);
chrome.runtime.onStartup.addListener(updAlarm);
try { chrome.alarms.onAlarm.addListener(a => { if (a && a.name === 'mm-upd') checkUpdate(true).catch(() => {}); if (a && a.name === 'mm-disk') diskCheck(); }); } catch (e) { }
/* 업데이트 커맨드로 확장앱 폴더의 파일이 바뀌면(압축 푼 확장) 스스로 다시 불러온다 — 크롬 확장 페이지에서 새로고침을 누르지 않아도 */
let diskAt = 0;
async function diskCheck() {
  if (Date.now() - diskAt < 20000) return; diskAt = Date.now();
  try { const m = await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json(); if (m && m.version && m.version !== chrome.runtime.getManifest().version) setTimeout(() => chrome.runtime.reload(), 300); } catch (e) { }
}
function diskAlarm() { try { chrome.alarms.create('mm-disk', { periodInMinutes: 1 }); } catch (e) { } }
chrome.runtime.onInstalled.addListener(diskAlarm);
chrome.runtime.onStartup.addListener(diskAlarm);
diskAlarm();
chrome.runtime.onStartup.addListener(() => buildMenus(true));
chrome.permissions.onAdded.addListener(registerScripts);
chrome.permissions.onRemoved.addListener(registerScripts);
chrome.storage.onChanged.addListener(function (ch, area) {
  if (area === 'local' && ch.settings) {
    const a = ch.settings.oldValue && ch.settings.oldValue.ext, b = ch.settings.newValue && ch.settings.newValue.ext;
    if (JSON.stringify(a) !== JSON.stringify(b)) { registerScripts(); buildMenus(); }
  }
});
