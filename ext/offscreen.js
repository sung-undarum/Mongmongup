/* 먼백업 확장 — 오프스크린: 화면 없이 발췌 이미지를 그린다 (app.js 의 window.MM 을 쓴다) */
chrome.runtime.onMessage.addListener(function (msg, sender, send) {
  if (!msg || !/^mm-/.test(msg.type || '')) return false;
  (async function () {
    try {
      if (msg.type === 'mm-ping') return { ok: !!window.MM };
      await window.MM.ready;
      if (msg.type === 'mm-reload') { await window.MM.reload(); return true; }
      if (msg.type === 'mm-analyze') return await window.MM.analyze(msg.clip, { chips: !!msg.chips });
      if (msg.type === 'mm-plan') return await window.MM.plan(msg.clip);
      if (msg.type === 'mm-savedir') return await window.MM.saveToDir(msg.files || [], msg.kind);
      if (msg.type === 'mm-thumb') return await window.MM.thumb(msg.url, msg.max);
      if (msg.type === 'mm-txquick') return await window.MM.txQuick(msg.clip);
      if (msg.type === 'mm-shot') return await window.MM.shot(msg);
      if (msg.type === 'mm-render') return await window.MM.render(msg.clip, { noMissing: msg.noMissing, scale: msg.scale, doc: msg.doc || null });
      return null;
    } catch (e) { return { error: String(e && e.message || e) }; }
  })().then(send);
  return true;
});
