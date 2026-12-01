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
    const ph=(doc.photos||{}).bg, f=Object.assign({},th.bg.photo,ph&&ph.filter?{filter:ph.filter}:{});
    if(ph&&ph.asset) jobs.push(Photo.make(ph.asset,f));
    else if(th.sampleImg) jobs.push(Photo.sampleUrlReady(th.sampleImg,f));
  }
  (th.panels||[]).forEach(p=>{ const ph=(doc.photos||{})[p.slot], f=Object.assign({},T0.bg.photo,{filter:(ph&&ph.filter)||p.filter||'none'});
    if(ph&&ph.asset) jobs.push(Photo.make(ph.asset,f)); else if(th.sampleImg) jobs.push(Photo.sampleUrlReady(th.sampleImg,f)); });
  (doc.panels||[]).forEach(p=>{ if(p.asset) jobs.push(Photo.make(p.asset,Object.assign({},T0.bg.photo,{filter:p.filter||'none'}))); });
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
  const w=page.offsetWidth, h=page.offsetHeight;
  const s=fitScale(w,h,want);
  const W=Math.round(w*s), H=Math.round(h*s);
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
function canvasToBlob(c){
  return new Promise(function(res,rej){
    if(c.toBlob) c.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png');
    else{ try{ res(dataUrlToBlob(c.toDataURL('image/png'))); }catch(e){ rej(e); } }
  });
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
    const fontCss=await Fonts.embed(keys,text);
    const base=safeName(opt.name||doc.title)||'발췌';
    const st=stamp();
    const out=[];
    for(let i=0;i<r.pages.length;i++){
      if(opt.progress) opt.progress(i,r.pages.length);
      const res=await pageToCanvas(r.pages[i],opt.scale||2,fontCss);
      const blob=await canvasToBlob(res.canvas);
      const n=r.pages.length>1?base+'_'+st+'_'+(i+1)+'of'+r.pages.length+'.png':base+'_'+st+'.png';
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
      const fl=files.map(f=>new File([f.blob],f.name,{type:'image/png'}));
      if(navigator.canShare&&!navigator.canShare({files:fl})){ toast('이 브라우저는 한 번에 저장을 지원하지 않습니다','warn'); return false; }
      navigator.share({files:fl}).catch(e=>{ if(e&&e.name!=='AbortError') toast('공유를 열지 못했습니다','warn'); });
      return false;
    }});
  }
  if(files.length>1) btns.push({t:'다시 내려받기',fn:function(){ files.forEach((f,i)=>setTimeout(()=>downloadBlob(f.blob,f.name),i*450)); return false; }});
  btns.push({t:'닫기'});
  Modal.open({title:'만들어진 이미지',body:body,buttons:btns});
}
