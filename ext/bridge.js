/* 몽몽업 확장 — 발췌짤 사이트에 깔리는 다리.
   사이트(IndexedDB) ↔ 확장(chrome.storage) 사이에서 테마 · 캐릭터 · 설정 · 사진을 맞춘다.
   키마다 t(고친 시각)가 더 늦은 쪽이 이긴다. 'local:' · 'clip:' 은 건너지 않는다. */
(function () {
  if (window.__mmBridge) return;
  window.__mmBridge = true;
  const ORIGIN = location.origin;
  const skip = k => /^local:|^clip:/.test(k);
  function reply(d, o) { window.postMessage(Object.assign({ mmFrom: 'ext', re: d.id }, o), ORIGIN); }
  window.addEventListener('message', async function (e) {
    if (e.source !== window || !e.data || e.data.mmFrom !== 'page') return;
    const d = e.data;
    try {
      if (d.type === 'hello') reply(d, { ok: true, v: chrome.runtime.getManifest().version });
      else if (d.type === 'pull') {
        const all = await chrome.storage.local.get(null), items = {};
        Object.keys(all).forEach(k => { if (!skip(k)) items[k] = all[k]; });
        reply(d, { items });
      } else if (d.type === 'push') {
        const inc = d.items || {}, keys = Object.keys(inc).filter(k => !skip(k));
        if (!keys.length) return;
        const cur = await chrome.storage.local.get(keys), take = {};
        keys.forEach(k => { const a = cur[k], b = inc[k]; if (b != null && (a == null || (b.t || 0) > (a.t || 0))) take[k] = b; });
        if (Object.keys(take).length) await chrome.storage.local.set(take);
      } else if (d.type === 'clip') {
        const o = await chrome.storage.local.get('clip:' + d.cid);
        reply(d, { clip: o['clip:' + d.cid] || null });
      }
    } catch (err) { reply(d, { error: String(err && err.message || err) }); }
  });
  chrome.storage.onChanged.addListener(function (ch, area) {
    if (area !== 'local') return;
    const items = {}; let n = 0;
    Object.keys(ch).forEach(k => { if (!skip(k) && ch[k].newValue != null) { items[k] = ch[k].newValue; n++; } });
    if (n) window.postMessage({ mmFrom: 'ext', type: 'changed', items }, ORIGIN);
  });
})();
