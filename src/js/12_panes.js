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
