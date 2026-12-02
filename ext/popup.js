/* 먼백업 확장 — 도구 막대 팝업 */
(async function () {
  const $ = s => document.querySelector(s);
  const st = await chrome.storage.local.get('settings');
  const S = st.settings || {};
  S.ext = Object.assign({ enabled: true, sites: [], labels: { quick: true, text: true, edit: true, site: true, range: true }, siteUrl: 'https://sung-undarum.github.io/Mongmongup/', quickTheme: '', quickScale: 2 }, S.ext || {});
  if (!S.ext.sites.length && !st.settings) {
    S.ext.sites = ['https://crack.wrtn.ai/*', 'https://rofan.ai/*', 'https://*.rofan.ai/*', 'https://zeta-ai.io/*', 'https://babechat.ai/*', 'https://character.ai/*', 'https://chatgpt.com/*', 'https://claude.ai/*', 'https://gemini.google.com/*', 'https://janitorai.com/*'];
  }
  const save = async () => { S.t = Date.now(); await chrome.storage.local.set({ settings: S }); chrome.runtime.sendMessage({ type: 'sites-changed' }).catch(() => {}); };
  const tg = (el, v) => el.classList.toggle('on', !!v);
  tg($('#en'), S.ext.enabled);
  $('#en').onclick = async () => { S.ext.enabled = !S.ext.enabled; tg($('#en'), S.ext.enabled); await save(); };

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let pat = '';
  try { const u = new URL(tab.url); if (/^https?:$/.test(u.protocol)) pat = u.origin + '/*'; } catch (e) { /* chrome:// etc */ }
  const covered = () => S.ext.sites.some(s => { try { return new RegExp('^' + s.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(tab.url); } catch (e) { return false; } });
  if (!pat) { $('#site').textContent = '이 페이지에서는 쓸 수 없습니다'; $('#here').disabled = true; $('#here').style.opacity = .3; }
  else { $('#site').textContent = new URL(tab.url).host + '에서 켜기'; tg($('#here'), covered()); }
  $('#here').onclick = async () => {
    if (!pat) return;
    if (covered()) {
      S.ext.sites = S.ext.sites.filter(s => { try { return !new RegExp('^' + s.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(tab.url); } catch (e) { return true; } });
    } else {
      const ok = await chrome.permissions.request({ origins: [pat] }).catch(() => false);
      if (!ok) { $('#hint').textContent = '권한을 받지 못했습니다.'; return; }
      S.ext.sites.push(pat);
      try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['ext/content.js'] }); } catch (e) { /* reload will do */ }
    }
    tg($('#here'), covered());
    await save();
    $('#hint').textContent = covered() ? '이 사이트에서 켰습니다. 글을 긁어 보세요.' : '이 사이트에서는 껐습니다.';
  };
  /* 새 판이 사이트에 올라와 있으면 */
  try {
    const u = await chrome.runtime.sendMessage({ type: 'update-check' });
    if (u && u.newer && u.hide !== u.latest) {
      const b = $('#upd'); b.hidden = false;
      b.innerHTML = '<button class="x" id="updX" title="이 알림 닫기 (더 새 판이 나오면 다시 알려요)" aria-label="닫기">✕</button><b>새 버전 ' + u.latest + '</b> 이 있어요 (지금 ' + u.mine + ')<br><a id="updZip">zip 받기</a><a id="updHow">받는 법</a>';
      $('#updZip').onclick = () => chrome.tabs.create({ url: 'https://sung-undarum.github.io/Mongmongup/dist/mongmongup-extension.zip' });
      $('#updHow').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('index.html?mode=manage#update') });
      $('#updX').onclick = async () => { b.hidden = true; try { await chrome.runtime.sendMessage({ type: 'update-dismiss' }); } catch (e) { } };
      /* 팝업에서 봤으니 아이콘의 NEW 는 지운다 (알림은 ✕ 를 누를 때까지 여기 남음) */
      chrome.runtime.sendMessage({ type: 'update-seen' }).catch(() => {});
    }
  } catch (e) { /* 오프라인 */ }
  $('#app').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
  $('#manage').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('index.html?mode=manage') });
})();
