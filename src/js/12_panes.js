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
  const g=UI.grp('붙여넣은 글'+'<span class="sp"></span><small>'+(doc.raw?FMT_LABEL[P.fmt]+' · '+P.blocks.length+'문단':'')+'</small>');
  const box=el('div','src-box');
  const ta=el('textarea','tx'); ta.id='srcText'; ta.value=doc.raw; ta.placeholder='AI 채팅에서 긁어 온 글을 붙여넣으세요.\n\n· 이름: 대사  /  "대사" 와 지문  /  *지문* 모두 읽습니다\n· HTML 은 그대로 그립니다\n· < 보낸사람 / 시간 / 받는사람 > [ 문자 ] 는 채팅으로\n· < 12/04 23:58 / 제목 > 은 메모로';
  ta.spellcheck=false;
  const upd=debounce(function(){ srcTyping=false; const v=ta.value; const was=!S.doc.raw.trim(); change(d=>{ d.raw=v; }); if(was&&v.trim()) onFreshText(); paneContentList(); },260);
  on(ta,'input',()=>{ srcTyping=true; upd(); });
  box.appendChild(ta);
  const acts=el('div','src-acts');
  acts.appendChild(UI.btn(ico('paste')+'붙여넣기',()=>pasteFromClipboard(),'ghost sm'));
  acts.appendChild(UI.btn(ico('file')+'파일 열기',async()=>{ const f=await pickFile('.txt,.html,.htm,.md,text/*'); if(!f) return; const t=await readFile(f,'text'); loadText(t,f.name.replace(/\.[^.]+$/,'')); },'ghost sm'));
  acts.appendChild(UI.btn('새로 시작',async()=>{ if(S.doc.raw&&!(await Modal.confirm('새로 시작할까요?','지금 글과 표시 · 스티커 · 나누기를 비웁니다. (되돌리기로 살릴 수 있습니다)','비우기'))) return; const t=S.doc.theme; S.doc=newDoc(''); S.doc.theme=t; S.page=0; saveDoc(); Hist.commit(); refreshAll(); },'ghost sm'));
  acts.appendChild(UI.btn('예시',()=>loadSample(),'ghost sm'));
  box.appendChild(acts);
  g.body.appendChild(box);
  p.appendChild(g);

  const g2=UI.grp('읽는 방법',{fold:true,key:'read'});
  const pr=doc.parse;
  const setP=(k,v)=>{ change(d=>{ d.parse[k]=v; }); Set_.set('parse.'+k,v); paneContentList(); };
  g2.body.appendChild(UI.fld('형식',UI.seg([['auto','자동'],['text','글'],['html','HTML 그대로'],['chat','채팅'],['memo','메모']],pr.fmt,v=>setP('fmt',v))));
  g2.body.appendChild(UI.fld('대사 · 지문',UI.seg([['auto','자동'],['quote','따옴표=대사'],['asterisk','*별표*=지문'],['none','구분 안 함']],pr.mode,v=>setP('mode',v)),{hint:'자동: *별표* 로 지문을 쓴 글은 별표 기준, 아니면 따옴표 기준'}));
  g2.body.appendChild(UI.fld('문단 나누기',UI.seg([['line','줄마다'],['blank','빈 줄마다']],pr.lines,v=>setP('lines',v))));
  g2.body.appendChild(UI.fld('속마음 ‘ ’ 따로',UI.toggle(pr.thought!==false,v=>setP('thought',v))));
  g2.body.appendChild(UI.fld('이름으로 화자 짐작',UI.toggle(pr.guess!==false,v=>setP('guess',v)),{hint:'등록한 캐릭터 이름이 바로 앞 지문에 하나만 나오면 그 사람의 대사로 봅니다'}));
  g2.body.appendChild(UI.fld('OOC · 상태줄 걷기',UI.toggle(pr.ooc!==false,v=>setP('ooc',v))));
  g2.body.appendChild(UI.fld('<details> 상자',UI.seg([['keep','그대로'],['open','펼쳐서'],['drop','빼기']],pr.details,v=>setP('details',v))));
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
function paneContentList(){
  const g=$('#blockList'); if(!g) return;
  const b=$('.grp-b',g); b.innerHTML='';
  const doc=S.doc, P=parseFor(doc);
  if(!P.blocks.length){ b.appendChild(el('div','hint','아직 문단이 없습니다.')); return; }
  const list=el('div','blist');
  const br=new Set(doc.breaks||[]);
  const names=P.names.slice(); Chars.list().forEach(c=>{ if(names.indexOf(c.name)<0) names.push(c.name); });
  P.blocks.slice(0,600).forEach(function(blk){
    const o=(doc.bov||{})[blk.key]||{};
    const kind=o.kind||blk.kind, who=o.who!=null?o.who:blk.who;
    const it=el('div','bitem'+(o.hide?' off':''));
    const kd=el('button','kd '+(blk.type==='html'?'h':kind),blk.type==='html'?'HTML':blk.type==='hr'?'구분':blk.type==='hd'?'제목':KIND_LABEL[kind]||'일반');
    kd.title='눌러서 대사 → 지문 → 속마음';
    if(blk.type==='p'||blk.type==='chat') on(kd,'click',()=>{ const order=['d','n','t']; const nx=order[(order.indexOf(kind)+1)%3]; setBov(blk.key,'kind',nx===blk.kind?undefined:nx); });
    it.appendChild(kd);
    const tx=el('div','tx');
    if(who||blk.type==='p'){
      const w=el('button','who',esc(who||'')+(blk.guess&&o.who==null?'?':'')); w.style.color=who?((Chars.find(who)||{}).color||'var(--ink-2)'):'var(--label)';
      if(!who) w.textContent='';
      tx.appendChild(w);
    }
    tx.appendChild(document.createTextNode((blk.text||blk.title||(blk.html?blk.html.replace(/<[^>]+>/g,' '):'')).slice(0,140)));
    on(tx,'click',async function(){
      if(blk.type!=='p'&&blk.type!=='chat') return;
      const opts=[{t:'화자 없음',v:'\u0000'}].concat(names.map(n=>({t:n,v:n}))).concat([{t:'새 이름 입력…',v:'\u0001'}]);
      let v=await Modal.choice('누구의 말인가요?',(blk.text||'').slice(0,80),opts);
      if(v==null) return;
      if(v==='\u0001'){ v=await Modal.prompt('화자 이름','',''); if(!v) return; }
      setBov(blk.key,'who',v==='\u0000'?'':(v===blk.who?undefined:v));
    });
    it.appendChild(tx);
    const act=el('div','act');
    const hide=el('button',null,o.hide?'◌':'●'); hide.title=o.hide?'다시 보이기':'이 문단 빼기';
    on(hide,'click',()=>setBov(blk.key,'hide',o.hide?undefined:true));
    const cut=el('button',br.has(blk.key)?'on':'','✂'); cut.title='이 문단 다음에서 이미지 나누기';
    on(cut,'click',()=>change(d=>{ const s=new Set(d.breaks); if(s.has(blk.key)) s.delete(blk.key); else s.add(blk.key); d.breaks=Array.from(s); },{panes:['content']}));
    act.appendChild(hide); act.appendChild(cut);
    it.appendChild(act);
    list.appendChild(it);
  });
  b.appendChild(list);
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
function themeThumb(t){
  const wrap=el('div','th');
  try{
    const th=Themes.eff(t.id);
    const d=sampleDoc(true);
    const r=renderDoc(d,merge(th,{page:{h:th.page.h>0?th.page.h:Math.round(th.page.w*1.05)}}),{only:0,noMissing:false});
    const pg=r.pages[0];
    const k=150/th.page.w;
    pg.style.transform='scale('+k+')'; pg.style.transformOrigin='0 0'; pg.style.pointerEvents='none'; pg.style.position='absolute'; pg.style.left='0'; pg.style.top='0';
    wrap.appendChild(pg);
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
  row.appendChild(UI.btn('지금 테마를 새 테마로',async()=>{ const n=await Modal.prompt('새 테마 이름',(Themes.base(S.doc.theme).name||'테마')+' 사본'); if(n==null) return; const id=await Themes.saveAs(S.doc.theme,n); S.doc.theme=id; saveDoc(); refreshAll(); toast('새 테마를 만들었습니다'); }));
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
function bgBar(){
  const b=$('#bgBar'); if(!b) return;
  b.innerHTML='';
  if(!S.doc||!S.doc.raw.trim()){ b.hidden=true; return; }
  b.hidden=false;
  const th=TH(), kind=bgKind(th);
  const gray=kind==='ovl'&&(th.box.auto==='region'||/thresh|mono/.test(th.bg.photo.filter));
  const dot=el('button','bgdot'+(S.ui.bgOpen?' on':''));
  let sw;
  if(kind==='chat') sw='linear-gradient(135deg,'+th.chat.bg+' 50%,'+th.chat.meBg+' 50%)';
  else if(kind==='memo') sw='linear-gradient(135deg,'+th.memo.bg+' 50%,'+th.memo.acc+' 50%)';
  else if(kind==='ovl') sw=th.ovl.on?(th.ovl.color==='auto'?'linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)':th.ovl.color):'transparent';
  else sw=th.bg.type==='grad'?gradCss(Object.assign({},th.bg.grad,{kind:'linear',angle:135})):th.bg.type==='pattern'?th.bg.pat.bg:th.bg.color;
  dot.innerHTML='<i></i><span>'+{bg:'배경',chat:'채팅 색',memo:'메모 색',ovl:'오버레이'}[kind]+'</span>';
  $('i',dot).style.background=sw;
  on(dot,'click',()=>{ S.ui.bgOpen=!S.ui.bgOpen; bgBar(); });
  b.appendChild(dot);
  /* 사진이 들어가는 테마: 사진 변경 (기본 사진이 있는 테마는 되돌리기도) */
  const slots=Themes.slots(th);
  if(slots.length){
    const pb=el('button','bgdot pic','<i>'+ico('img')+'</i><span>사진 변경</span>');
    on(pb,'click',()=>changePhoto());
    b.appendChild(pb);
    const used=slots.filter(sl=>((S.doc.photos||{})[sl]||{}).asset);
    if(used.length&&th.sampleImg){ const rb=el('button','bgdot txt','기본 사진'); rb.title='테마의 기본 사진으로 되돌리기'; on(rb,'click',()=>resetPhoto(used)); b.appendChild(rb); }
  }
  /* 사진 창(테마 것 · 더한 것)이 있으면: 그라데이션 얹기 켜고 끄기 */
  const pans=(th.panels||[]).map(p=>({fade:(((S.doc.photos||{})[p.slot]||{}).fade)||p.fade})).concat((S.doc.panels||[]).map(p=>({fade:p.fade})));
  if(pans.length){
    const onF=pans.every(p=>p.fade&&p.fade!=='none');
    b.appendChild(tgl('그라데이션',onF,()=>{
      const v=onF?'none':'end';
      change(d=>{ d.photos=d.photos||{}; (th.panels||[]).forEach(p=>{ d.photos[p.slot]=Object.assign({},d.photos[p.slot]||{},{fade:v}); }); (d.panels||[]).forEach(p=>{ p.fade=v; if(v!=='none'&&!p.fadeSize) p.fadeSize=45; }); });
      bgBar();
    },'사진 창 안쪽 가장자리를 바탕으로 번지게'));
  }
  /* 테두리: PC통신은 바깥 창, 테두리 테마는 선 */
  const T=th.term||{};
  if(T.on||T.frame||T.win) b.appendChild(tgl('테두리',!!T.win,()=>{ setOv('term.win',!T.win); bgBar(); },'옛 창틀 켜고 끄기'));
  else if(S.doc.theme==='frame'||th.frame.on) b.appendChild(tgl('테두리',!!th.frame.on,()=>{ setOv('frame.on',!th.frame.on); bgBar(); },'테두리 선 켜고 끄기'));
  function tgl(label,v,fn,title){ const t=el('button','bgdot tg'+(v?' on':''),'<span class="sw"></span><span>'+label+'</span>'); t.title=title||label; t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!v); on(t,'click',fn); return t; }
  if(!S.ui.bgOpen) return;
  const pill=el('div','bgpill');
  function chip(bg,title,fn,onx,cls){ const c=el('button','bgc'+(onx?' on':'')+(cls?' '+cls:'')); c.title=title; c.setAttribute('aria-label',title); if(bg) c.style.background=bg; on(c,'click',fn); pill.appendChild(c); return c; }
  function free(cur,fn){ const c=chip('','직접 고르기',()=>Picker.open({value:cur||'#888888',anchor:c,onInput:fn}),false,'free'); }
  const lc=s=>String(s||'').toLowerCase();
  if(kind==='bg'){
    BG_PRESETS.forEach(p=>chip(p[0],p[1],()=>applyBg(p[0]),th.bg.type==='solid'&&lc(th.bg.color)===p[0]));
    free(th.bg.color,applyBg);
  }else if(kind==='chat'){
    Object.keys(CHAT_SKINS).forEach(function(k){ const s=CHAT_SKINS[k]; chip('linear-gradient(135deg,'+s.bg+' 50%,'+s.meBg+' 50%)',s.n,()=>applyChatSkin(k),lc(th.chat.meBg)===lc(s.meBg)&&lc(th.chat.bg)===lc(s.bg)); });
    free(th.chat.meBg,applyChatColor);
  }else if(kind==='memo'){
    Object.keys(MEMO_SKINS).forEach(function(k){ const s=MEMO_SKINS[k]; chip('linear-gradient(135deg,'+s.bg+' 50%,'+s.acc+' 50%)',s.n,()=>applyMemoSkin(k),lc(th.memo.acc)===lc(s.acc)&&lc(th.memo.bg)===lc(s.bg)); });
    free(th.memo.acc,applyMemoColor);
  }else{
    chip('','오버레이 끄기',()=>applyOvl(null),!th.ovl.on,'off');
    if(th.box.auto==='region'?th.ovl.mode==='box':!gray) chip('linear-gradient(135deg,#e6e6e6 50%,#2a2a2a 50%)','사진 따라 자동',()=>applyOvl('auto'),th.ovl.on&&th.ovl.color==='auto','auto');
    (gray?OVL_GRAYS:OVL_PRESETS).forEach(p=>chip(p[0],p[1],()=>applyOvl(p[0]),th.ovl.on&&lc(th.ovl.color)===p[0]));
    if(!gray) free(th.ovl.color,applyOvl);
    if(th.ovl.on){
      pill.appendChild(el('span','lbl','진하기'));
      pill.appendChild(UI.slider({min:0,max:1,step:.01,value:th.ovl.op,noSteps:true,onInput:v=>setOv('ovl.op',v,true),onChange:v=>setOv('ovl.op',v)}));
    }
  }
  b.appendChild(pill);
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
function applyChatSkin(k){ const s=CHAT_SKINS[k], id=S.doc.theme; Object.keys(s).forEach(kk=>{ if(kk!=='n') Themes.setOv(id,'chat.'+kk,s[kk]); }); Themes.setOv(id,'bg.type','solid'); Themes.setOv(id,'bg.color',s.bg); themeCommit(); }
function applyChatColor(v){
  const id=S.doc.theme, set=(p,x)=>Themes.setOv(id,'chat.'+p,x);
  set('meBg',v); set('meC',inkOn(v)); set('bg',mix(v,'#ffffff',.8)); set('barBg',mix(v,'#ffffff',.88)); set('barC',mix(v,'#000000',.7));
  set('youBg','#ffffff'); set('youC','#1b1b1f'); set('nameC',mix(v,'#000000',.6)); set('timeC',mix(v,'#000000',.35)); set('dateBg',mix(v,'#ffffff',.45)); set('dateC','#ffffff');
  Themes.setOv(id,'bg.type','solid'); Themes.setOv(id,'bg.color',mix(v,'#ffffff',.8));
  themeCommit();
}
function applyMemoSkin(k){ const s=MEMO_SKINS[k], id=S.doc.theme; Object.keys(s).forEach(kk=>{ if(kk!=='n') Themes.setOv(id,'memo.'+kk,s[kk]); }); Themes.setOv(id,'bg.color',s.bg); Themes.setOv(id,'text.color',s.body); Themes.setOv(id,'dlg.color',s.body); Themes.setOv(id,'nar.color',s.body); themeCommit(); }
function applyMemoColor(v){ const id=S.doc.theme; Themes.setOv(id,'memo.acc',v); Themes.setOv(id,'memo.tagBg',mix(v,'#ffffff',.84)); Themes.setOv(id,'memo.tagC',mix(v,'#000000',.45)); themeCommit(); }
function applyOvl(c){
  const id=S.doc.theme, th=TH();
  if(!c){ Themes.setOv(id,'ovl.on',false); themeCommit(); return; }
  Themes.setOv(id,'ovl.on',true); Themes.setOv(id,'ovl.color',c); Themes.setOv(id,'ovl.fill','solid');
  if(!(th.ovl.op>.05)) Themes.setOv(id,'ovl.op',.35);
  if(c!=='auto'&&th.box.auto!=='region'){
    const dark=lum(c)<.4, set=(p,v)=>Themes.setOv(id,p,v);
    set('text.color',dark?'#e9f0f2':'#1b252a');
    set('dlg.color',dark?'#ffffff':'#0f171b');
    set('nar.color',dark?mix(c,'#ffffff',.85):mix(c,'#000000',.72));
  }
  themeCommit();
}
async function applyTheme(id){
  if(S.doc.theme===id) return;
  change(d=>{ d.theme=id; });
  S.page=0; S.ui.sel=null; S.ui.panel=null; S.ui.rgn=false; Preview.rgnDrag=null;
  refreshPanes(['theme','style','content']); refreshInspector();
  const th=TH();
  bgBar();
}

/* ---------- 꾸미기 (테마 안에서 바꾸는 값 — 테마마다 기억) ---------- */
/* '@qmode' = 대사 따옴표: 그대로 / 넣기 / 빼기 (넣기면 모양을 고른다) */
function ovGet(p){
  if(p==='@qmode'){ const q=TH().dlg.quote; return q==='keep'?'keep':q==='none'?'none':'add'; }
  return getPath(TH(),p);
}
function ovSet(p,v,live){
  if(p==='@qmode'){
    const id=S.doc.theme, q=TH().dlg.quote;
    if(v==='add'){ Themes.setOv(id,'dlg.quote',/^(curly|straight|corner|dcorner)$/.test(q)?q:'curly'); Themes.setOv(id,'dlg.addq',true); }
    else Themes.setOv(id,'dlg.quote',v);
    Hist.commit(); scheduleRender(); refreshOvNote(); return;
  }
  setOv(p,v,live); if(!live) favBar();
}
const QUOTE_FIELDS=[
  {p:'@qmode',l:'대사 따옴표',t:'seg',opts:[['keep','그대로'],['add','넣기'],['none','빼기']]},
  {p:'dlg.quote',l:'따옴표 모양',t:'seg',opts:[['curly','“ ”'],['straight','" "'],['corner','「 」'],['dcorner','『 』']],if:g=>g('@qmode')==='add'}
];
function refreshOvNote(){
  $$('.ov-note').forEach(n=>{ n.hidden=!Themes.hasOv(S.doc.theme); });
}
function ovNote(){
  const n=el('div','ov-note','<span>이 테마에서 바꾼 값이 기억되어 있습니다</span><span class="sp"></span>');
  const b=el('button',null,'기본값으로'); on(b,'click',async()=>{ if(!(await Modal.confirm('기본값으로 되돌리기','이 테마에서 바꾼 값을 모두 지웁니다.','되돌리기'))) return; Themes.resetOv(S.doc.theme); Hist.commit(); refreshAll(); });
  n.appendChild(b); n.hidden=!Themes.hasOv(S.doc.theme);
  return n;
}
const DIST_PRESETS=[
  ['color','색으로',{dlg:{italic:false,bold:false,bub:false},nar:{italic:false,op:1}}],
  ['italic','지문 기울임',{nar:{italic:true,op:.9},dlg:{bub:false}}],
  ['bubble','말풍선',{dlg:{bub:true}}],
  ['bold','대사 굵게',{dlg:{bold:true,bub:false},nar:{italic:false}}],
  ['none','구분 없음',{dlg:{color:'',bold:false,italic:false,bub:false},nar:{color:'',italic:false,op:1}}]
];
function paneStyle(){
  const p=$('#paneStyle'); if(!p) return;
  p.innerHTML='';
  const th=TH(), L=th.layout;
  const top=el('div','grp'); top.style.paddingBottom='4px'; top.appendChild(ovNote());
  top.appendChild(el('div','hint','<b>'+esc(Themes.base(S.doc.theme).name)+'</b> 테마 안에서 바꾸는 값입니다. 테마마다 따로 기억합니다.'));
  p.appendChild(top);
  const extra=()=>[th.text.color,th.dlg.color,th.nar.color,th.bg.color,th.bg.grad.a,th.bg.grad.b].filter(Boolean);

  if(L!=='memo'){
    const g=UI.grp('대사 표시');
    g.body.appendChild(el('p','grp-d','대사에 따옴표 · 이름 · 프로필 사진을 각각 켜고 끕니다. 대사만 보이게 하려면 셋 다 끄세요.'));
    UI.form(QUOTE_FIELDS.concat([
      {p:'sp.name',l:'이름',t:'toggle'},
      {p:'sp.namePos',l:'이름 자리',t:'seg',opts:[['top','위에 따로'],['inline','대사 앞에']],if:g=>g('sp.name')&&L!=='chat'&&L!=='log'},
      {p:'sp.sep',l:'이름 뒤 기호',t:'seg',opts:[['|','|'],[':',':'],['·','·'],['»','»'],['','없음']],if:g=>g('sp.name')&&g('sp.namePos')==='inline'&&L!=='chat'&&L!=='log'},
      {p:'sp.avatar',l:'프로필 사진',t:'toggle',if:()=>L!=='log'},
      {p:'sp.shape',l:'사진 모양',t:'seg',opts:[['circle','동그라미'],['round','둥근 네모'],['square','네모']],if:g=>g('sp.avatar')&&L!=='log'},
      {p:'sp.size',l:'사진 크기',t:'slider',min:30,max:180,step:1,u:'px',if:g=>g('sp.avatar')&&(L==='novel'||L==='ooc'||L==='prose')},
      {p:'sp.nameColor',l:'이름 색',t:'seg',opts:[['char','캐릭터 색'],[th.sp.nameColor==='char'?th.text.color:th.sp.nameColor,'한 색']],if:g=>g('sp.name')},
      {p:'sp.nameColor',l:'',t:'color',if:g=>g('sp.name')&&g('sp.nameColor')!=='char',extra:extra},
      {p:'sp.nameSize',l:'이름 크기',t:'slider',min:10,max:60,step:1,u:'px',if:g=>g('sp.name')&&L!=='chat'},
      {p:'sp.group',l:'같은 사람 묶기',t:'toggle',if:()=>L==='novel'},
      {p:'sp.userRight',l:'‘나’는 오른쪽',t:'toggle',if:g=>L==='novel'||L==='ooc'||(L==='prose'&&g('sp.avatar'))}
    ]),ovGet,ovSet,g.body);
    p.appendChild(g);
  }
  if(L!=='memo'&&L!=='chat'){
    const g=UI.grp('대사 · 지문 구분');
    const cur=th.dlg.bub?'bubble':th.nar.italic?'italic':th.dlg.bold?'bold':'color';
    g.body.appendChild(UI.fld('방식',UI.seg(DIST_PRESETS.map(d=>[d[0],d[1]]),cur,function(v){
      const d=DIST_PRESETS.find(x=>x[0]===v)[2];
      Object.keys(d).forEach(k=>Object.keys(d[k]).forEach(kk=>Themes.setOv(S.doc.theme,k+'.'+kk,d[k][kk])));
      Hist.commit(); scheduleRender(); paneStyle();
    }),{stack:true}));
    UI.form([
      {p:'dlg.color',l:'대사 색',t:'color',empty:true,extra:extra},
      {p:'nar.color',l:'지문 색',t:'color',empty:true,extra:extra},
      {p:'tht.color',l:'속마음 색',t:'color',empty:true,extra:extra},
      {p:'nar.italic',l:'지문 기울임',t:'toggle'},
      {p:'nar.op',l:'지문 진하기',t:'slider',min:.3,max:1,step:.05},
      {p:'dlg.bold',l:'대사 굵게',t:'toggle'},
      {p:'dlg.bub',l:'말풍선',t:'toggle',if:()=>L==='novel'||L==='ooc'},
      {p:'dlg.bubBg',l:'말풍선 색',t:'color',alpha:true,if:g=>g('dlg.bub')&&(L==='novel'||L==='ooc')},
      {p:'dlg.bubBc',l:'말풍선 테두리',t:'color',if:g=>g('dlg.bub')&&(L==='novel'||L==='ooc')&&!g('dlg.tint')},
      {p:'dlg.bubBw',l:'테두리 두께',t:'slider',min:0,max:8,step:.5,u:'px',if:g=>g('dlg.bub')&&(L==='novel'||L==='ooc')},
      {p:'dlg.tint',l:'테두리를 캐릭터 색으로',t:'toggle',if:g=>g('dlg.bub')&&L==='ooc'},
    ],ovGet,ovSet,g.body);
    p.appendChild(g);
  }
  if(L==='chat'){
    const g=UI.grp('채팅 화면');
    const row=el('div','chips');
    Object.keys(CHAT_SKINS).forEach(function(k){
      const s=CHAT_SKINS[k], c=el('button','chip','<i></i>'+esc(s.n)); $('i',c).style.background='linear-gradient(135deg,'+s.bg+' 50%,'+s.meBg+' 50%)';
      on(c,'click',()=>applyChatSkin(k));
      row.appendChild(c);
    });
    g.body.appendChild(row);
    UI.form([
      {t:'h',l:'보이기'},
      {p:'chat.status',l:'상태 표시줄',t:'toggle'},{p:'chat.top',l:'대화방 이름 줄',t:'toggle'},{p:'chat.input',l:'입력 칸',t:'toggle'},{p:'chat.time',l:'보낸 시각',t:'toggle'},
      {p:'chat.title',l:'방 이름',t:'text',ph:'비우면 상대 이름'},{p:'chat.date',l:'날짜 띠',t:'text',ph:'예: 2026년 12월 1일 화요일'},{p:'chat.clock',l:'시계',t:'text'},
      {t:'h',l:'색'},
      {p:'chat.meBg',l:'내 말풍선',t:'color'},{p:'chat.meC',l:'내 글자',t:'color'},{p:'chat.youBg',l:'상대 말풍선',t:'color'},{p:'chat.youC',l:'상대 글자',t:'color'},
      {p:'bg.color',l:'바탕',t:'color'},{p:'chat.barBg',l:'윗줄 바탕',t:'color'},{p:'chat.r',l:'말풍선 둥글기',t:'slider',min:0,max:1.6,step:.05,u:'em'}
    ],ovGet,ovSet,g.body);
    p.appendChild(g);
  }
  if(L==='memo'){
    const g=UI.grp('메모 화면');
    const row=el('div','chips');
    Object.keys(MEMO_SKINS).forEach(function(k){
      const s=MEMO_SKINS[k], c=el('button','chip','<i></i>'+esc(s.n)); $('i',c).style.background='linear-gradient(135deg,'+s.bg+' 50%,'+s.acc+' 50%)';
      on(c,'click',()=>applyMemoSkin(k));
      row.appendChild(c);
    });
    g.body.appendChild(row);
    UI.form([{p:'memo.status',l:'상태 표시줄',t:'toggle'},{p:'memo.clock',l:'시각',t:'text',ph:'9:41',if:g=>g('memo.status')},{p:'memo.top',l:'윗줄',t:'toggle'},{p:'memo.home',l:'홈 막대',t:'toggle'},{p:'memo.date',l:'날짜',t:'toggle'},{p:'memo.head',l:'제목',t:'text',ph:'비우면 글 제목'},{p:'memo.when',l:'날짜 글',t:'text',ph:'비우면 지금 시각',if:g=>g('memo.date')},
      {p:'memo.tag',l:'꼬리표',t:'text',ph:'예: 일기'},{p:'memo.acc',l:'강조 색',t:'color'}],ovGet,ovSet,g.body);
    p.appendChild(g);
  }
  if(th.bg.type==='grad'||th.bg.type==='solid'){
    const gb=UI.grp('배경',{fold:true,key:'qbg',open:th.bg.type==='grad'});
    UI.form([
      {p:'bg.type',l:'종류',t:'seg',opts:[['solid','단색'],['grad','그라데이션']]},
      {p:'bg.color',l:'색',t:'color',extra:extra,if:g=>g('bg.type')==='solid'},
      {p:'bg.grad',l:'색 (막대를 누르면 중간색)',t:'grad',if:g=>g('bg.type')==='grad'},
      {p:'bg.grad.angle',l:'각도',t:'slider',min:0,max:360,step:1,u:'°',if:g=>g('bg.type')==='grad'}
    ],ovGet,ovSet,gb.body);
    p.appendChild(gb);
  }
  const g2=UI.grp('글자');
  UI.form([
    {p:'text.font',l:'글꼴',t:'font'},
    {p:'text.size',l:'크기',t:'slider',min:10,max:80,step:1,u:'px'},
    {p:'text.lh',l:'줄 간격',t:'slider',min:1,max:3,step:.05},
    {p:'text.ls',l:'자간',t:'slider',min:-.1,max:.3,step:.005,u:'em'},
    {p:'text.pgap',l:'문단 간격',t:'slider',min:0,max:3,step:.05,u:'em'},
    {p:'text.align',l:'정렬',t:'seg',opts:[['left','왼쪽'],['center','가운데'],['right','오른쪽'],['justify','양쪽']]},
    {p:'text.color',l:'글자 색',t:'color',extra:extra},
    {p:'sp.nameFont',l:'이름 글꼴',t:'font',inherit:'본문과 같게',if:()=>th.sp.name}
  ],ovGet,ovSet,g2.body);
  p.appendChild(g2);

  const g3=UI.grp('강조 기호 ( * ~ _ = # )',{fold:true,key:'md'});
  g3.body.appendChild(el('div','hint','<code>**굵게**</code> <code>*기울임*</code> <code>~~취소선~~</code> <code>__밑줄__</code> <code>~~~물결~~~</code> <code>==형광==</code> <code># 제목</code>')).style.marginBottom='6px';
  UI.form([
    {p:'md.mode',l:'기호',t:'seg',opts:[['style','모양 입히기'],['strip','기호만 지우기'],['raw','기호 그대로']],stack:true},
    {p:'md.b',l:'굵게',t:'toggle',if:g=>g('md.mode')==='style'},{p:'md.i',l:'기울임',t:'toggle',if:g=>g('md.mode')==='style'},
    {p:'md.s',l:'취소선',t:'toggle',if:g=>g('md.mode')==='style'},{p:'md.u',l:'밑줄',t:'toggle',if:g=>g('md.mode')==='style'},
    {p:'md.wv',l:'물결 밑줄',t:'toggle',if:g=>g('md.mode')==='style'},{p:'md.hl',l:'형광',t:'toggle',if:g=>g('md.mode')==='style'}
  ],ovGet,ovSet,g3.body);
  p.appendChild(g3);

  const g4=UI.grp('가리기 · 형광펜',{fold:true,key:'mask'});
  UI.form([
    {p:'mask.kind',l:'가리기',t:'seg',opts:[['blur','흐리게'],['bar','막대'],['tint','비우기']]},
    {p:'mask.color',l:'가리기 색',t:'color',if:g=>g('mask.kind')!=='tint'},
    {p:'hl.op',l:'형광펜 진하기',t:'slider',min:.15,max:1,step:.05}
  ],ovGet,ovSet,g4.body);
  p.appendChild(g4);

  const g6=UI.grp('아스키아트 입력',{fold:true,key:'art',open:th.art.on});
  const ach=el('div','chips'); ach.style.marginBottom='6px';
  [['','없음']].concat(ART_NAMES).forEach(function(a){
    const onx=a[0]?(th.art.on&&!th.art.text&&th.art.preset===a[0]):!th.art.on;
    const c=el('button','chip'+(onx?' on':''),esc(a[1]));
    on(c,'click',()=>{ if(!a[0]) ovSet('art.on',false); else { ovSet('art.on',true); ovSet('art.text',''); ovSet('art.preset',a[0]); } paneStyle(); });
    ach.appendChild(c);
  });
  g6.body.appendChild(ach);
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
  g6.body.appendChild(ta);
  UI.form([
    {p:'art.x',l:'가로 자리',t:'slider',min:0,max:100,step:1,u:'%',if:g=>g('art.on')},
    {p:'art.y',l:'세로 자리',t:'slider',min:0,max:100,step:1,u:'%',if:g=>g('art.on')},
    {p:'art.size',l:'크기',t:'slider',min:6,max:80,step:1,u:'px',if:g=>g('art.on')},
    {p:'art.rot',l:'각도',t:'slider',min:-45,max:45,step:1,u:'°',if:g=>g('art.on')},
    {p:'art.op',l:'진하기',t:'slider',min:.03,max:1,step:.01,if:g=>g('art.on')},
    {p:'art.color',l:'색',t:'color',empty:true,extra:extra,if:g=>g('art.on')}],ovGet,ovSet,g6.body);
  if(th.art.on){
    const ar=el('div','row wrap'); ar.style.marginTop='4px';
    [['가운데',50,50],['위',50,22],['아래',50,78],['왼쪽',24,50],['오른쪽',76,50]].forEach(q=>ar.appendChild(UI.btn(q[0],()=>{ ovSet('art.x',q[1]); ovSet('art.y',q[2]); paneStyle(); },'ghost')));
    g6.body.appendChild(ar);
  }
  p.appendChild(g6);

  if(th.term&&(th.term.on||th.term.frame||Themes.base(S.doc.theme).term)){
    const gt=UI.grp('PC통신 화면');
    UI.form([
      {p:'term.win',l:'바깥 창 (테두리)',t:'toggle'},
      {p:'term.app',l:'창 이름',t:'text',ph:'비우면 글 제목',if:g=>g('term.win')},
      {p:'term.frame',l:'안쪽 테두리',t:'toggle'},
      {p:'term.on',l:'윗줄 · 명령줄',t:'toggle'},
      {p:'term.title',l:'안쪽 테두리 제목',t:'text',ph:'비우면 글 제목'},
      {p:'term.head',l:'윗줄 왼쪽',t:'text',ph:'{캐릭터} | {제작자}',if:g=>g('term.on')},
      {p:'term.right',l:'윗줄 오른쪽',t:'text',if:g=>g('term.on')},
      {p:'term.status',l:'명령줄',t:'text',if:g=>g('term.on')},
      {p:'term.prompt',l:'입력줄',t:'text',if:g=>g('term.on')}
    ],ovGet,ovSet,gt.body);
    p.appendChild(gt);
  }
  if(th.layout==='log'){
    const gl=UI.grp('대화 내역');
    UI.form([{p:'log.rule',l:'가로줄',t:'seg',opts:[['turn','응답마다'],['line','대사마다']]}],ovGet,ovSet,gl.body);
    gl.body.appendChild(el('div','hint','응답마다: 말하는 사람이 바뀔 때만 이름 줄 · 대사마다: 대사가 나올 때마다 이름 줄'));
    p.appendChild(gl);
  }
  const g5=UI.grp('제목 · 서명',{fold:true,key:'title',open:th.title.show||th.sign.show});
  g5.body.appendChild(UI.fld('제작자 (내 이름)',UI.text(Settings.author||'',v=>{ Set_.set('author',v.trim()); scheduleRender(); },{ph:'예: 몽몽'}),
    {hint:'서명의 {캐릭터}는 글에서 읽은 이름, {제작자}는 이 이름으로 채워집니다. 비어 있는 쪽은 빠지고, 둘 다 비면 서명이 안 들어갑니다.'}));
  UI.form([
    {p:'title.show',l:'제목',t:'toggle'},{p:'title.text',l:'제목 글',t:'text',ph:'{제목} = 위 제목 칸',if:g=>g('title.show')},
    {p:'sign.show',l:'서명',t:'toggle'},{p:'sign.text',l:'서명 글',t:'text',ph:'{캐릭터} | {제작자}',if:g=>g('sign.show')},
    {p:'sign.pos',l:'서명 자리',t:'seg',opts:[['br','오른쪽 아래'],['bc','가운데 아래'],['bl','왼쪽 아래'],['tr','오른쪽 위']],if:g=>g('sign.show'),stack:true}
  ],ovGet,ovSet,g5.body);
  p.appendChild(g5);
}

/* ---------- 설정 ---------- */
function paneSettings(){
  const p=$('#paneSettings'); if(!p) return;
  const keep=$('#railScroll').scrollTop;
  p.innerHTML='';
  /* 캐릭터 */
  const g=UI.grp('캐릭터 · 프로필<span class="sp"></span>');
  g.body.appendChild(el('p','grp-d','이름(또는 다른 이름)이 글에 화자로 나오면 이 사진과 색이 자동으로 들어갑니다. <b>나</b>로 정하면 채팅 · 스레드에서 오른쪽에 섭니다.'));
  const list=el('div','clist');
  Chars.list().forEach(function(c){
    const it=el('div','citem');
    const av=el('button','av'); av.style.background=c.color||tintFor(c.name);
    if(c.avatar&&Assets.url(c.avatar)) av.innerHTML='<img alt="" src="'+Assets.url(c.avatar)+'">'; else av.textContent=initials(c.name||'?');
    av.title='프로필 사진 바꾸기';
    on(av,'click',async()=>{ const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,title:(c.name||'캐릭터')+' 프로필 사진'}); if(!id) return; c.avatar=id; await Chars.save(c); paneSettings(); scheduleRender(); });
    it.appendChild(av);
    const mid=el('div','mid');
    const nm=UI.text(c.name,v=>{ c.name=v.trim(); Chars.save(c); scheduleRender(); paneContentList(); },{ph:'이름'});
    const al=UI.text((c.aliases||[]).join(', '),v=>{ c.aliases=v.split(/[,，]/).map(x=>x.trim()).filter(Boolean); Chars.save(c); scheduleRender(); },{ph:'다른 이름 (쉼표로)'});
    mid.appendChild(nm); mid.appendChild(al);
    const r=el('div','row');
    r.appendChild(UI.seg([['char','캐릭터'],['user','나']],c.role||'char',v=>{ c.role=v; Chars.save(c); scheduleRender(); }));
    r.appendChild(el('span','sp'));
    r.appendChild(UI.color(c.color&&TINTS.indexOf(c.color)<0?c.color:'',v=>{ c.color=v; Chars.save(c); scheduleRender(); },{allowEmpty:true}));
    mid.appendChild(r);
    it.appendChild(mid);
    const x=el('button','btn ico','✕'); x.title='지우기';
    on(x,'click',async()=>{ if(await Modal.confirm('캐릭터 지우기',(c.name||'이 캐릭터')+'를 지웁니다.','지우기')){ await Chars.remove(c.id); paneSettings(); scheduleRender(); } });
    it.appendChild(x);
    list.appendChild(it);
  });
  g.body.appendChild(list);
  const add=el('div','row'); add.style.marginTop='8px';
  add.appendChild(UI.btn('＋ 캐릭터 더하기',()=>{ Chars.add({name:'새 캐릭터'}); paneSettings(); },'ghost'));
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
    Lib[kind].forEach(function(id){ const u=Assets.url(id); if(!u) return; const b=el('button'); b.innerHTML='<img alt="" src="'+u+'"><span class="x">✕</span>'; on($('.x',b),'click',()=>{ Lib.remove(kind,id); paneSettings(); }); grid.appendChild(b); });
    gp.body.appendChild(grid);
  });
  p.appendChild(gp);

  /* 저장 */
  const gs=UI.grp('저장');
  gs.body.appendChild(UI.fld('PNG 배율',UI.seg([[1,'1×'],[2,'2×'],[3,'3×']],Settings.scale,v=>Set_.set('scale',+v))));
  gs.body.appendChild(UI.fld('기본 테마',UI.select(Themes.all().map(t=>({v:t.id,l:t.name})),Settings.defaultTheme,v=>{ Set_.set('defaultTheme',v); paneTheme(); })));
  p.appendChild(gs);

  /* 글꼴 */
  const gf=UI.grp('글꼴',{fold:true,key:'fonts'});
  gf.body.appendChild(el('p','grp-d','자주 쓰는 글꼴을 미리 넣어 두었습니다. 필요한 글자 조각만 받아 오므로 가볍습니다. 직접 올린 글꼴은 이 기기(와 백업)에 저장됩니다.'));
  Fonts.options().forEach(function(o){
    if(o.g==='기기') return;
    const f=Fonts.byKey[o.v]; Fonts.ensure(o.v);
    const it=el('div','font-item'); it.style.marginBottom='4px';
    const pv=el('span','pv'); pv.textContent=o.l+' — 다람쥐 헌 쳇바퀴에 타고파'; pv.style.fontFamily=Fonts.stack(o.v);
    it.appendChild(pv); it.appendChild(el('small',null,esc(o.g)));
    if(f.user){ const x=el('button','btn ico','✕'); on(x,'click',async()=>{ await Fonts.removeUser(o.v); paneSettings(); }); it.appendChild(x); }
    gf.body.appendChild(it);
  });
  const fr=el('div','row wrap'); fr.style.marginTop='8px';
  fr.appendChild(UI.btn('＋ 글꼴 올리기',async()=>{ const f=await pickFile('.ttf,.otf,.woff,.woff2'); if(!f) return; busy(true,'글꼴을 읽는 중…'); try{ await Fonts.addFile(f); toast('글꼴을 올렸습니다'); paneSettings(); paneStyle(); }catch(e){ toast(e.message||'글꼴을 읽지 못했습니다','warn'); } finally{ busy(false); } }));
  fr.appendChild(UI.btn('글꼴 저작권 보기',()=>showLicenses()));
  gf.body.appendChild(fr);
  p.appendChild(gf);

  /* 백업 */
  p.appendChild(Backup.pane());
  /* 확장앱 */
  p.appendChild(extPane());
  /* 화면 */
  const gu=UI.grp('앱 화면',{fold:true,key:'app'});
  gu.body.appendChild(UI.fld('어두운 화면',UI.toggle(document.documentElement.classList.contains('dark'),v=>setDark(v))));
  gu.body.appendChild(el('div','hint','몽몽업 '+VERSION));
  p.appendChild(gu);
  $('#railScroll').scrollTop=keep;
}
function showLicenses(){
  const b=el('div','help-b');
  b.appendChild(el('p','hint','몽몽업에 미리 넣어 둔 글꼴과 저작권입니다. 글꼴은 웹에서 빨리 쓰도록 글자 범위별 조각(woff2)으로 나눠 두었고, 글꼴 파일 자체를 팔거나 나눠 주는 용도로는 쓸 수 없습니다. 만든 발췌 이미지는 자유롭게 쓰셔도 됩니다.'));
  const seen={};
  Fonts.list.forEach(function(f){
    const L=f.license||{}; const key=L.name+L.holder;
    const d=el('div','lic');
    d.innerHTML='<b>'+esc(f.label)+'</b> — '+esc(L.name||'')+'<br>'+esc(L.holder||'')+(L.note?'<br><span class="hint">'+esc(L.note)+'</span>':'')+(L.url?'<br><a href="'+esc(L.url)+'" target="_blank" rel="noopener">'+esc(L.url)+'</a>':'');
    b.appendChild(d); seen[key]=1;
  });
  b.appendChild(el('p','hint','SIL Open Font License 1.1 전문: https://openfontlicense.org — 글꼴을 다시 배포할 때는 이 표기를 함께 남겨 주세요.')).style.marginTop='10px';
  Modal.open({title:'글꼴 저작권',body:b,buttons:[{t:'닫기',pri:true}]});
}
function setDark(v){ document.documentElement.classList.toggle('dark',v); try{ localStorage.setItem('mm.dark',v?'1':'0'); }catch(e){} }
