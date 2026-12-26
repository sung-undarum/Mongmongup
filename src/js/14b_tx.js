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

