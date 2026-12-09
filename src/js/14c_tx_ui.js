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
