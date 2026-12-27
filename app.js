/* 먼백업 · 발췌 이미지 메이커 — 빌드 1.13.72-79d2aaa0 (src/js 에서 만든 파일. 직접 고치지 마세요) */
(function(){'use strict';
/* ============================================================
   UTIL
   ============================================================ */
const VERSION='1.13.72-79d2aaa0';
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.prototype.slice.call((r||document).querySelectorAll(s));
function el(tag,cls,html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
function on(t,ev,fn,opt){ if(t) t.addEventListener(ev,fn,opt||false); return fn; }
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const round=(v,d)=>{ const k=Math.pow(10,d||0); return Math.round(v*k)/k; };
function uid(n){ return Math.random().toString(36).slice(2,2+(n||8))+Date.now().toString(36).slice(-4); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function debounce(fn,ms){ let t=0; const f=function(){ const a=arguments,self=this; clearTimeout(t); t=setTimeout(function(){ fn.apply(self,a); },ms); }; f.flush=function(){ clearTimeout(t); fn(); }; f.cancel=function(){ clearTimeout(t); }; return f; }
function hash(s){ s=String(s); let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h.toString(36); }
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
/* deep merge: arrays and scalars replace, objects merge */
function merge(base){
  const out=clone(base)||{};
  for(let i=1;i<arguments.length;i++){
    const src=arguments[i]; if(!isObj(src)) continue;
    (function m(dst,s){
      Object.keys(s).forEach(function(k){
        const v=s[k];
        if(isObj(v)){ if(!isObj(dst[k])) dst[k]={}; m(dst[k],v); }
        else dst[k]=clone(v);
      });
    })(out,src);
  }
  return out;
}
function getPath(o,p){ const ks=p.split('.'); let c=o; for(let i=0;i<ks.length;i++){ if(c==null) return undefined; c=c[ks[i]]; } return c; }
function setPath(o,p,v){ const ks=p.split('.'); let c=o; for(let i=0;i<ks.length-1;i++){ if(!isObj(c[ks[i]])&&!Array.isArray(c[ks[i]])) c[ks[i]]={}; c=c[ks[i]]; } c[ks[ks.length-1]]=v; }
function delPath(o,p){ const ks=p.split('.'); let c=o; for(let i=0;i<ks.length-1;i++){ if(c==null) return; c=c[ks[i]]; } if(c) delete c[ks[ks.length-1]]; }
/* drop empty objects left behind after delPath */
function prune(o){ if(!isObj(o)) return o; Object.keys(o).forEach(function(k){ if(isObj(o[k])){ prune(o[k]); if(!Object.keys(o[k]).length) delete o[k]; } }); return o; }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 한 프레임 기다리기 — 화면이 없는 곳(확장 오프스크린 · 숨은 탭)에서는 rAF 가 안 오므로 타이머로도 끝낸다 */
const raf=()=>new Promise(function(r){ let d=false; const f=()=>{ if(!d){ d=true; r(); } }; requestAnimationFrame(f); setTimeout(f,60); });
/* 글을 클립보드로 — 클립보드 API 가 막힌 곳(앱 웹뷰 등)은 숨긴 글 칸을 골라 복사. -> true/false */
async function copyText(t){
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ await navigator.clipboard.writeText(t); return true; } }catch(e){}
  try{
    const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly','');
    a.style.cssText='position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(a);
    a.select(); a.setSelectionRange(0,t.length); const ok=document.execCommand('copy'); a.remove(); return !!ok;
  }catch(e){ return false; }
}
const IS_TOUCH=('ontouchstart' in window)||navigator.maxTouchPoints>0;
const IS_WEBKIT=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent);
const ENV=(function(){
  const ext=typeof chrome!=='undefined'&&chrome.runtime&&chrome.runtime.id&&/^chrome-extension:|^moz-extension:/.test(location.protocol);
  const off=/offscreen\.html$/.test(location.pathname);
  const q=new URLSearchParams(location.search);
  return { ext:!!ext, offscreen:off, popup:q.get('mode')==='popup'||/[#&]popup\b/.test(location.hash), manage:/manage/.test(location.hash)||q.get('mode')==='manage', tx:q.get('tx')==='1'||/[#&]tx\b/.test(location.hash), txq:q.get('txq')==='1'||/[#&]txq\b/.test(location.hash), clip:q.get('clip')||((/clip=([\w-]+)/.exec(location.hash)||[])[1])||'' };
})();
/* where app.js sits — fonts/ and icons/ are found relative to it, also from ext/offscreen.html */
const BASE=(function(){
  const s=document.currentScript&&document.currentScript.src;
  return s ? s.replace(/[^\/]*$/,'') : location.href.replace(/[^\/]*$/,'');
})();

const SITE_URL='https://sung-undarum.github.io/Mongmongup/';
const FONT_REMOTE=SITE_URL;
const EXT_ZIP='dist/mongmongup-extension.zip';
const UPD_ZIP='dist/mongmongup-updater.zip';   /* 더블클릭 업데이트 커맨드(맥 .command · 윈도 .bat) */
/* ---------- toast / busy ---------- */
let toastT=0;
function toast(msg,kind){
  if(ENV.offscreen) return;
  let t=$('#mmToast');
  if(!t){ t=el('div','toast'); t.id='mmToast'; document.body.appendChild(t); }
  t.className='toast'+(kind==='warn'?' warn':'');
  t.textContent=msg; t.hidden=false;
  t.style.animation='none'; void t.offsetWidth; t.style.animation='';
  clearTimeout(toastT); toastT=setTimeout(()=>{ t.hidden=true; },kind==='warn'?4200:2400);
}
function busy(onoff,msg){
  if(ENV.offscreen) return;
  let b=$('#mmBusy');
  if(!onoff){ if(b) b.remove(); return; }
  if(!b){ b=el('div','busy'); b.id='mmBusy'; b.appendChild(el('div')); document.body.appendChild(b); }
  b.firstChild.textContent=msg||'잠시만요…';
}

/* ---------- icons (24 grid, stroke) ---------- */
const ICONS={
  bubble:'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/><path d="M8.5 10.5h7"/>',
  para:'<path d="M5 6.5h14M5 10.5h14M5 14.5h14M5 18.5h8"/>',
  del:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  mask:'<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h10" stroke-dasharray="2 2"/>',
  hl:'<path d="M14 4l6 6-9 9H5v-6z"/><path d="M4 21h8"/>',
  fx:'<path d="M7 4h6a3.5 3.5 0 0 1 0 7H7zM7 11h7a3.5 3.5 0 0 1 0 7H7z"/><path d="M4 21h16"/>',
  cut:'<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 18M8 15.5L20 6"/>',
  merge:'<path d="M6 4v6a6 6 0 0 0 6 6h6M14 12l4 4-4 4"/>',
  img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  stk:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.5 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  drop:'<path d="M14 4l6 6M4 20l3-1 9-9-2-2-9 9z"/>',
  ch:'<path d="M12 3v18M3 12h18"/>',
  cv:'<path d="M3 12h18"/><path d="M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  chh:'<path d="M12 3v18"/><path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  flip:'<path d="M12 3v18M8 7L3 12l5 5zM16 7l5 5-5 5z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  grad:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 4v16"/><path d="M12.2 4v16" stroke-opacity=".6"/><path d="M15.8 4v16" stroke-opacity=".3"/>',
  mono:'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4z" fill="currentColor" stroke="none"/>',
  folder:'<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  save:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  paste:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9z"/>',
  file:'<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  al:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  ac:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  ar:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  aj:'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  move:'<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  grip:'<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
  up:'<path d="M6 15l6-6 6 6"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  /* 놓는 자리: 가로 좌 · 중 · 우 / 세로 상 · 중 · 하 */
  xl:'<path d="M4 4v16"/><rect x="7.5" y="8" width="9" height="8" rx="1.5"/>',
  xc:'<path d="M12 3.5v4.5M12 16v4.5"/><rect x="7.5" y="8" width="9" height="8" rx="1.5"/>',
  xr:'<path d="M20 4v16"/><rect x="7.5" y="8" width="9" height="8" rx="1.5"/>',
  yt:'<path d="M4 4h16"/><rect x="8" y="7.5" width="8" height="9" rx="1.5"/>',
  ym:'<path d="M3.5 12H8M16 12h4.5"/><rect x="8" y="7.5" width="8" height="9" rx="1.5"/>',
  yb:'<path d="M4 20h16"/><rect x="8" y="7.5" width="8" height="9" rx="1.5"/>',
  fitBand:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><rect x="3" y="9" width="18" height="6" fill="currentColor" stroke="none"/>',
  fitW:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3"/>',
  fitH:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 7v10M9 10l3-3 3 3M9 14l3 3 3-3"/>',
  ratio:'<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M15 18v-4h5"/>',
  cols:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M6.5 8.5h3M6.5 12h3M6.5 15.5h3M14.5 8.5h3M14.5 12h3M14.5 15.5h2"/>',
  reset:'<path d="M4.5 9.5h9a5.5 5.5 0 1 1 0 11H8.5"/><path d="m8.5 5.5-4 4 4 4"/>',
  tsize:'<path d="M3 18 8 5.5h1L14 18M5 13.5h7"/><path d="M15.5 18l3-7.5h.8l3 7.5M16.6 15.5h4.6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
};
/* 1.11.9 — 글자 아이콘(✕ ＋ − ↺)은 글꼴마다 위아래로 1~2px 치우친다(기기 글꼴이 다르면 더) — 그림으로 그리고 글자는 보이지 않게 남긴다(찾기 · 읽어 주기) */
function gico(n,t){ return '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||'')+'</svg>'+(t?'<span class="gi-t">'+t+'</span>':''); }
function ico(n,sz){ return '<svg viewBox="0 0 24 24" width="'+(sz||15)+'" height="'+(sz||15)+'">'+(ICONS[n]||'')+'</svg>'; }

/* ---------- files / images ---------- */
function readFile(file,as){
  return new Promise(function(res,rej){
    const r=new FileReader();
    r.onload=()=>res(r.result); r.onerror=()=>rej(r.error);
    if(as==='text') r.readAsText(file); else if(as==='buf') r.readAsArrayBuffer(file); else r.readAsDataURL(file);
  });
}
function loadImage(src){
  return new Promise(function(res,rej){
    const im=new Image();
    im.onload=()=>res(im); im.onerror=()=>rej(new Error('image'));
    im.decoding='async'; im.src=src;
  });
}
function pickFile(accept,multi){
  return new Promise(function(res){
    /* 안드로이드 앱 속 웹뷰는 여러 장 고르기 결과를 넘기지 못하는 일이 있어(아무것도 안 올라감) 한 장씩 고른다.
       감싼 앱이 여러 장을 넘겨 주면 window.mmMultiPick=true 로 다시 켤 수 있다 */
    const wv=/; wv\)/.test(navigator.userAgent)&&!window.mmMultiPick;
    const i=el('input'); i.type='file'; i.accept=accept||''; if(multi&&!wv) i.multiple=true;
    i.style.cssText='position:fixed;left:-999px;top:0;opacity:0';
    document.body.appendChild(i);
    on(i,'change',function(){ const f=Array.prototype.slice.call(i.files||[]); i.remove(); res(multi?f:f[0]||null); });
    i.click();
  });
}
function bufToB64(buf){
  const u=new Uint8Array(buf); let s=''; const CH=0x8000;
  for(let i=0;i<u.length;i+=CH) s+=String.fromCharCode.apply(null,u.subarray(i,i+CH));
  return btoa(s);
}
function dataUrlToBlob(d){
  const m=/^data:([^;,]+)(;base64)?,(.*)$/.exec(d); if(!m) return null;
  if(!m[2]) return new Blob([decodeURIComponent(m[3])],{type:m[1]});
  const bin=atob(m[3]), arr=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
  return new Blob([arr],{type:m[1]});
}
function blobToDataUrl(b){ return readFile(b,'data'); }
function downloadBlob(blob,name){
  const u=URL.createObjectURL(blob);
  const a=el('a'); a.href=u; a.download=name; a.rel='noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function safeName(s){ return String(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,60); }
function stamp(){ const d=new Date(),p=n=>('0'+n).slice(-2); return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds()); }

/* long-press (touch) or double-click (mouse) on an element */
function onHold(target,fn,opts){
  opts=opts||{};
  let t=0,sx=0,sy=0,pid=null;
  on(target,'pointerdown',function(e){
    if(e.pointerType==='mouse') return;
    sx=e.clientX; sy=e.clientY; pid=e.pointerId;
    clearTimeout(t); t=setTimeout(function(){ t=0; fn(e); },opts.ms||480);
  });
  on(target,'pointermove',function(e){ if(t&&e.pointerId===pid&&Math.hypot(e.clientX-sx,e.clientY-sy)>9){ clearTimeout(t); t=0; } });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>on(target,ev,function(){ clearTimeout(t); t=0; }));
  on(target,'dblclick',function(e){ fn(e); });
  on(target,'contextmenu',function(e){ if(IS_TOUCH) e.preventDefault(); });
}

/* ============================================================
   STORE — 키 하나에 값 하나.
   웹: IndexedDB · 확장 페이지: chrome.storage.local · 오프스크린: 백그라운드에 물어봄
   'local:' 로 시작하는 키는 이 기기에만 둔다(동기화·백업 제외).
   값에는 t(고친 시각)가 붙고, 동기화는 키마다 더 늦게 고친 쪽이 이긴다.
   ============================================================ */
const Store=(function(){
  let backend=null;
  const listeners=[];
  const seen={};   /* 이 창이 쓴 값의 t — 되돌아오는 변경 알림은 무시한다 */
  function idb(){
    let dbp=null;
    function db(){
      if(dbp) return dbp;
      dbp=new Promise(function(res,rej){
        const r=indexedDB.open('mongmongup',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('kv');
        r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
      });
      return dbp;
    }
    function tx(mode,fn){
      return db().then(d=>new Promise(function(res,rej){
        const t=d.transaction('kv',mode), s=t.objectStore('kv');
        const out=fn(s);
        t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out);
        t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error);
      }));
    }
    return {
      get:k=>tx('readonly',s=>s.get(k)),
      set:(k,v)=>tx('readwrite',s=>{ s.put(v,k); }),
      setMany:o=>tx('readwrite',s=>{ Object.keys(o).forEach(k=>s.put(o[k],k)); }),
      del:k=>tx('readwrite',s=>{ s.delete(k); }),
      all:function(){
        return db().then(d=>new Promise(function(res,rej){
          const out={}, t=d.transaction('kv','readonly'), r=t.objectStore('kv').openCursor();
          r.onsuccess=function(){ const c=r.result; if(c){ out[c.key]=c.value; c.continue(); } };
          t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error);
        }));
      }
    };
  }
  function chromeLocal(){
    const L=chrome.storage.local;
    chrome.storage.onChanged.addListener(function(ch,area){
      if(area!=='local') return;
      const items={}; let n=0;
      Object.keys(ch).forEach(k=>{ const v=ch[k].newValue; if(v&&seen[k]!==undefined&&seen[k]===v.t) return; items[k]=v; n++; });
      if(n) listeners.forEach(fn=>fn(items,'ext'));
    });
    return {
      get:k=>L.get(k).then(o=>o[k]),
      set:(k,v)=>L.set({[k]:v}),
      setMany:o=>L.set(o),
      del:k=>L.remove(k),
      all:()=>L.get(null)
    };
  }
  function remote(){
    const ask=msg=>new Promise(r=>chrome.runtime.sendMessage(msg,r));
    return {
      get:k=>ask({type:'store-get',k:k}),
      set:(k,v)=>ask({type:'store-set',items:{[k]:v}}),
      setMany:o=>ask({type:'store-set',items:o}),
      del:k=>ask({type:'store-del',k:k}),
      all:()=>ask({type:'store-all'})
    };
  }
  function memory(){
    const m={};
    return { get:k=>Promise.resolve(m[k]), set:(k,v)=>{ m[k]=v; return Promise.resolve(); },
      setMany:o=>{ Object.assign(m,o); return Promise.resolve(); }, del:k=>{ delete m[k]; return Promise.resolve(); }, all:()=>Promise.resolve(Object.assign({},m)) };
  }
  function init(){
    if(ENV.offscreen) backend=remote();
    else if(ENV.ext && chrome.storage && chrome.storage.local) backend=chromeLocal();
    else{
      try{ backend=window.indexedDB?idb():memory(); }catch(e){ backend=memory(); }
    }
    return backend;
  }
  const S={
    init:init,
    get:k=>backend.get(k),
    set:function(k,v){ seen[k]=v&&v.t; return backend.set(k,v).then(()=>{ if(!/^local:/.test(k)){ S._out({[k]:v}); S.after(); } }); },
    setMany:function(o){ Object.keys(o).forEach(k=>{ seen[k]=o[k]&&o[k].t; }); return backend.setMany(o).then(()=>{ const sync={}; Object.keys(o).forEach(k=>{ if(!/^local:/.test(k)) sync[k]=o[k]; }); if(Object.keys(sync).length){ S._out(sync); S.after(); } }); },
    after:function(){},
    del:k=>backend.del(k),
    all:()=>backend.all(),
    onChange:fn=>listeners.push(fn),
    _emit:(items,src)=>listeners.forEach(fn=>fn(items,src)),
    _out:function(){},          /* bridge hook — set by sync */
    /* LWW merge of incoming items; returns the keys that changed here */
    mergeIn:async function(items){
      const cur=await backend.all();
      const take={};
      Object.keys(items||{}).forEach(function(k){
        if(/^local:/.test(k)) return;
        const a=cur[k], b=items[k];
        if(b==null) return;
        if(a==null || ((b.t||0)>(a.t||0))) take[k]=b;
      });
      Object.keys(take).forEach(k=>{ seen[k]=take[k]&&take[k].t; });
      if(Object.keys(take).length) await backend.setMany(take);
      return take;
    }
  };
  return S;
})();

/* ---------- 웹 ↔ 확장 동기화 (사이트에 깔린 bridge.js 와 postMessage 로) ---------- */
const Bridge={
  on:false, pending:{}, seq:0,
  init:function(){
    if(ENV.ext||ENV.offscreen) return Promise.resolve(false);
    const self=this;
    on(window,'message',function(e){
      if(e.source!==window||!e.data||e.data.mmFrom!=='ext') return;
      const d=e.data;
      if(d.re && self.pending[d.re]){ self.pending[d.re](d); delete self.pending[d.re]; return; }
      if(d.type==='changed') Store.mergeIn(d.items).then(take=>{ if(Object.keys(take).length) Store._emit(take,'ext'); });
    });
    return this.ask({type:'hello'},600).then(function(r){
      if(!r) return false;
      self.on=true; self.isExt=!!r.ext; self.caps=r.caps||{}; self.v=r.v||'';   /* 확장앱 다리: 다운로드 폴더에 저장할 수 있다 */
      Store._out=function(items){ self.post({type:'push',items:items}); };
      return true;
    });
  },
  post:function(m){ m.mmFrom='page'; window.postMessage(m,location.origin==='null'?'*':location.origin); },
  ask:function(m,timeout){
    const id=++this.seq, self=this; m.id=id;
    return new Promise(function(res){
      self.pending[id]=res; self.post(m);
      setTimeout(function(){ if(self.pending[id]){ delete self.pending[id]; res(null); } },timeout||4000);
    });
  },
  pullAll:async function(){
    if(!this.on) return {};
    const r=await this.ask({type:'pull'},8000);
    if(!r||!r.items) return {};
    const take=await Store.mergeIn(r.items);
    /* push back what this side has that is newer */
    const mine=await Store.all(), back={};
    Object.keys(mine).forEach(function(k){
      if(/^local:/.test(k)) return;
      const a=mine[k], b=r.items[k];
      if(!b || (a&&(a.t||0)>(b.t||0))) back[k]=a;
    });
    if(Object.keys(back).length) this.post({type:'push',items:back});
    return take;
  },
  clip:async function(id){ if(!this.on) return null; const r=await this.ask({type:'clip',cid:id},5000); return r&&r.clip; }
};

/* ============================================================
   FONTS — 묶어 둔 글꼴(조각) + 직접 올린 글꼴
   ============================================================ */
const FontScheme=(function(){
  const b64='kwf/PhGwAxMBKBARAACTBXseEbADlwE7EhGgAJOVazBRsAIRATIwEbACEQEKMHm4BhMBMBAAgAATAQsQEQAAkwMrEAAAAJMFa3RRsCMTATswEAAAAAAAcBGwAxMAKRARgCEBAAAwFbAOAwEwMAAAAhEBIxAAAAATgWsQEAADEwETEBEwAAEAADBVuCIAAAAwEbAClwf7OhGwAxMBIQAAAAAbDTs4EbADEwEzEQEAABMFKxwRAAEAAAAQEbAAEwEqMBmwAgEAEBAAAAARAQMwEDACEwdrFBEAABMFK3T5uI8TATsQAAAAAAAAcNmwShMBOxARAAMRAAAwWbEqEQEAEAAAAREBCxAAAAATASsQAAABAQAgEBGgAhEBITBZsAIBAAAwGbAHEwE7OBGwAwAAAAAAAAATDTs4EbADAQAQAAAAABMBIBAQAAABAAAQAQAAAAAAMBEYAgAAABAAAAARASMAAAAAkwELEBEwABEBKzARsMcTATswAYACAAAAMBGwgxMBKzARsAMRAAowEbACEQAgAAAAAREBKxARoAITASsQAAABAQAAMBGQAhMBKzARsGYAAAAwEbAC0wdrOhGwBwMBIAAAAAATBWs4EbADEwG4EAAAABsFKxABAAMAAAAQEaACEQEKcHmwohEBChAAAAARAQAQEZAAEQEJAAAAAJMFu/L5sCITATsyASAAAAAAMFmwBpMBOzARoCMRAABwEbACEQAQEAAAARMBAxABAACTBysWEAABAQAAMBEAAhEBKTARsAAAAAAwUbAOEwU7OBGwAwMAAQAAAACTATkQAAACAwA7AAAAABMBIwAAAAAAAAAQAAAAAQAgMBGQAgAAAAAAAAAAAAAQAAACEQEDAAAAABMBK7B5sCMTATswEbACEQEh8NmwQxMBOzARsAMRASBwUbAiEwEgEBGQAREBCzARsAKTAasWAAABEwEhMBGwAgMBKTAxsAIAAAAwGbhCGwEzOBEwAwAAIAAAAAATBTMQEQAAAAAAAAEAAJMFIzABAAEBABAQETAAAQAAMBEwAgEAEBAAAAARAAAAAAACE4UDEBEQABMBKzB3uGMTATswkbCiEQECMHvwVxMBK3DR8OMRARswcbkKEwE7MAGQAhMBKzARsAITByswETADEwEjMBGwAhMBqzARtP4RAQkwcbhH0wV7MBGwA1MBIRARAAATBWswEbACEQEzEAAAABMF6zgQoAIBADAQEbACEwAgMHGwAgEAEBAAAAATAQsQERAAEwErAAAAAJMFazaVsAMTATsQAQACAAAAMBGwAwEAIBAAAAEAAAAwEbAKAwEQEAAAAREBAwAAAAITASMQAAADAAAAEAAAAAEAABAAkAIAAAAwETCGUwF7MBGwA1EBIQAAAAATATswEbACEQAQEAEAAhMBKxARAAIAAAAQEbACAQABMBGwAgEAEBABAAARASsQERACEwErAAAAAJMDKzARsAITATswAAACAAAAMBmwAxMBKxARsAMBAAAwEbACEwEhEAAAAgEBABAAAAATASsQEQACAQAgMBGwAhEBATARMAIAAAAwEbACEwM7MBGwAwEAIAAAAAATBTswEbACEQAQEAEAABMBKxQBAAABAAAQAYACAQAAMBGwAgEAEBAAAAATASMQERACkwULEBEwABMBK3BRsCMTATswAAAAAAAAMBGwAxMBKxARMAMBAQowEbACAQAgAAAAABEAABARoACTBSsQAAACAAAAEBGQABEBKRARsAAAAAAwEbACEyErMBGwAwEAIAAAAAATBSswEbACEwE7EBEgABMhKzIRgAITACgwEaACEQEKMBGSAhEBITARAAITASswEZAC0wMrEhEwAhMBKwA=';
  const bin=atob(b64);
  const COMMON=[], RARE=[];
  const idx=new Int32Array(11172);
  for(let i=0;i<11172;i++){
    const on=(bin.charCodeAt(i>>3)>>(i&7))&1;
    if(on){ idx[i]=COMMON.length; COMMON.push(0xAC00+i); } else { idx[i]=-1-RARE.length; RARE.push(0xAC00+i); }
  }
  const CS=Math.ceil(COMMON.length/4), RS=Math.ceil(RARE.length/8), JS=Math.ceil((0xA000-0x4E00)/6);
  function toRanges(cps){ const out=[]; cps.forEach(function(c){ const l=out[out.length-1]; if(l&&c===l[1]+1) l[1]=c; else out.push([c,c]); }); return out; }
  const R={
    'latin':[[0x0,0x24F]], 'latin-ext':[[0x250,0x52F]],
    'jamo':[[0x1100,0x11FF],[0x3000,0x303F],[0x3130,0x318F],[0xA960,0xA97F],[0xD7B0,0xD7FF],[0xFF00,0xFFEF]],
    'kana':[[0x3040,0x30FF],[0x3190,0x33FF]], 'marks':[[0x2000,0x2BFF]]
  };
  for(let i=0;i<6;i++) R['cjk-'+(i+1)]=[[0x4E00+i*JS, Math.min(0x9FFF,0x4E00+(i+1)*JS-1)]];
  for(let i=0;i<4;i++) R['hangul-common-'+(i+1)]=toRanges(COMMON.slice(i*CS,(i+1)*CS));
  for(let i=0;i<8;i++) R['hangul-rare-'+(i+1)]=toRanges(RARE.slice(i*RS,(i+1)*RS));
  /* symbols = everything else */
  const taken=[]; Object.keys(R).forEach(k=>R[k].forEach(r=>taken.push(r)));
  taken.sort((a,b)=>a[0]-b[0]);
  const sym=[]; let cur=0x20;
  taken.forEach(function(r){ if(r[0]>cur) sym.push([cur,r[0]-1]); cur=Math.max(cur,r[1]+1); });
  if(cur<=0x10FFFF) sym.push([cur,0x10FFFF]);
  R.symbols=sym;
  function sliceOf(cp){
    if(cp>=0xAC00&&cp<=0xD7A3){ const j=idx[cp-0xAC00]; return j>=0?'hangul-common-'+(1+Math.floor(j/CS)):'hangul-rare-'+(1+Math.floor((-1-j)/RS)); }
    if(cp<=0x24F) return 'latin';
    if(cp<=0x52F) return 'latin-ext';
    if(cp>=0x4E00&&cp<=0x9FFF) return 'cjk-'+(1+Math.floor((cp-0x4E00)/JS));
    if(cp>=0x2000&&cp<=0x2BFF) return 'marks';
    const J=R.jamo; for(let i=0;i<J.length;i++) if(cp>=J[i][0]&&cp<=J[i][1]) return 'jamo';
    if((cp>=0x3040&&cp<=0x30FF)||(cp>=0x3190&&cp<=0x33FF)) return 'kana';
    return 'symbols';
  }
  function css(r){ return r.map(p=>p[0]===p[1]?'U+'+p[0].toString(16):'U+'+p[0].toString(16)+'-'+p[1].toString(16)).join(','); }
  return {ranges:R, sliceOf:sliceOf, css:css};
})();

/* 가변 글꼴(굵기 범위가 있는 것, 예: 프리텐다드 45~920)이면 [가장 가는, 가장 굵은] — 굵기를 슬라이더로 곱게 고른다 */
function fontVarRange(key){
  const f=key&&Fonts.byKey[key]; const m=f&&/^\s*(\d+)\s+(\d+)\s*$/.exec(String(f.weight||''));
  return m&&+m[2]>+m[1]?[Math.max(100,+m[1]),Math.min(900,+m[2])]:null;
}
const Fonts={
  list:[], byKey:{}, user:{}, registered:{}, b64:{}, ready:null,
  SYS:[
    {key:'sys-sans',label:'기기 고딕',family:'',stack:'-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif',cat:'기기'},
    {key:'sys-serif',label:'기기 명조',family:'',stack:'"AppleMyungjo","Noto Serif KR","Batang",serif',cat:'기기'}
  ],
  base:BASE,
  init:function(){
    if(this.ready) return this.ready;
    const self=this;
    this.SYS.forEach(f=>{ self.byKey[f.key]=f; });
    /* 가벼운 확장앱 꾸러미에는 글꼴이 없다 — 그럴 땐 먼백업 사이트에서 받아 온다 */
    const get=b=>fetch(b+'fonts/fonts.json').then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(m=>{ self.base=b; return m; });
    this.ready=get(BASE).catch(e=>ENV.ext?get(FONT_REMOTE):Promise.reject(e)).then(function(m){
      self.list=m.fonts||[];
      self.list.forEach(f=>{ self.byKey[f.key]=f; });
    }).catch(function(e){ console.warn('fonts.json',e); });
    return this.ready;
  },
  style:function(){
    let s=$('#mm-ff');
    if(!s){ s=el('style'); s.id='mm-ff'; document.head.appendChild(s); }
    return s;
  },
  /* register @font-face rules for one bundled family (lazy) */
  ensure:function(key){
    if(!key||this.registered[key]) return;
    const f=this.byKey[key];
    if(!f) return;
    if(key.indexOf('u:')===0){ this.registerUser(f); return; }
    if(!f.slices){ this.registered[key]=true; return; }
    const rules=f.slices.map(function(n){
      const r=FontScheme.ranges[n]; if(!r) return '';
      return '@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:swap;'+
        'src:url("'+Fonts.base+'fonts/'+key+'/'+key+'-'+n+'.woff2") format("woff2");unicode-range:'+FontScheme.css(r)+'}';
    }).join('\n');
    this.style().appendChild(document.createTextNode(rules+'\n'));
    this.registered[key]=true;
  },
  stack:function(key){
    const f=this.byKey[key]||this.byKey.pretendard;
    if(!f) return 'sans-serif';
    if(f.stack) return f.stack;
    this.ensure(f.key);
    const serif=/명조|바탕|궁서/.test(f.cat+f.label);
    return '"'+f.family+'",'+(serif?'"Noto Serif KR",serif':'"Apple SD Gothic Neo","Noto Sans KR",sans-serif');
  },
  label:function(key){ const f=this.byKey[key]; return f?f.label:key; },
  /* make the browser fetch the slices this text needs */
  load:async function(keys,text){
    const self=this, sample=(text||'가나다').slice(0,4000);
    await Promise.all(keys.filter(Boolean).map(function(k){
      const f=self.byKey[k]; if(!f||f.stack) return null;
      self.ensure(k);
      const w=String(f.weight||'400').split(' ')[0]==='45'?'400':'400';
      return Promise.all([
        document.fonts.load(w+' 20px "'+f.family+'"',sample).catch(()=>null),
        document.fonts.load('700 20px "'+f.family+'"',sample).catch(()=>null)
      ]);
    }));
  },
  /* @font-face rules with data: URIs for exactly the slices this text touches */
  /* text: 글 전체(모든 글꼴에 같은 글자) 또는 {글꼴: 그 글꼴로 그려지는 글자} — 글자가 없는 글꼴은 심지 않는다 */
  embed:async function(keys,text){
    const self=this, out=[], need={}, per=text&&typeof text==='object';
    const cpsOf=function(t){ const s=new Set(); for(const ch of String(t||'')) s.add(ch.codePointAt(0)); return s; };
    const all=per?null:cpsOf(text);
    keys.filter(Boolean).forEach(function(k){
      const f=self.byKey[k]; if(!f||f.stack) return;
      if(per&&!String(text[k]||'').trim()) return;
      const cps=per?cpsOf(text[k]):all;
      if(k.indexOf('u:')===0){ need[k]=need[k]||{user:true}; return; }
      const have=new Set(f.slices||[]), names=new Set();
      cps.forEach(function(cp){ const n=FontScheme.sliceOf(cp); if(have.has(n)) names.add(n); });
      need[k]={names:Array.from(names)};
    });
    const jobs=[];
    Object.keys(need).forEach(function(k){
      const f=self.byKey[k];
      if(need[k].user){ out.push('@font-face{font-family:"'+f.family+'";src:url("'+f.data+'");font-display:block}'); return; }
      need[k].names.forEach(function(n){
        const url=Fonts.base+'fonts/'+k+'/'+k+'-'+n+'.woff2';
        jobs.push(self.fetchB64(url).then(function(b){
          if(!b) return;
          out.push('@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:block;'+
            'src:url(data:font/woff2;base64,'+b+') format("woff2");unicode-range:'+FontScheme.css(FontScheme.ranges[n])+'}');
        }));
      });
    });
    await Promise.all(jobs);
    return out.join('\n');
  },
  fetchB64:function(url){
    if(this.b64[url]) return this.b64[url];
    const p=fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?bufToB64(b):null).catch(()=>null);
    this.b64[url]=p; return p;
  },

  /* ---------- 직접 올린 글꼴 ---------- */
  loadUser:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('font:')!==0) return;
      const v=items[k]; const id=k.slice(5);
      if(!v||v.del){ delete self.user[id]; delete self.byKey['u:'+id]; return; }
      const f={key:'u:'+id,id:id,family:'MMU '+id,label:v.name,cat:'올린 글꼴',data:v.data,weight:'400',user:true};
      self.user[id]=f; self.byKey[f.key]=f;
    });
  },
  registerUser:function(f){
    if(this.registered[f.key]) return;
    this.registered[f.key]=true;
    try{
      const buf=dataUrlToBlob(f.data);
      buf.arrayBuffer().then(function(ab){
        const face=new FontFace(f.family,ab,{display:'swap'});
        return face.load().then(()=>{ document.fonts.add(face); if(typeof scheduleRender==='function') scheduleRender(); });
      }).catch(e=>console.warn('font',e));
    }catch(e){ console.warn(e); }
  },
  addFile:async function(file){
    if(!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('ttf · otf · woff · woff2 파일만 올릴 수 있습니다');
    if(file.size>40*1024*1024) throw new Error('40MB 보다 큰 글꼴은 올릴 수 없습니다');
    const buf=await readFile(file,'buf');
    let name=fontName(buf)||file.name.replace(/\.[^.]+$/,'');
    const face=new FontFace('MMtest'+uid(4),buf);
    await face.load();   /* throws on a broken file */
    const mime=/woff2$/i.test(file.name)?'font/woff2':/woff$/i.test(file.name)?'font/woff':/otf$/i.test(file.name)?'font/otf':'font/ttf';
    const id=uid(6);
    const v={name:name,data:'data:'+mime+';base64,'+bufToB64(buf),t:Date.now()};
    await Store.set('font:'+id,v);
    this.loadUser({['font:'+id]:v});
    return 'u:'+id;
  },
  removeUser:async function(key){
    const id=key.slice(2);
    await Store.set('font:'+id,{del:true,t:Date.now()});
    this.loadUser({['font:'+id]:{del:true}});
  },
  options:function(){
    const self=this, out=[];
    this.list.forEach(f=>out.push({v:f.key,l:f.label,g:f.cat||'기타'}));
    Object.keys(this.user).forEach(id=>out.push({v:'u:'+id,l:self.user[id].label,g:'올린 글꼴'}));
    this.SYS.forEach(f=>out.push({v:f.key,l:f.label,g:'기기'}));
    /* 분류마다 한 묶음으로 (목록 순서대로 늘어놓으면 같은 분류가 여러 번 나온다) */
    const ORDER=['고딕','명조','제목','손글씨','픽셀','기타','올린 글꼴','기기'];
    const rank=g=>{ const i=ORDER.indexOf(g); return i<0?ORDER.length-3:i; };
    return out.map((o,i)=>({o:o,i:i})).sort((a,b)=>rank(a.o.g)-rank(b.o.g)||a.i-b.i).map(x=>x.o);
  }
};
/* read the family name from a TTF/OTF 'name' table */
function fontName(buf){
  try{
    const dv=new DataView(buf);
    const tag=dv.getUint32(0);
    if(tag===0x774F4646||tag===0x774F4632) return '';     /* woff/woff2: compressed — use the file name */
    const n=dv.getUint16(4);
    for(let i=0;i<n;i++){
      const o=12+i*16;
      const t=String.fromCharCode(dv.getUint8(o),dv.getUint8(o+1),dv.getUint8(o+2),dv.getUint8(o+3));
      if(t!=='name') continue;
      const off=dv.getUint32(o+8);
      const cnt=dv.getUint16(off+2), so=off+dv.getUint16(off+4);
      let best='',score=-1;
      for(let j=0;j<cnt;j++){
        const r=off+6+j*12;
        const pid=dv.getUint16(r), lid=dv.getUint16(r+4), nid=dv.getUint16(r+6), len=dv.getUint16(r+8), po=dv.getUint16(r+10);
        if(nid!==1&&nid!==16&&nid!==4) continue;
        let s='';
        if(pid===3||pid===0){ for(let k=0;k<len;k+=2) s+=String.fromCharCode(dv.getUint16(so+po+k)); }
        else { for(let k=0;k<len;k++) s+=String.fromCharCode(dv.getUint8(so+po+k)); }
        const sc=(nid===16?3:nid===4?1:2)+(lid===0x412?10:0);
        if(s&&sc>score){ score=sc; best=s; }
      }
      return best.trim();
    }
  }catch(e){}
  return '';
}

/* ============================================================
   PARSE — 붙여넣은 글 → 문단(블록) 목록
   블록: {key,type:'p'|'html'|'hd'|'hr'|'chat'|'memo', kind:'d'|'n'|'t'|'x', who, text, gap, ...}
     kind  d=대사 n=지문 t=속마음 x=구분 없음
   ============================================================ */
const QUOTE_PAIRS=[['“','”'],['"','"'],['「','」'],['『','』'],['＂','＂'],['«','»']];
const THOUGHT_PAIRS=[['‘','’'],["'","'"]];
const BLOCK_TAGS=/^<\s*(div|p|table|details|section|article|blockquote|ul|ol|style|figure|center|h[1-6]|aside|header|footer|main|nav|pre|dl|hr|img|svg|picture|video|audio|summary|tbody|tr|td)\b/i;
const VOID_TAGS=/^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
const INLINE_OK=/^(b|strong|i|em|u|s|del|strike|small|big|sub|sup|mark|br|span|font|ruby|rt|rp)$/i;

/* ---------- 잡음 걷기 (OOC · details · 상태줄) ---------- */
function stripNoise(src,opt){
  let s=String(src||'').replace(/\r\n?/g,'\n');
  if(opt.details==='drop'){
    s=s.replace(/<details[\s\S]*?<\/details>/gi,'\n');
    s=s.replace(/<\/?(details|summary)\b[^>]*>/gi,'');
  }
  if(opt.ooc!==false){
    let guard=0;
    for(;;){
      const m=/[\[(（]\s*ooc\s*[:：)]/i.exec(s);
      if(!m||guard++>60) break;
      const open=s[m.index], close=open==='['?']':open==='('?')':'）';
      let d=0,end=-1;
      for(let k=m.index;k<s.length;k++){ const c=s[k]; if(c===open) d++; else if(c===close){ d--; if(d===0){ end=k; break; } } }
      s=end<0?s.slice(0,m.index):s.slice(0,m.index)+s.slice(end+1);
    }
    s=s.split('\n').filter(L=>!/^\s*\(?\s*ooc\s*[:：]/i.test(L)).join('\n');
  }
  /* 채팅 화면에서 같이 긁힌 입력 모드 표시: ‘:대화’ · ‘이름 | :대화’ · ‘[이름] :지문’ 같은 줄 */
  const MODE=/^\s*(?:[\[【(]?[^\s|｜:：\]】)]{1,14}[\]】)]?\s*)?[|｜:：]{1,2}\s*[:：]?\s*(대화|지문|상황|나레이션|행동|생각|독백|묘사|서술|대사)\s*$/;
  const drop=[MODE,/^\s*(ooc\s*원본|원본|채팅\s*내역|메모\s*내역|메모장\s*내역|출력\s*내용|실제\s*출력(\s*내용)?)\s*[:：]?\s*$/i,/^\s*\/?\s*박스\s*생성\s*금지\s*\]?\s*$/];
  s=s.replace(/(["”」』])[ \t]*[:：][ \t]*(대화|지문|상황|나레이션|행동|생각|독백|묘사|서술|대사)[ \t]*$/gm,'$1');
  s=s.split('\n').filter(function(L){
    if(opt.status!==false && /[📆🕜🏙🚪⏰🗓]/.test(L)&&L.indexOf('|')>=0) return false;
    for(let i=0;i<drop.length;i++) if(drop[i].test(L)) return false;
    return true;
  }).join('\n');
  if(Array.isArray(opt.brk)&&opt.brk.length) s=stripBrk(s,opt.brk);
  return s;
}
/* ---------- 괄호 글 빼기 (문단 목록에서 고른 괄호 모양) ----------
   [상태창] · (속삭이며) 처럼 괄호 안에 든 글을 문단에서 뺀다 — 원본 글은 그대로(다시 끄면 돌아온다).
   별표 *지문* · 대사 따옴표는 해당 없음. 줄 앞의 [이름] 화자 표시와 마크다운 링크 [글](주소)는 남긴다.
   ASCII < > 는 채팅 머리(<보낸 사람 / 시간>) 꼴이라 넣지 않는다 */
const BRK={sq:['[',']'],paren:['(',')'],fparen:['（','）'],lent:['【','】'],tort:['〔','〕'],curly:['{','}'],dang:['《','》'],ang:['〈','〉'],fsq:['［','］']};
const BRK_LABEL={sq:'[ ]',paren:'( )',fparen:'（ ）',lent:'【 】',tort:'〔 〕',curly:'{ }',dang:'《 》',ang:'〈 〉',fsq:'［ ］'};
const reEsc=s=>s.replace(/[\\^$.*+?()[\]{}|]/g,'\\$&');
function brkSpans(line,k){
  const p=BRK[k]; if(!p) return [];
  const o=reEsc(p[0]), c=reEsc(p[1]);
  const re=new RegExp(o+'[^'+o+c+'\\n]{0,400}'+c,'g'), out=[];
  let tagEnd=-1;
  if(k==='sq'||k==='lent'){
    const t=/^\s*[\[【]\s*([^\]】\n]{1,14}?)\s*[\]】]\s*\S/.exec(line);
    if(t&&!NOT_A_NAME.test(t[1])&&!/ooc/i.test(t[1])) tagEnd=line.indexOf(p[1])+1;   /* [이름] 대사 — 화자 표시 */
  }
  let m;
  while((m=re.exec(line))){
    const a=m.index, z=a+m[0].length;
    if(tagEnd>0&&z<=tagEnd) continue;
    if(k==='sq'&&line[z]==='(') continue;                 /* [글](주소) */
    if(k==='paren'&&a>0&&line[a-1]===']') continue;
    out.push([a,z,m[0]]);
  }
  return out;
}
function stripBrk(s,kinds){
  return s.split('\n').map(function(L){
    if(!L.trim()) return L;
    let x=L;
    kinds.forEach(function(k){ const sp=brkSpans(x,k); for(let i=sp.length-1;i>=0;i--) x=x.slice(0,sp[i][0])+x.slice(sp[i][1]); });
    if(x===L) return L;
    x=x.replace(/[ \t]{2,}/g,' ').replace(/^[ \t]+|[ \t]+$/g,'').replace(/\*\*(\s*)\*\*/g,'$1').replace(/(^|[^*])\*\s*\*(?!\*)/g,'$1')
      .replace(/(^|\s)(\*{1,2})\s+(?=\S)/g,'$1$2').replace(/(\S)\s+(\*{1,2})(?=\s|$)/g,'$1$2');   /* 빠진 자리 옆 별표 안쪽 빈칸 */
    return /^[\s*_~]*$/.test(x)?null:x;   /* 괄호 글뿐이던 줄은 통째로 */
  }).filter(L=>L!==null).join('\n');
}
/* 글에 든 괄호 모양마다 몇 곳 · 보기 */
function brkCount(raw){
  const out={};
  String(raw||'').split('\n').forEach(function(L){
    if(L.indexOf('<')>=0&&/<\/?[a-z][^>]*>/i.test(L)) L=L.replace(/<[^>]+>/g,' ');
    Object.keys(BRK).forEach(function(k){
      const sp=brkSpans(L,k); if(!sp.length) return;
      const o=out[k]=out[k]||{n:0,ex:[]};
      o.n+=sp.length; sp.forEach(s=>{ if(o.ex.length<3) o.ex.push(s[2].slice(0,40)); });
    });
  });
  return out;
}

/* ---------- 대사 / 지문 / 속마음 나누기 ---------- */
function singleStarSpans(t){
  /* *…* that is not part of ** … ** */
  const out=[]; let i=0;
  while(i<t.length){
    if(t[i]==='*'&&t[i+1]!=='*'&&t[i-1]!=='*'){
      let j=i+1;
      while(j<t.length){ if(t[j]==='*'&&t[j+1]!=='*'&&t[j-1]!=='*') break; j++; }
      if(j<t.length){ out.push([i,j]); i=j+1; continue; }
      out.push([i,t.length]); break;
    }
    i++;
  }
  return out;
}
/* 1.10.6 — 지문 별표가 여러 문단에 걸쳐 열리고 닫히면(「*첫 문단 지문.」 ⏎⏎ 「둘째 문단 지문.*」) 줄마다 읽는 파서가
   둘째 줄부터 대사로 읽었다(닫는 별표를 새로 여는 것으로). 여는 줄 끝을 닫고, 사이 줄은 감싸고, 닫는 줄 앞을 연다 → 지문 문단 둘.
   닫는 줄이 없거나(20줄 안) HTML 줄을 만나면 그대로 둔다. ** 굵게 는 세지 않는다 */
function starCount(t){ let n=0; for(let i=0;i<t.length;i++){ if(t[i]==='*'&&t[i+1]!=='*'&&t[i-1]!=='*') n++; } return n; }
function balanceStars(src){
  const L=String(src).split('\n'), html=t=>/^\s*</.test(t);
  for(let i=0;i<L.length;i++){
    if(html(L[i])||starCount(L[i])%2===0) continue;
    let j=i+1;
    while(j<L.length&&j-i<=20&&!html(L[j])&&starCount(L[j])%2===0) j++;
    if(j>=L.length||j-i>20||html(L[j])) continue;
    L[i]=L[i].replace(/\s*$/,m=>'*'+m);
    for(let k=i+1;k<j;k++) if(L[k].trim()) L[k]=L[k].replace(/^(\s*)([\s\S]*?)(\s*)$/,(m,a,b,c)=>a+'*'+b+'*'+c);
    L[j]=L[j].replace(/^(\s*)/,'$1*');
    i=j;
  }
  return L.join('\n');
}
function detectMode(text){
  const spans=singleStarSpans(text);
  if(!spans.length) return 'quote';
  let n=0; spans.forEach(s=>{ n+=s[1]-s[0]; });
  const total=text.replace(/\s/g,'').length||1;
  return (n/total>0.12||spans.length>=3) ? 'asterisk' : 'quote';
}
function quoteSpans(t,thought){
  const out=[]; let i=0;
  const pairs=thought?QUOTE_PAIRS.concat(THOUGHT_PAIRS):QUOTE_PAIRS;
  while(i<t.length){
    let hit=null;
    for(let p=0;p<pairs.length;p++){
      const o=pairs[p][0];
      if(t[i]!==o) continue;
      /* ' inside a word (it's, 걔's) is not a quote */
      if((o==="'"||o==='"')&&i>0&&/[A-Za-z0-9가-힣]/.test(t[i-1])&&o==="'") continue;
      const c=pairs[p][1];
      const j=t.indexOf(c,i+1);
      if(j<0) continue;
      if(j-i>600) continue;
      hit=[i,j+1,p>=QUOTE_PAIRS.length?'t':'d']; break;
    }
    if(hit){ out.push(hit); i=hit[1]; } else i++;
  }
  return out;
}
/* -> [{k,s}]  (s keeps its quote marks; asterisk markers are dropped) */
function segment(text,mode,opt){
  if(mode==='none') return [{k:'x',s:text}];
  const thought=opt.thought!==false;
  const segs=[];
  function pushPlain(s,base){
    if(!s) return;
    /* 글 속 HTML 태그(<span style="…">)의 따옴표는 대사 따옴표로 보지 않는다 — 길이는 그대로 두고 가려서 찾기 */
    const qs=quoteSpans(s.indexOf('<')<0?s:s.replace(/<\/?[a-zA-Z][^<>]*>/g,m=>m.replace(/["'“”‘’「」『』]/g,'\u0001')),thought); let c=0;
    /* 대사 문장 속 ' ' 는 속마음이 아니라 대사 그대로 (줄 전체가 ' ' 하나일 때만 속마음) */
    const lone=qs.length===1&&qs[0][2]==='t'&&!s.slice(0,qs[0][0]).trim()&&!s.slice(qs[0][1]).trim();
    qs.forEach(function(q){
      if(q[0]>c) segs.push({k:base,s:s.slice(c,q[0])});
      segs.push({k:q[2]==='t'&&base==='d'&&!lone?'d':q[2],s:s.slice(q[0],q[1])}); c=q[1];
    });
    if(c<s.length) segs.push({k:base,s:s.slice(c)});
  }
  if(mode==='asterisk'){
    const sp=singleStarSpans(text); let c=0;
    sp.forEach(function(r){
      if(r[0]>c) pushPlain(text.slice(c,r[0]),'d');
      segs.push({k:'n',s:text.slice(r[0]+1,r[1])}); c=r[1]+1;
    });
    if(c<text.length) pushPlain(text.slice(c),'d');
  }else pushPlain(text,'n');
  /* whitespace-only plain runs take the kind of their neighbour so a line does not flip colour on a space */
  const out=[];
  segs.forEach(function(g){
    if(!g.s) return;
    const L=out[out.length-1];
    if(L&&L.k===g.k){ L.s+=g.s; return; }
    if(!g.s.trim()&&L){ L.s+=g.s; return; }
    out.push(g);
  });
  return out;
}
function lineKind(segs,explicit){
  if(explicit){ const sig=segs.filter(g=>g.s.trim()); return sig.length&&sig.every(g=>g.k==='t')?'t':'d'; }
  let d=0,n=0,t=0,x=0;
  segs.forEach(function(g){ const L=g.s.replace(/\s/g,'').length; if(g.k==='d') d+=L; else if(g.k==='n') n+=L; else if(g.k==='t') t+=L; else x+=L; });
  if(x) return 'x';
  const first=segs.find(g=>g.s.trim());
  if(first&&first.k==='d'&&d>=n*0.5) return 'd';
  const tot=d+n+t||1;
  if(d/tot>=0.6) return 'd';
  if(t/tot>=0.6) return 't';
  return 'n';
}

/* ---------- 화자 ---------- */
const NOT_A_NAME=/[.,!?…"'“”‘’()[\]{}<>/\\~]|\d{1,2}\s*$|^(주의|참고|경고|팁|메모|시간|장소|날짜|상태|tip|note|ps|p\.s)$/i;
/* 이름 + 구분 기호 + 대사:  하킴 | "…"  /  이름: 대사  /  @이름 » 대사  /  **이름** ｜ 대사 */
const SEP_CH='|｜:：/／>›»▶▷►→~∥·•⋮–—Ιǀ│┃∣¦ㅣ\\-';
const SEP_RE=new RegExp('^\\s*@?\\**\\s*([^\\s"“”\'‘’「」『』(\\[<#*'+SEP_CH+'][^"“”\'‘’「『\\n*'+SEP_CH+']{0,15}?)\\s*\\**\\s*(\\|\\||>>|->|-{1,2}|[|｜:：/／>›»▶▷►→~∥·•⋮–—Ιǀ│┃∣¦ㅣ])\\s*\\**\\s*(\\S[\\s\\S]*)$');
/* 이름 + (위 목록에 없는) 특수 기호 하나 + 따옴표 대사:  레비 ⸾ "…"  /  레비 ♡ "…"  /  레비 ★ 「…」
   기호는 글자 · 숫자 · 따옴표 · 괄호 · 흔한 문장부호가 아닌 것이면 무엇이든(이모지 포함). 지문과 헷갈리지 않게
   기호 바로 뒤에 따옴표가 와야 하고, 이름이 ‘~다’로 끝나면(문장) 이름으로 보지 않는다 */
const SYM_SEP_RE=/^\s*([가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,13}?(?:\s[가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,9}?)?)\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…~\-–—])\uFE0F?\s*([“"「『‘'«][\s\S]*)$/u;
/* [앱 v63 · 사용자: 이름과 대사 사이에 특수문자, 따옴표는 있을 수도 없을 수도] 같은 꼴이되 따옴표가 없어도 — 글에서 그 기호를 거듭 쓰거나 등록된 이름일 때만 인정(learnSeps) */
const SYM_SEP_NOQ=/^\s*([가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,13}?(?:\s[가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,9}?)?)\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…~\-–—])\uFE0F?\s*(\S[\s\S]*)$/u;
/* 막대 모양 글자는 모두 | 로 본다 (그리스 Ι · 세로줄 · 한글 ㅣ 등) */
const BAR_LIKE=/^[|｜Ιǀ│┃∣¦ㅣ]$/;
/* 눈에 안 보이는 글자(폭 없는 빈칸 · 이음표 · 방향 표시 · 결합 부호)는 이름 구분 기호가 아니다 —
   붙여 온 글의 문단 첫 글자 뒤에 끼어 있으면 모든 문단 첫 글자를 화자로 읽던 것 */
const INVIS_SEP=/^[\p{Cf}\p{M}\p{Z}⠀ㅤᅟᅠﾠ]+$/u;
/* 빈 칸처럼 보이는 글자(점자 빈칸 · 한글 채움 글자)가 낱말 한가운데 끼어 있으면 걷는다 — 줄 하나를 비우는 데 쓴 것은 남긴다 */
const BLANK_IN=/(?<=\S)[⠀ㅤᅟᅠﾠ]+(?=\S)/gu;
const visSep=s=>!!s&&!INVIS_SEP.test(s);
/* 한 낱말이 가운데서 끊긴 꼴: 한 글자 이름 + 문장부호 + 바로 한글(빈칸 없이) — 녹?스의 · 하·루 . 화자 구분으로 읽지 않는다 */
function glued(line,nm,sep){
  nm=String(nm||'').trim(); if(nm.length!==1||!/[가-힣]/.test(nm)||sep===':'||sep==='：'||BAR_LIKE.test(sep)) return false;   /* 쌍점 · 막대는 이름 구분 그대로 */
  if(!/^\p{P}+$/u.test(sep)) return false;   /* 기호(♡ ▷ ★ …)는 붙어 있어도 이름 구분 — 문장부호(? . , … · 등)만 끊긴 낱말로 본다 */
  const t=String(line||'').replace(/^[\s*]+/,'');
  return t.indexOf(nm+sep)===0&&/^\uFE0F?[가-힣]/.test(t.slice(nm.length+sep.length));
}
const sepOk=(line,nm,sep)=>visSep(sep)&&!glued(line,nm,sep);
/* 글을 읽기 전에 걷는 보이지 않는 글자 (이모지를 잇는 ZWJ 는 남긴다) */
const INVIS_RE=/[\u00ad\u034f\u180e\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]|\u200d(?!\p{Extended_Pictographic}|[\u2640\u2642\u2695\u2696\u2708\u2764])/gu;
function okName(nm){
  nm=String(nm||'').trim();
  return nm.length>=1&&nm.length<=14&&nm.split(/\s+/).length<=2&&!NOT_A_NAME.test(nm)&&!/^https?$/i.test(nm)&&!/^\d+$/.test(nm);
}
/* 글 전체에서 어떤 기호가 이름과 대사를 가르는지 읽는다:
   기호 바로 뒤에 따옴표가 온 적이 있거나, 같은 이름이 두 번 이상 / 이름 여럿이 그 기호를 쓰거나, 등록된 프로필이 쓰면 인정.
   막대(| ｜ │ ㅣ …)는 늘 — 이 글에서 배운 막대가 아니면 약하게(speakerOf0 의 거르개) */
const SEP_BARS=['|','｜','Ι','ǀ','│','┃','∣','¦','ㅣ'];
/* known: 등록된 프로필(그 이름이 쓴 기호는 이 글에서 인정), keep: 전에 배워 기억해 둔 기호(처음부터 인정) */
function learnSeps(lines,known,keep){
  const st={}, sym={};
  known=Array.isArray(known)?known:[];
  lines.forEach(function(L){
    const m=SEP_RE.exec(L);
    if(m&&okName(m[1])&&!glued(L,m[1],m[2])){
      const nm=m[1].trim(), s=st[m[2]]||(st[m[2]]={n:0,q:0,names:{},known:0});
      s.n++; if(/^[“"「『‘'«]/.test(m[3])) s.q++; s.names[nm]=(s.names[nm]||0)+1; if(known.length&&matchName(nm,known,true)) s.known++;
      return;
    }
    /* 이름 ⸾ 대사 — 목록 밖 특수 기호도 센다(따옴표가 있든 없든) */
    const y=SYM_SEP_NOQ.exec(L);
    if(y&&okName(y[1])&&sepOk(L,y[1],y[2])&&!/[다요]$/.test(y[1].trim())){
      const nm=y[1].trim(), s=sym[y[2]]||(sym[y[2]]={n:0,q:0,names:{},known:0});
      s.n++; if(/^[“"「『‘'«]/.test(y[3])) s.q++; s.names[nm]=(s.names[nm]||0)+1; if(known.length&&matchName(nm,known,true)) s.known++;
    }
  });
  const ok=new Set([':','：']);
  const kept=new Set((keep||[]).filter(s=>typeof s==='string'&&visSep(s))), fresh=[];
  kept.forEach(s=>ok.add(s));
  const rep=s=>{ const c=Object.keys(s.names).map(k=>s.names[k]); return s.n>=2&&(c.some(x=>x>=2)||c.length>=2); };
  /* 목록 밖 기호: 따옴표 대사가 뒤따랐거나 · 같은 글에서 거듭 쓰거나(이름 반복 · 이름 여럿) · 등록된 이름이 쓰면 인정.
     따옴표 · 거듭으로 배운 것은 기억해 다음 글에서도 처음부터 */
  Object.keys(sym).forEach(function(k){ const s=sym[k]; if(s.q>=1||s.known||rep(s)){ ok.add(k); if((s.q>=1||rep(s))&&!kept.has(k)) fresh.push(k); } });
  /* 막대 모양끼리는 같은 기호로 센다 */
  const bar=Object.keys(st).filter(k=>BAR_LIKE.test(k));
  if(bar.length>1){ const B={n:0,q:0,names:{},known:0}; bar.forEach(k=>{ const s=st[k]; B.n+=s.n; B.q+=s.q; B.known+=s.known||0; Object.keys(s.names).forEach(nm=>{ B.names[nm]=(B.names[nm]||0)+s.names[nm]; }); }); bar.forEach(k=>{ st[k]=B; }); }
  Object.keys(st).forEach(function(sep){
    const s=st[sep], c=Object.keys(s.names).map(k=>s.names[k]);
    if(s.q>=1||s.known||rep(s)) ok.add(sep);
    /* 기억할 것: 따옴표 대사가 뒤따른 적이 있는 기호(이 글로 새로 배운 것) — 다음 글에서도 처음부터 이름 구분으로 */
    if(s.q>=1&&sep!==':'&&sep!=='：'&&!kept.has(sep)&&fresh.indexOf(sep)<0) fresh.push(sep);
  });
  ok.fresh=fresh;
  /* 막대(| ｜ │ ㅣ …)는 따옴표 없이 한 번만 나와도 이름 구분 — 이 글에서 배우지 않은 막대는 ‘약하게’(speakerOf0 의 거르개를 거친다) */
  ok.weak=new Set();
  SEP_BARS.forEach(function(b){ if(!ok.has(b)){ ok.add(b); ok.weak.add(b); } });
  return ok;
}
/* 이름을 떼어 낸 대사 앞에 남은 구분 기호(| : 등)는 버린다 */
function speakerOf(line,known,seps){
  const r=speakerOf0(line,known,seps);
  if(r&&r.rest) r.rest=r.rest.replace(/^[\s|｜:：]+/,'');
  if(r&&statusLine(r.rest)) return null;   /* 「파트너: 하킴 / 유신 / 니힐」 — 이름표가 아니라 상태줄의 칸 이름 */
  return r;
}
/* 상태줄: 따옴표 없이 「 | 」 나 「 / 」 로 칸을 둘 이상 나눈 줄 — 「TURN 8 | D 41 | 날짜 | 장소」 · 「하킴 / 유신 / 니힐」.
   대사로 읽지 않는다(따옴표 · 화자를 붙이지 않게) */
function statusLine(t){
  t=String(t||'').replace(/\*\*/g,'');
  if(!t.trim()||t.length>400||/["“”「」『』]/.test(t)) return false;
  return (t.match(/\s[|｜]\s/g)||[]).length>=2||(t.match(/\s\/\s/g)||[]).length>=2;
}
function speakerOf0(line,known,seps){
  let m;
  /* **이름 |** 대사   /  **이름:** 대사 */
  m=/^\s*\*\*\s*([^*|:：\n]{1,20}?)\s*([|｜:：])?\s*\*\*\s*([|｜:：]|[^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…~\-–—]\uFE0F?(?=\s))?\s*(\S[\s\S]*)$/u.exec(line);   /* **이름** ♡ 대사 — 굵은 이름 뒤 기호 하나도 구분 */
  /* 1.13.14 — 구분 기호도 따옴표도 없이 굵은 글로 시작하는 줄(**갑자기** 바람이 불었다)은 화자가 아니다 (등록된 프로필 이름이면 예외) */
  if(m&&!NOT_A_NAME.test(m[1].trim())&&(m[2]||m[3]||/^[“"「『‘'«]/.test(m[4])||(known&&known.length&&matchName(m[1].trim(),known,true)))) return {who:m[1].trim(),rest:m[4]};
  m=SEP_RE.exec(line);
  const sp=seps||learnSeps([]);
  if(m&&okName(m[1])&&sp.has(m[2])&&!glued(line,m[1],m[2])){
    /* 따옴표 없이 막대 하나뿐인 줄(이 글에서 배운 막대가 아님): 한 낱말 이름(또는 등록된 프로필)이고 ‘~다 · ~요’ 로 끝나지 않을 때만 — 지문 속 | 를 이름으로 읽지 않게 */
    const nm=m[1].trim(), weak=sp.weak&&sp.weak.has(m[2])&&!/^[“"「『‘'«]/.test(m[3]);
    if(!weak||((!/\s/.test(nm)||(known&&known.length&&matchName(nm,known,true)))&&!/[다요]$/.test(nm))) return {who:nm,rest:m[3]};
  }
  /* 이름 I "대사" — 알파벳 I · l 을 막대 삼아 쓴 경우 (이름이 한글이고 바로 따옴표가 올 때만) */
  m=/^\s*([가-힣][^\s"“”'‘’「」『』]{0,13}(?:\s[가-힣][^\s"“”'‘’「」『』]{0,9})?)\s+[Il]\s+([“"「『][\s\S]*)$/.exec(line);
  if(m&&okName(m[1])) return {who:m[1].trim(),rest:m[2]};
  /* 이름 ⸾ "대사" — 이름과 대사 사이의 특수 기호 */
  m=SYM_SEP_RE.exec(line);
  if(m&&okName(m[1])&&sepOk(line,m[1],m[2])&&!/[다요]$/.test(m[1].trim())) return {who:m[1].trim(),rest:m[3]};
  /* 이름 ⸾ 대사(따옴표 없음) — 그 기호를 이 글에서 거듭 썼거나 · 등록된 이름이 썼거나 · 전에 배워 기억해 둔 것일 때(learnSeps 가 seps 에 넣는다) */
  m=/^\s*\**\s*([가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,13}?(?:\s[가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,9}?)?)\s*\**\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…])\uFE0F?\s*\**\s*(\S[\s\S]*)$/u.exec(line);
  if(m&&sepOk(line,m[1],m[2])&&sp.has(m[2])&&!(sp.weak&&sp.weak.has(m[2]))&&m[2]!==':'&&m[2]!=='：'&&okName(m[1])&&!/[다요]$/.test(m[1].trim())) return {who:m[1].trim(),rest:m[3]};
  /* [이름] 대사 */
  m=/^\s*[\[【]\s*([^\]】\n]{1,14}?)\s*[\]】]\s*(\S[\s\S]*)$/.exec(line);
  if(m&&!NOT_A_NAME.test(m[1])&&!/ooc/i.test(m[1])) return {who:m[1].trim(),rest:m[2]};
  /* 알려진 이름 바로 뒤 따옴표:  정현 "안녕"  /  정현 「안녕」 */
  if(known&&known.length){
    m=/^\s*(\S{1,14})\s+([“"「『][\s\S]*)$/.exec(line);
    if(m&&matchName(m[1],known)) return {who:m[1],rest:m[2]};
    /* 등록된 프로필 이름 바로 뒤 기호 하나(무엇이든) — 따옴표가 없어도 대사 구분:  니힐 ⸾ 대사 · 니힐 ▷ 대사 · **니힐** ♡ 대사 */
    m=/^\s*\**\s*([^\s"“”'‘’「」『』()\[\]<>#*]{1,14}(?:\s[^\s"“”'‘’「」『』()\[\]<>#*]{1,8})?)\s*\**\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…]{1,2})\uFE0F?\s*\**\s*(\S[\s\S]*)$/u.exec(line);
    if(m&&sepOk(line,m[1],m[2])&&matchName(m[1],known,true)) return {who:m[1].trim(),rest:m[3]};
  }
  return null;
}
/* 외국어 대사 · 한국어 뜻풀이 가르기 */
function scriptMix(t){
  t=String(t||'').replace(/<[^>]+>/g,'');
  const ko=(t.match(/[가-힣]/g)||[]).length;
  /* 외국어 = 한글이 아닌 모든 글자 (라틴 · 그리스 · 키릴 · 히브리 · 아랍 · 가나 · 한자 · 태국 …) */
  const fo=(t.match(/(?![\p{Script=Hangul}])\p{L}/gu)||[]).length;
  return {ko:ko,fo:fo,foreign:fo>=3&&ko/(ko+fo)<.15,korean:ko>=2&&ko/(ko+fo)>.5};
}
/* 괄호 · 따옴표로 감싼 해석 줄 — 이 꼴이면 짧은 외국어(嗯…… · Hm.) · 짧은 해석(응……)도 뜻풀이로 본다 */
const GLOSS_WRAP=/^[(（\[［『「"“'‘]([\s\S]+)[)）\]］』」"”'’]$/;
function foreignFor(prev,line){
  const k=scriptMix(prev); if(k.foreign) return true;
  return k.fo>=1&&k.ko===0&&GLOSS_WRAP.test(String(line||'').trim());
}
/* 외국어 대사 바로 뒤의 한국어 줄이 그 뜻인가: 괄호 · 따옴표로 감쌌거나, 짧고 지문처럼 ‘~다.’로 끝나지 않을 때 */
function glossOf(prevText,line,loose){
  const t=String(line||'').trim(); if(!t) return null;
  const m=GLOSS_WRAP.exec(t);
  const inner=m?m[1].trim():t;
  const k=scriptMix(inner); if(!(k.korean||(m&&k.ko>=1&&k.fo===0))) return null;
  /* 짧은 외국어(OK. · 嗯) 뒤 괄호 줄이 ‘~다’ 로 끝나면 해석이 아니라 행동 지문 — (고개를 끄덕인다) */
  if(m) return loose&&/다[.。…!?]*$/.test(inner)?null:inner;
  const plen=String(prevText||'').replace(/<[^>]+>/g,'').length;
  if(/다[.。…]*["”]?\s*$/.test(inner)) return null;
  /* 지문 문장(‘~다.’)이 들어 있거나 따옴표 대사를 품은 줄은 뜻풀이가 아니다 */
  if(/다[.。!?…]/.test(inner)||/["“「『][^"”」』]+["”」』]/.test(inner)) return null;
  if(inner.length>Math.max(60,plen*1.8)) return null;
  return inner;
}
/* 줄 전체가 괄호인 한국어 줄이 바로 앞 외국어 줄의 번역인가 → 번역 글 | null.
   보내는 쪽이 줄마다 같은 화자 이름을 붙였어도(이름 | 외국어 ↵ 이름 | (한국어)) · 따옴표가 없어 지문으로 읽힌 줄이어도 번역으로 붙인다 */
const PAREN_LINE=/^[(（\[［][^()（）\[\]［］]+[)）\]］]$/;
function parenGloss(prevText,line,named){   /* named: 두 줄에 같은 화자 이름이 붙어 있다 — 짧은 외국어(嗯… · Ja.)도 */
  const t=String(line||'').trim(); if(!PAREN_LINE.test(t)) return null;
  const f=scriptMix(prevText).foreign;
  return f||(named&&foreignFor(prevText,t))?glossOf(prevText,t,!f):null;
}
/* 이름만 있는 짧은 줄 (다음 줄이 ‘: 대사’ 처럼 기호로 시작할 때 화자로 본다) */
function nameLine(L){
  const t=String(L||'').trim();
  if(!t||t.length>20||/[.,!?…"'“”‘’「」『』()\[\]<>:：|｜]/.test(t)) return '';
  if(t.split(/\s+/).length>4) return '';
  return t;
}
const LEAD_SEP=/^\s*[:：|｜Ιǀ│┃∣¦ㅣ»›]\s*/;
/* 이름 + 구분 기호만 있는 줄 (하킴 | · **하킴 |** · 하킴:) — 이름이 대사 위 칸에 따로 있을 때. 다음 줄이 따옴표로 시작해야 */
const NAME_SEP_LINE=new RegExp('^\\s*\\**\\s*([^\\s"“”\'‘’「」『』(\\[<#*'+SEP_CH+'][^"“”\'‘’「『\\n*'+SEP_CH+']{0,15}?)\\s*\\**\\s*(?:\\|\\||>>|->|[|｜:：>›»▶▷►→~∥Ιǀ│┃∣¦ㅣ])\\s*\\**\\s*$');
const DLG_START=/^\s*\**\s*[“"「『‘'«]/;
function nameSepLine(L){ const m=NAME_SEP_LINE.exec(String(L||'')); return m&&okName(m[1])?m[1].trim():''; }

/* ---------- 예시로 배운 읽는 방법 ----------
   예시 한 덩어리(화자 이름부터 대사 끝까지, 해석이 있으면 해석까지)와 그 화자 이름 → 규칙
   {id, head:'inline'|'line', pre, post, gloss:null|{pre,post}|{ko:true}, name, ex}
   · inline : 이름 + 꾸밈 + 대사가 한 줄      【엘리오】 "…"  /  엘리오 » "…"
   · line   : 이름(+꾸밈)만 한 줄, 다음 줄이 대사   ⟪엘리오⟫ ↵ "…"
   · gloss  : 대사 뒤 해석 줄의 꼴 — 앞뒤 꾸밈((…) · → …)이 있으면 그것, 없으면 외국어 대사 뒤 한국어 줄
   별표(**)는 꾸밈으로 보지 않는다(텍스트 발췌는 굵게 표시를 먼저 걷는다) */
const RULE_OPEN=/^[“"「『‘'«(（\[]/;
function ruleLit(s){
  return String(s||'').replace(/\*/g,'').trim().split(/\s+/).filter(Boolean)
    .map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\d+/g,'\\d+')).join('\\s*');
}
const RULE_NAME='([^\\s"“”\'‘’「」『』*]{1,20}?(?:\\s[^\\s"“”\'‘’「」『』*]{1,12}?)?)';
const _ruleRe={};
function ruleRe(r){
  const k=[r.head,r.pre,r.post].join('\u0001');
  if(_ruleRe[k]!==undefined) return _ruleRe[k];
  const B='\\s*\\**\\s*', pre=ruleLit(r.pre), post=ruleLit(r.post);
  let src='^'+B+(pre?pre+B:'')+RULE_NAME;
  if(r.head==='line') src+=B+(post?post+B:'')+'$';
  else src+=post?B+post+B+'(\\S[\\s\\S]*)$':'\\**\\s+(?=[“"「『‘\'«(（\\[])(\\S[\\s\\S]*)$';
  let re=null; try{ re=new RegExp(src); }catch(e){}
  return (_ruleRe[k]=re);
}
function ruleName(nm){ nm=String(nm||'').trim(); return nm.length>=1&&nm.length<=20&&nm.split(/\s+/).length<=2&&!NOT_A_NAME.test(nm); }
/* 이 줄이 배운 꼴의 머리인가 → {rule, who, line:true} | {rule, who, rest} | null.  next: 다음 줄(꾸밈 없는 이름 줄일 때만 본다) */
function ruleHead(line,rules,next){
  const L=String(line||'');
  for(let i=0;i<(rules||[]).length;i++){
    const r=rules[i]; if(!r||!r.head) continue;
    const re=ruleRe(r); if(!re) continue;
    const m=re.exec(L); if(!m||!ruleName(m[1])) continue;
    if(r.head==='line'){
      if(!String(r.pre||'').replace(/\*/g,'').trim()&&!String(r.post||'').replace(/\*/g,'').trim()&&!DLG_START.test(next||'')) continue;
      return {rule:r,who:m[1].trim(),line:true};
    }
    return {rule:r,who:m[1].trim(),rest:m[2]};
  }
  return null;
}
/* 배운 꼴로 읽은 대사 뒤의 줄이 그 해석인가 → 해석 글(꾸밈 뗀 것) | null */
function ruleGloss(line,r,prevText){
  const g=r&&r.gloss; if(!g) return null;
  const t=String(line||'').trim(); if(!t) return null;
  if(g.ko) return scriptMix(prevText).foreign&&scriptMix(t).korean?t:null;
  const a=g.pre||'', b=g.post||''; if(!a&&!b) return null;
  if(a&&t.indexOf(a)!==0) return null;
  if(b&&(t.length<a.length+b.length||t.slice(-b.length)!==b)) return null;
  const inner=t.slice(a.length,b?t.length-b.length:t.length).trim();
  return inner||null;
}
/* 대사가 아직 안 닫혔나(여러 줄 대사) */
function quoteOpen(t){
  t=String(t||'');
  const n=(re)=>(t.match(re)||[]).length;
  return n(/"/g)%2===1||n(/“/g)>n(/”/g)||n(/「/g)>n(/」/g)||n(/『/g)>n(/』/g);
}
const RULE_LEAD=/^(?:ㄴ(?=\s)|[^\p{L}\p{N}])*/u, RULE_TAIL=/[^\p{L}\p{N}.!?…~。]*$/u;
function learnRule(ex,who){
  who=String(who||'').trim();
  const lines=String(ex||'').replace(/\r\n?/g,'\n').split('\n').map(x=>x.trim()).filter(Boolean);
  if(!lines.length) return {err:'예시 글을 넣어 주세요'};
  if(!who) return {err:'이 예시의 화자 이름을 적어 주세요'};
  const L0=lines[0], at=L0.toLowerCase().indexOf(who.toLowerCase());
  if(at<0) return {err:'첫 줄에서 「'+who+'」 를 찾지 못했습니다 — 화자 이름이 있는 줄부터 넣어 주세요'};
  const pre=L0.slice(0,at).replace(/\*/g,'').trim();
  if(pre.length>12) return {err:'이름 앞 글이 깁니다 — 예시는 화자 이름(과 그 꾸밈)부터 시작해 주세요'};
  const after=L0.slice(at+who.length);
  const pm=/^[^\p{L}\p{N}"“”'‘’「『«(（]*/u.exec(after);
  const post=pm[0].replace(/\*/g,'').trim(), rest=after.slice(pm[0].length).trim();
  const head=rest?'inline':'line';
  const body=head==='inline'?[rest].concat(lines.slice(1)):lines.slice(1);
  if(!body.length) return {err:'이름 다음 줄에 대사가 있어야 합니다'};
  if(head==='inline'&&!post&&!RULE_OPEN.test(rest)) return {err:'이름과 대사 사이에 구분 기호(| : 】 » 등)나 따옴표가 있어야 같은 꼴을 찾을 수 있습니다'};
  let gloss=null;
  if(body.length>=2){
    const last=body[body.length-1], lead=(RULE_LEAD.exec(last)||[''])[0].trim(), tail=(RULE_TAIL.exec(last)||[''])[0].trim();
    const flead=(RULE_LEAD.exec(body[0])||[''])[0].trim();
    const kL=scriptMix(last), kF=scriptMix(body.slice(0,-1).join(' '));
    if(lead&&lead!==flead) gloss={pre:lead,post:tail};
    else if(kL.korean&&kF.foreign) gloss={ko:true};
  }
  return {rule:{id:'r'+uid(6),head:head,pre:pre,post:post,gloss:gloss,name:who,ex:lines.join('\n').slice(0,240),t:Date.now()}};
}
/* 규칙을 사람 말로: 【이름】 대사 · 해석 (…) */
function ruleLabel(r){
  if(!r) return '';
  const nm=(r.pre||'')+'이름'+(r.post||'');
  let s=r.head==='line'?nm+' ↵ 대사':nm+(r.post?' ':' ')+'대사';
  if(r.gloss) s+=' · 해석 '+(r.gloss.ko?'(다음 줄 한국어)':(r.gloss.pre||'')+'…'+(r.gloss.post||''));
  return s;
}
/* 글에서 이 규칙으로 잡히는 화자 머리 수 */
function ruleCount(raw,r){
  const L=String(raw||'').replace(/\r\n?/g,'\n').split('\n'); let n=0;
  for(let i=0;i<L.length;i++){ if(!L[i].trim()) continue; let j=i+1; while(j<L.length&&!L[j].trim()) j++; if(ruleHead(L[i],[r],L[j]||'')) n++; }
  return n;
}
/* a line that only names who speaks next (rofan export label, ■ 이름, **이름**) */
function labelOf(line,known){
  let m=/^\s*(?:[▪▫■□●•◆◇▶▸➤]︎?\s*)\**\s*([^*\n]{1,16}?)\s*\**\s*$/.exec(line);
  if(m&&/^\s*[▪▫■□●•◆◇▶▸➤]/.test(line)&&!NOT_A_NAME.test(m[1])) return m[1].trim();
  m=/^\s*\*\*([^*\n]{1,14})\*\*\s*$/.exec(line);
  if(m&&known&&matchName(m[1],known)) return m[1].trim();
  m=/^\s*([^\s][^\n]{0,13})\s*$/.exec(line);
  if(m&&known&&matchName(m[1],known,true)) return m[1].trim();
  return '';
}
/* 이름 비교 열쇠: 유니코드 꼴(NFC — 자모가 풀려 온 한글) · 눈에 안 보이는 글자 · 빈칸 · 대소문자를 무시 */
const norm=s=>{ s=String(s||''); try{ s=s.normalize('NFC'); }catch(e){} return s.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g,'').replace(/\s+/g,'').toLowerCase(); };
/* 프로필 찾기 열쇠: 위에 더해 이름을 감싼 꾸밈(**이름** · [이름] · 「이름」 · 이름: · 이름 |)도 뗀다 */
const nameKey=s=>norm(s).replace(/^[*_~\[(（「『【〔<《"'“‘■]+/,'').replace(/[*_~\])）」』】〕>》"'”’:：|｜]+$/,'');
function matchName(s,known,exact){
  const k=nameKey(s); if(!k) return null;
  const all=known.map(c=>[c,[c.name].concat(c.aliases||[]).map(nameKey).filter(Boolean)]);
  /* 같은 이름(다른 이름 포함)이 있으면 언제나 그 프로필 — 앞쪽 프로필의 ‘~님 · ~이’ 꼴 짐작보다 먼저 */
  for(let i=0;i<all.length;i++) if(all[i][1].indexOf(k)>=0) return all[i][0];
  if(exact) return null;
  for(let i=0;i<all.length;i++){
    const names=all[i][1];
    for(let j=0;j<names.length;j++) if(names[j].length>=2&&k.indexOf(names[j])===0&&k.length-names[j].length<=2) return all[i][0];   /* 성지후님, 정현이 */
  }
  return null;
}
/* 화자 짐작(앞뒤 지문의 낱말로 화자 고르기)은 뺐다 — 대사 앞(위)에 붙은 이름 · 예시로 배운 읽는 방법으로만 나눈다 */

/* ---------- HTML ---------- */
function sanitizeHtml(src,scope,opt){
  opt=opt||{};
  const d=new DOMParser().parseFromString('<!doctype html><html><head></head><body>'+src+'</body></html>','text/html');
  let css='';
  $$('style',d).forEach(function(s){ css+=scopeCss(s.textContent,'.'+scope)+'\n'; s.remove(); });
  $$('script,iframe,object,embed,link,meta,base,noscript,template,form,input,textarea,select,button,frame,frameset,applet',d).forEach(n=>n.remove());
  $$('*',d.body).forEach(function(n){
    Array.prototype.slice.call(n.attributes).forEach(function(a){
      const nm=a.name.toLowerCase(), v=a.value;
      if(nm.indexOf('on')===0||nm==='srcdoc'||nm==='formaction') n.removeAttribute(a.name);
      else if((nm==='href'||nm==='src'||nm==='xlink:href')&&/^\s*javascript:/i.test(v)) n.removeAttribute(a.name);
      else if(nm==='style'&&/expression\(|javascript:|position\s*:\s*fixed/i.test(v)) n.setAttribute('style',v.replace(/position\s*:\s*fixed/ig,'position:absolute'));
    });
    if(n.tagName==='DETAILS'&&opt.detailsOpen) n.setAttribute('open','');
    if(n.tagName==='A') n.removeAttribute('href');
  });
  return {html:d.body.innerHTML,css:css};
}
function scopeCss(css,scope){
  try{
    const sh=new CSSStyleSheet(); sh.replaceSync(css.replace(/@import[^;]+;/g,''));
    return Array.prototype.map.call(sh.cssRules,r=>scopeRule(r,scope)).join('\n');
  }catch(e){ return ''; }
}
function scopeRule(r,scope){
  if(r.type===1){
    const sel=r.selectorText.split(',').map(function(s){
      s=s.trim().replace(/^(html|body|:root)(\s+|$)/,'').replace(/^(html|body)\b/,'');
      return s?scope+' '+s:scope;
    }).join(',');
    return sel+'{'+r.style.cssText+'}';
  }
  if(r.type===4) return '@media '+r.conditionText+'{'+Array.prototype.map.call(r.cssRules,x=>scopeRule(x,scope)).join('')+'}';
  if(r.type===7||r.type===5) return r.cssText;
  return '';
}
/* HTML → 표시 글 (지문 = *…*, 굵게 = **…**) — 형식 '글'을 골랐을 때 HTML 을 풀어 읽는다 */
function htmlToMarked(html){
  const d=new DOMParser().parseFromString('<body>'+html+'</body>','text/html');
  $$('script,style,template',d).forEach(n=>n.remove());
  let out='';
  /* 줄바꿈을 글자 그대로 두는 곳(<pre>, white-space: pre · pre-wrap · pre-line · break-spaces) 안의 줄바꿈은 지킨다 */
  const PRE_WS=/white-space\s*:\s*(pre|pre-wrap|pre-line|break-spaces)\b/i;
  (function walk(n,pre){
    if(n.nodeType===3){ out+=pre?n.nodeValue.replace(/\r\n?/g,'\n').replace(/[ \t\f\v]+/g,' '):n.nodeValue.replace(/\s+/g,' '); return; }
    if(n.nodeType!==1) return;
    const tg=n.tagName;
    pre=pre||tg==='PRE'||PRE_WS.test(n.getAttribute('style')||'');
    const kid=c=>walk(c,pre);
    if(tg==='BR'){ out+='\n'; return; }
    const block=/^(P|DIV|LI|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR|DETAILS|SUMMARY|UL|OL|TABLE|HR)$/.test(tg);
    const kind=(n.getAttribute('data-kind')||'').toLowerCase();
    if(block&&out&&!/\n$/.test(out)) out+='\n';
    if(tg==='HR'){ out+='---\n'; return; }
    const it=tg==='EM'||tg==='I'||/scene|narration/.test(kind);
    const bd=(tg==='B'||tg==='STRONG');
    if(it||bd){
      /* 안쪽 글만 감싼다: 빈 칸은 표시 없이, 줄마다 따로 (표시가 문단 경계를 넘지 않게) */
      const save=out; out='';
      Array.prototype.forEach.call(n.childNodes,kid);
      const inner=out, a=it?'*':'', z=a;   /* 굵게는 표시하지 않는다 (예전과 같이) */
      out=save+inner.split('\n').map(function(l){ const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(l); return m[2]?m[1]+a+m[2]+z+m[3]:l; }).join('\n');
    }
    else Array.prototype.forEach.call(n.childNodes,kid);
    if(block&&!/\n$/.test(out)) out+='\n';
    if(/rofan-block/.test(n.className||'')) out+='\n';
  })(d.body,false);
  /* 띄어 붙은 기울임(*a* *b*)은 하나로 — 줄은 넘지 않는다 */
  return out.replace(/(?<!\*)\*([ \t]+)\*(?!\*)/g,'$1').replace(/\n{3,}/g,'\n\n').trim();
}

/* ---------- 채팅 · 메모 헤더 ---------- */
function bracketSegs(block){
  const out=[]; let d=0,start=-1;
  for(let i=0;i<block.length;i++){
    const c=block[i];
    if(c==='['){ if(d===0) start=i+1; d++; }
    else if(c===']'){ d--; if(d===0&&start>=0){ out.push(block.slice(start,i)); start=-1; } if(d<0) d=0; }
  }
  if(d>0&&start>=0) out.push(block.slice(start));
  return out.map(t=>t.replace(/^\n+|\n+$/g,'')).filter(t=>t.trim()!=='');
}
function splitNames(v){ return String(v||'').split(/\s*[,،、;]\s*|\s+및\s+|\s+와\s+|\s+과\s+|\s+and\s+/i).map(x=>x.trim()).filter(Boolean); }
const LB_FROM=/^\s*(?:(?:보낸\s*(?:사람|이|분)|발신\s*(?:자|인)|송신\s*(?:자|인)|작성자|sender)\s*(?:[:：]|\s|$)|(?:발신|송신|from)\s*(?:[:：]|$))/i;
const LB_TIME=/^\s*(?:(?:발신\s*(?:시간|시각|일시)|보낸\s*(?:시간|시각|날짜)|받은\s*(?:시간|시각)|전송\s*(?:시간|시각)|수신\s*(?:시간|시각)|작성\s*(?:시간|시각|일시))\s*(?:[:：]|\s|$)|(?:시간|시각|일시|날짜|time|date)\s*(?:[:：]|$))/i;
const LB_TO=/^\s*(?:(?:받는\s*(?:사람|이|분|곳)|받은\s*(?:사람|이)|수신\s*(?:자|인)|recipient)\s*(?:[:：]|\s|$)|(?:수신|to)\s*(?:[:：]|$))/i;
const LB_TITLE=/^\s*(?:(?:메모\s*제목|제목|타이틀|표제|subject)\s*(?:[:：]|\s|$)|(?:title)\s*(?:[:：]|$))/i;
const LB_ANY=[LB_FROM,LB_TIME,LB_TO,LB_TITLE];
function stripLab(s,re){ const v=String(s==null?'':s); return (re&&re.test(v)?v.replace(re,''):v).replace(/^\s*[:：]\s*/,'').trim(); }
function hasLab(s){ return LB_ANY.some(r=>r.test(s)); }
function isTimeish(s){ return /\d{1,2}\s*[:：]\s*\d{2}/.test(s)||/(오전|오후|AM|PM)\s*\d/i.test(s); }
function isDateish(s){ return /\d{1,2}\s*[\/.\-]\s*\d{1,2}/.test(s)||/\d{1,2}\s*월\s*\d{1,2}/.test(s)||/\d{4}\s*[.\-\/]\s*\d{1,2}/.test(s)||/\d{1,2}\s*월/.test(s); }
function isWhenish(s){ return isTimeish(s)||isDateish(s); }
/* 머리줄 <이름 / 시간 …> — 글 속 HTML 태그(<span style="…"> 등)는 머리줄이 아님 (줄이 갈려 줄 간격이 튀었다) */
const HTML_TAG_RE=/^\/?\s*([a-zA-Z][\w-]*)(\s+[\w:-]+(\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?)*\s*\/?$/;
const HTML_TAG_OK=/^(b|strong|i|em|u|s|del|strike|small|big|sub|sup|mark|br|span|font|ruby|rt|rp|div|p|a|img|hr|h[1-6]|ul|ol|li|table|tr|td|th|tbody|thead|blockquote|pre|code|details|summary|section|article|header|footer|figure|figcaption|center|q|abbr|cite|label|wbr|ins)$/i;
function headInner(L){ const m=/^\s*<\s*([^<>]*?)\s*>\s*$/.exec(String(L==null?'':L)); if(!m) return null; const t=HTML_TAG_RE.exec(m[1]); if(t&&HTML_TAG_OK.test(t[1])) return null; return m[1]; }
function headFields(inner){
  const raw=String(inner==null?'':inner).split('/'), out=[raw[0]];
  for(let i=1;i<raw.length;i++){
    const prev=out[out.length-1];
    if(/(?:^|[\s:：,([\/])\d{1,4}\s*$/.test(prev)&&/^\s*\d{1,2}(?!\d)/.test(raw[i])&&!/^\s*\d{1,2}\s*[:：]\s*\d{2}/.test(raw[i])) out[out.length-1]=prev+'/'+raw[i];
    else out.push(raw[i]);
  }
  return out.map(x=>x.trim());
}
function chatSlots(f){
  const n=f.length, idx={who:-1,time:-1,to:-1};
  for(let i=0;i<n;i++){
    if(idx.who<0&&LB_FROM.test(f[i])) idx.who=i;
    if(idx.time<0&&LB_TIME.test(f[i])) idx.time=i;
    if(idx.to<0&&LB_TO.test(f[i])) idx.to=i;
  }
  const taken=[idx.who,idx.time,idx.to].filter(i=>i>=0);
  const free=[]; for(let i=0;i<n;i++) if(taken.indexOf(i)<0) free.push(i);
  if(idx.who<0&&idx.time<0&&idx.to<0){
    if(n>=3){ idx.who=0; idx.time=1; idx.to=2; }
    else if(n===2){ idx.who=0; if(isWhenish(f[1])) idx.time=1; else idx.to=1; }
    return idx;
  }
  ['who','time','to'].forEach(function(k){
    if(idx[k]>=0) return;
    for(let i=0;i<free.length;i++){
      const c=free[i];
      if(k==='time'&&!isWhenish(f[c])&&free.length>1) continue;
      if(k!=='time'&&isWhenish(f[c])&&!hasLab(f[c])&&free.length>1) continue;
      idx[k]=c; free.splice(i,1); return;
    }
  });
  return idx;
}
function chatHead(L){
  const inner=headInner(L);
  if(inner==null||inner==='') return null;
  let f=headFields(inner);
  if(f.length<2) return null;
  if(f.length>3&&!f.some(hasLab)) f=[f[0],f.slice(1,-1).join(' '),f[f.length-1]];
  const named=f.some(x=>LB_FROM.test(x)||LB_TO.test(x));
  if(!named&&(f.some(x=>LB_TITLE.test(x))||isWhenish(f[0]))) return null;
  const idx=chatSlots(f);
  const who=idx.who>=0?stripLab(f[idx.who],LB_FROM):'';
  const time=idx.time>=0?stripLab(f[idx.time],LB_TIME):'';
  let to=idx.to>=0?stripLab(f[idx.to],LB_TO):'';
  if(!who) return null;
  let mis='';
  const mm=/^([\s\S]*?)\s*[（(]\s*(?:본래|원래|실제|진짜)?\s*(?:보내려\s*한?|보낼)?\s*사람\s*[:：]?\s*([\s\S]*?)\s*[）)]\s*$/.exec(to);
  if(mm){ to=mm[1].trim(); mis=mm[2].trim(); }
  return {who:who,time:time,to:to,tos:splitNames(to),mis:mis};
}
function memoHead(L){
  const inner=headInner(L);
  if(inner==null||inner===''||inner.length>90) return null;
  const f=headFields(inner);
  if(f.some(x=>LB_FROM.test(x)||LB_TO.test(x))) return null;
  if(f.length>=3&&chatHead(L)) return null;
  let wi=-1,ti=-1;
  for(let i=0;i<f.length;i++){ if(wi<0&&LB_TIME.test(f[i])) wi=i; if(ti<0&&LB_TITLE.test(f[i])) ti=i; }
  if(wi<0) for(let i=0;i<f.length;i++) if(i!==ti&&isWhenish(f[i])){ wi=i; break; }
  if(ti<0) for(let i=f.length-1;i>=0;i--) if(i!==wi&&f[i]){ ti=i; break; }
  let when=wi>=0?stripLab(f[wi],LB_TIME):'';
  let tag=ti>=0?stripLab(f[ti],LB_TITLE):'';
  if(wi>=0&&ti!==wi+1&&f.length>2&&isDateish(f[wi])&&f[wi+1]&&isTimeish(f[wi+1])&&wi+1!==ti) when=when+' '+stripLab(f[wi+1],LB_TIME);
  if(wi===ti) tag='';
  if(!when&&!f.some(hasLab)) return null;
  if(/^(제목\s*없음|없음|무제|없다|-|—)$/.test(tag)) tag='';
  return {when:when,tag:tag};
}
function memoDate(s){
  s=String(s||''); const out={mo:0,dy:0,hh:-1,mi:0};
  let m=/(\d{4})[.\-\/]\s*(\d{1,2})[.\-\/]\s*(\d{1,2})/.exec(s);
  if(m){ out.mo=+m[2]; out.dy=+m[3]; }
  else{ m=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})/.exec(s); if(m){ out.mo=+m[1]; out.dy=+m[2]; } else { m=/(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(s); if(m){ out.mo=+m[1]; out.dy=+m[2]; } } }
  const t=/(\d{1,2})\s*[:：]\s*(\d{2})/.exec(s);
  if(t){ out.hh=+t[1]; out.mi=+t[2]; if(/오후|PM/i.test(s)&&out.hh<12) out.hh+=12; if(/오전|AM/i.test(s)&&out.hh===12) out.hh=0; }
  return out;
}
function memoWhenLabel(w){
  const n=memoDate(w); if(!n.mo) return w||'';
  const tm=n.hh<0?'':' '+(n.hh<12?'오전 ':'오후 ')+(n.hh%12===0?12:n.hh%12)+':'+('0'+n.mi).slice(-2);
  return n.mo+'월 '+n.dy+'일'+tm;
}

/* ---------- 본체 ---------- */
/* 앱에서 긁어 오며 줄이 합쳐진 채팅 · 메모: 한 줄에 머리(<보낸 사람 / 발신시간 … >)와 내용이 붙어 있으면 머리를 제 줄로 떼어 낸다.
   <b> 같은 꾸밈 태그는 머리가 아니라 그대로 둔다 */
function splitHeads(raw){
  if(raw.indexOf('<')<0) return raw;
  return raw.split('\n').map(function(L){
    if(L.indexOf('<')<0||headInner(L)!=null) return L;
    const re=/<[^<>\n]*>/g, parts=[]; let m, last=0;
    while((m=re.exec(L))){
      const h=m[0]; if(!(chatHead(h)||memoHead(h))) continue;
      const before=L.slice(last,m.index).trim(); if(before) parts.push(before);
      parts.push(h); last=m.index+h.length;
    }
    if(!parts.length) return L;
    const rest=L.slice(last).trim(); if(rest) parts.push(rest);
    return parts.join('\n');
  }).join('\n');
}
function detectFmt(raw){
  if(/data-rofan-export|class=["']rofan-block/.test(raw)) return 'rofan';
  const lines=raw.split('\n');
  let ch=0,mm=0;
  for(let i=0;i<lines.length&&i<4000;i++){ if(chatHead(lines[i])) ch++; else if(memoHead(lines[i])) mm++; }
  if(ch>=1) return 'chat';
  if(mm>=1) return 'memo';
  return 'text';
}
function makeKeys(blocks){
  const seen={};
  blocks.forEach(function(b){
    const base=b.type+':'+hash((b.who||'')+'|'+(b.text||b.html||b.title||'')+'|'+(b.time||''));
    seen[base]=(seen[base]||0)+1;
    b.key=base+(seen[base]>1?'_'+seen[base]:'');
  });
  return blocks;
}

/* opt: {fmt, split:'line'|'blank', mode:'auto'|'quote'|'asterisk'|'none', thought, details, ooc, known:[chars], rules:[예시로 배운 읽는 방법]} */
/* 줄글로 간주(내용 칸의 켬/끔): 대사 · 지문 · 화자를 가르지 않고 글 그대로 — 줄마다 문단(빈 줄은 문단 사이),
   별표(*)만 걷는다. 이름 · 따옴표 · 뜻풀이 · OOC 걷기 같은 읽기는 하지 않는다 */
function parseProse(raw,opt){
  let s=String(raw||'');
  if(/data-rofan-export|class=["']rofan-block/.test(s)||(/^\s*</.test(s)&&/<\/(p|div|span|em|br)\b/i.test(s))) s=htmlToMarked(s);
  s=s.replace(/\*+/g,'');
  const blocks=[]; let gap=false;
  s.split('\n').forEach(function(L){
    const t=L.trim();
    if(!t){ gap=blocks.length>0; return; }
    blocks.push({type:'p',kind:'x',who:'',text:t,segs:[{k:'x',s:t}],gap:gap,explicit:false,lead:''}); gap=false;
  });
  return {fmt:'text',mode:'none',prose:true,blocks:makeKeys(blocks),names:[]};
}
function parseDoc(raw,opt){
  opt=opt||{};
  raw=String(raw||'').replace(/\r\n?/g,'\n').replace(/ /g,' ').replace(INVIS_RE,'').replace(BLANK_IN,'');
  if(opt.prose) return parseProse(raw,opt);   /* 줄글로 간주 */
  if(opt.fmt!=='html') raw=splitHeads(raw);
  let fmt=opt.fmt&&opt.fmt!=='auto'?opt.fmt:detectFmt(raw);
  const known=opt.known||[];
  if(fmt==='rofan'){ raw=htmlToMarked(raw); fmt='text'; }
  if(opt.fmt==='text'&&/^\s*</.test(raw)&&/<\/(p|div|span|em)>/i.test(raw)) raw=htmlToMarked(raw);
  if(fmt==='html') return {fmt:'html',mode:'none',blocks:makeKeys([htmlBlock(raw,opt)]),names:[]};
  const src=stripNoise(raw,opt);
  if(fmt==='chat') return parseChatDoc(src,opt);
  if(fmt==='memo') return parseMemoDoc(src,opt);
  return parseTextDoc(src,opt,known);
}
function htmlBlock(html,opt){
  const scope='mmh'+hash(html).slice(0,6);
  const s=sanitizeHtml(html,scope,{detailsOpen:opt.details==='open'});
  return {type:'html',kind:'x',html:s.html,css:s.css,scope:scope,text:'',who:''};
}
function parseTextDoc(src,opt,known){
  src=balanceStars(src);
  const mode=opt.mode&&opt.mode!=='auto'?opt.mode:detectMode(src);
  const lines=src.split('\n');
  const seps=learnSeps(lines,known,opt.seps);
  const blocks=[];
  /* 화자 처리 제거(문단별 줄글 간주): 고른 줄은 이름 · 따옴표를 가르지 않고 글 그대로 한 문단.
     어느 줄에서 나온 문단인지(src) 적어 두어 고를 때 그 줄을 기억한다 */
  const plainSet=new Set((opt.plain||[]).map(x=>String(x).trim()));
  let curL='';
  const push0=blocks.push;
  blocks.push=function(b){ if(b&&b.src==null) b.src=curL; return push0.call(this,b); };
  let gap=false,label='',once='',onceN='',onceL='';
  /* 예시로 배운 읽는 방법: rWho = 이름 줄 다음 대사가 이어지는 동안의 화자, rLast = 그 꼴로 읽은 마지막 대사(뒤 해석 줄을 붙일 자리) */
  const rules=(opt.rules||[]).filter(r=>r&&r.head);
  let rWho='',rRule=null,rLead='',rLast=null,rLastRule=null;
  const nextLine=i=>{ for(let j=i+1;j<lines.length;j++){ if(lines[j].trim()) return lines[j]; } return ''; };
  for(let i=0;i<lines.length;i++){
    const L=lines[i];
    if(!L.trim()){ gap=blocks.length>0; rWho=''; continue; }
    const tL=L.trim(); curL=tL;
    if(plainSet.size&&plainSet.has(tL)){
      const t=tL.replace(/\*+/g,'').trim();
      if(t) blocks.push({type:'p',kind:'x',who:'',text:t,segs:[{k:'x',s:t}],gap:gap,explicit:true,lead:'',plain:true});
      gap=false; label=''; once=''; onceN=''; rWho=''; rLast=null; continue;
    }
    /* HTML 덩어리 */
    if(BLOCK_TAGS.test(tL)){
      let buf=[L],depth=tagDepth(L),j=i;
      while(depth>0&&j+1<lines.length){ j++; buf.push(lines[j]); depth+=tagDepth(lines[j]); }
      i=j;
      const b=htmlBlock(buf.join('\n'),opt); b.gap=gap; gap=false; blocks.push(b); continue;
    }
    if(/^\s*(-{3,}|\*{3,}|_{3,}|={3,}|ㅡ{3,}|(\*\s*){3,}|(-\s*){3,}|[～~]{3,}|[◇◆·•∙○●]{3,})\s*$/.test(L)){
      blocks.push({type:'hr',kind:'x',text:tL,gap:gap}); gap=false; label=''; continue;
    }
    let m=/^\s*(#{1,3})\s+(.+)$/.exec(L);
    if(m&&opt.md!=='raw'){ blocks.push({type:'hd',kind:'x',text:m[2],lv:m[1].length,gap:gap}); gap=false; continue; }
    let rh=null;
    if(rules.length){
      /* 배운 꼴로 읽은 대사 바로 뒤의 해석 줄 */
      const pb0=blocks[blocks.length-1];
      if(rLast&&pb0===rLast&&!pb0.gloss){ const g=ruleGloss(L,rLastRule,pb0.text); if(g){ pb0.gloss=g; gap=false; rWho=''; rLast=null; continue; } }
      if(!rWho){
        rh=ruleHead(L,rules,nextLine(i));
        if(rh&&rh.line){ rWho=rh.who; rRule=rh.rule; rLead=tL.replace(/\*\*/g,'').trim(); onceN=''; once=''; continue; }
      }
    }
    if(!rh&&!rWho){
      /* 하킴 |  ← 이름만 따로 한 줄, 다음 줄이 대사 */
      const ns=nameSepLine(L);
      if(ns&&DLG_START.test(nextLine(i))){ onceN=ns; onceL=tL.replace(/\*\*/g,'').trim(); continue; }
      const lb=labelOf(L,known);
      if(lb){ label=lb; continue; }
      /* 이름만 있는 줄 다음 줄이 ‘: 대사’ — 그 한 줄의 화자 */
      const nl=nameLine(L);
      if(nl&&LEAD_SEP.test(nextLine(i))&&!LEAD_SEP.test(L)){ once=nl; continue; }
    }
    let who='',text=L,explicit=false,lead='',byRule=null;
    if(rh){
      who=rh.who; text=rh.rest; explicit=true; byRule=rh.rule; once=''; onceN='';
      lead=L.slice(0,Math.max(0,L.length-rh.rest.length)).replace(/\*\*/g,'').trim();
      rWho=quoteOpen(text)?who:''; rRule=rh.rule; rLead='';   /* 안 닫힌 대사는 다음 줄로 이어진다 */
    }
    else if(rWho){
      who=rWho; explicit=true; byRule=rRule; lead=rLead; rLead='';
      /* 이름 줄 아래 대사: 안 닫혔거나 다음 줄도 대사로 시작하면 같은 사람 */
      if(!quoteOpen(text)&&!(rRule&&rRule.head==='line'&&DLG_START.test(nextLine(i)))) rWho='';
    }
    else if(once&&LEAD_SEP.test(L)){ who=once; text=L.replace(LEAD_SEP,''); explicit=true; lead=once+' :'; once=''; }
    else if(onceN){ who=onceN; explicit=true; lead=onceL; onceN=''; once=''; }
    else{
      once='';
      const sp=speakerOf(L,known,seps);
      if(sp){ who=sp.who; text=sp.rest; explicit=true; lead=L.slice(0,Math.max(0,L.length-sp.rest.length)).replace(/\*\*/g,'').trim(); }
      else if(label) who=label;
    }
    /* 외국어 대사 바로 뒤 한국어 뜻풀이는 그 대사에 붙인다 */
    const pb=blocks[blocks.length-1];
    if(pb&&pb.type==='p'&&pb.kind==='d'&&!pb.gloss&&!explicit&&foreignFor(pb.text,L)){
      const g=glossOf(pb.text,L,!scriptMix(pb.text).foreign);
      if(g){ pb.gloss=g; gap=false; continue; }
    }
    if(pb&&pb.type==='p'&&!pb.gloss&&!pb.plain&&(explicit?pb.explicit&&who===pb.who:pb.kind!=='d')){
      const g=parenGloss(pb.text,text,explicit);
      if(g){ pb.gloss=g; gap=false; rLast=null; continue; }
    }
    /* 외국어 대사 바로 뒤 같은 줄 괄호 속 한국어 뜻풀이:  "English…" (한국어…) → 대사 + 뜻풀이(다음 줄 뜻풀이와 같게) */
    let gl0=null;
    { const gm=/^(\s*[“"「『‘'«][\s\S]*[”"」』’'»])\s*[(（]([^()（）]+)[)）]\s*$/.exec(text);
      if(gm){ const a=scriptMix(gm[1]), b=scriptMix(gm[2]);
        if((a.foreign||(a.fo>=1&&a.ko===0))&&(b.korean||(b.ko>=1&&b.fo===0))){ text=gm[1].trim(); gl0=gm[2].trim(); } } }
    let segs=segment(text,mode,opt);
    if(!explicit&&mode!=='none'&&statusLine(text)) segs=[{k:'n',s:text}];   /* 상태줄은 지문처럼 */
    /* '이름: 대사' 처럼 화자가 분명한데 따옴표가 없으면 그 줄은 대사다 */
    if(explicit&&mode!=='none'&&!segs.some(g=>g.k==='d'||g.k==='t')&&!/^\s*\*[^*]/.test(text)) segs=segs.map(g=>({k:'d',s:g.s}));
    const kind=lineKind(segs,explicit&&!/^\s*\*[^*]/.test(text));
    /* [1.13.39] 이름표 줄(■ 이름)로만 정해진 화자는 *…* 지문에 붙이지 않는다 — 사용자: 로판에서 지문 긁어오니까 대사 말고 지문까지 화자가 방 char 이름으로 뜬다.
       이름표는 그 아래 대사 · 따옴표 없는 줄(내 응답의 줄글) · 지문 섞인 대사를 그 사람 말로 놓기 위한 것 — 별표로 감싼 지문은 누구 말도 아니다 */
    if(!explicit&&who&&kind==='n'&&/^\s*\*[^*]/.test(text)) who='';
    const nb={type:'p',kind:kind,who:who,text:text,segs:segs,gap:gap,explicit:explicit,lead:lead};
    if(gl0) nb.gloss=gl0;
    blocks.push(nb);
    if(byRule){ rLast=nb; rLastRule=byRule; } else rLast=null;
    gap=false;
  }
  /* 문단 모으기: 빈 줄 사이를 한 덩어리로 */
  let out=blocks;
  if(opt.split==='blank'){
    out=[];
    blocks.forEach(function(b){
      const L=out[out.length-1];
      if(L&&b.type==='p'&&L.type==='p'&&!b.gap&&!b.explicit&&!L.plain&&(b.who===L.who)){
        L.text+='\n'+b.text; L.segs=L.segs.concat([{k:L.segs.length?L.segs[L.segs.length-1].k:'n',s:'\n'}],b.segs);
        if(L.kind!==b.kind) L.kind=L.kind==='d'||b.kind==='d'?'d':L.kind;
        return;
      }
      out.push(b);
    });
  }
  const names=[];
  out.forEach(b=>{ if(b.who&&names.indexOf(b.who)<0) names.push(b.who); });
  return {fmt:'text',mode:mode,blocks:makeKeys(out),names:names,newSeps:seps.fresh||[]};
}
function tagDepth(line){
  let d=0; const re=/<\s*(\/)?\s*([a-zA-Z][\w-]*)([^<>]*?)(\/)?\s*>/g; let m;
  while((m=re.exec(line))){ if(VOID_TAGS.test(m[2])||m[4]) continue; d+=m[1]?-1:1; }
  return d;
}
function parseChatDoc(src,opt){
  const lines=src.split('\n'), groups=[];
  let cur=null,buf=[],pre=[];
  function flush(){
    if(!cur) return;
    const segs=bracketSegs(buf.join('\n'));
    cur.msgs=segs.length?segs:buf.join('\n').split('\n').map(t=>t.trim()).filter(Boolean);
    if(cur.msgs.length) groups.push(cur);
    cur=null; buf=[];
  }
  lines.forEach(function(L){
    const h=chatHead(L);
    if(h){ flush(); cur=h; return; }
    if(cur) buf.push(L); else if(L.trim()) pre.push(L.trim());
  });
  flush();
  const seen={}, blocks=[], rooms={};
  let room=-1, rk='';
  groups.forEach(function(g){
    const all=[g.who].concat(g.tos.length?g.tos:[g.to]).filter(Boolean);
    const uniq=all.filter((n,i)=>all.indexOf(n)===i);
    const key=uniq.slice().sort().join('|');
    if(rooms[key]==null) rooms[key]={i:Object.keys(rooms).length,names:uniq};
    uniq.forEach(n=>{ seen[n]=(seen[n]||0)+1; });
    g.msgs.forEach(function(t,bi){
      blocks.push({type:'chat',kind:'d',who:g.who,to:g.to,time:g.time,mis:bi===0?g.mis:'',text:t,room:rooms[key].i,roomNames:rooms[key].names});
    });
  });
  /* 나(오른쪽): 가장 많이 받은 사람 — 1:1 에서 상대(캐릭터)가 보내고 내가 받는 꼴이 흔하다.
     같으면 첫 메시지를 받은 사람, 받는 사람이 없는 글이면 가장 자주 나온 사람 */
  const recv={}; groups.forEach(g=>{ (g.tos.length?g.tos:[g.to]).filter(Boolean).forEach(n=>{ if(n!==g.who) recv[n]=(recv[n]||0)+1; }); });
  let me='',best=-1;
  const first=groups.length?((groups[0].tos.length?groups[0].tos:[groups[0].to]).filter(Boolean)[0]||''):'';
  Object.keys(recv).forEach(k=>{ if(recv[k]>best||(recv[k]===best&&k===first)){ best=recv[k]; me=k; } });
  if(!me){ best=-1; Object.keys(seen).forEach(k=>{ if(seen[k]>best){ best=seen[k]; me=k; } }); }
  pre.forEach((t,i)=>blocks.splice(i,0,{type:'chat',kind:'n',who:'',text:t,room:0,sys:true}));
  return {fmt:'chat',mode:'quote',blocks:makeKeys(blocks),names:Object.keys(seen),me:me};
}
function parseMemoDoc(src,opt){
  const lines=src.split('\n'), notes=[];
  let cur=null,buf=[];
  function flush(){
    if(!cur) return;
    const body=buf.join('\n').replace(/^\n+|\n+$/g,'');
    if(body.trim()||cur.tag){
      const bl=body.split('\n'); let ti=-1;
      for(let i=0;i<bl.length;i++) if(bl[i].trim()){ ti=i; break; }
      const raw=ti>=0?bl[ti].trim():'';
      const bold=raw&&(/^\*\*([\s\S]+)\*\*$/.exec(raw)||/^<\s*(?:b|strong)\s*>([\s\S]+)<\s*\/\s*(?:b|strong)\s*>$/i.exec(raw));
      let title='',rest=body;
      if(bold){ title=bold[1].trim(); rest=bl.slice(ti+1).join('\n').replace(/^\n+/,''); }
      else if(cur.tag){ title=cur.tag; cur.tag=''; }
      else if(ti>=0){ title=raw; rest=bl.slice(ti+1).join('\n').replace(/^\n+/,''); }
      notes.push({type:'memo',kind:'x',when:cur.when,tag:cur.tag,title:title,text:rest});
    }
    cur=null; buf=[];
  }
  lines.forEach(function(L){
    const h=memoHead(L);
    if(!h&&chatHead(L)) return;
    if(h){ flush(); cur={when:h.when,tag:h.tag}; return; }
    if(cur) buf.push(L); else if(L.trim()){ cur={when:'',tag:''}; buf.push(L); }
  });
  flush();
  return {fmt:'memo',mode:'none',blocks:makeKeys(notes),names:[]};
}

/* ---------- 줄 안의 글 → HTML (따옴표 · * # 기호 · 허용된 태그) ---------- */
const QSTYLE={curly:['“','”'],straight:['"','"'],corner:['「','」'],dcorner:['『','』']};
const TSTYLE={curly:['‘','’'],straight:["'","'"],corner:['「','」'],dcorner:['『','』']};
function requote(s,k,style,add){ return requoteParts(s,k,style,add).join(''); }
/* -> [앞 공백, 여는 따옴표, 본문, 닫는 따옴표, 뒤 공백] — 따옴표는 따로 (형광펜 자리를 셀 때 빼려고) */
function requoteParts(s,k,style,add){
  const pairs=k==='t'?THOUGHT_PAIRS:QUOTE_PAIRS;
  const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  let body=m[2], had=null;
  for(let i=0;i<pairs.length;i++){
    if(body.length>=2&&body[0]===pairs[i][0]&&body[body.length-1]===pairs[i][1]){ body=body.slice(1,-1); had=pairs[i]; break; }
  }
  const P=(a,b)=>[m[1],a,body,b,m[3]], keep=()=>had?P(had[0],had[1]):P('','');
  if(!style||style==='keep') return keep();
  if(style==='none') return P('','');
  /* 있는 따옴표는 그대로, 없으면 " " 를 붙인다 */
  if(style==='addkeep') return had||!worthQuoting(body)?keep():P('"','"');
  if(!had&&(!add||!worthQuoting(body))) return keep();
  const q=(k==='t'?TSTYLE:QSTYLE)[style]; if(!q) return keep();
  return P(q[0],q[1]);
}
/* 이모지 · 기호 · 태그만 있는 줄에는 따옴표를 붙이지 않는다 */
function worthQuoting(t){
  const s=t.replace(/<[^<>]*>/g,'').replace(/\p{Extended_Pictographic}/gu,'').replace(/[‍︎️]/g,'').trim();
  if(!s) return false;
  return /[\p{L}\p{N}]/u.test(s);
}
function inlineHtml(src,md){
  md=md||{};
  const toks=[], parts=[];
  String(src).split(/(<\/?[a-zA-Z][^<>]*>)/).forEach(function(p,i){
    if(i%2===0){ parts.push(esc(p)); return; }
    const m=/^<\s*(\/)?\s*([a-zA-Z][\w-]*)([^<>]*)>$/.exec(p);
    if(!m||!INLINE_OK.test(m[2])){ parts.push(esc(p)); return; }
    const tag=m[2].toLowerCase();
    let t;
    if(m[1]) t='</'+(tag==='font'?'span':tag)+'>';
    else if(tag==='br') t='\n';
    else{
      let attr='';
      const st=/style\s*=\s*(["'])([\s\S]*?)\1/i.exec(m[3]);
      if(st&&!/url\(|expression|javascript/i.test(st[2])) attr=' style="'+esc(st[2])+'"';
      if(tag==='font'){
        const c=/color\s*=\s*["']?([#\w(),.\s%]+?)["'\s>]/i.exec(m[3]+' ');
        const z=/size\s*=\s*["']?(\d)/i.exec(m[3]);
        let css='';
        if(c) css+='color:'+c[1]+';';
        if(z) css+='font-size:'+([0,.62,.8,1,1.15,1.4,1.75,2.3][+z[1]]||1)+'em;';
        t='<span style="'+esc(css)+'">';
      }else if(tag==='big') t='<span class="mm-big"'+attr+'>';
      else if(tag==='small') t='<span class="mm-small"'+attr+'>';
      else t='<'+tag+attr+'>';
    }
    if(m[1]&&(tag==='big'||tag==='small')) t='</span>';
    parts.push(''+toks.length+''); toks.push({t:t});
  });
  let s=parts.join('');
  const mode=md.mode||'style';
  if(mode!=='raw'){
    const R=[
      ['bi',/\*\*\*([^*\n][\s\S]*?)\*\*\*/g,'<b><i>$1</i></b>'],
      ['b',/\*\*([^*\n][\s\S]*?)\*\*/g,'<b>$1</b>'],
      ['i',/(^|[^*])\*([^*\s][^*\n]*?)\*(?!\*)/g,'$1<i>$2</i>'],
      ['wv',/~~~([^~\n][\s\S]*?)~~~/g,'<span class="mm-wv">$1</span>'],
      ['s',/~~([^~\n][\s\S]*?)~~/g,'<span class="mm-s">$1</span>'],
      ['u',/__([^_\n][\s\S]*?)__/g,'<span class="mm-u">$1</span>'],
      ['hl',/==([^=\n][\s\S]*?)==/g,'<span class="mm-mdhl">$1</span>']
    ];
    R.forEach(function(r){
      const k=r[0]==='bi'?'b':r[0];
      const use=mode==='style'&&md[k]!==false;
      if(r[0]==='i'&&md.noItalic) return;
      s=s.replace(r[1],use?r[2]:(r[0]==='i'?'$1$2':'$1'));
    });
  }
  s=s.replace(/(\d+)/g,(a,n)=>toks[+n].t||'');
  return s;
}

/* ============================================================
   THEMES — 테마는 '큰 틀'. 값 하나하나는 테마 안에서 다시 바꿀 수 있고(덧씌움),
   덧씌움은 테마마다 따로 남는다.
   ============================================================ */
const T0={
  v:1, name:'', layout:'prose',
  page:{w:1080,h:0,pad:{t:90,r:90,b:90,l:90},fit:true},
  bg:{type:'solid',color:'#ffffff',
    grad:{kind:'linear',angle:180,a:'#ffffff',b:'#e8e8ee',mid:'',cx:50,cy:35,stops:null},
    pat:{kind:'dots',fg:'#000000',bg:'#ffffff',size:12,gap:36,angle:0,op:.12},
    photo:{filter:'none',duoA:'#1e1e1e',duoB:'#bdbdbd',th:50,blur:0,bright:100,contrast:100,sat:100,ox:50,oy:50,zoom:1}},
  sample:{a:'#dbe6ea',b:'#6d8894'},
  sampleImg:'',
  ovl:{on:false,mode:'full',fill:'solid',color:'#000000',op:.3,inset:60,radius:0,gdir:'down',gfrom:25,
    grad:{kind:'linear',angle:180,cx:50,cy:50,stops:[{c:'#00000000',p:0},{c:'#000000',p:100}]}},
  panels:[],
  box:{w:0,auto:'',ah:'center',av:'middle',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000',mode:'text',inset:56}},
  box2:{on:false,w:0,ah:'left',av:'bottom',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000'}},
  text:{font:'pretendard',size:30,lh:1.8,ls:-.02,weight:400,halo:false,blend:'',align:'left',color:'#2a2a2e',pgap:.6,blank:.9,cols:1,colGap:80,indent:0,indentMode:'auto'},
  md:{mode:'style',b:true,i:true,s:true,u:true,wv:true,hl:true},
  split:{mode:'auto',lines:'line',thought:true},
  dlg:{color:'#1d1d1f',bold:false,italic:false,op:1,quote:'auto',addq:false,bub:false,tint:false,bubBg:'#f2f2f5',bubC:'',bubR:18,bubBw:0,bubBc:'#dddddd',bubPx:.75,bubPy:.45},
  nar:{color:'#58585e',bold:false,italic:false,op:1,indent:0,box:true,boxBg:'',bar:true,barC:''},   /* box · bar: 말풍선 테마의 지문 상자 바탕 · 왼쪽 줄 ('' = 말풍선 색 따라 자동) */
  tht:{color:'',bold:false,italic:true,op:.92},
  sp:{avatar:true,name:true,shape:'circle',size:76,gap:18,nameFont:'',nameSize:24,nameW:700,nameColor:'char',nameGap:6,group:true,namePos:'top',sep:'|',userRight:false,avInit:false,avBg:'',autoTint:false},
  title:{show:false,text:'',font:'',size:54,color:'',weight:700,pos:'flow',align:'left',mx:90,my:80,gap:40},
  sign:{show:false,text:'{캐릭터} | {제작자}',font:'',size:22,color:'',pos:'br',mx:46,my:38,op:.75},
  frame:{on:false,inset:60,w:3,color:'#000000',radius:0},
  term:{on:false,frame:false,win:false,app:'',head:'',right:'',title:'',status:'',prompt:'',barBg:'#c4c4cc',barC:'#0b0ba8',frameC:'#e6e6f2'},
  log:{rule:'turn'},
  orn:{kind:'none',color:'',size:22},
  art:{on:false,text:'',size:20,lh:1.12,color:'',op:.16,x:50,y:50,rot:0,bold:false,weight:0,font:''},
  hr:{style:'line',color:'',len:28},
  mask:{kind:'blur',color:'#5a5a5a'},
  hl:{op:.5},
  chat:{bg:'#BACEE0',barBg:'#BACEE0',barC:'#1B2833',meBg:'#FEE500',meC:'#191919',youBg:'#FFFFFF',youC:'#191919',
    nameC:'#3A4957',name2:'',timeC:'#5C6E80',dateBg:'#9FB3C6',dateC:'#FFFFFF',inputBg:'#FFFFFF',r:1,avR:'38%',
    status:true,top:true,input:true,time:true,clock:'9:41',title:'',date:''},
  memo:{bg:'#FFFFFF',barBg:'#FFFFFF',title:'#111114',body:'#2B2B30',sub:'#8E8E93',acc:'#E5A800',tagBg:'#FFF3C2',tagC:'#7A5A00',top:true,date:true,head:'',when:'',tag:'',status:true,clock:'9:41',line:true,home:true},
  thumb:''
};
/* 채팅 색 조합 — 카톡 · 아이메시지 · 빨 파 노 초 보라 · 다크 */
const CHAT_SKINS={
  kakao:{n:'카카오톡',bg:'#BACEE0',barBg:'#BACEE0',barC:'#1B2833',meBg:'#FEE500',meC:'#191919',youBg:'#FFFFFF',youC:'#191919',nameC:'#3A4957',timeC:'#5C6E80',dateBg:'#9FB3C6',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  imsg:{n:'아이메시지',bg:'#FFFFFF',barBg:'#F8F8FA',barC:'#111114',meBg:'#0A84FF',meC:'#FFFFFF',youBg:'#E9E9EB',youC:'#111114',nameC:'#6E6E73',timeC:'#8E8E93',dateBg:'#EFEFF2',dateC:'#6E6E73',inputBg:'#FFFFFF'},
  coral:{n:'코랄',bg:'#FFF1EF',barBg:'#FFF7F6',barC:'#4A1D19',meBg:'#FF6B5E',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#2B1715',nameC:'#8A3B34',timeC:'#B07A74',dateBg:'#F7CFCA',dateC:'#7A2E28',inputBg:'#FFFFFF'},
  sky:{n:'하늘',bg:'#EAF4FF',barBg:'#F3F8FF',barC:'#14304F',meBg:'#3B8BFF',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#13253A',nameC:'#2D5A8A',timeC:'#7392B3',dateBg:'#D2E5FB',dateC:'#2D5A8A',inputBg:'#FFFFFF'},
  lemon:{n:'레몬',bg:'#FFF9DB',barBg:'#FFFBEA',barC:'#3F3200',meBg:'#FFD43B',meC:'#2E2500',youBg:'#FFFFFF',youC:'#2B2614',nameC:'#7A6318',timeC:'#A3915A',dateBg:'#F6E8A9',dateC:'#6B5610',inputBg:'#FFFFFF'},
  mint:{n:'민트',bg:'#E7F8F0',barBg:'#F1FBF6',barC:'#123F2C',meBg:'#12B886',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#13291F',nameC:'#1F6B4D',timeC:'#6A9A86',dateBg:'#C4ECDA',dateC:'#1F6B4D',inputBg:'#FFFFFF'},
  lavender:{n:'라벤더',bg:'#F1EDFF',barBg:'#F7F5FF',barC:'#2E2160',meBg:'#7C5CFF',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#231A3D',nameC:'#4E3D99',timeC:'#8E84B8',dateBg:'#DED6FF',dateC:'#4E3D99',inputBg:'#FFFFFF'},
  dark:{n:'다크',bg:'#17181C',barBg:'#1E2025',barC:'#F2F3F7',meBg:'#6E6BFF',meC:'#FFFFFF',youBg:'#2A2C33',youC:'#ECEDF2',nameC:'#A9ACB8',timeC:'#7E8290',dateBg:'#2A2C33',dateC:'#B9BCC7',inputBg:'#24262C'}
};
/* 메모 색 — 애플 메모처럼 바탕은 차분하게, 강조색만 바꾼다 */
const MEMO_SKINS={
  apple:{n:'애플 메모',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#111114',body:'#2B2B30',sub:'#8E8E93',acc:'#E5A800',tagBg:'#FFF3C2',tagC:'#7A5A00'},
  gray:{n:'회색',bg:'#F4F5F7',barBg:'#F4F5F7',title:'#17181B',body:'#33353A',sub:'#8A8D94',acc:'#5B6170',tagBg:'#E6E8EC',tagC:'#40444D'},
  paper:{n:'미색 종이',bg:'#FBF8F1',barBg:'#FBF8F1',title:'#2A2519',body:'#433C2E',sub:'#978C78',acc:'#B08A3E',tagBg:'#F2E9D2',tagC:'#6B5426'},
  coral:{n:'코랄',bg:'#FFF7F6',barBg:'#FFF7F6',title:'#1F1413',body:'#3A2A28',sub:'#A08680',acc:'#FF6B5E',tagBg:'#FFE3DF',tagC:'#9A3329'},
  sky:{n:'하늘',bg:'#F5F9FF',barBg:'#F5F9FF',title:'#111A26',body:'#2A3442',sub:'#8292A6',acc:'#3B8BFF',tagBg:'#DDEBFF',tagC:'#1F4F99'},
  mint:{n:'민트',bg:'#F3FBF7',barBg:'#F3FBF7',title:'#0F1F18',body:'#28372F',sub:'#7F9A8D',acc:'#12B886',tagBg:'#D3F4E6',tagC:'#0D6B4E'},
  lavender:{n:'라벤더',bg:'#F8F6FF',barBg:'#F8F6FF',title:'#17132A',body:'#302A45',sub:'#8D86A8',acc:'#7C5CFF',tagBg:'#E7E0FF',tagC:'#4430A6'},
  night:{n:'밤',bg:'#16171B',barBg:'#16171B',title:'#F4F5F8',body:'#D3D5DC',sub:'#8B8F9A',acc:'#FFD43B',tagBg:'#2A2C33',tagC:'#FFD43B'}
};

const BUILTIN=[
  {id:'plain',name:'기본',desc:'붙여넣은 그대로',layout:'prose',
    page:{w:1080,h:0,pad:{t:104,r:88,b:112,l:88}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:30,lh:1.75,color:'#2b2b30',pgap:.5,blank:.5},
    dlg:{color:'#26262b',quote:'keep'},
    nar:{color:'#6e6e75'},tht:{color:''},
    sp:{avatar:false,name:true,namePos:'inline',sep:'src',srcOnly:true,nameColor:'#8a8a91',nameW:400,group:false}},
  {id:'novel',name:'웹소설',desc:'프로필 · 이름 · 대사',layout:'novel',
    page:{w:1080,h:0,pad:{t:104,r:88,b:112,l:88}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:31,lh:1.72,color:'#2b2b30',pgap:1.0},
    dlg:{color:'#1d1d22',bub:false},
    nar:{color:'#64646b',italic:true},tht:{color:''},
    sp:{avatar:true,name:true,shape:'circle',size:80,gap:18,nameSize:24,nameGap:8,group:false}},   /* 이어지는 대사: 기본 따로보기 — 미리보기에서 대사를 누르면 모아보기 */
  {id:'kakao',name:'카톡',desc:'말풍선 채팅 화면',layout:'chat',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#BACEE0'},
    text:{font:'pretendard',size:36,lh:1.5,color:'#1b1b1b'},
    dlg:{color:'#1b1b1b'},nar:{color:'#1b1b1b'},
    sp:{avatar:true,name:true,shape:'circle'}},
  {id:'memo',name:'메모장',desc:'아이폰 메모 상세',layout:'memo',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#FFFFFF'},
    text:{font:'pretendard',size:37,lh:1.66,ls:-.014,color:'#2B2B30',pgap:.62},
    dlg:{color:'#2B2B30'},nar:{color:'#2B2B30'},
    sp:{avatar:false,name:false}},
  {id:'photo',name:'사진 배경',desc:'사진 위에 글',layout:'prose',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#16303a',photo:{filter:'none'}},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:true,mode:'full',color:'auto',op:.58},
    box:{w:780,ah:'center',av:'middle'},
    text:{font:'kopubbatang',size:27,lh:1.85,color:'#e9f0f2',align:'justify',pgap:.55},
    dlg:{color:'#ffffff'},nar:{color:'#e5ecee'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'screen',name:'스크린',desc:'영화 자막 · 사진 가운데',layout:'prose',
    page:{w:1920,h:803,pad:{t:60,r:120,b:56,l:120}},
    bg:{type:'photo',color:'#000000',photo:{filter:'none'}},
    scr:{fit:'band',band:74},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:false,mode:'full',color:'#000000',op:0},
    box:{w:1500,ah:'center',av:'bottom'},
    text:{font:'chosungu',size:40,lh:1.5,color:'#ffe14a',align:'center',pgap:.3,stroke:{on:true,c:'#000000',w:3}},
    dlg:{color:'',quote:'none',bold:true},nar:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'photo2',name:'사진 배경 2',desc:'사진 위 글상자',layout:'prose',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#16303a',photo:{filter:'none'}},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:true,mode:'full',color:'auto',op:.28},
    box:{w:780,ah:'center',av:'middle',pad:{t:64,r:66,b:64,l:66},fill:{on:true,color:'auto',op:.84,radius:4,bw:0,bc:'#000000'}},
    text:{font:'kopubbatang',size:27,lh:1.85,color:'#e9f0f2',align:'justify',pgap:.55},
    dlg:{color:'#ffffff'},nar:{color:'#e5ecee'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'photo3',name:'사진 배경 3',desc:'사진 색 글상자',layout:'prose',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#16303a',photo:{filter:'none'}},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:false,mode:'full',color:'auto',op:.2},
    box:{w:780,ah:'center',av:'middle',pad:{t:64,r:66,b:64,l:66},fill:{on:true,color:'pal',op:1,radius:4,bw:0,bc:'#000000'}},
    text:{font:'kopubbatang',size:27,lh:1.85,color:'#e9f0f2',align:'justify',pgap:.55},
    dlg:{color:'#ffffff'},nar:{color:'#e5ecee'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'engrave',name:'흑백 판화 1',desc:'어두운 면에 밝은 글 · 은은한 번짐',layout:'prose',
    page:{w:1280,h:1280,pad:{t:72,r:72,b:72,l:72}},
    bg:{type:'photo',color:'#262626',photo:{filter:'thresh',duoA:'#2a2a2a',duoB:'#b8b8b8',th:48}},
    sample:{a:'#d6d6d6',b:'#262626'},
    sampleImg:'assets/samples/engrave.jpg',
    box:{w:0,auto:'region',pad:{t:46,r:46,b:46,l:46},fill:{on:true,color:'auto',op:.9,radius:0,bw:0,bc:'#000000'}},
    ovl:{on:false,mode:'full',color:'#111111',op:.25},
    text:{font:'chosunsg',size:23,lh:1.82,color:'#1a1a1a',align:'justify',pgap:.45,halo:false},
    dlg:{color:''},nar:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'engrave2',name:'흑백 판화 2',desc:'사진 명암 그대로 · 겹치면 반전',layout:'prose',
    page:{w:1280,h:1280,pad:{t:72,r:72,b:72,l:72}},
    bg:{type:'photo',color:'#262626',photo:{filter:'thresh',duoA:'#2a2a2a',duoB:'#b8b8b8',th:48}},
    sample:{a:'#d6d6d6',b:'#262626'},
    sampleImg:'assets/samples/engrave.jpg',
    box:{w:0,auto:'region'},
    ovl:{on:false,mode:'full',color:'#111111',op:.25},
    text:{font:'chosunsg',size:23,lh:1.82,color:'#e2e2e2',align:'justify',pgap:.45,halo:false,blend:'invert'},
    dlg:{color:''},nar:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'halfmoon',name:'반쪽 사진',desc:'한쪽 사진이 바탕으로 스미는',layout:'prose',
    page:{w:1280,h:0,pad:{t:80,r:84,b:80,l:68}},
    bg:{type:'solid',color:'#ffffff'},
    panels:[{side:'left',size:40,fade:'end',fadeSize:42,slot:'p1',filter:'mono'}],
    sample:{a:'#f1f1f1',b:'#1b1b1b'},
    sampleImg:'assets/samples/photo.jpg',
    text:{font:'kopubbatang',size:23,lh:1.8,color:'#1a1a1c',pgap:.6},
    dlg:{color:'#141416'},nar:{color:'#232327'},
    mask:{kind:'blur',color:'#6a6a6a'},
    title:{show:true,text:'{제목}',font:'',size:34,color:'#141416',weight:700,pos:'flow',align:'left',gap:44},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'spread',name:'2단 펼침',desc:'책처럼 두 단',layout:'prose',
    page:{w:1200,h:0,pad:{t:140,r:130,b:140,l:130}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'kopubdotum',size:21,lh:1.95,color:'#2f3440',align:'justify',cols:2,colGap:110,pgap:.45,indent:1},
    dlg:{color:'#1d1f26'},nar:{color:'#484c56'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'frame',name:'테두리',desc:'테두리만',layout:'prose',
    page:{w:1280,h:0,pad:{t:200,r:200,b:200,l:200}},
    bg:{type:'solid',color:'#13070f',photo:{filter:'mono',bright:70}},
    frame:{on:true,inset:170,w:4,color:'#5a4652'},
    ovl:{on:false,mode:'box',color:'#0c0309',op:1,inset:44,radius:0},
    title:{show:true,text:'{제목}',font:'pretendard',size:30,color:'#ffffff',weight:400,pos:'flow',align:'left',gap:16},
    sign:{show:true,text:'{캐릭터} | {제작자}',size:22,color:'#ffffff',pos:'br',mx:180,my:110,op:.85},
    text:{font:'kopubdotum',size:22,lh:1.75,color:'#f2f0f1',pgap:.45},
    dlg:{color:'#ffffff'},nar:{color:'#f0eeef'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'dusk',name:'그라데이션 타이틀',desc:'남색에서 연분홍으로 · 제목 · 서명',layout:'prose',
    page:{w:1080,h:1350,pad:{t:200,r:90,b:200,l:90}},
    bg:{type:'grad',color:'#4a4f8c',grad:{kind:'linear',angle:180,a:'#141c45',b:'#f7d3dc',
      stops:[{c:'#141c45',p:0},{c:'#2c3770',p:24},{c:'#5b5f9e',p:50},{c:'#b08fbf',p:76},{c:'#f7d3dc',p:100}]}},
    box:{w:620,ah:'center',av:'middle'},
    title:{show:true,text:'{제목}',font:'chosunmj',size:44,color:'#ffffff',weight:400,pos:'tl',mx:70,my:64},
    sign:{show:true,text:'{캐릭터} | {제작자}',size:18,color:'#2a2f5c',pos:'br',mx:60,my:50,op:.85},
    text:{font:'chosunmj',size:23,lh:2.0,color:'#fbf7fb',align:'justify',pgap:.4},
    dlg:{color:'#ffffff'},nar:{color:'#fcfafc'},tht:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'ooc',name:'말풍선',desc:'얼굴 · 이름 · 말풍선',layout:'ooc',
    page:{w:1080,h:0,pad:{t:96,r:80,b:104,l:80}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:30,lh:1.7,color:'#2b2b30',pgap:1.0},
    dlg:{color:'#1d1d22',bub:true,bubBg:'#f2f3f5',bubR:28,bubBw:0,bubBc:'#e6e6ea',bubPx:.9,bubPy:.62},
    nar:{color:'#606067'},tht:{color:''},
    sp:{avatar:true,name:true,shape:'circle',size:78,gap:22,nameSize:23,nameGap:10,userRight:true}},
  {id:'log',name:'가로줄',desc:'화자 줄 · 종이',layout:'log',
    page:{w:1080,h:0,pad:{t:96,r:92,b:104,l:92}},
    bg:{type:'solid',color:'#FCFCFD'},
    text:{font:'pretendard',size:28,lh:1.95,color:'#2A2D35',pgap:.55},
    dlg:{color:'#1B1E25'},nar:{color:'#626977',italic:true,op:1},
    sp:{avatar:false,name:true,nameSize:23,autoTint:true}}
];

/* PC통신 — 파란 화면 · 갈무리11 · 창 테두리 */
BUILTIN.push({id:'pc',name:'PC통신',desc:'파란 화면 · 갈무리11',layout:'prose',
  page:{w:960,h:0,pad:{t:0,r:0,b:0,l:0}},
  bg:{type:'solid',color:'#0b0ba8'},
  box:{pad:{t:30,r:40,b:30,l:40}},
  term:{on:true,frame:true,win:true,app:'',head:'{캐릭터} | {제작자}',right:'초기화면 T',title:'',status:'명령어안내(H)  다음(N)  이전(P)  초기화면(T)  끝(X)',prompt:'선택>',barBg:'#c4c4cc',barC:'#0b0ba8',frameC:'#e6e6f2'},
  text:{font:'galmuri',size:22,lh:1.8,ls:0,color:'#e8e8f2',pgap:.55},
  dlg:{color:'#ffffff'},nar:{color:'#c7cbe7'},tht:{color:'#55ffff',italic:false,op:1},
  sp:{avatar:false,name:true,namePos:'inline',sep:':',nameColor:'#ffff55',nameW:400},
  mask:{kind:'bar',color:'#aaaaaa'},hr:{style:'dots',color:'#aeb4dc'}});

/* 뒤 그림 견본 — 직접 그린 아스키아트 */
const ASCII_ART={
book:String.raw`
          .             *                .            *
     *          .   ______________     ______________     .
           .      /|              \   /              |\        *
       .         | |  ~~~~~~~~~~   | |   ~~~~~~~~~~  | |
                 | |  ~~~~~~~~~    | |   ~~~~~~~~~~~ | |    .
     *           | |  ~~~~~~~~~~~  | |   ~~~~~~~~    | |
                 | |  ~~~~~~~      | |   ~~~~~~~~~~  | |
          .      | |  ~~~~~~~~~~   | |   ~~~~~~~~~   | |  *
                 | |______________ | | ______________| |
       *         |/_______________\|/_______________\|      .
                  '---------------'~'---------------'
             .              *               .            *
`,
moon:String.raw`
                 _..._              *
       .       .'     '.      .            .
             .'   .-.   '.         *
    *       /    (   )    \                   .
           ;      '-'      ;   .
   .       ;               ;          *
            \             /                .
         *   '.         .'      .
               '-.___.-'              .
      .                    *                    *
`,
waves:String.raw`
   .        *                 .              *          .
        _.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._
   *  ~"   _.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._   "~     .
     ~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~
          ~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~
    .       _.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._        *
`,
stars:String.raw`
     .        +          .               *            .
         *        .            +     .         .
   +          .        *                 +          *
        .         *---------+           .
             .    |          \     *          .
     *            +           *--------+            +
          .            .     /          \    .
     +         *          *              *       .
          .          +           .           *
`,
cat:String.raw`
          *        .         *
     .        /\_____/\           .
             /  o   o  \     *
     *      ( ==  ^  == )
             )         (        .
     .      (           )
           ( (  )   (  ) )    *
          (__(__)___(__)__)
     *           .            .
`,
rain:String.raw`
     '    ,     '    ,    '     ,     '    ,    '
        ,     '    ,    '     ,    '    ,    '
     '     ,    '     ,    '    ,     '    ,    '
        '     ,    '     ,    '    ,    '     ,
     ,    '     ,    '     ,    '     ,    '    ,
        '    ,     '    ,     '    ,    '     ,
`
};
const ART_NAMES=[['book','펼친 책'],['moon','달'],['waves','물결'],['stars','별자리'],['cat','고양이'],['rain','비']];

/* 테마 고르기 순서 */
const THEME_ORDER=['plain','novel','photo','photo2','photo3','ooc','log','kakao','memo','engrave','engrave2','pc','halfmoon','spread','frame','dusk'];
BUILTIN.sort((a,b)=>{ const i=THEME_ORDER.indexOf(a.id), j=THEME_ORDER.indexOf(b.id); return (i<0?99:i)-(j<0?99:j); });
const BUILTIN_BY={}; BUILTIN.forEach(t=>{ BUILTIN_BY[t.id]=t; });
const LAYOUTS=[['prose','본문'],['novel','웹소설'],['chat','말풍선'],['memo','메모'],['ooc','스레드'],['log','가로줄']];

const Themes={
  user:{},     /* id -> theme (사용자 테마) */
  ov:{},       /* id -> 덧씌움 */
  all:function(){
    const out=BUILTIN.map(t=>Object.assign({builtin:true},t));
    Object.keys(this.user).sort((a,b)=>(this.user[a].ct||0)-(this.user[b].ct||0)).forEach(k=>out.push(this.user[k]));
    return out;
  },
  base:function(id){ return BUILTIN_BY[id]||this.user[id]||BUILTIN[0]; },
  exists:function(id){ return !!(BUILTIN_BY[id]||this.user[id]); },
  /* 사진 색 글상자 테마(사진 배경 3): 자동 글자 색을 사진에서 뽑은 색으로 */
  palText:function(th){ return !!th&&(th.id==='photo3'||th.palText===true||th.desc==='사진 색 글상자'); },   /* 예전에 만든 사본도(설명이 같다) */
  eff:function(id,extra){ return merge(T0,this.base(id),this.ov[id]||{},extra||{}); },
  hasOv:function(id){ const o=this.ov[id]; return !!(o&&Object.keys(o).length); },
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      const v=items[k];
      if(k.indexOf('theme:')===0){ const id=k.slice(6); if(!v||v.del) delete self.user[id]; else self.user[id]=v; }
      if(k.indexOf('ov:')===0){ const id=k.slice(3); if(!v||v.del) delete self.ov[id]; else self.ov[id]=v.ov||{}; }
    });
  },
  setOv:function(id,path,val){
    if(typeof UI!=='undefined'&&UI._cap){ UI._cap.push([id,path]); return; }   /* 슬라이더 ‘기본으로’가 어느 값을 바꾸는지 알아보는 중 */
    const o=this.ov[id]||(this.ov[id]={});
    if(val===undefined) delPath(o,path); else setPath(o,path,clone(val));
    prune(o);
    this.saveOv(id);
  },
  saveOv:debounce(function(){ /* replaced below */ },0),
  resetOv:function(id,prefix){
    if(!prefix){ this.ov[id]={}; }
    else delPath(this.ov[id]||{},prefix);
    this._persistOv(id);
  },
  _persistOv:function(id){ Store.set('ov:'+id,{ov:this.ov[id]||{},t:Date.now()}); },
  /* 덧씌움을 새 테마로 굳힌다 */
  /* 테마에 박힌 제목 글({제목} 자리가 없는 글) — 어느 글에서든 그 제목이 나온다 */
  fixedTitle:function(id){ const x=String((this.eff(id).title||{}).text||'').trim(); return x&&!/\{제목\}/.test(x)?x:''; },
  /* 제목 고정 풀기: 다시 글마다 제 제목 */
  freeTitle:async function(id){
    const o=this.ov[id]; if(o&&o.title){ delete o.title.text; prune(o); this._persistOv(id); }
    if(!this.fixedTitle(id)) return;
    if(this.user[id]){ const t=this.user[id]; t.title.text=''; t.t=Date.now(); await Store.set('theme:'+id,t); }
    else{ this.setOv(id,'title.text','{제목}'); this._persistOv(id); }
  },
  /* doc 을 주면: 지금 글의 사진 · 효과를 새 테마의 기본값으로, 이 글의 제목은 테마가 아니라 글에 */
  saveAs:async function(id,name,doc,pi){
    const t=merge(this.base(id),this.ov[id]||{}), fx=doc?this.fixedTitle(id):'';
    if(fx){ t.title.text=''; if(!doc.ttl&&fx!==String(doc.title||'').trim()) doc.ttl=fx; }
    const mh=doc&&t.layout==='memo'?String((t.memo||{}).head||'').trim():'';   /* 메모의 제목 칸도 같게 */
    if(mh){ t.memo.head=''; if(!doc.ttl&&mh!==String(doc.title||'').trim()) doc.ttl=mh; }
    if(doc&&typeof bakeThemePhoto==='function') bakeThemePhoto(t,doc,id,pi);
    delete t.builtin;
    if(this.palText(Object.assign({},t,{id:id}))) t.palText=true;   /* 사진 색 글상자 테마의 사본도 글자 색은 사진 색에서 */
    t.id='u'+uid(6); t.name=name||((t.name||'테마')+' 사본'); t.ct=Date.now(); t.t=Date.now();
    this.user[t.id]=t;
    await Store.set('theme:'+t.id,t);
    /* 덧씌움도 그대로 옮긴다 — 직접 고른 글자 색 · 자동 여부가 사본에서도 같게 */
    const o=this.ov[id]; if(o&&Object.keys(o).length){
      const c=JSON.parse(JSON.stringify(o));
      if(fx&&c.title) delete c.title.text;
      if(mh&&c.memo) delete c.memo.head;
      if(t.photo0){ if(c.bg) delete c.bg.photo; delete c.panels; }   /* 사진 효과는 방금 테마에 담았다 */
      prune(c); this.ov[t.id]=c; this._persistOv(t.id);
    }
    return t.id;
  },
  /* doc 을 주면 지금 글의 사진 · 자리 · 효과도 이 테마의 기본값으로 (뒤에 dropBaked 로 글 쪽을 비운다) */
  bake:async function(id,doc,pi){
    if(!this.user[id]) return this.saveAs(id);
    const t=merge(this.user[id],this.ov[id]||{}); t.t=Date.now();
    if(doc&&typeof bakeThemePhoto==='function') bakeThemePhoto(t,doc,id,pi);
    this.user[id]=t; this.ov[id]={};
    await Store.setMany({['theme:'+id]:t,['ov:'+id]:{ov:{},t:Date.now()}});
    return id;
  },
  rename:async function(id,name){ const t=this.user[id]; if(!t) return; t.name=name; t.t=Date.now(); await Store.set('theme:'+id,t); },
  remove:async function(id){ delete this.user[id]; await Store.set('theme:'+id,{del:true,t:Date.now()}); },
  importJson:async function(obj){
    const t=merge(obj); t.id='u'+uid(6); t.ct=Date.now(); t.t=Date.now(); delete t.builtin;
    this.user[t.id]=t; await Store.set('theme:'+t.id,t); return t.id;
  },
  /* 테마가 사진 자리를 갖는가 */
  slots:function(th){
    const out=[];
    if(th.bg.type==='photo') out.push('bg');
    (th.panels||[]).forEach(p=>{ if(p.slot) out.push(p.slot); });
    return out;
  },
  usesAvatar:function(th){ return th.sp.avatar && (th.layout==='novel'||th.layout==='chat'||th.layout==='ooc'||(th.layout==='log'&&th.sp.logAvatar)); },
  swatch:function(t){
    const th=merge(T0,t);
    if(t.thumb) return t.thumb;
    if(th.bg.type==='grad') return gradCss(Object.assign({},th.bg.grad,{kind:'linear',angle:135}));
    return th.bg.type==='pattern'?th.bg.pat.bg:th.bg.color;
  }
};
Themes.saveOv=debounce(function(id){ Themes._persistOv(id); },300);

/* ============================================================
   ASSETS · 사진 처리 · 스티커 효과
   ============================================================ */
const Assets={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('asset:')!==0) return;
      const v=items[k], id=k.slice(6);
      if(!v||v.del) delete self.map[id]; else self.map[id]=v;
    });
  },
  url:function(id){ const a=id&&this.map[id]; return a?a.data:''; },
  info:function(id){ return this.map[id]||null; },
  add:async function(data,meta){
    const id='a'+hash(data.slice(0,4096)+data.length)+uid(3);
    const v=Object.assign({data:data,t:Date.now()},meta||{});
    if(!v.w){ try{ const im=await loadImage(data); v.w=im.naturalWidth; v.h=im.naturalHeight; }catch(e){} }
    this.map[id]=v;
    await Store.set('asset:'+id,v);
    return id;
  },
  remove:async function(id){ delete this.map[id]; await Store.set('asset:'+id,{del:true,t:Date.now()}); }
};

/* 이미지 → 캔버스 (긴 변 max 로 줄임) */
function toCanvas(img,max){
  const w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
  const s=max?Math.min(1,max/Math.max(w,h)):1;
  const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c;
}
function hasAlpha(c){
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<d.length;i+=16) if(d[i]<250) return true;
  return false;
}
function canvasOut(c,alpha,q){ return alpha?c.toDataURL('image/png'):c.toDataURL('image/jpeg',q||.92); }
/* 투명 픽셀을 걷어 낸 경계 (알파 > th) */
function alphaBounds(c,th){
  th=th==null?8:th;
  const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++){ const r=y*w*4; for(let x=0;x<w;x++){ if(d[r+x*4+3]>th){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; y1=y; } } }
  if(x1<0) return null;
  return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
function trimCanvas(c,th){
  const b=alphaBounds(c,th); if(!b) return c;
  if(b.x===0&&b.y===0&&b.w===c.width&&b.h===c.height) return c;
  const o=document.createElement('canvas'); o.width=b.w; o.height=b.h;
  o.getContext('2d').drawImage(c,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
  return o;
}

/* ---------- 사진 처리 기억(기기에 남김) ----------
   흑백 판화 등 사진 효과 처리본(data:) · 사진 명도 · 판화 글 자리 찾기 결과를 열쇠별로 둔다.
   페이지를 다시 열어도(앱을 다시 켜도) 같은 사진 · 같은 효과면 처리를 건너뛴다(예전에는 페이지가 살아 있는 동안만).
   라이브러리 저장소(mongmongup)와 다른 데이터베이스 — 열 때 모두 읽기 · 백업 · 동기화에 끼지 않는다.
   크기 제한: 모두 40MB · 60개, 넘으면 오래 안 쓴 것부터 버린다 */
const PhotoDisk=(function(){
  const DB='mongmongup-cache', ST='photo', MAX=40*1024*1024, MAXN=60;
  let dbp=null, idx=null;
  function db(){
    if(dbp) return dbp;
    dbp=new Promise(function(res,rej){
      try{
        if(ENV.offscreen||!window.indexedDB) return rej(new Error('no idb'));
        const r=indexedDB.open(DB,1);
        r.onupgradeneeded=()=>{ if(!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST); };
        r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
      }catch(e){ rej(e); }
    });
    dbp.catch(()=>{});
    return dbp;
  }
  function req(mode,fn){
    return db().then(d=>new Promise(function(res,rej){
      const t=d.transaction(ST,mode), r=fn(t.objectStore(ST));
      t.oncomplete=()=>res(r&&r.result); t.onerror=t.onabort=()=>rej(t.error);
    }));
  }
  function index(){ if(!idx) idx=req('readonly',st=>st.get('#idx')).then(v=>v&&typeof v==='object'?v:{}).catch(()=>({})); return idx; }
  return {
    get:function(k){ return req('readonly',st=>st.get('p:'+k)).then(v=>v==null?undefined:v).catch(()=>undefined); },
    put:function(k,v,n){
      n=n||(typeof v==='string'?v.length:2048);
      if(n>MAX/4) return Promise.resolve();
      return index().then(function(I){
        I['p:'+k]=[Date.now(),n];
        const keys=Object.keys(I).sort((a,b)=>I[a][0]-I[b][0]), drop=[];
        let tot=keys.reduce((a,x)=>a+I[x][1],0);
        while(keys.length>1&&(tot>MAX||keys.length>MAXN)){ const x=keys.shift(); tot-=I[x][1]; drop.push(x); delete I[x]; }
        return req('readwrite',st=>{ st.put(v,'p:'+k); drop.forEach(x=>st.delete(x)); st.put(I,'#idx'); });
      }).catch(()=>{});
    }
  };
})();

/* ---------- 사진 필터 ---------- */
function hexRgb(h){ const c=parseColor(h); return [c.r,c.g,c.b]; }
const Photo={
  cache:{}, jobs:{},
  /* 같은 사진 · 같은 효과의 바로 전 처리본 — 새 처리본을 만드는 동안 원본(색 사진)이나 빈 자리 대신 잠깐 보인다
     (판화 색 · 계조를 바꿀 때 번쩍이지 않게). 효과 종류가 다르면 쓰지 않는다 */
  last:{}, grp:{},
  keep:function(g,k,v){
    this.cache[k]=v; this.last[g]=v;
    /* 같은 사진 · 같은 효과로 만든 처리본은 메모리에 몇 개만 (계조를 이리저리 끌면 쌓이므로) — 디스크 캐시에는 남는다 */
    const a=this.grp[g]=(this.grp[g]||[]).filter(x=>x!==k); a.push(k);
    while(a.length>6) delete this.cache[a.shift()];
  },
  key:function(id,f){ return id+'|'+[f.filter,f.duoA,f.duoB,f.th,f.blur,f.bright,f.contrast,f.sat].join(','); },
  plain:function(f){ return (!f.filter||f.filter==='none')&&!+f.blur&&(+f.bright||100)===100&&(+f.contrast||100)===100&&(+f.sat||100)===100; },
  /* 동기: 준비된 처리본, 아직이면 원본을 주고 뒤에서 만든다 */
  get:function(id,f){
    const raw=Assets.url(id); if(!raw) return '';
    if(this.plain(f)) return raw;
    const k=this.key(id,f);
    if(this.cache[k]) return this.cache[k];
    this.make(id,f).then(()=>{ if(typeof scheduleRender==='function') scheduleRender(); });
    return this.last[id+'|'+f.filter]||raw;
  },
  make:function(id,f){
    const k=this.key(id,f);
    if(this.cache[k]) return Promise.resolve(this.cache[k]);
    if(this.jobs[k]) return this.jobs[k];
    const self=this;
    const g=id+'|'+f.filter;
    this.jobs[k]=PhotoDisk.get('m|'+k).then(function(hit){
      if(hit){ self.keep(g,k,hit); delete self.jobs[k]; return hit; }
      return loadImage(Assets.url(id)).then(function(im){
        const c=toCanvas(im,2400);
        self.apply(c,f);
        const out=canvasOut(c,false,.93);
        self.keep(g,k,out); delete self.jobs[k];
        PhotoDisk.put('m|'+k,out);
        return out;
      });
    }).catch(()=>{ delete self.jobs[k]; return ''; });
    return this.jobs[k];
  },
  apply:function(c,f){
    const x=c.getContext('2d'), w=c.width, h=c.height;
    if(+f.blur>0&&'filter' in x){
      const t=document.createElement('canvas'); t.width=w; t.height=h;
      const tx=t.getContext('2d'); tx.filter='blur('+(+f.blur*Math.max(w,h)/1000)+'px)'; tx.drawImage(c,0,0);
      x.clearRect(0,0,w,h); x.drawImage(t,0,0);
    }
    const id=x.getImageData(0,0,w,h), d=id.data;
    const br=(+f.bright||100)/100, ct=(+f.contrast||100)/100, sa=(+f.sat||100)/100;
    const A=hexRgb(f.duoA||'#000'), B=hexRgb(f.duoB||'#fff'), th=(f.th==null?50:+f.th)*2.55;
    const mode=f.filter||'none';
    for(let i=0;i<d.length;i+=4){
      let r=d[i],g=d[i+1],b=d[i+2];
      r*=br; g*=br; b*=br;
      r=(r-128)*ct+128; g=(g-128)*ct+128; b=(b-128)*ct+128;
      const L=0.2126*r+0.7152*g+0.0722*b;
      if(sa!==1){ r=L+(r-L)*sa; g=L+(g-L)*sa; b=L+(b-L)*sa; }
      if(mode==='mono'){ r=g=b=L; }
      else if(mode==='duo'){ const t=clamp(L/255,0,1); r=A[0]+(B[0]-A[0])*t; g=A[1]+(B[1]-A[1])*t; b=A[2]+(B[2]-A[2])*t; }
      else if(mode==='thresh'){ const o=L>=th?B:A; r=o[0]; g=o[1]; b=o[2]; }
      else if(mode==='sepia'){ const t=clamp(L/255,0,1); r=40+t*215; g=28+t*195; b=18+t*150; }
      d[i]=r; d[i+1]=g; d[i+2]=b;
    }
    x.putImageData(id,0,0);
  },
  /* 사진을 아직 안 골랐을 때 깔리는 구름 무늬 — 테마 사진 효과도 입힌다 */
  sampleF:function(a,b,f){
    const raw=this.sample(a,b);
    if(!f||this.plain(f)) return raw;
    const k='S|'+a+b+'|'+this.key('',f);
    if(this.cache[k]) return this.cache[k];
    const c=this._sc[a+b]; if(!c) return raw;
    const t=document.createElement('canvas'); t.width=c.width; t.height=c.height; t.getContext('2d').drawImage(c,0,0);
    this.apply(t,f);
    return (this.cache[k]=t.toDataURL('image/jpeg',.88));
  },
  _sc:{},
  /* 테마에 딸린 기본 사진 (저장소 파일) — 처음 한 번 읽어 효과를 입히고 data: 로 둔다 */
  urlJobs:{},
  sampleUrl:function(url,f){
    const k='U|'+url+'|'+this.key('',f||{});
    if(this.cache[k]) return this.cache[k];
    this.sampleUrlReady(url,f).then(()=>{ if(typeof scheduleRender==='function'&&!ENV.offscreen) scheduleRender(); });
    return this.last['U|'+url+'|'+(f&&f.filter)]||'';
  },
  sampleUrlReady:function(url,f){
    const k='U|'+url+'|'+this.key('',f||{}), self=this;
    if(this.cache[k]) return Promise.resolve(this.cache[k]);
    if(this.urlJobs[k]) return this.urlJobs[k];
    const dk='u|'+VERSION+'|'+k, g='U|'+url+'|'+(f&&f.filter);   /* 사이트가 바뀌면 견본 사진도 바뀔 수 있다 */
    this.urlJobs[k]=PhotoDisk.get(dk).then(function(hit){
      if(hit){ self.keep(g,k,hit); delete self.urlJobs[k]; return hit; }
      return loadImage(BASE+url).then(function(im){
        const c=toCanvas(im,1600);
        if(f&&!self.plain(f)) self.apply(c,f);
        self.keep(g,k,c.toDataURL('image/jpeg',.9)); delete self.urlJobs[k];
        if(f&&!self.plain(f)) PhotoDisk.put(dk,self.cache[k]);
        return self.cache[k];
      });
    }).catch(function(){ delete self.urlJobs[k]; return ''; });
    return this.urlJobs[k];
  },
  samples:{},
  sample:function(a,b){
    const k=a+b; if(this.samples[k]) return this.samples[k];
    const W=480,H=600,c=document.createElement('canvas'); c.width=W; c.height=H;
    const x=c.getContext('2d'), id=x.createImageData(W,H), d=id.data;
    const A=hexRgb(a), B=hexRgb(b);
    const seed=parseInt(hash(k),36)%1000;
    function n2(xx,yy){ const s=Math.sin(xx*127.1+yy*311.7+seed)*43758.5453; return s-Math.floor(s); }
    function noise(xx,yy){ const xi=Math.floor(xx),yi=Math.floor(yy),xf=xx-xi,yf=yy-yi; const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
      return (n2(xi,yi)*(1-u)+n2(xi+1,yi)*u)*(1-v)+(n2(xi,yi+1)*(1-u)+n2(xi+1,yi+1)*u)*v; }
    for(let yy=0;yy<H;yy++) for(let xx=0;xx<W;xx++){
      let t=0,amp=.5,fr=1/90;
      for(let o=0;o<5;o++){ t+=noise(xx*fr+o*13,yy*fr*1.6+o*7)*amp; amp*=.5; fr*=2.1; }
      t=clamp((t-.18)*1.5+yy/H*.25,0,1);
      const i=(yy*W+xx)*4; d[i]=A[0]+(B[0]-A[0])*t; d[i+1]=A[1]+(B[1]-A[1])*t; d[i+2]=A[2]+(B[2]-A[2])*t; d[i+3]=255;
    }
    x.putImageData(id,0,0);
    this._sc[k]=c;
    return (this.samples[k]=c.toDataURL('image/jpeg',.86));
  }
};

/* ---------- 흑백 판화: 사진에서 가장 넓은 밝은 면 / 어두운 면 ---------- */
/* 사진이 보이는 자리(가운데 70%)의 평균색과 밝기 — 사진 배경의 오버레이 · 글자색 자동 */
function measureTone(im,W,H,o){
  const cols=320, rows=Math.max(64,Math.round(cols*H/W));   /* 눈송이 · 조명처럼 작은 밝은 점도 뭉개지지 않게 넉넉히 */
  const c=document.createElement('canvas'); c.width=cols; c.height=rows;
  const x=c.getContext('2d');
  const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, z=o.zoom||1;
  const ox=(o.ox==null?50:o.ox)/100, oy=(o.oy==null?50:o.oy)/100;
  const s0=Math.max(cols/iw,rows/ih), dw=iw*s0, dh=ih*s0;
  const X0=(cols-dw)*ox, Y0=(rows-dh)*oy, Ox=cols*ox, Oy=rows*oy;
  x.drawImage(im,Ox+(X0-Ox)*z+(+o.dx||0)/100*cols,Oy+(Y0-Oy)*z+(+o.dy||0)/100*rows,dw*z,dh*z);
  const d=x.getImageData(0,0,cols,rows).data;
  let r=0,g=0,b=0,L=0,n=0;
  for(let yy=Math.floor(rows*.15);yy<Math.ceil(rows*.85);yy++) for(let xx=Math.floor(cols*.15);xx<Math.ceil(cols*.85);xx++){
    const i=(yy*cols+xx)*4; r+=d[i]; g+=d[i+1]; b+=d[i+2]; L+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255; n++;
  }
  const h=v=>('0'+Math.round(v/n).toString(16)).slice(-2);
  /* 글상자 색 후보 5 (사진 전체의 명도 분포에서):
     가장 어두운 색 · 가장 밝은 색 = 사분위 범위(IQR) 1.5 배 밖의 튀는 화소를 뺀 양 끝,
     나머지 셋 = 명도 25% · 50% · 75% 자리. 그 자리 둘레 화소 가운데 가장 많은 색(4비트 묶음의 평균)을 쓴다 — 섞어 탁해지지 않게 */
  const P=[]; let LA=0;
  for(let i=0;i<d.length;i+=4){ if(d[i+3]<128) continue; const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255; P.push({l:l,i:i}); LA+=l; }
  const N=P.length, hx=v=>('0'+Math.round(v).toString(16)).slice(-2);
  let pal=null;
  if(N){
    P.sort((a,b)=>a.l-b.l);
    const at=q=>P[Math.min(N-1,Math.max(0,Math.round(q*(N-1))))].l;
    /* 튀는 화소 빼기 — 다만 한쪽에서 0.1% 넘게는 빼지 않는다(눈송이 · 조명 같은 작은 밝은 점은 남게, 낱낱의 잡티만 빠지게) */
    const q1=at(.25), q3=at(.75), iqr=q3-q1, loF=Math.min(q1-1.5*iqr,at(.001)), hiF=Math.max(q3+1.5*iqr,at(.999));
    let lo=0, hi=N-1; while(lo<N-1&&P[lo].l<loF) lo++; while(hi>0&&P[hi].l>hiF) hi--;
    if(hi<lo){ lo=0; hi=N-1; }
    const win=Math.max(3,Math.round(N*.025));
    const pick=(a,b)=>{ a=Math.max(lo,a); b=Math.min(hi,b); if(b<a) b=a;
      const Bk={}; let best=null;
      for(let j=a;j<=b;j++){ const i=P[j].i, k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|(d[i+2]>>4), q=Bk[k]||(Bk[k]={n:0,r:0,g:0,b:0}); q.n++; q.r+=d[i]; q.g+=d[i+1]; q.b+=d[i+2]; if(!best||q.n>best.n) best=q; }
      return '#'+hx(best.r/best.n)+hx(best.g/best.n)+hx(best.b/best.n); };
    const mid=q=>{ const j=lo+Math.round(q*(hi-lo)); return pick(j-(win>>1),j+(win>>1)); };
    /* 양 끝은 끝자리 0.2% 화소의 평균(거의 같은 밝기라 탁해지지 않는다) */
    const edge=Math.max(2,Math.round(N*.002)), avgOf=(a,b)=>{ a=Math.max(lo,a); b=Math.min(hi,b); if(b<a) b=a; let R=0,G=0,B2=0,c=0; for(let j=a;j<=b;j++){ const i=P[j].i; R+=d[i]; G+=d[i+1]; B2+=d[i+2]; c++; } return '#'+hx(R/c)+hx(G/c)+hx(B2/c); };
    pal=[avgOf(lo,lo+edge-1),avgOf(hi-edge+1,hi),mid(.25),mid(.5),mid(.75)];
  }
  return {avg:'#'+h(r)+h(g)+h(b),L:L/n,La:N?LA/N:L/n,pal:pal,pv:3};
}
Photo.tones={}; Photo.tjobs={};
Photo.toneKey=function(src,W,H,o){ return hash(src.length+'|'+src.slice(-80))+'|'+W+'x'+H+'|'+[o.ox,o.oy,o.zoom,o.dx,o.dy].join(','); };
Photo.tone=function(src,W,H,o){
  const k=this.toneKey(src,W,H,o), self=this;
  if(k in this.tones) return this.tones[k];
  if(!this.tjobs[k]) this.tjobs[k]=PhotoDisk.get('t|'+k).then(function(hit){
      if(hit&&hit.pal&&hit.pv===3) return hit;
      return loadImage(src).then(function(im){ const t=measureTone(im,W,H,o); PhotoDisk.put('t|'+k,t,64); return t; });
    }).then(function(t){ self.tones[k]=t; delete self.tjobs[k]; if(typeof scheduleRender==='function'&&!ENV.offscreen) scheduleRender();
      /* 새 사진의 색을 다 쟀으면 글상자 색 칩도 새로 */
      if(!ENV.offscreen&&typeof bgBar==='function'&&typeof S!=='undefined'&&S.ui&&S.ui.bgOpen==='box') setTimeout(bgBar,0);
      return t; })
    .catch(function(){ self.tones[k]=null; delete self.tjobs[k]; return null; });
  return null;
};
Photo.toneReady=function(src,W,H,o){
  const k=this.toneKey(src,W,H,o);
  if(k in this.tones) return Promise.resolve(this.tones[k]);
  this.tone(src,W,H,o);
  return this.tjobs[k]||Promise.resolve(this.tones[k]);
};
Photo.regions={}; Photo.rjobs={};
Photo.regionKey=function(src,W,H,o){ return hash(src.length+'|'+src.slice(-80))+'|'+W+'x'+H+'|'+[o.ox,o.oy,o.zoom,o.dx,o.dy,Math.round(o.th||128)].join(','); };
Photo.region=function(src,W,H,o){
  const k=this.regionKey(src,W,H,o), self=this;
  if(k in this.regions) return this.regions[k];
  if(!this.rjobs[k]) this.rjobs[k]=PhotoDisk.get('r|'+k).then(function(hit){
      if(hit&&hit.grid&&hit.grid.I) return {grid:{cols:hit.grid.cols,rows:hit.grid.rows,I:Float64Array.from(hit.grid.I)},tone:hit.tone};
      return loadImage(src).then(function(im){
        const R=findRegion(im,W,H,o);
        PhotoDisk.put('r|'+k,{grid:{cols:R.grid.cols,rows:R.grid.rows,I:Array.from(R.grid.I)},tone:R.tone},R.grid.I.length*8);
        return R;
      });
    }).then(function(R){ self.regions[k]=R; delete self.rjobs[k]; if(typeof scheduleRender==='function'&&!ENV.offscreen) scheduleRender(); return R; })
    .catch(function(){ self.regions[k]=null; delete self.rjobs[k]; return null; });
  return null;
};
Photo.regionReady=function(src,W,H,o){
  const k=this.regionKey(src,W,H,o);
  if(k in this.regions) return Promise.resolve(this.regions[k]);
  this.region(src,W,H,o);
  return this.rjobs[k]||Promise.resolve(this.regions[k]);
};
function findRegion(im,W,H,o){
  const cols=48, rows=Math.max(8,Math.round(cols*H/W));
  const c=document.createElement('canvas'); c.width=cols; c.height=rows;
  const x=c.getContext('2d');
  const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, z=o.zoom||1;
  const ox=(o.ox==null?50:o.ox)/100, oy=(o.oy==null?50:o.oy)/100;
  const s0=Math.max(cols/iw,rows/ih), dw=iw*s0, dh=ih*s0;
  const X0=(cols-dw)*ox, Y0=(rows-dh)*oy, Ox=cols*ox, Oy=rows*oy;
  x.fillStyle='#808080'; x.fillRect(0,0,cols,rows);
  x.drawImage(im,Ox+(X0-Ox)*z+(+o.dx||0)/100*cols,Oy+(Y0-Oy)*z+(+o.dy||0)/100*rows,dw*z,dh*z);
  const d=x.getImageData(0,0,cols,rows).data, th=o.th==null?128:o.th;
  /* 어두운 칸의 누적합 — 어떤 네모든 어두운 비율을 바로 구한다 */
  const I=new Float64Array((cols+1)*(rows+1));
  let dark=0;
  for(let r=0;r<rows;r++){ let run=0; for(let cc=0;cc<cols;cc++){ const i=(r*cols+cc)*4, l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]; const v=clamp((th+28-l)/56,0,1); run+=v; dark+=v; I[(r+1)*(cols+1)+cc+1]=I[r*(cols+1)+cc+1]+run; } }
  return {grid:{cols:cols,rows:rows,I:I},tone:dark>=cols*rows/2?'dark':'light'};
}
function darkIn(g,x0,y0,x1,y1){ const C=g.cols+1, I=g.I; return I[y1*C+x1]-I[y0*C+x1]-I[y1*C+x0]+I[y0*C+x0]; }
/* 글상자의 장 안 위치 (부모를 거슬러 더한다 — 미리보기 확대와 무관) */
function offIn(n,root){ let x=0,y=0; while(n&&n!==root){ x+=n.offsetLeft; y+=n.offsetTop; n=n.offsetParent; } return {x:x,y:y}; }
/* 글상자 크기를 실제로 재서, 덮는 자리가 가장 어두운(판화 2: 더 넓은 쪽 명도) 곳에 둔다.
   손으로 옮긴 자리(doc.rgn)가 있으면 그대로 */
/* 다른 테마의 글상자: 손으로 옮긴 자리(장 기준 비율 x · y · 폭)가 있으면 그 자리에 */
function placeManual(page){
  if(typeof Preview!=='undefined'&&Preview._rgnSt&&Preview.page===page) return;
  const box=page.querySelector('.mm-box[data-mv]'), M=page._boxMan, P=page._boxP; if(!box||!M||!P) return;
  if(P.flow){ flowPlace(box,page,P,M.x!=null?(+M.x||0)*P.w:null,+M.w?clamp(Math.round(M.w*P.w),120,P.w):0); return; }
  const host=box.offsetParent||page, co=offIn(host,page);
  if(+M.w) box.style.width=clamp(Math.round(M.w*P.w),120,P.w)+'px';
  const bw=box.offsetWidth, bh=box.offsetHeight;
  /* 높이가 글에 맞던 장에서 옮긴 자리는 가로(x · 폭)만 있다 — 없는 쪽은 테마가 정한 자리 그대로 (예전엔 0 으로 읽혀 위로 붙었다) */
  const pr=page.getBoundingClientRect(), br=box.getBoundingClientRect(), k=(pr.width/(page.offsetWidth||P.w))||1;
  const cx=(br.left-pr.left)/k, cy=(br.top-pr.top)/k;
  const L=clamp(M.x!=null?(+M.x||0)*P.w:cx,0,Math.max(0,P.w-bw)), T=clamp(M.y!=null?(+M.y||0)*P.h:cy,0,Math.max(0,P.h-bh));
  box.style.right='auto'; box.style.bottom='auto'; box.style.transform='none';
  box.style.left=(L-co.x)+'px'; box.style.top=(T-co.y)+'px';
}
/* 높이가 글에 맞춰지는 장의 글상자: 폭(W)과 장 안 가로 자리(L, 왼쪽 끝)만 — 세로는 글 흐름 그대로 */
function flowPlace(box,page,P,L,W){
  if(W) box.style.width=W+'px';
  if(L==null) return;
  box.style.alignSelf='flex-start'; box.style.transform='none'; box.style.marginLeft='0px';
  const base=offIn(box,page).x, bw=box.offsetWidth;
  box.style.marginLeft=Math.round(clamp(L,0,Math.max(0,P.w-bw))-base)+'px';
}
function placeRegion(page,noTwin){
  placeRegion0(page);
  try{ hlInk(page); }catch(e){}
  if(!noTwin) invTwin(page);
}
/* 판화 2(겹치면 반전): 글자를 사진과 ‘차이’로 섞으면, 글자색이 두 계조의 합(A+B)일 때
   어두운 면(A) 위에선 B, 밝은 면(B) 위에선 A — 계조 두 색이 서로 바뀌어 보인다.
   A+B 가 255 를 넘는 채널은 잘리므로, 같은 글을 한 겹 더 ‘더하기(plus-lighter)’로 얹어 넘친 만큼(A+B−255)을 채운다.
   겹은 놓은 뒤 그대로 복제하고, 원본이 바뀌면(옮기기 · 폭 · 사진 높이 등) 다음 프레임에 다시 복제 */
function invTwin(page){
  $$('.mm-inv2',page).forEach(n=>n.remove());
  const P=page._rgnP; if(!P||!P.invert||!P.inkHi) return;
  const srcs=[page.querySelector('.mm-cell'),page.querySelector('.mm-deco-inv')].filter(Boolean);
  srcs.forEach(function(src){
    const tw=src.cloneNode(true);
    [tw].concat($$('*',tw)).forEach(function(n){
      if(n.id) n.removeAttribute('id');
      Array.from(n.attributes).forEach(a=>{ if(/^data-/.test(a.name)) n.removeAttribute(a.name); });
    });
    tw.classList.add('mm-inv2'); tw.setAttribute('aria-hidden','true');
    tw.style.mixBlendMode='plus-lighter'; tw.style.setProperty('--inv2',P.inkHi);
    src.parentNode.insertBefore(tw,src.nextSibling);
  });
  if(!page._invObs&&typeof MutationObserver!=='undefined'){
    let q=0;
    const ob=new MutationObserver(function(){ if(q) return; q=requestAnimationFrame(function(){ q=0; if(page.isConnected&&page._rgnP) invTwin(page); }); });
    srcs.forEach(s=>ob.observe(s,{attributes:true,childList:true,subtree:true,characterData:true}));
    page._invObs=ob;
  }
}
function placeRegion0(page){
  placeManual(page);
  if(typeof Preview!=='undefined'&&Preview._rgnSt&&Preview.page===page) return;
  const box=page.querySelector('.mm-box[data-rgn]'); if(!box) return;
  const R=page._rgn, P=page._rgnP; if(!R||!R.grid||!P) return;
  const g=R.grid, cw=P.w/g.cols, ch=P.h/g.rows;
  const host=box.offsetParent||page, co=offIn(host,page);
  const AW=host.offsetWidth||P.w-P.pad.l-P.pad.r, AH=host.offsetHeight||P.h-P.pad.t-P.pad.b;
  box.style.transform='none';
  if(P.manual){
    const bw=clamp(Math.round((+P.manual.w||.5)*P.w),160,P.w);
    box.style.width=bw+'px';
    const bh=box.offsetHeight;
    /* 장보다 긴 글이면 위에서부터 (넘친 만큼은 아래로 — 넘침 안내가 뜬다) */
    const L=clamp((+P.manual.x||0)*P.w,0,Math.max(0,P.w-bw)), T=clamp((+P.manual.y||0)*P.h,0,Math.max(0,P.h-bh));
    box.style.left=(L-co.x)+'px'; box.style.top=(T-co.y)+'px';
    inkRegion(page); return;
  }
  const want=P.invert?(R.tone||'dark'):'';
  /* 자리 찾기: 상자가 들어가는 자리 중 명도가 고른 곳. 긴 글이라 안 들어가면 더 넓은 상자로,
     그래도 안 들어가면 위에서부터 놓고(넘친 만큼은 넘침 안내) 가로 자리만 고른다 */
  function search(widths,allowClip){
    let best=null;
    widths.forEach(function(bw){
      box.style.width=bw+'px';
      const bh=box.offsetHeight;
      const wc=Math.max(1,Math.round(bw/cw)), hc=Math.max(1,Math.round(bh/ch));
      const x0=Math.ceil(co.x/cw), x1=Math.max(x0,Math.floor((co.x+AW)/cw)-wc);
      const y0=Math.ceil(co.y/ch), y1=Math.max(y0,Math.floor((co.y+AH)/ch)-hc);
      for(let y=y0;y<=y1;y++) for(let xx=x0;xx<=x1;xx++){
        if(xx+wc>g.cols) continue;
        const hcc=Math.min(hc,g.rows-y);
        if(hcc<1||(hcc<hc&&!allowClip)) continue;
        const f=darkIn(g,xx,y,xx+wc,y+hcc)/(wc*hcc);
        const sc=want?(want==='dark'?f:1-f):P.boxAuto?Math.max(f,1-f):Math.max(f,1-f-.12);
        if(!best||sc>best.sc) best={sc:sc,bw:bw,bh:bh,x:xx,y:y};
      }
    });
    return best;
  }
  const base=P.fixedW?[P.fixedW]:[.5,.6,.72].map(f=>Math.round(AW*f));
  let best=search(base,false);
  if(!best&&!P.fixedW) best=search([.86,1].map(f=>Math.round(AW*f)),false);
  if(!best) best=search([P.fixedW||Math.round(AW)],true);
  if(!best) return;
  box.style.width=best.bw+'px';
  const L=clamp(best.x*cw,co.x,Math.max(co.x,co.x+AW-best.bw)), T=clamp(best.y*ch,co.y,Math.max(co.y,co.y+AH-best.bh));
  box.style.left=(L-co.x)+'px'; box.style.top=(T-co.y)+'px';
  inkRegion(page);
}
/* 판화 1: 글상자가 덮은 자리의 명도로 글자색 · 번짐을 정한다 (옮기면 바로 바뀜) */
function inkRegion(page){
  const box=page.querySelector('.mm-box[data-rgn]'); if(!box) return;
  /* 글상자 위 오버레이가 그라데이션이면 놓인 자리에 맞춰 장 기준으로 */
  const fo=box.querySelector('.mm-fill-ovl'), P0=page._rgnP;
  if(fo&&P0){ const q=offIn(box,page); ovlAlign(fo,P0,q.x,q.y); }
  const R=page._rgn, P=page._rgnP; if(!R||!R.grid||!P||(!P.ink&&!P.boxAuto)) return;
  const g=R.grid, cw=P.w/g.cols, ch=P.h/g.rows, o=offIn(box,page);
  const x0=clamp(Math.floor(o.x/cw),0,g.cols-1), y0=clamp(Math.floor(o.y/ch),0,g.rows-1);
  const x1=clamp(Math.ceil((o.x+box.offsetWidth)/cw),x0+1,g.cols), y1=clamp(Math.ceil((o.y+box.offsetHeight)/ch),y0+1,g.rows);
  const f=darkIn(g,x0,y0,x1,y1)/((x1-x0)*(y1-y0));
  const dark=f>=.5;
  if(P.boxAuto){
    /* 글상자 바탕을 놓인 면의 명도로 — 면에 스며들고, 글자는 그 반대 */
    const fill=dark?P.dark:P.light, ink2=dark?P.light:P.dark;   /* 글자는 판화 계조의 반대 색 */
    const fe=box.querySelector('.mm-fill'); if(fe) fe.style.background=withAlpha(fill,P.op==null?.9:P.op);
    box.style.color=ink2; ['--c-text','--dlg-c','--nar-c'].forEach(v=>box.style.setProperty(v,ink2));
    return;
  }
  const ink=dark?P.light:P.dark, halo=dark?P.dark:P.light;
  box.style.color=ink; ['--c-text','--dlg-c','--nar-c'].forEach(v=>box.style.setProperty(v,ink));
  const fl=box.querySelector('.mm-flow');
  if(fl&&P.halo) fl.style.textShadow='0 0 .18em '+withAlpha(halo,.9)+',0 0 .5em '+withAlpha(halo,.7);
}

/* ---------- 스티커: 외곽선 → (그것까지 한 덩어리로) 외부광선 · 그림자 ---------- */
/* 1차원 거리 변환 (Felzenszwalb) */
function edt1d(f,n,d,v,z){
  let k=0; v[0]=0; z[0]=-Infinity; z[1]=Infinity;
  for(let q=1;q<n;q++){
    let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
    while(s<=z[k]){ k--; s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]); }
    k++; v[k]=q; z[k]=s; z[k+1]=Infinity;
  }
  k=0;
  for(let q=0;q<n;q++){ while(z[k+1]<q) k++; d[q]=(q-v[k])*(q-v[k])+f[v[k]]; }
}
/* 알파 ≥128 픽셀까지의 거리 (제곱근 전) */
function distField(alpha,w,h){
  const INF=1e20, g=new Float64Array(w*h);
  for(let i=0;i<w*h;i++) g[i]=alpha[i]>=128?0:INF;
  const n=Math.max(w,h), f=new Float64Array(n), d=new Float64Array(n), v=new Int32Array(n), z=new Float64Array(n+1);
  for(let x=0;x<w;x++){ for(let y=0;y<h;y++) f[y]=g[y*w+x]; edt1d(f,h,d,v,z); for(let y=0;y<h;y++) g[y*w+x]=d[y]; }
  for(let y=0;y<h;y++){ for(let x=0;x<w;x++) f[x]=g[y*w+x]; edt1d(f,w,d,v,z); for(let x=0;x<w;x++) g[y*w+x]=d[x]; }
  return g;
}
const Stk={
  cache:{}, jobs:{},
  key:function(s){ const f=s.fx||{}; return s.asset+'|'+JSON.stringify([f.ol,f.gl,f.sh]); },
  /* -> {url, pad:[l,t,r,b] (원본 픽셀 단위), w, h (원본 크기)} or null */
  get:function(s){
    const k=this.key(s);
    if(this.cache[k]) return this.cache[k];
    if(!this.jobs[k]) this.jobs[k]=this.make(s).then(r=>{ this.cache[k]=r; delete this.jobs[k]; if(typeof scheduleRender==='function') scheduleRender(); return r; }).catch(e=>{ console.warn(e); delete this.jobs[k]; });
    const a=Assets.info(s.asset);
    return a?{url:a.data,pad:[0,0,0,0],w:a.w,h:a.h,raw:true}:null;
  },
  ready:function(s){ const k=this.key(s); return this.cache[k]?Promise.resolve(this.cache[k]):(this.jobs[k]||this.make(s).then(r=>(this.cache[k]=r))); },
  make:async function(s){
    const a=Assets.info(s.asset); if(!a) return null;
    const im=await loadImage(a.data);
    const src=toCanvas(im,1400);
    const sc=src.width/(a.w||src.width);       /* 처리 해상도 / 원본 */
    const f=s.fx||{};
    const ol=f.ol&&f.ol.on?Math.max(0,+f.ol.w||0):0;            /* 원본 픽셀 기준 */
    const gl=f.gl&&f.gl.on?Math.max(0,+f.gl.s||0):0;
    const sh=f.sh&&f.sh.on?f.sh:null;
    if(!ol&&!gl&&!sh) return {url:a.data,pad:[0,0,0,0],w:a.w,h:a.h};
    const olp=ol*sc, glp=gl*sc;
    const shb=sh?(+sh.b||0)*sc:0, shx=sh?(+sh.x||0)*sc:0, shy=sh?(+sh.y||0)*sc:0;
    const extra=Math.ceil(olp+Math.max(glp*2.2,shb*2.2)+Math.max(Math.abs(shx),Math.abs(shy))+4);
    const W=src.width+extra*2, H=src.height+extra*2;
    const base=document.createElement('canvas'); base.width=W; base.height=H;
    base.getContext('2d').drawImage(src,extra,extra);
    /* 1) 외곽선: 알파 거리장으로 정확히 부풀린다 */
    let body=base;
    if(olp>0){
      const bx=base.getContext('2d'), id=bx.getImageData(0,0,W,H), d=id.data;
      const al=new Uint8Array(W*H); for(let i=0;i<W*H;i++) al[i]=d[i*4+3];
      const df=distField(al,W,H);
      const oc=document.createElement('canvas'); oc.width=W; oc.height=H;
      const ox=oc.getContext('2d'), od=ox.createImageData(W,H), o=od.data;
      const C=parseColor(f.ol.c||'#ffffff');
      for(let i=0;i<W*H;i++){
        const dist=Math.sqrt(df[i]);
        const cov=clamp(olp+.5-dist,0,1);
        const aa=Math.max(cov,al[i]/255);
        if(aa<=0) continue;
        o[i*4]=C.r; o[i*4+1]=C.g; o[i*4+2]=C.b; o[i*4+3]=Math.round(aa*255*C.a);
      }
      ox.putImageData(od,0,0);
      ox.drawImage(base,0,0);
      body=oc;
    }
    /* 2) 외부광선 · 그림자: 외곽선까지 한 덩어리의 실루엣으로 */
    const out=document.createElement('canvas'); out.width=W; out.height=H;
    const x=out.getContext('2d');
    function silhouette(color){
      const t=document.createElement('canvas'); t.width=W; t.height=H;
      const tx=t.getContext('2d'); tx.drawImage(body,0,0); tx.globalCompositeOperation='source-in';
      tx.fillStyle=color; tx.fillRect(0,0,W,H); return t;
    }
    if(sh){
      const sil=silhouette(colorCss(parseColor(sh.c||'#000000'),1));
      x.save(); x.globalAlpha=clamp(+sh.o||.5,0,1);
      x.shadowColor=colorCss(parseColor(sh.c||'#000000'),1); x.shadowBlur=shb; x.shadowOffsetX=shx+W*3; x.shadowOffsetY=shy;
      x.drawImage(sil,-W*3,0); x.restore();
    }
    if(glp>0){
      const gc=colorCss(parseColor(f.gl.c||'#ffffff'),1), sil=silhouette(gc);
      x.save(); x.globalAlpha=clamp(f.gl.o==null?.9:+f.gl.o,0,1);
      for(let i=0;i<2;i++){ x.shadowColor=gc; x.shadowBlur=glp*(i?1:2); x.shadowOffsetX=W*3; x.drawImage(sil,-W*3,0); }
      x.restore();
    }
    x.drawImage(body,0,0);
    /* 남는 투명 여백은 다시 걷는다 */
    const b=alphaBounds(out,1)||{x:0,y:0,w:W,h:H};
    const fin=document.createElement('canvas'); fin.width=b.w; fin.height=b.h;
    fin.getContext('2d').drawImage(out,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
    const inv=1/sc;
    const pad=[(extra-b.x)*inv,(extra-b.y)*inv,(b.x+b.w-extra-src.width)*inv,(b.y+b.h-extra-src.height)*inv];
    return {url:fin.toDataURL('image/png'),pad:pad,w:a.w,h:a.h};
  }
};

/* 이모지 스티커: 트위모지 글꼴(COLR)로 크게 그려 투명 PNG 로 — 확대해도 깨지지 않게 넉넉한 크기로 */
const Emoji={
  fam:'MM Twemoji', p:null,
  load:function(){
    if(this.p) return this.p;
    const self=this;
    this.p=Promise.resolve(Fonts.init()).then(function(){
      const ff=new FontFace(self.fam,'url("'+Fonts.base+'fonts/twemoji/twemoji.woff2") format("woff2")');
      return ff.load().then(function(f){ document.fonts.add(f); return true; });
    }).catch(function(e){ console.warn('twemoji',e); return false; });
    return this.p;
  },
  render:async function(ch,size){
    size=size||720;
    await this.load();
    const px=Math.round(size*.8), font=px+'px "'+this.fam+'", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    try{ await document.fonts.load(px+'px "'+this.fam+'"',ch); }catch(e){}
    const x0=document.createElement('canvas').getContext('2d'); x0.font=font;
    const w=Math.ceil(Math.max(size,x0.measureText(ch).width+size*.3));
    const c=document.createElement('canvas'); c.width=w; c.height=Math.round(size*1.25);
    const x=c.getContext('2d'); x.font=font; x.textAlign='center'; x.textBaseline='middle';
    x.fillText(ch,c.width/2,c.height/2+size*.03);
    return trimCanvas(c,6);
  }
};
/* 기본 스티커 = 예전 도형과 비슷한 이모지 + 자주 쓰는 이모지 */
const EMOJI_BASIC=['⭐','🌟','❤️','🤍','✨','💫','🌙','⚪','🌸','💧','📝','🎀'];
const EMOJI_MORE=['🧡','💛','💚','💙','💜','🖤','💔','💕','☀️','☁️','🌧️','⚡','❄️','🔥','🌹','🌷','🍀','🍂','🌿','🎵','💬','💭','❗','❓','💢','💦','💤','👀',
  '😊','😢','😭','😡','😳','🥺','😶','🤔','👍','🙏','🐾','🐱','🐶','🐰','🦊','🐦','🍰','☕','🍷','🗡️','🛡️','👑','💎','🔮','🕯️','📜','💌','🔒','🔑','🎁'];

/* ============================================================
   COLOR — 계산 + 직접 만든 색 선택기 (기본 선택기는 쓰지 않는다)
   ============================================================ */
function parseColor(s){
  s=String(s==null?'':s).trim();
  let m=/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if(m){
    let h=m[1];
    if(h.length<=4) h=h.split('').map(c=>c+c).join('');
    return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a:h.length===8?parseInt(h.slice(6,8),16)/255:1};
  }
  m=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if(m){ let a=m[4]==null?1:(/%$/.test(m[4])?parseFloat(m[4])/100:+m[4]); return {r:+m[1],g:+m[2],b:+m[3],a:a}; }
  return {r:0,g:0,b:0,a:s==='transparent'?0:1};
}
const hx=n=>('0'+Math.round(clamp(n,0,255)).toString(16)).slice(-2);
function toHex(c,alpha){ return '#'+hx(c.r)+hx(c.g)+hx(c.b)+(alpha&&c.a<1?hx(c.a*255):''); }
function colorCss(c,mul){ const a=c.a*(mul==null?1:mul); return a>=1?toHex(c):'rgba('+Math.round(c.r)+','+Math.round(c.g)+','+Math.round(c.b)+','+round(a,3)+')'; }
function withAlpha(hex,a){ const c=parseColor(hex); return colorCss(c,a); }
function mix(a,b,t){ const A=parseColor(a),B=parseColor(b); return toHex({r:A.r+(B.r-A.r)*t,g:A.g+(B.g-A.g)*t,b:A.b+(B.b-A.b)*t,a:1}); }
function lum(c){ c=typeof c==='string'?parseColor(c):c; const f=v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }; return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b); }
function contrast(a,b){ const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
function inkOn(bg){ return lum(bg)>.42?'#1b1b1f':'#ffffff'; }
function rgbToHsv(r,g,b){ r/=255; g/=255; b/=255; const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn; let h=0;
  if(d){ if(mx===r) h=((g-b)/d)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0) h+=360; }
  return {h:h,s:mx?d/mx:0,v:mx}; }
function hsvToRgb(h,s,v){ const f=n=>{ const k=(n+h/60)%6; return v-v*s*Math.max(0,Math.min(k,4-k,1)); }; return {r:f(5)*255,g:f(3)*255,b:f(1)*255}; }
const TINTS=['#7B8CDE','#59A7A0','#C77B8B','#C59A4B','#7FA05A','#8E7BB5','#D2875F','#5C93C4'];
function tintFor(name){ return TINTS[parseInt(hash(norm(name)),36)%TINTS.length]; }
const PRESET_COLORS=['#000000','#3a3a3c','#6e6e73','#aeaeb2','#d1d1d6','#e5e5ea','#f2f2f7','#ffffff','#fbfaf7','#13070f',
  '#ff3b30','#ff9500','#ffcc00','#34c759','#00c7be','#30b0c7','#0a84ff','#5856d6','#af52de','#ff2d55',
  '#f9d5d3','#ffe4c2','#fff3b0','#d8f3dc','#cdf7ec','#d7ecff','#e2dcff','#f6d6ff','#fde2e4','#b2c7d9'];

/* 미리보기 스포이드: 지금 장을 그림으로 그려 두고, 미리보기를 누른 자리의 색을 돌려준다 */
async function previewEyedrop(){
  if(typeof Preview==='undefined'||!Preview.page){ toast('미리보기에서만 색을 딸 수 있습니다','warn'); return null; }
  toast('스포이드 — 미리보기를 누른 채 움직이면 픽셀 미리보기, 떼면 그 색 (밖을 누르면 그만둡니다)');
  let why='';
  const draw=async function(){
    const files=await exportDoc(S.doc,TH(),{only:S.page,scale:1});
    const f=files&&files[0]; if(!f) throw new Error('그림 없음');
    const im=await loadImage(URL.createObjectURL(f.blob));
    const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0);
    c.getContext('2d').getImageData(0,0,1,1);   /* 읽을 수 있는지 미리 */
    return c;
  };
  /* 한 번 실패하면 한 번 더(글꼴 · 사진이 덜 올라왔을 때) */
  const cv=draw().catch(()=>new Promise(r=>setTimeout(r,500)).then(draw)).catch(e=>{ why=(e&&e.message)||String(e||''); return null; });
  /* 픽셀 미리보기(돋보기): 누른 채 움직이면 손가락 위에 둘레 픽셀을 크게 — 떼면 그 색. PC 는 마우스만 올려도 보이고 누르면 그 색 */
  const N=11, Z=10, hexAt=function(d){ return '#'+[d[0],d[1],d[2]].map(v=>('0'+v.toString(16)).slice(-2)).join(''); };
  let canvas=null; cv.then(c=>{ canvas=c; });
  const lp=el('div','eye-loupe'); lp.innerHTML='<canvas width="'+(N*Z)+'" height="'+(N*Z)+'"></canvas><i></i><b>…</b>'; lp.hidden=true; document.body.appendChild(lp);
  const lc=$('canvas',lp).getContext('2d'); lc.imageSmoothingEnabled=false;
  const pg=Preview.page;
  const rel=function(e){ const r=pg.getBoundingClientRect(); return {in:e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}; };
  const show=function(e){
    const q=rel(e); if(!q.in){ lp.hidden=true; return null; }
    lp.hidden=false;
    const off=e.pointerType==='mouse'?24:90, sz=N*Z+8;
    let lx=e.clientX-sz/2, ly=e.clientY-off-sz; if(ly<6) ly=e.clientY+(e.pointerType==='mouse'?24:60);
    lp.style.left=clamp(lx,6,innerWidth-sz-6)+'px'; lp.style.top=clamp(ly,6,innerHeight-sz-30)+'px';
    if(!canvas){ $('b',lp).textContent='준비 중…'; return q; }
    const cx=clamp(Math.round(q.x*canvas.width),0,canvas.width-1), cy=clamp(Math.round(q.y*canvas.height),0,canvas.height-1), h=(N-1)/2;
    lc.fillStyle='#fff'; lc.fillRect(0,0,N*Z,N*Z);
    try{
      const sx=Math.max(0,cx-h), sy=Math.max(0,cy-h), sw=Math.min(canvas.width,cx+h+1)-sx, sh=Math.min(canvas.height,cy+h+1)-sy;
      lc.drawImage(canvas,sx,sy,sw,sh,(sx-(cx-h))*Z,(sy-(cy-h))*Z,sw*Z,sh*Z);
      const d=canvas.getContext('2d').getImageData(cx,cy,1,1).data, hx=hexAt(d);
      $('b',lp).textContent=hx.toUpperCase(); $('i',lp).style.boxShadow='0 0 0 1px '+(lum(hx)>.55?'#000':'#fff');
    }catch(err){}
    return q;
  };
  const stage=pg.closest('.stage')||pg.parentNode, ta0=stage.style.touchAction; stage.style.touchAction='none';
  const de=document.documentElement, ta1=de.style.touchAction; de.style.touchAction='none';
  const pt=await new Promise(function(res){
    let down=false, last=null;
    /* 폰: 끌기가 화면 밀기로 넘어가면 pointercancel 이 와서 끊긴다 → 터치 시작부터 밀기를 막고, 그래도 끊기면 touch 이벤트로 이어 간다 */
    const ts=function(e){ const t=e.touches&&e.touches[0]; if(t&&rel(t).in&&e.cancelable) e.preventDefault(); };
    const tm=function(e){ if(!down) return; if(e.cancelable) e.preventDefault(); const t=e.touches&&e.touches[0]; if(t){ last={clientX:t.clientX,clientY:t.clientY,pointerType:'touch'}; show(last); } };
    const te=function(e){ if(!down) return; const t=(e.changedTouches&&e.changedTouches[0])||last; if(t) up({clientX:t.clientX,clientY:t.clientY,pointerType:'touch',preventDefault(){},stopPropagation(){}}); };
    const end=function(v){ document.removeEventListener('pointerdown',dn,true); document.removeEventListener('pointermove',mv,true); document.removeEventListener('pointerup',up,true); document.removeEventListener('pointercancel',cc,true);
      document.removeEventListener('touchstart',ts,true); document.removeEventListener('touchmove',tm,true); document.removeEventListener('touchend',te,true);
      lp.remove(); stage.style.touchAction=ta0; de.style.touchAction=ta1; res(v); };
    const eat=function(){ const f=function(ev){ ev.preventDefault(); ev.stopPropagation(); document.removeEventListener('click',f,true); }; document.addEventListener('click',f,true); setTimeout(()=>document.removeEventListener('click',f,true),700); };
    const dn=function(e){
      if(!rel(e).in){ end(null); return; }
      e.preventDefault(); e.stopPropagation(); down=true; last={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType}; show(e);
    };
    const mv=function(e){ if(down||e.pointerType==='mouse'){ if(down){ e.preventDefault(); e.stopPropagation(); last={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType}; } show(e); } };
    const up=function(e){
      if(!down) return; down=false; e.preventDefault(); e.stopPropagation();
      /* 뒤따르는 click 도 삼킨다 — 미리보기의 누르기 동작(글상자 고치기 · 제목 정렬 등)이 이어 일어나 색 고르기를 덮지 않게 */
      eat();
      const q=rel(e); if(!q.in){ lp.hidden=true; return; }   /* 미리보기 밖에서 떼면 다시 고르기 */
      end({x:q.x,y:q.y});
    };
    const cc=function(){ /* 끊겨도 손가락을 뗄 때까지(touchend) 이어서 고른다 */ };
    setTimeout(()=>{ document.addEventListener('pointerdown',dn,true); document.addEventListener('pointermove',mv,true); document.addEventListener('pointerup',up,true); document.addEventListener('pointercancel',cc,true);
      document.addEventListener('touchstart',ts,{capture:true,passive:false}); document.addEventListener('touchmove',tm,{capture:true,passive:false}); document.addEventListener('touchend',te,true); },0);
  });
  if(!pt) return null;
  const c=await cv; if(!c){ toast('스포이드: 미리보기를 그림으로 만들지 못해 색을 따지 못했습니다'+(why?' ('+why+')':''),'warn'); return null; }
  let d;
  try{ d=c.getContext('2d').getImageData(clamp(Math.round(pt.x*c.width),0,c.width-1),clamp(Math.round(pt.y*c.height),0,c.height-1),1,1).data; }
  catch(e){ toast('스포이드: 색을 읽지 못했습니다 ('+((e&&e.message)||e)+')','warn'); return null; }
  toast('스포이드: '+hexAt(d)+' 을(를) 땄습니다');
  return hexAt(d);
}
const Picker={
  el:null, st:null, recent:[],
  build:function(){
    if(this.el) return this.el;
    const p=el('div','cpick'); p.hidden=true;
    p.innerHTML='<div class="cp-top" hidden></div><div class="cp-sv"><div class="cp-dot"></div></div>'+
      '<div class="cp-bar cp-hue"><div class="cp-dot"></div></div>'+
      '<div class="cp-bar cp-alpha"><i></i><div class="cp-dot"></div></div>'+
      '<div class="cp-row"><span class="cp-prev"><i></i></span><input class="cp-hex" spellcheck="false" maxlength="9" inputmode="text">'+
      '<button class="cp-eye" title="스포이드 — 화면(미리보기)에서 색 따기">'+ico('drop')+'</button></div>'+
      '<div class="cp-sw"></div><div class="cp-done"><button class="btn primary sm">완료</button></div>';
    document.body.appendChild(p);
    this.el=p;
    const self=this, sv=$('.cp-sv',p), hue=$('.cp-hue',p), al=$('.cp-alpha',p);
    function drag(target,fn){
      on(target,'pointerdown',function(e){ e.preventDefault(); target.setPointerCapture(e.pointerId); fn(e); });
      on(target,'pointermove',function(e){ if(target.hasPointerCapture(e.pointerId)) fn(e); });
    }
    drag(sv,function(e){ const r=sv.getBoundingClientRect(); self.st.s=clamp((e.clientX-r.left)/r.width,0,1); self.st.v=1-clamp((e.clientY-r.top)/r.height,0,1); self.commit(); });
    drag(hue,function(e){ const r=hue.getBoundingClientRect(); self.st.h=clamp((e.clientX-r.left)/r.width,0,1)*360; self.commit(); });
    drag(al,function(e){ const r=al.getBoundingClientRect(); self.st.a=round(clamp((e.clientX-r.left)/r.width,0,1),2); self.commit(); });
    const hexI=$('.cp-hex',p);
    on(hexI,'change',function(){ const c=parseColor(hexI.value); Object.assign(self.st,rgbToHsv(c.r,c.g,c.b),{a:self.st.alpha?c.a:1}); self.commit(); });
    on(hexI,'keydown',e=>{ if(e.key==='Enter') hexI.blur(); });
    const eye=$('.cp-eye',p);
    const take=function(hex){ if(!hex) return; const c=parseColor(hex); Object.assign(self.st,rgbToHsv(c.r,c.g,c.b)); self.commit(); };
    if(eye) on(eye,'click',function(){
      /* 브라우저 스포이드: 고르는 동안(확인 ✓ 누르기 포함) 화면을 누른 것으로 색 고르기 창이 닫히지 않게 — 닫히면 고른 색이 저장되지 않았다 */
      /* 폰의 브라우저 스포이드(✓ 로 확인)는 고른 색을 돌려주지 않고 열린 채 남아 다음엔 열리지도 않는 일이 있어 — 폰 · 터치는 늘 미리보기 스포이드 */
      const viaPreview=function(){
        self.sampling=true; p.style.visibility='hidden';
        previewEyedrop().then(take).catch(e=>toast('스포이드: '+((e&&e.message)||e),'warn')).finally(()=>{ self.sampling=false; p.style.visibility=''; });
      };
      /* 뷰어앱(안드로이드 웹뷰) · 확장앱 창 · 터치 기기는 늘 먼백업 자체 스포이드 */
      const own=IS_TOUCH||ENV.ext||/; wv\)/.test(navigator.userAgent);
      if(window.EyeDropper&&!own){
        if(self.eyeAbort){ try{ self.eyeAbort.abort(); }catch(e){} }
        const ac=typeof AbortController!=='undefined'?new AbortController():null; self.eyeAbort=ac;
        self.sampling=true;
        new EyeDropper().open(ac?{signal:ac.signal}:undefined).then(r=>take(r.sRGBHex))
          .catch(e=>{ if(e&&e.name!=='AbortError'){ self.sampling=false; viaPreview(); } })
          .finally(()=>{ if(self.eyeAbort===ac) self.eyeAbort=null; setTimeout(()=>{ self.sampling=false; },400); });
        return;
      }
      /* 브라우저 스포이드가 없거나 폰: 미리보기를 한 장 그려 두고, 누른 자리의 색 */
      viaPreview();
    });
    on($('.cp-done button',p),'click',()=>self.close());
    on(document,'pointerdown',function(e){
      if(p.hidden||self.sampling) return;
      if(p.contains(e.target)||(self.st&&self.st.anchor&&self.st.anchor.contains(e.target))) return;
      self.close();
    },true);
    on(document,'keydown',e=>{ if(e.key==='Escape'&&!p.hidden) self.close(true); });
    return p;
  },
  /* opts: {value, alpha, onInput(hex), anchor, extra:[colors], top:{label, colors:[..]|()=>Promise}} */
  open:function(opts){
    const p=this.build();
    const c=parseColor(opts.value||'#000000');
    this.st=Object.assign(rgbToHsv(c.r,c.g,c.b),{a:opts.alpha?c.a:1,alpha:!!opts.alpha,fn:opts.onInput,anchor:opts.anchor,start:opts.value,onClose:opts.onClose||null});   /* onClose: 닫을 때 (골라 닫은 색으로 칠하기 등) */
    $('.cp-alpha',p).hidden=!opts.alpha;
    let sw=$('.cp-sw',p); sw.innerHTML='';
    const self=this;
    function row(lbl,list){
      if(!list||!list.length) return;
      sw.appendChild(el('div','cp-lbl',lbl));
      const g=el('div','cp-picks');
      list.slice(0,20).forEach(function(col){
        const b=el('button'); b.style.background=col; b.title=col;
        on(b,'click',function(){ const k=parseColor(col); Object.assign(self.st,rgbToHsv(k.r,k.g,k.b),{a:self.st.alpha?k.a:1}); self.commit(); });
        g.appendChild(b);
      });
      sw.appendChild(g);
    }
    /* 맨 위 추천 한 줄 (프사 색 등) — 늦게 와도 그 자리에 */
    const tp=$('.cp-top',p); tp.innerHTML=''; tp.hidden=true;
    if(opts.top){ const tk=this.topTk=(this.topTk||0)+1;
      Promise.resolve(typeof opts.top.colors==='function'?opts.top.colors():opts.top.colors).then(function(L){
        if(tk!==self.topTk||!L||!L.length) return;
        const keep=sw; tp.hidden=false; sw=tp; row(opts.top.label||'추천',L.slice(0,10)); sw=keep;
        $('.cp-lbl',tp).style.marginTop='0'; if(!p.hidden) self.place(opts.anchor);
      }).catch(function(){}); }
    const ex=(opts.extra||[]).filter((v,i,a)=>v&&a.indexOf(v)===i);
    row('지금 테마',ex);
    row('최근',this.recent);
    row('기본',PRESET_COLORS);
    p.hidden=false;
    this.draw();
    this.place(opts.anchor);
  },
  place:function(a){
    const p=this.el;
    if(window.innerWidth<=860||!a){ p.style.left=''; p.style.top=''; return; }
    const r=a.getBoundingClientRect(), pw=p.offsetWidth, ph=p.offsetHeight;
    let x=r.right-pw, y=r.bottom+6;
    if(x<8) x=8; if(x+pw>innerWidth-8) x=innerWidth-pw-8;
    if(y+ph>innerHeight-8) y=Math.max(8,r.top-ph-6);
    p.style.left=x+'px'; p.style.top=y+'px';
  },
  hex:function(){ const c=hsvToRgb(this.st.h,this.st.s,this.st.v); c.a=this.st.a; return toHex(c,this.st.alpha); },
  draw:function(){
    const p=this.el, st=this.st;
    const base=hsvToRgb(st.h,1,1), c=hsvToRgb(st.h,st.s,st.v);
    $('.cp-sv',p).style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,rgb('+Math.round(base.r)+','+Math.round(base.g)+','+Math.round(base.b)+'))';
    const d=$('.cp-sv .cp-dot',p); d.style.left=(st.s*100)+'%'; d.style.top=((1-st.v)*100)+'%'; d.style.background=toHex(c);
    const hd=$('.cp-hue .cp-dot',p); hd.style.left=(st.h/360*100)+'%'; hd.style.background=toHex(base);
    $('.cp-alpha i',p).style.background='linear-gradient(90deg,transparent,'+toHex(c)+')';
    $('.cp-alpha .cp-dot',p).style.left=(st.a*100)+'%';
    $('.cp-prev i',p).style.background=colorCss(Object.assign({a:st.a},c));
    const hi=$('.cp-hex',p); if(document.activeElement!==hi) hi.value=this.hex();
  },
  commit:function(){ this.draw(); if(this.st.fn) this.st.fn(this.hex()); },
  close:function(esc){   /* esc: Esc 로 닫음 */
    if(!this.el||this.el.hidden) return;
    this.el.hidden=true;
    const v=this.hex();
    if(v&&v!==this.st.start){ this.recent=[v].concat(this.recent.filter(x=>x!==v)).slice(0,20); try{ localStorage.setItem('mm.recentColors',JSON.stringify(this.recent)); }catch(e){} }
    if(this.st.onClose) this.st.onClose(esc===true);
  }
};
try{ Picker.recent=JSON.parse(localStorage.getItem('mm.recentColors')||'[]'); }catch(e){}

/* 그림의 많이 나온 색: 투명 픽셀은 빼고, 비슷한 색(관용도)은 한 무리로 — 많은 차례 */
async function imagePalette(url,n){
  if(!url) return [];
  const im=await loadImage(url), S=64, k=Math.min(1,S/Math.max(im.naturalWidth||S,im.naturalHeight||S));
  const w=Math.max(1,Math.round((im.naturalWidth||S)*k)), h=Math.max(1,Math.round((im.naturalHeight||S)*k));
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d',{willReadFrequently:true}); x.imageSmoothingEnabled=false; x.drawImage(im,0,0,w,h);   /* 줄일 때 섞인 경계색이 끼지 않게 */
  const d=x.getImageData(0,0,w,h).data, B={};
  let tot=0;
  for(let i=0;i<d.length;i+=4){ if(d[i+3]<160) continue; tot++;
    const key=(d[i]>>3)+','+(d[i+1]>>3)+','+(d[i+2]>>3), b=B[key]||(B[key]={n:0,r:0,g:0,b:0}); b.n++; b.r+=d[i]; b.g+=d[i+1]; b.b+=d[i+2]; }
  const T=15*15, C=[];   /* 관용도: 밝기 가중 거리 15 안쪽만 한 무리 */
  Object.keys(B).map(q=>B[q]).sort((a,b)=>b.n-a.n).forEach(function(b){
    const r=b.r/b.n, g=b.g/b.n, bl=b.b/b.n;
    const m=C.find(o=>{ const dr=o.r/o.n-r, dg=o.g/o.n-g, db=o.b/o.n-bl; return dr*dr*.3+dg*dg*.59+db*db*.11<T; });
    if(m){ m.n+=b.n; m.r+=b.r; m.g+=b.g; m.b+=b.b; } else C.push({n:b.n,r:b.r,g:b.g,b:b.b});
  });
  const hx=v=>('0'+Math.round(v).toString(16)).slice(-2);
  return C.sort((a,b)=>b.n-a.n).filter(o=>o.n>=Math.max(2,tot*.01)).slice(0,n||10).map(o=>('#'+hx(o.r/o.n)+hx(o.g/o.n)+hx(o.b/o.n)).toUpperCase());
}

/* ============================================================
   RENDER — 문서 + 테마 → .mm-page 들
   ============================================================ */
let PCache={k:'',v:null};
function parseFor(doc){
  const p=doc.parse||{};
  const known=Chars.known();
  const rules=readRules();
  const seps=readSeps();
  const k0=doc.raw.length+'|'+hash(doc.raw)+'|'+JSON.stringify(p)+'|'+Chars.sig()+'|'+rulesSig(rules), k=k0+'#'+seps.join(' ');
  if(PCache.k===k) return PCache.v;
  const v=parseDoc(doc.raw,{fmt:p.fmt,mode:p.mode,split:p.lines,thought:p.thought,details:p.details,ooc:p.ooc,md:p.md,brk:p.brk,prose:p.prose,plain:p.plain,known:known,rules:rules,seps:seps});
  PCache={k:k,v:v};
  /* 이 글로 새로 배운 이름 구분 기호는 기억해 둔다 (다음 읽기부터 — 같은 글은 결과가 같다) */
  if(v&&v.newSeps&&v.newSeps.length&&rememberSeps(v.newSeps)) PCache={k:k0+'#'+readSeps().join(' '),v:v};
  return v;
}
/* 글에서 찾은 화자 줄의 꼴 — 이름 뒤 구분 기호(예: ' |', ':')와 대사 따옴표(예: ")를 가장 많이 쓴 것으로.
   직접 넣은 화자도 이 꼴로 보여 ‘글에 쓴 그대로’ 테마에서 줄마다 모양이 달라지지 않게 */
const Q_PAIR={'"':'"','“':'”','「':'」','『':'』',"'":"'",'‘':'’'};
function leadFmt(P){
  if(P._lf) return P._lf;
  const sepN={}, qN={};
  P.blocks.forEach(function(b){
    if(b.type!=='p'||!b.explicit||!b.lead||!b.who) return;
    const L=b.lead.replace(/\*\*/g,'');
    if(L.indexOf(b.who)===0){ const s=L.slice(b.who.length); if(s.length<=4) sepN[s]=(sepN[s]||0)+1; }
    if(b.kind==='d'){ const m=/^\s*(["“「『'‘])/.exec(b.text||''); const k=m?m[1]:''; qN[k]=(qN[k]||0)+1; }
  });
  const top=o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0];
  const sep=top(sepN), q=top(qN);
  return (P._lf={sep:sep==null?null:sep,q:q||''});
}
/* ---------- 번역(뜻풀이) 잇기 — 자동으로 붙지 않은 외국어 대사에 손으로 ----------
   bov[k].glossFrom = 다른 문단 열쇠(그 문단 글을 번역으로 — 그 문단은 그림에서 빠진다) · gloss = 직접 쓴 번역 · noGloss = 자동 번역 끄기.
   원본 글은 그대로라 언제든 되돌린다 */
function glossTextOf(b){ const t=String((b&&b.text)||'').trim(); const m=GLOSS_WRAP.exec(t); return (m?m[1]:t).trim(); }
function glossInfo(doc,b,byKey){
  const o=(doc.bov||{})[b.key]||{};
  if(o.noGloss) return {g:'',src:'off'};
  if(o.glossFrom&&byKey[o.glossFrom]) return {g:glossTextOf(byKey[o.glossFrom]),src:'link',from:o.glossFrom};
  if(o.gloss) return {g:String(o.gloss),src:'own'};
  return b.gloss?{g:b.gloss,src:'auto'}:{g:'',src:''};
}
/* 번역으로 이어 쓴 문단 → 그 대사 열쇠 */
function glossLinked(doc,byKey){
  const m={}, bov=doc.bov||{};
  Object.keys(bov).forEach(function(k){ const o=bov[k], f=o&&o.glossFrom; if(f&&byKey[f]&&byKey[k]&&!o.hide&&!m[f]) m[f]=k; });
  return m;
}
function isForeignLine(t){ const k=scriptMix(t); return k.fo>=1&&k.ko/(k.ko+k.fo)<.3; }
/* 합친 문단(doc.mrg=[{keys,sep:'nl'|'sp'}]): 앞 문단에 뒤 문단 글을 줄바꿈 · 띄어쓰기로 이어 붙인다 — 원본 글은 그대로 */
function joinInto(H,x,sep){
  const s=sep==='sp'?' ':'\n', ht=String(H.text||''), xt=String(x.text||'');
  if(H.segs||x.segs){
    const a=H.segs?H.segs.slice():[{k:H.kind||'n',s:ht}], z=x.segs?x.segs:[{k:x.kind||'n',s:xt}];
    a.push({k:a.length?a[a.length-1].k:(H.kind||'n'),s:s});
    H.segs=a.concat(z);
  }
  H.text=ht+s+xt;
  if(x.gloss) H.gloss=H.gloss?H.gloss+s+x.gloss:x.gloss;
}
function docBlocks(doc){
  const P=parseFor(doc), out=[];
  const byKey={}; P.blocks.forEach(b=>{ byKey[b.key]=b; });
  const used=glossLinked(doc,byKey);
  const mrg=Array.isArray(doc.mrg)?doc.mrg.filter(g=>g&&Array.isArray(g.keys)&&g.keys.length>1):[], mrgOf={}, heads={}, alias={};
  mrg.forEach((g,i)=>g.keys.forEach(k=>{ if(mrgOf[k]==null) mrgOf[k]=i; }));
  P.blocks.forEach(function(b){
    const o=doc.bov&&doc.bov[b.key];
    if(o&&o.hide) return;
    if(used[b.key]) return;   /* 다른 대사의 번역으로 이은 문단 */
    let x=b;
    if(o&&(o.kind||o.who!=null)){
      x=Object.assign({},b);
      if(o.kind&&o.kind!==b.kind){ x.kind=o.kind; if(x.segs) x.segs=x.segs.map(g=>({k:g.k==='x'?'x':o.kind,s:g.s})); }
      if(o.who!=null){
        x.who=o.who; x.explicit=!!o.who;
        /* 지문으로 읽힌 줄에 화자를 직접 붙이면 그 사람의 대사로 (따로 지문으로 정했으면 그대로) */
        if(o.who&&!o.kind&&x.kind==='n'){ x.kind='d'; if(x.segs) x.segs=x.segs.map(g=>({k:g.k==='n'?'d':g.k,s:g.s})); }
        const F=leadFmt(P);
        x.lead=o.who&&F.sep!=null?o.who+F.sep:'';
        /* 따옴표 없는 대사에 직접 화자를 붙이면, 글에서 찾은 대사들이 쓰는 따옴표로 */
        if(o.who&&F.q&&x.kind==='d'&&!/^\s*["“「『'‘]/.test(x.text||'')&&(!x.segs||x.segs.length===1)){
          const c=Q_PAIR[F.q]||F.q;
          x.text=F.q+String(x.text||'').trim()+c;
          if(x.segs) x.segs=[{k:x.segs[0].k==='x'?'x':'d',s:x.text}];
        }
      }
    }
    if(o&&(o.noGloss||o.glossFrom||o.gloss)){
      if(x===b) x=Object.assign({},b);
      const gi=glossInfo(doc,b,byKey);
      if(gi.g) x.gloss=gi.g; else delete x.gloss;
    }
    const mi=mrgOf[b.key];
    if(mi!=null){
      const H=heads[mi];
      if(H){ joinInto(H,x,mrg[mi].sep); alias[b.key]=H.key; (H.mkeys=H.mkeys||[]).push(b.key); return; }
      if(x===b) x=Object.assign({},b);
      heads[mi]=x;
    }
    out.push(x);
  });
  return {P:P,blocks:out,alias:alias};
}
/* 합친 문단의 뒤 문단에 걸린 장 나누기 · 단 나누기 · 글 사이 사진은 합친 문단에 */
function joinDoc(doc,al){
  if(!al||!Object.keys(al).length) return doc;
  const m=k=>al[k]||k, d=Object.assign({},doc);
  if(Array.isArray(doc.breaks)) d.breaks=doc.breaks.map(m);
  if(Array.isArray(doc.colBr)) d.colBr=doc.colBr.map(m);
  if(Array.isArray(doc.inl)) d.inl=doc.inl.map(x=>x&&al[x.at]?Object.assign({},x,{at:al[x.at],pos:'after'}):x);
  return d;
}
function pageGroups(blocks,doc,one){
  if(one||!blocks.length) return [blocks];
  const br=new Set(doc.breaks||[]), g=[[]];
  blocks.forEach(function(b,i){ g[g.length-1].push(b); if(br.has(b.key)&&i<blocks.length-1) g.push([]); });
  return g.filter(x=>x.length);
}
function initials(n){ n=String(n||'').replace(/\s+/g,''); return /[가-힣]/.test(n)?n.slice(-2):n.slice(0,2).toUpperCase(); }

function whoInfo(name,ctx){
  if(!name) return null;
  if(ctx.who[name]) return ctx.who[name];
  const c=Chars.find(name);
  /* 다른 이름으로 나온 화자: ‘다른 이름 그대로 사용’(기본)이면 글에 적힌 그 이름 그대로, 끄면 프로필 이름으로 (프사 · 색은 프로필 것) */
  const al=c&&c.keepAlias!==false?(c.aliases||[]).find(a=>norm(a)===norm(name)):null;
  const disp=c?(al?String(al).trim():c.name):name;
  /* 색을 따로 안 정한 캐릭터는 차분한 회색 (바탕이 어두우면 밝은 회색) — 예전에 자동으로 붙던 색도 '안 정함'으로 본다 */
  const auto=!c||!c.color||TINTS.indexOf(c.color)>=0;
  const info={name:disp,raw:name,char:c,auto:auto,color:auto?(ctx.th.sp.autoTint?freshTint(ctx,c?c.name:name):neutralInk(ctx.th)):c.color,
    av:(()=>{ const a=c?avFor(c,ctx.doc):''; return a?Assets.url(a)||'':''; })()};
  info.missing=!info.av;
  info.hideAv=(ctx.doc.noAv||[]).indexOf(info.name)>=0||!!(c&&(ctx.doc.noAv||[]).indexOf(c.name)>=0);
  info.me=!!((c&&c.role==='user')||(ctx.doc.chatMe&&norm(ctx.doc.chatMe)===norm(name))||
    (!ctx.doc.chatMe&&!Chars.hasUser()&&autoMe(ctx)===name));
  ctx.who[name]=info;
  return info;
}
/* 채팅에서 '나'를 아무도 안 정했으면: 채팅 형식은 가장 많이 나온 사람, 글은 말을 가장 많이 한 사람 */
function autoMe(ctx){
  if(ctx._me!==undefined) return ctx._me;
  if(ctx.th.layout!=='chat'){ ctx._me=''; return ''; }
  ctx._me=ctx.P.me||'';
  return ctx._me;
}
function hslOf(c){
  const C=parseColor(c), r=C.r/255, g=C.g/255, b=C.b/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, d=mx-mn;
  let h=0, s=0;
  if(d){ s=d/(1-Math.abs(2*l-1)); h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; if(h<0) h+=360; }
  return {h:h,s:s,l:l};
}
function hslHex(h,s,l){
  s=clamp(s,0,1); l=clamp(l,0,1);
  const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2;
  const t=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return toHex({r:(t[0]+m)*255,g:(t[1]+m)*255,b:(t[2]+m)*255,a:1});
}
/* 색을 정하지 않은 화자에게 나오는 순서대로 맑은 색 (바탕이 어두우면 밝게) */
const FRESH=['#3B82F6','#F26B5B','#12A88A','#8B5CF6','#E39A12','#E0518F','#2BA3C7','#6D8F2E'];
function freshTint(ctx,name){
  const m=ctx._tint||(ctx._tint={order:[]});
  let i=m.order.indexOf(name); if(i<0){ m.order.push(name); i=m.order.length-1; }
  const c=FRESH[i%FRESH.length];
  return lum(pageBgColor(ctx.th))<.4?mix(c,'#ffffff',.25):c;
}
function neutralInk(th){ return lum(pageBgColor(th))<.4?'#cfd0d6':'#47484e'; }
const AV_SHAPE={circle:'50%',round:'28%',square:'6px'};
function avatarEl(info,ctx){
  const n=avatarEl0(info,ctx);
  const sh=n&&info&&info.char&&info.char.shape;
  if(sh&&AV_SHAPE[sh]) n.style.borderRadius=(sh==='round'&&ctx.th.layout==='chat')?'38%':AV_SHAPE[sh];
  return n;
}
/* 기본 프사의 단색: 프로필에서 정한 이름 색 → 꾸미기의 ‘기본 프사 색’ → 테마에서 정한 이름 색(한 색 · 채팅의 이름 색) → 캐릭터 색.
   이름이 ‘한 색’ 이면 프로필 색은 이름에도 안 쓰이므로 여기서도 건너뛴다 */
function avatarBg(info,th){
  const sp=th.sp, one=sp.nameColor&&sp.nameColor!=='char'?sp.nameColor:'';
  if(info&&!info.auto&&!one) return info.color;
  if(sp.avBg) return sp.avBg;
  const nm=sp.name?one||(th.layout==='chat'&&th.chat&&th.chat.name2)||'':'';
  return nm||(info?info.color:'#c7c7cc');
}
function avatarEl0(info,ctx){
  if(info&&info.hideAv) return null;
  if(info&&info.av){ const im=el('img','mm-av'); im.src=info.av; im.alt=''; im.setAttribute('data-who',info.name); return im; }
  if(ctx.opt.noMissing) return null;
  const d=el('div','mm-av ph'); const bg=avatarBg(info,ctx.th); d.style.background=bg; d.style.color=inkOn(bg); d.textContent=info&&ctx.th.sp.avInit?initials(info.name):''; if(info) d.setAttribute('data-who',info.name); return d;
}
/* 서명: {캐릭터}는 글에서 읽은 이름, {제작자}는 설정의 이름. 빈 칸은 그 마디째 빠지고, 다 비면 안 그린다 */
function mainChars(ctx){
  const n={};
  ctx.blocks.forEach(function(b){ if(!b.who) return; const i=whoInfo(b.who,ctx); if(i.me||(i.char&&i.char.role==='user')) return; n[i.name]=(n[i.name]||0)+1; });
  return Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,2).join(', ');
}
function signText(th,ctx){ return tokenText(th.sign.text,ctx); }
function tokenText(src,ctx){
  const t=String(src||'').replace(/^@(?=\{캐릭터\})/,''); if(!t.trim()) return '';
  const au=(Settings.author||'').trim();
  const val={'캐릭터':mainChars(ctx),'제작자':au,'작성자':au};
  const out=[];
  t.split('|').forEach(function(seg){
    let had=false,any=false;
    const r=seg.replace(/\{(캐릭터|제작자|작성자)\}/g,function(m,k){ had=true; if(val[k]) any=true; return val[k]||''; });
    if(had&&!any) return;
    if(!r.replace(/[@\s·|]/g,'')) return;
    out.push(r.trim());
  });
  return out.join(' | ');
}
/* 제목: {제목} 자리에 문서 제목 — 제목이 없으면 통째로 빠진다 */
/* 그림에 쓰는 제목: 꾸미기에서 새로 적은 제목(doc.ttl) → 내용 탭의 제목(doc.title) */
function docTitle(doc){ return String((doc&&(doc.ttl||doc.title))||'').trim(); }
function titleText(th,ctx){
  /* 테마의 제목 글이 비어 있으면 {제목} (= 위 제목) — 제목을 켜면 바로 내용의 제목이 들어간다 */
  const t=String(th.title.text||'').trim()?String(th.title.text):'{제목}';
  if(/\{제목\}/.test(t)){ const v=docTitle(ctx.doc); return v?t.replace(/\{제목\}/g,v):''; }
  return String(ctx.doc.ttl||'').trim()||(t.trim()?t:'');   /* 테마에 박힌 글보다 이 글에서 새로 적은 제목이 먼저 */
}
/* 두 색을 더한 색 — 차이(difference) 섞기에서 A 위는 B, B 위는 A 가 된다 */
/* a+b 가 255 를 넘은 만큼 (채널마다) — 판화 2 반전 글자의 두 번째 겹. 넘지 않으면 '' */
function overHex(a,b){
  const p=function(x){ x=String(x||'').replace('#',''); if(x.length===3) x=x.replace(/./g,'$&$&'); return [0,2,4].map(i=>parseInt(x.substr(i,2),16)||0); };
  const A=p(a), B=p(b), o=A.map((v,i)=>Math.max(0,v+B[i]-255));
  return o.some(v=>v>0)?'#'+o.map(v=>('0'+v.toString(16)).slice(-2)).join(''):'';
}
function addHex(a,b){
  const p=function(x){ x=String(x||'').replace('#',''); if(x.length===3) x=x.replace(/./g,'$&$&'); return [0,2,4].map(i=>parseInt(x.substr(i,2),16)||0); };
  const A=p(a), B=p(b);
  return '#'+A.map((v,i)=>('0'+Math.min(255,v+B[i]).toString(16)).slice(-2)).join('');
}
/* 흑백 판화: 사진에서 고른 넓은 면에 글상자 */
/* 문서 사진: 테마마다 따로(doc.photoT[테마]) — 사진 배경 1 · 2 · 반쪽 사진 · 흑백 판화 1 · 2 가 서로 다른 사진을 쓴다.
   예전 문서의 같이 쓰던 사진(doc.mainPhoto)은 그 테마에서 아직 고르지 않았을 때만 깔린다.
   위치 · 배율 · 흑백 · 폭 · 그라데이션도 테마마다 따로(doc.photoAdj['테마/칸']) */
function photoAdjKey(themeId,slot){ return themeId+'/'+slot; }
/* 내 테마의 기본 사진: 새 테마로 저장할 때의 사진과 그 자리 — t.photo0={asset, pos:{칸:{ox,oy,zoom,dx,dy}}} (효과는 테마의 bg.photo · panels 에).
   이 글에서 그 테마에 사진을 따로 넣지 않았으면 이것을 쓴다. 사진이 저장소에서 지워졌으면 없는 것으로 */
const POS_KEYS=['ox','oy','zoom','dx','dy'];
function themeDef(themeId){ const p=Themes.exists(themeId)&&Themes.base(themeId).photo0; return p&&(!p.asset||Assets.info(p.asset))?p:null; }
function themePhoto(doc,themeId){
  const T=doc.photoT||{}, D=themeDef(themeId);
  if(D&&D.asset) return T[themeId]||D.asset;
  return Object.prototype.hasOwnProperty.call(T,themeId)?(T[themeId]||''):(doc.mainPhoto||'');
}
/* 나눈 장마다 따로 넣은 사진 — doc.pagePh[장 번호][열쇠] = {asset, ox, oy, zoom, dx, dy, filter, fade}.
   열쇠: 테마 사진 칸은 '테마/칸'(photoAdj 와 같은 꼴), 가장자리 사진 창은 그 창 id. 없는 장은 모든 장이 같이 쓰는 사진 */
const PAGE_PH_KEYS=['asset','ox','oy','zoom','dx','dy','filter','fade'];
function pagePhoto(doc,pi,key){ if(pi==null) return null; const P=(doc.pagePh||{})[pi]; return P&&P[key]?P[key]:null; }
/* 사진마다 고른 효과(흑백 · 판화): rec.filter 가 있으면 그것, 판화면 그 사진에 고른 두 색(pa 어두운 색 · pb 밝은 색 · pinv 반전) · 계조(pth) */
const FX0={filter:'none',duoA:'#2a2a2a',duoB:'#b8b8b8',th:48};
function recFx(base,rec){
  const f=Object.assign({},base||FX0);
  if(rec&&rec.filter) f.filter=rec.filter;
  if(rec&&rec.pa&&/thresh|duo/.test(f.filter||'')){ const iv=!!rec.pinv; f.duoA=iv?rec.pb:rec.pa; f.duoB=iv?rec.pa:rec.pb; if(rec.pth!=null) f.th=+rec.pth; }
  return f;
}
function docPhoto(doc,themeId,slot,pi){
  const adj=((doc.photoAdj||{})[photoAdjKey(themeId,slot)])||{};
  const asset=themePhoto(doc,themeId), D=themeDef(themeId);
  const r=Object.assign({},D&&asset===(D.asset||'')?(D.pos||{})[slot]:null,adj,{asset:asset});
  const ov=pagePhoto(doc,pi,photoAdjKey(themeId,slot));
  return ov?Object.assign(r,ov,{own:true}):r;
}
/* 새 테마로 만들 때: 이 글에서 그 테마에 넣어 둔 사진 · 자리 · 효과 · 장마다 사진 · 판화 글 자리를 새 테마로도 */
function copyThemeDoc(d,from,to){
  if(!d||!from||!to||from===to) return;
  const cl=v=>v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v, pre=from+'/';
  if(d.photoT&&Object.prototype.hasOwnProperty.call(d.photoT,from)) d.photoT[to]=d.photoT[from];
  if(d.photoAdj) Object.keys(d.photoAdj).forEach(k=>{ if(k.indexOf(pre)===0) d.photoAdj[to+'/'+k.slice(pre.length)]=cl(d.photoAdj[k]); });
  if(d.pagePh) Object.keys(d.pagePh).forEach(pi=>{ const P=d.pagePh[pi]; if(P) Object.keys(P).forEach(k=>{ if(k.indexOf(pre)===0) P[to+'/'+k.slice(pre.length)]=cl(P[k]); }); });
  if(d.rgnT&&d.rgnT[from]) d.rgnT[to]=cl(d.rgnT[from]);
  /* 사진 · 효과가 새 테마의 기본값이 되었으면 이 글에 따로 둘 것이 없다 */
  dropBaked(d,to);
}
function dropBaked(d,id){
  if(!Themes.exists(id)||!Themes.base(id).photo0) return;
  if(d.photoT) delete d.photoT[id];
  const q=id+'/'; Object.keys(d.photoAdj||{}).forEach(k=>{ if(k.indexOf(q)===0) delete d.photoAdj[k]; });
}
/* 새 테마 t 에 지금 글(doc)의 from 테마 사진 · 자리 · 효과를 기본값으로 — 모든 장이 같이 쓰는 사진, 없으면 지금 보는 장의 사진 */
function bakeThemePhoto(t,doc,from,pi){
  const isBg=t.bg&&t.bg.type==='photo', slots=(isBg?['bg']:[]).concat((t.panels||[]).map(p=>p.slot).filter(Boolean));
  if(!doc||!slots.length) return;
  const page=themePhoto(doc,from)?null:slots.some(s=>{ const o=pagePhoto(doc,pi,photoAdjKey(from,s)); return !!(o&&o.asset); })?pi:null;
  const D={asset:'',pos:{}};
  slots.forEach(function(sl){
    const ph=docPhoto(doc,from,sl,page), pos={};
    if(!D.asset&&ph.asset) D.asset=ph.asset;
    POS_KEYS.forEach(k=>{ if(ph[k]!=null&&ph[k]!=='') pos[k]=ph[k]; });
    if(Object.keys(pos).length) D.pos[sl]=pos;
    if(sl==='bg'){
      const f=recFx(merge(T0.bg.photo,t.bg.photo||{}),ph);
      t.bg.photo=Object.assign({},t.bg.photo||{},{filter:f.filter,duoA:f.duoA,duoB:f.duoB,th:f.th});
      if(ph.pa&&/thresh|duo/.test(f.filter||'')) t.bg.photo.inv=!!ph.pinv;
    }else{
      const p=t.panels.find(x=>x.slot===sl);
      Object.keys(ph).forEach(k=>{ if(k!=='asset'&&k!=='own'&&POS_KEYS.indexOf(k)<0&&ph[k]!=null&&ph[k]!=='') p[k]=ph[k]; });
    }
  });
  t.photo0=D;
}
/* 판화 글 자리도 테마마다 */
function rgnOf(doc,themeId){ return ((doc.rgnT||{})[themeId])||{}; }
/* 예전 문서(칸마다 사진 · 문서 하나의 글 자리) → 지금 모양 */
function migrateDoc(doc){
  const P=doc.photos;
  if(P&&Object.keys(P).length){
    const first=Object.keys(P).map(k=>P[k]&&P[k].asset).find(Boolean);
    if(!doc.mainPhoto&&first) doc.mainPhoto=first;
    doc.photoAdj=doc.photoAdj||{};
    Object.keys(P).forEach(function(sl){ const a=Object.assign({},P[sl]); delete a.asset; if(Object.keys(a).length){ const k=photoAdjKey(doc.theme,sl); doc.photoAdj[k]=Object.assign(a,doc.photoAdj[k]||{}); } });
    doc.photos={};
  }
  if(doc.rgn&&Object.keys(doc.rgn).length){ doc.rgnT=doc.rgnT||{}; doc.rgnT[doc.theme]=Object.assign({},doc.rgn,doc.rgnT[doc.theme]||{}); doc.rgn={}; }
  markQuoteFix(doc);
  return doc;
}
/* 이 테마에서 바꾼 게 있나 (꾸밈 · 사진 손질 · 글 자리) — 사진 자체는 셈하지 않는다 */
function themeTouched(doc,themeId){
  if(Themes.hasOv(themeId)) return true;
  const A=doc.photoAdj||{};
  if(Object.keys(A).some(k=>k.indexOf(themeId+'/')===0&&Object.keys(A[k]).some(x=>A[k][x]!==''&&A[k][x]!=null))) return true;
  return Object.keys(rgnOf(doc,themeId)).length>0;
}
function bgSource(doc,th,pi){
  const ph=docPhoto(doc,th.id,'bg',pi);
  const f=recFx(th.bg.photo,ph);
  const src=ph.asset?Photo.get(ph.asset,f):((th.sampleImg&&Photo.sampleUrl(th.sampleImg,f))||Photo.sampleF(th.sample.a,th.sample.b,f));
  return {ph:ph,f:f,src:src,o:{ox:ph.ox==null?th.bg.photo.ox:ph.ox,oy:ph.oy==null?th.bg.photo.oy:ph.oy,zoom:ph.zoom||th.bg.photo.zoom,dx:+ph.dx||0,dy:+ph.dy||0}};
}
/* 사진 배경: 오버레이 색을 ‘자동’으로 두면 사진의 평균색 · 밝기를 보고
   어두운 사진엔 깊은 색 + 밝은 글자, 밝은 사진엔 옅은 색 + 어두운 글자 */
/* 사진 배경의 글상자 색 후보 6 (사진을 읽은 뒤) */
function photoPal(doc,th,pi){
  if(!th||th.bg.type!=='photo') return null;
  const B=bgSource(doc,th,pi); if(!B.src) return null;
  const W=th.page.w||1080, H=th.page.h>0?th.page.h:Math.round(W*1.25);
  const t=Photo.tone(B.src,W,H,B.o); return t&&t.pal||null;
}
/* 글자가 글상자 바탕에 묻히지 않게: 직접 고른 글자 색이 아니고 진한 글상자 위에서 대비가 3 아래면 밝은/어두운 글자로 */
function autoTone(doc,th,pi){
  return bubTone(doc,autoTone1(doc,th,pi),pi);
}
function autoTone1(doc,th,pi){
  const out=autoTone0(doc,th,pi), F=out.box.fill||{};
  if(((Themes.ov[th.id]||{}).text||{}).color) return out;
  if(!F.on||+F.op<.5||!/^#[0-9a-f]{6}$/i.test(F.color||'')||!/^#[0-9a-f]{6}$/i.test(out.text.color||'')) return out;
  const lb=lum(F.color), lt=lum(out.text.color), cr=(Math.max(lb,lt)+.05)/(Math.min(lb,lt)+.05);
  if(cr>=3) return out;
  const o=out===th?merge(th,{}):out, dk=lb<.42;
  o.text.color=dk?'#eef2f4':'#1b1f22'; o.dlg.color=dk?'#ffffff':'#0f1214'; o.nar.color=dk?mix(F.color,'#ffffff',.86):mix(F.color,'#000000',.74);
  return o;
}
/* 말풍선을 켠 테마: 대사는 말풍선 색에, 지문 · 이름은 그 밑 바탕(글상자 · 오버레이 · 사진 · 바탕색)에 따로 맞춘다.
   (말풍선은 밝고 사진은 어두우면 — 한 글자색으로는 어느 한쪽이 안 읽힌다)
   직접 고른 색은 거의 안 보일 때(대비 1.8 미만)만 바꾼다 */
const HEX6=/^#[0-9a-f]{6}/i;
function underTone(doc,th,pi){
  const F=th.box.fill||{};
  if(F.on&&+F.op>=.5&&HEX6.test(F.color||'')) return F.color.slice(0,7);
  if(th.bg.type==='photo'){
    let avg=null;
    try{ const B=bgSource(doc,th,pi), W=th.page.w||1080, H=th.page.h>0?th.page.h:Math.round(W*1.25); const t=B.src?Photo.tone(B.src,W,H,B.o):null; avg=t&&t.avg; }catch(e){ avg=null; }
    if(!avg) avg=th.sample&&HEX6.test(th.sample.a||'')&&HEX6.test(th.sample.b||'')?mix(th.sample.a,th.sample.b,.5):null;
    if(!avg) return null;
    const O=th.ovl||{};
    if(O.on&&O.mode==='full'&&HEX6.test(O.color||'')) avg=mix(avg,O.color.slice(0,7),clamp(O.op==null?.3:+O.op,0,1));
    return avg;
  }
  const pg=pageBgColor(th);
  return HEX6.test(pg||'')?pg.slice(0,7):null;
}
function bubTone(doc,th,pi){
  const D=th.dlg||{};
  if(!D.bub||!HEX6.test(D.bubBg||'')) return th;
  const bb=D.bubBg.slice(0,7), ba=D.bubBg.length>=9?parseInt(D.bubBg.slice(7,9),16)/255:1;
  if(ba<.6) return th;   /* 비치는 말풍선은 바탕을 따른다 */
  const ov=Themes.ov[th.id]||{}, own=k=>!!((ov[k]||{}).color);
  const ok=(fg,bg,mine)=>{ try{ return !HEX6.test(fg||'')||contrast(fg.slice(0,7),bg)>=(mine?1.8:3); }catch(e){ return true; } };
  const o=merge(th,{});
  /* 대사: 말풍선 위 */
  const dc=th.dlg.color||th.text.color;
  o.dlg.color=ok(dc,bb,own('dlg')||(!th.dlg.color&&own('text')))?dc:lum(bb)<.42?'#ffffff':'#0f1214';
  /* 지문 · 이름 · 나머지 글: 바탕 위 */
  const U=underTone(doc,th,pi);
  if(U){
    const dk=lum(U)<.42;
    if(!ok(th.text.color,U,own('text'))) o.text.color=dk?'#eef2f4':'#1b1f22';
    const nc=th.nar.color||th.text.color, NB=th.layout==='ooc'&&th.nar.box!==false&&HEX6.test(th.nar.boxBg||'')?th.nar.boxBg.slice(0,7):U, ndk=lum(NB)<.42;
    if(!ok(nc,NB,own('nar')||(!th.nar.color&&own('text')))) o.nar.color=ndk?mix(NB,'#ffffff',.86):mix(NB,'#000000',.74);
    else if(!th.nar.color) o.nar.color=o.text.color;
  }
  return o;
}
function autoTone0(doc,th,pi){
  const F=th.box.fill||{}, ovAuto=th.ovl.on&&th.ovl.color==='auto', fAuto=F.on&&(F.color==='auto'||F.color==='pal'||/^pal:\d$/.test(F.color||'')), palTx=F.on&&Themes.palText(th);
  if(th.bg.type!=='photo'||th.box.auto==='region'||!(ovAuto||fAuto||palTx)) return th;
  const B=bgSource(doc,th,pi), W=th.page.w||1080, H=th.page.h>0?th.page.h:Math.round(W*1.25);
  const t=B.src?Photo.tone(B.src,W,H,B.o):null;
  const avg=t?t.avg:mix(th.sample.a,th.sample.b,.5), L=t?t.L:lum(avg);
  const dark=L<.52;
  const ov=dark?mix(avg,'#000000',.74):mix(avg,'#ffffff',.8);
  const out=merge(th,ovAuto?{ovl:{color:ov}}:{});
  /* pal: 사진이 밝으면 사진의 가장 어두운 색, 어두우면 가장 밝은 색 */
  const slot=/^pal:\d$/.test(F.color||'')?+F.color.slice(4):-1;
  if(fAuto&&slot>=0) out.box.fill.color=t&&t.pal&&t.pal[slot]?t.pal[slot]:(slot===0||(slot===1?false:slot<3)?mix(avg,'#000000',.7):mix(avg,'#ffffff',.8));
  else if(fAuto) out.box.fill.color=F.color==='pal'&&t&&t.pal?((t.La!=null?t.La:L)>=.5?t.pal[0]:t.pal[1]):dark?mix(avg,'#000000',.8):mix(avg,'#ffffff',.86);
  if(((Themes.ov[th.id]||{}).text||{}).color) return out;   /* 글자 색을 직접 골랐으면 그대로 */
  /* 글자는 바로 밑에 깔린 것(진한 글상자 바탕, 아니면 오버레이)에 맞춘다 */
  const under=F.on&&+F.op>=.5?out.box.fill.color:ovAuto?ov:null;
  /* 사진 색 글상자(사진 배경 3): 글자도 사진 색 — 글상자가 밝으면 사진의 가장 어두운 색, 어두우면 가장 밝은 색 */
  if((palTx||F.color==='pal'||slot>=0)&&t&&t.pal&&under&&under!=='auto'){
    const dk=lum(under)<.5, tc=dk?t.pal[1]:t.pal[0];
    out.text.color=tc; out.dlg.color=tc; out.nar.color=mix(tc,under,.12);
    return out;
  }
  if(under&&under!=='auto'){
    const dk=lum(under)<.42;
    out.text.color=dk?'#eef2f4':'#1b1f22';
    out.dlg.color=dk?'#ffffff':'#0f1214';
    out.nar.color=dk?mix(under,'#ffffff',.86):mix(under,'#000000',.74);
  }
  return out;
}
function regionTh(f){
  if(f.filter==='thresh'||f.filter==='duo'){ const a=parseColor(f.duoA||'#000'),b=parseColor(f.duoB||'#fff'); const L=c=>.2126*c.r+.7152*c.g+.0722*c.b; return (L(a)+L(b))/2; }
  return 128;
}

/* 대사 따옴표 ‘자동’: 이름이나 프사가 보이는 테마는 빼고, 둘 다 안 보이면 넣는다 */
function quoteAutoAdds(th){ return th.layout==='memo'||!(th.sp.name||th.sp.avatar); }
/* 들여쓰기 ‘자동’: 따옴표가 저절로 붙는 테마(이름 · 프사가 안 보이는 테마)는 넣는다(정한 폭, 없으면 1em).
   이름 · 프사가 보이는 테마는 테마 본래 폭(대개 0) — 꾸미기에서 넣기로 정했던 폭은 자동에서 쓰지 않는다.
   넣기 = 정한 폭(없으면 1em), 빼기 = 0 */
function indentEm(th){
  const t=th.text||{}, m=t.indentMode||'auto', w=+t.indent||0;
  if(m==='off') return 0;
  if(m==='on') return w||1;
  if(quoteAutoAdds(th)) return w||1;
  return +(((Themes.base(th.id)||{}).text||{}).indent)||0;
}
function quoteStyle(th){
  if(th.dlg.quote!=='auto') return [th.dlg.quote,th.dlg.addq];
  return quoteAutoAdds(th)?['addkeep',true]:['none',false];
}
/* ---------- 줄 HTML ---------- */
/* 대사 · 속마음의 따옴표는 .mm-q 로 감싼다 — 형광펜 · 가리기 자리를 셀 때 빼서, 따옴표가 붙는 테마든 빠지는 테마든 같은 글자에 */
function segParts(g,th){
  if(g.k==='d'){ const qs=quoteStyle(th); return requoteParts(g.s,'d',qs[0],qs[1]); }
  if(g.k==='t') return requoteParts(g.s,'t',th.tht.quote||'keep',false);
  return null;
}
function lineHtml(b,th){
  const gl=b.gloss?'<span class="mm-gloss">'+inlineHtml(b.gloss,th.md)+'</span>':'';
  const q=c=>c?'<span class="mm-q">'+esc(c)+'</span>':'';
  /* 구분 방식 ‘앞뒤 문구’: 대사 · 지문 앞뒤에 정한 글을 붙인다 */
  const af=function(k,h,s){ if(!th.dlg.affix||!String(s).trim()) return h; const o=k==='d'?th.dlg:k==='n'?th.nar:null; return o&&(o.pre||o.post)?q(o.pre)+h+q(o.post):h; };
  if(!b.segs) return af(b.kind,inlineHtml(b.text||'',th.md),b.text||'')+gl;
  const cls={d:'mm-d',n:'mm-n',t:'mm-t'}, md=th.md;
  return b.segs.map(function(g){
    const p=segParts(g,th);
    const h=af(g.k,p?inlineHtml(p[0],md)+q(p[1])+inlineHtml(p[2],md)+q(p[3])+inlineHtml(p[4],md):inlineHtml(g.s,md),g.s);
    return cls[g.k]?'<span class="'+cls[g.k]+'">'+h+'</span>':h;
  }).join('')+gl;
}
/* 예전 표시(따옴표까지 센 자리)를 따옴표 뺀 자리로 — 그 문서의 테마로 그렸을 때 기준 */
function markQuoteFix(doc){
  const ms=(doc.marks||[]).filter(m=>!m.q); if(!ms.length) return;
  try{
    const th=Themes.eff(doc.theme), r=docBlocks(doc), by={}, tmp=document.createElement('div');
    r.blocks.forEach(b=>{ by[b.key]=b; });
    const tl=h=>{ tmp.innerHTML=h; return tmp.textContent.length; };
    ms.forEach(function(m){
      m.q=1;
      const b=by[m.b]; if(!b||!b.segs) return;
      const qp=[]; let pos=0;
      b.segs.forEach(function(g){
        const p=segParts(g,th);
        if(!p){ pos+=tl(inlineHtml(g.s,th.md)); return; }
        pos+=tl(inlineHtml(p[0],th.md)); if(p[1]){ for(let i=0;i<p[1].length;i++) qp.push(pos++); }
        pos+=tl(inlineHtml(p[2],th.md)); if(p[3]){ for(let i=0;i<p[3].length;i++) qp.push(pos++); }
        pos+=tl(inlineHtml(p[4],th.md));
      });
      if(!qp.length) return;
      const cv=o=>o-qp.filter(x=>x<o).length;
      m.s=cv(m.s); m.e=cv(m.e);
    });
  }catch(e){ console.warn('marks',e); }
}
function textEl(b,th,tag,cls){
  const e=el(tag||'div',(cls==null?'mm-p':cls));
  e.setAttribute('data-b',b.key);
  e.innerHTML=lineHtml(b,th);
  return e;
}
function blkEl(b,cls){ const e=el('div','mm-blk'+(cls?' '+cls:'')+(b.gap?' after-gap':'')); e.setAttribute('data-k',b.key); return e; }
function commonBlock(b,ctx){
  const th=ctx.th;
  if(b.type==='hr'){
    const w=blkEl(b);
    if(th.hr.style==='dots'){ const d=el('div','mm-hr dots'); d.textContent='＊  ＊  ＊'; w.appendChild(d); }
    else if(th.hr.style!=='space') w.appendChild(el('hr','mm-hr'));
    else w.style.height='1em';
    return w;
  }
  if(b.type==='hd'){ const w=blkEl(b,'mm-hd'); w.appendChild(textEl(b,th)); return w; }
  if(b.type==='html'){
    const w=blkEl(b,'mm-html '+b.scope);
    if(b.css){ const st=el('style'); st.textContent=b.css; w.appendChild(st); }
    const inner=el('div'); inner.setAttribute('data-b',b.key); inner.innerHTML=b.html; w.appendChild(inner);
    return w;
  }
  return null;
}

/* 아스키아트 굵기: 고른 값(100~900), 없으면 예전 「굵게」 (700 / 400) */
function artWeight(a){ const w=+(a&&a.weight)||0; return w>=100?Math.min(900,Math.round(w/50)*50):(a&&a.bold?700:400); }
/* 이름(위에 따로 / 대사 앞에) + 대사 (+ 말풍선) — 따옴표 · 이름 · 프사는 따로 켠다 */
function nameEl(info,th,tag,cls){ const nm=el(tag,cls); nm.textContent=info.name; nm.setAttribute('data-who',info.name); nm.style.color=th.sp.nameColor==='char'?info.color:th.sp.nameColor; return nm; }
function speechBody(into,b,info,ctx,o){
  o=o||{};
  const th=ctx.th, sp=th.sp;
  const inline=sp.namePos==='inline';
  /* ‘글에 쓴 그대로’ 테마는 글에 적힌 이름만 (짐작한 이름은 붙이지 않음) */
  const show=!!(info&&sp.name&&(inline||!o.cont)&&!(sp.srcOnly&&!b.explicit));
  /* 대사 색상을 이름 색상으로: 대사 색 설정은 건드리지 않고 이 말 덩어리만 이름 색으로 (끄면 원래 색) */
  if(th.dlg.byName&&info&&sp.name){ const nc=info.color||(sp.nameColor&&sp.nameColor!=='char'?sp.nameColor:'');   /* 프로필에 정한 이름 색 */ if(nc) into.style.setProperty('--dlg-c',nc); }
  if(show&&!inline) into.appendChild(nameEl(info,th,'div','mm-nm'));
  let t;
  if(show&&inline){
    t=el('div','mm-p');
    const nm=nameEl(info,th,'span','mm-inl-name');
    nm.textContent=sp.sep==='src'?(b.lead||info.name):info.name+(sp.sep?' '+sp.sep:'');
    t.appendChild(nm); t.appendChild(textEl(b,th,'span',''));
  }else t=textEl(b,th);
  if(o.bub){
    const bb=el('div','mm-bub');
    if(o.tint&&info){ bb.style.borderColor=mix(info.color,'#ffffff',.2); if(!(+th.dlg.bubBw)) bb.style.borderWidth='2px'; }
    bb.appendChild(t); into.appendChild(bb);
  }else into.appendChild(t);
}
/* ---------- 메모 윗부분 (선 아이콘) ---------- */
const MEMO_SVG=(function(){
  const s=(w,inner)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round">'+inner+'</svg>';
  return {
    left:s(2,'<path d="M15 5 8 12l7 7"/>'),
    search:s(1.9,'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    dots:s(1.9,'<circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none"/>')
  };
})();
function memoStatus(M){
  const n=el('div','mm-mstat');
  n.innerHTML='<span>'+esc(M.clock||'9:41')+'</span><span class="st">'+
    '<svg class="s1" viewBox="0 0 17 11"><path d="M1 8.2h1.6v2.3H1zM4.6 6h1.6v4.5H4.6zM8.2 3.6h1.6v6.9H8.2zM11.8 1h1.6v9.5h-1.6z" fill="currentColor"/></svg>'+
    '<svg class="s2" viewBox="0 0 16 12"><path d="M8 10.6 4.2 6.9a5.4 5.4 0 0 1 7.6 0L8 10.6Z" fill="currentColor"/><path d="M1.6 4.4a9.1 9.1 0 0 1 12.8 0" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>'+
    '<svg class="s3" viewBox="0 0 25 12"><rect x="0.6" y="0.6" width="20" height="10.8" rx="3" stroke="currentColor" stroke-opacity=".42" fill="none"/><rect x="2.3" y="2.3" width="16.6" height="7.4" rx="1.8" fill="currentColor"/><path d="M22.4 4.3v3.4a2 2 0 0 0 0-3.4Z" fill="currentColor" fill-opacity=".45"/></svg>'+
    '</span>';
  return n;
}
function nowMemoLabel(){
  const d=new Date(), h=d.getHours();
  return d.getFullYear()+'년 '+(d.getMonth()+1)+'월 '+d.getDate()+'일 '+(h<12?'오전 ':'오후 ')+((h%12)||12)+':'+('0'+d.getMinutes()).slice(-2);
}
/* ---------- 레이아웃별 ---------- */
/* 글 · 대사 사이에 넣은 사진 (카톡 · 메모): doc.inl=[{id,asset,at:'@top'|'@end'|블록키,pos:'before'|'after',w, fl?:'l'|'r'}]
   fl(1.10.6) = 글 옆 사진: 글 흐름(카톡 · 메모 밖) 안에서 왼쪽 / 오른쪽에 띄우고 그 뒤 글이 옆으로 흐른다(w = 글 칸 폭의 %) */
function inlPhotos(ctx,at,pos){
  return (ctx.doc.inl||[]).filter(x=>x&&x.asset&&x.at===at&&(at==='@top'||at==='@end'||(x.pos||'before')===pos));
}
/* bleed: 글상자 배경 가장자리까지의 거리 {l,r} — 있으면 ‘배경까지’ 채우기를 고를 수 있다 */
function inlEl(x,ctx,side,bleed,flow){
  const fl=flow&&!side&&(x.fl==='l'||x.fl==='r')?x.fl:'';
  const w=el('div','mm-inl'+(side?' '+side:'')+(fl?' fl-'+fl:'')); w.setAttribute('data-inl',x.id);
  if(fl) bleed=null;
  if(bleed&&(bleed.l>0||bleed.r>0)){
    w.setAttribute('data-bleed','1');
    if(x.bleed){ w.style.marginLeft=(-bleed.l)+'px'; w.style.marginRight=(-bleed.r)+'px'; }
  }
  const im=el('img'); im.alt=''; im.src=x.filter&&x.filter!=='none'?Photo.get(x.asset,recFx(FX0,x)):Assets.url(x.asset);
  /* 높이를 정해 두면 글상자 폭을 채운 채 위아래를 잘라 보인다 (h = 높이 ÷ 폭) */
  if(+x.h>0){ im.style.aspectRatio=String(1/(+x.h)); im.style.objectFit='cover'; im.style.objectPosition='50% '+(x.oy==null?50:+x.oy)+'%'; }
  const f=el('div','mm-inl-f'); f.appendChild(im); w.appendChild(f);
  if(fl){ w.style.width=(x.w||40)+'%'; f.style.width='100%'; } else f.style.width=(x.w||100)+'%';
  if(+x.r>0) f.style.borderRadius=(+x.r)+'px';   /* 모서리 둥글기 (기본은 각지게) */
  return w;
}
/* 카톡 · 메모 밖의 테마: 글 흐름 안 문단 앞뒤에 끼운다 */
function inlInto(flow,ctx,first,last,bleed){
  const L=ctx.doc.inl||[]; if(!L.length) return;
  const mk=x=>inlEl(x,ctx,"",bleed,true);
  const rows=Array.prototype.filter.call(flow.children,n=>n.getAttribute&&n.getAttribute('data-k'));
  const firstOf={}, lastOf={};
  rows.forEach(n=>{ const k=n.getAttribute('data-k'); if(!firstOf[k]) firstOf[k]=n; lastOf[k]=n; });
  Object.keys(firstOf).forEach(function(k){
    inlPhotos(ctx,k,'before').forEach(x=>flow.insertBefore(mk(x),firstOf[k]));
    let ref=lastOf[k];
    inlPhotos(ctx,k,'after').forEach(x=>{ const n=mk(x); ref.parentNode.insertBefore(n,ref.nextSibling); ref=n; });
  });
  if(first&&ctx.pi===0){ const top=inlPhotos(ctx,'@top'); for(let i=top.length-1;i>=0;i--) flow.insertBefore(mk(top[i]),flow.firstChild); }
  if(last&&ctx.pi===ctx.last) inlPhotos(ctx,'@end').forEach(x=>flow.appendChild(mk(x)));
}
const LAYOUT={
  prose:function(blocks,ctx,flow){
    const th=ctx.th, sp=th.sp;
    blocks.forEach(function(b){
      let n=commonBlock(b,ctx);
      if(!n){
        const info=b.who&&b.kind!=='n'?whoInfo(b.who,ctx):null;
        if(info&&sp.avatar){
          n=blkEl(b,'mm-row dlg k-'+b.kind+(sp.userRight&&info.me?' right':''));
          const av=avatarEl(info,ctx); if(av) n.appendChild(av);
          const rc=el('div','mm-rc'); speechBody(rc,b,info,ctx); n.appendChild(rc);
        }else{ n=blkEl(b,'k-'+b.kind); speechBody(n,b,info,ctx); }
      }
      flow.appendChild(n);
    });
  },
  /* 웹소설 꼴: 모아보기(sp.group)면 같은 사람 대사가 이어질 때(사이에 지문 · 다른 사람이 없으면 — 빈 줄은 상관없이)
     프로필 · 이름은 처음 한 번, 대사만 붙여 쌓는다. 따로보기(기본)면 대사마다. 미리보기에서 대사를 눌러도 바뀐다 */
  novel:function(blocks,ctx,flow){
    const th=ctx.th, sp=th.sp;
    let prev=null;
    blocks.forEach(function(b){
      let n=commonBlock(b,ctx);
      if(n){ flow.appendChild(n); prev=null; return; }
      const info=b.kind!=='n'&&b.who?whoInfo(b.who,ctx):null;
      if(b.kind==='n'||!info){
        n=blkEl(b,'mm-row nar k-'+b.kind);
        const rc=el('div','mm-rc'); rc.appendChild(textEl(b,th)); n.appendChild(rc);
        flow.appendChild(n); prev=null; return;
      }
      const cont=!!sp.group&&!!prev&&prev.who===b.who;
      n=blkEl(b,'mm-row dlg k-'+b.kind+(cont?' cont':'')+(sp.userRight&&info.me?' right':''));
      if(sp.avatar){
        const av=avatarEl(info,ctx);
        if(av){ if(cont) av.classList.add('hide'); n.appendChild(av); }
      }
      const rc=el('div','mm-rc');
      speechBody(rc,b,info,ctx,{cont:cont,bub:th.dlg.bub});
      n.appendChild(rc);
      flow.appendChild(n); prev=b;
    });
  },
  /* 말풍선 꼴: 같은 사람 대사가 이어지면(사이에 지문 · 다른 사람이 없으면 — 빈 줄은 상관없이) 프로필(사진 · 이름)은 처음 한 번,
     말풍선만 붙여 쌓는다(sp.group, 기본). 끄면 말풍선마다 프로필. 미리보기에서 말풍선을 눌러도 바뀐다 */
  ooc:function(blocks,ctx,flow){
    const th=ctx.th, sp=th.sp;
    let prev=null;
    blocks.forEach(function(b){
      let n=commonBlock(b,ctx);
      if(n){ flow.appendChild(n); prev=null; return; }
      const info=b.kind!=='n'&&b.who?whoInfo(b.who,ctx):null;
      if(!info){ n=blkEl(b,'mm-note k-'+b.kind); n.appendChild(textEl(b,th)); flow.appendChild(n); prev=null; return; }
      const cont=sp.group!==false&&!!prev&&prev.who===b.who;
      n=blkEl(b,'mm-line'+(cont?' cont':'')+(sp.userRight&&info.me?' right':''));
      if(sp.avatar){ const av=avatarEl(info,ctx); if(av){ if(cont) av.classList.add('hide'); n.appendChild(av); } }
      const rc=el('div','mm-rc');
      speechBody(rc,b,info,ctx,{cont:cont,bub:th.dlg.bub,tint:th.dlg.tint});
      n.appendChild(rc);
      flow.appendChild(n); prev=b;
    });
  },
  log:function(blocks,ctx,flow){
    const th=ctx.th, sp=th.sp;
    let cur='';
    blocks.forEach(function(b){
      let n=commonBlock(b,ctx);
      if(n){ flow.appendChild(n); return; }
      const rule=(th.log&&th.log.rule)||'turn';
      const turn=b.who&&(b.who!==cur||(rule==='line'&&b.kind!=='n'));
      n=blkEl(b,'k-'+b.kind+(turn?' mm-turn':''));
      if(turn&&sp.name){
        cur=b.who;
        const info=whoInfo(b.who,ctx), c=sp.nameColor==='char'?info.color:sp.nameColor;
        const s=el('div','mm-spk'); s.style.setProperty('--who-c',c); s.style.setProperty('--who-fade',withAlpha(c,0));
        if(sp.avatar&&sp.logAvatar){ const av=avatarEl(info,ctx); if(av) s.appendChild(av); } else s.appendChild(el('i'));
        const nm=el('b'); nm.textContent=info.name; nm.setAttribute('data-who',info.name); s.appendChild(nm); s.appendChild(el('s'));
        n.appendChild(s);
      }
      n.appendChild(textEl(b,th));
      flow.appendChild(n);
    });
  },
  chat:function(blocks,ctx,flow){
    const th=ctx.th, C=th.chat;
    const ph=el('div','mm-phone');
    if(C.status){
      const s=el('div','mm-status'); s.innerHTML='<span>'+esc(C.clock||'9:41')+'</span><span class="ic"><u></u><i></i></span>'; ph.appendChild(s);
    }
    if(C.top){
      const names=[];
      blocks.forEach(function(b){ if(b.who&&!whoInfo(b.who,ctx).me&&names.indexOf(whoInfo(b.who,ctx).name)<0) names.push(whoInfo(b.who,ctx).name); });
      const room=blocks.find(b=>b.roomNames);
      const cnt=room?(room.roomNames.length>2?room.roomNames.length:0):(names.length>=3?names.length+1:0);
      /* 방 이름: 정해 둔 이름 → 1:1 이면 상대 캐릭터 이름 → 여럿이면 글 제목(없으면 이름들) */
      const title=C.title||(names.length===1?names[0]:(docTitle(ctx.doc)||names.join(', ')))||'채팅';
      const t=el('div','mm-top'); t.innerHTML='<span class="bk">‹</span><b>'+esc(title)+(cnt?'<em>'+cnt+'</em>':'')+'</b><span class="ham"><i></i><i></i><i></i></span>';
      ph.appendChild(t);
    }
    const ms=el('div','mm-msgs');
    if(C.date){ const d=el('div','mm-date'); d.textContent=C.date; ms.appendChild(d); }
    if(ctx.pi===0) inlPhotos(ctx,'@top').forEach(x=>ms.appendChild(inlEl(x,ctx,'c')));
    let prev=null;
    const sideOf=b=>{ if(!b||!b.who||b.sys||b.kind==='n') return 'c'; const inf=whoInfo(b.who,ctx); return inf.me?'me':'you'+(th.sp.avatar?' av':''); };
    blocks.forEach(function(b,i){
      inlPhotos(ctx,b.key,'before').forEach(x=>{ ms.appendChild(inlEl(x,ctx,sideOf(b))); prev=null; });
      const after=()=>inlPhotos(ctx,b.key,'after').forEach(x=>{ ms.appendChild(inlEl(x,ctx,sideOf(b))); prev=null; });
      let n=commonBlock(b,ctx);
      if(n){ ms.appendChild(n); prev=null; after(); return; }
      if(b.sys||b.kind==='n'||(b.kind==='t'&&!b.who)){
        n=blkEl(b,'mm-csys'); n.appendChild(textEl(b,th,'span')); ms.appendChild(n); prev=null; after(); return;
      }
      const info=b.who?whoInfo(b.who,ctx):null;
      const me=!!(info&&info.me);
      const cont=prev&&prev.who===b.who&&!b.gap&&prev.room===b.room;
      const nx=blocks[i+1];
      const last=!(nx&&nx.who===b.who&&!nx.gap&&nx.type===b.type&&nx.kind!=='n'&&!nx.sys);
      n=blkEl(b,'mm-cr'+(me?' me':'')+(cont?' cont':''));
      if(!me&&th.sp.avatar&&info){ const av=avatarEl(info,ctx); if(av){ if(cont) av.classList.add('hide'); n.appendChild(av); } }
      const cc=el('div','mm-cc');
      if(!me&&!cont&&info&&th.sp.name){ const nm=el('div','mm-cn'); nm.textContent=info.name; nm.setAttribute('data-who',info.name);
        /* 이름 색: ‘한 색’ 이면 그 색, ‘캐릭터 색’ 이면 프로필에서 고른 색(안 고른 캐릭터는 채팅 색 조합의 이름 색) */
        const nc=th.sp.nameColor==='char'?(info.auto?'':info.color):th.sp.nameColor; if(nc) nm.style.color=nc;
        cc.appendChild(nm); }
      const cl=el('div','mm-cl');
      const bub=el('div','mm-cb'+(cont?'':' tail')); bub.appendChild(textEl(b,th,'span')); cl.appendChild(bub);
      if(C.time&&last&&b.time){ const tm=el('span','mm-ct'); tm.textContent=b.time; cl.appendChild(tm); }
      cc.appendChild(cl); n.appendChild(cc);
      ms.appendChild(n); prev=b;
      after();
    });
    if(ctx.pi===ctx.last) inlPhotos(ctx,'@end').forEach(x=>ms.appendChild(inlEl(x,ctx,'c')));
    ph.appendChild(ms);
    if(C.input){ const ip=el('div','mm-input'); ip.innerHTML='<span class="pl">＋</span><span class="bx"></span><span class="sd"></span>'; ph.appendChild(ip); }
    flow.appendChild(ph);
  },
  memo:function(blocks,ctx,flow){
    const th=ctx.th, M=th.memo;
    if(M.status!==false) flow.appendChild(memoStatus(M));
    if(M.top){
      const t=el('div','mm-mtop');
      t.innerHTML='<span class="bk">'+MEMO_SVG.left+'</span><b>메모</b><span class="ic">'+MEMO_SVG.search+MEMO_SVG.dots+'</span>';
      flow.appendChild(t);
      if(M.line!==false) flow.appendChild(el('div','mm-mline'));
    }
    const home=()=>{ if(M.home!==false) flow.appendChild(el('div','mm-mhome','<i></i>')); };
    const memos=blocks.filter(b=>b.type==='memo');
    function body(text,key,into){
      String(text||'').split('\n').forEach(function(L,i){
        const k=key+'#'+i;
        const b={key:k,text:L};
        let m=/^\s*[-–—*·•]\s+([\s\S]*)$/.exec(L), row;
        if(!L.trim()){ into.appendChild(el('div','mm-gap')); return; }
        if(m){ row=el('div','mm-li'); row.appendChild(el('u',null,'•')); b.text=m[1]; row.appendChild(textEl(b,th)); }
        else if((m=/^\s*(\d+)[.)]\s+([\s\S]*)$/.exec(L))){ row=el('div','mm-li'); row.appendChild(el('u',null,m[1]+'.')); b.text=m[2]; row.appendChild(textEl(b,th)); }
        else if((m=/^\s*\[([ xX])\]\s+([\s\S]*)$/.exec(L))){ row=el('div','mm-li'); row.appendChild(el('span','mm-cbx'+(m[1].trim()?' on':''))); b.text=m[2]; row.appendChild(textEl(b,th)); }
        else row=textEl(b,th);
        row.setAttribute('data-k',key);
        into.appendChild(row);
      });
    }
    if(memos.length){
      memos.forEach(function(b){
        const w=blkEl(b,'mm-memo');
        if(M.date&&b.when){ const d=el('div','mm-mdate'); d.textContent=memoWhenLabel(b.when); w.appendChild(d); }
        if(b.tag){ const g=el('div','mm-mtag'); g.textContent=b.tag; w.appendChild(g); }
        if(b.title){ const t=textEl({key:b.key+'#t',text:b.title},th,'div','mm-mtitle'); w.appendChild(t); }
        const bd=el('div','mm-mbody');
        inlPhotos(ctx,b.key,'before').forEach(x=>bd.appendChild(inlEl(x,ctx)));
        body(b.text,b.key,bd);
        inlPhotos(ctx,b.key,'after').forEach(x=>bd.appendChild(inlEl(x,ctx)));
        w.appendChild(bd);
        flow.appendChild(w);
      });
      home();
      return;
    }
    const w=el('div','mm-memo');
    if(M.date){ const d=el('div','mm-mdate'); d.textContent=M.when||nowMemoLabel(); w.appendChild(d); }
    if(M.tag){ const g=el('div','mm-mtag'); g.textContent=M.tag; w.appendChild(g); }
    const title=M.head||docTitle(ctx.doc);
    if(title){ const t=el('div','mm-mtitle'); t.textContent=title; w.appendChild(t); }
    const bd=el('div','mm-mbody');
    if(ctx.pi===0) inlPhotos(ctx,'@top').forEach(x=>bd.appendChild(inlEl(x,ctx)));
    blocks.forEach(function(b){
      inlPhotos(ctx,b.key,'before').forEach(x=>bd.appendChild(inlEl(x,ctx)));
      const n=commonBlock(b,ctx)||blkEl(b,'mm-mp'); if(!n.firstChild) n.appendChild(textEl(b,th)); bd.appendChild(n);
      inlPhotos(ctx,b.key,'after').forEach(x=>bd.appendChild(inlEl(x,ctx)));
    });
    if(ctx.pi===ctx.last) inlPhotos(ctx,'@end').forEach(x=>bd.appendChild(inlEl(x,ctx)));
    w.appendChild(bd); flow.appendChild(w);
    home();
  }
};

/* ---------- 배경 ---------- */
/* 그라데이션: 색 멈춤(stops) 여러 개 — 예전 a/mid/b 도 읽는다 */
function gradStops(g){
  if(g&&g.stops&&g.stops.length>=2) return g.stops.slice().sort((x,y)=>x.p-y.p);
  const s=[{c:g.a||'#ffffff',p:0}];
  if(g.mid) s.push({c:g.mid,p:50});
  s.push({c:g.b||'#000000',p:100});
  return s;
}
function gradCss(g){
  const stops=gradStops(g).map(s=>colorCss(parseColor(s.c))+' '+round(s.p,2)+'%').join(',');
  return g.kind==='radial'?'radial-gradient(circle at '+(g.cx==null?50:g.cx)+'% '+(g.cy==null?50:g.cy)+'%,'+stops+')':'linear-gradient('+(g.angle==null?180:g.angle)+'deg,'+stops+')';
}
const PAT_SHAPES={
  star:function(s){ let d=''; for(let k=0;k<10;k++){ const r=k%2?s*.21:s*.5, a=-Math.PI/2+k*Math.PI/5; d+=(k?'L':'M')+round(Math.cos(a)*r,2)+' '+round(Math.sin(a)*r,2); } return '<path d="'+d+'Z"/>'; },
  spark:function(s){ const r=s*.5,q=s*.09; return '<path d="M0 '+(-r)+'Q'+q+' '+(-q)+' '+r+' 0Q'+q+' '+q+' 0 '+r+'Q'+(-q)+' '+q+' '+(-r)+' 0Q'+(-q)+' '+(-q)+' 0 '+(-r)+'Z"/>'; },
  heart:function(s){ const k=s/200; return '<path transform="scale('+k+')" d="M0 80C-120 0-70-100 0-40C70-100 120 0 0 80Z"/>'; },
  dot:function(s){ return '<circle r="'+s/2+'"/>'; }
};
function patternUrl(p,W){
  const s=+p.size||12, g=+p.gap||30, T=s+g, op=p.op==null?1:+p.op, fg=p.fg||'#000';
  let cell='', cw=T, chh=T;
  const at=(x,y,inner,rot)=>'<g transform="translate('+round(x,1)+' '+round(y,1)+')'+(rot?' rotate('+rot+')':'')+'">'+inner+'</g>';
  switch(p.kind){
    case 'grid': cell='<path d="M0 0H'+T+'M0 0V'+T+'" stroke="'+fg+'" stroke-width="'+Math.max(1,s/6)+'" fill="none"/>'; break;
    case 'stripes': cell='<rect width="'+T+'" height="'+Math.max(1,s/2)+'"/>'; break;
    case 'check': cw=chh=g*2; cell='<rect width="'+g+'" height="'+g+'"/><rect x="'+g+'" y="'+g+'" width="'+g+'" height="'+g+'"/>'; break;
    case 'waves': cell='<path d="M0 '+T/2+'Q'+T/4+' '+(T/2-s)+' '+T/2+' '+T/2+'T'+T+' '+T/2+'" fill="none" stroke="'+fg+'" stroke-width="'+Math.max(1,s/5)+'"/>'; break;
    case 'stars': cell=at(T/2,T/2,PAT_SHAPES.star(s))+at(0,0,PAT_SHAPES.star(s*.55))+at(T,0,PAT_SHAPES.star(s*.55))+at(0,T,PAT_SHAPES.star(s*.55))+at(T,T,PAT_SHAPES.star(s*.55)); break;
    case 'hearts': cell=at(T/2,T/2,PAT_SHAPES.heart(s)); break;
    case 'spark': cell=at(T/2,T/2,PAT_SHAPES.spark(s))+at(0,0,PAT_SHAPES.spark(s*.5))+at(T,T,PAT_SHAPES.spark(s*.5))+at(T,0,PAT_SHAPES.spark(s*.5))+at(0,T,PAT_SHAPES.spark(s*.5)); break;
    case 'scatter': {
      cw=chh=T*3; let seed=7;
      const rnd=()=>{ seed=(seed*9301+49297)%233280; return seed/233280; };
      for(let i=0;i<7;i++){ const x=rnd()*cw, y=rnd()*chh, k=.45+rnd()*.75; cell+=at(x,y,(i%3===2?PAT_SHAPES.spark:PAT_SHAPES.star)(s*k),round(rnd()*40-20)); }
      break;
    }
    default: cell=at(T/2,T/2,PAT_SHAPES.dot(s));
  }
  const ang=+p.angle||0;
  const H=6000;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><defs><pattern id="p" width="'+cw+'" height="'+chh+'" patternUnits="userSpaceOnUse"'+(ang?' patternTransform="rotate('+ang+')"':'')+'><g fill="'+fg+'" fill-opacity="'+op+'" stroke-opacity="'+op+'">'+cell+'</g></pattern></defs><rect width="100%" height="100%" fill="url(#p)"/></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function bgLayer(th){
  const b=th.bg, L=el('div','mm-ly mm-bg'); L.style.zIndex=0;
  if(b.type==='grad') L.style.background=gradCss(b.grad);
  else if(b.type==='pattern'){ L.style.backgroundColor=b.pat.bg; L.style.backgroundImage='url("'+patternUrl(b.pat,th.page.w)+'")'; L.style.backgroundRepeat='no-repeat'; L.style.backgroundSize=th.page.w+'px 6000px'; }
  else L.style.background=b.color;
  return L;
}
function pageBgColor(th){
  const b=th.bg;
  if(b.type==='grad'){ const s=gradStops(b.grad); return mix(s[0].c,s[s.length-1].c,.5); }
  if(b.type==='pattern') return b.pat.bg;
  return b.color;
}
function photoImg(src,o){
  const im=el('img'); im.src=src; im.alt='';
  const ox=o.ox==null?50:o.ox, oy=o.oy==null?50:o.oy, z=o.zoom||1, dx=+o.dx||0, dy=+o.dy||0;
  im.style.objectPosition=ox+'% '+oy+'%';
  if(z!==1||dx||dy){ im.style.transform=(dx||dy?'translate('+dx+'%,'+dy+'%) ':'')+(z!==1?'scale('+z+')':''); im.style.transformOrigin=ox+'% '+oy+'%'; }
  return im;
}
/* 바탕으로 자연스럽게 스미는 마스크 (부드러운 S자) */
function fadeMask(dir,size){
  const st=100-clamp(size,5,100), parts=['#000 0%','#000 '+st+'%'];
  for(let i=1;i<=10;i++){ const t=i/10, a=1-t*t*(3-2*t); parts.push('rgba(0,0,0,'+round(a,3)+') '+round(st+(100-st)*t,2)+'%'); }
  return 'linear-gradient(to '+dir+','+parts.join(',')+')';
}
const FADE_DIR={left:'right',right:'left',top:'bottom',bottom:'top'};

/* ---------- 한 장 ---------- */
function buildPage(blocks,ctx,pi,total){
  const th=ctx.th, doc=ctx.doc, P=th.page;
  /* 글상자 바탕 여백 기준: 'text' = 글 둘레에, 'canvas' = 캔버스 가장자리에서 들어온 한 판 */
  const FB=th.box.fill||{}, canvasFill=!!(FB.on&&FB.mode==='canvas');
  let pageFillC='';
  const page=el('div','mm-page L-'+th.layout);
  page.setAttribute('data-page',pi);
  setVars(page,th);
  page.style.width=P.w+'px';
  if(P.h>0) page.style.height=P.h+'px';
  /* 사진 창: 테마 것 + 이 문서에서 모서리로 더한 것 — 더한 순서대로 바깥부터 깎는다 */
  const panels=(th.panels||[]).map(function(p,i){ const ph=docPhoto(doc,th.id,p.slot,pi); return Object.assign({},p,ph,{id:'t'+i,theme:true,slot:p.slot,filter:ph.filter||p.filter,fade:ph.fade||p.fade}); })
    .concat((doc.panels||[]).map(p=>Object.assign({},p,pagePhoto(doc,pi,p.id)||{})));   /* 이 장에만 넣은 사진이 있으면 그것 */
  const cnt={top:0,bottom:0,left:0,right:0};
  panels.forEach(p=>{ cnt[p.side]=(cnt[p.side]||0)+1; });
  const nC=cnt.left+cnt.right+1, nR=cnt.top+cnt.bottom+1;
  const cols=[],rows=[], before={top:0,bottom:0,left:0,right:0};
  const pxOf=p=>Math.round(P.w*clamp(+p.size||30,5,90)/100);
  const colsL=[],colsR=[],rowsT=[],rowsB=[];
  panels.forEach(function(p){
    const b=Object.assign({},before);
    if(p.side==='left'){ colsL.push(pxOf(p)); p.gc=colsL.length+' / '+(colsL.length+1); p.gr=(b.top+1)+' / '+(nR-b.bottom+1); }
    else if(p.side==='right'){ colsR.push(pxOf(p)); const c=nC-colsR.length+1; p.gc=c+' / '+(c+1); p.gr=(b.top+1)+' / '+(nR-b.bottom+1); }
    else if(p.side==='top'){ rowsT.push(pxOf(p)); p.gr=rowsT.length+' / '+(rowsT.length+1); p.gc=(b.left+1)+' / '+(nC-b.right+1); }
    else { rowsB.push(pxOf(p)); const r=nR-rowsB.length+1; p.gr=r+' / '+(r+1); p.gc=(b.left+1)+' / '+(nC-b.right+1); }
    before[p.side]++;
  });
  page.style.gridTemplateColumns=colsL.map(v=>v+'px').concat(['minmax(0,1fr)']).concat(colsR.slice().reverse().map(v=>v+'px')).join(' ');
  page.style.gridTemplateRows=rowsT.map(v=>v+'px').concat([P.h>0?'minmax(0,1fr)':'auto']).concat(rowsB.slice().reverse().map(v=>v+'px')).join(' ');

  page.appendChild(bgLayer(th));
  let region=null, regionInk='', regionHalo='';
  if(th.bg.type==='photo'){
    const B=bgSource(doc,th,pi);
    const L=el('div','mm-ly'); L.style.zIndex=0; L.setAttribute('data-slot','bg'); if(!B.ph.asset&&!th.sampleImg) L.setAttribute('data-empty','1');
    const im=photoImg(B.src,B.o);
    im.className='mm-bgimg'; L.appendChild(im); page.appendChild(L);
    /* 스크린: 여백 색 위에 사진 — 가운데 띠(기본) · 가로폭 채우기 · 세로폭 채우기 */
    if(th.scr){
      const fit=th.scr.fit||'band', tf=im.style.transform||'';
      if(fit==='w'){ im.style.height='auto'; im.style.top='50%'; im.style.transform='translateY(-50%) '+tf; }
      else if(fit==='h'){ im.style.width='auto'; im.style.left='50%'; im.style.transform='translateX(-50%) '+tf; }
      else { const m=(100-clamp(+th.scr.band||74,20,100))/2; L.style.top=m+'%'; L.style.bottom=m+'%'; }
      L.style.overflow='hidden';
    }
    /* 자동 높이(장 높이 0)면 넓은 면 찾기 · 자리 옮기기는 없지만, 글자색 · 반전 · 글상자 바탕은 똑같이 판화 두 색으로 */
    if(th.box.auto==='region'){
      region=P.h>0?Photo.region(B.src,P.w,P.h,Object.assign({th:regionTh(B.f)},B.o)):null;
      const two=/thresh|duo/.test(B.f.filter);
      const dk=two?B.f.duoA:'#1f1f1f', lt=two?B.f.duoB:'#f2f2f2';
      const fillOn=!!(th.box.fill&&th.box.fill.on);
      const boxBack=(th.ovl.on&&th.ovl.mode==='box')||fillOn;
      const inv=th.text.blend==='invert'&&!boxBack;
      const boxAuto=fillOn?th.box.fill.color==='auto':(boxBack&&th.ovl.color==='auto');
      if(th.ovl.color==='auto') th.ovl=Object.assign({},th.ovl,{color:dk});
      /* 반전: 글자를 사진과 ‘차이’로 섞는다 — 어두운 면에선 밝게, 밝은 면에 걸친 곳은 어둡게 */
      /* 캔버스 판이면 ‘자동’은 사진 전체의 넓은 명도 쪽 */
      const canvasAuto=region&&region.tone==='light'?lt:dk;
      if(canvasFill&&th.box.fill.color==='auto') pageFillC=canvasAuto;
      const backC=fillOn?(th.box.fill.color==='auto'?(canvasFill?canvasAuto:dk):th.box.fill.color):th.ovl.color;
      /* 글자도 판화 계조 두 색으로: 어두운 바탕엔 밝은 계조, 밝은 바탕엔 어두운 계조 */
      regionInk=inv?addHex(dk,lt):boxBack?(lum(backC)>.42?dk:lt):lt;
      regionHalo=th.text.halo&&!boxBack&&!inv?dk:'';
      if(inv) page.style.isolation='isolate';
      page._rgn=region;
      page._rgnP={w:P.w,h:P.h,pad:P.pad,fixedW:+th.box.w||0,dark:dk,light:lt,ink:!boxBack&&!inv,halo:!!regionHalo,invert:inv,boxAuto:boxAuto&&!canvasFill,op:fillOn?th.box.fill.op:th.ovl.op,
        inkHi:inv?overHex(dk,lt):'',
        manual:rgnOf(doc,th.id)[pi]||null};
    }
  }
  if(th.ovl.color==='auto') th.ovl=Object.assign({},th.ovl,{color:'#ffffff'});
  if(th.ovl.on&&th.ovl.mode==='full'){ const o=el('div','mm-ly'); o.style.zIndex=1; ovlFill(o,th.ovl); page.appendChild(o); }
  if(canvasFill){
    const m=+FB.inset||0, fc=FB.color==='auto'?(pageFillC||'#ffffff'):FB.color;
    const fl=el('div','mm-ly mm-fill-page'); fl.style.zIndex=2;
    fl.style.left=fl.style.top=fl.style.right=fl.style.bottom=m+'px';
    fl.style.background=withAlpha(fc,FB.op==null?.88:FB.op); fl.style.borderRadius=(+FB.radius||0)+'px';
    if(+FB.bw) fl.style.boxShadow='inset 0 0 0 '+FB.bw+'px '+(FB.bc||'#000');
    if(ovlOverBox(th)){ const fo=el('div','mm-ly mm-fill-ovl'); ovlFill(fo,th.ovl); fo.style.borderRadius='inherit'; ovlAlign(fo,P,m,m); fl.appendChild(fo); }
    page.appendChild(fl);
  }
  /* 뒤 그림 (아스키아트) — 글 뒤에 옅게 */
  const artText=th.art.on?(th.art.text||ASCII_ART[th.art.preset]||''):'';
  if(artText.trim()){
    const L=el('div','mm-ly'); L.style.zIndex=1;
    const a=el('pre','mm-art'); a.textContent=artText.replace(/^\n+|\s+$/g,'');
    /* 자리: 0 = 왼쪽 · 위 끝(여백 안쪽에 맞춤), 50 = 가운데, 100 = 오른쪽 · 아래 끝 */
    const pd=P.pad||{t:0,r:0,b:0,l:0}, ax=clamp(+th.art.x||0,0,100), ay=clamp(+th.art.y||0,0,100);
    a.style.cssText='left:calc('+(+pd.l||0)+'px + (100% - '+((+pd.l||0)+(+pd.r||0))+'px) * '+(ax/100)+');top:calc('+(+pd.t||0)+'px + (100% - '+((+pd.t||0)+(+pd.b||0))+'px) * '+(ay/100)+
      ');font-size:'+th.art.size+'px;line-height:'+th.art.lh+';color:'+(th.art.color||th.text.color)+
      ';opacity:'+th.art.op+';font-weight:'+artWeight(th.art)+(th.art.font?';font-family:'+Fonts.stack(th.art.font):'')+';transform:translate(-'+ax+'%,-'+ay+'%)'+(+th.art.rot?' rotate('+th.art.rot+'deg)':'');
    L.appendChild(a); page.appendChild(L);
  }
  panels.forEach(function(p){
    const n=el('div','mm-panel'); n.setAttribute('data-panel',p.theme?'slot:'+p.slot:p.id);
    n.style.gridColumn=p.gc; n.style.gridRow=p.gr;
    const f=recFx(T0.bg.photo,Object.assign({},p,{filter:p.filter||'none'}));
    const smp=p.theme&&th.sampleImg;
    const src=p.asset?Photo.get(p.asset,f):((smp&&Photo.sampleUrl(th.sampleImg,f))||Photo.sampleF(th.sample.a,th.sample.b,f));
    if(!p.asset&&!smp) n.setAttribute('data-empty','1');
    n.appendChild(photoImg(src,p));
    if(p.fade&&p.fade!=='none'){
      const m=fadeMask(FADE_DIR[p.side],+p.fadeSize||40);
      n.style.webkitMaskImage=m; n.style.maskImage=m;
    }
    page.appendChild(n);
  });

  const cell=el('div','mm-cell');
  if(page._rgnP&&page._rgnP.invert) cell.style.mixBlendMode='difference';
  cell.style.gridColumn=(cnt.left+1)+' / '+(cnt.left+2); cell.style.gridRow=(cnt.top+1)+' / '+(cnt.top+2);
  const W0=(th.term&&th.term.win)?{t:56,r:12,b:12,l:12}:{t:0,r:0,b:0,l:0};
  const cp={t:P.pad.t+W0.t,r:P.pad.r+W0.r,b:P.pad.b+W0.b,l:P.pad.l+W0.l};
  if(canvasFill){ const m=+FB.inset||0, bp=th.box.pad||{}; ['t','r','b','l'].forEach(k=>{ cp[k]=Math.max(cp[k],m+(+bp[k]||0)); }); }
  cell.style.padding=cp.t+'px '+cp.r+'px '+cp.b+'px '+cp.l+'px';
  const ttx=th.title.show?titleText(th,ctx):'';
  if(ttx&&th.title.pos==='flow'&&(pi===0||th.title.every)){
    const t=el('div','mm-title-flow'); t.textContent=ttx;
    t.style.cssText='font-family:var(--f-title);font-size:'+th.title.size+'px;font-weight:'+th.title.weight+';color:'+(th.title.color||(page._rgnP&&page._rgnP.invert?regionInk:'inherit'))+';text-align:'+th.title.align+';margin-bottom:'+th.title.gap+'px;line-height:1.25;white-space:pre-wrap';
    cell.appendChild(t);
  }
  const fixed=P.h>0;
  const boxes=el('div','mm-boxes'+(fixed?' abs':''));
  const two=th.box2.on&&th.layout!=='chat'&&th.layout!=='memo';
  let parts=[blocks];
  if(two){
    let cut=-1;
    const bb=new Set(doc.boxBreaks||[]);
    blocks.forEach((b,i)=>{ if(cut<0&&bb.has(b.key)) cut=i; });
    if(cut<0&&blocks.length>1){
      const len=blocks.map(b=>(b.text||'').length+10), tot=len.reduce((a,b)=>a+b,0); let acc=0;
      for(let i=0;i<blocks.length;i++){ acc+=len[i]; if(acc>=tot*.56){ cut=i; break; } }
      if(cut>=blocks.length-1) cut=blocks.length-2;
    }
    parts=cut>=0?[blocks.slice(0,cut+1),blocks.slice(cut+1)]:[blocks,[]];
  }
  [th.box,two?th.box2:null].forEach(function(bx,bi){
    if(!bx) return;
    const box=el('div','mm-box'); box.setAttribute('data-box',bi+1);
    const bc=(bi===0&&regionInk)?regionInk:bx.color;
    if(th.text.stroke&&th.text.stroke.on){ box.style.webkitTextStroke=(2*(+th.text.stroke.w||3))+'px '+(th.text.stroke.c||'#000'); box.style.paintOrder='stroke fill'; }
    if(bc){ box.style.setProperty('--c-text',bc); box.style.color=bc; if(!th.dlg.color) box.style.setProperty('--dlg-c',bc); if(!th.nar.color) box.style.setProperty('--nar-c',bc); if(bi===0&&page._rgnP&&page._rgnP.invert) box.style.setProperty('--tht-c',bc); }
    const ovBox=th.ovl.on&&th.ovl.mode==='box';
    const pad=(bi===0&&canvasFill)?{t:0,r:0,b:0,l:0}:(bx.pad||{t:0,r:0,b:0,l:0}), ins=ovBox?+th.ovl.inset||0:0;
    box.style.padding=(pad.t+ins)+'px '+(pad.r+ins)+'px '+(pad.b+ins)+'px '+(pad.l+ins)+'px';
    if(ovBox){ const f=el('div','mm-fill'); ovlFill(f,th.ovl); f.style.borderRadius=(th.ovl.radius||0)+'px'; box.appendChild(f); }
    else if(bx.fill&&bx.fill.on&&!(bi===0&&canvasFill)){
      /* 글상자 바탕: 사진 전체 오버레이와 따로 고른다 */
      const F=bx.fill, fc=F.color==='auto'?((bi===0&&page._rgnP&&page._rgnP.dark)||'#ffffff'):F.color;
      const f=el('div','mm-fill'); f.style.background=withAlpha(fc,F.op==null?.88:F.op); f.style.borderRadius=(+F.radius||0)+'px';
      if(+F.bw) f.style.boxShadow='inset 0 0 0 '+F.bw+'px '+(F.bc||'#000');
      box.appendChild(f);
      /* 전체 오버레이를 글상자 바탕 위에도 (글자 밑) — 사진과 같은 만큼 물들어 계조가 유지된다 */
      if(ovlOverBox(th)){ const fo=el('div','mm-fill mm-fill-ovl'); ovlFill(fo,th.ovl); fo.style.borderRadius=(+F.radius||0)+'px'; box.appendChild(fo); }
    }
    const w=+bx.w||0;
    if(fixed&&bi===0&&th.box.auto==='region'&&!canvasFill){
      /* 자리는 그린 뒤 placeRegion() 이 잡는다 — 그전에는 가운데 */
      const inner=P.w-P.pad.l-P.pad.r, bw=+bx.w||Math.round(inner*.6);
      box.setAttribute('data-rgn','1');
      box.style.width=bw+'px'; box.style.left='50%'; box.style.top='50%'; box.style.transform='translate(-50%,-50%)';
    }else if(fixed){
      box.style.width=w?w+'px':'100%';
      const x=+bx.x||0, y=+bx.y||0; let tx='0px',ty='0px';
      if(bx.ah==='left') box.style.left=x+'px'; else if(bx.ah==='right') box.style.right=(-x)+'px'; else { box.style.left='50%'; tx='calc(-50% + '+x+'px)'; }
      if(bx.av==='top') box.style.top=y+'px'; else if(bx.av==='bottom') box.style.bottom=(-y)+'px'; else { box.style.top='50%'; ty='calc(-50% + '+y+'px)'; }
      box.style.transform='translate('+tx+','+ty+')';
      /* 꾹 눌러 옮길 수 있는 글상자 — 손으로 옮긴 자리(doc.rgnT[테마][장])는 그린 뒤 placeManual() 이 놓는다 */
      if(bi===0&&!canvasFill){ box.setAttribute('data-mv','1'); page._boxP={w:P.w,h:P.h,pad:P.pad}; page._boxMan=rgnOf(doc,th.id)[pi]||null; }
    }else{
      if(w) box.style.width=w+'px';
      box.style.maxWidth='100%';
      box.style.alignSelf=bx.ah==='left'?'flex-start':bx.ah==='right'?'flex-end':'center';
      if(!w) box.style.alignSelf='stretch';
      if(+bx.x) box.style.transform='translateX('+(+bx.x)+'px)';
      if(+bx.y) box.style.marginTop=(+bx.y)+'px';
      if(bi===1) box.style.marginTop=((+bx.y||0)+40)+'px';
      /* 높이가 글에 맞춰지는 장(웹소설 등 자동 높이)도 꾹(두 번) 눌러 폭 · 가로 자리를 — 세로는 글 흐름 그대로.
         손으로 정한 것은 doc.rgnT[테마][장] 의 x · w (높이가 정해진 장과 같은 자리) */
      if(bi===0&&!canvasFill&&th.layout!=='chat'&&th.layout!=='memo'){ box.setAttribute('data-mv','1'); box.setAttribute('data-flow','1'); page._boxP={w:P.w,h:0,pad:P.pad,flow:true}; page._boxMan=rgnOf(doc,th.id)[pi]||null; }
    }
    /* 줄마다 나누기(기본): 빈 줄이 있든 없든 줄 하나가 한 문단 — 문단 사이를 고르게 */
    const flow=el('div','mm-flow'+((ctx.doc.parse||{}).lines!=='blank'?' ln':''));
    flow.style.textAlign=th.text.align;
    if(th.text.cols>1&&(th.layout==='prose'||th.layout==='log')){ flow.classList.add('cols'); flow.style.columnCount=th.text.cols; flow.style.columnGap=th.text.colGap+'px'; }
    if(th.text.align==='justify') flow.style.wordBreak='normal';
    /* 바탕 없이 사진에 바로 얹을 때: 그 면 색으로 아주 옅은 번짐 — 잔점 위에서도 읽히게 */
    if(bi===0&&regionHalo) flow.style.textShadow='0 0 .18em '+withAlpha(regionHalo,.9)+',0 0 .5em '+withAlpha(regionHalo,.7);   /* 양쪽 맞춤은 글자 단위로 끊어야 띄어쓰기가 벌어지지 않는다 */
    ctx.pi=pi; ctx.last=total-1;
    (LAYOUT[th.layout]||LAYOUT.prose)(parts[bi]||[],ctx,flow);
    /* 글상자 배경 가장자리까지의 거리 (배경이 없으면 null) */
    let bleed=null;
    if(ovBox) bleed={l:pad.l+ins,r:pad.r+ins};
    else if(bx.fill&&bx.fill.on&&!(bi===0&&canvasFill)) bleed={l:pad.l,r:pad.r};
    else if(bi===0&&canvasFill){ const m=+FB.inset||0; bleed={l:Math.max(0,cp.l-m),r:Math.max(0,cp.r-m)}; }
    if(th.layout!=='chat'&&th.layout!=='memo') inlInto(flow,ctx,bi===0,bi===(two?1:0),bleed);
    /* 여러 단(2단 펼침 등): 미리보기에서 고른 자리(doc.colBr = 그 문단부터 다음 단)에서 넘긴다 — 장마다 단 수 - 1 곳까지, 나머지는 고르게 */
    if(flow.classList.contains('cols')&&Array.isArray(ctx.doc.colBr)&&ctx.doc.colBr.length){
      const want=new Set(ctx.doc.colBr), seen=new Set(), max=(+th.text.cols||2)-1; let n=0, first=true;
      Array.prototype.forEach.call(flow.children,function(ch){
        const k=ch.getAttribute('data-k'); if(!k) return;
        if(seen.has(k)) return; seen.add(k);
        if(!first&&want.has(k)&&n<max){
          /* 그 문단 앞에 붙은 글 사이 사진이 있으면 사진부터 다음 단으로 */
          let t=ch; while(t.previousElementSibling&&t.previousElementSibling.hasAttribute('data-inl')) t=t.previousElementSibling;
          t.style.breakBefore='column'; t.style.marginTop='0'; ch.setAttribute('data-colbr','1'); n++;   /* 끊은 단 첫 줄 위에 문단 간격이 남지 않게 */
        }
        first=false;
      });
    }
    box.appendChild(flow);
    boxes.appendChild(box);
  });
  /* PC통신: 창 테두리 · 윗줄 · 명령줄 */
  const T=th.term||{};
  if(T.frame){
    boxes.classList.add('mm-term-win');
    const ttx=T.title?tokenText(T.title,ctx):docTitle(ctx.doc);
    if(ttx){ const tt=el('span','mm-term-tt'); tt.textContent=ttx; boxes.appendChild(tt); }
  }
  if(T.on){
    const h=el('div','mm-term-h'); h.innerHTML='<span>'+esc(tokenText(T.head,ctx))+'</span><b>'+(T.frame?'':esc(T.title?tokenText(T.title,ctx):docTitle(ctx.doc)))+'</b><span>'+esc(tokenText(T.right,ctx))+'</span>';
    cell.insertBefore(h,cell.firstChild);
  }
  cell.appendChild(boxes);
  if(T.on&&(T.status||T.prompt)){
    const f=el('div','mm-term-f');
    if(T.status){ const c=el('div','cmd'); c.textContent=T.status; f.appendChild(c); }
    if(T.prompt){ const pr=el('div','pr'); pr.textContent=T.prompt; pr.appendChild(el('i')); f.appendChild(pr); }
    cell.appendChild(f);
  }
  page.appendChild(cell);

  /* 장식 */
  const deco=el('div','mm-deco');
  if(T.win){
    const w=el('div','mm-win');
    w.innerHTML='<div class="mm-win-in"></div><div class="mm-win-t"><i class="ic"></i><b>'+esc(T.app?tokenText(T.app,ctx):docTitle(ctx.doc))+'</b><span class="bt"><i class="mn"></i><i class="mx"></i><i class="cl"></i></span></div>';
    deco.appendChild(w);
  }
  if(th.frame.on){ const f=el('div','mm-frame'); const i=th.frame.inset; f.style.cssText='left:'+i+'px;top:'+i+'px;right:'+i+'px;bottom:'+i+'px;border:'+th.frame.w+'px solid '+th.frame.color+';border-radius:'+(th.frame.radius||0)+'px'; deco.appendChild(f); }
  /* 판화 2(겹치면 반전): 따로 놓은 제목 · 서명도 본문처럼 사진과 ‘차이’로 섞어 계조 두 색으로 */
  const invP=page._rgnP&&page._rgnP.invert, decoT=invP?el('div','mm-deco mm-deco-inv'):deco;
  if(invP){ decoT.style.mixBlendMode='difference'; decoT.style.color=regionInk; }
  if(ttx&&th.title.pos!=='flow'&&(pi===0||th.title.every)){
    const t=el('div','mm-title'); t.textContent=ttx; posAbs(t,th.title.pos,th.title.mx,th.title.my,th.title.cx,th.title.cy);
    t.style.fontSize=th.title.size+'px'; t.style.fontWeight=th.title.weight; t.style.color=th.title.color||'inherit'; decoT.appendChild(t);
  }
  const stx=th.sign.show?signText(th,ctx):'';
  if(stx){
    const s=el('div','mm-sign'); s.textContent=stx; posAbs(s,th.sign.pos,th.sign.mx,th.sign.my);
    s.style.fontSize=th.sign.size+'px'; s.style.color=th.sign.color||'inherit'; s.style.opacity=th.sign.op; decoT.appendChild(s);
  }
  if(deco.childNodes.length) page.appendChild(deco);
  if(decoT!==deco&&decoT.childNodes.length) page.appendChild(decoT);

  /* 스티커 */
  const stks=(doc.stickers||[]).filter(s=>(s.page|0)===pi||((s.page|0)>=total&&pi===total-1));
  if(stks.length){
    const front=el('div','mm-stk-layer'), back=el('div','mm-stk-layer back');
    stks.slice().sort((a,b)=>(a.z||0)-(b.z||0)).forEach(function(s){
      const L=s.layer==='back'?back:front;
      const r=Stk.get(s); if(!r) return;
      const ar=(r.h||1)/(r.w||1), w=+s.w||200, h=w*ar, k=w/(r.w||1);
      const box=el('div','mm-stk'); box.setAttribute('data-stk',s.id);
      box.style.cssText='left:'+(s.x-w/2)+'px;top:'+(s.y-h/2)+'px;width:'+w+'px;height:'+h+'px;transform:rotate('+(s.rot||0)+'deg)'+(s.flip?' scaleX(-1)':'')+';opacity:'+(s.op==null?1:s.op);
      const im=el('img'); im.src=r.url; im.alt='';
      im.style.cssText='left:'+(-r.pad[0]*k)+'px;top:'+(-r.pad[1]*k)+'px;width:'+(w+(r.pad[0]+r.pad[2])*k)+'px;height:'+(h+(r.pad[1]+r.pad[3])*k)+'px';
      box.appendChild(im); L.appendChild(box);
    });
    if(back.childNodes.length) page.appendChild(back);
    if(front.childNodes.length) page.appendChild(front);
  }
  applyMarks(page,ctx);
  return page;
}
/* 전체 오버레이가 글상자 바탕까지 덮는가 — 판화(두 색 계조)는 기본으로 덮어 두 색을 지킨다 */
function ovlOverBox(th){ return !!(th.ovl&&th.ovl.on&&th.ovl.mode==='full'&&(th.ovl.overBox!=null?th.ovl.overBox:/thresh|duo/.test((th.bg.photo||{}).filter||''))); }
/* 글상자 안에 까는 오버레이: 그라데이션이면 장 전체 기준으로 맞춘다 (x,y = 장 안에서 그 상자 자리) */
function ovlAlign(n,P,x,y){ if(!n||!n.style.backgroundImage||n.style.backgroundImage==='none') return; n.style.backgroundSize=P.w+'px '+P.h+'px'; n.style.backgroundPosition=(-Math.round(x))+'px '+(-Math.round(y))+'px'; n.style.backgroundRepeat='no-repeat'; }
/* 오버레이 칠: 단색 / 투명 → 색 그라데이션(fade) / 자유 그라데이션(grad, 테마 편집) */
const OVL_DIR={down:180,up:0,right:90,left:270};
function ovlFill(n,o){
  if(o.fill==='grad'){ n.style.background=gradCss(o.grad); n.style.opacity=o.op; }
  else if(o.fill==='fade'){
    const c=o.color==='auto'?'#000000':o.color, a=OVL_DIR[o.gdir||'down'], f=clamp(+o.gfrom||0,0,95);
    /* 시작점까지는 투명, 거기서 끝까지 부드럽게 (가운데쯤 한 번 더 짚어 띠가 지지 않게) */
    n.style.background='linear-gradient('+(a==null?180:a)+'deg,'+withAlpha(c,0)+' '+f+'%,'+withAlpha(c,o.op*.45)+' '+round(f+(100-f)*.55,1)+'%,'+withAlpha(c,o.op)+' 100%)';
  }
  else n.style.background=withAlpha(o.color,o.op);
}
/* 자리: t · m · b(위 · 가운데 · 아래) × l · c · r(왼 · 가운데 · 오른). mx · my 는 가장자리에서, cx · cy 는 가운데에서 어긋남 */
function posAbs(n,pos,mx,my,cx,cy){
  const s=n.style; mx=+mx||0; my=+my||0; cx=+cx||0; cy=+cy||0; let tx='',ty='';
  if(pos[0]==='t') s.top=my+'px'; else if(pos[0]==='m'){ s.top='calc(50% + '+cy+'px)'; ty='-50%'; } else s.bottom=my+'px';
  if(pos[1]==='l') s.left=mx+'px'; else if(pos[1]==='r') s.right=mx+'px'; else { s.left='calc(50% + '+cx+'px)'; tx='-50%'; }
  if(tx||ty) s.transform='translate('+(tx||'0')+','+(ty||'0')+')';
  if(pos[1]==='r') s.textAlign='right'; else if(pos[1]==='c') s.textAlign='center';
}
function setVars(page,th){
  const t=th.text, sp=th.sp, v={};
  v['--f-body']=Fonts.stack(t.font);
  v['--f-name']=Fonts.stack(sp.nameFont||t.font);
  v['--f-title']=Fonts.stack(th.title.font||t.font);
  v['--f-sign']=Fonts.stack(th.sign.font||t.font);
  v['--f-ui']=Fonts.stack('pretendard');
  v['--fs']=t.size+'px'; v['--lh']=t.lh; v['--ls']=(t.ls||0)+'em'; v['--fw']=t.weight||400;
  v['--c-text']=t.color;
  v['--pgap']=t.pgap+'em'; v['--gap-blank']=t.blank+'em'; v['--indent']=indentEm(th)+'em';
  /* 지문끼리 · 사진과 글 사이 여백: 행간을 늘리면 같은 비율로 늘고(테마 기본 행간 기준), 줄 사이(행간)보다 좁아지지 않는다 */
  const B0=(Themes.base(th.id)||{}).text||{}, lh0=+B0.lh||+T0.text.lh||+t.lh||1.8, lhN=+t.lh||lh0, f=lhN/lh0, lead=Math.max(0,lhN-1);
  const sc=g=>(+Math.max((+g||0)*f,lead).toFixed(4))+'em', pg=+t.pgap||0, pb=pg+(+t.blank||0);
  v['--pg']=sc(pg); v['--pg-blank']=sc(pb);
  /* 사진 ↔ 글: 눈에 보이는 사이가 지문끼리 사이보다 넉넉하게 (1.3배).
     지문끼리는 위 · 아래 줄의 반 행간이 둘 다 더해져 보이고, 사진 쪽은 글 한쪽 반 행간만 더해지므로 그만큼 빼고 계산 */
  const IG=1.3, igOf=(para,ld)=>+Math.max(ld,IG*(para+ld)-ld/2).toFixed(4);
  v['--igap']=t.igap!=null?sc(t.igap):igOf(Math.max((th.layout==='ooc'||th.layout==='log'?pg:pb)*f,lead),lead)+'em';   /* 잡담 · 로그 꼴은 문단 사이가 pgap 만 */
  /* 메모 꼴: 문단 사이는 pgap · 빈 줄 뒤 pgap×2 (행간 그대로) */
  v['--igap-m']=igOf(2*pg,lead)+'em';
  [['dlg',th.dlg],['nar',th.nar],['tht',th.tht]].forEach(function(p){
    /* 속마음 색을 따로 안 정했으면 회색 — 밝은 글자(어두운 바탕)면 밝은 회색 */
    v['--'+p[0]+'-c']=p[1].color||(p[0]==='tht'?thtGrey(th.nar.color||t.color):t.color);
    v['--'+p[0]+'-w']=+p[1].w&&fontVarRange(t.font)?+p[1].w:p[1].bold?700:'inherit';   /* 가변 글꼴이면 굵기 슬라이더(w), 아니면 굵게 켜기 */ v['--'+p[0]+'-i']=p[1].italic?'italic':'normal'; v['--'+p[0]+'-o']=p[1].op==null?1:p[1].op;
  });
  v['--av']=sp.size+'px'; v['--av-r']=sp.shape==='circle'?'50%':sp.shape==='round'?'28%':'6px'; v['--av-gap']=Math.max(4,Math.round((+sp.gap||0)*f*10)/10)+'px';   /* 프사 ↔ 이름 · 대사: 행간을 따라 같은 비율로 (테마 기본 행간 기준) */
  v['--nm-fs']=sp.nameSize+'px'; v['--nm-w']=sp.nameW||700; v['--nm-gap']=(sp.nameGap||0)+'px'; v['--nm-c']=sp.nameColor==='char'?t.color:sp.nameColor;
  v['--cgap']='calc(var(--pgap) * .45)';
  v['--bub-bg']=th.dlg.bubBg; v['--bub-c']=th.dlg.bubC||'inherit'; v['--bub-r']=th.dlg.bubR+'px'; v['--bub-bw']=(th.dlg.bubBw||0)+'px'; v['--bub-bc']=th.dlg.bubBc;
  v['--bub-px']=th.dlg.bubPx+'em'; v['--bub-py']=th.dlg.bubPy+'em';
  v['--nar-indent']=(th.nar.indent||0)+'px';
  v['--mask-c']=th.mask.color; v['--hr-c']=th.hr.color||withAlpha(t.color,.25); v['--hr-len']=th.hr.len+'%';
  const C=th.chat;
  /* 바탕에 안 읽히는 글자색이면 바탕에 맞춰 자동으로 (진한 글자 / 흰 글자, 흐린 글자는 그 사이) */
  const rd=(fg,bg,min)=>{ try{ return contrast(fg,bg)>=min?fg:inkOn(bg); }catch(e){ return fg; } };
  const rdSoft=(fg,bg,min)=>{ try{ return contrast(fg,bg)>=min?fg:mix(inkOn(bg),bg,.38); }catch(e){ return fg; } };
  if(th.layout==='chat'){
    /* 채팅 화면에 실제로 깔리는 것은 페이지 바탕이다 — 바탕만 바꾸면 채팅 색 조합의 bg 는 예전 색 그대로라, 이름 · 시각이 바탕에 묻혔다
       (남색 바탕에 남색 이름). 단색 바탕이면 그 색에 맞춰 읽히는지 본다 */
    const B=th.bg&&th.bg.type==='solid'&&th.bg.color?th.bg.color:C.bg;
    /* 말풍선 글자: 고른 색 그대로 (빨강 · 회색처럼 바탕과 대비가 낮아도) — 바탕과 거의 같아 안 보일 때만 자동으로 */
    v['--bar-bg']=C.barBg; v['--bar-c']=rd(C.barC,C.barBg,4.5); v['--me-bg']=C.meBg; v['--me-c']=rd(C.meC,C.meBg,1.4); v['--you-bg']=C.youBg; v['--you-c']=rd(C.youC,C.youBg,1.4);
    v['--name-c']=C.name2||rdSoft(C.nameC,B,3); v['--time-c']=rdSoft(C.timeC,B,2.2); v['--date-bg']=C.dateBg; v['--date-c']=rd(C.dateC,C.dateBg,3); v['--input-bg']=C.inputBg;
    v['--chat-r']=C.r+'em'; v['--chat-av-r']=sp.shape==='circle'?'50%':sp.shape==='square'?'6px':(C.avR||'38%');
    const darkChat=lum(B)<.35;
    v['--sys-bg']=darkChat?'rgba(255,255,255,.09)':'rgba(255,255,255,.66)'; v['--sys-c']=C.sysC||(darkChat?'#e5e5ea':mix(C.barC,'#000000',.15));
  }
  if(th.layout==='memo'){
    const M=th.memo;
    const mb=pageBgColor(th);
    v['--bar-bg']=M.barBg; v['--m-acc']=rdSoft(M.acc,mb,2.2); v['--m-sub']=rdSoft(M.sub,mb,2.4); v['--m-title']=rd(M.title,mb,6); v['--m-body']=rd(M.body,mb,4.5); v['--m-tag-bg']=M.tagBg; v['--m-tag-c']=rd(M.tagC,M.tagBg,4);
    /* 알파: 윗줄 선 .1 · 홈 막대 .24 · 체크 원 .6 */
    const bgM=pageBgColor(th), barDark=lum(M.barBg)<.4, pgDark=lum(bgM)<.4;
    v['--m-bar']=M.title; v['--m-line']=barDark?'rgba(255,255,255,.1)':'rgba(0,0,0,.1)';
    v['--m-stat']=pgDark?'#FFFFFF':'#0B0D10'; v['--m-home']=pgDark?'rgba(255,255,255,.24)':'rgba(0,0,0,.24)'; v['--m-cb']=withAlpha(M.sub,.6);
  }
  v['--page-bg']=pageBgColor(th);
  if(th.layout==='ooc'){
    /* 지문 상자: 말풍선 색과 같은 색조(色相)로 — 바탕은 훨씬 옅게, 왼쪽 줄은 같은 색조로 조금 진하게 */
    const bb=String(th.dlg.bubBg||'#f2f3f5').slice(0,7), pg=pageBgColor(th), dkp=lum(pg)<.4, H=hslOf(bb);
    if(dkp){ v['--note-bg']=mix(bb,pg,.78); v['--note-bd']=hslHex(H.h,H.s,Math.min(.82,H.l+.16)); }
    else{ v['--note-bg']=mix(hslHex(H.h,Math.min(1,H.s*1.1),1-(1-H.l)*.32),pg,.15); v['--note-bd']=hslHex(H.h,Math.max(H.s,.1),Math.max(.62,H.l-.13)); }
    /* 지문 상자: 바탕 · 왼쪽 줄을 따로 끄거나 색을 고른다 (둘 다 끄면 그냥 글) */
    const N=th.nar, box=N.box!==false, bar=N.bar!==false;
    if(box&&N.boxBg) v['--note-bg']=N.boxBg;
    if(!box) v['--note-bg']='transparent';
    if(bar&&N.barC) v['--note-bd']=N.barC;
    v['--note-bw']=bar?'.22em':'0';
    v['--note-pad']=box?'.6em .95em':bar?'.12em 0 .12em .85em':'0';
  }
  const T=th.term||{}; v['--term-bar']=T.barBg||'#c4c4cc'; v['--term-barc']=T.barC||'#0b0ba8'; v['--term-frame']=T.frameC||'#e6e6f2';
  /* 장평: 글 덩어리를 가로로만 늘이고 줄인다 (폭은 그만큼 넓혀 줄바꿈을 맞춘다). 프사 · 사진은 되돌려 둥글게 */
  const sx=clamp(+t.sx||100,50,150)/100;
  if(sx!==1){ v['--sx']=sx; page.classList.add('sx'); }
  Object.keys(v).forEach(k=>page.style.setProperty(k,String(v[k])));
}

/* ---------- 삭제 · 가리기 · 형광펜 ---------- */
/* 표시 자리를 셀 글자: <style> 과 따옴표(.mm-q)는 빼고 */
const MARK_TXT={acceptNode:function(x){ const p=x.parentNode; return p&&(p.nodeName==='STYLE'||(p.classList&&p.classList.contains('mm-q')))?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT; }};
function wrapRange(root,s,e,make){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,MARK_TXT);
  let pos=0,n; const T=[];
  while((n=w.nextNode())){
    const L=n.nodeValue.length, a=Math.max(s,pos), b=Math.min(e,pos+L);
    if(a<b) T.push([n,a-pos,b-pos]);
    pos+=L; if(pos>=e) break;
  }
  T.forEach(function(t){
    let x=t[0]; if(t[1]>0) x=x.splitText(t[1]);
    if(t[2]-t[1]<x.nodeValue.length) x.splitText(t[2]-t[1]);
    const sp=make(); x.parentNode.insertBefore(sp,x); sp.appendChild(x);
  });
}
function textLen(root){
  let n=0; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,MARK_TXT);
  while(w.nextNode()) n+=w.currentNode.nodeValue.length; return n;
}
function applyMarks(page,ctx){
  const marks=ctx.doc.marks||[]; if(!marks.length) return;
  const by={}; marks.forEach(m=>{ (by[m.b]=by[m.b]||[]).push(m); });
  const order={hl:0,mask:1,del:2,fx:3};
  $$('[data-b]',page).forEach(function(n){
    const ms=by[n.getAttribute('data-b')]; if(!ms) return;
    ms.slice().sort((a,b)=>order[a.t]-order[b.t]).forEach(function(m){
      wrapRange(n,m.s,m.e,function(){
        const sp=el('span');
        sp.setAttribute('data-m',m.id);
        if(m.t==='hl'){ const own=m.c&&parseColor(m.c).a<1; sp.className='mm-hl'+(own?' own':''); sp.style.setProperty('--hlc',withAlpha(m.c||'#ffe25a',own?1:ctx.th.hl.op)); }
        else if(m.t==='mask') sp.className='mm-mask k-'+(m.k||ctx.th.mask.kind);
        else if(m.t==='fx'){   /* 글자 효과: 굵게 · 기울임 · 취소선 · 밑줄 · 글자색 (고른 곳만) */
          const f=m.fx||{}, dec=[f.s?'line-through':'',f.u?'underline':''].filter(Boolean).join(' ');
          sp.className='mm-fx';
          if(f.b) sp.style.fontWeight='700';
          if(f.i) sp.style.fontStyle='italic';
          if(dec){ sp.style.textDecorationLine=dec; sp.style.textDecorationThickness='.07em'; sp.style.textUnderlineOffset='.14em'; }
          if(f.c){ sp.style.color=f.c; sp.style.webkitTextFillColor=f.c; }
        }
        else sp.className='mm-del';
        return sp;
      });
    });
    if(!ctx.opt.markEdit) $$('.mm-del',n).forEach(d=>d.remove());
  });
  if(!ctx.opt.markEdit){
    $$('[data-b]',page).forEach(function(n){
      n.normalize();
      const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT); let t;
      while((t=w.nextNode())) t.nodeValue=t.nodeValue.replace(/ {2,}/g,' ').replace(/ ([.,!?…。、」』”’])/g,'$1');
    });
  }
}

/* ---------- 바깥 ---------- */
function makeCtx(doc,th,opt){
  const r=docBlocks(doc);
  return {doc:joinDoc(doc,r.alias),th:th,opt:opt||{},P:r.P,blocks:r.blocks,who:{}};
}
/* opt: {one (분리 무시), only (그 장만), markEdit, noMissing} */
/* 장 크기에 맞춰 글 키우기 · 자동 높이 여백
   - 높이가 정해진 장(1:1 · 4:5 …)에 글이 적어 캔버스에 비해 글자가 작아 보이면, 글자 크기를 따로 바꾸지 않은 한
     글 · 프사 · 이름 · 제목을 같은 배율로 키워 장의 70% 남짓을 채운다 (최대 1.5배). 캔버스를 줄인 것과 같게 보이지만 해상도는 그대로.
   - 높이가 글에 맞춰지는 장은 바깥 여백을 15% 넓힌다 (여백을 따로 바꾸지 않았을 때) */
const FIT_FILL=.7, FIT_MAX=1.5, FIT_TOP=.95, FIT_MIN=.6;
function fitZoom(th,z){
  if(!(Math.abs(z-1)>.001)) return th;
  const r=v=>Math.round(v*z*10)/10, t=th.text, sp=th.sp;
  return merge(th,{text:{size:r(+t.size||30)},sp:{size:r(+sp.size||0),nameSize:r(+sp.nameSize||0),gap:r(+sp.gap||0),nameGap:r(+sp.nameGap||0)},
    title:{size:r(+th.title.size||0),gap:r(+th.title.gap||0)},sign:{size:r(+th.sign.size||0)},_fitZ:z});
}
/* 장 폭을 테마 기본과 다르게 바꾸면, 따로 정하지 않은 글상자 폭(px)도 같은 비율로 — 넓힌 장에서 글 기둥이 홀쭉해지지 않게 */
function scaleBoxW(th,ov){
  const B=(typeof Themes!=='undefined'&&Themes.base&&Themes.base(th.id))||null, w0=B&&B.page?+B.page.w:0, W=+th.page.w||0;
  if(!(w0>0)||!(W>0)||Math.abs(W-w0)<2) return th;
  const o={};
  ['box','box2'].forEach(function(b){ if(th[b]&&+th[b].w>0&&!(ov[b]&&ov[b].w!=null)) o[b]={w:Math.round(th[b].w*W/w0)}; });
  return Object.keys(o).length?merge(th,o):th;
}
function fitTheme(doc,th,opt){
  const ov=(typeof Themes!=='undefined'&&Themes.ov&&Themes.ov[doc.theme])||{};
  th=scaleBoxW(th,ov);
  const P=th.page;
  /* 자동 높이: 여백 15% 넓게 */
  if(!(P.h>0)){
    if(!(ov.page&&ov.page.pad)&&th.layout!=='chat'&&th.layout!=='memo'){
      const p=P.pad||{t:0,r:0,b:0,l:0}, k=1.15;
      th=merge(th,{page:{pad:{t:Math.round(p.t*k),r:Math.round(p.r*k),b:Math.round(p.b*k),l:Math.round(p.l*k)}}});
    }
    return th;
  }
  if(P.fit===false||th.layout==='chat'||th.layout==='memo'||(ov.text&&ov.text.size!=null)||opt.noFit) return th;
  if(typeof document==='undefined'||!document.body) return th;
  /* 재기: 장마다 글상자가 쓸 수 있는 높이에서 얼마나 차는지 — 판화처럼 자리를 찾아 놓는 글상자 · 손으로 옮긴 글상자는 놓은 뒤의 폭으로.
     모든 장을 재서 가장 꽉 찬 장에 맞춘다 (미리보기 장과 내보내기가 같은 배율이 되게) */
  const measure=function(T){
    const ctx=makeCtx(doc,T,opt), groups=pageGroups(ctx.blocks,doc,opt.one);
    const host=exportHost(); let worst=0;
    try{
      groups.forEach(function(g,i){
        const pg=buildPage(g,ctx,opt.one?0:i,groups.length); host.appendChild(pg);
        try{ placeRegion(pg,true); }catch(e){}
        const bx=pg.querySelector('.mm-boxes'), avail=bx?bx.clientHeight:0;
        let need=0; $$('.mm-box',pg).forEach(n=>{ need=Math.max(need,n.offsetHeight); });
        if(avail>40&&need>0) worst=Math.max(worst,need/avail);
        pg.remove();
      });
    }finally{ if(host.parentNode) host.parentNode.removeChild(host); }
    return worst;
  };
  /* 글이 적으면 키우고(장의 70% 남짓, 최대 1.5배), 장을 넘치면 줄인다(최소 0.6배 — 그래도 넘치면 넘침 안내) */
  const f1=measure(th);
  if(!(f1>0)||(f1>=FIT_FILL&&f1<=FIT_TOP)) return th;
  const aim=f=>f>FIT_TOP?.9:FIT_FILL;
  let z=clamp(Math.sqrt(aim(f1)/f1),FIT_MIN,FIT_MAX), T=fitZoom(th,z);
  /* 다시 재서 맞춘다 (프사 줄 · 이름 줄 · 글상자 안쪽 여백처럼 글과 같이 늘지 않는 것이 있어 한 번에 안 맞는다) */
  for(let i=0;i<3;i++){
    const f=measure(T); if(!(f>0)) break;
    if(f>FIT_TOP){ if(z<=FIT_MIN) break; z=Math.max(FIT_MIN,z*Math.sqrt(.88/f)); T=fitZoom(th,z); continue; }
    if(f1>FIT_TOP||f>=FIT_FILL-.06||z>=FIT_MAX) break;
    z=Math.min(FIT_MAX,z*Math.sqrt(FIT_FILL/f)); T=fitZoom(th,z);
  }
  return T;
}
function renderDoc(doc,th,opt){
  opt=opt||{};
  const th0=th;
  th=autoTone(doc,th);
  th=fitTheme(doc,th,opt);
  const ctx=makeCtx(doc,th,opt);
  const groups=pageGroups(ctx.blocks,ctx.doc,opt.one);
  const pages=[];
  groups.forEach(function(g,i){
    if(opt.only!=null&&opt.only!==i) return;
    const pi=opt.one?0:i;
    /* 이 장에만 따로 넣은 배경 사진이 있으면: 글상자 · 글자 · 오버레이 자동 색도 그 사진에서 */
    let c2=ctx;
    if(th0.bg&&th0.bg.type==='photo'&&pagePhoto(doc,pi,photoAdjKey(th0.id,'bg'))){
      const Tp=autoTone(doc,th0,pi);
      c2=Object.assign({},ctx,{th:merge(ctx.th,{box:{fill:{color:Tp.box.fill.color}},text:{color:Tp.text.color},dlg:{color:Tp.dlg.color},nar:{color:Tp.nar.color},ovl:{color:Tp.ovl.color}})});
    }
    const pg=buildPage(g,c2,pi,groups.length); pg._hlBg=hlBgOf(c2.th); pg._hlInk=!(c2.th.hl&&c2.th.hl.ink===false); pages.push(pg);
  });
  return {pages:pages,count:groups.length,ctx:ctx,groups:groups};
}
function docSpeakers(doc,th){
  const ctx=makeCtx(doc,th,{}), seen=[], out=[];
  ctx.blocks.forEach(function(b){
    if(!b.who) return;
    if(th.layout!=='chat'&&th.layout!=='log'&&b.kind==='n') return;
    const i=whoInfo(b.who,ctx); if(seen.indexOf(i.name)>=0) return;
    seen.push(i.name); out.push(i);
  });
  return out;
}

/* 형광펜 글자 반전: 어두운 글자에 짙은 형광펜, 밝은 글자에 밝은 형광펜이면 글자를 바탕색으로 (글이 안 보이지 않게).
   바탕색 = 칠한 글을 감싼 상자(말풍선 등)의 색 → 글상자 · 바탕 · 오버레이 색 → 없으면 글자와 반대 */
function hlBgOf(th){
  const ok=c=>typeof c==='string'&&/^#|^rgb/i.test(c);
  const F=(th.box||{}).fill||{};
  if(F.on&&ok(F.color)) return F.color;
  if(th.bg&&th.bg.type!=='photo'&&ok(th.bg.color)) return th.bg.color;
  if(th.ovl&&th.ovl.on&&ok(th.ovl.color)) return th.ovl.color;
  return null;
}
function hlInk(page){
  const hs=page.querySelectorAll('.mm-hl'); if(!hs.length||!page.isConnected) return;
  Array.prototype.forEach.call(hs,function(sp){
    sp.classList.remove('ink'); sp.style.removeProperty('--hl-ink');
    if(page._hlInk===false) return;   /* 글자 → 형광펜 글자 반전 끔 */
    const cs=getComputedStyle(sp);
    if(cs.mixBlendMode&&cs.mixBlendMode!=='normal') return;
    const tc=parseColor(cs.color), hl=parseColor(cs.getPropertyValue('--hlc').trim()||cs.backgroundColor);
    let bg=null;
    for(let n=sp.parentElement;n&&n!==page;n=n.parentElement){ const b=parseColor(getComputedStyle(n).backgroundColor); if(b.a>.6){ bg=toHex(b); break; } }
    if(!bg) bg=page._hlBg||(lum(toHex(tc))>.4?'#111111':'#ffffff');
    const eff=mix(bg,toHex(hl),hl.a), t=toHex(tc), ct=contrast(t,eff), tl=lum(t), hlum=lum(toHex(hl));
    /* 형광펜 색 자체로 본다(반투명이라 섞이면 덜 어두워 보여도): 어두운 글자 + 어두운 형광펜, 밝은 글자 + 밝은 형광펜 → 반전.
       반전 색은 바탕색이 더 잘 보이면 바탕색, 아니면(사진 배경 등) 글자와 반대인 검정 · 흰색 */
    const same=(tl<.3&&hlum<.3)||(tl>.5&&hlum>.5);
    if(!same&&ct>=2.4) return;
    /* 같은 쪽(둘 다 어둡거나 밝음)이면 반전 색이 읽힐 만하면(대비 3 이상) 반전 — 한 장 안에서 지문 · 대사가 똑같이 바뀌게 */
    const okc=x=>{ const c=contrast(x,eff); return c>ct+.15||(same&&c>=3); };
    let ink=null;
    if(okc(bg)) ink=bg;
    else { const o=tl>.4?'#111111':'#ffffff'; if(okc(o)) ink=o; }
    if(ink){ sp.style.setProperty('--hl-ink',ink); sp.classList.add('ink'); }
  });
}

function thtGrey(c){ let l=0; try{ l=lum(toHex(parseColor(c||'#222'))); }catch(e){} return l>.45?'#b0b0b7':'#8b8b92'; }

/* ============================================================
   EXPORT — 페이지 DOM → SVG foreignObject → canvas → PNG
   스타일은 계산값을 원소마다 옮기지 않고 렌더 CSS 한 장을 그대로 심는다(빠르다).
   글꼴은 그 장에 쓰인 글자가 든 조각만 data: 로 심는다.
   ============================================================ */
const RENDER_CSS=".mm-page{position:relative;overflow:hidden;box-sizing:border-box;display:grid;\n  font-family:var(--f-body);font-size:var(--fs);line-height:var(--lh);letter-spacing:var(--ls);\n  font-weight:var(--fw);color:var(--c-text);text-align:left;\n  word-break:keep-all;overflow-wrap:anywhere;-webkit-font-smoothing:antialiased;\n  text-rendering:optimizeLegibility;-webkit-text-size-adjust:100%;text-size-adjust:100%;\n  background:var(--page-bg,#fff)}\n.mm-page *{box-sizing:border-box;margin:0;padding:0}\n.mm-page img{display:block;max-width:none}\n.mm-ly{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none}\n.mm-bgimg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}\n.mm-panel{position:relative;overflow:hidden;min-width:0;min-height:0;z-index:2}\n.mm-panel>img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}\n.mm-panel .mm-fade{position:absolute;left:0;top:0;right:0;bottom:0}\n.mm-ph{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;\n  background:repeating-linear-gradient(135deg,rgba(127,127,127,.16) 0 14px,rgba(127,127,127,.08) 14px 28px)}\n.mm-ph span{font:600 22px/1.4 var(--f-ui,sans-serif);color:rgba(90,90,90,.75);letter-spacing:0;padding:10px 18px;\n  background:rgba(255,255,255,.7);border-radius:99px}\n.mm-cell{position:relative;z-index:4;min-width:0;min-height:0;display:flex;flex-direction:column}\n.mm-boxes{position:relative;flex:1 1 auto;display:flex;flex-direction:column;min-height:0}\n.mm-boxes.abs{display:block}\n.mm-box{position:relative;min-width:0}\n.mm-boxes.abs>.mm-box{position:absolute}\n.mm-box>.mm-fill{position:absolute;left:0;top:0;right:0;bottom:0;z-index:0}\n.mm-flow{position:relative;z-index:1}\n.mm-flow.cols{column-fill:balance}\n.mm-flow.cols>*{break-inside:avoid-column}\n.mm-p{white-space:pre-wrap;min-height:1em}\n.mm-gap{height:var(--gap-blank)}\n.mm-d{color:var(--dlg-c);font-weight:var(--dlg-w);font-style:var(--dlg-i);opacity:var(--dlg-o)}\n.mm-n{color:var(--nar-c);font-weight:var(--nar-w);font-style:var(--nar-i);opacity:var(--nar-o)}\n.mm-t{color:var(--tht-c);font-weight:var(--tht-w);font-style:var(--tht-i);opacity:var(--tht-o)}\n.mm-hd{font-family:var(--f-title);font-weight:700;font-size:1.3em;line-height:1.4}\n.mm-hr{border:0;border-top:var(--hr-w,2px) solid var(--hr-c,rgba(0,0,0,.18));margin:.6em auto;width:var(--hr-len,30%)}\n.mm-hr.dots{border:0;text-align:center;width:auto;letter-spacing:.6em;opacity:.55}\n.mm-sys{text-align:center;opacity:.7;font-size:.86em}\n.mm-html{white-space:normal;line-height:1.5}\n.mm-html details>summary{cursor:default}\n.mm-inl-name{font-family:var(--f-name);font-weight:var(--nm-w);color:var(--nm-c);margin-right:.3em;font-style:normal}\n.mm-page b,.mm-page strong{font-weight:700}\n.mm-page i,.mm-page em{font-style:italic}\n.mm-gloss{display:block;font-size:.86em;opacity:.62;margin-top:.28em;font-style:normal;font-weight:inherit;letter-spacing:-.01em}\n.mm-u{text-decoration:underline;text-underline-offset:.18em}\n.mm-s{text-decoration:line-through}\n.mm-wv{text-decoration:underline wavy;text-decoration-thickness:.06em;text-underline-offset:.22em}\n.mm-mdhl{background:var(--mdhl,rgba(255,226,90,.55));border-radius:.12em;padding:0 .06em}\n.mm-small{font-size:.82em}.mm-big{font-size:1.2em}\n.mm-hl{background:var(--hlc);border-radius:.14em;-webkit-box-decoration-break:clone;box-decoration-break:clone}\n.mm-mask{-webkit-box-decoration-break:clone;box-decoration-break:clone}\n.mm-mask.k-blur{color:transparent!important;text-shadow:0 0 .32em var(--mask-c,#555)}\n.mm-mask.k-blur *{color:transparent!important;text-shadow:0 0 .32em var(--mask-c,#555)}\n.mm-mask.k-bar{color:transparent!important;background:var(--mask-c,#222);border-radius:.12em;text-shadow:none}\n.mm-mask.k-bar *{color:transparent!important;text-shadow:none}\n.mm-mask.k-tint{color:transparent!important;background:var(--mask-tint,rgba(128,128,128,.14));border-radius:.12em}\n.mm-mask.k-tint *{color:transparent!important}\n.mm-del{text-decoration:line-through;text-decoration-color:#e5484d;text-decoration-thickness:.08em;\n  color:#e5484d!important;opacity:.6}\n.L-prose .mm-blk+.mm-blk{margin-top:var(--pg)}\n.L-prose .mm-blk.after-gap{margin-top:var(--pg-blank)}\n.L-prose .mm-p{text-indent:var(--indent)}\n.mm-hd .mm-p,.mm-hd{text-indent:0}\n.mm-row{display:flex;gap:var(--av-gap);align-items:flex-start}\n.L-novel .mm-blk+.mm-blk{margin-top:var(--pg)}\n.L-novel .mm-blk.after-gap{margin-top:var(--pg-blank)}\n.L-prose .mm-flow.ln>.mm-blk+.mm-blk:not(.cont),.L-novel .mm-flow.ln>.mm-blk+.mm-blk:not(.cont){margin-top:var(--pg-blank)}\n.L-novel .mm-blk.cont{margin-top:var(--cgap)}\n.mm-row.right{flex-direction:row-reverse}\n.mm-row.right .mm-rc{display:flex;flex-direction:column;align-items:flex-end}\n.mm-row.right .mm-nm{text-align:right}\n.mm-av{flex:0 0 auto;width:var(--av);height:var(--av);border-radius:var(--av-r);object-fit:cover;\n  overflow:hidden;background:var(--av-bg,#d9d9de)}\nimg.mm-av{background:none}\n.mm-av.ph{display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;\n  font-size:calc(var(--av) * .36);line-height:1;font-family:var(--f-name)}\n.mm-av.hide{visibility:hidden;height:1px}\n.mm-rc{flex:1 1 auto;min-width:0}\n.mm-row>.mm-av:not(.hide)+.mm-rc{min-height:var(--av);display:flex;flex-direction:column;justify-content:center}\n.mm-av{text-shadow:none}\n.mm-nm{font-family:var(--f-name);font-size:var(--nm-fs);font-weight:var(--nm-w);color:var(--nm-c);\n  line-height:1.25;margin-bottom:var(--nm-gap);letter-spacing:0}\n.mm-nm+.mm-p{margin-top:calc((1 - var(--lh)) * .5em + .2em)}\n.L-novel .mm-row.nar .mm-p{padding-left:var(--nar-indent)}\n.mm-bub{display:inline-block;max-width:100%;background:var(--bub-bg);color:var(--bub-c);border-radius:var(--bub-r);\n  padding:var(--bub-py) var(--bub-px);border:var(--bub-bw) solid var(--bub-bc)}\n.mm-bub .mm-p{text-indent:0}\n.L-ooc .mm-blk+.mm-blk{margin-top:var(--pg)}\n.L-ooc .mm-line{display:flex;gap:.6em;align-items:flex-start}\n.L-ooc .mm-line.right{flex-direction:row-reverse}\n.L-ooc .mm-line{gap:var(--av-gap)}\n.L-ooc .mm-line.right .mm-rc{display:flex;flex-direction:column;align-items:flex-end}\n.L-ooc .mm-line.right .mm-nm{text-align:right}\n.L-ooc .mm-ob{border:2px solid var(--who-line,var(--bub-bc));background:var(--who-wash,var(--bub-bg));\n  padding:.75em .95em;line-height:var(--lh);max-width:88%;display:inline-block;border-radius:var(--bub-r)}\n.L-ooc .mm-note{border-left:var(--note-bw,.22em) solid var(--note-bd,rgba(0,0,0,.18));background:var(--note-bg,rgba(0,0,0,.025));\n  padding:var(--note-pad,.6em .95em);color:var(--nar-c)}\n.L-ooc .mm-bub{max-width:100%}\n.L-ooc .mm-blk+.mm-blk.mm-line.cont{margin-top:var(--cgap)}\n.L-log .mm-blk+.mm-blk{margin-top:var(--pg)}\n.L-log .mm-turn{margin-top:calc(var(--pgap) * 2 + 1.1em)}\n.L-log .mm-blk:first-child.mm-turn{margin-top:0}\n.mm-spk{display:flex;align-items:center;gap:.5em;margin-bottom:.5em}\n.mm-spk+.mm-p{margin-top:calc((1 - var(--lh)) * .5em + .1em)}   \n.mm-spk i{width:.26em;height:.26em;background:var(--who-c);flex:0 0 auto}\n.mm-spk b{font-family:var(--f-name);font-size:var(--nm-fs);font-weight:700;color:var(--who-c);letter-spacing:.01em}\n.mm-spk s{flex:1 1 auto;height:1.5px;text-decoration:none;opacity:.55;\n  background:linear-gradient(90deg,var(--who-c) 0%,var(--who-fade) 100%)}\n.mm-spk .mm-av{--av:1.5em}\n.L-chat{font-family:var(--f-body)}\n.L-chat .mm-cb .mm-d,.L-chat .mm-cb .mm-n,.L-chat .mm-cb .mm-t,.L-chat .mm-csys .mm-d,.L-chat .mm-csys .mm-n,.L-chat .mm-csys .mm-t{color:inherit}\n.L-memo .mm-mbody .mm-d,.L-memo .mm-mbody .mm-n{color:inherit}\n.mm-phone{display:flex;flex-direction:column;min-height:100%}\n.mm-status{display:flex;justify-content:space-between;align-items:center;height:2.6em;padding:0 1.2em 0 1.5em;\n  font-size:.78em;font-weight:650;color:var(--bar-c);background:var(--bar-bg)}\n.mm-status .ic{display:flex;gap:.35em;align-items:center}\n.mm-status .ic i{display:block;width:1.1em;height:.62em;border-radius:.15em;border:.12em solid currentColor}\n.mm-status .ic u{display:block;width:.9em;height:.62em;text-decoration:none;\n  background:linear-gradient(90deg,currentColor 0 18%,transparent 18% 27%,currentColor 27% 45%,transparent 45% 54%,currentColor 54% 72%,transparent 72% 81%,currentColor 81%);\n  clip-path:polygon(0 100%,100% 0,100% 100%)}\n.mm-top{display:flex;align-items:center;gap:.6em;padding:.5em 1em .6em;background:var(--bar-bg);color:var(--bar-c);min-height:2.9em}\n.mm-top .bk{font-size:1.25em;line-height:1;opacity:.85}\n.mm-top b{font-size:1.04em;font-weight:700;flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.mm-top em{font-style:normal;opacity:.45;font-weight:600;margin-left:.2em;font-size:.9em}\n.mm-top .ham{display:flex;flex-direction:column;gap:.2em}\n.mm-top .ham i{display:block;width:1.05em;height:.12em;background:currentColor;border-radius:.1em}\n.mm-msgs{flex:1 1 auto;padding:1.1em 1em 1.6em;display:flex;flex-direction:column}\n.mm-date{align-self:center;margin:.3em 0 1em;padding:.28em .85em;border-radius:99px;font-size:.72em;font-weight:650;\n  background:var(--date-bg);color:var(--date-c)}\n.mm-cr{display:flex;gap:.55em;align-items:flex-start;margin-top:.95em}\n.mm-cr.cont{margin-top:.32em}\n.mm-msgs>.mm-cr:first-child,.mm-msgs>.mm-date+.mm-cr{margin-top:.2em}\n.mm-cr.me{flex-direction:row-reverse}\n.mm-cr .mm-av{--av:2.3em;border-radius:var(--chat-av-r)}\n.mm-cr .mm-av.hide{height:1px}\n.mm-cc{display:flex;flex-direction:column;min-width:0;max-width:72%}\n.mm-cr.me .mm-cc{align-items:flex-end}\n.mm-cn{font-size:.74em;font-weight:600;margin:.12em 0 .42em .1em;color:var(--name-c);letter-spacing:-.01em}\n.mm-cl{display:flex;align-items:flex-end;gap:.32em}\n.mm-cr.me .mm-cl{flex-direction:row-reverse}\n.mm-cb{padding:.62em .95em .66em;line-height:1.5;letter-spacing:-.01em;white-space:pre-wrap;border-radius:var(--chat-r);\n  background:var(--you-bg);color:var(--you-c);overflow-wrap:anywhere}\n.mm-cr.me .mm-cb{background:var(--me-bg);color:var(--me-c)}\n.mm-cb.tail{border-top-left-radius:.2em}\n.mm-cr.me .mm-cb.tail{border-top-left-radius:var(--chat-r);border-top-right-radius:.2em}\n.mm-inl{display:flex;justify-content:center;margin:.7em 0 .2em}\n.mm-inl-f{max-width:100%;min-width:0;overflow:hidden}\n.mm-inl img{display:block;width:100%;height:auto}\n.mm-msgs>.mm-inl{margin-top:.8em}\n.mm-inl.me{justify-content:flex-end}\n.mm-inl.you{justify-content:flex-start}\n.mm-inl.you.av{padding-left:2.85em}\n.mm-inl.me .mm-inl-f,.mm-inl.you .mm-inl-f{max-width:72%}\n.mm-mbody .mm-inl{margin:var(--igap-m,.8em) 0}\n.mm-flow>.mm-inl{margin:var(--igap,1em) 0}\n.mm-flow>.mm-inl:first-child{margin-top:0}\n.mm-flow>.mm-inl:last-child{margin-bottom:0}\n.mm-flow>.mm-inl+.mm-blk,.mm-flow>.mm-inl+.mm-blk.after-gap{margin-top:0}\n.mm-flow::after{content:\"\";display:block;clear:both}\n.mm-flow>.mm-inl.fl-l{float:left;clear:left;margin:.2em 1em .6em 0}\n.mm-flow>.mm-inl.fl-r{float:right;clear:right;margin:.2em 0 .6em 1em}\n.mm-flow>.mm-inl.fl-l:first-child,.mm-flow>.mm-inl.fl-r:first-child{margin-top:.2em}\n.mm-flow>.mm-inl.fl-l+.mm-blk,.mm-flow>.mm-inl.fl-r+.mm-blk{margin-top:0}\n.mm-ct{font-size:.6em;color:var(--time-c);white-space:nowrap;line-height:1.2;font-variant-numeric:tabular-nums}\n.mm-csys{align-self:center;text-align:center;font-size:.74em;line-height:1.66;margin:1.15em auto .35em;padding:.85em 1.25em;border-radius:1.05em;text-wrap:pretty;\n  background:var(--sys-bg);color:var(--sys-c);white-space:pre-wrap;max-width:86%}\n.mm-input{display:flex;align-items:center;gap:.6em;padding:.55em .8em .75em;background:rgba(0,0,0,.05)}\n.mm-input .bx{flex:1 1 auto;height:2.2em;border-radius:99px;background:var(--input-bg)}\n.mm-input .sd{width:2em;height:2em;border-radius:99px;background:var(--me-bg)}\n.mm-input .pl{font-size:1.4em;line-height:1;opacity:.45;color:var(--bar-c)}\n.L-memo{font-family:var(--f-body)}\n.mm-mstat{display:flex;align-items:center;height:3.034em;padding:0 1.517em 0 2.069em;font-size:.967em;font-weight:650;\n  letter-spacing:.01em;color:var(--m-stat);font-variant-numeric:tabular-nums;line-height:1}\n.mm-mstat .st{margin-left:auto;display:flex;align-items:center;gap:.345em}\n.mm-mstat svg{display:block;height:.8em;width:auto}\n.mm-mstat .s1{width:1.172em;height:.759em}.mm-mstat .s2{width:1.103em;height:.828em}.mm-mstat .s3{width:1.724em;height:.828em}\n.mm-mtop{display:flex;align-items:center;gap:.667em;padding:.6em .933em;min-height:3.333em;box-sizing:border-box;\n  background:var(--bar-bg);color:var(--m-bar);line-height:1.2}\n.mm-mtop .bk{display:flex;align-items:center;flex:0 0 auto}\n.mm-mtop .bk svg{width:1.467em;height:1.467em;display:block}\n.mm-mtop b{flex:1 1 auto;min-width:0;font-size:1.1em;font-weight:700;letter-spacing:-.022em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.mm-mtop .ic{display:flex;align-items:center;gap:.933em;flex:0 0 auto}\n.mm-mtop .ic svg{width:1.333em;height:1.333em;display:block}\n.mm-mline{height:calc(1em / 15);background:var(--m-line)}\n.mm-memo{padding:1.25em 2.1em 2.3em}\n.mm-mbody .mm-mp+.mm-mp{margin-top:var(--pgap)}\n.mm-mbody .mm-mp.after-gap{margin-top:calc(var(--pgap) * 2)}\n.mm-memo+.mm-memo{border-top:calc(1em / 15) solid var(--m-line);padding-top:1.6em}\n.mm-mdate{text-align:center;font-size:.767em;font-weight:550;letter-spacing:.005em;color:var(--m-sub);margin:0 0 1.391em;line-height:1.4}\n.mm-mtag{display:inline-block;padding:.261em .783em;border-radius:.609em;font-size:.767em;font-weight:700;letter-spacing:-.008em;\n  background:var(--m-tag-bg);color:var(--m-tag-c);margin-bottom:.783em;line-height:1.4}\n.mm-mtitle{font-size:1.467em;font-weight:800;letter-spacing:-.03em;line-height:1.3;margin-bottom:.455em;color:var(--m-title)}\n.mm-mbody{color:var(--m-body);line-height:1.66;letter-spacing:-.014em}\n.mm-mbody .mm-p{white-space:pre-wrap;word-break:break-word}\n.mm-gap{height:.62em}\n.mm-li{display:flex;gap:.533em;margin:.133em 0}\n.mm-li>u{text-decoration:none;font-weight:700;opacity:.55;color:var(--m-acc);flex:0 0 auto}\n.mm-cbx{width:1.133em;height:1.133em;border-radius:99px;flex:0 0 auto;margin-top:.2em;box-shadow:inset 0 0 0 .107em var(--m-cb)}\n.mm-cbx.on{background:var(--m-acc);box-shadow:none}\n.mm-mhome{display:flex;justify-content:center;padding:.4em 0 .533em}\n.mm-mhome i{display:block;width:8.533em;height:.333em;border-radius:99px;background:var(--m-home)}\n.mm-deco{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:5}\n.mm-frame{position:absolute}\n.mm-title{position:absolute;font-family:var(--f-title);white-space:pre-wrap;line-height:1.2}\n.mm-sign{position:absolute;font-family:var(--f-sign);white-space:nowrap;line-height:1.2}\n.mm-orn{position:absolute;display:flex;flex-direction:column;align-items:center;gap:.35em}\n.mm-orn span{display:block;white-space:pre;font-family:var(--f-ui,sans-serif);line-height:1.1}\n.mm-art{position:absolute;margin:0;white-space:pre;letter-spacing:0;text-align:left;\n  font-family:ui-monospace,\"SF Mono\",Menlo,Consolas,\"D2Coding\",\"Courier New\",monospace;font-variant-ligatures:none}\n.mm-term-h{display:flex;justify-content:space-between;align-items:center;gap:1em;padding:.42em 1.1em;background:var(--term-bar);color:var(--term-barc);font-size:.9em;line-height:1.45;white-space:nowrap}\n.mm-term-h b{font-weight:400;flex:1 1 auto;text-align:center;overflow:hidden;text-overflow:ellipsis}\n.mm-term-h span{flex:0 0 auto}\n.mm-boxes.mm-term-win{border:.22em double var(--term-frame);margin:1.5em 1.3em .6em;padding-top:.4em}\n.mm-term-tt{position:absolute;top:-.82em;left:50%;transform:translateX(-50%);background:var(--page-bg);color:var(--term-frame);padding:0 .6em;white-space:nowrap;line-height:1.5;z-index:2}\n.mm-win{position:absolute;inset:0;border:12px solid #c0c0c0;border-top-width:56px;box-sizing:border-box;pointer-events:none}\n.mm-win::before{content:\"\";position:absolute;left:-12px;top:-56px;right:-12px;bottom:-12px;\n  box-shadow:inset 2px 2px 0 #ffffff,inset -2px -2px 0 #404040,inset 4px 4px 0 #dfdfdf,inset -4px -4px 0 #808080}\n.mm-win-in{position:absolute;inset:-4px;border:2px solid;border-color:#808080 #ffffff #ffffff #808080;\n  box-shadow:inset 2px 2px 0 #404040,inset -2px -2px 0 #dfdfdf}\n.mm-win-t{position:absolute;left:-6px;right:-6px;top:-50px;height:40px;display:flex;align-items:center;gap:10px;padding:0 6px 0 9px;\n  background:linear-gradient(90deg,#000080,#1084d0);color:#fff;font-size:20px;line-height:1;white-space:nowrap}\n.mm-win-t b{font-weight:700;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0}\n.mm-win-t .ic{display:block;width:22px;height:18px;background:#000;box-shadow:0 0 0 2px #c0c0c0,inset 0 -4px 0 #1084d0;flex:0 0 auto}\n.mm-win-t .bt{display:flex;gap:3px;flex:0 0 auto}\n.mm-win-t .bt i{display:block;position:relative;width:30px;height:27px;background:#c0c0c0;\n  box-shadow:inset -2px -2px 0 #404040,inset 2px 2px 0 #ffffff,inset -4px -4px 0 #808080}\n.mm-win-t .bt i.cl{margin-left:3px}\n.mm-win-t .bt i.mn::after{content:\"\";position:absolute;left:8px;width:12px;bottom:7px;height:3px;background:#000}\n.mm-win-t .bt i.mx::after{content:\"\";position:absolute;left:7px;top:5px;width:12px;height:11px;border:2px solid #000;border-top-width:4px}\n.mm-win-t .bt i.cl::before,.mm-win-t .bt i.cl::after{content:\"\";position:absolute;left:13px;top:5px;width:3px;height:16px;background:#000;transform:rotate(45deg)}\n.mm-win-t .bt i.cl::after{transform:rotate(-45deg)}\n.mm-term-f{padding:.5em 1.1em 1em;font-size:.92em;line-height:1.7}\n.mm-term-f .cmd{color:var(--c-text);opacity:.92}\n.mm-term-f .pr{color:var(--c-text)}\n.mm-term-f .pr i{display:inline-block;width:.62em;height:1.05em;margin-left:.3em;vertical-align:-.16em;background:#ffb000}\n.mm-stk{position:absolute;z-index:6;pointer-events:none}\n.mm-inv2{pointer-events:none!important}\n.mm-inv2,.mm-inv2 *{color:var(--inv2)!important;text-shadow:none!important;background:none!important;box-shadow:none!important;border-color:transparent!important;outline:0!important;caret-color:transparent!important}\n.mm-inv2 img,.mm-inv2 .mm-inl,.mm-inv2 .mm-fill,.mm-inv2 svg{visibility:hidden!important}\n.mm-stk img{position:absolute;display:block}\n.mm-stk-layer{position:absolute;left:0;top:0;width:0;height:0;z-index:6}\n.mm-stk-layer.back{z-index:3}\n.mm-page.sx .mm-flow>[data-k],.mm-page.sx .mm-msgs>[data-k]{width:calc(100% / var(--sx));transform:scaleX(var(--sx));transform-origin:0 0}\n.mm-page.sx .mm-flow>[data-k] .mm-av,.mm-page.sx .mm-msgs>[data-k] .mm-av,.mm-page.sx .mm-flow>[data-k] img,.mm-page.sx .mm-msgs>[data-k] img{transform:scaleX(calc(1 / var(--sx)))}\n.mm-hl.ink,.mm-hl.ink *{color:var(--hl-ink)!important;-webkit-text-fill-color:var(--hl-ink)}";
const MAX_PX=16000000, MAX_SIDE=16000;

function fontKeys(th){ return [th.text.font,th.sp.nameFont,th.title.font,th.sign.font,'pretendard'].filter((v,i,a)=>v&&a.indexOf(v)===i); }

async function prepareAssets(doc,th){
  const jobs=[];
  if(th.bg.type==='photo'){
    const ph=docPhoto(doc,th.id,'bg'), f=recFx(th.bg.photo,ph);
    /* 효과 없는 사진은 원본 그대로 쓰므로 처리본을 만들지 않는다 (큰 사진이면 이것만 수백 ms) */
    if(ph&&ph.asset){ if(!Photo.plain(f)) jobs.push(Photo.make(ph.asset,f)); }
    else if(th.sampleImg) jobs.push(Photo.sampleUrlReady(th.sampleImg,f));
  }
  (th.panels||[]).forEach(p=>{ const ph=docPhoto(doc,th.id,p.slot), f=recFx(T0.bg.photo,Object.assign({},ph,{filter:ph.filter||p.filter||'none'}));
    if(ph&&ph.asset){ if(!Photo.plain(f)) jobs.push(Photo.make(ph.asset,f)); } else if(th.sampleImg) jobs.push(Photo.sampleUrlReady(th.sampleImg,f)); });
  (doc.panels||[]).forEach(p=>{ const f=recFx(T0.bg.photo,Object.assign({},p,{filter:p.filter||'none'})); if(p.asset&&!Photo.plain(f)) jobs.push(Photo.make(p.asset,f)); });
  /* 나눈 장마다 따로 넣은 사진 */
  Object.keys(doc.pagePh||{}).forEach(pi=>{
    if(th.bg.type==='photo'){ const ph=docPhoto(doc,th.id,'bg',pi); if(ph.own&&ph.asset){ const f=recFx(th.bg.photo,ph); if(!Photo.plain(f)) jobs.push(Photo.make(ph.asset,f)); } }
    (th.panels||[]).forEach(p=>{ const ph=docPhoto(doc,th.id,p.slot,pi); if(ph.own&&ph.asset){ const f=recFx(T0.bg.photo,Object.assign({},ph,{filter:ph.filter||p.filter||'none'})); if(!Photo.plain(f)) jobs.push(Photo.make(ph.asset,f)); } });
    (doc.panels||[]).forEach(p=>{ const o=pagePhoto(doc,pi,p.id); if(o&&o.asset){ const f=recFx(T0.bg.photo,Object.assign({},p,o,{filter:o.filter||p.filter||'none'})); if(!Photo.plain(f)) jobs.push(Photo.make(o.asset,f)); } });
  });
  (doc.inl||[]).forEach(x=>{ if(x&&x.asset&&x.filter&&x.filter!=='none') jobs.push(Photo.make(x.asset,recFx(FX0,x))); });
  (doc.stickers||[]).forEach(s=>jobs.push(Stk.ready(s)));
  await Promise.all(jobs.map(j=>Promise.resolve(j).catch(()=>null)));
  if(th.bg.type==='photo'&&th.box.auto!=='region'&&th.ovl.on&&th.ovl.color==='auto'){
    const B=bgSource(doc,th), W=th.page.w||1080, H=th.page.h>0?th.page.h:Math.round(W*1.25);
    if(B.src) await Photo.toneReady(B.src,W,H,B.o).catch(()=>null);
  }
  if(th.box.auto==='region'&&th.bg.type==='photo'&&th.page.h>0){
    const B=bgSource(doc,th);
    await Photo.regionReady(B.src,th.page.w,th.page.h,Object.assign({th:regionTh(B.f)},B.o)).catch(()=>null);
  }
}
async function inlineExternalImages(page){
  const imgs=$$('img',page).filter(i=>/^https?:/i.test(i.getAttribute('src')||''));
  await Promise.all(imgs.map(async function(im){
    try{ const r=await fetch(im.src,{mode:'cors'}); const b=await r.blob(); im.src=await blobToDataUrl(b); }
    catch(e){ im.removeAttribute('src'); im.style.visibility='hidden'; }
  }));
}
function exportHost(){
  let h=$('#mmExportHost');
  if(!h){ h=el('div'); h.id='mmExportHost'; h.style.cssText='position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none;z-index:-1'; document.body.appendChild(h); }
  const inner=el('div'); inner.style.cssText='position:absolute;left:0;top:0;transform:translateX(-30000px)';
  h.appendChild(inner);
  return inner;
}
function xmlText(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function fitScale(w,h,want){
  let s=want;
  if(w*h*s*s>MAX_PX) s=Math.sqrt(MAX_PX/(w*h));
  s=Math.min(s,MAX_SIDE/w,MAX_SIDE/h);
  return Math.max(.25,Math.floor(s*100)/100);
}
async function pageToCanvas(page,want,fontCss){
  /* 소수 높이(예: 812.4px)를 반올림하면 그림 아래 · 오른쪽에 투명한 1px 줄이 생길 수 있어 — 실제 크기로 재고 내림 */
  const br=page.getBoundingClientRect(), w=br.width||page.offsetWidth; let h=br.height||page.offsetHeight;
  /* 바탕은 배율을 곱하기 전에 정수 높이로 맞춰 칠해진다 — 500.4px 를 3배로 뽑으면 1501 줄 중 1500 줄만 칠해져 아래에 빈 줄이 남는다.
     장 높이부터 정수로 올려 끝까지 칠하게 */
  h=Math.ceil(h-.01);
  /* 화면(브라우저 확대 · 폰 배율)에서 잰 높이와 그림 속에서 다시 놓인 높이가 몇 분의 1px 다를 수 있어, 정수로 떨어졌을 때도 늘 못 박는다 */
  page.style.minHeight=h+'px';
  const s=fitScale(w,h,want);
  const W=Math.max(1,Math.floor(w*s+.01)), H=Math.max(1,Math.floor(h*s+.01));
  const xml=new XMLSerializer().serializeToString(page);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+
    '<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+w+'px;height:'+h+'px;transform:scale('+s+');transform-origin:0 0;-webkit-text-size-adjust:100%">'+
    '<style>'+xmlText(fontCss+'\n'+RENDER_CSS+'\n.mm-page{box-shadow:none!important;margin:0!important}')+'</style>'+xml+'</div></foreignObject></svg>';
  const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  async function draw(){
    const im=new Image();
    im.decoding='sync';
    await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('svg')); im.src=url; });
    try{ await im.decode(); }catch(e){}
    const c=document.createElement('canvas'); c.width=W; c.height=H;
    c.getContext('2d').drawImage(im,0,0,W,H);
    return c;
  }
  let c=await draw();
  if(IS_WEBKIT){ await sleep(120); c=await draw(); }   /* 사파리는 첫 장에서 글꼴을 빠뜨릴 때가 있다 */
  return {canvas:c,scale:s,w:W,h:H};
}
function canvasToBlob(c,type,q){
  type=type||'image/png';
  return new Promise(function(res,rej){
    if(c.toBlob) c.toBlob(b=>b?res(b):rej(new Error('blob')),type,q);
    else{ try{ res(dataUrlToBlob(c.toDataURL(type,q))); }catch(e){ rej(e); } }
  });
}
/* 파일 형식: 자동이면 사진(배경 · 반쪽 사진 · 글 사이 사진)이 든 장은 JPG — 사진을 PNG 로 굳히면 파일이 10MB 넘게 커지고
   만드는 데도 몇 배 걸린다. 사진 없는 장은 글이 또렷한 PNG */
function pageType(page){
  const f=(typeof Settings!=='undefined'&&Settings.fmt)||'auto';
  if(f==='png') return 'image/png';
  if(f==='jpg') return 'image/jpeg';
  return page.querySelector('img.mm-bgimg,.mm-panel img,.mm-inl img')?'image/jpeg':'image/png';
}
/* 장에 실제로 쓰인 글꼴과, 그 글꼴로 그려지는 글자만 모은다 (글꼴 이어짐대로: 앞 글꼴에 없는 글자는 다음 글꼴로).
   쓰지 않는 글꼴(예: 화면 글꼴)과 조각은 심지 않아 그림 만들기가 빨라진다. ::before/::after 글자도 센다 */
function fontTextMap(pages,keys){
  const fam={}, map={};
  keys.forEach(function(k){ const f=Fonts.byKey[k]; if(f&&f.family&&!f.stack){ fam[f.family.toLowerCase()]=k; map[k]=''; } });
  const cover=function(k,cp){ const f=Fonts.byKey[k]; if(!f||!f.slices) return true; const n=FontScheme.sliceOf(cp); return f.slices.indexOf(n)>=0; };
  const ksOf=function(cs){ return String(cs.fontFamily||'').split(',').map(s=>fam[s.trim().replace(/^["']|["']$/g,'').toLowerCase()]).filter(Boolean); };
  const add=function(ks,t){
    if(!ks.length||!t) return;
    for(const ch of t){ const cp=ch.codePointAt(0); if(cp<32) continue;   /* 띄어쓰기도 그 글꼴 것으로 (빠지면 폭이 달라진다) */ const k=ks.find(k=>cover(k,cp))||ks[0]; map[k]+=ch; }
  };
  const seen=new Map();
  pages.forEach(function(pg){
    const w=document.createTreeWalker(pg,NodeFilter.SHOW_TEXT); let n;
    while((n=w.nextNode())){
      const t=n.nodeValue, e=n.parentElement; if(!e||!t||!t.trim()) continue;
      let ks=seen.get(e); if(!ks){ ks=ksOf(getComputedStyle(e)); seen.set(e,ks); }
      add(ks,t);
    }
    [pg].concat($$('*',pg)).forEach(function(e){
      ['::before','::after'].forEach(function(ps){
        const c=getComputedStyle(e,ps).content;
        if(!c||c==='none'||c==='normal') return;
        const lit=(c.match(/"((?:[^"\\]|\\.)*)"/g)||[]).map(s=>s.slice(1,-1).replace(/\\(.)/g,'$1')).join('');
        if(lit) add(ksOf(getComputedStyle(e,ps)),lit);
      });
    });
  });
  return map;
}
/* -> [{name, blob, w, h}] */
async function exportDoc(doc,th,opt){
  opt=opt||{};
  await Fonts.init();
  await prepareAssets(doc,th);
  const r=renderDoc(doc,th,{markEdit:false,noMissing:opt.noMissing,only:opt.only});
  const host=exportHost();
  r.pages.forEach(p=>host.appendChild(p));
  try{
    const keys=fontKeys(th);
    const text=r.pages.map(p=>p.textContent).join('');
    await Fonts.load(keys,text);
    await Promise.all(r.pages.map(inlineExternalImages));
    await Promise.all($$('img',host).map(im=>im.complete?null:new Promise(res=>{ im.onload=im.onerror=res; })));
    await raf();
    r.pages.forEach(placeRegion);
    const fontCss=await Fonts.embed(keys,fontTextMap(r.pages,keys));
    const base=safeName(opt.name||doc.title)||'발췌';
    const st=stamp();
    const out=[];
    for(let i=0;i<r.pages.length;i++){
      if(opt.progress) opt.progress(i,r.pages.length);
      const res=await pageToCanvas(r.pages[i],opt.scale||2,fontCss);
      const type=opt.type||pageType(r.pages[i]), ext=type==='image/jpeg'?'.jpg':'.png';
      const blob=await canvasToBlob(res.canvas,type,type==='image/jpeg'?.93:undefined);
      const n=r.pages.length>1?base+'_'+st+'_'+(i+1)+'of'+r.pages.length+ext:base+'_'+st+ext;
      out.push({name:n,blob:blob,w:res.w,h:res.h,scale:res.scale});
    }
    return out;
  }finally{ host.remove(); }
}

/* 브라우저는 한 번에 한 장만 저장시키는 경우가 많다 — 나머지는 공유 시트와 목록으로 */
let DL_URLS=[];
function showOutputs(files){
  DL_URLS.forEach(u=>{ try{ URL.revokeObjectURL(u); }catch(e){} }); DL_URLS=[];
  const body=el('div');
  body.appendChild(el('p','hint',files.length>1
    ?'브라우저가 한 번에 한 장만 저장하는 경우가 많습니다. <b>'+files.length+'장이 다 저장되지 않았다면</b> 아래에서 받으세요. 휴대폰은 <b>길게 눌러 이미지 저장</b>도 됩니다.'
    :'자동 저장이 막혔다면 아래를 눌러 받으세요. 휴대폰은 <b>길게 눌러 이미지 저장</b>도 됩니다.'));
  const list=el('div','outlist');
  files.forEach(function(f){
    const u=URL.createObjectURL(f.blob); DL_URLS.push(u);
    const a=el('a'); a.href=u; a.download=f.name; a.target='_blank'; a.rel='noopener';
    a.innerHTML='<img alt="" src="'+u+'"><span>'+esc(f.name)+'</span><span>'+f.w+'×'+f.h+' · '+Math.round(f.blob.size/1024)+'KB</span>';
    list.appendChild(a);
  });
  body.appendChild(list);
  const btns=[];
  if(files.length>1&&navigator.share&&typeof File==='function'){
    btns.push({t:'한 번에 저장 ('+files.length+'장)',pri:true,fn:function(){
      const fl=files.map(f=>new File([f.blob],f.name,{type:f.blob.type||'image/png'}));
      if(navigator.canShare&&!navigator.canShare({files:fl})){ toast('이 브라우저는 한 번에 저장을 지원하지 않습니다','warn'); return false; }
      navigator.share({files:fl}).catch(e=>{ if(e&&e.name!=='AbortError') toast('공유를 열지 못했습니다','warn'); });
      return false;
    }});
  }
  if(files.length>1) btns.push({t:'다시 내려받기',fn:function(){ files.forEach((f,i)=>setTimeout(()=>downloadBlob(f.blob,f.name),i*450)); return false; }});
  btns.push({t:'닫기'});
  Modal.open({title:'만들어진 이미지',body:body,buttons:btns});
}

/* ============================================================
   SAVE — PC 저장 폴더 (이미지 · 텍스트 따로)
   1) ‘폴더 고르기’로 고른 폴더가 있으면 그 폴더에 바로 (이 브라우저 · 이 페이지에서 고른 것 — File System Access)
   2) 확장앱이 있으면(확장 안 편집기 · 다리가 깔린 사이트) 다운로드 안의 먼백업_이미지 / 먼백업_텍스트 폴더에
   3) 둘 다 없으면 브라우저 다운로드 (폴더는 브라우저가 정함)
   폰 · 앱 화면은 지금처럼 (그쪽 저장 방식을 건드리지 않는다)
   ============================================================ */
const SaveDir={
  NAMES:{img:'먼백업_이미지',txt:'먼백업_텍스트'},
  pc:function(){ const fine=typeof matchMedia==='function'&&matchMedia('(any-pointer:fine)').matches; return (fine||!IS_TOUCH)&&!(typeof Bridge!=='undefined'&&Bridge.on&&!Bridge.isExt); },
  fsOk:function(){ return typeof window!=='undefined'&&typeof window.showDirectoryPicker==='function'&&this.pc(); },
  _db:null,
  db:function(){
    if(this._db) return this._db;
    this._db=new Promise(function(res,rej){
      const r=indexedDB.open('mm-savedir',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('h');
      r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
    });
    return this._db;
  },
  tx:async function(mode,fn){ const d=await this.db(); return new Promise(function(res,rej){ const t=d.transaction('h',mode), s=t.objectStore('h'); const q=fn(s); t.oncomplete=()=>res(q&&q.result); t.onerror=()=>rej(t.error); }); },
  get:async function(kind){ try{ return await this.tx('readonly',s=>s.get(kind)); }catch(e){ return null; } },
  put:function(kind,h){ return this.tx('readwrite',s=>s.put(h,kind)); },
  del:function(kind){ return this.tx('readwrite',s=>s.delete(kind)); },
  /* 확장앱으로 다운로드 폴더 안에 저장할 수 있나 */
  extDirect:function(){ return !!(ENV.ext&&typeof chrome!=='undefined'&&chrome.downloads&&chrome.downloads.download); },
  extBridge:function(){ return !!(typeof Bridge!=='undefined'&&Bridge.on&&Bridge.isExt&&Bridge.caps&&Bridge.caps.download); },
  /* 지금 어디에 저장되나 (설정 · 알림 글) */
  where:async function(kind){
    const h=this.fsOk()?await this.get(kind):null;
    if(h){ let perm='granted'; try{ perm=await h.queryPermission({mode:'readwrite'}); }catch(e){} return {k:'dir',label:'📁 '+h.name,perm:perm}; }
    if(this.extDirect()||this.extBridge()) return {k:'ext',label:'다운로드/'+this.NAMES[kind]};
    return {k:'dl',label:'브라우저 다운로드 폴더'};
  },
  pick:async function(kind){
    if(!this.fsOk()){ toast('이 브라우저에서는 폴더를 고를 수 없습니다 (PC 크롬 · 엣지에서 됩니다)','warn'); return false; }
    try{
      const h=await window.showDirectoryPicker({id:'mm-'+kind,mode:'readwrite',startIn:'downloads'});
      await this.put(kind,h); return true;
    }catch(e){ if(e&&e.name!=='AbortError') toast('폴더를 고르지 못했습니다 — '+e.message,'warn'); return false; }
  },
  /* 누른 순간에 미리 권한을 받아 둔다 (그림을 다 그린 뒤에는 브라우저가 다시 묻게 해 주지 않는다) */
  ready:async function(kind){
    if(!this.fsOk()) return;
    const h=await this.get(kind); if(!h) return;
    try{ if(await h.queryPermission({mode:'readwrite'})!=='granted') await h.requestPermission({mode:'readwrite'}); }catch(e){}
  },
  uniq:async function(dir,name){
    const m=/^(.*?)(\.[^.]+)?$/.exec(name), base=m[1], ext=m[2]||'';
    for(let i=0;i<200;i++){
      const n=i?base+' ('+(i+1)+')'+ext:name;
      try{ await dir.getFileHandle(n); }catch(e){ return n; }
    }
    return base+'_'+Date.now().toString(36)+ext;
  },
  /* files: [{blob, name}] → {k, label} */
  save:async function(files,kind){
    kind=kind==='txt'?'txt':'img';
    if(this.pc()){
      /* 1) 고른 폴더 */
      const h=this.fsOk()?await this.get(kind):null;
      if(h){
        let p='prompt'; try{ p=await h.queryPermission({mode:'readwrite'}); if(p!=='granted') p=await h.requestPermission({mode:'readwrite'}); }catch(e){}
        if(p==='granted'){
          try{
            for(const f of files){ const n=await this.uniq(h,safeFile(f.name)); const fh=await h.getFileHandle(n,{create:true}); const w=await fh.createWritable(); await w.write(f.blob); await w.close(); }
            return {k:'dir',label:'📁 '+h.name};
          }catch(e){ console.warn('save dir',e); toast('고른 폴더에 쓰지 못해 다른 곳에 저장합니다 — '+e.message,'warn'); }
        }else toast('고른 폴더에 쓸 권한이 없어 다른 곳에 저장합니다 — 설정 → 저장에서 폴더를 다시 골라 주세요','warn');
      }
      /* 2) 확장앱: 다운로드 안의 먼백업_이미지 / 먼백업_텍스트 */
      if(this.extDirect()){
        try{
          for(const f of files){
            const u=URL.createObjectURL(f.blob);
            await new Promise((res,rej)=>chrome.downloads.download({url:u,filename:this.NAMES[kind]+'/'+safeFile(f.name),conflictAction:'uniquify',saveAs:false},id=>{ if(chrome.runtime.lastError||id==null) rej(new Error(chrome.runtime.lastError?chrome.runtime.lastError.message:'download')); else res(id); }));
            setTimeout(()=>URL.revokeObjectURL(u),60000);
          }
          return {k:'ext',label:'다운로드/'+this.NAMES[kind]};
        }catch(e){ console.warn('ext download',e); }
      }
      if(this.extBridge()){
        const r=await Bridge.ask({type:'download',kind:kind,files:files.map(f=>({name:safeFile(f.name),blob:f.blob}))},60000);
        if(r&&r.ok) return {k:'ext',label:'다운로드/'+this.NAMES[kind]};
      }
    }
    /* 3) 브라우저 다운로드 */
    for(let i=0;i<files.length;i++){ downloadBlob(files[i].blob,files[i].name); if(i<files.length-1) await sleep(380); }
    return {k:'dl',label:'다운로드'};
  }
};
function safeFile(n){ return String(n||'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_'); }

/* ============================================================
   UI 부품 — 모달 · 슬라이더 · 토글 · 색 칸 · 폼 · 자르기 · 사진 고르기
   ============================================================ */
const Modal={
  stack:[],
  open:function(o){
    const m=el('div','modal'+(o.cls?' '+o.cls:''));
    const card=el('div','modal-card');
    const h=el('div','modal-h'); h.appendChild(el('h3',null,esc(o.title||'')));
    const x=el('button','x',gico('x','✕')); x.setAttribute('aria-label','닫기'); h.appendChild(x);
    const b=el('div','modal-b'); if(typeof o.body==='string') b.innerHTML=o.body; else if(o.body) b.appendChild(o.body);
    card.appendChild(h); card.appendChild(b);
    let f=null;
    if(o.buttons&&o.buttons.length){
      f=el('div','modal-f');
      o.buttons.forEach(function(bt){
        const btn=el('button','btn '+(bt.pri?'primary':bt.danger?'danger':'ghost'),esc(bt.t));
        on(btn,'click',function(){ const r=bt.fn?bt.fn():undefined; if(r!==false) close(bt.v); });
        f.appendChild(btn);
      });
      card.appendChild(f);
    }
    m.appendChild(card);
    $('#modals').appendChild(m);
    let downOnBack=false;
    on(m,'pointerdown',e=>{ downOnBack=e.target===m; });
    on(m,'click',e=>{ if(e.target===m&&downOnBack&&!o.sticky) close(); });
    on(x,'click',()=>close());
    const self=this;
    function close(v){ if(!m.parentNode) return; m.remove(); self.stack=self.stack.filter(s=>s!==api); if(o.onClose) o.onClose(v); }
    const api={el:m,body:b,foot:f,close:close};
    this.stack.push(api);
    return api;
  },
  /* 두세 갈래 고르기 — 기본 confirm 대신 */
  choice:function(title,desc,opts){
    return new Promise(function(res){
      const body=el('div');
      if(desc) body.appendChild(el('p','hint',desc)).style.marginBottom='10px';
      const box=el('div','choice');
      let done=false;
      const m=Modal.open({title:title,body:body,cls:'small',onClose:()=>{ if(!done) res(null); }});
      opts.forEach(function(o){
        const b=el('button'); b.innerHTML='<b>'+esc(o.t)+'</b>'+(o.d?'<span>'+esc(o.d)+'</span>':'');
        on(b,'click',()=>{ done=true; m.close(); res(o.v); });
        box.appendChild(b);
      });
      body.appendChild(box);
    });
  },
  confirm:function(title,text,ok){
    return this.choice(title,text,[{t:ok||'확인',v:true},{t:'취소',v:false}]).then(v=>!!v);
  },
  prompt:function(title,value,ph){
    return new Promise(function(res){
      const i=el('input','tx'); i.value=value||''; i.placeholder=ph||'';
      let ok=false;
      const m=Modal.open({title:title,body:i,cls:'small',buttons:[{t:'취소'},{t:'확인',pri:true,fn:()=>{ ok=true; }}],onClose:()=>res(ok?i.value.trim():null)});
      on(i,'keydown',e=>{ if(e.key==='Enter'){ ok=true; m.close(); } });
      setTimeout(()=>{ i.focus(); i.select(); },30);
    });
  }
};

/* 꾸미기 세부 요소 그림표 — 이름(라벨)의 낱말로 고른다(앞의 것이 먼저). 꾸미기 탭에서만 보인다 */
const FLD_ICO=[
  [/글꼴/,'<path d="M3.5 19 8.5 5h1l5 14M5.5 14h7"/><path d="M16 11.5c.9-1.2 4.4-1.2 4.4 1.3V19M20.4 15.4c-2.8-.3-4.9.3-4.9 1.9 0 1.6 2.6 2 4.9.3"/>'],
  [/행간|줄 간격|줄 사이/,'<path d="M10 6h10M10 12h10M10 18h10"/><path d="M5 4v16M3 6.5 5 4l2 2.5M3 17.5 5 20l2-2.5"/>'],
  [/자간|글자 사이/,'<path d="M9 5v14M15 5v14"/><path d="M2.5 12h4M17.5 12h4M4.5 10l-2 2 2 2M19.5 10l2 2-2 2"/>'],
  [/문단 (간격|사이)|문단 띄우기|사이 간격|간격/,'<path d="M4 4.5h16M4 8.5h11M4 15.5h16M4 19.5h11"/><path d="M19 10.5v3"/>'],
  [/들여쓰기|내어쓰기/,'<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9.5l3.5 2.5L4 14.5"/>'],
  [/정렬|맞춤/,'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'],
  [/굵기|굵게/,'<path d="M7 4.5h6a3.6 3.6 0 0 1 0 7.2H7zM7 11.7h7a3.7 3.7 0 0 1 0 7.5H7z"/>'],
  [/기울임/,'<path d="M10 5h8M6 19h8M14 5l-4 14"/>'],
  [/밑줄/,'<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>'],
  [/취소선/,'<path d="M4 12h16M16.5 7.5C15.7 6 14.1 5 12 5 9.4 5 7.5 6.4 7.5 8.4M7.5 16.5c.8 1.6 2.6 2.5 4.7 2.5 2.7 0 4.5-1.4 4.5-3.5"/>'],
  [/크기|글자$/,'<path d="M3 18 8 5.5h1L14 18M5 13.5h7"/><path d="M15.5 18l3-8h1l3 8M16.6 15.4h4.8"/>'],
  [/진하기|투명|불투명|흐리기/,'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'],
  [/흐림|번짐/,'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5" stroke-dasharray="2 2.4"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="1.5 3"/>'],
  [/밝기/,'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'],
  [/대비/,'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4z" fill="currentColor"/>'],
  [/그라데이션|번지게/,'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9h16M4 13.5h16M4 17.5h16" stroke-dasharray="2 2"/>'],
  [/둥글기|모서리|둥근/,'<path d="M4 20v-8a8 8 0 0 1 8-8h8"/>'],
  [/그림자/,'<rect x="4" y="4" width="12.5" height="12.5" rx="2"/><path d="M20 8.5V20H8.5"/>'],
  [/테두리|선 두께|선 색|외곽선/,'<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="7.5" y="7.5" width="9" height="9" rx="1" stroke-dasharray="2 2"/>'],
  [/여백|안쪽|가장자리|둘레/,'<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/>'],
  [/폭|너비|가로/,'<path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3M3 5v14M21 5v14"/>'],
  [/높이|세로/,'<path d="M12 4v16M9 7l3-3 3 3M9 17l3 3 3-3M5 3h14M5 21h14"/>'],
  [/각도|회전|기울기/,'<path d="M4 20h16M4 20 15 7"/><path d="M10.5 20a6.5 6.5 0 0 0-2-4.6"/>'],
  [/자리|위치/,'<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'],
  [/말풍선|꼬리/,'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/>'],
  [/따옴표|대사/,'<path d="M6 17c-1.2-3.6 0-8 4-10M14 17c-1.2-3.6 0-8 4-10"/>'],
  [/지문|속마음/,'<path d="M12 5v14M6 8.5l12 7M18 8.5l-12 7"/>'],
  [/프로필|프사|이름|화자|사람/,'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>'],
  [/서명|제작자/,'<path d="M3 17c2.5 0 3.5-9 6-9s-1 10 2 10 3-5 5-5 2 3 5 3"/>'],
  [/제목/,'<path d="M5 5h14M12 5v14M9 19h6"/>'],
  [/오버레이|덮개/,'<rect x="3" y="3" width="13" height="13" rx="2"/><rect x="8" y="8" width="13" height="13" rx="2" fill="currentColor" fill-opacity=".25"/>'],
  [/사진|그림/,'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M3 17l5-4 4 3 3-2 6 4"/>'],
  [/무늬/,'<circle cx="7" cy="7" r="1.6"/><circle cx="17" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>'],
  [/바탕|배경|종류/,'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-4 4 3 3-2 6 4"/>'],
  [/시계|시각|날짜|시간/,'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'],
  [/색/,'<path d="M12 3.5c3 3.6 6 6.9 6 10.2a6 6 0 0 1-12 0c0-3.3 3-6.6 6-10.2z"/>'],
  [/켜기|넣기|보이기|쓰기$/,'<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="3"/>']
];
function fldIco(label){ const s=String(label||''); for(let i=0;i<FLD_ICO.length;i++) if(FLD_ICO[i][0].test(s)) return FLD_ICO[i][1]; return ''; }
const UI={
  fld:function(label,ctrl,o){
    o=o||{};
    const f=el('div','fld'+(o.stack?' stack':''));
    if(label!=null){ const l=el('span','lb'); l.textContent=label; const ic=fldIco(label); if(ic) l.insertAdjacentHTML('afterbegin','<i class="fi" aria-hidden="true"><svg viewBox="0 0 24 24">'+ic+'</svg></i>'); f.appendChild(l); }
    const v=el('div','v'); if(ctrl) v.appendChild(ctrl); f.appendChild(v);
    if(o.hint){ const h=el('div','hint',o.hint); h.style.cssText='flex-basis:100%;margin-top:2px'; f.style.flexWrap='wrap'; f.appendChild(h); }
    return f;
  },
  /* 슬라이더: 터치에서는 손잡이를 잡아야만 움직인다 (트랙 톡 = 무시, 세로로 쓸면 스크롤) */
  slider:function(o){
    const min=+o.min,max=+o.max,step=+o.step||1;
    const w=el('div','sld');
    const dec=el('button','step',gico('minus','−')), inc=el('button','step',gico('plus','+'));
    const tr=el('div','sld-track'), fill=el('div','sld-fill'), th=el('div','sld-thumb');
    tr.appendChild(fill); tr.appendChild(th);
    const num=el('input','num'); num.type='text'; num.inputMode='decimal';
    let val=+o.value;
    const dec_=String(step).indexOf('.')>=0?String(step).split('.')[1].length:0;
    function fmt(v){ return dec_?(+v).toFixed(dec_):String(Math.round(v)); }
    function pos(v){ const t=clamp((v-min)/(max-min),0,1)*100; th.style.left=t+'%'; fill.style.width=t+'%'; }
    function setV(v,fire,done){
      v=clamp(Math.round(v/step)*step,min,max); v=+v.toFixed(dec_+1);
      val=v; pos(v); if(document.activeElement!==num) num.value=fmt(v);
      if(fire&&o.onInput) o.onInput(v);
      if(done&&o.onChange) o.onChange(v);
    }
    let drag=null;
    on(th,'pointerdown',function(e){ e.preventDefault(); e.stopPropagation(); th.setPointerCapture(e.pointerId); drag={x:e.clientX,v:val,started:e.pointerType==='mouse'}; w.classList.add('drag'); });
    on(th,'pointermove',function(e){
      if(!drag||!th.hasPointerCapture(e.pointerId)) return;
      if(!drag.started){ if(Math.abs(e.clientX-drag.x)<3) return; drag.started=true; }
      const r=tr.getBoundingClientRect();
      setV(drag.v+(e.clientX-drag.x)/r.width*(max-min),true);
    });
    function end(){ if(!drag) return; drag=null; w.classList.remove('drag'); setV(val,false,true); }
    on(th,'pointerup',end); on(th,'pointercancel',end);
    on(tr,'pointerdown',function(e){
      if(e.target===th||e.pointerType!=='mouse') return;     /* 손가락으로 트랙을 톡 — 무시 */
      const r=tr.getBoundingClientRect(); setV(min+(e.clientX-r.left)/r.width*(max-min),true,true);
    });
    on(num,'change',function(){ const v=parseFloat(num.value); if(isFinite(v)) setV(v,true,true); else num.value=fmt(val); });
    on(num,'keydown',function(e){
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); setV(val+(e.key==='ArrowUp'?1:-1)*step*(e.shiftKey?10:1),true,true); }
      if(e.key==='Enter') num.blur();
    });
    on(dec,'click',()=>setV(val-step,true,true)); on(inc,'click',()=>setV(val+step,true,true));
    w.appendChild(tr); if(!o.noSteps) w.appendChild(dec); w.appendChild(num); if(!o.noSteps) w.appendChild(inc);
    if(o.unit) w.appendChild(el('span','sld-u',esc(o.unit)));
    /* 두 번 누르면(톡톡 · 더블클릭) 기본으로: o.onReset() → o.def → 이 슬라이더가 바꾸는 테마 값을 지워 테마 기본으로 */
    const reset=function(){
      drag=null; w.classList.remove('drag');   /* 엄지를 놓을 때 다시 값을 넣지 않게 */
      if(o.onReset){ const nv=o.onReset(); if(nv!=null&&isFinite(nv)) setV(+nv,false); return; }
      if(o.def!=null){ setV(+(typeof o.def==='function'?o.def():o.def),true,true); return; }
      if(typeof Themes==='undefined') return;
      const got=[]; UI._cap=got;
      try{ if(o.onInput) o.onInput(val); if(!got.length&&o.onChange) o.onChange(val); }catch(e){}
      UI._cap=null;
      if(!got.length) return;
      got.forEach(g=>Themes.setOv(g[0],g[1],undefined));
      try{ Hist.commit(); }catch(e){}
      const nv=typeof TH==='function'?+getPath(TH(),got[0][1]):NaN;
      if(got.length===1&&isFinite(nv)) setV(nv,false);
      scheduleRender();
      setTimeout(function(){ try{ refreshOvNote(); if(S.ui.tab==='style') paneStyle(); else stySums(); if(S.ui.bgOpen) bgBar(); }catch(e){} },0);
      toast('기본값으로 되돌렸습니다');
    };
    let tap0=null, lastTap=0;
    tr.addEventListener('pointerdown',function(e){ tap0={x:e.clientX,y:e.clientY,t:Date.now()}; },true);
    tr.addEventListener('pointerup',function(e){
      if(!tap0) return; const q=tap0; tap0=null;
      if(Math.abs(e.clientX-q.x)>6||Math.abs(e.clientY-q.y)>6||Date.now()-q.t>350){ lastTap=0; return; }
      const now=Date.now();
      if(now-lastTap<380){ lastTap=0; reset(); } else lastTap=now;
    },true);
    w.title=w.title||'두 번 누르면 기본값';
    setV(val,false);
    w.set=v=>setV(v,false);
    return w;
  },
  num:function(o){
    const i=el('input','num'); i.type='text'; i.inputMode='decimal'; i.value=o.value;
    on(i,'change',function(){ const v=parseFloat(i.value); if(isFinite(v)) o.onChange(clamp(v,o.min==null?-1e9:o.min,o.max==null?1e9:o.max)); });
    on(i,'keydown',function(e){ if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); const v=(parseFloat(i.value)||0)+(e.key==='ArrowUp'?1:-1)*(o.step||1)*(e.shiftKey?10:1); i.value=v; o.onChange(v); } if(e.key==='Enter') i.blur(); });
    return i;
  },
  toggle:function(val,fn){
    const t=el('button','tgl'+(val?' on':''),'<i></i>'); t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!val);
    on(t,'click',function(){ val=!val; t.classList.toggle('on',val); t.setAttribute('aria-checked',val); fn(val); });
    return t;
  },
  seg:function(opts,val,fn,wide){
    const s=el('div','seg'+(wide?' wide':''));
    opts.forEach(function(o){
      const b=el('button',String(o[0])===String(val)?'on':'',o[2]?ico(o[2]):esc(o[1]));
      if(o[2]) b.title=o[1];
      on(b,'click',function(){ $$('button',s).forEach(x=>x.classList.remove('on')); b.classList.add('on'); fn(o[0]); });
      s.appendChild(b);
    });
    return s;
  },
  color:function(val,fn,o){
    o=o||{};
    const w=el('div','colf');
    const dot=el('button','ccz','<i></i>'); dot.setAttribute('aria-label','색 고르기');
    const hex=el('input','hex'); hex.spellcheck=false; hex.maxLength=9; if(o.ph) hex.placeholder=o.ph;   /* 비우면 자동 */
    function show(v){ $('i',dot).style.background=v||'transparent'; if(document.activeElement!==hex) hex.value=v||''; }
    show(val);
    on(dot,'click',function(){ Picker.open({value:val||'#000000',alpha:o.alpha,anchor:dot,extra:o.extra?o.extra():[],top:o.top?o.top():null,onInput:function(v){ val=v; show(v); fn(v); }}); });
    on(hex,'change',function(){ if(!hex.value.trim()&&o.allowEmpty){ val=''; show(''); fn(''); return; } const c=parseColor(hex.value); val=toHex(c,o.alpha); show(val); fn(val); });
    w.appendChild(dot); w.appendChild(hex);
    return w;
  },
  select:function(opts,val,fn){
    const s=el('select','tx');
    const grps={};   /* 같은 분류는 한 묶음에 */
    opts.forEach(function(o){
      let grp=null;
      if(o.g){ grp=grps[o.g]; if(!grp){ grp=grps[o.g]=el('optgroup'); grp.label=o.g; s.appendChild(grp); } }
      const op=el('option'); op.value=o.v; op.textContent=o.l; (grp||s).appendChild(op);
    });
    s.value=val;
    on(s,'change',()=>fn(s.value));
    return s;
  },
  text:function(val,fn,o){
    o=o||{};
    const i=el(o.area?'textarea':'input','tx'); i.value=val||''; if(o.ph) i.placeholder=o.ph; if(o.rows) i.rows=o.rows;
    i.spellcheck=false;
    on(i,o.live?'input':'change',()=>fn(i.value));
    return i;
  },
  /* 포토샵식 그라데이션 편집: 막대를 누르면 중간색 추가 · 멈춤을 끌어 옮김 · 아래로 끌거나 삭제로 빼기 */
  gradient:function(g0,fn){
    const g=clone(g0)||{};
    g.stops=gradStops(g).map(s=>({c:s.c,p:s.p}));
    let sel=0;
    const w=el('div','gedit');
    const bar=el('div','g-bar'), fill=el('i'); bar.appendChild(fill);
    const track=el('div','g-track');
    const row=el('div','g-row');
    w.appendChild(bar); w.appendChild(track); w.appendChild(row);
    w.appendChild(el('div','hint','막대를 누르면 그 자리에 중간색이 생깁니다. 색 점을 끌어 옮기고, 아래로 끌어내면 빠집니다.'));
    function sorted(){ return g.stops.slice().sort((a,b)=>a.p-b.p); }
    function emit(live){ g.a=sorted()[0].c; g.b=sorted()[sorted().length-1].c; g.mid=''; fn(clone(g),live); }
    function colorAt(p){
      const s=sorted();
      if(p<=s[0].p) return s[0].c; if(p>=s[s.length-1].p) return s[s.length-1].c;
      for(let i=0;i<s.length-1;i++){ if(p>=s[i].p&&p<=s[i+1].p){ const t=(p-s[i].p)/Math.max(.001,s[i+1].p-s[i].p); const A=parseColor(s[i].c),B=parseColor(s[i+1].c);
        return toHex({r:A.r+(B.r-A.r)*t,g:A.g+(B.g-A.g)*t,b:A.b+(B.b-A.b)*t,a:A.a+(B.a-A.a)*t},true); } }
      return s[0].c;
    }
    function paintBar(){ fill.style.background='linear-gradient(90deg,'+sorted().map(s=>colorCss(parseColor(s.c))+' '+s.p+'%').join(',')+')'; }
    function paintStops(){
      track.innerHTML='';
      g.stops.forEach(function(s,i){
        const m=el('button','g-stop'+(i===sel?' on':''),'<i></i>'); m.style.left=s.p+'%'; $('i',m).style.background=colorCss(parseColor(s.c));
        m.setAttribute('aria-label','색 멈춤 '+(i+1));
        let d=null;
        on(m,'pointerdown',function(e){ e.preventDefault(); e.stopPropagation(); m.setPointerCapture(e.pointerId); if(sel!==i){ sel=i; paintStops(); paintRow(); } d={y:e.clientY,out:false}; });
        on(m,'pointermove',function(e){
          if(!d||!m.hasPointerCapture(e.pointerId)) return;
          const r=track.getBoundingClientRect();
          s.p=round(clamp((e.clientX-r.left)/r.width*100,0,100),1); m.style.left=s.p+'%';
          d.out=g.stops.length>2&&(e.clientY-d.y)>34; m.style.opacity=d.out?.3:1;
          paintBar(); emit(true);
        });
        const up=function(){ if(!d) return; if(d.out){ g.stops.splice(i,1); sel=0; } d=null; paintStops(); paintRow(); emit(false); };
        on(m,'pointerup',up); on(m,'pointercancel',up);
        track.appendChild(m);
      });
    }
    function paintRow(){
      row.innerHTML='';
      const s=g.stops[sel]; if(!s) return;
      row.appendChild(UI.color(s.c,function(v){ s.c=v; paintBar(); const mi=$$('.g-stop i',track)[sel]; if(mi) mi.style.background=colorCss(parseColor(v)); emit(true); },{alpha:true}));
      const pos=UI.num({value:s.p,min:0,max:100,onChange:function(v){ s.p=v; paintBar(); paintStops(); emit(false); }}); row.appendChild(pos); row.appendChild(el('span','sld-u','%'));
      const del=UI.btn('삭제',function(){ if(g.stops.length<=2){ toast('색은 두 개 이상 있어야 합니다','warn'); return; } g.stops.splice(sel,1); sel=0; paintAll(); emit(false); },'ghost sm');
      const rev=UI.btn('⇄ 뒤집기',function(){ g.stops.forEach(x=>{ x.p=round(100-x.p,1); }); paintAll(); emit(false); },'ghost sm');
      row.appendChild(el('span','sp')); row.appendChild(rev); row.appendChild(del);
    }
    function paintAll(){ paintBar(); paintStops(); paintRow(); }
    function addAt(e){
      const r=bar.getBoundingClientRect(), p=round(clamp((e.clientX-r.left)/r.width*100,0,100),1);
      g.stops.push({c:colorAt(p),p:p}); sel=g.stops.length-1; paintAll(); emit(false);
    }
    on(bar,'click',addAt);
    on(track,'click',e=>{ if(e.target===track) addAt(e); });
    paintAll();
    return w;
  },
  btn:function(label,fn,cls){ const b=el('button','btn '+(cls||'ghost'),label); on(b,'click',fn); return b; },
  grp:function(title,o){
    o=o||{};
    const g=el('section','grp'+(o.fold?' fold':'')+(o.open?' open':''));
    const t=el('h3','grp-t'); t.innerHTML=title; g.appendChild(t);
    const b=el('div','grp-b'); g.appendChild(b);
    if(o.fold){
      const key='mm.fold.'+(o.key||title);
      try{ if(localStorage.getItem(key)==='1') g.classList.add('open'); if(localStorage.getItem(key)==='0') g.classList.remove('open'); }catch(e){}
      on(t,'click',e=>{ if(e.target.closest('button,input,select')) return; g.classList.toggle('open'); try{ localStorage.setItem(key,g.classList.contains('open')?'1':'0'); }catch(e2){} });
    }
    g.body=b;
    return g;
  },
  /* 스키마 → 폼. f:{p,l,t,min,max,step,u,opts,if,hint,alpha} */
  form:function(fields,get,set,into){
    const rows=[];
    fields.forEach(function(f){
      if(f.t==='h'){ const h=el('div','cp-lbl',esc(f.l)); h.style.margin='12px 0 4px'; into.appendChild(h); rows.push({f:f,n:h}); return; }
      if(f.t==='note'){ const h=el('div','hint',f.l); h.style.margin='4px 0'; into.appendChild(h); rows.push({f:f,n:h}); return; }
      const v=get(f.p);
      let c;
      const done=x=>{ set(f.p,x); refresh(); };
      switch(f.t){
        case 'slider': c=UI.slider({min:f.min,max:f.max,step:f.step,value:v==null||v===''||v===0&&f.def!=null?(f.def!=null?(typeof f.def==='function'?f.def(get):f.def):f.min):v,unit:f.u,onInput:x=>set(f.p,x,true),onChange:done}); break;
        case 'num': c=UI.num({value:v,min:f.min,max:f.max,step:f.step,onChange:done}); break;
        case 'color': c=UI.color(v,x=>set(f.p,x,true),{alpha:f.alpha,allowEmpty:f.empty,extra:f.extra,ph:f.emptyLabel}); break;
        case 'toggle': c=UI.toggle(!!v,done); break;
        case 'seg': c=UI.seg(f.opts,v,done,f.wide); break;
        case 'select': c=UI.select(f.opts.map?f.opts.map(o=>Array.isArray(o)?{v:o[0],l:o[1]}:o):f.opts,v,done); break;
        case 'font': c=UI.select([{v:'',l:f.inherit||'본문과 같게'}].filter(()=>!!f.inherit).concat(Fonts.options()),v||'',done); break;
        case 'text': c=UI.text(v,done,{ph:f.ph}); break;
        case 'area': c=UI.text(v,done,{area:true,rows:f.rows||3,ph:f.ph}); break;
        case 'grad': c=UI.gradient(v,(x,live)=>live?set(f.p,x,true):done(x)); break;
      }
      const row=UI.fld(f.l,c,{stack:f.stack||f.t==='area'||f.t==='grad'||f.t==='text'&&f.stack,hint:f.hint});
      into.appendChild(row); rows.push({f:f,n:row});
    });
    function refresh(){ rows.forEach(r=>{ if(r.f.if) r.n.hidden=!r.f.if(get); }); }
    refresh();
    return refresh;
  }
};

/* ---------- 자르기 ---------- */
const Crop={
  /* src: dataURL. o:{aspect:null|n, title, maxSide, start, guide} -> Promise<{data,w,h,crop}|null>
     start: 지난번 자르기(crop) — {a: 90° 돌린 횟수, f: 뒤집기, x,y,w,h: 돌리고 뒤집은 사진에서의 비율}. 주면 그 배치에서 시작한다
     guide: 'circle' | 'round' — 프사가 동그라미(둥근 네모)면 보이는 자리를 흰 점선으로, 그 밖 모서리는 옅게 가린다 */
  open:function(src,o){
    o=o||{};
    return loadImage(src).then(im=>new Promise(function(res){
      let base=toCanvas(im,o.maxIn||4000);
      const alpha=hasAlpha(base);
      const wrap=el('div');
      const st=el('div','crop-stage'); const cv=el('canvas'); st.appendChild(cv); wrap.appendChild(st);
      const tools=el('div','crop-tools');
      const ratios=[['free','자유'],['1','1:1'],['0.8','4:5'],['0.75','3:4'],['0.6667','2:3'],['1.7778','16:9'],['orig','원본']];
      if(o.aspect&&!ratios.some(r=>Math.abs(+r[0]-o.aspect)<.01)) ratios.unshift([String(o.aspect),'맞춤']);
      let asp=o.aspect||null;
      const seg=UI.seg(ratios,o.aspect?String(ratios.find(r=>Math.abs(+r[0]-o.aspect)<.01)[0]):'free',function(v){
        asp=v==='free'?null:v==='orig'?base.width/base.height:+v; fitRect(); draw();
      });
      tools.appendChild(seg);
      const row2=el('div','crop-tools');
      row2.appendChild(UI.btn('⟲ 90°',()=>rotate(-1),'ghost sm'));
      row2.appendChild(UI.btn('⟳ 90°',()=>rotate(1),'ghost sm'));
      row2.appendChild(UI.btn('↔ 뒤집기',()=>flip(),'ghost sm'));
      if(alpha) row2.appendChild(UI.btn('투명 여백 떼기',()=>trimAlpha(),'ghost sm'));
      row2.appendChild(UI.btn('전체',()=>{ rect={x:0,y:0,w:base.width,h:base.height}; if(asp) fitRect(); draw(); },'ghost sm'));
      wrap.appendChild(tools); wrap.appendChild(row2);
      /* 프사: 크기(원본 픽셀 대비 확대율 — 100% = 사진 1픽셀이 프사 1픽셀) · 가로 · 세로 위치(50 = 가운데) */
      let sl=null;
      if(o.prof){
        const box=el('div','crop-sl'), REF=o.maxSide||512;
        const row=function(label,o2){ const r=el('div','crop-sl-r'); r.appendChild(el('span','lbl',label)); const s=UI.slider(o2); r.appendChild(s); box.appendChild(r); return s; };
        sl={
          z:row('크기',{min:5,max:800,step:1,unit:'%',value:100,def:100,onInput:v=>{ const f=REF*100/v/Math.max(rect.w,rect.h); let nw=rect.w*f, nh=rect.h*f;
            const mw=bx1()-bx0(), mh=by1()-by0(), g=Math.min(1,mw/nw,mh/nh); nw*=g; nh*=g;
            const cx=rect.x+rect.w/2, cy=rect.y+rect.h/2; rect={x:clamp(cx-nw/2,bx0(),bx1()-nw),y:clamp(cy-nh/2,by0(),by1()-nh),w:nw,h:nh}; seeAll(); draw(); }}),
          x:row('가로 위치',{min:-50,max:150,step:1,value:50,def:50,onInput:v=>{ rect.x=clamp(base.width/2-v/100*rect.w,bx0(),bx1()-rect.w); seeAll(); draw(); }}),
          y:row('세로 위치',{min:-50,max:150,step:1,value:50,def:50,onInput:v=>{ rect.y=clamp(base.height/2-v/100*rect.h,by0(),by1()-rect.h); seeAll(); draw(); }})
        };
        wrap.appendChild(box);
      }
      /* 슬라이더로 틀이 화면 밖으로 나가면 사진 · 틀이 다 보이게 물러선다 */
      function seeAll(){ const a=toS(rect.x,rect.y); if(a[0]>=4&&a[1]>=4&&a[0]+rect.w*view.k<=W-4&&a[1]+rect.h*view.k<=H-4) return;
        const x0=Math.min(0,rect.x), y0=Math.min(0,rect.y), x1=Math.max(base.width,rect.x+rect.w), y1=Math.max(base.height,rect.y+rect.h);
        const k=Math.min((W-40)/(x1-x0),(H-40)/(y1-y0)); view={k:k,x:W/2-(x0+x1)/2*k,y:H/2-(y0+y1)/2*k}; }
      function slSync(){ if(!sl) return; const REF=o.maxSide||512; sl.z.set(REF*100/Math.max(rect.w,rect.h)); sl.x.set((base.width/2-rect.x)/rect.w*100); sl.y.set((base.height/2-rect.y)/rect.h*100); }
      wrap.appendChild(el('div','crop-hint','틀 안을 끌면 옮기고, 모서리를 끌면 크기를 바꿉니다. 틀 밖을 끌면 사진이 움직이고, 휠 · 두 손가락으로 확대합니다.'+(alpha?' 투명 배경 사진은 틀을 사진 밖으로 넓혀 그림을 작게 담을 수 있어요.':'')));
      let done=false;
      const m=Modal.open({title:o.title||'사진 자르기',body:wrap,sticky:true,buttons:[{t:'취소'},{t:'이대로 쓰기',pri:true,fn:()=>{ done=true; finish(); }}],onClose:()=>{ if(!done) res(null); }});
      let rect={x:0,y:0,w:base.width,h:base.height}, view={k:1,x:0,y:0}, W=0,H=0, dpr=Math.min(2,window.devicePixelRatio||1);
      /* 투명 배경 사진은 틀을 사진 밖으로 넓힐 수 있다 — 넓힌 자리는 투명 배경 (프사에서 그림을 작게 담기) */
      const EXT=alpha?1.5:0;
      const bx0=()=>-EXT*base.width, by0=()=>-EXT*base.height, bx1=()=>base.width*(1+EXT), by1=()=>base.height*(1+EXT);
      /* 돌리기 · 뒤집기 기록: 지금 사진 = R^rotQ(F^flipQ(원본)) — 다음에 같은 배치로 다시 열 수 있게 */
      let rotQ=0, flipQ=false, started=false;
      function layout(){ const r=st.getBoundingClientRect(); W=r.width; H=r.height; cv.width=W*dpr; cv.height=H*dpr; fitView(); }
      function fitView(){ const k=Math.min((W-40)/base.width,(H-40)/base.height); view={k:k,x:(W-base.width*k)/2,y:(H-base.height*k)/2}; }
      function fitRect(){
        if(!asp){ return; }
        let w=base.width,h=w/asp; if(h>base.height){ h=base.height; w=h*asp; }
        rect={x:(base.width-w)/2,y:(base.height-h)/2,w:w,h:h};
      }
      function toS(x,y){ return [view.x+x*view.k,view.y+y*view.k]; }
      function draw(){
        const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
        if(alpha){ c.fillStyle='#2c2c2e'; for(let yy=0;yy<H;yy+=16) for(let xx=(yy/16%2)*16;xx<W;xx+=32) c.fillRect(xx,yy,16,16); }
        c.drawImage(base,view.x,view.y,base.width*view.k,base.height*view.k);
        const a=toS(rect.x,rect.y), rw=rect.w*view.k, rh=rect.h*view.k;
        c.fillStyle='rgba(0,0,0,.55)'; c.beginPath(); c.rect(0,0,W,H); c.rect(a[0],a[1],rw,rh); c.fill('evenodd');
        c.strokeStyle='rgba(255,255,255,.95)'; c.lineWidth=1.5; c.strokeRect(a[0],a[1],rw,rh);
        c.strokeStyle='rgba(255,255,255,.35)'; c.lineWidth=1; c.beginPath();
        for(let i=1;i<3;i++){ c.moveTo(a[0]+rw*i/3,a[1]); c.lineTo(a[0]+rw*i/3,a[1]+rh); c.moveTo(a[0],a[1]+rh*i/3); c.lineTo(a[0]+rw,a[1]+rh*i/3); }
        c.stroke();
        if(o.guide==='circle'||o.guide==='round'){
          /* 프사로 보이는 자리: 바깥 모서리는 옅게 가리고 흰 점선 */
          const shape=()=>{ c.beginPath(); if(o.guide==='circle') c.ellipse(a[0]+rw/2,a[1]+rh/2,rw/2,rh/2,0,0,Math.PI*2); else if(c.roundRect) c.roundRect(a[0],a[1],rw,rh,Math.min(rw,rh)*.28); else c.rect(a[0],a[1],rw,rh); };
          c.save(); c.beginPath(); c.rect(a[0],a[1],rw,rh); if(o.guide==='circle') c.ellipse(a[0]+rw/2,a[1]+rh/2,rw/2,rh/2,0,0,Math.PI*2); else if(c.roundRect) c.roundRect(a[0],a[1],rw,rh,Math.min(rw,rh)*.28);
          c.fillStyle='rgba(0,0,0,.32)'; c.fill('evenodd');
          shape(); c.setLineDash([6,5]); c.strokeStyle='rgba(255,255,255,.95)'; c.lineWidth=1.6; c.stroke(); c.restore();
        }
        c.fillStyle='#fff';
        handles().forEach(h=>{ c.beginPath(); c.arc(h[0],h[1],6,0,Math.PI*2); c.fill(); });
        slSync();
        st.setAttribute('data-crop',[rect.x/base.width,rect.y/base.height,rect.w/base.width,rect.h/base.height].map(v=>v.toFixed(4)).join(','));
        if(o.guide) st.setAttribute('data-guide',o.guide);
      }
      function handles(){ const a=toS(rect.x,rect.y), b=toS(rect.x+rect.w,rect.y+rect.h), mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2;
        return [[a[0],a[1],'nw'],[b[0],a[1],'ne'],[a[0],b[1],'sw'],[b[0],b[1],'se'],[mx,a[1],'n'],[mx,b[1],'s'],[a[0],my,'w'],[b[0],my,'e']]; }
      function rotate(d,quiet){
        const c=document.createElement('canvas'); c.width=base.height; c.height=base.width;
        const x=c.getContext('2d'); x.translate(c.width/2,c.height/2); x.rotate(d*Math.PI/2); x.drawImage(base,-base.width/2,-base.height/2);
        base=c; rotQ=(rotQ+d+4)%4; rect={x:0,y:0,w:base.width,h:base.height}; if(asp) fitRect(); if(quiet) return; fitView(); draw();
      }
      function flip(quiet){ const c=document.createElement('canvas'); c.width=base.width; c.height=base.height; const x=c.getContext('2d'); x.translate(c.width,0); x.scale(-1,1); x.drawImage(base,0,0); base=c;
        flipQ=!flipQ; rotQ=(4-rotQ)%4; if(quiet) return; draw(); }
      /* 지난 배치에서 시작: 뒤집고 → 돌리고 → 그 자리 틀 */
      if(o.start&&typeof o.start==='object'){
        try{
          const s0=o.start;
          if(s0.f) flip(true);
          for(let i=0;i<((s0.a|0)%4+4)%4;i++) rotate(1,true);
          const W0=base.width,H0=base.height, cl=(v,a,b)=>Math.max(a,Math.min(b,+v||0));
          const w=cl(s0.w,.01,1+2*EXT)*W0, h=cl(s0.h,.01,1+2*EXT)*H0;
          rect={x:cl(s0.x,-EXT,1)*W0,y:cl(s0.y,-EXT,1)*H0,w:w,h:h};
          rect.x=Math.min(rect.x,W0*(1+EXT)-rect.w); rect.y=Math.min(rect.y,H0*(1+EXT)-rect.h);
          started=true;
        }catch(e){ started=false; rect={x:0,y:0,w:base.width,h:base.height}; }
      }
      function trimAlpha(){ const b=alphaBounds(base,8); if(b){ rect={x:b.x,y:b.y,w:b.w,h:b.h}; asp=null; $$('button',seg).forEach((x,i)=>x.classList.toggle('on',ratios[i][0]==='free'));
        /* 틀을 바깥으로 넓힐 자리가 보이게 한 발 물러서서 */
        const k=Math.min((W-40)/(b.w*1.8),(H-40)/(b.h*1.8)); view={k:k,x:W/2-(b.x+b.w/2)*k,y:H/2-(b.y+b.h/2)*k}; draw(); } }
      const pts=new Map(); let act=null;
      on(st,'pointerdown',function(e){
        st.setPointerCapture(e.pointerId);
        const r=st.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
        pts.set(e.pointerId,{x:x,y:y});
        if(pts.size===2){ const p=Array.from(pts.values()); act={m:'pinch',d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),k:view.k,cx:(p[0].x+p[1].x)/2,cy:(p[0].y+p[1].y)/2,vx:view.x,vy:view.y}; return; }
        const hit=handles().find(h=>Math.hypot(h[0]-x,h[1]-y)<(e.pointerType==='mouse'?12:22));
        const a=toS(rect.x,rect.y);
        if(hit) act={m:'rs',h:hit[2],r:Object.assign({},rect)};
        else if(x>a[0]&&y>a[1]&&x<a[0]+rect.w*view.k&&y<a[1]+rect.h*view.k) act={m:'mv',x:x,y:y,r:Object.assign({},rect)};
        else act={m:'pan',x:x,y:y,vx:view.x,vy:view.y};
      });
      on(st,'pointermove',function(e){
        if(!pts.has(e.pointerId)||!act) return;
        const r=st.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
        pts.set(e.pointerId,{x:x,y:y});
        if(act.m==='pinch'){ const p=Array.from(pts.values()); if(p.length<2) return; const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y); const k=clamp(act.k*d/act.d,.05,20); view.x=act.cx-(act.cx-act.vx)*k/act.k; view.y=act.cy-(act.cy-act.vy)*k/act.k; view.k=k; draw(); return; }
        if(act.m==='pan'){ view.x=act.vx+(x-act.x); view.y=act.vy+(y-act.y); draw(); return; }
        if(act.m==='mv'){ rect.x=clamp(act.r.x+(x-act.x)/view.k,bx0(),bx1()-rect.w); rect.y=clamp(act.r.y+(y-act.y)/view.k,by0(),by1()-rect.h); draw(); return; }
        const ix=clamp((x-view.x)/view.k,bx0(),bx1()), iy=clamp((y-view.y)/view.k,by0(),by1()), R=act.r, h=act.h;
        let x0=R.x,y0=R.y,x1=R.x+R.w,y1=R.y+R.h;
        if(/w/.test(h)) x0=Math.min(ix,x1-8); if(/e/.test(h)) x1=Math.max(ix,x0+8);
        if(/n/.test(h)) y0=Math.min(iy,y1-8); if(/s/.test(h)) y1=Math.max(iy,y0+8);
        if(asp){
          let w=x1-x0,hh=y1-y0;
          if(h==='n'||h==='s') w=hh*asp; else hh=w/asp;
          if(/w/.test(h)) x0=x1-w; else x1=x0+w;
          if(/n/.test(h)) y0=y1-hh; else y1=y0+hh;
          if(x0<bx0()||y0<by0()||x1>bx1()||y1>by1()) return;
        }
        rect={x:x0,y:y0,w:x1-x0,h:y1-y0}; draw();
      });
      function up(e){ pts.delete(e.pointerId); if(pts.size<2&&act&&act.m==='pinch') act=null; if(!pts.size) act=null; }
      on(st,'pointerup',up); on(st,'pointercancel',up);
      on(st,'wheel',function(e){ e.preventDefault(); const r=st.getBoundingClientRect(); const k=view.k*Math.pow(1.0015,-e.deltaY); const cx=e.clientX-r.left, cy=e.clientY-r.top; view.x=cx-(cx-view.x)*k/view.k; view.y=cy-(cy-view.y)*k/view.k; view.k=k; draw(); },{passive:false});
      function finish(){
        const max=o.maxSide||2400;
        const s=o.prof?max/Math.max(rect.w,rect.h):Math.min(1,max/Math.max(rect.w,rect.h));   /* 프사: 늘 같은 크기로 — 크기 % 가 그대로 */
        const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(rect.w*s)); c.height=Math.max(1,Math.round(rect.h*s));
        c.getContext('2d').drawImage(base,-rect.x*s,-rect.y*s,base.width*s,base.height*s);   /* 틀이 사진 밖까지면 그 자리는 투명 */
        /* 투명 여백 자동 떼기는 틀을 손대지 않았을 때(사진 전체)만 — 틀로 일부러 담은 여백 · 넓힌 여백은 그대로 */
        const whole=Math.abs(rect.x)<=.5&&Math.abs(rect.y)<=.5&&Math.abs(rect.w-base.width)<=1&&Math.abs(rect.h-base.height)<=1;
        const out=o.trim&&alpha&&whole?trimCanvas(c,8):c;
        res({data:canvasOut(out,alpha),w:out.width,h:out.height,alpha:alpha,
          crop:{a:rotQ,f:flipQ,x:+(rect.x/base.width).toFixed(5),y:+(rect.y/base.height).toFixed(5),w:+(rect.w/base.width).toFixed(5),h:+(rect.h/base.height).toFixed(5)}});
      }
      requestAnimationFrame(()=>{ layout(); if(asp&&!started) fitRect(); draw(); });
    }));
  }
};

/* ---------- 사진 · 스티커 고르기 (목록에 추가 / 이번만) ---------- */
/* 올려 둔 사진 · 스티커 목록 — 하나씩 따로(lp:종류:id) 남겨, 기기끼리 · 깃헙 백업을 불러올 때 하나하나 합쳐진다.
   예전에는 목록 한 덩어리(lib:종류)라 다른 기기 목록이 더 새것이면 통째로 밀려 이 기기에서 올린 사진이 목록에서 빠졌다
   — 그 목록은 읽을 때마다 아직 없는 것만 옮겨 오고(지운 것은 지운 표시가 남아 되살아나지 않음), 예전 판이 읽게 계속 같이 적는다 */
const Lib={
  photos:[], stickers:[], m:{photos:{},stickers:{}},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){ const mm=k.match(/^lp:(photos|stickers):(.+)$/); if(mm&&items[k]) self.m[mm[1]][mm[2]]=items[k]; });
    ['photos','stickers'].forEach(function(kind){
      const L=items['lib:'+kind];
      if(L&&Array.isArray(L.ids)){
        const base=+L.t||Date.now();
        L.ids.forEach(function(id,i){ if(!id||self.m[kind][id]) return; const v={ct:base-i,t:Date.now()}; self.m[kind][id]=v; Store.set('lp:'+kind+':'+id,v); });
      }
      self.list(kind);
    });
  },
  list:function(kind){ const M=this.m[kind]; this[kind]=Object.keys(M).filter(id=>M[id]&&!M[id].del).sort((a,b)=>(M[b].ct||0)-(M[a].ct||0)); return this[kind]; },
  save:function(kind){ Store.set('lib:'+kind,{ids:this[kind],t:Date.now()}); },
  add:function(kind,id){ const M=this.m[kind]; if(M[id]&&!M[id].del) return; const v={ct:Date.now(),t:Date.now()}; M[id]=v; Store.set('lp:'+kind+':'+id,v); this.list(kind); this.save(kind); },
  remove:function(kind,id){ const v={del:true,t:Date.now()}; this.m[kind][id]=v; Store.set('lp:'+kind+':'+id,v); this.list(kind); this.save(kind); }
};
const PhotoPick={
  builtins:null,
  /* o:{title, kind:'photos'|'stickers', aspect, crop:'always'|'new'|'never', maxSide, trim} -> Promise<assetId|null> */
  open:function(o){
    o=o||{}; const kind=o.kind||'photos';
    return new Promise(function(res){
      const body=el('div');
      body.appendChild(el('p','hint',kind==='stickers'?'투명 배경 그림은 투명한 부분을 떼어 내고 그림만 씁니다.':'미리 골라 둔 사진에서 고르거나 새로 올리세요. 새로 올린 사진은 <b>목록에 추가</b>하거나 <b>이번만</b> 쓸 수 있습니다.')).style.marginBottom='10px';
      const grid=el('div','photo-grid'+(kind==='stickers'?' stk':''));
      body.appendChild(grid);
      let done=false;
      const m=Modal.open({title:o.title||(kind==='stickers'?'스티커 고르기':'사진 고르기'),body:body,onClose:()=>{ if(!done) res(null); }});
      function finish(id){ done=true; m.close(); res(id); }
      async function useExisting(id){
        if(o.crop==='always'){
          const r=await Crop.open(Assets.url(id),{aspect:o.aspect,maxSide:o.maxSide,trim:o.trim,prof:o.prof,guide:o.guide});
          if(!r) return;
          if(o.onSource) o.onSource(id,r.crop||null);      /* 자르기 전 사진(목록의 것) + 이번 배치 — 프사를 나중에 다시 고칠 때 그 자리에서 */
          finish(await Assets.add(r.data,{w:r.w,h:r.h}));
        } else finish(id);
      }
      /* 기본 사진: 드라이브 ‘먼백업 기본사진’ 폴더에서 맞춰 온 assets/stock (index.json) */
      let stockOn=false;
      async function paintStock(){
        grid.innerHTML='';
        const back=el('button','add','<b>‹</b>내 사진'); on(back,'click',()=>{ stockOn=false; paint(); }); grid.appendChild(back);
        let list=[];
        try{ list=await (await fetch('assets/stock/index.json',{cache:'no-cache'})).json(); }catch(e){}
        if(!stockOn) return;
        if(!list.length){ grid.appendChild(el('p','hint','아직 기본 사진이 없어요')); return; }
        list.forEach(function(x){
          const b=el('button'); b.innerHTML='<img alt="" loading="lazy" src="assets/stock/t/'+encodeURIComponent(x.id)+'.jpg">'; b.title=x.name||'';
          on(b,'click',async function(){
            busy(true,'사진을 불러오는 중…');
            let id=null;
            try{ const data=await readFile(await (await fetch('assets/stock/'+encodeURIComponent(x.id)+'.jpg')).blob()); id=await Assets.add(data,{w:x.w,h:x.h}); }
            catch(e){ toast('사진을 불러오지 못했습니다','warn'); }
            finally{ busy(false); }
            if(id) useExisting(id);
          });
          grid.appendChild(b);
        });
      }
      function paint(){
        grid.innerHTML='';
        const add=el('button','add','<b>＋</b>새로 올리기');
        on(add,'click',upload);
        grid.appendChild(add);
        if(kind==='photos'){ const sb=el('button','add','<b>'+ico('img',22)+'</b>기본 사진'); on(sb,'click',()=>{ stockOn=true; paintStock(); }); grid.appendChild(sb); }
        Lib[kind].forEach(function(id){
          const u=Assets.url(id); if(!u) return;
          const b=el('button'); b.innerHTML='<img alt="" src="'+u+'">';
          const x=el('span','x',gico('x','✕')); x.title='목록에서 빼기';
          on(x,'click',function(e){ e.stopPropagation(); Lib.remove(kind,id); paint(); });
          b.appendChild(x);
          on(b,'click',()=>useExisting(id));
          grid.appendChild(b);
        });
        if(kind==='stickers'){
          /* 기본 스티커: 트위모지 */
          EMOJI_BASIC.forEach(function(ch){
            const b=el('button','emo-b',esc(ch)); b.title='기본 스티커 '+ch;
            on(b,'click',()=>addEmoji(ch));
            grid.appendChild(b);
          });
        }
      }
      async function upload(){
        const f=await pickFile('image/*'); if(!f) return;
        let data=await readFile(f);
        let w=0,h=0,cropK=null;
        const orig=data;
        if(o.crop!=='never'){
          const r=await Crop.open(data,{aspect:o.aspect,maxSide:o.maxSide||2400,trim:kind==='stickers'||o.trim,title:kind==='stickers'?'스티커 다듬기':'사진 자르기',guide:o.guide,prof:o.prof});
          if(!r) return; data=r.data; w=r.w; h=r.h; cropK=r.crop;
        }else if(kind==='stickers'){
          const im=await loadImage(data); const c=trimCanvas(toCanvas(im,1600),8); data=c.toDataURL('image/png'); w=c.width; h=c.height;
        }
        const keep=await Modal.choice('이 사진을 어떻게 쓸까요?','',[
          {t:'목록에 추가하기',d:'다음에도 이 창에서 바로 고를 수 있습니다',v:'keep'},
          {t:'이번만 쓰기',d:'목록에는 넣지 않습니다',v:'once'}]);
        if(!keep) return;
        const id=await Assets.add(data,w?{w:w,h:h}:{});
        if(keep==='keep') Lib.add(kind,id);
        /* 프사: 자르기 전 사진도 (긴 변 1600 으로 줄여) 남겨 두어 나중에 「사진 고치기」 로 다시 넓게 자를 수 있게 */
        if(o.onSource&&o.crop!=='never'){ try{ const im=await loadImage(orig), c=toCanvas(im,1600); o.onSource(await Assets.add(canvasOut(c,hasAlpha(c),.92),{w:c.width,h:c.height}),cropK); }catch(e){} }
        finish(id);
      }
      /* 이모지: 입력하거나 고르면 트위모지로 그려서 스티커로 */
      async function addEmoji(ch){
        busy(true,'이모지를 그리는 중…');
        try{ const c=await Emoji.render(ch,720); const id=await Assets.add(c.toDataURL('image/png'),{w:c.width,h:c.height}); finish(id); }
        catch(e){ toast('이모지를 그리지 못했습니다','warn'); }
        finally{ busy(false); }
      }
      if(kind==='stickers'){
        Emoji.load();
        const es=el('div','emo');
        es.appendChild(el('div','cp-lbl','이모지 (트위모지)'));
        const row=el('div','row');
        const inp=el('input','tx'); inp.placeholder='이모지를 입력하거나 붙여넣기  🙂'; inp.spellcheck=false;
        const go=UI.btn('넣기',()=>{ const v=inp.value.trim(); if(v) addEmoji(v); },'primary');
        on(inp,'keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); go.click(); } });
        row.appendChild(inp); row.appendChild(go); es.appendChild(row);
        const eg=el('div','emo-grid');
        EMOJI_MORE.forEach(function(ch){ const b=el('button',null,esc(ch)); b.title=ch; on(b,'click',()=>addEmoji(ch)); eg.appendChild(b); });
        es.appendChild(eg);
        body.appendChild(es);
      }
      paint();
    });
  }
};

/* 화면 설정: 메뉴 글자 크기 · 여백 · 단추 크기 (%) — app.css 의 px 값을 그 비율로 바꿔 쓴다.
   그림(.mm- · .L-)과 텍스트 결과 글(.tx-doc · .tx-src)은 건드리지 않는다. 이 기기에만 저장 */
const UIScale={
  key:'mm.ui', orig:new Map(),
  get:function(){ let o={}; try{ o=JSON.parse(localStorage.getItem(this.key)||'{}')||{}; }catch(e){} return {fs:+o.fs||100,pad:+o.pad||100,btn:+o.btn||100}; },
  set:function(k,v){ const o=this.get(); o[k]=+v; try{ localStorage.setItem(this.key,JSON.stringify(o)); }catch(e){} this.apply(); },
  reset:function(){ try{ localStorage.removeItem(this.key); }catch(e){} this.apply(); },
  sheet:function(){ return Array.prototype.find.call(document.styleSheets,s=>/app\.css/.test(s.href||'')); },
  apply:function(){
    const sh=this.sheet(); if(!sh) return;
    let rules; try{ rules=sh.cssRules; }catch(e){ return; }
    const o=this.get(), K={fs:o.fs/100,pad:o.pad/100,btn:o.btn/100}, self=this;
    const SKIP=/\.mm-|\.L-|\.tx-doc|\.tx-src|:root|^html|^body$/, BTN=/button|\.btn|\.chip|\.seg|\.tb\b|\.pill|\.pchip|\.ico\b|\.sec-h|\.bgc\b|\.szx-b/;
    const PAD=['padding','padding-top','padding-right','padding-bottom','padding-left','margin','margin-top','margin-right','margin-bottom','margin-left','gap','row-gap','column-gap'];
    const BT=['height','min-height','width','min-width'];
    const walk=function(list){
      Array.prototype.forEach.call(list,function(r){
        if(r.cssRules&&!r.selectorText){ walk(r.cssRules); return; }
        if(!r.style||!r.selectorText||SKIP.test(r.selectorText)) return;
        const isB=BTN.test(r.selectorText);
        const props=[['font-size',K.fs]].concat([['line-height',isB?K.btn:K.fs]],PAD.map(p=>[p,K.pad]),isB?BT.map(p=>[p,K.btn]):[]);
        let m=self.orig.get(r);
        props.forEach(function(pk){
          const p=pk[0];
          if(!m){ m={}; self.orig.set(r,m); }
          if(!(p in m)) m[p]=[r.style.getPropertyValue(p),r.style.getPropertyPriority(p)];
          const ov=m[p][0]; if(!ov||ov.indexOf('px')<0) return;
          if((p==='width'||p==='min-width')&&/\b(\d{3,})px/.test(ov)) return;   /* 넓은 상자 폭은 그대로 */
          const nv=pk[1]===1?ov:ov.replace(/(-?\d*\.?\d+)px/g,(x,n)=>(+(n*pk[1]).toFixed(2))+'px');
          if(r.style.getPropertyValue(p)!==nv) r.style.setProperty(p,nv,m[p][1]);
        });
      });
    };
    walk(rules);
  }
};

/* ============================================================
   STATE — 설정 · 캐릭터 · 지금 문서 · 되돌리기 · 자동 저장
   ============================================================ */
const DEFAULT_SITES=['https://crack.wrtn.ai/*','https://rofan.ai/*','https://*.rofan.ai/*','https://zeta-ai.io/*','https://babechat.ai/*',
  'https://character.ai/*','https://janitorai.com/*','https://teapotchat.com/*'];
/* 예전 기본 사이트에 있던 범용 AI — 확장앱이 켜지지 않게 저장된 목록에서도 한 번 뺀다 */
const DROP_SITES=/^https:\/\/(chatgpt\.com|claude\.ai|gemini\.google\.com)\//;
const SETTINGS0={
  defaultTheme:'plain', favs:['plain','novel','kakao','photo','log'], scale:2, fmt:'auto', author:'',
  parse:{fmt:'auto',mode:'auto',lines:'line',thought:true,details:'keep',ooc:true,rules:[],seps:[]},
  hlColors:['#FFE25A','#A8F0C6','#FFC2D6','#BFE0FF','#E2CCFF'],
  askPhoto:true,
  skins:{chat:[],memo:[],print:[]},      /* 내가 저장한 색 조합(채팅 · 메모 · 판화) */
  ext:{enabled:true,quickTheme:'',quickPick:true,favList:[],quickScale:2,labelLook:'auto',lookV:1,txQuick:null,sites:DEFAULT_SITES.slice(),siteUrl:'https://sung-undarum.github.io/Mongmongup/',labels:{quick:true,text:true,edit:true,site:true,range:true}}
};
let Settings=clone(SETTINGS0);
const Set_={
  load:function(items){ if(items.settings&&!items.settings.del) Settings=merge(SETTINGS0,items.settings); },
  save:debounce(function(){ favListSync(); Settings.t=Date.now(); Store.set('settings',Settings); },300),
  set:function(path,v){ setPath(Settings,path,v); this.save(); }
};

/* 예시로 배운 읽는 방법(설정에 남아 기기끼리 같이 간다) — 이미지 발췌 · 텍스트 발췌 둘 다 읽는다 */
function readRules(){ try{ const L=Settings.parse&&Settings.parse.rules; return Array.isArray(L)?L.filter(r=>r&&r.head):[]; }catch(e){ return []; } }
/* 글에서 배워 기억해 둔 이름 구분 기호(따옴표 대사가 뒤따른 적이 있는 것) — 다음 글에서도 처음부터 */
function readSeps(){ try{ const L=Settings.parse&&Settings.parse.seps; return Array.isArray(L)?L.filter(s=>typeof s==='string'&&s&&s.length<=2&&!/^[\p{Cf}\p{M}\p{Z}⠀ㅤᅟᅠﾠ]+$/u.test(s)):[]; }catch(e){ return []; } }
function rememberSeps(add){
  const L=readSeps(), n=(add||[]).filter(s=>typeof s==='string'&&s&&s.length<=2&&L.indexOf(s)<0);
  if(!n.length||(typeof ENV!=='undefined'&&ENV.offscreen)) return false;
  Set_.set('parse.seps',L.concat(n).slice(-24)); PCache.k='';
  if(typeof paintLearnSeps==='function') setTimeout(()=>paintLearnSeps(),0);
  return true;
}
function rulesSig(L){ return L&&L.length?hash(JSON.stringify(L.map(r=>[r.head,r.pre,r.post,r.gloss]))):''; }
function saveRules(L){
  Set_.set('parse.rules',L); PCache.k='';
  scheduleRender();
  if(typeof TX!=='undefined'&&TX.st&&typeof txRunSoon==='function') txRunSoon();
}
/* 확장앱이 볼 수 있게: ★ 테마의 이름 목록 (확장앱 쪽에는 테마 정의가 없다) */
function favListSync(){
  try{
    const all=Themes.all(), L=Settings.favs.map(id=>all.find(t=>t.id===id)).filter(Boolean).map(t=>({id:t.id,name:t.name}));
    if(JSON.stringify(L)===JSON.stringify(Settings.ext.favList||[])) return false;
    Settings.ext.favList=L; return true;
  }catch(e){ return false; }
}
const Chars={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('char:')!==0) return;
      const v=items[k], id=k.slice(5);
      if(!v||v.del) delete self.map[id]; else self.map[id]=v;
    });
    PCache.k='';
  },
  list:function(){ return Object.keys(this.map).map(k=>this.map[k]).sort((a,b)=>(a.ct||0)-(b.ct||0)); },
  known:function(){ return this.list().map(c=>({id:c.id,name:c.name,aliases:c.aliases||[]})).filter(c=>c.name); },
  sig:function(){ return hash(this.list().map(c=>c.name+'/'+(c.aliases||[]).join(',')).join('|')); },
  find:function(name){ const k=matchName(name,this.known()); return k?this.map[k.id]:null; },
  hasUser:function(){ return this.list().some(c=>c.role==='user'); },
  save:function(c){ c.t=Date.now(); this.map[c.id]=c; PCache.k=''; return Store.set('char:'+c.id,c); },
  add:function(o){
    o=o||{};
    /* 이름이 같은 프로필이 이미 있으면 새로 만들지 않고 그 프로필에 (비어 있던 값만 채워) 얹는다 */
    if(o.name&&!o.force){
      const k=matchName(o.name,this.known(),true), old=k&&this.map[k.id];
      if(old){
        Object.keys(o).forEach(function(f){ if(f==='id'||f==='ct'||f==='name') return; const v=o[f]; if(f==='aliases'){ const al=(old.aliases||[]).slice(); (v||[]).forEach(a=>{ if(a&&norm(a)!==norm(old.name)&&!al.some(x=>norm(x)===norm(a))) al.push(a); }); old.aliases=al; } else if(v!==undefined&&v!==''&&v!==null) old[f]=v; });
        this.save(old); return old;
      }
    }
    delete o.force;
    const c=Object.assign({id:'c'+uid(6),name:'',aliases:[],avatar:'',color:'',role:'char',ct:Date.now()},o); this.save(c); return c;
  },
  remove:function(id){ delete this.map[id]; PCache.k=''; return Store.set('char:'+id,{del:true,t:Date.now()}); }
};

/* 내가 저장한 색 조합(채팅 · 메모 · 판화) — 하나씩 따로(skin:id) 남겨, 기기끼리 · 깃헙 백업을 불러올 때 하나하나 합쳐진다.
   예전에는 설정 한 덩어리(Settings.skins)에 있어서, 다른 기기 설정이 더 새것이면 통째로 밀려 저장한 색이 사라졌다
   — 그 목록은 읽을 때마다 아직 없는 것만 옮겨 온다(지운 것은 지운 표시가 남아 되살아나지 않음) */
const Skins={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){ if(k.indexOf('skin:')!==0) return; const v=items[k]; if(v) self.map[k.slice(5)]=v; });
    this.migrate();
  },
  migrate:function(){
    const old=(typeof Settings!=='undefined'&&Settings.skins)||{}, self=this, now=Date.now(); let i=0;
    ['chat','memo','print'].forEach(function(kind){
      (Array.isArray(old[kind])?old[kind]:[]).forEach(function(s){
        if(!s||!s.id||self.map[s.id]) return;
        const v=Object.assign({},s,{kind:kind,ct:now-100000+(i++),t:now});
        self.map[s.id]=v; Store.set('skin:'+s.id,v);
      });
    });
  },
  list:function(kind){ const M=this.map; return Object.keys(M).map(k=>M[k]).filter(s=>s&&!s.del&&s.kind===kind).sort((a,b)=>(a.ct||0)-(b.ct||0)); },
  add:function(kind,o){ const v=Object.assign({id:'k'+uid(6),kind:kind,ct:Date.now()},o||{},{t:Date.now()}); this.map[v.id]=v; Store.set('skin:'+v.id,v); return v; },
  remove:function(id){ const v={del:true,t:Date.now()}; this.map[id]=v; Store.set('skin:'+id,v); }
};

/* 한 번만: 기본 테마를 ‘기본(붙여넣은 그대로)’으로, 즐겨찾기 맨 앞에도 */
function settingsMigrate(){
  let ch=false;
  if(Settings.ext&&Settings.ext.sitesV!==1){ Settings.ext.sitesV=1; if(Array.isArray(Settings.ext.sites)) Settings.ext.sites=Settings.ext.sites.filter(s=>!DROP_SITES.test(String(s))); ch=true; }
  if(Settings.defV!==2){
    Settings.defV=2;
    if(!Settings.defaultTheme||Settings.defaultTheme==='novel') Settings.defaultTheme='plain';
    if(Settings.favs.indexOf('plain')<0) Settings.favs.unshift('plain');
    ch=true;
  }
  /* 확장앱 라벨 색: 예전 기본 ‘어둡게’ → ‘자동’(페이지 배경이 밝으면 흰 라벨, 어두우면 어두운 라벨). 흰색을 골라 둔 것은 그대로 */
  if(Settings.ext&&Settings.ext.lookV!==1){ Settings.ext.lookV=1; if(Settings.ext.labelLook!=='light') Settings.ext.labelLook='auto'; ch=true; }
  return ch;
}
/* 문서에는 읽는 방법 옵션만 — 배운 규칙(rules)은 설정 하나에서 읽는다 */
function docParse(){ const p=clone(Settings.parse); delete p.rules; delete p.seps; return p; }
function newDoc(raw){
  return {v:1,id:'d'+uid(6),title:'',raw:raw||'',theme:Settings.defaultTheme||'plain',
    parse:docParse(),bov:{},marks:[],breaks:[],boxBreaks:[],stickers:[],photos:{},mainPhoto:'',photoT:{},photoAdj:{},rgnT:{},panels:[],chatMe:'',t:Date.now()};
}
const S={
  doc:null, page:0, pages:1,
  ui:{tab:'content',editTheme:false,mark:null,hlColor:0,split:false,guide:false,sel:null,panel:null,boxDrag:false}
};
function TH(){ return Themes.eff(S.doc.theme); }

/* ---------- 되돌리기 ---------- */
const Hist={
  past:[], fut:[], cur:null, max:80,
  snap:function(){ return JSON.stringify({doc:S.doc,ov:Themes.ov[S.doc.theme]||{}}); },
  reset:function(){ this.past=[]; this.fut=[]; this.cur=this.snap(); this.ui(); },
  commit:debounce(function(){
    const s=Hist.snap(); if(s===Hist.cur) return;
    if(Hist.cur) Hist.past.push(Hist.cur);
    if(Hist.past.length>Hist.max) Hist.past.shift();
    Hist.cur=s; Hist.fut=[]; Hist.ui();
  },350),
  apply:function(s){
    const o=JSON.parse(s); S.doc=o.doc; Themes.ov[S.doc.theme]=o.ov||{}; Themes._persistOv(S.doc.theme);
    this.cur=s; saveDoc(); refreshAll();
  },
  undo:function(){ this.commit.flush(); if(!this.past.length) return; this.fut.push(this.cur); this.apply(this.past.pop()); this.ui(); },
  redo:function(){ if(!this.fut.length) return; this.past.push(this.cur); this.apply(this.fut.pop()); this.ui(); },
  ui:function(){ const p=!this.past.length, f=!this.fut.length; ['#btnUndo','#btnUndoM'].forEach(s=>{ const n=$(s); if(n) n.disabled=p; }); ['#btnRedo','#btnRedoM'].forEach(s=>{ const n=$(s); if(n) n.disabled=f; }); }
};

const saveDoc=debounce(function(){ if(S.doc&&!ENV.offscreen){ Store.set('local:doc',S.doc); if(typeof XHist!=='undefined') XHist.touch(); } },400);
/* 문서를 고치는 길은 하나 */
function change(fn,o){
  o=o||{};
  fn(S.doc);
  S.doc.t=Date.now();
  saveDoc();
  if(o.hist!==false) Hist.commit();
  if(o.render!==false) scheduleRender();
  if(o.panes) refreshPanes(o.panes);
}
function setOv(path,val,live){
  Themes.setOv(S.doc.theme,path,val);
  Hist.commit();
  scheduleRender();
  if(!live) refreshOvNote();
}
let renderQ=0;
function scheduleRender(){ if(renderQ) return; renderQ=requestAnimationFrame(function(){ renderQ=0; if(typeof Preview!=='undefined'&&!ENV.offscreen) Preview.render(); }); }

/* ============================================================
   PREVIEW — 무대: 미리보기 · 손잡이 · 나누기 · 마크 · 아래 막대
   ============================================================ */
const Preview={
  scale:1, page:null, wrap:null, ovl:null, th:null, lastSig:'',
  render:function(){
    const host=$('#pageHost'); if(!host) return;
    if(typeof MarkBar!=='undefined'&&MarkBar.el&&!this.drag&&!MarkBar.keep) MarkBar.hide();
    const doc=S.doc;
    const bb=$('#bgBar'); if(bb&&bb.hidden===!!doc.raw.trim()) bgBar();
    else if(bb&&!bb.hidden){ const rs=$('.reset',bb), m=themeTouched(doc,doc.theme); if(!!rs!==m) bgBar(); }
    /* 끄는 중(사진 창 · 테마 글상자)일 때만 장만 바꿔 끼운다 — 글 옮기기 중에는 손잡이도 새 장에 맞춰 다시 만든다 */
    const dragging=this.drag&&!S.ui.rgn&&this.page&&this.wrap&&this.wrap.parentNode===host;
    if(!dragging){ host.innerHTML=''; this.page=null; }
    if(!doc.raw.trim()){ host.innerHTML=''; this.page=null; this.drag=null; this.empty(host); this.under(); return; }
    let th=TH();
    if(S.ui.split) th=merge(th,{page:{h:0}});
    this.th=th;
    const r=renderDoc(doc,th,{one:S.ui.split,only:S.ui.split?0:S.page,markEdit:!!S.ui.mark});
    S.pages=r.count;
    if(S.page>=S.pages){ S.page=S.pages-1; return this.render(); }
    const page=r.pages[0]; if(!page) return;
    if(dragging){
      this.wrap.replaceChild(page,this.page); this.page=page; this.ctx=r.ctx;
      placeRegion(page);
      this.fit(); if(this.drag.update) this.drag.update(); return;
    }
    this.page=page; this.ctx=r.ctx;
    const wrap=el('div','pagewrap'); wrap.appendChild(page);
    const ovl=el('div','ovl');
    host.appendChild(wrap); host.appendChild(ovl);
    this.wrap=wrap; this.ovl=ovl;
    this.under();
    placeRegion(page);
    this.fit();
    this.overlays();
    Fonts.load(fontKeys(th),page.textContent).then(()=>{ if(this.page===page){ placeRegion(page); this.fit(); this.overlays(); } });
    $$('img',page).forEach(im=>{ if(!im.complete) im.onload=()=>{ if(this.page===page){ this.fit(); this.overlays(); } }; });
  },
  empty:function(host){
    const d=el('div','empty-stage');
    d.innerHTML='<div class="big">발췌할 글을 붙여넣으세요</div>AI 채팅에서 긁어 온 대화 · 지문 · HTML 을 왼쪽 <b>내용</b> 칸에 넣으면 기본 테마로 바로 그려집니다.<br><br>';
    const row=el('div','row'); row.style.justifyContent='center';
    row.appendChild(UI.btn(ico('paste')+'붙여넣기',()=>pasteFromClipboard(),'primary'));
    row.appendChild(UI.btn('예시로 보기',()=>loadSample(),'ghost'));
    d.appendChild(row);
    host.style.width=''; host.style.height='';
    host.appendChild(d);
  },
  fit:function(){
    const page=this.page; if(!page) return;
    const vp=$('#viewport'), host=$('#pageHost');
    const pw=page.offsetWidth, ph=page.offsetHeight;
    const mobile=innerWidth<=860;
    const cs=getComputedStyle(vp);
    const aw=vp.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    const ub=$('#underbar'), ubh=ub&&vp.contains(ub)?ub.offsetHeight:0;
    const ah=vp.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-ubh;
    let s=Math.min(1,aw/pw);
    if(ph*s>ah&&ph/pw<2.2) s=Math.min(s,ah/ph);
    s=Math.max(.05,s);
    this.fitScale=s;
    if(S.ui.zoom) s=S.ui.zoom;
    if(this.drag&&this.drag.keepScale&&this.scale) s=this.scale;
    this.scale=s;
    this.wrap.style.transform='scale('+s+')'; this.wrap.style.transformOrigin='0 0'; this.wrap.style.width=pw+'px';
    host.style.width=Math.floor(pw*s)+'px'; host.style.height=Math.floor(ph*s)+'px';
    this.ovl.style.width=host.style.width; this.ovl.style.height=host.style.height;
    this.zoomUi();
    this.zbPlace();
  },
  /* 넓은 화면의 배율 막대: 미리보기 장 바로 아래 (보이는 칸 안으로, 도구함과 겹치지 않게) */
  zbPlace:function(){
    this.ubAvoid();
    const zb=this._zb||(this._zb=$('#zoomBar')), stg=$('#stage'), host=$('#pageHost');
    if(!zb||!stg||!host||zb.parentNode!==stg||zb.hidden) return;
    const sr=stg.getBoundingClientRect(), hr=host.getBoundingClientRect(), vp=$('#viewport').getBoundingClientRect();
    const dock=$('#toolDock'), dr=dock&&dock.offsetHeight?dock.getBoundingClientRect():null;
    let top=hr.bottom-sr.top+10;
    /* 미리보기 아래 화자 칩 줄과 겹치면 그 줄 아래로 */
    const ub=$('#underbar'), zl=sr.right-12-zb.offsetWidth;
    if(ub&&ub.children.length){
      let T=1e9,Rr=-1e9,B=-1e9;
      Array.prototype.forEach.call(ub.querySelectorAll('*'),function(n){
        if(n.children.length) return;
        const q=n.getBoundingClientRect(); if(!q.width||!q.height) return;
        T=Math.min(T,q.top); Rr=Math.max(Rr,q.right); B=Math.max(B,q.bottom);
      });
      if(Rr>zl-6&&B>sr.top+top-2&&T<sr.top+top+zb.offsetHeight+2) top=B-sr.top+8;
    }
    const minTop=dr?dr.bottom-sr.top+8:8, maxTop=Math.min(vp.bottom,sr.bottom)-sr.top-zb.offsetHeight-8;
    top=Math.max(minTop,Math.min(top,maxTop));
    zb.style.top=Math.round(top)+'px';
  },
  /* 폰: 미리보기 아래 화자 칩 줄이 바닥의 배율 줄과 겹치지 않게 — 칩 줄을 그 왼쪽까지만 */
  ubAvoid:function(){
    const u=$('#underbar'), zr=$('#zoomRow'); if(!u||!zr) return;
    let pr='';
    if(innerWidth<=860){
      const r=zr.getBoundingClientRect();
      if(r.width){ const need=Math.ceil(u.getBoundingClientRect().right-(r.left-8)); if(need>0) pr=need+'px'; }
    }
    if(u.style.paddingRight!==pr) u.style.paddingRight=pr;
  },
  /* 배율: 슬라이더 · − + · 맞춤 (넓은 화면은 왼쪽 아래, 폰은 미리보기 아래) */
  zoomUi:function(){
    const z=this._zb||(this._zb=$('#zoomBar')); if(!z) return;
    const pct=Math.round((this.scale||1)*100);
    if(z._pct===pct&&z.childNodes.length&&z._fit===!S.ui.zoom) return;
    z._pct=pct; z._fit=!S.ui.zoom;
    if(z._dragging){ const v=$('.zv',z); if(v) v.textContent=pct+'%'; return; }
    z.innerHTML='';
    const hp=$('#histPill');
    if(!this.page){ z.hidden=true; if(hp) hp.hidden=true; return; }
    z.hidden=false; if(hp) hp.hidden=innerWidth>860;
    const set=v=>{ S.ui.zoom=clamp(Math.round(v)/100,.1,3); Preview.fit(); Preview.overlays(); };
    const mn=el('button','zb',gico('minus','−')); mn.title='작게'; on(mn,'click',()=>set(pct-10));
    const tr=el('input','zr'); tr.type='range'; tr.min=10; tr.max=300; tr.step=5; tr.value=pct; tr.setAttribute('aria-label','미리보기 배율');
    on(tr,'input',()=>{ z._dragging=true; set(+tr.value); });
    on(tr,'change',()=>{ z._dragging=false; z._pct=-1; Preview.zoomUi(); });
    const pl=el('button','zb',gico('plus','+')); pl.title='크게'; on(pl,'click',()=>set(pct+10));
    const v=el('span','zv',pct+'%');
    const fit=el('button','zf'+(S.ui.zoom?'':' on'),'맞춤'); fit.title='화면에 맞추기'; on(fit,'click',()=>{ S.ui.zoom=null; Preview.fit(); Preview.overlays(); });
    if(innerWidth<=860){
      /* 폰: − 배율 + — 배율 글자를 누르면 맞춤 */
      const vb=el('button','zv'+(S.ui.zoom?'':' fit'),pct+'%'); vb.title='누르면 화면에 맞춤'; on(vb,'click',()=>{ S.ui.zoom=null; Preview.fit(); Preview.overlays(); });
      [pl,vb,mn].forEach(n=>z.appendChild(n)); z.classList.add('mini'); return;
    }
    z.classList.remove('mini');
    [mn,tr,pl,v,fit].forEach(n=>z.appendChild(n));
  },
  /* 페이지 좌표 사각형 (요소) */
  rectOf:function(n){
    const pr=this.page.getBoundingClientRect(), r=n.getBoundingClientRect(), s=this.scale;
    return {x:(r.left-pr.left)/s,y:(r.top-pr.top)/s,w:r.width/s,h:r.height/s};
  },
  toPage:function(cx,cy){ const pr=this.page.getBoundingClientRect(); return {x:(cx-pr.left)/this.scale,y:(cy-pr.top)/this.scale}; },
  place:function(n,x,y,w,h){ const s=this.scale; n.style.left=(x*s)+'px'; n.style.top=(y*s)+'px'; if(w!=null) n.style.width=(w*s)+'px'; if(h!=null) n.style.height=(h*s)+'px'; },
  overlays:function(){
    const o=this.ovl; if(!o||!this.page) return;
    /* 글상자를 끌거나 폭을 바꾸는 손가락이 아직 닿아 있으면 그 손잡이를 다시 만들지 않는다 (끊기지 않게) */
    if(S.ui.rgn&&(this._rz||this._rgnSt)&&o.querySelector('.rgn-edit')) return;
    o.innerHTML='';
    const pw=this.page.offsetWidth, ph=this.page.offsetHeight;
    if(S.ui.guide||S.ui.editTheme&&S.ui.guide!==false&&S.ui.guideAuto) this.guides();
    if(S.ui.split){ this.cuts(); return; }
    if(S.ui.mark) return;
    document.body.classList.toggle('m-edit',!!(S.ui.pageEdit||S.ui.panel||S.ui.rgn));
    if(S.ui.pageEdit){ this.pageEdit(); return; }
    if(S.ui.colEdit&&!(+TH().text.cols>1&&/^(prose|log)$/.test(TH().layout))) S.ui.colEdit=false;
    if(S.ui.colEdit){ this.colEdit(o); return; }
    if(S.ui.inl){ this.inlEdit(); return; }
    if(S.ui.rgn){ this.rgnEdit(); return; }
    if(S.ui.ttl){ this.ttlEdit(); return; }
    const busyEdit=S.ui.panel||S.ui.sel;
    /* 모서리 + : 사진 창 더하기 — ‘사진 추가’를 눌렀을 때만 */
    if(!busyEdit&&S.ui.addPhoto&&!S.ui.addInl){
      [['top',pw/2,0],['bottom',pw/2,ph],['left',0,ph/2],['right',pw,ph/2]].forEach(function(e){
        const b=el('button','edge-add',gico('plus','+')); b.title={top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'}[e[0]]+'에 사진 창 더하기';
        const off=(innerWidth<=860?4:22)/Preview.scale;
        const x=e[1]+(e[0]==='left'?-off:e[0]==='right'?off:0), y=e[2]+(e[0]==='top'?-off:e[0]==='bottom'?off:0);
        b.style.left=(x*Preview.scale-14)+'px'; b.style.top=(y*Preview.scale-14)+'px';
        on(b,'click',()=>addPanel(e[0]));
        o.appendChild(b);
      });
    }
    /* 빈 사진 자리 */
    $$('[data-empty]',this.page).forEach(function(n){
      if(S.ui.panel) return;
      const r=Preview.rectOf(n), b=el('button','tool','<svg viewBox="0 0 24 24">'+ICONS.img+'</svg>사진 고르기');
      b.style.position='absolute';
      o.appendChild(b);
      const bw=b.offsetWidth, bh=b.offsetHeight;
      if(n.getAttribute('data-slot')){
        /* 배경 사진은 글 위를 가리지 않게 오른쪽 위 모서리에 */
        b.style.left=Math.max(4,(r.x+r.w)*Preview.scale-bw-10)+'px'; b.style.top=Math.max(4,r.y*Preview.scale+10)+'px';
      }else{
        b.style.left=Math.max(4,(r.x+r.w/2)*Preview.scale-bw/2)+'px'; b.style.top=Math.max(4,(r.y+r.h/2)*Preview.scale-bh/2)+'px';
      }
      on(b,'click',()=>choosePhoto(n.getAttribute('data-slot')?'slot:bg':n.getAttribute('data-panel')));
    });
    if(!busyEdit&&S.ui.addPhoto){
      if(S.ui.addInl) this.inlAdds(o); else this.inlStart(o,pw,ph);
      this.inlBars(o);
    }
    if(S.ui.panel) this.panelEdit();
    if(S.ui.sel) this.handles();
    if(S.ui.editTheme&&!S.ui.sel&&!S.ui.panel) this.boxDrag();
    this.overflow();
  },
  /* 여러 단(2단 펼침 등): 단을 끊을 자리 — 문단 사이마다 ‘여기서 다음 단’, 끊은 자리를 다시 누르면 풀린다.
     이 장에서 끊을 수 있는 곳은 단 수 - 1 곳 (2단이면 한 곳 — 다른 자리를 누르면 그리로 옮긴다) */
  colEdit:function(o){
    const pg=this.page, sc=Preview.scale, cols=+TH().text.cols||2;
    const flow=$('.mm-flow.cols',pg);
    const rows=[];
    if(flow) Array.prototype.forEach.call(flow.children,function(n){
      const k=n.getAttribute('data-k'); if(!k) return;
      const r=Preview.rectOf(n), p=rows[rows.length-1];
      if(p&&p.k===k){ p.b=Math.max(p.b,r.y+r.h); return; }
      rows.push({k:k,n:n,x:r.x,w:r.w,t:r.y,b:r.y+r.h});
    });
    const keys=rows.map(r=>r.k), br=(S.doc.colBr||[]).filter(k=>keys.indexOf(k)>=0);
    const setBr=function(next){
      change(function(d){ const other=(d.colBr||[]).filter(k=>keys.indexOf(k)<0); const all=other.concat(next); if(all.length) d.colBr=all; else delete d.colBr; });
      bgBar();
    };
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1], c=rows[j];
      const forced=c.n.getAttribute('data-colbr')==='1', newCol=c.x>a.x+10;
      const y=newCol?c.t-12:(a.b+c.t)/2;
      /* 작은 화면에서 문단마다 큰 알약이 겹치지 않게: 평소엔 줄 끝 작은 점만, 끊은 자리 · 지금 넘어가는 자리만 글씨 */
      const g=el('button','col-gap'+(forced?' on':newCol?' auto':' dot'),'<i></i><b>'+(forced?'여기서 다음 단 ✕':newCol?'지금 여기서 넘어감':'')+'</b>');
      g.title=forced?'누르면 이 자리 끊기를 풀어요 (고르게 나눔)':'이 문단부터 다음 단으로';
      g.style.left=(c.x*sc)+'px'; g.style.width=(c.w*sc)+'px'; g.style.top=(y*sc-(forced||newCol?12:8))+'px';
      on(g,'click',function(){
        if(forced){ setBr(br.filter(k=>k!==c.k)); return; }
        let nb=br.filter(k=>k!==c.k);
        while(nb.length>=cols-1){   /* 끊을 곳이 꽉 찼으면 가장 가까운 끊기를 옮긴다 */
          const ci=keys.indexOf(c.k); let bi=0, bd=1e9;
          nb.forEach((k,i)=>{ const dd=Math.abs(keys.indexOf(k)-ci); if(dd<bd){ bd=dd; bi=i; } });
          nb.splice(bi,1);
        }
        nb.push(c.k); nb.sort((x,y)=>keys.indexOf(x)-keys.indexOf(y));
        setBr(nb);
      });
      o.appendChild(g);
    }
    const bar=el('div','pnl-bar col-bar');
    bar.appendChild(el('span','pnl-hint',flow&&rows.length>1?(br.length?'이 장: 직접 끊음 '+br.length+'곳':'이 장: 고르게 나눔')+' — 문단 사이 ＋ 를 누르세요':'이 장은 나눌 문단이 없어요'));
    const au=el('button',null,'고르게'); au.title='이 장의 단 끊기를 풀고 자동으로 고르게 나누기'; au.disabled=!br.length;
    on(au,'click',()=>setBr([]));
    const dn=el('button','pri','완료'); on(dn,'click',()=>{ S.ui.colEdit=false; Preview.overlays(); bgBar(); });
    bar.appendChild(au); bar.appendChild(dn);
    o.appendChild(bar);
    bar.style.left=Math.max(6,(pg.offsetWidth*sc-bar.offsetWidth)/2)+'px'; bar.style.top='8px';
    clampBar(bar);
  },
  /* 카톡 · 메모: 글 · 대사 사이마다 ＋ (그 자리에 사진), 넣은 사진에는 ✕ · 폭 */
  /* 사진 추가 첫 단계: 가운데 ‘＋ 문단 내 삽입’ */
  inlStart:function(o,pw,ph){
    const b=el('button','inl-start','<b>＋</b><span>문단 내 삽입</span>');
    b.title='글 · 대사 사이에 사진 넣기';
    o.appendChild(b);
    b.style.left=(pw/2*Preview.scale-b.offsetWidth/2)+'px'; b.style.top=(ph/2*Preview.scale-b.offsetHeight/2)+'px';
    on(b,'click',()=>{ S.ui.addInl=true; Preview.overlays(); toast('문단 사이 ＋ 가로줄을 누르면 그 자리에 사진이 들어갑니다'); });
  },
  /* 둘째 단계: 문단 · 대사 사이마다 ＋ 가로줄 */
  inlAdds:function(o){
    const sc=Preview.scale;
    this.inlGapList().forEach(function(t){
      const g=el('button','inl-gap','<i></i><b>+</b>'); g.title='여기에 사진';
      g.style.left=(t.G.x*sc)+'px'; g.style.width=(t.G.w*sc)+'px'; g.style.top=(t.y*sc-11)+'px';
      on(g,'click',()=>addInline(t.spec));
      o.appendChild(g);
    });
  },
  /* 이 장의 글 · 대사 사이 자리들 [{G:{x,w,flow}, y, spec}] — ‘사진 추가’ 의 ＋ 가로줄과 사진 옮기기가 같이 쓴다.
     skip: 옮기는 중인 글 사이 사진(그 사진은 없는 셈 치고 앞뒤 자리를 잇는다) */
  inlGapList:function(skip){
    const pg=this.page, lastPg=S.page>=S.pages-1, out=[];
    const inl=S.doc.inl||[], byId=id=>inl.find(x=>x.id===id);
    const groups=[], gi=new Map();
    $$('.mm-flow>[data-k]:not(.mm-memo),.mm-flow>[data-inl],.mm-msgs>[data-k],.mm-msgs>[data-inl],.mm-mbody>[data-k],.mm-mbody>[data-inl]',pg).forEach(function(n){
      const id=n.getAttribute('data-inl'); if(id&&id===skip) return;
      const host=n.parentNode;
      if(!gi.has(host)){ const c=Preview.rectOf(host); gi.set(host,groups.length); groups.push({x:c.x,w:c.w,flow:host.classList.contains('mm-flow'),rows:[]}); }
      const G=groups[gi.get(host)], r=Preview.rectOf(n), k=n.getAttribute('data-k');
      const p=G.rows[G.rows.length-1];
      if(k&&p&&p.k===k){ p.b=Math.max(p.b,r.y+r.h); return; }   /* 한 문단(메모)의 여러 줄은 한 덩어리 */
      G.rows.push({k:k,id:id,t:r.y,b:r.y+r.h});
    });
    const before=r=>{ if(r.k) return {at:r.k,pos:'before',first:false}; const x=byId(r.id); return x?{at:x.at,pos:x.pos||'before',beforeId:x.id}:null; };
    const after=r=>{ if(r.k) return {at:r.k,pos:'after',first:false}; const x=byId(r.id); return x?{at:x.at,pos:x.pos||'before',afterId:x.id}:null; };
    const gap=(G,y,spec)=>{ if(spec) out.push({G:G,y:y,spec:spec}); };
    groups.forEach(function(G,i){
      const R=G.rows; if(!R.length) return;
      gap(G,R[0].t-6,i===0&&S.page===0?{at:'@top'}:before(R[0]));
      for(let j=0;j<R.length-1;j++){
        const a=R[j], c=R[j+1];
        let spec;
        if(c.k) spec={at:c.k,pos:'before',first:false};
        else if(a.k) spec={at:a.k,pos:'after',first:true};
        else spec=before(c);
        gap(G,(a.b+c.t)/2,spec);
      }
      gap(G,R[R.length-1].b+6,i===groups.length-1&&lastPg?{at:'@end'}:after(R[R.length-1]));
    });
    return out;
  },
  /* 1.10.6 「옮기기」 손잡이 — 사진 창 · 글 사이 사진을 고쳤을 때(꾹 · 두 번 누르기) 사진 위에. 끌면 다른 자리로(photoMove) */
  pmGrip:function(o,r,kind,id){
    const s=this.scale, g=el('button','pm-grip',ico('move',14)+'<span>옮기기</span>');
    g.title='끌어서 다른 자리로 — 장 가장자리(사진 창) · 문단 사이 · 글 왼쪽/오른쪽 옆';
    o.appendChild(g);
    g.style.left=Math.max(4,(r.x+r.w/2)*s-g.offsetWidth/2)+'px'; g.style.top=Math.max(4,r.y*s+8)+'px';
    on(g,'pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); try{ g.setPointerCapture(e.pointerId); }catch(_){} Preview.photoMove(kind,id,e); });
    on(g,'click',e=>e.stopPropagation());
  },
  /* 1.10.6 사진 옮기기 — 사진 창(장 가장자리) · 글 사이 사진을 끌어 다른 자리로.
     장 가장자리 띠(위 · 아래 · 왼쪽 · 오른쪽) = 사진 창, 본문 = 문단 사이(글 사이 사진) · 글 칸 왼쪽 / 오른쪽 삼분의 일 = 글 옆(글이 사진 옆으로 흐른다).
     끄는 동안은 장을 다시 그리지 않고(drag), 놓을 때 한 번에 바꾼다(되돌리기 한 칸). 놓을 자리가 없거나 손가락을 뺏기면 그대로 */
  photoMove:function(kind,id,e){
    if(this.pm||!this.page) return;
    const src0=kind==='pnl'?(S.doc.panels||[]).find(p=>p.id===id):(S.doc.inl||[]).find(x=>x.id===id);
    /* 나눈 장마다 따로 넣은 사진(pagePh)이 있으면 이 장에 보이는 그 사진 */
    const src=src0&&kind==='pnl'?Object.assign({},src0,{asset:((typeof pagePhoto==='function'&&pagePhoto(S.doc,S.page,id))||{}).asset||src0.asset}):src0;
    if(!src||!src.asset) return;
    const self=this, vp=$('#viewport'), L=TH().layout, flowOk=L!=='chat'&&L!=='memo';
    const pm=this.pm={kind:kind,id:id,pid:e.pointerId,gaps:this.inlGapList(kind==='inl'?id:null),tgt:null};
    const ghost=el('div','pm-ghost'), gim=el('img'); gim.alt=''; gim.src=Assets.url(src.asset); ghost.appendChild(gim);
    const lab=el('span',null,'끌어서 놓을 자리로'); ghost.appendChild(lab); document.body.appendChild(ghost);
    const ind=el('div','pm-ind');
    document.body.classList.add('pm-on');
    this.drag={update:function(){}};
    if(navigator.vibrate) try{ navigator.vibrate(10); }catch(_){}
    const NAME={top:'위 사진 창',bottom:'아래 사진 창',left:'왼쪽 사진 창',right:'오른쪽 사진 창'};
    const target=function(cx,cy){
      const p=self.toPage(cx,cy), pw=self.page.offsetWidth, ph=self.page.offsetHeight;
      const band=Math.max(30/self.scale,Math.min(pw,ph)*.07);
      const dE={top:p.y,bottom:ph-p.y,left:p.x,right:pw-p.x};
      let side='top', m=Infinity; Object.keys(dE).forEach(k=>{ if(dE[k]<m){ m=dE[k]; side=k; } });
      if(m<band) return {kind:'edge',side:side};   /* 장 밖(음수)도 가장 가까운 가장자리 */
      let best=null, bd=Infinity;
      pm.gaps.forEach(function(t){ const G=t.G, ox=p.x<G.x?G.x-p.x:p.x>G.x+G.w?p.x-G.x-G.w:0, d=Math.abs(p.y-t.y)+ox*2; if(d<bd){ bd=d; best=t; } });
      if(!best) return {kind:'edge',side:side};
      let fl='';
      if(flowOk&&best.G.flow){ const rel=(p.x-best.G.x)/Math.max(1,best.G.w); fl=rel<.3?'l':rel>.7?'r':''; }
      return {kind:'gap',spec:best.spec,G:best.G,y:best.y,fl:fl};
    };
    const draw=function(t){
      const o=self.ovl; if(!o) return; if(ind.parentNode!==o) o.appendChild(ind);
      const pw=self.page.offsetWidth, ph=self.page.offsetHeight;
      ind.className='pm-ind';
      if(t.kind==='edge'){
        const k=t.side, sz=(k==='left'||k==='right'?pw:ph)*.18;
        const R=k==='top'?[0,0,pw,sz]:k==='bottom'?[0,ph-sz,pw,sz]:k==='left'?[0,0,sz,ph]:[pw-sz,0,sz,ph];
        self.place(ind,R[0],R[1],R[2],R[3]); lab.textContent=NAME[k];
      }else if(t.fl){
        const w=t.G.w*.4, x=t.fl==='l'?t.G.x:t.G.x+t.G.w-w;
        self.place(ind,x,t.y,w,w*1.3); ind.classList.add('fl'); lab.textContent=t.fl==='l'?'글 왼쪽 옆':'글 오른쪽 옆';
      }else{
        self.place(ind,t.G.x,t.y-2,t.G.w,4); ind.classList.add('line'); lab.textContent='문단 사이';
      }
    };
    const move=function(ev){
      if(ev.pointerId!==pm.pid) return;
      ghost.style.left=(ev.clientX+14)+'px'; ghost.style.top=(ev.clientY+14)+'px';
      /* 미리보기 위 · 아래 끝에 닿으면 조금씩 넘긴다(긴 장) */
      if(vp){ const vr=vp.getBoundingClientRect(); if(ev.clientY<vr.top+44) vp.scrollTop-=14; else if(ev.clientY>vr.bottom-44) vp.scrollTop+=14; }
      pm.tgt=target(ev.clientX,ev.clientY); draw(pm.tgt);
    };
    const tm=function(ev){ if(ev.cancelable) ev.preventDefault(); };   /* 끄는 손가락으로 화면이 밀리지 않게 */
    const finish=function(ev){
      if(ev&&ev.pointerId!==pm.pid) return;
      document.removeEventListener('pointermove',move,true); document.removeEventListener('pointerup',finish,true); document.removeEventListener('pointercancel',finish,true);
      document.removeEventListener('touchmove',tm,{capture:true,passive:false});
      ghost.remove(); ind.remove(); document.body.classList.remove('pm-on');
      self.pm=null; self.drag=null;
      const t=ev&&ev.type==='pointerup'?pm.tgt:null;
      if(t) photoPut({kind:kind,id:id},t); else scheduleRender();
    };
    document.addEventListener('pointermove',move,true); document.addEventListener('pointerup',finish,true); document.addEventListener('pointercancel',finish,true);
    document.addEventListener('touchmove',tm,{capture:true,passive:false});
    move(e);
  },
  /* 넣은 사진: 폭 · 빼기 · 원래 비율 / 아래 손잡이로 높이(잘라 보이기) · 사진을 끌어 보일 곳 */
  /* 글 사이 사진 고치기 (두 번 누르기 · 꾹): 모서리 둥글기 · 폭 · 원래 비율 · 빼기 + 높이 손잡이 · 보일 곳 */
  inlEdit:function(){
    const id=S.ui.inl, o=this.ovl, sc=this.scale, page=this.page;
    const n=$$('[data-inl]',page).find(v=>v.getAttribute('data-inl')===id), x=(S.doc.inl||[]).find(v=>v.id===id);
    if(!n||!x){ S.ui.inl=null; return; }
    const f=$('.mm-inl-f',n)||n, r=this.rectOf(f);
    const box=el('div','pnl-edit inl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    this.inlHandles(o,n,x);
    const set=fn=>change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y) fn(y); });
    const bar=el('div','pnl-bar inl-ebar');
    bar.appendChild(el('span','pnl-hint','모서리'));
    bar.appendChild(UI.slider({min:0,max:120,step:1,value:+x.r||0,def:0,unit:'px',noSteps:true,
      onInput:v=>{ f.style.borderRadius=v+'px'; box.style.borderRadius=(v*sc)+'px'; },
      onChange:v=>set(y=>{ if(v>0) y.r=v; else delete y.r; })}));
    const ws=x.fl?UI.seg([[50,'50%'],[40,'40%'],[30,'30%']],+x.w||40,v=>set(y=>{ y.w=+v; })):UI.seg([[100,'100%'],[75,'75%'],[50,'50%'],[35,'35%']],+x.w||100,v=>set(y=>{ y.w=+v; }));
    ws.title='폭'; bar.appendChild(ws);
    /* 폭 기준: 글 칸 / 글상자 배경까지 (글상자에 배경이 있을 때) */
    if(n.hasAttribute('data-bleed')&&!x.fl){
      const bs=UI.seg([['text','글 칸'],['bg','배경까지']],x.bleed?'bg':'text',v=>set(y=>{ if(v==='bg') y.bleed=true; else delete y.bleed; }));
      bs.title='폭을 글 칸에 맞출지, 글상자 배경 가장자리까지 채울지'; bs.classList.add('inl-bleed'); bar.appendChild(bs);
    }
    if(+x.h>0){ const rb=el('button',null,'원래 비율'); rb.title='자르지 않고 사진 비율대로'; on(rb,'click',()=>set(y=>{ delete y.h; delete y.oy; })); bar.appendChild(rb); }
    /* 자리 옮기기: 문단(대사) 사이를 하나씩 위 · 아래로 */
    const gi=inlGapOf(x), gn=inlGaps().length;
    const up=el('button',null,'↑ 위로'), dn=el('button',null,'↓ 아래로');
    up.title='문단 하나 위로'; dn.title='문단 하나 아래로';
    if(gi<=0) up.disabled=true; if(gi<0||gi>=gn-1) dn.disabled=true;
    on(up,'click',()=>moveInl(id,-1)); on(dn,'click',()=>moveInl(id,1));
    const mv=el('span','inl-move'); mv.appendChild(up); mv.appendChild(dn); bar.appendChild(mv);   /* 둘은 한 묶음 — 줄이 넘어가도 갈라지지 않게 */
    fxButtons(bar,{cur:x.filter||'none',base:'none',rec:x,set:v=>set(y=>{ Object.keys(v).forEach(k=>{ if(v[k]===''||v[k]==null) delete y[k]; else y[k]=v[k]; }); })});
    const fm=el('button',null,'자유이동'); fm.title='스티커처럼 아무 곳에나 끌어 두고 크기 · 회전 조절'; on(fm,'click',()=>inlToSticker(id,r)); bar.appendChild(fm);
    const xb=el('button',null,'빼기'); on(xb,'click',()=>{ S.ui.inl=null; change(d=>{ d.inl=(d.inl||[]).filter(v=>v.id!==id); }); toast('사진을 뺐습니다'); }); bar.appendChild(xb);
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.inl=null; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    this.pmGrip(o,r,'inl',id);   /* 1.10.6 다른 자리로 옮기기 */
    const ph=page.offsetHeight*sc, below=(r.y+r.h)*sc+16, above=r.y*sc-bar.offsetHeight-10;
    bar.style.left=Math.max(4,((page.offsetWidth*sc-bar.offsetWidth)/2))+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    /* 폰: 사진 손잡이 상자 조금 아래 (스크롤하면 따라간다) */
    const hh=$('.inl-hh',o);
    bar._anchor=()=>{ const a=box.getBoundingClientRect(), b=hh?hh.getBoundingClientRect():a; return {left:a.left,right:a.right,top:a.top,bottom:Math.max(a.bottom,b.bottom),width:a.width}; };
    clampBar(bar); barGrip(bar,'inl:'+id);
  },
  /* 높이 손잡이 · 보일 곳 끌기 (사진 하나) */
  inlHandles:function(o,n,x){
    const sc=Preview.scale, id=x.id;
    const im=$('img',n), f=$('.mm-inl-f',n)||n, r=Preview.rectOf(f);
    const set=fn=>change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y) fn(y); });
    if(!im) return;
    const nat=im.naturalWidth?im.naturalHeight/im.naturalWidth:(r.h/Math.max(1,r.w));
    const hh=el('div','inl-hh','<i></i>'); hh.title='끌어서 높이 (위아래를 잘라 보입니다)';
    hh.style.left=((r.x+r.w/2)*sc-22)+'px'; hh.style.top=((r.y+r.h)*sc-9)+'px';
    o.appendChild(hh);
    let hhOn=false;
    on(hh,'pointerdown',function(e){
      e.preventDefault(); e.stopPropagation(); if(hhOn) return; hhOn=true; hh.setPointerCapture(e.pointerId);
      /* 1.10.6 — 손잡이를 만든 때가 아니라 누른 때의 크기로(사진이 그 뒤에 다 읽혀 높이가 달라졌으면 첫 움직임에 튀었다) */
      const r=Preview.rectOf(f);
      const y0=e.clientY, h0=r.h/Math.max(1,r.w), g=slopNew(e); let h=h0;
      const mv=function(ev){
        if(!slopOk(g,ev)) return;
        h=clamp(h0+slopDY(g,ev,y0)/sc/Math.max(1,r.w),.12,3);
        im.style.aspectRatio=String(1/h); im.style.objectFit='cover'; if(!im.style.objectPosition) im.style.objectPosition='50% '+(x.oy==null?50:x.oy)+'%';
        hh.style.top=((r.y+r.w*h)*sc-9)+'px';
      };
      const up=function(ev){
        if(ev&&ev.pointerId!==g.pid) return;
        hh.removeEventListener('pointermove',mv); hh.removeEventListener('pointerup',up); hh.removeEventListener('pointercancel',up); hhOn=false;
        if(ev&&ev.type==='pointercancel'){ if(g.go) scheduleRender(); return; }   /* 처음 모양으로 다시 그림 */
        if(!g.go||Math.abs(h-h0)<.005) return;
        set(y=>{ if(Math.abs(h-nat)<.02){ delete y.h; delete y.oy; } else y.h=Math.round(h*1000)/1000; });
      };
      hh.addEventListener('pointermove',mv); hh.addEventListener('pointerup',up); hh.addEventListener('pointercancel',up);
    });
    if(+x.h>0&&nat>(+x.h)+.01){
      const pan=el('div','inl-pan'); pan.title='끌어서 보일 곳 고르기';
      pan.style.left=(r.x*sc)+'px'; pan.style.top=(r.y*sc)+'px'; pan.style.width=(r.w*sc)+'px'; pan.style.height=(r.h*sc)+'px';
      o.insertBefore(pan,o.firstChild);
      let panOn=false;
      on(pan,'pointerdown',function(e){
        e.preventDefault(); if(panOn) return; panOn=true; pan.setPointerCapture(e.pointerId);
        const r=Preview.rectOf(f);
        const y0=e.clientY, oy0=x.oy==null?50:+x.oy, range=(nat-(+x.h))*r.w*sc, g=slopNew(e); let oy=oy0;
        const mv=function(ev){ if(!slopOk(g,ev)) return; oy=clamp(oy0-slopDY(g,ev,y0)/Math.max(1,range)*100,0,100); im.style.objectPosition='50% '+oy+'%'; };
        const up=function(ev){
          if(ev&&ev.pointerId!==g.pid) return;
          pan.removeEventListener('pointermove',mv); pan.removeEventListener('pointerup',up); pan.removeEventListener('pointercancel',up); panOn=false;
          if(ev&&ev.type==='pointercancel'){ im.style.objectPosition='50% '+oy0+'%'; return; }
          if(g.go&&Math.abs(oy-oy0)>.5) set(y=>{ y.oy=Math.round(oy*10)/10; });
        };
        pan.addEventListener('pointermove',mv); pan.addEventListener('pointerup',up); pan.addEventListener('pointercancel',up);
      });
    }
  },
  inlBars:function(o){
    const pg=this.page, sc=Preview.scale, inl=S.doc.inl||[];
    $$('[data-inl]',pg).forEach(function(n){
      const id=n.getAttribute('data-inl'), x=inl.find(v=>v.id===id); if(!x) return;
      const im=$('img',n), f=$('.mm-inl-f',n)||n, r=Preview.rectOf(f);
      const set=fn=>change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y) fn(y); });
      const bar=el('div','inl-bar');
      const wb=el('button',null,(x.w||100)+'%'); wb.title='폭 바꾸기';
      on(wb,'click',()=>{ const W=[100,75,50,35], i=W.indexOf(x.w||100); set(y=>{ y.w=W[(i+1)%W.length]; }); });
      bar.appendChild(wb);
      if(+x.h>0){ const rb=el('button',null,'원래 비율'); rb.title='자르지 않고 사진 비율대로'; on(rb,'click',()=>set(y=>{ delete y.h; delete y.oy; })); bar.appendChild(rb); }
      const xb=el('button',null,gico('x','✕')); xb.title='사진 빼기';
      on(xb,'click',()=>{ change(d=>{ d.inl=(d.inl||[]).filter(v=>v.id!==id); }); toast('사진을 뺐습니다'); });
      bar.appendChild(xb);
      bar.style.left=((r.x+r.w)*sc-6)+'px'; bar.style.top=(r.y*sc+6)+'px';
      o.appendChild(bar);
      Preview.inlHandles(o,n,x);
    });
  },
  overflow:function(){
    if(!this.th||!(this.th.page.h>0)) return;
    const cell=$('.mm-cell',this.page); if(!cell) return;
    let over=false;
    $$('.mm-box',cell).forEach(function(b){ const r=Preview.rectOf(b); if(r.y<-2||r.y+r.h>Preview.page.offsetHeight+2) over=true; const f=$('.mm-flow',b); if(f&&f.scrollHeight>b.clientHeight+4&&b.style.height) over=true; });
    if(over){ const bd=el('div','overflow-badge','글이 장을 넘칩니다 — 나누거나 글자를 줄이세요'); this.ovl.appendChild(bd); }
  },
  guides:function(){
    const g=el('div','guides'), s=this.scale, pw=this.page.offsetWidth, ph=this.page.offsetHeight, th=this.th;
    g.style.width=pw*s+'px'; g.style.height=ph*s+'px';
    const add=(cls,x,y,w,h)=>{ const n=el('div',cls); n.style.cssText='left:'+x*s+'px;top:'+y*s+'px;width:'+w*s+'px;height:'+h*s+'px'; g.appendChild(n); };
    for(let i=1;i<3;i++){ add('gt',pw*i/3,0,1/s,ph); add('gt',0,ph*i/3,pw,1/s); }
    $$('.mm-panel',this.page).forEach(n=>{ const r=this.rectOf(n); add('gp',r.x,r.y,r.w,r.h); });
    const cell=$('.mm-cell',this.page);
    if(cell){ const r=this.rectOf(cell), p=th.page.pad; const m=el('div','g'); m.style.cssText='left:'+(r.x+p.l)*s+'px;top:'+(r.y+p.t)*s+'px;width:'+(r.w-p.l-p.r)*s+'px;height:'+(r.h-p.t-p.b)*s+'px;border-width:1.5px'; g.appendChild(m); }
    $$('.mm-box',this.page).forEach(n=>{ const r=this.rectOf(n); add('gb',r.x,r.y,r.w,r.h); });
    add('gc',pw/2,0,1/s*1.5,ph); add('gc',0,ph/2,pw,1/s*1.5);
    this.ovl.appendChild(g);
  },
  /* 나누기: 문단 사이마다 ✂ */
  cuts:function(){
    const o=this.ovl, doc=S.doc, s=this.scale, pw=this.page.offsetWidth;
    const blks=$$('.mm-flow .mm-blk[data-k], .mm-flow [data-k].mm-li, .mm-flow .mm-cr[data-k], .mm-flow .mm-csys[data-k]',this.page).filter((n,i,a)=>!n.parentNode.closest('[data-k]'));
    const keys=[]; const seen={};
    blks.forEach(n=>{ const k=n.getAttribute('data-k'); if(!seen[k]){ seen[k]=1; keys.push(n); } else keys[keys.length-1]=keys[keys.length-1]; });
    const br=new Set(doc.breaks||[]), bb=new Set(doc.boxBreaks||[]);
    const two=this.th.box2.on;
    for(let i=0;i<keys.length-1;i++){
      const a=keys[i], b=keys[i+1], k=a.getAttribute('data-k');
      if(b.getAttribute('data-k')===k) continue;
      const ra=this.rectOf(a), rb=this.rectOf(b);
      const y=(ra.y+ra.h+rb.y)/2;
      const c=el('div','cut'+(br.has(k)?' on':''));
      c.style.top=(y*s)+'px';
      const bt=el('button',null,'✂'); bt.title=br.has(k)?'여기서 나누기 취소':'여기서 다음 장으로 나누기';
      on(bt,'click',()=>{ change(d=>{ const set=new Set(d.breaks); if(set.has(k)) set.delete(k); else set.add(k); d.breaks=Array.from(set); }); toast(br.has(k)?'합쳤습니다':'여기서 나눕니다'); });
      c.appendChild(bt);
      if(two){ const b2=el('button',null,'⇅'); b2.title='두 번째 글상자는 여기부터'; if(bb.has(k)) b2.style.cssText='background:#ff9500;color:#fff';
        on(b2,'click',()=>change(d=>{ d.boxBreaks=bb.has(k)?[]:[k]; })); c.appendChild(b2); }
      const ln=el('i'); ln.style.width=(pw*s)+'px'; c.appendChild(ln);
      o.appendChild(c);
    }
  },
  /* 장 크기 · 비율: 사진이 아닌 곳을 꾹 / 두 번 — 권장 비율에 살짝 붙는다 */
  pageEdit:function(){
    const self=this, o=this.ovl, s=this.scale, th=this.th, page=this.page;
    const box=el('div','pg-edit'); o.appendChild(box);
    const lbl=el('div','pg-lbl'); box.appendChild(lbl);
    const hs={r:el('div','pg-h r'),b:el('div','pg-h b'),rb:el('div','pg-h rb')};
    Object.keys(hs).forEach(k=>box.appendChild(hs[k]));
    function follow(){
      const pw=self.page.offsetWidth, ph=self.page.offsetHeight;
      self.place(box,0,0,pw,ph);
      const r=ratioName(pw,ph);
      lbl.textContent=pw+' × '+ph+(r?' · '+r:'')+(TH().page.h>0?'':' · 자동 높이');
      lbl.classList.toggle('snap',!!r);
      const rp=$('#bgBar .ratio span'); if(rp) rp.textContent=ratioLabel(TH());
    }
    follow();
    let d=null;
    Object.keys(hs).forEach(function(k){
      const h=hs[k];
      on(h,'pointerdown',function(e){
        e.preventDefault(); e.stopPropagation(); if(d) return; h.setPointerCapture(e.pointerId);
        const ov0=(Themes.ov[S.doc.theme]||{}).page||{};
        d={k:k,x:e.clientX,y:e.clientY,w:self.page.offsetWidth,h:self.page.offsetHeight,g:slopNew(e),ow:ov0.w,oh:ov0.h};
        self.drag={update:follow,keepScale:true};
      });
      on(h,'pointermove',function(e){
        if(!d||!h.hasPointerCapture(e.pointerId)||!slopOk(d.g,e)) return;
        let w=d.w, hh=d.h;
        if(/r/.test(d.k)) w=Math.round(d.w+slopDX(d.g,e,d.x)/s);
        if(/b/.test(d.k)) hh=Math.round(d.h+slopDY(d.g,e,d.y)/s);
        w=clamp(w,320,3000); hh=clamp(hh,200,6000);
        const sn=snapRatio(w,hh,d.k);
        w=sn[0]; hh=sn[1];
        const id=S.doc.theme;
        if(w!==TH().page.w) Themes.setOv(id,'page.w',w);
        Themes.setOv(id,'page.h',hh);
        scheduleRender();
      });
      const up=function(e){
        if(!d||(e&&d.g.pid!=null&&e.pointerId!==d.g.pid)) return;
        const q=d; d=null; self.drag=null;
        if(q.g.go&&e&&e.type==='pointercancel'){ const id=S.doc.theme; Themes.setOv(id,'page.w',q.ow); Themes.setOv(id,'page.h',q.oh); }
        Themes.saveOv(S.doc.theme); if(q.g.go) Hist.commit(); scheduleRender(); refreshInspector(); refreshOvNote();
      };
      on(h,'pointerup',up); on(h,'pointercancel',up);
    });
    const bar=el('div','pnl-bar pg-bar');
    /* 세로 · 가로: 고정 비율이면 뒤집고(4:5 ↔ 5:4), 비율 단추도 그 방향 것으로 */
    /* 자동 높이 · 세로 · 가로 — 한 줄 세 갈래. 세로/가로면 지금 비율을 뒤집고 그 방향의 비율 단추 */
    const P0=TH().page, fixedH=P0.h>0, land=fixedH&&P0.w!==P0.h?P0.w>P0.h:S.ui.ori==='land';
    const mode=!fixedH?'auto':land?'land':'port';
    const ori=el('div','pg-ori');
    [['auto','자동 높이'],['port','세로'],['land','가로']].forEach(function(o){
      const b=el('button',o[0]===mode?'on':'',o[1]);
      on(b,'click',()=>{
        if(o[0]===mode) return;
        const p=TH().page;
        if(o[0]==='auto'){ S.ui.ori='port'; setOv('page.h',0); return; }
        S.ui.ori=o[0];
        if(p.h>0&&p.w!==p.h) setOv('page.h',Math.round(p.w*p.w/p.h));
        else setOv('page.h',Math.round(p.w*(o[0]==='land'?3/4:5/4)));
      });
      ori.appendChild(b);
    });
    bar.appendChild(ori);
    if(fixedH){
      const cur=ratioName(P0.w,P0.h);
      (land?(TH().scr?RATIOS_SCR:RATIOS_LAND):RATIOS_PORT).forEach(function(r){
        const b=el('button',cur===r[0]?'on':'',r[0]); on(b,'click',()=>{ const w=TH().page.w; setOv('page.h',Math.round(w*r[2]/r[1])); });
        bar.appendChild(b);
      });
    }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.pageEdit=false; scheduleRender(); bgBar(); }); bar.appendChild(done);
    o.appendChild(bar);
    const ph=page.offsetHeight*s;
    bar.style.left=((page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(ph-bar.offsetHeight-14)+'px';
    clampBar(bar); barGrip(bar,'page');
  },
  /* 제목 옮기기 — 꾹 / 두 번 눌러서. 끌면 가장자리(여백 안쪽) · 가운데에 붙고, 놓으면 가까운 자리(위 · 가운데 · 아래 × 왼 · 가운데 · 오른)
     기준으로 어긋남을 테마에 남긴다. 글 위(흐름) 제목도 끌면 따로 놓기가 된다 */
  ttlEdit:function(){
    const o=this.ovl, s=this.scale, page=this.page, self=this, th=this.th;
    const n=$('.mm-title',page)||$('.mm-title-flow',page);
    if(!n){ S.ui.ttl=false; return; }
    const P=th.page, pd=P.pad||{t:0,r:0,b:0,l:0}, PH=P.h>0?P.h:page.offsetHeight, flow=n.classList.contains('mm-title-flow');
    const r=this.rectOf(n);
    const box=el('div','pnl-edit ttl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const gv=el('div','snap-g v'), gh=el('div','snap-g h'); gv.hidden=gh.hidden=true; o.appendChild(gv); o.appendChild(gh);
    let st=null;
    on(box,'pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); if(st) return; try{ box.setPointerCapture(e.pointerId); }catch(_){} const q=self.rectOf(n); st={x:e.clientX,y:e.clientY,l:q.x,t:q.y,w:q.w,h:q.h,L:q.x,T:q.y,moved:false,g:slopNew(e),kx:null,ky:null}; });
    on(box,'pointermove',e=>{
      if(!st||!slopOk(st.g,e)) return;
      let L=clamp(st.l+slopDX(st.g,e,st.x)/s,0,Math.max(0,P.w-st.w)), T=clamp(st.t+slopDY(st.g,e,st.y)/s,0,Math.max(0,PH-st.h));
      const tol=8/s; let gx=null, gy=null;
      const XS=[[pd.l,pd.l],[(P.w-st.w)/2,P.w/2],[P.w-pd.r-st.w,P.w-pd.r]], YS=[[pd.t,pd.t],[(PH-st.h)/2,PH/2],[PH-pd.b-st.h,PH-pd.b]];
      st.kx=snapPick(XS,L,tol,st.kx); st.ky=snapPick(YS,T,tol,st.ky);
      if(st.kx!=null){ L=XS[st.kx][0]; gx=XS[st.kx][1]; }
      if(st.ky!=null){ T=YS[st.ky][0]; gy=YS[st.ky][1]; }
      gv.hidden=gx==null; gh.hidden=gy==null; if(gx!=null) gv.style.left=(gx*s)+'px'; if(gy!=null) gh.style.top=(gy*s)+'px';
      if(Math.abs(L-st.l)+Math.abs(T-st.t)>.5) st.moved=true;
      st.L=L; st.T=T; n.style.translate=(L-st.l)+'px '+(T-st.t)+'px'; self.place(box,L,T,st.w,st.h);
    });
    const end=e=>{
      if(!st||(e&&st.g.pid!=null&&e.pointerId!==st.g.pid)) return; const q=st; st=null; gv.hidden=gh.hidden=true;
      if(!q.moved) return;
      if(e&&e.type==='pointercancel'){ n.style.translate=''; self.place(box,q.l,q.t,q.w,q.h); return; }
      /* 가까운 자리 기준으로 */
      const cxm=q.L+q.w/2, cym=q.T+q.h/2, id=S.doc.theme;
      const hx=cxm<P.w/3?'l':cxm>P.w*2/3?'r':'c', vy=cym<PH/3?'t':cym>PH*2/3?'b':'m';
      Themes.setOv(id,'title.pos',vy+hx);
      if(hx==='l') Themes.setOv(id,'title.mx',Math.round(q.L)); else if(hx==='r') Themes.setOv(id,'title.mx',Math.round(P.w-q.L-q.w)); else Themes.setOv(id,'title.cx',Math.round(cxm-P.w/2));
      if(vy==='t') Themes.setOv(id,'title.my',Math.round(q.T)); else if(vy==='b') Themes.setOv(id,'title.my',Math.round(PH-q.T-q.h)); else Themes.setOv(id,'title.cy',Math.round(cym-PH/2));
      themeCommit(); refreshPanes(['style']);
    };
    on(box,'pointerup',end); on(box,'pointercancel',end);
    /* 막대 */
    const bar=el('div','pnl-bar ttl-bar');
    bar.appendChild(el('span','pnl-hint','끌어서 제목 옮기기'));
    const pos=flow?'':th.title.pos;
    const sx=UI.seg(ART_X.map(a=>[['l','c','r'][[0,50,100].indexOf(a[0])],a[1],a[2]]),pos?pos[1]:null,v=>{ titlePlace((pos?pos[0]:'t')+v); }); sx.title='가로 맞추기'; bar.appendChild(sx);
    const sy=UI.seg(ART_Y.map(a=>[['t','m','b'][[0,50,100].indexOf(a[0])],a[1],a[2]]),pos?pos[0]:null,v=>{ titlePlace(v+(pos?pos[1]:'l')); }); sy.title='세로 맞추기'; bar.appendChild(sy);
    if(!flow){ const fb=el('button',null,'글 위로'); fb.title='글 바로 위에 따라 흐르게'; on(fb,'click',()=>titlePlace('flow')); bar.appendChild(fb); }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.ttl=false; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    const ph=page.offsetHeight*s, below=(r.y+r.h)*s+10, above=r.y*s-bar.offsetHeight-10;
    bar.style.left=Math.max(4,(page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    bar._anchor=()=>{ const a=box.getBoundingClientRect(); return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,width:a.width}; };
    clampBar(bar); barGrip(bar,'ttl');
  },
  /* 글상자 옮기기 — 꾹 / 두 번 눌러서 (판화: 반대 명도로 옮기면 글자도 반전 · 다른 테마: 높이가 정해진 장의 글상자).
     끌면 가장자리(여백 안쪽) · 가운데에 붙고, 막대에서 가로 좌 · 중 · 우 / 세로 상 · 중 · 하로 맞추거나 원래 자리로 */
  rgnEdit:function(){
    const o=this.ovl, s=this.scale, page=this.page, self=this;
    const n=$('.mm-box[data-rgn]',page)||$('.mm-box[data-mv]',page);
    const isR=!!(n&&n.hasAttribute('data-rgn')), P=n&&(isR?page._rgnP:page._boxP);
    if(!n||!P){ S.ui.rgn=false; this.rgnDrag=null; this._rgnSt=null; return; }
    const manual=isR?P.manual:page._boxMan, flow=!isR&&!!P.flow;
    /* 테마 자리(가운데 맞춤 · 오른쪽 붙임 등)를 픽셀 자리로 바꿔 둔다 — 끌 수 있게 (자동 높이 장은 왼쪽 여백으로) */
    if(flow){ const q0=this.rectOf(n); flowPlace(n,page,P,q0.x,n.offsetWidth); }
    else if(!isR&&n.style.transform!=='none'){
      const q0=this.rectOf(n), co=offIn(n.offsetParent||page,page);
      n.style.width=n.offsetWidth+'px'; n.style.right='auto'; n.style.bottom='auto'; n.style.transform='none';
      n.style.left=(q0.x-co.x)+'px'; n.style.top=(q0.y-co.y)+'px';
    }
    const r=this.rectOf(n);
    const pd=P.pad||{t:0,r:0,b:0,l:0};
    /* 붙는 자리 안내선 */
    const gv=el('div','snap-g v'), gh=el('div','snap-g h'); gv.hidden=gh.hidden=true; o.appendChild(gv); o.appendChild(gh);
    const guide=(gx,gy)=>{ gv.hidden=gx==null; gh.hidden=gy==null; if(gx!=null) gv.style.left=(gx*s)+'px'; if(gy!=null) gh.style.top=(gy*s)+'px'; };
    const box=el('div','pnl-edit rgn-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const sync=function(){ const q=self.rectOf(n); self.place(box,q.x,q.y,q.w,q.h); };
    const save=function(){
      /* 그새 장이 다시 그려졌으면 옛 상자는 크기가 0 — 그대로 저장하면 왼쪽 위 좁은 칸이 된다 */
      if(!n.isConnected||self.page!==page) return;
      const q=self.rectOf(n); if(!(q.w>1&&q.h>1)) return;
      change(d=>{ d.rgnT=d.rgnT||{}; const rr=d.rgnT[d.theme]=d.rgnT[d.theme]||{};
        rr[S.page]=flow?{x:round(clamp(q.x/P.w,0,1),4),w:round(clamp(q.w/P.w,.1,1),4)}:{x:round(clamp(q.x/P.w,0,1),4),y:round(clamp(q.y/P.h,0,1),4),w:round(clamp(q.w/P.w,.1,1),4)}; });
    };
    /* 끄는 중인 상태는 Preview 에 둔다 — 그리는 도중 이 막대가 다시 만들어져도 이어지게 */
    const D=this.rgnDrag={
      start:function(cx,cy,e){ if(self._rgnSt) return; const q=self.rectOf(n); const g=slopNew(e); g.x0=cx; g.y0=cy; self._rgnSt={x:cx,y:cy,l:q.x,t:q.y,bl:parseFloat(flow?n.style.marginLeft:n.style.left)||0,bt:parseFloat(n.style.top)||0,moved:false,g:g,kx:null,ky:null}; },
      move:function(cx,cy,e){
        const st=self._rgnSt; if(!st) return;
        if(!slopOk(st.g,e||{pointerId:st.g.pid,clientX:cx,clientY:cy})) return;
        /* 장 안에서만 — 장보다 큰 상자는 위 · 왼쪽 끝에 붙인 채로 (예전엔 범위가 뒤집혀 아래로 끌면 위로 튀었다) */
        const w=n.offsetWidth, h=n.offsetHeight;
        const lo=v=>Math.min(0,v), hi=v=>Math.max(0,v);
        let dx=clamp((cx-st.x-st.g.bx)/s,lo(0)-st.l,hi(P.w-w)-st.l), dy=flow?0:clamp((cy-st.y-st.g.by)/s,lo(0)-st.t,hi(P.h-h)-st.t);
        /* 가장자리(여백 안쪽) · 가운데에 가까우면 붙인다 (화면에서 8px 안) */
        const tol=8/s, L=st.l+dx, T=st.t+dy;
        const XS=[[pd.l,pd.l],[(P.w-w)/2,P.w/2],[P.w-pd.r-w,P.w-pd.r]], YS=[[pd.t,pd.t],[(P.h-h)/2,P.h/2],[P.h-pd.b-h,P.h-pd.b]];
        let gx=null, gy=null;
        st.kx=snapPick(XS,L,tol,st.kx); st.ky=flow?null:snapPick(YS,T,tol,st.ky);
        if(st.kx!=null){ dx=XS[st.kx][0]-st.l; gx=XS[st.kx][1]; }
        if(st.ky!=null){ dy=YS[st.ky][0]-st.t; gy=YS[st.ky][1]; }
        guide(gx,gy);
        if(Math.abs(dx)+Math.abs(dy)>.5) st.moved=true;
        if(flow) n.style.marginLeft=(st.bl+dx)+'px';
        else { n.style.left=(st.bl+dx)+'px'; n.style.top=(st.bt+dy)+'px'; }
        inkRegion(page); sync();
      },
      /* 움직였을 때만 저장 — 꾹 눌러 열기만 해도 ‘옮긴 자리’가 생기지 않게 */
      end:function(cancel){
        const st=self._rgnSt; if(!st) return; self._rgnSt=null; guide(null,null);
        /* 브라우저가 끌기를 가져갔으면 처음 자리로 (그 순간의 어중간한 자리를 남기지 않게) */
        if(cancel){ if(st.moved){ if(flow) n.style.marginLeft=st.bl+'px'; else { n.style.left=st.bl+'px'; n.style.top=st.bt+'px'; } inkRegion(page); sync(); } return; }
        if(st.moved) save();
      },
      live:function(){ return !!self._rgnSt; }
    };
    on(box,'pointerdown',function(e){ if(e.target!==box) return; e.stopPropagation(); if(self._rgnSt) return; box.setPointerCapture(e.pointerId); D.start(e.clientX,e.clientY,e); });
    on(box,'pointermove',e=>D.move(e.clientX,e.clientY,e));
    on(box,'pointerup',e=>{ const st=self._rgnSt; if(st&&st.g.pid!=null&&e.pointerId!==st.g.pid) return; D.end(); });
    on(box,'pointercancel',e=>{ const st=self._rgnSt; if(st&&st.g.pid!=null&&e.pointerId!==st.g.pid) return; D.end(true); });
    /* 폭: 오른쪽 끝 */
    const rz=el('div','rz'); rz.style.cssText='width:12px;height:60px;top:50%;margin-top:-30px;right:-7px;cursor:ew-resize'; box.appendChild(rz);
    let rs=null;
    self._rz=false;
    on(rz,'pointerdown',e=>{ e.stopPropagation(); e.preventDefault(); if(rs) return; rz.setPointerCapture(e.pointerId); rs={x:e.clientX,w:n.offsetWidth,moved:false,g:slopNew(e)}; self._rz=true; });
    /* 폭 끌기는 글상자 옮기기와 섞이지 않게 (위로 올리지 않는다) */
    on(rz,'pointermove',e=>{ if(!rs) return; e.stopPropagation(); if(!slopOk(rs.g,e)) return; const q=self.rectOf(n); const v=clamp(Math.round(rs.w+slopDX(rs.g,e,rs.x)/s),160,Math.max(160,Math.round(P.w-q.x))); if(Math.abs(v-rs.w)>.5) rs.moved=true; n.style.width=v+'px'; inkRegion(page); sync(); });
    const rend=e=>{ if(e) e.stopPropagation(); if(!rs||(e&&e.pointerId!==rs.g.pid)) return; const q=rs; rs=null; self._rz=false;
      if(e&&e.type==='pointercancel'){ if(q.moved){ n.style.width=q.w+'px'; inkRegion(page); sync(); } return; }
      if(q.moved) save(); };
    on(rz,'pointerup',rend); on(rz,'pointercancel',rend);
    /* 막대: 가로 · 세로 맞추기, 원래 자리 */
    const bar=el('div','pnl-bar rgn-bar');
    bar.appendChild(el('span','pnl-hint',flow?'좌우로 끌어 옮기기 · 오른쪽 끝으로 폭':'끌어서 옮기기 · 오른쪽 끝으로 폭'));
    const at=(v,a,b,size,full)=>Math.abs(v-a)<1.5?0:Math.abs(v-(full-size)/2)<1.5?50:Math.abs(v-(full-b-size))<1.5?100:null;
    const putAt=(kx,ky)=>{
      const q=self.rectOf(n), w=n.offsetWidth, h=n.offsetHeight, co={l:parseFloat(flow?n.style.marginLeft:n.style.left)||0,t:parseFloat(n.style.top)||0};
      let L=q.x, T=q.y;
      if(kx!=null) L=kx===0?pd.l:kx===50?(P.w-w)/2:P.w-pd.r-w;
      if(ky!=null&&!flow) T=ky===0?pd.t:ky===50?(P.h-h)/2:P.h-pd.b-h;
      L=clamp(L,0,Math.max(0,P.w-w)); if(!flow) T=clamp(T,0,Math.max(0,P.h-h));
      if(flow) n.style.marginLeft=(co.l+L-q.x)+'px';
      else { n.style.left=(co.l+L-q.x)+'px'; n.style.top=(co.t+T-q.y)+'px'; }
      inkRegion(page); sync(); save();
    };
    const sx=UI.seg(ART_X,at(r.x,pd.l,pd.r,r.w,P.w),v=>putAt(+v,null)); sx.title='가로 맞추기'; bar.appendChild(sx);
    if(!flow){ const sy=UI.seg(ART_Y,at(r.y,pd.t,pd.b,r.h,P.h),v=>putAt(null,+v)); sy.title='세로 맞추기'; bar.appendChild(sy); }
    if(manual){ const a=el('button',null,isR?'자동 자리':'원래 자리'); a.title=isR?'사진에 맞춰 자동으로':'테마가 정한 자리로'; on(a,'click',()=>change(d=>{ const rr=(d.rgnT||{})[d.theme]; if(rr) delete rr[S.page]; })); bar.appendChild(a); }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.rgn=false; self.rgnDrag=null; self._rgnSt=null; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    /* 막대: 글상자 아래 → 위 → 둘 다 자리가 없으면(긴 글) 장 바로 아래 — 글을 가리지 않게 */
    const ph=page.offsetHeight*s, below=r.y*s+r.h*s+10, above=r.y*s-bar.offsetHeight-10;
    bar.style.left=((page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    clampBar(bar); barGrip(bar,'rgn:'+S.page);
  },
  /* 사진 창 고치기: 꾹 / 두 번 눌러서 */
  panelEdit:function(){
    const id=S.ui.panel, th=this.th, doc=S.doc, o=this.ovl, s=this.scale;
    const n=id==='slot:bg'?$('[data-slot="bg"]',this.page):$$('[data-panel]',this.page).find(x=>x.getAttribute('data-panel')===id);
    if(!n){ S.ui.panel=null; return; }
    const r=this.rectOf(n);
    const box=el('div','pnl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const P=panelRef(id);
    const isBg=id==='slot:bg';
    const side=isBg?null:panelSide(id);
    /* 잘리는 위치 옮기기 — 창에 꽉 차게(cover) 잘려 보이는 사진을 끌면, 먼저 잘려서 안 보이던 부분이 들어오고(보이는 위치 ox · oy),
       사진 끝을 넘어서야 바탕이 보인다(dx · dy). 전에는 잘린 그림째로 밀려 끌자마자 잘린 끝이 드러났다 */
    const asset=P.get().asset, info=asset?Assets.info(asset):null;
    function geo(){
      const cur=id==='slot:bg'?$('[data-slot="bg"]',Preview.page):$$('[data-panel]',Preview.page).find(x=>x.getAttribute('data-panel')===id);   /* 끄는 동안 장이 다시 그려져도 지금 것 */
      const nn=cur||n, im=nn&&nn.isConnected?$('img',nn):null, v=P.get();
      const iw=(im&&im.naturalWidth)||(info&&info.w)||0, ih=(im&&im.naturalHeight)||(info&&info.h)||0;
      const op=String((im&&im.style.objectPosition)||'50% 50%').match(/(-?[\d.]+)%\s+(-?[\d.]+)%/);
      const ox=(v.ox!=null?+v.ox:op?+op[1]:50)/100, oy=(v.oy!=null?+v.oy:op?+op[2]:50)/100, z=+v.zoom||1;
      const q=Preview.rectOf(im?nn:box);
      const bw=q.w||r.w, bh=q.h||r.h, k=iw&&ih?Math.max(bw/iw,bh/ih):0;
      /* A: (확대한) 사진이 창보다 넓은(높은) 만큼 — 보이는 위치로 옮길 수 있는 거리. L = 사진 왼(위) 끝의 자리 */
      const Ax=k?z*iw*k-bw:0, Ay=k?z*ih*k-bh:0;
      return {bw,bh,Ax,Ay,ox,oy,Lx:-ox*Ax+(+v.dx||0)*bw/100,Ly:-oy*Ay+(+v.dy||0)*bh/100};
    }
    /* 사진 끝 자리 L → 보이는 위치(0~1, 끝을 넘으면 그 끝) + 남는 만큼 밀기(창 폭의 %) */
    /* 사진 끝에 닿으면 조금(화면에서 28px) 더 끌 때까지 붙어 있다 — 끝에 딱 맞추기 쉽게, 그보다 더 끌면 바탕이 보이게 */
    function split(L,A,o0,b){ let o=o0; if(Math.abs(A)>.5) o=clamp(-L/A,0,1); let px=L+o*A; if(Math.abs(A)>.5&&Math.abs(px)<28/s) px=0; return {o:o,d:clamp(px/b*100,-150,150)}; }
    let st=null, v0=null, cancelled=false; const pts=new Map();
    on(box,'pointerdown',function(e){
      if(e.target!==box||pts.size>=2) return;
      box.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]);
      Preview.drag={update:follow};
      const v=P.get();
      if(pts.size===1){ v0={dx:+v.dx||0,dy:+v.dy||0,zoom:v.zoom||1,ox:v.ox,oy:v.oy}; cancelled=false; }
      if(pts.size===2){ const p=Array.from(pts.values()); st={pinch:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),z:v.zoom||1}; return; }
      st={x:e.clientX,y:e.clientY,dx:+v.dx||0,dy:+v.dy||0,z:v.zoom||1,g:slopNew(e),G:geo()};
    });
    on(box,'pointermove',function(e){
      if(!st||!pts.has(e.pointerId)) return;
      pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(st.pinch){ const p=Array.from(pts.values()); if(p.length<2) return; P.set({zoom:clamp(round(st.z*Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])/st.pinch,2),.2,5)},true); return; }
      if(!slopOk(st.g,e)) return;
      /* 손가락을 따라 그대로: 먼저 잘려 있던 부분이 들어오고, 사진 끝을 넘으면 틀 밖으로도 (빈 곳은 바탕이 보인다).
         1.11.8 — 끌기가 시작되는 순간 손가락까지 튀지 않게 문턱만큼 뺀다(slopDX · slopDY) */
      const G=st.G, X=split(G.Lx+slopDX(st.g,e,st.x)/s,G.Ax,G.ox,G.bw), Y=split(G.Ly+slopDY(st.g,e,st.y)/s,G.Ay,G.oy,G.bh);
      P.set({ox:round(X.o*100,2),oy:round(Y.o*100,2),dx:round(X.d,2),dy:round(Y.d,2)},true);
    });
    const end=e=>{
      if(!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId); if(e.type==='pointercancel') cancelled=true;
      /* 두 손가락 중 하나를 떼면, 남은 손가락으로 이어서 끌 때 튀지 않게 그 자리에서 다시 잡는다 */
      if(pts.size===1&&st&&st.pinch){ const id=pts.keys().next().value, p=pts.get(id), v=P.get(); st={x:p[0],y:p[1],dx:+v.dx||0,dy:+v.dy||0,z:v.zoom||1,g:{pid:id,x0:p[0],y0:p[1],sl:9,go:false,bx:0,by:0},G:geo()}; return; }
      if(!pts.size){ st=null; if(cancelled&&v0) P.set(v0,true); Hist.commit(); Preview.drag=null; scheduleRender(); }
    };
    on(box,'pointerup',end); on(box,'pointercancel',end);
    on(box,'wheel',function(e){ e.preventDefault(); const v=P.get(); P.set({zoom:clamp(round((v.zoom||1)*Math.pow(1.0015,-e.deltaY),2),.2,5)},true); },{passive:false});
    /* 폭 조정: 안쪽 가장자리 */
    if(side){
      const rz=el('div','rz'), hz=side==='left'||side==='right';
      if(hz){ rz.style.cssText='width:12px;height:60px;top:50%;margin-top:-30px;'+(side==='left'?'right:-7px':'left:-7px')+';cursor:ew-resize'; }
      else { rz.style.cssText='height:12px;width:60px;left:50%;margin-left:-30px;'+(side==='top'?'bottom:-7px':'top:-7px')+';cursor:ns-resize'; }
      box.appendChild(rz);
      let rs=null;
      on(rz,'pointerdown',e=>{ e.stopPropagation(); if(rs) return; rz.setPointerCapture(e.pointerId); rs={x:e.clientX,y:e.clientY,v:+P.get().size||(panelSideSize(id)),v0:P.get().size,g:slopNew(e)}; Preview.drag={update:follow}; });
      on(rz,'pointermove',e=>{
        if(!rs||!rz.hasPointerCapture(e.pointerId)||!slopOk(rs.g,e)) return;
        const pw=Preview.page.offsetWidth, d=hz?slopDX(rs.g,e,rs.x):slopDY(rs.g,e,rs.y);
        const sign=(side==='left'||side==='top')?1:-1;
        P.set({size:clamp(round(rs.v+sign*d/s/pw*100,1),8,85)},true);
      });
      /* 폰에서 손가락이 끊겨도(pointercancel) 끄는 상태가 남지 않게 */
      const rzEnd=e=>{ if(!rs||(e&&e.pointerId!==rs.g.pid)) return; const q=rs; rs=null;
        if(e&&e.type==='pointercancel'&&q.g.go) P.set({size:q.v0},true);
        if(q.g.go) Hist.commit(); Preview.drag=null; scheduleRender(); };
      on(rz,'pointerup',rzEnd); on(rz,'pointercancel',rzEnd);
    }
    function follow(){
      const m=id==='slot:bg'?$('[data-slot="bg"]',Preview.page):$$('[data-panel]',Preview.page).find(x=>x.getAttribute('data-panel')===id);
      if(m){ const q=Preview.rectOf(m); Preview.place(box,q.x,q.y,q.w,q.h); }
    }
    /* 막대 */
    const bar=el('div','pnl-bar');
    bar.appendChild(btn('사진 바꾸기',()=>choosePhoto(id)));
    if(isBg) bar.appendChild(btn('화면 비율',()=>{ S.ui.panel=null; openPageEdit(); }));
    if(isBg&&th.scr) [['band','fitBand','가운데 띠'],['w','fitW','가로폭 채우기'],['h','fitH','세로폭 채우기']].forEach(function(q){
      const b=el('button','ico'+((th.scr.fit||'band')===q[0]?' on':''),ico(q[1])); b.title=q[2]; b.setAttribute('aria-label',q[2]);
      on(b,'click',()=>{ Themes.setOv(S.doc.theme,'scr.fit',q[0]); themeCommit(); }); bar.appendChild(b);
    });
    if(side){
      const v=P.get();
      /* 테마 사진 창은 테마의 그라데이션이 기본 */
      const baseP=/^slot:/.test(id)?((TH().panels||[]).find(q=>q.slot===id.slice(5))||{}):{};
      const fadeNow=()=>P.get().fade||baseP.fade;
      const fOn=fadeNow()&&fadeNow()!=='none';
      bar.appendChild(btn(fOn?'그라데이션 끄기':'그라데이션 넣기',()=>{ P.set({fade:fOn?'none':'end'}); }));
    }
    /* 흑백 | 판화: 이 사진의 효과 — 테마 효과(판화 계조 · 흑백)와 같으면 테마 것을 따른다 */
    const thN=TH(), baseF=isBg?(thN.bg.photo.filter||'none'):/^slot:/.test(id)?(((thN.panels||[]).find(q=>q.slot===id.slice(5))||{}).filter||'none'):'none';
    const rec=P.get();
    fxButtons(bar,{cur:rec.filter||baseF,base:baseF,rec:rec,theme:isBg&&/thresh|duo/.test(baseF)&&!rec.pa,set:v=>{ P.set(v); Preview.overlays(); }});
    bar.appendChild(btn('맞춤',()=>{ P.set({dx:0,dy:0,zoom:1,ox:50,oy:50}); Preview.overlays(); }));
    /* 더한 사진 창의 자리: 왼쪽 · 위 · 오른쪽 · 아래 (모든 장 같이) */
    if(!isBg&&!/^slot:/.test(id)){
      const sg=UI.seg([['left','← 왼쪽'],['top','↑ 위'],['right','→ 오른쪽'],['bottom','↓ 아래']],side,v=>{ if(v===side) return; P.set({side:v}); toast({left:'왼쪽',top:'위',right:'오른쪽',bottom:'아래'}[v]+'으로 옮겼습니다'); });
      sg.title='사진 창 자리'; sg.classList.add('pnl-side'); bar.appendChild(sg);
    }
    /* 나눈 장: 이 장 사진만 따로 고치기 ↔ 모든 장 같이 */
    if(S.pages>1){
      const own=P.own();
      bar.appendChild(el('span','pg-tag',own?(S.page+1)+'번째 장만':'모든 장 같이'));
      const ob=btn(own?'모든 장과 같게':'이 장만 따로',()=>{ if(own){ P.dropOwn(); toast('모든 장과 같은 사진으로 — 이 장에만 넣은 사진은 뺐습니다'); } else { P.makeOwn({}); toast('이제 이 장 사진만 따로 고칩니다 (사진 바꾸기 · 위치 · 배율)'); } });
      ob.title=own?'이 장에만 넣은 사진을 빼고 다른 장과 같게':'지금 사진을 이 장 것으로 떼어 내 — 다른 장은 그대로 두고 이 장만 바꾸거나 옮기기';
      bar.appendChild(ob);
    }
    if(!isBg&&!/^slot:/.test(id)) bar.appendChild(btn('창 지우기',()=>{ change(d=>{ d.panels=d.panels.filter(p=>p.id!==id); const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ delete A[n][id]; if(!Object.keys(A[n]).length) delete A[n]; }); }); S.ui.panel=null; scheduleRender(); }));
    const done=btn('완료',()=>{ S.ui.panel=null; scheduleRender(); }); done.className='pri'; bar.appendChild(done);
    o.appendChild(bar);
    if(!isBg&&!/^slot:/.test(id)) this.pmGrip(o,r,'pnl',id);   /* 1.10.6 다른 자리로 옮기기(테마 사진 창은 테마 자리라 빼고) */
    const bw=bar.offsetWidth;
    bar.style.left=((r.x+r.w/2)*s-bw/2)+'px'; bar.style.top=((r.y+r.h)*s+8)+'px';
    clampBar(bar); barGrip(bar,'pnl:'+id);
    function btn(t,fn){ const b=el('button',null,esc(t)); on(b,'click',fn); return b; }
  },
  /* 스티커 손잡이 상자 */
  handles:function(){
    const st=(S.doc.stickers||[]).find(x=>x.id===S.ui.sel); if(!st){ S.ui.sel=null; return; }
    const n=$('[data-stk="'+st.id+'"]',this.page); if(!n) return;
    const s=this.scale, w=+st.w, h=parseFloat(n.style.height);
    const box=el('div','hbox');
    box.style.cssText='left:'+(st.x-w/2)*s+'px;top:'+(st.y-h/2)*s+'px;width:'+w*s+'px;height:'+h*s+'px;transform:rotate('+(st.rot||0)+'deg)';
    /* 손잡이를 잡는 범위: 폰은 넓게 — 다만 작은 스티커는 가운데(옮기기)를 가리지 않을 만큼만 */
    box.style.setProperty('--hit',clamp(Math.min(w,h)*s*.24,6,IS_TOUCH?18:10)+'px');
    const mv=el('div','mv'); box.appendChild(mv);
    box.appendChild(el('div','stem'));
    const rot=el('div','h rot'); rot.style.cssText='left:50%;top:-30px'; box.appendChild(rot);
    const corners=[['0%','0%'],['100%','0%'],['0%','100%'],['100%','100%']].map(function(c){ const hd=el('div','h'); hd.style.left=c[0]; hd.style.top=c[1]; box.appendChild(hd); return hd; });
    this.ovl.appendChild(box);
    const pw=this.page.offsetWidth, ph=this.page.offsetHeight;
    const self=this;
    function guideLines(x,y){
      $$('.guide-ln',self.ovl).forEach(g=>g.remove());
      if(x){ const g=el('div','guide-ln'); g.style.cssText='left:'+(pw/2*s-.75)+'px;top:0;width:1.5px;height:'+ph*s+'px'; self.ovl.appendChild(g); }
      if(y){ const g=el('div','guide-ln'); g.style.cssText='top:'+(ph/2*s-.75)+'px;left:0;height:1.5px;width:'+pw*s+'px'; self.ovl.appendChild(g); }
    }
    /* 끄는 상태는 Preview 에 둔다(_stkD) — 끄는 도중 손잡이 상자가 다시 만들어져도(고치는 칸이 열리며 미리보기가 다시 맞춰질 때 등)
       같은 끌기가 이어지고, 손을 떼면 꼭 끝난다. 움직임 · 손 떼기는 문서에서 받는다(잡은 손잡이가 사라져도) */
    function follow(){ const m=$('[data-stk="'+st.id+'"]',self.page); const hh=m?parseFloat(m.style.height):h; box.style.left=(st.x-st.w/2)*s+'px'; box.style.top=(st.y-hh/2)*s+'px'; box.style.width=st.w*s+'px'; box.style.height=hh*s+'px'; box.style.transform='rotate('+(st.rot||0)+'deg)'; }
    const grab=()=>{ self.drag={update:follow}; };
    const orig=()=>({x:st.x,y:st.y,w:st.w,rot:st.rot});
    const cap=(x,e)=>{ try{ x.setPointerCapture(e.pointerId); }catch(_){} };
    if(self._stkD) self._stkD.id=st.id;
    on(mv,'pointerdown',e=>{ e.stopPropagation(); if(self._stkD) return; cap(mv,e); self._stkD={id:st.id,m:'mv',x:e.clientX,y:e.clientY,sx:st.x,sy:st.y,g:slopNew(e),o:orig()}; grab(); });
    on(rot,'pointerdown',e=>{ e.stopPropagation(); if(self._stkD) return; cap(rot,e); self._stkD={id:st.id,m:'rot',g:slopNew(e),o:orig()}; grab(); });
    corners.forEach(c=>on(c,'pointerdown',e=>{ e.stopPropagation(); if(self._stkD) return; cap(c,e); const p=self.toPage(e.clientX,e.clientY); self._stkD={id:st.id,m:'sz',d0:Math.max(8,Math.hypot(p.x-st.x,p.y-st.y)),w:st.w,g:slopNew(e),o:orig()}; grab(); }));
    function move(e){
      const d=self._stkD;
      if(!d||d.id!==st.id||!slopOk(d.g,e)) return;
      if(!self.drag) grab();
      const p=self.toPage(e.clientX,e.clientY);
      if(d.m==='mv'){
        let x=d.sx+slopDX(d.g,e,d.x)/s, y=d.sy+slopDY(d.g,e,d.y)/s;
        const T=8/s*Math.max(1,s*1.2);
        /* 가운데: 한 번 붙으면 조금 더 멀어져야 떨어진다 */
        const sx=Math.abs(x-pw/2)<(d.cx?T*1.8:T), sy=Math.abs(y-ph/2)<(d.cy?T*1.8:T); d.cx=sx; d.cy=sy;
        if(sx) x=pw/2; if(sy) y=ph/2;
        st.x=round(x,1); st.y=round(y,1); guideLines(sx,sy);
      }else if(d.m==='sz'){
        st.w=round(clamp(d.w*Math.hypot(p.x-st.x,p.y-st.y)/d.d0,24,pw*3),1);
      }else{
        let a=Math.atan2(p.y-st.y,p.x-st.x)*180/Math.PI+90;
        for(const k of [0,45,90,135,180,-45,-90,-135,-180]) if(Math.abs(a-k)<4) a=k;
        st.rot=round(((a+540)%360)-180,1);
      }
      saveDoc(); scheduleRender();
    }
    function up(e){
      const d=self._stkD;
      if(!d||(e&&e.pointerId!=null&&d.g.pid!=null&&e.pointerId!==d.g.pid)) return;
      self._stkD=null; self.drag=null; guideLines(false,false);
      if(d.g.go&&e&&e.type==='pointercancel'){ Object.assign(st,d.o); saveDoc(); }
      else if(d.g.go) Hist.commit();
      scheduleRender(); refreshInspector();
    }
    self._stkMove=move; self._stkUp=up;
  },
  /* 테마 편집: 글상자를 끌어 옮기고 폭을 바꾼다 */
  boxDrag:function(){
    const self=this, s=this.scale, th=this.th, fixed=th.page.h>0;
    $$('.mm-box',this.page).forEach(function(n){
      const bi=n.getAttribute('data-box'), key=bi==='2'?'box2':'box';
      const r=self.rectOf(n);
      const d=el('div','boxdrag'); self.place(d,r.x,r.y,r.w,r.h);
      d.appendChild(el('span','tag','글상자 '+bi+' · 끌어서 옮기기'));
      const R=el('div','bw'), L=el('div','bw l'); d.appendChild(R); d.appendChild(L);
      self.ovl.appendChild(d);
      let g=null;
      function follow(){ const m=$('.mm-box[data-box="'+bi+'"]',self.page); if(m){ const q=self.rectOf(m); self.place(d,q.x,q.y,q.w,q.h); } }
      const o0=()=>{ const b=(Themes.ov[S.doc.theme]||{})[key]||{}; return {x:b.x,y:b.y,w:b.w}; };
      on(d,'pointerdown',e=>{ if(e.target!==d||g) return; d.setPointerCapture(e.pointerId); const b=th[key]; g={m:'mv',x:e.clientX,y:e.clientY,bx:+b.x||0,by:+b.y||0,s:slopNew(e),o:o0()}; self.drag={update:follow}; });
      [R,L].forEach((h,i)=>on(h,'pointerdown',e=>{ e.stopPropagation(); if(g) return; h.setPointerCapture(e.pointerId); g={m:'w',x:e.clientX,w:r.w,side:i?-1:1,center:th[key].ah==='center',s:slopNew(e),o:o0()}; self.drag={update:follow}; }));
      function mv(e){
        if(!g||!slopOk(g.s,e)) return;
        if(g.m==='mv'){
          let x=round(g.bx+slopDX(g.s,e,g.x)/s), y=round(g.by+slopDY(g.s,e,g.y)/s);
          if(th[key].ah==='center'&&Math.abs(x)<10/s) x=0;
          if(th[key].av==='middle'&&Math.abs(y)<10/s) y=0;
          if(th[key].ah==='right') x=Math.min(x,0);
          setOv(key+'.x',x,true); if(fixed||key==='box2'||y) setOv(key+'.y',y,true);
        }else{
          const dx=slopDX(g.s,e,g.x)/s*g.side*(g.center?2:1);
          setOv(key+'.w',Math.max(120,round(g.w+dx)),true);
        }
      }
      function up(e){
        if(!g||(e&&e.pointerId!==g.s.pid)) return;
        const q=g; g=null; self.drag=null;
        if(q.s.go&&e&&e.type==='pointercancel'){ const id=S.doc.theme; ['x','y','w'].forEach(k=>Themes.setOv(id,key+'.'+k,q.o[k])); }
        scheduleRender(); refreshInspector(); refreshOvNote();
      }
      [d,R,L].forEach(x=>{ on(x,'pointermove',mv); on(x,'pointerup',up); on(x,'pointercancel',up); });
    });
  },
  /* ---------- 아래 막대 ---------- */
  under:function(){
    const u=$('#underbar'); if(!u) return;
    const h0=u.offsetHeight;
    this._under(u);
    /* 알약 줄 높이가 바뀌면 미리보기 크기를 다시 맞춘다 */
    if(this.page&&u.offsetHeight!==h0){ this.fit(); this.overlays(); }
    this.zbPlace();
  },
  _under:function(u){
    const zb=this._zb||(this._zb=$('#zoomBar')), rc=$('#rcol'), stg=$('#stage');
    /* 배율: 넓은 화면은 오른쪽 그대로, 높이는 미리보기 바로 아래 / 폰은 도구함 바로 아래 */
    if(zb&&rc&&stg){
      /* 폰은 되돌리기 묶음과 한 줄(#zoomRow) — 한 덩어리라 미리보기 칸이 움직여도 같이 움직인다 */
      const wide=innerWidth>860, zr=$('#zoomRow')||rc, want=wide?stg:zr;
      if(zb.parentNode!==want) want.appendChild(zb);
      zb.classList.toggle('zb-float',wide);
    }
    u.innerHTML='';
    const dock=$('#toolDock'); if(dock) dock.innerHTML='';
    if(S.ui.split){ const old=$('.pop-al'); if(old) old.remove(); }
    if(!S.doc.raw.trim()) return;
    const mobile=innerWidth<=860, th=this.th||TH();
    if(S.ui.split){
      const r0=el('div','ub-row');
      r0.appendChild(tool(ico('cut')+'나누기 끝',()=>{ S.ui.split=false; scheduleRender(); },true));
      r0.appendChild(tool('모두 합치기',()=>{ change(d=>{ d.breaks=[]; }); toast('한 장으로 합쳤습니다'); }));
      r0.appendChild(tool('자동으로 나누기',()=>autoSplit()));
      r0.appendChild(el('span','hint','문단 사이 ✂ 를 누르면 그 아래가 다음 장이 됩니다'));
      u.appendChild(r0); return;
    }
    /* 도구: 오른쪽 세로 도구함 (폰도 옆으로 — 미리보기 아래 자리를 아낀다) */
    const tl=el('div','dock-in'+(mobile?' mini':''));
    function tb(icon,label,fn,onx,title){ const x=el('button','tb'+(onx?' on':''),ico(icon)+'<span>'+label+'</span>'); x.title=title||label; x.setAttribute('aria-label',title||label); on(x,'click',fn); tl.appendChild(x); return x; }
    function sep(){ tl.appendChild(el('i','sep')); }
    tb('cut','나누기',()=>{ S.ui.split=true; S.ui.mark=null; S.ui.sel=null; S.ui.panel=null; document.body.classList.remove('marking'); scheduleRender(); },false,'이미지 나누기');
    if((S.doc.breaks||[]).length) tb('merge','합치기',()=>{ change(d=>{ d.breaks=[]; }); S.page=0; toast('한 장으로 합쳤습니다'); },false,'나눈 장 모두 합치기');
    tb('stk','스티커',()=>addSticker());
    tb('img','사진 추가',()=>{ S.ui.addPhoto=!S.ui.addPhoto; S.ui.addInl=false; S.ui.pageEdit=false; if(S.ui.addPhoto) toast('가장자리 ＋ 는 사진 창, 가운데 ‘＋ 문단 내 삽입’은 글 사이에 사진'); Preview.overlays(); Preview.under(); },S.ui.addPhoto,'사진 창 · 글 사이 사진 더하기');
    sep();
    [['fx','효과'],['del','삭제·가리기'],['hl','형광펜']].forEach(m=>tb(m[0],m[1],()=>{ setMarkTool(S.ui.mark===m[0]?null:m[0]); if(S.ui.mark==='hl') toast(IS_TOUCH?'칠할 글을 길게 눌러 고르세요 — 고르면 색 막대가 떠요':'칠할 글을 끌어 고르세요 — 고르면 색 막대가 떠요'); },S.ui.mark===m[0],m[0]==='hl'?'형광펜 — 글을 먼저 고르고 색을 고릅니다':m[0]==='fx'?'효과 — 글을 고른 뒤 굵게 · 기울임 · 취소선 · 밑줄 · 글자색':'삭제·가리기 — 글을 고른 뒤 [삭제] 또는 [가리기]'));
    sep();
    const AL={left:['al','왼쪽 정렬'],center:['ac','가운데 정렬'],right:['ar','오른쪽 정렬'],justify:['aj','양쪽 맞춤']}, cur=AL[th.text.align]||AL.left;
    const zb2=tb('tsize','글자',()=>sizePop(zb2,false),false,'글자 크기 — '+th.text.size+'px · 글꼴'); zb2.setAttribute('data-pop','size');
    const ab=tb(cur[0],'문단',()=>alignPop(ab,false),false,'문단 — '+cur[1]+' · 자간 '+(+th.text.ls||0)+'em · 행간 '+th.text.lh); ab.setAttribute('data-pop','align');
    if(dock){ dock.appendChild(tl); dockPlace(); }
    /* 미리보기 아래: 장 넘기기 · (칠하는 중이면) 색과 도움말 · 화자 */
    const r1=el('div','ub-row');
    if(S.pages>1||S.page>0){
      const nav=el('div','pnav');
      const pv=el('button',null,'‹'), nx=el('button',null,'›'), bb=el('b',null,(S.page+1)+' / '+S.pages);
      on(pv,'click',()=>gotoPage(S.page-1)); on(nx,'click',()=>gotoPage(S.page+1));
      nav.appendChild(pv); nav.appendChild(bb); nav.appendChild(nx); r1.appendChild(nav);
    }
    if(false){
      const pal=el('div','hlpal');
      Settings.hlColors.forEach(function(c,i){
        const x=el('button',i===S.ui.hlColor?'on':''); x.style.background=c; x.setAttribute('aria-label','형광펜 색');
        on(x,'click',()=>{ S.ui.hlColor=i; Preview.under(); });
        onHold(x,()=>{ Picker.open({value:c,anchor:x,onInput:v=>{ Settings.hlColors[i]=v; x.style.background=v; Set_.save(); }}); });
        pal.appendChild(x);
      });
      const add=el('button','add','＋'); add.title='색 바꾸기 (색을 꾹 / 두 번 눌러도 됩니다)';
      on(add,'click',()=>Picker.open({value:Settings.hlColors[S.ui.hlColor],anchor:add,onInput:v=>{ Settings.hlColors[S.ui.hlColor]=v; Set_.save(); $$('button',pal)[S.ui.hlColor].style.background=v; }}));
      pal.appendChild(add); (mobile?null:r1)&&r1.appendChild(pal);
      if(mobile) this._pal=pal;
    }
    if(S.ui.mark){
      r1.appendChild(el('span','hint',S.ui.mark==='fx'?'글을 끌어 고른 뒤 옆에 뜨는 B · I · 취소선 · 밑줄 · 글자색을 누르세요 · 효과 준 곳을 누르면 바꾸기 · 지우기':S.ui.mark==='del'||S.ui.mark==='mask'?'글을 끌어 고른 뒤 옆에 뜨는 [삭제] · [가리기]를 누르세요 · 표시를 누르면 되살립니다':(IS_TOUCH?'길게 눌러 칠할 글을 고르면 색 막대가 떠요 · 칠한 곳을 누르면 색 바꾸기 · 지우기':'칠할 글을 끌어 고르면 색 막대가 떠요 (이 단추 없이도 돼요) · 칠한 곳을 누르면 색 바꾸기 · 지우기')));
      if((S.doc.marks||[]).length) r1.appendChild(tool('표시 모두 지우기',()=>{ change(d=>{ d.marks=[]; }); }));
    }
    if(r1.childNodes.length) u.appendChild(r1);
    let r3=null;
    if(th.sp.avatar||th.sp.name){
      const sps=docSpeakers(S.doc,th);
      if(sps.length){
        r3=el('div','spk-strip');
        sps.slice(0,14).forEach(function(i){
          const x=el('button','spk'+(i.missing&&Themes.usesAvatar(th)?' miss':''));
          x.innerHTML=(i.av?'<img alt="" src="'+i.av+'">':'<span class="av" style="background:'+i.color+'">'+esc(initials(i.name))+'</span>')+esc(i.name)+'<span class="cam">프로필</span>';
          x.title=i.name+' 프로필 (이름 · 색 · 사진)';
          on(x,'click',()=>openProfile(i.name,i.raw));
          r3.appendChild(x);
        });
        if(!mobile) u.appendChild(r3);
      }
    }
    if(mobile){
      const mr=el('div','ub-mrow');
      if(S.ui.mark==='hl'&&this._pal) mr.appendChild(this._pal); else if(r3) mr.appendChild(r3);
      if(mr.childNodes.length) u.appendChild(mr);
    }
    this._pal=null;
    function tool(h,fn,onx){ const x=el('button','tool'+(onx?' on':''),h); on(x,'click',fn); return x; }
  }
};

/* ---------- 손잡이 끌기 공통 ----------
   손 떨림 · 터치 튐에 안 흔들리게: 처음 누른 손가락만 따르고(두 번째 손가락은 무시),
   조금(터치 9px · 마우스 3px) 움직인 뒤부터 끈다 — 눌렀다 떼기만 하면 아무것도 바뀌지 않는다.
   브라우저가 끌기를 가져가면(pointercancel) 처음대로 되돌린다 */
function slopNew(e){ return {pid:e?e.pointerId:null,x0:e?e.clientX:0,y0:e?e.clientY:0,sl:e&&e.pointerType==='mouse'?3:9,go:false,bx:0,by:0}; }
/* 1.10.6 — 끌기가 시작되는 순간 잡은 것이 손가락까지 한 번에 튀던 것(폰 9px)을 없앤다: 문턱을 넘은 만큼(bx · by)을 빼고 그 자리에서부터 따라온다.
   끄는 쪽은 (지금 − 누른 곳 − g.bx) 로 잰다 — slopDX · slopDY */
function slopOk(g,e){
  if(!g||(g.pid!=null&&e.pointerId!==g.pid)) return false;
  if(!g.go){
    const dx=e.clientX-g.x0, dy=e.clientY-g.y0, d=Math.hypot(dx,dy);
    if(d>=g.sl){ g.go=true; g.bx=d?dx*g.sl/d:0; g.by=d?dy*g.sl/d:0; }
  }
  return g.go;
}
function slopDX(g,e,x){ return e.clientX-x-((g&&g.bx)||0); }
function slopDY(g,e,y){ return e.clientY-y-((g&&g.by)||0); }
/* 붙는 자리(가장자리 · 가운데): 한 번 붙으면 조금 더 멀어져야 떨어진다 — 손을 뗄 때의 떨림으로 어긋나지 않게 */
function snapPick(list,v,tol,prev){
  if(prev!=null&&list[prev]&&Math.abs(v-list[prev][0])<tol*1.8) return prev;
  const i=list.findIndex(a=>Math.abs(v-a[0])<tol); return i<0?null:i;
}
/* ---------- 사진 창 ---------- */
/* 사진 칸(테마 사진 · 가장자리 사진 창) 고치기 — 나눈 장에서 이 장에만 따로 넣은 사진이 있으면 그것을, 없으면 모든 장이 같이 쓰는 것을.
   창 폭(size) 같은 틀은 늘 모든 장 같이 */
function panelRef(id,page){
  const pg=page==null?S.page:page, slot=/^slot:/.test(id)?id.slice(5):null;
  const key=()=>slot?photoAdjKey(S.doc.theme,slot):id;
  const own=()=>!!pagePhoto(S.doc,pg,key());
  const sharedGet=()=>slot?docPhoto(S.doc,S.doc.theme,slot):Object.assign({},(S.doc.panels||[]).find(p=>p.id===id)||{});
  function sharedSet(d,o){
    o=Object.assign({},o);
    if(slot){
      if('asset' in o){ d.photoT=d.photoT||{}; d.photoT[d.theme]=o.asset||''; delete o.asset; }
      if(Object.keys(o).length){ d.photoAdj=d.photoAdj||{}; const k=photoAdjKey(d.theme,slot); d.photoAdj[k]=Object.assign({},d.photoAdj[k]||{},o); }
    }else{ const p=(d.panels||[]).find(x=>x.id===id); if(p) Object.assign(p,o); }
  }
  function ownSet(d,o){ d.pagePh=d.pagePh||{}; const P=d.pagePh[pg]=d.pagePh[pg]||{}; P[key()]=Object.assign({},P[key()]||{},o); }
  return {
    page:pg, own:own,
    get:()=>slot?docPhoto(S.doc,S.doc.theme,slot,pg):Object.assign(sharedGet(),pagePhoto(S.doc,pg,id)||{}),
    set:(o,live)=>change(d=>{
      if(!own()){ sharedSet(d,o); return; }
      const ph={}, rest={};
      Object.keys(o).forEach(k=>{ (PAGE_PH_KEYS.indexOf(k)>=0?ph:rest)[k]=o[k]; });
      if(Object.keys(ph).length) ownSet(d,ph);
      if(Object.keys(rest).length) sharedSet(d,rest);
    },{hist:!live}),
    /* 이 장만 따로: 지금 모든 장이 같이 쓰는 사진 · 위치를 이 장 것으로 옮겨 놓고 o 를 얹는다 */
    makeOwn:(o)=>{
      const cur=sharedGet(), base={};
      PAGE_PH_KEYS.forEach(k=>{ if(cur[k]!=null&&cur[k]!=='') base[k]=cur[k]; });
      change(d=>ownSet(d,Object.assign(base,o||{})));
    },
    /* 모든 장과 같게: 이 장에만 넣은 사진을 치운다 */
    dropOwn:()=>change(d=>{ const P=(d.pagePh||{})[pg]; if(P){ delete P[key()]; if(!Object.keys(P).length) delete d.pagePh[pg]; } }),
    /* 모든 장에: 장마다 따로 넣은 것을 모두 치운다 */
    dropAll:()=>change(d=>{ const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ delete A[n][key()]; if(!Object.keys(A[n]).length) delete A[n]; }); },{hist:false})
  };
}
/* 나눈 장이면 사진을 이 장에만 넣을지, 모든 장에 넣을지 */
async function askPagePlace(){
  if(!(S.pages>1)) return 'all';
  return Modal.choice('어느 장에 넣을까요?','지금 '+(S.page+1)+' / '+S.pages+' 장을 보고 있어요.',[
    {t:'이 장에만',d:(S.page+1)+'번째 장만 — 다른 장은 그대로',v:'one'},
    {t:'모든 장에',d:'나눈 장 모두 이 사진으로 (장마다 따로 넣은 사진도 바뀜)',v:'all'}]);
}
/* 손잡이 막대는 미리보기 안에서만 — 폭이 모자라면 줄을 바꾼다 */
/* 고치기 막대: 왼쪽 손잡이(⋮⋮)나 빈 곳을 끌면 막대를 옮기고, 손잡이를 누르면 접어 치운다(다시 누르면 펼침).
   옮긴 자리 · 접힘은 같은 것을 고치는 동안 남는다 (다른 사진 · 글상자를 열면 처음 자리) */
function barPlace(bar,x,y){
  bar.style.position='fixed'; bar.style.maxWidth=Math.max(160,innerWidth-16)+'px';
  const w=bar.offsetWidth, h=bar.offsetHeight;
  bar.style.left=Math.round(clamp(x,4,Math.max(4,innerWidth-w-4)))+'px';
  bar.style.top=Math.round(clamp(y,4,Math.max(4,innerHeight-h-4)))+'px';
}
function barGrip(bar,key){
  const g=el('span','bar-grip',ico('grip',14)); g.title='끌어서 막대 옮기기 · 누르면 접기/펼치기'; g.setAttribute('aria-label','막대 옮기기 · 접기');
  bar.insertBefore(g,bar.firstChild);
  const B=S.ui.barPos&&S.ui.barPos.key===key?S.ui.barPos:null;
  if(B&&B.min) bar.classList.add('min');
  if(B&&B.x!=null){ bar._moved=true; barPlace(bar,B.x,B.y); }
  on(bar,'pointerdown',function(e){
    if(e.target!==bar&&!e.target.closest('.bar-grip,.pnl-hint')) return;
    e.preventDefault(); e.stopPropagation();
    try{ bar.setPointerCapture(e.pointerId); }catch(_){}
    const r=bar.getBoundingClientRect(), st={x:e.clientX,y:e.clientY,l:r.left,t:r.top,moved:false,grip:!!e.target.closest('.bar-grip'),pid:e.pointerId,bx:0,by:0};
    /* 1.10.6 — 잡은 손가락만 · 문턱(5px)을 넘은 자리에서부터 따라온다(한 번에 튀지 않게) */
    const mv=ev=>{ if(ev.pointerId!==st.pid) return; const dx=ev.clientX-st.x, dy=ev.clientY-st.y, d=Math.hypot(dx,dy);
      if(!st.moved){ if(d<5) return; st.bx=dx*5/d; st.by=dy*5/d; }
      st.moved=true; bar.classList.add('dragging'); bar._moved=true; barPlace(bar,st.l+dx-st.bx,st.t+dy-st.by); };
    const up=ev=>{
      if(ev.pointerId!==st.pid) return;
      bar.removeEventListener('pointermove',mv); bar.removeEventListener('pointerup',up); bar.removeEventListener('pointercancel',up);
      bar.classList.remove('dragging');
      const cur=S.ui.barPos&&S.ui.barPos.key===key?S.ui.barPos:{key:key};
      if(st.moved){ const q=bar.getBoundingClientRect(); cur.x=q.left; cur.y=q.top; }
      else if(ev.type==='pointerup'&&st.grip){   /* 잡은 채라 놓을 때의 대상은 막대 — 누른 곳으로 판단 */
        cur.min=!cur.min; bar.classList.toggle('min',cur.min);
        if(bar._moved){ const q=bar.getBoundingClientRect(); barPlace(bar,q.left,q.top); }
      }
      S.ui.barPos=cur;
    };
    bar.addEventListener('pointermove',mv); bar.addEventListener('pointerup',up); bar.addEventListener('pointercancel',up);
  });
}
function clampBar(bar){
  const o=Preview.ovl; if(!o) return;
  if(bar._moved) return;   /* 손으로 옮긴 막대는 그 자리 그대로 */
  const W=parseFloat(o.style.width)||o.offsetWidth, H=parseFloat(o.style.height)||o.offsetHeight;
  if(innerWidth<=860){
    /* 폰: 다른 막대와 절대 겹치지 않게 — 오른쪽 기둥(도구함 · 되돌리기 · 배율)의 왼쪽까지만, 위 배경 줄 아래로.
       자리: 기준(사진 손잡이 상자 등)이 있으면 그 조금 아래 → 안 되면 위 → 그래도 안 되면 칸 안. 없으면 미리보기 칸 아래쪽 */
    const st=$('#stage').getBoundingClientRect();
    let right=innerWidth-8;
    $$('#rcol .dock-in, #zoomRow > :not([hidden]), #histPill:not([hidden])').forEach(function(n){ if(!n.offsetWidth) return; const q=n.getBoundingClientRect(); right=Math.min(right,q.left-8); });
    const bb=$('#bgBar'), bq=bb&&!bb.hidden&&bb.offsetHeight?bb.getBoundingClientRect():null;
    const topMin=Math.max(st.top+8,bq?bq.bottom+6:0), vis=Math.min(st.bottom,innerHeight)-6;
    bar.style.position='fixed'; bar.style.maxWidth=Math.max(160,right-8)+'px';
    const w=bar.offsetWidth, h=bar.offsetHeight, a=bar._anchor?bar._anchor():null;
    const cx=a?a.left+a.width/2:(right+8)/2;
    bar.style.left=Math.round(Math.max(8,Math.min(cx-w/2,right-w)))+'px';
    let top;
    if(a){
      const below=a.bottom+10, above=a.top-h-10;
      top=below+h<=vis?below:above>=topMin?above:Math.max(topMin,Math.min(below,vis-h));
    }else top=Math.max(topMin,st.bottom-h-26);
    bar.style.top=Math.round(top)+'px';
    return;
  }
  bar.style.maxWidth=Math.max(150,W-8)+'px';
  const l=clamp(parseFloat(bar.style.left)||0,4,Math.max(4,W-bar.offsetWidth-4));
  const t=clamp(parseFloat(bar.style.top)||0,4,Math.max(4,H-bar.offsetHeight-4));
  bar.style.left=l+'px'; bar.style.top=t+'px';
}
function panelSideSize(id){
  if(/^slot:/.test(id)){ const slot=id.slice(5), p=(TH().panels||[]).find(x=>x.slot===slot); return p?+p.size||30:30; }
  return 30;
}
function panelSide(id){
  if(/^slot:/.test(id)){ const slot=id.slice(5), p=(TH().panels||[]).find(x=>x.slot===slot); return p?p.side:null; }
  const p=(S.doc.panels||[]).find(x=>x.id===id); return p?p.side:null;
}
/* 테마 사진 칸: 테마 패널 크기를 문서에서 바꾸면 doc.photos 쪽에 size 를 둔다 */
/* 사진 테마들이 함께 쓰는 사진을 바꾼다 — 새 사진이면 테마마다 맞춰 둔 위치 · 배율은 지우고 흑백 · 폭 · 그라데이션은 둔다 */
/* 이 테마의 사진만 바꾼다 (다른 사진 테마는 그대로) — 위치 · 배율도 이 테마 것만 처음대로 */
function setMainPhoto(asset){
  change(d=>{
    d.photoT=d.photoT||{}; d.photoT[d.theme]=asset||'';
    const A=d.photoAdj||{};
    Object.keys(A).forEach(k=>{ if(k.indexOf(d.theme+'/')===0) ['ox','oy','zoom','dx','dy'].forEach(x=>{ delete A[k][x]; }); });
  });
}
async function choosePhoto(id){
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:'사진 고르기'});
  if(!asset) return;
  const where=await askPagePlace(); if(!where) return;
  const P=panelRef(id), fresh={asset:asset,ox:50,oy:50,zoom:1,dx:0,dy:0};
  if(where==='one'){ P.makeOwn(fresh); toast((S.page+1)+'번째 장에만 넣었습니다 — 다른 장은 그대로'); return; }
  if(S.pages>1) P.dropAll();
  if(/^slot:/.test(id)) setMainPhoto(asset); else P.set(fresh);
  toast('사진을 넣었습니다 — 사진을 꾹(두 번) 누르면 위치 · 폭을 고칩니다');
}
/* 카톡 · 메모: 글 · 대사 사이에 사진 */
async function addInline(spec){
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:'이 자리에 사진 넣기'});
  if(!asset) return;
  const L=TH().layout;
  const it={id:'i'+uid(5),asset:asset,at:spec.at,pos:spec.pos||'before',w:L==='chat'?75:100};
  change(function(d){
    d.inl=d.inl||[];
    let i=-1;
    if(spec.beforeId) i=d.inl.findIndex(v=>v.id===spec.beforeId);
    else if(spec.afterId){ i=d.inl.findIndex(v=>v.id===spec.afterId); if(i>=0) i++; }
    else if(spec.first) i=d.inl.findIndex(v=>v.at===it.at&&(v.pos||'before')===it.pos);
    if(i>=0&&i<d.inl.length) d.inl.splice(i,0,it); else d.inl.push(it);
  });
  toast('사진을 넣었습니다 — 아래 손잡이로 높이, 사진 옆 % 로 폭, ✕ 로 빼기');
}
/* 1.10.6 사진 옮기기 놓기 — src {kind:'pnl'|'inl', id} → t {kind:'edge', side} | {kind:'gap', spec, fl:''|'l'|'r'}.
   사진 창 → 사진 창: 쪽만 바꾸고(가로 ↔ 세로가 바뀌면 크기 · 자르기 위치는 처음대로), 글 사이 사진 → 글 사이 사진: 폭 · 높이 · 모서리를 지킨다.
   옮긴 사진을 그대로 고치는 중으로 둔다 */
function photoPut(src,t){
  const hz=k=>k==='left'||k==='right', chat=TH().layout==='chat';
  let nid=null, kind=null;
  if(src.kind==='pnl'&&t.kind==='edge'){ const p0=(S.doc.panels||[]).find(p=>p.id===src.id); if(p0&&p0.side===t.side){ scheduleRender(); return null; } }
  change(function(d){
    d.panels=d.panels||[]; d.inl=d.inl||[];
    let P=null, I=null;
    if(src.kind==='pnl'){
      const i=d.panels.findIndex(p=>p.id===src.id); if(i<0) return; P=d.panels.splice(i,1)[0];
      /* 이 장에 따로 넣은 사진이 있으면 그 사진으로 옮긴다 */
      const own=typeof pagePhoto==='function'?pagePhoto(d,S.page,P.id):null; if(own&&own.asset&&t.kind!=='edge') P=Object.assign({},P,{asset:own.asset});
      /* 사진 창이 글 사이 사진이 되면 장마다 따로 넣어 둔 것도 걷는다(창 지우기와 같게) */
      if(t.kind!=='edge'){ const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ delete A[n][src.id]; if(!Object.keys(A[n]).length) delete A[n]; }); }
    }
    else{ const i=d.inl.findIndex(x=>x.id===src.id); if(i<0) return; I=d.inl.splice(i,1)[0]; }
    const asset=(P||I).asset;
    if(t.kind==='edge'){
      let np;
      if(P){ np=Object.assign({},P,{side:t.side}); if(hz(P.side)!==hz(t.side)){ np.size=hz(t.side)?36:40; np.dx=0; np.dy=0; np.zoom=1; np.ox=50; np.oy=50; } }
      else np={id:'p'+uid(5),side:t.side,size:hz(t.side)?36:40,fade:'end',fadeSize:45,asset:asset,ox:50,oy:50,zoom:1,filter:'none'};
      d.panels.push(np); nid=np.id; kind='pnl';
    }else{
      const it=I?Object.assign({},I):{id:'i'+uid(5),asset:asset,w:chat?75:100};
      it.at=t.spec.at; it.pos=t.spec.pos||'before';
      if(t.fl){ if(!it.fl&&!(+it.w<=60)) it.w=40; it.fl=t.fl; delete it.bleed; }
      else if(it.fl){ delete it.fl; if(+it.w===40) it.w=chat?75:100; }
      const sp=t.spec; let i=-1;
      if(sp.beforeId) i=d.inl.findIndex(v=>v.id===sp.beforeId);
      else if(sp.afterId){ i=d.inl.findIndex(v=>v.id===sp.afterId); if(i>=0) i++; }
      else if(sp.first) i=d.inl.findIndex(v=>v.at===it.at&&(v.pos||'before')===it.pos);
      if(i>=0&&i<d.inl.length) d.inl.splice(i,0,it); else d.inl.push(it);
      nid=it.id; kind='inl';
    }
  });
  if(!nid){ scheduleRender(); return null; }
  S.ui.sel=null; S.ui.rgn=false; S.ui.addPhoto=false;
  if(kind==='pnl'){ S.ui.inl=null; S.ui.panel=nid; } else { S.ui.panel=null; S.ui.inl=nid; }
  toast(t.kind==='edge'?{top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'}[t.side]+' 사진 창으로 옮겼습니다':t.fl?'글 '+(t.fl==='l'?'왼쪽':'오른쪽')+' 옆으로 옮겼습니다':'문단 사이로 옮겼습니다');
  scheduleRender();
  return nid;
}
async function addPanel(side){
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:{top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'}[side]+'에 사진 창 더하기'});
  if(!asset) return;
  const fade=await Modal.choice('그라데이션을 넣을까요?','사진 안쪽 가장자리가 바탕색으로 자연스럽게 번져 들어갑니다.',[
    {t:'그라데이션 넣기',d:'바탕으로 스며들게',v:'end'},{t:'그라데이션 없이',d:'선명한 경계로',v:'none'}]);
  if(fade==null) return;
  change(d=>{ d.panels=d.panels||[]; d.panels.push({id:'p'+uid(5),side:side,size:(side==='left'||side==='right')?36:40,fade:fade,fadeSize:45,asset:asset,ox:50,oy:50,zoom:1,filter:'none'}); });
  S.ui.addPhoto=false;
  toast('사진 창을 더했습니다 — 꾹(두 번) 누르면 폭 · 자르기 위치를 고칩니다');
}
/* 이 글에서만 그 캐릭터 프사 빼기 / 다시 넣기 */
/* 말풍선 · 웹소설 꼴: 이어지는 같은 사람 대사를 모아보기(프로필 처음 한 번) ↔ 따로보기(대사마다 프로필) */
function toggleBubGroup(){
  const th=TH(), on_=th.sp.group===false||(th.layout==='novel'&&!th.sp.group);
  setOv('sp.group',on_);
  if(S.ui.tab==='style'&&typeof paneStyle==='function') paneStyle();
  const bub=th.layout==='ooc';
  toast(on_?'모아보기 — 이어지는 같은 사람 '+(bub?'말풍선':'대사')+'는 프로필 · 이름을 처음 한 번':'따로보기 — '+(bub?'말풍선':'대사')+'마다 프로필 · 이름');
}
function toggleAvatar(name){
  const th=TH(); if(!th.sp.avatar) return;
  let off=false;
  change(d=>{ d.noAv=d.noAv||[]; const i=d.noAv.indexOf(name); if(i>=0) d.noAv.splice(i,1); else { d.noAv.push(name); off=true; } });
  toast(off?name+' 프사를 뺐습니다 — 이름을 다시 누르면 돌아옵니다':name+' 프사를 다시 넣었습니다');
}
/* 프로필: 이름에 붙는 색 · 사진 (캐릭터 목록에 저장 — 설정 → 캐릭터에서도 고침) */
function openProfile(name,raw,po){
  raw=raw||name; po=po||{};
  const th=TH();
  /* 같은 이름(다른 이름 포함)이 저장돼 있으면 언제나 그 프로필 — 꾸밈 · 빈칸 · 보이지 않는 글자가 달라도.
     설정 탭(모바일)에서 열면 그 카드의 프로필 그대로(po.c) — 이 글에만 쓰는 칸(이 글 프사)은 뺀다 */
  const c=po.c||Chars.find(raw)||Chars.find(name);
  const fromSet=!!po.c;
  const d={avatars:c?avList(c):[],keepAlias:c?c.keepAlias!==false:true,name:c?c.name:name,aliases:c?(c.aliases||[]).slice():[],color:c&&c.color&&TINTS.indexOf(c.color)<0?c.color:'',avatar:c?c.avatar||'':'',avatarSrc:c?c.avatarSrc||'':'',role:c?c.role||'char':'char',shape:c?c.shape||'':'',fav:!!(c&&c.fav)};
  let hide=(S.doc.noAv||[]).indexOf(name)>=0;
  const body=el('div','prof');
  const top=el('div','prof-top');
  const av=el('div','prof-av');
  const paint=function(){
    av.innerHTML=''; av.style.background=''; av.style.color='';
    const u=d.avatar&&Assets.url(d.avatar);
    if(u){ const im=el('img'); im.src=u; im.alt=''; av.appendChild(im); }
    else { const bg=d.color||neutralInk(th); av.style.background=bg; av.style.color=inkOn(bg); av.textContent=initials(d.name||'?'); }
    rm.hidden=!d.avatar; fx.hidden=!d.avatar;
    /* 프사 모음 다시 그리기 (여러 장이면 눌러서 바꿔 쓰기) */
    if(galW){ galW.innerHTML=''; if(avList(d).length) galW.appendChild(avGallery(d,{shape:d.shape||th.sp.shape,allowEmpty:true,changed:paint})); galW.hidden=!avList(d).length; }
    av.style.borderRadius=({circle:'50%',round:'28%',square:'8px'})[d.shape||th.sp.shape]||'50%';
  };
  const btns=el('div','prof-btns');
  const ch=UI.btn(ico('img')+'사진 바꾸기',async()=>{ let src='',k=null; const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,title:(d.name||'캐릭터')+' 프로필 사진',prof:true,guide:avGuide(d.shape||th.sp.shape),onSource:(x,kk)=>{ src=x; k=kk; }}); if(id){ avAdd(d,id,src,k); paint(); } });
  /* 이미 올린 프사 다시 고치기(자르기 · 확대 · 자리): 자르기 전 사진이 남아 있으면 그것으로, 없으면 지금 프사로 */
  const fx=UI.btn('사진 고치기',async()=>{ const u=Assets.url(d.avatarSrc)||Assets.url(d.avatar); if(!u) return;
    const r=await Crop.open(u,avCropOpts(d,d.shape||th.sp.shape,(d.name||'캐릭터')+' 프로필 사진 고치기')); if(!r) return;
    const nid=await Assets.add(r.data,{w:r.w,h:r.h}); avSwap(d,d.avatar,nid,Assets.url(d.avatarSrc)?r.crop:null); paint(); },'ghost');
  const rm=UI.btn('사진 빼기',async()=>{ const a=d.avatar; if(!a||!(await Modal.confirm('프사 지우기',(d.name||'이 캐릭터')+'의 이 프사를 지울까요?','지우기'))) return; avDel(d,a); paint(); },'ghost');
  btns.appendChild(ch); btns.appendChild(fx); btns.appendChild(rm);
  top.appendChild(av); top.appendChild(btns); body.appendChild(top);
  /* 프사 모음: 여러 장 올려 두고 원하는 것을 눌러 쓰기 */
  const galW=el('div','prof-gal'); body.appendChild(galW);
  /* 발췌기로 넘겨받은 글(방이 붙은 글): 방에 연결된 프사 말고 다른 프사를 이 글에서만 쓰기 — 저장하면 doc.avPick */
  let pick=c&&S.doc.avPick&&S.doc.avPick[c.id]||'';
  if(c&&!fromSet&&avList(c).length>1&&(S.doc.room||avList(c).some(x=>{ const r=avRules(x); return !!(r&&r.theme.indexOf(S.doc.theme)>=0); }))){
    const roomAv=avFor(c,{room:S.doc.room,theme:S.doc.theme});
    const pw=el('div','avg avp');
    const drawP=function(){
      pw.innerHTML='';
      const L=avList(d), cur=pick&&L.some(x=>x.a===pick)?pick:'';
      const au=el('button','chip sm'+(cur?'':' on'),roomAv!==c.avatar?'연결대로':'기본대로'); au.title='프사 연결(없으면 기본 프사)대로';
      on(au,'click',()=>{ pick=''; drawP(); }); pw.appendChild(au);
      L.forEach(function(x){
        const b=el('button','avg-it'+(x.a===cur?' on':'')); b.title=x.a===roomAv?'방에 연결된 프사':'이 글에서 이 프사 쓰기'; b.setAttribute('aria-label',b.title);
        b.innerHTML='<img alt="" src="'+Assets.url(x.a)+'">'; $('img',b).style.borderRadius=({circle:'50%',round:'28%',square:'6px'})[d.shape||th.sp.shape]||'50%';
        on(b,'click',()=>{ pick=x.a; drawP(); }); pw.appendChild(b);
      });
    };
    drawP();
    body.appendChild(UI.fld('이 글 프사',pw,{stack:true,hint:'연결과 상관없이 이 글에서만 고른 프사를 씁니다'}));
  }
  /* 새 이름이면: 기존 프로필과 연동 — 검색해서 고른 프로필의 다른 이름으로 (프사 · 색은 그 프로필, 이름은 그대로) */
  let M=null;
  if(!c&&Chars.list().length){
    const lk=el('div','prof-link');
    lk.appendChild(UI.btn(ico('search')+'기존 프로필과 연동',async()=>{
      const t=await pickProfile('',''); if(!t) return;
      await linkNames(t,[raw,name]);
      if(M) M.close();
      PCache.k=''; refreshPanes(['settings','content']); scheduleRender();
      toast('‘'+name+'’ 를 ‘'+t.name+'’ 프로필과 연동했습니다');
    },'ghost'));
    lk.appendChild(el('span','hint','이미 만든 프로필이 있으면 검색해서 이어 쓰기'));
    body.appendChild(lk);
  }
  body.appendChild(UI.fld('이름',UI.text(d.name,v=>{ d.name=v.trim()||name; paint(); },{live:true})));
  body.appendChild(UI.fld('다른 이름',UI.text(d.aliases.join(', '),v=>{ d.aliases=v.split(/[,，]/).map(x=>x.trim()).filter(Boolean); },{ph:'쉼표로 — 이 이름들도 같은 프로필',live:true})));
  body.appendChild(UI.fld('다른 이름 그대로 사용',UI.toggle(d.keepAlias,v=>{ d.keepAlias=v; }),{hint:'켜면 글에 다른 이름으로 나와도 그 이름 그대로(프사 · 색만 이 프로필), 끄면 프로필 이름으로'}));
  body.appendChild(UI.fld('이름 색',UI.color(d.color,v=>{ d.color=v; paint(); },{allowEmpty:true,top:()=>d.avatar&&Assets.url(d.avatar)?{label:'프사 색',colors:()=>imagePalette(Assets.url(d.avatar),10)}:null}),{hint:'비우면 차분한 회색'}));
  body.appendChild(UI.fld('프사 모양',UI.seg([['','테마대로'],['circle','동그라미'],['round','둥근 네모'],['square','네모']],d.shape,v=>{ d.shape=v; paint(); }),{stack:true}));
  body.appendChild(UI.fld('역할',UI.seg([['char','캐릭터'],['user','나']],d.role,v=>{ d.role=v; })));
  /* 폴더(설정 탭 카드와 같은 값) — 프로필이 있을 때만 */
  let folder=c?c.folder||'':'';
  if(c&&typeof folderOpts==='function'&&charFolders().length) body.appendChild(UI.fld('폴더',UI.select(folderOpts(),folder,v=>{ folder=v; })));
  { const fb=el('button','fv-tg'+(d.fav?' on':''),'<b>★</b><span>'+(d.fav?'즐겨찾기':'즐겨찾기에 넣기')+'</span>'); fb.setAttribute('aria-pressed',d.fav);
    on(fb,'click',()=>{ d.fav=!d.fav; fb.classList.toggle('on',d.fav); fb.setAttribute('aria-pressed',d.fav); fb.lastChild.textContent=d.fav?'즐겨찾기':'즐겨찾기에 넣기'; });
    body.appendChild(UI.fld('즐겨찾기',fb,{hint:'화자를 고를 때 검색 칸 아래 작은 알약으로 먼저 뜹니다'})); }
  /* 표시: 꾸미기 탭의 ‘이름’ · ‘프로필 사진’과 같은 값 (이 테마의 모든 캐릭터) */
  let showName=!!th.sp.name, showAv=!!th.sp.avatar;
  body.appendChild(el('div','cp-lbl','표시 — 꾸미기와 같은 설정 (모든 캐릭터)')).style.margin='12px 0 2px';
  body.appendChild(UI.fld('이름 보이기',UI.toggle(showName,v=>{ showName=v; })));
  let oneRow=null;
  body.appendChild(UI.fld('프로필 사진 보이기',UI.toggle(showAv,v=>{ showAv=v; if(oneRow) oneRow.hidden=!v; })));
  if(th.layout!=='log'&&th.layout!=='memo'&&!fromSet){
    oneRow=UI.fld('이 캐릭터 프사 (이 글에서)',UI.toggle(!hide,v=>{ hide=!v; }),{hint:'끄면 이 글에서 이 캐릭터만 프사를 뺍니다. 미리보기에서 이름이나 프사를 눌러도 됩니다.'});
    oneRow.hidden=!showAv; body.appendChild(oneRow);
  }
  body.appendChild(el('div','hint','저장하면 이 이름이 나올 때마다 같은 프로필이 들어갑니다. 설정 → 캐릭터 · 프로필에서도 고칠 수 있어요.'));
  paint();
  M=Modal.open({title:name+' 프로필',body:body,cls:'small',buttons:[
    {t:'취소'}].concat(fromSet?[{t:'지우기',danger:true,fn:function(){
      Modal.confirm('캐릭터 지우기',(c.name||'이 캐릭터')+'를 지웁니다.','지우기').then(async ok=>{ if(!ok) return; await Chars.remove(c.id); if(typeof charOpen!=='undefined'&&charOpen===c.id) charOpen=null; PCache.k=''; refreshPanes(['settings','content']); scheduleRender(); });
    }}]:[]).concat([
    {t:'저장',pri:true,fn:function(){
      const rec=c||{id:'c'+uid(6),ct:Date.now()};
      rec.name=d.name; rec.keepAlias=d.keepAlias; rec.color=d.color; rec.avatar=d.avatar; rec.avatarSrc=d.avatarSrc||''; rec.avatars=avList(d); rec.role=d.role; rec.shape=d.shape; rec.fav=!!d.fav;
      const al=d.aliases.slice();
      [raw,name].forEach(n=>{ if(n&&norm(n)!==norm(d.name)&&!al.some(a=>norm(a)===norm(n))) al.push(n); });
      rec.aliases=al;
      if(c) Chars.save(rec); else Chars.add(rec);
      if(c&&folder!==(c.folder||'')&&typeof setCharFolder==='function') setCharFolder([c.id],folder).then(()=>refreshPanes(['settings']));
      const was=fromSet?hide:(S.doc.noAv||[]).indexOf(name)>=0;
      if(!fromSet) change(dd=>{ dd.noAv=(dd.noAv||[]).filter(x=>x!==name&&x!==d.name); if(hide) dd.noAv.push(d.name);
        if(c&&(pick||(dd.avPick&&dd.avPick[c.id]))){ dd.avPick=Object.assign({},dd.avPick); if(pick) dd.avPick[c.id]=pick; else delete dd.avPick[c.id]; } });
      if(showName!==!!th.sp.name) Themes.setOv(S.doc.theme,'sp.name',showName);
      if(showAv!==!!th.sp.avatar) Themes.setOv(S.doc.theme,'sp.avatar',showAv);
      if(showName!==!!th.sp.name||showAv!==!!th.sp.avatar){ Hist.commit(); refreshPanes(['style']); favBar(); }
      scheduleRender();
      PCache.k=''; refreshPanes(['settings','content']);
      toast(d.name+' 프로필을 저장했습니다');
    }}
  ])});
}
/* 사진이 들어가는 테마: 사진 바꾸기 (테마를 바꿀 때 묻지 않고, 이 버튼으로) */
async function changePhoto(){
  const th=TH(), slots=Themes.slots(th); if(!slots.length) return;
  let slot=slots[0];
  if(slots.length>1){ slot=await Modal.choice('어느 사진을 바꿀까요?','',slots.map(s=>({t:s==='bg'?'배경 사진':'사진 창',v:s}))); if(!slot) return; }
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:th.name+' — 사진 변경'});
  if(!asset) return;
  const where=await askPagePlace(); if(!where) return;
  if(where==='one'){ panelRef('slot:'+slot).makeOwn({asset:asset,ox:50,oy:50,zoom:1,dx:0,dy:0}); bgBar(); toast((S.page+1)+'번째 장에만 넣었습니다 — 다른 장은 그대로'); return; }
  if(S.pages>1) change(d=>{ const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ Object.keys(A[n]).forEach(k=>{ if(k.indexOf(d.theme+'/')===0) delete A[n][k]; }); if(!Object.keys(A[n]).length) delete A[n]; }); },{hist:false});
  setMainPhoto(asset);
  bgBar();
  toast('사진을 바꿨습니다 — 이 테마에만 들어갑니다 (다른 사진 테마는 따로 고릅니다)');
}
function resetPhoto(){
  setMainPhoto('');
  bgBar(); toast('기본 사진으로 되돌렸습니다');
}
/* 이 테마를 처음대로: 꾸밈 · 사진 위치 · 배율 · 흑백 · 판화 글 자리 — 넣은 사진은 그대로 */
async function resetTheme(){
  const id=S.doc.theme;
  if(!(await Modal.confirm('기본 설정으로','이 테마에서 바꾼 꾸밈 · 사진 위치와 배율 · 흑백 · 글 자리를 처음대로 되돌립니다. 넣어 둔 사진은 그대로 둡니다.','되돌리기'))) return;
  Themes.resetOv(id);
  change(d=>{ const A=d.photoAdj||{}; Object.keys(A).forEach(k=>{ if(k.indexOf(id+'/')===0) delete A[k]; }); if(d.rgnT) delete d.rgnT[id];
    const PP=d.pagePh||{}; Object.keys(PP).forEach(n=>{ Object.keys(PP[n]).forEach(k=>{ if(k.indexOf(id+'/')===0) PP[n][k]=PP[n][k].asset?{asset:PP[n][k].asset}:{}; }); });   /* 장마다 넣은 사진은 그대로, 위치 · 배율만 */
  });
  S.ui.panel=null; S.ui.rgn=false;
  Hist.commit(); refreshAll(); favBar();
  toast('기본 설정으로 되돌렸습니다');
}
async function changeAvatar(name){
  const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,prof:true,title:name+' 프로필 사진'});
  if(!id) return;
  let c=Chars.find(name);
  if(c){ c.avatar=id; await Chars.save(c); } else { Chars.add({name:name,avatar:id}); }
  PCache.k=''; scheduleRender(); refreshPanes(['settings']);
  toast(name+' 프로필을 넣었습니다 — 이 이름이 나오면 늘 이 사진이 씁니다');
}
async function addSticker(){
  const id=await PhotoPick.open({kind:'stickers',crop:'new',trim:true,title:'스티커 넣기'});
  if(!id) return;
  const a=Assets.info(id), pw=Preview.page?Preview.page.offsetWidth:TH().page.w, ph=Preview.page?Preview.page.offsetHeight:800;
  const w=Math.round(Math.min(pw*.28,(a&&a.w)||300));
  const st={id:'s'+uid(5),asset:id,x:Math.round(pw/2),y:Math.round(ph/2),w:w,rot:0,page:S.page,z:Date.now(),fx:{ol:{on:false,w:8,c:'#ffffff'},gl:{on:false,s:16,c:'#ffffff',o:.9},sh:{on:false,x:6,y:8,b:14,c:'#000000',o:.35}}};
  change(d=>{ d.stickers=d.stickers||[]; d.stickers.push(st); });
  S.ui.sel=st.id; refreshInspector();
}
/* 자유이동: 글 사이 사진을 스티커로 바꿔 그 자리에 띄운다 (끄면 글 사이 원래 자리로) */
function inlToSticker(id,r){
  const x=(S.doc.inl||[]).find(v=>v.id===id); if(!x) return;
  const st={id:'s'+uid(5),asset:x.asset,x:Math.round(r.x+r.w/2),y:Math.round(r.y+r.h/2),w:Math.round(r.w),rot:0,page:S.page,z:Date.now(),fx:{ol:{on:false,w:8,c:'#ffffff'},gl:{on:false,s:16,c:'#ffffff',o:.9},sh:{on:false,x:6,y:8,b:14,c:'#000000',o:.35}},fromInl:clone(x)};
  S.ui.inl=null;
  change(d=>{ d.inl=(d.inl||[]).filter(v=>v.id!==id); d.stickers=d.stickers||[]; d.stickers.push(st); });
  S.ui.sel=st.id; refreshInspector(); toast('자유이동 — 끌어 옮기고 손잡이로 크기 · 회전');
}
function gotoPage(i){ S.page=clamp(i,0,S.pages-1); S.ui.sel=null; S.ui.panel=null; scheduleRender(); refreshInspector(); }

/* ---------- 자동 나누기 ---------- */
async function autoSplit(){
  const th=TH();
  const fixed=th.page.h>0;
  const n=await Modal.choice('자동으로 나누기',fixed?'이 테마는 장 높이가 정해져 있습니다.':'몇 장으로 나눌까요? 문단 높이를 재서 고르게 나눕니다.',
    (fixed?[{t:'장 높이에 맞춰 나누기',v:'fit'}]:[]).concat([2,3,4,5].map(k=>({t:k+'장',v:k}))));
  if(!n) return;
  const r=renderDoc(S.doc,merge(th,{page:{h:0}}),{one:true,markEdit:true});
  const host=exportHost(); host.appendChild(r.pages[0]);
  await raf();
  const page=r.pages[0], pr=page.getBoundingClientRect();
  const items=$$('.mm-flow [data-k]',page).filter(x=>!x.parentNode.closest('[data-k]'));
  const tops=[], keys=[];
  items.forEach(x=>{ const k=x.getAttribute('data-k'); if(keys[keys.length-1]===k) return; keys.push(k); tops.push(x.getBoundingClientRect().top-pr.top); });
  const total=page.offsetHeight;
  host.remove();
  if(keys.length<2){ toast('나눌 문단이 하나뿐입니다','warn'); return; }
  const ext=tops.concat([total]), breaks=[];
  if(n==='fit'){
    const chrome=th.page.pad.t+th.page.pad.b+60, cap=th.page.h-chrome;
    let start=ext[0];
    for(let i=1;i<keys.length;i++){ if(ext[i+1]-start>cap){ breaks.push(keys[i-1]); start=ext[i]; } }
  }else{
    const target=(total-ext[0])/n; let acc=1;
    for(let i=1;i<keys.length&&breaks.length<n-1;i++){ if(ext[i]-ext[0]>=target*acc){ breaks.push(keys[i-1]); acc++; } }
  }
  change(d=>{ d.breaks=breaks; });
  S.ui.split=false; S.page=0; scheduleRender();
  toast((breaks.length+1)+'장으로 나눴습니다');
}

/* ---------- 마크 ---------- */
/* 사진 편집 막대의 효과 단추 둘(흑백 | 판화) — 판화를 켜면 판화 색 동그라미(눌러서 펼치기 · 접기: 조합 · 어두운 색 · 밝은 색 · 반전 · 계조).
   o: {cur 지금 효과, base 테마 효과, rec 이 사진 기록, set(바꿀 것), theme: 판화 색을 테마(배경 사진 판화)에 둘 때} */
function fxButtons(bar,o){
  const cur=o.cur||'none', isP=/thresh|duo/.test(cur), isM=cur==='mono', rec=o.rec||{};
  const want=f=>({filter:f===o.base?'':f});
  const grp=el('span','fx-pair');
  const mk=function(lab,onx,fn,t){ const b=el('button','fx-b'+(onx?' on':''),lab); b.title=t; b.setAttribute('aria-pressed',String(onx)); on(b,'click',fn); grp.appendChild(b); };
  mk('흑백',isM,()=>o.set(want(isM?'none':'mono')),'흑백 켜고 끄기');
  mk('판화',isP,()=>{
    if(isP){ o.set(want('none')); return; }
    const v=want(o.base==='duo'?'duo':'thresh');
    if(!o.theme&&!rec.pa){ v.pa=PRINT_PRESETS[0][0]; v.pb=PRINT_PRESETS[0][1]; }
    S.ui.fxOpen=true; o.set(v);
  },'판화(두 색) 켜고 끄기');
  bar.appendChild(grp);
  if(!isP) return;
  const T=TH().bg.photo;
  const tm=!!o.theme, inv=tm?!!T.inv:!!rec.pinv;
  const DK=tm?(inv?T.duoB:T.duoA):(rec.pa||PRINT_PRESETS[0][0]), LT=tm?(inv?T.duoA:T.duoB):(rec.pb||PRINT_PRESETS[0][1]);
  const TH0=tm?(T.th==null?50:+T.th):(rec.pth==null?48:+rec.pth);
  const dot=el('button','fx-dot'+(S.ui.fxOpen?' on':''),'<i></i>'); dot.title=S.ui.fxOpen?'판화 색 접기':'판화 색 펼치기'; dot.setAttribute('aria-label',dot.title); dot.setAttribute('aria-expanded',String(!!S.ui.fxOpen));
  $('i',dot).style.background='linear-gradient(135deg,'+DK+' 50%,'+LT+' 50%)';
  on(dot,'click',()=>{ S.ui.fxOpen=!S.ui.fxOpen; Preview.overlays(); });
  bar.appendChild(dot);
  if(!S.ui.fxOpen) return;
  /* 색 · 계조를 끄는 동안은 잠깐 모았다가 한 번에 (사진을 매번 다시 깎지 않게) */
  let q={}, tmr=0;
  const put=function(a,b,cut,live){
    if(tm){ applyPrint(a,b,live,cut); return; }
    if(a) q.pa=a; if(b) q.pb=b; if(cut!=null) q.pth=cut;
    clearTimeout(tmr); const go=()=>{ const v=q; q={}; o.set(v); };
    if(live) tmr=setTimeout(go,220); else go();
  };
  const pill=el('div','fx-pill'), lc=s=>String(s||'').toLowerCase();
  PRINT_PRESETS.forEach(function(p){
    const c=el('button','fx-c'+(lc(DK)===p[0]&&lc(LT)===p[1]?' on':'')); c.title=p[2]; c.setAttribute('aria-label',p[2]);
    c.style.background='linear-gradient(135deg,'+p[0]+' 50%,'+p[1]+' 50%)';
    on(c,'click',()=>put(p[0],p[1])); pill.appendChild(c);
  });
  const row=el('div','fx-row');
  row.style.setProperty('--cutA',inv?LT:DK); row.style.setProperty('--cutB',inv?DK:LT);
  const pick=function(label,cur,fn){
    const w=el('button','fx-pc','<i></i><span>'+label+'</span>'); $('i',w).style.background=cur;
    on(w,'click',()=>Picker.open({value:cur,anchor:w,onInput:v=>{ $('i',w).style.background=v; fn(v); }}));
    row.appendChild(w);
  };
  pick('어두운 색',DK,v=>put(v,null,null,true));
  pick('밝은 색',LT,v=>put(null,v,null,true));
  const it=el('button','fx-pc fx-inv'+(inv?' on':''),'<span>반전</span>'); it.setAttribute('role','switch'); it.setAttribute('aria-checked',String(inv));
  it.title='반전 — 사진의 어두운 곳엔 밝은 색, 밝은 곳엔 어두운 색 ('+(inv?'켜짐':'꺼짐')+')';
  on(it,'click',()=>{ if(tm){ const id=S.doc.theme; Themes.setOv(id,'bg.photo.duoA',T.duoB); Themes.setOv(id,'bg.photo.duoB',T.duoA); Themes.setOv(id,'bg.photo.inv',!inv); themeCommit(); } else o.set({pinv:inv?'':true}); });
  row.appendChild(it);
  if(cur==='thresh'){
    const cut=el('span','fx-cut'); cut.appendChild(el('span','lbl','계조'));
    const sl=UI.slider({min:5,max:95,step:1,value:TH0,noSteps:true,onInput:v=>put(null,null,v,true),onChange:v=>put(null,null,v,false)});
    sl.title='이 밝기보다 어두운 곳은 어두운 색, 밝은 곳은 밝은 색';
    cut.appendChild(sl); row.appendChild(cut);
  }
  pill.appendChild(row);
  bar.appendChild(pill);
}
/* 삭제 · 가리기 · 형광펜을 켠 채 다른 메뉴(단추 · 탭)를 누르면 풀린다 — 미리보기 · 칠하기 막대 · 색 고르기 · 되돌리기 · 그 도구 단추는 그대로 */
const MARK_KEEP='#pageHost,#underbar,.mkbar,.cpick,#histPill,.modal,.hlpal';
document.addEventListener('click',function(e){
  if(!S.ui||!S.ui.mark) return;
  const t=e.target&&e.target.closest&&e.target.closest('button,[role=tab],[role=switch],select,a,summary,input');
  if(!t||t.closest(MARK_KEEP)) return;
  const lb=t.getAttribute('aria-label')||'';
  if(t.classList.contains('tb')&&/^(효과|삭제|형광펜)( |·|$)/.test(lb)) return;
  setMarkTool(null);
},true);
function setMarkTool(t){
  if(t==='mask') t='del';   /* 삭제 · 가리기는 한 도구 */
  MarkBar.hide();
  S.ui.mark=t; S.ui.sel=null; S.ui.panel=null;
  document.body.classList.toggle('marking',!!t);
  scheduleRender(); refreshInspector();
}
function textBefore(root,node){
  let n=0; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,MARK_TXT); let t;
  while((t=w.nextNode())){ if(t===node||(node.nodeType===1&&node.contains(t))) break; if(node.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING) break; n+=t.nodeValue.length; }
  return n;
}
function offsetIn(root,node,off){
  /* 따옴표 안에서 시작 · 끝나면 따옴표 바로 앞 · 뒤로 */
  const qn=node.nodeType===3&&node.parentNode&&node.parentNode.classList&&node.parentNode.classList.contains('mm-q')?node.parentNode:null;
  if(qn) return textBefore(root,qn);
  if(node.nodeType===3) return textBefore(root,node)+off;
  let n=textBefore(root,node.childNodes[off]||node);
  if(!node.childNodes[off]&&node!==root) n=textBefore(root,node)+textLen(node);
  if(!node.childNodes[off]&&node===root) n=textLen(root);
  return n;
}
function applySelectionMark(type,color,fx){
  const T=type||S.ui.mark;
  if(!T) return false;
  const sel=getSelection(); if(!sel||sel.isCollapsed||!sel.rangeCount) return false;
  const rg=sel.getRangeAt(0), page=Preview.page; if(!page||!page.contains(rg.commonAncestorContainer)) return false;
  const add=[];
  $$('[data-b]',page).forEach(function(n){
    if(!rg.intersectsNode(n)) return;
    const tot=textLen(n);
    let s=0,e=tot;
    if(n.contains(rg.startContainer)) s=offsetIn(n,rg.startContainer,rg.startOffset);
    if(n.contains(rg.endContainer)) e=offsetIn(n,rg.endContainer,rg.endOffset);
    s=clamp(s,0,tot); e=clamp(e,0,tot);
    if(e>s){ const m={id:'m'+uid(5),q:1,b:n.getAttribute('data-b'),s:s,e:e,t:T,c:T==='hl'?(color||Settings.hlColors[S.ui.hlColor]):undefined}; if(T==='fx') m.fx=Object.assign({},fx||{}); add.push(m); }
  });
  sel.removeAllRanges();
  if(!add.length) return false;
  change(d=>{ d.marks=(d.marks||[]).concat(add); });
  return add.map(m=>m.id);
}

/* ---------- 칠하기 막대: 글을 먼저 끌어 고르고 → 형광펜 색 · 가리기 · 삭제 ----------
   PC 는 언제든 미리보기 글을 끌면, 폰은 형광펜(고르기)을 켜고 길게 눌러 고르면 고른 글 옆에 뜬다.
   칠한 곳을 누르면 색 바꾸기 · 지우기 */
const MarkBar={
  el:null, range:null,
  hide:function(){
    if(this.el){ this.el.remove(); this.el=null; } this.range=null; this._rk=null; this.keep=false;
    /* 효과: 모두 끈 채 닫으면 그 표시는 지운다 */
    if(this.fxIds){ const ids=this.fxIds; this.fxIds=null; if(this.fxEmpty){ this.fxEmpty=false; change(d=>{ d.marks=(d.marks||[]).filter(m=>ids.indexOf(m.id)<0); }); } }
    if(this._dirty){ this._dirty=false; scheduleRender(); }
  },
  /* 글자 효과 막대: B · I · 취소선 · 밑줄 · 글자색 — 누르면 바로 (처음 누를 때 표시를 만들고, 그 뒤로는 그 표시를 고친다). 막대는 열린 채 */
  fxBar:function(b,st){
    const self=this;
    const put=function(live){
      const o={}; ['b','i','s','u'].forEach(k=>{ if(st[k]) o[k]=true; }); if(st.c) o.c=st.c;
      self.fxEmpty=!Object.keys(o).length;
      if(!self.fxIds){
        const r=self.range; if(!r||self.fxEmpty) return;
        const sel=getSelection(); sel.removeAllRanges(); try{ sel.addRange(r); }catch(e){ return; }
        self.keep=true;
        const ids=applySelectionMark('fx',null,o); if(ids&&ids.length){ self.fxIds=ids; self.range=null; }
        return;
      }
      const ids=self.fxIds; self.keep=true;
      change(d=>{ (d.marks||[]).forEach(m=>{ if(ids.indexOf(m.id)>=0) m.fx=o; }); },live?{hist:false}:undefined);
    };
    const tg=function(k,html,title){
      const x=el('button','tx fx'+(st[k]?' on':''),html); x.title=title; x.setAttribute('aria-label',title); x.setAttribute('aria-pressed',!!st[k]);
      on(x,'click',()=>{ st[k]=!st[k]; x.classList.toggle('on',!!st[k]); x.setAttribute('aria-pressed',!!st[k]); put(); });
      b.appendChild(x);
    };
    tg('b','<b>B</b>','굵게'); tg('i','<i>I</i>','기울임'); tg('s','<s>S</s>','취소선'); tg('u','<u>U</u>','밑줄');
    const cb=el('button','tx fx col','<i></i><span>글자색</span>'); cb.title='고른 글자 색 바꾸기'; const cw=$('i',cb);
    const paintC=()=>{ cw.style.background=st.c||'transparent'; cw.classList.toggle('none',!st.c); };
    paintC();
    on(cb,'click',()=>{ const v0=st.c||((Preview.page&&getComputedStyle(Preview.page).color)?toHex(parseColor(getComputedStyle(Preview.page).color)):'#222222');
      Picker.open({value:v0,anchor:cb,onInput:v=>{ st.c=v; paintC(); put(true); },onClose:()=>{ if(self.fxIds) Hist.commit(); }}); });
    b.appendChild(cb);
    const cx=el('button','tx fx cx','색 빼기'); cx.title='글자색을 원래대로'; cx.hidden=!st.c;
    on(cx,'click',()=>{ st.c=null; paintC(); cx.hidden=true; put(); });
    on(cb,'click',()=>{ cx.hidden=false; });
    b.appendChild(cx);
  },
  place:function(r){
    this._anchor=r;
    const b=this.el, bw=b.offsetWidth, bh=b.offsetHeight, gap=IS_TOUCH?30:10;
    let y=IS_TOUCH?r.bottom+gap:r.top-bh-gap;   /* 폰: 아래(위에는 휴대폰 복사 메뉴), PC: 위 */
    if(y<8) y=r.bottom+gap; if(y+bh>innerHeight-8) y=Math.max(8,r.top-bh-gap);
    b.style.left=clamp(r.left+r.width/2-bw/2,8,Math.max(8,innerWidth-bw-8))+'px'; b.style.top=clamp(y,8,Math.max(8,innerHeight-bh-8))+'px';
  },
  build:function(){
    this.hide();
    const b=el('div','mkbar'); document.body.appendChild(b); this.el=b;
    on(b,'mousedown',e=>e.preventDefault());   /* 눌러도 고른 글이 풀리지 않게 */
    return b;
  },
  dots:function(b,fn0,cur){
    const fn=function(c){ S.ui.hlLast=c; fn0(c); };   /* 마지막으로 칠한 색 — ‘다른 색’ 고르기의 시작점 */
    const box=el('div','mk-dots'); b.appendChild(box);   /* 색이 많으면 좌우로 밀어 보기 */
    Settings.hlColors.forEach(function(c,i){
      const d=el('button','dot'+(cur&&String(cur).toLowerCase()===String(c).toLowerCase()?' on':'')); d.style.background=c; d.title='형광펜 — 이 색으로 (꾹 · 두 번: 색 바꾸기)'; d.setAttribute('aria-label','형광펜 색');
      on(d,'click',e=>{ if(e.detail>1) return; S.ui.hlColor=i; fn(c); });
      onHold(d,()=>Picker.open({value:c,anchor:d,onInput:v=>{ Settings.hlColors[i]=v; d.style.background=v; Set_.save(); }}));
      on(d,'dblclick',()=>Picker.open({value:Settings.hlColors[i],anchor:d,onInput:v=>{ Settings.hlColors[i]=v; d.style.background=v; Set_.save(); }}));
      box.appendChild(d);
    });
    const onD=$('.dot.on',box); if(onD) setTimeout(()=>{ try{ onD.scrollIntoView({block:'nearest',inline:'nearest'}); }catch(e){} },0);
    /* 다른 색: 골라 닫으면 그 색으로 */
    const fr=el('button','dot free'); fr.title='다른 색으로 칠하기'; fr.setAttribute('aria-label','다른 색');
    /* 시작점: 지금 그 칠한 곳의 색 → 마지막으로 칠한 색 → 고른 형광펜 색 */
    /* 새로 칠할 때는 시작 색 그대로 닫아도 칠한다 (마지막 색을 이어 쓰면 칠해지지 않았다) — Esc 로 그냥 닫으면 칠하지 않는다 */
    on(fr,'click',()=>{ if(Picker.el&&!Picker.el.hidden&&Picker.st&&Picker.st.anchor===fr){ Picker.close(); return; }
      let v0=cur||S.ui.hlLast||Settings.hlColors[S.ui.hlColor|0]||'#FFE25A', v=v0, hit=false;
      Picker.open({value:v0,anchor:fr,onInput:x=>{ v=x; hit=true; fr.style.background=x; },onClose:esc=>{ if(v&&(cur?v!==v0:(hit||!esc))) fn(v); }}); });
    b.appendChild(fr);
    this.opBtn(b);
  },
  /* 형광펜 진하기: 색 점과 같은 작은 원 + 숫자, 누르면 막대 아래에 슬라이더.
     칠하기 전(고른 글이 있을 때)엔 다시 그리지 않고 칠한 곳들만 바로 바꿔 고른 글이 풀리지 않게 — 막대를 닫을 때 그린다 */
  opBtn:function(b){
    const self=this, pc=v=>Math.round(v*100);
    const ob=el('button','dot op'+(S.ui.hlOp?' on':''),String(pc(TH().hl.op))); ob.title='형광펜 진하기'; ob.setAttribute('aria-label','형광펜 진하기');
    b.appendChild(ob);
    const live=function(v){
      $$('#pageHost .mm-hl:not(.own)').forEach(function(sp){ const c=parseColor(sp.style.getPropertyValue('--hlc')||'#ffe25a'); sp.style.setProperty('--hlc',withAlpha(toHex(c),v)); });
      try{ if(Preview.page) hlInk(Preview.page); }catch(e){}
      ob.textContent=String(pc(v));
    };
    const commit=function(){ Hist.commit(); try{ refreshOvNote(); }catch(e){} if(self.range) self._dirty=true; else scheduleRender(); };
    const row=el('div','mk-op');
    const sl=UI.slider({min:15,max:100,step:5,value:pc(TH().hl.op),unit:'%',noSteps:true,
      onInput:v=>{ Themes.setOv(S.doc.theme,'hl.op',v/100); live(v/100); },
      onChange:()=>commit(),
      onReset:()=>{ Themes.setOv(S.doc.theme,'hl.op',undefined); const v=TH().hl.op; live(v); commit(); return pc(v); }});
    row.appendChild(sl);
    const show=function(){ row.hidden=!S.ui.hlOp; ob.classList.toggle('on',!!S.ui.hlOp); };
    b.appendChild(row); show();
    Promise.resolve().then(()=>{ if(row.parentNode===b) b.appendChild(row); });   /* 슬라이더 줄은 막대 맨 아래 */
    on(ob,'click',()=>{ S.ui.hlOp=!S.ui.hlOp; show(); const r=self._anchor; if(r) self.place(r); });
  },
  /* 고른 글에 */
  showFor:function(range,o){
    o=o||{};
    /* 같은 글을 같은 도구로 이미 띄워 두었으면 자리만 — 폰은 고른 채 가만히 있어도 selectionchange 가 거듭 와서, 막대가 사라졌다 다시 떴다 */
    const kind=o.fx?'fx':o.noHl?'nohl':'hl', R0=this._rk;
    let same=false; try{ same=!!(this.el&&this.el.isConnected&&R0&&this._kind===kind&&R0.compareBoundaryPoints(Range.START_TO_START,range)===0&&R0.compareBoundaryPoints(Range.END_TO_END,range)===0); }catch(e){ same=false; }
    if(same){ const rs=range.getClientRects(); this.place(rs.length?rs[rs.length-1]:range.getBoundingClientRect()); return; }
    const b=this.build(); this.range=range; this._rk=range.cloneRange(); this._kind=kind;
    if(o.fx){ this.fxIds=null; this.fxBar(b,{}); const x=el('button','tx x',gico('x','✕')); x.title='닫기'; on(x,'click',()=>{ this.hide(); const s=getSelection(); if(s) s.removeAllRanges(); }); b.appendChild(x);
      const rs=range.getClientRects(); this.place(rs.length?rs[rs.length-1]:range.getBoundingClientRect()); return; }
    if(!o.noHl){ this.dots(b,c=>this.apply('hl',c)); b.appendChild(el('i','sep')); }   /* 형광펜: 색만 · 삭제 · 가리기: 두 단추만 */
    const mk=(t,l,title)=>{ const x=el('button','tx',l); x.title=title; on(x,'click',()=>this.apply(t)); b.appendChild(x); };
    /* 켠 도구가 앞에 */
    if(o.noHl){ mk('del','삭제','고른 글 지우기 (표시를 누르면 되살림)'); mk('mask','가리기','고른 글 가리기 (누르면 풀림)'); }
    const x=el('button','tx x',gico('x','✕')); x.title='닫기'; on(x,'click',()=>{ this.hide(); const s=getSelection(); if(s) s.removeAllRanges(); }); b.appendChild(x);
    const rs=range.getClientRects(); this.place(rs.length?rs[rs.length-1]:range.getBoundingClientRect());
  },
  apply:function(t,c){
    const r=this.range; this.hide(); if(!r) return;
    const sel=getSelection(); sel.removeAllRanges(); try{ sel.addRange(r); }catch(e){ return; }
    if(applySelectionMark(t,c)&&t==='hl') toast('칠했습니다 — 칠한 곳을 누르면 색 바꾸기 · 지우기');
  },
  /* 칠한 곳을 눌렀을 때 */
  showMark:function(id,node){
    const m=(S.doc.marks||[]).find(x=>x.id===id); if(!m) return;
    const b=this.build();
    if(m.t==='hl'){ this.dots(b,c=>{ this.hide(); change(d=>{ const y=(d.marks||[]).find(x=>x.id===id); if(y) y.c=c; }); },m.c); b.appendChild(el('i','sep')); }
    if(m.t==='fx'){ this.fxIds=[id]; this.fxBar(b,Object.assign({},m.fx||{})); b.appendChild(el('i','sep')); }
    const x=el('button','tx',m.t==='hl'?'지우기':m.t==='fx'?'효과 지우기':m.t==='mask'?'가리기 풀기':'되살리기');
    on(x,'click',()=>{ this.fxIds=null; this.hide(); change(d=>{ d.marks=(d.marks||[]).filter(v=>v.id!==id); }); }); b.appendChild(x);
    const c=el('button','tx x',gico('x','✕')); on(c,'click',()=>this.hide()); b.appendChild(c);
    this.place(node.getBoundingClientRect());
  }
};
/* 고르기가 끝났을 때(손 떼기 · 폰은 선택이 멈춘 뒤): 삭제 · 가리기 도구면 바로, 아니면 칠하기 막대 */
function selectionDone(e){
  if(S.ui.split||!Preview.page) return;
  const sel=getSelection(); if(!sel||sel.isCollapsed||!sel.rangeCount) return;
  const rg=sel.getRangeAt(0); if(!Preview.page.contains(rg.commonAncestorContainer)) return;
  /* 삭제 · 가리기: 바로 하지 않고 고른 글 옆에 [삭제] [가리기] 단추를 띄워 누르면 한다 */
  if(S.ui.mark==='del'||S.ui.mark==='mask'){ if(rg.toString().trim()) MarkBar.showFor(rg.cloneRange(),{noHl:true}); return; }
  if(S.ui.mark==='fx'){ if(rg.toString().trim()) MarkBar.showFor(rg.cloneRange(),{fx:true}); return; }
  if(e&&e.detail>1){ sel.removeAllRanges(); return; }   /* 두 번 눌러 고른 낱말(글 옮기기 · 프로필 열기)은 칠하지 않는다 */
  if(!S.ui.mark&&!e) return;   /* 폰(손가락으로 고름)은 형광펜(고르기)을 켰을 때만 — 꾹 누르기는 다른 고치기에 쓰므로 */
  if(!rg.toString().trim()) return;
  MarkBar.showFor(rg.cloneRange());
}

/* 꾹 · 두 번 눌러 옮기는 글상자 (판화 자리 상자 · 높이가 정해진 장의 글상자) */
const MV_BOX='.mm-box[data-rgn],.mm-box[data-mv]';
/* ---------- 무대 이벤트 (하나로 모아서) ---------- */
function wireStage(){
  const host=$('#pageHost'), vp=$('#viewport');
  on(vp,'scroll',()=>{ Preview.zbPlace(); const b=$('.inl-ebar'); if(b&&b._anchor&&innerWidth<=860) clampBar(b); },{passive:true});
  on(window,'resize',debounce(()=>Preview.zbPlace(),120));
  let hold=0, hx=0, hy=0, hpid=null, holdTarget=null, swipe=null, holdWho=0, whoTap=0, bubTap=0;   /* hpid: 꾹 누른 손가락 */
  /* 1.10.6 꾹 눌러 사진을 고르고 손가락을 떼지 않은 채 끌면 그대로 옮기기 — 글상자 옮기기와 같은 손짓 */
  let pmHold=null;
  on(document,'pointerdown',function(e){
    if(!S.ui.sel) return;
    const t=e.target; if(!t||!t.closest) return;
    if(t.closest('#pageHost,.hbox,#railR,.modal,.cpick,.toast,.sheet-grip,#rszR,#rszX,#rszY,#zoomBar,#zoomRow,#histPill,.zoombar')) return;   /* 배율 · 되돌리기 · 손잡이는 고르기를 두고 쓴다 */
    S.ui.sel=null; Preview.drag=null; Preview.overlays(); refreshInspector();
  },true);
  /* 스티커 끌기: 움직임 · 손 떼기는 문서에서 (잡은 손잡이가 다시 만들어져도 이어지게) */
  on(document,'pointermove',function(e){ if(Preview._stkD&&Preview._stkMove) Preview._stkMove(e); });
  on(document,'pointerup',function(e){ if(Preview._stkUp) Preview._stkUp(e); });
  on(document,'pointercancel',function(e){ if(Preview._stkUp) Preview._stkUp(e); });
  /* 안전망: 화면에 손가락 · 마우스 단추가 하나도 없는데 끌기 상태가 남아 있으면 지운다
     (남은 끌기는 미리보기를 다시 그리지 않게 해 배율이 굳고, 막대가 안 닫히던 원인) */
  const downs=new Set();
  on(document,'pointerdown',e=>downs.add(e.pointerId),true);
  const lift=e=>{ downs.delete(e.pointerId); if(downs.size) return;
    setTimeout(()=>{ if(downs.size) return;
      if(Preview._stkD){ Preview._stkD=null; }
      if(Preview.drag&&!Preview._rgnSt&&!Preview._rz){ Preview.drag=null; scheduleRender(); }
    },60); };
  on(document,'pointerup',lift,true); on(document,'pointercancel',lift,true);
  on(host,'pointerdown',function(e){
    if(!Preview.page) return;
    if(!Preview.page.contains(e.target)){
      /* 사진 고치기 덮개 위라도 글상자 위를 꾹 누르면 글 옮기기 */
      if(e.pointerType!=='mouse'&&e.target.closest('.pnl-edit')&&!S.ui.split&&!S.ui.mark){
        const t=pageHit(e.clientX,e.clientY);
        if(t&&t.closest(MV_BOX)){
          hx=e.clientX; hy=e.clientY; hpid=e.pointerId;
          clearTimeout(hold); hold=setTimeout(()=>{ hold=0; S.ui.panel=null; openRgnEdit(); if(Preview.rgnDrag){ Preview.rgnDrag.start(hx,hy); if(Preview._rgnSt) Preview._rgnSt.g.pid=hpid; } },480);
        }
      }
      return;
    }
    if(S.ui.split||S.ui.mark) return;
    /* 스티커 고르기 (맨 위부터) */
    const p=Preview.toPage(e.clientX,e.clientY);
    const hit=(S.doc.stickers||[]).slice().sort((a,b)=>(b.z||0)-(a.z||0)).find(function(st){
      if((st.page|0)!==S.page&&!((st.page|0)>=S.pages&&S.page===S.pages-1)) return false;
      const n=$('[data-stk="'+st.id+'"]',Preview.page); if(!n) return false;
      const w=+st.w, h=parseFloat(n.style.height), a=-(st.rot||0)*Math.PI/180;
      const dx=p.x-st.x, dy=p.y-st.y, lx=dx*Math.cos(a)-dy*Math.sin(a), ly=dx*Math.sin(a)+dy*Math.cos(a);
      return Math.abs(lx)<=w/2+6&&Math.abs(ly)<=h/2+6;
    });
    if(hit){ S.ui.sel=hit.id; S.ui.panel=null; Preview.overlays(); refreshInspector();
      const mv=$('.hbox .mv',Preview.ovl); if(mv){ mv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,bubbles:true})); }
      return; }
    if(S.ui.sel){ S.ui.sel=null; Preview.overlays(); refreshInspector(); }
    const ph=slotHit(e.clientX,e.clientY);
    const rg=e.target.closest(MV_BOX);
    const wh=e.target.closest('[data-who]');
    const ip=e.target.closest('[data-inl]');
    const tt=titleHit(e.clientX,e.clientY);
    if(e.pointerType!=='mouse'){
      holdTarget=ph; hx=e.clientX; hy=e.clientY; hpid=e.pointerId;
      clearTimeout(hold); hold=setTimeout(()=>{ hold=0;
        if(ip){ holdWho=Date.now(); openInlEdit(ip.getAttribute('data-inl')); if(navigator.vibrate) try{ navigator.vibrate(12); }catch(_){} pmHold={kind:'inl',id:ip.getAttribute('data-inl'),pid:hpid,x:hx,y:hy}; }
        else if(tt){ holdWho=Date.now(); openTtlEdit(); }
        else if(wh&&rg&&rg.hasAttribute('data-flow')){ holdWho=Date.now(); openProfile(wh.getAttribute('data-who')); }
        else if(rg){ holdWho=Date.now(); openRgnEdit(); if(Preview.rgnDrag){ Preview.rgnDrag.start(hx,hy); if(Preview._rgnSt) Preview._rgnSt.g.pid=hpid; } }
        else if(wh){ holdWho=Date.now(); openProfile(wh.getAttribute('data-who')); }
        else if(holdTarget){ openPanelEdit(holdTarget); const pid=holdTarget.getAttribute('data-panel'); if(pid&&(S.doc.panels||[]).some(p=>p.id===pid)) pmHold={kind:'pnl',id:pid,pid:hpid,x:hx,y:hy}; } },480);
    }
    if(e.pointerType!=='mouse'&&S.pages>1) swipe={x:e.clientX,y:e.clientY,t:Date.now()};
  });
  on(host,'pointermove',function(e){
    if(hold&&Math.hypot(e.clientX-hx,e.clientY-hy)>9){ clearTimeout(hold); hold=0; }
    if(pmHold&&e.pointerId===pmHold.pid&&Math.hypot(e.clientX-pmHold.x,e.clientY-pmHold.y)>10){ const h=pmHold; pmHold=null; Preview.photoMove(h.kind,h.id,e); return; }
    /* 꾹 누른 손가락을 떼지 않고 바로 끌기 */
    if(S.ui.rgn&&Preview.rgnDrag&&Preview.rgnDrag.live()){ e.preventDefault(); Preview.rgnDrag.move(e.clientX,e.clientY,e); }
  });
  on(host,'pointerup',function(e){
    clearTimeout(hold); hold=0; pmHold=null;
    if(S.ui.rgn&&Preview.rgnDrag&&Preview.rgnDrag.live()){ Preview.rgnDrag.end(); swipe=null; return; }
    if(swipe){ const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y; if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-swipe.t<600) gotoPage(S.page+(dx<0?1:-1)); swipe=null; }
  });
  on(host,'pointercancel',()=>{ clearTimeout(hold); hold=0; swipe=null; pmHold=null; if(Preview.rgnDrag&&Preview.rgnDrag.live()) Preview.rgnDrag.end(true); });
  /* 꾹 누른 뒤에는 그 손가락으로 화면이 밀리지 않게 — 그래야 바로 끌 수 있다 */
  on(host,'touchmove',e=>{ if(((S.ui.rgn&&Preview.rgnDrag&&Preview.rgnDrag.live())||pmHold||Preview.pm)&&e.cancelable) e.preventDefault(); },{passive:false});
  on(host,'dblclick',function(e){
    clearTimeout(bubTap);
    if(!S.ui.mark){ const s0=getSelection(); if(s0&&!s0.isCollapsed&&Preview.page&&Preview.page.contains(s0.anchorNode)) s0.removeAllRanges(); }   /* 두 번 누르기면 대사 한 번 누르기(모아보기 ↔ 따로보기)는 취소 */
    if(S.ui.split||S.ui.mark||!Preview.page) return;
    if(titleHit(e.clientX,e.clientY)&&!(pageHit(e.clientX,e.clientY)||{closest:()=>null}).closest('[data-inl]')){ clearTimeout(whoTap); openTtlEdit(); return; }
    const t=pageHit(e.clientX,e.clientY); if(!t) return;
    const onOvl=!Preview.page.contains(e.target);
    const ip=t.closest('[data-inl]');
    if(ip){ clearTimeout(whoTap); openInlEdit(ip.getAttribute('data-inl')); return; }
    const mvb=t.closest(MV_BOX), wh0=t.closest('[data-who]');
    if(mvb&&wh0&&mvb.hasAttribute('data-flow')&&Preview.page.contains(e.target)){ clearTimeout(whoTap); openProfile(wh0.getAttribute('data-who')); return; }   /* 자동 높이 장: 이름은 프로필이 먼저 */
    if(mvb){ clearTimeout(whoTap); openRgnEdit(); return; }
    if(onOvl) return;
    const wh=t.closest('[data-who]');
    if(wh){ clearTimeout(whoTap); openProfile(wh.getAttribute('data-who')); return; }
    const ph=slotHit(e.clientX,e.clientY);
    if(ph) openPanelEdit(ph);
  });
  on(host,'contextmenu',e=>{ if(IS_TOUCH&&!S.ui.mark) e.preventDefault(); });
  /* 마크: 고른 글에 바로 / 표시를 누르면 지움 */
  /* PC: 미리보기 글 끌어 고르기 — 장이 배율로 줄어 있으면 브라우저 기본 끌어 고르기가 안 되는 일이 있어 직접 고른다
     (누른 곳 → 지금 마우스 자리, 글자 단위). 손을 떼면 칠하기 막대 */
  let selDrag=null;
  const caretXY=(x,y)=>{ try{ if(document.caretRangeFromPoint){ const r=document.caretRangeFromPoint(x,y); return r?{node:r.startContainer,off:r.startOffset}:null; } if(document.caretPositionFromPoint){ const q=document.caretPositionFromPoint(x,y); return q?{node:q.offsetNode,off:q.offset}:null; } }catch(_){} return null; };
  on(host,'mousedown',function(e){
    selDrag=null;
    if(e.button!==0||e.detail>1||S.ui.split||S.ui.sel||!Preview.page||!Preview.page.contains(e.target)||!e.target.closest('.mm-box')) return;
    const c=caretXY(e.clientX,e.clientY); if(!c||!Preview.page.contains(c.node)) return;
    selDrag={node:c.node,off:c.off,x:e.clientX,y:e.clientY,on:false};
    /* 브라우저의 기본 고르기는 끈다 — 섞이면 고른 글을 끌어 옮기기(drag)로 바뀌어 더 고를 수 없다 */
    e.preventDefault();
    const s0=getSelection(); if(s0&&!s0.isCollapsed) s0.removeAllRanges();
  });
  on(host,'dragstart',e=>{ if(selDrag||Preview.page&&Preview.page.contains(e.target)) e.preventDefault(); });
  on(document,'mousemove',function(e){
    if(!selDrag) return;
    if(!(e.buttons&1)){ selDrag=null; return; }
    if(!selDrag.on&&Math.hypot(e.clientX-selDrag.x,e.clientY-selDrag.y)<4) return;
    const c=caretXY(e.clientX,e.clientY); if(!c||!Preview.page||!Preview.page.contains(c.node)) return;
    selDrag.on=true; e.preventDefault();
    try{ getSelection().setBaseAndExtent(selDrag.node,selDrag.off,c.node,c.off); }catch(_){}
  });
  on(document,'mouseup',function(e){
    const d=selDrag; selDrag=null;
    if(!(d&&d.on)&&!host.contains(e.target)) return;
    const det=e.detail; setTimeout(()=>selectionDone({detail:d&&d.on?1:det}),0);
  });
  on(host,'touchend',()=>setTimeout(()=>selectionDone(null),350));
  on(document,'selectionchange',debounce(function(){ if(S.ui.mark&&IS_TOUCH) selectionDone(null); },900));
  /* 칠하기 막대 밖을 누르면 닫는다 (새로 끌면 다시 뜬다) · 스크롤하면 닫는다 */
  /* 색 고르기 창이 열려 있으면 그 창만 닫힌다 — 막대가 먼저 닫히면 고른 글을 잊어 고른 색이 칠해지지 않았다 */
  on(document,'pointerdown',e=>{ if(MarkBar.el&&!(Picker.el&&!Picker.el.hidden)&&!(e.target.closest&&e.target.closest('.mkbar,.cpick'))) MarkBar.hide(); },true);
  on(vp,'scroll',()=>{ if(MarkBar.el&&!Picker.el||MarkBar.el&&Picker.el&&Picker.el.hidden) MarkBar.hide(); },{passive:true});
  /* 이름(또는 프사)을 누르면 그 캐릭터 프사를 빼고 / 다시 넣는다 — 두 번 누르기와 헷갈리지 않게 잠깐 기다린다 */
  /* 글 위에 얹은 제목: 한 번 누를 때마다 정렬 왼쪽 → 가운데 → 오른쪽 (두 번 누르기 = 제목 고치기와 헷갈리지 않게 잠깐 기다린다) */
  let ttlTap=0;
  on(host,'click',function(e){
    if(S.ui.mark||S.ui.split||!Preview.page) return;
    clearTimeout(ttlTap); if(e.detail>1) return;
    const th=TH(); if(!th.title.show||th.title.pos!=='flow'||!titleHit(e.clientX,e.clientY)) return;
    const pg=pageHit(e.clientX,e.clientY); if(pg&&pg.closest&&pg.closest('[data-inl]')) return;
    if(Date.now()-holdWho<900) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    ttlTap=setTimeout(()=>{
      const A=['left','center','right'], i=(A.indexOf(TH().title.align||'left')+1)%3;
      setOv('title.align',A[i]); refreshPanes(['style']); if(typeof signBoxRefresh==='function') signBoxRefresh();
      toast('제목 '+['왼쪽','가운데','오른쪽'][i]+' 정렬');
    },260);
  });
  on(host,'click',function(e){
    if(S.ui.mark||S.ui.split||!Preview.page) return;
    const wh=e.target.closest('[data-who]'); if(!wh||!Preview.page.contains(wh)) return;
    if(Date.now()-holdWho<900) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    const name=wh.getAttribute('data-who');
    clearTimeout(whoTap); whoTap=setTimeout(()=>toggleAvatar(name),e.detail>1?0:260);
    if(e.detail>1) clearTimeout(whoTap);
  });
  /* 말풍선 · 웹소설 꼴: 대사(말풍선)를 누르면 모아보기(이어지는 같은 사람 대사는 프로필 한 번) ↔ 따로보기(대사마다 프로필)
     — 두 번 누르기 · 이름 누르기와 헷갈리지 않게 잠깐 기다린다 */
  on(host,'click',function(e){
    const L=TH().layout;
    if(S.ui.mark||S.ui.split||!Preview.page||(L!=='ooc'&&L!=='novel')) return;
    const bb=e.target.closest(L==='ooc'?'.mm-line .mm-bub,.mm-line .mm-rc':'.mm-row.dlg .mm-rc'); if(!bb||!Preview.page.contains(bb)||e.target.closest('[data-who]')||e.target.closest('[data-m]')) return;
    clearTimeout(bubTap); if(e.detail>1) return;   /* 두 번째 누르기는 (글자가 골라져도) 먼저 취소 */
    if(Date.now()-holdWho<900) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    bubTap=setTimeout(()=>{ const s2=getSelection(); if(s2&&!s2.isCollapsed) return; toggleBubGroup(); },260);
  });
  on(host,'click',function(e){
    if(S.ui.split) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    const m=e.target.closest('[data-m]'); if(!m||!Preview.page||!Preview.page.contains(m)) return;
    const id=m.getAttribute('data-m');
    if((S.ui.mark==='del'||S.ui.mark==='mask')&&/mm-(del|mask)/.test(m.className)){ change(d=>{ d.marks=d.marks.filter(x=>x.id!==id); }); return; }
    if(e.detail>1) return;
    clearTimeout(bubTap); clearTimeout(whoTap);
    MarkBar.showMark(id,m);
  });
  on(window,'resize',debounce(()=>{ if(Preview.page){ Preview.under(); Preview.fit(); Preview.overlays(); } },120));
  on(vp,'wheel',function(e){
    if(!(e.ctrlKey||e.metaKey)||!Preview.page) return;
    e.preventDefault();
    S.ui.zoom=clamp((S.ui.zoom||Preview.scale||1)*Math.pow(1.0018,-e.deltaY),.1,3); Preview.fit(); Preview.overlays();
  },{passive:false});
  /* 두 손가락 확대·축소 — 아무 도구도 켜져 있지 않을 때만 (손가락 사이 점을 중심으로) */
  (function(){
    let pz=null, raf=0, last=null;
    const idle=()=>Preview.page&&!S.ui.mark&&!S.ui.sel&&!S.ui.split&&!S.ui.pageEdit&&!S.ui.rgn&&!S.ui.addPhoto&&!Preview.drag&&!Preview.pm&&!(typeof BSel!=='undefined'&&BSel.on)&&!document.querySelector('.eye-loupe');
    const pt=t=>({d:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
    const apply=()=>{ raf=0; if(!pz||!last) return;
      const host=$('#pageHost'), r0=host.getBoundingClientRect(), s0=Preview.scale||1;
      const cx=(last.x-r0.left)/s0, cy=(last.y-r0.top)/s0;
      S.ui.zoom=clamp(pz.z*last.d/pz.d,.1,3); Preview.fit();
      const r1=host.getBoundingClientRect(), s1=Preview.scale||1;
      vp.scrollLeft+=r1.left+cx*s1-last.x; vp.scrollTop+=r1.top+cy*s1-last.y;
      /* 두 손가락을 함께 끌면 화면도 따라 움직인다 */
      if(pz.px!=null){ vp.scrollLeft-=last.x-pz.px; vp.scrollTop-=last.y-pz.py; }
      pz.px=last.x; pz.py=last.y;
      Preview.overlays();
    };
    on(vp,'touchstart',e=>{
      if(e.touches.length!==2){ if(e.touches.length>2) pz=null; return; }
      if(!idle()) return;
      const p=pt(e.touches); if(p.d<8) return;
      pz={d:p.d,z:S.ui.zoom||Preview.scale||1,px:null,py:null}; last=null;
      if(e.cancelable) e.preventDefault();
    },{passive:false});
    on(vp,'touchmove',e=>{
      if(!pz) return;
      if(e.touches.length!==2){ pz=null; return; }
      if(e.cancelable) e.preventDefault();
      last=pt(e.touches); if(!raf) raf=requestAnimationFrame(apply);
    },{passive:false});
    const end=e=>{ if(pz&&e.touches.length<2){ if(raf){ cancelAnimationFrame(raf); apply(); } pz=null; last=null; } };
    on(vp,'touchend',end); on(vp,'touchcancel',end);
  })();
  /* 고치는 막대 · 손잡이는 다른 곳을 누르면 닫힌다 (장은 다시 그리지 않음 — 두 번 누르기가 이어지게) */
  on(document,'pointerdown',function(e){
    const t=e.target;
    if(t.closest('.modal,.cpick,.pop-al,#toolDock,.tools-row')) return;
    if(S.ui.bgOpen&&!t.closest('#bgBar')){ S.ui.bgOpen=false; bgBar(); }
    if(!(S.ui.pageEdit||S.ui.panel||S.ui.rgn||S.ui.addPhoto||S.ui.inl||S.ui.ttl)) return;
    if(t.closest('.ovl')||t.closest('#bgBar')||t.closest('.cpick')) return;
    const wasPage=S.ui.pageEdit;
    S.ui.pageEdit=false; S.ui.panel=null; S.ui.addPhoto=false; S.ui.inl=null;
    if(S.ui.rgn){ S.ui.rgn=false; Preview.rgnDrag=null; Preview._rgnSt=null; }
    S.ui.ttl=false;
    Preview.overlays(); Preview.under(); if(wasPage) bgBar();
  },true);
  on(document,'keydown',function(e){
    if(isTxMode()||!S.ui.sel||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const st=S.doc.stickers.find(x=>x.id===S.ui.sel); if(!st) return;
    if(e.key==='Delete'||e.key==='Backspace'){ e.preventDefault(); change(d=>{ d.stickers=d.stickers.filter(x=>x.id!==st.id); }); S.ui.sel=null; refreshInspector(); return; }
    const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(k){ e.preventDefault(); const m=e.shiftKey?10:1; change(()=>{ st.x+=k[0]*m; st.y+=k[1]*m; }); }
    if(e.key==='Escape'){ S.ui.sel=null; scheduleRender(); refreshInspector(); }
  });
}
const RATIOS_PORT=[['1:1',1,1],['4:5',4,5],['3:4',3,4],['2:3',2,3],['9:16',9,16]];
const RATIOS_LAND=[['1:1',1,1],['5:4',5,4],['4:3',4,3],['3:2',3,2],['16:9',16,9],['3:1',3,1]];
const RATIOS_SCR=[['2.39:1',2.39,1],['1.85:1',1.85,1],['16:9',16,9],['3:2',3,2],['4:3',4,3],['3:1',3,1]];   /* 스크린 테마 가로 */
const RATIOS=RATIOS_PORT.concat(RATIOS_LAND.slice(1),RATIOS_SCR.slice(0,2));
function ratioName(w,h){ const r=w/h; const f=RATIOS.find(q=>Math.abs(r/(q[1]/q[2])-1)<.004); return f?f[0]:''; }
/* 권장 비율 가까이(1.5% 안)면 살짝 붙인다 */
function snapRatio(w,h,k){
  const r=w/h;
  for(const q of RATIOS){
    const R=q[1]/q[2];
    if(Math.abs(r/R-1)<.015){ if(k==='r') w=Math.round(h*R); else h=Math.round(w/R); break; }
  }
  return [w,h];
}
function dockPlace(){
  const d=$('#rcol'), bb=$('#bgBar'), st=$('#stage'); if(!d||!st) return;
  /* 오른쪽 기둥(되돌리기 · 도구함 · 배율)은 미리보기 칸 맨 위부터 — 빈자리 없이. 위 배경 줄은 그 왼쪽까지만 펼쳐 겹치지 않게 */
  d.style.top='8px';
  if(bb){
    const sr=st.getBoundingClientRect(); let L=sr.right;
    $$('#histPill:not([hidden]), #rcol .dock-in').forEach(n=>{ if(!n.offsetWidth) return; L=Math.min(L,n.getBoundingClientRect().left); });
    const pr=L<sr.right?Math.ceil(sr.right-L+6):0;
    bb.style.paddingRight=pr?pr+'px':'';
  }
}
/* 그 자리 아래 깔린 사진 (배경 사진은 글 칸 밑에 있다) */
function slotHit(x,y){
  if(!Preview.page) return null;
  const els=document.elementsFromPoint(x,y);
  for(let i=0;i<els.length;i++){ if(!Preview.page.contains(els[i])) continue; const n=els[i].closest('[data-panel],[data-slot]'); if(n) return n; }
  /* 배경 사진 층은 누름을 받지 않으니, 장 안이면 그 층으로 */
  const bg=$('[data-slot="bg"]',Preview.page), r=Preview.page.getBoundingClientRect();
  return bg&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom?bg:null;
}
/* 덮개(.ovl)를 건너뛰고 그 자리의 장 요소 */
function pageHit(x,y){
  if(!Preview.page) return null;
  const els=document.elementsFromPoint(x,y);
  for(let i=0;i<els.length;i++) if(Preview.page.contains(els[i])) return els[i];
  return null;
}
/* 글 정렬 고르기 (도구함의 정렬 단추에서) */
/* 도구함 작은 창: 같은 단추를 다시 누르면 닫히고, 다른 단추면 바꿔 연다 */
function toolPop(anchor,up,kind,build){
  const old=$('.pop-al'); if(old){ const same=old.getAttribute('data-k')===kind; old.remove(); if(same) return; }
  const p=el('div','pop-al pop-'+kind); p.setAttribute('data-k',kind);
  build(p);
  document.body.appendChild(p);
  const r=anchor.getBoundingClientRect();
  if(up){ p.style.left=clamp(r.left+r.width/2-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8)+'px'; p.style.top=Math.max(8,r.top-p.offsetHeight-8)+'px'; }
  else { p.style.left=Math.max(8,r.left-p.offsetWidth-8)+'px'; p.style.top=clamp(r.top+r.height/2-p.offsetHeight/2,8,innerHeight-p.offsetHeight-8)+'px'; }
  /* 단추는 다시 그려질 수 있으니 종류로 알아본다 (그 단추를 누르면 단추 쪽에서 닫는다) */
  const close=function(e){
    if(!p.isConnected){ document.removeEventListener('pointerdown',close,true); return; }
    if(p.contains(e.target)||e.target.closest('[data-pop="'+kind+'"]')) return;
    p.remove(); document.removeEventListener('pointerdown',close,true);
  };
  setTimeout(()=>document.addEventListener('pointerdown',close,true),0);
  return p;
}
/* 글자 크기: 슬라이더 + 입력칸 (꾸미기 → 글자 와 같은 값) */
function sizePop(anchor,up){
  toolPop(anchor,up,'size',function(p){
    const after=()=>{ if(S.ui.tab==='style') paneStyle(); else stySums(); };
    /* 글꼴 (꾸미기 → 글자 와 같은 값) */
    const r1=el('div','pop-row'); r1.appendChild(el('span','pop-l','글꼴'));
    const fs=UI.select(Fonts.options(),TH().text.font,v=>{ setOv('text.font',v); after(); });
    fs.classList.add('pop-font'); r1.appendChild(fs); p.appendChild(r1);
    /* 크기 · 장평 — 하나를 누르면 아래에 슬라이더 */
    p.appendChild(sizeSxRow(after));
    /* 글자 색: 고르면 본문 · 대사 · 지문 모두 이 색, 자동이면 테마(사진 테마는 사진 따라) */
    const own=((Themes.ov[S.doc.theme]||{}).text||{}).color, cur=TH().text.color;
    const r3=el('div','pop-row'); r3.appendChild(el('span','pop-l','글자 색'));
    const dot=el('button','pop-cdot'+(own?' on':'')); dot.style.background=cur; dot.title='글자 색 고르기'; dot.setAttribute('aria-label','글자 색 고르기');
    const au=el('button','pop-auto'+(own?'':' on'),'자동'); au.title='테마 · 사진에 맞춘 글자 색으로 되돌리기';
    on(dot,'click',()=>Picker.open({value:cur,anchor:dot,onInput:v=>{ dot.style.background=v; dot.classList.add('on'); au.classList.remove('on');
      Themes.setOv(S.doc.theme,'dlg.color',''); Themes.setOv(S.doc.theme,'nar.color',''); setOv('text.color',v,true); }}));
    on(au,'click',()=>{ Themes.setOv(S.doc.theme,'dlg.color',undefined); Themes.setOv(S.doc.theme,'nar.color',undefined); setOv('text.color',undefined); after();
      au.classList.add('on'); dot.classList.remove('on'); setTimeout(()=>{ dot.style.background=TH().text.color; },60); });
    r3.appendChild(dot); r3.appendChild(au); p.appendChild(r3);
    /* 형광펜 글자 자동 반전 (글자와 형광펜이 같이 어둡거나 밝으면 칠한 글자를 바탕색으로) — 작은 한 줄 */
    const r4=el('div','pop-row pop-mini'); const inkOn=!(TH().hl&&TH().hl.ink===false);
    r4.appendChild(el('span','pop-l2','형광펜 글자 반전'));
    const tg=UI.toggle(inkOn,v=>{ setOv('hl.ink',v?undefined:false); after(); });
    tg.title='글자와 형광펜이 같이 어둡거나 같이 밝으면 칠한 글자를 바탕색으로'; tg.classList.add('sm');
    r4.appendChild(tg); p.appendChild(r4);
  });
}
/* 문단: 정렬 · 자간 · 행간 (꾸미기 → 글자 와 같은 값) */
function alignPop(anchor,up){
  return toolPop(anchor,up,'align',function(p){
    const after=()=>{ if(S.ui.tab==='style') paneStyle(); else stySums(); Preview.under(); };
    const row=(lbl,node)=>{ const r=el('div','pop-row'); r.appendChild(el('span','pop-l',lbl)); r.appendChild(node); p.appendChild(r); };
    const al=el('div','pop-btns'); alignButtons(al,true); row('정렬',al);
    row('자간',UI.slider({min:-.1,max:.3,step:.005,value:+TH().text.ls||0,unit:'em',
      onInput:v=>setOv('text.ls',v,true), onChange:v=>{ setOv('text.ls',v); after(); }}));
    row('행간',UI.slider({min:1,max:3,step:.05,value:+TH().text.lh||1.8,unit:'배',
      onInput:v=>setOv('text.lh',v,true), onChange:v=>{ setOv('text.lh',v); after(); }}));
  });
}
function alignButtons(p,keep){
  const cur=TH().text.align;
  [['left','al','왼쪽 정렬'],['center','ac','가운데 정렬'],['right','ar','오른쪽 정렬'],['justify','aj','양쪽 맞춤']].forEach(function(a){
    const x=el('button',cur===a[0]?'on':'',ico(a[1])); x.title=a[2]; x.setAttribute('aria-label',a[2]);
    on(x,'click',()=>{
      if(keep){ $$('button',p).forEach(b=>b.classList.toggle('on',b===x)); }
      else p.remove();
      setOv('text.align',a[0]); refreshPanes(['style']); Preview.under();
    });
    p.appendChild(x);
  });
}
/* 그 자리에 제목이 있나 (제목은 누름을 받지 않는 층에 있어 자리로 본다) */
function titleHit(x,y){
  if(!Preview.page) return null;
  const n=$('.mm-title',Preview.page)||$('.mm-title-flow',Preview.page); if(!n) return null;
  const r=n.getBoundingClientRect(), pad=6;
  return x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad?n:null;
}
function openTtlEdit(){
  if(S.ui.split||S.ui.mark||!Preview.page) return;
  S.ui.ttl=true; S.ui.rgn=false; S.ui.inl=null; S.ui.pageEdit=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false; Preview.drag=null;
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  refreshInspector(); Preview.overlays(); Preview.under();
}
function openRgnEdit(){
  if(S.ui.split||S.ui.mark||!Preview.page) return;
  /* 테마 편집 중에는 (판화가 아니면) 테마의 글상자 끌기를 쓴다 */
  if(S.ui.editTheme&&!$('.mm-box[data-rgn]',Preview.page)) return;
  const was=S.ui.rgn;
  S.ui.rgn=true; S.ui.ttl=false; S.ui.pageEdit=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false; Preview.drag=null;
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  if(!was&&innerWidth<=860) toast('끌어서 옮기기 · 오른쪽 끝 손잡이로 폭');
  refreshInspector(); Preview.overlays(); Preview.under();
}
/* 비율 알약 글자: 1:1 · 4:5 … / 맞는 게 없으면 폭×높이 / 높이 자동 */
function ratioLabel(th){ const P=th.page; return '비율 · '+(P.h>0?(ratioName(P.w,P.h)||(P.w+'×'+P.h)):'자동 높이'); }
/* 글 사이 사진 자리: 0 = 맨 앞, i = i번째 문단 뒤 (문서 전체 순서 — 나눈 장을 넘나든다) */
/* 나눈 장의 경계에서는 「앞 장 끝」 · 「다음 장 맨 앞」 두 자리 */
function inlGaps(){
  const ctx=makeCtx(S.doc,TH(),{}), bl=ctx.blocks.filter(b=>b&&b.key), first=new Set();
  pageGroups(ctx.blocks,S.doc,false).slice(1).forEach(g=>{ const f=g.find(b=>b&&b.key); if(f) first.add(f.key); });
  const G=[{at:bl.length?bl[0].key:'@top',pos:'before'}];
  bl.forEach((b,i)=>{ if(i>0&&first.has(b.key)) G.push({at:b.key,pos:'before'}); G.push({at:b.key,pos:'after'}); });
  return G;
}
function inlGapOf(x){
  const G=inlGaps(); if(!x) return -1;
  if(x.at==='@top') return 0;
  if(x.at==='@end') return G.length-1;
  const pos=x.pos||'before';
  const i=G.findIndex(g=>g.at===x.at&&g.pos===pos); if(i>=0) return i;
  /* 문단 앞(장 경계가 아닌 곳) = 앞 문단 뒤 */
  const j=G.findIndex(g=>g.at===x.at&&g.pos==='after');
  return j<0?-1:Math.max(0,j-1);
}
function moveInl(id,dir){
  const x=(S.doc.inl||[]).find(v=>v.id===id); if(!x) return;
  const G=inlGaps(), i=inlGapOf(x), j=clamp(i+dir,0,G.length-1);
  if(i<0||j===i) return;
  const g=G[j];
  change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y){ y.at=g.at; y.pos=g.pos; } });
  /* 다른 장으로 넘어갔으면 그 장을 보여 준다 */
  if(S.pages>1){
    const ctx=makeCtx(S.doc,TH(),{}), groups=pageGroups(ctx.blocks,S.doc,false);
    const pi=groups.findIndex(gr=>gr.some(b=>b.key===g.at));
    if(pi>=0&&pi!==S.page){ S.page=pi; S.ui.sel=null; S.ui.panel=null; }
  }
  scheduleRender();
}
function openInlEdit(id){
  if(S.ui.split||S.ui.mark||!Preview.page||!id) return;
  S.ui.inl=id; S.ui.pageEdit=false; S.ui.rgn=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false;
  Preview.rgnDrag=null; Preview._rgnSt=null;
  Preview.overlays(); Preview.under();
}
function openPageEdit(){
  if(S.ui.split||S.ui.mark||!Preview.page) return;
  S.ui.pageEdit=true; S.ui.rgn=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false; S.ui.bgOpen=false;
  bgBar();
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  refreshInspector(); Preview.overlays(); Preview.under();
}
function openPanelEdit(n){
  const id=n.getAttribute('data-slot')?'slot:bg':n.getAttribute('data-panel');
  if(n.hasAttribute('data-empty')){ choosePhoto(id); return; }
  S.ui.panel=id; S.ui.sel=null;
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  Preview.overlays();
}

/* ============================================================
   PANES — 왼쪽 레일: 내용 · 테마 · 꾸미기 · 설정
   ============================================================ */
const KIND_LABEL={d:'대사',n:'지문',t:'속마음',x:'일반'};
const FMT_LABEL={text:'글',chat:'채팅',memo:'메모',html:'HTML'};
function refreshPanes(list){
  (list||['content','theme','style','settings']).forEach(function(k){
    const f={content:paneContent,theme:paneTheme,style:paneStyle,settings:paneSettings}[k];
    if(f) f();
  });
  favBar();
}
function refreshAll(){ refreshPanes(); refreshInspector(); scheduleRender(); const t=$('#docTitle'); if(t&&document.activeElement!==t) t.value=S.doc.title||''; }
function setTab(t){
  S.ui.tab=t;
  $$('#tabs button').forEach(b=>b.classList.toggle('on',b.getAttribute('data-tab')===t));
  $$('#railScroll [data-pane]').forEach(p=>{ p.hidden=p.getAttribute('data-pane')!==t; });
  try{ localStorage.setItem('mm.tab',t); }catch(e){}
}

/* ---------- 내용 ---------- */
let srcTyping=false;
function paneContent(){
  const p=$('#paneContent'); if(!p) return;
  const keepScroll=$('#railScroll').scrollTop;
  p.innerHTML='';
  const doc=S.doc, P=parseFor(doc);
  /* 좁은 화면에서는 위 줄 제목 칸 대신 여기서 */
  const tg=UI.grp('제목'); tg.classList.add('m-title');
  const ti=UI.text(doc.title||'',v=>{ change(d=>{ d.title=v; }); const t=$('#docTitle'); if(t) t.value=v; },{ph:'제목 (파일 이름)'});
  on(ti,'input',debounce(()=>{ change(d=>{ d.title=ti.value; }); const t=$('#docTitle'); if(t) t.value=ti.value; },300));
  tg.body.appendChild(ti); p.appendChild(tg);
  const g=UI.grp('붙여넣은 글'+'<span class="sp"></span><small class="src-meta">'+(doc.raw?FMT_LABEL[P.fmt]+' · '+P.blocks.length+'문단':'')+'</small>');
  /* 글 지우기 · 되돌리기 (지우기 · 붙여넣기 · 파일 열기 · 예시 · 새로 시작 전 글로) */
  { const gt=$('.grp-t',g);
    const del=el('button','src-ic',ico('trash')); del.id='srcDel'; del.title='글 지우기 — 되돌리기(↶)로 살립니다'; del.setAttribute('aria-label','글 지우기'); del.disabled=!doc.raw.trim();
    on(del,'click',()=>{ if(!S.doc.raw.trim()) return; srcSnap(); change(d=>{ d.raw=''; d.marks=[]; d.breaks=[]; d.bov={}; d.boxBreaks=[]; }); S.page=0; refreshPanes(['content']); toast('글을 지웠습니다 — ↶ 로 되돌립니다'); });
    const und=el('button','src-ic',ico('reset')); und.id='srcUndo'; und.title='지우기 · 붙여넣기 전 글로 되돌리기'; und.setAttribute('aria-label','글 되돌리기'); und.disabled=!SrcUndo.length;
    on(und,'click',()=>srcRestore());
    /* 글 복사 */
    const cp=el('button','src-ic',ico('copy')); cp.id='srcCopy'; cp.title='글 복사'; cp.setAttribute('aria-label','글 복사'); cp.disabled=!doc.raw.trim();
    on(cp,'click',async()=>{ const t=String(S.doc.raw||''); if(!t.trim()) return; const ok=await copyText(t); if(ok) toast('글을 복사했습니다'); else toast('복사하지 못했습니다','warn'); });
    /* 지난 발췌 모음 */
    const fd=el('button','src-ic',ico('folder')); fd.id='srcFolder'; fd.title='지난 발췌 — 골라서 다시 불러오기'; fd.setAttribute('aria-label','지난 발췌');
    on(fd,'click',()=>XHist.toggle(gt));
    gt.appendChild(fd); gt.appendChild(cp); gt.appendChild(del); gt.appendChild(und); }
  const box=el('div','src-box');
  const ta=el('textarea','tx'); ta.id='srcText'; ta.value=doc.raw; ta.placeholder='AI 채팅에서 긁어 온 글을 붙여넣으세요.\n\n· 이름: 대사  /  "대사" 와 지문  /  *지문* 모두 읽습니다\n· HTML 은 그대로 그립니다\n· < 보낸사람 / 시간 / 받는사람 > [ 문자 ] 는 채팅으로\n· < 12/04 23:58 / 제목 > 은 메모로';
  ta.spellcheck=false;
  const upd=debounce(function(){ srcTyping=false; const v=ta.value; const was=!S.doc.raw.trim(); change(d=>{ if(was&&v.trim()) d.id='d'+uid(6); d.raw=v; }); if(was&&v.trim()) onFreshText(); paneContentList(); srcHead(); },260);   /* 빈 칸에 새로 쓴 글은 새 발췌 */
  on(ta,'input',()=>{ srcTyping=true; upd(); });
  box.appendChild(ta);
  const acts=el('div','src-acts');
  /* 맨 왼쪽: 줄글로 간주 — 켜면 대사 · 지문을 나누지 않고 글 그대로(줄바꿈 그대로, 별표만 걷기). 글마다 기억 */
  { const pw=el('label','prose-tg');
    pw.appendChild(UI.toggle(!!(doc.parse&&doc.parse.prose),function(v){
      change(d=>{ d.parse=d.parse||{}; if(v) d.parse.prose=true; else delete d.parse.prose; });
      paneContentList(); srcHead();
      toast(v?'줄글로 읽습니다 — 대사 · 지문을 나누지 않고 글 그대로(별표만 걷음)':'대사 · 지문을 다시 나눠 읽습니다');
    }));
    pw.appendChild(el('span',null,'줄글로 간주'));
    pw.title='켜면 대사 · 지문 · 화자를 나누지 않고 붙여넣은 글 그대로 — 줄바꿈은 그대로, 별표(*)만 걷습니다';
    acts.appendChild(pw); }
  acts.appendChild(UI.btn(ico('paste')+'붙여넣기',()=>pasteFromClipboard(),'ghost sm'));
  acts.appendChild(UI.btn(ico('file')+'파일 열기',async()=>{ const f=await pickFile('.txt,.html,.htm,.md,text/*'); if(!f) return; const t=await readFile(f,'text'); loadText(t,f.name.replace(/\.[^.]+$/,'')); },'ghost sm'));
  acts.appendChild(UI.btn('새로 시작',async()=>{ if(S.doc.raw&&!(await Modal.confirm('새로 시작할까요?','지금 글과 표시 · 스티커 · 나누기를 비웁니다. (되돌리기로 살릴 수 있습니다)','비우기'))) return; srcSnap(); if(typeof XHist!=='undefined') await XHist.touchNow(); const t=S.doc.theme, ts=S.doc.themeSet; S.doc=newDoc(''); S.doc.theme=t; S.doc.themeSet=ts; S.page=0; saveDoc(); Hist.commit(); refreshAll(); },'ghost sm'));
  acts.appendChild(UI.btn('예시',()=>loadSample(),'ghost sm'));
  box.appendChild(acts);
  g.body.appendChild(box);
  p.appendChild(g);

  p.appendChild(signBox());

  const g2=UI.grp('읽는 방법',{fold:true,key:'read'});
  const pr=doc.parse;
  const setP=(k,v)=>{ change(d=>{ d.parse[k]=v; }); Set_.set('parse.'+k,v); paneContentList(); };
  g2.body.appendChild(UI.fld('형식',UI.seg([['auto','자동'],['text','글'],['html','HTML 그대로'],['chat','채팅'],['memo','메모']],pr.fmt,v=>setP('fmt',v))));
  g2.body.appendChild(UI.fld('대사 · 지문',UI.seg([['auto','자동'],['quote','따옴표=대사'],['asterisk','*별표*=지문'],['none','구분 안 함']],pr.mode,v=>setP('mode',v)),{hint:'자동: *별표* 로 지문을 쓴 글은 별표 기준, 아니면 따옴표 기준'}));
  g2.body.appendChild(UI.fld('문단 나누기',UI.seg([['line','줄마다'],['blank','빈 줄마다']],pr.lines,v=>setP('lines',v))));
  g2.body.appendChild(UI.fld('속마음 ‘ ’ 따로',UI.toggle(pr.thought!==false,v=>setP('thought',v))));
  g2.body.appendChild(UI.fld('OOC · 상태줄 걷기',UI.toggle(pr.ooc!==false,v=>setP('ooc',v))));
  g2.body.appendChild(UI.fld('<details> 상자',UI.seg([['keep','그대로'],['open','펼쳐서'],['drop','빼기']],pr.details,v=>setP('details',v))));
  g2.body.appendChild(learnBox());
  if(P.fmt==='chat'||TH().layout==='chat'||TH().sp.userRight){
    const names=P.names.slice(); Chars.list().forEach(c=>{ if(names.indexOf(c.name)<0&&c.role!=='user') names.push(c.name); });
    g2.body.appendChild(UI.fld('나 (오른쪽)',UI.select([{v:'',l:'자동'}].concat(names.map(n=>({v:n,l:n}))),doc.chatMe||'',v=>change(d=>{ d.chatMe=v; }))));
  }
  p.appendChild(g2);

  const g3=UI.grp('문단 목록 <span class="sp"></span><small>눌러서 대사/지문 · 화자 바꾸기</small>');
  g3.id='blockList';
  p.appendChild(g3);
  paneContentList();
  $('#railScroll').scrollTop=keepScroll;
}
/* 예시로 배우기: 대사 한 덩어리(화자 이름부터 끝, 해석이 있으면 해석까지) + 그 화자 → 같은 꼴을 화자로 잡는 읽는 방법.
   「읽는 방법 추가」 를 누르면 설정에 남아(기기끼리 같이 간다) 이미지 발췌 · 텍스트 발췌 모두 앞으로 그 꼴을 잡는다 */
function learnBox(){
  const w=el('div','learn');
  w.appendChild(el('div','hint','<b>예시로 배우기</b> — 대사 한 덩어리를 화자 이름부터 끝까지(해석이 있으면 해석까지) 그대로 붙여넣고 화자를 적으세요. 같은 꼴을 그 자리의 이름으로 나눕니다.'));
  const ex=UI.text('',()=>{},{area:true,rows:3,ph:'예) 【엘리오】 "À demain."\n(내일 봐.)'}); ex.id='learnEx';
  const who=UI.text('',()=>{},{ph:'이 예시의 화자 (예: 엘리오)'}); who.id='learnWho';
  const out=el('div','learn-out'); out.id='learnOut';
  const row=el('div','src-acts');
  row.appendChild(UI.btn('배우기',()=>{
    out.innerHTML='';
    const r=learnRule(ex.value,who.value);
    if(r.err){ out.appendChild(el('div','warn',esc(r.err))); return; }
    const n=ruleCount(S.doc.raw,r.rule);
    out.appendChild(el('div','hint','<b>'+esc(ruleLabel(r.rule))+'</b> — 지금 글에서 '+n+'곳을 이 꼴로 잡습니다'));
    const add=UI.btn('읽는 방법 추가',()=>{
      const L=readRules().filter(x=>!(x.head===r.rule.head&&x.pre===r.rule.pre&&x.post===r.rule.post));
      saveRules(L.concat([r.rule]));
      ex.value=''; who.value=''; out.innerHTML='';
      paintRules(); paneContentList();
      toast('읽는 방법을 더했습니다 — 앞으로 이 꼴을 자동으로 잡습니다');
    },'sm'); add.id='learnAdd';
    out.appendChild(add);
  },'ghost sm'));
  w.appendChild(ex); w.appendChild(who); w.appendChild(row); w.appendChild(out);
  const list=el('div','chips learn-rules'); list.id='learnRules';
  w.appendChild(list);
  function paintRules(){
    list.innerHTML='';
    readRules().forEach(function(r){
      const c=el('button','chip',esc(ruleLabel(r))+' ✕'); c.title=(r.ex||'')+'\n\n눌러서 지우기';
      on(c,'click',async()=>{ if(!(await Modal.confirm('이 읽는 방법을 지울까요?',ruleLabel(r),'지우기'))) return; saveRules(readRules().filter(x=>x.id!==r.id)); paintRules(); paneContentList(); });
      list.appendChild(c);
    });
  }
  paintRules();
  const sl=el('div','chips learn-seps'); sl.id='learnSeps'; w.appendChild(sl);
  paintLearnSeps(sl);
  return w;
}
/* 글에서 배워 기억해 둔 이름 구분 기호 칩(✕ 로 잊기) — 새로 배우면 다시 칠한다 */
function paintLearnSeps(sl){
  sl=sl||document.getElementById('learnSeps'); if(!sl) return;
  sl.innerHTML='';
  const L=readSeps(); if(!L.length) return;
  sl.appendChild(el('span','hint','기억한 이름 구분 기호'));
  L.forEach(function(s){
    const c=el('button','chip',esc(s)+' ✕'); c.title='이름 '+s+' 대사 — 글에서 배워 기억해 둔 기호. 눌러서 잊기';
    on(c,'click',function(){ Set_.set('parse.seps',readSeps().filter(x=>x!==s)); PCache.k=''; paintLearnSeps(); scheduleRender(); paneContentList(); });
    sl.appendChild(c);
  });
}
/* 서명: 꾸미기 → 제목 · 서명과 같은 값(서명 켜기 · 서명 글은 이 테마, 제작자는 모든 테마) — 한쪽에서 바꾸면 다른 쪽도 맞춘다 */
function signBox(){
  const th=TH();
  const g=UI.grp('제목 · 서명 <span class="sp"></span><small>제목 '+(th.title.show?'켜짐':'꺼짐')+' · 서명 '+(th.sign.show?'켜짐':'꺼짐')+' · 꾸미기와 같은 값</small>');
  g.id='signBox';
  const after=()=>{ scheduleRender(); stySums(); if(typeof paneStyle==='function'&&$('#paneStyle')&&$('#paneStyle').childNodes.length) refreshPanes(['style']); };
  /* 제목도 서명처럼 그림에 넣을지 — 글 위에 얹으면 정렬도 (미리보기에서 제목을 누를 때마다 왼쪽 → 가운데 → 오른쪽) */
  UI.form([{p:'title.show',l:'제목 넣기',t:'toggle'}],ovGet,function(pp,v,live){ ovSet(pp,v,live); if(!live){ signBoxRefresh(); after(); } },g.body);
  if(th.title.show&&th.title.pos==='flow') g.body.appendChild(UI.fld('제목 정렬',UI.seg([['left','왼쪽','al'],['center','가운데','ac'],['right','오른쪽','ar']],th.title.align||'left',v=>{ ovSet('title.align',v); after(); }),{hint:'미리보기에서 제목을 한 번 누를 때마다 왼쪽 → 가운데 → 오른쪽으로 바뀝니다'}));
  UI.form([{p:'sign.show',l:'서명 넣기',t:'toggle'}],ovGet,function(pp,v,live){ ovSet(pp,v,live); if(!live){ signBoxRefresh(); after(); } },g.body);
  if(th.sign.show){
    UI.form([{p:'sign.text',l:'서명 글',t:'text',ph:'{캐릭터} | {제작자}'}],ovGet,function(pp,v,live){ ovSet(pp,v,live); after(); },g.body);
    const au=UI.text(Settings.author||'',v=>{ if(v.trim()===(Settings.author||'')) return; Set_.set('author',v.trim()); after(); },{ph:'내 이름 (예: 몽몽)'});
    on(au,'input',debounce(()=>{ if(au.value.trim()===(Settings.author||'')) return; Set_.set('author',au.value.trim()); scheduleRender(); stySums(); },350));   /* 쓰는 동안에도 미리보기에 */
    g.body.appendChild(UI.fld('제작자',au,
      {hint:'{캐릭터}는 글에서 읽은 이름, {제작자}는 이 이름. 비어 있는 쪽은 빠집니다. 자리 · 크기는 꾸미기 → 제목 · 서명에서.'}));
  }
  return g;
}
/* 꾸미기 쪽에서 바뀌면 내용 탭의 서명 칸만 다시 (붙여넣은 글 칸은 그대로) */
function signBoxRefresh(){ const old=$('#signBox'); if(!old) return; const n=signBox(); old.replaceWith(n); }
/* 붙여넣은 글 되돌리기: 글을 통째로 바꾸기 전(지우기 · 붙여넣기 · 파일 열기 · 예시 · 새로 시작)의 글과 그 글에 딸린 표시를 쌓아 둔다 */
const SrcUndo=[];
function srcSnap(){
  const d=S.doc; if(!d||!String(d.raw||'').trim()) return;
  const top=SrcUndo[SrcUndo.length-1]; if(top&&top.raw===d.raw) return;
  SrcUndo.push(clone({raw:d.raw,title:d.title,ttl:d.ttl||'',clipT:d.clipT||'',marks:d.marks||[],breaks:d.breaks||[],bov:d.bov||{},boxBreaks:d.boxBreaks||[]}));
  if(SrcUndo.length>15) SrcUndo.shift();
}
/* 붙여넣은 글 머리: 형식 · 문단 수, 지우기 · 되돌리기 단추 — 글을 쓰는 동안에도 (칸을 다시 그리지 않고) 맞춘다 */
function srcHead(){
  const m=$('#paneContent .src-meta'); if(m){ const P=parseFor(S.doc); m.textContent=S.doc.raw?FMT_LABEL[P.fmt]+' · '+P.blocks.length+'문단':''; }
  const d=$('#srcDel'); if(d) d.disabled=!String(S.doc.raw||'').trim();
  const c=$('#srcCopy'); if(c) c.disabled=!String(S.doc.raw||'').trim();
  const u=$('#srcUndo'); if(u) u.disabled=!SrcUndo.length;
}
function srcRestore(){
  const s=SrcUndo.pop(); if(!s) return;
  change(d=>{ Object.assign(d,clone(s)); });
  S.page=0; refreshPanes(['content']); const ti=$('#docTitle'); if(ti) ti.value=S.doc.title||'';
  toast('글을 되돌렸습니다');
}
/* 화자 일괄: 고른 문단들 (골라서 지정 모드) */
const BSel={on:false,keys:new Set(),last:null,mode:'who'};   /* mode: who 화자 지정 · join 골라 합치기 */
/* ── 지문 · 대사 합치기: doc.mrg=[{keys:[문단 열쇠…], sep:'nl' 줄바꿈 | 'sp' 띄어쓰기}] — 원본 글은 그대로, 그릴 때 앞 문단에 이어 붙인다 ── */
function mrgGroups(doc){ return Array.isArray(doc.mrg)?doc.mrg.filter(g=>g&&Array.isArray(g.keys)&&g.keys.length>1):[]; }
/* 합칠 차례: 그림에 나오는 글 문단만(뺀 문단 · 번역으로 이은 문단은 건너뜀). 제목 · 구분선 · HTML 은 끊는다(null) */
function joinSeq(doc,P){
  const byK={}; P.blocks.forEach(x=>{ byK[x.key]=x; }); const used=glossLinked(doc,byK), out=[];
  P.blocks.forEach(function(x){ const o=(doc.bov||{})[x.key]||{}; if(o.hide||used[x.key]) return; out.push(blkPickable(x)?x:null); });
  return out;
}
/* 같은 종류끼리 — 지문은 지문끼리, 대사 · 속마음은 같은 화자끼리 */
function canJoin(doc,a,b){
  if(!a||!b||a.type!==b.type) return false;
  const ka=blkKind(doc,a), kb=blkKind(doc,b);
  if(ka!==kb||!/^[ndt]$/.test(ka)) return false;
  return ka==='n'||String(blkWho(doc,a)||'').trim()===String(blkWho(doc,b)||'').trim();
}
/* 바로 이어진 같은 종류 덩어리(2개 이상) — only 가 있으면 그 안의 문단끼리만(골라 합치기: 떨어진 것 · 짝 없는 것은 그대로) */
function joinRuns(doc,P,only){
  const runs=[]; let cur=[];
  const flush=()=>{ if(cur.length>1) runs.push(cur.map(x=>x.key)); cur=[]; };
  joinSeq(doc,P).forEach(function(x){
    if(!x||(only&&!only.has(x.key))){ flush(); return; }
    if(cur.length&&!canJoin(doc,cur[cur.length-1],x)) flush();
    cur.push(x);
  });
  flush();
  return runs;
}
function joinAll(sep){
  const doc=S.doc, runs=joinRuns(doc,parseFor(doc),null);
  if(!runs.length){ toast('바로 이어진 같은 종류의 문단이 없습니다'); return; }
  change(d=>{ d.mrg=runs.map(k=>({keys:k,sep:sep})); },{panes:['content']});
  toast(runs.length+'곳('+runs.reduce((a,r)=>a+r.length,0)+'문단)을 '+(sep==='sp'?'띄어쓰기로':'줄바꿈으로')+' 합쳤습니다');
}
function joinPicked(keys,sep){
  const doc=S.doc, G=mrgGroups(doc), pick=new Set(keys);
  const touched=G.filter(g=>g.keys.some(k=>pick.has(k)));   /* 이미 합친 덩어리에 걸치면 그 덩어리째 */
  touched.forEach(g=>g.keys.forEach(k=>pick.add(k)));
  const runs=joinRuns(doc,parseFor(doc),pick);
  if(!runs.length){ toast('고른 문단 중 바로 이어진 같은 종류(대사는 같은 화자)가 없습니다'); return false; }
  const inRun=k=>runs.some(r=>r.indexOf(k)>=0);
  const rest=G.filter(g=>touched.indexOf(g)<0&&!g.keys.some(inRun));
  change(d=>{ d.mrg=rest.concat(runs.map(k=>({keys:k,sep:sep}))); },{panes:['content']});
  const skip=keys.filter(k=>!inRun(k)).length;
  toast(runs.length+'곳을 '+(sep==='sp'?'띄어쓰기로':'줄바꿈으로')+' 합쳤습니다'+(skip?' — 이어진 짝이 없는 '+skip+'개는 그대로':''));
  return true;
}
/* ── 지문 · 대사 바꾸기 (1.13.18) ── 문단 종류를 한꺼번에 — 원본 글은 그대로(bov.kind). 종류가 섞여 버린 합친 덩어리는 풀린다 */
function setKindMany(keys,v){
  const P=parseFor(S.doc), byK={}; P.blocks.forEach(x=>{ byK[x.key]=x; });
  change(function(d){
    d.bov=d.bov||{};
    keys.forEach(function(k){ const b=byK[k]; if(!b||!blkPickable(b)) return; const x=d.bov[k]=d.bov[k]||{}; if(v===b.kind) delete x.kind; else x.kind=v; if(!Object.keys(x).length) delete d.bov[k]; });
    const G=mrgGroups(d); if(G.length) d.mrg=G.filter(g=>g.keys.every((k,i)=>!i||canJoin(d,byK[g.keys[i-1]],byK[k])));
  },{panes:['content']});
}
const KIND_TO=[['n','지문','지문으로'],['d','대사','대사로'],['t','속마음','속마음으로']];
function bulkKinds(){
  const body=el('div','pp bulk'), list=el('div','pp-list');
  body.appendChild(el('div','hint bulk-sub','종류마다 몇 곳인지 보여요 — 누르면 그 문단을 모두 다른 종류로 바꿉니다. 원본 글은 그대로이고, 문단 목록에서 하나씩 되돌릴 수 있어요.'));
  body.appendChild(list);
  const paint=function(){
    list.innerHTML='';
    const doc=S.doc, P=parseFor(doc);
    const xs=P.blocks.filter(x=>blkPickable(x)&&!((doc.bov||{})[x.key]||{}).hide);
    const G=[['n','지문',x=>blkKind(doc,x)==='n'],['d','대사 (화자 있음)',x=>blkKind(doc,x)==='d'&&blkWho(doc,x)],['dn','이름 없는 대사',x=>blkKind(doc,x)==='d'&&!blkWho(doc,x)],['t','속마음',x=>blkKind(doc,x)==='t']];
    let any=false;
    G.forEach(function(g){
      const keys=xs.filter(g[2]).map(x=>x.key); if(!keys.length) return; any=true;
      const it=el('div','pp-it kd');
      const tx=el('span','tx2'); tx.appendChild(el('b',null,esc(g[1]))); tx.appendChild(el('small',null,keys.length+'곳')); it.appendChild(tx);
      const a=el('div','acts'), from=g[0]==='dn'?'d':g[0];
      KIND_TO.filter(k=>k[0]!==from).forEach(function(k){
        a.appendChild(UI.btn('→ '+k[1],()=>{ setKindMany(keys,k[0]); toast(keys.length+'곳을 '+k[2]+' 바꿨습니다'); paint(); },'ghost sm'));
      });
      it.appendChild(a); list.appendChild(it);
    });
    if(!any) list.appendChild(el('div','hint','바꿀 문단이 없습니다.'));
  };
  paint();
  Modal.open({title:'지문 · 대사 일괄 바꾸기',body:body,cls:'small',buttons:[{t:'닫기'}]});
}
/* 합친 문단 분리: 덩어리마다 분리 · 줄바꿈 ↔ 띄어쓰기, 모두 분리 */
function joinSplit(){
  const body=el('div','pp jn'), list=el('div','trn-list'); body.appendChild(list);
  const paint=function(){
    list.innerHTML='';
    const doc=S.doc, P=parseFor(doc), byK={}; P.blocks.forEach(x=>{ byK[x.key]=x; });
    const L=mrgGroups(doc);
    if(!L.length){ list.appendChild(el('div','hint','합친 문단이 없습니다.')); return; }
    L.forEach(function(g,i){
      const xs=g.keys.map(k=>byK[k]).filter(Boolean); if(!xs.length) return;
      const c=el('div','trn-it has');
      c.appendChild(el('div','fx',esc(KIND_LABEL[blkKind(doc,xs[0])]||'')+' '+xs.length+'개 · '+(g.sep==='sp'?'띄어쓰기로':'줄바꿈으로')+' 합침'));
      c.appendChild(el('div','gl',xs.map(x=>esc(String(x.text||'').replace(/\s+/g,' ').slice(0,36))).join(' <b>+</b> ')));
      const a=el('div','acts');
      a.appendChild(UI.btn('분리',()=>{ change(d=>{ d.mrg=mrgGroups(d).filter((x,j)=>j!==i); },{panes:['content']}); paint(); },'ghost sm'));
      a.appendChild(UI.btn(g.sep==='sp'?'줄바꿈으로 바꾸기':'띄어쓰기로 바꾸기',()=>{ change(d=>{ const x=mrgGroups(d)[i]; if(x) x.sep=x.sep==='sp'?'nl':'sp'; },{panes:['content']}); paint(); },'ghost sm'));
      c.appendChild(a); list.appendChild(c);
    });
  };
  paint();
  Modal.open({title:'합친 문단 분리',body:body,cls:'small',buttons:[{t:'모두 분리',fn:()=>{ if(!mrgGroups(S.doc).length) return; change(d=>{ d.mrg=[]; },{panes:['content']}); toast('합친 문단을 모두 나눴습니다'); }},{t:'닫기'}]});
}
function blkWho(doc,blk){ const o=(doc.bov||{})[blk.key]||{}; return o.who!=null?o.who:(blk.who||''); }
function blkKind(doc,blk){ const o=(doc.bov||{})[blk.key]||{}; return o.kind||blk.kind; }
function blkPickable(blk){ return blk.type==='p'||blk.type==='chat'; }
/* 여러 문단의 화자를 한 번에 (자동으로 찾은 화자와 같으면 덧씌움을 지운다) */
function setWhoMany(keys,v){
  const by={}; parseFor(S.doc).blocks.forEach(b=>{ by[b.key]=b; });
  change(function(d){
    d.bov=d.bov||{};
    keys.forEach(function(k){
      const blk=by[k]; if(!blk) return;
      const o=d.bov[k]=d.bov[k]||{};
      if(v===(blk.who||'')) delete o.who; else o.who=v;
      if(!Object.keys(o).length) delete d.bov[k];
    });
  });
  paneContentList(); Preview.under();
}
function docUsedNames(doc,P){ return P.names.concat(Object.keys(doc.bov||{}).map(k=>(doc.bov[k]||{}).who).filter(Boolean)); }
/* 화자 일괄 바꾸기: 이 글의 화자마다 몇 곳인지 → 누르면 그 화자의 문단을 모두 다른 화자로 (이름 없는 대사도 한 묶음) */
function bulkSpeakers(){
  const doc=S.doc, P=parseFor(doc), groups=new Map();
  P.blocks.forEach(function(blk){
    if(!blkPickable(blk)) return;
    const w=blkWho(doc,blk), k=blkKind(doc,blk);
    if(!w&&k!=='d') return;   /* 이름 없는 지문은 빼고, 이름 없는 대사는 한 묶음 */
    const g=groups.get(w)||{name:w,keys:[],d:0};
    g.keys.push(blk.key); if(k==='d') g.d++;
    groups.set(w,g);
  });
  const body=el('div','pp bulk');
  body.appendChild(el('div','hint bulk-sub','바꿀 화자를 누르면 그 화자의 문단을 모두 다른 프로필로 바꿉니다. 이름 없는 대사도 한꺼번에 붙일 수 있어요(1:1 채팅의 캐릭터 등).'));
  const list=el('div','pp-list');
  if(!groups.size) list.appendChild(el('div','hint','화자가 붙은 문단이 없습니다.'));
  let M=null;
  Array.from(groups.values()).sort((a,b)=>(a.name?0:1)-(b.name?0:1)||b.keys.length-a.keys.length).forEach(function(g){
    const c=g.name?Chars.find(g.name):null;
    const bt=el('button','pp-it');
    const av=el('span','av'); av.style.background=g.name?((c&&c.color)||tintFor(g.name)):'transparent';
    if(!g.name){ av.textContent='?'; av.classList.add('none'); }
    else if(c&&c.avatar&&Assets.url(c.avatar)) av.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else av.textContent=initials(g.name);
    bt.appendChild(av);
    const tx=el('span','tx2'); tx.appendChild(el('b',null,g.name?esc(g.name):'이름 없는 대사'));
    tx.appendChild(el('small',null,g.keys.length+'곳'+(g.name&&g.d!==g.keys.length?' (대사 '+g.d+')':'')));
    bt.appendChild(tx);
    bt.appendChild(el('span','go','바꾸기 ›'));
    on(bt,'click',async function(){
      M.close();
      const v=await pickSpeaker((g.name?'「'+g.name+'」':'이름 없는 대사')+' '+g.keys.length+'곳을 누구로?',g.name,docUsedNames(doc,P));
      if(v==null||v===g.name) return;
      setWhoMany(g.keys,v);
      toast(g.keys.length+'곳의 화자를 '+(v?'「'+v+'」(으)로':'없음으로')+' 바꿨습니다');
    });
    list.appendChild(bt);
  });
  body.appendChild(list);
  M=Modal.open({title:'화자 일괄 바꾸기',body:body,cls:'small',buttons:[{t:'닫기'}]});
}
/* 번역 연결: 한국어가 아닌 대사마다 — 아래 문단을 번역으로 · 직접 쓰기 · 자동 번역 끄기 · 떼기 (onlyKey: 그 대사 하나만) */
function setGloss(key,o){
  change(function(d){
    d.bov=d.bov||{}; const x=d.bov[key]=d.bov[key]||{};
    delete x.gloss; delete x.glossFrom; delete x.noGloss;
    Object.assign(x,o||{});
    if(!Object.keys(x).length) delete d.bov[key];
  },{panes:['content']});
}
/* 번역 줄의 꼴 — 감싼 괄호 · 따옴표 「(…)」, 줄머리 기호 「ㄴ · - · → · ↳ …」, 그 밖은 그냥 줄 */
function glossSig(t){
  t=String(t||'').trim();
  if(GLOSS_WRAP.test(t)) return 'w'+t[0]+t[t.length-1];
  const p=/^(ㄴ|[^\p{L}\p{N}\s"“'‘(（\[『「*]{1,3})\s*/u.exec(t); if(p) return 'p'+p[1];
  return 'plain';
}
function glossSigName(s){ return s==='plain'?'꾸밈 없는 줄':s[0]==='w'?s.charAt(1)+' … '+s.charAt(2)+' 로 감싼 줄':'「'+s.slice(1)+'」로 시작하는 줄'; }
/* 손으로 이은 것과 같은 꼴의 짝들 — 번역이 아직 없는 외국어 대사 바로 아래, 같은 꼴의 한국어 줄 */
function glossLike(d,P,byKey,like){
  const used=glossLinked(d,byKey), out=[], bov=d.bov||{};
  P.blocks.forEach(function(b,i){
    if(!(b.type==='p'||b.type==='chat')||used[b.key]||!isForeignLine(b.text)) return;
    if(glossInfo(d,b,byKey).g||(bov[b.key]||{}).noGloss) return;
    if(like.kind&&b.kind!==like.kind) return;
    const nx=P.blocks[i+1];
    if(!nx||!(nx.type==='p'||nx.type==='chat')||isForeignLine(nx.text)||used[nx.key]||!glossTextOf(nx)) return;
    if(glossSig(nx.text)!==like.sig) return;
    /* 꾸밈 없는 줄은 길이도 비슷해야 (긴 지문을 번역으로 잡지 않게) */
    if(like.sig==='plain'&&glossTextOf(nx).length>Math.max(40,glossTextOf(b).length*3)) return;
    out.push([b.key,nx.key]);
  });
  return out;
}
function transPick(onlyKey){
  const P=parseFor(S.doc), byKey={}; P.blocks.forEach(b=>{ byKey[b.key]=b; });
  let like=null, only=onlyKey||null;   /* 방금 손으로 이은 꼴 — 같은 꼴이 더 있으면 한 번에. 한 대사만 열었어도 모두 이은 뒤엔 전체 목록으로 */
  const body=el('div','pp trn');
  body.appendChild(el('div','hint bulk-sub','자동으로 번역이 붙지 않은 외국어 대사에 번역을 잇습니다. <b>아래 문단을 번역으로</b> 쓰면 그 문단은 그림에서 빠지고 대사 밑 작은 줄로 들어가요. 원본 글은 그대로라 언제든 떼면 돌아옵니다.'));
  const list=el('div','trn-list'); body.appendChild(list);
  const cut=(t,n)=>{ t=String(t||'').replace(/\s+/g,' ').trim(); return t.length>n?t.slice(0,n)+'…':t; };
  const SRC={auto:'자동',link:'아래 문단',own:'직접 씀'};
  const bulk=el('div','trn-bulk'); bulk.hidden=true; body.insertBefore(bulk,list);
  const paintBulk=function(){
    bulk.innerHTML=''; bulk.hidden=true;
    if(!like) return;
    const pairs=glossLike(S.doc,P,byKey,like);
    if(!pairs.length) return;
    bulk.hidden=false;
    bulk.appendChild(el('div','t','같은 꼴('+esc(glossSigName(like.sig))+')로 쓴 번역이 <b>'+pairs.length+'곳</b> 더 있어요'));
    bulk.appendChild(el('div','ex',pairs.slice(0,3).map(p=>esc(cut(byKey[p[0]].text,26))+' <span>↳ '+esc(cut(glossTextOf(byKey[p[1]]),26))+'</span>').join('<br>')+(pairs.length>3?'<br>…':'')));
    const a=el('div','acts');
    a.appendChild(UI.btn('모두 연결 · '+pairs.length+'곳',function(){
      change(function(d){ d.bov=d.bov||{}; pairs.forEach(function(p){ const x=d.bov[p[0]]=d.bov[p[0]]||{}; delete x.gloss; delete x.noGloss; x.glossFrom=p[1]; }); },{panes:['content']});
      toast(pairs.length+'곳에 번역을 이었습니다 — 하나씩 떼려면 아래 목록에서');
      like=null; only=null; paint();
    },'primary sm'));
    a.appendChild(UI.btn('괜찮아요',function(){ like=null; paintBulk(); },'ghost sm'));
    bulk.appendChild(a);
  };
  const paint=function(){
    list.innerHTML='';
    paintBulk();
    const d=S.doc, used=glossLinked(d,byKey);
    const items=P.blocks.filter(b=>only?b.key===only:((b.type==='p'||b.type==='chat')&&!used[b.key]&&isForeignLine(b.text)));
    if(!items.length){ list.appendChild(el('div','hint','한국어가 아닌 대사가 없습니다.')); return; }
    items.forEach(function(b){
      const gi=glossInfo(d,b,byKey), o=(d.bov||{})[b.key]||{};
      const card=el('div','trn-it'+(gi.g?' has':'')+(o.hide?' off':''));
      card.appendChild(el('div','fx',(b.who?'<b>'+esc(b.who)+'</b> ':'')+esc(cut(b.text,160))));
      card.appendChild(el('div','gl'+(gi.g?'':' none'),gi.g?'↳ '+esc(gi.g)+' <small>'+(SRC[gi.src]||'')+'</small>':(gi.src==='off'?'자동 번역을 뺐어요':'번역 없음')));
      const acts=el('div','acts');
      const i=P.blocks.indexOf(b), nx=P.blocks[i+1];
      if(gi.src!=='auto'&&nx&&(nx.type==='p'||nx.type==='chat')&&!isForeignLine(nx.text)&&!(used[nx.key]&&used[nx.key]!==b.key)&&!(gi.src==='link'&&gi.from===nx.key)&&glossTextOf(nx)){
        const lk=UI.btn('아래 문단을 번역으로 · '+cut(glossTextOf(nx),22),()=>{ setGloss(b.key,{glossFrom:nx.key}); like={sig:glossSig(nx.text),kind:b.kind}; paint(); },(gi.g?'ghost':'primary')+' sm');
        lk.title=glossTextOf(nx); acts.appendChild(lk);
      }
      acts.appendChild(UI.btn(gi.src==='own'?'고치기':'직접 쓰기',function(){
        acts.innerHTML='';
        const inp=el('input','tx'); inp.value=gi.g||''; inp.placeholder='번역 (한국어)'; inp.spellcheck=false;
        const ok=()=>{ const v=inp.value.trim(); setGloss(b.key,v?{gloss:v}:{}); paint(); };
        on(inp,'keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ok(); } else if(e.key==='Escape'){ e.stopPropagation(); paint(); } });
        acts.appendChild(inp); acts.appendChild(UI.btn('확인',ok,'primary sm')); acts.appendChild(UI.btn('취소',()=>paint(),'ghost sm'));
        setTimeout(()=>{ inp.focus(); inp.select(); },30);
      },'ghost sm'));
      if(gi.src==='auto'){ const x=UI.btn('자동 번역 빼기',()=>{ setGloss(b.key,{noGloss:true}); paint(); },'ghost sm'); x.title='잘못 붙은 자동 번역 줄을 그림에서 뺍니다 — ‘자동으로 되돌리기’ 로 다시'; acts.appendChild(x); }
      else if(gi.src) acts.appendChild(UI.btn(gi.src==='off'?'자동으로 되돌리기':'번역 떼기',()=>{ setGloss(b.key,{}); paint(); },'ghost sm'));
      card.appendChild(acts);
      list.appendChild(card);
    });
  };
  paint();
  Modal.open({title:'번역 연결',body:body,cls:'small',buttons:[{t:'닫기'}]});
}
/* 괄호 글 빼기: 글에 든 괄호 모양마다 켜고 끈다 — 원본 글은 그대로 (doc.parse.brk) */
function brkPick(){
  const body=el('div','pp brk');
  body.appendChild(el('div','hint bulk-sub','고른 괄호 안에 든 글을 문단에서 뺍니다. 원본 글은 그대로라 다시 끄면 돌아와요. 별표 <b>*지문*</b> · 대사 따옴표는 해당 없고, 줄 앞의 <b>[이름]</b> 화자 표시는 남깁니다.'));
  const list=el('div','brk-list');
  const paint=function(){
    list.innerHTML='';
    const bk=brkCount(S.doc.raw), onK=new Set((S.doc.parse&&S.doc.parse.brk)||[]);
    const ks=Object.keys(BRK).filter(k=>bk[k]||onK.has(k));
    if(!ks.length){ list.appendChild(el('div','hint','괄호 안에 든 글이 없습니다.')); return; }
    ks.forEach(function(k){
      const r=el('div','brk-row'+(onK.has(k)?' on':''));
      r.appendChild(el('b','bk',esc(BRK_LABEL[k])));
      const tx=el('div','tx2');
      tx.appendChild(el('span','n',(bk[k]?bk[k].n:0)+'곳'));
      tx.appendChild(el('small',null,((bk[k]&&bk[k].ex)||[]).map(esc).join(' · ')));
      r.appendChild(tx);
      r.appendChild(UI.toggle(onK.has(k),function(v){
        change(function(d){
          d.parse=d.parse||{};
          const s=new Set(d.parse.brk||[]); if(v) s.add(k); else s.delete(k);
          if(s.size) d.parse.brk=Object.keys(BRK).filter(x=>s.has(x)); else delete d.parse.brk;
        },{panes:['content']});
        r.classList.toggle('on',v);
      }));
      list.appendChild(r);
    });
  };
  paint();
  body.appendChild(list);
  Modal.open({title:'괄호 글 빼기',body:body,cls:'small',buttons:[{t:'닫기'}]});
}
function paneContentList(){
  const g=$('#blockList'); if(!g) return;
  const b=$('.grp-b',g); b.innerHTML='';
  const doc=S.doc, P=parseFor(doc);
  if(!P.blocks.length){ b.appendChild(el('div','hint','아직 문단이 없습니다.')); return; }
  /* 화자 일괄: 화자별로 한꺼번에 바꾸기 · 문단을 골라서 지정 */
  const pickKeys=P.blocks.filter(blkPickable).map(x=>x.key);
  Array.from(BSel.keys).forEach(k=>{ if(pickKeys.indexOf(k)<0) BSel.keys.delete(k); });
  const bar=el('div','blist-bar');
  /* 화자 설정 · 지문 · 대사 설정: 누르면 아래에 고를 것들이 펼쳐진다 */
  const ui=S.ui=S.ui||{}, menu=ui.blMenu||'';
  const mb=function(key,icon,label){
    const t=UI.btn(ico(icon,14)+'<span>'+label+'</span>',()=>{ ui.blMenu=menu===key?'':key; if(BSel.on&&(menu===key||BSel.mode!==key)){ BSel.on=false; BSel.keys.clear(); } paneContentList(); },'sm '+(menu===key?'primary':'ghost'));
    t.classList.add('blm'); return t;
  };
  bar.appendChild(mb('who','bubble','화자 설정'));
  bar.appendChild(mb('join','para','지문 · 대사 설정'));
  /* 번역 연결: 외국어 대사가 있을 때 — 번역이 안 붙은 수 */
  { const byK={}; P.blocks.forEach(x=>{ byK[x.key]=x; }); const usedG=glossLinked(doc,byK);
    const fx=P.blocks.filter(x=>(x.type==='p'||x.type==='chat')&&!usedG[x.key]&&isForeignLine(x.text));
    if(fx.length){
      const miss=fx.filter(x=>!glossInfo(doc,x,byK).g).length;
      const t=UI.btn('번역 연결'+(miss?' · 없음 '+miss:''),()=>transPick(),'sm '+(miss?'ghost':'ghost'));
      t.title='한국어가 아닌 대사에 번역을 잇기 — 자동으로 안 붙었을 때 (아래 문단을 번역으로 · 직접 쓰기)'; bar.appendChild(t);
    } }
  /* 괄호 글 빼기: 글에 괄호 안 글이 있을 때 — 고른 괄호 모양만 */
  { const bk=brkCount(doc.raw), onK=(doc.parse&&doc.parse.brk)||[];
    if(Object.keys(bk).length||onK.length){
      const t=UI.btn(onK.length?'괄호 글 빼는 중 · '+onK.map(k=>BRK_LABEL[k]).join(' '):'괄호 글 빼기',()=>brkPick(),'sm '+(onK.length?'primary':'ghost'));
      t.title='[ ] · ( ) 처럼 괄호 안에 든 글을 문단에서 빼기 (별표 지문 · 대사 따옴표는 해당 없음)'; bar.appendChild(t);
    } }
  b.appendChild(bar);
  const selOn=m=>BSel.on&&BSel.mode===m;
  const selToggle=m=>{ const was=selOn(m); BSel.on=!was; BSel.mode=m; BSel.keys.clear(); BSel.last=null; paneContentList(); };
  if(menu==='who'){
    const sub=el('div','blist-sub'), r=el('div','jrow');
    const r0=el('div','jrow'); r0.appendChild(UI.btn('화자 일괄 바꾸기',()=>bulkSpeakers(),'ghost sm')); sub.appendChild(r0);
    /* 골라서 화자 지정 · 그 오른쪽에 화자 처리 제거 — 한 줄 */
    r.style.flexWrap='nowrap';
    r.appendChild(UI.btn(selOn('who')?'고르기 끝':'골라서 화자 지정',()=>selToggle('who'),'sm '+(selOn('who')?'primary':'ghost')));
    const np=((doc.parse&&doc.parse.plain)||[]).length;
    const rb=UI.btn(selOn('plain')?'고르기 끝':'화자 처리 제거'+(np?' · '+np:''),()=>selToggle('plain'),'sm '+(selOn('plain')?'primary':'ghost'));
    rb.title='고른 문단만 이름 · 대사를 가르지 않고 글 그대로(줄글로 간주) — 예: ‘ㅇㅇ: 대사’ 를 화자 없이 그대로'; r.appendChild(rb);
    sub.appendChild(r);
    sub.appendChild(el('div','hint','화자마다 한꺼번에 바꾸거나, 문단을 골라 화자를 붙이거나, 고른 문단만 화자 처리 없이 글 그대로 둡니다'));
    b.appendChild(sub);
  }
  if(menu==='join'){
    /* 바꾸기 · 합치기 — 한 줄씩 접혀 있다가 누르면 펼쳐진다(하나만) */
    const G=mrgGroups(doc), sub=el('div','blist-sub acc');
    const open=ui.kdSec||(selOn('kind')?'kind':selOn('join')?'join':'');
    const head=function(key,title,sum){
      const h=el('button','acc-h'+(open===key?' on':''),'<b>'+title+'</b><small>'+sum+'</small>');
      on(h,'click',()=>{ ui.kdSec=open===key?'':key; if(BSel.on&&(BSel.mode==='kind'||BSel.mode==='join')&&ui.kdSec!==BSel.mode){ BSel.on=false; BSel.keys.clear(); } paneContentList(); });
      sub.appendChild(h);
    };
    head('kind','지문 · 대사 바꾸기','일괄 바꾸기 · 골라서 바꾸기');
    if(open==='kind'){
      const bd=el('div','acc-b'), r=el('div','jrow');
      r.appendChild(UI.btn('일괄 바꾸기',()=>bulkKinds(),'ghost sm'));
      r.appendChild(UI.btn(selOn('kind')?'고르기 끝':'골라서 바꾸기',()=>selToggle('kind'),'sm '+(selOn('kind')?'primary':'ghost')));
      bd.appendChild(r);
      bd.appendChild(el('div','hint','지문 · 대사 · 속마음을 종류마다 한꺼번에, 또는 문단을 골라 바꿉니다'));
      sub.appendChild(bd);
    }
    head('join','지문 · 대사 합치기',G.length?'합친 곳 '+G.length:'붙은 문단을 한 문단으로');
    if(open==='join'){
      const bd=el('div','acc-b');
      const r1=el('div','jrow'); r1.appendChild(el('span','lb','붙은 지문 · 대사 일괄 합치기'));
      r1.appendChild(UI.btn('↵ 줄바꿈',()=>joinAll('nl'),'ghost sm')); r1.appendChild(UI.btn('␣ 띄어쓰기',()=>joinAll('sp'),'ghost sm'));
      bd.appendChild(r1);
      const r2=el('div','jrow');
      r2.appendChild(UI.btn(selOn('join')?'고르기 끝':'골라 합치기',()=>selToggle('join'),'sm '+(selOn('join')?'primary':'ghost')));
      const sp=UI.btn('합친 문단 분리'+(G.length?' · '+G.length:''),()=>joinSplit(),'ghost sm'); if(!G.length) sp.disabled=true; r2.appendChild(sp);
      bd.appendChild(r2);
      bd.appendChild(el('div','hint','바로 이어진 지문끼리 · 같은 화자의 대사끼리 한 문단으로 — 원본 글은 그대로, 분리하면 돌아옵니다'));
      sub.appendChild(bd);
    }
    b.appendChild(sub);
  }
  let selBar=null;
  const selPaint=function(){
    if(!selBar) return;
    $('.n',selBar).textContent=BSel.keys.size+'개 고름';
    $('.go',selBar).disabled=!BSel.keys.size;
    $$('.bitem',b).forEach(n=>n.classList.toggle('sel',BSel.keys.has(n.getAttribute('data-k'))));
  };
  if(BSel.on&&BSel.mode==='kind'){
    b.appendChild(el('div','hint blist-tip','바꿀 문단을 눌러 고르세요 — Shift 를 누른 채 누르면 사이를 한꺼번에.'));
    selBar=el('div','blist-sel');
    selBar.appendChild(el('span','n',''));
    const pickBy=function(fn){ BSel.keys.clear(); P.blocks.forEach(x=>{ if(blkPickable(x)&&fn(x)) BSel.keys.add(x.key); }); selPaint(); };
    KIND_TO.forEach(function(k,i){
      const t=UI.btn(k[2],()=>{ const keys=Array.from(BSel.keys); if(!keys.length) return; setKindMany(keys,k[0]); toast(keys.length+'개 문단을 '+k[2]+' 바꿨습니다'); BSel.on=false; BSel.keys.clear(); paneContentList(); },(i?'ghost':'primary')+' sm');
      if(!i) t.classList.add('go'); selBar.appendChild(t);
    });
    const qr=el('div','q');
    qr.appendChild(UI.btn('지문 모두',()=>pickBy(x=>blkKind(doc,x)==='n'),'ghost sm'));
    qr.appendChild(UI.btn('대사 모두',()=>pickBy(x=>blkKind(doc,x)==='d'),'ghost sm'));
    qr.appendChild(UI.btn('이름 없는 대사',()=>pickBy(x=>blkKind(doc,x)==='d'&&!blkWho(doc,x)),'ghost sm'));
    qr.appendChild(UI.btn('풀기',()=>{ BSel.keys.clear(); selPaint(); },'ghost sm'));
    selBar.appendChild(qr);
  }
  else if(BSel.on&&BSel.mode==='join'){
    b.appendChild(el('div','hint blist-tip','합칠 문단을 눌러 고르세요 — 고른 것 중 <b>바로 이어진 같은 종류</b>(대사는 같은 화자)끼리만 합칩니다. Shift 를 누른 채 누르면 사이를 한꺼번에.'));
    selBar=el('div','blist-sel');
    selBar.appendChild(el('span','n',''));
    const j1=UI.btn('↵ 줄바꿈으로 합치기',()=>{ const keys=Array.from(BSel.keys); if(keys.length&&joinPicked(keys,'nl')){ BSel.on=false; BSel.keys.clear(); paneContentList(); } },'primary sm'); j1.classList.add('go'); selBar.appendChild(j1);
    selBar.appendChild(UI.btn('␣ 띄어쓰기로 합치기',()=>{ const keys=Array.from(BSel.keys); if(keys.length&&joinPicked(keys,'sp')){ BSel.on=false; BSel.keys.clear(); paneContentList(); } },'ghost sm'));
    const qr=el('div','q'); qr.appendChild(UI.btn('풀기',()=>{ BSel.keys.clear(); selPaint(); },'ghost sm')); selBar.appendChild(qr);
  }
  else if(BSel.on&&BSel.mode==='plain'){
    b.appendChild(el('div','hint blist-tip','화자 처리를 뺄 문단을 눌러 고르세요 — ‘ㅇㅇ: 대사’ 같은 줄이 이름을 가르지 않고 글 그대로 들어갑니다. 이미 뺀 문단(일반)을 고르면 되돌립니다. Shift 로 사이를 한꺼번에.'));
    selBar=el('div','blist-sel');
    selBar.appendChild(el('span','n',''));
    const byK={}; P.blocks.forEach(x=>{ byK[x.key]=x; });
    const setPlain=function(add){
      const keys=Array.from(BSel.keys); if(!keys.length) return;
      const ls=keys.map(k=>byK[k]).filter(x=>x&&x.src&&(add?!x.plain:x.plain)).map(x=>x.src);
      if(!ls.length){ toast(add?'고른 문단은 이미 화자 처리 없이 들어가 있습니다':'고른 문단 중 화자 처리를 뺀 것이 없습니다'); return; }
      change(function(d){ d.parse=d.parse||{}; const cur=(d.parse.plain||[]).slice();
        ls.forEach(l=>{ const i=cur.indexOf(l); if(add&&i<0) cur.push(l); if(!add&&i>=0) cur.splice(i,1); });
        if(cur.length) d.parse.plain=cur; else delete d.parse.plain; });
      toast(ls.length+'개 문단을 '+(add?'화자 처리 없이 글 그대로 두었습니다':'다시 화자 처리합니다'));
      BSel.on=false; BSel.keys.clear(); refreshAll();
    };
    const go=UI.btn('화자 처리 제거',()=>setPlain(true),'primary sm'); go.classList.add('go'); selBar.appendChild(go);
    selBar.appendChild(UI.btn('되돌리기',()=>setPlain(false),'ghost sm'));
    const qr=el('div','q');
    qr.appendChild(UI.btn('제거한 것 모두',()=>{ BSel.keys.clear(); P.blocks.forEach(x=>{ if(x.plain) BSel.keys.add(x.key); }); selPaint(); },'ghost sm'));
    qr.appendChild(UI.btn('풀기',()=>{ BSel.keys.clear(); selPaint(); },'ghost sm'));
    selBar.appendChild(qr);
  }
  else if(BSel.on){
    b.appendChild(el('div','hint blist-tip','문단을 눌러 고르세요 — Shift 를 누른 채 누르면 사이를 한꺼번에.'));
    selBar=el('div','blist-sel');
    selBar.appendChild(el('span','n',''));
    const pickBy=function(fn){ BSel.keys.clear(); P.blocks.forEach(x=>{ if(blkPickable(x)&&fn(x)) BSel.keys.add(x.key); }); selPaint(); };
    const go=UI.btn('화자 지정',async()=>{
      const keys=Array.from(BSel.keys); if(!keys.length) return;
      const v=await pickSpeaker('고른 '+keys.length+'개 문단의 화자',null,docUsedNames(doc,P));
      if(v==null) return;
      setWhoMany(keys,v);
      toast(keys.length+'개 문단을 '+(v?'「'+v+'」(으)로':'화자 없음으로')+' 지정했습니다');
    },'primary sm');
    go.classList.add('go'); selBar.appendChild(go);
    const qr=el('div','q');
    qr.appendChild(UI.btn('대사 모두',()=>pickBy(x=>blkKind(doc,x)==='d'),'ghost sm'));
    qr.appendChild(UI.btn('이름 없는 대사',()=>pickBy(x=>blkKind(doc,x)==='d'&&!blkWho(doc,x)),'ghost sm'));
    qr.appendChild(UI.btn('풀기',()=>{ BSel.keys.clear(); selPaint(); },'ghost sm'));
    selBar.appendChild(qr);
  }
  const list=el('div','blist'+(BSel.on?' picking':''));
  if(BSel.on) on(list,'mousedown',e=>{ if(e.shiftKey) e.preventDefault(); });   /* Shift+누르기가 글자를 고르지 않게 */
  const br=new Set(doc.breaks||[]);
  const names=P.names.slice(); Chars.list().forEach(c=>{ if(names.indexOf(c.name)<0) names.push(c.name); });
  const byKeyL={}; P.blocks.forEach(x=>{ byKeyL[x.key]=x; });
  const usedL=glossLinked(doc,byKeyL);
  const jAt={}; mrgGroups(doc).forEach(g=>g.keys.forEach((k,i)=>{ jAt[k]={i:i,n:g.keys.length,sep:g.sep}; }));
  P.blocks.slice(0,600).forEach(function(blk){
    const o=(doc.bov||{})[blk.key]||{};
    const kind=o.kind||blk.kind, who=o.who!=null?o.who:blk.who, jn=jAt[blk.key];
    const it=el('div','bitem'+(o.hide?' off':'')+(BSel.on&&BSel.keys.has(blk.key)?' sel':'')+(BSel.on&&blkPickable(blk)?' pickable':'')+(jn?(jn.i?' jm':' jh'):''));
    if(jn) it.title=jn.i?'위 문단에 '+(jn.sep==='sp'?'띄어쓰기로':'줄바꿈으로')+' 합침':'아래 '+(jn.n-1)+'개 문단과 합침 — 지문 · 대사 설정 → 합친 문단 분리';
    it.setAttribute('data-k',blk.key);
    const kd=el('button','kd '+(blk.type==='html'?'h':kind),blk.type==='html'?'HTML':blk.type==='hr'?'구분':blk.type==='hd'?'제목':KIND_LABEL[kind]||'일반');
    kd.title='눌러서 대사 → 지문 → 속마음';
    if(blk.type==='p'||blk.type==='chat') on(kd,'click',()=>{ const order=['d','n','t']; const nx=order[(order.indexOf(kind)+1)%3]; setBov(blk.key,'kind',nx===blk.kind?undefined:nx); });
    it.appendChild(kd);
    const tx=el('div','tx');
    if(who||blk.type==='p'){
      const w=el('button','who',esc(who||'')); w.style.color=who?((Chars.find(who)||{}).color||'var(--ink-2)'):'var(--label)';
      if(!who) w.textContent='';
      tx.appendChild(w);
    }
    tx.appendChild(document.createTextNode((blk.text||blk.title||(blk.html?blk.html.replace(/<[^>]+>/g,' '):'')).slice(0,140)));
    if(blk.type==='p'||blk.type==='chat'){
      const gi=glossInfo(doc,blk,byKeyL);
      if(gi.g) tx.appendChild(el('span','gl',' ↳ '+esc(gi.g.slice(0,80))));
      if(usedL[blk.key]){ it.classList.add('off'); tx.appendChild(el('span','gl lk',' ↑ 위 대사의 번역으로 씀')); }
    }
    on(tx,'click',async function(e){
      if(blk.type!=='p'&&blk.type!=='chat') return;
      if(BSel.on){   /* 골라서 지정: 누르면 고르기 · Shift 는 사이를 한꺼번에 */
        if(e&&e.shiftKey&&BSel.last){
          const a=pickKeys.indexOf(BSel.last), z=pickKeys.indexOf(blk.key);
          if(a>=0&&z>=0) pickKeys.slice(Math.min(a,z),Math.max(a,z)+1).forEach(k=>BSel.keys.add(k));
        }else if(BSel.keys.has(blk.key)) BSel.keys.delete(blk.key); else BSel.keys.add(blk.key);
        BSel.last=blk.key; selPaint(); return;
      }
      const used=P.names.concat(Object.keys(doc.bov||{}).map(k=>(doc.bov[k]||{}).who).filter(Boolean));   /* 직접 붙인 화자도 */
      const v=await pickSpeaker((blk.text||'').slice(0,80),who,used);
      if(v==null) return;
      setBov(blk.key,'who',v===''?'':(v===blk.who?undefined:v));
    });
    it.appendChild(tx);
    const act=el('div','act');
    const hide=el('button',null,o.hide?'◌':'●'); hide.title=o.hide?'다시 보이기':'이 문단 빼기';
    on(hide,'click',()=>setBov(blk.key,'hide',o.hide?undefined:true));
    const cut=el('button',br.has(blk.key)?'on':'',gico('cut','✂')); cut.title='이 문단 다음에서 이미지 나누기';
    on(cut,'click',()=>change(d=>{ const s=new Set(d.breaks); if(s.has(blk.key)) s.delete(blk.key); else s.add(blk.key); d.breaks=Array.from(s); },{panes:['content']}));
    if((blk.type==='p'||blk.type==='chat')&&!usedL[blk.key]&&isForeignLine(blk.text)){
      const has=!!glossInfo(doc,blk,byKeyL).g;
      const tr=el('button','tr'+(has?' on':''),'번역'); tr.title=has?'번역 고치기 · 떼기':'이 대사에 번역 잇기';
      on(tr,'click',()=>transPick(blk.key)); act.appendChild(tr);
    }
    act.appendChild(hide); act.appendChild(cut);
    it.appendChild(act);
    list.appendChild(it);
  });
  b.appendChild(list);
  if(selBar){ b.appendChild(selBar); selPaint(); }
}
function setBov(key,k,v){
  change(function(d){
    d.bov=d.bov||{}; const o=d.bov[key]=d.bov[key]||{};
    if(v===undefined) delete o[k]; else o[k]=v;
    if(!Object.keys(o).length) delete d.bov[key];
  });
  paneContentList(); Preview.under();
}

/* ---------- 테마 ---------- */
/* 테마 미리보기: 고친 설정 그대로 + 이 글에서 그 테마에 넣은 사진 · 자리 · 효과 · 판화 글 자리까지 */
function themeThumb(t,again){
  const wrap=el('div','th');
  try{
    const th=Themes.eff(t.id);
    const d=sampleDoc(true);
    ['photoT','photoAdj','rgnT'].forEach(k=>{ if(S.doc[k]) d[k]=S.doc[k]; });
    if(S.doc.mainPhoto) d.mainPhoto=S.doc.mainPhoto;
    const th2=merge(th,{page:{h:th.page.h>0?th.page.h:Math.round(th.page.w*1.05)}});
    const r=renderDoc(d,th2,{only:0,noMissing:false});
    const pg=r.pages[0];
    const k=150/th.page.w;
    pg.style.transform='scale('+k+')'; pg.style.transformOrigin='0 0'; pg.style.pointerEvents='none'; pg.style.position='absolute'; pg.style.left='0'; pg.style.top='0';
    wrap.appendChild(pg);
    /* 효과 입힌 사진이 아직 덜 만들어졌으면 다 되는 대로 한 번 더 그린다 */
    if(!again&&th.bg.type==='photo'&&themePhoto(d,t.id)&&typeof prepareAssets==='function')
      prepareAssets(d,th2).then(()=>{ if(!wrap.isConnected) return; const n=themeThumb(t,true); wrap.replaceWith(n); }).catch(()=>{});
  }catch(e){ console.warn(e); wrap.style.background=Themes.swatch(t); }
  return wrap;
}
function paneTheme(){
  const p=$('#paneTheme'); if(!p) return;
  p.innerHTML='';
  const g=UI.grp('테마 고르기<span class="sp"></span><small>★ 즐겨찾기 · 기본 = 처음 열 때</small>');
  const grid=el('div','theme-grid');
  Themes.all().forEach(function(t){
    const c=el('div','tcard'+(S.doc.theme===t.id?' on':''));
    c.tabIndex=0; c.setAttribute('role','button');
    c.appendChild(themeThumb(t));
    const nm=el('div','nm',esc(t.name)); c.appendChild(nm);
    const fav=el('button','star'+(Settings.favs.indexOf(t.id)>=0?' on':''),'★'); fav.title='즐겨찾기';
    on(fav,'click',e=>{ e.stopPropagation(); const f=Settings.favs; const i=f.indexOf(t.id); if(i>=0) f.splice(i,1); else f.push(t.id); Set_.save(); paneTheme(); favBar(); });
    const df=el('button','dflt'+(Settings.defaultTheme===t.id?' on':''),'기본'); df.title='새 글을 넣으면 이 테마로';
    on(df,'click',e=>{ e.stopPropagation(); Set_.set('defaultTheme',t.id); paneTheme(); toast(t.name+' 을(를) 기본 테마로 정했습니다'); });
    c.appendChild(fav); c.appendChild(df);
    on(c,'click',()=>applyTheme(t.id));
    if(!t.builtin) onHold(c,()=>userThemeMenu(t));
    grid.appendChild(c);
  });
  g.body.appendChild(grid);
  p.appendChild(g);
  const g2=UI.grp('테마 만들기 · 나누기');
  const row=el('div','row wrap');
  row.appendChild(UI.btn('테마 편집 '+(S.ui.editTheme?'끄기':'켜기'),()=>toggleEditTheme(),S.ui.editTheme?'on':'ghost'));
  row.appendChild(UI.btn('지금 테마를 새 테마로',async()=>{ const n=await Modal.prompt('새 테마 이름',(Themes.base(S.doc.theme).name||'테마')+' 사본'); if(n==null) return; const id=await Themes.saveAs(S.doc.theme,n,S.doc,S.page); copyThemeDoc(S.doc,S.doc.theme,id); S.doc.theme=id; saveDoc(); refreshAll(); toast('새 테마를 만들었습니다'); }));
  row.appendChild(UI.btn('테마 파일 불러오기',async()=>{ const f=await pickFile('.json,application/json'); if(!f) return; try{ const o=JSON.parse(await readFile(f,'text')); const id=await Themes.importJson(o.theme||o); applyTheme(id); toast('테마를 불러왔습니다'); }catch(e){ toast('테마 파일을 읽지 못했습니다','warn'); } }));
  row.appendChild(UI.btn('지금 테마 파일로',()=>{ const t=merge(Themes.base(S.doc.theme),Themes.ov[S.doc.theme]||{}); delete t.builtin; downloadBlob(new Blob([JSON.stringify({mongmongup:'theme',theme:t},null,1)],{type:'application/json'}),safeName(t.name||'theme')+'.mmtheme.json'); }));
  g2.body.appendChild(row);
  g2.body.appendChild(el('p','hint','테마 편집을 켜면 오른쪽(휴대폰은 아래)에 글상자 위치 · 여백 · 배경 · 레이아웃 편집이 열립니다. 평소에는 숨겨 둡니다. 내 테마는 꾹 누르면 이름 바꾸기 · 지우기가 나옵니다.')).style.marginTop='8px';
  p.appendChild(g2);
}
async function userThemeMenu(t){
  const v=await Modal.choice(t.name,'',[{t:'이름 바꾸기',v:'rn'},{t:'덧씌움을 테마에 굳히기',d:'꾸미기에서 바꾼 값을 이 테마 기본값으로',v:'bake'},{t:'지우기',v:'rm'}]);
  if(v==='rn'){ const n=await Modal.prompt('테마 이름',t.name); if(n){ await Themes.rename(t.id,n); paneTheme(); favBar(); } }
  if(v==='bake'){ await Themes.bake(t.id); refreshAll(); toast('굳혔습니다'); }
  if(v==='rm'&&await Modal.confirm('테마 지우기',t.name+' 테마를 지웁니다.','지우기')){ await Themes.remove(t.id); if(S.doc.theme===t.id){ S.doc.theme='novel'; saveDoc(); } refreshAll(); }
}
function favBar(){
  bgBar();
  const b=$('#favBar'); if(!b) return;
  b.innerHTML='';
  const ids=Settings.favs.filter(id=>Themes.exists(id));
  document.documentElement.style.setProperty('--fav',ids.length?'':'0px');
  if(!ids.length){ b.hidden=true; return; }
  b.hidden=false;
  b.appendChild(el('span','lbl','즐겨찾기'));
  ids.forEach(function(id){
    const t=Themes.base(id);
    const f=el('button','fav'+(S.doc.theme===id?' on':''),'<span class="sw"></span>'+esc(t.name));
    $('.sw',f).style.background=Themes.swatch(Object.assign({},t,Themes.ov[id]?merge(t,Themes.ov[id]):{}));
    on(f,'click',()=>applyTheme(id));
    b.appendChild(f);
  });
}
/* ---------- 즐겨찾기 아래 동그란 색 칩: 배경 / 채팅 색 / 메모 색 / 오버레이 ---------- */
const BG_PRESETS=[['#ffffff','백색'],['#f8f4ea','미색'],['#2b2c30','어두운 회색']];
const OVL_PRESETS=[['#ffffff','흰색'],['#111111','검정'],['#8a8a8e','회색'],['#f8f4ea','미색']];
const OVL_GRAYS=[['#ffffff','흰색'],['#d6d6d6','밝은 회색'],['#8a8a8a','회색'],['#3a3a3a','어두운 회색'],['#111111','검정']];
function bgKind(th){ return th.layout==='chat'?'chat':th.layout==='memo'?'memo':th.bg.type==='photo'?'ovl':'bg'; }
/* 위 줄이 두 줄을 넘으면: 먼저 간격 · 글씨를 줄이고, 그래도 넘치면 ‘사진 변경’ 을 아이콘만 (좁은 폰) */
function bgRows(b){ const ys=new Set(); Array.from(b.children).forEach(n=>{ if(n.offsetParent) ys.add(n.offsetTop); }); return ys.size; }
function bgFit(b){
  if(!b||b.hidden) return;
  b.classList.remove('tight','tighter');
  if(bgRows(b)<=2) return;
  b.classList.add('tight'); if(bgRows(b)<=2) return;
  b.classList.add('tighter');
}
on(window,'resize',debounce(()=>bgFit($('#bgBar')),150));
function bgBar(){
  const b=$('#bgBar'); if(!b) return;
  /* 막대 안의 슬라이더(판화 계조 · 진하기 …)를 끄는 중이면 손을 뗀 뒤에 다시 만든다 — 끄는 사이 바뀐 값이 미리보기에 들어가며
     막대를 새로 만들면 손잡이가 손에서 빠진다 */
  if($('.sld.drag',b)){
    if(!bgBar._later){ bgBar._later=true; const go=()=>{ off(); setTimeout(()=>{ if(bgBar._later) bgBar(); },0); }, off=()=>{ document.removeEventListener('pointerup',go,true); document.removeEventListener('pointercancel',go,true); };
      document.addEventListener('pointerup',go,true); document.addEventListener('pointercancel',go,true); }
    return;
  }
  bgBar._later=false;
  b.innerHTML='';
  if(!S.doc||!S.doc.raw.trim()){ b.hidden=true; return; }
  b.hidden=false;
  setTimeout(()=>{ if(typeof dockPlace==='function') dockPlace(); bgFit(b); },0);
  const th=TH(), kind=bgKind(th);
  const gray=kind==='ovl'&&(th.box.auto==='region'||/thresh|mono/.test(th.bg.photo.filter));
  /* 이 칩은 ‘main’ 일 때만 켜짐 — 판화 색 · 글상자 칩을 눌렀을 때 함께 테두리가 생기지 않게 */
  const dot=el('button','bgdot'+(S.ui.bgOpen==='main'?' on':''));
  let sw;
  if(kind==='chat') sw='linear-gradient(135deg,'+th.chat.bg+' 50%,'+th.chat.meBg+' 50%)';
  else if(kind==='memo') sw='linear-gradient(135deg,'+th.memo.bg+' 50%,'+th.memo.acc+' 50%)';
  else if(kind==='ovl') sw=th.ovl.on?(th.ovl.color==='auto'?'linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)':th.ovl.fill==='fade'?'linear-gradient(180deg,'+withAlpha(th.ovl.color,0)+','+th.ovl.color+')':th.ovl.color):'transparent';
  else sw=th.bg.type==='grad'?gradCss(Object.assign({},th.bg.grad,{kind:'linear',angle:135})):th.bg.type==='pattern'?th.bg.pat.bg:th.bg.color;
  dot.innerHTML='<i></i><span>'+(th.scr?'여백 색':{bg:'배경',chat:'채팅 색',memo:'메모 색',ovl:'오버레이'}[kind])+'</span>';
  $('i',dot).style.background=th.scr?th.bg.color:sw;
  if(th.scr) on(dot,'click',()=>Picker.open({value:th.bg.color,anchor:dot,onInput:v=>{ $('i',dot).style.background=v; setOv('bg.color',v,true); }}));
  else on(dot,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='main'?false:'main'; bgBar(); });
  b.appendChild(dot);
  /* 스크린: 글자 (글자색 · 테두리 켜기 · 테두리색 · 두께) */
  if(th.scr){
    const td=el('button','bgdot'+(S.ui.bgOpen==='scrtx'?' on':''),'<i></i><span>글자</span>');
    $('i',td).style.background=th.text.color; if(th.text.stroke&&th.text.stroke.on) $('i',td).style.boxShadow='inset 0 0 0 3px '+th.text.stroke.c;
    on(td,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='scrtx'?false:'scrtx'; bgBar(); });
    b.appendChild(td);
  }
  /* 글상자 바탕 (사진 전체 오버레이와 따로) */
  const baseFill=(Themes.base(S.doc.theme).box||{}).fill;
  const hasFill=kind==='ovl'&&((th.box.fill&&th.box.fill.on)||(baseFill&&baseFill.on));
  /* 판화 색: 계조 두 색 (어두운 색 · 밝은 색) */
  const isPrint=kind==='ovl'&&/thresh|duo/.test(th.bg.photo.filter);
  if(isPrint){
    const pd=el('button','bgdot'+(S.ui.bgOpen==='print'?' on':''),'<i></i><span>판화 색</span>');
    $('i',pd).style.background='linear-gradient(135deg,'+th.bg.photo.duoA+' 50%,'+th.bg.photo.duoB+' 50%)';
    on(pd,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='print'?false:'print'; bgBar(); });
    b.appendChild(pd);
  }
  if(hasFill){
    const F=th.box.fill||{}, fd=el('button','bgdot'+(S.ui.bgOpen==='box'?' on':''));
    fd.innerHTML='<i></i><span>글상자</span>';
    $('i',fd).style.background=!F.on?'transparent':F.color==='auto'?'linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)':F.color;
    on(fd,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='box'?false:'box'; bgBar(); });
    b.appendChild(fd);
  }
  /* 말풍선 테마: 말풍선 · 지문 바탕 색 (글상자 칩처럼) */
  const isOoc=th.layout==='ooc', hasBub=isOoc||(th.layout==='novel'&&th.dlg.bub);
  if(hasBub){
    const bd=el('button','bgdot'+(S.ui.bgOpen==='bub'?' on':''),'<i></i><span>말풍선</span>');
    const nb=isOoc&&th.nar.box!==false?(th.nar.boxBg||'#ffffff'):null;
    $('i',bd).style.background=nb?'linear-gradient(135deg,'+th.dlg.bubBg+' 50%,'+nb+' 50%)':th.dlg.bubBg;
    bd.title=isOoc?'말풍선 · 지문 바탕 색':'말풍선 색';
    on(bd,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='bub'?false:'bub'; bgBar(); });
    b.appendChild(bd);
  }
  /* 비율: 누르면 장 크기 손잡이 · 비율 단추가 뜬다 (다시 누르거나 다른 곳을 누르면 닫힘) */
  const rp=el('button','bgdot pic ratio'+(S.ui.pageEdit?' on':''),'<i>'+ico('ratio')+'</i><span>'+esc(ratioLabel(th))+'</span>');
  rp.title='발췌 이미지 비율 바꾸기';
  on(rp,'click',()=>{ if(S.ui.pageEdit){ S.ui.pageEdit=false; Preview.overlays(); Preview.under(); bgBar(); } else openPageEdit(); });
  b.appendChild(rp);
  /* 여러 단 테마(2단 펼침 등): 단 나누기 — 누르면 미리보기의 문단 사이를 눌러 어디서 다음 단으로 넘길지 */
  if(+th.text.cols>1&&(th.layout==='prose'||th.layout==='log')){
    const n=(S.doc.colBr||[]).length;
    const cb=el('button','bgdot pic cols'+(S.ui.colEdit?' on':''),'<i>'+ico('cols')+'</i><span>단 나누기 · '+(n?'직접':'자동')+'</span>');
    cb.title='어디서 다음 단으로 넘길지 정하기 — 누르고 미리보기의 문단 사이를 누르세요';
    on(cb,'click',function(){
      S.ui.colEdit=!S.ui.colEdit;
      if(S.ui.colEdit){ S.ui.pageEdit=false; S.ui.addPhoto=false; S.ui.addInl=false; toast('문단 사이 가로줄을 누르면 그 문단부터 다음 단으로 넘어갑니다'); }
      Preview.overlays(); Preview.under(); bgBar();
    });
    b.appendChild(cb);
  }
  /* 사진이 들어가는 테마: 사진 변경 (기본 사진이 있는 테마는 되돌리기도) */
  const slots=Themes.slots(th); let resetPh=null;
  if(slots.length){
    const pb=el('button','bgdot pic photo','<i>'+ico('img')+'</i><span>사진 변경</span>'); pb.title='사진 변경'; pb.setAttribute('aria-label','사진 변경');
    on(pb,'click',()=>changePhoto());
    b.appendChild(pb);
    if(th.scr) [['band','fitBand','가운데 띠'],['w','fitW','가로폭 채우기'],['h','fitH','세로폭 채우기']].forEach(q=>{
      const t=el('button','bgdot ico'+((th.scr.fit||'band')===q[0]?' on':''),'<i>'+ico(q[1])+'</i>'); t.title='사진 — '+q[2]; t.setAttribute('aria-label',q[2]);
      on(t,'click',()=>{ Themes.setOv(S.doc.theme,'scr.fit',q[0]); themeCommit(); bgBar(); }); b.appendChild(t);
    });
    { const df=themeDef(th.id), own=df&&df.asset?!!(S.doc.photoT||{})[th.id]:themePhoto(S.doc,th.id)&&th.sampleImg; if(own){ const rb=el('button','bgdot txt','기본 사진'); rb.title='이 테마의 기본 사진으로 되돌리기'; on(rb,'click',()=>resetPhoto()); resetPh=rb; } }   /* 자리는 ‘기본 설정’ 옆 (아래에서 붙임) */
  }
  /* 사진 창(테마 것 · 더한 것)이 있으면: 그라데이션 얹기 켜고 끄기 */
  const pans=(th.panels||[]).map(p=>({fade:docPhoto(S.doc,S.doc.theme,p.slot).fade||p.fade})).concat((S.doc.panels||[]).map(p=>({fade:p.fade})));
  if(pans.length){
    /* 글자 대신 아이콘 켜고 끄기 — 막대가 두 줄을 넘지 않게 */
    const onF=pans.every(p=>p.fade&&p.fade!=='none');
    /* 두 아이콘은 한 묶음 — 줄이 넘어갈 때 갈라지지 않게 */
    const pair=el('span','bg-pair'); b.appendChild(pair);
    pair.appendChild(tgi('grad','그라데이션',onF,()=>{
      const v=onF?'none':'end';
      change(d=>{ d.photoAdj=d.photoAdj||{}; (th.panels||[]).forEach(p=>{ const k=photoAdjKey(d.theme,p.slot); d.photoAdj[k]=Object.assign({},d.photoAdj[k]||{},{fade:v}); }); (d.panels||[]).forEach(p=>{ p.fade=v; if(v!=='none'&&!p.fadeSize) p.fadeSize=45; }); });
      bgBar();
    },'사진 창 안쪽 가장자리를 바탕으로 번지게'));
    /* 흑백: 테마의 사진 효과(반쪽 사진은 흑백)를 끄고 켠다 */
    const effs=(th.panels||[]).map(p=>docPhoto(S.doc,S.doc.theme,p.slot).filter||p.filter||'none').concat((S.doc.panels||[]).map(p=>p.filter||'none'));
    const onM=effs.every(f=>f&&f!=='none');
    pair.appendChild(tgi('mono','흑백',onM,()=>{
      change(d=>{
        d.photoAdj=d.photoAdj||{};
        (th.panels||[]).forEach(p=>{
          const k=photoAdjKey(d.theme,p.slot), base=p.filter||'none', want=onM?'none':(base!=='none'?base:'mono');
          const a=Object.assign({},d.photoAdj[k]||{}); if(want===base) delete a.filter; else a.filter=want; d.photoAdj[k]=a;
        });
        (d.panels||[]).forEach(p=>{ p.filter=onM?'none':'mono'; });
      });
      bgBar();
    },'사진 창 흑백 켜고 끄기'));
  }
  /* 테두리: PC통신은 바깥 창, 테두리 테마는 선 */
  const T=th.term||{};
  if(T.on||T.frame||T.win) b.appendChild(tgl('테두리',!!T.win,()=>{ setOv('term.win',!T.win); bgBar(); },'옛 창틀 켜고 끄기'));
  else if(S.doc.theme==='frame'||th.frame.on) b.appendChild(tgl('테두리',!!th.frame.on,()=>{ setOv('frame.on',!th.frame.on); bgBar(); },'테두리 선 켜고 끄기'));
  /* 되돌리기 둘은 끝에 나란히: 기본 사진 · 기본 설정 */
  if(resetPh) b.appendChild(resetPh);
  /* 이 테마에서 바꾼 게 있으면: 기본 설정 (사진은 그대로) */
  if(themeTouched(S.doc,S.doc.theme)){
    const rs=el('button','bgdot pic reset','<i>'+ico('reset')+'</i><span>기본 설정</span>');
    rs.title='이 테마를 처음대로 (넣은 사진은 그대로)'; on(rs,'click',()=>resetTheme()); b.appendChild(rs);
  }
  /* 아이콘만 있는 켜고 끄기 (켜지면 파란 바탕) */
  function tgi(icon,label,v,fn,title){ const t=el('button','bgdot ico'+(v?' on':''),'<i>'+ico(icon)+'</i>'); t.title=(title||label)+' — '+(v?'켜짐':'꺼짐'); t.setAttribute('aria-label',label); t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!v); on(t,'click',fn); return t; }
  function tgl(label,v,fn,title){ const t=el('button','bgdot tg'+(v?' on':''),'<span class="sw"></span><span>'+label+'</span>'); t.title=title||label; t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!v); on(t,'click',fn); return t; }
  if((S.ui.bgOpen==='print'&&!isPrint)||(S.ui.bgOpen==='box'&&!hasFill)||(S.ui.bgOpen==='bub'&&!hasBub)||(S.ui.bgOpen==='scrtx'&&!th.scr)||(S.ui.bgOpen==='main'&&th.scr)) S.ui.bgOpen=false;   /* 테마를 바꿔 그 칩이 없어졌으면 닫는다 */
  if(!S.ui.bgOpen) return;
  const pill=el('div','bgpill');
  if(S.ui.bgOpen==='bub'&&hasBub){
    const lc0=s=>String(s||'').toLowerCase();
    const sw=function(dst,list,cur,fn){ list.forEach(function(q){ const c=el('button','bgc'+(lc0(cur)===lc0(q[0])?' on':'')+(q[2]?' '+q[2]:'')); c.title=q[1]; c.setAttribute('aria-label',q[1]); c.style.background=q[0]||'linear-gradient(135deg,'+th.dlg.bubBg+' 50%,#ffffff 50%)'; on(c,'click',()=>{ fn(q[0]); bgBar(); }); dst.appendChild(c); }); };
    const pk=function(row,label,cur,fn){ const w=el('button','pchip','<i></i><span>'+label+'</span>'); $('i',w).style.background=cur||'transparent'; on(w,'click',()=>Picker.open({value:cur||'#ffffff',alpha:true,anchor:w,onInput:v=>{ $('i',w).style.background=v; fn(v); }})); row.appendChild(w); return w; };
    const BUB=[['#f2f3f5','연회색'],['#ffffff','흰색'],['#fff4c2','연노랑'],['#e3efff','연파랑'],['#ffe4ec','연분홍'],['#e4f5e8','연초록'],['#ece6ff','연보라'],['#2c2c31','먹색']];
    pill.appendChild(el('span','lbl','말풍선'));
    sw(pill,BUB,th.dlg.bubBg,v=>setOv('dlg.bubBg',v));
    const r1=el('div','bg-row'); pk(r1,'직접 고르기',th.dlg.bubBg,v=>setOv('dlg.bubBg',v,true)); pill.appendChild(r1);
    if(isOoc){
      const on_=th.nar.box!==false, r2=el('div','bg-row');
      r2.appendChild(el('span','lbl','지문 바탕'));
      r2.appendChild(tgl('켜기',on_,()=>{ setOv('nar.box',!on_); bgBar(); }));
      pill.appendChild(r2);
      if(on_){
        const r3=el('div','bg-row');
        sw(r3,[['','말풍선 색 따라 자동']].concat(BUB.slice(0,7)),th.nar.boxBg||'',v=>setOv('nar.boxBg',v||undefined));
        pk(r3,'직접',th.nar.boxBg,v=>setOv('nar.boxBg',v,true));
        pill.appendChild(r3);
      }
    }
    b.appendChild(pill); return;
  }
  if(S.ui.bgOpen==='scrtx'){
    const K=th.text.stroke||{}, row=el('div','bg-row');
    const pk=function(label,cur,fn){ const w=el('button','pchip','<i></i><span>'+label+'</span>'); $('i',w).style.background=cur; on(w,'click',()=>Picker.open({value:cur,anchor:w,onInput:v=>{ $('i',w).style.background=v; fn(v); }})); row.appendChild(w); };
    pk('글자색',th.text.color,v=>setOv('text.color',v,true));
    row.appendChild(tgl('테두리',!!K.on,()=>{ setOv('text.stroke.on',!K.on); bgBar(); }));
    if(K.on) pk('테두리색',K.c||'#000000',v=>setOv('text.stroke.c',v,true));
    pill.appendChild(row);
    if(K.on){
      pill.appendChild(el('span','lbl','두께'));
      pill.appendChild(UI.slider({min:1,max:8,step:.5,value:+K.w||3,onInput:v=>setOv('text.stroke.w',v,true),onChange:v=>setOv('text.stroke.w',v)}));
    }
    b.appendChild(pill); return;
  }
  if(S.ui.bgOpen==='print'&&isPrint){
    const A=th.bg.photo.duoA, B=th.bg.photo.duoB, lc0=s=>String(s||'').toLowerCase();
    const inv=!!th.bg.photo.inv, DK=inv?B:A, LT=inv?A:B;   /* 반전이면 duoA(어두운 곳 칠) 가 밝은 색 */
    PRINT_PRESETS.forEach(function(q){
      const c=el('button','bgc'+(lc0(DK)===q[0]&&lc0(LT)===q[1]?' on':'')); c.title=q[2]; c.setAttribute('aria-label',q[2]);
      c.style.background='linear-gradient(135deg,'+q[0]+' 50%,'+q[1]+' 50%)';
      on(c,'click',()=>applyPrint(q[0],q[1])); pill.appendChild(c);
    });
    mySkinDots('print',function(bg,title,fn,onx,cls){ const c=el('button','bgc'+(onx?' on':'')+(cls?' '+cls:'')); c.title=title; c.setAttribute('aria-label',title); if(bg) c.style.background=bg; on(c,'click',fn); pill.appendChild(c); return c; });
    const row=el('div','bg-row print-row');
    row.style.setProperty('--cutA',A); row.style.setProperty('--cutB',B);
    const pick=function(label,cur,fn){
      const w=el('button','pchip','<i></i><span>'+label+'</span>'); $('i',w).style.background=cur;
      on(w,'click',()=>Picker.open({value:cur,anchor:w,onInput:v=>{ $('i',w).style.background=v; fn(v); }}));
      row.appendChild(w);
    };
    pick('어두운 색',DK,v=>{ row.style.setProperty(inv?'--cutB':'--cutA',v); applyPrint(v,null,true); });
    pick('밝은 색',LT,v=>{ row.style.setProperty(inv?'--cutA':'--cutB',v); applyPrint(null,v,true); });
    /* 반전: 사진 전체에서 어두운 곳 · 밝은 곳에 칠하는 두 색을 서로 바꾼다(bg.photo.inv). 칩 · 조합은 늘 ‘어두운 색 · 밝은 색’ 그대로 보이고, 칠하는 자리만 뒤바뀜 */
    const it=el('button','pchip ptg'+(inv?' on':''),'<span class="sw"></span><span>반전</span>');
    it.title='반전 — 사진의 어두운 곳엔 밝은 색, 밝은 곳엔 어두운 색 ('+(inv?'켜짐':'꺼짐')+')'; it.setAttribute('role','switch'); it.setAttribute('aria-checked',inv);
    on(it,'click',()=>{ const id=S.doc.theme; Themes.setOv(id,'bg.photo.duoA',B); Themes.setOv(id,'bg.photo.duoB',A); Themes.setOv(id,'bg.photo.inv',!inv); themeCommit(); bgBar(); });
    row.appendChild(it);
    /* 계조: 사진의 어느 밝기에서 두 색으로 나눌지. 막대가 곧 그 결과 — 손잡이 왼쪽(더 어두운 곳)은 어두운 색, 오른쪽은 밝은 색.
       오른쪽으로 끌수록 어두운 면이 넓어진다. (사진 효과를 ‘두 색 끊기’로 둔 판화에서만) */
    const eff=docPhoto(S.doc,th.id,'bg').filter||th.bg.photo.filter;
    if(eff==='thresh'){
      const cut=el('span','pcut'); cut.appendChild(el('span','lbl','계조'));
      const cv=th.bg.photo.th==null?50:+th.bg.photo.th;
      const sl=UI.slider({min:5,max:95,step:1,value:cv,noSteps:true,onInput:v=>applyPrint(null,null,true,v),onChange:v=>applyPrint(null,null,false,v)});
      sl.title='이 밝기보다 어두운 곳은 어두운 색, 밝은 곳은 밝은 색 — 오른쪽으로 끌수록 어두운 면이 넓어져요';
      $('.num',sl).setAttribute('aria-label','계조 — 두 색으로 나누는 밝기');
      cut.appendChild(sl); row.appendChild(cut);
    }
    pill.appendChild(row);
    b.appendChild(pill); return;
  }
  if(S.ui.bgOpen==='box'&&hasFill){
    const F=th.box.fill||{}, lc0=s=>String(s||'').toLowerCase();
    let dst=pill;
    const ch=function(bg,title,fn,onx,cls){ const c=el('button','bgc'+(onx?' on':'')+(cls?' '+cls:'')); c.title=title; c.setAttribute('aria-label',title); if(bg) c.style.background=bg; on(c,'click',fn); dst.appendChild(c); return c; };
    /* 색 묶음: 처음엔 접혀 있고 머리를 누르면 편다(기억함). 접혀 있을 때도 지금 고른 색이 그 묶음에 있으면 머리에 작게 보인다 */
    S.ui.boxOpen=S.ui.boxOpen||{};
    const grp=function(key,name,build,curBg){
      const shut=!S.ui.boxOpen[key], g=el('div','bgc-grp'), hd=el('button','bgc-hd'+(shut?' shut':''));
      hd.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'; hd.appendChild(document.createTextNode(name));
      if(shut&&curBg){ const d=el('i','bgc-cur'); d.style.background=curBg; hd.appendChild(d); }
      hd.setAttribute('aria-expanded',shut?'false':'true');
      on(hd,'click',()=>{ S.ui.boxOpen[key]=!S.ui.boxOpen[key]; bgBar(); });
      g.appendChild(hd); pill.appendChild(g);
      if(!shut){ dst=g; build(); dst=pill; }
    };
    const pal=photoPal(S.doc,th,S.page);   /* 나눈 장이면 지금 장의 사진 색 */
    /* 사진에서 뽑은 색 5: 가장 어두운 · 가장 밝은(튀는 화소 뺀 양 끝) · 명도 25% · 50% · 75% — 앞의 동그라미는 ‘밝은 사진엔 가장 어두운 색, 어두운 사진엔 가장 밝은 색’ */
    if(pal) grp('pal','사진 색',()=>{
      ch('linear-gradient(135deg,'+pal[0]+' 50%,'+pal[1]+' 50%)','사진 밝기 따라 — 밝은 사진엔 가장 어두운 색, 어두운 사진엔 가장 밝은 색',()=>applyBoxFill('pal'),F.on&&F.color==='pal','auto pal');
      pal.forEach((c,i)=>ch(c,(i===0?'사진에서 가장 어두운 색':i===1?'사진에서 가장 밝은 색':'사진 명도 '+[25,50,75][i-2]+'% 자리 색')+' — 사진을 바꾸면 새 사진의 같은 자리 색으로',()=>applyBoxFill('pal:'+i),F.on&&(F.color==='pal:'+i||lc0(F.color)===c),'pal'));
    },F.on&&F.color==='pal'?'linear-gradient(135deg,'+pal[0]+' 50%,'+pal[1]+' 50%)':F.on&&/^pal:\d$/.test(F.color||'')?pal[+F.color.slice(4)]||'':F.on&&pal.indexOf(lc0(F.color))>=0?lc0(F.color):'');
    grp('base','기본',()=>{
      ch('','글상자 바탕 끄기',()=>applyBoxFill(null),!F.on,'off');
      ch('linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)','사진 따라 자동',()=>applyBoxFill('auto'),F.on&&F.color==='auto','auto');
      (gray?OVL_GRAYS:OVL_PRESETS).forEach(p=>ch(p[0],p[1],()=>applyBoxFill(p[0]),F.on&&lc0(F.color)===p[0]));
      if(!gray){ const c=ch('','직접 고르기',()=>Picker.open({value:F.color&&F.color!=='auto'?F.color:'#ffffff',anchor:c,onInput:applyBoxFill}),false,'free'); }
    },!F.on?'linear-gradient(135deg,transparent 44%,#e5484d 44% 56%,transparent 56%),#eee':F.color==='auto'?'linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)':F.color!=='pal'&&!/^pal:/.test(F.color||'')&&!(pal&&pal.indexOf(lc0(F.color))>=0)?F.color:'');
    if(F.on){
      pill.appendChild(el('span','lbl','진하기'));
      pill.appendChild(UI.slider({min:0,max:1,step:.01,value:F.op==null?.88:F.op,noSteps:true,onInput:v=>setOv('box.fill.op',v,true),onChange:v=>setOv('box.fill.op',v)}));
      /* 여백 기준: 글 둘레 / 캔버스 전체 */
      const md=F.mode==='canvas'?'canvas':'text', row=el('div','bg-row');
      row.appendChild(el('span','lbl','여백 기준'));
      row.appendChild(UI.seg([['text','글 둘레'],['canvas','캔버스 전체']],md,v=>{ setOv('box.fill.mode',v); bgBar(); }));
      pill.appendChild(row);
      const padV=((th.box.pad||{}).t)||0, setPad=(v,live)=>setOv('box.pad',{t:v,r:v,b:v,l:v},live);
      if(md==='canvas'){
        pill.appendChild(el('span','lbl','가장자리'));
        pill.appendChild(UI.slider({min:0,max:260,step:2,value:F.inset==null?56:F.inset,unit:'px',noSteps:true,onInput:v=>setOv('box.fill.inset',v,true),onChange:v=>setOv('box.fill.inset',v)}));
        pill.appendChild(el('span','lbl','안쪽'));
      }else pill.appendChild(el('span','lbl','글 둘레'));
      pill.appendChild(UI.slider({min:0,max:180,step:2,value:padV,unit:'px',noSteps:true,onInput:v=>setPad(v,true),onChange:v=>setPad(v,false)}));
    }
    b.appendChild(pill); return;
  }
  function chip(bg,title,fn,onx,cls){ const c=el('button','bgc'+(onx?' on':'')+(cls?' '+cls:'')); c.title=title; c.setAttribute('aria-label',title); if(bg) c.style.background=bg; on(c,'click',fn); pill.appendChild(c); return c; }
  function free(cur,fn){ const c=chip('','직접 고르기',()=>Picker.open({value:cur||'#888888',anchor:c,onInput:fn}),false,'free'); }
  const lc=s=>String(s||'').toLowerCase();
  if(kind==='bg'){
    BG_PRESETS.forEach(p=>chip(p[0],p[1],()=>applyBg(p[0]),th.bg.type==='solid'&&lc(th.bg.color)===p[0]));
    free(th.bg.color,applyBg);
    /* 그라데이션: 지금 바탕색에서 밝게 → 어둡게. 켜면 색 막대(눌러 색 바꾸기 · 빈 곳을 눌러 중간색 더하기) · 각도 */
    const gOn=th.bg.type==='grad';
    chip(gradCss(gOn?th.bg.grad:bgGradOf(th.bg.color)),gOn?'그라데이션 (켜짐)':'그라데이션',()=>{ if(!gOn){ Themes.setOv(S.doc.theme,'bg.grad',bgGradOf(th.bg.color)); Themes.setOv(S.doc.theme,'bg.type','grad'); themeCommit(); } bgBar(); },gOn,'gradc');
    if(gOn){
      const row=el('div','bg-row grad-row');
      row.appendChild(UI.gradient(th.bg.grad,(x,live)=>setOv('bg.grad',x,live)));
      if((th.bg.grad.kind||'linear')==='linear'){
        row.appendChild(el('span','lbl','각도'));
        row.appendChild(UI.slider({min:0,max:360,step:5,value:th.bg.grad.angle==null?180:+th.bg.grad.angle,unit:'°',noSteps:true,onInput:v=>setOv('bg.grad.angle',v,true),onChange:v=>setOv('bg.grad.angle',v)}));
      }
      pill.appendChild(row);
    }
  }else if(kind==='chat'){
    Object.keys(CHAT_SKINS).forEach(function(k){ const s=CHAT_SKINS[k]; chip('linear-gradient(135deg,'+s.bg+' 50%,'+s.meBg+' 50%)',s.n,()=>applyChatSkin(k),lc(th.chat.meBg)===lc(s.meBg)&&lc(th.chat.bg)===lc(s.bg)); });
    free(th.chat.meBg,applyChatColor);
    mySkinDots('chat',chip);
  }else if(kind==='memo'){
    Object.keys(MEMO_SKINS).forEach(function(k){ const s=MEMO_SKINS[k]; chip('linear-gradient(135deg,'+s.bg+' 50%,'+s.acc+' 50%)',s.n,()=>applyMemoSkin(k),lc(th.memo.acc)===lc(s.acc)&&lc(th.memo.bg)===lc(s.bg)); });
    free(th.memo.acc,applyMemoColor);
    mySkinDots('memo',chip);
  }else{
    chip('','오버레이 끄기',()=>applyOvl(null),!th.ovl.on,'off');
    if(th.box.auto==='region'?th.ovl.mode==='box':!gray) chip('linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)','사진 따라 자동',()=>applyOvl('auto'),th.ovl.on&&th.ovl.color==='auto','auto');
    (gray?OVL_GRAYS:OVL_PRESETS).forEach(p=>chip(p[0],p[1],()=>applyOvl(p[0]),th.ovl.on&&lc(th.ovl.color)===p[0]));
    if(!gray) free(th.ovl.color,applyOvl);
    if(th.ovl.on){
      /* 칠: 단색 / 그라데이션(투명 → 색) */
      const fade=th.ovl.fill==='fade', row=el('div','bg-row');
      row.appendChild(el('span','lbl','칠'));
      row.appendChild(UI.seg([['solid','단색'],['fade','그라데이션']],fade?'fade':'solid',v=>{
        Themes.setOv(S.doc.theme,'ovl.fill',v);
        if(v==='fade'&&!(th.ovl.op>=.5)) Themes.setOv(S.doc.theme,'ovl.op',.85);   /* 그라데이션은 끝이 진해야 보인다 */
        themeCommit(); bgBar();
      }));
      pill.appendChild(row);
      if(fade){
        const r2=el('div','bg-row');
        r2.appendChild(el('span','lbl','짙어지는 쪽'));
        r2.appendChild(UI.seg([['down','↓ 아래'],['up','↑ 위'],['right','→ 오른쪽'],['left','← 왼쪽']],th.ovl.gdir||'down',v=>{ setOv('ovl.gdir',v); bgBar(); }));
        pill.appendChild(r2);
        pill.appendChild(el('span','lbl','시작'));
        pill.appendChild(UI.slider({min:0,max:90,step:1,value:th.ovl.gfrom==null?25:th.ovl.gfrom,unit:'%',noSteps:true,onInput:v=>setOv('ovl.gfrom',v,true),onChange:v=>setOv('ovl.gfrom',v)}));
      }
      if(hasFill&&th.ovl.mode==='full'){
        const r3=el('div','bg-row');
        r3.appendChild(el('span','lbl','글상자도 덮기'));
        r3.appendChild(UI.toggle(ovlOverBox(th),v=>{ setOv('ovl.overBox',v); bgBar(); }));
        r3.appendChild(el('span','hint','켜면 글상자 바탕도 같은 만큼 물들어 판화 두 색이 그대로 (글자는 그 위)'));
        pill.appendChild(r3);
      }
      pill.appendChild(el('span','lbl',fade?'끝 진하기':'진하기'));
      pill.appendChild(UI.slider({min:0,max:1,step:.01,value:th.ovl.op,noSteps:true,onInput:v=>setOv('ovl.op',v,true),onChange:v=>setOv('ovl.op',v)}));
    }
  }
  b.appendChild(pill);
}
/* ── 내가 저장한 색 조합: 채팅 · 메모 · 판화 — 하나씩 따로(Skins, skin:id) 남아 기기끼리 · 깃헙 백업으로 같이 간다. 지금 색을 이름 붙여 저장하고,
   누르면 입히고, 꾹(또는 오른쪽 단추) 누르거나 꾸미기의 ✕ 로 지운다 ── */
const SKIN_KEYS={chat:['bg','barBg','barC','meBg','meC','youBg','youC','nameC','name2','timeC','dateBg','dateC','inputBg','sysC'],memo:['bg','barBg','title','body','sub','acc','tagBg','tagC']};
function mySkins(kind){ return Skins.list(kind); }
function skinNow(kind){
  const th=TH();
  if(kind==='print') return th.bg.photo.inv?{a:th.bg.photo.duoB,b:th.bg.photo.duoA}:{a:th.bg.photo.duoA,b:th.bg.photo.duoB};
  const C=th[kind]||{}, o={}; SKIN_KEYS[kind].forEach(k=>{ o[k]=C[k]==null?'':C[k]; });
  if(th.bg&&th.bg.type==='solid'&&th.bg.color) o.bg=th.bg.color;          /* 실제로 깔린 바탕 */
  return o;
}
function skinSwatch(kind,s){ return 'linear-gradient(135deg,'+(kind==='print'?s.a:s.bg)+' 50%,'+(kind==='print'?s.b:kind==='chat'?s.meBg:s.acc)+' 50%)'; }
function skinSame(kind,s){ const n=skinNow(kind), lc=x=>String(x||'').toLowerCase(); return kind==='print'?lc(n.a)===lc(s.a)&&lc(n.b)===lc(s.b):SKIN_KEYS[kind].every(k=>lc(n[k])===lc(s[k])); }
function skinsChanged(){ bgBar(); if(S.ui.tab==='style') paneStyle(); }
async function saveSkin(kind){
  const n=await Modal.prompt('색 조합 이름','내 색 '+(mySkins(kind).length+1)); if(n==null) return;
  Skins.add(kind,Object.assign({n:n||'내 색'},skinNow(kind)));
  toast('지금 색 조합을 ‘'+(n||'내 색')+'’ 로 저장했습니다'); skinsChanged();
}
async function delSkin(kind,s){
  if(!(await Modal.confirm('이 색 조합을 지울까요?',s.n,'지우기'))) return;
  Skins.remove(s.id); skinsChanged();
}
function applyMySkin(kind,s){
  if(kind==='print'){ applyPrint(s.a,s.b); return; }
  const id=S.doc.theme;
  SKIN_KEYS[kind].forEach(k=>{ if(s[k]!==undefined) Themes.setOv(id,kind+'.'+k,s[k]===''&&k==='name2'?undefined:s[k]); });
  Themes.setOv(id,'bg.type','solid'); Themes.setOv(id,'bg.color',s.bg);
  if(kind==='memo'){ Themes.setOv(id,'text.color',s.body); Themes.setOv(id,'dlg.color',s.body); Themes.setOv(id,'nar.color',s.body); }
  themeCommit();
}
/* 꾹(0.6초) · 오른쪽 단추 → fn. 꾹 누른 뒤 따라오는 누르기는 흘린다 */
function holdTo(node,fn){
  let t=0, fired=false;
  on(node,'pointerdown',()=>{ fired=false; clearTimeout(t); t=setTimeout(()=>{ fired=true; fn(); },600); });
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>on(node,ev,()=>clearTimeout(t)));
  on(node,'contextmenu',e=>{ e.preventDefault(); clearTimeout(t); if(!fired){ fired=true; fn(); } });
  on(node,'click',e=>{ if(fired){ fired=false; e.stopImmediatePropagation(); e.preventDefault(); } },true);
}
/* 바탕 막대 알약의 동그라미: 내 색 조합 + 「지금 색 저장」 */
function mySkinDots(kind,chip){
  mySkins(kind).forEach(s=>{ const c=chip(skinSwatch(kind,s),s.n+' — 꾹 누르면 지우기',()=>applyMySkin(kind,s),skinSame(kind,s),'mine'); c.setAttribute('data-skin',s.id); holdTo(c,()=>delSkin(kind,s)); });
  const sv=chip('','지금 색 조합 저장',()=>saveSkin(kind),false,'save'); sv.setAttribute('data-skin-save',kind);
}
/* 꾸미기 칸의 이름 붙은 칩: 내 색 조합(✕ 로 지우기) + 「지금 색 저장」 */
function mySkinChips(kind,row){
  mySkins(kind).forEach(s=>{
    const c=el('button','chip mine','<i></i>'+esc(s.n)+'<b class="del" aria-label="지우기">'+gico('x','✕')+'</b>'); $('i',c).style.background=skinSwatch(kind,s); c.setAttribute('data-skin',s.id);
    on(c,'click',e=>{ if(e.target.closest('.del')){ e.stopPropagation(); delSkin(kind,s); return; } applyMySkin(kind,s); }); row.appendChild(c);
  });
  const sv=el('button','chip save','＋ 지금 색 저장'); sv.setAttribute('data-skin-save',kind); on(sv,'click',()=>saveSkin(kind)); row.appendChild(sv);
}
const PRINT_PRESETS=[['#2a2a2a','#b8b8b8','먹 · 회색'],['#111111','#f2f2f2','검정 · 흰색'],['#1c2340','#efe6d2','남색 · 크림'],['#3a2a1e','#e8d9bf','세피아'],
  ['#1f3329','#d9e6d3','숲'],['#3b1722','#f2d5dc','와인 · 분홍'],['#14315c','#cfe2f7','파랑 · 하늘']];
/* 판화 두 색 · 계조(나누는 밝기) 바꾸기 — 끄는 중(live)이면 저장만 미룬다 */
function applyPrint(a,b,live,cut){
  /* 색 · 계조를 끄는 동안은 사진을 매번 다시 깎지 않게 잠깐 모았다가 */
  const q=applyPrint._p=applyPrint._p||{}; if(a) q.a=a; if(b) q.b=b; if(cut!=null) q.cut=cut;
  clearTimeout(applyPrint._t);
  if(live){ applyPrint._t=setTimeout(()=>applyPrint(null,null,false),220); return; }
  applyPrint._p=null;
  const id=S.doc.theme, iv=!!TH().bg.photo.inv;   /* a = 어두운 색, b = 밝은 색 — 반전이면 칠하는 자리를 바꿔 넣음 */
  if(q.a) Themes.setOv(id,iv?'bg.photo.duoB':'bg.photo.duoA',q.a);
  if(q.b) Themes.setOv(id,iv?'bg.photo.duoA':'bg.photo.duoB',q.b);
  if(q.cut!=null) Themes.setOv(id,'bg.photo.th',q.cut);
  themeCommit();
}
function themeCommit(){ Hist.commit(); scheduleRender(); favBar(); refreshOvNote(); if(S.ui.tab==='style') paneStyle(); if(S.ui.editTheme) refreshInspector(); }
function applyBg(c){
  const id=S.doc.theme, th=TH(), dark=lum(c)<.4, set=(p,v)=>Themes.setOv(id,p,v);
  set('bg.type','solid'); set('bg.color',c);
  set('text.color',dark?'#ececef':'#2b2b30');
  set('dlg.color',dark?'#ffffff':'#1d1d22');
  set('nar.color',dark?mix(c,'#ffffff',.7):mix(c,'#000000',.6));
  if(th.dlg.bub){ set('dlg.bubBg',dark?mix(c,'#ffffff',.09):(lum(c)>.95?'#f2f3f5':'#ffffff')); set('dlg.bubBc',dark?mix(c,'#ffffff',.14):mix(c,'#000000',.08)); }
  if(th.sp.nameColor!=='char'&&contrast(th.sp.nameColor,c)<3) set('sp.nameColor','char');
  if(th.term&&(th.term.on||th.term.frame)){ set('term.frameC',dark?'#e6e6f2':'#3a3a48'); }
  if(th.frame.on) set('frame.color',dark?mix(c,'#ffffff',.3):mix(c,'#000000',.25));
  themeCommit();
}
function applyChatSkin(k){ const s=CHAT_SKINS[k], id=S.doc.theme; Object.keys(s).forEach(kk=>{ if(kk!=='n') Themes.setOv(id,'chat.'+kk,s[kk]); }); Themes.setOv(id,'chat.name2',undefined); Themes.setOv(id,'chat.sysC',undefined); Themes.setOv(id,'bg.type','solid'); Themes.setOv(id,'bg.color',s.bg); themeCommit(); }
function applyChatColor(v){
  const id=S.doc.theme, set=(p,x)=>Themes.setOv(id,'chat.'+p,x);
  set('name2',undefined); set('sysC',undefined); set('meBg',v); set('meC',inkOn(v)); set('bg',mix(v,'#ffffff',.8)); set('barBg',mix(v,'#ffffff',.88)); set('barC',mix(v,'#000000',.7));
  set('youBg','#ffffff'); set('youC','#1b1b1f'); set('nameC',mix(v,'#000000',.6)); set('timeC',mix(v,'#000000',.35)); set('dateBg',mix(v,'#ffffff',.45)); set('dateC','#ffffff');
  Themes.setOv(id,'bg.type','solid'); Themes.setOv(id,'bg.color',mix(v,'#ffffff',.8));
  themeCommit();
}
function applyMemoSkin(k){ const s=MEMO_SKINS[k], id=S.doc.theme; Object.keys(s).forEach(kk=>{ if(kk!=='n') Themes.setOv(id,'memo.'+kk,s[kk]); }); Themes.setOv(id,'bg.color',s.bg); Themes.setOv(id,'text.color',s.body); Themes.setOv(id,'dlg.color',s.body); Themes.setOv(id,'nar.color',s.body); themeCommit(); }
function applyMemoColor(v){ const id=S.doc.theme; Themes.setOv(id,'memo.acc',v); Themes.setOv(id,'memo.tagBg',mix(v,'#ffffff',.84)); Themes.setOv(id,'memo.tagC',mix(v,'#000000',.45)); themeCommit(); }
function applyOvl(c){
  const id=S.doc.theme, th=TH();
  if(!c){ Themes.setOv(id,'ovl.on',false); themeCommit(); return; }
  Themes.setOv(id,'ovl.on',true); Themes.setOv(id,'ovl.color',c); Themes.setOv(id,'ovl.fill',th.ovl.fill==='fade'?'fade':'solid');   /* 그라데이션이면 색만 바꾼다 */
  if(!(th.ovl.op>.05)) Themes.setOv(id,'ovl.op',.35);
  /* 글상자 바탕이 진하게 깔려 있으면 글자는 그 바탕을 따른다 (오버레이로 바꾸지 않음) */
  const onBox=th.box.fill&&th.box.fill.on&&(th.box.fill.op==null||th.box.fill.op>=.5);
  if(c!=='auto'&&th.box.auto!=='region'&&!onBox){
    const dark=lum(c)<.4, set=(p,v)=>Themes.setOv(id,p,v);
    set('text.color',dark?'#e9f0f2':'#1b252a');
    set('dlg.color',dark?'#ffffff':'#0f171b');
    set('nar.color',dark?mix(c,'#ffffff',.85):mix(c,'#000000',.72));
  }
  themeCommit();
}
/* 글상자 바탕 색: 끄기 · 자동(사진 따라) · 색 — 글자색도 그 위에서 읽히게 */
/* 한 색으로 만드는 그라데이션: 조금 밝게 → 조금 어둡게 */
function bgGradOf(c){ c=c||'#888888'; return {kind:'linear',angle:180,stops:[{c:mix(c,'#ffffff',.28),p:0},{c:mix(c,'#000000',.3),p:100}]}; }
function applyBoxFill(c){
  const id=S.doc.theme, th=TH(), set=(p,v)=>Themes.setOv(id,p,v);
  if(!c){ set('box.fill.on',false); themeCommit(); return; }
  set('box.fill.on',true); set('box.fill.color',c);
  if(!(th.box.fill&&th.box.fill.op>.05)) set('box.fill.op',.85);
  const palTx=Themes.palText(th);   /* 사진 배경 3: 글자 색은 언제나 사진 색에서(글상자와 명도 반대) */
  const isPal=c==='pal'||/^pal:\d$/.test(c);
  if(c==='auto'||isPal||palTx){ set('text.color',undefined); set('dlg.color',undefined); set('nar.color',undefined); }   /* 글자 색도 사진 따라 */
  if(c!=='auto'&&!isPal&&!palTx&&th.box.auto!=='region'){
    const dark=lum(c)<.4;
    set('text.color',dark?'#e9f0f2':'#1b252a'); set('dlg.color',dark?'#ffffff':'#0f171b'); set('nar.color',dark?mix(c,'#ffffff',.85):mix(c,'#000000',.72));
  }
  themeCommit();
}
async function applyTheme(id){
  if(S.doc.theme===id) return;
  change(d=>{ d.theme=id; d.themeSet=true; });
  S.page=0; S.ui.sel=null; S.ui.panel=null; S.ui.rgn=false; Preview.rgnDrag=null;
  refreshPanes(['theme','style','content']); refreshInspector();
  const th=TH();
  bgBar();
}

/* ---------- 꾸미기 (테마 안에서 바꾸는 값 — 테마마다 기억) ---------- */
/* '@qmode' = 대사 따옴표: 그대로 / 넣기 / 빼기 (넣기면 모양을 고른다) */
function ovGet(p){
  if(p==='@imode') return TH().text.indentMode||'auto';
  if(p==='@bgrp'){ const t=TH(); return (t.sp.group===false||(t.layout==='novel'&&!t.sp.group))?'each':'cont'; }
  if(p==='@aw') return artWeight(TH().art);
  if(p==='@qmode'){ const q=TH().dlg.quote; return q==='auto'?'auto':q==='keep'?'keep':q==='none'?'none':'add'; }
  return getPath(TH(),p);
}
function ovSet(p,v,live){
  /* '@bgrp' = 말풍선 꼴의 이어지는 같은 사람 말풍선: 프로필 한 번(이어서) / 말풍선마다 */
  if(p==='@bgrp'){ setOv('sp.group',v!=='each'); stySums(); return; }
  /* '@aw' = 아스키아트 굵기(예전 「굵게」 는 이것으로 넘어간다) */
  if(p==='@aw'){ const id=S.doc.theme; Themes.setOv(id,'art.bold',false); setOv('art.weight',+v,live); if(!live) stySums(); return; }
  /* '@imode' = 들여쓰기: 자동(따옴표가 붙는 테마는 넣기) / 넣기 / 빼기 — 넣기를 고르면 폭이 0 이면 1em 으로 */
  if(p==='@imode'){
    const id=S.doc.theme;
    Themes.setOv(id,'text.indentMode',v);
    if(v==='on'&&!(+TH().text.indent>0)) Themes.setOv(id,'text.indent',1);
    Hist.commit(); scheduleRender(); refreshOvNote(); stySums(); return;
  }
  if(p==='@qmode'){
    const id=S.doc.theme, q=TH().dlg.quote;
    if(v==='add'){ Themes.setOv(id,'dlg.quote',/^(curly|straight|corner|dcorner)$/.test(q)?q:'curly'); Themes.setOv(id,'dlg.addq',true); }
    else Themes.setOv(id,'dlg.quote',v);
    Hist.commit(); scheduleRender(); refreshOvNote(); stySums(); return;
  }
  if((p==='chat.meBg'||p==='chat.youBg')&&v){
    const k=p==='chat.meBg'?'chat.meC':'chat.youC';
    try{ if(contrast(getPath(TH(),k),v)<2) Themes.setOv(S.doc.theme,k,inkOn(v)); }catch(e){}
  }
  setOv(p,v,live); if(!live){ favBar(); stySums(); }
}
const QUOTE_FIELDS=[
  {p:'@qmode',l:'대사 따옴표',t:'seg',opts:[['auto','자동'],['keep','그대로'],['add','넣기'],['none','빼기']],stack:true,
    hint:'자동: 이름이나 프사가 보이면 빼고, 둘 다 안 보이면 넣습니다'},
  {p:'dlg.quote',l:'따옴표 모양',t:'seg',opts:[['curly','“ ”'],['straight','" "'],['corner','「 」'],['dcorner','『 』']],if:g=>g('@qmode')==='add'}
];
function refreshOvNote(){
  $$('#paneStyle .ov-note').forEach(n=>{ n.hidden=!themeTouched(S.doc,S.doc.theme); });
}
function ovNote(){
  const n=el('div','ov-note','<span>이 테마에서 바꾼 값이 기억되어 있습니다</span><span class="sp"></span>');
  const b=el('button',null,'기본 설정으로'); on(b,'click',()=>resetTheme());
  n.appendChild(b); n.hidden=!themeTouched(S.doc,S.doc.theme);
  return n;
}
const DIST_PRESETS=[
  ['color','색으로',{dlg:{italic:false,bold:false,bub:false},nar:{italic:false,op:1}}],
  ['italic','지문 기울임',{nar:{italic:true,op:.9},dlg:{bub:false}}],
  ['bubble','말풍선',{dlg:{bub:true}}],
  ['bold','대사 굵게',{dlg:{bold:true,bub:false},nar:{italic:false}}],
  ['none','구분 없음',{dlg:{color:'',bold:false,italic:false,bub:false},nar:{color:'',italic:false,op:1}}]
];
/* 꾸미기: 주제별 칸 — 한 번에 하나만 펼치고, 접힌 칸에는 지금 값을 한 줄로 보여 준다.
   자주 안 쓰는 값은 칸 안의 ‘세부 조정’ 아래에 */
const ART_X=[[0,'왼쪽','xl'],[50,'가운데','xc'],[100,'오른쪽','xr']], ART_Y=[[0,'위','yt'],[50,'가운데','ym'],[100,'아래','yb']];
const STY_ICONS={
  txt:'<path d="M3 19 8 5l5 14M4.8 14h6.4"/><path d="M15.4 11.6a3.1 3.1 0 0 1 5.6 1.8V19"/><path d="M21 15.4c-3.4-.3-5.6.5-5.6 2.1 0 1.9 3.6 2 5.6-.4"/>',
  quote:'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/><path d="M9 9.5v2M12 9.5v2M15 9.5v2"/>',
  tone:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  bg:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 15.5l4.5-4 4 3.2 3-2.2 5.5 4.5"/><circle cx="15.5" cy="9" r="1.4"/>',
  chat:'<path d="M3.5 5.5h12v8.5H8l-4.5 3.5z"/><path d="M15.5 9h5v9l-3-2.2h-6.5V14"/>',
  memo:'<rect x="5" y="3.5" width="14" height="17" rx="2.2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  term:'<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 8.5h18M7 12.5l2.5 2-2.5 2M12 16.5h4"/>',
  rule:'<path d="M4 7h2.5M9.5 7H20M4 12h2.5M9.5 12H20M4 17h2.5M9.5 17H20"/>',
  title:'<path d="M5 5.5h14M12 5.5V19M8.5 19h7"/>',
  md:'<path d="M3.5 17V7l4 5 4-5v10"/><path d="M17.5 7v9.5M14.5 13.5l3 3 3-3"/>',
  mark:'<path d="M14 4l6 6-9 9H5v-6z"/><path d="M4 21h8"/>',
  art:'<path d="M4 6h3M10 6h4M17 6h3M4 12h5M12 12h8M4 18h2M9 18h6M18 18h2"/>'
};
let STY=[];
function stySums(){ STY.forEach(function(f){ try{ f(); }catch(e){} }); }
const ALIGN_NAMES={left:'왼쪽',center:'가운데',right:'오른쪽',justify:'양쪽'};
function fontLabel(k){ const o=Fonts.options().find(x=>x.v===k); return o?o.l:'기본 글꼴'; }
function paneStyle(){
  const p=$('#paneStyle'); if(!p) return;
  const sc=$('#railScroll'), keep=sc?sc.scrollTop:0;
  p.innerHTML=''; STY=[];
  const th=TH(), L=th.layout;
  const head=el('div','sty-head');
  head.appendChild(el('div','sty-t','<b>'+esc(Themes.base(S.doc.theme).name)+'</b> 꾸미기<span>테마마다 따로 기억합니다</span>'));
  head.appendChild(ovNote());
  p.appendChild(head);
  const extra=()=>[th.text.color,th.dlg.color,th.nar.color,th.bg.color,th.bg.grad.a,th.bg.grad.b].filter(Boolean);
  const onOff=v=>v?'켬':'끔';

  function cat(t){ p.appendChild(el('div','sty-cat',esc(t))); }
  function sec(key,icon,title,sum,build){
    const open=S.ui.sty===key;
    const s=el('section','sec'+(open?' open':'')); s.setAttribute('data-k',key);
    const h=el('button','sec-h','<span class="ic"><svg viewBox="0 0 24 24">'+STY_ICONS[icon]+'</svg></span><span class="tx"><b>'+esc(title)+'</b><small></small></span>');
    h.setAttribute('aria-expanded',open);
    const sm=$('small',h);
    const put=function(){ const v=sum(TH()); sm.innerHTML=''; if(typeof v==='string') sm.textContent=v; else sm.appendChild(v); };
    put(); STY.push(put);
    on(h,'click',function(){
      S.ui.sty=open?null:key; paneStyle();
      const n=$('#paneStyle .sec.open'); if(n&&n.scrollIntoView) n.scrollIntoView({block:'nearest'});
    });
    s.appendChild(h);
    if(open){ const bd=el('div','sec-b'); build(bd); s.appendChild(bd); }
    p.appendChild(s);
  }
  function more(key,into,fields,extraBuild){
    const m=S.ui.styMore=S.ui.styMore||{}, open=!!m[key];
    const t=el('button','sec-more'+(open?' on':''),'<span>세부 조정</span>');
    on(t,'click',()=>{ m[key]=!open; paneStyle(); });
    into.appendChild(t);
    if(open){ const w=el('div','sec-adv'); if(fields&&fields.length) UI.form(fields,ovGet,ovSet,w); if(extraBuild) extraBuild(w); into.appendChild(w); }
  }
  function dots(label,cols){ const w=el('span','sum-dots'); w.appendChild(document.createTextNode(label)); cols.filter(Boolean).forEach(c=>{ const d=el('i'); d.style.background=c; w.appendChild(d); }); return w; }

  /* ── 글 ── */
  cat('글');
  sec('text','txt','글자',t=>fontLabel(t.text.font)+' · '+t.text.size+'px · '+(ALIGN_NAMES[t.text.align]||'왼쪽')+(L==='prose'&&indentEm(t)>0?' · 들여쓰기':''),function(b){
    UI.form([{p:'text.font',l:'글꼴',t:'font'}],ovGet,ovSet,b);
    b.appendChild(sizeSxRow(()=>stySums()));
    UI.form([
      {p:'text.lh',l:'행간',t:'slider',min:1,max:3,step:.05},
      {p:'text.pgap',l:'문단 간격',t:'slider',min:0,max:3,step:.05,u:'em'},
      {p:'text.align',l:'정렬',t:'seg',opts:[['left','왼쪽'],['center','가운데'],['right','오른쪽'],['justify','양쪽']]},
      {p:'@imode',l:'들여쓰기',t:'seg',opts:[['auto','자동'],['on','넣기'],['off','빼기']],if:()=>L==='prose',hint:'자동: 이름 · 프사가 안 보이는(따옴표가 붙는) 테마는 넣습니다'},
      {p:'text.indent',l:'들여쓰기 폭',t:'slider',min:.25,max:4,step:.25,u:'em',if:g=>L==='prose'&&g('@imode')==='on'},
      {p:'text.color',l:'글자 색',t:'color',extra:extra,if:()=>L!=='chat'},
      {p:'chat.youC',l:'상대 글자',t:'color',extra:extra,if:()=>L==='chat'},
      {p:'chat.meC',l:'내 글자',t:'color',extra:extra,if:()=>L==='chat'},
      {p:'chat.sysC',l:'가운데 글',t:'color',empty:true,emptyLabel:'자동',extra:extra,if:()=>L==='chat',hint:'지문 · 알림처럼 가운데 띠에 들어가는 글'}
    ],ovGet,ovSet,b);
    more('text',b,[
      {p:'text.ls',l:'자간',t:'slider',min:-.1,max:.3,step:.005,u:'em'},
      {p:'sp.nameFont',l:'이름 글꼴',t:'font',inherit:'본문과 같게',if:()=>th.sp.name}
    ]);
  });
  if(L!=='memo') sec('speech','quote','대사 · 이름',function(t){
    const q=t.dlg.quote==='auto'?'자동('+(quoteAutoAdds(t)?'넣기':'빼기')+')':t.dlg.quote==='keep'?'그대로':t.dlg.quote==='none'?'빼기':'넣기';
    return '따옴표 '+q+' · 이름 '+(t.sp.name?(t.sp.namePos==='inline'&&L!=='chat'&&L!=='log'?'앞에':'위에'):'없음')+(L!=='log'?' · 프사 '+(t.sp.avatar?'있음':'없음'):'')+(L==='ooc'&&t.sp.group===false?' · 따로보기':'')+(L==='novel'&&t.sp.group?' · 모아보기':'');
  },function(b){
    UI.form(QUOTE_FIELDS.concat([
      {p:'sp.name',l:'이름',t:'toggle'},
      {p:'dlg.byName',l:'대사 색상을 이름 색상으로',t:'toggle',if:g=>g('sp.name')},
      {p:'sp.namePos',l:'이름 자리',t:'seg',opts:[['top','위에 따로'],['inline','대사 앞에']],if:g=>g('sp.name')&&L!=='chat'&&L!=='log'},
      {p:'sp.sep',l:'이름 뒤 기호',t:'seg',opts:[['src','글 그대로'],['|','|'],[':',':'],['·','·'],['','없음']],if:g=>g('sp.name')&&g('sp.namePos')==='inline'&&L!=='chat'&&L!=='log'},
      {p:'sp.avatar',l:'프로필 사진',t:'toggle',if:()=>L!=='log'},
      {p:'sp.avInit',l:'기본 프사에 이름 보이기',t:'toggle',if:g=>g('sp.avatar')&&L!=='log'},
      {p:'@bgrp',l:'이어지는 말풍선',t:'seg',opts:[['cont','모아보기'],['each','따로보기']],if:()=>L==='ooc',hint:'같은 사람 대사가 이어질 때 — 모아보기는 프로필 · 이름을 처음 한 번, 따로보기는 말풍선마다. 미리보기에서 말풍선을 눌러도 바뀝니다.'},
      {p:'@bgrp',l:'이어지는 대사',t:'seg',opts:[['cont','모아보기'],['each','따로보기']],if:()=>L==='novel',hint:'같은 사람 대사가 이어질 때(사이에 지문이 없으면 — 빈 줄은 상관없이) — 모아보기는 프로필 · 이름을 처음 한 번, 따로보기는 대사마다. 미리보기에서 대사를 눌러도 바뀝니다.'}
    ]),ovGet,ovSet,b);
    b.appendChild(el('div','hint','미리보기에서 이름을 누르면 그 캐릭터 프사만 빼고, 꾹(두 번) 누르면 프로필을 고칩니다.'));
    more('speech',b,[
      {p:'sp.avBg',l:'기본 프사 색',t:'color',empty:true,emptyLabel:'이름 색',extra:extra,if:g=>g('sp.avatar')&&L!=='log',hint:'비우면 이름 색을 따라갑니다 · 프로필에서 이름 색을 고른 캐릭터는 늘 그 색'},
      {p:'sp.shape',l:'사진 모양',t:'seg',opts:[['circle','동그라미'],['round','둥근 네모'],['square','네모']],if:g=>g('sp.avatar')&&L!=='log'},
      {p:'sp.size',l:'사진 크기',t:'slider',min:30,max:180,step:1,u:'px',if:g=>g('sp.avatar')&&(L==='novel'||L==='ooc'||L==='prose')},
      {p:'sp.nameColor',l:'이름 색',t:'seg',opts:[['char','캐릭터 색'],[th.sp.nameColor==='char'?th.text.color:th.sp.nameColor,'한 색']],if:g=>g('sp.name')},
      {p:'sp.nameColor',l:'',t:'color',if:g=>g('sp.name')&&g('sp.nameColor')!=='char',extra:extra},
      {p:'sp.nameSize',l:'이름 크기',t:'slider',min:10,max:60,step:1,u:'px',if:g=>g('sp.name')&&L!=='chat'},
      {p:'sp.userRight',l:'‘나’는 오른쪽',t:'toggle',if:g=>L==='novel'||L==='ooc'||(L==='prose'&&g('sp.avatar'))}
    ]);
  });
  if(L!=='memo'&&L!=='chat') sec('tone','tone','대사 · 지문 모양',function(t){
    const m=[(t.dlg.color||t.nar.color)&&'색',t.dlg.bub&&'말풍선',t.nar.italic&&'지문 기울임',t.dlg.bold&&'대사 굵게',t.dlg.affix&&'앞뒤 문구'].filter(Boolean).join(' · ')||'구분 없음';
    return dots(m+' ',[t.dlg.color||t.text.color,t.nar.color||t.text.color]);
  },function(b){
    /* 구분 방식: 여러 개를 함께 켤 수 있다 (색 · 기울임 · 말풍선 · 굵게 · 앞뒤 문구). ‘구분 없음’ 은 모두 끔 */
    const id=S.doc.theme, base=Themes.base(id), bd=base.dlg||{}, bn=base.nar||{};
    const st={color:!!(th.dlg.color||th.nar.color),italic:!!th.nar.italic,bubble:!!th.dlg.bub,bold:!!th.dlg.bold,affix:!!th.dlg.affix};
    st.none=!Object.keys(st).some(k=>st[k]);
    const flip=function(k){
      const v=!st[k], set=(p,x)=>Themes.setOv(id,p,x);
      if(k==='none'){ DIST_PRESETS.find(x=>x[0]==='none')[2]&&Object.entries(DIST_PRESETS.find(x=>x[0]==='none')[2]).forEach(e=>Object.keys(e[1]).forEach(kk=>set(e[0]+'.'+kk,e[1][kk]))); set('dlg.affix',false); }
      else if(k==='color'){ set('dlg.color',v?(bd.color||th.text.color):''); set('nar.color',v?(bn.color||''):''); }
      else if(k==='italic'){ set('nar.italic',v); set('nar.op',v?.9:1); }
      else if(k==='bubble') set('dlg.bub',v);
      else if(k==='bold') set('dlg.bold',v);
      else if(k==='affix') set('dlg.affix',v);
      Hist.commit(); scheduleRender(); paneStyle();
    };
    const ms=el('div','seg wrap');
    [['color','색으로'],['italic','지문 기울임'],['bubble','말풍선'],['bold','대사 굵게'],['affix','앞뒤 문구'],['none','구분 없음']].forEach(function(o){
      const bt=el('button',st[o[0]]?'on':'',esc(o[1])); bt.setAttribute('aria-pressed',!!st[o[0]]); on(bt,'click',()=>flip(o[0])); ms.appendChild(bt);
    });
    b.appendChild(UI.fld('구분 방식',ms,{stack:true,hint:'여러 개를 함께 고를 수 있어요'}));
    if(th.dlg.affix){
      const ag=el('div','affix-grid');
      [['dlg','대사'],['nar','지문']].forEach(function(r){
        ag.appendChild(el('span','lbl',r[1]));
        ['pre','post'].forEach(function(w){
          const i=UI.text(th[r[0]][w]||'',v=>{ Themes.setOv(id,r[0]+'.'+w,v); Hist.commit(); scheduleRender(); },{live:false,ph:w==='pre'?'앞':'뒤'});
          i.setAttribute('aria-label',r[1]+' '+(w==='pre'?'앞':'뒤')+' 문구'); ag.appendChild(i);
        });
      });
      b.appendChild(ag);
    }
    UI.form([
      {p:'dlg.color',l:'대사 색',t:'color',empty:true,extra:extra},
      {p:'nar.color',l:'지문 색',t:'color',empty:true,extra:extra},
      /* 말풍선 테마: 지문에 붙는 상자(바탕 + 왼쪽 줄) */
      {p:'nar.box',l:'지문 상자 바탕',t:'toggle',if:()=>L==='ooc'},
      {p:'nar.boxBg',l:'바탕 색',t:'color',alpha:true,empty:true,emptyLabel:'자동',if:g=>L==='ooc'&&g('nar.box')!==false},
      {p:'nar.bar',l:'지문 왼쪽 줄',t:'toggle',if:()=>L==='ooc'},
      {p:'nar.barC',l:'줄 색',t:'color',empty:true,emptyLabel:'자동',if:g=>L==='ooc'&&g('nar.bar')!==false}
    ],ovGet,ovSet,b);
    more('tone',b,[
      {p:'tht.color',l:'속마음 색',t:'color',empty:true,extra:extra},
      {p:'nar.italic',l:'지문 기울임',t:'toggle'},
      {p:'nar.op',l:'지문 진하기',t:'slider',min:.3,max:1,step:.05},
      {p:'dlg.bold',l:'대사 굵게',t:'toggle'},
      {p:'dlg.bub',l:'말풍선',t:'toggle',if:()=>L==='novel'||L==='ooc'},
      {p:'dlg.bubBg',l:'말풍선 색',t:'color',alpha:true,if:g=>g('dlg.bub')&&(L==='novel'||L==='ooc')},
      {p:'dlg.bubBc',l:'말풍선 테두리',t:'color',if:g=>g('dlg.bub')&&(L==='novel'||L==='ooc')&&!g('dlg.tint')},
      {p:'dlg.bubBw',l:'테두리 두께',t:'slider',min:0,max:8,step:.5,u:'px',if:g=>g('dlg.bub')&&(L==='novel'||L==='ooc')},
      {p:'dlg.tint',l:'테두리를 캐릭터 색으로',t:'toggle',if:g=>g('dlg.bub')&&L==='ooc'}
    ]);
  });
  sec('md','md','강조 기호',t=>({style:'**굵게** 같은 기호에 모양 입히기',strip:'기호만 지우기',raw:'기호 그대로 두기'})[t.md.mode]||'',function(b){
    UI.form([{p:'md.mode',l:'기호',t:'seg',opts:[['style','모양 입히기'],['strip','기호만 지우기'],['raw','그대로']],stack:true}],ovGet,ovSet,b);
    b.appendChild(el('div','hint','<code>**굵게**</code> <code>*기울임*</code> <code>~~취소선~~</code> <code>__밑줄__</code> <code>~~~물결~~~</code> <code>==형광==</code> <code># 제목</code>'));
    if(th.md.mode==='style') more('md',b,[
      {p:'md.b',l:'굵게',t:'toggle'},{p:'md.i',l:'기울임',t:'toggle'},{p:'md.s',l:'취소선',t:'toggle'},
      {p:'md.u',l:'밑줄',t:'toggle'},{p:'md.wv',l:'물결 밑줄',t:'toggle'},{p:'md.hl',l:'형광',t:'toggle'}
    ]);
  });
  sec('mark','mark','가리기 · 형광펜',t=>'가리기 '+({blur:'흐리게',bar:'막대',tint:'비우기'})[t.mask.kind]+' · 형광펜 '+Math.round(t.hl.op*100)+'%',function(b){
    UI.form([
      {p:'mask.kind',l:'가리기',t:'seg',opts:[['blur','흐리게'],['bar','막대'],['tint','비우기']]},
      {p:'mask.color',l:'가리기 색',t:'color',if:g=>g('mask.kind')!=='tint'},
      {p:'hl.op',l:'형광펜 진하기',t:'slider',min:.15,max:1,step:.05}
    ],ovGet,ovSet,b);
    /* 형광펜 색: 누르면 이 색으로 칠하기, 꾹(두 번) 누르거나 ✎ 로 색 바꾸기 */
    const hp=el('div','hlpal st');
    const paintHp=function(){ hp.innerHTML='';
      Settings.hlColors.forEach(function(c,i){
        const x=el('button',i===(S.ui.hlColor|0)?'on':''); x.style.background=c; x.title='형광펜 색 '+(i+1)+' — 누르면 고르기, 꾹 누르면 색 바꾸기'; x.setAttribute('aria-label',x.title);
        on(x,'click',()=>{ S.ui.hlColor=i; paintHp(); if(S.ui.mark==='hl') Preview.under(); });
        const edit=()=>Picker.open({value:Settings.hlColors[i],anchor:x,onInput:v=>{ Settings.hlColors[i]=v; x.style.background=v; Set_.save(); }});
        onHold(x,edit); on(x,'dblclick',edit);
        hp.appendChild(x);
      });
      const ed=el('button','add','✎'); ed.title='고른 색 바꾸기'; ed.setAttribute('aria-label',ed.title);
      on(ed,'click',()=>{ const i=S.ui.hlColor|0; Picker.open({value:Settings.hlColors[i],anchor:ed,onInput:v=>{ Settings.hlColors[i]=v; Set_.save(); const bt=$$('.hl-wrap button',hp)[i]; if(bt) bt.style.background=v; }}); });
      /* 색 더하기 · 빼기 — 몇 개든 (많으면 좌우로 밀어 봄) */
      const ad=el('button','add','＋'); ad.title='형광펜 색 더하기'; ad.setAttribute('aria-label',ad.title);
      on(ad,'click',()=>{ const v0=Settings.hlColors[S.ui.hlColor|0]||'#FFE25A'; let v=v0;
        Picker.open({value:v0,anchor:ad,onInput:x=>{ v=x; },onClose:()=>{ Settings.hlColors.push(v); S.ui.hlColor=Settings.hlColors.length-1; Set_.save(); paintHp(); }}); });
      const rm=el('button','add','−'); rm.title='고른 색 빼기'; rm.setAttribute('aria-label',rm.title); rm.disabled=Settings.hlColors.length<=1;
      on(rm,'click',()=>{ if(Settings.hlColors.length<=1) return; Settings.hlColors.splice(S.ui.hlColor|0,1); S.ui.hlColor=Math.min(S.ui.hlColor|0,Settings.hlColors.length-1); Set_.save(); paintHp(); });
      const wrap=el('div','hl-wrap'); while(hp.firstChild) wrap.appendChild(hp.firstChild); hp.appendChild(wrap);
      const tools=el('div','hl-tools'); tools.appendChild(ed); tools.appendChild(ad); tools.appendChild(rm); hp.appendChild(tools);
      const onB=$('button.on',wrap); if(onB) setTimeout(()=>{ try{ onB.scrollIntoView({block:'nearest',inline:'nearest'}); }catch(e){} },0);
    };
    paintHp();
    b.appendChild(UI.fld('형광펜 색',hp,{stack:true,hint:'누르면 그 색으로 칠하고, 꾹 누르거나 ✎ 로 색을 바꿔요'}));
    b.appendChild(el('div','hint','글을 고르는 건 오른쪽(폰은 아래) 도구함의 삭제 · 가리기 · 형광펜에서 합니다.'));
  });

  /* ── 화면 ── */
  cat('화면');
  if(L==='chat') sec('chat','chat','채팅 화면',function(t){
    const k=Object.keys(CHAT_SKINS).find(k=>String(CHAT_SKINS[k].meBg).toLowerCase()===String(t.chat.meBg).toLowerCase()&&String(CHAT_SKINS[k].bg).toLowerCase()===String(t.chat.bg).toLowerCase());
    return dots((k?CHAT_SKINS[k].n:'직접 고른 색')+' ',[t.chat.bg,t.chat.meBg]);
  },function(b){
    const row=el('div','chips');
    Object.keys(CHAT_SKINS).forEach(function(k){
      const s2=CHAT_SKINS[k], c=el('button','chip','<i></i>'+esc(s2.n)); $('i',c).style.background='linear-gradient(135deg,'+s2.bg+' 50%,'+s2.meBg+' 50%)';
      on(c,'click',()=>applyChatSkin(k)); row.appendChild(c);
    });
    mySkinChips('chat',row);
    b.appendChild(row);
    /* 채팅 이름 색: 따로 정하면 그 색(비우면 바탕에 맞춰 자동). 꾸미기 「이름 색」 이 한 색이면 이것이 가려지므로 캐릭터 색으로 돌린다 —
       프로필에서 이름 색을 고른 캐릭터는 그 색 그대로 */
    UI.form([{p:'chat.name2',l:'이름 색',t:'color',empty:true,hint:'비우면 바탕에 맞춰 자동 · 프로필에서 색을 고른 캐릭터는 그 색'}],ovGet,function(p,v,live){ ovSet(p,v,live); if(v&&TH().sp.nameColor!=='char') ovSet('sp.nameColor','char',live); },b);
    UI.form([{p:'chat.status',l:'상태 표시줄',t:'toggle'},{p:'chat.top',l:'대화방 이름 줄',t:'toggle'},{p:'chat.input',l:'입력 칸',t:'toggle'},{p:'chat.time',l:'보낸 시각',t:'toggle'}],ovGet,ovSet,b);
    more('chat',b,[
      {p:'chat.title',l:'방 이름',t:'text',ph:'비우면 상대 이름 (여럿이면 제목)'},{p:'chat.date',l:'날짜 띠',t:'text',ph:'예: 2026년 12월 1일 화요일'},{p:'chat.clock',l:'시계',t:'text'},
      {p:'chat.meBg',l:'내 말풍선',t:'color'},{p:'chat.youBg',l:'상대 말풍선',t:'color'},
      {p:'bg.color',l:'바탕',t:'color'},{p:'chat.barBg',l:'윗줄 바탕',t:'color'},{p:'chat.r',l:'말풍선 둥글기',t:'slider',min:0,max:1.6,step:.05,u:'em'}
    ]);
  });
  if(L==='memo') sec('memo','memo','메모 화면',function(t){
    const k=Object.keys(MEMO_SKINS).find(k=>String(MEMO_SKINS[k].acc).toLowerCase()===String(t.memo.acc).toLowerCase()&&String(MEMO_SKINS[k].bg).toLowerCase()===String(t.memo.bg).toLowerCase());
    return dots((k?MEMO_SKINS[k].n:'직접 고른 색')+' ',[t.memo.bg,t.memo.acc]);
  },function(b){
    const row=el('div','chips');
    Object.keys(MEMO_SKINS).forEach(function(k){
      const s2=MEMO_SKINS[k], c=el('button','chip','<i></i>'+esc(s2.n)); $('i',c).style.background='linear-gradient(135deg,'+s2.bg+' 50%,'+s2.acc+' 50%)';
      on(c,'click',()=>applyMemoSkin(k)); row.appendChild(c);
    });
    mySkinChips('memo',row);
    b.appendChild(row);
    UI.form([{p:'memo.status',l:'상태 표시줄',t:'toggle'},{p:'memo.top',l:'윗줄',t:'toggle'},{p:'memo.date',l:'날짜',t:'toggle'},{p:'memo.home',l:'홈 막대',t:'toggle'}],ovGet,ovSet,b);
    more('memo',b,[
      {p:'memo.clock',l:'시각',t:'text',ph:'9:41',if:g=>g('memo.status')},
      {p:'memo.head',l:'제목',t:'text',ph:'비우면 글 제목'},{p:'memo.when',l:'날짜 글',t:'text',ph:'비우면 지금 시각',if:g=>g('memo.date')},
      {p:'memo.tag',l:'꼬리표',t:'text',ph:'예: 일기'},{p:'memo.acc',l:'강조 색',t:'color'}
    ]);
  });
  if(th.term&&(th.term.on||th.term.frame||th.term.win||Themes.base(S.doc.theme).term)) sec('term','term','PC통신 화면',function(t){
    const T=t.term, on2=[T.win&&('바깥 창'+(T.app?' “'+T.app+'”':'')),T.frame&&'안쪽 테두리',T.on&&'윗줄 · 명령줄'].filter(Boolean);
    return on2.length?on2.join(' · '):'꾸밈 없음';
  },function(b){
    /* 켜고 끄기 바로 아래에 그 자리에 들어갈 글자 */
    UI.form([
      {p:'term.win',l:'바깥 창 (테두리)',t:'toggle'},
      {p:'term.app',l:'창 제목 줄 글자',t:'text',ph:'비우면 글 제목',if:g=>g('term.win')},
      {p:'term.frame',l:'안쪽 테두리',t:'toggle'},
      {p:'term.title',l:'안쪽 테두리 글자',t:'text',ph:'비우면 글 제목',if:g=>g('term.frame')},
      {p:'term.on',l:'윗줄 · 명령줄',t:'toggle'},
      {p:'term.head',l:'윗줄 왼쪽 글자',t:'text',ph:'{캐릭터} | {제작자}',if:g=>g('term.on')},
      {p:'term.right',l:'윗줄 오른쪽 글자',t:'text',ph:'예: 초기화면 T',if:g=>g('term.on')},
      {p:'term.status',l:'명령줄 글자',t:'text',if:g=>g('term.on')},
      {p:'term.prompt',l:'입력줄 글자',t:'text',ph:'예: 선택>',if:g=>g('term.on')}
    ],ovGet,ovSet,b);
    b.appendChild(el('div','hint','{캐릭터} · {제작자} 를 쓰면 글에서 읽은 이름과 제작자 이름이 들어갑니다. 비운 칸은 빈 채로 둡니다.'));
  });
  if(L==='log') sec('log','rule','가로줄',t=>'이름 가로줄 '+((t.log&&t.log.rule)==='line'?'대사마다':'응답마다'),function(b){
    UI.form([{p:'log.rule',l:'이름 가로줄',t:'seg',opts:[['turn','응답마다'],['line','대사마다']]},
      {p:'sp.autoTint',l:'화자마다 맑은 색',t:'toggle',hint:'색을 정하지 않은 캐릭터에게 나오는 순서대로 색을 붙입니다'}],ovGet,ovSet,b);
    b.appendChild(el('div','hint','응답마다: 말하는 사람이 바뀔 때만 · 대사마다: 대사가 나올 때마다'));
  });
  if(th.bg.type==='grad'||th.bg.type==='solid') sec('bg','bg','배경',function(t){
    return dots((t.bg.type==='grad'?'그라데이션':'단색')+' ',t.bg.type==='grad'?gradStops(t.bg.grad).map(x=>x.c).slice(0,4):[t.bg.color]);
  },function(b){
    UI.form([
      {p:'bg.type',l:'종류',t:'seg',opts:[['solid','단색'],['grad','그라데이션']]},
      {p:'bg.color',l:'색',t:'color',extra:extra,if:g=>g('bg.type')==='solid'},
      {p:'bg.grad',l:'색 (막대를 누르면 중간색)',t:'grad',if:g=>g('bg.type')==='grad'},
      {p:'bg.grad.angle',l:'각도',t:'slider',min:0,max:360,step:1,u:'°',if:g=>g('bg.type')==='grad'}
    ],ovGet,ovSet,b);
    b.appendChild(el('div','hint','자주 쓰는 바탕색은 미리보기 위 동그란 칩에서도 바로 고릅니다.'));
  });
  sec('title','title','제목 · 서명',t=>'제목 '+onOff(t.title.show)+' · 서명 '+onOff(t.sign.show)+(Settings.author?' · '+Settings.author:''),function(b){
    b.appendChild(UI.fld('제작자 (내 이름)',UI.text(Settings.author||'',v=>{ Set_.set('author',v.trim()); scheduleRender(); stySums(); signBoxRefresh(); },{ph:'예: 몽몽'}),
      {hint:'서명의 {캐릭터}는 글에서 읽은 이름, {제작자}는 이 이름. 비어 있는 쪽은 빠지고, 둘 다 비면 서명이 안 들어갑니다.'}));
    UI.form([{p:'title.show',l:'제목',t:'toggle'}],ovGet,function(p,v,live){ ovSet(p,v,live); if(!live) setTimeout(paneStyle,0); },b);
    /* 제목 글: 처음엔 내용 탭의 제목이 그대로 — 여기서 바꾸면 이 글의 그림 제목만 바뀌고, 비우면 다시 내용 제목을 따라간다 */
    if(th.title.show){
      const fixT=Themes.fixedTitle(S.doc.theme), cur=String(S.doc.ttl||fixT||S.doc.title||'');
      b.appendChild(UI.fld('제목 글',UI.text(cur,v=>{
        const x=String(v||'').trim();
        change(d=>{ if(!x||(!fixT&&x===String(d.title||'').trim())) delete d.ttl; else d.ttl=x; });
        stySums();
      },{ph:'내용 탭의 제목을 따라갑니다'}),{hint:S.doc.ttl?'내용 탭 제목(‘'+(S.doc.title||'없음')+'’)과 다르게 이 그림에만 씁니다. 비우면 다시 내용 제목을 따라갑니다.':'처음엔 내용 탭에서 넣은 제목이 들어갑니다. 여기서 바꾸면 이 그림의 제목만 바뀝니다.'}));
      if(fixT){
        const fr=el('div','hint','이 테마에는 제목이 ‘'+esc(fixT)+'’(으)로 고정돼 있습니다. ');
        fr.appendChild(UI.btn('고정 풀기',async()=>{ await Themes.freeTitle(S.doc.theme); scheduleRender(); paneStyle(); toast('이제 글마다 제 제목이 들어갑니다'); },'ghost sm')); b.appendChild(fr);
      }
      UI.form([
        {p:'title.size',l:'제목 크기',t:'slider',min:12,max:120,step:1,u:'px'},
        {p:'title.weight',l:'제목 굵기',t:'slider',min:100,max:900,step:100}
      ],ovGet,function(pp,v,live){ ovSet(pp,+v,live); if(!live) stySums(); },b);
    }
    UI.form([
      {p:'sign.show',l:'서명',t:'toggle'},{p:'sign.text',l:'서명 글',t:'text',ph:'{캐릭터} | {제작자}',if:g=>g('sign.show')}
    ],ovGet,function(pp,v,live){ ovSet(pp,v,live); signBoxRefresh(); },b);
    /* 제목 자리: 글 위(따라 흐름) / 장 위 따로 — 따로면 가로 좌 · 중 · 우 · 세로 상 · 중 · 하 (미리보기에서 꾹 눌러 끌어도 됨) */
    if(th.title.show){
      const fl=th.title.pos==='flow';
      b.appendChild(UI.fld('제목 자리',UI.seg([['flow','글 위'],['free','따로 놓기']],fl?'flow':'free',v=>{ titlePlace(v==='flow'?'flow':(th.title.pos!=='flow'?th.title.pos:'tl')); paneStyle(); })));
      if(fl){
        b.appendChild(UI.fld('제목 정렬',UI.seg([['left','왼쪽','al'],['center','가운데','ac'],['right','오른쪽','ar']],th.title.align||'left',v=>{ ovSet('title.align',v); })));
      }else{
        const P0=th.title.pos;
        b.appendChild(UI.fld('가로',UI.seg(ART_X.map(a=>[['l','c','r'][[0,50,100].indexOf(a[0])],a[1],a[2]]),P0[1],v=>{ titlePlace(P0[0]+v); paneStyle(); })));
        b.appendChild(UI.fld('세로',UI.seg(ART_Y.map(a=>[['t','m','b'][[0,50,100].indexOf(a[0])],a[1],a[2]]),P0[0],v=>{ titlePlace(v+P0[1]); paneStyle(); })));
      }
      b.appendChild(el('div','hint','미리보기에서 제목을 꾹(PC는 두 번) 눌러 끌어 옮겨도 됩니다 — 가장자리 · 가운데에 붙습니다.'));
    }
    if(th.sign.show) more('title',b,[{p:'sign.pos',l:'서명 자리',t:'seg',opts:[['br','오른쪽 아래'],['bc','가운데 아래'],['bl','왼쪽 아래'],['tr','오른쪽 위']],stack:true}]);
  });
  sec('art','art','아스키아트 입력',function(t){
    if(!t.art.on) return '없음';
    if(t.art.text&&t.art.text.trim()) return '직접 입력';
    const a2=ART_NAMES.find(x=>x[0]===t.art.preset); return a2?'견본 · '+a2[1]:'켬';
  },function(b){
    const ach=el('div','chips'); ach.style.marginBottom='6px';
    [['','없음']].concat(ART_NAMES).forEach(function(a2){
      const onx=a2[0]?(th.art.on&&!th.art.text&&th.art.preset===a2[0]):!th.art.on;
      const c=el('button','chip'+(onx?' on':''),esc(a2[1]));
      on(c,'click',()=>{ if(!a2[0]) ovSet('art.on',false); else { ovSet('art.on',true); ovSet('art.text',''); ovSet('art.preset',a2[0]); } paneStyle(); });
      ach.appendChild(c);
    });
    b.appendChild(ach);
    /* 직접 입력 — 쓰면 바로 켜지고, 비우면 고른 견본으로 */
    const ta=el('textarea','tx art-in'); ta.rows=6; ta.spellcheck=false; ta.value=th.art.text||''; ta.placeholder='여기에 아스키아트를 붙여넣거나 그려 넣으세요 (비우면 위 견본)';
    on(ta,'input',debounce(function(){
      const v=ta.value; ovSet('art.text',v);
      if(v.trim()&&!TH().art.on){
        ovSet('art.on',true); paneStyle();
        const n=$('#paneStyle textarea.art-in'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); }
      }
    },350));
    on(ta,'change',()=>paneStyle());
    b.appendChild(ta);
    if(th.art.on){
      /* 자리: 가로 좌 · 중 · 우 / 세로 상 · 중 · 하 (세부 조정에서 % 로 더) */
      b.appendChild(UI.fld('가로',UI.seg(ART_X,Math.round(th.art.x),v=>{ ovSet('art.x',+v); paneStyle(); })));
      b.appendChild(UI.fld('세로',UI.seg(ART_Y,Math.round(th.art.y),v=>{ ovSet('art.y',+v); paneStyle(); })));
      UI.form([
        {p:'art.size',l:'크기',t:'slider',min:6,max:80,step:1,u:'px'},
        {p:'art.op',l:'진하기',t:'slider',min:.03,max:1,step:.01},
        {p:'@aw',l:'굵기',t:'slider',min:100,max:900,step:50},
        {p:'art.font',l:'글꼴',t:'font',inherit:'고정폭(기본)'}
      ],ovGet,ovSet,b);
      more('art',b,[
        {p:'art.x',l:'가로 자리',t:'slider',min:0,max:100,step:1,u:'%'},
        {p:'art.y',l:'세로 자리',t:'slider',min:0,max:100,step:1,u:'%'},
        {p:'art.rot',l:'각도',t:'slider',min:-45,max:45,step:1,u:'°'},
        {p:'art.color',l:'색',t:'color',empty:true,extra:extra}
      ]);
    }
  });
  if(sc) sc.scrollTop=keep;
}

/* 제목 자리 정하기: 'flow' 또는 t·m·b + l·c·r — 가장자리는 장의 바깥 여백에 맞추고 가운데 어긋남은 0 */
function titlePlace(pos){
  const th=TH(), id=S.doc.theme, pd=th.page.pad||{t:0,r:0,b:0,l:0};
  Themes.setOv(id,'title.pos',pos);
  if(pos!=='flow'){
    Themes.setOv(id,'title.mx',pos[1]==='r'?(+pd.r||0):(+pd.l||0));
    Themes.setOv(id,'title.my',pos[0]==='b'?(+pd.b||0):(+pd.t||0));
    Themes.setOv(id,'title.cx',0); Themes.setOv(id,'title.cy',0);
  }
  themeCommit();
}
/* ── 프사 여러 장: o.avatars=[{a:에셋, s:자르기 전 원본, k:자르기 배치}] 가운데 o.avatar 가 지금 쓰는 것.
   o 는 캐릭터든 프로필 창의 초안이든 같은 꼴 (avatar · avatarSrc · avatars) ── */
function avList(o){
  const L=(Array.isArray(o.avatars)?o.avatars:[]).filter(x=>x&&x.a&&Assets.url(x.a)).map(x=>{ const y=x.k&&typeof x.k==='object'?{a:x.a,s:x.s||'',k:x.k}:{a:x.a,s:x.s||''}; const r=avRules(x); if(r) y.r=r; return y; });
  if(o.avatar&&Assets.url(o.avatar)&&!L.some(x=>x.a===o.avatar)) L.unshift({a:o.avatar,s:o.avatarSrc||''});
  return L;
}
/* ── 프사 연결: 프사마다 x.r={theme:[테마 id], link:[방 링크], room:[방제에 든 말], chat:[채팅 제목에 든 말]}.
   글의 테마(doc.theme)와, 앱 · 확장이 넘긴 글의 방(doc.room={url, chat, room})에 맞는 프사를 그 글에서 쓴다.
   여러 장이 맞으면 우선순위(avOrder: 기본 테마 > 링크 > 방제 > 채팅 제목)가 앞선 쪽. 아무것도 안 맞으면 지금 쓰는 프사(o.avatar) ── */
const AV_KEYS=['theme','link','room','chat'], AV_LABEL={theme:'테마',link:'링크',room:'방제',chat:'채팅 제목'};
function avOrder(){
  const s=String((typeof Settings!=='undefined'&&Settings.avOrder)||'').split(',').filter(k=>AV_KEYS.indexOf(k)>=0);
  AV_KEYS.forEach(k=>{ if(s.indexOf(k)<0) s.push(k); });
  return s;
}
function avRules(x){
  const r=x&&x.r; if(!r||typeof r!=='object') return null;
  const L=k=>(Array.isArray(r[k])?r[k]:[]).map(v=>String(v||'').trim()).filter(Boolean).slice(0,40);
  const o={theme:L('theme'),link:L('link'),chat:L('chat'),room:L('room'),all:!!r.all};
  return o.theme.length||o.link.length||o.chat.length||o.room.length?o:null;
}
function roomLinkNorm(u){ return String(u||'').trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//,'').replace(/^www\./,'').replace(/[?#].*$/,'').replace(/\/+$/,''); }
function roomWordNorm(s){ return String(s||'').toLowerCase().replace(/\s+/g,''); }
function avRoomRank(x,room,theme){
  const r=avRules(x); if(!r) return 0;
  room=room||{};
  const u=roomLinkNorm(room.url);
  const hit=(t,L)=>{ const T=roomWordNorm(t); return !!T&&L.some(w=>{ const k=roomWordNorm(w); return k&&T.indexOf(k)>=0; }); };
  const m={
    theme:!!theme&&r.theme.indexOf(theme)>=0,
    link:!!u&&r.link.some(v=>{ const k=roomLinkNorm(v); if(!k) return false; if(u===k||u.indexOf(k+'/')===0) return true;
      const id=(/[0-9a-z_-]{16,}$/i.exec(k)||[])[0]; return !!(id&&u.split('/').indexOf(id)>=0); }),
    room:hit(room.room,r.room), chat:hit(room.chat,r.chat)};
  /* '모두 맞으면': 적어 둔 조건이 다 맞아야 */
  if(r.all&&!AV_KEYS.filter(k=>r[k].length).every(k=>m[k])) return 0;
  const O=avOrder(); let v=0;
  O.forEach((k,i)=>{ if(m[k]) v+=1<<(O.length-1-i); });   /* 앞선 조건이 맞은 쪽이 이긴다 (같으면 다음 조건으로) */
  return v;
}
/* 이 글(doc)에서 이 프로필이 쓸 프사 에셋 */
function avFor(c,doc){
  if(!c) return '';
  /* 이 글에서 직접 고른 프사가 있으면 그것 (방 연결보다 먼저) */
  const pk=doc&&doc.avPick&&c.id?doc.avPick[c.id]:'';
  if(pk&&avList(c).some(x=>x.a===pk)) return pk;
  const room=doc&&doc.room, theme=doc&&doc.theme;
  if(theme||(room&&(room.url||room.chat||room.room))){
    let best=null,bs=0;
    avList(c).forEach(x=>{ const v=avRoomRank(x,room,theme); if(v>bs){ bs=v; best=x; } });
    if(best) return best.a;
  }
  return c.avatar||'';
}
/* 프사 연결 설정 창: 테마 · 방 링크 · 방제 · 채팅 제목 — 우선순위 순서대로. 넘겨받은 방이면 '지금 방' 단추로 바로 넣기 */
function avRoomEdit(o,x,changed){
  const r=avRules(x)||{theme:[],link:[],chat:[],room:[]};
  const room=(typeof S!=='undefined'&&S.doc&&S.doc.room)||null, curTh=typeof S!=='undefined'&&S.doc?S.doc.theme:'';
  let order=avOrder();
  const body=el('div','avr');
  const head=el('div','avr-h'); head.innerHTML='<img alt="" src="'+Assets.url(x.a)+'">';
  head.appendChild(el('p','hint','맞는 글에서는 이 사진을 씁니다.'));
  body.appendChild(head);
  /* 조건을 두 가지 이상 적으면: 하나라도 / 모두 */
  let mode=r.all?'and':'or';
  const mw=UI.fld('조건',UI.seg([['or','하나라도 맞으면'],['and','모두 맞으면']],mode,v=>{ mode=v; }));
  body.appendChild(mw);
  /* 우선순위: 눌러서 한 칸 앞으로 */
  const ow=el('div','avr-o'); ow.appendChild(el('b',null,'우선순위'));
  const oc=el('div','chips'); ow.appendChild(oc); body.appendChild(ow);
  const fw=el('div','avr-fs'); body.appendChild(fw);
  const F={};
  /* 테마: 칩으로 켜고 끄기 */
  { const sel=new Set(r.theme); const w=el('div','avr-f'); w.appendChild(el('b',null,'테마'));
    const cs=el('div','chips avr-th');
    Themes.all().forEach(t=>{ const b=el('button','chip'+(sel.has(t.id)?' on':''),esc(t.name)); b.title=t.id===curTh?'지금 테마':'';
      on(b,'click',()=>{ if(sel.has(t.id)) sel.delete(t.id); else sel.add(t.id); b.classList.toggle('on',sel.has(t.id)); }); cs.appendChild(b); });
    w.appendChild(cs); F.theme={w:w,get:()=>Array.from(sel)}; }
  const area=(k,label,ph,cur)=>{
    const t=UI.text(r[k].join('\n'),()=>{},{area:true,rows:1,ph:ph});
    const w=el('div','avr-f'); w.appendChild(el('b',null,label)); w.appendChild(t);
    if(cur){ const b=UI.btn('지금 방: '+esc(String(cur).slice(0,40)),()=>{ const L=t.value.split('\n').map(v=>v.trim()).filter(Boolean); if(L.indexOf(cur)<0) L.push(cur); t.value=L.join('\n'); },'ghost sm'); b.classList.add('avr-cur'); w.appendChild(b); }
    F[k]={w:w,get:()=>t.value.split(/\n/).map(v=>v.trim()).filter(Boolean)};
  };
  area('link','방 링크','「이 방 링크 복사」로 복사한 주소',room&&room.url);
  area('room','방제','방제에 든 말',room&&room.room);
  area('chat','채팅 제목','채팅 제목에 든 말',room&&room.chat);
  const draw=()=>{
    oc.innerHTML='';
    order.forEach((k,i)=>{ const b=el('button','chip',(i+1)+'. '+AV_LABEL[k]); b.title=i?'눌러서 앞으로':'';
      on(b,'click',()=>{ if(!i) return; order.splice(i,1); order.splice(i-1,0,k); draw(); }); oc.appendChild(b); });
    order.forEach(k=>fw.appendChild(F[k].w));
  };
  draw();
  const kinds=()=>AV_KEYS.filter(k=>F[k].get().length).length;
  const syncM=()=>{ mw.hidden=kinds()<2; };
  on(body,'input',syncM); on(body,'click',()=>setTimeout(syncM,0)); syncM();
  Modal.open({title:'프사 연결',body:body,cls:'small',buttons:[{t:'취소'},{t:'저장',pri:true,fn:()=>{
    const nr={}; AV_KEYS.forEach(k=>{ nr[k]=F[k].get(); }); if(mode==='and'&&kinds()>=2) nr.all=true;
    if(order.join(',')!==avOrder().join(',')) Set_.set('avOrder',order.join(','));
    const L=avList(o); const y=L.find(v=>v.a===x.a); if(!y) return;
    if(AV_KEYS.some(k=>nr[k].length)) y.r=nr; else delete y.r;
    o.avatars=L; changed&&changed(); if(typeof scheduleRender==='function') scheduleRender();
    toast(y.r?'프사를 연결했습니다':'연결을 풀었습니다');
  }}]});
}
function avAdd(o,a,s,k){ const L=avList(o); if(!L.some(x=>x.a===a)) L.push(k?{a:a,s:s||'',k:k}:{a:a,s:s||''}); o.avatars=L; o.avatar=a; o.avatarSrc=s||''; }
function avUse(o,a){ const x=avList(o).find(v=>v.a===a); if(!x) return; o.avatars=avList(o); o.avatar=x.a; o.avatarSrc=x.s; }
function avDel(o,a){ const L=avList(o).filter(x=>x.a!==a); o.avatars=L; if(o.avatar===a){ o.avatar=L[0]?L[0].a:''; o.avatarSrc=L[0]?L[0].s:''; } }
function avSwap(o,oldA,newA,k){ const L=avList(o); const x=L.find(v=>v.a===oldA); if(x){ x.a=newA; if(k) x.k=k; } else L.push(k?{a:newA,s:'',k:k}:{a:newA,s:''}); o.avatars=L; if(o.avatar===oldA||!o.avatar) o.avatar=newA; }
/* [v37 앱 요청] 프사 다시 고치기: 자르기 전 사진이 있으면 지난번 배치(돌리기 · 뒤집기 · 틀)에서 시작, 프사 모양(동그라미 · 둥근 네모)대로 흰 점선 가이드 */
function avCropOpts(o,shape,title){
  const cur=avList(o).find(x=>x.a===o.avatar), src=Assets.url(o.avatarSrc)?o.avatarSrc:'';
  return {aspect:1,maxSide:512,prof:true,title:title,start:src&&cur&&cur.k?cur.k:null,guide:shape==='circle'?'circle':shape==='round'?'round':null};
}
function avGuide(shape){ return shape==='circle'?'circle':shape==='round'?'round':null; }
/* 프사 모음 줄: 눌러서 쓸 사진 고르기 · ＋ 더 올리기 · ✕ 빼기. changed() 는 바꾼 뒤 부른다 */
function avGallery(o,opt){
  opt=opt||{};
  const w=el('div','avg'), L=avList(o);
  const shape=({circle:'50%',round:'28%',square:'6px'})[opt.shape]||'50%';
  L.forEach(function(x){
    const b=el('button','avg-it'+(x.a===o.avatar?' on':'')); b.title=x.a===o.avatar?'지금 쓰는 프사':'이 프사로 바꾸기'; b.setAttribute('aria-label',b.title);
    b.innerHTML='<img alt="" src="'+Assets.url(x.a)+'">'; $('img',b).style.borderRadius=shape;
    on(b,'click',e=>{ if(e.target.closest('.x')) return; if(x.a===o.avatar) return; avUse(o,x.a); opt.changed&&opt.changed(); });
    /* 설정(톱니): 프사 연결 설정 · 지우기 — 방에 연결된 프사는 톱니에 점 */
    { const canDel=L.length>1||opt.allowEmpty, linked=!!avRules(x);
      const d=el('span','x avg-set'+(linked?' on':''),ico('gear',11)); d.title=linked?'프사 설정 — 연결됨':'프사 설정'; d.setAttribute('aria-label',d.title); d.setAttribute('role','button');
      on(d,'click',async e=>{ e.stopPropagation();
        const v=await Modal.choice('프사 설정',linked?'연결돼 있는 프사예요.':'',[{t:'프사 연결',d:'테마 · 방 링크 · 방제 · 채팅 제목',v:'link'}].concat(canDel?[{t:'지우기',d:'목록에서만 빠지고, 다른 곳에 쓴 사진은 그대로',v:'del'}]:[]));
        if(v==='link') avRoomEdit(o,x,opt.changed);
        else if(v==='del'){ if(!(await Modal.confirm('프사 지우기',(o.name||'이 캐릭터')+'의 이 프사를 지울까요?','지우기'))) return; avDel(o,x.a); opt.changed&&opt.changed(); } });
      b.appendChild(d); }
    if(avRules(x)) b.classList.add('linked');
    w.appendChild(b);
  });
  const add=el('button','avg-add','＋'); add.title='프사 더 올리기'; add.setAttribute('aria-label','프사 더 올리기');
  on(add,'click',async()=>{ let src='',k=null; const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,prof:true,guide:avGuide(opt.shape),title:(o.name||'캐릭터')+' 프로필 사진 더하기',onSource:(v,kk)=>{ src=v; k=kk; }}); if(!id) return; avAdd(o,id,src,k); opt.changed&&opt.changed(); });
  w.appendChild(add);
  return w;
}
/* 기존 프로필 찾기: 이름 · 다른 이름으로 검색해 하나 고른다 (exceptId 는 목록에서 뺌) */
function pickProfile(exceptId,q0){
  return new Promise(function(res){
    let done=false;
    const body=el('div','pp');
    const q=el('input','tx pp-q'); q.type='search'; q.placeholder='이름 · 다른 이름으로 찾기'; q.value=q0||'';
    const list=el('div','pp-list');
    const draw=function(){
      list.innerHTML='';
      const k=norm(q.value);
      const L=Chars.list().filter(c=>c.id!==exceptId&&(!k||[c.name].concat(c.aliases||[]).some(n=>norm(n).indexOf(k)>=0)));
      if(!L.length){ list.appendChild(el('div','hint',k?'찾는 프로필이 없습니다':'프로필이 없습니다')); return; }
      L.forEach(function(c){
        const b=el('button','pp-it');
        const av=el('span','av'); av.style.background=c.color||tintFor(c.name);
        if(c.avatar&&Assets.url(c.avatar)) av.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else av.textContent=initials(c.name||'?');
        b.appendChild(av);
        const tx=el('span','tx2'); tx.appendChild(el('b',null,esc(c.name||'이름 없음')));
        if((c.aliases||[]).length) tx.appendChild(el('small',null,esc(c.aliases.join(', '))));
        b.appendChild(tx);
        on(b,'click',()=>{ done=true; M.close(); res(c); });
        list.appendChild(b);
      });
    };
    on(q,'input',draw);
    body.appendChild(q); body.appendChild(list);
    const M=Modal.open({title:'기존 프로필과 연동',body:body,cls:'small',buttons:[{t:'취소'}],onClose:()=>{ if(!done) res(null); }});
    draw(); setTimeout(()=>{ try{ q.focus(); }catch(e){} },60);
  });
}
/* 문단 화자 고르기: 프로필을 이름 · 다른 이름으로 찾아 붙이거나, 찾는 이름으로 새 프로필을 만든다.
   검색어가 없으면 이 글에 나온 화자만 빠르게 (프로필 전체를 늘어놓지 않음). -> 이름 | '' (화자 없음) | null (취소) */
function pickSpeaker(sub,cur,docNames){
  return new Promise(function(res){
    let done=false;
    const fin=v=>{ if(done) return; done=true; M.close(); res(v); };
    const body=el('div','pp');
    if(sub) body.appendChild(el('div','hint pp-sub',esc(sub)));
    const q=el('input','tx pp-q'); q.type='search'; q.placeholder='프로필 찾기 — 이름 · 다른 이름';
    const list=el('div','pp-list');
    let drawFd=()=>false;
    const row=function(name,c,note){
      const b=el('button','pp-it'+(cur&&norm(cur)===norm(name)?' on':''));
      const av=el('span','av'); av.style.background=(c&&c.color)||tintFor(name);
      if(c&&c.avatar&&Assets.url(c.avatar)) av.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else av.textContent=initials(name||'?');
      b.appendChild(av);
      const tx=el('span','tx2'); tx.appendChild(el('b',null,esc(name)));
      const sm=note||(c&&(c.aliases||[]).length?c.aliases.join(', '):'');
      if(sm) tx.appendChild(el('small',null,esc(sm)));
      b.appendChild(tx);
      on(b,'click',()=>fin(name));
      list.appendChild(b);
    };
    const draw=function(){
      list.innerHTML='';
      const k=norm(q.value);
      if(!k&&drawFd());
      else if(!k){
        /* 이 글에 나온 화자 (프로필이 있으면 그 사진 · 색) */
        const seen=new Set(), L=[];
        (docNames||[]).forEach(n=>{ const c=Chars.find(n), nm=c?c.name:n; if(nm&&!seen.has(norm(nm))){ seen.add(norm(nm)); L.push([nm,c]); } });
        if(L.length){ list.appendChild(el('div','pp-h','이 글의 화자')); L.slice(0,12).forEach(x=>row(x[0],x[1])); }
        else list.appendChild(el('div','hint','이름을 적어 프로필을 찾으세요'));
      }else{
        const L=Chars.list().filter(c=>[c.name].concat(c.aliases||[]).some(n=>norm(n).indexOf(k)>=0));
        L.slice(0,30).forEach(c=>{
          /* 다른 이름으로 찾았으면 그 이름 그대로도 고를 수 있게 */
          const al=(c.aliases||[]).find(a=>norm(a).indexOf(k)>=0&&norm(c.name).indexOf(k)<0);
          row(c.name,c);
          if(al) row(al,c,c.name+' 의 다른 이름');
        });
        /* 프로필은 없지만 이 글에 나온 화자도 */
        const seen=new Set(L.map(c=>norm(c.name))), D=[];
        (docNames||[]).forEach(n=>{ if(n&&!Chars.find(n)&&norm(n).indexOf(k)>=0&&!seen.has(norm(n))){ seen.add(norm(n)); D.push(n); } });
        D.slice(0,12).forEach(n=>row(n,null,'이 글의 화자 (프로필 없음)'));
        if(!L.length&&!D.length) list.appendChild(el('div','hint','찾는 프로필이 없습니다 — 아래에서 새 프로필로 만들 수 있어요'));
      }
      nb.textContent=q.value.trim()?'＋ 「'+q.value.trim()+'」 새 프로필':'＋ 새 프로필';
    };
    const foot=el('div','pp-foot');
    const nb=el('button','btn pp-new','＋ 새 프로필');
    on(nb,'click',async()=>{
      let n=q.value.trim();
      if(!n){ n=await Modal.prompt('새 프로필 이름','',''); n=String(n||'').trim(); if(!n) return; }
      if(!Chars.find(n)) Chars.add({name:n});
      fin(n);
      PCache.k=''; refreshPanes(['settings']);
      setTimeout(()=>{ if(typeof openProfile==='function') openProfile(n); },80);
    });
    const none=el('button','btn ghost','화자 없음'); on(none,'click',()=>fin(''));
    foot.appendChild(nb); foot.appendChild(none);
    on(q,'input',draw);
    on(q,'keydown',e=>{ if(e.key==='Enter'){ const f=$('.pp-it',list); if(f) f.click(); } });
    /* 즐겨찾기 프로필: 검색 칸 아래 작은 알약 — 누르면 바로 그 화자 */
    const favs=Chars.list().filter(c=>c.fav&&c.name);
    let fw=null;
    if(favs.length){
      fw=el('div','pp-favs');
      favs.forEach(function(c){
        const f=el('button','pp-fav'+(cur&&norm(cur)===norm(c.name)?' on':''));
        const av=el('span','av'); av.style.background=c.color||tintFor(c.name);
        if(c.avatar&&Assets.url(c.avatar)) av.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else av.textContent=initials(c.name);
        f.appendChild(av); f.appendChild(el('span','n',esc(c.name))); f.title=c.name+' (즐겨찾기)';
        on(f,'click',()=>fin(c.name));
        fw.appendChild(f);
      });
    }
    /* 폴더 알약: 누르면 그 폴더의 프로필 (찾기 칸이 비어 있을 때) */
    const FL=charFolders(); let fd='', fr=null;
    if(FL.length){
      fr=el('div','pp-fd');
      FL.forEach(function(f){ const b=el('button','cf',esc(f)); on(b,'click',()=>{ fd=fd===f?'':f; $$('.cf',fr).forEach(x=>x.classList.toggle('on',x===b&&!!fd)); q.value=''; draw(); }); fr.appendChild(b); });
    }
    drawFd=function(){ if(!fd) return false; list.appendChild(el('div','pp-h',esc(fd)+' 폴더'));
      const L=Chars.list().filter(c=>c.folder===fd&&c.name); L.forEach(c=>row(c.name,c)); if(!L.length) list.appendChild(el('div','hint','이 폴더에 프로필이 없습니다')); return true; };
    body.appendChild(q); if(fw) body.appendChild(fw); if(fr) body.appendChild(fr); body.appendChild(list); body.appendChild(foot);
    const M=Modal.open({title:'누구의 말인가요?',body:body,cls:'small',buttons:[{t:'취소'}],onClose:()=>{ if(!done){ done=true; res(null); } }});
    draw(); setTimeout(()=>{ try{ q.focus(); }catch(e){} },60);
  });
}
/* 이름들을 그 프로필의 다른 이름으로 더한다 */
async function linkNames(t,names){
  const al=(t.aliases||[]).slice();
  names.forEach(function(n){ n=String(n||'').trim(); if(n&&norm(n)!==norm(t.name)&&!al.some(a=>norm(a)===norm(n))) al.push(n); });
  t.aliases=al; await Chars.save(t); return t;
}
/* ---------- 설정 ---------- */
let charOpen=null, charQ='', charFold='', charPick=null, charPickTo=null;   /* charFold: '' 전체 · NOF 폴더 없음 · 폴더 이름 / charPick: 골라서 옮길 프로필 id */
/* 프로필 폴더: 폴더 이름 목록은 설정에(빈 폴더도 남게), 프로필마다 c.folder */
const NOF='\u0001', NEWF='\u0002';
function charFolders(){ const L=(Settings.charFolders||[]).slice(); Chars.list().forEach(c=>{ if(c.folder&&L.indexOf(c.folder)<0) L.push(c.folder); }); return L; }
async function newCharFolder(){
  let n=await Modal.prompt('새 폴더 이름','','예: 로판 · 현대물'); n=String(n||'').trim().slice(0,30); if(!n) return '';
  const L=(Settings.charFolders||[]).slice(); if(L.indexOf(n)<0){ L.push(n); Set_.set('charFolders',L); }
  return n;
}
function folderOpts(){ return [{v:'',l:'폴더 없음'}].concat(charFolders().map(f=>({v:f,l:f}))).concat([{v:NEWF,l:'＋ 새 폴더…'}]); }
async function setCharFolder(ids,f){
  if(f===NEWF){ f=await newCharFolder(); if(!f) return false; }
  for(const id of ids){ const c=Chars.map[id]; if(!c) continue; if(f) c.folder=f; else delete c.folder; await Chars.save(c); }
  return true;
}   /* 설정 → 캐릭터: 펼쳐 고치는 카드 */
function paneSettings(){
  const p=$('#paneSettings'); if(!p) return;
  const keep=$('#railScroll').scrollTop;
  p.innerHTML='';
  /* 캐릭터 */
  const g=UI.grp('캐릭터 · 프로필<span class="sp"></span><small>'+Chars.list().length+'명</small>',{fold:true,open:true,key:'chars'});
  g.body.appendChild(el('p','grp-d','이름(또는 다른 이름)이 글에 화자로 나오면 이 사진과 색이 자동으로 들어갑니다. <b>나</b>로 정하면 채팅 · 스레드에서 오른쪽에 섭니다.'));
  /* 프로필 카드 2열: 프사 + 이름(그 색으로) — 오른쪽 끝 수정 단추를 누르면 그 카드만 펼쳐 고친다 */
  const list=el('div','clist');
  /* 폴더: [전체] [폴더…] [폴더 없음] [＋ 폴더] — 고른 폴더의 프로필만 */
  const FL=charFolders();
  if(charFold&&charFold!==NOF&&FL.indexOf(charFold)<0) charFold='';
  const inF=c=>!charFold||(charFold===NOF?!c.folder:c.folder===charFold);
  { const fr=el('div','cfold');
    /* 고른 폴더 알약 안의 작은 단추: 이름 바꾸기 · 지우기 */
    const folderActs=function(g){
      const rn=el('button','cfi',ico('pen',13)); rn.title='폴더 이름 바꾸기'; rn.setAttribute('aria-label','폴더 이름 바꾸기');
      on(rn,'click',async()=>{ const old=charFold; let n=await Modal.prompt('폴더 이름 바꾸기',old,''); n=String(n||'').trim().slice(0,30); if(!n||n===old) return;
        Set_.set('charFolders',charFolders().map(f=>f===old?n:f).filter((f,i,a)=>a.indexOf(f)===i));
        for(const c of Chars.list()) if(c.folder===old){ c.folder=n; await Chars.save(c); }
        charFold=n; paneSettings(); });
      const dl=el('button','cfi del',ico('trash',13)); dl.title='폴더 지우기'; dl.setAttribute('aria-label','폴더 지우기');
      on(dl,'click',async()=>{ const old=charFold; if(!(await Modal.confirm('폴더 지우기','‘'+old+'’ 폴더를 지웁니다. 안에 있던 프로필은 지워지지 않고 ‘폴더 없음’으로 갑니다.','지우기'))) return;
        Set_.set('charFolders',charFolders().filter(f=>f!==old));
        for(const c of Chars.list()) if(c.folder===old){ delete c.folder; await Chars.save(c); }
        charFold=''; paneSettings(); });
      g.appendChild(rn); g.appendChild(dl);
    };
    const chip=(v,label,n)=>{ const b=el('button','cf'+(charFold===v?' on':''),esc(label)+(n!=null?' <small>'+n+'</small>':'')); on(b,'click',()=>{ charFold=v; paneSettings(); });
      if(charFold===v&&v&&v!==NOF){ const g=el('span','cf-grp'); g.appendChild(b); folderActs(g); fr.appendChild(g); } else fr.appendChild(b); };
    if(FL.length){
      chip('','전체',Chars.list().length);
      FL.forEach(f=>chip(f,f,Chars.list().filter(c=>c.folder===f).length));
      chip(NOF,'폴더 없음',Chars.list().filter(c=>!c.folder).length);
    }
    const nf=el('button','cf add','＋ 폴더'); nf.title='새 폴더 만들기';
    on(nf,'click',async()=>{ const n=await newCharFolder(); if(!n) return; if(charPick) charPickTo=n; else charFold=n; paneSettings(); });
    fr.appendChild(nf);
    g.body.appendChild(fr);
  }
  /* 즐겨찾기 먼저 (그 안에서는 원래 차례) */
  Chars.list().slice().sort((a,b)=>(b.fav?1:0)-(a.fav?1:0)).filter(c=>inF(c)||c.id===charOpen).forEach(function(c){
    const avOf=n=>{ n.style.background=c.color||tintFor(c.name); if(c.avatar&&Assets.url(c.avatar)) n.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else n.textContent=initials(c.name||'?'); if(c.shape) n.style.borderRadius=({circle:'50%',round:'28%',square:'7px'})[c.shape]; };
    if(charOpen!==c.id){
      const cd=el('div','ccard'); cd.setAttribute('data-c',c.id);
      const av=el('span','av'); avOf(av); cd.appendChild(av);
      const nm=el('span','nm',esc(c.name||'이름 없음')); nm.style.color=c.color||tintFor(c.name);
      cd.appendChild(nm);
      if(c.role==='user') cd.appendChild(el('span','me','나'));
      const fv=el('button','fv'+(c.fav?' on':''),'★'); fv.title=c.fav?'즐겨찾기 빼기':'즐겨찾기 — 화자 고를 때 맨 위에'; fv.setAttribute('aria-label',(c.name||'캐릭터')+' 즐겨찾기'); fv.setAttribute('aria-pressed',!!c.fav);
      on(fv,'click',e=>{ e.stopPropagation(); c.fav=!c.fav; Chars.save(c); paneSettings(); });
      cd.appendChild(fv);
      const ed=el('button','ed',ico('pen',15)); ed.title='수정'; ed.setAttribute('aria-label',(c.name||'캐릭터')+' 수정');
      cd.appendChild(ed);
      if(c.folder&&!charFold) cd.title=c.folder+' 폴더';
      if(charPick){ cd.classList.add('pk'); if(charPick.has(c.id)) cd.classList.add('pk-on');
        on(cd,'click',e=>{ e.stopPropagation(); if(charPick.has(c.id)) charPick.delete(c.id); else charPick.add(c.id); cd.classList.toggle('pk-on',charPick.has(c.id));
          const pn=$('#paneSettings .fpick-n'); if(pn) pn.textContent=charPick.size+'명 고름'; });
        list.appendChild(cd); return; }
      /* 모바일: 칸이 좁아 펼쳐 고치기가 번거롭다 — 미리보기에서 이름을 눌렀을 때와 같은 프로필 창으로 */
      on(cd,'click',()=>{ if(innerWidth<=860&&typeof openProfile==='function'){ openProfile(c.name||'새 캐릭터',c.name,{c:c}); return; }
        charOpen=c.id; paneSettings(); const n=$('#paneSettings .citem.open'); if(n) n.scrollIntoView({block:'nearest',behavior:'smooth'}); });
      list.appendChild(cd);
      return;
    }
    const it=el('div','citem open'); it.setAttribute('data-c',c.id);
    const av=el('button','av'); av.style.background=c.color||tintFor(c.name);
    if(c.avatar&&Assets.url(c.avatar)) av.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else av.textContent=initials(c.name||'?');
    av.title='프로필 사진 바꾸기';
    if(c.shape) av.style.borderRadius=({circle:'50%',round:'28%',square:'7px'})[c.shape];
    on(av,'click',async()=>{ let src='',k=null; const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,title:(c.name||'캐릭터')+' 프로필 사진',prof:true,guide:avGuide(c.shape||TH().sp.shape),onSource:(x,kk)=>{ src=x; k=kk; }}); if(!id) return; avAdd(c,id,src,k); await Chars.save(c); paneSettings(); scheduleRender(); });
    it.appendChild(av);
    if(c.avatar&&Assets.url(c.avatar)){
      /* 이미 올린 프사 다시 고치기 */
      const fx=el('button','av-fix','✂'); fx.title='프로필 사진 고치기'; fx.setAttribute('aria-label','프로필 사진 고치기');
      on(fx,'click',async()=>{ const u=Assets.url(c.avatarSrc)||Assets.url(c.avatar); const r=await Crop.open(u,avCropOpts(c,c.shape||TH().sp.shape,(c.name||'캐릭터')+' 프로필 사진 고치기')); if(!r) return;
        const nid=await Assets.add(r.data,{w:r.w,h:r.h}); avSwap(c,c.avatar,nid,Assets.url(c.avatarSrc)?r.crop:null); await Chars.save(c); paneSettings(); scheduleRender(); });
      it.appendChild(fx);
    }
    const mid=el('div','mid');
    const nm=UI.text(c.name,v=>{ c.name=v.trim(); Chars.save(c); scheduleRender(); paneContentList(); },{ph:'이름'});
    const al=UI.text((c.aliases||[]).join(', '),v=>{ c.aliases=v.split(/[,，]/).map(x=>x.trim()).filter(Boolean); Chars.save(c); scheduleRender(); },{ph:'다른 이름 (쉼표로)'});
    mid.appendChild(nm); mid.appendChild(al);
    const r=el('div','row');
    r.appendChild(UI.seg([['char','캐릭터'],['user','나']],c.role||'char',v=>{ c.role=v; Chars.save(c); scheduleRender(); }));
    const shp=UI.seg([['','기본'],['circle','●'],['round','▢'],['square','■']],c.shape||'',v=>{ c.shape=v; Chars.save(c); scheduleRender(); paneSettings(); });
    shp.title='프사 모양 (테마대로 · 동그라미 · 둥근 네모 · 네모)'; shp.classList.add('shape-seg');
    r.appendChild(el('span','sp'));
    r.appendChild(UI.color(c.color&&TINTS.indexOf(c.color)<0?c.color:'',v=>{ c.color=v; Chars.save(c); scheduleRender(); },{allowEmpty:true,top:()=>c.avatar&&Assets.url(c.avatar)?{label:'프사 색',colors:()=>imagePalette(Assets.url(c.avatar),10)}:null}));
    mid.appendChild(r);
    /* ‘모양’ 자리: 다른 이름 그대로 사용 (기본 켬) — 글에 다른 이름으로 나와도 그 이름 그대로, 프사 · 색만 이 프로필 */
    const r2=el('div','row wrap');
    const kc=el('label','chk'); const cb=el('input'); cb.type='checkbox'; cb.checked=c.keepAlias!==false;
    on(cb,'change',()=>{ c.keepAlias=cb.checked; Chars.save(c); PCache.k=''; scheduleRender(); });
    kc.appendChild(cb); kc.appendChild(el('span',null,'다른 이름 그대로 사용'));
    kc.title='켜면 글에 다른 이름(예: 별명)으로 나와도 그 이름 그대로 씁니다. 끄면 프로필 이름으로 바꿔 씁니다.';
    r2.appendChild(kc); r2.appendChild(el('span','sp')); r2.appendChild(shp); mid.appendChild(r2);
    /* 폴더 */
    { const rf=el('div','row'); rf.appendChild(el('span','lbl-s','폴더'));
      const fs=UI.select(folderOpts(),c.folder||'',async v=>{ if(!(await setCharFolder([c.id],v))){ fs.value=c.folder||''; return; } paneSettings(); });
      fs.classList.add('c-fsel'); rf.appendChild(fs); mid.appendChild(rf); }
    /* 프사 모음: 여러 장 올려 두고 눌러서 바꿔 쓰기 */
    const rg=el('div','row avg-row'); rg.appendChild(el('span','lbl-s','프사'));
    rg.appendChild(avGallery(c,{shape:c.shape,changed:async()=>{ await Chars.save(c); PCache.k=''; paneSettings(); scheduleRender(); }}));
    mid.appendChild(rg);
    /* 기존 프로필과 연동: 이 카드의 이름들을 다른 프로필의 다른 이름으로 합친다 */
    if(Chars.list().length>1){
      const r3=el('div','row');
      r3.appendChild(UI.btn('기존 프로필과 연동',async()=>{
        const names=[c.name].concat(c.aliases||[]).filter(n=>n&&n!=='새 캐릭터');
        const t=await pickProfile(c.id,''); if(!t) return;
        if(!names.length){ toast('이 카드에 이름을 먼저 적어 주세요','warn'); return; }
        if(!(await Modal.confirm('기존 프로필과 연동','‘'+names.join(', ')+'’ 를 ‘'+t.name+'’ 의 다른 이름으로 합칩니다. 이 카드는 없어지고 ‘'+t.name+'’ 의 프사 · 색을 씁니다.','연동'))) return;
        await linkNames(t,names); await Chars.remove(c.id); charOpen=t.id;
        PCache.k=''; paneSettings(); scheduleRender(); toast('‘'+t.name+'’ 프로필과 연동했습니다');
      },'ghost sm'));
      mid.appendChild(r3);
    }
    it.appendChild(mid);
    const side=el('div','cside');
    const fold=el('button','btn ico',ico('up',15)); fold.title='접기'; fold.setAttribute('aria-label','접기');
    on(fold,'click',()=>{ charOpen=null; paneSettings(); });
    const x=el('button','btn ico',gico('x','✕')); x.title='지우기';
    on(x,'click',async()=>{ if(await Modal.confirm('캐릭터 지우기',(c.name||'이 캐릭터')+'를 지웁니다.','지우기')){ await Chars.remove(c.id); if(charOpen===c.id) charOpen=null; paneSettings(); scheduleRender(); } });
    const fv=el('button','btn ico fv'+(c.fav?' on':''),'★'); fv.title=c.fav?'즐겨찾기 빼기':'즐겨찾기 — 화자 고를 때 맨 위에'; fv.setAttribute('aria-pressed',!!c.fav);
    on(fv,'click',()=>{ c.fav=!c.fav; Chars.save(c); paneSettings(); });
    side.appendChild(fold); side.appendChild(fv); side.appendChild(x);
    it.appendChild(side);
    list.appendChild(it);
  });
  /* 찾기: 이름 · 다른 이름 */
  if(Chars.list().length>1){
    const sq=el('input','tx c-q'); sq.type='search'; sq.placeholder='이름 · 다른 이름으로 찾기'; sq.value=charQ; sq.setAttribute('aria-label','캐릭터 찾기');
    const apply=()=>{ charQ=sq.value; const k=norm(charQ);
      $$('[data-c]',list).forEach(n=>{ const c=Chars.map[n.getAttribute('data-c')]; n.style.display=!k||!c||[c.name].concat(c.aliases||[]).some(x=>norm(x).indexOf(k)>=0)?'':'none'; }); };
    on(sq,'input',apply); apply();
    g.body.appendChild(sq);
  }
  /* 5줄만 보이고 그 안에서 굴린다 */
  const lsc=el('div','clist-sc'); lsc.appendChild(list);
  g.body.appendChild(lsc);
  const add=el('div','row'); add.style.marginTop='8px';
  add.appendChild(UI.btn('＋ 캐릭터 더하기',()=>{ const c=Chars.add({name:'새 캐릭터',force:true}); if(charFold&&charFold!==NOF){ c.folder=charFold; Chars.save(c); } charOpen=c.id; paneSettings(); },'ghost'));
  /* 골라서 폴더로: 카드를 눌러 고른 뒤 한꺼번에 옮긴다 */
  if(charPick){
    const pb=el('div','row fpick');
    pb.appendChild(el('span','fpick-n',charPick.size+'명 고름'));
    const FL2=charFolders();
    if(charPickTo==null||(charPickTo&&FL2.indexOf(charPickTo)<0)) charPickTo=charFold&&charFold!==NOF?charFold:(FL2[0]||NEWF);
    pb.appendChild(el('span','fpick-to','→'));
    const fs=UI.select(folderOpts(),charPickTo,async v=>{
      if(v===NEWF){ const n=await newCharFolder(); if(n) charPickTo=n; paneSettings(); return; }
      charPickTo=v; }); fs.classList.add('c-fsel'); pb.appendChild(fs);
    const pbb=el('div','fpick-b'); pb.appendChild(pbb);
    pbb.appendChild(UI.btn('옮기기',async()=>{ if(!charPick.size){ toast('옮길 프로필을 눌러 고르세요','warn'); return; }
      const n=charPick.size, to=charPickTo; if(!(await setCharFolder(Array.from(charPick),to))) return;
      charPick=null; charPickTo=null; paneSettings(); toast(n+'명을 ‘'+(to||'폴더 없음')+'’ 으로 옮겼습니다'); },'primary sm'));
    pbb.appendChild(UI.btn('그만',()=>{ charPick=null; charPickTo=null; paneSettings(); },'ghost sm'));
    lsc.after(pb);
  }else if(Chars.list().length>1) add.appendChild(UI.btn('골라서 폴더로',()=>{ charPick=new Set(); charPickTo=null; charOpen=null; paneSettings(); },'ghost'));
  const names=parseFor(S.doc).names.filter(n=>!Chars.find(n));
  if(names.length) add.appendChild(UI.btn('글에 나온 이름 '+names.length+'명 등록',()=>{ names.forEach(n=>Chars.add({name:n})); paneSettings(); scheduleRender(); toast(names.length+'명을 등록했습니다'); },'ghost'));
  g.body.appendChild(add);
  p.appendChild(g);

  /* 사진 · 스티커 목록 */
  const gp=UI.grp('미리 골라 둔 사진 · 스티커',{fold:true,key:'lib'});
  ['photos','stickers'].forEach(function(kind){
    gp.body.appendChild(el('div','cp-lbl',kind==='photos'?'사진':'스티커'));
    const grid=el('div','photo-grid'+(kind==='stickers'?' stk':''));
    const a=el('button','add','<b>＋</b>올리기');
    on(a,'click',async()=>{ const fs=await pickFile('image/*',true); for(const f of fs){ let d=await readFile(f); if(kind==='stickers'){ const im=await loadImage(d); d=trimCanvas(toCanvas(im,1600),8).toDataURL('image/png'); } else { const im=await loadImage(d); const c=toCanvas(im,2400); d=canvasOut(c,hasAlpha(c)); } const id=await Assets.add(d,{}); Lib.add(kind,id); } paneSettings(); });
    grid.appendChild(a);
    Lib[kind].forEach(function(id){ const u=Assets.url(id); if(!u) return; const b=el('button'); b.innerHTML='<img alt="" src="'+u+'"><span class="x">'+gico('x','✕')+'</span>'; on($('.x',b),'click',()=>{ Lib.remove(kind,id); paneSettings(); }); grid.appendChild(b); });
    const sc=el('div','lib-sc'), lw=el('div','lib-wrap'); sc.appendChild(grid); lw.appendChild(sc); gp.body.appendChild(lw);   /* 한 줄 다섯 칸 · 세 줄만 보이고 그 안에서 굴린다 */
  });
  p.appendChild(gp);

  /* 저장 */
  const gs=UI.grp('저장');
  gs.body.appendChild(UI.fld('배율',UI.seg([[1,'1×'],[2,'2×'],[3,'3×']],Settings.scale,v=>Set_.set('scale',+v))));
  gs.body.appendChild(UI.fld('파일 형식',UI.seg([['auto','자동'],['png','PNG'],['jpg','JPG']],Settings.fmt||'auto',v=>Set_.set('fmt',v))));
  gs.body.appendChild(el('p','hint','자동: 사진이 든 장(사진 배경 · 판화 · 반쪽 사진 · 글 사이 사진)은 JPG — 사진을 PNG 로 굳히면 파일이 10MB 넘게 커지고 만드는 데 몇 배 걸립니다. 사진 없는 장은 PNG.'));
  /* PC 저장 폴더: 이미지 · 텍스트 따로 — 고르지 않으면 다운로드/먼백업_이미지 · 먼백업_텍스트 (확장앱이 있을 때) */
  if(SaveDir.pc()){
    [['img','이미지 폴더'],['txt','텍스트 폴더']].forEach(function(k){
      const row=el('div','row wrap sv-row'), lab=el('span','sv-where','…');
      SaveDir.where(k[0]).then(w=>{
        lab.textContent=w.label; lab.title=w.k==='dir'?'이 브라우저에서 고른 폴더':w.k==='ext'?'확장앱이 다운로드 폴더 안에 만들어 저장합니다':'확장앱이 없으면 브라우저가 정한 다운로드 폴더로';
        /* 고른 폴더의 쓰기 권한이 끊겼으면(브라우저를 다시 켬 등) 여기서 다시 이어 준다 — 크롬은 이때 ‘방문할 때마다 허용’도 묻는다 */
        if(w.k==='dir'&&w.perm&&w.perm!=='granted'){
          lab.textContent=w.label+' · 권한 끊김';
          row.insertBefore(UI.btn('다시 잇기',async()=>{ const h=await SaveDir.get(k[0]); let r='denied'; try{ r=h?await h.requestPermission({mode:'readwrite'}):'denied'; }catch(e){} toast(r==='granted'?k[1]+'에 다시 바로 저장합니다':'권한을 받지 못했습니다',r==='granted'?'':'warn'); paneSettings(); },'sm'),lab.nextSibling);
        }
      });
      row.appendChild(lab);
      const pk=SaveDir.fsOk()?UI.btn('폴더 고르기',async()=>{ if(await SaveDir.pick(k[0])){ toast(k[1]+'를 정했습니다'); paneSettings(); } },'ghost sm'):null;
      if(pk) row.appendChild(pk);
      SaveDir.get(k[0]).then(h=>{ if(!h) return; if(pk) pk.textContent='바꾸기'; row.appendChild(UI.btn('기본으로',async()=>{ await SaveDir.del(k[0]); paneSettings(); },'ghost sm')); });
      gs.body.appendChild(UI.fld(k[1],row,{stack:true}));
    });
    gs.body.appendChild(el('p','hint','고른 폴더가 없으면 다운로드 폴더 안의 <b>먼백업_이미지</b> · <b>먼백업_텍스트</b> 폴더에 모아 저장합니다(먼백업 확장앱이 깔려 있을 때 — 없으면 브라우저가 정한 다운로드 폴더). 확장앱의 바로 내보내기는 확장 관리 화면에서 고른 폴더를 씁니다.'));
  }
  gs.body.appendChild(UI.fld('기본 테마',UI.select(Themes.all().map(t=>({v:t.id,l:t.name})),Settings.defaultTheme,v=>{ Set_.set('defaultTheme',v); paneTheme(); })));
  p.appendChild(gs);


  /* 백업 */
  p.appendChild(Backup.pane());
  /* 화면 설정: 백업 바로 아래 */
  const gu=UI.grp('화면 설정',{fold:true,key:'app'});
  gu.body.appendChild(UI.fld('어두운 화면',UI.toggle(document.documentElement.classList.contains('dark'),v=>setDark(v))));
  const us=UIScale.get();
  [['fs','메뉴 글자 크기',70,150],['pad','여백',40,180],['btn','단추 크기',70,150]].forEach(function(q){
    gu.body.appendChild(UI.fld(q[1],UI.slider({min:q[2],max:q[3],step:5,value:us[q[0]],def:100,unit:'%',onChange:v=>UIScale.set(q[0],v)})));
  });
  gu.body.appendChild(UI.btn('화면 크기 처음대로',()=>{ UIScale.reset(); paneSettings(); },'ghost sm'));
  gu.body.appendChild(el('div','hint','이 기기에만 저장됩니다 · 먼백업 '+VERSION));
  p.appendChild(gu);
  /* 확장앱 */
  p.appendChild(extPane());
  /* 확장앱이 배운 사이트 규칙 (확장앱이 있거나 배운 것이 있을 때) */
  if(ENV.ext||Bridge.on||SiteRules.list().length) p.appendChild(rulesPane());
  /* 글꼴 */
  const gf=UI.grp('글꼴',{fold:true,key:'fonts'});
  gf.body.appendChild(el('p','grp-d','자주 쓰는 글꼴을 미리 넣어 두었습니다. 필요한 글자 조각만 받아 오므로 가볍습니다. 직접 올린 글꼴은 이 기기(와 백업)에 저장됩니다.'));
  Fonts.options().forEach(function(o){
    if(o.g==='기기') return;
    const f=Fonts.byKey[o.v]; Fonts.ensure(o.v);
    const it=el('div','font-item'); it.style.marginBottom='4px';
    const pv=el('span','pv'); pv.textContent=o.l+' — 다람쥐 헌 쳇바퀴에 타고파'; pv.style.fontFamily=Fonts.stack(o.v);
    it.appendChild(pv); it.appendChild(el('small',null,esc(o.g)));
    if(f.user){ const x=el('button','btn ico',gico('x','✕')); on(x,'click',async()=>{ await Fonts.removeUser(o.v); paneSettings(); }); it.appendChild(x); }
    gf.body.appendChild(it);
  });
  const fr=el('div','row wrap'); fr.style.marginTop='8px';
  fr.appendChild(UI.btn('＋ 글꼴 올리기',async()=>{ const f=await pickFile('.ttf,.otf,.woff,.woff2'); if(!f) return; busy(true,'글꼴을 읽는 중…'); try{ await Fonts.addFile(f); toast('글꼴을 올렸습니다'); paneSettings(); paneStyle(); }catch(e){ toast(e.message||'글꼴을 읽지 못했습니다','warn'); } finally{ busy(false); } }));
  fr.appendChild(UI.btn('글꼴 저작권 보기',()=>showLicenses()));
  gf.body.appendChild(fr);
  p.appendChild(gf);
  $('#railScroll').scrollTop=keep;
}
function showLicenses(){
  const b=el('div','help-b');
  b.appendChild(el('p','hint','먼백업에 미리 넣어 둔 글꼴과 저작권입니다. 글꼴은 웹에서 빨리 쓰도록 글자 범위별 조각(woff2)으로 나눠 두었고, 글꼴 파일 자체를 팔거나 나눠 주는 용도로는 쓸 수 없습니다. 만든 발췌 이미지는 자유롭게 쓰셔도 됩니다.'));
  const seen={};
  Fonts.list.forEach(function(f){
    const L=f.license||{}; const key=L.name+L.holder;
    const d=el('div','lic');
    d.innerHTML='<b>'+esc(f.label)+'</b> — '+esc(L.name||'')+'<br>'+esc(L.holder||'')+(L.note?'<br><span class="hint">'+esc(L.note)+'</span>':'')+(L.url?'<br><a href="'+esc(L.url)+'" target="_blank" rel="noopener">'+esc(L.url)+'</a>':'');
    b.appendChild(d); seen[key]=1;
  });
  const tw=el('div','lic'); tw.innerHTML='<b>Twemoji (이모지 스티커)</b> — 그림 CC-BY 4.0 · 글꼴 파일 SIL OFL 1.1<br>Copyright Twitter, Inc and other contributors<br><a href="https://github.com/jdecked/twemoji" target="_blank" rel="noopener">https://github.com/jdecked/twemoji</a>';
  b.appendChild(tw);
  b.appendChild(el('p','hint','SIL Open Font License 1.1 전문: https://openfontlicense.org — 글꼴을 다시 배포할 때는 이 표기를 함께 남겨 주세요.')).style.marginTop='10px';
  Modal.open({title:'글꼴 저작권',body:b,buttons:[{t:'닫기',pri:true}]});
}
function setDark(v){ document.documentElement.classList.toggle('dark',v); try{ localStorage.setItem('mm.dark',v?'1':'0'); }catch(e){} }

/* 글자 크기 · 장평 한 줄: 둘 중 하나를 누르면 그 아래에 슬라이더가 펼쳐진다 (꾸미기 → 글자 · 옆 도구 ‘글자’ 같은 값) */
function sizeSxRow(after){
  const w=el('div','szx');
  const row=el('div','szx-row'), body=el('div','szx-body');
  const items=[
    {k:'size',l:'글자 크기',get:()=>+TH().text.size,f:v=>v+'px',min:10,max:80,step:1,unit:'px',p:'text.size'},
    {k:'sx',l:'장평',get:()=>+TH().text.sx||100,f:v=>v+'%',min:50,max:150,step:1,unit:'%',p:'text.sx'}
  ];
  const paint=function(){
    row.innerHTML=''; body.innerHTML='';
    items.forEach(function(it){
      const b=el('button','szx-b'+(S.ui.szx===it.k?' on':''),'<span>'+it.l+'</span><b>'+it.f(it.get())+'</b>');
      on(b,'click',()=>{ S.ui.szx=S.ui.szx===it.k?null:it.k; paint(); });
      row.appendChild(b);
      if(S.ui.szx===it.k){
        body.appendChild(UI.slider({min:it.min,max:it.max,step:it.step,value:it.get(),unit:it.unit,
          onReset:()=>{ setOv(it.p,undefined); paint(); if(after) after(); return null; },
          onInput:v=>{ setOv(it.p,+v,true); $('b',b).textContent=it.f(+v); },
          onChange:v=>{ setOv(it.p,+v); $('b',b).textContent=it.f(+v); if(after) after(); }}));
      }
    });
    body.hidden=!S.ui.szx;
  };
  paint();
  w.appendChild(row); w.appendChild(body);
  return w;
}

/* ============================================================
   INSPECTOR — 테마 편집(켰을 때만) · 스티커
   ============================================================ */
function toggleEditTheme(v){
  S.ui.editTheme=v==null?!S.ui.editTheme:!!v;
  if(S.ui.editTheme&&S.ui.guide==null) S.ui.guide=true;
  const b=$('#btnEditTheme'); if(b) b.classList.toggle('on',S.ui.editTheme);
  refreshInspector(); scheduleRender(); paneTheme();
}
function refreshInspector(){
  const r=$('#railR'), box=$('#inspector'); if(!r||!box) return;
  const st=S.ui.sel&&(S.doc.stickers||[]).find(x=>x.id===S.ui.sel);
  const show=!!st||S.ui.editTheme;
  r.hidden=!show;
  document.body.classList.toggle('insp-open',show);
  if(!show){ box.innerHTML=''; if(Preview.page) requestAnimationFrame(()=>{ Preview.fit(); Preview.overlays(); }); return; }
  const keep=box.scrollTop;
  box.innerHTML='';
  if(st) stickerInspector(box,st); else themeEditor(box);
  box.scrollTop=keep;
  if(Preview.page) requestAnimationFrame(()=>{ Preview.fit(); Preview.overlays(); });
}

/* ---------- 스티커 ---------- */
function stickerInspector(box,st){
  const h=el('div','insp-h','<b>스티커</b><em>끌어 옮기기 · 모서리 크기 · 위 손잡이 회전</em>');
  const x=el('button','btn ico',gico('x','✕')); on(x,'click',()=>{ S.ui.sel=null; refreshInspector(); scheduleRender(); }); h.appendChild(x);
  box.appendChild(h);
  const set=(fn,live)=>{ change(()=>fn(st),{hist:!live}); };
  const g=UI.grp('자리');
  const pw=Preview.page?Preview.page.offsetWidth:TH().page.w, ph=Preview.page?Preview.page.offsetHeight:1000;
  const al=el('div','alignbar');
  [['ch','가로 가운데',()=>set(s=>{ s.x=pw/2; })],['cv','세로 가운데',()=>set(s=>{ s.y=ph/2; })],['ch','정가운데',()=>set(s=>{ s.x=pw/2; s.y=ph/2; })]].forEach(function(a,i){
    const b=el('button',null,(i===2?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></svg>':ico(a[0]))+a[1]); on(b,'click',()=>{ a[2](); refreshInspector(); }); al.appendChild(b);
  });
  g.body.appendChild(al);
  UI.form([
    {p:'w',l:'크기',t:'slider',min:12,max:Math.round(pw*1.5),step:1,u:'px'},
    {p:'rot',l:'각도',t:'slider',min:-180,max:180,step:1,u:'°'},
    {p:'op',l:'불투명도',t:'slider',min:.1,max:1,step:.05},
    {p:'x',l:'가로 위치',t:'num'},{p:'y',l:'세로 위치',t:'num'}
  ],p=>p==='op'?(st.op==null?1:st.op):st[p],(p,v,live)=>set(s=>{ s[p]=v; },live),g.body);
  const row=el('div','row wrap'); row.style.marginTop='8px';
  g.body.appendChild(UI.fld('글과 겹칠 때',UI.seg([['front','글 앞에'],['back','글 뒤에']],st.layer||'front',v=>set(s=>{ s.layer=v; }))));
  row.appendChild(UI.btn(ico('flip')+'뒤집기',()=>set(s=>{ s.flip=!s.flip; }),'ghost sm'));
  row.appendChild(UI.btn(ico('up')+'앞으로',()=>set(s=>{ s.z=Date.now(); }),'ghost sm'));
  row.appendChild(UI.btn(ico('down')+'뒤로',()=>set(s=>{ s.z=Math.min.apply(null,S.doc.stickers.map(q=>q.z||0))-1; }),'ghost sm'));
  row.appendChild(UI.btn(ico('copy')+'복제',()=>{ const c=clone(st); c.id='s'+uid(5); c.x+=30; c.y+=30; c.z=Date.now(); change(d=>d.stickers.push(c)); S.ui.sel=c.id; refreshInspector(); },'ghost sm'));
  if(S.pages>1) row.appendChild(UI.select(Array.from({length:S.pages},(_,i)=>({v:i,l:(i+1)+'장에 두기'})),st.page|0,v=>{ set(s=>{ s.page=+v; }); gotoPage(+v); }));
  if(st.fromInl) row.appendChild(UI.btn('자유이동 끄기',()=>{ change(d=>{ d.stickers=d.stickers.filter(q=>q.id!==st.id); d.inl=d.inl||[]; d.inl.push(clone(st.fromInl)); }); S.ui.sel=null; refreshInspector(); toast('글 사이 원래 자리로 되돌렸습니다'); },'ghost sm'));
  row.appendChild(UI.btn(ico('trash')+'지우기',()=>{ change(d=>{ d.stickers=d.stickers.filter(q=>q.id!==st.id); }); S.ui.sel=null; refreshInspector(); },'danger sm'));
  g.body.appendChild(row);
  box.appendChild(g);
  /* 효과: 외곽선이 먼저, 외부광선 · 그림자는 외곽선까지를 한 그림으로 보고 그 바깥에 */
  const fx=st.fx=st.fx||{};
  const ge=UI.grp('효과');
  ge.body.appendChild(el('p','grp-d','외곽선이 가장 먼저 그려지고, 외부광선 · 그림자는 외곽선까지를 한 그림으로 보고 그 바깥에 깔립니다.'));
  const fset=(p,v,live)=>change(()=>{ setPath(fx,p,v); },{hist:!live});
  UI.form([
    {t:'h',l:'외곽선'},
    {p:'ol.on',l:'켜기',t:'toggle'},{p:'ol.w',l:'두께',t:'slider',min:1,max:60,step:1,u:'px',if:g=>g('ol.on')},{p:'ol.c',l:'색',t:'color',alpha:true,if:g=>g('ol.on')},
    {t:'h',l:'외부광선'},
    {p:'gl.on',l:'켜기',t:'toggle'},{p:'gl.s',l:'퍼짐',t:'slider',min:2,max:80,step:1,u:'px',if:g=>g('gl.on')},{p:'gl.c',l:'색',t:'color',if:g=>g('gl.on')},{p:'gl.o',l:'진하기',t:'slider',min:.1,max:1,step:.05,if:g=>g('gl.on')},
    {t:'h',l:'그림자'},
    {p:'sh.on',l:'켜기',t:'toggle'},{p:'sh.x',l:'가로',t:'slider',min:-60,max:60,step:1,u:'px',if:g=>g('sh.on')},{p:'sh.y',l:'세로',t:'slider',min:-60,max:60,step:1,u:'px',if:g=>g('sh.on')},
    {p:'sh.b',l:'흐림',t:'slider',min:0,max:60,step:1,u:'px',if:g=>g('sh.on')},{p:'sh.c',l:'색',t:'color',if:g=>g('sh.on')},{p:'sh.o',l:'진하기',t:'slider',min:.05,max:1,step:.05,if:g=>g('sh.on')}
  ],p=>getPath(fx,p),fset,ge.body);
  box.appendChild(ge);
}

/* ---------- 테마 편집 ---------- */
const PAGE_PRESETS=[[1080,0,'1080 × 자동'],[1080,1350,'4:5'],[1080,1080,'1:1'],[1080,1920,'9:16'],[1200,0,'1200 × 자동'],[1280,1280,'1280 정사각']];
function themeEditor(box){
  const th=TH(), base=Object.assign({builtin:!!BUILTIN_BY[S.doc.theme]},Themes.base(S.doc.theme));
  const h=el('div','insp-h','<b>테마 편집</b><em>'+esc(base.name)+'</em>');
  const x=el('button','btn ico',gico('x','✕')); x.title='테마 편집 끄기'; on(x,'click',()=>toggleEditTheme(false)); h.appendChild(x);
  box.appendChild(h);
  const top=el('div','grp'); top.appendChild(ovNote());
  const sv=el('div','row wrap');
  if(!base.builtin) sv.appendChild(UI.btn('이 테마에 저장',async()=>{ const id=S.doc.theme; await Themes.bake(id,S.doc,S.page); change(d=>dropBaked(d,id)); refreshAll(); toast('저장했습니다'); },'primary sm'));
  sv.appendChild(UI.btn('새 테마로 저장',async()=>{ const n=await Modal.prompt('새 테마 이름',(base.name||'테마')+' 사본'); if(n==null) return; const id=await Themes.saveAs(S.doc.theme,n,S.doc,S.page); change(d=>{ copyThemeDoc(d,d.theme,id); d.theme=id; }); refreshAll(); toast('새 테마를 만들었습니다'); },base.builtin?'primary sm':'ghost sm'));
  sv.appendChild(UI.btn(S.ui.guide?'가이드 끄기':'가이드 보기',()=>{ S.ui.guide=!S.ui.guide; refreshInspector(); scheduleRender(); },S.ui.guide?'on sm':'ghost sm'));
  top.appendChild(sv);
  top.appendChild(el('p','hint','미리보기의 파란 글상자를 끌어 옮기고, 양옆 손잡이로 폭을 바꿉니다. 가운데로 가까이 가면 붙습니다.')).style.marginTop='8px';
  box.appendChild(top);
  const extra=()=>[th.text.color,th.dlg.color,th.nar.color,th.bg.color,th.bg.grad.a,th.bg.grad.b,th.bg.pat.fg,th.bg.pat.bg].filter(Boolean);
  const G=(t,key,open)=>{ const g=UI.grp(t,{fold:true,key:'ed.'+key,open:open}); box.appendChild(g); return g.body; };
  const form=(fields,into)=>UI.form(fields,ovGet,(p,v,live)=>ovSet(p,v,live),into);

  /* 정렬 */
  const ga=G('정렬 · 글상자','align',true);
  ['box',th.box2.on?'box2':null].forEach(function(k,i){
    if(!k) return;
    ga.appendChild(el('div','cp-lbl',i?'두 번째 글상자':'글상자'));
    const al=el('div','alignbar');
    [['chh','가로 가운데','h'],['cv','세로 가운데','v'],['ch','정가운데','both']].forEach(function(a){
      const b=el('button',null,ico(a[0])+a[1]); on(b,'click',()=>centerBox(k,a[2])); al.appendChild(b);
    });
    ga.appendChild(al);
    form([
      {p:k+'.ah',l:'가로 붙임',t:'seg',opts:[['left','왼쪽'],['center','가운데'],['right','오른쪽']]},
      {p:k+'.av',l:'세로 붙임',t:'seg',opts:[['top','위'],['middle','가운데'],['bottom','아래']],if:()=>th.page.h>0},
      {p:k+'.w',l:'폭',t:'slider',min:0,max:th.page.w,step:10,u:'px',hint:i?'':'0 = 가득'},
      {p:k+'.x',l:'가로 밀기',t:'num'},{p:k+'.y',l:'세로 밀기',t:'num'},
      {p:k+'.pad.t',l:'안쪽 위',t:'num'},{p:k+'.pad.b',l:'안쪽 아래',t:'num'},{p:k+'.pad.l',l:'안쪽 왼쪽',t:'num'},{p:k+'.pad.r',l:'안쪽 오른쪽',t:'num'},
      {p:k+'.color',l:'글자 색',t:'color',empty:true,extra:extra}
    ],ga);
  });
  form([{p:'box.auto',l:'사진의 넓은 면에 자동',t:'seg',opts:[['','끄기'],['region','켜기']],if:()=>th.bg.type==='photo'&&th.page.h>0,hint:'사진에서 가장 넓은 밝은 면 / 어두운 면을 찾아 글상자를 두고, 글자색을 반대로 맞춥니다.'}],ga);
  form([{p:'box2.on',l:'두 번째 글상자',t:'toggle',hint:'켜면 글이 두 상자로 나뉩니다. 나눌 곳은 ‘이미지 나누기’의 ⇅ 로 고릅니다.'}],ga);

  /* 캔버스 */
  const gc=G('캔버스 · 레이아웃','canvas');
  const pr=el('div','chips');
  PAGE_PRESETS.forEach(function(q){ const c=el('button','chip'+(th.page.w===q[0]&&th.page.h===q[1]?' on':''),esc(q[2])); on(c,'click',()=>{ ovSet('page.w',q[0]); ovSet('page.h',q[1]); refreshInspector(); }); pr.appendChild(c); });
  gc.appendChild(pr);
  form([
    {p:'layout',l:'레이아웃',t:'select',opts:LAYOUTS},
    {p:'page.w',l:'가로',t:'slider',min:360,max:2400,step:10,u:'px'},
    {p:'page.h',l:'세로',t:'slider',min:0,max:4000,step:10,u:'px',hint:'0 = 글 길이에 맞춤'},
    {p:'page.fit',l:'장에 맞춰 글자 크기 맞추기',t:'toggle',hint:'높이를 정한 장에서, 글자 크기를 따로 바꾸지 않은 한 글 · 프사 · 이름 · 제목을 같은 배율로 — 글이 적으면 키워 장을 알맞게 채우고(최대 1.5배), 장을 넘치면 줄여서 들어가게 합니다(최소 0.6배)'},
    {t:'h',l:'바깥 여백'},
    {p:'page.pad.t',l:'위',t:'slider',min:0,max:600,step:2,u:'px'},{p:'page.pad.b',l:'아래',t:'slider',min:0,max:600,step:2,u:'px'},
    {p:'page.pad.l',l:'왼쪽',t:'slider',min:0,max:600,step:2,u:'px'},{p:'page.pad.r',l:'오른쪽',t:'slider',min:0,max:600,step:2,u:'px'}
  ],gc);
  const lr=el('div','row wrap'); lr.style.marginTop='6px';
  lr.appendChild(UI.btn('좌우 여백 같게',()=>{ const v=Math.round((th.page.pad.l+th.page.pad.r)/2); ovSet('page.pad.l',v); ovSet('page.pad.r',v); refreshInspector(); },'ghost sm'));
  lr.appendChild(UI.btn('위아래 여백 같게',()=>{ const v=Math.round((th.page.pad.t+th.page.pad.b)/2); ovSet('page.pad.t',v); ovSet('page.pad.b',v); refreshInspector(); },'ghost sm'));
  gc.appendChild(lr);

  /* 배경 */
  const gb=G('배경','bg');
  form([
    {p:'bg.type',l:'종류',t:'seg',opts:[['solid','단색'],['grad','그라데이션'],['pattern','무늬'],['photo','사진']],wide:true,stack:true},
    {p:'bg.color',l:'색',t:'color',extra:extra,if:g=>g('bg.type')==='solid'||g('bg.type')==='photo'},
    {p:'bg.grad.kind',l:'모양',t:'seg',opts:[['linear','직선'],['radial','원형']],if:g=>g('bg.type')==='grad'},
    {p:'bg.grad',l:'색 (중간색 더하기)',t:'grad',if:g=>g('bg.type')==='grad'},
    {p:'bg.grad.angle',l:'각도',t:'slider',min:0,max:360,step:1,u:'°',if:g=>g('bg.type')==='grad'&&g('bg.grad.kind')==='linear'},
    {p:'bg.grad.cx',l:'중심 가로',t:'slider',min:0,max:100,step:1,u:'%',if:g=>g('bg.type')==='grad'&&g('bg.grad.kind')==='radial'},
    {p:'bg.grad.cy',l:'중심 세로',t:'slider',min:0,max:100,step:1,u:'%',if:g=>g('bg.type')==='grad'&&g('bg.grad.kind')==='radial'},
    {p:'bg.pat.kind',l:'무늬',t:'select',opts:[['dots','땡땡이'],['grid','격자'],['stripes','줄무늬'],['check','체크'],['waves','물결'],['stars','별'],['hearts','하트'],['spark','반짝'],['scatter','흩뿌린 별']],if:g=>g('bg.type')==='pattern'},
    {p:'bg.pat.fg',l:'무늬 색',t:'color',extra:extra,if:g=>g('bg.type')==='pattern'},
    {p:'bg.pat.bg',l:'바탕 색',t:'color',extra:extra,if:g=>g('bg.type')==='pattern'},
    {p:'bg.pat.size',l:'크기',t:'slider',min:2,max:120,step:1,u:'px',if:g=>g('bg.type')==='pattern'},
    {p:'bg.pat.gap',l:'간격',t:'slider',min:4,max:400,step:2,u:'px',if:g=>g('bg.type')==='pattern'},
    {p:'bg.pat.angle',l:'각도',t:'slider',min:-90,max:90,step:1,u:'°',if:g=>g('bg.type')==='pattern'},
    {p:'bg.pat.op',l:'진하기',t:'slider',min:.03,max:1,step:.01,if:g=>g('bg.type')==='pattern'},
    {p:'bg.photo.filter',l:'사진 효과',t:'select',opts:[['none','그대로'],['mono','흑백'],['duo','두 색'],['thresh','판화(두 색 끊기)'],['sepia','세피아']],if:g=>g('bg.type')==='photo'},
    {p:'bg.photo.duoA',l:'어두운 색',t:'color',if:g=>g('bg.type')==='photo'&&/duo|thresh/.test(g('bg.photo.filter'))},
    {p:'bg.photo.duoB',l:'밝은 색',t:'color',if:g=>g('bg.type')==='photo'&&/duo|thresh/.test(g('bg.photo.filter'))},
    {p:'bg.photo.th',l:'끊는 밝기',t:'slider',min:5,max:95,step:1,if:g=>g('bg.type')==='photo'&&g('bg.photo.filter')==='thresh'},
    {p:'bg.photo.bright',l:'밝기',t:'slider',min:30,max:180,step:1,u:'%',if:g=>g('bg.type')==='photo'},
    {p:'bg.photo.contrast',l:'대비',t:'slider',min:30,max:200,step:1,u:'%',if:g=>g('bg.type')==='photo'},
    {p:'bg.photo.blur',l:'흐림',t:'slider',min:0,max:40,step:1,if:g=>g('bg.type')==='photo'}
  ],gb);
  if(th.bg.type==='photo'){
    const r=el('div','row wrap'); r.style.marginTop='6px';
    r.appendChild(UI.btn(ico('img')+'사진 고르기',()=>choosePhoto('slot:bg'),'ghost sm'));
    r.appendChild(el('span','hint','사진은 테마가 아니라 글마다 고릅니다. 미리보기에서 꾹/두 번 누르면 자르는 위치를 옮깁니다.'));
    gb.appendChild(r);
  }

  /* 오버레이 */
  const go=G('글상자 배경 (오버레이)','ovl');
  form([
    {p:'ovl.on',l:'켜기',t:'toggle'},
    {p:'ovl.mode',l:'방식',t:'seg',opts:[['full','오버레이 채우기'],['box','글상자에 여백 주기']],wide:true,stack:true,if:g=>g('ovl.on')},
    {p:'ovl.fill',l:'칠',t:'seg',opts:[['solid','단색'],['fade','투명→색'],['grad','자유 그라데이션']],if:g=>g('ovl.on')},
    {p:'ovl.color',l:'색',t:'color',extra:extra,if:g=>g('ovl.on')&&g('ovl.fill')!=='grad'},
    {p:'ovl.gdir',l:'짙어지는 쪽',t:'seg',opts:[['down','↓'],['up','↑'],['right','→'],['left','←']],if:g=>g('ovl.on')&&g('ovl.fill')==='fade'},
    {p:'ovl.gfrom',l:'시작',t:'slider',min:0,max:90,step:1,u:'%',if:g=>g('ovl.on')&&g('ovl.fill')==='fade'},
    {p:'ovl.grad',l:'그라데이션 (중간색 더하기)',t:'grad',if:g=>g('ovl.on')&&g('ovl.fill')==='grad'},
    {p:'ovl.grad.angle',l:'각도',t:'slider',min:0,max:360,step:1,u:'°',if:g=>g('ovl.on')&&g('ovl.fill')==='grad'},
    {p:'ovl.op',l:'진하기',t:'slider',min:0,max:1,step:.01,if:g=>g('ovl.on')},
    {p:'ovl.inset',l:'글과 상자 사이',t:'slider',min:0,max:200,step:1,u:'px',if:g=>g('ovl.on')&&g('ovl.mode')==='box'},
    {p:'ovl.radius',l:'모서리 둥글기',t:'slider',min:0,max:120,step:1,u:'px',if:g=>g('ovl.on')&&g('ovl.mode')==='box'}
  ],go);

  /* 사진 창 */
  const gp=G('사진 창 (테마에 넣기)','panels');
  gp.appendChild(el('p','grp-d','테마에 사진 자리를 만들어 둡니다. 사진은 글마다 고릅니다. 이 글에만 넣으려면 미리보기 가장자리의 ＋ 를 누르세요.'));
  (th.panels||[]).forEach(function(pn,i){
    const row=el('div','grp'); row.style.cssText='padding:8px 0;border-bottom:.5px solid var(--sep-soft)';
    const set=(k,v,live)=>{ const ps=clone(TH().panels||[]); ps[i][k]=v; setOv('panels',ps,live); };
    UI.form([
      {p:'side',l:'자리',t:'seg',opts:[['top','위'],['bottom','아래'],['left','왼쪽'],['right','오른쪽']]},
      {p:'size',l:'폭',t:'slider',min:8,max:85,step:1,u:'%'},
      {p:'fade',l:'그라데이션',t:'seg',opts:[['none','없이'],['end','바탕으로 스미게']]},
      {p:'fadeSize',l:'번지는 폭',t:'slider',min:5,max:100,step:1,u:'%',if:g=>g('fade')==='end'},
      {p:'filter',l:'사진 효과',t:'select',opts:[['none','그대로'],['mono','흑백'],['sepia','세피아']]}
    ],k=>pn[k],set,row);
    row.appendChild(UI.btn('이 사진 창 빼기',()=>{ const ps=clone(TH().panels||[]); ps.splice(i,1); setOv('panels',ps); refreshInspector(); },'danger sm'));
    gp.appendChild(row);
  });
  const pa=el('div','row wrap'); pa.style.marginTop='6px';
  [['left','왼쪽'],['right','오른쪽'],['top','위'],['bottom','아래']].forEach(function(sd){
    pa.appendChild(UI.btn('＋ '+sd[1],()=>{ const ps=clone(TH().panels||[]); ps.push({side:sd[0],size:sd[0]==='left'||sd[0]==='right'?38:40,fade:'end',fadeSize:42,slot:'p'+(ps.length+1)+uid(3),filter:'none'}); setOv('panels',ps); refreshInspector(); },'ghost sm'));
  });
  gp.appendChild(pa);

  /* 글자 */
  const gt=G('글자','text');
  form([
    {p:'text.font',l:'글꼴',t:'font'},{p:'text.size',l:'크기',t:'slider',min:8,max:90,step:1,u:'px'},
    {p:'text.weight',l:'굵기',t:'seg',opts:[[300,'가늘게'],[400,'보통'],[500,'중간'],[700,'굵게']],if:g=>!fontVarRange(g('text.font'))},
    {p:'text.weight',l:'굵기',t:'slider',min:100,max:900,step:10,def:400,if:g=>!!fontVarRange(g('text.font')),hint:'가변 글꼴 — 굵기를 10 단위로 고릅니다'},
    {p:'text.lh',l:'행간',t:'slider',min:1,max:3,step:.05},{p:'text.ls',l:'자간',t:'slider',min:-.1,max:.3,step:.005,u:'em'},
    {p:'text.pgap',l:'문단 간격',t:'slider',min:0,max:3,step:.05,u:'em'},{p:'text.blank',l:'빈 줄 간격',t:'slider',min:0,max:3,step:.05,u:'em'},
    {p:'text.indent',l:'들여쓰기',t:'slider',min:0,max:4,step:.25,u:'em'},
    {p:'text.align',l:'정렬',t:'seg',opts:[['left','왼쪽'],['center','가운데'],['right','오른쪽'],['justify','양쪽']]},
    {p:'text.color',l:'색',t:'color',extra:extra,if:()=>th.layout!=='chat'},   /* 채팅 화면의 글자색은 아래 ‘채팅 색’ (말풍선마다) */
    {p:'text.cols',l:'단',t:'seg',opts:[[1,'1단'],[2,'2단'],[3,'3단']]},
    {p:'text.colGap',l:'단 사이',t:'slider',min:10,max:400,step:5,u:'px',if:g=>g('text.cols')>1},
    {p:'hr.style',l:'구분선 (---)',t:'seg',opts:[['line','선'],['dots','별표'],['space','빈칸']]}
  ],gt);

  /* 대사 · 지문 */
  const gd=G('대사 · 지문 · 속마음','dlg');
  form([
    {t:'h',l:'대사'},
    {p:'dlg.color',l:'색',t:'color',empty:true,extra:extra},{p:'dlg.bold',l:'굵게',t:'toggle',if:g=>!fontVarRange(g('text.font'))},{p:'dlg.w',l:'굵기',t:'slider',min:100,max:900,step:10,def:g=>g('dlg.bold')?700:(+g('text.weight')||400),if:g=>!!fontVarRange(g('text.font'))},{p:'dlg.italic',l:'기울임',t:'toggle'},{p:'dlg.op',l:'진하기',t:'slider',min:.3,max:1,step:.05},
    QUOTE_FIELDS[0],QUOTE_FIELDS[1],
    {p:'dlg.bub',l:'말풍선',t:'toggle',if:()=>th.layout==='novel'||th.layout==='ooc'},
    {p:'dlg.tint',l:'테두리를 캐릭터 색으로',t:'toggle',if:g=>g('dlg.bub')&&th.layout==='ooc'},
    {p:'dlg.bubBg',l:'상자 색',t:'color',alpha:true,if:g=>g('dlg.bub')},{p:'dlg.bubR',l:'상자 둥글기',t:'slider',min:0,max:60,step:1,u:'px',if:g=>g('dlg.bub')},
    {p:'dlg.bubBw',l:'테두리',t:'slider',min:0,max:8,step:.5,u:'px',if:g=>g('dlg.bub')},{p:'dlg.bubBc',l:'테두리 색',t:'color',if:g=>g('dlg.bub')},
    {p:'dlg.bubPx',l:'상자 안 좌우',t:'slider',min:0,max:2,step:.05,u:'em',if:g=>g('dlg.bub')},{p:'dlg.bubPy',l:'상자 안 위아래',t:'slider',min:0,max:1.5,step:.05,u:'em',if:g=>g('dlg.bub')},
    {t:'h',l:'지문'},
    {p:'nar.color',l:'색',t:'color',empty:true,extra:extra},{p:'nar.italic',l:'기울임',t:'toggle'},{p:'nar.bold',l:'굵게',t:'toggle',if:g=>!fontVarRange(g('text.font'))},{p:'nar.w',l:'굵기',t:'slider',min:100,max:900,step:10,def:g=>g('nar.bold')?700:(+g('text.weight')||400),if:g=>!!fontVarRange(g('text.font'))},{p:'nar.op',l:'진하기',t:'slider',min:.3,max:1,step:.05},
    {p:'nar.indent',l:'왼쪽 들임',t:'slider',min:0,max:200,step:2,u:'px',if:()=>th.layout==='novel'},
    {p:'nar.box',l:'상자 바탕',t:'toggle',if:()=>th.layout==='ooc'},{p:'nar.boxBg',l:'바탕 색',t:'color',alpha:true,empty:true,emptyLabel:'자동',if:g=>th.layout==='ooc'&&g('nar.box')!==false},
    {p:'nar.bar',l:'왼쪽 줄',t:'toggle',if:()=>th.layout==='ooc'},{p:'nar.barC',l:'줄 색',t:'color',empty:true,emptyLabel:'자동',if:g=>th.layout==='ooc'&&g('nar.bar')!==false},
    {t:'h',l:'속마음 ‘ ’'},
    {p:'tht.color',l:'색',t:'color',empty:true,extra:extra},{p:'tht.italic',l:'기울임',t:'toggle'},{p:'tht.op',l:'진하기',t:'slider',min:.3,max:1,step:.05}
  ],gd);

  /* 프로필 */
  const gs=G('프로필 · 이름','sp');
  form([
    {p:'sp.avatar',l:'프로필 사진',t:'toggle'},{p:'sp.name',l:'이름',t:'toggle'},
    {p:'sp.namePos',l:'이름 자리',t:'seg',opts:[['top','위에 따로'],['inline','대사 앞에']],if:g=>g('sp.name')},
    {p:'sp.sep',l:'이름 뒤 기호',t:'seg',opts:[['|','|'],[':',':'],['·','·'],['»','»'],['','없음']],if:g=>g('sp.name')&&g('sp.namePos')==='inline'},
    {p:'sp.shape',l:'모양',t:'seg',opts:[['circle','동그라미'],['round','둥근 네모'],['square','네모']]},
    {p:'sp.size',l:'크기',t:'slider',min:30,max:200,step:1,u:'px'},{p:'sp.gap',l:'사진과 글 사이',t:'slider',min:0,max:80,step:1,u:'px'},
    {p:'sp.nameFont',l:'이름 글꼴',t:'font',inherit:'본문과 같게'},{p:'sp.nameSize',l:'이름 크기',t:'slider',min:10,max:70,step:1,u:'px'},
    {p:'sp.nameW',l:'이름 굵기',t:'seg',opts:[[400,'보통'],[600,'중간'],[700,'굵게'],[800,'아주']],if:g=>!fontVarRange(g('sp.nameFont')||g('text.font'))},{p:'sp.nameW',l:'이름 굵기',t:'slider',min:100,max:900,step:10,def:700,if:g=>!!fontVarRange(g('sp.nameFont')||g('text.font'))},{p:'sp.nameGap',l:'이름 아래 간격',t:'slider',min:0,max:40,step:1,u:'px'},
    {p:'sp.logAvatar',l:'가로줄에 얼굴',t:'toggle',if:()=>th.layout==='log'}
  ],gs);

  /* 제목 · 서명 · 액자 */
  const gx=G('제목 · 서명 · 액자','deco');
  form([
    {t:'h',l:'제목'},
    {p:'title.show',l:'보이기',t:'toggle'},{p:'title.text',l:'글',t:'text',ph:'비우면 글마다 제 제목',hint:'적으면 이 테마를 쓰는 모든 글에 이 제목이 들어갑니다',if:g=>g('title.show')},{p:'title.font',l:'글꼴',t:'font',inherit:'본문과 같게',if:g=>g('title.show')},
    {p:'title.size',l:'크기',t:'slider',min:10,max:200,step:1,u:'px',if:g=>g('title.show')},{p:'title.weight',l:'굵기',t:'seg',opts:[[400,'보통'],[700,'굵게']],if:g=>g('title.show')&&!fontVarRange(g('title.font')||g('text.font'))},{p:'title.weight',l:'굵기',t:'slider',min:100,max:900,step:10,def:700,if:g=>g('title.show')&&!!fontVarRange(g('title.font')||g('text.font'))},
    {p:'title.color',l:'색',t:'color',empty:true,extra:extra,if:g=>g('title.show')},
    {p:'title.pos',l:'자리',t:'select',opts:[['flow','글 위 (따라 흐름)'],['tl','왼쪽 위'],['tc','가운데 위'],['tr','오른쪽 위'],['ml','왼쪽 가운데'],['mc','정가운데'],['mr','오른쪽 가운데'],['bl','왼쪽 아래'],['bc','가운데 아래'],['br','오른쪽 아래']],if:g=>g('title.show')},
    {p:'title.align',l:'정렬',t:'seg',opts:[['left','왼쪽'],['center','가운데'],['right','오른쪽']],if:g=>g('title.show')&&g('title.pos')==='flow'},
    {p:'title.mx',l:'가장자리에서 가로',t:'num',if:g=>g('title.show')&&g('title.pos')!=='flow'},{p:'title.my',l:'가장자리에서 세로',t:'num',if:g=>g('title.show')&&g('title.pos')!=='flow'},
    {p:'title.every',l:'나눈 장마다',t:'toggle',if:g=>g('title.show')},
    {t:'h',l:'서명'},
    {p:'sign.show',l:'보이기',t:'toggle'},{p:'sign.text',l:'글',t:'text',if:g=>g('sign.show')},{p:'sign.font',l:'글꼴',t:'font',inherit:'본문과 같게',if:g=>g('sign.show')},
    {p:'sign.size',l:'크기',t:'slider',min:8,max:80,step:1,u:'px',if:g=>g('sign.show')},{p:'sign.color',l:'색',t:'color',empty:true,if:g=>g('sign.show')},{p:'sign.op',l:'진하기',t:'slider',min:.1,max:1,step:.05,if:g=>g('sign.show')},
    {p:'sign.pos',l:'자리',t:'select',opts:[['br','오른쪽 아래'],['bc','가운데 아래'],['bl','왼쪽 아래'],['tr','오른쪽 위'],['tc','가운데 위'],['tl','왼쪽 위']],if:g=>g('sign.show')},
    {p:'sign.mx',l:'가장자리에서 가로',t:'num',if:g=>g('sign.show')},{p:'sign.my',l:'가장자리에서 세로',t:'num',if:g=>g('sign.show')},
    {t:'h',l:'PC통신 창'},
    {p:'term.win',l:'바깥 창 (테두리)',t:'toggle'},{p:'term.app',l:'창 이름',t:'text',if:g=>g('term.win')},
    {p:'term.frame',l:'안쪽 테두리',t:'toggle'},{p:'term.on',l:'윗줄 · 명령줄',t:'toggle'},
    {p:'term.title',l:'창 제목',t:'text',if:g=>g('term.frame')||g('term.on')},
    {p:'term.barBg',l:'윗줄 바탕',t:'color',if:g=>g('term.on')},{p:'term.barC',l:'윗줄 글자',t:'color',if:g=>g('term.on')},{p:'term.frameC',l:'테두리 색',t:'color',if:g=>g('term.frame')},
    {t:'h',l:'액자 선'},
    {p:'frame.on',l:'보이기',t:'toggle'},{p:'frame.inset',l:'가장자리에서',t:'slider',min:0,max:400,step:1,u:'px',if:g=>g('frame.on')},
    {p:'frame.w',l:'두께',t:'slider',min:1,max:30,step:.5,u:'px',if:g=>g('frame.on')},{p:'frame.color',l:'색',t:'color',alpha:true,if:g=>g('frame.on')},{p:'frame.radius',l:'둥글기',t:'slider',min:0,max:120,step:1,u:'px',if:g=>g('frame.on')}
  ],gx);

  const gart=G('아스키아트 입력','art',th.art.on);
  gart.appendChild(el('p','grp-d','글 뒤에 옅게 깔리는 글자 그림입니다. 견본을 고르거나 직접 그려 넣으세요.'));
  const ach=el('div','chips');
  ART_NAMES.forEach(function(a){ const c=el('button','chip'+(th.art.on&&!th.art.text&&th.art.preset===a[0]?' on':''),esc(a[1])); on(c,'click',()=>{ ovSet('art.on',true); ovSet('art.text',''); ovSet('art.preset',a[0]); refreshInspector(); }); ach.appendChild(c); });
  gart.appendChild(ach);
  form([
    {p:'art.on',l:'보이기',t:'toggle'},
    {p:'art.text',l:'직접 그리기 (비우면 견본)',t:'area',rows:6,ph:'여기에 아스키아트를 붙여넣으세요',if:g=>g('art.on')},
    {p:'art.size',l:'크기',t:'slider',min:6,max:80,step:1,u:'px',if:g=>g('art.on')},
    {p:'art.lh',l:'줄 간격',t:'slider',min:.8,max:2,step:.02,if:g=>g('art.on')},
    {p:'art.color',l:'색',t:'color',empty:true,extra:extra,if:g=>g('art.on')},
    {p:'art.op',l:'진하기',t:'slider',min:.03,max:1,step:.01,if:g=>g('art.on')},
    {p:'art.x',l:'가로',t:'seg',opts:ART_X,if:g=>g('art.on')},
    {p:'art.y',l:'세로',t:'seg',opts:ART_Y,if:g=>g('art.on')},
    {p:'art.x',l:'가로 자리',t:'slider',min:0,max:100,step:1,u:'%',if:g=>g('art.on')},
    {p:'art.y',l:'세로 자리',t:'slider',min:0,max:100,step:1,u:'%',if:g=>g('art.on')},
    {p:'art.rot',l:'각도',t:'slider',min:-45,max:45,step:1,u:'°',if:g=>g('art.on')},
    {p:'art.weight',l:'굵기 (0 = 「굵게」 를 따름)',t:'slider',min:0,max:900,step:50,if:g=>g('art.on')},
    {p:'art.bold',l:'굵게',t:'toggle',if:g=>g('art.on')&&!(+g('art.weight')>=100)},
    {p:'art.font',l:'글꼴',t:'font',inherit:'고정폭(기본)',if:g=>g('art.on')}
  ],gart);
  if(th.layout==='chat'){
    const gch=G('채팅 색 (전부)','chat');
    form(['bg','barBg','barC','meBg','meC','youBg','youC','nameC','timeC','dateBg','dateC','inputBg'].map(k=>({p:'chat.'+k,l:{bg:'바탕',barBg:'윗줄 바탕',barC:'윗줄 글자',meBg:'내 말풍선',meC:'내 글자',youBg:'상대 말풍선',youC:'상대 글자',nameC:'이름',timeC:'시각',dateBg:'날짜 띠',dateC:'날짜 글자',inputBg:'입력 칸'}[k],t:'color'})).concat([{p:'chat.sysC',l:'가운데 글',t:'color',empty:true,emptyLabel:'자동'},{p:'chat.avR',l:'얼굴 모양',t:'seg',opts:[['50%','동그라미'],['38%','둥근 네모'],['10%','네모']]}]),gch);
  }
  if(th.layout==='memo'){
    const gm=G('메모 색 (전부)','memo');
    form(['barBg','title','body','sub','acc','tagBg','tagC'].map(k=>({p:'memo.'+k,l:{barBg:'윗줄 바탕',title:'제목',body:'본문',sub:'날짜',acc:'강조',tagBg:'꼬리표 바탕',tagC:'꼬리표 글자'}[k],t:'color'})),gm);
  }
  const gr=G('사진 없을 때 깔리는 무늬','sample');
  form([{p:'sample.a',l:'밝은 색',t:'color'},{p:'sample.b',l:'어두운 색',t:'color'}],gr);
}
function centerBox(k,mode){
  const th=TH(), fixed=th.page.h>0, set=(p,v)=>Themes.setOv(S.doc.theme,p,v);
  if(mode!=='v'){ set(k+'.ah','center'); set(k+'.x',0); if(!(+th[k].w)){ const v=Math.round((th.page.pad.l+th.page.pad.r)/2); set('page.pad.l',v); set('page.pad.r',v); } }
  if(mode!=='h'){ set(k+'.av','middle'); set(k+'.y',0); if(!fixed){ const v=Math.round((th.page.pad.t+th.page.pad.b)/2); set('page.pad.t',v); set('page.pad.b',v); } }
  Hist.commit(); scheduleRender(); refreshInspector(); refreshOvNote();
  toast(mode==='h'?'가로 가운데로 맞췄습니다':mode==='v'?'세로 가운데로 맞췄습니다':'정가운데로 맞췄습니다');
}

/* ============================================================
   BACKUP — 깃헙 자동 백업 · 파일 백업 · 불러오기
   깃헙: git data API 로 한 번 백업 = 커밋 하나. 사진 · 글꼴은 바뀐 것만 올린다.
   ============================================================ */
const Backup={
  cfg:{owner:'',repo:'',branch:'main',dir:'mongmongup-backup',token:'',auto:false,last:0,sent:{}},
  state:'',
  loadCfg:async function(){ const v=await Store.get('local:github'); if(v) this.cfg=Object.assign(this.cfg,v); },
  saveCfg:function(){ Store.set('local:github',this.cfg); },
  ready:function(){ const c=this.cfg; return !!(c.owner&&c.repo&&c.token); },
  /* ‘아이디/저장소’ 한 줄 (주소 · /tree/브랜치 · /폴더 도 됨) */
  parseLoc:function(s){
    s=String(s||'').trim().replace(/^https?:\/\/(www\.)?github\.com\//i,'').replace(/\.git$/i,'').replace(/^\/+|\/+$/g,'');
    const p=s.split('/').filter(Boolean); if(p.length<2) return null;
    const o={owner:p[0],repo:p[1],branch:'',dir:''};
    let rest=p.slice(2);
    if(rest[0]==='tree'&&rest[1]){ o.branch=rest[1]; rest=rest.slice(2); }
    o.dir=rest.join('/');
    return o;
  },
  locText:function(){ const c=this.cfg; if(!c.owner||!c.repo) return ''; return c.owner+'/'+c.repo+(c.branchSet&&c.branch?'/tree/'+c.branch:'')+(c.dir&&c.dir!=='mongmongup-backup'?'/'+c.dir:''); },
  /* 브랜치를 모르면 저장소의 기본 브랜치로 */
  prep:async function(){ if(!this.cfg.branch){ await this.check(); this.saveCfg(); } },
  api:async function(path,opt){
    opt=opt||{};
    const r=await fetch('https://api.github.com'+path,{method:opt.method||'GET',cache:'no-store',
      headers:{'Authorization':'Bearer '+this.cfg.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},
      body:opt.body?JSON.stringify(opt.body):undefined});
    if(opt.raw) return r;
    if(!r.ok){
      const t=await r.text().catch(()=>'');
      const e=new Error({401:'토큰이 맞지 않습니다',403:'이 토큰으로는 쓸 수 없습니다 (권한 확인)',404:'저장소를 찾지 못했습니다',409:'저장소가 비어 있습니다',422:'요청이 거절되었습니다'}[r.status]||('깃헙 오류 '+r.status));
      e.status=r.status; e.body=t; throw e;
    }
    return r.status===204?null:r.json();
  },
  repoPath:function(){ return '/repos/'+encodeURIComponent(this.cfg.owner)+'/'+encodeURIComponent(this.cfg.repo); },
  check:async function(){
    const r=await this.api(this.repoPath());
    if(!r.permissions||!r.permissions.push) throw new Error('이 토큰으로는 저장소에 쓸 수 없습니다');
    if(!this.cfg.branch) this.cfg.branch=r.default_branch||'main';
    return r;
  },
  /* 비어 있는 저장소면 첫 파일을 contents API 로 만든다 */
  ensureRef:async function(){
    const rp=this.repoPath(), br=encodeURIComponent(this.cfg.branch);
    let ref=await this.api(rp+'/git/ref/heads/'+br,{raw:true});
    if(ref.status===200) return (await ref.json()).object.sha;
    if(ref.status===404||ref.status===409){
      const repo=await this.api(rp);
      if(repo.size>0&&ref.status===404){
        const def=await this.api(rp+'/git/ref/heads/'+encodeURIComponent(repo.default_branch));
        await this.api(rp+'/git/refs',{method:'POST',body:{ref:'refs/heads/'+this.cfg.branch,sha:def.object.sha}});
        return def.object.sha;
      }
      await this.api(rp+'/contents/'+this.cfg.dir+'/README.md',{method:'PUT',body:{message:'먼백업 백업 폴더 만들기',branch:this.cfg.branch,
        content:btoa(unescape(encodeURIComponent('# 먼백업 백업\n\n먼백업 발췌 이미지 메이커가 테마 · 캐릭터 · 사진 · 설정을 백업하는 폴더입니다.\n')))}});
      const r2=await this.api(rp+'/git/ref/heads/'+br);
      return r2.object.sha;
    }
    throw new Error('브랜치를 읽지 못했습니다 ('+ref.status+')');
  },
  collect:async function(){
    const all=await Store.all(), lib={}, files={};
    Object.keys(all).forEach(function(k){
      if(/^local:|^clip:/.test(k)) return;
      if(/^(asset|font):/.test(k)) files[k]=all[k]; else lib[k]=all[k];
    });
    return {lib:lib,files:files};
  },
  push:async function(manual){
    if(!this.ready()){ if(manual) toast('깃헙 저장소와 토큰을 먼저 넣어 주세요','warn'); return; }
    if(this.busy) return; this.busy=true; this.status('백업 중…');
    try{
      await this.prep();
      const rp=this.repoPath(), c=this.cfg;
      const head=await this.ensureRef();
      const commit=await this.api(rp+'/git/commits/'+head);
      const data=await this.collect();
      const tree=[];
      const blob=async(content)=>(await this.api(rp+'/git/blobs',{method:'POST',body:{content:content,encoding:'utf-8'}})).sha;
      const sent=Object.assign({},c.sent), keys=Object.keys(data.files);
      const jobs=keys.filter(k=>sent[k]!==(data.files[k].t||1));
      const libSig=hash(JSON.stringify(data.lib))+'|'+c.owner+'/'+c.repo+'/'+c.branch+'/'+c.dir;
      if(!manual&&!jobs.length&&c.libSig===libSig){ this.status('최신 상태 · '+new Date().toLocaleTimeString('ko-KR')); return; }
      tree.push({path:c.dir+'/library.json',mode:'100644',type:'blob',sha:await blob(JSON.stringify({mongmongup:'library',v:1,t:Date.now(),items:data.lib}))});
      /* 확장앱이 배운 사이트 규칙은 사람이 읽고 고칠 수 있게 따로 (불러올 때는 library.json 쪽을 쓴다) */
      if(data.lib.siterules&&data.lib.siterules.rules&&Object.keys(data.lib.siterules.rules).length) tree.push({path:c.dir+'/site-rules.json',mode:'100644',type:'blob',sha:await blob(JSON.stringify(SiteRules.file(),null,2))});
      for(let i=0;i<jobs.length;i+=4){
        await Promise.all(jobs.slice(i,i+4).map(async k=>{
          const v=data.files[k], path=c.dir+'/'+k.replace(':','/')+'.json';
          if(v.del){ if(sent[k]) tree.push({path:path,mode:'100644',type:'blob',sha:null}); }
          else tree.push({path:path,mode:'100644',type:'blob',sha:await blob(JSON.stringify(v))});
          sent[k]=v.t||1;
        }));
      }
      let nt;
      try{ nt=await this.api(rp+'/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree}}); }
      catch(e){ /* 지울 파일이 이미 없으면 422 — 지우기 빼고 다시 */ nt=await this.api(rp+'/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree.filter(t=>t.sha!==null)}}); }
      const nc=await this.api(rp+'/git/commits',{method:'POST',body:{message:'먼백업 백업 '+new Date().toLocaleString('ko-KR'),tree:nt.sha,parents:[head]}});
      for(let i=0;i<3;i++){
        try{ await this.api(rp+'/git/refs/heads/'+encodeURIComponent(c.branch),{method:'PATCH',body:{sha:nc.sha}}); break; }
        catch(e){ if(i===2) throw e; await sleep(700*(i+1)); }
      }
      c.sent=sent; c.last=Date.now(); c.libSig=libSig; this.saveCfg();
      this.status('백업했습니다 · '+new Date().toLocaleTimeString('ko-KR'));
      if(manual) toast('깃헙에 백업했습니다');
    }catch(e){
      console.warn(e); this.status('백업 실패: '+e.message);
      if(manual) toast('백업하지 못했습니다 — '+e.message,'warn');
    }finally{ this.busy=false; }
  },
  pull:async function(o){
    o=o||{};
    if(!this.ready()){ if(!o.quiet) toast('깃헙 저장소와 토큰을 먼저 넣어 주세요','warn'); return 0; }
    if(!o.quiet) busy(true,'백업을 불러오는 중…');
    try{
      await this.prep();
      const rp=this.repoPath(), c=this.cfg;
      const ref=await this.api(rp+'/git/ref/heads/'+encodeURIComponent(c.branch));
      const tr=await this.api(rp+'/git/trees/'+ref.object.sha+'?recursive=1');
      const mine=(tr.tree||[]).filter(t=>t.type==='blob'&&t.path.indexOf(c.dir+'/')===0);
      const libF=mine.find(t=>t.path===c.dir+'/library.json');
      if(!libF){ if(o.quiet) return 0; throw new Error('이 저장소에 먼백업 백업이 없습니다'); }
      const dec=async sha=>{ const b=await this.api(rp+'/git/blobs/'+sha); const bin=atob(b.content.replace(/\n/g,'')); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return JSON.parse(new TextDecoder().decode(u)); };
      const lib=await dec(libF.sha);
      const items=Object.assign({},lib.items||{});
      const have=await Store.all();
      const need=mine.filter(t=>/\/(asset|font)\/[^/]+\.json$/.test(t.path)).filter(t=>{ const k=t.path.slice(c.dir.length+1).replace(/\.json$/,'').replace('/',':'); return !have[k]; });
      for(let i=0;i<need.length;i+=4){
        await Promise.all(need.slice(i,i+4).map(async t=>{ const k=t.path.slice(c.dir.length+1).replace(/\.json$/,'').replace('/',':'); items[k]=await dec(t.sha); }));
      }
      const take=await Store.mergeIn(items);
      const n=Object.keys(take).length;
      if(n) reloadLibrary(take);
      if(!o.quiet) toast('백업을 불러왔습니다 ('+n+'개 바뀜)');
      return n;
    }catch(e){ console.warn(e); if(o.quiet) throw e; toast('불러오지 못했습니다 — '+e.message,'warn'); return 0; }
    finally{ if(!o.quiet) busy(false); }
  },
  /* 사이트에 들어올 때마다: 브라우저 저장소를 지워지지 않게 부탁하고, 깃헙 연결을 다시 확인한 뒤
     다른 기기에서 바뀐 것을 합치고(새것이 이김) 여기서 바뀐 것을 올린다 — 캐시가 지워져도 깃헙에 남게 */
  visit:async function(){
    try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }catch(e){}
    if(!this.ready()) return;
    const c=this.cfg;
    try{
      this.status('연결 확인 중…');
      await this.check(); this.saveCfg();
      const n=await this.pull({quiet:true});
      await this.push(false);
      if(typeof XHist!=='undefined'){ await XHist.load(); await this.pushX(); }
      c.verified=Date.now(); this.saveCfg();
      this.status('연결 확인됨 · '+c.owner+'/'+c.repo+' · '+new Date(c.verified).toLocaleTimeString('ko-KR')+(n?' · '+n+'개 받아 옴':''));
    }catch(e){
      console.warn(e);
      this.status('연결 안 됨 — '+e.message);
      toast('깃헙 백업 연결을 확인하지 못했습니다 — 설정 → 백업에서 저장소 · 토큰을 확인해 주세요','warn');
    }
  },
  exportFile:async function(){
    busy(true,'백업 파일을 만드는 중…');
    try{
      const d=await this.collect();
      const items=Object.assign({},d.lib,d.files);
      const blob=new Blob([JSON.stringify({mongmongup:'backup',v:1,t:Date.now(),items:items})],{type:'application/json'});
      downloadBlob(blob,'먼백업_백업_'+stamp()+'.json');
      toast('백업 파일을 저장했습니다');
    }finally{ busy(false); }
  },
  importFile:async function(){
    const f=await pickFile('.json,application/json'); if(!f) return;
    let o; try{ o=JSON.parse(await readFile(f,'text')); }catch(e){ toast('백업 파일을 읽지 못했습니다','warn'); return; }
    if(!o||!o.items){ if(o&&(o.theme||o.layout)){ const id=await Themes.importJson(o.theme||o); applyTheme(id); toast('테마 파일로 불러왔습니다'); return; } toast('먼백업 백업 파일이 아닙니다','warn'); return; }
    const how=await Modal.choice('백업 불러오기',Object.keys(o.items).length+'개 항목이 있습니다.',[
      {t:'합치기',d:'둘 중 더 최근에 고친 것을 남깁니다',v:'merge'},{t:'백업으로 덮어쓰기',d:'백업에 있는 것은 모두 백업 것으로',v:'over'}]);
    if(!how) return;
    busy(true,'불러오는 중…');
    try{
      let take;
      if(how==='over'){ const now=Date.now(); const it={}; Object.keys(o.items).forEach(k=>{ if(!/^local:/.test(k)){ it[k]=Object.assign({},o.items[k],{t:now}); } }); await Store.setMany(it); take=it; }
      else take=await Store.mergeIn(o.items);
      reloadLibrary(take);
      toast('불러왔습니다 ('+Object.keys(take).length+'개)');
    }finally{ busy(false); }
  },
  status:function(t){ this.state=t; const n=$('#ghState'); if(n) n.textContent=t; },
  auto:debounce(function(){ if(Backup.cfg.auto&&Backup.ready()) Backup.push(false); },25000),
  /* 떠날 때(탭을 숨기거나, 앱이 먼백업 창을 벗어날 때): 여기서 바뀐 것이 있으면 자동 백업의 25초를 기다리지 않고 바로 올린다 —
     그 사이에 탭 · 앱을 닫아도 깃헙에 남게. 자동 백업을 꺼 두었어도(들어올 때 visit 이 맞추는 것과 같은 규칙).
     바뀐 것이 없으면 깃헙에 묻지도 않는다(올린 것과 같은지는 push 가 남긴 libSig · sent 로 이 기기에서 잰다) */
  flush:async function(){
    if(!this.ready()) return false;
    for(let i=0;i<40&&this.busy;i++) await sleep(250);              /* 올리는 중이면 끝나기를(최대 10초) */
    if(this.busy) return false;
    const c=this.cfg, data=await this.collect(), sent=c.sent||{};
    const libSig=hash(JSON.stringify(data.lib))+'|'+c.owner+'/'+c.repo+'/'+c.branch+'/'+c.dir;
    const dirty=c.libSig!==libSig||Object.keys(data.files).some(k=>sent[k]!==(data.files[k].t||1));
    if(!dirty) return false;
    this.auto.cancel();
    await this.push(false);
    return true;
  },
  pane:function(){
    const g=UI.grp('백업',{fold:true,key:'backup'});
    const c=this.cfg, self=this;
    g.body.appendChild(el('p','grp-d','테마 · 캐릭터 · 사진 목록 · 올린 글꼴 · 설정을 백업합니다. 깃헙이 없어도 <b>파일로 백업 · 불러오기</b>가 됩니다.'));
    const fr=el('div','row wrap');
    fr.appendChild(UI.btn(ico('save')+'백업 파일 저장',()=>self.exportFile()));
    fr.appendChild(UI.btn(ico('file')+'백업 파일 불러오기',()=>self.importFile()));
    g.body.appendChild(fr);
    g.body.appendChild(el('div','cp-lbl','깃헙 자동 백업')).style.marginTop='14px';
    /* 위치와 토큰만: 둘 다 있으면 바로 연결을 확인한다 */
    const tryLink=debounce(async function(){
      if(!self.ready()) return;
      try{ self.status('연결 확인 중…'); await self.check(); self.saveCfg(); self.status('연결됨 · '+c.owner+'/'+c.repo+' ('+c.branch+')'); }
      catch(e){ self.status('연결 안 됨 — '+e.message); }
    },600);
    const loc=UI.text(this.locText(),v=>{
      const o=self.parseLoc(v);
      if(!o){ if(v.trim()) toast('아이디/저장소 모양으로 적어 주세요','warn'); return; }
      c.owner=o.owner; c.repo=o.repo; c.branch=o.branch; c.branchSet=!!o.branch; c.dir=o.dir||'mongmongup-backup';
      self.saveCfg(); loc.value=self.locText(); tryLink();
    },{ph:'아이디/저장소   예) myname/my-backup'});
    g.body.appendChild(UI.fld('저장소 위치',loc,{hint:'깃헙 주소를 그대로 붙여도 됩니다. 저장소 안 폴더를 정하려면 아이디/저장소/폴더 (기본: mongmongup-backup).'}));
    const tk=UI.text(c.token,v=>{ c.token=v.trim(); self.saveCfg(); tryLink(); },{ph:'ghp_… / github_pat_…'}); tk.type='password';
    g.body.appendChild(UI.fld('토큰',tk));
    g.body.appendChild(el('div','hint','토큰은 깃헙 설정 → Developer settings → Fine-grained token 에서, 이 저장소의 <b>Contents: Read and write</b> 권한으로 만드세요. 브랜치는 저장소의 기본 브랜치를 씁니다. 토큰은 이 기기에만 저장되고 백업 · 동기화에 섞이지 않습니다.'));
    g.body.appendChild(UI.fld('바꿀 때마다 자동 백업',UI.toggle(c.auto,v=>{ c.auto=v; self.saveCfg(); if(v) self.auto(); })));
    const br=el('div','row wrap'); br.style.marginTop='6px';
    br.appendChild(UI.btn('연결 확인',async()=>{ try{ busy(true,'확인 중…'); await self.check(); self.saveCfg(); toast('연결됐습니다 — 쓸 수 있습니다'); }catch(e){ toast(e.message,'warn'); } finally{ busy(false); } }));
    br.appendChild(UI.btn('지금 백업',()=>self.push(true),'primary'));
    br.appendChild(UI.btn('깃헙에서 불러오기',()=>self.pull()));
    g.body.appendChild(br);
    g.body.appendChild(el('div','hint','저장소와 토큰을 넣어 두면 사이트에 들어올 때마다 연결을 다시 확인하고, 바뀐 내용을 깃헙과 맞춥니다.'));
    const st=el('div','hint'); st.id='ghState'; st.style.marginTop='6px'; st.textContent=this.state||(c.last?'마지막 백업 · '+new Date(c.last).toLocaleString('ko-KR'):'');
    g.body.appendChild(st);
    return g;
  }
};
function reloadLibrary(items){
  Set_.load(items); Themes.load(items); Chars.load(items); Assets.load(items); Fonts.loadUser(items); Lib.load(items); SiteRules.load(items); Skins.load(items);
  if(S.doc&&!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
  refreshAll();
}

/* ---------- 확장앱 설정 ---------- */
const verNum=v=>String(v||'0').split('-')[0].split('.').map(n=>parseInt(n,10)||0);
function verNewer(a,b){ const x=verNum(a), y=verNum(b); for(let i=0;i<Math.max(x.length,y.length);i++){ if((x[i]||0)!==(y[i]||0)) return (x[i]||0)>(y[i]||0); } return false; }
/* 확장앱 판: 압축해제로 깐 확장은 저절로 바뀌지 않는다 — 사이트에 올라간 판과 견줘 새 판이 있으면 받는 법을 */
function extVerBox(){
  const vb=el('div','ext-ver'); vb.id='extVer';
  (async function(){
    let mine='', latest='';
    if(ENV.ext&&typeof chrome!=='undefined'&&chrome.runtime&&chrome.runtime.getManifest){
      mine=chrome.runtime.getManifest().version;
      try{ const u=await chrome.runtime.sendMessage({type:'update-check',force:true}); latest=(u&&u.latest)||''; }catch(e){}
    }else if(Bridge.on&&Bridge.isExt){ mine=Bridge.v||''; latest=String(VERSION).split('-')[0]; }
    if(!mine){ vb.remove(); return; }
    const newer=!!latest&&verNewer(latest,mine);
    vb.classList.toggle('new',newer);
    vb.innerHTML=newer?'<b>확장앱 새 버전 '+esc(latest)+'</b> 이 있어요 <small>지금 '+esc(mine)+'</small>':'확장앱 '+esc(mine)+(latest?' <small>· 최신</small>':'');
    if(newer){
      const r=el('div','row wrap'); r.style.marginTop='6px';
      const a=el('a','btn primary sm',ico('save')+'새 zip 받기'); a.href=SITE_URL+EXT_ZIP; a.target='_blank'; a.rel='noopener'; a.setAttribute('download','mongmongup-extension.zip');
      r.appendChild(a); vb.appendChild(r);
      vb.appendChild(el('p','hint','받은 zip 을 <b>처음 깐 그 폴더에 덮어 풀고</b>(같은 이름은 바꾸기) → <code>chrome://extensions</code> 에서 먼백업의 <b>↻ 새로고침</b>. 같은 폴더면 설정 · 테마 · 사이트 규칙이 그대로 남아요(다른 폴더로 풀면 새 확장으로 깔려 처음부터예요). 사이트 쪽(발췌기로 · 사이트로)은 늘 최신이라 받을 필요가 없어요.'));
    }
  })();
  return vb;
}
function extPane(){
  const g=UI.grp('확장앱',{fold:true,key:'ext',open:ENV.manage});
  const X=Settings.ext;
  if(ENV.ext||(Bridge.on&&Bridge.isExt)) g.body.appendChild(extVerBox());
  if(!ENV.ext&&!Bridge.on){
    g.body.appendChild(el('p','grp-d','크롬 확장앱을 깔면 AI 채팅 사이트에서 대화를 긁자마자 <b>바로 내보내기 · 편집 · 이 사이트로</b> 단추가 뜹니다.'));
    const dl=el('a','btn primary',ico('save')+'확장앱 받기 (zip)'); dl.href=(/github\.io|localhost|127\.0\.0\.1/.test(location.host)?BASE:SITE_URL)+EXT_ZIP; dl.setAttribute('download','mongmongup-extension.zip');
    const r=el('div','row wrap'); r.style.margin='4px 0 8px'; r.appendChild(dl); g.body.appendChild(r);
    g.body.appendChild(el('div','hint','설치: 받은 zip 을 풀고 → 크롬 <code>chrome://extensions</code> → 오른쪽 위 <b>개발자 모드</b> 켜기 → <b>압축해제된 확장 프로그램을 로드합니다</b> → 푼 <b>mongmongup-extension</b> 폴더를 고릅니다. 폴더는 지우지 말고 두세요. 글꼴은 이 사이트에서 받아 오므로 인터넷이 필요합니다. 설치하면 이 사이트와 테마 · 캐릭터 · 설정이 서로 맞춰집니다.'));
  }else if(!ENV.ext){
    g.body.appendChild(el('div','ov-note','<span>확장앱과 연결됨 — 테마 · 캐릭터 · 설정이 서로 맞춰집니다</span>'));
  }
  g.body.appendChild(UI.fld('확장앱 켜기',UI.toggle(X.enabled,v=>{ X.enabled=v; Set_.save(); extNotify(); })));
  g.body.appendChild(UI.fld('바로 내보내기 테마',UI.select([{v:'',l:'기본 테마 따라가기'}].concat(Themes.all().map(t=>({v:t.id,l:t.name}))),X.quickTheme,v=>{ X.quickTheme=v; Set_.save(); })));
  g.body.appendChild(UI.fld('내보낼 때 ★ 테마 중에 고르기',UI.toggle(X.quickPick!==false,v=>{ X.quickPick=v; Set_.save(); paneSettings(); }),{hint:'긁으면 라벨의 테마 줄에 별표 해 둔 테마가 뜨고, 고른 테마로 바로 내보내기 · 편집 · 사이트로 보냅니다. 우클릭 메뉴에도 같은 목록이 붙습니다.'}));
  if(X.quickPick!==false){
    /* 고를 테마: 별표 (위 테마 줄 · 테마 탭의 별표와 같은 것) */
    const fw=el('div','fav-pick');
    Themes.all().forEach(function(t){
      const onF=Settings.favs.indexOf(t.id)>=0;
      const b=el('button','fpk'+(onF?' on':''),'<b>'+(onF?'★':'☆')+'</b>'+esc(t.name));
      on(b,'click',()=>{ const f=Settings.favs, i=f.indexOf(t.id); if(i>=0) f.splice(i,1); else f.push(t.id); Set_.save(); favBar(); paneSettings(); if(typeof paneTheme==='function'&&S.ui.tab==='theme') paneTheme(); });
      fw.appendChild(b);
    });
    g.body.appendChild(el('div','cp-lbl','고를 테마 (★)'));
    g.body.appendChild(fw);
  }
  g.body.appendChild(UI.fld('바로 내보내기 배율',UI.seg([[1,'1×'],[2,'2×'],[3,'3×']],X.quickScale,v=>{ X.quickScale=+v; Set_.save(); })));
  const lk=X.labelLook==='light'||X.labelLook==='dark'?X.labelLook:'auto';
  g.body.appendChild(UI.fld('라벨 색',UI.seg([['auto','자동'],['dark','어둡게'],['light','흰색']],lk,v=>{ X.labelLook=v; X.lookV=1; Set_.save(); })));
  g.body.appendChild(el('div','hint','자동: 라벨이 뜨는 자리의 페이지 배경이 밝으면 흰 라벨, 어두우면 어두운 라벨'));
  g.body.appendChild(el('div','cp-lbl','긁었을 때 뜨는 단추'));
  [['quick','바로 내보내기'],['text','텍스트 발췌'],['edit','발췌 이미지 편집'],['site','발췌짤 사이트로'],['range','범위 (응답 단위 · 직접 설정)']].forEach(function(b){
    g.body.appendChild(UI.fld(b[1],UI.toggle(X.labels[b[0]]!==false,v=>{ X.labels[b[0]]=v; Set_.save(); })));
  });
  g.body.appendChild(UI.fld('사이트 주소',UI.text(X.siteUrl,v=>{ X.siteUrl=v.trim(); Set_.save(); extNotify(); },{ph:'https://…'}),{stack:true,hint:'‘발췌짤 사이트로’가 여는 주소입니다. 비우면 확장앱 안의 편집기를 엽니다.'}));
  g.body.appendChild(el('div','cp-lbl','확장앱이 켜지는 AI 사이트'));
  const list=el('div','blist');
  X.sites.forEach(function(s,i){
    const it=el('div','bitem'); it.appendChild(el('div','tx',esc(s)));
    const x=el('button','btn ico sm',gico('x','✕')); on(x,'click',()=>{ X.sites.splice(i,1); Set_.save(); extNotify(); paneSettings(); });
    const a=el('div','act'); a.appendChild(x); it.appendChild(a); list.appendChild(it);
  });
  g.body.appendChild(list);
  const add=el('div','row'); add.style.marginTop='6px';
  const inp=el('input','tx'); inp.placeholder='예: https://example.ai 또는 https://*.example.ai/*';
  add.appendChild(inp);
  add.appendChild(UI.btn('더하기',async()=>{
    let v=inp.value.trim(); if(!v) return;
    if(!/^https?:\/\//.test(v)) v='https://'+v;
    try{ const u=new URL(v.replace('*.','wild.')); if(!/\*$/.test(v)) v=u.origin.replace('wild.','*.')+'/*'; }catch(e){ toast('주소가 올바르지 않습니다','warn'); return; }
    if(ENV.ext&&chrome.permissions){
      const ok=await chrome.permissions.request({origins:[v]}).catch(()=>false);
      if(!ok){ toast('권한을 받지 못했습니다','warn'); return; }
    }
    if(X.sites.indexOf(v)<0) X.sites.push(v);
    Set_.save(); extNotify(); paneSettings();
    if(!ENV.ext) toast('더했습니다 — 확장앱 관리 페이지에서 한 번 허용해야 켜집니다');
  },'primary'));
  g.body.appendChild(add);
  return g;
}
function extNotify(){
  Set_.save.flush&&Set_.save.flush();
  if(ENV.ext&&chrome.runtime) setTimeout(()=>chrome.runtime.sendMessage({type:'sites-changed'}).catch(()=>{}),400);
}

/* ============================================================
   TEXT · 옮겨 온 처리 — 채팅 HTML · MHT 읽기, 유저/캐릭터 응답 나누기, 지문/대사,
   중복 답변 · OOC · 특정 글자 검토, 꾸밈 줄 · 표 지우기, 압축(zip)
   (예전 텍스트 발췌기의 검증된 처리를 그대로 옮기고, 화면에 묶인 부분만 떼어 냈다)
   ============================================================ */
const TXL=(function(){
  const O={};                       /* 정리 옵션 — 화면 대신 여기서 읽는다 */
  const opt=k=>({get checked(){ return !!O[k]; }, get value(){ return O[k]==null?'':String(O[k]); }});
  const removeDetailsEl=opt('removeDetails');
  const removeEmptyLinesEl=opt('removeEmptyLines');
  const removeCellEmptyLinesEl=opt('removeCellEmptyLines');
  const removeHTMLEl=opt('removeHTML');
  const removeDecorEl=opt('removeDecor');
  const protectEnabledEl=opt('protectEnabled');
  const protectTokenEl=opt('protectToken');
  const quoteStyleEl=opt('quoteStyle');
  const quoteSkipEmojiEl=opt('quoteSkipEmoji');
  const quoteSkipTagsEl=opt('quoteSkipTags');
  const quoteSkipSymbolsEl=opt('quoteSkipSymbols');
  const indentOutputEl=opt('indentOutput');
  const deleteContainsEnabledEl=opt('deleteContainsEnabled');
  const deleteContainsTokenEl=opt('deleteContainsToken');
  const deleteContainsModeEl=opt('deleteContainsMode');
  const removeTablesEl=opt('removeTables');
  const oocCascadeModeEl=opt('oocCascadeMode');
  const chapterSeparatorEl=opt('chapterSeparator');
  const chapterSplitModeEl=opt('chapterSplitMode');
  let activeMode='chat', lastOwnerHintWeak=false, CRC_TABLE=null;
  let duplicateDecisions={}, oocDecisions={}, containsDecisions={};
  const EMOJI_RE = /\p{Extended_Pictographic}/u;
  const QUOTE_MARK_CHARS = "─━═―⎯﹘﹣－＿＝＊～〜⁓┄┈┉╌╍▬▭▮▯■□▪▫◆◇◈●○◎★☆✦✧✱✲❋※"
  + "【】〖〗〘〙〔〕◀▶▲▼◁▷△▽▣▤▥▦▧▨▩✓✔✗✘＃＠＄％＾＆＋";
  const RISK_TERMS = ["OOC", "시스템", "기록지", "설정", "요약", "이전 대화", "AI", "모델", "검열", "�"];

function parseRofanChatChunks(root){
  const chunks = [];
  const blocks = [];
  let chunkSeq = 0;
  let blockSeq = 0;

  const pushChunksFromElement = (el, baseOwner, baseOwnerWeak) => {
    const blockId = getElementBlockId(el) || ("b" + (blockSeq++));
    const baseKind = getElementKindHint(el);
    /* 앱이 만든 발췌 파일: 대사 블록마다 화자 표식(data-speaker)이 붙고 글에서는 「이름 |」 를 떼어 둔다 */
    const speaker = String((el.getAttribute && el.getAttribute("data-speaker")) || "").trim();
    const baseFromDetails = isInsideDetailsElement(el);
    const start = chunks.length;
    let buffer = "";
    let bufferKind = null;
    let bufferOwner = baseOwner || "";
    let bufferColor = "";
    let bufferFromTable = false;
    let bufferFromDetails = false;

    const flush = () => {
      let text = normalizeParagraphText(buffer);
      const kind = bufferKind || baseKind || "normal";
      let who = "";
      if(text && speaker && kind === "normal"){
        who = speaker;
        /* 예전 앱이 글 앞에 적어 넘긴 「이름 | 」 는 떼어 낸다(이름표로 다시 붙는다) */
        if(text.indexOf(speaker) === 0){ const m = /^\s*[|｜:：]\s*/.exec(text.slice(speaker.length)); if(m) text = text.slice(speaker.length + m[0].length); }
      }
      if(text){
        const chunk = {
          id: "c" + (chunkSeq++),
          kind,
          text,
          owner: bufferOwner || "",
          color: bufferColor || "",
          fromTable: bufferFromTable,
          fromDetails: bufferFromDetails,
          blockId
        };
        if(who) chunk.who = who;
        chunks.push(chunk);
      }
      buffer = "";
      bufferKind = null;
      bufferOwner = baseOwner || "";
      bufferColor = "";
      bufferFromTable = false;
      bufferFromDetails = false;
    };

    const addInlineText = (text, ctx) => {
      const raw = String(text || "").replace(/\r/g,"");
      if(!raw) return;
      const kind = ctx.kind || (ctx.italic ? "scene" : "normal");
      const owner = ctx.owner || ownerFromColor(ctx.color, "") || "";
      const parts = raw.split("\n");
      parts.forEach((part, idx) => {
        const normalized = part.replace(/\u00a0/g," ").replace(/[ \t]+/g," ");
        if(normalized){
          if(buffer && ((bufferKind && bufferKind !== kind) || (bufferOwner && owner && bufferOwner !== owner))) flush();
          if(!bufferKind) bufferKind = kind;
          if(!bufferOwner && owner) bufferOwner = owner;
          if(!bufferColor && ctx.color) bufferColor = ctx.color;
          buffer += normalized;
          if(ctx.fromTable) bufferFromTable = true;
          if(ctx.fromDetails) bufferFromDetails = true;
        }
        if(idx < parts.length - 1) flush();
      });
    };

    const walk = (node, ctx) => {
      if(!node) return;
      if(node.nodeType === Node.TEXT_NODE){
        addInlineText(node.nodeValue, ctx);
        return;
      }
      if(node.nodeType !== Node.ELEMENT_NODE) return;

      const childEl = node;
      if(isSkippableElement(childEl)) return;

      if(childEl.tagName === "BR"){
        flush();
        return;
      }

      const color = getInlineColor(childEl) || ctx.color || "";
      const ownerHint = getElementOwnerHint(childEl, color);
      const nextCtx = {
        italic: ctx.italic || isItalicElement(childEl),
        kind: getElementKindHint(childEl) || ctx.kind || "",
        fromTable: ctx.fromTable || isRemovableBlockElement(childEl),
        fromDetails: ctx.fromDetails || isInsideDetailsElement(childEl),
        owner: ownerHint || ctx.owner || "",
        color
      };

      const block = isBlockElement(childEl) && childEl !== el;
      if(block) flush();
      Array.from(childEl.childNodes).forEach(child => walk(child, nextCtx));
      if(block) flush();
    };

    Array.from(el.childNodes).forEach(child => walk(child, {
      italic: isItalicElement(el),
      kind: baseKind || "",
      fromTable: isRemovableBlockElement(el),
      fromDetails: baseFromDetails,
      owner: baseOwner || getElementOwnerHint(el, getInlineColor(el)) || "",
      color: getInlineColor(el) || ""
    }));
    flush();

    const blockText = chunks.slice(start).map(c => c.text).join("\n\n").trim();
    if(blockText){
      blocks.push({id:blockId, owner:baseOwner || "", ownerWeak: !!baseOwnerWeak, text:blockText, startChunk:start, endChunk:chunks.length});
    }else{
      chunks.splice(start);
    }
  };

  const semanticBlocks = collectRofanContentBlocks(root);
  if(semanticBlocks.length){
    semanticBlocks.forEach(block => pushChunksFromElement(block.el, block.owner, block.ownerWeak));
  }else{
    pushChunksFromElement(root, "", true);
  }

  const mergedBlocks = mergeRofanBlocksById(blocks, chunks);
  blocks.splice(0, blocks.length, ...mergedBlocks);
  preserveLeadingCharacterBlocks(blocks, chunks);
  const responseBlocks = normalizeResponseBlocks(blocks, chunks);
  blocks.splice(0, blocks.length, ...responseBlocks);
  return {chunks, blocks};
}

function collectRofanContentBlocks(root){
  const blocks = [];
  // 기본 대화는 p / div.mt-1로 잡히지만, MHT 저장본의 첫 캐릭터 메시지는
  // p로 감싸지지 않고 색상 span만 있는 경우가 있어 함께 후보에 넣습니다.
  // 부모 p가 이미 잡힌 span은 아래 contains 검사로 중복 제거됩니다.
  const candidates = Array.from(root.querySelectorAll('[data-owner][data-kind], .rofan-block, p, div.mt-1, span[style*="color"], div[style*="color"]'));
  // 예전에는 후보마다 '이미 담은 모든 블록'과 contains 검사를 했다(블록 n개 × 후보 n개).
  // 긴 로그(수천 문단)에서는 이 n² 비교가 페이지를 통째로 세워 버렸다.
  // querySelectorAll 은 문서 순서를 보장하므로 조상은 언제나 자손보다 먼저 온다.
  // 그래서 '아직 안이 안 끝난, 담아 둔 블록'만 스택으로 들고 있으면
  // 지금 후보가 어떤 블록 안에 있는지 스택 꼭대기만 보고 알 수 있다.
  // (반대 방향 — 나중 후보가 앞서 담은 조각을 포함하는 일 — 은 문서 순서상 없다)
  const openBlocks = [];   // 조상 사슬. 후보가 이 안에 있으면 이미 담은 블록의 내부다.
  candidates.forEach((el, index) => {
    while(openBlocks.length && !openBlocks[openBlocks.length - 1].contains(el)) openBlocks.pop();
    if(openBlocks.length) return;
    if(isSkippableElement(el) || hasSkippableAncestor(el, root)) return;
    const text = normalizeParagraphText(el.innerText || el.textContent || "");
    if(isUiOnlyText(text)) return;
    const color = getInlineColor(el);
    let owner = getElementOwnerHint(el, color);
    let ownerWeak = lastOwnerHintWeak;
    if(!owner) return;
    if(looksLikeUserPrompt(text)){ owner = "user"; ownerWeak = false; }   // 유저 프롬프트 형태는 확실한 근거다
    blocks.push({el, owner, ownerWeak, index});
    openBlocks.push(el);
  });
  return blocks;
}

function looksLikeUserPrompt(text){
  const t = String(text || "");
  if(!t.trim()) return false;
  const braces = t.match(/\{\{\s*[^}]{1,120}?\s*\}\}/g);
  if(braces && braces.some(x => !/^\{\{\s*(char|user|캐릭터|유저)\s*\}\}$/i.test(x))) return true;
  if(/^\s*[\[\(]?\s*ooc\b/i.test(t)) return true;
  return /(^|[\s\[\(>*＊\-–—·•])ooc\s*[:：\)\]]/i.test(t);
}

function mergeRofanBlocksById(blocks, chunks){
  if(!blocks || !blocks.length) return blocks || [];
  const map = new Map();
  const order = [];
  blocks.forEach(block => {
    const id = block && block.id;
    if(!id) return;
    if(!map.has(id)){
      map.set(id, {id, owner:block.owner || "", ownerWeak: block.ownerWeak !== false, text:"", startChunk:block.startChunk, endChunk:block.endChunk});
      order.push(id);
    }else{
      const cur = map.get(id);
      if(!cur.owner && block.owner) cur.owner = block.owner;
      if(block.ownerWeak === false) cur.ownerWeak = false;   // 근거 있는 판정이 하나라도 있으면 확실한 것으로 본다
      cur.startChunk = Math.min(cur.startChunk, block.startChunk);
      cur.endChunk = Math.max(cur.endChunk, block.endChunk);
    }
  });
  /* 예전에는 블록마다 chunks 전체를 filter + indexOf 로 다시 훑었다(블록 × 조각 n²).
     긴 로그에서 불러오기를 세우던 병목 중 하나다. 조각을 blockId 별로 한 번만
     묶어 두면(자리 번호도 그때 같이) 블록 쪽은 꺼내 쓰기만 하면 된다. */
  const relatedById = new Map();   // blockId → {list:[조각], positions:[자리]}
  (chunks || []).forEach((c, pos) => {
    if(!c || !c.blockId) return;
    if(!relatedById.has(c.blockId)) relatedById.set(c.blockId, {list:[], positions:[]});
    const entry = relatedById.get(c.blockId);
    entry.list.push(c); entry.positions.push(pos);
  });
  return order.map(id => {
    const b = map.get(id);
    const entry = relatedById.get(id);
    if(entry && entry.list.length){
      b.owner = b.owner || (entry.list.find(c => c.owner) || {}).owner || "";
      b.text = entry.list.map(c => c.text).filter(Boolean).join("\n\n").trim();
      b.startChunk = Math.min(...entry.positions);
      b.endChunk = Math.max(...entry.positions) + 1;
    }
    return b;
  }).filter(b => b.text);
}

function preserveLeadingCharacterBlocks(blocks, chunks){
  // 채팅방 맨 앞의 인트로/첫 답변은 캐릭터 발화인 경우가 많습니다.
  // 색상이나 구조 때문에 유저 p로 들어온 선행 블록은 첫 실제 유저 입력 전 캐릭터 블록으로 보정합니다.
  if(!blocks || !blocks.length) return;
  const firstCharacterIndex = blocks.findIndex(b => b.owner === "character");
  if(firstCharacterIndex <= 0) return;
  for(let i=0; i<firstCharacterIndex; i++){
    const block = blocks[i];
    if(block.owner !== "user") continue;
    const slice = chunks.slice(block.startChunk, block.endChunk);
    const hasCharacterColor = slice.some(c => ownerFromColor(c.color, "") === "character");
    /* 예전에는 '지문만 있는 블록'도 캐릭터로 넘겼다(allScene).
       그런데 유저가 상황 묘사로 대화를 여는 로그가 흔하다 — 그 첫 지문이 통째로
       캐릭터 것이 되어 다음 캐릭터 응답과 합쳐졌고, 화자 구분이 깨졌다.
       화자는 추측으로 뒤집으면 안 된다. 뒤집는 조건은 둘 중 하나뿐이다.
         ① 색이 캐릭터라고 말해 준다(hasCharacterColor)
         ② 애초에 근거 없이 "p 태그니까 유저" 로 찍은 것이다(ownerWeak) */
    const allScene = slice.length && slice.every(c => c.kind === "scene");
    /* 바로 뒤 블록도 '추측으로 유저' 라면, 이 지문은 그 유저 턴의 앞머리일 가능성이 크다
       (유저가 지문 한 줄을 쓰고 다음 문단에 대사를 쓴 흔한 형태).
       그런 경우까지 캐릭터로 넘기면 한 턴이 두 화자로 찢어진다. */
    const next = blocks[i + 1];
    const nextSlice = next ? chunks.slice(next.startChunk, next.endChunk) : [];
    const nextAllScene = nextSlice.length && nextSlice.every(c => c.kind === "scene");
    /* 다만 뒤 블록도 지문뿐이면 그건 인트로가 이어지는 것이므로 막지 않는다
       (막으면 인트로 첫 문단만 유저로 남는다). 뒤에 '대사'가 오는 경우만 같은 턴으로 본다. */
    const nextIsWeakUserLine = next && next.owner === "user" && next.ownerWeak !== false && !nextAllScene;
    if(hasCharacterColor || (allScene && block.ownerWeak !== false && !nextIsWeakUserLine)){
      block.owner = "character";
      slice.forEach(c => { c.owner = "character"; });
    }
  }
}

function normalizeResponseBlocks(blocks, chunks){
  if(!Array.isArray(blocks) || !blocks.length) return blocks || [];
  const sorted = blocks.slice().sort((a,b)=>(a.startChunk||0)-(b.startChunk||0));
  const grouped = [];
  let current = null;
  let seq = 0;
  const finish = () => {
    if(!current) return;
    const related = chunks.slice(current.startChunk, current.endChunk).filter(Boolean);
    current.text = related.map(c => c.text).filter(Boolean).join("\n\n").trim();
    const owners = related.map(c => c.owner).filter(Boolean);
    current.owner = current.owner || owners[0] || "";
    if(current.text) grouped.push(current);
    current = null;
  };
  sorted.forEach(block => {
    const start = Math.max(0, block.startChunk || 0);
    const end = Math.max(start, block.endChunk || start);
    const related = chunks.slice(start, end).filter(Boolean);
    const owner = block.owner || (related.find(c => c.owner) || {}).owner || "";
    const text = related.map(c => c.text).filter(Boolean).join("\n\n").trim();
    const separator = isLikelyChapterSeparatorText(text);
    const canMerge = current && !separator && owner && current.owner === owner && current.endChunk === start;
    if(!canMerge) finish();
    if(!current){
      current = {id:`rb${seq++}`, owner, text:"", startChunk:start, endChunk:end};
    }else{
      current.endChunk = Math.max(current.endChunk, end);
    }
    const id = current.id;
    for(let i=start; i<end; i++){
      if(chunks[i]) chunks[i].blockId = id;
    }
    if(separator){
      finish();
    }
  });
  finish();
  return grouped;
}

function normalizeChunkResponseBlocks(chunks){
  if(!Array.isArray(chunks) || !chunks.length) return chunks || [];
  let seq = 0;
  let currentId = "";
  let currentOwner = "";
  chunks.forEach(chunk => {
    const owner = chunk.owner || "character";
    const separator = isLikelyChapterSeparatorText(chunk.text);
    if(!currentId || separator || owner !== currentOwner){
      currentId = `md-rb${seq++}`;
      currentOwner = owner;
    }
    chunk.blockId = currentId;
    if(separator){
      currentId = "";
      currentOwner = "";
    }
  });
  return chunks;
}

function isLikelyChapterSeparatorText(text){
  const clean = String(text || "").replace(/<[^>]*>/g, "").replace(/\s+/g, "").trim();
  if(!clean) return false;
  /* "-_-" 가 하이픈·언더바 3자라 구분선으로 걸려, 한 턴이 세 블록으로 쪼개지고
     이름표가 같은 턴에 세 번 찍혔다. 이모티콘은 구분선이 아니다. */
  if(typeof isEmoticonLine === "function" && isEmoticonLine(clean)) return false;
  return /^[\-—―─━_]{3,}$/.test(clean);
}

function getElementOwnerHint(el, color){
  lastOwnerHintWeak = false;
  if(!el || el.nodeType !== 1) return "";
  const dataOwner = String(el.getAttribute("data-owner") || "").toLowerCase();
  if(/user|human|me|내|유저/.test(dataOwner)) return "user";
  if(/assistant|ai|character|bot|캐릭터/.test(dataOwner)) return "character";
  const author = String(el.getAttribute("data-author") || el.getAttribute("data-message-author") || el.getAttribute("data-role") || "").toLowerCase();
  if(/user|human|me|내|유저/.test(author)) return "user";
  if(/assistant|ai|character|bot|캐릭터/.test(author)) return "character";
  const className = String(el.className || "");

  /* ① 조상의 화자 표시. 깊이 제한이 4단이라 래퍼가 3겹만 넘어도 못 찾고
        아래 "p 태그면 유저" 추측으로 떨어졌다 — 실제 서비스 말풍선은
        행 > 정렬 > 최대폭 > 버블 > 본문 처럼 대여섯 겹이 예사다.
        문서 끝까지 올라가되 body 에서 멈춘다(전역 표시는 화자가 아니다). */
  for(let anc = el.parentElement, d = 0; anc && d < 24 && anc !== document.body; anc = anc.parentElement, d++){
    const ancOwner = String(anc.getAttribute("data-owner") || anc.getAttribute("data-author") || anc.getAttribute("data-message-author") || anc.getAttribute("data-role") || "").toLowerCase();
    if(/user|human|me|내|유저/.test(ancOwner)) return "user";
    if(/assistant|ai|character|bot|캐릭터/.test(ancOwner)) return "character";
  }

  /* ② 정렬 클래스. 좌우를 대칭으로 본다 —
        예전에는 오른쪽(유저)만 5종을 받고 왼쪽(캐릭터)은 3종뿐이라
        items-start·text-left 로 그린 캐릭터 말풍선이 유저로 흡수됐다. */
  let sawStart = false;   // 상대편(왼쪽 정렬) 표시를 봤는가
  /* 정렬 클래스가 '이 메시지'의 것인지 '전체를 감싼 레이아웃 상자'의 것인지 가른다.
     그 조상이 반대편 표시(왼쪽 정렬·mt-1 등)도 함께 품고 있으면 메시지 표시가 아니라
     컨테이너 스타일이다 — 그걸 믿으면 상자 하나가 안의 캐릭터 말풍선까지 유저로 덮는다. */
  const OTHER_SIDE = {
    user: ".justify-start,.self-start,.items-start,.mr-auto,.text-left,.text-start,.mt-1",
    character: ".justify-end,.self-end,.items-end,.ml-auto,.text-right,.text-end"
  };
  const isMessageLevel = (anc, side) => {
    try { return !anc.querySelector(OTHER_SIDE[side]); } catch(_){ return true; }
  };
  for(let anc = el, d = 0; anc && d < 24 && anc !== document.body; anc = anc.parentElement, d++){
    const c = " " + String(anc.className || "") + " ";
    if(/[\s](justify-end|self-end|items-end|ml-auto|text-right|text-end)[\s]/.test(c) && isMessageLevel(anc, "user")) return "user";
    if(/[\s](justify-start|self-start|items-start|mr-auto|text-left|text-start)[\s]/.test(c) && isMessageLevel(anc, "character")){ sawStart = true; break; }
  }

  /* 왼쪽 정렬(상대편) 표시를 봤다면 유저일 수 없다. */
  if(sawStart) return "character";

  /* ③ 마지막 보루로만 색을 본다 — 그것도 로판Ai 고정 팔레트뿐이다.
        HTML 에 화자 표시가 아예 없는 옛 MHT 저장본을 위한 것이고,
        구조로 판정이 되면 여기까지 오지 않는다.
        (문서에서 색을 '배워' 화자를 정하던 방식은 걷어냈다 — 같은 색이 문서마다
         다른 화자일 수 있어서 로그를 연달아 붙여 넣으면 화자가 뒤집혔다.) */
  const byColor = ownerFromColorFixed(normalizeColorValue(color || ""), className.toLowerCase());
  if(byColor) return byColor;
  /* 여기부터는 근거가 아니라 추측이다. 선행 블록 보정만 이 값을 뒤집을 수 있다. */
  if(/(^|\s)mt-1(\s|$)/.test(className)){ lastOwnerHintWeak = true; return "character"; }
  if(el.tagName === "P"){ lastOwnerHintWeak = true; return "user"; }
  return "";
}

function getElementKindHint(el){
  if(!el || el.nodeType !== 1) return "";
  const dataKind = String(el.getAttribute("data-kind") || "").toLowerCase();
  if(/scene|narration|지문/.test(dataKind)) return "scene";
  if(/normal|dialogue|대사/.test(dataKind)) return "normal";
  return "";
}

function getElementBlockId(el){
  if(!el || el.nodeType !== 1) return "";
  return (el.getAttribute("data-block-id") || el.getAttribute("data-block") || "").trim();
}

function isUiOnlyText(text){
  const s = normalizeParagraphText(text);
  if(!s) return true;
  if(/^\d+\s*\/\s*\d+$/.test(s)) return true;
  if(/^(복사|삭제|수정|북마크|분기|다시 생성|재생성)$/.test(s)) return true;
  return false;
}

function hasSkippableAncestor(el, root){
  let cur = el.parentElement;
  while(cur && cur !== root){
    if(isSkippableElement(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function isSkippableElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(["SCRIPT","STYLE","META","LINK","NOSCRIPT","IFRAME","OBJECT","EMBED","SVG","CANVAS","BUTTON","INPUT","TEXTAREA","SELECT","OPTION"].includes(el.tagName)) return true;
  const ariaHidden = (el.getAttribute("aria-hidden") || "").toLowerCase();
  const hidden = el.hasAttribute("hidden") || ariaHidden === "true";
  if(hidden) return true;
  const className = String(el.className || "").toLowerCase();
  if(/(^|\s)(select-none|sr-only|hidden|invisible)(\s|$)/.test(className)) return true;
  const style = String(el.getAttribute("style") || "").toLowerCase().replace(/\s+/g, "");
  if(/display:none/.test(style) || /visibility:hidden/.test(style)) return true;
  const title = el.getAttribute("title") || "";
  if(["북마크 추가", "분기 생성"].includes(title)) return true;
  return false;
}

function isItalicElement(el){
  if(!el || el.nodeType !== 1) return false;
  const dataKind = String(el.getAttribute("data-kind") || "").toLowerCase();
  if(/scene|narration|지문/.test(dataKind)) return true;
  if(/normal|dialogue|대사/.test(dataKind)) return false;
  const tag = el.tagName;
  if(tag === "I" || tag === "EM" || tag === "CITE") return true;
  if(String(el.getAttribute("data-narration") || "").toLowerCase() === "true") return true;

  const style = (el.getAttribute("style") || "").toLowerCase();
  if(/font-style\s*:\s*italic/.test(style)) return true;
  if(/font-style\s*:\s*oblique/.test(style)) return true;

  const className = String(el.className || "").toLowerCase();
  if(/\b(italic|italics|emphasis)\b/.test(className)) return true;

  try{
    const computed = window.getComputedStyle(el);
    if(computed && (computed.fontStyle === "italic" || computed.fontStyle === "oblique")) return true;
  }catch(_err){}

  return false;
}

function isBlockElement(el){
  if(!el || el.nodeType !== 1) return false;
  const blockTags = new Set([
    "ADDRESS","ARTICLE","ASIDE","BLOCKQUOTE","DD","DETAILS","DIALOG","DIV","DL","DT",
    "FIELDSET","FIGCAPTION","FIGURE","FOOTER","FORM","H1","H2","H3","H4","H5","H6",
    "HEADER","HR","LI","MAIN","NAV","OL","P","PRE","SECTION","SUMMARY","TABLE","TBODY",
    "TD","TFOOT","TH","THEAD","TR","UL"
  ]);
  if(blockTags.has(el.tagName)) return true;
  const role = (el.getAttribute("role") || "").toLowerCase();
  return ["article","paragraph","row","table","grid","list","listitem"].includes(role);
}

function isTableElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(["TABLE","TBODY","TFOOT","THEAD","TR","TD","TH","CAPTION","COL","COLGROUP"].includes(el.tagName)) return true;
  const role = (el.getAttribute("role") || "").toLowerCase();
  if(["table","grid","row","cell","columnheader","rowheader"].includes(role)) return true;
  const className = String(el.className || "").toLowerCase();
  if(/\b(table|grid)\b/.test(className)) return true;
  return false;
}

function isRemovableBlockElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(isTableElement(el)) return true;
  const text = (el.innerText || el.textContent || "").trim();
  if(/^🩸?\s*기록지\x08/.test(text) || /^기록지\x08/.test(text)) return true;
  return false;
}

function isRemovableBlockText(text){
  const s = normalizeParagraphText(text || "");
  if(!s) return false;
  if(/^🩸?\s*기록지\x08/.test(s) || /^기록지\x08/.test(s)) return true;
  if(isTableLikeText(s)) return true;
  return false;
}

function normalizeParagraphText(text){
  return (text || "")
    .replace(/\u00a0/g," ")
    .replace(/[ \t]+/g," ")
    .replace(/\s+([,.!?;:])/g,"$1")
    .trim();
}

function normalizeColorValue(value){
  let v = String(value || "").trim().replace(/!important/ig, "");
  if(!v) return "";
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if(hex){
    let h = hex[1];
    if(h.length === 3) h = h.split("").map(ch => ch + ch).join("");
    if(h.length === 8) h = h.slice(0,6);
    return "#" + h.toUpperCase();
  }
  const rgb = v.match(/^rgba?\(([^)]+)\)$/i);
  if(rgb){
    const nums = rgb[1].split(",").slice(0,3).map(x => Math.max(0, Math.min(255, parseInt(x, 10) || 0)));
    if(nums.length === 3) return "#" + nums.map(n => n.toString(16).padStart(2,"0")).join("").toUpperCase();
  }
  const named = {white:"#FFFFFF", black:"#000000", yellow:"#FFFF00", gray:"#808080", grey:"#808080"};
  return named[v.toLowerCase()] || v.toLowerCase();
}

function getInlineColor(el){
  if(!el || el.nodeType !== 1) return "";
  const style = el.getAttribute("style") || "";
  const colorMatch = style.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  if(colorMatch) return normalizeColorValue(colorMatch[1]);
  const colorAttr = el.getAttribute("color");
  if(colorAttr) return normalizeColorValue(colorAttr);
  const className = String(el.className || "");
  const arbitrary = className.match(/text-\[#([0-9a-f]{3,8})\]/i);
  if(arbitrary) return normalizeColorValue("#" + arbitrary[1]);
  const cls = className.toLowerCase();
  if(/\btext-white\b/.test(cls)) return "#FFFFFF";
  if(/\btext-indigo-400\b/.test(cls)) return "#818CF8";
  if(/\btext-yellow-400\b/.test(cls)) return "#FACC15";
  if(/\btext-neutral-400\b|\btext-zinc-400\b/.test(cls)) return "#A3A3A3";
  if(/\btext-neutral-200\b|\btext-zinc-200\b/.test(cls)) return "#E5E5E5";
  return "";
}

function ownerFromColorFixed(c, cls){
  if(["#818CF8", "#A5B4FC", "#6366F1"].includes(c)) return "user";
  if(["#FFC200", "#FACC15", "#EAB308", "#FEF08A"].includes(c)) return "character";
  if(/\btext-indigo-/.test(cls)) return "user";
  if(/\btext-yellow-|\btext-amber-/.test(cls)) return "character";
  return "";
}

function ownerFromColor(color, className){
  return ownerFromColorFixed(normalizeColorValue(color || ""), String(className || "").toLowerCase());
}

function isInsideDetailsElement(el){
  return isDetailsMarkedElement(el);
}

function isDetailsMarkedElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(el.tagName === "DETAILS") return true;
  if(el.getAttribute && el.getAttribute("data-rofan-from-details") === "1") return true;
  return !!(el.closest && el.closest("details,[data-rofan-from-details='1']"));
}

function parseChunks(text){
  const s=(text||"").replace(/\r/g,"");
  const out=[];
  let i=0, normal="";

  const flush=()=>{
    if(!normal) return;
    normal.split(/\n\s*\n+/).map(p=>p.trim()).filter(Boolean)
      .forEach((p, idx)=>out.push({id:"classic-" + out.length + "-" + idx, kind:"normal", text:p, owner:"character", color:"", fromTable:false, fromDetails:false, blockId:"classic-" + out.length}));
    normal="";
  };

  while(i<s.length){
    if(s[i]!=="*"){ normal+=s[i++]; continue; }

    flush();
    i++;

    let content="";
    while(i<s.length && s[i]!=="*"){ content+=s[i++]; }
    if(i<s.length && s[i]==="*") i++;

    out.push({id:"classic-" + out.length, kind:"scene", text:content.trim(), owner:"user", color:"", fromTable:false, fromDetails:false, blockId:"classic-" + out.length});

    while(i<s.length && (s[i]===" " || s[i]==="\t" || s[i]==="\n")){
      i++;
      if(i<s.length && s[i]==="*") break;
    }
  }

  flush();
  return out;
}

function extractHTMLFromMHT(raw){
  const text = String(raw || "");
  const boundaryMatch = text.match(/boundary=(?:"([^"]+)"|([^;\r\n]+))/i);
  if(boundaryMatch){
    const boundary = (boundaryMatch[1] || boundaryMatch[2] || "").trim();
    const parts = text.split("--" + boundary);
    const htmlParts = [];
    for(const part of parts){
      const sepMatch = part.match(/\r?\n\r?\n/);
      if(!sepMatch) continue;
      const sepIndex = sepMatch.index;
      const sepLength = sepMatch[0].length;
      const headers = part.slice(0, sepIndex);
      if(!/Content-Type:\s*text\/html\b/i.test(headers)) continue;
      let body = part.slice(sepIndex + sepLength);
      body = body.replace(/\r?\n--\s*$/g, "");
      const encMatch = headers.match(/Content-Transfer-Encoding:\s*([^\r\n]+)/i);
      const enc = encMatch ? encMatch[1].trim().toLowerCase() : "";
      if(enc.includes("base64")) body = decodeBase64UTF8(body);
      else if(enc.includes("quoted-printable")) body = decodeQuotedPrintableUTF8(body);
      htmlParts.push(body);
    }
    if(htmlParts.length){
      htmlParts.sort((a,b) => scoreHTMLPart(b) - scoreHTMLPart(a));
      return htmlParts[0];
    }
  }

  const docMatch = text.match(/<!doctype\s+html[\s\S]*$/i) || text.match(/<html[\s\S]*$/i) || text.match(/<body[\s\S]*$/i);
  return docMatch ? docMatch[0] : text;
}

function scoreHTMLPart(part){
  const s = String(part || "");
  let score = Math.min(s.length, 500000);
  if(/<!doctype\s+html|<html\b/i.test(s)) score += 500000;
  score += (s.match(/data-narration/gi) || []).length * 1000;
  score += (s.match(/class=["'][^"']*mt-1/gi) || []).length * 1000;
  return score;
}

function decodeBase64UTF8(str){
  const cleaned = String(str || "").replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
  return new TextDecoder("utf-8").decode(bytes);
}

function decodeQuotedPrintableUTF8(str){
  const qp = String(str || "").replace(/=\r?\n/g, "");
  const bytes = [];
  for(let i=0; i<qp.length; i++){
    if(qp[i] === "=" && /^[0-9a-fA-F]{2}$/.test(qp.slice(i+1, i+3))){
      bytes.push(parseInt(qp.slice(i+1, i+3), 16));
      i += 2;
    }else{
      const code = qp.charCodeAt(i);
      if(code <= 0xff) bytes.push(code);
      else{
        const encoded = new TextEncoder().encode(qp[i]);
        encoded.forEach(b => bytes.push(b));
      }
    }
  }
  return new TextDecoder("utf-8").decode(Uint8Array.from(bytes));
}

function extractLikelyChatHTML(html){
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  markDetailsElements(doc.body || doc);
  try{
    const marked = doc.querySelector('[data-rofan-export]');
    if(marked && marked.innerHTML && marked.innerHTML.trim()) return marked.outerHTML;
  }catch(_markErr){}
  const scoreContainer = (el) => {
    if(!el) return 0;
    const textLen = (el.innerText || el.textContent || "").length;
    const pCount = el.querySelectorAll ? el.querySelectorAll("p").length : 0;
    const replyCount = el.querySelectorAll ? el.querySelectorAll("div.mt-1").length : 0;
    const narrationCount = el.querySelectorAll ? el.querySelectorAll("[data-narration]").length : 0;
    return replyCount * 100000 + narrationCount * 20000 + pCount * 1000 + Math.min(textLen, 100000);
  };

  const overflowCandidates = Array.from(doc.querySelectorAll("div"))
    .filter(el => /overflow-y-auto/.test(String(el.className || "")));
  if(overflowCandidates.length){
    overflowCandidates.sort((a,b) => scoreContainer(b) - scoreContainer(a));
    const container = overflowCandidates[0];
    const children = Array.from(container.children || []).filter(el => scoreContainer(el) > 0);
    if(children.length){
      children.sort((a,b) => scoreContainer(b) - scoreContainer(a));
      return children[0].innerHTML || children[0].outerHTML;
    }
    return container.innerHTML;
  }

  const candidates = Array.from(doc.querySelectorAll("main, section, article, div"));
  candidates.push(doc.body);
  candidates.sort((a,b) => scoreContainer(b) - scoreContainer(a));
  const best = candidates.find(el => scoreContainer(el) > 0) || doc.body;
  return best ? best.innerHTML : html;
}

function looksLikeHTML(text){
  return /<!doctype\s+html\b|<html\b|<body\b|<(div|p|span|br|i|em|details|table)\b/i.test(String(text || ""));
}

function decodeBytesSmart(bytes){
  if(bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe){
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if(bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff){
    return new TextDecoder("utf-16be").decode(bytes);
  }
  let text = new TextDecoder("utf-8").decode(bytes);
  const replacementCount = (text.match(/�/g) || []).length;
  if(replacementCount > Math.max(20, text.length * 0.01)){
    try{
      const alt = new TextDecoder("windows-949").decode(bytes);
      if((alt.match(/�/g) || []).length < replacementCount) text = alt;
    }catch(_err){}
  }
  return text.replace(/^\uFEFF/, "");
}

function isZipBytes(bytes){
  return bytes && bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function htmlToPlainText(html){
  const temp = document.createElement("div");
  temp.innerHTML = html || "";
  return (temp.innerText || temp.textContent || "").trim();
}

function sanitizePastedHTML(html){
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  markDetailsElements(doc.body || doc);
  doc.querySelectorAll("script,style,meta,link,iframe,object,embed").forEach(n => n.remove());
  doc.body.querySelectorAll("*").forEach(el => {
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      const value = String(attr.value || "").trim().toLowerCase();
      if(name.startsWith("on")) el.removeAttribute(attr.name);
      if((name === "href" || name === "src") && value.startsWith("javascript:")) el.removeAttribute(attr.name);
    });
  });
  return doc.body.innerHTML;
}

function normalizeForCompare(text){
  return String(text || "")
    .replace(/\s+/g, "")
    .replace(/[“”‘’"']/g, "")
    .trim();
}

function hashString(str){
  let h = 2166136261;
  const s = String(str || "");
  for(let i=0; i<s.length; i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function previewText(text, limit){
  // 중복 후보 검토에서는 내용을 확인해야 하므로 뒤를 생략하지 않고 전체를 보여준다.
  return normalizeParagraphText(text || "");
}

function findNextAnswerBlock(blocks, index){
  for(let i=index + 1; i<blocks.length; i++){
    if(blocks[i].owner === "character") return blocks[i];
    if(blocks[i].owner === "user") return null;
  }
  return null;
}

function findNextUserBlockAfter(blocks, block){
  if(!block) return null;
  const index = blocks.findIndex(b => b && b.id === block.id);
  if(index < 0) return null;
  for(let i=index + 1; i<blocks.length; i++){
    if(blocks[i].owner === "user") return blocks[i];
  }
  return null;
}

function findPrevUserBlock(blocks, index){
  for(let i=index - 1; i>=0; i--){
    if(blocks[i].owner === "user") return blocks[i];
    if(blocks[i].owner === "character") return null;
  }
  return null;
}

function splitSentencesForCompare(text){
  return String(text || "")
    .replace(/([.!?。！？]|[다요죠까네군니다]\.)/g, "$1\n")
    .split(/\n|(?<=[.!?。！？])\s+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => normalizeForCompare(s))
    .filter(s => s.length >= 8);
}

function overlapSentenceCount(a, b){
  const aSet = new Set(splitSentencesForCompare(a));
  const bList = splitSentencesForCompare(b);
  let count = 0;
  bList.forEach(s => { if(aSet.has(s)) count++; });
  return count;
}

function promptRepresentative(prompts){
  const map = new Map();
  prompts.forEach(p => {
    const key = normalizeForCompare(p.text);
    if(!map.has(key)) map.set(key, {text:p.text, count:0, length:p.text.length});
    const item = map.get(key);
    item.count++;
    if(p.text.length > item.length){ item.text = p.text; item.length = p.text.length; }
  });
  return Array.from(map.values()).sort((a,b) => b.count - a.count || b.length - a.length)[0]?.text || prompts[0]?.text || "";
}

function buildDuplicateAnswerGroups(blocks){
  const promptOccurrences = [];
  blocks.forEach((block, index) => {
    if(block.owner !== "user") return;
    const norm = normalizeForCompare(block.text);
    if(norm.length < 30) return;
    const answer = findNextAnswerBlock(blocks, index);
    if(!answer) return;
    promptOccurrences.push({promptBlock:block, answerBlock:answer, promptNorm:norm});
  });

  const parent = Array.from({length:promptOccurrences.length}, (_,i)=>i);
  const find = (x) => parent[x] === x ? x : (parent[x] = find(parent[x]));
  const unite = (a,b) => { const ra=find(a), rb=find(b); if(ra!==rb) parent[rb]=ra; };
  /* 예전에는 모든 지문 쌍(n²/2)을 돌며, 쌍마다 문장 쪼개기 정규식을 다시 돌렸다.
     수천 턴짜리 로그에서는 이것이 불러오기를 몇 분씩 세워 버린 주범이다.
     같은 결과를 이렇게 얻는다:
     ① 완전히 같은 지문(promptNorm 동일)은 Map 으로 한 번에 묶는다.
     ② '문장 2개 이상 겹침'은 문장 → 지문 색인을 만들어, 같은 문장을 가진
        지문끼리만 센다. 문장을 쪼개는 일도 지문마다 한 번씩만 한다.
        수십 개 지문에 다 들어 있는 문장은 상투구라 구분 근거가 못 되므로 넘긴다. */
  const byNorm = new Map();
  promptOccurrences.forEach((occ, idx) => {
    if(!byNorm.has(occ.promptNorm)) byNorm.set(occ.promptNorm, []);
    byNorm.get(occ.promptNorm).push(idx);
  });
  byNorm.forEach(list => { for(let k=1; k<list.length; k++) unite(list[0], list[k]); });
  const sentenceIndex = new Map();   // 문장 → 그 문장을 가진 대표 지문 번호들
  byNorm.forEach(list => {
    const rep = list[0];
    new Set(splitSentencesForCompare(promptOccurrences[rep].promptBlock.text)).forEach(s => {
      if(!sentenceIndex.has(s)) sentenceIndex.set(s, []);
      sentenceIndex.get(s).push(rep);
    });
  });
  const pairShared = new Map();      // "i:j" → 겹친 문장 수
  sentenceIndex.forEach(list => {
    if(list.length < 2 || list.length > 24) return;   // 상투구는 근거에서 뺀다
    for(let a=0; a<list.length; a++){
      for(let b=a+1; b<list.length; b++){
        const key = list[a] + ":" + list[b];
        const shared = (pairShared.get(key) || 0) + 1;
        pairShared.set(key, shared);
        if(shared === 2) unite(list[a], list[b]);
      }
    }
  });
  const promptMap = new Map();
  promptOccurrences.forEach((occ, idx) => {
    const r = find(idx);
    if(!promptMap.has(r)) promptMap.set(r, []);
    promptMap.get(r).push(occ);
  });
  const promptGroups = Array.from(promptMap.values())
    .filter(list => list.length > 1)
    .map(list => {
      const keySeed = list.map(o => o.promptBlock.id).join("|");
      return {key:"prompt-" + hashString(keySeed), type:"prompt", promptText:promptRepresentative(list.map(o => o.promptBlock)), occurrences:list.map(o => ({...o, nextUserBlock: findNextUserBlockAfter(blocks, o.answerBlock)}))};
    });

  const coveredAnswerIds = new Set();
  promptGroups.forEach(g => g.occurrences.forEach(o => coveredAnswerIds.add(o.answerBlock.id)));

  const answerGroups = new Map();
  blocks.forEach((block, index) => {
    if(block.owner !== "character" || coveredAnswerIds.has(block.id)) return;
    const norm = normalizeForCompare(block.text);
    if(norm.length < 80) return;
    const key = "answer-" + hashString(norm);
    if(!answerGroups.has(key)) answerGroups.set(key, {key, type:"answer", promptText:block.text, occurrences:[]});
    answerGroups.get(key).occurrences.push({promptBlock:findPrevUserBlock(blocks, index), answerBlock:block, nextUserBlock:findNextUserBlockAfter(blocks, block)});
  });

  return promptGroups.concat(Array.from(answerGroups.values()).filter(g => g.occurrences.length > 1)).slice(0, 80);
}

function getDroppedBlockIdsFromDuplicateDecisions(groups){
  const dropped = new Set();
  groups.forEach(group => {
    const decision = duplicateDecisions[group.key] || "all";
    if(decision === "all") return;
    group.occurrences.forEach(occ => {
      const keepId = occ.answerBlock ? occ.answerBlock.id : (occ.promptBlock ? occ.promptBlock.id : "");
      if(keepId === decision) return;
      /* prompt 묶음은 '같은 유저 지문이 반복된' 것이므로 지문·응답을 함께 지우는 게 맞다.
         answer 묶음은 '서로 다른 지문에 같은 응답이 돌아온' 것이라 지문은 각기 다른 내용이다.
         함께 지우면 사용자가 쓴 다른 지문까지 사라진다(실측: 중복 답변 정리 후 유저 지문 2개 증발). */
      if(group.type !== "answer" && occ.promptBlock) dropped.add(occ.promptBlock.id);
      if(occ.answerBlock) dropped.add(occ.answerBlock.id);
    });
  });
  return dropped;
}

function countSimpleSentences(text){
  const parts = String(text || "").split(/[.!?。！？\n]+/).map(s => s.trim()).filter(Boolean);
  return Math.max(1, parts.length || 0);
}

function isOocPrompt(text){
  return /ooc/i.test(String(text || ""));
}

function isTrivialContinuationPrompt(text){
  const t = normalizeParagraphText(text || "");
  if(!t) return true;
  if(/^[\s*＊·•・.。…\-—_]+$/.test(t)) return true;
  if(/이어|이어서|계속|계속해서|다음|출력|응답/.test(t) && countSimpleSentences(t) <= 1 && t.length <= 90) return true;
  return false;
}

function stripBracketedOocText(text){
  let t = String(text || "");
  const stripInline = value => String(value || "")
    .replace(/\[[^\]]*ooc[^\]]*\]/gi, "")
    .replace(/<[^>]*ooc[^>]*>/gi, "")
    .replace(/\*\*[^*]*ooc[^*]*\*\*/gi, "")
    .replace(/\([^)]*ooc[^)]*\)/gi, "")
    .replace(/【[^】]*ooc[^】]*】/gi, "")
    .replace(/「[^」]*ooc[^」]*」/gi, "");
  t = stripInline(t);
  const paragraphs = t.split(/\n\s*\n/).map(part => {
    const cleaned = stripInline(part).trim();
    if(/ooc/i.test(cleaned)) return "";
    return cleaned;
  }).filter(Boolean);
  return paragraphs.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

function getOocReviewKey(block){
  return "ooc-" + (block && block.id ? block.id : hashString(block ? block.text : ""));
}

function buildOocReviewItems(blocks, alreadyDropped){
  if(activeMode !== "chat") return [];
  const cascade = oocCascadeModeEl && oocCascadeModeEl.value === "cascade";
  const items = [];
  for(let i=0; i<blocks.length; i++){
    const block = blocks[i];
    if(!block || block.owner !== "user" || !isOocPrompt(block.text) || (alreadyDropped && alreadyDropped.has(block.id))) continue;
    const answerBlocks = [];
    const continuationBlocks = [];   // cascade 로 건너뛴 "계속." 류 이어쓰기 지문
    let j = i + 1;
    while(j < blocks.length){
      const cur = blocks[j];
      if(!cur) { j++; continue; }
      if(alreadyDropped && alreadyDropped.has(cur.id)){ j++; continue; }
      if(cur.owner === "character"){
        answerBlocks.push(cur);
        j++;
        continue;
      }
      if(cur.owner === "user"){
        if(cascade && isTrivialContinuationPrompt(cur.text)){
          /* "계속." 같은 이어쓰기 지문은 건너뛰기만 하고 어디에도 담지 않았다.
             그래서 "응답까지 삭제"를 골라도 앞뒤 응답만 지워지고 이 지문 한 줄이
             혼자 남았다. 함께 지울 수 있도록 목록에 담아 둔다. */
          continuationBlocks.push(cur);
          j++;
          continue;
        }
        break;
      }
      j++;
    }
    items.push({key:getOocReviewKey(block), promptBlock:block, answerBlocks, continuationBlocks});
  }
  return items.slice(0, 120);
}

function getDroppedBlockIdsFromOocDecisions(items){
  const dropped = new Set();
  (items || []).forEach(item => {
    const decision = oocDecisions[item.key] || "strip";
    if(decision === "prompt" || decision === "delete"){
      if(item.promptBlock) dropped.add(item.promptBlock.id);
    }
    if(decision === "delete"){
      item.answerBlocks.forEach(b => dropped.add(b.id));
      (item.continuationBlocks || []).forEach(b => dropped.add(b.id));
    }
  });
  return dropped;
}

function getOocStripMap(items){
  const map = new Map();
  (items || []).forEach(item => {
    const decision = oocDecisions[item.key] || "strip";
    if(decision === "strip" && item.promptBlock) map.set(item.promptBlock.id, true);
  });
  return map;
}

function mergeSets(){
  const merged = new Set();
  Array.from(arguments).forEach(set => {
    if(!set) return;
    set.forEach(v => merged.add(v));
  });
  return merged;
}

function splitTokens(raw){
  return (raw || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
}

function getProtectTokens(){
  if (!protectEnabledEl.checked) return [];
  return splitTokens(protectTokenEl.value || "");
}

function getDeleteContainsTokens(){
  if (!deleteContainsEnabledEl.checked) return [];
  /* 화자 구분에 쓰는 말(유저 · 캐릭터 · 찾은 이름 · 프로필)은 삭제 키워드로 치지 않는다 — 용도가 다르다 */
  let sw = null; try { sw = typeof txSpeakerWords === "function" ? txSpeakerWords() : null; } catch (e) { sw = null; }
  return splitTokens(deleteContainsTokenEl.value || "").filter(t => !(sw && sw.has(String(t).trim().toLowerCase())));
}
/* 삭제 키워드를 찾을 글: 문단의 화자 이름표(「이름 | 」 · 「이름: 」 · 「[이름] 」 · ■ 이름 줄)는 빼고 본다 */
function deleteScanText(t){
  let known = []; try { known = typeof txKnown === "function" ? txKnown() : []; } catch (e) { known = []; }
  return String(t || "").split("\n").map(function(L){
    try {
      if (typeof labelOf === "function" && labelOf(L, known)) return "";
      const r = typeof speakerOf === "function" ? speakerOf(L, known) : null;
      if (r && r.who && r.rest) return r.rest;
    } catch (e) {}
    return L;
  }).join("\n");
}

function isProtectedText(t, tokens){
  if (!t || !tokens || tokens.length === 0) return false;
  return tokens.some(tok => tok && t.includes(tok));
}

function shouldDeleteByContains(t, tokens){
  if (!t || !tokens || tokens.length === 0) return false;
  const text = deleteScanText(t);
  const lowerText = text.toLowerCase();
  return tokens.some(tok => {
    if(!tok) return false;
    const token = String(tok);
    return lowerText.includes(token.toLowerCase());
  });
}

function getContainsGroupKey(chunk){
  return "contains-" + hashString((chunk.owner || "") + "|" + (chunk.kind || "") + "|" + String(chunk.text || ""));
}

function getContainsSnippet(text){
  const t = normalizeParagraphText(text || "");
  if(!t) return "빈 문단";
  return t.length > 25 ? t.slice(0, 25) + "…" : t;
}

function getTokenKey(token){
  return "token-" + hashString(String(token || "").toLowerCase());
}

function tokenMatchesText(text, token){
  if(!text || !token) return false;
  return String(text).toLowerCase().includes(String(token).toLowerCase());
}

function getChunkKey(chunk, index){
  return "chunk-" + (chunk.blockId || "x") + "-" + hashString((chunk.owner || "") + "|" + (chunk.kind || "") + "|" + normalizeForCompare(chunk.text)) + "-" + index;
}

function buildContainsReviewItems(chunks, dropBlockIds, deleteTokens, dropChunkIds){
  const tokens = getProtectTokens();
  if(!deleteContainsEnabledEl.checked || deleteContainsModeEl.value !== "review" || !deleteTokens.length) return [];
  const tokenGroups = new Map();
  deleteTokens.forEach(rawToken => {
    const token = String(rawToken || "").trim();
    if(!token) return;
    const tokenKey = getTokenKey(token);
    if(!tokenGroups.has(tokenKey)) tokenGroups.set(tokenKey, { token, tokenKey, rows:new Map(), count:0 });
  });

  chunks.map((chunk, index) => ({chunk, index, key:getChunkKey(chunk, index), groupKey:getContainsGroupKey(chunk)}))
    .filter(item => !dropBlockIds.has(item.chunk.blockId))
    .filter(item => !(dropChunkIds && dropChunkIds.has(item.chunk.id)))
    .filter(item => !isProtectedText(item.chunk.text, tokens))
    .forEach(item => {
      const scan = deleteScanText(item.chunk.text);
      deleteTokens.forEach(rawToken => {
        const token = String(rawToken || "").trim();
        if(!token || !tokenMatchesText(scan, token)) return;
        const tokenKey = getTokenKey(token);
        const group = tokenGroups.get(tokenKey);
        if(!group) return;
        if(!group.rows.has(item.groupKey)) group.rows.set(item.groupKey, {...item, count:0, keys:[]});
        const row = group.rows.get(item.groupKey);
        row.count++;
        row.keys.push(item.key);
        group.count++;
      });
    });

  return Array.from(tokenGroups.values())
    .map(group => ({...group, rows:Array.from(group.rows.values())}))
    .filter(group => group.rows.length > 0);
}

function isEmoticonLine(value){
  const t = String(value || "").replace(/\s+/g, "");
  if(!t) return false;
  if(t.length <= 2) return true;                                   // ^^  :)  ;;  TT  ㅜㅜ
  /* 같은 기호만 3개 이상 이어지면 그건 구분선이다("---", "***", "~~~~").
     이 줄이 없으면 "---" 가 아래 '눈-입-눈' 꼴에 걸려 이모티콘으로 오인된다. */
  if(/^(.)\1+$/.test(t)) return false;
  if(t.length > 8) return false;
  if(/^(.)[-_~.·ㅡ,;'"^]{1,2}\1[;,]?$/.test(t)) return true;        // ^_^  -_-  T_T  @_@  ^ㅡ^  ^^;
  if(/^[:;=8xX][-~'^]?[)(\[\]dDpPoO03cC<>|\\/]{1,3}$/.test(t)) return true;   // :)  ;-D  =3  :'(
  if(/^[)(\[\]dDpP<>]{1,3}[-~'^]?[:;=8]$/.test(t)) return true;    // (:  D-;
  if(/^[\^><\-~][_\-.ㅡ~,;]?[\^><\-~][;,]?$/.test(t)) return true;  // >_<  ^-^  ~_~
  if(/^[(\[].{1,5}[)\]]$/.test(t) && /[\^_·ㅡ~><'"]/.test(t)) return true;   // (^_^)  (_ _)
  return false;
}

function isDecorOnlyLine(line, preserveSet){
  const s=(line||"").trim();
  if(!s) return false;
  if(isProtectedChapterSeparatorLine(s, preserveSet)) return false;
  if(isEmoticonLine(s)) return false;
  /* 문장부호만 있는 줄은 구분선이 아니라 대사다.
     "…" "!!!" "?!" "……" "," 같은 줄은 인물의 말이므로 지우지도, 따옴표를 빼지도 않는다.
     (아래 목록에서 . , ! ? ; : ' " · 을 뺀 이유. 예전에는 !!! 과 ;;; 이 구분선으로 지워졌다) */
  if(/^[.,!?;:'"·…‥、。！？，；：]+$/.test(s)) return false;
  if(/^[-*_—–]{3,}$/.test(s)) return true;
  if(/^[<>\[\]\(\){}|\\/•`~@#$%^&+=-]+$/.test(s)) return true;
  /* 여기까지는 아스키 대시 계열만 잡았다. 실제 로그에서 훨씬 자주 쓰이는
     ─ ━ ═ ― ┈ ▬ 같은 괘선·전각 기호와, 사이에 공백을 둔 "- - -" · "★ ★ ★" 꼴은
     그대로 남아 "구분선 제거"를 켜도 지워지지 않았다.
     기준은 그대로다 — 그 줄이 '기호와 공백뿐'이고 기호가 3개 이상일 때만.
     온점·말줄임표(. … ‥)는 v150 합의대로 여전히 제외한다(문장으로 오인 삭제 방지). */
  const symbols = "─━═―⎯﹘﹣－＿＝＊～〜⁓┄┈┉╌╍▬▭▮▯■□▪▫◆◇◈●○◎★☆✦✧✱✲❋※＃＠＄％＾＆＋";
  const symbolOnly = new RegExp("^[" + symbols + "\\-*_—–~=+#·•|/\\\\<>\\[\\](){}\\s]+$");
  if(symbolOnly.test(s)){
    const marks = s.replace(/\s+/g, "");
    if(marks.length >= 3) return true;
  }
  return false;
}

function isDecorOnlyParagraph(p, preserveSet){
  const lines=(p||"").split("\n").map(l=>l.trim()).filter(Boolean);
  if(!lines.length) return false;
  if(lines.some(l => isProtectedChapterSeparatorLine(l, preserveSet))) return false;
  return lines.every(l => isDecorOnlyLine(l, preserveSet));
}

function removeDecorLines(p, preserveSet){
  const kept = (p||"").split("\n").filter(l => !isDecorOnlyLine(l, preserveSet));
  return kept.join("\n").trim();
}

function shouldRemoveCellEmptyLines(){
  return !!(removeCellEmptyLinesEl && removeCellEmptyLinesEl.checked);
}

function normalizeBlankLinesInsideCell(text){
  if(removeEmptyLinesEl.checked || shouldRemoveCellEmptyLines()){
    return String(text || "").replace(/\n\s*\n+/g,"\n");
  }
  return text;
}

function isTableLikeText(t){
  const s = (t || "").trim();
  if (!s) return false;
  if (/^\|.*\|$/.test(s)) return true;
  if (/^[\s|:.-]{3,}$/.test(s) && s.includes("|")) return true;
  return false;
}

function stripFencedAndTableChunks(chunks){
  const list = chunks || [];
  const fence = /^\s*(?:```+|'{3,})\s*[^\s|]*\s*$/;
  const drop = new Set();
  let i = 0;
  while(i < list.length){
    const bid = list[i] && list[i].blockId;
    let j = i;
    while(j < list.length && ((list[j] && list[j].blockId) === bid)) j++;
    const local = [];
    for(let x = i; x < j; x++) if(fence.test(String(list[x] && list[x].text || ""))) local.push(x);
    let k = 0;
    while(k + 1 < local.length){
      for(let y = local[k]; y <= local[k + 1]; y++) drop.add(y);
      k += 2;
    }
    if(k < local.length){ for(let y = local[k]; y < j; y++) drop.add(y); }
    i = j;
  }
  const out = [];
  list.forEach((c, x) => {
    if(drop.has(x)) return;
    const t = String(c && c.text || "");
    if(c.fromTable || isTableLikeText(t)) return;
    out.push(c);
  });
  return out;
}

function createStructuralDeletePlan(chunks, dropBlockIds){
  const tokens = getProtectTokens();
  const dropChunkIds = new Set();
  (chunks || []).forEach(chunk => {
    if(!chunk || (dropBlockIds && dropBlockIds.has(chunk.blockId))) return;
    const t = String(chunk.text || "").trim();
    if(!t) return;
    const protectedHere = isProtectedText(t, tokens);
    if(removeTablesEl.checked && !protectedHere && (chunk.fromTable || isRemovableBlockText(t))){
      // 표/블록 제거는 문단 단위(chunk)로만 처리합니다.
      // 같은 응답 블록 안의 뒤쪽 지문까지 blockId로 삭제하지 않도록 여기에서 범위를 고정합니다.
      dropChunkIds.add(chunk.id);
    }
  });
  return { dropBlockIds: dropBlockIds || new Set(), dropChunkIds };
}

function stripEmojiChars(s){
  /* 이모지 본체와 그에 딸린 것들(이어붙임·표현선택자·피부색)만 걷어 낸다.
     Emoji_Component 를 통째로 쓰면 숫자·# 까지 딸려 와 "123" 이 이모지 줄이 된다. */
  return String(s || "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[\u200D\uFE0E\uFE0F\u20E3]/g, "")
    .replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");
}

function isEmojiOnlyLine(line){
  const t = String(line || "").trim();
  if(!t || !EMOJI_RE.test(t)) return false;
  return !stripEmojiChars(t).trim();
}

function hasQuoteMarkSymbol(text){
  const t = String(text || "");
  for(const ch of t){
    if(EMOJI_RE.test(ch)) continue;                  // 이모지는 다른 선택지가 맡는다
    if(QUOTE_MARK_CHARS.indexOf(ch) >= 0) return true;
    try{ if(/\p{S}/u.test(ch)) return true; }catch(_){}   // 수학·통화·기타 기호
  }
  return false;
}

function isTagOnlyLine(line){
  const t = String(line || "").trim();
  if(!t || t.indexOf("<") < 0) return false;
  return !t.replace(/<[^<>]*>/g, "").trim();
}

function everyTextLine(text, fn){
  const lines = String(text || "").split("\n").map(l => l.trim()).filter(Boolean);
  return lines.length ? lines.every(fn) : false;
}

function shouldSkipQuote(text){
  const mode = quoteSkipEmojiEl ? quoteSkipEmojiEl.value : "none";
  if(mode === "any" && EMOJI_RE.test(String(text || ""))) return true;
  if(mode === "only" && everyTextLine(text, isEmojiOnlyLine)) return true;
  if(quoteSkipTagsEl && quoteSkipTagsEl.checked && everyTextLine(text, isTagOnlyLine)) return true;
  if(quoteSkipSymbolsEl && quoteSkipSymbolsEl.checked && hasQuoteMarkSymbol(text)) return true;
  return false;
}

function isAlreadyQuoted(t){
  const pairs=[['"','"'],['“','”'],['‘','’']];
  return pairs.some(([o,c])=>t.startsWith(o) && t.endsWith(c) && t.length>=2);
}

function getQuotes(style){
  if(style==="straight") return ['"', '"'];
  if(style==="doubleCurly") return ['“', '”'];
  if(style==="singleCurly") return ['‘', '’'];
  return ["",""];
}

function wrapWithQuotes(text, openQ, closeQ){
  const t = String(text == null ? "" : text);
  if(!(quoteSkipTagsEl && quoteSkipTagsEl.checked)) return openQ + t + closeQ;
  const m = t.match(/^((?:\s*<[^<>]+>)*\s*)([\s\S]*?)(\s*(?:<[^<>]+>\s*)*)$/);
  if(!m) return openQ + t + closeQ;
  if(!m[2].trim()) return t;                 // 글자가 없으면 붙일 이유가 없다
  return m[1] + openQ + m[2] + closeQ + m[3];
}

function normalizeDetailsTagDelimiters(value){
  return String(value || "")
    .replace(/&lt;\s*(\/?)\s*(details\b[^&<>]*?)&gt;/gi, function(_m, slash, body){ return "<" + (slash || "") + body.trim() + ">"; })
    .replace(/&lt;\s*(\/?)\s*(summary\b[^&<>]*?)&gt;/gi, function(_m, slash, body){ return "<" + (slash || "") + body.trim() + ">"; });
}

function detailsLineToPlain(value){
  const holder = document.createElement("div");
  holder.innerHTML = String(value || "")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n")
    .replace(/<\/div\s*>/gi, "\n");
  return (holder.innerText || holder.textContent || String(value || ""))
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\r/g, "")
    .trim();
}

function protectedLinesFromDetailsText(value, tokens){
  if(!tokens || !tokens.length) return "";
  let inner = normalizeDetailsTagDelimiters(value)
    .replace(/<summary\b[^>]*>[\s\S]*?<\/summary\s*>/gi, function(summary){
      return "\n" + summary.replace(/<\/?summary\b[^>]*>/gi, "") + "\n";
    })
    .replace(/<\/?(?:details|summary)\b[^>]*>/gi, "\n");
  inner = inner
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n")
    .replace(/<\/div\s*>/gi, "\n");
  const lines = inner.split(/\n+/)
    .map(detailsLineToPlain)
    .map(line => line.trim())
    .filter(Boolean);
  return lines.filter(line => isProtectedText(line, tokens)).join("\n\n");
}

function appendDetailsKept(out, hidden, tokens){
  const kept = protectedLinesFromDetailsText(hidden, tokens);
  if(!kept) return out;
  return out + (out && !/\n\n$/.test(out) ? "\n\n" : "") + kept + "\n\n";
}

function stripDetailsSegmentsFromText(value, tokens, state){
  let src = normalizeDetailsTagDelimiters(value);
  if(!src) return "";
  const tagRe = /<\/?(?:details|summary)\b[^>]*>/gi;
  let out = "";
  let hidden = "";
  let idx = 0;
  let inDetails = !!(state && state.open);
  let match;
  while((match = tagRe.exec(src))){
    const tag = match[0];
    const before = src.slice(idx, match.index);
    const lower = tag.toLowerCase();
    if(inDetails) hidden += before;
    else out += before;

    if(/^<details\b/i.test(tag)){
      if(!inDetails){
        inDetails = true;
        hidden = "";
      }else{
        hidden += tag;
      }
    }else if(/^<\/details/i.test(tag)){
      if(inDetails){
        out = appendDetailsKept(out, hidden, tokens);
        hidden = "";
        inDetails = false;
      }
      // details 닫힘 태그 자체는 항상 버립니다.
    }else{
      // summary 태그는 접힘 토큰의 일부라서 밖에 있어도 버리고, 안에 있으면 보호어 판정용 숨김 버퍼에만 둡니다.
      if(inDetails) hidden += tag;
    }
    idx = tagRe.lastIndex;
  }
  const tail = src.slice(idx);
  if(inDetails){
    hidden += tail;
    out = appendDetailsKept(out, hidden, tokens);
  }else{
    out += tail;
  }
  if(state) state.open = inDetails;
  return out
    .replace(/^\s*<\/?summary\b[^>]*>.*?<\/summary\s*>\s*$/gim, "")
    .replace(/^\s*<\/?(?:details|summary)\b[^>]*>\s*$/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function filterDetailsByProtection(text, tokens){
  return stripDetailsSegmentsFromText(text, tokens || getProtectTokens(), {open:false});
}

function markDetailsElements(root){
  if(!root || !root.querySelectorAll) return;
  root.querySelectorAll("details, details *").forEach(function(el){
    try{ el.setAttribute("data-rofan-from-details", "1"); }catch(_err){}
  });
}

function applyDetailsRemovalToChunks(chunks){
  if(!removeDetailsEl || !removeDetailsEl.checked) return chunks || [];
  const tokens = getProtectTokens();
  const out = [];
  const state = {open:false};
  (chunks || []).forEach(function(chunk){
    if(!chunk) return;
    const next = Object.assign({}, chunk);
    if(next.fromDetails){
      next.text = protectedLinesFromDetailsText(next.text || "", tokens);
      next.fromDetails = false;
      state.open = false;
    }else{
      next.text = stripDetailsSegmentsFromText(next.text || "", tokens, state);
    }
    if(String(next.text || "").trim()) out.push(next);
  });
  return out;
}

function parseRofanCommentAttrs(src){
  const attrs = {};
  String(src || "").split(";").forEach(part => {
    const eq = part.indexOf("=");
    if(eq < 0) return;
    const key = part.slice(0, eq).trim().toLowerCase();
    const val = part.slice(eq + 1).trim();
    if(key) attrs[key] = val;
  });
  return attrs;
}

function parseStructuredMarkdownToChunks(raw){
  const text = String(raw || '').replace(/\r/g, '');
  const re = /<!--\s*rofan:([^>]*)-->/gi;
  let match, last = 0, items = [];
  while((match = re.exec(text))){
    if(items.length){ items[items.length - 1].body = text.slice(last, match.index).trim(); }
    const attrs = parseRofanCommentAttrs(match[1] || "");
    const owner = safeMetaValue(attrs.owner, 'character');
    const kind = safeMetaValue(attrs.kind, 'normal');
    let block = safeMetaValue(attrs.block || attrs.blockid || attrs['block-id'], '');
    if(!block){
      const prev = items[items.length - 1];
      block = prev && prev.owner === owner ? prev.block : ('md-' + items.length);
    }
    items.push({owner, kind, block, body:''});
    last = re.lastIndex;
  }
  if(!items.length) return null;
  items[items.length - 1].body = text.slice(last).trim();
  const chunks = [];
  let seq = 0;
  items.forEach((it) => {
    String(it.body || '').split(/\n\s*\n+/).map(p => p.trim()).filter(Boolean).forEach(p => {
      chunks.push({id:'mdc-' + (seq++), kind:it.kind || 'normal', owner:it.owner || 'character', text:p, color:'', fromTable:false, fromDetails:false, blockId:it.block || ('md-' + seq)});
    });
  });
  return chunks.length ? normalizeChunkResponseBlocks(chunks) : null;
}

function structuredMarkdownToHtml(raw){
  const chunks = parseStructuredMarkdownToChunks(raw);
  return chunks ? structuredItemsToHtml(chunks.map(c => ({blockId:c.blockId, owner:c.owner, kind:c.kind, text:c.text}))) : '';
}

function stripFoldedDetailsForImport(input){
  /* 접힘을 지우던 예전 경로. 접힘 내용도 본문이라 더는 지우지 않는다.
     호출자가 남아 있어도 안전하도록 원문을 그대로 돌려준다. */
  return String(input || '');
}

function parseHtmlToRofanChunks(html){
  /* 원본 웹 경로 그대로: 정리 → 본문 추출 → 청크 파싱.
     예전에는 여기서 stripFoldedDetailsForImport 로 접힘을 미리 지우고,
     그 뒤 details/detail/summary 노드까지 제거했다.
     가져오기 단계에서 접힘이 통째로 사라진 진짜 원인이 이 두 줄이었다.
     접힘 내용은 본문이므로 파서에 그대로 넘긴다. */
  const holder = document.createElement('div');
  holder.innerHTML = sanitizePastedHTML(extractLikelyChatHTML(String(html || '')));
  try{ if(typeof openAllFolds === "function") openAllFolds(holder); }catch(_foldErr){}
  return parseRofanChatChunks(holder).chunks || [];
}

function fileContentToChunks(raw, fileName){
  const lower = String(fileName || '').toLowerCase();
  const text = String(raw || '');
  if(/\.(md|markdown)$/i.test(lower) || /<!--\s*rofan:/i.test(text)){
    const chunks = parseStructuredMarkdownToChunks(text);
    if(chunks && chunks.length) return chunks;
  }
  if(/\.(mht|mhtml)$/i.test(lower) || /MIME-Version:\s*1\.0/i.test(text) || /Content-Type:\s*multipart\/related/i.test(text)){
    const html = extractHTMLFromMHT(text);
    const chunks = parseHtmlToRofanChunks(html);
    if(chunks && chunks.length) return chunks;
  }
  if(/\.(html|htm)$/i.test(lower) || looksLikeHTML(text)){
    const chunks = parseHtmlToRofanChunks(text);
    if(chunks && chunks.length) return chunks;
  }
  return null;
}

function getCRCTable(){
  if(CRC_TABLE) return CRC_TABLE;
  CRC_TABLE = new Uint32Array(256);
  for(let n=0; n<256; n++){
    let c=n;
    for(let k=0; k<8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[n] = c >>> 0;
  }
  return CRC_TABLE;
}

function crc32(bytes){
  const table = getCRCTable();
  let c = 0 ^ -1;
  for(let i=0; i<bytes.length; i++) c = (c >>> 8) ^ table[(c ^ bytes[i]) & 0xff];
  return (c ^ -1) >>> 0;
}

function dosDateTime(date){
  const d = date || new Date();
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds()/2)) & 31);
  const day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth()+1) << 5) | d.getDate();
  return {time, day};
}

function writeU16(dv, offset, value){ dv.setUint16(offset, value, true); }
function writeU32(dv, offset, value){ dv.setUint32(offset, value >>> 0, true); }
function createZipBlob(entries, type){
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const dt = dosDateTime(new Date());
  entries.forEach(entry => {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data || ""));
    const crc = crc32(dataBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    writeU32(dv,0,0x04034b50); writeU16(dv,4,20); writeU16(dv,6,0x0800); writeU16(dv,8,0);
    writeU16(dv,10,dt.time); writeU16(dv,12,dt.day); writeU32(dv,14,crc); writeU32(dv,18,dataBytes.length); writeU32(dv,22,dataBytes.length);
    writeU16(dv,26,nameBytes.length); writeU16(dv,28,0); local.set(nameBytes,30);
    chunks.push(local, dataBytes);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    writeU32(cdv,0,0x02014b50); writeU16(cdv,4,20); writeU16(cdv,6,20); writeU16(cdv,8,0x0800); writeU16(cdv,10,0);
    writeU16(cdv,12,dt.time); writeU16(cdv,14,dt.day); writeU32(cdv,16,crc); writeU32(cdv,20,dataBytes.length); writeU32(cdv,24,dataBytes.length);
    writeU16(cdv,28,nameBytes.length); writeU16(cdv,30,0); writeU16(cdv,32,0); writeU16(cdv,34,0); writeU16(cdv,36,0); writeU32(cdv,38,0); writeU32(cdv,42,offset);
    cd.set(nameBytes,46);
    central.push(cd);
    offset += local.length + dataBytes.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const centralOffset = offset;
  chunks.push(...central);
  const end = new Uint8Array(22);
  const edv = new DataView(end.buffer);
  writeU32(edv,0,0x06054b50); writeU16(edv,4,0); writeU16(edv,6,0); writeU16(edv,8,entries.length); writeU16(edv,10,entries.length); writeU32(edv,12,centralSize); writeU32(edv,16,centralOffset); writeU16(edv,20,0);
  chunks.push(end);
  return new Blob(chunks, {type:type || "application/zip"});
}

function writeU32(dv, offset, value){ dv.setUint32(offset, value >>> 0, true); }
function createZipBlob(entries, type){
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const dt = dosDateTime(new Date());
  entries.forEach(entry => {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data || ""));
    const crc = crc32(dataBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    writeU32(dv,0,0x04034b50); writeU16(dv,4,20); writeU16(dv,6,0x0800); writeU16(dv,8,0);
    writeU16(dv,10,dt.time); writeU16(dv,12,dt.day); writeU32(dv,14,crc); writeU32(dv,18,dataBytes.length); writeU32(dv,22,dataBytes.length);
    writeU16(dv,26,nameBytes.length); writeU16(dv,28,0); local.set(nameBytes,30);
    chunks.push(local, dataBytes);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    writeU32(cdv,0,0x02014b50); writeU16(cdv,4,20); writeU16(cdv,6,20); writeU16(cdv,8,0x0800); writeU16(cdv,10,0);
    writeU16(cdv,12,dt.time); writeU16(cdv,14,dt.day); writeU32(cdv,16,crc); writeU32(cdv,20,dataBytes.length); writeU32(cdv,24,dataBytes.length);
    writeU16(cdv,28,nameBytes.length); writeU16(cdv,30,0); writeU16(cdv,32,0); writeU16(cdv,34,0); writeU16(cdv,36,0); writeU32(cdv,38,0); writeU32(cdv,42,offset);
    cd.set(nameBytes,46);
    central.push(cd);
    offset += local.length + dataBytes.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const centralOffset = offset;
  chunks.push(...central);
  const end = new Uint8Array(22);
  const edv = new DataView(end.buffer);
  writeU32(edv,0,0x06054b50); writeU16(edv,4,0); writeU16(edv,6,0); writeU16(edv,8,entries.length); writeU16(edv,10,entries.length); writeU32(edv,12,centralSize); writeU32(edv,16,centralOffset); writeU16(edv,20,0);
  chunks.push(end);
  return new Blob(chunks, {type:type || "application/zip"});
}

function createZipBlob(entries, type){
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const dt = dosDateTime(new Date());
  entries.forEach(entry => {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data || ""));
    const crc = crc32(dataBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    writeU32(dv,0,0x04034b50); writeU16(dv,4,20); writeU16(dv,6,0x0800); writeU16(dv,8,0);
    writeU16(dv,10,dt.time); writeU16(dv,12,dt.day); writeU32(dv,14,crc); writeU32(dv,18,dataBytes.length); writeU32(dv,22,dataBytes.length);
    writeU16(dv,26,nameBytes.length); writeU16(dv,28,0); local.set(nameBytes,30);
    chunks.push(local, dataBytes);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    writeU32(cdv,0,0x02014b50); writeU16(cdv,4,20); writeU16(cdv,6,20); writeU16(cdv,8,0x0800); writeU16(cdv,10,0);
    writeU16(cdv,12,dt.time); writeU16(cdv,14,dt.day); writeU32(cdv,16,crc); writeU32(cdv,20,dataBytes.length); writeU32(cdv,24,dataBytes.length);
    writeU16(cdv,28,nameBytes.length); writeU16(cdv,30,0); writeU16(cdv,32,0); writeU16(cdv,34,0); writeU16(cdv,36,0); writeU32(cdv,38,0); writeU32(cdv,42,offset);
    cd.set(nameBytes,46);
    central.push(cd);
    offset += local.length + dataBytes.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const centralOffset = offset;
  chunks.push(...central);
  const end = new Uint8Array(22);
  const edv = new DataView(end.buffer);
  writeU32(edv,0,0x06054b50); writeU16(edv,4,0); writeU16(edv,6,0); writeU16(edv,8,entries.length); writeU16(edv,10,entries.length); writeU32(edv,12,centralSize); writeU32(edv,16,centralOffset); writeU16(edv,20,0);
  chunks.push(end);
  return new Blob(chunks, {type:type || "application/zip"});
}

function escapeXML(str){
  return String(str || "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");
}

function countTermInsensitive(text, term){
  const hay = String(text || "").toLowerCase();
  const needle = String(term || "").toLowerCase();
  if(!needle) return 0;
  let count = 0, pos = 0;
  while((pos = hay.indexOf(needle, pos)) !== -1){ count++; pos += needle.length; }
  return count;
}

function getTemplateRiskTerms(text){
  const source = String(text || "");
  const found = new Map();
  const re = new RegExp("\\{\\{\\s*([^{}\\n\\r]+?)\\s*\\}\\}", "g");
  let match;
  while((match = re.exec(source))){
    const inner = String(match[1] || "").trim();
    if(!inner) continue;
    const term = String(match[0] || "").trim();
    const key = term.toLowerCase();
    if(!found.has(key)) found.set(key, {term, count:0});
    found.get(key).count++;
  }
  return Array.from(found.values());
}

function escapeHTML(str){
  return String(str || "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#039;");
}

function escapeAttr(str){
  return escapeHTML(str).replace(/`/g,"&#096;");
}

function isProtectedChapterSeparatorLine(line, preserveSet){
  const s = (line || "").trim();
  return !!(s && preserveSet && preserveSet.has(s));
}

function getProtectedChapterSeparators(){
  const out = new Set();
  const sep = chapterSeparatorEl ? String(chapterSeparatorEl.value || "").trim() : "";
  const mode = chapterSplitModeEl ? chapterSplitModeEl.value : "";
  if(sep && mode === "separator") out.add(sep);
  return out;
}

function stripHTMLTags(text){
  return String(text || "").replace(/<[^>]*>/g, "");
}

function safeMetaValue(value, fallback){
  const v = String(value || "").replace(/[;\n>]/g, "").trim();
  return v || fallback;
}

function openAllFolds(root){
  if(!root || !root.querySelectorAll) return;
  try{
    root.querySelectorAll("details").forEach(d => { d.open = true; d.setAttribute("open",""); });
    root.querySelectorAll("[hidden]").forEach(d => d.removeAttribute("hidden"));
    root.querySelectorAll('[aria-hidden="true"]').forEach(d => d.removeAttribute("aria-hidden"));
    root.querySelectorAll('[style*="display"],[style*="visibility"]').forEach(d => {
      const v = String(d.getAttribute("style") || "")
        .replace(/display\s*:\s*none\s*;?/gi, "")
        .replace(/visibility\s*:\s*hidden\s*;?/gi, "");
      if(v.trim()) d.setAttribute("style", v); else d.removeAttribute("style");
    });
    root.querySelectorAll("[class]").forEach(d => {
      const kept = String(d.getAttribute("class") || "").split(/\s+/)
        .filter(c => c && !/^(hidden|invisible)$/.test(c));
      if(kept.length) d.setAttribute("class", kept.join(" ")); else d.removeAttribute("class");
    });
    let guard = 0;
    const deepest = () => {
      for(const d of root.querySelectorAll("details")) if(!d.querySelector("details")) return d;
      return null;
    };
    let d;
    while((d = deepest()) && guard++ < 200){
      const sum = d.querySelector(":scope > summary");
      const sumText = sum ? (sum.innerText || sum.textContent || "").trim() : "";
      if(sum) sum.remove();
      const inner = (d.innerText || d.textContent || "");
      const lines = ["<details>"];
      if(sumText) lines.push("<summary>" + sumText + "</summary>");
      inner.split(/\n/).forEach(l => { const t = l.replace(/\s+$/,""); if(t.trim()) lines.push(t); });
      lines.push("</details>");
      const box = document.createElement("div");
      lines.forEach((l, i) => {
        if(i) box.appendChild(document.createElement("br"));
        box.appendChild(document.createTextNode(l));
      });
      d.replaceWith(box);
    }
  }catch(_err){}
}

function plainTextToHtml(text){
  return String(text || "").replace(/\r/g, "").split(/\n\s*\n+/).map(p => `<p>${escapeHTML(p).replace(/\n/g,"<br>")}</p>`).join("\n");
}

function cloneChunks(chunks){
  return (chunks || []).map((c, idx) => Object.assign({}, c, {id:c.id || ('clone-' + idx)}));
}

function sliceChunksByStartEnd(chunks, startNeedle, endNeedle){
  const records = [];
  let text = "";
  (chunks || []).forEach((c, idx) => {
    if(idx) text += "\n\n";
    const start = text.length;
    text += c.text || "";
    const end = text.length;
    records.push({chunk:c, start, end});
  });
  let rangeStart = 0, rangeEnd = text.length;
  const start = String(startNeedle || "").trim();
  const end = String(endNeedle || "").trim();
  if(start){ const i = text.indexOf(start); if(i >= 0) rangeStart = i; }
  if(end){ const j = text.indexOf(end, rangeStart); if(j >= 0) rangeEnd = j + end.length; }
  return records.filter(r => r.end > rangeStart && r.start < rangeEnd).map(r => Object.assign({}, r.chunk));
}

function readFileAsArrayBuffer(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("file read error"));
    reader.readAsArrayBuffer(file);
  });
}

  /* 닫히지 않은 별표: 별표 묶음을 열기/닫기로 보고, 안 닫히면 응답 끝까지 지문 */
  function cleanSegment(value){
    return String(value == null ? '' : value).replace(/\u00a0/g, ' ').trim();
  }

  function copyChunkWith(chunk, text, kind, sequence){
    return Object.assign({}, chunk, {
      id: String(chunk && chunk.id ? chunk.id : 'chunk') + '-v22-' + sequence,
      text: cleanSegment(text),
      kind: kind
    });
  }

  // 한 응답 안에서 별표 묶음(* 또는 **)을 열기/닫기 토큰으로 본다.
  // 마지막 토큰이 닫히지 않으면 그 지점부터 해당 응답 끝까지 지문으로 유지한다.
  function splitResponseByAsterisks(sourceChunks){
    const result = [];
    let narrationOpen = false;
    let sequence = 0;

    (sourceChunks || []).forEach(chunk => {
      if(!chunk) return;
      const text = String(chunk.text == null ? '' : chunk.text);

      // 이미 HTML/구조 정보로 지문 판정된 조각은 그대로 보존한다.
      if(chunk.kind === 'scene'){
        if(cleanSegment(text)) result.push(copyChunkWith(chunk, text, 'scene', sequence++));
        return;
      }

      const marker = /\*+/g;
      let cursor = 0;
      let match;
      while((match = marker.exec(text))){
        const before = text.slice(cursor, match.index);
        const cleaned = cleanSegment(before);
        if(cleaned){
          result.push(copyChunkWith(chunk, before, narrationOpen ? 'scene' : 'normal', sequence++));
        }
        narrationOpen = !narrationOpen;
        cursor = marker.lastIndex;
      }

      const tail = text.slice(cursor);
      const cleanedTail = cleanSegment(tail);
      if(cleanedTail){
        result.push(copyChunkWith(chunk, tail, narrationOpen ? 'scene' : 'normal', sequence++));
      }
    });

    return result;
  }

  function applyUnclosedAsteriskRule(parsed){
    if(!parsed || !Array.isArray(parsed.chunks) || !Array.isArray(parsed.blocks)) return parsed;
    const hasLiteralAsterisk = parsed.blocks.some(block => {
      const start = Math.max(0, Number(block.startChunk) || 0);
      const end = Math.max(start, Number(block.endChunk) || start);
      return parsed.chunks.slice(start, end).some(chunk => chunk && chunk.kind !== 'scene' && /\*/.test(String(chunk.text || '')));
    });
    if(!hasLiteralAsterisk) return parsed;

    const oldChunks = parsed.chunks;
    const sortedBlocks = parsed.blocks.slice().sort((a,b) => (Number(a.startChunk)||0) - (Number(b.startChunk)||0));
    const newChunks = [];
    const newBlocks = [];
    let cursor = 0;

    sortedBlocks.forEach(block => {
      const start = Math.max(cursor, Math.max(0, Number(block.startChunk) || 0));
      const end = Math.max(start, Number(block.endChunk) || start);

      while(cursor < start && cursor < oldChunks.length){
        newChunks.push(oldChunks[cursor++]);
      }

      const processed = splitResponseByAsterisks(oldChunks.slice(start, end));
      const newStart = newChunks.length;
      processed.forEach(chunk => newChunks.push(chunk));
      const newEnd = newChunks.length;
      const text = processed.map(chunk => chunk.text).filter(Boolean).join('\n\n').trim();
      if(text){
        newBlocks.push(Object.assign({}, block, {
          startChunk: newStart,
          endChunk: newEnd,
          text: text
        }));
      }
      cursor = Math.max(cursor, end);
    });

    while(cursor < oldChunks.length) newChunks.push(oldChunks[cursor++]);
    return Object.assign({}, parsed, {chunks:newChunks, blocks:newBlocks});
  }


  const parseChat=root=>applyUnclosedAsteriskRule(parseRofanChatChunks(root));
  function showToast(m){ try{ toast(m); }catch(e){} }

  return {O:O,
    setDecisions:function(d){ duplicateDecisions=d.dup||{}; oocDecisions=d.ooc||{}; containsDecisions=d.kw||{}; },
    parseChat:parseChat, parseChunks:parseChunks, parseStructuredMarkdownToChunks:parseStructuredMarkdownToChunks,
    structuredMarkdownToHtml:structuredMarkdownToHtml, plainTextToHtml:plainTextToHtml, fileContentToChunks:fileContentToChunks,
    extractHTMLFromMHT:extractHTMLFromMHT, extractLikelyChatHTML:extractLikelyChatHTML, looksLikeHTML:looksLikeHTML,
    decodeBytesSmart:decodeBytesSmart, isZipBytes:isZipBytes, htmlToPlainText:htmlToPlainText, sanitizePastedHTML:sanitizePastedHTML,
    openAllFolds:openAllFolds, readFileAsArrayBuffer:readFileAsArrayBuffer,
    buildDuplicateAnswerGroups:buildDuplicateAnswerGroups, getDroppedBlockIdsFromDuplicateDecisions:getDroppedBlockIdsFromDuplicateDecisions,
    buildOocReviewItems:buildOocReviewItems, getDroppedBlockIdsFromOocDecisions:getDroppedBlockIdsFromOocDecisions, getOocStripMap:getOocStripMap,
    buildContainsReviewItems:buildContainsReviewItems, createStructuralDeletePlan:createStructuralDeletePlan,
    applyDetailsRemovalToChunks:applyDetailsRemovalToChunks, stripFencedAndTableChunks:stripFencedAndTableChunks,
    getProtectTokens:getProtectTokens, getDeleteContainsTokens:getDeleteContainsTokens, isProtectedText:isProtectedText,
    shouldDeleteByContains:shouldDeleteByContains, getContainsGroupKey:getContainsGroupKey, getChunkKey:getChunkKey,
    isRemovableBlockText:isRemovableBlockText, isDecorOnlyParagraph:isDecorOnlyParagraph, removeDecorLines:removeDecorLines,
    getProtectedChapterSeparators:getProtectedChapterSeparators, normalizeBlankLinesInsideCell:normalizeBlankLinesInsideCell,
    stripBracketedOocText:stripBracketedOocText, isAlreadyQuoted:isAlreadyQuoted, shouldSkipQuote:shouldSkipQuote,
    getQuotes:getQuotes, wrapWithQuotes:wrapWithQuotes, getTemplateRiskTerms:getTemplateRiskTerms, countTermInsensitive:countTermInsensitive,
    previewText:previewText, hashString:hashString, escapeXML:escapeXML, createZipBlob:createZipBlob, crc32:crc32,
    sliceChunksByStartEnd:sliceChunksByStartEnd, cloneChunks:cloneChunks, isOocPrompt:isOocPrompt, normalizeParagraphText:normalizeParagraphText,
    RISK_TERMS:RISK_TERMS};
})();

/* ============================================================
   TEXT — 텍스트 발췌
   붙여넣은 채팅 · 백업 파일(MHT · HTML · Markdown · TXT) → 정리 → 검토(중복 · OOC · 삭제 키워드)
   → 이름으로 구분(유저 인풋 · 여러 화자) → TXT · HTML · Markdown · EPUB
   처리의 바탕은 TXL(옮겨 온 처리), 화자 나누기 · 출력 · 화면은 여기.
   ============================================================ */
const TX_PAL=['#3B82F6','#F26B5B','#12A88A','#8B5CF6','#E39A12','#E0518F','#2BA3C7','#6D8F2E','#C2410C','#4F46E5'];
const TX_KEY='local:tx';
const TX0={
  src:{html:'',name:''},
  range:{start:'',end:''},
  opt:{removeDetails:false,removeEmptyLines:false,removeCellEmptyLines:false,removeHTML:false,removeDecor:false,removeEmojiParagraphs:false,
    protectEnabled:false,protectToken:'',quoteStyle:'straight',quoteSkipEmoji:'none',quoteSkipTags:false,quoteSkipSymbols:false,indentOutput:false,
    deleteContainsEnabled:false,deleteContainsToken:'',deleteContainsMode:'review',removeTables:false,
    reviewDup:true,reviewOoc:true,oocCascadeMode:'next',chapterSeparator:'',chapterSplitMode:'none'},
  dec:{dup:{},ooc:{},kw:{}},
  ed:{},   /* 결과에서 지우기 · 고치기 — 원본에 반영하기 전까지 문단 열쇠마다 {op:'del'} · {op:'mod',text} */
  sp:{on:true,mode:'story',style:'above',marker:'none',custom:'',sep:':',sepCustom:'',paint:'name',scope:'output',inputBox:false,
    user:{name:'',color:'#3B82F6'},char:{name:'',color:'#F26B5B'},narr:{label:false,name:'나레이션',color:'#8E8E93'},
    names:[],ovr:{}},
  view:{size:16,mode:'read'},
  epub:{title:'',subtitle:'',author:'',series:'',volume:'',desc:'',tags:'',lang:'ko',cover:'',split:'none',chars:30000,paras:300,sep:'',prefix:'',style:'novel',labels:true},
  file:''
};
const TX_MARKERS=[['none','이름만'],['▪︎','▪︎ 이름'],['•','• 이름'],['◆','◆ 이름'],['▶','▶ 이름'],['custom','직접 입력']];
/* 대사 앞에 이름을 쓸 때 이름과 대사 사이 (1.13.13) */
const TX_SEPS=[[':','이름: 대사'],['|','이름 | 대사'],['—','이름 — 대사'],['»','이름 » 대사'],['▸','이름 ▸ 대사'],['none','이름 대사 (띄어쓰기만)'],['custom','직접 입력']];

const TX={
  st:null, res:null, ready:false, tab:'in', q:'', qi:0,
  init:async function(){
    if(this.ready) return;
    let v=null; try{ v=await Store.get(TX_KEY); }catch(e){}
    this.st=merge(clone(TX0),v||{});
    /* 화자 짐작을 뺐다 — 예전 설정 칸을 걷고, 짐작이 보태 둔 이름(auto)은 지운다(이 글의 붙은 이름으로 다시 채워진다) */
    if('guess' in this.st.sp){ delete this.st.sp.guess; this.st.sp.names=(this.st.sp.names||[]).filter(n=>n&&!n.auto); this.save(); }
    this.ready=true;
    txUi();
    if(this.pendingClip){ const c=this.pendingClip; this.pendingClip=null; txLoadClip(c); }
    else txRun();
  },
  save:debounce(function(){
    if(!TX.st) return; TX.st.t=Date.now(); Store.set(TX_KEY,TX.st).catch(()=>{});
    if(ENV.txq&&Settings.ext.txQuick){ Settings.ext.txQuick=txQuickSnap(); Set_.save(); }
  },500),
  set:function(path,v,later){ setPath(this.st,path,v); this.save(); if(later) txRunSoon(); else txRun(); }
};

/* ---------- 원본 → 조각 ---------- */
function txHolder(){
  let h=TX._h;
  if(!h){ h=TX._h=el('div','tx-holder'); h.setAttribute('aria-hidden','true'); document.body.appendChild(h); }
  return h;
}
function txParse(){
  const html=TX.st.src.html||'';
  const sig=html.length+':'+hash(html);
  if(TX._pk===sig&&TX._parsed) return TX._parsed;
  let P={chunks:[],blocks:[]};
  if(html.trim()){
    const h=txHolder(); h.innerHTML=html;
    try{ TXL.openAllFolds(h); }catch(e){}
    try{ P=TXL.parseChat(h); }catch(e){ console.warn('tx parse',e); }
    h.innerHTML='';
  }
  TX._pk=sig; TX._parsed=P;
  return P;
}
/* 응답 구분(유저/캐릭터 표시)이 없는 글: 우리 파서로 지문 · 대사 · 화자 · 뜻풀이를 읽는다 */
function txStructured(P){
  if(!P||!P.blocks||!P.blocks.length) return false;
  const os=new Set(P.blocks.map(b=>b.owner).filter(Boolean));
  if(os.has('user')&&os.has('character')) return true;   /* 유저 · 캐릭터 응답이 둘 다 있으면 */
  return /data-(owner|role|author|message-author-role)\s*=|rofan-block/i.test(TX.st.src.html||'');   /* 누가 보낸 말인지 표시가 있으면 */
}
function txPlainChunks(){
  const html=TX.st.src.html||''; if(!html.trim()) return [];
  const known=txKnown();
  const k=TX._pk+'|'+known.map(x=>x.name).join(',');
  if(TX._plainK===k) return TX._plain;
  const R=parseDoc(htmlToMarked(html),{fmt:'text',mode:'auto',split:'line',thought:true,known:known,rules:readRules()});
  const out=[]; let n=0;
  const push=(kind,text,who,lead)=>out.push({id:'q'+(n++),kind:kind,text:text,owner:'',color:'',fromTable:false,fromDetails:false,blockId:'plain',who:who||'',lead:who&&lead?lead+' ':''});
  R.blocks.forEach(function(b){
    if(b.type==='hr'){ push('normal',b.text||'───'); return; }
    if(b.type==='html'){ const t=TXL.htmlToPlainText(b.html||'').trim(); if(t) push('normal',t); return; }
    const t=(b.segs?b.segs.map(g=>g.s).join(''):(b.text||'')).trim(); if(!t) return;
    push(statusLine(t)?'keep':b.kind==='n'?'scene':'normal',t,b.kind!=='n'&&b.who?b.who:'',b.lead);
    if(b.gloss) push('gloss',b.gloss);
  });
  TX._plainK=k; TX._plain=out;
  return out;
}
/* 화면 대신 옵션 · 결정을 넘기고 */
function txPrep(){
  const O=TX.st.opt, X=TXL.O;
  Object.keys(O).forEach(k=>{ X[k]=O[k]; });
  TXL.setDecisions(TX.st.dec);
}
function txIndent(t){ return TX.st.opt.indentOutput?String(t||'').split('\n').map(l=>l.trim()?'　'+l:l).join('\n'):t; }
const txKey=t=>'k'+hash(String(t||'').replace(/\s+/g,' ').trim());

/* 조각 하나 → 결과 문단 (예전 renderChunks 와 같은 규칙, 이름표만 따로 둔다) */
function txRender(chunks,o){
  const O=TX.st.opt, tokens=TXL.getProtectTokens(), keep=TXL.getProtectedChapterSeparators(), out=[];
  chunks.forEach(function(c,index){
    if(o.drop.has(c.blockId)||o.dropChunk.has(c.id)) return;
    let t=String(c.text||'').trim();
    if(o.oocStrip.has(c.blockId)) t=TXL.stripBracketedOocText(t);
    if(!t) return;
    if(O.removeHTML){
      t=t.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/p>/gi,'\n')
        .replace(/<(?!\/?(?:details|summary)\b)[^>]+>/g,'').replace(/<(?!\/?(?:details|summary)\b)[^>\n]*/g,'').trim();
      if(!t) return;
    }
    t=t.replace(/\*\*(.*?)\*\*/g,'$1').replace(/__(.*?)__/g,'$1');
    const prot=TXL.isProtectedText(t,tokens);
    if(O.removeTables&&!prot&&(c.fromTable||TXL.isRemovableBlockText(t))) return;
    if(TXL.shouldDeleteByContains(t,o.kw)&&!prot){
      if(O.deleteContainsMode==='review'){ const d=TX.st.dec.kw||{}; if(d[TXL.getContainsGroupKey(c)]==='delete'||d[TXL.getChunkKey(c,index)]==='delete') return; }
      else return;
    }
    if(O.removeDecor&&!prot){ if(TXL.isDecorOnlyParagraph(t,keep)) return; t=TXL.removeDecorLines(t,keep); if(!t) return; }
    let kind=c.kind==='scene'?'scene':c.kind==='gloss'?'gloss':'normal';
    if(kind==='normal'&&TXL.isDecorOnlyParagraph(t,keep)) kind='decor';
    if(kind==='normal'&&t.split('\n').every(l=>!l.trim()||statusLine(l))) kind='keep';   /* 상태줄(TURN 8 | D 41 | … · 파트너: 하킴 / 유신 …)은 그대로 — 따옴표 · 화자 없이 */
    if(prot&&kind!=='gloss') kind=kind==='scene'?'scene':'keep';
    if(kind==='scene'||kind==='keep') t=TXL.normalizeBlankLinesInsideCell(t);
    out.push({id:c.id,key:txKey(c.text),blockId:c.blockId,owner:c.owner||'',kind:kind,text:t,who:c.who||'',whoSrc:c.who?'prefix':'',pre:c.who&&c.lead||''});
  });
  return out;
}

/* ---------- 이름 ---------- */
function txNames(){ return (TX.st.sp.names||[]).filter(n=>n&&n.name&&!n.off); }
function txKnown(){
  const sp=TX.st.sp, out=[], seen={};
  const add=(name,aliases)=>{ name=String(name||'').trim(); if(!name||seen[name]) return; seen[name]=1; out.push({id:name,name:name,aliases:aliases||[]}); };
  txNames().forEach(n=>add(n.name,n.aliases));
  add(sp.user.name); add(sp.char.name);
  try{ Chars.known().forEach(c=>add(c.name,c.aliases)); }catch(e){}
  return out;
}
/* 화자 구분에 쓰는 말 — 삭제 키워드에서 뺀다 (소문자) */
function txSpeakerWords(){
  const out=new Set(), add=n=>{ n=String(n||'').trim().toLowerCase(); if(n) out.add(n); };
  const sp=(TX.st&&TX.st.sp)||{};
  add(sp.user&&sp.user.name); add(sp.char&&sp.char.name); add(sp.narr&&sp.narr.name);
  try{ txKnown().forEach(c=>{ add(c.name); (c.aliases||[]).forEach(add); }); }catch(e){}
  return out;
}
function txCanon(nm,known){ const c=matchName(nm,known); return c?c.name:String(nm||'').trim(); }
function txUserName(){ return (TX.st.sp.user.name||'').trim()||'유저'; }
function txCharName(){ return (TX.st.sp.char.name||'').trim()||'캐릭터'; }
function txColor(name,role){
  const sp=TX.st.sp;
  if(role==='user'||name===txUserName()) return sp.user.color||TX_PAL[0];
  if(role==='narr') return sp.narr.color||'#8E8E93';
  const n=(sp.names||[]).find(x=>x.name===name); if(n&&n.color) return n.color;
  if(name===txCharName()) return sp.char.color||TX_PAL[1];
  try{ const c=Chars.find(name); if(c&&c.color) return c.color; }catch(e){}
  return sp.char.color||TX_PAL[1];
}
/* 대사마다 화자: 이름: 대사 / [이름] / 이름 "대사" / ■ 이름 줄 / 앞 지문에 나온 이름(스토리챗) / 직접 고른 것 */
function txSpeakers(items){
  const sp=TX.st.sp, known=txKnown(), story=sp.mode==='story';
  const lines=items.filter(i=>i.kind==='normal').map(i=>i.text.split('\n')[0]);
  const seps=learnSeps(lines,known,readSeps()), found={};
  /* 먼저 한 번 훑어 ‘이름: 대사’ · ■ 이름 줄 · 예시로 배운 꼴의 이름을 알아 둔다 */
  const rules=readRules();
  const offN=new Set((sp.names||[]).filter(n=>n.off).map(n=>n.name));
  const addK=nm=>{ nm=String(nm||'').trim(); if(nm&&!offN.has(nm)&&!matchName(nm,known)) known.push({id:nm,name:nm,aliases:[]}); };
  items.forEach(function(it){
    if(it.kind!=='normal') return;
    if(it.who){ addK(it.who); return; }
    const f0=it.text.split('\n')[0];
    const rh0=rules.length?ruleHead(f0,rules,it.text.split('\n')[1]||''):null;
    if(rh0){ addK(rh0.who); return; }
    const lb=labelOf(f0,known)||nameSepLine(f0);
    if(lb){ addK(lb); return; }
    const r=speakerOf(it.text,known,seps); if(r&&r.who&&r.rest) addK(r.who);
  });
  let pend='', lastScene=null, lastBlock='';
  const out=[];
  let prevDlg=null;
  /* 배운 꼴: rPend = 이름 줄의 규칙(다음 대사에 넘긴다), rLast = 그 꼴로 읽은 마지막 대사(뒤 해석 줄을 붙일 자리) */
  let rPend=null, rLast=null;
  items.forEach(function(it,idx){
    if(it.blockId!==lastBlock){ pend=''; lastScene=null; lastBlock=it.blockId; prevDlg=null; rPend=null; rLast=null; }
    /* 배운 꼴로 읽은 대사 바로 뒤의 해석 줄 */
    if(rLast&&(it.kind==='normal'||it.kind==='scene')&&!it.who){
      const g=ruleGloss(it.text,rLast.rule,rLast.it.text);
      rLast=null;
      if(g){ it.kind='gloss'; it.text=g; prevDlg=null; out.push(it); return; }
    }
    rLast=null;
    /* 외국어 대사 바로 뒤 한국어 뜻풀이 */
    if(it.kind!=='gloss'&&prevDlg&&(it.kind==='normal'||it.kind==='scene')&&scriptMix(prevDlg.text).foreign){
      /* 이름이 붙은 줄이면 이름을 떼고 본다 — 앞 대사와 다른 사람이면 번역이 아니라 그 사람 대사 */
      const r0=it.who?null:speakerOf(it.text,known,seps), w0=it.who||(r0&&r0.who&&r0.rest?txCanon(r0.who,known):'');
      const g=w0&&w0!==prevDlg.who?null:glossOf(prevDlg.text,w0&&!it.who?r0.rest:it.text);
      if(g){ it.kind='gloss'; it.text=g; it.who=''; }
    }
    if(it.kind==='gloss'){ prevDlg=null; out.push(it); return; }
    const pd=prevDlg; prevDlg=null;
    if(it.kind==='scene'){ lastScene=it; out.push(it); return; }
    if(it.kind!=='normal'){ out.push(it); return; }
    prevDlg=it;
    /* 줄마다 같은 이름이 붙어 온 번역 줄: 이름 | 외국어 ↵ 이름 | (한국어) */
    const asGloss=(who,text)=>{ const g=pd&&pd.who&&pd.who===who?parenGloss(pd.text,text,true):null; if(!g) return false; it.kind='gloss'; it.text=g; it.who=''; prevDlg=null; pend=''; rPend=null; out.push(it); return true; };
    if(it.who&&asGloss(it.who,it.text)) return;
    if(it.who){ found[it.who]=(found[it.who]||0)+1; pend=''; out.push(it); return; }   /* 우리 파서가 이미 찾은 화자 */
    /* 이름만 있는 줄: 다음 대사의 화자 */
    const first=it.text.split('\n')[0], restLines=it.text.split('\n').slice(1).join('\n').trim();
    /* 예시로 배운 꼴이 먼저 */
    const nxt=items[idx+1], rh=rules.length?ruleHead(first,rules,restLines||(nxt?nxt.text:'')):null;
    if(rh&&rh.line&&!restLines){ pend=txCanon(rh.who,known); found[pend]=(found[pend]||0)+1; it.labelOnly=pend; rPend=rh.rule; out.push(it); return; }
    if(rh){
      it.who=txCanon(rh.who,known);
      if(rh.line){ it.whoSrc='label'; it.pre=first; it.text=restLines; }
      else{ const rest=(rh.rest+(restLines?'\n'+restLines:'')).trim(); it.whoSrc='prefix'; it.pre=first.slice(0,Math.max(0,first.length-rh.rest.length)); it.text=rest; }
      found[it.who]=(found[it.who]||0)+1; pend=''; rPend=null; rLast={rule:rh.rule,it:it}; prevDlg=null; out.push(it); return;
    }
    const lb=labelOf(first,known)||nameSepLine(first);
    if(lb&&!restLines){ pend=txCanon(lb,known); found[pend]=(found[pend]||0)+1; it.labelOnly=pend; out.push(it); return; }
    if(lb&&restLines&&/^[“"「『‘'«*(]/.test(restLines)){ it.who=txCanon(lb,known); it.whoSrc='label'; it.pre=first; it.text=restLines; found[it.who]=(found[it.who]||0)+1; out.push(it); return; }
    const r=speakerOf(it.text,known,seps);
    if(r&&r.who&&r.rest){
      if(asGloss(txCanon(r.who,known),r.rest)) return;
      it.who=txCanon(r.who,known); it.whoSrc='prefix'; it.pre=it.text.slice(0,it.text.length-r.rest.length); it.text=r.rest.trim();
      found[it.who]=(found[it.who]||0)+1;
    }else if(pend){ it.who=pend; it.whoSrc='label'; if(rPend){ rLast={rule:rPend,it:it}; prevDlg=null; } }
    pend=''; rPend=null;
    out.push(it);
  });
  /* 새로 찾은 이름은 목록에 (색도 붙여서) — 지운 이름은 되살리지 않는다 */
  const L=sp.names||(sp.names=[]); let added=0;
  Object.keys(found).forEach(function(nm){
    if(!nm||nm===txUserName()&&sp.user.name||L.some(x=>x.name===nm)) return;
    L.push({name:nm,color:txColor(nm)===sp.char.color?TX_PAL[(L.length+2)%TX_PAL.length]:txColor(nm),aliases:[],auto:true});
    added++;
  });
  if(added) TX.save();
  TX._found=found;
  return out;
}
/* 문단마다 최종 화자 · 이름표 */
function txAssign(items){
  const sp=TX.st.sp, ov=sp.ovr||{}, story=sp.mode==='story';
  const off=new Set((sp.names||[]).filter(n=>n.off).map(n=>n.name));
  let prev=null;
  items.forEach(function(it){
    const o=ov[it.key];
    it.role=it.owner==='user'?'user':'char';
    if(it.kind==='gloss'){ it.spk=prev?prev.spk:''; prev=it; return; }   /* 뜻풀이는 앞 대사의 화자 */
    prev=it;
    if(it.kind==='scene'||it.kind==='decor'||it.kind==='keep'){ it.spk=it.kind==='scene'?'@narr':''; }
    else if(it.who&&!off.has(it.who)) it.spk=it.who;            /* 이름: 대사 · [이름] · ■ 이름 — 유저 응답도 같은 규칙 */
    else if(it.owner==='user') it.spk=txUserName();              /* 유저 응답의 이름 없는 대사는 유저 이름 */
    else it.spk=story?'':txCharName();
    if(it.who&&off.has(it.who)&&it.pre){ it.text=it.pre+it.text; it.pre=''; }   /* 끈 이름은 앞 글자 그대로 */
    if(o){
      if(o==='@narr'){ it.spk='@narr'; it.asNarr=true; }
      else if(o==='@none') it.spk='';
      else it.spk=o;
      it.ovr=true;
    }
  });
  return items;
}

/* ---------- 한 번 돌리기 ---------- */
function txRun(){
  if(!TX.st) return;
  txCompute();
  txPaint();
}
function txCompute(){
  const st=TX.st;
  txPrep();
  const P=txParse();
  const structured=txStructured(P);
  let chunks=structured?P.chunks.slice():txPlainChunks(), blocks=structured?P.blocks.slice():[];
  if((st.range.start||'').trim()||(st.range.end||'').trim()){
    chunks=TXL.sliceChunksByStartEnd(chunks,st.range.start,st.range.end);
    const ids=new Set(chunks.map(c=>c.blockId)); blocks=blocks.filter(b=>ids.has(b.id));
  }
  if(st.opt.removeTables) chunks=TXL.stripFencedAndTableChunks(chunks);
  const dup=st.opt.reviewDup?TXL.buildDuplicateAnswerGroups(blocks):[];
  const dupDrop=TXL.getDroppedBlockIdsFromDuplicateDecisions(dup);
  const ooc=st.opt.reviewOoc?TXL.buildOocReviewItems(blocks,dupDrop):[];
  const oocDrop=TXL.getDroppedBlockIdsFromOocDecisions(ooc), oocStrip=TXL.getOocStripMap(ooc);
  const drop=new Set(Array.from(dupDrop).concat(Array.from(oocDrop)));
  const det=TXL.applyDetailsRemovalToChunks(chunks);
  const plan=TXL.createStructuralDeletePlan(det,drop);
  if(st.opt.removeEmojiParagraphs){   /* 이모지 든 문단 지우기 (보호어 든 문단은 남김) */
    const tk=TXL.getProtectTokens();
    det.forEach(c=>{ if(c&&!drop.has(c.blockId)&&/\p{Extended_Pictographic}/u.test(String(c.text||''))&&!TXL.isProtectedText(String(c.text||''),tk)) plan.dropChunkIds.add(c.id); });
  }
  const kw=TXL.getDeleteContainsTokens();
  const kwItems=TXL.buildContainsReviewItems(det,drop,kw,plan.dropChunkIds);
  let items=txRender(det,{drop:drop,dropChunk:plan.dropChunkIds,oocStrip:oocStrip,kw:kw});
  /* 결과에서 지우기 · 고치기(원본에 반영 전): 고친 글로 바꿔 화자를 찾고, 지운 문단은 미리보기에만 흐리게 남긴다 */
  const ED=st.ed||{};
  items.forEach(function(it){ const e=ED[it.key]; if(!e) return; if(e.op==='del') it.edDel=true; else if(e.op==='mod'&&typeof e.text==='string'){ it.edOrig=it.text; it.text=e.text; it.edMod=true; } });
  items=txAssign(txSpeakers(items));
  items.map(txQuote);
  const all=items; items=all.filter(it=>!it.edDel);
  TX.res={blocks:blocks,chunks:det,items:items,all:all,dup:dup,ooc:ooc,kw:kwItems,drop:drop,parsed:P};
  TX.res.text=txOut('txt');
  TX.res.stats=txStats();
}
const txRunSoon=debounce(txRun,260);
/* 대사에 따옴표 (예전 규칙: 이미 감싼 줄 · 이모지/태그/기호 줄은 건너뜀) */
function txQuote(it){
  const O=TX.st.opt;
  let t=it.text;
  if(it.kind==='normal'&&!it.asNarr&&!it.labelOnly&&O.quoteStyle!=='none'&&!TXL.isAlreadyQuoted(t)&&!TXL.shouldSkipQuote(t)){
    const q=TXL.getQuotes(O.quoteStyle); t=TXL.wrapWithQuotes(t,q[0],q[1]);
  }
  it.out=txIndent(t);
  return it;
}

/* ---------- 출력: 응답 묶음 → 이름표 붙은 문단 ---------- */
/* target: 'preview' | 'txt' | 'html' | 'md' | 'epub' */
function txLabelsOn(target){
  const sp=TX.st.sp; if(!sp.on) return false;
  if(target==='preview') return true;
  if(sp.scope==='review') return false;
  if(sp.scope==='noepub'&&target==='epub') return false;
  return true;
}
function txMarker(){ const sp=TX.st.sp; return sp.marker==='none'?'':sp.marker==='custom'?(sp.custom||'').trim():sp.marker; }
function txGroups(target){
  const R=TX.res; if(!R) return [];
  const sp=TX.st.sp, lab=txLabelsOn(target), story=sp.mode==='story', groups=[];
  let g=null;
  (target==='preview'&&R.all?R.all:R.items).forEach(function(it){   /* 미리보기에는 지운 문단도 흐리게 */
    if(it.labelOnly&&sp.on) return;   /* ■ 이름 줄은 이름표로 바뀐다 */
    if(!g||g.blockId!==it.blockId){ g={blockId:it.blockId,owner:it.owner,input:sp.on&&sp.inputBox&&it.owner==='user',paras:[]}; groups.push(g); }
    g.paras.push(it);
  });
  /* 이름표: 위에 따로(달라질 때마다) / 대사 앞에 */
  groups.forEach(function(g){
    let last=null;
    g.paras.forEach(function(p,i){
      p.lab=''; p.labRole='';
      if(p.kind==='gloss'){ p.show=p.out; return; }   /* 뜻풀이: 이름표 없이 앞 대사에 붙는다 */
      if(!lab){ p.show=(p.pre||'')+p.out; return; }
      let who=p.spk, role=g.owner==='user'?'user':'char';
      if(who==='@narr'){ if(story&&sp.narr.label){ who=sp.narr.name||'나레이션'; role='narr'; } else who=''; }
      else if(who) role=who===txUserName()?'user':'char';   /* 색은 말한 사람 기준 */
      if(!story){
        /* 1:1 — 응답마다 한 번, 응답 주인 이름. 다른 이름이 붙은 대사만 따로 */
        const own=g.owner==='user'?txUserName():txCharName();
        if(sp.style==='inline'){ if(p.kind==='normal'&&!p.asNarr&&who){ p.lab=who; p.labRole=who===own?role:'char'; } }
        else{
          if(i===0){ p.lab=own; p.labRole=role; }
          if(p.kind==='normal'&&who&&who!==own&&p.whoSrc){ p.inl=who; }
        }
      }else{
        /* 스토리챗: 유저 응답 · 캐릭터 응답 모두 같은 문법 — 화자가 바뀔 때마다(위에 따로) / 대사마다(대사 앞에) */
        if(sp.style==='inline'){ if(who&&(p.kind==='normal'||role==='narr')){ p.lab=who; p.labRole=role; } }
        else{ if(who&&who!==last){ p.lab=who; p.labRole=role; } last=who||null; }
      }
      p.show=(p.inl?p.inl+txSepHead()+' ':'')+p.out;
    });
  });
  return groups;
}
function txLabelText(name){ const m=txMarker(); return (m?m+(/\s$/.test(m)?'':' '):'')+name; }
/* 이름 뒤 기호: 이름에 붙는 쪽(콜론은 바로 · 그 밖은 한 칸 띄고) — 그 뒤 대사까지는 한 칸 */
function txSepHead(){
  const sp=TX.st.sp, k=sp.sep==null?':':sp.sep;
  if(k==='none') return '';
  const c=k==='custom'?String(sp.sepCustom||'').trim():k;
  if(!c) return '';
  return /^[:：,，]$/.test(c)?c:' '+c;
}
/* TXT */
function txOut(target){
  const sp=TX.st.sp, O=TX.st.opt, groups=txGroups(target), inline=sp.style==='inline';
  const tight=O.removeEmptyLines, cell=O.removeCellEmptyLines;
  const blocks=groups.map(function(g){
    const ps=[];
    g.paras.forEach(function(p){
      if(p.kind==='gloss'&&ps.length){ ps[ps.length-1]+='\n'+p.show; return; }   /* 뜻풀이는 대사 바로 아래 줄 */
      if(!p.lab){ ps.push(p.show); return; }
      ps.push(inline?txLabelText(p.lab)+txSepHead()+' '+p.show:txLabelText(p.lab)+'\n'+p.show);
    });
    return ps.join(tight||cell||g.input?'\n':'\n\n');
  });
  return blocks.join(tight?'\n':'\n\n').trim();
}
function txStats(){
  const R=TX.res, t=R.text||'';
  const n=k=>R.items.filter(i=>i.kind===k).length;
  return {chars:t.length,noSpace:t.replace(/\s/g,'').length,paras:R.items.length,scene:n('scene'),dlg:n('normal'),
    user:R.blocks.filter(b=>b.owner==='user').length,char:R.blocks.filter(b=>b.owner!=='user').length,
    dup:R.dup.length,ooc:R.ooc.length,kw:R.kw.reduce((a,g)=>a+g.rows.length,0)};
}

/* 본문 HTML: 글은 이스케이프, 흔한 꾸밈 태그만 살린다 */
function txInline(t){
  let h=esc(t);
  h=h.replace(/&lt;(\/?)(b|strong|i|em|u|s|del|mark|small|sup|sub)&gt;/gi,'<$1$2>').replace(/&lt;br\s*\/?&gt;/gi,'<br>');
  h=h.replace(/&lt;span style=(?:&quot;|&#39;)\s*color\s*:\s*(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))\s*;?\s*(?:&quot;|&#39;)&gt;([\s\S]*?)&lt;\/span&gt;/gi,'<span style="color:$1">$2</span>');
  return h.replace(/\n/g,'<br>');
}
function txParaHtml(p,o){
  o=o||{};
  const sp=TX.st.sp, inline=sp.style==='inline', paint=sp.paint;
  const col=p.lab?txColor(p.lab,p.labRole):'';
  let body=txInline(p.show);
  if(paint==='line'&&p.kind==='normal'&&p.spk&&p.spk!=='@narr'&&TX.st.sp.on&&(o.target==='preview'||txLabelsOn(o.target))) body='<span style="color:'+txColor(p.spk,p.owner==='user'?'user':'char')+'">'+body+'</span>';
  const lab=p.lab?'<b class="lab"'+(paint!=='none'?' style="color:'+col+'"':'')+'>'+esc(txLabelText(p.lab))+(inline?esc(txSepHead()):'')+'</b>':'';
  const cls='p '+(p.kind==='scene'||p.asNarr?'scene':p.kind==='normal'?'dlg':p.kind==='gloss'?'gloss':'etc')+(o.target==='preview'?(p.edDel?' ed-del':p.edMod?' ed-mod':''):'');
  const da=o.target==='preview'?' data-k="'+p.key+'"'+(p.ovr?' data-ov="1"':''):'';
  if(!lab) return '<p class="'+cls+'"'+da+'>'+body+'</p>';
  return inline?'<p class="'+cls+'"'+da+'>'+lab+' '+body+'</p>':'<div class="lb"'+(paint!=='none'?' style="color:'+col+'"':'')+'>'+esc(txLabelText(p.lab))+'</div><p class="'+cls+'"'+da+'>'+body+'</p>';
}
function txBodyHtml(target){
  const inline=TX.st.sp.style==='inline';
  return txGroups(target).map(function(g){
    /* 인풋 상자: 위에 따로 쓰는 이름표는 상자 머리로 */
    let head='';
    if(g.input){
      const p0=g.paras[0], nm=!inline&&p0&&p0.lab?p0.lab:'';
      if(nm) p0.lab='';
      const col=txColor(txUserName(),'user');
      head=nm?'<div class="in-h"><b'+(TX.st.sp.paint!=='none'?' style="color:'+col+'"':'')+'>'+esc(txLabelText(nm))+'</b></div>':'';
    }
    const inner=g.paras.map(p=>txParaHtml(p,{target:target})).join('');
    return '<section class="blk '+(g.owner==='user'?'u':'c')+(g.input?' input':'')+'">'+head+inner+'</section>';
  }).join('');
}

/* ---------- 내보내기 ---------- */
const TX_DOC_CSS=[
'.tx-doc{max-width:720px;margin:0 auto;padding:40px 24px 80px;font-size:16px;line-height:1.85;color:#1d1d1f;word-break:keep-all;overflow-wrap:anywhere;',
'font-family:"MM Pretendard","Pretendard",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}',
'.tx-doc h1{font-size:1.45em;line-height:1.35;margin:0 0 .2em;letter-spacing:-.02em}',
'.tx-doc .sub{color:#86868b;margin:0 0 2.2em;font-size:.92em}',
'.tx-doc .blk{margin:0 0 1.7em}',
'.tx-doc .p{margin:0 0 .85em}',
'.tx-doc .p.scene{color:#4f5259}',
'.tx-doc .lb{font-weight:700;font-size:.84em;margin:1.15em 0 .2em;letter-spacing:-.01em}',
'.tx-doc .blk>.lb:first-child{margin-top:0}',
'.tx-doc .lab{font-weight:700;margin-right:.1em}',
'.tx-doc .blk.input{background:rgba(59,130,246,.06);border-left:3px solid rgba(59,130,246,.42);border-radius:4px 12px 12px 4px;padding:.75em 1em .25em}',
'.tx-doc .blk.input .p{margin-bottom:.55em}',
'.tx-doc .in-h{display:flex;align-items:center;gap:.5em;font-size:.84em;margin:0 0 .4em}',
'.tx-doc .in-h span{font-size:.82em;color:#86868b;border:1px solid rgba(0,0,0,.14);border-radius:99px;padding:0 .6em;line-height:1.6}'
].join('\n');
function txTitle(){ const E=TX.st.epub; return (E.title||'').trim()||(TX.st.file||'').trim()||(TX.st.src.name||'').replace(/\.[^.]+$/,'')||'정리한 로그'; }
function txFileBase(){ return (TX.st.file||'').trim()||txTitle(); }
function txSafeName(s){ return String(s||'로그').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,80)||'로그'; }
function txHtmlDoc(){
  const E=TX.st.epub, title=txTitle();
  const sub=[E.subtitle,E.author?'작가 · '+E.author:''].filter(Boolean).map(esc).join(' · ');
  return '<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><style>'+
    'body{margin:0;background:#fff}'+TX_DOC_CSS+'@media (prefers-color-scheme:dark){body{background:#17171a}.tx-doc{color:#ececf1}.tx-doc .p.scene{color:#a6a8b1}.tx-doc .blk.input{background:rgba(96,165,250,.1)}}</style></head><body><main class="tx-doc"><h1>'+esc(title)+'</h1>'+
    (sub?'<p class="sub">'+sub+'</p>':'')+txBodyHtml('html')+'</main></body></html>';
}
function txMd(){
  const E=TX.st.epub, sp=TX.st.sp, R=TX.res, lab=txLabelsOn('md');
  let md='# '+txTitle()+'\n\n';
  if(E.subtitle) md+='_'+E.subtitle+'_\n\n';
  if(E.author) md+='작가: '+E.author+'\n\n';
  if(E.desc) md+=E.desc+'\n\n';
  const runs=[]; let r=null;
  R.items.forEach(function(it){
    if(it.labelOnly&&sp.on) return;
    const kind=it.kind==='scene'||it.asNarr?'scene':'normal';
    const who=sp.on&&it.spk&&it.spk!=='@narr'?it.spk:'';
    if(!r||r.block!==it.blockId||r.kind!==kind||r.who!==who){ r={block:it.blockId,owner:it.owner==='user'?'user':'character',kind:kind,who:who,ps:[]}; runs.push(r); }
    r.ps.push(String(it.out).replace(/[ \t]+$/gm,''));
  });
  md+=runs.map(function(r){
    const safe=v=>String(v||'').replace(/[;\n>]/g,'').trim();
    let body=r.ps.map(p=>p.replace(/\n/g,'  \n')).join('\n\n');
    if(lab&&r.who) body='**'+txLabelText(r.who).replace(/\*/g,'')+'**  \n'+body;
    return '<!-- rofan:block='+safe(r.block)+';owner='+r.owner+';kind='+r.kind+(r.who?';who='+safe(r.who):'')+' -->\n'+body;
  }).join('\n\n')+'\n';
  return md;
}
/* 우리가 쓴 Markdown 을 다시 읽을 때: 이름표 줄을 떼고, 문단마다 화자를 기억해 둔다 */
function txMdImport(raw){
  const ovr={}, re=/<!--\s*rofan:([^>]*)-->\n?/gi;
  let m, out='', last=0, cur=null;
  const flush=function(body){
    if(cur&&cur.who){
      body=body.replace(/^\s*\*\*[^*\n]+\*\*[ \t]*\n/,'');
      body.split(/\n\s*\n+/).map(p=>p.replace(/  \n/g,'\n').trim()).filter(Boolean).forEach(p=>{ ovr[txKey(p)]=cur.who; });
    }
    return body;
  };
  while((m=re.exec(raw))){
    out+=flush(raw.slice(last,m.index));
    const a={}; String(m[1]||'').split(';').forEach(s=>{ const i=s.indexOf('='); if(i>0) a[s.slice(0,i).trim().toLowerCase()]=s.slice(i+1).trim(); });
    cur={who:a.who||''}; out+=m[0]; last=re.lastIndex;
  }
  out+=flush(raw.slice(last));
  return {md:out,ovr:ovr};
}

/* 구조 Markdown → 파서가 읽는 HTML (응답 · 주인 · 지문/대사 표시를 data- 속성으로) */
function txMdToHtml(raw){
  const chunks=TXL.parseStructuredMarkdownToChunks(raw); if(!chunks||!chunks.length) return '';
  const out=[]; let cur=null;
  chunks.forEach(function(c){
    if(!cur||cur.b!==c.blockId||cur.o!==c.owner||cur.k!==c.kind){ cur={b:c.blockId,o:c.owner||'character',k:c.kind||'normal',ps:[]}; out.push(cur); }
    String(c.text||'').split(/\n+/).filter(Boolean).forEach(t=>cur.ps.push('<p>'+txInline(t)+'</p>'));
  });
  return out.map(g=>'<div class="rofan-block" data-block-id="'+esc(g.b)+'" data-owner="'+esc(g.o)+'" data-kind="'+esc(g.k)+'">'+g.ps.join('')+'</div>').join('\n');
}
/* EPUB */
function txXhtmlInline(h){
  /* 짝이 안 맞는 꾸밈 태그가 있으면 XML 이 깨지므로 그때는 글자만 */
  const tags=(h.match(/<\/?(b|strong|i|em|u|s|del|mark|small|sup|sub|span)\b[^>]*>/gi)||[]);
  const bal={}; tags.forEach(t=>{ const n=/^<\/?([a-z]+)/i.exec(t)[1].toLowerCase(); bal[n]=(bal[n]||0)+(t[1]==='/'?-1:1); });
  if(Object.keys(bal).some(k=>bal[k]!==0)) h=h.replace(/<\/?(b|strong|i|em|u|s|del|mark|small|sup|sub|span)\b[^>]*>/gi,'');
  return h.replace(/<br>/g,'<br/>');
}
function txChapters(){
  const E=TX.st.epub, groups=txGroups('epub'), chs=[];
  let cur=null, n=0;
  const start=()=>{ n++; cur={n:n,groups:[],chars:0,paras:0}; chs.push(cur); };
  start();
  groups.forEach(function(g){
    if(E.split==='separator'&&(E.sep||'').trim()){
      const sep=E.sep.trim(), parts=[]; let ps=[];
      g.paras.forEach(p=>{ if(String(p.text||'').trim()===sep){ parts.push(ps); ps=[]; parts.push(null); } else ps.push(p); });
      parts.push(ps);
      parts.forEach(function(x){
        if(x===null){ if(cur.groups.length) start(); return; }
        if(x.length) cur.groups.push(Object.assign({},g,{paras:x}));
      });
      return;
    }
    const len=g.paras.reduce((a,p)=>a+String(p.show||'').length,0);
    if(E.split==='chars'&&cur.groups.length&&cur.chars+len>Math.max(1000,+E.chars||30000)) start();
    if(E.split==='paras'&&cur.groups.length&&cur.paras+g.paras.length>Math.max(10,+E.paras||300)) start();
    cur.groups.push(g); cur.chars+=len; cur.paras+=g.paras.length;
  });
  const many=chs.length>1;
  return chs.filter(c=>c.groups.length).map(function(c,i){
    const title=!many?txTitle():(E.prefix||'').trim()?(E.prefix.trim()+' '+(i+1)):((i+1)+'장');
    return {title:title,groups:c.groups};
  });
}
const TX_EPUB_CSS={
  novel:'body{font-family:sans-serif;line-height:1.8;margin:0 .6em;word-break:keep-all}p{margin:0 0 .8em;text-indent:0}.scene{color:#444}',
  paper:'body{font-family:serif;line-height:1.85;margin:0 .8em;word-break:keep-all}p{margin:0;text-indent:1em}.lb{margin-top:.8em}.blk{margin-bottom:.8em}.scene{color:#333}',
  script:'body{font-family:sans-serif;line-height:1.75;margin:0 .6em}p{margin:0 0 .6em}.lb{font-weight:bold;margin:.9em 0 .1em}.scene{color:#555;font-style:italic}',
  backup:'body{font-family:sans-serif;line-height:1.75;margin:0 .5em}p{margin:0 0 .6em}.blk{margin:0 0 1.2em}.blk.input{background:#f1f5fd;border-left:3px solid #9bbcf2;padding:.6em .8em .1em}.lb{font-weight:bold;font-size:.9em;margin:.8em 0 .1em}.scene{color:#555}'
};
async function txEpubBlob(){
  const E=TX.st.epub, title=txTitle(), chs=txChapters();
  if(!chs.length){ if(!ENV.offscreen) toast('내보낼 글이 없습니다','warn'); return null; }
  const X=s=>esc(String(s==null?'':s));
  const uid='urn:uuid:'+[8,4,4,4,12].map(n=>Array.from({length:n},()=>'0123456789abcdef'[Math.random()*16|0]).join('')).join('-');
  const css='.lb{font-weight:bold}.lab{font-weight:bold}.in-h{font-size:.85em;margin-bottom:.3em}.in-h span{color:#888;margin-left:.4em}'+(TX_EPUB_CSS[E.style]||TX_EPUB_CSS.novel);
  const page=(t,body)=>'<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="'+X(E.lang||'ko')+'" lang="'+X(E.lang||'ko')+'"><head><meta charset="utf-8"/><title>'+X(t)+'</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>'+body+'</body></html>';
  const files=[{name:'mimetype',data:'application/epub+zip'},
    {name:'META-INF/container.xml',data:'<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'},
    {name:'OEBPS/style.css',data:css}];
  const man=[], spine=[];
  let cover=null;
  if(E.cover&&/^data:image\/(png|jpe?g|webp|gif)/.test(E.cover)){
    const mt=/^data:(image\/[a-z+]+)/.exec(E.cover)[1], ext=mt==='image/jpeg'?'jpg':mt.split('/')[1];
    const bin=atob(E.cover.split(',')[1]), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
    cover={name:'cover.'+ext,mt:mt};
    files.push({name:'OEBPS/'+cover.name,data:u8});
    files.push({name:'OEBPS/cover.xhtml',data:page(title,'<div style="text-align:center"><img src="'+cover.name+'" alt="'+X(title)+'" style="max-width:100%;max-height:100%"/></div>')});
    man.push('<item id="cover-img" href="'+cover.name+'" media-type="'+mt+'" properties="cover-image"/>','<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>');
    spine.push('<itemref idref="cover"/>');
  }
  const sub=[E.subtitle,E.author].filter(Boolean).map(X).join(' · ');
  files.push({name:'OEBPS/title.xhtml',data:page(title,'<h1>'+X(title)+'</h1>'+(sub?'<p>'+sub+'</p>':'')+(E.desc?'<p>'+X(E.desc)+'</p>':''))});
  man.push('<item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="title"/>');
  chs.forEach(function(c,i){
    const id='ch'+String(i+1).padStart(3,'0');
    const body=c.groups.map(function(g){
      let head='';
      if(g.input){ const p0=g.paras[0]; const nm=TX.st.sp.style!=='inline'&&p0&&p0.lab?p0.lab:''; if(nm) p0.lab=''; head=nm?'<div class="in-h"><b>'+X(txLabelText(nm))+'</b></div>':''; }
      return '<div class="blk'+(g.input?' input':'')+'">'+head+g.paras.map(p=>txXhtmlInline(txParaHtml(p,{target:'epub'}))).join('')+'</div>';
    }).join('');
    files.push({name:'OEBPS/'+id+'.xhtml',data:page(c.title,(chs.length>1?'<h2>'+X(c.title)+'</h2>':'')+body)});
    man.push('<item id="'+id+'" href="'+id+'.xhtml" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="'+id+'"/>');
  });
  const navList=chs.map((c,i)=>'<li><a href="ch'+String(i+1).padStart(3,'0')+'.xhtml">'+X(c.title)+'</a></li>').join('');
  files.push({name:'OEBPS/nav.xhtml',data:'<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><meta charset="utf-8"/><title>목차</title></head><body><nav epub:type="toc" id="toc"><h1>목차</h1><ol>'+navList+'</ol></nav></body></html>'});
  files.push({name:'OEBPS/toc.ncx',data:'<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="'+uid+'"/></head><docTitle><text>'+X(title)+'</text></docTitle><navMap>'+
    chs.map((c,i)=>'<navPoint id="np'+(i+1)+'" playOrder="'+(i+1)+'"><navLabel><text>'+X(c.title)+'</text></navLabel><content src="ch'+String(i+1).padStart(3,'0')+'.xhtml"/></navPoint>').join('')+'</navMap></ncx>'});
  man.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>','<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>','<item id="css" href="style.css" media-type="text/css"/>');
  const mod=new Date().toISOString().replace(/\.\d+Z$/,'Z');
  const tags=String(E.tags||'').split(/[,#]/).map(s=>s.trim()).filter(Boolean);
  const opf='<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="'+X(E.lang||'ko')+'"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'+
    '<dc:identifier id="bookid">'+uid+'</dc:identifier><dc:title>'+X(title)+'</dc:title><dc:language>'+X(E.lang||'ko')+'</dc:language>'+
    (E.author?'<dc:creator>'+X(E.author)+'</dc:creator>':'')+(E.desc?'<dc:description>'+X(E.desc)+'</dc:description>':'')+tags.map(t=>'<dc:subject>'+X(t)+'</dc:subject>').join('')+
    (E.series?'<meta property="belongs-to-collection" id="series">'+X(E.series)+'</meta><meta refines="#series" property="collection-type">series</meta>'+(E.volume?'<meta refines="#series" property="group-position">'+X(E.volume)+'</meta>':''):'')+
    (cover?'<meta name="cover" content="cover-img"/>':'')+'<meta property="dcterms:modified">'+mod+'</meta></metadata><manifest>'+man.join('')+'</manifest><spine toc="ncx">'+spine.join('')+'</spine></package>';
  files.push({name:'OEBPS/content.opf',data:opf});
  return {blob:TXL.createZipBlob(files,'application/epub+zip'),chapters:chs.length};
}
async function txEpub(){
  const r=await txEpubBlob(); if(!r) return;
  await SaveDir.save([{blob:r.blob,name:txSafeName(txFileBase())+'.epub'}],'txt');
  toast('EPUB 을 저장했습니다'+(r.chapters>1?' · '+r.chapters+'장':''));
}
async function txDownload(kind){
  if(!TX.res||!TX.res.items.length){ toast('먼저 글을 넣어 주세요','warn'); return; }
  await SaveDir.ready('txt');   /* 고른 폴더 권한은 누른 순간에 */
  const base=txSafeName(txFileBase());
  if(kind==='epub') return txEpub();
  const f=kind==='txt'?{blob:new Blob([TX.res.text],{type:'text/plain;charset=utf-8'}),name:base+'.txt'}
    :kind==='html'?{blob:new Blob([txHtmlDoc()],{type:'text/html'}),name:base+'.html'}
    :kind==='md'?{blob:new Blob([txMd()],{type:'text/markdown;charset=utf-8'}),name:base+'.md'}:null;
  if(!f) return;
  const w=await SaveDir.save([f],'txt');   /* PC: 고른 폴더 / 다운로드/먼백업_텍스트 */
  if(w.k!=='dl') toast('저장했습니다 · '+w.label);
}
async function txCopy(){
  if(!TX.res||!TX.res.text){ toast('복사할 글이 없습니다','warn'); return; }
  try{ await navigator.clipboard.writeText(TX.res.text); toast('결과를 복사했습니다'); }
  catch(e){ const a=el('textarea'); a.value=TX.res.text; a.style.cssText='position:fixed;left:-9999px'; document.body.appendChild(a); a.select(); try{ document.execCommand('copy'); toast('결과를 복사했습니다'); }catch(e2){ toast('복사하지 못했습니다','warn'); } a.remove(); }
}

/* ---------- 불러오기 ---------- */
async function txLoadFile(file){
  if(!file) return;
  busy(true,'파일을 읽는 중…');
  try{
    const bytes=new Uint8Array(await TXL.readFileAsArrayBuffer(file)), name=file.name||'';
    if(TXL.isZipBytes(bytes)&&!/\.epub$/i.test(name)){ toast('ZIP 파일은 열 수 없습니다 — MHT · HTML · Markdown · TXT 를 골라 주세요','warn'); return; }
    if(/\.epub$/i.test(name)){ toast('EPUB 은 아직 불러오지 못합니다 — 원본 백업(MHT · HTML)이나 저장한 Markdown 을 써 주세요','warn'); return; }
    txLoadText(TXL.decodeBytesSmart(bytes),name);
  }catch(e){ console.warn(e); toast('파일을 읽지 못했습니다','warn'); }
  finally{ busy(false); }
}
/* 확장앱 · 사이트에서 긁어 온 글 (서식째) */
function txQuickSnap(st){
  st=st||TX.st;
  const sp=clone(st.sp); delete sp.names; delete sp.ovr; delete sp.mode;
  sp.user={color:st.sp.user.color}; sp.char={color:st.sp.char.color};
  const ep=clone(st.epub); ['title','subtitle','cover','desc','tags','series','volume','author'].forEach(k=>{ delete ep[k]; });
  return {opt:clone(st.opt),sp:sp,epub:ep,fmt:Settings.txFmt||'txt',t:Date.now()};
}
function txQuickApply(st,Q){
  if(!Q) return st;
  if(Q.opt) Object.assign(st.opt,clone(Q.opt));
  if(Q.sp){ const s=clone(Q.sp), u=s.user, c=s.char; delete s.user; delete s.char; Object.assign(st.sp,s); if(u&&u.color) st.sp.user.color=u.color; if(c&&c.color) st.sp.char.color=c.color; }
  if(Q.epub) Object.assign(st.epub,clone(Q.epub));
  return st;
}
/* 받은 글(확장 라벨) → 텍스트 발췌 상태에 넣기 (방제 · 유저 · 캐릭터 포함) */
function txClipInto(st,c,html){
  st.src={html:html,name:c.title||''};
  st.ed={};
  st.dec={dup:{},ooc:{},kw:{}};
  st.file=(c.title||'').trim();
  if(c.user&&String(c.user).trim()) st.sp.user=Object.assign({},st.sp.user||{},{name:String(c.user).trim()});
  if('char' in c){ const ch=String(c.char||'').trim(); if(ch){ st.sp.mode='one'; st.sp.char=Object.assign({},st.sp.char||{},{name:ch}); } else st.sp.mode='story'; }
  if(c.title&&st.epub&&!String(st.epub.title||'').trim()) st.epub.title=String(c.title).trim();
  st.range={start:'',end:''};
  st.sp.ovr={};
  return st;
}
/* 확장 라벨의 바로 내보내기: 화면 없이 그 설정(없으면 기본)으로 파일을 만든다 */
async function txQuickFile(c){
  const html=c.html?TXL.sanitizePastedHTML(c.html):TXL.plainTextToHtml(c.text||'');
  if(!TXL.htmlToPlainText(html).trim()) return {error:'가져온 글이 비어 있습니다'};
  const Q=Settings.ext.txQuick||null;
  const keep={st:TX.st,res:TX.res,pk:TX._pk,parsed:TX._parsed};
  const st=txQuickApply(clone(TX0),Q);
  txClipInto(st,c,html);
  TX.st=st; TX._pk=null; TX._parsed=null;
  try{
    txCompute();
    if(!TX.res||!TX.res.items.length) return {error:'남은 글이 없습니다'};
    const fmt=(Q&&Q.fmt)||Settings.txFmt||'txt', base=txSafeName(txFileBase());
    let f=null;
    if(fmt==='epub'){ const r=await txEpubBlob(); if(r) f={blob:r.blob,name:base+'.epub'}; }
    else if(fmt==='html') f={blob:new Blob([txHtmlDoc()],{type:'text/html'}),name:base+'.html'};
    else if(fmt==='md') f={blob:new Blob([txMd()],{type:'text/markdown;charset=utf-8'}),name:base+'.md'};
    if(!f) f={blob:new Blob([TX.res.text],{type:'text/plain;charset=utf-8'}),name:base+'.txt'};
    const S2=TX.res.stats||{};
    return {file:f,fmt:fmt,preset:!!Q,preview:String(TX.res.text||'').slice(0,700),paras:TX.res.items.length,chars:String(TX.res.text||'').length,stats:S2};
  }finally{ TX.st=keep.st; TX.res=keep.res; TX._pk=keep.pk; TX._parsed=keep.parsed; }
}
function txLoadClip(c){
  const html=c.html?TXL.sanitizePastedHTML(c.html):TXL.plainTextToHtml(c.text||'');
  if(!TXL.htmlToPlainText(html).trim()){ toast('가져온 글이 비어 있습니다','warn'); txRun(); return; }
  /* 확장앱 라벨에서 정한 방제 · 유저 이름(내 이름) · 캐릭터(1:1 상대 — 비우고 보냈으면 여러 캐릭터) */
  txClipInto(TX.st,c,html);
  if(c.ed&&typeof c.ed==='object') TX.st.ed=clone(c.ed);   /* 편집 창에서 넘어온, 아직 원본에 반영 안 한 지우기 · 고치기 */
  /* 확장의 ‘편집’ 창: 바로 내보내기 설정이 있으면 그 설정을 펴 놓고 고친다 */
  if(ENV.txq&&Settings.ext.txQuick) txQuickApply(TX.st,Settings.ext.txQuick);
  TX.save(); txSrcPaint(); txRun();
  toast('가져왔습니다 — '+(TX.res?TX.res.items.length:0)+'문단');
}
function txLoadText(raw,name){
  const st=TX.st;
  const mht=/\.(mht|mhtml)$/i.test(name)||/MIME-Version:\s*1\.0/i.test(raw)||/Content-Type:\s*multipart\/related/i.test(raw);
  const md=/<!--\s*rofan:/i.test(raw)||/\.(md|markdown)$/i.test(name);
  const isHtml=/<!doctype\s+html\b|<html\b|<body\b|<(div|p|span|details)\b/i.test(raw);
  let html='', ovr=null;
  if(md){ const r=txMdImport(raw); ovr=r.ovr; html=txMdToHtml(r.md)||TXL.plainTextToHtml(raw); }
  else if(mht||isHtml){
    const h=mht?TXL.extractHTMLFromMHT(raw):raw;
    if(!h||!TXL.looksLikeHTML(h)){ toast('파일 안에서 채팅 내용을 찾지 못했습니다','warn'); return; }
    html=TXL.sanitizePastedHTML(TXL.extractLikelyChatHTML(h));
  }else html=TXL.plainTextToHtml(raw);
  if(!TXL.htmlToPlainText(html).trim()){ toast('불러온 파일에서 글을 찾지 못했습니다','warn'); return; }
  st.src={html:html,name:name};
  st.dec={dup:{},ooc:{},kw:{}}; st.ed={}; TX.undo=[];
  if(ovr&&Object.keys(ovr).length){ st.sp.ovr=ovr; st.sp.on=true; }
  if(name&&!st.file) st.file=name.replace(/\.[^.]+$/,'');
  TX.save(); txSrcPaint(); txRun();
  toast('불러왔습니다 — '+(TX.res?TX.res.items.length:0)+'문단');
}


/* ============================================================
   TEXT · 화면 — 왼쪽: 입력 · 정리 · 이름 · 검토 · EPUB / 가운데: 결과 읽기
   ============================================================ */
const TX_ICONS={
  in:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
  basic:'<path d="M4 7h16M4 12h10M4 17h7"/><path d="m16 15 2 2 3.5-4"/>',
  quote:'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/><path d="M9 9.5v2M12 9.5v2M15 9.5v2"/>',
  review:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  shield:'<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/>',
  preset:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5"/>',
  kw:'<path d="M5 7h14M9.5 7V5h5v2M7 7l.8 12h8.4L17 7"/><path d="M10.5 11v5M13.5 11v5"/>'
};
/* 정리 탭의 무리 이름(이미지 발췌기 꾸미기의 ‘글 · 화면’ 처럼) */
function txCat(into,t){ into.appendChild(el('div','sty-cat tx-cat',esc(t))); }
/* 펼침 카드 — 한 번에 하나 */
function txSec(into,key,icon,title,sum,build){
  const U=TX.ui||(TX.ui={}), open=U.sec===key;
  const s=el('section','sec'+(open?' open':''));
  const h=el('button','sec-h','<span class="ic"><svg viewBox="0 0 24 24">'+(TX_ICONS[icon]||STY_ICONS[icon]||'')+'</svg></span><span class="tx"><b>'+esc(title)+'</b><small></small></span>');
  $('small',h).textContent=sum;
  on(h,'click',()=>{ U.sec=open?null:key; txPane(TX.tab); });
  s.appendChild(h);
  if(open){ const b=el('div','sec-b'); build(b); s.appendChild(b); }
  into.appendChild(s);
}
const txGet=p=>getPath(TX.st,p);
const txSetF=(p,v,live)=>{ TX.set(p,v,live); if(!live) txSums(); };
function txSums(){ if(TX.tab==='clean'||TX.tab==='name'||TX.tab==='epub') txPane(TX.tab); }

function txGrips(){
  const root=document.documentElement;
  try{ [['mm.txRail','--tx-rail'],['mm.txDocW','--tx-doc-w'],['mm.txH','--tx-h']].forEach(k=>{ const v=+localStorage.getItem(k[0]); if(v) root.style.setProperty(k[1],v+'px'); }); }catch(e){}
  const grip=function(n,ax,base,cssVar,key,lo,hi,sign,box){
    if(!n) return;
    let st=null;
    on(n,'pointerdown',function(e){ e.preventDefault(); e.stopPropagation(); n.setPointerCapture(e.pointerId); n.classList.add('drag'); n._mv=false; st={p:ax==='x'?e.clientX:e.clientY,b:base()}; st.v=st.b;
      /* 폰의 아래 손잡이는 화면 맨 아래에 붙어 있다(sticky) — 결과가 화면보다 길면 끈 만큼만 줄여서는 손잡이가 그대로라 안 움직이는 것 같다.
         손가락이 있는 자리가 곧 결과의 끝이 되게(손잡이가 손가락을 따라오게) */
      if(box){ st.hb=n.getBoundingClientRect().bottom-e.clientY; } });
    on(n,'pointermove',function(e){ if(!st) return; const d=(ax==='x'?e.clientX:e.clientY)-st.p; if(Math.abs(d)>4) n._mv=true;
      st.v=clamp(box?e.clientY+st.hb-box().top:st.b+d*(sign||1),lo(),hi()); root.style.setProperty(cssVar,Math.round(st.v)+'px'); });
    const up=function(){ if(!st) return; n.classList.remove('drag'); try{ localStorage.setItem(key,Math.round(st.v)); }catch(e){} st=null; };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',function(){ root.style.removeProperty(cssVar); try{ localStorage.removeItem(key); }catch(e){} });
  };
  grip($('#txRszX'),'x',()=>$('#txRail').getBoundingClientRect().width,'--tx-rail','mm.txRail',()=>240,()=>Math.max(260,Math.min(680,innerWidth-360)));
  /* 결과 폭: 가운데 정렬이라 손잡이를 끈 만큼의 두 배로 */
  grip($('#txWGrip'),'x',()=>$('#txCard').getBoundingClientRect().width,'--tx-doc-w','mm.txDocW',()=>320,()=>Math.max(340,$('#txView').clientWidth-24),2);
  grip($('#txRszY'),'y',()=>$('#txStage').getBoundingClientRect().height,'--tx-h','mm.txH',()=>260,()=>Math.max(280,innerHeight*1.8),1,()=>$('#txStage').getBoundingClientRect());
  /* 폰: 손잡이를 (끌지 않고) 누르면 아래 설정으로 — 결과가 스크롤을 다 먹어 화면에 갇혀도 빠져나오게. 설정을 보고 있으면 다시 위로 */
  on($('#txRszY'),'click',function(){
    const n=$('#txRszY'); if(n._mv||innerWidth>860) return;
    const r=$('#txRail'); if(!r) return;
    if(r.getBoundingClientRect().top<innerHeight*.5) window.scrollTo({top:0,behavior:'smooth'});
    else r.scrollIntoView({behavior:'smooth',block:'start'});
  });
  /* 원본 | 결과 나누기 (넓은 화면 = 왼쪽 폭, 폰 = 위 높이) */
  try{ const v=+localStorage.getItem('mm.txSrcW'); if(v) root.style.setProperty('--tx-src-w',v+'px'); const v2=+localStorage.getItem('mm.txSrcH'); if(v2) root.style.setProperty('--tx-src-h',v2+'px'); }catch(e){}
  const sg=$('#txSGrip');
  if(sg){
    let st=null;
    const wide=()=>txSplitDir()==='h';
    on(sg,'pointerdown',function(e){ e.preventDefault(); sg.setPointerCapture(e.pointerId); sg.classList.add('drag'); const b=$('.tx-pane-src').getBoundingClientRect(); st={p:wide()?e.clientX:e.clientY,b:wide()?b.width:b.height,w:wide()}; st.v=st.b; });
    on(sg,'pointermove',function(e){
      if(!st) return;
      const S2=$('#txSplit').getBoundingClientRect();
      if(st.w){ const lo=Math.min(220,S2.width*.3), hi=S2.width-Math.min(300,S2.width*.32); st.v=clamp(st.b+e.clientX-st.p,lo,Math.max(lo+20,hi)); root.style.setProperty('--tx-src-w',Math.round(st.v)+'px'); }
      else{ st.v=clamp(st.b+e.clientY-st.p,110,Math.max(130,S2.height-140)); root.style.setProperty('--tx-src-h',Math.round(st.v)+'px'); }
    });
    const up=function(){ if(!st) return; sg.classList.remove('drag'); try{ localStorage.setItem(st.w?'mm.txSrcW':'mm.txSrcH',Math.round(st.v)); }catch(e){} st=null; };
    on(sg,'pointerup',up); on(sg,'pointercancel',up);
    on(sg,'dblclick',function(){ ['--tx-src-w','--tx-src-h'].forEach(v=>root.style.removeProperty(v)); try{ localStorage.removeItem('mm.txSrcW'); localStorage.removeItem('mm.txSrcH'); }catch(e){} });
  }
}
function txUi(){
  txGrips();
  txSplitApply(); on(window,'resize',debounce(txSplitApply,150));
  txSrcWire(); txSrcPaint();
  if(!$('#txDocCss')){ const s=el('style'); s.id='txDocCss'; s.textContent=TX_DOC_CSS; document.head.appendChild(s); }
  $$('#txTabs button').forEach(b=>on(b,'click',()=>{ TX.tab=b.getAttribute('data-tab'); try{ localStorage.setItem('mm.txTab',TX.tab); }catch(e){} txTabs(); $('#txScroll').scrollTop=0; }));
  try{ TX.tab=localStorage.getItem('mm.txTab')||'in'; }catch(e){}
  if(ENV.txq){ TX.tab='clean'; txQuickCard(); }   /* 확장 라벨의 ‘편집’ 창: 처리 옵션부터 · 위에 바로 내보내기 설정 */
  txBar();
  const doc=$('#txDoc');
  /* Shift+누르기는 글 고르기를 늘리지 않고 문단 범위로 */
  on(doc,'mousedown',function(e){ if(e.shiftKey&&TX._lastK&&TX.st.sp.on&&e.target.closest('.p[data-k]')) e.preventDefault(); });
  txHoverWire(doc);
  on(doc,'click',function(e){
    const p=e.target.closest('.p[data-k]');
    if(!p) return;
    if(txNoHover()){ TX._hb&&TX._hb.show(p); return; }   /* 손가락: 누르면 화자 · 수정 · 지우기 막대 */
    if(!TX.st.sp.on||p.classList.contains('ed-del')) return;
    if(!(e.shiftKey&&TX._lastK)&&getSelection&&String(getSelection())) return;   /* 글을 고르는 중이면 */
    /* Shift 를 누른 채 누르면: 앞서 누른 문단부터 여기까지 한꺼번에 */
    const k=p.getAttribute('data-k');
    if(e.shiftKey&&TX._lastK&&TX._lastK!==k){
      const all=$$('.p[data-k]',doc).map(x=>x.getAttribute('data-k')), a=all.indexOf(TX._lastK), z=all.indexOf(k);
      if(a>=0&&z>=0){ txWhoPop(p,all.slice(Math.min(a,z),Math.max(a,z)+1)); return; }
    }
    TX._lastK=k;
    txWhoPop(p);
  });
  txTabs();
}
function txTabs(){
  $$('#txTabs button').forEach(b=>b.classList.toggle('on',b.getAttribute('data-tab')===TX.tab));
  $$('#txScroll [data-pane]').forEach(p=>{ p.hidden=p.getAttribute('data-pane')!==TX.tab; });
  txPane(TX.tab);
}
function txPane(t){ ({in:txPaneIn,clean:txPaneClean,name:txPaneName,review:txPaneReview,epub:txPaneEpub}[t]||txPaneIn)(); }
function txPaint(){
  txDocPaint(); txStatsPaint();
  txMarkSrc(); txUndoUi();
  const R=TX.res, n=R?R.dup.length+R.ooc.length+R.kw.length:0, b=$('#txTabs [data-tab="review"]');
  if(b) b.innerHTML='검토'+(n?'<i class="tbadge">'+n+'</i>':'');
  if(TX.tab==='review') txPaneReview();
  if(TX.tab==='name') txNameList();
}

/* ── 가운데: 결과 ── */
function txBar(){
  const b=$('#txBar'); b.innerHTML='';
  const f=el('div','tx-find');
  const i=el('input','tx'); i.placeholder='결과에서 찾기'; i.type='search'; i.value=TX.q||'';
  const cnt=el('span','cnt','');
  const go=d=>{ TX.qi+=d; txFind(true); };
  on(i,'input',debounce(()=>{ TX.q=i.value; TX.qi=0; txFind(true); },200));
  on(i,'keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); go(e.shiftKey?-1:1); } });
  const pv=el('button','btn ico sm','‹'), nx=el('button','btn ico sm','›'); pv.title='이전'; nx.title='다음';
  on(pv,'click',()=>go(-1)); on(nx,'click',()=>go(1));
  [i,cnt,pv,nx].forEach(n=>f.appendChild(n));
  b.appendChild(f);
  const r=el('div','tx-bar-r');
  const ub=UI.btn('↶ 되돌리기',txUndo,'ghost sm'); ub.classList.add('tx-undo'); ub.title='결과에서 지우기 · 고치기 · 원본에 반영하기를 하나씩 되돌립니다'; r.appendChild(ub);
  r.appendChild(UI.seg([['read','읽기'],['text','텍스트']],TX.st.view.mode,v=>{ TX.st.view.mode=v; TX.save(); txDocPaint(); }));
  const fs=el('div','tx-fs');
  const dn=el('button','btn ico sm','가−'), up=el('button','btn ico sm','가+'), v=el('span','v',TX.st.view.size+'');
  const setS=d=>{ TX.st.view.size=clamp(TX.st.view.size+d,12,26); v.textContent=TX.st.view.size; TX.save(); txDocPaint(); };
  on(dn,'click',()=>setS(-1)); on(up,'click',()=>setS(1)); dn.title='글자 작게'; up.title='글자 크게';
  [dn,v,up].forEach(n=>fs.appendChild(n));
  r.appendChild(fs);
  /* 결과 보기 글꼴 */
  const ff=UI.select([{v:'',l:'기본 글꼴'}].concat(Fonts.options()),TX.st.view.font||'',v=>{ TX.st.view.font=v; TX.save(); txDocFont(); });
  ff.classList.add('tx-font'); ff.title='결과 글꼴';
  r.insertBefore(ff,r.firstChild);
  b.appendChild(r);
  TX._cnt=cnt;
}
function txDocFont(){
  const d=$('#txDoc'); if(!d) return;
  const k=TX.st.view.font||'';
  if(k){ Fonts.ensure(k); d.style.fontFamily=Fonts.stack(k); } else d.style.fontFamily='';
}
function txDocPaint(){
  const d=$('#txDoc'), R=TX.res; if(!d) return;
  d.style.fontSize=TX.st.view.size+'px'; txDocFont();
  const empty=!R||!R.items.length;
  $('#txEmpty').hidden=!empty; d.hidden=empty;
  if(empty) return;
  if(TX.st.view.mode==='text'){ d.className='tx-doc as-text'; d.textContent=R.text; }
  else{ d.className='tx-doc'+(TX.st.sp.on?' who-on':''); d.innerHTML=txBodyHtml('preview'); }
  if(TX.q) txFind(false);
}
function txFind(jump){
  const d=$('#txDoc'), q=(TX.q||'').trim(), cnt=TX._cnt;
  $$('mark.tx-hit',d).forEach(m=>{ const t=document.createTextNode(m.textContent); m.replaceWith(t); });
  d.normalize();
  if(!q){ if(cnt) cnt.textContent=''; return; }
  const w=document.createTreeWalker(d,NodeFilter.SHOW_TEXT), hits=[], lq=q.toLowerCase();
  let n; const nodes=[]; while((n=w.nextNode())) nodes.push(n);
  nodes.forEach(function(t){
    const v=t.nodeValue, lv=v.toLowerCase(); let i=lv.indexOf(lq), cur=t, off=0;
    while(i>=0&&hits.length<2000){
      const a=cur.splitText(i-off), b=a.splitText(q.length);
      const m=el('mark','tx-hit'); a.parentNode.insertBefore(m,a); m.appendChild(a); hits.push(m);
      cur=b; off=i+q.length; i=lv.indexOf(lq,off);
    }
  });
  if(!hits.length){ if(cnt) cnt.textContent='0'; return; }
  TX.qi=((TX.qi%hits.length)+hits.length)%hits.length;
  hits[TX.qi].classList.add('on');
  if(cnt) cnt.textContent=(TX.qi+1)+'/'+hits.length;
  if(jump) hits[TX.qi].scrollIntoView({block:'center'});
}

/* 확장 라벨의 ‘편집’ 창 맨 위: 바로 내보내기에 이 설정 쓰기 */
function txQuickCard(){
  let c=$('#txQuickCard');
  if(!c){ c=el('div','grp tx-qcard'); c.id='txQuickCard'; const sc=$('#txScroll'); sc.insertBefore(c,sc.firstChild); }
  c.innerHTML='';
  const X=Settings.ext, on_=!!X.txQuick;
  const h=el('div','qc-h','<b>확장앱 바로 내보내기</b>'); c.appendChild(h);
  c.appendChild(UI.fld('바로 내보내기에 이 설정 쓰기',UI.toggle(on_,v=>{
    X.txQuick=v?txQuickSnap():null; Set_.save(); txQuickCard();
    toast(v?'라벨의 바로 내보내기가 이 설정을 씁니다':'바로 내보내기는 기본 설정으로 돌아갑니다');
  })));
  if(on_){
    const NAMES=[['txt','TXT'],['html','HTML'],['md','Markdown'],['epub','EPUB']];
    c.appendChild(UI.fld('저장 형식',UI.seg(NAMES,X.txQuick.fmt||Settings.txFmt||'txt',v=>{ Settings.txFmt=v; X.txQuick=txQuickSnap(); Set_.save(); const l=$('#btnTxSave'); if(l) l.innerHTML=(NAMES.find(n=>n[0]===v)||NAMES[0])[1]+'<span class="tb-lbl">&nbsp;저장</span>'; })));
    c.appendChild(el('p','hint','켜 둔 동안 이 창에서 고친 <b>정리 · 이름 표기 · EPUB 모양</b>이 라벨의 ‘바로 내보내기’에 그대로 쓰입니다(글마다 다른 화자 지정 · 책 제목은 빼고). 마지막 저장 '+new Date(X.txQuick.t||Date.now()).toLocaleString('ko-KR')));
  }else c.appendChild(el('p','hint','꺼져 있으면 라벨의 ‘바로 내보내기’는 기본 설정으로 TXT 를 만듭니다. 켜면 지금 이 창의 설정을 씁니다.'));
}
/* 문단을 누르면: 이 문단의 화자 */
function txWhoPop(p,keys){
  const key=p.getAttribute('data-k'), it=TX.res.items.find(x=>x.key===key); if(!it) return;
  const sp=TX.st.sp, cur=sp.ovr[key];
  keys=(keys&&keys.length?keys:[key]);
  const many=keys.length>1;
  const pop=el('div','tx-pop'), list=el('div','tx-pop-l');
  pop.appendChild(el('div','tx-pop-h',many?'고른 '+keys.length+'문단의 화자':'이 문단의 화자'));
  /* 같은 화자 모두: 이 문단과 화자가 같은(이름 없는 대사면 이름 없는 대사끼리) 문단 전부 */
  const sameKeys=many?[]:TX.res.items.filter(x=>x.spk===it.spk&&(it.spk||x.kind===it.kind)&&x.kind!=='decor'&&x.kind!=='keep').map(x=>x.key);
  let allSame=false;
  const pick=function(v){
    const ks=allSame?sameKeys:keys;
    ks.forEach(k=>{ if(v==null) delete sp.ovr[k]; else sp.ovr[k]=v; });
    TX.save(); close(); txRun();
    if(ks.length>1) toast(ks.length+'문단의 화자를 '+(v==null?'자동으로':v==='@narr'?'지문으로':v==='@none'?'이름 없이':'「'+v+'」(으)로')+' 바꿨습니다');
  };
  const opt=function(label,v,color,on_){
    const b=el('button','tx-who'+(on_?' on':''),(color?'<i style="background:'+color+'"></i>':'<i class="no"></i>')+'<span>'+esc(label)+'</span>');
    on(b,'click',()=>pick(v)); list.appendChild(b);
  };
  const autoName=it.who||(it.owner==='user'?txUserName():sp.mode==='story'?'':txCharName());
  opt('자동'+(autoName?' ('+autoName+')':it.kind==='scene'?' (지문)':''),null,'',!cur);
  opt('지문 · 나레이션','@narr','',cur==='@narr');
  opt('이름 없이','@none','',cur==='@none');
  const names=[txUserName()].concat(sp.mode==='one'||sp.char.name?[txCharName()]:[]).concat(txNames().map(n=>n.name));
  names.filter((v,i,a)=>v&&a.indexOf(v)===i).forEach(nm=>opt(nm,nm,txColor(nm,nm===txUserName()?'user':'char'),cur===nm));
  pop.appendChild(list);
  if(sameKeys.length>1){
    const lb=el('label','tx-pop-all'), ck=el('input'); ck.type='checkbox';
    on(ck,'change',()=>{ allSame=ck.checked; });
    lb.appendChild(ck);
    lb.appendChild(el('span',null,(it.spk&&it.spk!=='@narr'?'「'+esc(it.spk)+'」':it.spk==='@narr'?'지문':'이름 없는 문단')+' '+sameKeys.length+'곳 모두'));
    pop.appendChild(lb);
  }
  const add=el('div','tx-pop-add'); const inp=el('input','tx'); inp.placeholder='새 이름';
  const ok=UI.btn('더하기',()=>{ const v=inp.value.trim(); if(!v) return; txAddName(v,true); pick(v); },'primary sm');
  on(inp,'keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ok.click(); } });
  add.appendChild(inp); add.appendChild(ok); pop.appendChild(add);
  document.body.appendChild(pop);
  const r=p.getBoundingClientRect(), W=Math.min(260,innerWidth-16);
  pop.style.width=W+'px';
  pop.style.left=clamp(r.left,8,innerWidth-W-8)+'px';
  const H=pop.offsetHeight; let y=r.bottom+6; if(y+H>innerHeight-8) y=Math.max(8,r.top-H-6);
  pop.style.top=y+'px';
  p.classList.add('picking');
  const off=function(e){ if(!pop.contains(e.target)) close(); };
  function close(){ pop.remove(); p.classList.remove('picking'); document.removeEventListener('pointerdown',off,true); }
  setTimeout(()=>document.addEventListener('pointerdown',off,true),0);
}
/* ── 결과 문단 막대: 화자 변경 · 수정하기 · 지우기 (마우스를 올리면, 손가락은 누르면) ── */
function txNoHover(){ try{ return matchMedia('(hover: none)').matches; }catch(e){ return false; } }
function txItem(key){ const R=TX.res; return R?(R.all||R.items).find(x=>x.key===key):null; }
function txHoverWire(doc){
  let bar=null, cur=null, hideT=0;
  const hide=()=>{ clearTimeout(hideT); if(bar){ bar.remove(); bar=null; } if(cur) cur.classList.remove('hb-on'); cur=null; };
  const later=()=>{ clearTimeout(hideT); hideT=setTimeout(hide,260); };
  function show(p){
    if(!p||!p.isConnected) return;
    clearTimeout(hideT);
    if(cur===p&&bar) return;
    hide(); cur=p; p.classList.add('hb-on');
    const key=p.getAttribute('data-k'), it=txItem(key); if(!it){ hide(); return; }
    bar=el('div','tx-hbar'); document.body.appendChild(bar);
    on(bar,'mouseenter',()=>clearTimeout(hideT)); on(bar,'mouseleave',()=>{ if(!txNoHover()) later(); });
    const b=(label,fn,cls,title)=>{ const x=el('button',cls||'',label); if(title) x.title=title; on(x,'click',e=>{ e.stopPropagation(); const q=cur; hide(); fn(q); }); bar.appendChild(x); return x; };
    if(it.edDel){ b('되살리기',q=>txEdSet(key,null),'','지운 문단을 되살립니다'); }
    else{
      if(TX.st.sp.on) b('화자 변경',q=>txWhoPop(q),'','이 문단의 화자');
      b('수정하기',q=>txEditPara(q),'','이 문단 글 고치기 (원본에는 ‘반영하기’ 전까지 파랗게 표시)');
      if(it.edMod) b('원래대로',q=>txEdSet(key,null),'','고치기 전 글로');
      b('지우기',q=>txEdSet(key,{op:'del'}),'del','이 문단 지우기 (원본에는 ‘반영하기’ 전까지 회색으로 표시)');
    }
    const r=p.getBoundingClientRect(), bw=bar.offsetWidth, bh=bar.offsetHeight;
    let y=r.top-bh-4; if(y<8) y=Math.min(innerHeight-bh-8,r.bottom+4);
    bar.style.left=clamp(r.right-bw,8,innerWidth-bw-8)+'px'; bar.style.top=y+'px';
  }
  on(doc,'mouseover',e=>{ if(txNoHover()) return; const p=e.target.closest('.p[data-k]'); if(p) show(p); else if(cur) later(); });
  on(doc,'mouseleave',()=>{ if(cur&&!txNoHover()) later(); });   /* 손가락으로 누를 때 따라오는 가짜 마우스 떠남은 흘린다 */
  on(document,'pointerdown',e=>{ if(bar&&!bar.contains(e.target)&&!(cur&&cur.contains(e.target))) hide(); },true);
  document.addEventListener('scroll',()=>{ if(bar) hide(); },{capture:true,passive:true});
  TX._hb={show:show,hide:hide};
}
/* 지우기 · 고치기 정하기 (null = 없애기). 되돌리기를 위해 앞 상태를 쌓아 둔다 */
function txEdSet(key,v){
  txEdPush();
  TX.st.ed=TX.st.ed||{};
  if(v==null) delete TX.st.ed[key]; else TX.st.ed[key]=v;
  TX.save(); txRun();
  if(v&&v.op==='del') toast('지웠습니다 — 원본에는 회색으로 표시돼요 · 마우스를 올려 ‘반영하기’');
}
/* 문단 글 고치기: 그 자리에 칸을 펴서 */
function txEditPara(p){
  const key=p.getAttribute('data-k'), it=txItem(key); if(!it) return;
  const orig=it.edOrig!=null?it.edOrig:it.text;
  const box=el('div','tx-edbox'), ta=el('textarea','tx'); ta.value=it.text; ta.rows=Math.min(12,Math.max(2,Math.ceil(it.text.length/38)+String(it.text).split('\n').length-1));
  const row=el('div','row');
  const ok=UI.btn('확인',()=>save(),'primary sm'), no=UI.btn('취소',()=>close(),'ghost sm');
  row.appendChild(el('span','hint','Ctrl+Enter 확인 · Esc 취소')); row.appendChild(no); row.appendChild(ok);
  box.appendChild(ta); box.appendChild(row);
  p.hidden=true; p.parentNode.insertBefore(box,p.nextSibling);
  ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length);
  on(ta,'keydown',e=>{ if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); save(); } if(e.key==='Escape'){ e.preventDefault(); close(); } });
  function close(){ box.remove(); p.hidden=false; }
  function save(){
    const v=ta.value.replace(/\s+$/,'');
    close();
    if(v===it.text) return;
    if(!v.trim()) txEdSet(key,{op:'del'});
    else if(v===orig) txEdSet(key,null);
    else{ txEdSet(key,{op:'mod',text:v}); toast('고쳤습니다 — 원본에는 파랗게 표시돼요 · 마우스를 올려 ‘반영하기’'); }
  }
}
/* 되돌리기: 지우기 · 고치기 · 반영하기 · 비우기를 하나씩 */
function txEdPush(){ const U=TX.undo||(TX.undo=[]); U.push({html:TX.st.src.html||'',name:TX.st.src.name||'',ed:clone(TX.st.ed||{})}); if(U.length>40) U.shift(); txUndoUi(); }
function txUndo(){
  const U=TX.undo||[]; const s=U.pop(); if(!s){ toast('되돌릴 것이 없습니다'); return; }
  const srcChanged=s.html!==(TX.st.src.html||'');
  TX.st.src={html:s.html,name:s.name}; TX.st.ed=s.ed||{};
  TX.save(); if(srcChanged) txSrcPaint(); txRun();
  toast('되돌렸습니다');
}
function txUndoUi(){ const n=(TX.undo||[]).length; $$('.tx-undo').forEach(b=>{ b.disabled=!n; }); }

/* ── 원본 칸 표시: 결과에서 지운 곳은 회색 · 고친 곳은 파란색 (원본 글은 그대로 — 브라우저 강조로만) ── */
const TX_SKIP=/[\s*_~`]/;
function txMarkSrc(){
  TX._mk=[];
  try{ if(window.CSS&&CSS.highlights){ CSS.highlights.delete('tx-del'); CSS.highlights.delete('tx-mod'); } }catch(e){}
  const box=$('#txSrc'), ED=TX.st.ed||{}, R=TX.res;
  const ap=$('.tx-applyall'), keys=Object.keys(ED);
  if(!box||!R||!keys.length||box.contentEditable!=='true'){ if(ap) ap.hidden=true; if(TX._sb) TX._sb.hide(); return; }
  const pend=(R.all||R.items).filter(it=>ED[it.key]);
  if(!pend.length){ if(ap) ap.hidden=true; return; }
  /* 원본 글자(빈칸 · 꾸밈 기호 빼고)와 그 자리 */
  const nodes=[], at=[], off=[]; let flat='';
  const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);
  for(let t=w.nextNode();t;t=w.nextNode()){ const v=t.nodeValue, ni=nodes.push(t)-1; for(let i=0;i<v.length;i++){ if(TX_SKIP.test(v[i])) continue; flat+=v[i]; at.push(ni); off.push(i); } }
  const chunk=id=>(R.chunks||[]).find(c=>c.id===id);
  let from=0;
  pend.forEach(function(it){
    const c=chunk(it.id), raw=String((c&&c.text)||it.edOrig||it.text||'').replace(/<[^>]+>/g,'');
    let nd=''; for(const ch of raw) if(!TX_SKIP.test(ch)) nd+=ch;
    if(!nd) return;
    let i=flat.indexOf(nd,from); if(i<0) i=flat.indexOf(nd);
    if(i<0) return;
    from=i+nd.length;
    const r=document.createRange(); r.setStart(nodes[at[i]],off[i]); const j=i+nd.length-1; r.setEnd(nodes[at[j]],off[j]+1);
    const e=ED[it.key]; TX._mk.push({key:it.key,op:e.op,text:e.text,range:r});
  });
  try{
    if(window.CSS&&CSS.highlights&&window.Highlight){
      const d=TX._mk.filter(m=>m.op==='del').map(m=>m.range), m2=TX._mk.filter(m=>m.op==='mod').map(m=>m.range);
      if(d.length) CSS.highlights.set('tx-del',new Highlight(...d));
      if(m2.length) CSS.highlights.set('tx-mod',new Highlight(...m2));
    }
  }catch(e){}
  if(ap){ ap.hidden=!TX._mk.length; ap.textContent='모두 반영 '+TX._mk.length; }
  txSrcHoverWire(box);
}
/* 원본 칸에서 표시 위에 마우스를 올리면(손가락은 누르면) 반영하기 · 되돌리기 */
function txSrcHoverWire(box){
  if(box._mkw) return; box._mkw=1;
  let bar=null, cur=null, hideT=0;
  const hide=()=>{ clearTimeout(hideT); if(bar){ bar.remove(); bar=null; } cur=null; };
  const later=()=>{ clearTimeout(hideT); hideT=setTimeout(hide,300); };
  const hit=(x,y)=>{ let c=null; try{ if(document.caretRangeFromPoint){ const r=document.caretRangeFromPoint(x,y); if(r) c={n:r.startContainer,o:r.startOffset}; } else if(document.caretPositionFromPoint){ const q=document.caretPositionFromPoint(x,y); if(q) c={n:q.offsetNode,o:q.offset}; } }catch(e){} if(!c) return null;
    return (TX._mk||[]).find(m=>{ try{ if(!m.range.isPointInRange(c.n,c.o)) return false; const rs=m.range.getClientRects(); for(const q of rs){ if(x>=q.left-2&&x<=q.right+2&&y>=q.top-2&&y<=q.bottom+2) return true; } return false; }catch(e){ return false; } })||null; };
  function show(m,x,y){
    clearTimeout(hideT);
    if(cur===m&&bar) return;
    hide(); cur=m;
    bar=el('div','tx-hbar src'); document.body.appendChild(bar);
    on(bar,'mouseenter',()=>clearTimeout(hideT)); on(bar,'mouseleave',()=>{ if(!txNoHover()) later(); });
    if(m.op==='mod') bar.appendChild(el('span','hb-t','→ '+esc(String(m.text||'').replace(/\s+/g,' ').slice(0,40))+(String(m.text||'').length>40?'…':'')));
    else bar.appendChild(el('span','hb-t','지운 곳'));
    const b=(label,fn,cls)=>{ const z=el('button',cls||'',label); on(z,'click',e=>{ e.stopPropagation(); const q=cur; hide(); fn(q); }); bar.appendChild(z); };
    b('반영하기',q=>txApplyMk([q]),'pri');
    b('되돌리기',q=>txEdSet(q.key,null));
    const rs=m.range.getClientRects(), r=rs.length?rs[0]:m.range.getBoundingClientRect(), bw=bar.offsetWidth, bh=bar.offsetHeight;
    let top=r.top-bh-4; if(top<8) top=r.bottom+4;
    bar.style.left=clamp((x!=null?x:r.left)-bw/2,8,innerWidth-bw-8)+'px'; bar.style.top=clamp(top,8,innerHeight-bh-8)+'px';
  }
  on(box,'mousemove',e=>{ if(txNoHover()||!(TX._mk||[]).length) return; const m=hit(e.clientX,e.clientY); if(m) show(m,e.clientX,e.clientY); else if(cur) later(); });
  on(box,'mouseleave',()=>{ if(cur&&!txNoHover()) later(); });
  on(box,'click',e=>{ if(!(TX._mk||[]).length) return; const m=hit(e.clientX,e.clientY); if(m) show(m,e.clientX,e.clientY); });
  on(document,'pointerdown',e=>{ if(bar&&!bar.contains(e.target)&&!box.contains(e.target)) hide(); },true);
  document.addEventListener('scroll',()=>{ if(bar) hide(); },{capture:true,passive:true});
  TX._sb={hide:hide};
}
/* 반영하기: 원본 칸의 글을 실제로 바꾼다 (뒤에서부터) */
function txApplyMk(list){
  list=(list||[]).filter(m=>m&&m.range); if(!list.length) return;
  const box=$('#txSrc'); if(!box) return;
  txEdPush();
  list.sort((a,b)=>b.range.compareBoundaryPoints(Range.START_TO_START,a.range));
  const BLK='p,div,li,blockquote,section,article,pre,h1,h2,h3,h4,h5,h6,details,summary';
  list.forEach(function(m){
    const r=m.range, start=r.startContainer;
    r.deleteContents();
    if(m.op==='mod'){
      const f=document.createDocumentFragment();
      String(m.text||'').split('\n').forEach((ln,i)=>{ if(i) f.appendChild(document.createElement('br')); f.appendChild(document.createTextNode(ln)); });
      r.insertNode(f);
    }else{
      /* 비게 된 문단 상자는 걷는다 */
      let b=(start.nodeType===1?start:start.parentElement); b=b&&b.closest?b.closest(BLK):null;
      while(b&&b!==box&&box.contains(b)&&!b.textContent.trim()&&!b.querySelector('img,hr,video')){ const up=b.parentElement; b.remove(); b=up&&up!==box?up.closest(BLK):null; }
    }
    delete TX.st.ed[m.key];
  });
  txSrcCommit();
  toast(list.length>1?list.length+'곳을 원본에 반영했습니다':'원본에 반영했습니다');
}
function txApplyAll(){
  const n=Object.keys(TX.st.ed||{}).length, m=(TX._mk||[]).length;
  if(!m){ toast('원본에서 찾은 곳이 없습니다','warn'); return; }
  txApplyMk((TX._mk||[]).slice());
  if(n>m) toast('원본에서 찾지 못한 '+(n-m)+'곳은 결과에만 남아요','warn');
}

function txAddName(v,manual){
  const L=TX.st.sp.names||(TX.st.sp.names=[]);
  const parts=String(v).split(/\s*[,，、]\s*/).map(s=>s.trim()).filter(Boolean); if(!parts.length) return;
  const nm=parts[0], ex=L.find(x=>x.name===nm);
  if(ex){ ex.off=false; if(parts.length>1) ex.aliases=parts.slice(1); return; }
  L.push({name:nm,aliases:parts.slice(1),color:TX_PAL[(L.length+2)%TX_PAL.length],auto:!manual});
  TX.save();
}

/* ── 입력 ── */
function txPaneIn(){
  const p=$('#txIn'); p.innerHTML='';
  const g=UI.grp('원본');
  g.body.appendChild(el('p','grp-d','가운데 <b>원본</b> 칸에 AI 채팅 화면을 긁어 붙여넣거나(서식째), 백업 파일을 여세요. <b>MHT · HTML · Markdown · TXT</b> 를 읽고, 유저 · 캐릭터 응답과 지문 · 대사를 알아서 나눕니다. 원본을 고치면 결과가 바로 따라 바뀝니다.'));
  const row=el('div','row wrap'); row.style.marginBottom='4px';
  row.appendChild(UI.btn(ico('file')+'파일 열기',txOpenFile,'primary sm'));
  row.appendChild(UI.btn(ico('paste')+'붙여넣기',txPasteBtn,'ghost sm'));
  row.appendChild(UI.btn('비우기',txClear,'ghost sm'));
  g.body.appendChild(row);
  g.body.appendChild(el('div','hint tx-srcname'));
  p.appendChild(g);
  txSrcName();

  const gr=UI.grp('범위 자르기',{fold:true,key:'txRange'});
  gr.body.appendChild(el('p','grp-d','원본에서 이 글자로 시작해 이 글자로 끝나는 곳만 남깁니다. 비우면 처음 · 끝까지.'));
  gr.body.appendChild(UI.fld('시작 글자',UI.text(TX.st.range.start,v=>TX.set('range.start',v),{ph:'예: 첫 대사 몇 글자'}),{stack:true}));
  gr.body.appendChild(UI.fld('끝 글자',UI.text(TX.st.range.end,v=>TX.set('range.end',v),{ph:'예: 마지막 문장 몇 글자'}),{stack:true}));
  p.appendChild(gr);

  const gs=UI.grp('결과');
  gs.body.appendChild(UI.fld('파일 이름',UI.text(TX.st.file,v=>{ TX.st.file=v.trim(); TX.save(); },{ph:'저장할 파일 이름'}),{stack:true}));
  const st=el('div','tx-stats'); st.id='txStats'; gs.body.appendChild(st);
  const ex=el('div','row wrap'); ex.style.marginTop='8px';
  ex.appendChild(UI.btn(ico('copy')+'복사',txCopy,'primary sm'));
  [['txt','TXT'],['html','HTML'],['md','Markdown'],['epub','EPUB']].forEach(k=>ex.appendChild(UI.btn(k[1],()=>txDownload(k[0]),'ghost sm')));
  gs.body.appendChild(ex);
  gs.body.appendChild(el('div','hint','Markdown 은 유저 · 캐릭터 · 지문 · 대사 · 화자를 그대로 담아, 다시 불러와 이어 고칠 수 있습니다.'));
  p.appendChild(gs);
  txStatsPaint();
}
async function txOpenFile(){ const f=await pickFile('.mht,.mhtml,.html,.htm,.md,.markdown,.txt,text/*'); if(f) txLoadFile(f); }
async function txPasteBtn(){
  try{
    if(navigator.clipboard&&navigator.clipboard.read){
      const items=await navigator.clipboard.read();
      for(const it of items){ if(it.types.indexOf('text/html')>=0){ const h=await (await it.getType('text/html')).text(); txAppend(TXL.sanitizePastedHTML(h)); return; } }
    }
    const t=await navigator.clipboard.readText(); if(t) txAppend(esc(t).replace(/\n/g,'<br>'));
  }catch(e){ toast('원본 칸을 누르고 Ctrl+V(길게 눌러 붙여넣기) 해 주세요','warn'); const b=$('#txSrc'); if(b) b.focus(); }
}
async function txClear(){
  if(TX.st.src.html&&!(await Modal.confirm('원본을 비울까요?','붙여넣은 글과 검토 선택을 지웁니다.','비우기'))) return;
  txEdPush();
  TX.st.src={html:'',name:''}; TX.st.dec={dup:{},ooc:{},kw:{}}; TX.st.ed={}; TX.save(); txSrcPaint(); txRun();
}
/* 가운데 왼쪽 ‘원본’ 칸: 붙여넣기 · 고치기 → 오른쪽 결과가 바로 */
function txSrcWire(){
  const box=$('#txSrc'); if(!box||box._w) return; box._w=1;
  on(box,'paste',function(e){
    const d=e.clipboardData; if(!d) return;
    const h=d.getData('text/html'), t=d.getData('text/plain');
    if(!h&&!t) return;
    e.preventDefault();
    txInsert(box,h?TXL.sanitizePastedHTML(h):esc(t).replace(/\n/g,'<br>'));
    TX.st.dec={dup:{},ooc:{},kw:{}};
    txSrcCommit();
  });
  on(box,'input',debounce(txSrcCommit,180));
  const bar=$('#txSrcBar'); bar.innerHTML='';
  bar.appendChild(el('b','tx-pt','원본'));
  bar.appendChild(el('span','tx-srcinfo',''));
  const r=el('div','tx-bar-r');
  /* 결과에서 지우고 고친 것을 원본에 한꺼번에 · 되돌리기 */
  const ap=UI.btn('모두 반영',()=>txApplyAll(),'primary sm'); ap.classList.add('tx-applyall'); ap.hidden=true; ap.title='결과에서 지우고 고친 곳(원본에 회색 · 파란색으로 표시)을 원본에 한꺼번에 반영'; r.appendChild(ap);
  const ub=UI.btn('↶',txUndo,'ghost sm'); ub.classList.add('tx-undo'); ub.title='되돌리기'; r.appendChild(ub);
  /* 원본 | 결과 나누는 방향 */
  const dw=el('span','tx-dir'); dw.title='원본 · 결과를 좌우로 / 위아래로';
  dw.appendChild(UI.seg([['h','좌우'],['v','위아래']],txSplitDir(),v=>{ try{ localStorage.setItem('mm.txSplit',v); }catch(e){} txSplitApply(); }));
  r.appendChild(dw);
  r.appendChild(UI.btn(ico('file')+'<span class="tl">파일</span>',txOpenFile,'ghost sm'));
  r.appendChild(UI.btn(ico('paste')+'<span class="tl">붙여넣기</span>',txPasteBtn,'ghost sm'));
  r.appendChild(UI.btn('비우기',txClear,'ghost sm'));
  bar.appendChild(r);
}
/* 원본 | 결과 방향: 고른 것이 있으면 그것, 없으면 넓은 화면은 좌우 · 폰은 위아래 */
function txSplitDir(){ let v=''; try{ v=localStorage.getItem('mm.txSplit')||''; }catch(e){} return v==='h'||v==='v'?v:(innerWidth>860?'h':'v'); }
function txSplitApply(){
  const s=$('#txSplit'); if(!s) return;
  const v=txSplitDir(); s.classList.toggle('dir-v',v==='v'); s.classList.toggle('dir-h',v==='h');
  const sg=$('#txSGrip'); if(sg) sg.title=v==='v'?'끌어서 위아래 나누기 · 두 번 누르면 반반':'끌어서 좌우 나누기 · 두 번 누르면 반반';
}
function txInsert(box,html){
  const sel=getSelection();
  if(sel&&sel.rangeCount&&box.contains(sel.getRangeAt(0).commonAncestorContainer)){
    const r=sel.getRangeAt(0); r.deleteContents();
    const frag=r.createContextualFragment(html), last=frag.lastChild;
    r.insertNode(frag);
    if(last){ const r2=document.createRange(); r2.setStartAfter(last); r2.collapse(true); sel.removeAllRanges(); sel.addRange(r2); }
  }else box.insertAdjacentHTML('beforeend',html);
}
function txAppend(html){
  TX.st.src.html=(TX.st.src.html?TX.st.src.html+'<br>':'')+html; TX.st.dec={dup:{},ooc:{},kw:{}};
  TX.save(); txSrcPaint(); txRun();
}
function txSrcCommit(){
  const b=$('#txSrc'); if(!b) return;
  const h=b.innerHTML;
  TX.st.src.html=TXL.htmlToPlainText(h).trim()?h:'';
  TX.save(); txRun(); txSrcName();
}
function txSrcPaint(){
  const b=$('#txSrc'); if(!b) return;
  const h=TX.st.src.html||'';
  /* 아주 긴 원본은 칸에 다 그리지 않는다 (읽고 고치는 건 결과에서) */
  if(h.length>1500000){ b.contentEditable='false'; b.classList.add('big'); b.innerHTML='<div class="tx-big">긴 원본 ('+Math.round(h.length/1024)+' KB) — 칸에는 보이지 않지만 그대로 정리됩니다. 새로 붙여넣으려면 <b>비우기</b>를 누르세요.</div>'; }
  else{ b.contentEditable='true'; b.classList.remove('big'); b.innerHTML=h; }
  txSrcName();
}
function txSrcName(){
  const n=$('.tx-srcname'); if(n) n.textContent=TX.st.src.name?'불러온 파일 · '+TX.st.src.name:'';
  const i=$('.tx-srcinfo');
  if(i){ const len=TXL.htmlToPlainText(TX.st.src.html||'').length; i.textContent=(TX.st.src.name?TX.st.src.name+' · ':'')+(len?len.toLocaleString('ko-KR')+'자':''); }
}
function txStatsPaint(){
  const n=$('#txStats'); if(!n) return;
  const s=TX.res&&TX.res.stats; n.innerHTML='';
  if(!s){ n.appendChild(el('div','hint','아직 글이 없습니다')); return; }
  const fmt=v=>Number(v||0).toLocaleString('ko-KR');
  [['글자',s.chars],['공백 빼고',s.noSpace],['문단',s.paras],['지문',s.scene],['대사',s.dlg],['유저 응답',s.user],['캐릭터 응답',s.char]].forEach(function(x){
    n.appendChild(el('div','st','<b>'+fmt(x[1])+'</b><span>'+x[0]+'</span>'));
  });
}

/* ── 정리 ── (1.13.12 — 이미지 발췌기처럼: 무리 이름 · 카드마다 무엇을 하는지 · 줄마다 이름과 짧은 설명을 한 덩어리로) */
function txPaneClean(){
  const p=$('#txClean'); const sc=$('#txScroll'), keep=sc.scrollTop; p.innerHTML='';
  const O=TX.st.opt, on_=v=>v?'켬':'끔';
  const tg=(b,path,label,hint)=>b.appendChild(UI.fld(label,UI.toggle(!!txGet(path),v=>txSetF(path,v)),{hint:hint}));
  const B=[['removeDetails','접힘'],['removeEmptyLines','빈 줄'],['removeCellEmptyLines','응답 안 빈 줄'],['removeHTML','HTML'],['removeDecor','꾸밈 줄'],['removeEmojiParagraphs','이모지'],['removeTables','표 · 코드']].filter(x=>O[x[0]]).map(x=>x[1]);
  txCat(p,'지우기');
  txSec(p,'basic','basic','꾸밈 · 빈 줄 지우기',B.length?B.join(' · '):'모두 끔',function(b){
    tg(b,'opt.removeDetails','접힘 상자','&lt;details&gt; 로 접힌 상태창 등 — 보호 키워드가 든 줄은 남김');
    tg(b,'opt.removeEmptyLines','빈 줄 모두','문단 사이를 한 줄 바꿈으로');
    tg(b,'opt.removeCellEmptyLines','응답 안 빈 줄만','응답 안 문단은 붙이고, 응답 사이는 띄움');
    tg(b,'opt.removeHTML','HTML 태그','&lt;br&gt; · &lt;span&gt; 같은 태그 글자');
    tg(b,'opt.removeDecor','구분선 · 기호 줄','─── · ★★★ 같은 꾸밈 줄');
    tg(b,'opt.removeEmojiParagraphs','이모지 든 문단','이모지가 하나라도 든 문단');
    tg(b,'opt.removeTables','표 · 코드 블록','상태창 표 · ``` 블록');
  });
  const kwN=O.deleteContainsEnabled?String(O.deleteContainsToken||'').split(/[,，]/).map(x=>x.trim()).filter(Boolean):[];
  txSec(p,'kw','kw','삭제 키워드',O.deleteContainsEnabled?(kwN.length?kwN.join(' · ')+(O.deleteContainsMode==='auto'?' · 바로 지움':' · 확인 후'):'키워드 없음'):'끔',function(b){
    tg(b,'opt.deleteContainsEnabled','삭제 키워드 쓰기','이 단어가 든 문단을 지웁니다. 화자 이름 · 이름표는 빼고 봅니다');
    if(O.deleteContainsEnabled){
      b.appendChild(UI.fld('키워드',UI.text(O.deleteContainsToken,v=>txSetF('opt.deleteContainsToken',v),{ph:'예: OOC, 시스템, 기록지'}),{stack:true,hint:'쉼표로 여러 개 · 영어는 대소문자 가리지 않음 · 화자 이름과 같은 말은 빠짐'}));
      b.appendChild(UI.fld('지우는 방법',UI.seg([['review','검토 탭에서 고르기'],['auto','바로 지우기']],O.deleteContainsMode,v=>txSetF('opt.deleteContainsMode',v))));
    }
  });
  txSec(p,'protect','shield','보호 키워드',O.protectEnabled&&O.protectToken?O.protectToken:'끔',function(b){
    tg(b,'opt.protectEnabled','보호 키워드 쓰기','이 단어가 든 문단은 어떤 정리 · 삭제 키워드에도 지우지 않습니다');
    if(O.protectEnabled) b.appendChild(UI.fld('키워드',UI.text(O.protectToken,v=>txSetF('opt.protectToken',v),{ph:'예: KEEP, 중요'}),{stack:true,hint:'쉼표로 여러 개'}));
  });
  txCat(p,'검토');
  const rv=[O.reviewDup&&'중복',O.reviewOoc&&'OOC'].filter(Boolean);
  txSec(p,'rules','review','중복 · OOC 찾기',rv.length?rv.join(' · ')+' 찾음 — 검토 탭에서 고르기':'끔',function(b){
    tg(b,'opt.reviewDup','중복 응답','같은 지문을 다시 보내 생긴 응답 · 같은 응답 반복을 묶어 하나만 고르게');
    tg(b,'opt.reviewOoc','OOC 응답','OOC 가 든 유저 지문과 그 응답을 남길지 지울지');
    if(O.reviewOoc) b.appendChild(UI.fld('OOC 범위',UI.seg([['next','바로 다음 응답'],['cascade','이어지는 응답까지']],O.oocCascadeMode,v=>txSetF('opt.oocCascadeMode',v))));
  });
  txCat(p,'모양');
  const QN={none:'따옴표 없음',straight:'" "',doubleCurly:'“ ”',singleCurly:'‘ ’'};
  txSec(p,'quote','quote','따옴표 · 들여쓰기',(QN[O.quoteStyle]||'')+' · 들여쓰기 '+on_(O.indentOutput),function(b){
    b.appendChild(UI.fld('대사 따옴표',UI.seg([['none','없음'],['straight','" "'],['doubleCurly','“ ”'],['singleCurly','‘ ’']],O.quoteStyle,v=>txSetF('opt.quoteStyle',v)),{hint:'대사 줄에 붙일 따옴표'}));
    b.appendChild(UI.fld('이모지 줄',UI.seg([['none','붙임'],['only','이모지만 빼고'],['any','섞여도 빼고']],O.quoteSkipEmoji,v=>txSetF('opt.quoteSkipEmoji',v)),{hint:'이모지가 든 줄에도 따옴표를 붙일지'}));
    tg(b,'opt.quoteSkipTags','태그 줄은 빼기','&lt;br&gt; 뿐인 줄은 빼고, 태그로 감싼 대사는 글자에만');
    tg(b,'opt.quoteSkipSymbols','기호 줄은 빼기','※ 안내 · 【상태창】 처럼 기호를 단 줄');
    tg(b,'opt.indentOutput','들여쓰기','문단 첫머리에 전각 빈칸');
  });
  txCat(p,'저장');
  const P=Settings.txPresets||[];
  txSec(p,'preset','preset','프리셋',P.length?P.map(x=>x.name).join(' · '):'저장한 설정 없음',function(b){
    b.appendChild(el('p','grp-d','지우기 · 검토 · 모양 · 이름 표기 설정을 이름 붙여 저장해 두고 불러옵니다 (원본 · 찾은 이름은 담지 않음).'));
    const list=el('div','blist');
    P.forEach(function(x,i){
      const it=el('div','bitem'); it.appendChild(el('div','tx',esc(x.name)));
      const a=el('div','act');
      a.appendChild(UI.btn('불러오기',()=>{ txApplyPreset(x); toast('‘'+x.name+'’ 을 불러왔습니다'); },'ghost sm'));
      const d=el('button','btn ico sm',gico('x','✕')); d.title='지우기'; on(d,'click',()=>{ P.splice(i,1); Set_.set('txPresets',P); txPane('clean'); }); a.appendChild(d);
      it.appendChild(a); list.appendChild(it);
    });
    b.appendChild(list);
    b.appendChild(UI.btn('＋ 지금 설정 저장',async()=>{
      const nm=await Modal.prompt('프리셋 이름',(P.length+1)+'번 설정','이름'); if(!nm) return;
      const sp=clone(TX.st.sp); delete sp.names; delete sp.ovr;
      const L=(Settings.txPresets||[]).filter(x=>x.name!==nm); L.push({name:nm,opt:clone(TX.st.opt),sp:sp});
      Set_.set('txPresets',L); txPane('clean'); toast('저장했습니다');
    },'ghost sm'));
  });
  sc.scrollTop=keep;
}
function txApplyPreset(x){
  TX.st.opt=merge(clone(TX0.opt),x.opt||{});
  const keep={names:TX.st.sp.names,ovr:TX.st.sp.ovr};
  TX.st.sp=Object.assign(merge(clone(TX0.sp),x.sp||{}),keep);
  TX.save(); txRun(); txPane(TX.tab);
}

/* ── 이름 ── */
function txPaneName(){
  const p=$('#txName'); const sc=$('#txScroll'), keep=sc.scrollTop; p.innerHTML='';
  const sp=TX.st.sp;
  const head=el('div','grp');
  head.appendChild(UI.fld('이름으로 구분',UI.toggle(sp.on,v=>{ txSetF('sp.on',v); }),{hint:'대사마다 누가 말했는지 이름표를 붙입니다. 결과에서 문단을 누르면 화자를 바꿀 수 있습니다'}));
  if(sp.on) head.appendChild(UI.fld('대화 형식',UI.seg([['one','1:1 채팅'],['story','스토리챗']],sp.mode,v=>txSetF('sp.mode',v)),{hint:sp.mode==='story'?'한 응답에 여러 캐릭터가 말합니다 — 나레이션과 화자를 따로 나눕니다':'캐릭터 하나와 주고받는 채팅'}));
  p.appendChild(head);
  if(!sp.on){ sc.scrollTop=keep; return; }
  const story=sp.mode==='story';
  const who=function(title,path,ph,hint){
    const g=el('div','tx-role');
    const c=el('button','tx-dot'); c.style.background=txGet(path+'.color'); c.title='색';
    on(c,'click',()=>Picker.open({value:txGet(path+'.color'),anchor:c,onInput:v=>{ c.style.background=v; TX.st.sp[path.split('.')[1]].color=v; TX.save(); txRunSoon(); }}));
    const i=UI.text(txGet(path+'.name'),v=>txSetF(path+'.name',v.trim()),{ph:ph});
    g.appendChild(el('span','lb',esc(title))); g.appendChild(c); g.appendChild(i);
    const f=el('div','fld stack'); f.appendChild(g); if(hint) f.appendChild(el('div','hint',hint));
    return f;
  };
  const gu=UI.grp('유저');
  gu.body.appendChild(who('유저','sp.user','내 이름 (비우면 ‘유저’)','유저가 보낸 응답의 대사는 이 이름이 말한 것으로 둡니다'));
  gu.body.appendChild(UI.fld('유저 응답 묶기',UI.toggle(sp.inputBox,v=>txSetF('sp.inputBox',v)),{hint:'유저 응답을 한 덩어리로 — 결과 · HTML · EPUB 에서는 옅은 상자로, TXT 에서는 빈 줄 없이. 끄면 화자 이름만 구별합니다'}));
  p.appendChild(gu);
  const gc=UI.grp(story?'캐릭터 응답':'캐릭터');
  gc.body.appendChild(who(story?'기본 화자':'캐릭터','sp.char',story?'비우면 이름 없이':'비우면 ‘캐릭터’',story?'이름: 대사 · [이름] · ■ 이름 줄 · 이름 "대사" 를 읽어 대사마다 화자를 붙입니다':''));
  if(story){
    const nr=el('div','tx-sub');
    nr.appendChild(UI.fld('지문에도 이름표',UI.toggle(sp.narr.label,v=>txSetF('sp.narr.label',v)),{hint:'나레이션을 화자처럼 따로 표시합니다'}));
    if(sp.narr.label) nr.appendChild(who('지문','sp.narr','나레이션',''));
    gc.body.appendChild(nr);
  }
  p.appendChild(gc);

  const gn=UI.grp('찾은 이름 <small>색을 누르면 바꿉니다</small>');
  const L=el('div','tx-names'); L.id='txNames'; gn.body.appendChild(L);
  const add=el('div','row'); add.style.marginTop='8px';
  const ai=el('input','tx'); ai.placeholder='못 찾은 이름 더하기 (이름, 별칭…)';
  const ab=UI.btn('더하기',()=>{ const v=ai.value.trim(); if(!v) return; txAddName(v,true); ai.value=''; txRun(); txNameList(); },'primary sm');
  on(ai,'keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ab.click(); } });
  add.appendChild(ai); add.appendChild(ab); gn.body.appendChild(add);
  gn.body.appendChild(el('div','hint','더한 이름은 ‘이름: 대사’ 뿐 아니라 ‘이름 "대사"’, 이름만 있는 줄로도 찾습니다. 쉼표 뒤는 별칭(줄임말 · 애칭)'));
  p.appendChild(gn);
  txNameList();

  const gl=UI.grp('표기');
  gl.body.appendChild(UI.fld('이름 자리',UI.seg([['above','위에 따로'],['inline','대사 앞에']],sp.style,v=>txSetF('sp.style',v))));
  gl.body.appendChild(UI.fld('이름 앞 기호',UI.select(TX_MARKERS.map(m=>({v:m[0],l:m[1]})),sp.marker,v=>txSetF('sp.marker',v))));
  if(sp.marker==='custom') gl.body.appendChild(UI.fld('기호',UI.text(sp.custom,v=>txSetF('sp.custom',v),{ph:'예: ▷'})));
  if(sp.style==='inline'){
    gl.body.appendChild(UI.fld('이름 뒤 기호',UI.select(TX_SEPS.map(m=>({v:m[0],l:m[1]})),sp.sep==null?':':sp.sep,v=>txSetF('sp.sep',v)),{hint:'대사 앞에 이름을 쓸 때 이름과 대사 사이'}));
    if(sp.sep==='custom') gl.body.appendChild(UI.fld('기호',UI.text(sp.sepCustom,v=>txSetF('sp.sepCustom',v),{ph:'예: ⸾'})));
  }
  gl.body.appendChild(UI.fld('색',UI.seg([['none','없음'],['name','이름만'],['line','이름 + 대사']],sp.paint,v=>txSetF('sp.paint',v)),{hint:'HTML · EPUB · 결과 보기에 씁니다 (TXT 는 글자만)'}));
  gl.body.appendChild(UI.fld('쓰는 곳',UI.select([{v:'output',l:'결과 · 저장 모두'},{v:'review',l:'결과 보기에서만'},{v:'noepub',l:'EPUB 에서는 빼기'}],sp.scope,v=>txSetF('sp.scope',v))));
  const n=Object.keys(sp.ovr||{}).length;
  if(n){
    const r=el('div','row'); r.style.marginTop='8px';
    r.appendChild(el('span','hint','직접 고른 화자 '+n+'곳'));
    r.appendChild(UI.btn('모두 자동으로',()=>{ TX.st.sp.ovr={}; TX.save(); txRun(); txPane('name'); },'ghost sm'));
    gl.body.appendChild(r);
  }
  p.appendChild(gl);
  sc.scrollTop=keep;
}
function txNameList(){
  const L=$('#txNames'); if(!L) return;
  L.innerHTML='';
  const sp=TX.st.sp, found=TX._found||{}, names=sp.names||[];
  const cnt={}; (TX.res?TX.res.items:[]).forEach(i=>{ if(i.spk&&i.spk!=='@narr') cnt[i.spk]=(cnt[i.spk]||0)+1; });
  if(!names.length){ L.appendChild(el('div','hint','아직 찾은 이름이 없습니다. ‘이름: 대사’ 꼴이 있으면 여기에 모입니다.')); return; }
  names.forEach(function(n,i){
    const r=el('div','tx-nm'+(n.off?' off':''));
    const isU=n.name===txUserName()&&!!sp.user.name, col=isU?sp.user.color:n.color;
    const c=el('button','tx-dot'); c.style.background=col; c.title=isU?'유저 색 (유저 · 인풋에서 바꿉니다)':'색';
    on(c,'click',()=>Picker.open({value:col,anchor:c,onInput:v=>{ if(isU) sp.user.color=v; else n.color=v; c.style.background=v; TX.save(); txRunSoon(); }}));
    const t=el('div','nm','<b>'+esc(n.name)+'</b>'+(n.aliases&&n.aliases.length?'<small>'+esc(n.aliases.join(', '))+'</small>':''));
    const meta=el('span','ct',(cnt[n.name]||0)+'곳'+(isU?' · 유저':n.auto?'':' · 직접'));
    const tg=el('button','btn ico sm',n.off?gico('reset','↺'):gico('x','✕')); tg.title=n.off?'다시 쓰기':'이름 아님 (끄기)';
    on(tg,'click',()=>{ if(n.off) n.off=false; else if(!n.auto) names.splice(i,1); else n.off=true; TX.save(); txRun(); txNameList(); });
    on(t,'click',async()=>{
      const v=await Modal.prompt('이름 · 별칭',[n.name].concat(n.aliases||[]).join(', '),'이름, 별칭…'); if(v==null) return;
      const parts=v.split(/\s*[,，、]\s*/).map(s=>s.trim()).filter(Boolean); if(!parts.length) return;
      const old=n.name; n.name=parts[0]; n.aliases=parts.slice(1); n.auto=false;
      Object.keys(sp.ovr).forEach(k=>{ if(sp.ovr[k]===old) sp.ovr[k]=n.name; });
      TX.save(); txRun(); txNameList();
    });
    [c,t,meta,tg].forEach(x=>r.appendChild(x));
    L.appendChild(r);
  });
}

/* ── 검토 ── */
function txPaneReview(){
  const p=$('#txReview'); if(!p) return;
  const sc=$('#txScroll'), keep=sc.scrollTop; p.innerHTML='';
  const R=TX.res, D=TX.st.dec;
  if(!R||!R.items.length){ p.appendChild(el('div','grp',''+'<p class="grp-d">글을 넣으면 지울 후보와 중복 답변을 여기서 고릅니다.</p>')); return; }
  const prev=(t,n)=>esc(TXL.previewText?TXL.previewText(t,n||140):String(t||'').slice(0,n||140));
  const setD=(k,key,v)=>{ D[k][key]=v; TX.save(); txRun(); };
  /* 중복 */
  const gd=UI.grp('중복 답변 <small>'+(TX.st.opt.reviewDup?R.dup.length+'묶음':'끔')+'</small>');
  if(!TX.st.opt.reviewDup) gd.body.appendChild(el('p','grp-d','정리 → 중복 · OOC 찾기에서 ‘중복 응답’을 켜면 같은 지문 · 같은 응답 반복을 찾습니다.'));
  else if(!R.dup.length) gd.body.appendChild(el('p','grp-d','반복된 지문이나 답변을 찾지 못했습니다.'));
  R.dup.forEach(function(g,gi){
    const c=el('div','rv-card');
    const dec=D.dup[g.key]||'all';
    c.appendChild(el('div','rv-h','<b>'+(g.type==='prompt'?'같은 지문을 '+g.occurrences.length+'번 보냄':'같은 답변 '+g.occurrences.length+'번')+'</b>'+(dec==='all'?'<span class="tag">모두 남김</span>':'<span class="tag on">하나만</span>')));
    c.appendChild(el('div','rv-q',prev(g.promptText,120)));
    const opts=el('div','rv-opts');
    const mk=(label,v,body)=>{ const b=el('button','rv-o'+(dec===v?' on':''),'<i></i><span><b>'+label+'</b>'+(body?'<small>'+body+'</small>':'')+'</span>'); on(b,'click',()=>setD('dup',g.key,v)); opts.appendChild(b); };
    mk('모두 남기기','all','');
    g.occurrences.forEach((o,i)=>{ const a=o.answerBlock||o.promptBlock; if(a) mk((i+1)+'번째 남기기',a.id,prev(a.text,160)); });
    c.appendChild(opts);
    gd.body.appendChild(c);
  });
  if(R.dup.length>1){ const r=el('div','row wrap'); r.appendChild(UI.btn('모두 처음 것만',()=>{ R.dup.forEach(g=>{ const o=g.occurrences[0], a=o&&(o.answerBlock||o.promptBlock); if(a) D.dup[g.key]=a.id; }); TX.save(); txRun(); },'ghost sm')); r.appendChild(UI.btn('모두 마지막 것만',()=>{ R.dup.forEach(g=>{ const o=g.occurrences[g.occurrences.length-1], a=o&&(o.answerBlock||o.promptBlock); if(a) D.dup[g.key]=a.id; }); TX.save(); txRun(); },'ghost sm')); r.appendChild(UI.btn('되돌리기',()=>{ D.dup={}; TX.save(); txRun(); },'ghost sm')); gd.body.appendChild(r); }
  p.appendChild(gd);
  /* OOC */
  const OOC=[['keep','남김'],['strip','OOC만'],['prompt','지문째'],['delete','응답까지']];
  const go=UI.grp('OOC <small>'+(TX.st.opt.reviewOoc?R.ooc.length+'곳':'끔')+'</small>');
  if(!TX.st.opt.reviewOoc) go.body.appendChild(el('p','grp-d','정리 → 중복 · OOC 찾기에서 ‘OOC 응답’을 켜면 OOC 가 든 유저 지문을 찾습니다.'));
  else if(!R.ooc.length) go.body.appendChild(el('p','grp-d','OOC 가 든 유저 지문을 찾지 못했습니다.'));
  else{
    go.body.appendChild(el('p','grp-d','<b>OOC만</b> 괄호 속 OOC 만 떼기(기본) · <b>지문째</b> 그 유저 지문을 통째로 · <b>응답까지</b> 뒤따른 응답도 함께 지웁니다.'));
    const all=el('div','rv-all'); all.appendChild(el('span','lb','모두 한꺼번에')); all.appendChild(UI.seg(OOC,'',v=>{ R.ooc.forEach(it=>{ D.ooc[it.key]=v; }); TX.save(); txRun(); }));
    go.body.appendChild(all);
  }
  R.ooc.forEach(function(it){
    const c=el('div','rv-card'), dec=D.ooc[it.key]||'strip';
    c.appendChild(el('div','rv-q',prev(it.promptBlock.text,200).replace(/(ooc)/ig,'<mark>$1</mark>')));
    if(it.answerBlocks.length) c.appendChild(el('div','rv-a','응답 '+it.answerBlocks.length+'개 · '+prev(it.answerBlocks[0].text,90)));
    c.appendChild(UI.seg(OOC,dec,v=>setD('ooc',it.key,v)));
    go.body.appendChild(c);
  });
  p.appendChild(go);
  /* 삭제 키워드 */
  const gk=UI.grp('삭제 키워드 <small>'+(TX.st.opt.deleteContainsEnabled?R.kw.reduce((a,g)=>a+g.rows.length,0)+'문단':'끔')+'</small>');
  if(!TX.st.opt.deleteContainsEnabled) gk.body.appendChild(el('p','grp-d','정리 → 삭제 키워드에서 켜고 키워드를 넣으세요.'));
  else if(TX.st.opt.deleteContainsMode==='auto') gk.body.appendChild(el('p','grp-d','‘바로 지우기’로 되어 있어 키워드가 든 문단을 모두 지웁니다.'));
  else if(!R.kw.length) gk.body.appendChild(el('p','grp-d','키워드가 든 문단이 없습니다 (화자 이름 · 이름표는 빼고 봅니다).'));
  R.kw.forEach(function(g){
    const h=el('div','rv-kh','<b>'+esc(g.token)+'</b><span>'+g.rows.length+'문단</span>');
    const ra=el('div','row'); ra.appendChild(UI.btn('모두 지우기',()=>{ g.rows.forEach(r=>{ D.kw[r.groupKey]='delete'; }); TX.save(); txRun(); },'ghost sm')); ra.appendChild(UI.btn('모두 남기기',()=>{ g.rows.forEach(r=>{ delete D.kw[r.groupKey]; }); TX.save(); txRun(); },'ghost sm'));
    h.appendChild(ra); gk.body.appendChild(h);
    g.rows.forEach(function(r){
      const del=D.kw[r.groupKey]==='delete';
      const c=el('div','rv-card rv-row'+(del?' del':''));
      const t=String(r.chunk.text||''), i=t.toLowerCase().indexOf(String(g.token).toLowerCase());
      const snip=i<0?prev(t,140):esc(t.slice(Math.max(0,i-50),i))+'<mark>'+esc(t.slice(i,i+g.token.length))+'</mark>'+esc(t.slice(i+g.token.length,i+g.token.length+80));
      c.appendChild(el('div','rv-q',snip));
      c.appendChild(UI.seg([['keep','남김'],['delete','지움']],del?'delete':'keep',v=>{ if(v==='delete') D.kw[r.groupKey]='delete'; else delete D.kw[r.groupKey]; TX.save(); txRun(); }));
      gk.body.appendChild(c);
    });
  });
  p.appendChild(gk);
  /* 남은 템플릿 */
  const risk=TXL.getTemplateRiskTerms(R.text||'');
  const gr=UI.grp('남은 틀 글자 <small>'+(risk.length?risk.length+'가지':'없음')+'</small>');
  gr.body.appendChild(el('p','grp-d',risk.length?'결과에 {{user}} 같은 치환 안 된 틀 글자가 남아 있습니다.':'결과에 {{…}} 틀 글자가 없습니다.'));
  risk.forEach(r=>gr.body.appendChild(el('div','rv-kh','<b>'+esc(r.term)+'</b><span>'+r.count+'번</span>')));
  p.appendChild(gr);
  sc.scrollTop=keep;
}

/* ── EPUB ── */
function txPaneEpub(){
  const p=$('#txEpub'); const sc=$('#txScroll'), keep=sc.scrollTop; p.innerHTML='';
  const E=TX.st.epub, set=(k,v)=>{ E[k]=v; TX.save(); };
  const gm=UI.grp('책 정보');
  [['title','제목',txTitle()],['subtitle','부제',''],['author','작가',''],['series','시리즈',''],['volume','권',''],['tags','태그','쉼표로'],['lang','언어','ko']].forEach(function(f){
    gm.body.appendChild(UI.fld(f[1],UI.text(E[f[0]],v=>set(f[0],v.trim()),{ph:f[2]}),{stack:f[0]==='title'}));
  });
  gm.body.appendChild(UI.fld('소개',UI.text(E.desc,v=>set('desc',v),{area:true,rows:3}),{stack:true}));
  p.appendChild(gm);
  const gc=UI.grp('표지');
  const cv=el('div','tx-cover');
  if(E.cover){ const im=el('img'); im.src=E.cover; im.alt='표지'; cv.appendChild(im); }
  const cr=el('div','row wrap');
  cr.appendChild(UI.btn(E.cover?'표지 바꾸기':'표지 넣기',async()=>{
    const f=await pickFile('image/*'); if(!f) return;
    const d=await readFile(f);
    const im=await loadImage(d), c=toCanvas(im,1600);
    set('cover',c.toDataURL('image/jpeg',.9)); txPane('epub');
  },'ghost sm'));
  if(E.cover) cr.appendChild(UI.btn('빼기',()=>{ set('cover',''); txPane('epub'); },'ghost sm'));
  cv.appendChild(cr); gc.body.appendChild(cv);
  p.appendChild(gc);
  const gs=UI.grp('장 나누기 · 모양');
  gs.body.appendChild(UI.fld('나누기',UI.select([{v:'none',l:'나누지 않음'},{v:'chars',l:'글자 수마다'},{v:'paras',l:'문단 수마다'},{v:'separator',l:'구분 줄에서'}],E.split,v=>{ set('split',v); txPane('epub'); })));
  if(E.split==='chars') gs.body.appendChild(UI.fld('글자 수',UI.num({value:E.chars,min:1000,max:500000,step:1000,onChange:v=>set('chars',v)})));
  if(E.split==='paras') gs.body.appendChild(UI.fld('문단 수',UI.num({value:E.paras,min:10,max:5000,step:10,onChange:v=>set('paras',v)})));
  if(E.split==='separator') gs.body.appendChild(UI.fld('구분 줄',UI.text(E.sep,v=>set('sep',v),{ph:'예: ***'}),{hint:'이 글자만 있는 문단에서 새 장을 엽니다'}));
  if(E.split!=='none') gs.body.appendChild(UI.fld('장 제목',UI.text(E.prefix,v=>set('prefix',v),{ph:'비우면 1장, 2장 …'}),{hint:'예: ‘에피소드’ → 에피소드 1, 에피소드 2'}));
  gs.body.appendChild(UI.fld('모양',UI.seg([['novel','웹소설'],['paper','종이책'],['script','대본'],['backup','채팅 기록']],E.style,v=>set('style',v),true)));
  gs.body.appendChild(el('div','hint','이름표는 이름 탭의 ‘쓰는 곳’을 따릅니다 (EPUB 에서만 뺄 수도 있습니다).'));
  const r=el('div','row'); r.style.marginTop='10px';
  r.appendChild(UI.btn(ico('save')+'EPUB 저장',()=>txDownload('epub'),'primary'));
  gs.body.appendChild(r);
  p.appendChild(gs);
  sc.scrollTop=keep;
}

/* ── 발췌 이미지 ↔ 텍스트 발췌 ── */
const Mode={
  cur:'img',
  set:function(m,quiet){
    m=m==='tx'?'tx':'img';
    this.cur=m;
    document.body.classList.toggle('mode-tx',m==='tx');
    $$('#modeSw button').forEach(b=>{ const on_=b.getAttribute('data-mode')===m; b.classList.toggle('on',on_); b.setAttribute('aria-selected',on_); });
    if(!quiet){ try{ localStorage.setItem('mm.mode',m); }catch(e){} }
    if(!ENV.ext&&!ENV.clip&&!ENV.manage){ try{ history.replaceState(null,'',location.pathname+location.search+(m==='tx'?'#text':'')); }catch(e){} }
    document.title=m==='tx'?'먼백업 · 텍스트 발췌':'먼백업 · 발췌 이미지 메이커';
    if(m==='tx') TX.init();
    else{ try{ scheduleRender(); }catch(e){} }
  },
  wire:function(){
    $$('#modeSw button').forEach(b=>on(b,'click',()=>Mode.set(b.getAttribute('data-mode'))));
    on($('#btnTxCopy'),'click',txCopy);
    const NAMES={txt:'TXT',html:'HTML',md:'Markdown',epub:'EPUB'};
    const label=()=>{ const f=(Settings.txFmt||'txt'); $('#btnTxSave').innerHTML=NAMES[f]+'<span class="tb-lbl">&nbsp;저장</span>'; };
    label();
    on($('#btnTxSave'),'click',()=>txDownload(Settings.txFmt||'txt'));
    on($('#btnTxSaveOpt'),'click',function(e){
      e.stopPropagation();
      const m=$('#txMenu'); if(!m.hidden){ m.hidden=true; return; }
      m.innerHTML='<div class="mh">저장 형식</div>';
      [['txt','TXT','글자만 · 이름표 포함'],['html','HTML','색 · 인풋 상자 그대로'],['md','Markdown','다시 불러와 고칠 수 있게'],['epub','EPUB','전자책 (EPUB 탭 설정)']].forEach(function(k){
        const b=el('button',(Settings.txFmt||'txt')===k[0]?'on':'','<b>'+k[1]+'</b><small style="color:var(--label);margin-left:4px">'+k[2]+'</small>');
        on(b,'click',()=>{ m.hidden=true; Set_.set('txFmt',k[0]); label(); txDownload(k[0]); });
        m.appendChild(b);
      });
      m.hidden=false;
      const off=ev=>{ if(!m.contains(ev.target)){ m.hidden=true; document.removeEventListener('pointerdown',off,true); } };
      setTimeout(()=>document.addEventListener('pointerdown',off,true),0);
    });
    let m='img';
    try{ m=localStorage.getItem('mm.mode')||'img'; }catch(e){}
    if(/#text\b/.test(location.hash)) m='tx';
    if(ENV.popup||ENV.clip||ENV.manage||ENV.offscreen) m='img';
    if(ENV.tx) m='tx';
    Mode.set(m,true);
  }
};
const isTxMode=()=>document.body.classList.contains('mode-tx');

/* ============================================================
   XHIST — 지난 발췌 모음 (붙여넣은 글 머리의 📁)
   · 이 기기: 고친 마지막 판으로 최근 5개 (local:xhist — 백업 · 동기화에 섞이지 않음)
   · 깃헙 백업이 연결돼 있으면: 백업 폴더 안 excerpts/ 에 발췌마다 한 파일 + 목록(index.json)으로 자동으로 올린다 (개수 제한 없음)
   · 📁 를 누르면 둘을 합친 목록(같은 발췌는 더 새것) — 한 줄 미리보기(처음 나오는 캐릭터 대사, 없으면 지문)를 골라 다시 불러온다
   ============================================================ */
const XHist={
  KEY:'local:xhist', MAX:5, list:null, gh:null, ghAt:0,
  load:async function(){ if(this.list) return this.list; let v=null; try{ v=await Store.get(this.KEY); }catch(e){} this.list=Array.isArray(v)?v:[]; return this.list; },
  /* 한 줄 미리보기: 처음 나오는 캐릭터 대사 (이름: 대사), 없으면 처음 지문 */
  preview:function(doc){
    let blocks=[];
    try{ blocks=(doc===S.doc?docBlocks(doc):{blocks:parseDoc(doc.raw||'',{fmt:'auto',mode:'auto',split:'line'}).blocks}).blocks||[]; }catch(e){}
    const clean=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/[*_~=`#]+/g,'').replace(/\s+/g,' ').trim();
    const unq=t=>t.replace(/^["“「『'‘]\s*|\s*["”」』'’]$/g,'');
    const d=blocks.find(b=>b.type==='p'&&b.kind==='d'&&clean(b.text));
    if(d) return ((d.who?d.who+': ':'')+unq(clean(d.text))).slice(0,90);
    const n=blocks.find(b=>clean(b.text||b.title||''));
    return n?clean(n.text||n.title).slice(0,90):clean(doc.raw).slice(0,90);
  },
  entry:function(doc){ return {id:doc.id,t:Date.now(),title:String(doc.title||'').trim(),prev:this.preview(doc),theme:doc.theme,doc:clone(doc)}; },
  /* 지금 글을 모음에 (고칠 때마다 — 같은 발췌는 마지막 판으로 덮어씀) */
  touch:debounce(function(){ XHist.saveNow(); },1500),
  saveNow:async function(){
    if(ENV.offscreen) return;   /* 확장앱 편집 창에서 고친 발췌도 📁 모음에 (사이트와 같게) */
    const d=S.doc; if(!d||!d.id||!String(d.raw||'').trim()) return;
    /* 지금 판을 바로 찍어 둔다 — 기다리는 사이 글이 통째로 바뀌어도(새 글 붙여넣기) 앞 발췌는 앞 글 그대로 */
    const e=XHist.entry(d);
    const L=await XHist.load(), i=L.findIndex(x=>x.id===e.id);
    if(i>=0&&L[i].doc&&JSON.stringify(L[i].doc)===JSON.stringify(e.doc)) return;
    if(i>=0) L.splice(i,1);
    L.unshift(e); L.sort((a,b)=>b.t-a.t); L.length=Math.min(L.length,XHist.MAX);
    try{ await Store.set(XHist.KEY,L); }catch(e2){}
    XHist.ghAuto();
  },
  ghAuto:debounce(function(){ if(Backup.ready()) Backup.pushX(); },45000),
  /* 합친 목록 (이 기기 + 깃헙) — 깃헙은 열 때마다 새로 읽되, 읽는 동안에는 이 기기 것부터 */
  merged:function(){
    const map={};
    (this.list||[]).forEach(e=>{ map[e.id]=Object.assign({src:'local'},e); });
    (this.gh||[]).forEach(e=>{ const m=map[e.id]; if(!m||(e.t||0)>(m.t||0)) map[e.id]=Object.assign({},e,{src:m?'both':'gh',doc:m&&m.t>=e.t?m.doc:null}); else m.src='both'; });
    return Object.values(map).sort((a,b)=>(b.t||0)-(a.t||0));
  },
  /* 고른 발췌를 다시 불러오기 — 그 발췌의 마지막 판으로 (지금 글은 이미 모음에 있다) */
  open:async function(it){
    let doc=it.doc;
    if(!doc&&Backup.ready()){ busy(true,'깃헙에서 불러오는 중…'); try{ const f=await Backup.getX(it.id); doc=f&&f.doc; }catch(e){ toast('불러오지 못했습니다 — '+e.message,'warn'); } finally{ busy(false); } }
    if(!doc){ toast('이 발췌를 찾지 못했습니다','warn'); return; }
    await this.touchNow();
    S.doc=migrateDoc(merge(newDoc(),doc));
    if(!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
    S.page=0; S.ui.sel=null; S.ui.panel=null; Hist.reset(); saveDoc(); refreshAll();
    const ti=$('#docTitle'); if(ti) ti.value=S.doc.title||'';
    toast('불러왔습니다 — '+(S.doc.title||it.prev||'').slice(0,24));
  },
  touchNow:async function(){ this.touch.cancel(); await this.saveNow(); },
  /* 📁 펼침: 붙여넣은 글 칸 위 목록 */
  ago:function(t){ const s=(Date.now()-t)/1000; if(s<60) return '방금'; if(s<3600) return Math.floor(s/60)+'분 전'; if(s<86400) return Math.floor(s/3600)+'시간 전'; if(s<86400*7) return Math.floor(s/86400)+'일 전'; const d=new Date(t); return (d.getMonth()+1)+'/'+d.getDate(); },
  toggle:async function(anchor){
    const old=$('#xhPop'); if(old){ old.remove(); return; }
    const pop=el('div','xh-pop'); pop.id='xhPop';
    const list=el('div','xh-list'); pop.appendChild(list);
    const foot=el('div','xh-foot'); pop.appendChild(foot);
    anchor.parentNode.insertBefore(pop,anchor.nextSibling);
    const self=this, STEP=40;
    /* 줄은 40개씩만 그리고, 아래로 내리면 더 — 깃헙에 발췌가 수백 개여도 열 때 버벅이지 않게 */
    let L=[], shown=0, sig='';
    const row=function(it){
      const cur=S.doc&&it.id===S.doc.id;
      const b=el('button','xh-it'+(cur?' on':''));
      b.appendChild(el('span','xh-p',esc(it.prev||it.title||'(빈 글)')));
      const meta=(it.title&&it.title!==it.prev?it.title.slice(0,14)+' · ':'')+self.ago(it.t)+(it.src==='gh'?' · ☁':'');
      b.appendChild(el('span','xh-m',esc(cur?'지금 글':meta)));
      b.title=(it.title?it.title+'\n':'')+(it.prev||'');
      if(!cur) on(b,'click',()=>{ pop.remove(); self.open(it); });
      return b;
    };
    const more=function(){
      if(shown>=L.length) return;
      const f=document.createDocumentFragment();
      L.slice(shown,shown+STEP).forEach(it=>f.appendChild(row(it)));
      shown=Math.min(L.length,shown+STEP); list.appendChild(f);
    };
    const paint=function(){
      const next=self.merged(), ns=next.map(x=>x.id+':'+x.t+':'+x.src).join('|')+'#'+(S.doc&&S.doc.id);
      if(ns===sig) return;   /* 그대로면 다시 그리지 않는다 (스크롤 자리도 그대로) */
      sig=ns; L=next; const keep=list.scrollTop, want=Math.max(STEP,shown);
      list.innerHTML=''; shown=0;
      if(!L.length){ list.appendChild(el('div','hint xh-empty','아직 모아 둔 발췌가 없습니다 — 글을 넣으면 최근 '+self.MAX+'개가 이 기기에'+(Backup.ready()?', 모두 깃헙에':'')+' 남습니다')); return; }
      while(shown<Math.min(want,L.length)) more();
      list.scrollTop=keep;
    };
    on(list,'scroll',()=>{ if(list.scrollTop+list.clientHeight>list.scrollHeight-80) more(); },{passive:true});
    const footTxt=()=>Backup.ready()?'이 기기 최근 '+self.MAX+'개 + 깃헙 '+((self.gh||[]).length)+'개':'이 기기에 최근 '+self.MAX+'개 · 깃헙 백업을 연결하면 모두 깃헙에도 남습니다';
    foot.textContent=footTxt();
    await this.load(); paint();
    /* 깃헙 목록: 1분 안에 읽었으면 그것을 쓰고, 아니면 뒤에서 새로 읽는다 (그동안 목록은 그대로 쓸 수 있다) */
    if(Backup.ready()&&!(this.gh&&Date.now()-this.ghAt<60000)){
      foot.textContent='깃헙 목록을 읽는 중…';
      try{ this.gh=await Backup.listX(); this.ghAt=Date.now(); if(pop.isConnected){ paint(); foot.textContent=footTxt(); } }
      catch(e){ if(pop.isConnected) foot.textContent='깃헙 목록을 읽지 못했습니다 — '+e.message; }
    }
    /* 다른 곳을 누르면 닫기 */
    setTimeout(()=>{
      const close=e=>{ if(!pop.isConnected){ document.removeEventListener('pointerdown',close,true); return; } if(pop.contains(e.target)||e.target.closest('#srcFolder')) return; pop.remove(); document.removeEventListener('pointerdown',close,true); };
      document.addEventListener('pointerdown',close,true);
    },0);
  }
};

/* ---------- 깃헙: excerpts/ 폴더 ---------- */
Object.assign(Backup,{
  xdir:function(){ return this.cfg.dir+'/excerpts'; },
  readJson:async function(path){
    const r=await this.api(this.repoPath()+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(this.cfg.branch),{raw:true});
    if(r.status===404) return null;
    if(!r.ok) throw new Error('깃헙 오류 '+r.status);
    const j=await r.json(); let b64=j.content||'';
    if(!b64&&j.git_url){ const bl=await this.api(this.repoPath()+'/git/blobs/'+j.sha); b64=bl.content||''; }
    const bin=atob(String(b64).replace(/\n/g,'')), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(u));
  },
  listX:async function(){ await this.prep(); const j=await this.readJson(this.xdir()+'/index.json'); return (j&&Array.isArray(j.items))?j.items:[]; },
  getX:async function(id){ await this.prep(); return this.readJson(this.xdir()+'/'+id+'.json'); },
  /* 이 기기 모음에서 아직 안 올린(또는 그 뒤 고친) 발췌를 한 커밋으로 */
  pushX:async function(){
    if(!this.ready()) return;
    if(this.busy){ XHist.ghAuto(); return; }
    const c=this.cfg; c.xsent=c.xsent||{};
    const L=await XHist.load(), dirty=L.filter(e=>e.doc&&c.xsent[e.id]!==e.t);
    if(!dirty.length) return;
    this.busy=true;
    try{
      await this.prep();
      const rp=this.repoPath(), head=await this.ensureRef(), commit=await this.api(rp+'/git/commits/'+head);
      let idx=[]; try{ const j=await this.readJson(this.xdir()+'/index.json'); if(j&&Array.isArray(j.items)) idx=j.items; }catch(e){}
      const tree=[];
      dirty.forEach(function(e){
        idx=idx.filter(x=>x.id!==e.id); idx.push({id:e.id,t:e.t,title:e.title,prev:e.prev,theme:e.theme});
        tree.push({path:Backup.xdir()+'/'+e.id+'.json',mode:'100644',type:'blob',content:JSON.stringify({mongmongup:'excerpt',v:1,id:e.id,t:e.t,title:e.title,prev:e.prev,theme:e.theme,doc:e.doc})});
      });
      idx.sort((a,b)=>(b.t||0)-(a.t||0));
      tree.push({path:this.xdir()+'/index.json',mode:'100644',type:'blob',content:JSON.stringify({mongmongup:'excerpts',v:1,t:Date.now(),items:idx},null,1)});
      const nt=await this.api(rp+'/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree}});
      const nc=await this.api(rp+'/git/commits',{method:'POST',body:{message:'먼백업 발췌 '+new Date().toLocaleString('ko-KR'),tree:nt.sha,parents:[head]}});
      for(let i=0;i<3;i++){
        try{ await this.api(rp+'/git/refs/heads/'+encodeURIComponent(c.branch),{method:'PATCH',body:{sha:nc.sha}}); break; }
        catch(e){ if(i===2) throw e; await sleep(700*(i+1)); }
      }
      dirty.forEach(e=>{ c.xsent[e.id]=e.t; }); this.saveCfg();
      XHist.gh=idx; XHist.ghAt=Date.now();
    }catch(e){ console.warn('발췌 올리기',e); }
    finally{ this.busy=false; }
  }
});

/* 페이지를 떠나거나 앱으로 돌아갈 때: 마지막 판을 남기고, 깃헙 연결돼 있으면 바로 올린다
   (보관함 · 테마 같은 것은 25초, 📁 모음은 45초를 기다리지 않고). 앱은 먼백업 창을 벗어날 때 MM.flush 로 같은 일을 시킨다.
   겹쳐 불리면(숨김 + 앱의 부름) 앞의 것을 같이 기다린다 */
let leaving=null;
function leaveSync(){
  if(leaving) return leaving;
  leaving=XHist.touchNow().then(async()=>{
    if(!Backup.ready()) return;
    await Backup.flush();
    XHist.ghAuto.cancel(); await Backup.pushX();
  }).catch(()=>{}).then(()=>{ leaving=null; });
  return leaving;
}
if(typeof document!=='undefined'&&!ENV.offscreen) document.addEventListener('visibilitychange',function(){
  if(document.visibilityState!=='hidden') return;
  leaveSync();
});

/* ============================================================
   RULES — 확장앱이 배운 사이트 규칙 (채팅 사이트마다: 메시지 상자 · 내 것 가르기 · 방제 · 캐릭터 · 유저 이름 자리)
   확장 라벨에서 처음 온 사이트를 ‘알려 주기’ 로 배우고, 여기(설정 · 관리 화면)서 읽고 고치고 내보낸다.
   키 'siterules' = {t, rules:{host: rule}} — 사이트 ↔ 확장 동기화와 깃헙 백업(site-rules.json, 사람이 읽는 꼴)에 같이 간다
   ============================================================ */
const SiteRules={
  v:{rules:{}},
  load:function(items){ if(items&&items.siterules) this.v=Object.assign({rules:{}},items.siterules); },
  list:function(){ const R=this.v.rules||{}; return Object.keys(R).sort().map(h=>({host:h,rule:R[h]})); },
  save:async function(){ this.v.t=Date.now(); await Store.set('siterules',this.v); },
  put:async function(host,rule){ this.v.rules=Object.assign({},this.v.rules||{}); if(rule) this.v.rules[host]=rule; else delete this.v.rules[host]; await this.save(); },
  /* 사람이 읽는 설명 */
  who:function(u){
    if(!u) return '—';
    if(u.attr) return '속성 '+u.attr+'="'+u.is+'" 이면 내 것';
    if(u.has) return '속성 '+u.has+' 이 있으면 내 것';
    if(u.hasNot) return '속성 '+u.hasNot+' 이 없으면 내 것';
    if(u.cls) return 'class "'+u.cls+'" 가 있으면 내 것';
    if(u.notCls) return 'class "'+u.notCls+'" 가 없으면 내 것';
    if(u.sub) return '안쪽 상자에 class "'+u.subCls+'" 가 있으면 내 것';
    if(u.pos!=null) return (u.right?'오른쪽':'왼쪽')+' 말풍선이 내 것';
    return '—';
  },
  spec:function(s,kind){
    if(!s) return '—';
    if(s.story) return '여러 캐릭터 (스토리챗 — 이름 없이)';
    if(s.fixed) return '늘 「'+s.fixed+'」';
    if(s.doc) return '문서 제목에서';
    if(s.in) return (s.in==='user'?'내':'캐릭터')+' 메시지의 이름표 자리';
    if(s.sel) return '화면의 그 자리';
    if(s.ask) return '방마다 (라벨에서 쓴 값을 그 방에 기억)';
    return '—';
  },
  file:function(){ return {mongmongup:'site-rules',v:1,t:Date.now(),설명:'먼백업 확장앱이 채팅 사이트마다 배운 규칙 — 메시지 상자(messages.sel), 내 메시지 가르기(messages.user), 방제(title) · 캐릭터(char) · 유저(user) 이름을 어디서 읽는지',rules:this.v.rules||{}}; },
  import:async function(o){
    const rules=(o&&o.rules)||o; if(!rules||typeof rules!=='object') throw new Error('규칙 파일이 아닙니다');
    let n=0; this.v.rules=Object.assign({},this.v.rules||{});
    Object.keys(rules).forEach(h=>{ const r=rules[h]; if(r&&r.messages&&r.messages.sel){ this.v.rules[h]=r; n++; } });
    if(!n) throw new Error('읽을 규칙이 없습니다');
    await this.save(); return n;
  }
};
function rulesPane(){
  const g=UI.grp('사이트 규칙',{fold:true,key:'rules',open:ENV.manage&&/rules/.test(location.hash)});
  g.id='rulesGrp';
  g.body.appendChild(el('p','grp-d','확장앱 라벨이 처음 온 채팅 사이트에서 <b>알려 주기</b>로 배운 규칙입니다 — 내 메시지 · 캐릭터 메시지를 한 번씩 누르고 찾은 응답이 맞는지 확인한 뒤, 캐릭터 이름 · 방 제목 · 내 이름 자리를 누르면, 다음부터 묻지 않고 그대로 방제 · 이름을 채우고 메시지마다 나눠 담습니다. 범위의 <b>응답 단위</b>(응답 옆 여기부터 · 여기까지)도 이 응답 나뉨을 씁니다. 깃헙 백업이 켜져 있으면 <code>site-rules.json</code> 으로도 올라갑니다.'));
  const L=SiteRules.list();
  if(!L.length) g.body.appendChild(el('div','hint','아직 배운 사이트가 없습니다.'));
  L.forEach(function(x){
    const r=x.rule||{}, sn=r.seen||{};
    const c=el('div','rule-card');
    const h=el('div','rule-h','<b>'+esc(x.host)+'</b><small>'+(r.partial?'응답 나뉨만 · ':'')+(r.made?esc(new Date(r.made).toLocaleDateString('ko-KR')):'')+'</small>');   /* 응답 단위로 고르려고 응답 나뉨만 알려 준 규칙 (이름 자리는 라벨에서 물음) */
    c.appendChild(h);
    const line=(k,v,ex)=>c.appendChild(el('div','rule-l','<span>'+k+'</span><span>'+esc(v)+(ex?' <i>예: '+esc(ex)+'</i>':'')+'</span>'));
    line('메시지',r.messages&&r.messages.sel?SiteRules.who(r.messages.user):'—');
    line('방제',SiteRules.spec(r.title,'title'),sn.title);
    line('캐릭터',SiteRules.spec(r.char,'char'),sn.char);
    line('유저',SiteRules.spec(r.user,'user'),sn.user);
    const row=el('div','row wrap'); row.style.marginTop='6px';
    row.appendChild(UI.btn('규칙 보기 · 고치기',()=>ruleEdit(x.host),'ghost sm'));
    row.appendChild(UI.btn('지우기',async()=>{ if(await Modal.confirm('규칙 지우기',x.host+' 의 규칙을 지웁니다. 다음에 그 사이트에서 다시 알려 줄 수 있어요.','지우기')){ await SiteRules.put(x.host,null); paneSettings(); } },'ghost sm'));
    c.appendChild(row);
    g.body.appendChild(c);
  });
  const ft=el('div','row wrap'); ft.style.marginTop='8px';
  if(L.length) ft.appendChild(UI.btn(ico('save')+'파일로 내보내기',()=>downloadBlob(new Blob([JSON.stringify(SiteRules.file(),null,2)],{type:'application/json'}),'site-rules.json'),'ghost sm'));
  ft.appendChild(UI.btn(ico('file')+'파일 불러오기',async()=>{
    const fs=await pickFile('.json,application/json'); if(!fs||!fs[0]) return;
    try{ const n=await SiteRules.import(JSON.parse(await fs[0].text())); toast(n+'개 사이트 규칙을 불러왔습니다'); paneSettings(); }
    catch(e){ toast('불러오지 못했습니다 — '+e.message,'warn'); }
  },'ghost sm'));
  g.body.appendChild(ft);
  return g;
}
function ruleEdit(host){
  const r=(SiteRules.v.rules||{})[host]; if(!r) return;
  const body=el('div');
  body.appendChild(el('p','hint','messages.sel = 메시지 상자, messages.user = 내 메시지 가르기, title · char · user = 이름을 읽는 자리 (sel: 화면 자리 · in: 메시지 이름표 · doc: 문서 제목 · fixed: 늘 같은 이름 · ask: 방마다 직접 · story: 여러 캐릭터).'));
  const ta=el('textarea','tx rule-json'); ta.value=JSON.stringify(r,null,2); ta.spellcheck=false;
  body.appendChild(ta);
  Modal.open({title:host,body:body,buttons:[{t:'취소'},{t:'저장',pri:true,fn:()=>{
    let v; try{ v=JSON.parse(ta.value); }catch(e){ toast('JSON 이 아닙니다 — '+e.message,'warn'); return false; }
    if(!v||!v.messages||!v.messages.sel){ toast('messages.sel 이 있어야 합니다','warn'); return false; }
    SiteRules.put(host,v).then(()=>{ toast('저장했습니다'); paneSettings(); });
  }}]});
}

/* ============================================================
   뷰어 앱 새 판 알림 — 앱 안에서 발췌를 넘겨받았을 때만
   · 앱 안: window.AILogNative(앱 다리)가 있을 때. 확장 · 일반 브라우저에서는 보지 않는다.
   · 어느 앱인지: 넘어온 글의 주소(서비스 도메인)로 가린다. 공지(app_notice.json)도 그 도메인마다
     { code: 최신 판(0 이면 끔), name, url: 받기 링크, own: 앱이 스스로 알리는 첫 판, notes:[{v, t}] }.
   · 앱 판: AILogNative.call('app_version') → "1\t<base64 판 이름>". 대답이 없으면(아주 옛 판) 0 으로 본다.
   · 이미 최신(판 ≥ code)이거나 앱이 스스로 알리는 판(판 ≥ own)이면 띄우지 않는다.
   · 「건너뛰기」 는 그 판을 다시 안 띄우고, 「나중에」 는 하루 쉰다. 페이지마다 한 번만 본다.
   · 「받기」 는 앱 웹뷰 안에서 내려받기가 막혀 있어 intent: 로 휴대폰 브라우저에 넘긴다(Drive 주소만).
   · 글을 넘기지 않고 탭만 연 때(사용자: 탭만 열어도 뜨게): 앱마다 웹뷰 저장소가 따로라, 이 저장소에서 전에 넘겨받은
     글의 서비스(기억) → 지금 글의 방 링크 → 공지의 판 범위(vr:[낮은, 높은] — 하나에만 들 때) 순으로 서비스를 정한다.
     못 정하면 띄우지 않는다(나중에 글을 넘겨받으면 그때 본다).
   ============================================================ */
const AppNote={
  done:false,
  go:function(u){ location.href=u; },
  svc:function(u){ try{ return new URL(u).hostname.toLowerCase().split('.').slice(-2).join('.'); }catch(e){ return ''; } },
  ver:function(){
    try{
      const r=String(window.AILogNative.call('app_version')||'');
      if(r.slice(0,2)!=='1\t') return 0;
      const s=decodeURIComponent(escape(atob(r.slice(2)))), n=parseInt(s,10);
      return isFinite(n)?n:0;
    }catch(e){ return 0; }
  },
  safe:function(u){
    try{ const p=new URL(u); return p.protocol==='https:'&&/^(drive\.google\.com|drive\.usercontent\.google\.com|docs\.google\.com)$/.test(p.hostname)?p.href:''; }
    catch(e){ return ''; }
  },
  pick:function(n,v){
    const code=+n.code||0;
    if(!code||v>=code) return null;                 /* 꺼 둠 · 이미 최신 */
    if(+n.own&&v>=+n.own) return null;              /* 앱이 스스로 알린다 */
    const lines=(Array.isArray(n.notes)?n.notes:[]).filter(x=>x&&x.t&&+x.v>v&&+x.v<=code).slice(0,12).map(x=>String(x.t));
    return {code:code,name:String(n.name||code),url:this.safe(n.url||''),lines:lines};
  },
  inApp:function(){ const B=window.AILogNative; return !ENV.ext&&!ENV.offscreen&&!!B&&typeof B.call==='function'; },
  load:async function(){
    try{ const r=await fetch('app_notice.json?t='+Date.now(),{cache:'no-store'}); if(r.ok) return await r.json(); }catch(e){}
    return null;
  },
  /* 글을 넘겨받았을 때 */
  check:async function(clip){
    if(!this.inApp()) return;
    const svc=this.svc((clip&&(clip.url||(clip.room&&clip.room.url)))||''); if(!svc) return;
    try{ localStorage.setItem('mm.appnote.svc',svc); }catch(e){}
    if(this.done) return;
    this.done=true;
    const j=await this.load();
    if(j&&j[svc]) this.show(svc,j[svc],this.ver());
  },
  /* 탭만 열었을 때 */
  idle:async function(){
    if(this.done||!this.inApp()) return;
    const v=this.ver();
    let svc='';
    try{ svc=localStorage.getItem('mm.appnote.svc')||''; }catch(e){}
    if(!svc) try{ svc=this.svc((S.doc&&S.doc.room&&S.doc.room.url)||''); }catch(e){}
    const j=await this.load(); if(!j||this.done) return;
    if(!svc&&v>0){
      const hit=Object.keys(j).filter(k=>j[k]&&Array.isArray(j[k].vr)&&v>=+j[k].vr[0]&&v<=+j[k].vr[1]);
      if(hit.length===1) svc=hit[0];
    }
    if(!svc||!j[svc]) return;
    this.done=true;
    this.show(svc,j[svc],v);
  },
  show:function(svc,entry,v){
    const n=this.pick(entry,v); if(!n) return;
    const key='mm.appnote.'+svc; let st={};
    try{ st=JSON.parse(localStorage.getItem(key)||'{}')||{}; }catch(e){}
    if(+st.skip>=n.code) return;
    if(+st.later===n.code&&Date.now()-(+st.t||0)<864e5) return;
    const save=o=>{ try{ localStorage.setItem(key,JSON.stringify(Object.assign(st,o))); }catch(e){} };
    const body=el('div','appnote');
    if(n.lines.length){ const ul=el('ul'); n.lines.forEach(t=>ul.appendChild(el('li',null,esc(t)))); body.appendChild(ul); }
    body.appendChild(el('p','hint','Google Drive에서 받을 수 있어요.'));
    const go=n.url;
    Modal.open({title:'새 버전 v'+n.name+' 이 나왔어요',cls:'small appnote-m',body:body,buttons:[
      {t:'건너뛰기',fn:()=>save({skip:n.code})},
      {t:'나중에',fn:()=>save({later:n.code,t:Date.now()})},
      {t:'받기',pri:true,fn:()=>{ if(go) AppNote.go('intent://'+go.replace(/^https:\/\//,'')+'#Intent;scheme=https;action=android.intent.action.VIEW;end'); }}
    ]});
  }
};

/* ============================================================
   MAIN — 부팅 · 상단 바 · 저장 · 붙여넣기 · 확장앱 모드 · 헤드리스 API
   ============================================================ */
const DOC_KEY=ENV.popup?'local:popupdoc':'local:doc';
const SAMPLE=['# 첫눈',
'*창밖으로 첫눈이 내리고 있었다. 서윤은 식어 가는 찻잔을 두 손으로 감싼 채 한참 말이 없었다.*',
'서윤: "올해도 결국 같이 보네, 첫눈."',
'도하: "약속했잖아. 매년 보자고."',
'*도하가 웃으며 목도리를 고쳐 매 주었다. 손끝이 잠깐 서윤의 뺨에 닿았다가 떨어졌다.*',
'서윤: ‘…이러니까 자꾸 기대하게 되잖아.’',
'서윤: "**다음 해에도**, 그다음 해에도?"',
'도하: "그럼. ~~싫다고 해도~~ 올 거야."'].join('\n');
function sampleDoc(short){
  const d=newDoc(short?SAMPLE.split('\n').slice(1,5).join('\n'):SAMPLE);
  d.parse=Object.assign({},SETTINGS0.parse,{mode:'auto'});
  return d;
}
function loadSample(){ loadText(SAMPLE,'첫눈'); }
function loadText(t,title){
  const fresh=!S.doc.raw.trim();
  if(!fresh&&typeof srcSnap==='function') srcSnap();   /* 붙여넣은 글의 ↶ 되돌리기로 살릴 수 있게 */
  /* 글을 통째로 바꾸면 새 발췌(새 id) — 앞 발췌는 📁 모음에 그대로 남는다 */
  if(!fresh&&typeof XHist!=='undefined') XHist.touchNow();
  change(d=>{ if(!fresh) d.id='d'+uid(6); d.raw=t;
    /* 다른 글로 통째로 바꿨으면 앞 글 제목도 두지 않는다 (제목이 앞 글 것으로 남던 것) */
    if(!fresh){ d.title=title||''; delete d.ttl; delete d.clipT; } else if(title&&!d.title) d.title=title; d.marks=[]; d.breaks=[]; d.bov={}; d.boxBreaks=[]; });
  S.page=0;
  if(fresh) onFreshText();
  refreshPanes(['content']); const ti=$('#docTitle'); if(ti) ti.value=S.doc.title||'';
}
async function pasteFromClipboard(){
  let text='',html='';
  try{
    if(navigator.clipboard&&navigator.clipboard.read){
      const items=await navigator.clipboard.read();
      for(const it of items){
        if(it.types.indexOf('text/plain')>=0) text=await (await it.getType('text/plain')).text();
        if(it.types.indexOf('text/html')>=0) html=await (await it.getType('text/html')).text();
      }
    }else text=await navigator.clipboard.readText();
  }catch(e){
    try{ text=await navigator.clipboard.readText(); }catch(e2){ toast('붙여넣기 권한이 없습니다 — 글 칸에 직접 붙여넣어 주세요','warn'); const ta=$('#srcText'); if(ta){ setTab('content'); ta.focus(); } return; }
  }
  /* 화면에서 복사한 글은 지문(기울임)이 HTML 에만 남는 경우가 있다 */
  if(html&&/<(em|i)\b/i.test(html)&&!/\*[^*\n]+\*/.test(text)) text=htmlToMarked(html);
  if(!text.trim()){ toast('클립보드가 비어 있습니다','warn'); return; }
  loadText(text);
  toast('붙여넣었습니다');
}
/* 새 글이 들어오면 기본 테마로 — 단, 이 글에서 테마를 직접 골랐거나(themeSet) 지금 테마를 손대는 중이면 그대로 둔다
   (글을 지우고 새로 붙여넣거나 ‘새로 시작’ 한 뒤에도, 쓰던 테마가 기본 테마로 바뀌지 않게) */
async function onFreshText(){
  if(S.doc.themeSet||themeTouched(S.doc,S.doc.theme)) return;
  if(Themes.exists(Settings.defaultTheme)&&S.doc.theme!==Settings.defaultTheme){ S.doc.theme=Settings.defaultTheme; saveDoc(); refreshPanes(['theme','style']); favBar(); }
}

/* ---------- 저장 ---------- */
async function doExport(o){
  o=o||{};
  if(!S.doc.raw.trim()){ toast('먼저 글을 넣어 주세요','warn'); return; }
  const th=TH();
  const empty=Themes.slots(th).filter(s=>!themePhoto(S.doc,th.id)&&!th.sampleImg).length+(S.doc.panels||[]).filter(p=>!p.asset).length;
  if(empty){
    const v=await Modal.choice('사진을 아직 안 골랐습니다','지금은 대신 무늬가 깔려 있습니다.',[{t:'사진 고르기',v:'pick'},{t:'무늬 그대로 저장',v:'go'}]);
    if(!v) return;
    if(v==='pick'){ const slot=Themes.slots(th)[0]; if(slot) choosePhoto('slot:'+slot); return; }
  }
  await SaveDir.ready('img');   /* 고른 폴더 권한은 누른 순간에 받아 둔다 */
  busy(true,'이미지를 만드는 중…');
  try{
    const files=await exportDoc(S.doc,th,{scale:Settings.scale,only:o.only,progress:(i,n)=>busy(true,'이미지를 만드는 중… ('+(i+1)+'/'+n+')')});
    const w=await SaveDir.save(files,'img');
    if(w.k==='dl'&&(files.length>1||IS_TOUCH)) showOutputs(files);
    else toast('저장했습니다'+(files.length>1?' ('+files.length+'장)':' · '+files[0].w+'×'+files[0].h)+' · '+w.label);
    if(files.some(f=>f.scale<(Settings.scale||2)-.01)) toast('장이 너무 커서 배율을 '+files[0].scale+'× 로 낮췄습니다','warn');
  }catch(e){
    console.error(e);
    toast('이미지를 만들지 못했습니다 — 브라우저를 최신으로 올려 주세요','warn');
  }finally{ busy(false); }
}
function exportMenu(){
  const m=$('#expMenu');
  if(!m.hidden){ m.hidden=true; return; }
  m.innerHTML='';
  m.appendChild(el('div','mh','배율'));
  [1,2,3].forEach(function(k){ const b=el('button',Settings.scale===k?'on':'',k+'× '+(k===1?'(가볍게)':k===2?'(보통)':'(선명하게)')); on(b,'click',()=>{ Set_.set('scale',k); m.hidden=true; }); m.appendChild(b); });
  m.appendChild(el('hr'));
  const all=el('button',null,S.pages>1?'모든 장 저장 ('+S.pages+'장)':'저장'); on(all,'click',()=>{ m.hidden=true; doExport(); }); m.appendChild(all);
  if(S.pages>1){ const one=el('button',null,'지금 보는 장만 ('+(S.page+1)+'장)'); on(one,'click',()=>{ m.hidden=true; doExport({only:S.page}); }); m.appendChild(one); }
  m.hidden=false;
  setTimeout(()=>{ const off=e=>{ if(!m.contains(e.target)&&e.target.id!=='btnExportOpt'){ m.hidden=true; document.removeEventListener('pointerdown',off,true); } }; document.addEventListener('pointerdown',off,true); },0);
}
/* 사용법 (1.13.17): 맨 위 확장앱 받기 + 무리마다 탭(기본 · 내용 · 미리보기 · 텍스트 발췌 · 확장앱) — 마지막에 본 탭을 기억 */
const HELP_TABS=[
['basic','기본',
 '<h4>시작</h4><ul>'+
 '<li>왼쪽 <b>내용</b>에 AI 채팅에서 긁은 글을 붙여넣으면 <b>기본 테마</b>로 바로 그려집니다. <b>저장</b>으로 이미지가 됩니다(사진이 든 장은 JPG, 아니면 PNG).</li>'+
 '<li>위쪽 <b>발췌 이미지 | 텍스트 발췌</b>로 두 도구를 오갑니다. 글 · 테마 · 캐릭터 · 설정은 이 기기에 남고, 설정 → 백업으로 깃헙에도 둘 수 있습니다.</li></ul>'+
 '<h4>화자 읽기</h4><ul>'+
 '<li><code>이름: 대사</code> · <code>이름 | 대사</code> · <code>**이름 |** 대사</code> · <code>[이름] 대사</code> · <code>"대사"</code> 와 지문 · <code>*지문*</code> 을 읽습니다. 따옴표가 없어도 막대(|)는 한 줄이면 화자로 봅니다.</li>'+
 '<li>등록한 캐릭터(프로필) 이름 뒤에 기호가 오면(<code>니힐 ⸾ 대사</code>) 무슨 기호든 대사로, 글에서 배운 기호는 다음 글에서도 기억합니다.</li>'+
 '<li><b>즐겨찾기 프로필</b>: 설정 → 캐릭터 카드의 ✎ 옆 ★(또는 프로필 창의 즐겨찾기)를 노랗게 켜 두면, 화자를 고를 때 검색 칸 아래 작은 알약으로 먼저 떠서 바로 고릅니다.</li>'+
 '<li>HTML 은 그대로, <code>&lt; 보낸사람 / 시간 / 받는사람 &gt;</code> + <code>[ 문자 ]</code> 는 채팅, <code>&lt; 날짜 / 제목 &gt;</code> 은 메모로 읽습니다.</li></ul>'+
 '<h4>테마 · 꾸미기</h4><ul>'+
 '<li>★ 로 즐겨찾기, <b>기본</b>으로 처음 쓸 테마를 정합니다. 즐겨찾기는 미리보기 위에 늘어섭니다.</li>'+
 '<li><b>꾸미기</b>에서 바꾼 값은 그 테마 안에서만, 테마마다 기억됩니다. <b>테마 편집</b>을 켜면 글상자 위치 · 여백 · 배경 · 오버레이 · 정렬 · 가이드가 열립니다.</li>'+
 '<li>강조 기호 <code>**굵게**</code> <code>*기울임*</code> <code>~~취소선~~</code> <code>__밑줄__</code> <code>~~~물결~~~</code> <code>==형광==</code> <code># 제목</code> — 모양 입히기 · 기호만 지우기 · 그대로 중 고릅니다.</li></ul>'],
['content','내용',
 '<h4>붙여넣은 글</h4><ul>'+
 '<li><b>줄글로 간주</b>(칸 아래 맨 왼쪽): 켜면 대사 · 지문 · 화자를 나누지 않고 붙여넣은 그대로(줄바꿈 포함, 별표만 걷고) 들어갑니다.</li>'+
 '<li><b>읽는 방법 → 예시로 배우기</b>: 대사 한 덩어리를 이름부터 붙여넣고 화자를 적으면 같은 꼴을 자동으로 잡습니다. 글에서 배워 기억한 이름 구분 기호는 그 아래 칩의 ✕ 로 잊습니다.</li></ul>'+
 '<h4>문단 목록</h4><ul>'+
 '<li>문단 앞 <b>대사 / 지문 / 속마음</b>을 누르면 종류가, 이름을 누르면 화자가 바뀝니다. ● 로 빼고, ✂ 로 그 뒤에서 이미지를 나눕니다.</li>'+
 '<li><b>💬 화자 설정</b>: 화자 일괄 바꾸기 · 골라서 화자 지정(Shift 로 사이를 한꺼번에).</li>'+
 '<li><b>≡ 지문 · 대사 설정</b> — 접힌 두 줄: <b>지문 · 대사 바꾸기</b>(종류마다 <b>일괄 바꾸기</b> · 문단을 <b>골라서 바꾸기</b>) · <b>지문 · 대사 합치기</b>(붙은 문단 <b>일괄 합치기</b> ↵ 줄바꿈 / ␣ 띄어쓰기 · <b>골라 합치기</b> — 바로 이어진 같은 종류끼리만, 대사는 같은 화자끼리 · <b>합친 문단 분리</b>). 원본 글은 그대로입니다.</li>'+
 '<li><b>번역 연결</b>: 한국어가 아닌 대사에 아래 문단을 번역으로 잇거나 직접 씁니다. 같은 꼴(괄호 · 줄머리 기호)로 쓴 짝이 더 있으면 <b>모두 연결</b>.</li>'+
 '<li><b>괄호 글 빼기</b>: [ ] · ( ) 같은 괄호 안 글을 모양마다 켜고 끕니다(별표 지문 · 대사 따옴표 · 줄 앞 [이름]은 그대로).</li></ul>'],
['preview','미리보기',
 '<ul>'+
 '<li><b>가장자리 ＋</b>: 그 쪽에 사진 창을 더합니다. 사진을 <b>꾹(PC는 두 번)</b> 누르면 폭과 자르는 위치를 고칩니다.</li>'+
 '<li><b>비율</b> 알약: 장 크기 손잡이와 1:1 · 4:5 · 9:16 같은 비율 단추.</li>'+
 '<li><b>단 나누기</b>(2단 펼침 같은 여러 단 테마): 문단 사이 단추로 그 문단부터 다음 단으로 — 고르게 / 직접.</li>'+
 '<li><b>흑백 판화</b>: 글을 <b>꾹(PC는 두 번)</b> 눌러 글 자리를 옮깁니다. 반대 명도로 옮기면 글자도 반전되고, ‘자동 자리’로 되돌립니다.</li>'+
 '<li><b>이미지 나누기</b>: 문단 사이 ✂ 로 다음 장을 만들고, 다시 누르면 합칩니다. 나뉜 장은 ‹ › 나 밀어서 넘겨 봅니다.</li>'+
 '<li><b>삭제 · 가리기 · 형광펜</b>: 도구를 고르고 글을 끌어 고르면 바로 칠합니다. 칠한 곳을 누르면 지워집니다.</li>'+
 '<li><b>스티커</b>: 손잡이 상자로 옮기고 · 크기 · 각도를 바꿉니다. 화자 칩을 누르면 그 자리에서 프로필 사진을 바꿉니다.</li></ul>'],
['text','텍스트 발췌',
 '<ul>'+
 '<li><b>입력</b>: 채팅방 통째를 서식째 붙여넣거나 MHT · HTML · Markdown · TXT 파일을 엽니다. 범위 자르기 · 파일 이름 · 글자 수.</li>'+
 '<li><b>정리</b>: <b>지우기</b>(꾸밈 · 빈 줄 · 태그 · 표) · <b>삭제 키워드</b>(그 단어가 든 문단 — 화자 이름 · 이름표는 빼고 봄) · <b>보호 키워드</b>(어떤 정리에도 남김) · 중복 · OOC 찾기 · 따옴표 · 들여쓰기 · 프리셋.</li>'+
 '<li><b>이름</b>: 대사마다 화자 이름 · 색. 이름 자리(위에 따로 / 대사 앞에), 이름 앞 기호, 대사 앞에일 때 <b>이름 뒤 기호</b>(<code>이름: 대사</code> · <code>이름 | 대사</code> …).</li>'+
 '<li><b>검토</b>: 중복 답변 · OOC · 삭제 키워드가 든 문단을 남길지 지울지 고릅니다. 결과에서 문단을 누르면 화자를 바꿉니다.</li>'+
 '<li><b>EPUB</b>: 책 정보 · 표지 · 장 나누기 · 모양을 정해 EPUB 으로. TXT · HTML · Markdown 은 결과 위 단추로.</li></ul>'],
['ext','확장앱',
 '<ul>'+
 '<li>AI 채팅 사이트에서 글을 끌어 고르면 그 자리에 <b>동그란 단추</b>가 뜨고, 누르면 라벨이 펼쳐집니다 — <b>이미지 | 텍스트</b> 탭, 테마 ▼ · 프로필, <b>바로 내보내기 · 편집 · 사이트로</b>.</li>'+
 '<li><b>범위</b>: <b>전체</b>(방 처음부터) · <b>응답 단위</b>(응답마다 <b>여기부터</b> · 그 아래 <b>여기까지</b> — 어느 쪽을 먼저 골라도 됨) · <b>직접 설정</b>(시작 · 끝 글을 드래그). 고른 범위는 <b>선택 취소</b> 전까지 라벨에 남습니다.</li>'+
 '<li><b>스크린샷</b>: 라벨 아래 단추 → 막대에서 시작점 · 종료점, 삭제 · 가리기 · 형광펜, ⚙ 설정(배경 사진 · 위아래 · 좌우 여백 · 형광펜 색 · 자동 가림 키워드). 사이트 모습 · 글꼴 그대로 PNG 로 저장합니다.</li>'+
 '<li><b>선택 범위 삭제</b>(wrtn 채팅 · 로판): 고른 응답을 아래(최신)부터 하나씩 지웁니다 — 멈추기 가능.</li>'+
 '<li>라벨 ✕ 왼쪽 <b>⚙ 뷰어 설정</b>: 이 사이트의 채팅 글에만 글꼴 · 글자 크기 · 굵기.</li>'+
 '<li>내 응답은 그 방의 유저 이름(대화 프로필)으로 넘어갑니다. 새 버전이 나오면 라벨에 <b>새 버전</b> 알림이 뜹니다.</li></ul>']
];
function showHelp(){
  const b=el('div','help-b');
  /* 맨 위: 크롬 확장앱 받기 (설정 → 확장앱과 같은 zip) */
  const ex=el('div','help-ext');
  ex.appendChild(el('h4',null,'크롬 확장앱 <small>v'+esc(String(VERSION).split('-')[0])+'</small>'));
  ex.appendChild(el('p',null,'AI 채팅 사이트에서 글을 끌어 고르면 라벨이 떠서 <b>바로 내보내기 · 편집 · 텍스트 발췌 · 스크린샷</b>을 그 자리에서 합니다.'));
  const dl=el('a','btn primary sm',ico('save')+'확장앱 받기 (zip)');
  dl.href=(/github\.io|localhost|127\.0\.0\.1/.test(location.host)?BASE:SITE_URL)+EXT_ZIP; dl.setAttribute('download','mongmongup-extension.zip');
  const up=el('a','btn sm',ico('save')+'업데이트 커맨드 받기');
  up.href=(/github\.io|localhost|127\.0\.0\.1/.test(location.host)?BASE:SITE_URL)+UPD_ZIP; up.setAttribute('download','mongmongup-updater.zip');
  const r=el('div','row wrap'); r.appendChild(dl); r.appendChild(up); ex.appendChild(r);
  ex.appendChild(el('ol',null,'<li>받은 zip 을 풉니다 (폴더는 지우지 말고 두세요).</li><li>크롬 주소창에 <code>chrome://extensions</code> → 오른쪽 위 <b>개발자 모드</b> 켜기.</li><li><b>압축해제된 확장 프로그램을 로드합니다</b> → 푼 <b>mongmongup-extension</b> 폴더를 고릅니다.</li><li>새 버전: <b>업데이트 커맨드</b>를 풀어 맥은 <code>mongmongup-update.command</code>(처음엔 우클릭 → 열기), 윈도는 <code>mongmongup-update.bat</code> 을 더블클릭 — 처음 한 번 확장앱 폴더를 알려 주면 다음부터는 받기 · 바꾸기까지 알아서 하고, 확장앱은 1분 안에 스스로 다시 불러옵니다. 설정 · 테마 · 사이트 규칙은 그대로.</li><li>편집 창은 사이트를 작은 창으로 띄우므로, 사이트만 바뀐 판은 확장앱을 새로 받지 않아도 바로 쓰여요.</li>'));
  b.appendChild(ex);
  /* 무리 탭 */
  const ui=S.ui=S.ui||{};
  let cur=HELP_TABS.some(t=>t[0]===ui.helpTab)?ui.helpTab:(typeof Mode!=='undefined'&&Mode.cur==='tx'?'text':'basic');
  const tabs=el('div','help-tabs'), pane=el('div','help-pane');
  const paint=function(){ const t=HELP_TABS.find(x=>x[0]===cur)||HELP_TABS[0]; pane.innerHTML=t[2]; };
  tabs.appendChild(UI.seg(HELP_TABS.map(t=>[t[0],t[1]]),cur,v=>{ cur=v; ui.helpTab=v; paint(); pane.scrollTop=0; }));
  b.appendChild(tabs); b.appendChild(pane);
  paint();
  Modal.open({title:'먼백업 사용법',body:b,buttons:[{t:'글꼴 저작권',fn:()=>{ showLicenses(); return false; }},{t:'닫기',pri:true}]});
}

/* ---------- 부팅 ---------- */
/* 받은 글이 지금 글과 같은가 (앱이 같은 발췌로 페이지를 다시 띄운 경우) */
function sameClip(doc,c){ return !!(doc&&doc.raw&&c&&String(c.text||'').trim()&&String(doc.raw).trim()===String(c.text).trim()); }
/* 넘겨받은 새 글도 직전 글의 사진 꾸밈을 그대로 — 테마 사진 · 사진 손질(위치 · 배율 · 효과) · 가장자리 사진 창은
   글(문서)마다 저장돼, 앱 · 확장이 새 발췌를 넘기면(편집기로 · 바로 내보내기) 사진이 비고 무늬로 돌아갔다 */
const LOOK_KEYS=['mainPhoto','photoT','photoAdj','panels'];   /* 판화 글 자리(rgnT)는 글 길이에 따라 달라 새 글로 넘기지 않는다 */
/* 1.11.8 — 앱이 넣은 방 배경 사진(로판 뷰어앱 「배경 에셋 함께 내보내기」: id rfbg… · 예전 pcv… , 앱이 들인 사진 cv…)은 그 방 그 발췌의 것이라
   다음 글로 넘기지 않는다(배경을 끄고 다른 방 글을 넘겨도 앞 방 배경이 남던 것). 사람이 넣은 사진 창은 그대로 넘긴다 */
const appBgPart=x=>!!(x&&typeof x.id==='string'&&/^(rfbg|pcv)/.test(x.id)&&String(x.asset||'').indexOf('cv')===0);
function carryLook(d,prev){
  if(!prev||typeof prev!=='object') return d;
  let p=null;
  try{ p=migrateDoc(merge(newDoc(),clone(prev))); }catch(e){ p=null; }
  if(!p) return d;
  LOOK_KEYS.forEach(k=>{ if(p[k]!=null) d[k]=clone(p[k]); });
  if(Array.isArray(d.panels)) d.panels=d.panels.filter(x=>!appBgPart(x));
  return d;
}
/* 넘어온 제목은 적힌 그대로 — 파일 이름에 못 쓰는 글자(? : \" …)는 저장할 때만 뺀다 */
function clipTitle(c){ return String((c&&c.title)||'').replace(/\s+/g,' ').trim().slice(0,200); }
/* 같은 글을 다시 넘겼으면: 편집은 그대로 두고, 여기서 직접 고치지 않은 제목만 새로 온 것으로 */
function sameClipTitle(d,c){ const t=clipTitle(c); if(!d||!t||t===d.title) return false; if(d.title&&d.title!==d.clipT) return false; d.title=d.clipT=t; return true; }
function docFromClip(c,prev,keep){
  const d=carryLook(newDoc(c.text||''),prev);
  d.title=d.clipT=clipTitle(c);
  /* 넘겨준 방(앱 · 확장): 프사 방 연결(avFor)이 이 글에서 쓸 프사를 고른다 */
  if(c.room&&typeof c.room==='object'){ const t=v=>String(v||'').slice(0,300); const rm={url:t(c.room.url),chat:t(c.room.chat),room:t(c.room.room)}; if(rm.url||rm.chat||rm.room) d.room=rm; }
  /* 테마를 정해 보낸 발췌는 그 테마 그대로 — 새 글이라도 기본 테마로 바꾸지 않는다 */
  if(c.theme&&Themes.exists(c.theme)){ d.theme=c.theme; d.themeSet=true; }
  clipPics(d,c,keep);
  return d;
}
/* 확장에서 긁은 글의 본문 사진: 사진 바로 앞 글이 든 문단 뒤에 글 사이 사진으로.
   keep — 편집할 글이면 사진을 저장소에도 (바로 내보내기 · 미리 재기는 이번 한 번만 쓰고 버린다) */
function clipPics(d,c,keep){
  const L=(c&&Array.isArray(c.imgs)?c.imgs:[]).filter(x=>x&&typeof x.data==='string'&&/^data:image\//.test(x.data));
  if(!L.length) return;
  let blocks=[]; try{ blocks=parseFor(d).blocks||[]; }catch(e){ blocks=[]; }
  const norm=s=>String(s||'').replace(/[\s*_~"“”'‘’「」『』]/g,'');
  let acc=''; const ends=[];
  blocks.forEach(b=>{ acc+=norm((b.lead||'')+(b.text||b.title||'')); ends.push(acc.length); });
  d.inl=Array.isArray(d.inl)?d.inl:[];
  let from=0;
  L.forEach(function(x){
    const id='c'+hash(x.data.slice(0,4096)+x.data.length);
    if(!Assets.map[id]) Assets.map[id]={data:x.data,w:+x.w||0,h:+x.h||0,t:Date.now()};
    if(keep) Promise.resolve().then(()=>Store.set('asset:'+id,Assets.map[id])).catch(()=>{});
    let at='@top', pos='before';
    const p=norm(x.prev).slice(-30);
    if(p&&blocks.length){
      let k=acc.indexOf(p,from); if(k<0) k=acc.lastIndexOf(p);
      let e=k>=0?k+p.length:-1;
      if(e<0){ const q=p.slice(-10), j=acc.indexOf(q,from); if(j>=0) e=j+q.length; }
      if(e>=0){ let bi=ends.findIndex(v=>v>=e); if(bi<0) bi=blocks.length-1; at=blocks[bi].key; pos='after'; from=e; }
      else at='@end';
    }
    d.inl.push({id:'i'+uid(5),asset:id,at:at,pos:pos,w:100});
  });
}
/* 확장 스크린샷이 넘긴 사이트 글꼴 — @font-face 중 data: 글꼴(woff2 · woff · ttf · otf)만 골라 다시 쓴다(그 밖의 CSS 는 버림) */
function shotFontCss(css){
  const faces=[]; let out='';
  String(css||'').replace(/@font-face\s*\{([^}]*)\}/gi,function(_,b){
    const fam=/font-family\s*:\s*"([^"<>{};\\]{1,80})"/i.exec(b);
    const src=/src\s*:\s*url\((data:(?:font\/(?:woff2|woff|ttf|otf|sfnt)|application\/(?:font-woff2?|x-font-(?:ttf|otf|woff)|octet-stream|font-sfnt|vnd\.ms-opentype));base64,[A-Za-z0-9+/=]+)\)/i.exec(b);
    if(!fam||!src) return '';
    const w=/font-weight\s*:\s*(\d{1,4}(?:\s+\d{1,4})?)/i.exec(b), st=/font-style\s*:\s*(normal|italic)/i.exec(b), ur=/unicode-range\s*:\s*([Uu+0-9A-Fa-f?,\s-]{1,6000})/.exec(b);
    out+='@font-face{font-family:"'+fam[1]+'";src:url('+src[1]+');font-weight:'+(w?w[1]:'400')+';font-style:'+(st?st[1]:'normal')+';'+(ur?'unicode-range:'+ur[1].trim()+';':'')+'font-display:block}';
    const f={fam:fam[1],w:w?w[1].split(/\s+/)[0]:'400',st:st?st[1]:'normal'};
    if(!faces.some(x=>x.fam===f.fam&&x.w===f.w&&x.st===f.st)) faces.push(f);
    return '';
  });
  return {css:out,faces:faces};
}
/* 바로 내보내기(확장 오프스크린처럼 편집 중인 글이 없을 때도): 저장해 둔 직전 글 */
async function lastDoc(){
  if(S.doc) return S.doc;
  try{ return (await Promise.race([Store.get(DOC_KEY),new Promise(r=>setTimeout(()=>r(null),1500))]))||null; }catch(e){ return null; }   /* 저장소가 대답이 없어도 그리기는 그대로 */
}
async function loadLibrary(){
  const items=await Store.all()||{};
  Set_.load(items); Themes.load(items); Chars.load(items); Assets.load(items); Fonts.loadUser(items); Lib.load(items); SiteRules.load(items); Skins.load(items);
  return items;
}
function injectRenderCss(){
  if($('#mm-render')) return;
  const s=el('style'); s.id='mm-render'; s.textContent=RENDER_CSS; document.head.appendChild(s);
}
/* 폰: 아래 칸(내용 · 테마 · 꾸미기 · 설정)에서 글을 쓰는 동안 키보드가 떠 있으면
   미리보기 · 즐겨찾기 줄을 위에 붙여 두지 않는다 — 윗줄만 남기고 전체가 키보드 위로 올라가고, 스크롤로 미리보기도 본다.
   키보드는 보이는 칸(visualViewport)이 가장 컸을 때보다 줄었는지로 안다 (웹뷰가 창째 줄어드는 앱도 같게) */
function kbWatch(){
  const FIELD='input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=color]),textarea,[contenteditable="true"]';
  const vv=window.visualViewport;
  const inRail=n=>!!(n&&n.matches&&n.matches(FIELD)&&n.closest('.rail'));
  let base=vv?vv.height:innerHeight, t=0;
  const kbUp=()=>!vv||vv.height<base-120;
  const sync=function(){
    const field=inRail(document.activeElement);
    if(vv&&!field) base=vv.height;   /* 글을 안 쓸 때의 높이가 기준 (화면을 돌리면 다시 잰다) */
    const on=innerWidth<=860&&field&&kbUp();
    if(document.body.classList.contains('kb-open')!==on){
      document.body.classList.toggle('kb-open',on);
      if(typeof Preview!=='undefined'&&Preview.page) requestAnimationFrame(()=>Preview.zbPlace());
    }
    if(on){
      const a=document.activeElement, r=a.getBoundingClientRect();
      const H=vv?vv.offsetTop+vv.height:innerHeight, top=($('.topbar')||{offsetHeight:48}).offsetHeight;
      if(r.bottom>H-10||r.top<top+6) a.scrollIntoView({block:'center'});
    }
  };
  const soon=d=>{ clearTimeout(t); t=setTimeout(sync,d); };
  on(document,'focusin',()=>soon(60));
  on(document,'focusout',()=>soon(150));
  if(vv) on(vv,'resize',()=>soon(60));
  imeGuard(FIELD);
}
/* 글자판이 끊긴 입력 칸: 앱이 이 화면을 살려 둔 채 다른 화면과 바꿔 보여 주거나(탭처럼) 다른 창 · 앱에 다녀오면,
   전에 눌러 둔 입력 칸이 ‘눌린 채’ 남아 휴대폰 글자판의 연결만 낡는다 — 한글 조합 글자는 어디에도 안 들어가고
   글쇠로 가는 띄어쓰기 · 지우기만 들어가는 증상(다시 켜면 됨). 화면을 떠날 때 입력 칸에서 손을 떼 두면,
   돌아와 칸을 누를 때 새로 눌린 것이 되어 글자판이 다시 이어진다 (떼는 순간 쓰던 값은 평소처럼 저장된다) */
function imeGuard(FIELD){
  const drop=function(){ const a=document.activeElement; if(a&&a!==document.body&&a.matches&&a.matches(FIELD)){ try{ a.blur(); }catch(e){} } };
  on(document,'visibilitychange',()=>{ if(document.visibilityState==='hidden') drop(); });
  on(window,'pagehide',drop);
  /* 터치 기기: 창 자체가 초점을 잃을 때도 (앱이 다른 화면을 앞으로 · 알림 창 등) — PC 는 창을 오가도 그대로 둔다 */
  on(window,'blur',()=>{ if(IS_TOUCH) drop(); });
}
async function boot(){
  Store.init();
  injectRenderCss();
  if(ENV.offscreen){ await loadLibrary(); await Fonts.init(); return; }
  try{ if(localStorage.getItem('mm.dark')==='1'||(localStorage.getItem('mm.dark')==null&&matchMedia('(prefers-color-scheme: dark)').matches)) setDark(true); }catch(e){}
  try{ UIScale.apply(); }catch(e){}
  if(IS_TOUCH) document.body.classList.add('touch');
  if(ENV.popup) document.body.classList.add('popup');
  await Bridge.init();
  if(Bridge.on) await Bridge.pullAll();
  const items=await loadLibrary();
  await Fonts.init();
  await Backup.loadCfg();
  let doc=items[DOC_KEY], freshClip=false, startClip=null;
  if(ENV.clip){
    const c=startClip=ENV.ext?await Store.get('clip:'+ENV.clip):await Bridge.clip(ENV.clip);
    if(c&&(ENV.tx||c.mode==='text')){ ENV.tx=true; TX.pendingClip=c; }   /* 텍스트 발췌로 온 것 */
    else if(c&&!sameClip(doc,c)){ doc=docFromClip(c,doc,true); freshClip=true; }
    else if(c) sameClipTitle(doc,c);
    /* 주소에서 clip 을 지워, 새로고침해도 같은 글로 다시 덮어쓰지 않게 */
    if(c&&!ENV.ext){ try{ const u=new URL(location.href); u.searchParams.delete('clip'); u.hash=u.hash.replace(/clip=[\w-]+&?/,'').replace(/^#$/,''); history.replaceState(null,'',u.pathname+u.search+u.hash); }catch(e){ history.replaceState(null,'',location.pathname+location.search); } }
  }
  const migrated=settingsMigrate();
  if(migrated) Set_.save();
  S.doc=migrateDoc(doc&&doc.v?merge(newDoc(),doc):newDoc());
  if(migrated&&S.doc.theme==='novel'&&!themeTouched(S.doc,'novel')) S.doc.theme='plain';
  if(!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
  if(favListSync()) Set_.save();
  Hist.reset();
  wire();
  let tab='content'; try{ tab=localStorage.getItem('mm.tab')||'content'; }catch(e){}
  if(ENV.manage) tab='settings';
  setTab(tab);
  refreshAll();
  saveDoc();
  if(freshClip&&S.doc.raw) setTimeout(onFreshText,300);
  /* 뷰어 앱에서 넘겨받았으면: 그 앱이 옛 판일 때 새 판 알림(14f_appnote) */
  if(startClip) setTimeout(()=>{ AppNote.check(startClip); },1200);
  else setTimeout(()=>{ AppNote.idle(); },1500);   /* 탭만 열었을 때도(넘겨받는 글이 곧 오면 그쪽이 먼저 본다) */
  /* 확장 라벨의 프로필 칩에서 왔으면: 그 캐릭터 프로필 창을 바로 연다 */
  try{ const pn=new URLSearchParams(location.search).get('prof')||decodeURIComponent((/[#&]prof=([^&]*)/.exec(location.hash)||[])[1]||''); if(pn) setTimeout(()=>{ if(typeof openProfile==='function') openProfile(pn); },500); }catch(e){}
  /* 다른 쪽(확장 ↔ 사이트)에서 바뀐 것 */
  Store.onChange(function(items){
    const lib={}; Object.keys(items).forEach(k=>{ if(!/^local:|^clip:/.test(k)) lib[k]=items[k]; });
    if(!Object.keys(lib).length) return;
    reloadLibrary(lib);
    if(lib.siterules&&!ENV.offscreen) Backup.auto();   /* 확장앱이 새로 배운 사이트 규칙도 깃헙에 */
  });
  Store.after=()=>Backup.auto();
  setTimeout(()=>Backup.visit(),1200);   /* 확장앱 편집 창도 사이트처럼 들어올 때 깃헙 확인 */
  if(ENV.manage){
    if(/save/.test(location.hash)){ const g=$$('.sv-row')[0]; if(g) g.scrollIntoView({block:'center'}); }
    else if(/rules/.test(location.hash)){ const g=$('#rulesGrp'); if(g){ g.classList.add('open'); g.scrollIntoView(); } }
    else if(/update/.test(location.hash)){ const g=$$('.grp.fold').find(x=>/확장앱/.test(x.textContent)); if(g){ g.classList.add('open'); setTimeout(()=>{ const v=$('#extVer'); (v||g).scrollIntoView({block:'center'}); },400); } }
    else{ const g=$$('.grp.fold').find(x=>/확장앱/.test(x.textContent)); if(g){ g.classList.add('open'); g.scrollIntoView(); } }
  }
}
function wire(){
  $$('#tabs button').forEach(b=>on(b,'click',()=>setTab(b.getAttribute('data-tab'))));
  on($('#btnRailL'),'click',()=>{ document.body.classList.toggle('rail-l-off'); requestAnimationFrame(()=>{ if(Preview.page){ Preview.fit(); Preview.overlays(); } }); });
  on($('#btnUndo'),'click',()=>Hist.undo()); on($('#btnRedo'),'click',()=>Hist.redo());
  /* 폰: 배율 줄 왼쪽 같은 줄의 되돌리기 · 다시 실행 (상단 줄에는 자리가 없다) */
  on($('#btnUndoM'),'click',()=>Hist.undo()); on($('#btnRedoM'),'click',()=>Hist.redo());
  on($('#btnDark'),'click',()=>setDark(!document.documentElement.classList.contains('dark')));
  on($('#btnHelp'),'click',showHelp);
  on($('#btnEditTheme'),'click',()=>toggleEditTheme());
  on($('#btnExport'),'click',()=>doExport());
  on($('#btnExportOpt'),'click',exportMenu);
  const ti=$('#docTitle'); ti.value=S.doc.title||'';
  on(ti,'input',debounce(()=>change(d=>{ d.title=ti.value; }),300));
  on(document,'keydown',function(e){
    const typing=/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');
    const mod=e.ctrlKey||e.metaKey;
    if(isTxMode()){ if(mod&&e.key.toLowerCase()==='s'){ e.preventDefault(); txDownload(Settings.txFmt||'txt'); } return; }
    if(mod&&e.key.toLowerCase()==='s'){ e.preventDefault(); doExport(); return; }
    if(typing) return;
    if(mod&&e.key.toLowerCase()==='z'){ e.preventDefault(); if(e.shiftKey) Hist.redo(); else Hist.undo(); }
    if(mod&&e.key.toLowerCase()==='y'){ e.preventDefault(); Hist.redo(); }
    if(e.key==='Escape'){ if(S.ui.mark) setMarkTool(null); else if(S.ui.split){ S.ui.split=false; scheduleRender(); } else if(S.ui.panel){ S.ui.panel=null; scheduleRender(); } else if(S.ui.pageEdit||S.ui.addPhoto){ S.ui.pageEdit=false; S.ui.addPhoto=false; scheduleRender(); } }
    if(!S.ui.sel&&S.pages>1&&(e.key==='ArrowRight'||e.key==='ArrowLeft')) gotoPage(S.page+(e.key==='ArrowRight'?1:-1));
  });
  /* 글 칸이 아닌 곳에 붙여넣어도 받아 준다 */
  on(document,'paste',function(e){
    const t=e.target; if(t&&(/INPUT|TEXTAREA/.test(t.tagName)||t.isContentEditable)) return;
    if(isTxMode()){   /* 텍스트 발췌: 아무 데나 붙여넣어도 원본에 */
      const h=e.clipboardData.getData('text/html'), x=e.clipboardData.getData('text/plain');
      if(h||x){ e.preventDefault(); txAppend(h?TXL.sanitizePastedHTML(h):esc(x).replace(/\n/g,'<br>')); toast('원본에 붙여넣었습니다'); }
      return;
    }
    let text=e.clipboardData.getData('text/plain'); const html=e.clipboardData.getData('text/html');
    if(html&&/<(em|i)\b/i.test(html)&&!/\*[^*\n]+\*/.test(text)) text=htmlToMarked(html);
    if(text.trim()){ e.preventDefault(); loadText(text); toast('붙여넣었습니다'); }
  });
  wireStage(); kbWatch();
  wireGrips();
  if(!ENV.offscreen) Mode.wire();
  if(ENV.popup||(ENV.ext&&ENV.txq)) wirePopup();
}
/* 패널 ↔ 미리보기 손잡이: 넓은 화면은 패널 폭, 폰은 미리보기 높이. 두 번 누르면 처음대로 */
function wireGrips(){
  const root=document.documentElement;
  try{ const w=+localStorage.getItem('mm.railW'); if(w) root.style.setProperty('--rail',w+'px'); const h=+localStorage.getItem('mm.stageH'); if(h) root.style.setProperty('--stage-h',h+'px');
    const r=+localStorage.getItem('mm.railRW'); if(r) root.style.setProperty('--rail-r',r+'px'); const sh=+localStorage.getItem('mm.sheetH'); if(sh) root.style.setProperty('--sheet-h',sh+'px'); }catch(e){}
  const refit=()=>{ if(Preview.page){ Preview.fit(); Preview.overlays(); } };
  /* 넓은 화면: 오른쪽 패널(스티커 · 테마 편집) 폭 */
  (function(){
    const n=$('#rszR'); if(!n) return; let st=null;
    on(n,'pointerdown',e=>{ e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag'); st={p:e.clientX,b:$('#railR').getBoundingClientRect().width}; st.v=st.b; });
    on(n,'pointermove',e=>{ if(!st) return; st.v=clamp(st.b-(e.clientX-st.p),240,Math.max(260,Math.min(620,innerWidth-480))); root.style.setProperty('--rail-r',Math.round(st.v)+'px'); refit(); });
    const up=()=>{ if(!st) return; n.classList.remove('drag'); try{ localStorage.setItem('mm.railRW',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',()=>{ root.style.removeProperty('--rail-r'); try{ localStorage.removeItem('mm.railRW'); }catch(e){} refit(); });
  })();
  /* 폰: 스티커 · 테마 편집 시트 높이 — 손잡이를 끌어 바꾸고, 누르면 접었다 폄. 미리보기는 남은 높이 전부 */
  (function(){
    const g=$('#railR .sheet-grip'); if(!g) return; let st=null, last=0;
    const MIN=64, setH=v=>{ root.style.setProperty('--sheet-h',Math.round(v)+'px'); document.body.classList.toggle('sheet-min',v<=MIN+2); };
    on(g,'pointerdown',e=>{ if(innerWidth>860) return; e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('drag'); st={p:e.clientY,b:$('#railR').getBoundingClientRect().height,moved:false}; st.v=st.b; });
    on(g,'pointermove',e=>{ if(!st) return; if(Math.abs(e.clientY-st.p)>4) st.moved=true; if(!st.moved) return; st.v=clamp(st.b-(e.clientY-st.p),MIN,innerHeight*.78); setH(st.v); refit(); });
    const up=()=>{ if(!st) return; g.classList.remove('drag');
      if(!st.moved){ const cur=st.b; if(cur>MIN+2){ last=cur; st.v=MIN; } else st.v=last||innerHeight*.36; setH(st.v); }
      try{ localStorage.setItem('mm.sheetH',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(g,'pointerup',up); on(g,'pointercancel',up);
  })();
  [[$('#rszX'),'x'],[$('#rszY'),'y']].forEach(function(g){
    const n=g[0], ax=g[1]; if(!n) return;
    let st=null;
    on(n,'pointerdown',function(e){ e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag');
      st={p:ax==='x'?e.clientX:e.clientY,b:ax==='x'?$('#railL').getBoundingClientRect().width:$('#stage').getBoundingClientRect().height}; st.v=st.b; });
    on(n,'pointermove',function(e){
      if(!st) return;
      if(ax==='x'){ st.v=clamp(st.b+e.clientX-st.p,240,Math.max(260,Math.min(640,innerWidth-420))); root.style.setProperty('--rail',Math.round(st.v)+'px'); }
      else if(document.body.classList.contains('insp-open')){
        st.v=clamp(st.b+e.clientY-st.p,160,innerHeight-$('#stage').getBoundingClientRect().top-64);
        const sh=Math.round(innerHeight-$('#stage').getBoundingClientRect().top-st.v); root.style.setProperty('--sheet-h',sh+'px'); st.sheet=sh;
      }
      else { st.v=clamp(st.b+e.clientY-st.p,200,Math.max(220,innerHeight-120)); root.style.setProperty('--stage-h',Math.round(st.v)+'px'); }
      refit();
    });
    const up=function(){ if(!st) return; n.classList.remove('drag'); try{ if(st.sheet) localStorage.setItem('mm.sheetH',st.sheet); else localStorage.setItem(ax==='x'?'mm.railW':'mm.stageH',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',function(){ root.style.removeProperty(ax==='x'?'--rail':'--stage-h'); try{ localStorage.removeItem(ax==='x'?'mm.railW':'mm.stageH'); }catch(e){} refit(); });
  });
}
/* 확장앱의 편집 창(이미지 · 텍스트): ‘사이트에서’ 를 누르면 지금 글을 사이트(큰 화면 편집기)로 넘기고 이 창은 닫는다 */
function wirePopup(){
  const tr=$('.tb-right'); if(!tr) return;
  if(!(Settings.ext.siteUrl||ENV.ext||ENV.popup)) return;
  /* 확장 안 편집 창이면 바로, 사이트로 뜬 편집 창이면 사이트에 깔린 다리(bridge.js)를 거쳐 확장에 부탁 */
  const send=m=>ENV.ext&&window.chrome&&chrome.runtime&&chrome.runtime.sendMessage?chrome.runtime.sendMessage(m):Bridge.ask({type:'relay',msg:m},8000).then(r=>{ if(!r) throw new Error('확장앱이 응답하지 않아요'); if(r.error) throw new Error(r.error); return r; });
  const b=el('button','btn ghost','‹ 사이트에서'); b.title='큰 화면 편집기(사이트)로 넘기고 이 창은 닫기';
  on(b,'click',async()=>{
    if(!ENV.ext&&!Bridge.on){ toast('확장앱과 이어지지 않았어요','warn'); return; }
    b.disabled=true;
    try{
      if(ENV.txq||isTxMode()){
        /* 텍스트 발췌: 원본 · 방제 · 이름 · 아직 반영 안 한 지우기 · 고치기까지 */
        const st=TX.st||{}, sp=st.sp||{};
        await send({type:'text',clip:{html:(st.src&&st.src.html)||'',text:TXL.htmlToPlainText((st.src&&st.src.html)||''),title:st.file||(st.src&&st.src.name)||'',user:(sp.user&&sp.user.name)||'',char:sp.mode==='one'?((sp.char&&sp.char.name)||''):'',ed:st.ed||{}}});
      }else await send({type:'open-site',clip:{text:S.doc.raw,title:S.doc.title,theme:S.doc.theme}});
      setTimeout(()=>{ if(ENV.ext){ try{ window.close(); }catch(e){} } else send({type:'close-window'}).catch(()=>{ try{ window.close(); }catch(e){} }); },150);
    }catch(e){ b.disabled=false; toast('사이트로 넘기지 못했습니다 — '+e.message,'warn'); }
  });
  const ref=$('#btnEditTheme'); if(ref&&ref.parentNode===tr) tr.insertBefore(b,ref); else tr.insertBefore(b,tr.firstChild);
}

/* 긁은 서식(HTML)에서 응답 경계를 찾아 문단마다 응답 번호를 붙인다 (못 찾으면 null) */
function clipResponses(clip,paras){
  if(!clip||!clip.html) return null;
  let P=null;
  const h=el('div','tx-holder'); document.body.appendChild(h);
  try{ h.innerHTML=TXL.sanitizePastedHTML(clip.html); TXL.openAllFolds(h); P=TXL.parseChat(h); }catch(e){ P=null; }
  h.remove();
  if(!P||!P.blocks||P.blocks.length<2) return null;
  const nz=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/[\s"'“”‘’*「」『』_~]/g,'');
  const R=P.blocks.map(b=>nz(b.text));
  let ri=0; const out=[];
  paras.forEach(function(p){
    const t=nz(p.full).slice(0,16);
    if(t){ let j=ri; while(j<R.length&&R[j].indexOf(t)<0) j++; if(j<R.length) ri=j; }
    out.push(ri);
  });
  return new Set(out).size>1?out:null;
}
/* ---------- 확장 오프스크린이 부르는 것 ---------- */
window.MM={
  ready:null,
  /* 앱 · 확장이 사이트가 할 줄 아는 것을 알 수 있게 — txSpeaker: 텍스트 발췌가 블록의 화자 표식(data-speaker)을 읽는다 */
  appNote:AppNote,   /* 뷰어 앱 새 판 알림(14f_appnote) — 시험이 받기 길을 바꿔 끼운다 */
  caps:{txSpeaker:true,rules:true,assets:true,openClip:true,flush:true,panels:true,swapParts:true},
  /* 앱이 먼백업 창을 벗어날 때: 지금 판을 📁 모음에 남기고, 깃헙 연결돼 있으면 바뀐 것을 바로 올린다(떠날 때의 숨김과 같은 일) */
  flush:async function(){ await this.ready; await leaveSync(); return true; },
  /* 이미 떠 있는 페이지에서 새 글을 편집기로 연다 — 앱이 「발췌기로 이동」 마다 페이지를 처음부터 다시 열던 것(시작에 수 초)을 건너뛴다.
     시작할 때 ?clip= 으로 받은 글과 같은 길(docFromClip) · 이미지 발췌 탭으로 */
  openClip:async function(clip){
    await this.ready;
    if(!clip||!(clip.text||'').trim()) return false;
    setTimeout(()=>{ AppNote.check(clip); },1200);   /* 뷰어 앱 새 판 알림 */
    if(Mode.cur!=='img') Mode.set('img',true);
    /* 지금 편집 중인 것과 같은 글이면 그대로 (쓰던 테마 · 표시 · 스티커를 지키고) */
    if(sameClip(S.doc,clip)){ setTab('content'); if(sameClipTitle(S.doc,clip)){ refreshAll(); saveDoc(); } return true; }
    if(typeof XHist!=='undefined') await XHist.touchNow();   /* 앞 발췌의 마지막 판을 📁 모음에 */
    let d=docFromClip(clip,S.doc,true);
    S.doc=migrateDoc(d&&d.v?merge(newDoc(),d):newDoc());
    if(!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
    S.page=0; Hist.reset(); setTab('content'); refreshAll(); saveDoc();
    if(S.doc.raw) setTimeout(onFreshText,300);
    return true;
  },
  /* 앱 · 확장이 사진을 들일 때: 저장소 전부를 다시 읽지(reload) 않고 그 사진만 — {'asset:<id>': {data,w,h,…}} */
  addAssets:function(items){ Assets.load(items||{}); PCache.k=''; scheduleRender(); return true; },
  /* 지금 열린 글에 글 사이 사진을 더한다 — 페이지를 다시 열지 않는다(앱의 「발췌기로 이동」 이 두 번 열던 것) */
  addInline:async function(inl){
    await this.ready;
    if(!Array.isArray(inl)||!inl.length) return 0;
    S.doc.inl=(Array.isArray(S.doc.inl)?S.doc.inl:[]).concat(inl); S.doc.t=Date.now();
    saveDoc(); Hist.commit(); refreshAll();
    return inl.length;
  },
  /* 지금 열린 글에 사진 창(가장자리 사진)을 더한다 — 로판 뷰어앱 「배경 에셋 함께 내보내기」 가 그 방 배경 사진을 고른 쪽(위 · 아래 · 왼쪽 · 오른쪽)에.
     문서 사진 창(doc.panels)과 같은 꼴 {id, side, size, fade, fadeSize, asset, ox, oy, zoom, filter} — ‘사진 추가’ 의 가장자리 ＋ 와 같다 */
  addPanels:async function(panels){
    await this.ready;
    if(!Array.isArray(panels)||!panels.length) return 0;
    const ok=panels.filter(p=>p&&p.asset&&/^(top|bottom|left|right)$/.test(p.side));
    if(!ok.length) return 0;
    S.doc.panels=(Array.isArray(S.doc.panels)?S.doc.panels:[]).concat(ok); S.doc.t=Date.now();
    saveDoc(); Hist.commit(); refreshAll();
    return ok.length;
  },
  /* 앱이 넣어 둔 사진 창 · 글 사이 사진을 새것으로 바꾼다(한 번에 그리고 되돌리기 한 칸) — 로판 뷰어앱 「배경 에셋 함께 내보내기」 가
     같은 글을 발췌기로 다시 옮길 때마다 사진이 쌓이던 것(addPanels · addInline 은 더하기만 한다).
     o.drop: 걷을 id 머리들, o.dropAsset: 그 가운데 사진 칸 id 가 이것으로 시작하는 것만(앱이 들인 사진 — 사람이 넣은 사진은 그대로),
     o.panels · o.inl: 새로 넣을 것(addPanels · addInline 과 같은 꼴) */
  swapParts:async function(o){
    await this.ready;
    o=o||{};
    const pre=(Array.isArray(o.drop)?o.drop:[]).filter(s=>typeof s==='string'&&s.length>=3), ap=typeof o.dropAsset==='string'?o.dropAsset:'';
    const gone=x=>!!(x&&typeof x.id==='string'&&pre.some(p=>x.id.indexOf(p)===0)&&String(x.asset||'').indexOf(ap)===0);
    const pans=(Array.isArray(o.panels)?o.panels:[]).filter(p=>p&&p.asset&&/^(top|bottom|left|right)$/.test(p.side));
    const inl=(Array.isArray(o.inl)?o.inl:[]).filter(x=>x&&x.asset);
    const P0=Array.isArray(S.doc.panels)?S.doc.panels:[], I0=Array.isArray(S.doc.inl)?S.doc.inl:[];
    const P1=P0.filter(x=>!gone(x)), I1=I0.filter(x=>!gone(x));
    const dropped=P0.length-P1.length+I0.length-I1.length;
    if(!dropped&&!pans.length&&!inl.length) return {dropped:0,panels:0,inl:0};
    S.doc.panels=P1.concat(pans); S.doc.inl=I1.concat(inl); S.doc.t=Date.now();
    saveDoc(); Hist.commit(); refreshAll();
    return {dropped:dropped,panels:pans.length,inl:inl.length};
  },
  /* 바로 내보내기 전에: 프로필이 없는 화자가 있는지 */
  analyze:async function(clip,o){
    await this.ready;
    o=o||{};
    const doc=docFromClip(clip,await lastDoc()), id=clip.theme||Settings.ext.quickTheme||Settings.defaultTheme;
    doc.theme=Themes.exists(id)?id:'novel';
    const th=Themes.eff(doc.theme);
    const sp=docSpeakers(doc,th);
    const out={theme:doc.theme,themeName:th.name,avatar:Themes.usesAvatar(th),missing:sp.filter(s=>s.missing).map(s=>s.name),speakers:sp.map(s=>s.name)};
    /* 확장 라벨의 프로필 줄: 이름 · 색 · 작은 프사 */
    if(o.chips){
      out.chips=[];
      for(const s of sp.slice(0,12)){
        let av='';
        if(s.av){ try{ av=await this.thumb(s.av,40); }catch(e){ av=''; } }
        out.chips.push({name:s.name,color:s.color,av:av,missing:!!s.missing,me:!!s.me,ini:initials(s.name)});
      }
      /* 라벨의 프로필 목록(폴더별): 이름 · 색 · 폴더 — 프사는 빼서 가볍게 */
      out.folders=charFolders();
      out.profs=Chars.list().filter(c=>c.name).map(c=>({name:c.name,folder:c.folder||'',color:c.color||tintFor(c.name),ini:initials(c.name),fav:!!c.fav}));
    }
    return out;
  },
  render:async function(clip,o){
    await this.ready;
    o=o||{};
    const doc=docFromClip(clip,await lastDoc()), id=clip.theme||Settings.ext.quickTheme||Settings.defaultTheme;
    doc.theme=Themes.exists(id)?id:'novel';
    if(o.doc){ const x=Object.assign({},o.doc);
      /* 1.11.8 — 앱이 이번에 넣는 사진 창(배경)은 넘겨받은 사진 창에 더한다(통째로 바꾸면 직전 글의 사진 창이 빠졌다) */
      if(Array.isArray(x.panels)) x.panels=(doc.panels||[]).filter(q=>!appBgPart(q)).concat(x.panels);
      Object.assign(doc,x); }
    let th=Themes.eff(doc.theme);
    if(o.ov) th=merge(JSON.parse(JSON.stringify(th)),o.ov);   /* 이번 한 번만 바꿔 그리기 */
    const files=await exportDoc(doc,th,{scale:o.scale||Settings.ext.quickScale||2,noMissing:!!o.noMissing,name:clip.title||'발췌'});
    const out=[];
    for(const f of files) out.push({name:f.name,url:await blobToDataUrl(f.blob),w:f.w,h:f.h});
    return out;
  },
  reload:async function(){ await loadLibrary(); },
  /* 확장 스크린샷: 사이트 글의 복제본(모양을 글자 그대로 옮긴 것) → 먼백업 프리텐다드를 심은 SVG → 캔버스 → PNG.
     바탕색 · 배경 사진(vis: 0 사진 없음 ~ 1 사진 그대로) · 위아래 여백 */
  shot:async function(o){
    await this.ready;
    o=o||{};
    const dp=new DOMParser().parseFromString('<!doctype html><html><body>'+String(o.html||'')+'</body></html>','text/html');
    dp.querySelectorAll('script,iframe,object,embed,link,meta,style,base,form,frame,frameset').forEach(n=>n.remove());
    dp.querySelectorAll('*').forEach(function(n){ Array.from(n.attributes).forEach(function(a){ const k=a.name.toLowerCase(); if(/^on/.test(k)||((k==='src'||k==='href'||k==='xlink:href')&&!/^data:image\//i.test(a.value))) n.removeAttribute(a.name); }); });
    const pad=Math.max(0,Math.min(150,+o.vpad||0));
    const box=document.createElement('div'); box.style.cssText='display:inline-block;padding:'+pad+'px 0;margin:0;background:transparent;line-height:normal';
    /* 바탕 규칙: 복제본은 사이트 CSS 없이 그려진다 — 브라우저 기본값(p 여백 1em · 표시 글 노란 바탕 …) 대신, 확장이 건너뛴 값(여백 0 · 테두리 없음 …)으로 */
    box.setAttribute('data-mmshot','');
    const rs=document.createElement('style');
    rs.textContent='[data-mmshot] *{margin:0;padding:0;border:0 none;border-radius:0;background:none;opacity:1;letter-spacing:normal;word-spacing:0;text-indent:0;text-transform:none;text-decoration:none;text-shadow:none;vertical-align:baseline;box-shadow:none;filter:none;min-width:auto;max-width:none;outline:0}';
    box.appendChild(rs);
    /* 사이트 글꼴(확장이 받아 data: 로 넘긴 @font-face 만) — 재기 전에 불러 둔다(글자 폭 · 줄바꿈이 그림과 같게) */
    const sf=shotFontCss(o.fontCss);
    if(sf.css){ const fs=document.createElement('style'); fs.textContent=sf.css; box.appendChild(fs); }
    Array.from(dp.body.childNodes).forEach(n=>box.appendChild(document.importNode(n,true)));
    const host=exportHost(); host.appendChild(box);
    await raf(); await raf();
    if(sf.faces.length){
      const tx=(box.textContent||'').slice(0,4000)||'가';
      await Promise.race([Promise.all(sf.faces.map(f=>document.fonts.load((f.st==='italic'?'italic ':'')+f.w+' 16px "'+f.fam+'"',tx).catch(()=>{}))),new Promise(r=>setTimeout(r,4000))]);
      try{ await document.fonts.ready; }catch(e){}
      await raf(); await raf();
    }
    const w=Math.max(1,Math.ceil(box.getBoundingClientRect().width)), h=Math.max(1,Math.ceil(box.getBoundingClientRect().height));
    const fontCss=await Fonts.embed(['pretendard'],box.textContent||'');
    const s=fitScale(w,h,+o.scale||2), W=Math.round(w*s), H=Math.round(h*s);
    const xml=new XMLSerializer().serializeToString(box);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+w+'px;height:'+h+'px;transform:scale('+s+');transform-origin:0 0;-webkit-text-size-adjust:100%">'+
      '<style>'+xmlText(fontCss)+'</style>'+xml+'</div></foreignObject></svg>';
    const im=new Image(); im.decoding='sync';
    try{ await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('svg')); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); }); try{ await im.decode(); }catch(e){} }
    finally{ box.remove(); try{ host.remove(); }catch(e){} }
    const c=document.createElement('canvas'); c.width=W; c.height=H;
    const g=c.getContext('2d');
    g.fillStyle=o.bg||'#ffffff'; g.fillRect(0,0,W,H);
    const vis=Math.max(0,Math.min(1,+o.vis||0));
    if(o.photo&&vis>0){
      try{
        const p=await loadImage(o.photo), k=Math.max(W/p.naturalWidth,H/p.naturalHeight), pw=p.naturalWidth*k, ph=p.naturalHeight*k;
        g.drawImage(p,(W-pw)/2,(H-ph)/2,pw,ph);
        g.globalAlpha=1-vis; g.fillStyle=o.bg||'#ffffff'; g.fillRect(0,0,W,H); g.globalAlpha=1;
      }catch(e){}
    }
    g.drawImage(im,0,0,W,H);
    const blob=await canvasToBlob(c,'image/png');
    return [{name:safeFile(o.name||'스크린샷.png'),url:await blobToDataUrl(blob),w:W,h:H}];
  },
  /* 확장 바로 내보내기: 관리 화면에서 고른 폴더가 있고 권한이 살아 있으면 거기에 (묻지 않는다 — 안 되면 확장이 다운로드 폴더로) */
  saveToDir:async function(files,kind){
    await this.ready;
    const h=await SaveDir.get(kind==='txt'?'txt':'img'); if(!h) return {ok:false};
    try{ if(await h.queryPermission({mode:'readwrite'})!=='granted') return {ok:false,reason:'perm',name:h.name}; }catch(e){ return {ok:false}; }
    try{
      for(const f of files){ const b=await (await fetch(f.url)).blob(); const n=await SaveDir.uniq(h,safeFile(f.name)); const fh=await h.getFileHandle(n,{create:true}); const w=await fh.createWritable(); await w.write(b); await w.close(); }
    }catch(e){ return {ok:false,reason:String(e&&e.message||e)}; }
    return {ok:true,label:'📁 '+h.name};
  },
  /* 확장 라벨 텍스트 탭의 바로 내보내기: 바로 내보내기 설정(없으면 기본)으로 파일 하나 */
  txQuick:async function(clip){
    await this.ready;
    const r=await txQuickFile(clip||{});
    if(r.error) return {error:r.error};
    const url=await new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=()=>rej(fr.error); fr.readAsDataURL(r.file.blob); });
    return {files:[{name:r.file.name,url:url}],fmt:r.fmt,preset:r.preset,preview:r.preview,paras:r.paras,chars:r.chars};
  },
  thumb:async function(url,max){
    if(!url) return '';
    const im=await loadImage(url), s=Math.min(1,(max||240)/Math.max(im.naturalWidth||1,im.naturalHeight||1));
    const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(im.naturalWidth*s)); c.height=Math.max(1,Math.round(im.naturalHeight*s));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height); return c.toDataURL('image/jpeg',.82);
  },
  /* 바로 내보내기 전에: 문단 높이를 재서 어디서 나눌 수 있는지 (긴 글이면 나누기 창) */
  /* 문단 열쇠 · 글만(그리지 않는다) — 앱이 글 사이 사진 자리를 고를 때. plan 은 장을 한 번 그려 높이까지 잰다 */
  paras:async function(clip){
    await this.ready;
    const full=b=>(b.segs?b.segs.map(g=>g.s).join(''):(b.text||b.title||'')).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
    return docBlocks(docFromClip(clip)).blocks.map(b=>({k:b.key,t:full(b).slice(0,90)}));
  },
  plan:async function(clip){
    await this.ready;
    const doc=docFromClip(clip,await lastDoc()), id=clip.theme||Settings.ext.quickTheme||Settings.defaultTheme;
    doc.theme=Themes.exists(id)?id:'novel';
    const th=Themes.eff(doc.theme), fixed=th.page.h>0;
    const r=renderDoc(doc,merge(JSON.parse(JSON.stringify(th)),{page:{h:0}}),{one:true,markEdit:true,noMissing:true});
    const host=exportHost(); host.appendChild(r.pages[0]);
    await raf();
    const page=r.pages[0], pr=page.getBoundingClientRect();
    const items=$$('.mm-flow [data-k]',page).filter(x=>!x.parentNode.closest('[data-k]'));
    const tops=[], keys=[];
    items.forEach(x=>{ const k=x.getAttribute('data-k'); if(keys[keys.length-1]===k) return; keys.push(k); tops.push(x.getBoundingClientRect().top-pr.top); });
    const total=page.offsetHeight;
    host.remove();
    const ext=tops.concat([total]);
    const by={}; docBlocks(doc).blocks.forEach(b=>{ by[b.key]=b; });
    const full=b=>b?(b.segs?b.segs.map(g=>g.s).join(''):(b.text||b.title||'')).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim():'';
    const ctx=makeCtx(doc,th,{});
    const paras=keys.map(function(k,i){
      const b=by[k], who=b&&b.who&&b.kind!=='n'?whoInfo(b.who,ctx):null;
      return {k:k,h:Math.round(ext[i+1]-ext[i]),t:full(b).slice(0,90),w:who?who.name:'',full:full(b)};
    });
    let fit=null;
    if(fixed&&keys.length>1){
      fit=[]; const cap=th.page.h-(th.page.pad.t+th.page.pad.b+60); let start=ext[0];
      for(let i=1;i<keys.length;i++){ if(ext[i+1]-start>cap){ fit.push(keys[i-1]); start=ext[i]; } }
    }
    const resp=clipResponses(clip,paras);
    paras.forEach(p=>{ delete p.full; });
    const long=keys.length>1&&(fixed?!!(fit&&fit.length):(total-ext[0])>th.page.w*1.6);
    return {theme:doc.theme,themeName:th.name,fixed:fixed,pageW:th.page.w,top:Math.round(ext[0]||0),total:Math.round(total),paras:paras,fit:fit,resp:resp,long:long};
  }
};
window.MM.ready=boot().catch(function(e){ console.error(e); if(!ENV.offscreen) toast('시작하지 못했습니다: '+e.message,'warn'); });

})();
