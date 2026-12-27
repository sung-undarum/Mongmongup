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
