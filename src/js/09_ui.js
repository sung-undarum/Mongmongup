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
