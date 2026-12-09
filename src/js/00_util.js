/* ============================================================
   UTIL
   ============================================================ */
const VERSION='__VER__';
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
