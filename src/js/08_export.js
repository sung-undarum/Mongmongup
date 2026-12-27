/* ============================================================
   EXPORT — 페이지 DOM → SVG foreignObject → canvas → PNG
   스타일은 계산값을 원소마다 옮기지 않고 렌더 CSS 한 장을 그대로 심는다(빠르다).
   글꼴은 그 장에 쓰인 글자가 든 조각만 data: 로 심는다.
   ============================================================ */
const RENDER_CSS=__RENDER_CSS__;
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
