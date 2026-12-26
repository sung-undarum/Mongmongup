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
