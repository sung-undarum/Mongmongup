/* ============================================================
   PREVIEW — 무대: 미리보기 · 손잡이 · 나누기 · 마크 · 아래 막대
   ============================================================ */
const Preview={
  scale:1, page:null, wrap:null, ovl:null, th:null, lastSig:'',
  render:function(){
    const host=$('#pageHost'); if(!host) return;
    if(typeof MarkBar!=='undefined'&&MarkBar.el&&!this.drag&&!MarkBar.keep) MarkBar.hide();
    const doc=S.doc;
    const bb=$('#bgBar'); if(bb&&bb.hidden===!!doc.raw.trim()) bgBar();
    else if(bb&&!bb.hidden){ const rs=$('.reset',bb), m=themeTouched(doc,doc.theme); if(!!rs!==m) bgBar(); }
    /* 끄는 중(사진 창 · 테마 글상자)일 때만 장만 바꿔 끼운다 — 글 옮기기 중에는 손잡이도 새 장에 맞춰 다시 만든다 */
    const dragging=this.drag&&!S.ui.rgn&&this.page&&this.wrap&&this.wrap.parentNode===host;
    if(!dragging){ host.innerHTML=''; this.page=null; }
    if(!doc.raw.trim()){ host.innerHTML=''; this.page=null; this.drag=null; this.empty(host); this.under(); return; }
    let th=TH();
    if(S.ui.split) th=merge(th,{page:{h:0}});
    this.th=th;
    const r=renderDoc(doc,th,{one:S.ui.split,only:S.ui.split?0:S.page,markEdit:!!S.ui.mark});
    S.pages=r.count;
    if(S.page>=S.pages){ S.page=S.pages-1; return this.render(); }
    const page=r.pages[0]; if(!page) return;
    if(dragging){
      this.wrap.replaceChild(page,this.page); this.page=page; this.ctx=r.ctx;
      placeRegion(page);
      this.fit(); if(this.drag.update) this.drag.update(); return;
    }
    this.page=page; this.ctx=r.ctx;
    const wrap=el('div','pagewrap'); wrap.appendChild(page);
    const ovl=el('div','ovl');
    host.appendChild(wrap); host.appendChild(ovl);
    this.wrap=wrap; this.ovl=ovl;
    this.under();
    placeRegion(page);
    this.fit();
    this.overlays();
    Fonts.load(fontKeys(th),page.textContent).then(()=>{ if(this.page===page){ placeRegion(page); this.fit(); this.overlays(); } });
    $$('img',page).forEach(im=>{ if(!im.complete) im.onload=()=>{ if(this.page===page){ this.fit(); this.overlays(); } }; });
  },
  empty:function(host){
    const d=el('div','empty-stage');
    d.innerHTML='<div class="big">발췌할 글을 붙여넣으세요</div>AI 채팅에서 긁어 온 대화 · 지문 · HTML 을 왼쪽 <b>내용</b> 칸에 넣으면 기본 테마로 바로 그려집니다.<br><br>';
    const row=el('div','row'); row.style.justifyContent='center';
    row.appendChild(UI.btn(ico('paste')+'붙여넣기',()=>pasteFromClipboard(),'primary'));
    row.appendChild(UI.btn('예시로 보기',()=>loadSample(),'ghost'));
    d.appendChild(row);
    host.style.width=''; host.style.height='';
    host.appendChild(d);
  },
  fit:function(){
    const page=this.page; if(!page) return;
    const vp=$('#viewport'), host=$('#pageHost');
    const pw=page.offsetWidth, ph=page.offsetHeight;
    const mobile=innerWidth<=860;
    const cs=getComputedStyle(vp);
    const aw=vp.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    const ub=$('#underbar'), ubh=ub&&vp.contains(ub)?ub.offsetHeight:0;
    const ah=vp.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-ubh;
    let s=Math.min(1,aw/pw);
    if(ph*s>ah&&ph/pw<2.2) s=Math.min(s,ah/ph);
    s=Math.max(.05,s);
    this.fitScale=s;
    if(S.ui.zoom) s=S.ui.zoom;
    if(this.drag&&this.drag.keepScale&&this.scale) s=this.scale;
    this.scale=s;
    this.wrap.style.transform='scale('+s+')'; this.wrap.style.transformOrigin='0 0'; this.wrap.style.width=pw+'px';
    host.style.width=Math.floor(pw*s)+'px'; host.style.height=Math.floor(ph*s)+'px';
    this.ovl.style.width=host.style.width; this.ovl.style.height=host.style.height;
    this.zoomUi();
    this.zbPlace();
  },
  /* 넓은 화면의 배율 막대: 미리보기 장 바로 아래 (보이는 칸 안으로, 도구함과 겹치지 않게) */
  zbPlace:function(){
    this.ubAvoid();
    const zb=this._zb||(this._zb=$('#zoomBar')), stg=$('#stage'), host=$('#pageHost');
    if(!zb||!stg||!host||zb.parentNode!==stg||zb.hidden) return;
    const sr=stg.getBoundingClientRect(), hr=host.getBoundingClientRect(), vp=$('#viewport').getBoundingClientRect();
    const dock=$('#toolDock'), dr=dock&&dock.offsetHeight?dock.getBoundingClientRect():null;
    let top=hr.bottom-sr.top+10;
    /* 미리보기 아래 화자 칩 줄과 겹치면 그 줄 아래로 */
    const ub=$('#underbar'), zl=sr.right-12-zb.offsetWidth;
    if(ub&&ub.children.length){
      let T=1e9,Rr=-1e9,B=-1e9;
      Array.prototype.forEach.call(ub.querySelectorAll('*'),function(n){
        if(n.children.length) return;
        const q=n.getBoundingClientRect(); if(!q.width||!q.height) return;
        T=Math.min(T,q.top); Rr=Math.max(Rr,q.right); B=Math.max(B,q.bottom);
      });
      if(Rr>zl-6&&B>sr.top+top-2&&T<sr.top+top+zb.offsetHeight+2) top=B-sr.top+8;
    }
    const minTop=dr?dr.bottom-sr.top+8:8, maxTop=Math.min(vp.bottom,sr.bottom)-sr.top-zb.offsetHeight-8;
    top=Math.max(minTop,Math.min(top,maxTop));
    zb.style.top=Math.round(top)+'px';
  },
  /* 폰: 미리보기 아래 화자 칩 줄이 바닥의 배율 줄과 겹치지 않게 — 칩 줄을 그 왼쪽까지만 */
  ubAvoid:function(){
    const u=$('#underbar'), zr=$('#zoomRow'); if(!u||!zr) return;
    let pr='';
    if(innerWidth<=860){
      const r=zr.getBoundingClientRect();
      if(r.width){ const need=Math.ceil(u.getBoundingClientRect().right-(r.left-8)); if(need>0) pr=need+'px'; }
    }
    if(u.style.paddingRight!==pr) u.style.paddingRight=pr;
  },
  /* 배율: 슬라이더 · − + · 맞춤 (넓은 화면은 왼쪽 아래, 폰은 미리보기 아래) */
  zoomUi:function(){
    const z=this._zb||(this._zb=$('#zoomBar')); if(!z) return;
    const pct=Math.round((this.scale||1)*100);
    if(z._pct===pct&&z.childNodes.length&&z._fit===!S.ui.zoom) return;
    z._pct=pct; z._fit=!S.ui.zoom;
    if(z._dragging){ const v=$('.zv',z); if(v) v.textContent=pct+'%'; return; }
    z.innerHTML='';
    const hp=$('#histPill');
    if(!this.page){ z.hidden=true; if(hp) hp.hidden=true; return; }
    z.hidden=false; if(hp) hp.hidden=innerWidth>860;
    const set=v=>{ S.ui.zoom=clamp(Math.round(v)/100,.1,3); Preview.fit(); Preview.overlays(); };
    const mn=el('button','zb',gico('minus','−')); mn.title='작게'; on(mn,'click',()=>set(pct-10));
    const tr=el('input','zr'); tr.type='range'; tr.min=10; tr.max=300; tr.step=5; tr.value=pct; tr.setAttribute('aria-label','미리보기 배율');
    on(tr,'input',()=>{ z._dragging=true; set(+tr.value); });
    on(tr,'change',()=>{ z._dragging=false; z._pct=-1; Preview.zoomUi(); });
    const pl=el('button','zb',gico('plus','+')); pl.title='크게'; on(pl,'click',()=>set(pct+10));
    const v=el('span','zv',pct+'%');
    const fit=el('button','zf'+(S.ui.zoom?'':' on'),'맞춤'); fit.title='화면에 맞추기'; on(fit,'click',()=>{ S.ui.zoom=null; Preview.fit(); Preview.overlays(); });
    if(innerWidth<=860){
      /* 폰: − 배율 + — 배율 글자를 누르면 맞춤 */
      const vb=el('button','zv'+(S.ui.zoom?'':' fit'),pct+'%'); vb.title='누르면 화면에 맞춤'; on(vb,'click',()=>{ S.ui.zoom=null; Preview.fit(); Preview.overlays(); });
      [pl,vb,mn].forEach(n=>z.appendChild(n)); z.classList.add('mini'); return;
    }
    z.classList.remove('mini');
    [mn,tr,pl,v,fit].forEach(n=>z.appendChild(n));
  },
  /* 페이지 좌표 사각형 (요소) */
  rectOf:function(n){
    const pr=this.page.getBoundingClientRect(), r=n.getBoundingClientRect(), s=this.scale;
    return {x:(r.left-pr.left)/s,y:(r.top-pr.top)/s,w:r.width/s,h:r.height/s};
  },
  toPage:function(cx,cy){ const pr=this.page.getBoundingClientRect(); return {x:(cx-pr.left)/this.scale,y:(cy-pr.top)/this.scale}; },
  place:function(n,x,y,w,h){ const s=this.scale; n.style.left=(x*s)+'px'; n.style.top=(y*s)+'px'; if(w!=null) n.style.width=(w*s)+'px'; if(h!=null) n.style.height=(h*s)+'px'; },
  overlays:function(){
    const o=this.ovl; if(!o||!this.page) return;
    /* 글상자를 끌거나 폭을 바꾸는 손가락이 아직 닿아 있으면 그 손잡이를 다시 만들지 않는다 (끊기지 않게) */
    if(S.ui.rgn&&(this._rz||this._rgnSt)&&o.querySelector('.rgn-edit')) return;
    o.innerHTML='';
    const pw=this.page.offsetWidth, ph=this.page.offsetHeight;
    if(S.ui.guide||S.ui.editTheme&&S.ui.guide!==false&&S.ui.guideAuto) this.guides();
    if(S.ui.split){ this.cuts(); return; }
    if(S.ui.mark) return;
    document.body.classList.toggle('m-edit',!!(S.ui.pageEdit||S.ui.panel||S.ui.rgn));
    if(S.ui.pageEdit){ this.pageEdit(); return; }
    if(S.ui.colEdit&&!(+TH().text.cols>1&&/^(prose|log)$/.test(TH().layout))) S.ui.colEdit=false;
    if(S.ui.colEdit){ this.colEdit(o); return; }
    if(S.ui.inl){ this.inlEdit(); return; }
    if(S.ui.rgn){ this.rgnEdit(); return; }
    if(S.ui.ttl){ this.ttlEdit(); return; }
    const busyEdit=S.ui.panel||S.ui.sel;
    /* 모서리 + : 사진 창 더하기 — ‘사진 추가’를 눌렀을 때만 */
    if(!busyEdit&&S.ui.addPhoto&&!S.ui.addInl){
      [['top',pw/2,0],['bottom',pw/2,ph],['left',0,ph/2],['right',pw,ph/2]].forEach(function(e){
        const b=el('button','edge-add',gico('plus','+')); b.title={top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'}[e[0]]+'에 사진 창 더하기';
        const off=(innerWidth<=860?4:22)/Preview.scale;
        const x=e[1]+(e[0]==='left'?-off:e[0]==='right'?off:0), y=e[2]+(e[0]==='top'?-off:e[0]==='bottom'?off:0);
        b.style.left=(x*Preview.scale-14)+'px'; b.style.top=(y*Preview.scale-14)+'px';
        on(b,'click',()=>addPanel(e[0]));
        o.appendChild(b);
      });
    }
    /* 빈 사진 자리 */
    $$('[data-empty]',this.page).forEach(function(n){
      if(S.ui.panel) return;
      const r=Preview.rectOf(n), b=el('button','tool','<svg viewBox="0 0 24 24">'+ICONS.img+'</svg>사진 고르기');
      b.style.position='absolute';
      o.appendChild(b);
      const bw=b.offsetWidth, bh=b.offsetHeight;
      if(n.getAttribute('data-slot')){
        /* 배경 사진은 글 위를 가리지 않게 오른쪽 위 모서리에 */
        b.style.left=Math.max(4,(r.x+r.w)*Preview.scale-bw-10)+'px'; b.style.top=Math.max(4,r.y*Preview.scale+10)+'px';
      }else{
        b.style.left=Math.max(4,(r.x+r.w/2)*Preview.scale-bw/2)+'px'; b.style.top=Math.max(4,(r.y+r.h/2)*Preview.scale-bh/2)+'px';
      }
      on(b,'click',()=>choosePhoto(n.getAttribute('data-slot')?'slot:bg':n.getAttribute('data-panel')));
    });
    if(!busyEdit&&S.ui.addPhoto){
      if(S.ui.addInl) this.inlAdds(o); else this.inlStart(o,pw,ph);
      this.inlBars(o);
    }
    if(S.ui.panel) this.panelEdit();
    if(S.ui.sel) this.handles();
    if(S.ui.editTheme&&!S.ui.sel&&!S.ui.panel) this.boxDrag();
    this.overflow();
  },
  /* 여러 단(2단 펼침 등): 단을 끊을 자리 — 문단 사이마다 ‘여기서 다음 단’, 끊은 자리를 다시 누르면 풀린다.
     이 장에서 끊을 수 있는 곳은 단 수 - 1 곳 (2단이면 한 곳 — 다른 자리를 누르면 그리로 옮긴다) */
  colEdit:function(o){
    const pg=this.page, sc=Preview.scale, cols=+TH().text.cols||2;
    const flow=$('.mm-flow.cols',pg);
    const rows=[];
    if(flow) Array.prototype.forEach.call(flow.children,function(n){
      const k=n.getAttribute('data-k'); if(!k) return;
      const r=Preview.rectOf(n), p=rows[rows.length-1];
      if(p&&p.k===k){ p.b=Math.max(p.b,r.y+r.h); return; }
      rows.push({k:k,n:n,x:r.x,w:r.w,t:r.y,b:r.y+r.h});
    });
    const keys=rows.map(r=>r.k), br=(S.doc.colBr||[]).filter(k=>keys.indexOf(k)>=0);
    const setBr=function(next){
      change(function(d){ const other=(d.colBr||[]).filter(k=>keys.indexOf(k)<0); const all=other.concat(next); if(all.length) d.colBr=all; else delete d.colBr; });
      bgBar();
    };
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1], c=rows[j];
      const forced=c.n.getAttribute('data-colbr')==='1', newCol=c.x>a.x+10;
      const y=newCol?c.t-12:(a.b+c.t)/2;
      /* 작은 화면에서 문단마다 큰 알약이 겹치지 않게: 평소엔 줄 끝 작은 점만, 끊은 자리 · 지금 넘어가는 자리만 글씨 */
      const g=el('button','col-gap'+(forced?' on':newCol?' auto':' dot'),'<i></i><b>'+(forced?'여기서 다음 단 ✕':newCol?'지금 여기서 넘어감':'')+'</b>');
      g.title=forced?'누르면 이 자리 끊기를 풀어요 (고르게 나눔)':'이 문단부터 다음 단으로';
      g.style.left=(c.x*sc)+'px'; g.style.width=(c.w*sc)+'px'; g.style.top=(y*sc-(forced||newCol?12:8))+'px';
      on(g,'click',function(){
        if(forced){ setBr(br.filter(k=>k!==c.k)); return; }
        let nb=br.filter(k=>k!==c.k);
        while(nb.length>=cols-1){   /* 끊을 곳이 꽉 찼으면 가장 가까운 끊기를 옮긴다 */
          const ci=keys.indexOf(c.k); let bi=0, bd=1e9;
          nb.forEach((k,i)=>{ const dd=Math.abs(keys.indexOf(k)-ci); if(dd<bd){ bd=dd; bi=i; } });
          nb.splice(bi,1);
        }
        nb.push(c.k); nb.sort((x,y)=>keys.indexOf(x)-keys.indexOf(y));
        setBr(nb);
      });
      o.appendChild(g);
    }
    const bar=el('div','pnl-bar col-bar');
    bar.appendChild(el('span','pnl-hint',flow&&rows.length>1?(br.length?'이 장: 직접 끊음 '+br.length+'곳':'이 장: 고르게 나눔')+' — 문단 사이 ＋ 를 누르세요':'이 장은 나눌 문단이 없어요'));
    const au=el('button',null,'고르게'); au.title='이 장의 단 끊기를 풀고 자동으로 고르게 나누기'; au.disabled=!br.length;
    on(au,'click',()=>setBr([]));
    const dn=el('button','pri','완료'); on(dn,'click',()=>{ S.ui.colEdit=false; Preview.overlays(); bgBar(); });
    bar.appendChild(au); bar.appendChild(dn);
    o.appendChild(bar);
    bar.style.left=Math.max(6,(pg.offsetWidth*sc-bar.offsetWidth)/2)+'px'; bar.style.top='8px';
    clampBar(bar);
  },
  /* 카톡 · 메모: 글 · 대사 사이마다 ＋ (그 자리에 사진), 넣은 사진에는 ✕ · 폭 */
  /* 사진 추가 첫 단계: 가운데 ‘＋ 문단 내 삽입’ */
  inlStart:function(o,pw,ph){
    const b=el('button','inl-start','<b>＋</b><span>문단 내 삽입</span>');
    b.title='글 · 대사 사이에 사진 넣기';
    o.appendChild(b);
    b.style.left=(pw/2*Preview.scale-b.offsetWidth/2)+'px'; b.style.top=(ph/2*Preview.scale-b.offsetHeight/2)+'px';
    on(b,'click',()=>{ S.ui.addInl=true; Preview.overlays(); toast('문단 사이 ＋ 가로줄을 누르면 그 자리에 사진이 들어갑니다'); });
  },
  /* 둘째 단계: 문단 · 대사 사이마다 ＋ 가로줄 */
  inlAdds:function(o){
    const sc=Preview.scale;
    this.inlGapList().forEach(function(t){
      const g=el('button','inl-gap','<i></i><b>+</b>'); g.title='여기에 사진';
      g.style.left=(t.G.x*sc)+'px'; g.style.width=(t.G.w*sc)+'px'; g.style.top=(t.y*sc-11)+'px';
      on(g,'click',()=>addInline(t.spec));
      o.appendChild(g);
    });
  },
  /* 이 장의 글 · 대사 사이 자리들 [{G:{x,w,flow}, y, spec}] — ‘사진 추가’ 의 ＋ 가로줄과 사진 옮기기가 같이 쓴다.
     skip: 옮기는 중인 글 사이 사진(그 사진은 없는 셈 치고 앞뒤 자리를 잇는다) */
  inlGapList:function(skip){
    const pg=this.page, lastPg=S.page>=S.pages-1, out=[];
    const inl=S.doc.inl||[], byId=id=>inl.find(x=>x.id===id);
    const groups=[], gi=new Map();
    $$('.mm-flow>[data-k]:not(.mm-memo),.mm-flow>[data-inl],.mm-msgs>[data-k],.mm-msgs>[data-inl],.mm-mbody>[data-k],.mm-mbody>[data-inl]',pg).forEach(function(n){
      const id=n.getAttribute('data-inl'); if(id&&id===skip) return;
      const host=n.parentNode;
      if(!gi.has(host)){ const c=Preview.rectOf(host); gi.set(host,groups.length); groups.push({x:c.x,w:c.w,flow:host.classList.contains('mm-flow'),rows:[]}); }
      const G=groups[gi.get(host)], r=Preview.rectOf(n), k=n.getAttribute('data-k');
      const p=G.rows[G.rows.length-1];
      if(k&&p&&p.k===k){ p.b=Math.max(p.b,r.y+r.h); return; }   /* 한 문단(메모)의 여러 줄은 한 덩어리 */
      G.rows.push({k:k,id:id,t:r.y,b:r.y+r.h});
    });
    const before=r=>{ if(r.k) return {at:r.k,pos:'before',first:false}; const x=byId(r.id); return x?{at:x.at,pos:x.pos||'before',beforeId:x.id}:null; };
    const after=r=>{ if(r.k) return {at:r.k,pos:'after',first:false}; const x=byId(r.id); return x?{at:x.at,pos:x.pos||'before',afterId:x.id}:null; };
    const gap=(G,y,spec)=>{ if(spec) out.push({G:G,y:y,spec:spec}); };
    groups.forEach(function(G,i){
      const R=G.rows; if(!R.length) return;
      gap(G,R[0].t-6,i===0&&S.page===0?{at:'@top'}:before(R[0]));
      for(let j=0;j<R.length-1;j++){
        const a=R[j], c=R[j+1];
        let spec;
        if(c.k) spec={at:c.k,pos:'before',first:false};
        else if(a.k) spec={at:a.k,pos:'after',first:true};
        else spec=before(c);
        gap(G,(a.b+c.t)/2,spec);
      }
      gap(G,R[R.length-1].b+6,i===groups.length-1&&lastPg?{at:'@end'}:after(R[R.length-1]));
    });
    return out;
  },
  /* 1.10.6 「옮기기」 손잡이 — 사진 창 · 글 사이 사진을 고쳤을 때(꾹 · 두 번 누르기) 사진 위에. 끌면 다른 자리로(photoMove) */
  pmGrip:function(o,r,kind,id){
    const s=this.scale, g=el('button','pm-grip',ico('move',14)+'<span>옮기기</span>');
    g.title='끌어서 다른 자리로 — 장 가장자리(사진 창) · 문단 사이 · 글 왼쪽/오른쪽 옆';
    o.appendChild(g);
    g.style.left=Math.max(4,(r.x+r.w/2)*s-g.offsetWidth/2)+'px'; g.style.top=Math.max(4,r.y*s+8)+'px';
    on(g,'pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); try{ g.setPointerCapture(e.pointerId); }catch(_){} Preview.photoMove(kind,id,e); });
    on(g,'click',e=>e.stopPropagation());
  },
  /* 1.10.6 사진 옮기기 — 사진 창(장 가장자리) · 글 사이 사진을 끌어 다른 자리로.
     장 가장자리 띠(위 · 아래 · 왼쪽 · 오른쪽) = 사진 창, 본문 = 문단 사이(글 사이 사진) · 글 칸 왼쪽 / 오른쪽 삼분의 일 = 글 옆(글이 사진 옆으로 흐른다).
     끄는 동안은 장을 다시 그리지 않고(drag), 놓을 때 한 번에 바꾼다(되돌리기 한 칸). 놓을 자리가 없거나 손가락을 뺏기면 그대로 */
  photoMove:function(kind,id,e){
    if(this.pm||!this.page) return;
    const src0=kind==='pnl'?(S.doc.panels||[]).find(p=>p.id===id):(S.doc.inl||[]).find(x=>x.id===id);
    /* 나눈 장마다 따로 넣은 사진(pagePh)이 있으면 이 장에 보이는 그 사진 */
    const src=src0&&kind==='pnl'?Object.assign({},src0,{asset:((typeof pagePhoto==='function'&&pagePhoto(S.doc,S.page,id))||{}).asset||src0.asset}):src0;
    if(!src||!src.asset) return;
    const self=this, vp=$('#viewport'), L=TH().layout, flowOk=L!=='chat'&&L!=='memo';
    const pm=this.pm={kind:kind,id:id,pid:e.pointerId,gaps:this.inlGapList(kind==='inl'?id:null),tgt:null};
    const ghost=el('div','pm-ghost'), gim=el('img'); gim.alt=''; gim.src=Assets.url(src.asset); ghost.appendChild(gim);
    const lab=el('span',null,'끌어서 놓을 자리로'); ghost.appendChild(lab); document.body.appendChild(ghost);
    const ind=el('div','pm-ind');
    document.body.classList.add('pm-on');
    this.drag={update:function(){}};
    if(navigator.vibrate) try{ navigator.vibrate(10); }catch(_){}
    const NAME={top:'위 사진 창',bottom:'아래 사진 창',left:'왼쪽 사진 창',right:'오른쪽 사진 창'};
    const target=function(cx,cy){
      const p=self.toPage(cx,cy), pw=self.page.offsetWidth, ph=self.page.offsetHeight;
      const band=Math.max(30/self.scale,Math.min(pw,ph)*.07);
      const dE={top:p.y,bottom:ph-p.y,left:p.x,right:pw-p.x};
      let side='top', m=Infinity; Object.keys(dE).forEach(k=>{ if(dE[k]<m){ m=dE[k]; side=k; } });
      if(m<band) return {kind:'edge',side:side};   /* 장 밖(음수)도 가장 가까운 가장자리 */
      let best=null, bd=Infinity;
      pm.gaps.forEach(function(t){ const G=t.G, ox=p.x<G.x?G.x-p.x:p.x>G.x+G.w?p.x-G.x-G.w:0, d=Math.abs(p.y-t.y)+ox*2; if(d<bd){ bd=d; best=t; } });
      if(!best) return {kind:'edge',side:side};
      let fl='';
      if(flowOk&&best.G.flow){ const rel=(p.x-best.G.x)/Math.max(1,best.G.w); fl=rel<.3?'l':rel>.7?'r':''; }
      return {kind:'gap',spec:best.spec,G:best.G,y:best.y,fl:fl};
    };
    const draw=function(t){
      const o=self.ovl; if(!o) return; if(ind.parentNode!==o) o.appendChild(ind);
      const pw=self.page.offsetWidth, ph=self.page.offsetHeight;
      ind.className='pm-ind';
      if(t.kind==='edge'){
        const k=t.side, sz=(k==='left'||k==='right'?pw:ph)*.18;
        const R=k==='top'?[0,0,pw,sz]:k==='bottom'?[0,ph-sz,pw,sz]:k==='left'?[0,0,sz,ph]:[pw-sz,0,sz,ph];
        self.place(ind,R[0],R[1],R[2],R[3]); lab.textContent=NAME[k];
      }else if(t.fl){
        const w=t.G.w*.4, x=t.fl==='l'?t.G.x:t.G.x+t.G.w-w;
        self.place(ind,x,t.y,w,w*1.3); ind.classList.add('fl'); lab.textContent=t.fl==='l'?'글 왼쪽 옆':'글 오른쪽 옆';
      }else{
        self.place(ind,t.G.x,t.y-2,t.G.w,4); ind.classList.add('line'); lab.textContent='문단 사이';
      }
    };
    const move=function(ev){
      if(ev.pointerId!==pm.pid) return;
      ghost.style.left=(ev.clientX+14)+'px'; ghost.style.top=(ev.clientY+14)+'px';
      /* 미리보기 위 · 아래 끝에 닿으면 조금씩 넘긴다(긴 장) */
      if(vp){ const vr=vp.getBoundingClientRect(); if(ev.clientY<vr.top+44) vp.scrollTop-=14; else if(ev.clientY>vr.bottom-44) vp.scrollTop+=14; }
      pm.tgt=target(ev.clientX,ev.clientY); draw(pm.tgt);
    };
    const tm=function(ev){ if(ev.cancelable) ev.preventDefault(); };   /* 끄는 손가락으로 화면이 밀리지 않게 */
    const finish=function(ev){
      if(ev&&ev.pointerId!==pm.pid) return;
      document.removeEventListener('pointermove',move,true); document.removeEventListener('pointerup',finish,true); document.removeEventListener('pointercancel',finish,true);
      document.removeEventListener('touchmove',tm,{capture:true,passive:false});
      ghost.remove(); ind.remove(); document.body.classList.remove('pm-on');
      self.pm=null; self.drag=null;
      const t=ev&&ev.type==='pointerup'?pm.tgt:null;
      if(t) photoPut({kind:kind,id:id},t); else scheduleRender();
    };
    document.addEventListener('pointermove',move,true); document.addEventListener('pointerup',finish,true); document.addEventListener('pointercancel',finish,true);
    document.addEventListener('touchmove',tm,{capture:true,passive:false});
    move(e);
  },
  /* 넣은 사진: 폭 · 빼기 · 원래 비율 / 아래 손잡이로 높이(잘라 보이기) · 사진을 끌어 보일 곳 */
  /* 글 사이 사진 고치기 (두 번 누르기 · 꾹): 모서리 둥글기 · 폭 · 원래 비율 · 빼기 + 높이 손잡이 · 보일 곳 */
  inlEdit:function(){
    const id=S.ui.inl, o=this.ovl, sc=this.scale, page=this.page;
    const n=$$('[data-inl]',page).find(v=>v.getAttribute('data-inl')===id), x=(S.doc.inl||[]).find(v=>v.id===id);
    if(!n||!x){ S.ui.inl=null; return; }
    const f=$('.mm-inl-f',n)||n, r=this.rectOf(f);
    const box=el('div','pnl-edit inl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    this.inlHandles(o,n,x);
    const set=fn=>change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y) fn(y); });
    const bar=el('div','pnl-bar inl-ebar');
    bar.appendChild(el('span','pnl-hint','모서리'));
    bar.appendChild(UI.slider({min:0,max:120,step:1,value:+x.r||0,def:0,unit:'px',noSteps:true,
      onInput:v=>{ f.style.borderRadius=v+'px'; box.style.borderRadius=(v*sc)+'px'; },
      onChange:v=>set(y=>{ if(v>0) y.r=v; else delete y.r; })}));
    const ws=x.fl?UI.seg([[50,'50%'],[40,'40%'],[30,'30%']],+x.w||40,v=>set(y=>{ y.w=+v; })):UI.seg([[100,'100%'],[75,'75%'],[50,'50%'],[35,'35%']],+x.w||100,v=>set(y=>{ y.w=+v; }));
    ws.title='폭'; bar.appendChild(ws);
    /* 폭 기준: 글 칸 / 글상자 배경까지 (글상자에 배경이 있을 때) */
    if(n.hasAttribute('data-bleed')&&!x.fl){
      const bs=UI.seg([['text','글 칸'],['bg','배경까지']],x.bleed?'bg':'text',v=>set(y=>{ if(v==='bg') y.bleed=true; else delete y.bleed; }));
      bs.title='폭을 글 칸에 맞출지, 글상자 배경 가장자리까지 채울지'; bs.classList.add('inl-bleed'); bar.appendChild(bs);
    }
    if(+x.h>0){ const rb=el('button',null,'원래 비율'); rb.title='자르지 않고 사진 비율대로'; on(rb,'click',()=>set(y=>{ delete y.h; delete y.oy; })); bar.appendChild(rb); }
    /* 자리 옮기기: 문단(대사) 사이를 하나씩 위 · 아래로 */
    const gi=inlGapOf(x), gn=inlGaps().length;
    const up=el('button',null,'↑ 위로'), dn=el('button',null,'↓ 아래로');
    up.title='문단 하나 위로'; dn.title='문단 하나 아래로';
    if(gi<=0) up.disabled=true; if(gi<0||gi>=gn-1) dn.disabled=true;
    on(up,'click',()=>moveInl(id,-1)); on(dn,'click',()=>moveInl(id,1));
    const mv=el('span','inl-move'); mv.appendChild(up); mv.appendChild(dn); bar.appendChild(mv);   /* 둘은 한 묶음 — 줄이 넘어가도 갈라지지 않게 */
    fxButtons(bar,{cur:x.filter||'none',base:'none',rec:x,set:v=>set(y=>{ Object.keys(v).forEach(k=>{ if(v[k]===''||v[k]==null) delete y[k]; else y[k]=v[k]; }); })});
    const fm=el('button',null,'자유이동'); fm.title='스티커처럼 아무 곳에나 끌어 두고 크기 · 회전 조절'; on(fm,'click',()=>inlToSticker(id,r)); bar.appendChild(fm);
    const xb=el('button',null,'빼기'); on(xb,'click',()=>{ S.ui.inl=null; change(d=>{ d.inl=(d.inl||[]).filter(v=>v.id!==id); }); toast('사진을 뺐습니다'); }); bar.appendChild(xb);
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.inl=null; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    this.pmGrip(o,r,'inl',id);   /* 1.10.6 다른 자리로 옮기기 */
    const ph=page.offsetHeight*sc, below=(r.y+r.h)*sc+16, above=r.y*sc-bar.offsetHeight-10;
    bar.style.left=Math.max(4,((page.offsetWidth*sc-bar.offsetWidth)/2))+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    /* 폰: 사진 손잡이 상자 조금 아래 (스크롤하면 따라간다) */
    const hh=$('.inl-hh',o);
    bar._anchor=()=>{ const a=box.getBoundingClientRect(), b=hh?hh.getBoundingClientRect():a; return {left:a.left,right:a.right,top:a.top,bottom:Math.max(a.bottom,b.bottom),width:a.width}; };
    clampBar(bar); barGrip(bar,'inl:'+id);
  },
  /* 높이 손잡이 · 보일 곳 끌기 (사진 하나) */
  inlHandles:function(o,n,x){
    const sc=Preview.scale, id=x.id;
    const im=$('img',n), f=$('.mm-inl-f',n)||n, r=Preview.rectOf(f);
    const set=fn=>change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y) fn(y); });
    if(!im) return;
    const nat=im.naturalWidth?im.naturalHeight/im.naturalWidth:(r.h/Math.max(1,r.w));
    const hh=el('div','inl-hh','<i></i>'); hh.title='끌어서 높이 (위아래를 잘라 보입니다)';
    hh.style.left=((r.x+r.w/2)*sc-22)+'px'; hh.style.top=((r.y+r.h)*sc-9)+'px';
    o.appendChild(hh);
    let hhOn=false;
    on(hh,'pointerdown',function(e){
      e.preventDefault(); e.stopPropagation(); if(hhOn) return; hhOn=true; hh.setPointerCapture(e.pointerId);
      /* 1.10.6 — 손잡이를 만든 때가 아니라 누른 때의 크기로(사진이 그 뒤에 다 읽혀 높이가 달라졌으면 첫 움직임에 튀었다) */
      const r=Preview.rectOf(f);
      const y0=e.clientY, h0=r.h/Math.max(1,r.w), g=slopNew(e); let h=h0;
      const mv=function(ev){
        if(!slopOk(g,ev)) return;
        h=clamp(h0+slopDY(g,ev,y0)/sc/Math.max(1,r.w),.12,3);
        im.style.aspectRatio=String(1/h); im.style.objectFit='cover'; if(!im.style.objectPosition) im.style.objectPosition='50% '+(x.oy==null?50:x.oy)+'%';
        hh.style.top=((r.y+r.w*h)*sc-9)+'px';
      };
      const up=function(ev){
        if(ev&&ev.pointerId!==g.pid) return;
        hh.removeEventListener('pointermove',mv); hh.removeEventListener('pointerup',up); hh.removeEventListener('pointercancel',up); hhOn=false;
        if(ev&&ev.type==='pointercancel'){ if(g.go) scheduleRender(); return; }   /* 처음 모양으로 다시 그림 */
        if(!g.go||Math.abs(h-h0)<.005) return;
        set(y=>{ if(Math.abs(h-nat)<.02){ delete y.h; delete y.oy; } else y.h=Math.round(h*1000)/1000; });
      };
      hh.addEventListener('pointermove',mv); hh.addEventListener('pointerup',up); hh.addEventListener('pointercancel',up);
    });
    if(+x.h>0&&nat>(+x.h)+.01){
      const pan=el('div','inl-pan'); pan.title='끌어서 보일 곳 고르기';
      pan.style.left=(r.x*sc)+'px'; pan.style.top=(r.y*sc)+'px'; pan.style.width=(r.w*sc)+'px'; pan.style.height=(r.h*sc)+'px';
      o.insertBefore(pan,o.firstChild);
      let panOn=false;
      on(pan,'pointerdown',function(e){
        e.preventDefault(); if(panOn) return; panOn=true; pan.setPointerCapture(e.pointerId);
        const r=Preview.rectOf(f);
        const y0=e.clientY, oy0=x.oy==null?50:+x.oy, range=(nat-(+x.h))*r.w*sc, g=slopNew(e); let oy=oy0;
        const mv=function(ev){ if(!slopOk(g,ev)) return; oy=clamp(oy0-slopDY(g,ev,y0)/Math.max(1,range)*100,0,100); im.style.objectPosition='50% '+oy+'%'; };
        const up=function(ev){
          if(ev&&ev.pointerId!==g.pid) return;
          pan.removeEventListener('pointermove',mv); pan.removeEventListener('pointerup',up); pan.removeEventListener('pointercancel',up); panOn=false;
          if(ev&&ev.type==='pointercancel'){ im.style.objectPosition='50% '+oy0+'%'; return; }
          if(g.go&&Math.abs(oy-oy0)>.5) set(y=>{ y.oy=Math.round(oy*10)/10; });
        };
        pan.addEventListener('pointermove',mv); pan.addEventListener('pointerup',up); pan.addEventListener('pointercancel',up);
      });
    }
  },
  inlBars:function(o){
    const pg=this.page, sc=Preview.scale, inl=S.doc.inl||[];
    $$('[data-inl]',pg).forEach(function(n){
      const id=n.getAttribute('data-inl'), x=inl.find(v=>v.id===id); if(!x) return;
      const im=$('img',n), f=$('.mm-inl-f',n)||n, r=Preview.rectOf(f);
      const set=fn=>change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y) fn(y); });
      const bar=el('div','inl-bar');
      const wb=el('button',null,(x.w||100)+'%'); wb.title='폭 바꾸기';
      on(wb,'click',()=>{ const W=[100,75,50,35], i=W.indexOf(x.w||100); set(y=>{ y.w=W[(i+1)%W.length]; }); });
      bar.appendChild(wb);
      if(+x.h>0){ const rb=el('button',null,'원래 비율'); rb.title='자르지 않고 사진 비율대로'; on(rb,'click',()=>set(y=>{ delete y.h; delete y.oy; })); bar.appendChild(rb); }
      const xb=el('button',null,gico('x','✕')); xb.title='사진 빼기';
      on(xb,'click',()=>{ change(d=>{ d.inl=(d.inl||[]).filter(v=>v.id!==id); }); toast('사진을 뺐습니다'); });
      bar.appendChild(xb);
      bar.style.left=((r.x+r.w)*sc-6)+'px'; bar.style.top=(r.y*sc+6)+'px';
      o.appendChild(bar);
      Preview.inlHandles(o,n,x);
    });
  },
  overflow:function(){
    if(!this.th||!(this.th.page.h>0)) return;
    const cell=$('.mm-cell',this.page); if(!cell) return;
    let over=false;
    $$('.mm-box',cell).forEach(function(b){ const r=Preview.rectOf(b); if(r.y<-2||r.y+r.h>Preview.page.offsetHeight+2) over=true; const f=$('.mm-flow',b); if(f&&f.scrollHeight>b.clientHeight+4&&b.style.height) over=true; });
    if(over){ const bd=el('div','overflow-badge','글이 장을 넘칩니다 — 나누거나 글자를 줄이세요'); this.ovl.appendChild(bd); }
  },
  guides:function(){
    const g=el('div','guides'), s=this.scale, pw=this.page.offsetWidth, ph=this.page.offsetHeight, th=this.th;
    g.style.width=pw*s+'px'; g.style.height=ph*s+'px';
    const add=(cls,x,y,w,h)=>{ const n=el('div',cls); n.style.cssText='left:'+x*s+'px;top:'+y*s+'px;width:'+w*s+'px;height:'+h*s+'px'; g.appendChild(n); };
    for(let i=1;i<3;i++){ add('gt',pw*i/3,0,1/s,ph); add('gt',0,ph*i/3,pw,1/s); }
    $$('.mm-panel',this.page).forEach(n=>{ const r=this.rectOf(n); add('gp',r.x,r.y,r.w,r.h); });
    const cell=$('.mm-cell',this.page);
    if(cell){ const r=this.rectOf(cell), p=th.page.pad; const m=el('div','g'); m.style.cssText='left:'+(r.x+p.l)*s+'px;top:'+(r.y+p.t)*s+'px;width:'+(r.w-p.l-p.r)*s+'px;height:'+(r.h-p.t-p.b)*s+'px;border-width:1.5px'; g.appendChild(m); }
    $$('.mm-box',this.page).forEach(n=>{ const r=this.rectOf(n); add('gb',r.x,r.y,r.w,r.h); });
    add('gc',pw/2,0,1/s*1.5,ph); add('gc',0,ph/2,pw,1/s*1.5);
    this.ovl.appendChild(g);
  },
  /* 나누기: 문단 사이마다 ✂ */
  cuts:function(){
    const o=this.ovl, doc=S.doc, s=this.scale, pw=this.page.offsetWidth;
    const blks=$$('.mm-flow .mm-blk[data-k], .mm-flow [data-k].mm-li, .mm-flow .mm-cr[data-k], .mm-flow .mm-csys[data-k]',this.page).filter((n,i,a)=>!n.parentNode.closest('[data-k]'));
    const keys=[]; const seen={};
    blks.forEach(n=>{ const k=n.getAttribute('data-k'); if(!seen[k]){ seen[k]=1; keys.push(n); } else keys[keys.length-1]=keys[keys.length-1]; });
    const br=new Set(doc.breaks||[]), bb=new Set(doc.boxBreaks||[]);
    const two=this.th.box2.on;
    for(let i=0;i<keys.length-1;i++){
      const a=keys[i], b=keys[i+1], k=a.getAttribute('data-k');
      if(b.getAttribute('data-k')===k) continue;
      const ra=this.rectOf(a), rb=this.rectOf(b);
      const y=(ra.y+ra.h+rb.y)/2;
      const c=el('div','cut'+(br.has(k)?' on':''));
      c.style.top=(y*s)+'px';
      const bt=el('button',null,'✂'); bt.title=br.has(k)?'여기서 나누기 취소':'여기서 다음 장으로 나누기';
      on(bt,'click',()=>{ change(d=>{ const set=new Set(d.breaks); if(set.has(k)) set.delete(k); else set.add(k); d.breaks=Array.from(set); }); toast(br.has(k)?'합쳤습니다':'여기서 나눕니다'); });
      c.appendChild(bt);
      if(two){ const b2=el('button',null,'⇅'); b2.title='두 번째 글상자는 여기부터'; if(bb.has(k)) b2.style.cssText='background:#ff9500;color:#fff';
        on(b2,'click',()=>change(d=>{ d.boxBreaks=bb.has(k)?[]:[k]; })); c.appendChild(b2); }
      const ln=el('i'); ln.style.width=(pw*s)+'px'; c.appendChild(ln);
      o.appendChild(c);
    }
  },
  /* 장 크기 · 비율: 사진이 아닌 곳을 꾹 / 두 번 — 권장 비율에 살짝 붙는다 */
  pageEdit:function(){
    const self=this, o=this.ovl, s=this.scale, th=this.th, page=this.page;
    const box=el('div','pg-edit'); o.appendChild(box);
    const lbl=el('div','pg-lbl'); box.appendChild(lbl);
    const hs={r:el('div','pg-h r'),b:el('div','pg-h b'),rb:el('div','pg-h rb')};
    Object.keys(hs).forEach(k=>box.appendChild(hs[k]));
    function follow(){
      const pw=self.page.offsetWidth, ph=self.page.offsetHeight;
      self.place(box,0,0,pw,ph);
      const r=ratioName(pw,ph);
      lbl.textContent=pw+' × '+ph+(r?' · '+r:'')+(TH().page.h>0?'':' · 자동 높이');
      lbl.classList.toggle('snap',!!r);
      const rp=$('#bgBar .ratio span'); if(rp) rp.textContent=ratioLabel(TH());
    }
    follow();
    let d=null;
    Object.keys(hs).forEach(function(k){
      const h=hs[k];
      on(h,'pointerdown',function(e){
        e.preventDefault(); e.stopPropagation(); if(d) return; h.setPointerCapture(e.pointerId);
        const ov0=(Themes.ov[S.doc.theme]||{}).page||{};
        d={k:k,x:e.clientX,y:e.clientY,w:self.page.offsetWidth,h:self.page.offsetHeight,g:slopNew(e),ow:ov0.w,oh:ov0.h};
        self.drag={update:follow,keepScale:true};
      });
      on(h,'pointermove',function(e){
        if(!d||!h.hasPointerCapture(e.pointerId)||!slopOk(d.g,e)) return;
        let w=d.w, hh=d.h;
        if(/r/.test(d.k)) w=Math.round(d.w+slopDX(d.g,e,d.x)/s);
        if(/b/.test(d.k)) hh=Math.round(d.h+slopDY(d.g,e,d.y)/s);
        w=clamp(w,320,3000); hh=clamp(hh,200,6000);
        const sn=snapRatio(w,hh,d.k);
        w=sn[0]; hh=sn[1];
        const id=S.doc.theme;
        if(w!==TH().page.w) Themes.setOv(id,'page.w',w);
        Themes.setOv(id,'page.h',hh);
        scheduleRender();
      });
      const up=function(e){
        if(!d||(e&&d.g.pid!=null&&e.pointerId!==d.g.pid)) return;
        const q=d; d=null; self.drag=null;
        if(q.g.go&&e&&e.type==='pointercancel'){ const id=S.doc.theme; Themes.setOv(id,'page.w',q.ow); Themes.setOv(id,'page.h',q.oh); }
        Themes.saveOv(S.doc.theme); if(q.g.go) Hist.commit(); scheduleRender(); refreshInspector(); refreshOvNote();
      };
      on(h,'pointerup',up); on(h,'pointercancel',up);
    });
    const bar=el('div','pnl-bar pg-bar');
    /* 세로 · 가로: 고정 비율이면 뒤집고(4:5 ↔ 5:4), 비율 단추도 그 방향 것으로 */
    /* 자동 높이 · 세로 · 가로 — 한 줄 세 갈래. 세로/가로면 지금 비율을 뒤집고 그 방향의 비율 단추 */
    const P0=TH().page, fixedH=P0.h>0, land=fixedH&&P0.w!==P0.h?P0.w>P0.h:S.ui.ori==='land';
    const mode=!fixedH?'auto':land?'land':'port';
    const ori=el('div','pg-ori');
    [['auto','자동 높이'],['port','세로'],['land','가로']].forEach(function(o){
      const b=el('button',o[0]===mode?'on':'',o[1]);
      on(b,'click',()=>{
        if(o[0]===mode) return;
        const p=TH().page;
        if(o[0]==='auto'){ S.ui.ori='port'; setOv('page.h',0); return; }
        S.ui.ori=o[0];
        if(p.h>0&&p.w!==p.h) setOv('page.h',Math.round(p.w*p.w/p.h));
        else setOv('page.h',Math.round(p.w*(o[0]==='land'?3/4:5/4)));
      });
      ori.appendChild(b);
    });
    bar.appendChild(ori);
    if(fixedH){
      const cur=ratioName(P0.w,P0.h);
      (land?(TH().scr?RATIOS_SCR:RATIOS_LAND):RATIOS_PORT).forEach(function(r){
        const b=el('button',cur===r[0]?'on':'',r[0]); on(b,'click',()=>{ const w=TH().page.w; setOv('page.h',Math.round(w*r[2]/r[1])); });
        bar.appendChild(b);
      });
    }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.pageEdit=false; scheduleRender(); bgBar(); }); bar.appendChild(done);
    o.appendChild(bar);
    const ph=page.offsetHeight*s;
    bar.style.left=((page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(ph-bar.offsetHeight-14)+'px';
    clampBar(bar); barGrip(bar,'page');
  },
  /* 제목 옮기기 — 꾹 / 두 번 눌러서. 끌면 가장자리(여백 안쪽) · 가운데에 붙고, 놓으면 가까운 자리(위 · 가운데 · 아래 × 왼 · 가운데 · 오른)
     기준으로 어긋남을 테마에 남긴다. 글 위(흐름) 제목도 끌면 따로 놓기가 된다 */
  ttlEdit:function(){
    const o=this.ovl, s=this.scale, page=this.page, self=this, th=this.th;
    const n=$('.mm-title',page)||$('.mm-title-flow',page);
    if(!n){ S.ui.ttl=false; return; }
    const P=th.page, pd=P.pad||{t:0,r:0,b:0,l:0}, PH=P.h>0?P.h:page.offsetHeight, flow=n.classList.contains('mm-title-flow');
    const r=this.rectOf(n);
    const box=el('div','pnl-edit ttl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const gv=el('div','snap-g v'), gh=el('div','snap-g h'); gv.hidden=gh.hidden=true; o.appendChild(gv); o.appendChild(gh);
    let st=null;
    on(box,'pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); if(st) return; try{ box.setPointerCapture(e.pointerId); }catch(_){} const q=self.rectOf(n); st={x:e.clientX,y:e.clientY,l:q.x,t:q.y,w:q.w,h:q.h,L:q.x,T:q.y,moved:false,g:slopNew(e),kx:null,ky:null}; });
    on(box,'pointermove',e=>{
      if(!st||!slopOk(st.g,e)) return;
      let L=clamp(st.l+slopDX(st.g,e,st.x)/s,0,Math.max(0,P.w-st.w)), T=clamp(st.t+slopDY(st.g,e,st.y)/s,0,Math.max(0,PH-st.h));
      const tol=8/s; let gx=null, gy=null;
      const XS=[[pd.l,pd.l],[(P.w-st.w)/2,P.w/2],[P.w-pd.r-st.w,P.w-pd.r]], YS=[[pd.t,pd.t],[(PH-st.h)/2,PH/2],[PH-pd.b-st.h,PH-pd.b]];
      st.kx=snapPick(XS,L,tol,st.kx); st.ky=snapPick(YS,T,tol,st.ky);
      if(st.kx!=null){ L=XS[st.kx][0]; gx=XS[st.kx][1]; }
      if(st.ky!=null){ T=YS[st.ky][0]; gy=YS[st.ky][1]; }
      gv.hidden=gx==null; gh.hidden=gy==null; if(gx!=null) gv.style.left=(gx*s)+'px'; if(gy!=null) gh.style.top=(gy*s)+'px';
      if(Math.abs(L-st.l)+Math.abs(T-st.t)>.5) st.moved=true;
      st.L=L; st.T=T; n.style.translate=(L-st.l)+'px '+(T-st.t)+'px'; self.place(box,L,T,st.w,st.h);
    });
    const end=e=>{
      if(!st||(e&&st.g.pid!=null&&e.pointerId!==st.g.pid)) return; const q=st; st=null; gv.hidden=gh.hidden=true;
      if(!q.moved) return;
      if(e&&e.type==='pointercancel'){ n.style.translate=''; self.place(box,q.l,q.t,q.w,q.h); return; }
      /* 가까운 자리 기준으로 */
      const cxm=q.L+q.w/2, cym=q.T+q.h/2, id=S.doc.theme;
      const hx=cxm<P.w/3?'l':cxm>P.w*2/3?'r':'c', vy=cym<PH/3?'t':cym>PH*2/3?'b':'m';
      Themes.setOv(id,'title.pos',vy+hx);
      if(hx==='l') Themes.setOv(id,'title.mx',Math.round(q.L)); else if(hx==='r') Themes.setOv(id,'title.mx',Math.round(P.w-q.L-q.w)); else Themes.setOv(id,'title.cx',Math.round(cxm-P.w/2));
      if(vy==='t') Themes.setOv(id,'title.my',Math.round(q.T)); else if(vy==='b') Themes.setOv(id,'title.my',Math.round(PH-q.T-q.h)); else Themes.setOv(id,'title.cy',Math.round(cym-PH/2));
      themeCommit(); refreshPanes(['style']);
    };
    on(box,'pointerup',end); on(box,'pointercancel',end);
    /* 막대 */
    const bar=el('div','pnl-bar ttl-bar');
    bar.appendChild(el('span','pnl-hint','끌어서 제목 옮기기'));
    const pos=flow?'':th.title.pos;
    const sx=UI.seg(ART_X.map(a=>[['l','c','r'][[0,50,100].indexOf(a[0])],a[1],a[2]]),pos?pos[1]:null,v=>{ titlePlace((pos?pos[0]:'t')+v); }); sx.title='가로 맞추기'; bar.appendChild(sx);
    const sy=UI.seg(ART_Y.map(a=>[['t','m','b'][[0,50,100].indexOf(a[0])],a[1],a[2]]),pos?pos[0]:null,v=>{ titlePlace(v+(pos?pos[1]:'l')); }); sy.title='세로 맞추기'; bar.appendChild(sy);
    if(!flow){ const fb=el('button',null,'글 위로'); fb.title='글 바로 위에 따라 흐르게'; on(fb,'click',()=>titlePlace('flow')); bar.appendChild(fb); }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.ttl=false; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    const ph=page.offsetHeight*s, below=(r.y+r.h)*s+10, above=r.y*s-bar.offsetHeight-10;
    bar.style.left=Math.max(4,(page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    bar._anchor=()=>{ const a=box.getBoundingClientRect(); return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,width:a.width}; };
    clampBar(bar); barGrip(bar,'ttl');
  },
  /* 글상자 옮기기 — 꾹 / 두 번 눌러서 (판화: 반대 명도로 옮기면 글자도 반전 · 다른 테마: 높이가 정해진 장의 글상자).
     끌면 가장자리(여백 안쪽) · 가운데에 붙고, 막대에서 가로 좌 · 중 · 우 / 세로 상 · 중 · 하로 맞추거나 원래 자리로 */
  rgnEdit:function(){
    const o=this.ovl, s=this.scale, page=this.page, self=this;
    const n=$('.mm-box[data-rgn]',page)||$('.mm-box[data-mv]',page);
    const isR=!!(n&&n.hasAttribute('data-rgn')), P=n&&(isR?page._rgnP:page._boxP);
    if(!n||!P){ S.ui.rgn=false; this.rgnDrag=null; this._rgnSt=null; return; }
    const manual=isR?P.manual:page._boxMan, flow=!isR&&!!P.flow;
    /* 테마 자리(가운데 맞춤 · 오른쪽 붙임 등)를 픽셀 자리로 바꿔 둔다 — 끌 수 있게 (자동 높이 장은 왼쪽 여백으로) */
    if(flow){ const q0=this.rectOf(n); flowPlace(n,page,P,q0.x,n.offsetWidth); }
    else if(!isR&&n.style.transform!=='none'){
      const q0=this.rectOf(n), co=offIn(n.offsetParent||page,page);
      n.style.width=n.offsetWidth+'px'; n.style.right='auto'; n.style.bottom='auto'; n.style.transform='none';
      n.style.left=(q0.x-co.x)+'px'; n.style.top=(q0.y-co.y)+'px';
    }
    const r=this.rectOf(n);
    const pd=P.pad||{t:0,r:0,b:0,l:0};
    /* 붙는 자리 안내선 */
    const gv=el('div','snap-g v'), gh=el('div','snap-g h'); gv.hidden=gh.hidden=true; o.appendChild(gv); o.appendChild(gh);
    const guide=(gx,gy)=>{ gv.hidden=gx==null; gh.hidden=gy==null; if(gx!=null) gv.style.left=(gx*s)+'px'; if(gy!=null) gh.style.top=(gy*s)+'px'; };
    const box=el('div','pnl-edit rgn-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const sync=function(){ const q=self.rectOf(n); self.place(box,q.x,q.y,q.w,q.h); };
    const save=function(){
      /* 그새 장이 다시 그려졌으면 옛 상자는 크기가 0 — 그대로 저장하면 왼쪽 위 좁은 칸이 된다 */
      if(!n.isConnected||self.page!==page) return;
      const q=self.rectOf(n); if(!(q.w>1&&q.h>1)) return;
      change(d=>{ d.rgnT=d.rgnT||{}; const rr=d.rgnT[d.theme]=d.rgnT[d.theme]||{};
        rr[S.page]=flow?{x:round(clamp(q.x/P.w,0,1),4),w:round(clamp(q.w/P.w,.1,1),4)}:{x:round(clamp(q.x/P.w,0,1),4),y:round(clamp(q.y/P.h,0,1),4),w:round(clamp(q.w/P.w,.1,1),4)}; });
    };
    /* 끄는 중인 상태는 Preview 에 둔다 — 그리는 도중 이 막대가 다시 만들어져도 이어지게 */
    const D=this.rgnDrag={
      start:function(cx,cy,e){ if(self._rgnSt) return; const q=self.rectOf(n); const g=slopNew(e); g.x0=cx; g.y0=cy; self._rgnSt={x:cx,y:cy,l:q.x,t:q.y,bl:parseFloat(flow?n.style.marginLeft:n.style.left)||0,bt:parseFloat(n.style.top)||0,moved:false,g:g,kx:null,ky:null}; },
      move:function(cx,cy,e){
        const st=self._rgnSt; if(!st) return;
        if(!slopOk(st.g,e||{pointerId:st.g.pid,clientX:cx,clientY:cy})) return;
        /* 장 안에서만 — 장보다 큰 상자는 위 · 왼쪽 끝에 붙인 채로 (예전엔 범위가 뒤집혀 아래로 끌면 위로 튀었다) */
        const w=n.offsetWidth, h=n.offsetHeight;
        const lo=v=>Math.min(0,v), hi=v=>Math.max(0,v);
        let dx=clamp((cx-st.x-st.g.bx)/s,lo(0)-st.l,hi(P.w-w)-st.l), dy=flow?0:clamp((cy-st.y-st.g.by)/s,lo(0)-st.t,hi(P.h-h)-st.t);
        /* 가장자리(여백 안쪽) · 가운데에 가까우면 붙인다 (화면에서 8px 안) */
        const tol=8/s, L=st.l+dx, T=st.t+dy;
        const XS=[[pd.l,pd.l],[(P.w-w)/2,P.w/2],[P.w-pd.r-w,P.w-pd.r]], YS=[[pd.t,pd.t],[(P.h-h)/2,P.h/2],[P.h-pd.b-h,P.h-pd.b]];
        let gx=null, gy=null;
        st.kx=snapPick(XS,L,tol,st.kx); st.ky=flow?null:snapPick(YS,T,tol,st.ky);
        if(st.kx!=null){ dx=XS[st.kx][0]-st.l; gx=XS[st.kx][1]; }
        if(st.ky!=null){ dy=YS[st.ky][0]-st.t; gy=YS[st.ky][1]; }
        guide(gx,gy);
        if(Math.abs(dx)+Math.abs(dy)>.5) st.moved=true;
        if(flow) n.style.marginLeft=(st.bl+dx)+'px';
        else { n.style.left=(st.bl+dx)+'px'; n.style.top=(st.bt+dy)+'px'; }
        inkRegion(page); sync();
      },
      /* 움직였을 때만 저장 — 꾹 눌러 열기만 해도 ‘옮긴 자리’가 생기지 않게 */
      end:function(cancel){
        const st=self._rgnSt; if(!st) return; self._rgnSt=null; guide(null,null);
        /* 브라우저가 끌기를 가져갔으면 처음 자리로 (그 순간의 어중간한 자리를 남기지 않게) */
        if(cancel){ if(st.moved){ if(flow) n.style.marginLeft=st.bl+'px'; else { n.style.left=st.bl+'px'; n.style.top=st.bt+'px'; } inkRegion(page); sync(); } return; }
        if(st.moved) save();
      },
      live:function(){ return !!self._rgnSt; }
    };
    on(box,'pointerdown',function(e){ if(e.target!==box) return; e.stopPropagation(); if(self._rgnSt) return; box.setPointerCapture(e.pointerId); D.start(e.clientX,e.clientY,e); });
    on(box,'pointermove',e=>D.move(e.clientX,e.clientY,e));
    on(box,'pointerup',e=>{ const st=self._rgnSt; if(st&&st.g.pid!=null&&e.pointerId!==st.g.pid) return; D.end(); });
    on(box,'pointercancel',e=>{ const st=self._rgnSt; if(st&&st.g.pid!=null&&e.pointerId!==st.g.pid) return; D.end(true); });
    /* 폭: 오른쪽 끝 */
    const rz=el('div','rz'); rz.style.cssText='width:12px;height:60px;top:50%;margin-top:-30px;right:-7px;cursor:ew-resize'; box.appendChild(rz);
    let rs=null;
    self._rz=false;
    on(rz,'pointerdown',e=>{ e.stopPropagation(); e.preventDefault(); if(rs) return; rz.setPointerCapture(e.pointerId); rs={x:e.clientX,w:n.offsetWidth,moved:false,g:slopNew(e)}; self._rz=true; });
    /* 폭 끌기는 글상자 옮기기와 섞이지 않게 (위로 올리지 않는다) */
    on(rz,'pointermove',e=>{ if(!rs) return; e.stopPropagation(); if(!slopOk(rs.g,e)) return; const q=self.rectOf(n); const v=clamp(Math.round(rs.w+slopDX(rs.g,e,rs.x)/s),160,Math.max(160,Math.round(P.w-q.x))); if(Math.abs(v-rs.w)>.5) rs.moved=true; n.style.width=v+'px'; inkRegion(page); sync(); });
    const rend=e=>{ if(e) e.stopPropagation(); if(!rs||(e&&e.pointerId!==rs.g.pid)) return; const q=rs; rs=null; self._rz=false;
      if(e&&e.type==='pointercancel'){ if(q.moved){ n.style.width=q.w+'px'; inkRegion(page); sync(); } return; }
      if(q.moved) save(); };
    on(rz,'pointerup',rend); on(rz,'pointercancel',rend);
    /* 막대: 가로 · 세로 맞추기, 원래 자리 */
    const bar=el('div','pnl-bar rgn-bar');
    bar.appendChild(el('span','pnl-hint',flow?'좌우로 끌어 옮기기 · 오른쪽 끝으로 폭':'끌어서 옮기기 · 오른쪽 끝으로 폭'));
    const at=(v,a,b,size,full)=>Math.abs(v-a)<1.5?0:Math.abs(v-(full-size)/2)<1.5?50:Math.abs(v-(full-b-size))<1.5?100:null;
    const putAt=(kx,ky)=>{
      const q=self.rectOf(n), w=n.offsetWidth, h=n.offsetHeight, co={l:parseFloat(flow?n.style.marginLeft:n.style.left)||0,t:parseFloat(n.style.top)||0};
      let L=q.x, T=q.y;
      if(kx!=null) L=kx===0?pd.l:kx===50?(P.w-w)/2:P.w-pd.r-w;
      if(ky!=null&&!flow) T=ky===0?pd.t:ky===50?(P.h-h)/2:P.h-pd.b-h;
      L=clamp(L,0,Math.max(0,P.w-w)); if(!flow) T=clamp(T,0,Math.max(0,P.h-h));
      if(flow) n.style.marginLeft=(co.l+L-q.x)+'px';
      else { n.style.left=(co.l+L-q.x)+'px'; n.style.top=(co.t+T-q.y)+'px'; }
      inkRegion(page); sync(); save();
    };
    const sx=UI.seg(ART_X,at(r.x,pd.l,pd.r,r.w,P.w),v=>putAt(+v,null)); sx.title='가로 맞추기'; bar.appendChild(sx);
    if(!flow){ const sy=UI.seg(ART_Y,at(r.y,pd.t,pd.b,r.h,P.h),v=>putAt(null,+v)); sy.title='세로 맞추기'; bar.appendChild(sy); }
    if(manual){ const a=el('button',null,isR?'자동 자리':'원래 자리'); a.title=isR?'사진에 맞춰 자동으로':'테마가 정한 자리로'; on(a,'click',()=>change(d=>{ const rr=(d.rgnT||{})[d.theme]; if(rr) delete rr[S.page]; })); bar.appendChild(a); }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.rgn=false; self.rgnDrag=null; self._rgnSt=null; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    /* 막대: 글상자 아래 → 위 → 둘 다 자리가 없으면(긴 글) 장 바로 아래 — 글을 가리지 않게 */
    const ph=page.offsetHeight*s, below=r.y*s+r.h*s+10, above=r.y*s-bar.offsetHeight-10;
    bar.style.left=((page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    clampBar(bar); barGrip(bar,'rgn:'+S.page);
  },
  /* 사진 창 고치기: 꾹 / 두 번 눌러서 */
  panelEdit:function(){
    const id=S.ui.panel, th=this.th, doc=S.doc, o=this.ovl, s=this.scale;
    const n=id==='slot:bg'?$('[data-slot="bg"]',this.page):$$('[data-panel]',this.page).find(x=>x.getAttribute('data-panel')===id);
    if(!n){ S.ui.panel=null; return; }
    const r=this.rectOf(n);
    const box=el('div','pnl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const P=panelRef(id);
    const isBg=id==='slot:bg';
    const side=isBg?null:panelSide(id);
    /* 잘리는 위치 옮기기 — 창에 꽉 차게(cover) 잘려 보이는 사진을 끌면, 먼저 잘려서 안 보이던 부분이 들어오고(보이는 위치 ox · oy),
       사진 끝을 넘어서야 바탕이 보인다(dx · dy). 전에는 잘린 그림째로 밀려 끌자마자 잘린 끝이 드러났다 */
    const asset=P.get().asset, info=asset?Assets.info(asset):null;
    function geo(){
      const cur=id==='slot:bg'?$('[data-slot="bg"]',Preview.page):$$('[data-panel]',Preview.page).find(x=>x.getAttribute('data-panel')===id);   /* 끄는 동안 장이 다시 그려져도 지금 것 */
      const nn=cur||n, im=nn&&nn.isConnected?$('img',nn):null, v=P.get();
      const iw=(im&&im.naturalWidth)||(info&&info.w)||0, ih=(im&&im.naturalHeight)||(info&&info.h)||0;
      const op=String((im&&im.style.objectPosition)||'50% 50%').match(/(-?[\d.]+)%\s+(-?[\d.]+)%/);
      const ox=(v.ox!=null?+v.ox:op?+op[1]:50)/100, oy=(v.oy!=null?+v.oy:op?+op[2]:50)/100, z=+v.zoom||1;
      const q=Preview.rectOf(im?nn:box);
      const bw=q.w||r.w, bh=q.h||r.h, k=iw&&ih?Math.max(bw/iw,bh/ih):0;
      /* A: (확대한) 사진이 창보다 넓은(높은) 만큼 — 보이는 위치로 옮길 수 있는 거리. L = 사진 왼(위) 끝의 자리 */
      const Ax=k?z*iw*k-bw:0, Ay=k?z*ih*k-bh:0;
      return {bw,bh,Ax,Ay,ox,oy,Lx:-ox*Ax+(+v.dx||0)*bw/100,Ly:-oy*Ay+(+v.dy||0)*bh/100};
    }
    /* 사진 끝 자리 L → 보이는 위치(0~1, 끝을 넘으면 그 끝) + 남는 만큼 밀기(창 폭의 %) */
    /* 사진 끝에 닿으면 조금(화면에서 28px) 더 끌 때까지 붙어 있다 — 끝에 딱 맞추기 쉽게, 그보다 더 끌면 바탕이 보이게 */
    function split(L,A,o0,b){ let o=o0; if(Math.abs(A)>.5) o=clamp(-L/A,0,1); let px=L+o*A; if(Math.abs(A)>.5&&Math.abs(px)<28/s) px=0; return {o:o,d:clamp(px/b*100,-150,150)}; }
    let st=null, v0=null, cancelled=false; const pts=new Map();
    on(box,'pointerdown',function(e){
      if(e.target!==box||pts.size>=2) return;
      box.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]);
      Preview.drag={update:follow};
      const v=P.get();
      if(pts.size===1){ v0={dx:+v.dx||0,dy:+v.dy||0,zoom:v.zoom||1,ox:v.ox,oy:v.oy}; cancelled=false; }
      if(pts.size===2){ const p=Array.from(pts.values()); st={pinch:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),z:v.zoom||1}; return; }
      st={x:e.clientX,y:e.clientY,dx:+v.dx||0,dy:+v.dy||0,z:v.zoom||1,g:slopNew(e),G:geo()};
    });
    on(box,'pointermove',function(e){
      if(!st||!pts.has(e.pointerId)) return;
      pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(st.pinch){ const p=Array.from(pts.values()); if(p.length<2) return; P.set({zoom:clamp(round(st.z*Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])/st.pinch,2),.2,5)},true); return; }
      if(!slopOk(st.g,e)) return;
      /* 손가락을 따라 그대로: 먼저 잘려 있던 부분이 들어오고, 사진 끝을 넘으면 틀 밖으로도 (빈 곳은 바탕이 보인다).
         1.11.8 — 끌기가 시작되는 순간 손가락까지 튀지 않게 문턱만큼 뺀다(slopDX · slopDY) */
      const G=st.G, X=split(G.Lx+slopDX(st.g,e,st.x)/s,G.Ax,G.ox,G.bw), Y=split(G.Ly+slopDY(st.g,e,st.y)/s,G.Ay,G.oy,G.bh);
      P.set({ox:round(X.o*100,2),oy:round(Y.o*100,2),dx:round(X.d,2),dy:round(Y.d,2)},true);
    });
    const end=e=>{
      if(!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId); if(e.type==='pointercancel') cancelled=true;
      /* 두 손가락 중 하나를 떼면, 남은 손가락으로 이어서 끌 때 튀지 않게 그 자리에서 다시 잡는다 */
      if(pts.size===1&&st&&st.pinch){ const id=pts.keys().next().value, p=pts.get(id), v=P.get(); st={x:p[0],y:p[1],dx:+v.dx||0,dy:+v.dy||0,z:v.zoom||1,g:{pid:id,x0:p[0],y0:p[1],sl:9,go:false,bx:0,by:0},G:geo()}; return; }
      if(!pts.size){ st=null; if(cancelled&&v0) P.set(v0,true); Hist.commit(); Preview.drag=null; scheduleRender(); }
    };
    on(box,'pointerup',end); on(box,'pointercancel',end);
    on(box,'wheel',function(e){ e.preventDefault(); const v=P.get(); P.set({zoom:clamp(round((v.zoom||1)*Math.pow(1.0015,-e.deltaY),2),.2,5)},true); },{passive:false});
    /* 폭 조정: 안쪽 가장자리 */
    if(side){
      const rz=el('div','rz'), hz=side==='left'||side==='right';
      if(hz){ rz.style.cssText='width:12px;height:60px;top:50%;margin-top:-30px;'+(side==='left'?'right:-7px':'left:-7px')+';cursor:ew-resize'; }
      else { rz.style.cssText='height:12px;width:60px;left:50%;margin-left:-30px;'+(side==='top'?'bottom:-7px':'top:-7px')+';cursor:ns-resize'; }
      box.appendChild(rz);
      let rs=null;
      on(rz,'pointerdown',e=>{ e.stopPropagation(); if(rs) return; rz.setPointerCapture(e.pointerId); rs={x:e.clientX,y:e.clientY,v:+P.get().size||(panelSideSize(id)),v0:P.get().size,g:slopNew(e)}; Preview.drag={update:follow}; });
      on(rz,'pointermove',e=>{
        if(!rs||!rz.hasPointerCapture(e.pointerId)||!slopOk(rs.g,e)) return;
        const pw=Preview.page.offsetWidth, d=hz?slopDX(rs.g,e,rs.x):slopDY(rs.g,e,rs.y);
        const sign=(side==='left'||side==='top')?1:-1;
        P.set({size:clamp(round(rs.v+sign*d/s/pw*100,1),8,85)},true);
      });
      /* 폰에서 손가락이 끊겨도(pointercancel) 끄는 상태가 남지 않게 */
      const rzEnd=e=>{ if(!rs||(e&&e.pointerId!==rs.g.pid)) return; const q=rs; rs=null;
        if(e&&e.type==='pointercancel'&&q.g.go) P.set({size:q.v0},true);
        if(q.g.go) Hist.commit(); Preview.drag=null; scheduleRender(); };
      on(rz,'pointerup',rzEnd); on(rz,'pointercancel',rzEnd);
    }
    function follow(){
      const m=id==='slot:bg'?$('[data-slot="bg"]',Preview.page):$$('[data-panel]',Preview.page).find(x=>x.getAttribute('data-panel')===id);
      if(m){ const q=Preview.rectOf(m); Preview.place(box,q.x,q.y,q.w,q.h); }
    }
    /* 막대 */
    const bar=el('div','pnl-bar');
    bar.appendChild(btn('사진 바꾸기',()=>choosePhoto(id)));
    if(isBg) bar.appendChild(btn('화면 비율',()=>{ S.ui.panel=null; openPageEdit(); }));
    if(isBg&&th.scr) [['band','fitBand','가운데 띠'],['w','fitW','가로폭 채우기'],['h','fitH','세로폭 채우기']].forEach(function(q){
      const b=el('button','ico'+((th.scr.fit||'band')===q[0]?' on':''),ico(q[1])); b.title=q[2]; b.setAttribute('aria-label',q[2]);
      on(b,'click',()=>{ Themes.setOv(S.doc.theme,'scr.fit',q[0]); themeCommit(); }); bar.appendChild(b);
    });
    if(side){
      const v=P.get();
      /* 테마 사진 창은 테마의 그라데이션이 기본 */
      const baseP=/^slot:/.test(id)?((TH().panels||[]).find(q=>q.slot===id.slice(5))||{}):{};
      const fadeNow=()=>P.get().fade||baseP.fade;
      const fOn=fadeNow()&&fadeNow()!=='none';
      bar.appendChild(btn(fOn?'그라데이션 끄기':'그라데이션 넣기',()=>{ P.set({fade:fOn?'none':'end'}); }));
    }
    /* 흑백 | 판화: 이 사진의 효과 — 테마 효과(판화 계조 · 흑백)와 같으면 테마 것을 따른다 */
    const thN=TH(), baseF=isBg?(thN.bg.photo.filter||'none'):/^slot:/.test(id)?(((thN.panels||[]).find(q=>q.slot===id.slice(5))||{}).filter||'none'):'none';
    const rec=P.get();
    fxButtons(bar,{cur:rec.filter||baseF,base:baseF,rec:rec,theme:isBg&&/thresh|duo/.test(baseF)&&!rec.pa,set:v=>{ P.set(v); Preview.overlays(); }});
    bar.appendChild(btn('맞춤',()=>{ P.set({dx:0,dy:0,zoom:1,ox:50,oy:50}); Preview.overlays(); }));
    /* 더한 사진 창의 자리: 왼쪽 · 위 · 오른쪽 · 아래 (모든 장 같이) */
    if(!isBg&&!/^slot:/.test(id)){
      const sg=UI.seg([['left','← 왼쪽'],['top','↑ 위'],['right','→ 오른쪽'],['bottom','↓ 아래']],side,v=>{ if(v===side) return; P.set({side:v}); toast({left:'왼쪽',top:'위',right:'오른쪽',bottom:'아래'}[v]+'으로 옮겼습니다'); });
      sg.title='사진 창 자리'; sg.classList.add('pnl-side'); bar.appendChild(sg);
    }
    /* 나눈 장: 이 장 사진만 따로 고치기 ↔ 모든 장 같이 */
    if(S.pages>1){
      const own=P.own();
      bar.appendChild(el('span','pg-tag',own?(S.page+1)+'번째 장만':'모든 장 같이'));
      const ob=btn(own?'모든 장과 같게':'이 장만 따로',()=>{ if(own){ P.dropOwn(); toast('모든 장과 같은 사진으로 — 이 장에만 넣은 사진은 뺐습니다'); } else { P.makeOwn({}); toast('이제 이 장 사진만 따로 고칩니다 (사진 바꾸기 · 위치 · 배율)'); } });
      ob.title=own?'이 장에만 넣은 사진을 빼고 다른 장과 같게':'지금 사진을 이 장 것으로 떼어 내 — 다른 장은 그대로 두고 이 장만 바꾸거나 옮기기';
      bar.appendChild(ob);
    }
    if(!isBg&&!/^slot:/.test(id)) bar.appendChild(btn('창 지우기',()=>{ change(d=>{ d.panels=d.panels.filter(p=>p.id!==id); const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ delete A[n][id]; if(!Object.keys(A[n]).length) delete A[n]; }); }); S.ui.panel=null; scheduleRender(); }));
    const done=btn('완료',()=>{ S.ui.panel=null; scheduleRender(); }); done.className='pri'; bar.appendChild(done);
    o.appendChild(bar);
    if(!isBg&&!/^slot:/.test(id)) this.pmGrip(o,r,'pnl',id);   /* 1.10.6 다른 자리로 옮기기(테마 사진 창은 테마 자리라 빼고) */
    const bw=bar.offsetWidth;
    bar.style.left=((r.x+r.w/2)*s-bw/2)+'px'; bar.style.top=((r.y+r.h)*s+8)+'px';
    clampBar(bar); barGrip(bar,'pnl:'+id);
    function btn(t,fn){ const b=el('button',null,esc(t)); on(b,'click',fn); return b; }
  },
  /* 스티커 손잡이 상자 */
  handles:function(){
    const st=(S.doc.stickers||[]).find(x=>x.id===S.ui.sel); if(!st){ S.ui.sel=null; return; }
    const n=$('[data-stk="'+st.id+'"]',this.page); if(!n) return;
    const s=this.scale, w=+st.w, h=parseFloat(n.style.height);
    const box=el('div','hbox');
    box.style.cssText='left:'+(st.x-w/2)*s+'px;top:'+(st.y-h/2)*s+'px;width:'+w*s+'px;height:'+h*s+'px;transform:rotate('+(st.rot||0)+'deg)';
    /* 손잡이를 잡는 범위: 폰은 넓게 — 다만 작은 스티커는 가운데(옮기기)를 가리지 않을 만큼만 */
    box.style.setProperty('--hit',clamp(Math.min(w,h)*s*.24,6,IS_TOUCH?18:10)+'px');
    const mv=el('div','mv'); box.appendChild(mv);
    box.appendChild(el('div','stem'));
    const rot=el('div','h rot'); rot.style.cssText='left:50%;top:-30px'; box.appendChild(rot);
    const corners=[['0%','0%'],['100%','0%'],['0%','100%'],['100%','100%']].map(function(c){ const hd=el('div','h'); hd.style.left=c[0]; hd.style.top=c[1]; box.appendChild(hd); return hd; });
    this.ovl.appendChild(box);
    const pw=this.page.offsetWidth, ph=this.page.offsetHeight;
    const self=this;
    function guideLines(x,y){
      $$('.guide-ln',self.ovl).forEach(g=>g.remove());
      if(x){ const g=el('div','guide-ln'); g.style.cssText='left:'+(pw/2*s-.75)+'px;top:0;width:1.5px;height:'+ph*s+'px'; self.ovl.appendChild(g); }
      if(y){ const g=el('div','guide-ln'); g.style.cssText='top:'+(ph/2*s-.75)+'px;left:0;height:1.5px;width:'+pw*s+'px'; self.ovl.appendChild(g); }
    }
    /* 끄는 상태는 Preview 에 둔다(_stkD) — 끄는 도중 손잡이 상자가 다시 만들어져도(고치는 칸이 열리며 미리보기가 다시 맞춰질 때 등)
       같은 끌기가 이어지고, 손을 떼면 꼭 끝난다. 움직임 · 손 떼기는 문서에서 받는다(잡은 손잡이가 사라져도) */
    function follow(){ const m=$('[data-stk="'+st.id+'"]',self.page); const hh=m?parseFloat(m.style.height):h; box.style.left=(st.x-st.w/2)*s+'px'; box.style.top=(st.y-hh/2)*s+'px'; box.style.width=st.w*s+'px'; box.style.height=hh*s+'px'; box.style.transform='rotate('+(st.rot||0)+'deg)'; }
    const grab=()=>{ self.drag={update:follow}; };
    const orig=()=>({x:st.x,y:st.y,w:st.w,rot:st.rot});
    const cap=(x,e)=>{ try{ x.setPointerCapture(e.pointerId); }catch(_){} };
    if(self._stkD) self._stkD.id=st.id;
    on(mv,'pointerdown',e=>{ e.stopPropagation(); if(self._stkD) return; cap(mv,e); self._stkD={id:st.id,m:'mv',x:e.clientX,y:e.clientY,sx:st.x,sy:st.y,g:slopNew(e),o:orig()}; grab(); });
    on(rot,'pointerdown',e=>{ e.stopPropagation(); if(self._stkD) return; cap(rot,e); self._stkD={id:st.id,m:'rot',g:slopNew(e),o:orig()}; grab(); });
    corners.forEach(c=>on(c,'pointerdown',e=>{ e.stopPropagation(); if(self._stkD) return; cap(c,e); const p=self.toPage(e.clientX,e.clientY); self._stkD={id:st.id,m:'sz',d0:Math.max(8,Math.hypot(p.x-st.x,p.y-st.y)),w:st.w,g:slopNew(e),o:orig()}; grab(); }));
    function move(e){
      const d=self._stkD;
      if(!d||d.id!==st.id||!slopOk(d.g,e)) return;
      if(!self.drag) grab();
      const p=self.toPage(e.clientX,e.clientY);
      if(d.m==='mv'){
        let x=d.sx+slopDX(d.g,e,d.x)/s, y=d.sy+slopDY(d.g,e,d.y)/s;
        const T=8/s*Math.max(1,s*1.2);
        /* 가운데: 한 번 붙으면 조금 더 멀어져야 떨어진다 */
        const sx=Math.abs(x-pw/2)<(d.cx?T*1.8:T), sy=Math.abs(y-ph/2)<(d.cy?T*1.8:T); d.cx=sx; d.cy=sy;
        if(sx) x=pw/2; if(sy) y=ph/2;
        st.x=round(x,1); st.y=round(y,1); guideLines(sx,sy);
      }else if(d.m==='sz'){
        st.w=round(clamp(d.w*Math.hypot(p.x-st.x,p.y-st.y)/d.d0,24,pw*3),1);
      }else{
        let a=Math.atan2(p.y-st.y,p.x-st.x)*180/Math.PI+90;
        for(const k of [0,45,90,135,180,-45,-90,-135,-180]) if(Math.abs(a-k)<4) a=k;
        st.rot=round(((a+540)%360)-180,1);
      }
      saveDoc(); scheduleRender();
    }
    function up(e){
      const d=self._stkD;
      if(!d||(e&&e.pointerId!=null&&d.g.pid!=null&&e.pointerId!==d.g.pid)) return;
      self._stkD=null; self.drag=null; guideLines(false,false);
      if(d.g.go&&e&&e.type==='pointercancel'){ Object.assign(st,d.o); saveDoc(); }
      else if(d.g.go) Hist.commit();
      scheduleRender(); refreshInspector();
    }
    self._stkMove=move; self._stkUp=up;
  },
  /* 테마 편집: 글상자를 끌어 옮기고 폭을 바꾼다 */
  boxDrag:function(){
    const self=this, s=this.scale, th=this.th, fixed=th.page.h>0;
    $$('.mm-box',this.page).forEach(function(n){
      const bi=n.getAttribute('data-box'), key=bi==='2'?'box2':'box';
      const r=self.rectOf(n);
      const d=el('div','boxdrag'); self.place(d,r.x,r.y,r.w,r.h);
      d.appendChild(el('span','tag','글상자 '+bi+' · 끌어서 옮기기'));
      const R=el('div','bw'), L=el('div','bw l'); d.appendChild(R); d.appendChild(L);
      self.ovl.appendChild(d);
      let g=null;
      function follow(){ const m=$('.mm-box[data-box="'+bi+'"]',self.page); if(m){ const q=self.rectOf(m); self.place(d,q.x,q.y,q.w,q.h); } }
      const o0=()=>{ const b=(Themes.ov[S.doc.theme]||{})[key]||{}; return {x:b.x,y:b.y,w:b.w}; };
      on(d,'pointerdown',e=>{ if(e.target!==d||g) return; d.setPointerCapture(e.pointerId); const b=th[key]; g={m:'mv',x:e.clientX,y:e.clientY,bx:+b.x||0,by:+b.y||0,s:slopNew(e),o:o0()}; self.drag={update:follow}; });
      [R,L].forEach((h,i)=>on(h,'pointerdown',e=>{ e.stopPropagation(); if(g) return; h.setPointerCapture(e.pointerId); g={m:'w',x:e.clientX,w:r.w,side:i?-1:1,center:th[key].ah==='center',s:slopNew(e),o:o0()}; self.drag={update:follow}; }));
      function mv(e){
        if(!g||!slopOk(g.s,e)) return;
        if(g.m==='mv'){
          let x=round(g.bx+slopDX(g.s,e,g.x)/s), y=round(g.by+slopDY(g.s,e,g.y)/s);
          if(th[key].ah==='center'&&Math.abs(x)<10/s) x=0;
          if(th[key].av==='middle'&&Math.abs(y)<10/s) y=0;
          if(th[key].ah==='right') x=Math.min(x,0);
          setOv(key+'.x',x,true); if(fixed||key==='box2'||y) setOv(key+'.y',y,true);
        }else{
          const dx=slopDX(g.s,e,g.x)/s*g.side*(g.center?2:1);
          setOv(key+'.w',Math.max(120,round(g.w+dx)),true);
        }
      }
      function up(e){
        if(!g||(e&&e.pointerId!==g.s.pid)) return;
        const q=g; g=null; self.drag=null;
        if(q.s.go&&e&&e.type==='pointercancel'){ const id=S.doc.theme; ['x','y','w'].forEach(k=>Themes.setOv(id,key+'.'+k,q.o[k])); }
        scheduleRender(); refreshInspector(); refreshOvNote();
      }
      [d,R,L].forEach(x=>{ on(x,'pointermove',mv); on(x,'pointerup',up); on(x,'pointercancel',up); });
    });
  },
  /* ---------- 아래 막대 ---------- */
  under:function(){
    const u=$('#underbar'); if(!u) return;
    const h0=u.offsetHeight;
    this._under(u);
    /* 알약 줄 높이가 바뀌면 미리보기 크기를 다시 맞춘다 */
    if(this.page&&u.offsetHeight!==h0){ this.fit(); this.overlays(); }
    this.zbPlace();
  },
  _under:function(u){
    const zb=this._zb||(this._zb=$('#zoomBar')), rc=$('#rcol'), stg=$('#stage');
    /* 배율: 넓은 화면은 오른쪽 그대로, 높이는 미리보기 바로 아래 / 폰은 도구함 바로 아래 */
    if(zb&&rc&&stg){
      /* 폰은 되돌리기 묶음과 한 줄(#zoomRow) — 한 덩어리라 미리보기 칸이 움직여도 같이 움직인다 */
      const wide=innerWidth>860, zr=$('#zoomRow')||rc, want=wide?stg:zr;
      if(zb.parentNode!==want) want.appendChild(zb);
      zb.classList.toggle('zb-float',wide);
    }
    u.innerHTML='';
    const dock=$('#toolDock'); if(dock) dock.innerHTML='';
    if(S.ui.split){ const old=$('.pop-al'); if(old) old.remove(); }
    if(!S.doc.raw.trim()) return;
    const mobile=innerWidth<=860, th=this.th||TH();
    if(S.ui.split){
      const r0=el('div','ub-row');
      r0.appendChild(tool(ico('cut')+'나누기 끝',()=>{ S.ui.split=false; scheduleRender(); },true));
      r0.appendChild(tool('모두 합치기',()=>{ change(d=>{ d.breaks=[]; }); toast('한 장으로 합쳤습니다'); }));
      r0.appendChild(tool('자동으로 나누기',()=>autoSplit()));
      r0.appendChild(el('span','hint','문단 사이 ✂ 를 누르면 그 아래가 다음 장이 됩니다'));
      u.appendChild(r0); return;
    }
    /* 도구: 오른쪽 세로 도구함 (폰도 옆으로 — 미리보기 아래 자리를 아낀다) */
    const tl=el('div','dock-in'+(mobile?' mini':''));
    function tb(icon,label,fn,onx,title){ const x=el('button','tb'+(onx?' on':''),ico(icon)+'<span>'+label+'</span>'); x.title=title||label; x.setAttribute('aria-label',title||label); on(x,'click',fn); tl.appendChild(x); return x; }
    function sep(){ tl.appendChild(el('i','sep')); }
    tb('cut','나누기',()=>{ S.ui.split=true; S.ui.mark=null; S.ui.sel=null; S.ui.panel=null; document.body.classList.remove('marking'); scheduleRender(); },false,'이미지 나누기');
    if((S.doc.breaks||[]).length) tb('merge','합치기',()=>{ change(d=>{ d.breaks=[]; }); S.page=0; toast('한 장으로 합쳤습니다'); },false,'나눈 장 모두 합치기');
    tb('stk','스티커',()=>addSticker());
    tb('img','사진 추가',()=>{ S.ui.addPhoto=!S.ui.addPhoto; S.ui.addInl=false; S.ui.pageEdit=false; if(S.ui.addPhoto) toast('가장자리 ＋ 는 사진 창, 가운데 ‘＋ 문단 내 삽입’은 글 사이에 사진'); Preview.overlays(); Preview.under(); },S.ui.addPhoto,'사진 창 · 글 사이 사진 더하기');
    sep();
    [['fx','효과'],['del','삭제·가리기'],['hl','형광펜']].forEach(m=>tb(m[0],m[1],()=>{ setMarkTool(S.ui.mark===m[0]?null:m[0]); if(S.ui.mark==='hl') toast(IS_TOUCH?'칠할 글을 길게 눌러 고르세요 — 고르면 색 막대가 떠요':'칠할 글을 끌어 고르세요 — 고르면 색 막대가 떠요'); },S.ui.mark===m[0],m[0]==='hl'?'형광펜 — 글을 먼저 고르고 색을 고릅니다':m[0]==='fx'?'효과 — 글을 고른 뒤 굵게 · 기울임 · 취소선 · 밑줄 · 글자색':'삭제·가리기 — 글을 고른 뒤 [삭제] 또는 [가리기]'));
    sep();
    const AL={left:['al','왼쪽 정렬'],center:['ac','가운데 정렬'],right:['ar','오른쪽 정렬'],justify:['aj','양쪽 맞춤']}, cur=AL[th.text.align]||AL.left;
    const zb2=tb('tsize','글자',()=>sizePop(zb2,false),false,'글자 크기 — '+th.text.size+'px · 글꼴'); zb2.setAttribute('data-pop','size');
    const ab=tb(cur[0],'문단',()=>alignPop(ab,false),false,'문단 — '+cur[1]+' · 자간 '+(+th.text.ls||0)+'em · 행간 '+th.text.lh); ab.setAttribute('data-pop','align');
    if(dock){ dock.appendChild(tl); dockPlace(); }
    /* 미리보기 아래: 장 넘기기 · (칠하는 중이면) 색과 도움말 · 화자 */
    const r1=el('div','ub-row');
    if(S.pages>1||S.page>0){
      const nav=el('div','pnav');
      const pv=el('button',null,'‹'), nx=el('button',null,'›'), bb=el('b',null,(S.page+1)+' / '+S.pages);
      on(pv,'click',()=>gotoPage(S.page-1)); on(nx,'click',()=>gotoPage(S.page+1));
      nav.appendChild(pv); nav.appendChild(bb); nav.appendChild(nx); r1.appendChild(nav);
    }
    if(false){
      const pal=el('div','hlpal');
      Settings.hlColors.forEach(function(c,i){
        const x=el('button',i===S.ui.hlColor?'on':''); x.style.background=c; x.setAttribute('aria-label','형광펜 색');
        on(x,'click',()=>{ S.ui.hlColor=i; Preview.under(); });
        onHold(x,()=>{ Picker.open({value:c,anchor:x,onInput:v=>{ Settings.hlColors[i]=v; x.style.background=v; Set_.save(); }}); });
        pal.appendChild(x);
      });
      const add=el('button','add','＋'); add.title='색 바꾸기 (색을 꾹 / 두 번 눌러도 됩니다)';
      on(add,'click',()=>Picker.open({value:Settings.hlColors[S.ui.hlColor],anchor:add,onInput:v=>{ Settings.hlColors[S.ui.hlColor]=v; Set_.save(); $$('button',pal)[S.ui.hlColor].style.background=v; }}));
      pal.appendChild(add); (mobile?null:r1)&&r1.appendChild(pal);
      if(mobile) this._pal=pal;
    }
    if(S.ui.mark){
      r1.appendChild(el('span','hint',S.ui.mark==='fx'?'글을 끌어 고른 뒤 옆에 뜨는 B · I · 취소선 · 밑줄 · 글자색을 누르세요 · 효과 준 곳을 누르면 바꾸기 · 지우기':S.ui.mark==='del'||S.ui.mark==='mask'?'글을 끌어 고른 뒤 옆에 뜨는 [삭제] · [가리기]를 누르세요 · 표시를 누르면 되살립니다':(IS_TOUCH?'길게 눌러 칠할 글을 고르면 색 막대가 떠요 · 칠한 곳을 누르면 색 바꾸기 · 지우기':'칠할 글을 끌어 고르면 색 막대가 떠요 (이 단추 없이도 돼요) · 칠한 곳을 누르면 색 바꾸기 · 지우기')));
      if((S.doc.marks||[]).length) r1.appendChild(tool('표시 모두 지우기',()=>{ change(d=>{ d.marks=[]; }); }));
    }
    if(r1.childNodes.length) u.appendChild(r1);
    let r3=null;
    if(th.sp.avatar||th.sp.name){
      const sps=docSpeakers(S.doc,th);
      if(sps.length){
        r3=el('div','spk-strip');
        sps.slice(0,14).forEach(function(i){
          const x=el('button','spk'+(i.missing&&Themes.usesAvatar(th)?' miss':''));
          x.innerHTML=(i.av?'<img alt="" src="'+i.av+'">':'<span class="av" style="background:'+i.color+'">'+esc(initials(i.name))+'</span>')+esc(i.name)+'<span class="cam">프로필</span>';
          x.title=i.name+' 프로필 (이름 · 색 · 사진)';
          on(x,'click',()=>openProfile(i.name,i.raw));
          r3.appendChild(x);
        });
        if(!mobile) u.appendChild(r3);
      }
    }
    if(mobile){
      const mr=el('div','ub-mrow');
      if(S.ui.mark==='hl'&&this._pal) mr.appendChild(this._pal); else if(r3) mr.appendChild(r3);
      if(mr.childNodes.length) u.appendChild(mr);
    }
    this._pal=null;
    function tool(h,fn,onx){ const x=el('button','tool'+(onx?' on':''),h); on(x,'click',fn); return x; }
  }
};

/* ---------- 손잡이 끌기 공통 ----------
   손 떨림 · 터치 튐에 안 흔들리게: 처음 누른 손가락만 따르고(두 번째 손가락은 무시),
   조금(터치 9px · 마우스 3px) 움직인 뒤부터 끈다 — 눌렀다 떼기만 하면 아무것도 바뀌지 않는다.
   브라우저가 끌기를 가져가면(pointercancel) 처음대로 되돌린다 */
function slopNew(e){ return {pid:e?e.pointerId:null,x0:e?e.clientX:0,y0:e?e.clientY:0,sl:e&&e.pointerType==='mouse'?3:9,go:false,bx:0,by:0}; }
/* 1.10.6 — 끌기가 시작되는 순간 잡은 것이 손가락까지 한 번에 튀던 것(폰 9px)을 없앤다: 문턱을 넘은 만큼(bx · by)을 빼고 그 자리에서부터 따라온다.
   끄는 쪽은 (지금 − 누른 곳 − g.bx) 로 잰다 — slopDX · slopDY */
function slopOk(g,e){
  if(!g||(g.pid!=null&&e.pointerId!==g.pid)) return false;
  if(!g.go){
    const dx=e.clientX-g.x0, dy=e.clientY-g.y0, d=Math.hypot(dx,dy);
    if(d>=g.sl){ g.go=true; g.bx=d?dx*g.sl/d:0; g.by=d?dy*g.sl/d:0; }
  }
  return g.go;
}
function slopDX(g,e,x){ return e.clientX-x-((g&&g.bx)||0); }
function slopDY(g,e,y){ return e.clientY-y-((g&&g.by)||0); }
/* 붙는 자리(가장자리 · 가운데): 한 번 붙으면 조금 더 멀어져야 떨어진다 — 손을 뗄 때의 떨림으로 어긋나지 않게 */
function snapPick(list,v,tol,prev){
  if(prev!=null&&list[prev]&&Math.abs(v-list[prev][0])<tol*1.8) return prev;
  const i=list.findIndex(a=>Math.abs(v-a[0])<tol); return i<0?null:i;
}
/* ---------- 사진 창 ---------- */
/* 사진 칸(테마 사진 · 가장자리 사진 창) 고치기 — 나눈 장에서 이 장에만 따로 넣은 사진이 있으면 그것을, 없으면 모든 장이 같이 쓰는 것을.
   창 폭(size) 같은 틀은 늘 모든 장 같이 */
function panelRef(id,page){
  const pg=page==null?S.page:page, slot=/^slot:/.test(id)?id.slice(5):null;
  const key=()=>slot?photoAdjKey(S.doc.theme,slot):id;
  const own=()=>!!pagePhoto(S.doc,pg,key());
  const sharedGet=()=>slot?docPhoto(S.doc,S.doc.theme,slot):Object.assign({},(S.doc.panels||[]).find(p=>p.id===id)||{});
  function sharedSet(d,o){
    o=Object.assign({},o);
    if(slot){
      if('asset' in o){ d.photoT=d.photoT||{}; d.photoT[d.theme]=o.asset||''; delete o.asset; }
      if(Object.keys(o).length){ d.photoAdj=d.photoAdj||{}; const k=photoAdjKey(d.theme,slot); d.photoAdj[k]=Object.assign({},d.photoAdj[k]||{},o); }
    }else{ const p=(d.panels||[]).find(x=>x.id===id); if(p) Object.assign(p,o); }
  }
  function ownSet(d,o){ d.pagePh=d.pagePh||{}; const P=d.pagePh[pg]=d.pagePh[pg]||{}; P[key()]=Object.assign({},P[key()]||{},o); }
  return {
    page:pg, own:own,
    get:()=>slot?docPhoto(S.doc,S.doc.theme,slot,pg):Object.assign(sharedGet(),pagePhoto(S.doc,pg,id)||{}),
    set:(o,live)=>change(d=>{
      if(!own()){ sharedSet(d,o); return; }
      const ph={}, rest={};
      Object.keys(o).forEach(k=>{ (PAGE_PH_KEYS.indexOf(k)>=0?ph:rest)[k]=o[k]; });
      if(Object.keys(ph).length) ownSet(d,ph);
      if(Object.keys(rest).length) sharedSet(d,rest);
    },{hist:!live}),
    /* 이 장만 따로: 지금 모든 장이 같이 쓰는 사진 · 위치를 이 장 것으로 옮겨 놓고 o 를 얹는다 */
    makeOwn:(o)=>{
      const cur=sharedGet(), base={};
      PAGE_PH_KEYS.forEach(k=>{ if(cur[k]!=null&&cur[k]!=='') base[k]=cur[k]; });
      change(d=>ownSet(d,Object.assign(base,o||{})));
    },
    /* 모든 장과 같게: 이 장에만 넣은 사진을 치운다 */
    dropOwn:()=>change(d=>{ const P=(d.pagePh||{})[pg]; if(P){ delete P[key()]; if(!Object.keys(P).length) delete d.pagePh[pg]; } }),
    /* 모든 장에: 장마다 따로 넣은 것을 모두 치운다 */
    dropAll:()=>change(d=>{ const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ delete A[n][key()]; if(!Object.keys(A[n]).length) delete A[n]; }); },{hist:false})
  };
}
/* 나눈 장이면 사진을 이 장에만 넣을지, 모든 장에 넣을지 */
async function askPagePlace(){
  if(!(S.pages>1)) return 'all';
  return Modal.choice('어느 장에 넣을까요?','지금 '+(S.page+1)+' / '+S.pages+' 장을 보고 있어요.',[
    {t:'이 장에만',d:(S.page+1)+'번째 장만 — 다른 장은 그대로',v:'one'},
    {t:'모든 장에',d:'나눈 장 모두 이 사진으로 (장마다 따로 넣은 사진도 바뀜)',v:'all'}]);
}
/* 손잡이 막대는 미리보기 안에서만 — 폭이 모자라면 줄을 바꾼다 */
/* 고치기 막대: 왼쪽 손잡이(⋮⋮)나 빈 곳을 끌면 막대를 옮기고, 손잡이를 누르면 접어 치운다(다시 누르면 펼침).
   옮긴 자리 · 접힘은 같은 것을 고치는 동안 남는다 (다른 사진 · 글상자를 열면 처음 자리) */
function barPlace(bar,x,y){
  bar.style.position='fixed'; bar.style.maxWidth=Math.max(160,innerWidth-16)+'px';
  const w=bar.offsetWidth, h=bar.offsetHeight;
  bar.style.left=Math.round(clamp(x,4,Math.max(4,innerWidth-w-4)))+'px';
  bar.style.top=Math.round(clamp(y,4,Math.max(4,innerHeight-h-4)))+'px';
}
function barGrip(bar,key){
  const g=el('span','bar-grip',ico('grip',14)); g.title='끌어서 막대 옮기기 · 누르면 접기/펼치기'; g.setAttribute('aria-label','막대 옮기기 · 접기');
  bar.insertBefore(g,bar.firstChild);
  const B=S.ui.barPos&&S.ui.barPos.key===key?S.ui.barPos:null;
  if(B&&B.min) bar.classList.add('min');
  if(B&&B.x!=null){ bar._moved=true; barPlace(bar,B.x,B.y); }
  on(bar,'pointerdown',function(e){
    if(e.target!==bar&&!e.target.closest('.bar-grip,.pnl-hint')) return;
    e.preventDefault(); e.stopPropagation();
    try{ bar.setPointerCapture(e.pointerId); }catch(_){}
    const r=bar.getBoundingClientRect(), st={x:e.clientX,y:e.clientY,l:r.left,t:r.top,moved:false,grip:!!e.target.closest('.bar-grip'),pid:e.pointerId,bx:0,by:0};
    /* 1.10.6 — 잡은 손가락만 · 문턱(5px)을 넘은 자리에서부터 따라온다(한 번에 튀지 않게) */
    const mv=ev=>{ if(ev.pointerId!==st.pid) return; const dx=ev.clientX-st.x, dy=ev.clientY-st.y, d=Math.hypot(dx,dy);
      if(!st.moved){ if(d<5) return; st.bx=dx*5/d; st.by=dy*5/d; }
      st.moved=true; bar.classList.add('dragging'); bar._moved=true; barPlace(bar,st.l+dx-st.bx,st.t+dy-st.by); };
    const up=ev=>{
      if(ev.pointerId!==st.pid) return;
      bar.removeEventListener('pointermove',mv); bar.removeEventListener('pointerup',up); bar.removeEventListener('pointercancel',up);
      bar.classList.remove('dragging');
      const cur=S.ui.barPos&&S.ui.barPos.key===key?S.ui.barPos:{key:key};
      if(st.moved){ const q=bar.getBoundingClientRect(); cur.x=q.left; cur.y=q.top; }
      else if(ev.type==='pointerup'&&st.grip){   /* 잡은 채라 놓을 때의 대상은 막대 — 누른 곳으로 판단 */
        cur.min=!cur.min; bar.classList.toggle('min',cur.min);
        if(bar._moved){ const q=bar.getBoundingClientRect(); barPlace(bar,q.left,q.top); }
      }
      S.ui.barPos=cur;
    };
    bar.addEventListener('pointermove',mv); bar.addEventListener('pointerup',up); bar.addEventListener('pointercancel',up);
  });
}
function clampBar(bar){
  const o=Preview.ovl; if(!o) return;
  if(bar._moved) return;   /* 손으로 옮긴 막대는 그 자리 그대로 */
  const W=parseFloat(o.style.width)||o.offsetWidth, H=parseFloat(o.style.height)||o.offsetHeight;
  if(innerWidth<=860){
    /* 폰: 다른 막대와 절대 겹치지 않게 — 오른쪽 기둥(도구함 · 되돌리기 · 배율)의 왼쪽까지만, 위 배경 줄 아래로.
       자리: 기준(사진 손잡이 상자 등)이 있으면 그 조금 아래 → 안 되면 위 → 그래도 안 되면 칸 안. 없으면 미리보기 칸 아래쪽 */
    const st=$('#stage').getBoundingClientRect();
    let right=innerWidth-8;
    $$('#rcol .dock-in, #zoomRow > :not([hidden]), #histPill:not([hidden])').forEach(function(n){ if(!n.offsetWidth) return; const q=n.getBoundingClientRect(); right=Math.min(right,q.left-8); });
    const bb=$('#bgBar'), bq=bb&&!bb.hidden&&bb.offsetHeight?bb.getBoundingClientRect():null;
    const topMin=Math.max(st.top+8,bq?bq.bottom+6:0), vis=Math.min(st.bottom,innerHeight)-6;
    bar.style.position='fixed'; bar.style.maxWidth=Math.max(160,right-8)+'px';
    const w=bar.offsetWidth, h=bar.offsetHeight, a=bar._anchor?bar._anchor():null;
    const cx=a?a.left+a.width/2:(right+8)/2;
    bar.style.left=Math.round(Math.max(8,Math.min(cx-w/2,right-w)))+'px';
    let top;
    if(a){
      const below=a.bottom+10, above=a.top-h-10;
      top=below+h<=vis?below:above>=topMin?above:Math.max(topMin,Math.min(below,vis-h));
    }else top=Math.max(topMin,st.bottom-h-26);
    bar.style.top=Math.round(top)+'px';
    return;
  }
  bar.style.maxWidth=Math.max(150,W-8)+'px';
  const l=clamp(parseFloat(bar.style.left)||0,4,Math.max(4,W-bar.offsetWidth-4));
  const t=clamp(parseFloat(bar.style.top)||0,4,Math.max(4,H-bar.offsetHeight-4));
  bar.style.left=l+'px'; bar.style.top=t+'px';
}
function panelSideSize(id){
  if(/^slot:/.test(id)){ const slot=id.slice(5), p=(TH().panels||[]).find(x=>x.slot===slot); return p?+p.size||30:30; }
  return 30;
}
function panelSide(id){
  if(/^slot:/.test(id)){ const slot=id.slice(5), p=(TH().panels||[]).find(x=>x.slot===slot); return p?p.side:null; }
  const p=(S.doc.panels||[]).find(x=>x.id===id); return p?p.side:null;
}
/* 테마 사진 칸: 테마 패널 크기를 문서에서 바꾸면 doc.photos 쪽에 size 를 둔다 */
/* 사진 테마들이 함께 쓰는 사진을 바꾼다 — 새 사진이면 테마마다 맞춰 둔 위치 · 배율은 지우고 흑백 · 폭 · 그라데이션은 둔다 */
/* 이 테마의 사진만 바꾼다 (다른 사진 테마는 그대로) — 위치 · 배율도 이 테마 것만 처음대로 */
function setMainPhoto(asset){
  change(d=>{
    d.photoT=d.photoT||{}; d.photoT[d.theme]=asset||'';
    const A=d.photoAdj||{};
    Object.keys(A).forEach(k=>{ if(k.indexOf(d.theme+'/')===0) ['ox','oy','zoom','dx','dy'].forEach(x=>{ delete A[k][x]; }); });
  });
}
async function choosePhoto(id){
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:'사진 고르기'});
  if(!asset) return;
  const where=await askPagePlace(); if(!where) return;
  const P=panelRef(id), fresh={asset:asset,ox:50,oy:50,zoom:1,dx:0,dy:0};
  if(where==='one'){ P.makeOwn(fresh); toast((S.page+1)+'번째 장에만 넣었습니다 — 다른 장은 그대로'); return; }
  if(S.pages>1) P.dropAll();
  if(/^slot:/.test(id)) setMainPhoto(asset); else P.set(fresh);
  toast('사진을 넣었습니다 — 사진을 꾹(두 번) 누르면 위치 · 폭을 고칩니다');
}
/* 카톡 · 메모: 글 · 대사 사이에 사진 */
async function addInline(spec){
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:'이 자리에 사진 넣기'});
  if(!asset) return;
  const L=TH().layout;
  const it={id:'i'+uid(5),asset:asset,at:spec.at,pos:spec.pos||'before',w:L==='chat'?75:100};
  change(function(d){
    d.inl=d.inl||[];
    let i=-1;
    if(spec.beforeId) i=d.inl.findIndex(v=>v.id===spec.beforeId);
    else if(spec.afterId){ i=d.inl.findIndex(v=>v.id===spec.afterId); if(i>=0) i++; }
    else if(spec.first) i=d.inl.findIndex(v=>v.at===it.at&&(v.pos||'before')===it.pos);
    if(i>=0&&i<d.inl.length) d.inl.splice(i,0,it); else d.inl.push(it);
  });
  toast('사진을 넣었습니다 — 아래 손잡이로 높이, 사진 옆 % 로 폭, ✕ 로 빼기');
}
/* 1.10.6 사진 옮기기 놓기 — src {kind:'pnl'|'inl', id} → t {kind:'edge', side} | {kind:'gap', spec, fl:''|'l'|'r'}.
   사진 창 → 사진 창: 쪽만 바꾸고(가로 ↔ 세로가 바뀌면 크기 · 자르기 위치는 처음대로), 글 사이 사진 → 글 사이 사진: 폭 · 높이 · 모서리를 지킨다.
   옮긴 사진을 그대로 고치는 중으로 둔다 */
function photoPut(src,t){
  const hz=k=>k==='left'||k==='right', chat=TH().layout==='chat';
  let nid=null, kind=null;
  if(src.kind==='pnl'&&t.kind==='edge'){ const p0=(S.doc.panels||[]).find(p=>p.id===src.id); if(p0&&p0.side===t.side){ scheduleRender(); return null; } }
  change(function(d){
    d.panels=d.panels||[]; d.inl=d.inl||[];
    let P=null, I=null;
    if(src.kind==='pnl'){
      const i=d.panels.findIndex(p=>p.id===src.id); if(i<0) return; P=d.panels.splice(i,1)[0];
      /* 이 장에 따로 넣은 사진이 있으면 그 사진으로 옮긴다 */
      const own=typeof pagePhoto==='function'?pagePhoto(d,S.page,P.id):null; if(own&&own.asset&&t.kind!=='edge') P=Object.assign({},P,{asset:own.asset});
      /* 사진 창이 글 사이 사진이 되면 장마다 따로 넣어 둔 것도 걷는다(창 지우기와 같게) */
      if(t.kind!=='edge'){ const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ delete A[n][src.id]; if(!Object.keys(A[n]).length) delete A[n]; }); }
    }
    else{ const i=d.inl.findIndex(x=>x.id===src.id); if(i<0) return; I=d.inl.splice(i,1)[0]; }
    const asset=(P||I).asset;
    if(t.kind==='edge'){
      let np;
      if(P){ np=Object.assign({},P,{side:t.side}); if(hz(P.side)!==hz(t.side)){ np.size=hz(t.side)?36:40; np.dx=0; np.dy=0; np.zoom=1; np.ox=50; np.oy=50; } }
      else np={id:'p'+uid(5),side:t.side,size:hz(t.side)?36:40,fade:'end',fadeSize:45,asset:asset,ox:50,oy:50,zoom:1,filter:'none'};
      d.panels.push(np); nid=np.id; kind='pnl';
    }else{
      const it=I?Object.assign({},I):{id:'i'+uid(5),asset:asset,w:chat?75:100};
      it.at=t.spec.at; it.pos=t.spec.pos||'before';
      if(t.fl){ if(!it.fl&&!(+it.w<=60)) it.w=40; it.fl=t.fl; delete it.bleed; }
      else if(it.fl){ delete it.fl; if(+it.w===40) it.w=chat?75:100; }
      const sp=t.spec; let i=-1;
      if(sp.beforeId) i=d.inl.findIndex(v=>v.id===sp.beforeId);
      else if(sp.afterId){ i=d.inl.findIndex(v=>v.id===sp.afterId); if(i>=0) i++; }
      else if(sp.first) i=d.inl.findIndex(v=>v.at===it.at&&(v.pos||'before')===it.pos);
      if(i>=0&&i<d.inl.length) d.inl.splice(i,0,it); else d.inl.push(it);
      nid=it.id; kind='inl';
    }
  });
  if(!nid){ scheduleRender(); return null; }
  S.ui.sel=null; S.ui.rgn=false; S.ui.addPhoto=false;
  if(kind==='pnl'){ S.ui.inl=null; S.ui.panel=nid; } else { S.ui.panel=null; S.ui.inl=nid; }
  toast(t.kind==='edge'?{top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'}[t.side]+' 사진 창으로 옮겼습니다':t.fl?'글 '+(t.fl==='l'?'왼쪽':'오른쪽')+' 옆으로 옮겼습니다':'문단 사이로 옮겼습니다');
  scheduleRender();
  return nid;
}
async function addPanel(side){
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:{top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'}[side]+'에 사진 창 더하기'});
  if(!asset) return;
  const fade=await Modal.choice('그라데이션을 넣을까요?','사진 안쪽 가장자리가 바탕색으로 자연스럽게 번져 들어갑니다.',[
    {t:'그라데이션 넣기',d:'바탕으로 스며들게',v:'end'},{t:'그라데이션 없이',d:'선명한 경계로',v:'none'}]);
  if(fade==null) return;
  change(d=>{ d.panels=d.panels||[]; d.panels.push({id:'p'+uid(5),side:side,size:(side==='left'||side==='right')?36:40,fade:fade,fadeSize:45,asset:asset,ox:50,oy:50,zoom:1,filter:'none'}); });
  S.ui.addPhoto=false;
  toast('사진 창을 더했습니다 — 꾹(두 번) 누르면 폭 · 자르기 위치를 고칩니다');
}
/* 이 글에서만 그 캐릭터 프사 빼기 / 다시 넣기 */
/* 말풍선 · 웹소설 꼴: 이어지는 같은 사람 대사를 모아보기(프로필 처음 한 번) ↔ 따로보기(대사마다 프로필) */
function toggleBubGroup(){
  const th=TH(), on_=th.sp.group===false||(th.layout==='novel'&&!th.sp.group);
  setOv('sp.group',on_);
  if(S.ui.tab==='style'&&typeof paneStyle==='function') paneStyle();
  const bub=th.layout==='ooc';
  toast(on_?'모아보기 — 이어지는 같은 사람 '+(bub?'말풍선':'대사')+'는 프로필 · 이름을 처음 한 번':'따로보기 — '+(bub?'말풍선':'대사')+'마다 프로필 · 이름');
}
function toggleAvatar(name){
  const th=TH(); if(!th.sp.avatar) return;
  let off=false;
  change(d=>{ d.noAv=d.noAv||[]; const i=d.noAv.indexOf(name); if(i>=0) d.noAv.splice(i,1); else { d.noAv.push(name); off=true; } });
  toast(off?name+' 프사를 뺐습니다 — 이름을 다시 누르면 돌아옵니다':name+' 프사를 다시 넣었습니다');
}
/* 미리보기에서 프사를 누르면: 그 캐릭터 프사 모음에서 이 글에 쓸 프사를 바로 고른다 (doc.avPick — 프로필 기본 프사는 그대로) */
function avQuick(name){
  const c=Chars.find(name);
  if(!c||!avList(c).length){ openProfile(name); return; }
  const th=TH(), cur=avFor(c,S.doc), picked=!!(S.doc.avPick&&S.doc.avPick[c.id]);
  const r=({circle:'50%',round:'28%',square:'8px'})[c.shape||th.sp.shape]||'50%';
  let M=null;
  const use=a=>{ change(dd=>{ dd.avPick=Object.assign({},dd.avPick); if(a) dd.avPick[c.id]=a; else delete dd.avPick[c.id]; dd.noAv=(dd.noAv||[]).filter(x=>x!==name&&x!==c.name); }); scheduleRender(); if(M) M.close(); };
  const body=el('div','avq-w');
  const g=el('div','avq');
  avList(c).forEach(function(x){
    const b=el('button','avq-it'+(x.a===cur?' on':'')); b.title=x.a===cur?'지금 쓰는 프사':'이 프사로'; b.setAttribute('aria-label',b.title);
    b.innerHTML='<img alt="" src="'+Assets.url(x.a)+'">'; $('img',b).style.borderRadius=r;
    on(b,'click',()=>use(x.a)); g.appendChild(b);
  });
  const add=el('button','avq-it add','＋'); add.title='새 사진 올려서 쓰기'; add.setAttribute('aria-label',add.title); add.style.borderRadius=r;
  on(add,'click',async()=>{ let src='',k=null;
    const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,title:(c.name||'캐릭터')+' 프로필 사진',prof:true,guide:avGuide(c.shape||th.sp.shape),onSource:(s,kk)=>{ src=s; k=kk; }});
    if(!id) return;
    const L=avList(c); if(!L.some(x=>x.a===id)) L.push(k?{a:id,s:src||'',k:k}:{a:id,s:src||''}); c.avatars=L; if(!c.avatar){ c.avatar=id; c.avatarSrc=src||''; }
    await Chars.save(c); PCache.k=''; refreshPanes(['settings']); use(id); });
  g.appendChild(add); body.appendChild(g);
  const acts=el('div','chips avq-a');
  if(picked){ const b=el('button','chip',S.doc.room?'방 연결대로':'기본 프사대로'); on(b,'click',()=>use('')); acts.appendChild(b); }
  { const b=el('button','chip','이 글에서 프사 빼기'); on(b,'click',()=>{ if(M) M.close(); toggleAvatar(name); }); acts.appendChild(b); }
  { const b=el('button','chip','프로필 열기'); on(b,'click',()=>{ if(M) M.close(); openProfile(name); }); acts.appendChild(b); }
  body.appendChild(acts);
  body.appendChild(el('div','hint','이 글에서만 바뀝니다. 이름을 누르면 프사 빼기 · 길게 누르면 프로필.'));
  M=Modal.open({title:(c.name||name)+' 프사',body:body,cls:'small',buttons:[{t:'닫기'}]});
}
/* 프로필: 이름에 붙는 색 · 사진 (캐릭터 목록에 저장 — 설정 → 캐릭터에서도 고침) */
function openProfile(name,raw,po){
  raw=raw||name; po=po||{};
  const th=TH();
  /* 같은 이름(다른 이름 포함)이 저장돼 있으면 언제나 그 프로필 — 꾸밈 · 빈칸 · 보이지 않는 글자가 달라도.
     설정 탭(모바일)에서 열면 그 카드의 프로필 그대로(po.c) — 이 글에만 쓰는 칸(이 글 프사)은 뺀다 */
  const c=po.c||Chars.find(raw)||Chars.find(name);
  const fromSet=!!po.c;
  const d={avatars:c?avList(c):[],keepAlias:c?c.keepAlias!==false:true,name:c?c.name:name,aliases:c?(c.aliases||[]).slice():[],color:c&&c.color&&TINTS.indexOf(c.color)<0?c.color:'',avatar:c?c.avatar||'':'',avatarSrc:c?c.avatarSrc||'':'',role:c?c.role||'char':'char',shape:c?c.shape||'':'',fav:!!(c&&c.fav)};
  let hide=(S.doc.noAv||[]).indexOf(name)>=0;
  const body=el('div','prof');
  const top=el('div','prof-top');
  const av=el('div','prof-av');
  const paint=function(){
    av.innerHTML=''; av.style.background=''; av.style.color='';
    const u=d.avatar&&Assets.url(d.avatar);
    if(u){ const im=el('img'); im.src=u; im.alt=''; av.appendChild(im); }
    else { const bg=d.color||neutralInk(th); av.style.background=bg; av.style.color=inkOn(bg); av.textContent=initials(d.name||'?'); }
    rm.hidden=!d.avatar; fx.hidden=!d.avatar;
    /* 프사 모음 다시 그리기 (여러 장이면 눌러서 바꿔 쓰기) */
    if(galW){ galW.innerHTML=''; if(avList(d).length) galW.appendChild(avGallery(d,{shape:d.shape||th.sp.shape,allowEmpty:true,changed:paint})); galW.hidden=!avList(d).length; }
    av.style.borderRadius=({circle:'50%',round:'28%',square:'8px'})[d.shape||th.sp.shape]||'50%';
  };
  const btns=el('div','prof-btns');
  const ch=UI.btn(ico('img')+'사진 바꾸기',async()=>{ let src='',k=null; const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,title:(d.name||'캐릭터')+' 프로필 사진',prof:true,guide:avGuide(d.shape||th.sp.shape),onSource:(x,kk)=>{ src=x; k=kk; }}); if(id){ avAdd(d,id,src,k); paint(); } });
  /* 이미 올린 프사 다시 고치기(자르기 · 확대 · 자리): 자르기 전 사진이 남아 있으면 그것으로, 없으면 지금 프사로 */
  const fx=UI.btn('사진 고치기',async()=>{ const u=Assets.url(d.avatarSrc)||Assets.url(d.avatar); if(!u) return;
    const r=await Crop.open(u,avCropOpts(d,d.shape||th.sp.shape,(d.name||'캐릭터')+' 프로필 사진 고치기')); if(!r) return;
    const nid=await Assets.add(r.data,{w:r.w,h:r.h}); avSwap(d,d.avatar,nid,Assets.url(d.avatarSrc)?r.crop:null); paint(); },'ghost');
  const rm=UI.btn('사진 빼기',async()=>{ const a=d.avatar; if(!a||!(await Modal.confirm('프사 지우기',(d.name||'이 캐릭터')+'의 이 프사를 지울까요?','지우기'))) return; avDel(d,a); paint(); },'ghost');
  btns.appendChild(ch); btns.appendChild(fx); btns.appendChild(rm);
  top.appendChild(av); top.appendChild(btns); body.appendChild(top);
  /* 프사 모음: 여러 장 올려 두고 원하는 것을 눌러 쓰기 */
  const galW=el('div','prof-gal'); body.appendChild(galW);
  /* 발췌기로 넘겨받은 글(방이 붙은 글): 방에 연결된 프사 말고 다른 프사를 이 글에서만 쓰기 — 저장하면 doc.avPick */
  let pick=c&&S.doc.avPick&&S.doc.avPick[c.id]||'';
  if(c&&!fromSet&&S.doc.room&&avList(c).length>1){
    const roomAv=avFor(c,{room:S.doc.room});
    const pw=el('div','avg avp');
    const drawP=function(){
      pw.innerHTML='';
      const L=avList(d), cur=pick&&L.some(x=>x.a===pick)?pick:'';
      const au=el('button','chip sm'+(cur?'':' on'),roomAv!==c.avatar?'방 연결대로':'기본대로'); au.title='이 글도 방 연결(없으면 기본 프사)대로';
      on(au,'click',()=>{ pick=''; drawP(); }); pw.appendChild(au);
      L.forEach(function(x){
        const b=el('button','avg-it'+(x.a===cur?' on':'')); b.title=x.a===roomAv?'방에 연결된 프사':'이 글에서 이 프사 쓰기'; b.setAttribute('aria-label',b.title);
        b.innerHTML='<img alt="" src="'+Assets.url(x.a)+'">'; $('img',b).style.borderRadius=({circle:'50%',round:'28%',square:'6px'})[d.shape||th.sp.shape]||'50%';
        on(b,'click',()=>{ pick=x.a; drawP(); }); pw.appendChild(b);
      });
    };
    drawP();
    body.appendChild(UI.fld('이 글 프사',pw,{stack:true,hint:'넘겨받은 방과 상관없이 이 글에서만 고른 프사를 씁니다'}));
  }
  /* 새 이름이면: 기존 프로필과 연동 — 검색해서 고른 프로필의 다른 이름으로 (프사 · 색은 그 프로필, 이름은 그대로) */
  let M=null;
  if(!c&&Chars.list().length){
    const lk=el('div','prof-link');
    lk.appendChild(UI.btn(ico('search')+'기존 프로필과 연동',async()=>{
      const t=await pickProfile('',''); if(!t) return;
      await linkNames(t,[raw,name]);
      if(M) M.close();
      PCache.k=''; refreshPanes(['settings','content']); scheduleRender();
      toast('‘'+name+'’ 를 ‘'+t.name+'’ 프로필과 연동했습니다');
    },'ghost'));
    lk.appendChild(el('span','hint','이미 만든 프로필이 있으면 검색해서 이어 쓰기'));
    body.appendChild(lk);
  }
  body.appendChild(UI.fld('이름',UI.text(d.name,v=>{ d.name=v.trim()||name; paint(); },{live:true})));
  body.appendChild(UI.fld('다른 이름',UI.text(d.aliases.join(', '),v=>{ d.aliases=v.split(/[,，]/).map(x=>x.trim()).filter(Boolean); },{ph:'쉼표로 — 이 이름들도 같은 프로필',live:true})));
  body.appendChild(UI.fld('다른 이름 그대로 사용',UI.toggle(d.keepAlias,v=>{ d.keepAlias=v; }),{hint:'켜면 글에 다른 이름으로 나와도 그 이름 그대로(프사 · 색만 이 프로필), 끄면 프로필 이름으로'}));
  body.appendChild(UI.fld('이름 색',UI.color(d.color,v=>{ d.color=v; paint(); },{allowEmpty:true,top:()=>d.avatar&&Assets.url(d.avatar)?{label:'프사 색',colors:()=>imagePalette(Assets.url(d.avatar),10)}:null}),{hint:'비우면 차분한 회색'}));
  body.appendChild(UI.fld('프사 모양',UI.seg([['','테마대로'],['circle','동그라미'],['round','둥근 네모'],['square','네모']],d.shape,v=>{ d.shape=v; paint(); }),{stack:true}));
  body.appendChild(UI.fld('역할',UI.seg([['char','캐릭터'],['user','나']],d.role,v=>{ d.role=v; })));
  /* 폴더(설정 탭 카드와 같은 값) — 프로필이 있을 때만 */
  let folder=c?c.folder||'':'';
  if(c&&typeof folderOpts==='function'&&charFolders().length) body.appendChild(UI.fld('폴더',UI.select(folderOpts(),folder,v=>{ folder=v; })));
  { const fb=el('button','fv-tg'+(d.fav?' on':''),'<b>★</b><span>'+(d.fav?'즐겨찾기':'즐겨찾기에 넣기')+'</span>'); fb.setAttribute('aria-pressed',d.fav);
    on(fb,'click',()=>{ d.fav=!d.fav; fb.classList.toggle('on',d.fav); fb.setAttribute('aria-pressed',d.fav); fb.lastChild.textContent=d.fav?'즐겨찾기':'즐겨찾기에 넣기'; });
    body.appendChild(UI.fld('즐겨찾기',fb,{hint:'화자를 고를 때 검색 칸 아래 작은 알약으로 먼저 뜹니다'})); }
  /* 표시: 꾸미기 탭의 ‘이름’ · ‘프로필 사진’과 같은 값 (이 테마의 모든 캐릭터) */
  let showName=!!th.sp.name, showAv=!!th.sp.avatar;
  body.appendChild(el('div','cp-lbl','표시 — 꾸미기와 같은 설정 (모든 캐릭터)')).style.margin='12px 0 2px';
  body.appendChild(UI.fld('이름 보이기',UI.toggle(showName,v=>{ showName=v; })));
  let oneRow=null;
  body.appendChild(UI.fld('프로필 사진 보이기',UI.toggle(showAv,v=>{ showAv=v; if(oneRow) oneRow.hidden=!v; })));
  if(th.layout!=='log'&&th.layout!=='memo'&&!fromSet){
    oneRow=UI.fld('이 캐릭터 프사 (이 글에서)',UI.toggle(!hide,v=>{ hide=!v; }),{hint:'끄면 이 글에서 이 캐릭터만 프사를 뺍니다. 미리보기에서 이름이나 프사를 눌러도 됩니다.'});
    oneRow.hidden=!showAv; body.appendChild(oneRow);
  }
  body.appendChild(el('div','hint','저장하면 이 이름이 나올 때마다 같은 프로필이 들어갑니다. 설정 → 캐릭터 · 프로필에서도 고칠 수 있어요.'));
  paint();
  M=Modal.open({title:name+' 프로필',body:body,cls:'small',buttons:[
    {t:'취소'}].concat(fromSet?[{t:'지우기',danger:true,fn:function(){
      Modal.confirm('캐릭터 지우기',(c.name||'이 캐릭터')+'를 지웁니다.','지우기').then(async ok=>{ if(!ok) return; await Chars.remove(c.id); if(typeof charOpen!=='undefined'&&charOpen===c.id) charOpen=null; PCache.k=''; refreshPanes(['settings','content']); scheduleRender(); });
    }}]:[]).concat([
    {t:'저장',pri:true,fn:function(){
      const rec=c||{id:'c'+uid(6),ct:Date.now()};
      rec.name=d.name; rec.keepAlias=d.keepAlias; rec.color=d.color; rec.avatar=d.avatar; rec.avatarSrc=d.avatarSrc||''; rec.avatars=avList(d); rec.role=d.role; rec.shape=d.shape; rec.fav=!!d.fav;
      const al=d.aliases.slice();
      [raw,name].forEach(n=>{ if(n&&norm(n)!==norm(d.name)&&!al.some(a=>norm(a)===norm(n))) al.push(n); });
      rec.aliases=al;
      if(c) Chars.save(rec); else Chars.add(rec);
      if(c&&folder!==(c.folder||'')&&typeof setCharFolder==='function') setCharFolder([c.id],folder).then(()=>refreshPanes(['settings']));
      const was=fromSet?hide:(S.doc.noAv||[]).indexOf(name)>=0;
      if(!fromSet) change(dd=>{ dd.noAv=(dd.noAv||[]).filter(x=>x!==name&&x!==d.name); if(hide) dd.noAv.push(d.name);
        if(c&&(pick||(dd.avPick&&dd.avPick[c.id]))){ dd.avPick=Object.assign({},dd.avPick); if(pick) dd.avPick[c.id]=pick; else delete dd.avPick[c.id]; } });
      if(showName!==!!th.sp.name) Themes.setOv(S.doc.theme,'sp.name',showName);
      if(showAv!==!!th.sp.avatar) Themes.setOv(S.doc.theme,'sp.avatar',showAv);
      if(showName!==!!th.sp.name||showAv!==!!th.sp.avatar){ Hist.commit(); refreshPanes(['style']); favBar(); }
      scheduleRender();
      PCache.k=''; refreshPanes(['settings','content']);
      toast(d.name+' 프로필을 저장했습니다');
    }}
  ])});
}
/* 사진이 들어가는 테마: 사진 바꾸기 (테마를 바꿀 때 묻지 않고, 이 버튼으로) */
async function changePhoto(){
  const th=TH(), slots=Themes.slots(th); if(!slots.length) return;
  let slot=slots[0];
  if(slots.length>1){ slot=await Modal.choice('어느 사진을 바꿀까요?','',slots.map(s=>({t:s==='bg'?'배경 사진':'사진 창',v:s}))); if(!slot) return; }
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:th.name+' — 사진 변경'});
  if(!asset) return;
  const where=await askPagePlace(); if(!where) return;
  if(where==='one'){ panelRef('slot:'+slot).makeOwn({asset:asset,ox:50,oy:50,zoom:1,dx:0,dy:0}); bgBar(); toast((S.page+1)+'번째 장에만 넣었습니다 — 다른 장은 그대로'); return; }
  if(S.pages>1) change(d=>{ const A=d.pagePh||{}; Object.keys(A).forEach(n=>{ Object.keys(A[n]).forEach(k=>{ if(k.indexOf(d.theme+'/')===0) delete A[n][k]; }); if(!Object.keys(A[n]).length) delete A[n]; }); },{hist:false});
  setMainPhoto(asset);
  bgBar();
  toast('사진을 바꿨습니다 — 이 테마에만 들어갑니다 (다른 사진 테마는 따로 고릅니다)');
}
function resetPhoto(){
  setMainPhoto('');
  bgBar(); toast('기본 사진으로 되돌렸습니다');
}
/* 이 테마를 처음대로: 꾸밈 · 사진 위치 · 배율 · 흑백 · 판화 글 자리 — 넣은 사진은 그대로 */
async function resetTheme(){
  const id=S.doc.theme;
  if(!(await Modal.confirm('기본 설정으로','이 테마에서 바꾼 꾸밈 · 사진 위치와 배율 · 흑백 · 글 자리를 처음대로 되돌립니다. 넣어 둔 사진은 그대로 둡니다.','되돌리기'))) return;
  Themes.resetOv(id);
  change(d=>{ const A=d.photoAdj||{}; Object.keys(A).forEach(k=>{ if(k.indexOf(id+'/')===0) delete A[k]; }); if(d.rgnT) delete d.rgnT[id];
    const PP=d.pagePh||{}; Object.keys(PP).forEach(n=>{ Object.keys(PP[n]).forEach(k=>{ if(k.indexOf(id+'/')===0) PP[n][k]=PP[n][k].asset?{asset:PP[n][k].asset}:{}; }); });   /* 장마다 넣은 사진은 그대로, 위치 · 배율만 */
  });
  S.ui.panel=null; S.ui.rgn=false;
  Hist.commit(); refreshAll(); favBar();
  toast('기본 설정으로 되돌렸습니다');
}
async function changeAvatar(name){
  const id=await PhotoPick.open({kind:'photos',crop:'always',aspect:1,maxSide:512,prof:true,title:name+' 프로필 사진'});
  if(!id) return;
  let c=Chars.find(name);
  if(c){ c.avatar=id; await Chars.save(c); } else { Chars.add({name:name,avatar:id}); }
  PCache.k=''; scheduleRender(); refreshPanes(['settings']);
  toast(name+' 프로필을 넣었습니다 — 이 이름이 나오면 늘 이 사진이 씁니다');
}
async function addSticker(){
  const id=await PhotoPick.open({kind:'stickers',crop:'new',trim:true,title:'스티커 넣기'});
  if(!id) return;
  const a=Assets.info(id), pw=Preview.page?Preview.page.offsetWidth:TH().page.w, ph=Preview.page?Preview.page.offsetHeight:800;
  const w=Math.round(Math.min(pw*.28,(a&&a.w)||300));
  const st={id:'s'+uid(5),asset:id,x:Math.round(pw/2),y:Math.round(ph/2),w:w,rot:0,page:S.page,z:Date.now(),fx:{ol:{on:false,w:8,c:'#ffffff'},gl:{on:false,s:16,c:'#ffffff',o:.9},sh:{on:false,x:6,y:8,b:14,c:'#000000',o:.35}}};
  change(d=>{ d.stickers=d.stickers||[]; d.stickers.push(st); });
  S.ui.sel=st.id; refreshInspector();
}
/* 자유이동: 글 사이 사진을 스티커로 바꿔 그 자리에 띄운다 (끄면 글 사이 원래 자리로) */
function inlToSticker(id,r){
  const x=(S.doc.inl||[]).find(v=>v.id===id); if(!x) return;
  const st={id:'s'+uid(5),asset:x.asset,x:Math.round(r.x+r.w/2),y:Math.round(r.y+r.h/2),w:Math.round(r.w),rot:0,page:S.page,z:Date.now(),fx:{ol:{on:false,w:8,c:'#ffffff'},gl:{on:false,s:16,c:'#ffffff',o:.9},sh:{on:false,x:6,y:8,b:14,c:'#000000',o:.35}},fromInl:clone(x)};
  S.ui.inl=null;
  change(d=>{ d.inl=(d.inl||[]).filter(v=>v.id!==id); d.stickers=d.stickers||[]; d.stickers.push(st); });
  S.ui.sel=st.id; refreshInspector(); toast('자유이동 — 끌어 옮기고 손잡이로 크기 · 회전');
}
function gotoPage(i){ S.page=clamp(i,0,S.pages-1); S.ui.sel=null; S.ui.panel=null; scheduleRender(); refreshInspector(); }

/* ---------- 자동 나누기 ---------- */
async function autoSplit(){
  const th=TH();
  const fixed=th.page.h>0;
  const n=await Modal.choice('자동으로 나누기',fixed?'이 테마는 장 높이가 정해져 있습니다.':'몇 장으로 나눌까요? 문단 높이를 재서 고르게 나눕니다.',
    (fixed?[{t:'장 높이에 맞춰 나누기',v:'fit'}]:[]).concat([2,3,4,5].map(k=>({t:k+'장',v:k}))));
  if(!n) return;
  const r=renderDoc(S.doc,merge(th,{page:{h:0}}),{one:true,markEdit:true});
  const host=exportHost(); host.appendChild(r.pages[0]);
  await raf();
  const page=r.pages[0], pr=page.getBoundingClientRect();
  const items=$$('.mm-flow [data-k]',page).filter(x=>!x.parentNode.closest('[data-k]'));
  const tops=[], keys=[];
  items.forEach(x=>{ const k=x.getAttribute('data-k'); if(keys[keys.length-1]===k) return; keys.push(k); tops.push(x.getBoundingClientRect().top-pr.top); });
  const total=page.offsetHeight;
  host.remove();
  if(keys.length<2){ toast('나눌 문단이 하나뿐입니다','warn'); return; }
  const ext=tops.concat([total]), breaks=[];
  if(n==='fit'){
    const chrome=th.page.pad.t+th.page.pad.b+60, cap=th.page.h-chrome;
    let start=ext[0];
    for(let i=1;i<keys.length;i++){ if(ext[i+1]-start>cap){ breaks.push(keys[i-1]); start=ext[i]; } }
  }else{
    const target=(total-ext[0])/n; let acc=1;
    for(let i=1;i<keys.length&&breaks.length<n-1;i++){ if(ext[i]-ext[0]>=target*acc){ breaks.push(keys[i-1]); acc++; } }
  }
  change(d=>{ d.breaks=breaks; });
  S.ui.split=false; S.page=0; scheduleRender();
  toast((breaks.length+1)+'장으로 나눴습니다');
}

/* ---------- 마크 ---------- */
/* 사진 편집 막대의 효과 단추 둘(흑백 | 판화) — 판화를 켜면 판화 색 동그라미(눌러서 펼치기 · 접기: 조합 · 어두운 색 · 밝은 색 · 반전 · 계조).
   o: {cur 지금 효과, base 테마 효과, rec 이 사진 기록, set(바꿀 것), theme: 판화 색을 테마(배경 사진 판화)에 둘 때} */
function fxButtons(bar,o){
  const cur=o.cur||'none', isP=/thresh|duo/.test(cur), isM=cur==='mono', rec=o.rec||{};
  const want=f=>({filter:f===o.base?'':f});
  const grp=el('span','fx-pair');
  const mk=function(lab,onx,fn,t){ const b=el('button','fx-b'+(onx?' on':''),lab); b.title=t; b.setAttribute('aria-pressed',String(onx)); on(b,'click',fn); grp.appendChild(b); };
  mk('흑백',isM,()=>o.set(want(isM?'none':'mono')),'흑백 켜고 끄기');
  mk('판화',isP,()=>{
    if(isP){ o.set(want('none')); return; }
    const v=want(o.base==='duo'?'duo':'thresh');
    if(!o.theme&&!rec.pa){ v.pa=PRINT_PRESETS[0][0]; v.pb=PRINT_PRESETS[0][1]; }
    S.ui.fxOpen=true; o.set(v);
  },'판화(두 색) 켜고 끄기');
  bar.appendChild(grp);
  if(!isP) return;
  const T=TH().bg.photo;
  const tm=!!o.theme, inv=tm?!!T.inv:!!rec.pinv;
  const DK=tm?(inv?T.duoB:T.duoA):(rec.pa||PRINT_PRESETS[0][0]), LT=tm?(inv?T.duoA:T.duoB):(rec.pb||PRINT_PRESETS[0][1]);
  const TH0=tm?(T.th==null?50:+T.th):(rec.pth==null?48:+rec.pth);
  const dot=el('button','fx-dot'+(S.ui.fxOpen?' on':''),'<i></i>'); dot.title=S.ui.fxOpen?'판화 색 접기':'판화 색 펼치기'; dot.setAttribute('aria-label',dot.title); dot.setAttribute('aria-expanded',String(!!S.ui.fxOpen));
  $('i',dot).style.background='linear-gradient(135deg,'+DK+' 50%,'+LT+' 50%)';
  on(dot,'click',()=>{ S.ui.fxOpen=!S.ui.fxOpen; Preview.overlays(); });
  bar.appendChild(dot);
  if(!S.ui.fxOpen) return;
  /* 색 · 계조를 끄는 동안은 잠깐 모았다가 한 번에 (사진을 매번 다시 깎지 않게) */
  let q={}, tmr=0;
  const put=function(a,b,cut,live){
    if(tm){ applyPrint(a,b,live,cut); return; }
    if(a) q.pa=a; if(b) q.pb=b; if(cut!=null) q.pth=cut;
    clearTimeout(tmr); const go=()=>{ const v=q; q={}; o.set(v); };
    if(live) tmr=setTimeout(go,220); else go();
  };
  const pill=el('div','fx-pill'), lc=s=>String(s||'').toLowerCase();
  PRINT_PRESETS.forEach(function(p){
    const c=el('button','fx-c'+(lc(DK)===p[0]&&lc(LT)===p[1]?' on':'')); c.title=p[2]; c.setAttribute('aria-label',p[2]);
    c.style.background='linear-gradient(135deg,'+p[0]+' 50%,'+p[1]+' 50%)';
    on(c,'click',()=>put(p[0],p[1])); pill.appendChild(c);
  });
  const row=el('div','fx-row');
  row.style.setProperty('--cutA',inv?LT:DK); row.style.setProperty('--cutB',inv?DK:LT);
  const pick=function(label,cur,fn){
    const w=el('button','fx-pc','<i></i><span>'+label+'</span>'); $('i',w).style.background=cur;
    on(w,'click',()=>Picker.open({value:cur,anchor:w,onInput:v=>{ $('i',w).style.background=v; fn(v); }}));
    row.appendChild(w);
  };
  pick('어두운 색',DK,v=>put(v,null,null,true));
  pick('밝은 색',LT,v=>put(null,v,null,true));
  const it=el('button','fx-pc fx-inv'+(inv?' on':''),'<span>반전</span>'); it.setAttribute('role','switch'); it.setAttribute('aria-checked',String(inv));
  it.title='반전 — 사진의 어두운 곳엔 밝은 색, 밝은 곳엔 어두운 색 ('+(inv?'켜짐':'꺼짐')+')';
  on(it,'click',()=>{ if(tm){ const id=S.doc.theme; Themes.setOv(id,'bg.photo.duoA',T.duoB); Themes.setOv(id,'bg.photo.duoB',T.duoA); Themes.setOv(id,'bg.photo.inv',!inv); themeCommit(); } else o.set({pinv:inv?'':true}); });
  row.appendChild(it);
  if(cur==='thresh'){
    const cut=el('span','fx-cut'); cut.appendChild(el('span','lbl','계조'));
    const sl=UI.slider({min:5,max:95,step:1,value:TH0,noSteps:true,onInput:v=>put(null,null,v,true),onChange:v=>put(null,null,v,false)});
    sl.title='이 밝기보다 어두운 곳은 어두운 색, 밝은 곳은 밝은 색';
    cut.appendChild(sl); row.appendChild(cut);
  }
  pill.appendChild(row);
  bar.appendChild(pill);
}
/* 삭제 · 가리기 · 형광펜을 켠 채 다른 메뉴(단추 · 탭)를 누르면 풀린다 — 미리보기 · 칠하기 막대 · 색 고르기 · 되돌리기 · 그 도구 단추는 그대로 */
const MARK_KEEP='#pageHost,#underbar,.mkbar,.cpick,#histPill,.modal,.hlpal';
document.addEventListener('click',function(e){
  if(!S.ui||!S.ui.mark) return;
  const t=e.target&&e.target.closest&&e.target.closest('button,[role=tab],[role=switch],select,a,summary,input');
  if(!t||t.closest(MARK_KEEP)) return;
  const lb=t.getAttribute('aria-label')||'';
  if(t.classList.contains('tb')&&/^(효과|삭제|형광펜)( |·|$)/.test(lb)) return;
  setMarkTool(null);
},true);
function setMarkTool(t){
  if(t==='mask') t='del';   /* 삭제 · 가리기는 한 도구 */
  MarkBar.hide();
  S.ui.mark=t; S.ui.sel=null; S.ui.panel=null;
  document.body.classList.toggle('marking',!!t);
  scheduleRender(); refreshInspector();
}
function textBefore(root,node){
  let n=0; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,MARK_TXT); let t;
  while((t=w.nextNode())){ if(t===node||(node.nodeType===1&&node.contains(t))) break; if(node.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING) break; n+=t.nodeValue.length; }
  return n;
}
function offsetIn(root,node,off){
  /* 따옴표 안에서 시작 · 끝나면 따옴표 바로 앞 · 뒤로 */
  const qn=node.nodeType===3&&node.parentNode&&node.parentNode.classList&&node.parentNode.classList.contains('mm-q')?node.parentNode:null;
  if(qn) return textBefore(root,qn);
  if(node.nodeType===3) return textBefore(root,node)+off;
  let n=textBefore(root,node.childNodes[off]||node);
  if(!node.childNodes[off]&&node!==root) n=textBefore(root,node)+textLen(node);
  if(!node.childNodes[off]&&node===root) n=textLen(root);
  return n;
}
function applySelectionMark(type,color,fx){
  const T=type||S.ui.mark;
  if(!T) return false;
  const sel=getSelection(); if(!sel||sel.isCollapsed||!sel.rangeCount) return false;
  const rg=sel.getRangeAt(0), page=Preview.page; if(!page||!page.contains(rg.commonAncestorContainer)) return false;
  const add=[];
  $$('[data-b]',page).forEach(function(n){
    if(!rg.intersectsNode(n)) return;
    const tot=textLen(n);
    let s=0,e=tot;
    if(n.contains(rg.startContainer)) s=offsetIn(n,rg.startContainer,rg.startOffset);
    if(n.contains(rg.endContainer)) e=offsetIn(n,rg.endContainer,rg.endOffset);
    s=clamp(s,0,tot); e=clamp(e,0,tot);
    if(e>s){ const m={id:'m'+uid(5),q:1,b:n.getAttribute('data-b'),s:s,e:e,t:T,c:T==='hl'?(color||Settings.hlColors[S.ui.hlColor]):undefined}; if(T==='fx') m.fx=Object.assign({},fx||{}); add.push(m); }
  });
  sel.removeAllRanges();
  if(!add.length) return false;
  change(d=>{ d.marks=(d.marks||[]).concat(add); });
  return add.map(m=>m.id);
}

/* ---------- 칠하기 막대: 글을 먼저 끌어 고르고 → 형광펜 색 · 가리기 · 삭제 ----------
   PC 는 언제든 미리보기 글을 끌면, 폰은 형광펜(고르기)을 켜고 길게 눌러 고르면 고른 글 옆에 뜬다.
   칠한 곳을 누르면 색 바꾸기 · 지우기 */
const MarkBar={
  el:null, range:null,
  hide:function(){
    if(this.el){ this.el.remove(); this.el=null; } this.range=null; this.keep=false;
    /* 효과: 모두 끈 채 닫으면 그 표시는 지운다 */
    if(this.fxIds){ const ids=this.fxIds; this.fxIds=null; if(this.fxEmpty){ this.fxEmpty=false; change(d=>{ d.marks=(d.marks||[]).filter(m=>ids.indexOf(m.id)<0); }); } }
    if(this._dirty){ this._dirty=false; scheduleRender(); }
  },
  /* 글자 효과 막대: B · I · 취소선 · 밑줄 · 글자색 — 누르면 바로 (처음 누를 때 표시를 만들고, 그 뒤로는 그 표시를 고친다). 막대는 열린 채 */
  fxBar:function(b,st){
    const self=this;
    const put=function(live){
      const o={}; ['b','i','s','u'].forEach(k=>{ if(st[k]) o[k]=true; }); if(st.c) o.c=st.c;
      self.fxEmpty=!Object.keys(o).length;
      if(!self.fxIds){
        const r=self.range; if(!r||self.fxEmpty) return;
        const sel=getSelection(); sel.removeAllRanges(); try{ sel.addRange(r); }catch(e){ return; }
        self.keep=true;
        const ids=applySelectionMark('fx',null,o); if(ids&&ids.length){ self.fxIds=ids; self.range=null; }
        return;
      }
      const ids=self.fxIds; self.keep=true;
      change(d=>{ (d.marks||[]).forEach(m=>{ if(ids.indexOf(m.id)>=0) m.fx=o; }); },live?{hist:false}:undefined);
    };
    const tg=function(k,html,title){
      const x=el('button','tx fx'+(st[k]?' on':''),html); x.title=title; x.setAttribute('aria-label',title); x.setAttribute('aria-pressed',!!st[k]);
      on(x,'click',()=>{ st[k]=!st[k]; x.classList.toggle('on',!!st[k]); x.setAttribute('aria-pressed',!!st[k]); put(); });
      b.appendChild(x);
    };
    tg('b','<b>B</b>','굵게'); tg('i','<i>I</i>','기울임'); tg('s','<s>S</s>','취소선'); tg('u','<u>U</u>','밑줄');
    const cb=el('button','tx fx col','<i></i><span>글자색</span>'); cb.title='고른 글자 색 바꾸기'; const cw=$('i',cb);
    const paintC=()=>{ cw.style.background=st.c||'transparent'; cw.classList.toggle('none',!st.c); };
    paintC();
    on(cb,'click',()=>{ const v0=st.c||((Preview.page&&getComputedStyle(Preview.page).color)?toHex(parseColor(getComputedStyle(Preview.page).color)):'#222222');
      Picker.open({value:v0,anchor:cb,onInput:v=>{ st.c=v; paintC(); put(true); },onClose:()=>{ if(self.fxIds) Hist.commit(); }}); });
    b.appendChild(cb);
    const cx=el('button','tx fx cx','색 빼기'); cx.title='글자색을 원래대로'; cx.hidden=!st.c;
    on(cx,'click',()=>{ st.c=null; paintC(); cx.hidden=true; put(); });
    on(cb,'click',()=>{ cx.hidden=false; });
    b.appendChild(cx);
  },
  place:function(r){
    this._anchor=r;
    const b=this.el, bw=b.offsetWidth, bh=b.offsetHeight, gap=IS_TOUCH?30:10;
    let y=IS_TOUCH?r.bottom+gap:r.top-bh-gap;   /* 폰: 아래(위에는 휴대폰 복사 메뉴), PC: 위 */
    if(y<8) y=r.bottom+gap; if(y+bh>innerHeight-8) y=Math.max(8,r.top-bh-gap);
    b.style.left=clamp(r.left+r.width/2-bw/2,8,Math.max(8,innerWidth-bw-8))+'px'; b.style.top=clamp(y,8,Math.max(8,innerHeight-bh-8))+'px';
  },
  build:function(){
    this.hide();
    const b=el('div','mkbar'); document.body.appendChild(b); this.el=b;
    on(b,'mousedown',e=>e.preventDefault());   /* 눌러도 고른 글이 풀리지 않게 */
    return b;
  },
  dots:function(b,fn0,cur){
    const fn=function(c){ S.ui.hlLast=c; fn0(c); };   /* 마지막으로 칠한 색 — ‘다른 색’ 고르기의 시작점 */
    const box=el('div','mk-dots'); b.appendChild(box);   /* 색이 많으면 좌우로 밀어 보기 */
    Settings.hlColors.forEach(function(c,i){
      const d=el('button','dot'+(cur&&String(cur).toLowerCase()===String(c).toLowerCase()?' on':'')); d.style.background=c; d.title='형광펜 — 이 색으로 (꾹 · 두 번: 색 바꾸기)'; d.setAttribute('aria-label','형광펜 색');
      on(d,'click',e=>{ if(e.detail>1) return; S.ui.hlColor=i; fn(c); });
      onHold(d,()=>Picker.open({value:c,anchor:d,onInput:v=>{ Settings.hlColors[i]=v; d.style.background=v; Set_.save(); }}));
      on(d,'dblclick',()=>Picker.open({value:Settings.hlColors[i],anchor:d,onInput:v=>{ Settings.hlColors[i]=v; d.style.background=v; Set_.save(); }}));
      box.appendChild(d);
    });
    const onD=$('.dot.on',box); if(onD) setTimeout(()=>{ try{ onD.scrollIntoView({block:'nearest',inline:'nearest'}); }catch(e){} },0);
    /* 다른 색: 골라 닫으면 그 색으로 */
    const fr=el('button','dot free'); fr.title='다른 색으로 칠하기'; fr.setAttribute('aria-label','다른 색');
    /* 시작점: 지금 그 칠한 곳의 색 → 마지막으로 칠한 색 → 고른 형광펜 색 */
    on(fr,'click',()=>{ let v0=cur||S.ui.hlLast||Settings.hlColors[S.ui.hlColor|0]||'#FFE25A', v=v0; Picker.open({value:v0,anchor:fr,onInput:x=>{ v=x; fr.style.background=x; },onClose:()=>{ if(v&&v!==v0) fn(v); }}); });
    b.appendChild(fr);
    this.opBtn(b);
  },
  /* 형광펜 진하기: 색 점과 같은 작은 원 + 숫자, 누르면 막대 아래에 슬라이더.
     칠하기 전(고른 글이 있을 때)엔 다시 그리지 않고 칠한 곳들만 바로 바꿔 고른 글이 풀리지 않게 — 막대를 닫을 때 그린다 */
  opBtn:function(b){
    const self=this, pc=v=>Math.round(v*100);
    const ob=el('button','dot op'+(S.ui.hlOp?' on':''),String(pc(TH().hl.op))); ob.title='형광펜 진하기'; ob.setAttribute('aria-label','형광펜 진하기');
    b.appendChild(ob);
    const live=function(v){
      $$('#pageHost .mm-hl:not(.own)').forEach(function(sp){ const c=parseColor(sp.style.getPropertyValue('--hlc')||'#ffe25a'); sp.style.setProperty('--hlc',withAlpha(toHex(c),v)); });
      try{ if(Preview.page) hlInk(Preview.page); }catch(e){}
      ob.textContent=String(pc(v));
    };
    const commit=function(){ Hist.commit(); try{ refreshOvNote(); }catch(e){} if(self.range) self._dirty=true; else scheduleRender(); };
    const row=el('div','mk-op');
    const sl=UI.slider({min:15,max:100,step:5,value:pc(TH().hl.op),unit:'%',noSteps:true,
      onInput:v=>{ Themes.setOv(S.doc.theme,'hl.op',v/100); live(v/100); },
      onChange:()=>commit(),
      onReset:()=>{ Themes.setOv(S.doc.theme,'hl.op',undefined); const v=TH().hl.op; live(v); commit(); return pc(v); }});
    row.appendChild(sl);
    const show=function(){ row.hidden=!S.ui.hlOp; ob.classList.toggle('on',!!S.ui.hlOp); };
    b.appendChild(row); show();
    Promise.resolve().then(()=>{ if(row.parentNode===b) b.appendChild(row); });   /* 슬라이더 줄은 막대 맨 아래 */
    on(ob,'click',()=>{ S.ui.hlOp=!S.ui.hlOp; show(); const r=self._anchor; if(r) self.place(r); });
  },
  /* 고른 글에 */
  showFor:function(range,o){
    o=o||{};
    const b=this.build(); this.range=range;
    if(o.fx){ this.fxIds=null; this.fxBar(b,{}); const x=el('button','tx x',gico('x','✕')); x.title='닫기'; on(x,'click',()=>{ this.hide(); const s=getSelection(); if(s) s.removeAllRanges(); }); b.appendChild(x);
      const rs=range.getClientRects(); this.place(rs.length?rs[rs.length-1]:range.getBoundingClientRect()); return; }
    if(!o.noHl){ this.dots(b,c=>this.apply('hl',c)); b.appendChild(el('i','sep')); }   /* 형광펜: 색만 · 삭제 · 가리기: 두 단추만 */
    const mk=(t,l,title)=>{ const x=el('button','tx',l); x.title=title; on(x,'click',()=>this.apply(t)); b.appendChild(x); };
    /* 켠 도구가 앞에 */
    if(o.noHl){ mk('del','삭제','고른 글 지우기 (표시를 누르면 되살림)'); mk('mask','가리기','고른 글 가리기 (누르면 풀림)'); }
    const x=el('button','tx x',gico('x','✕')); x.title='닫기'; on(x,'click',()=>{ this.hide(); const s=getSelection(); if(s) s.removeAllRanges(); }); b.appendChild(x);
    const rs=range.getClientRects(); this.place(rs.length?rs[rs.length-1]:range.getBoundingClientRect());
  },
  apply:function(t,c){
    const r=this.range; this.hide(); if(!r) return;
    const sel=getSelection(); sel.removeAllRanges(); try{ sel.addRange(r); }catch(e){ return; }
    if(applySelectionMark(t,c)&&t==='hl') toast('칠했습니다 — 칠한 곳을 누르면 색 바꾸기 · 지우기');
  },
  /* 칠한 곳을 눌렀을 때 */
  showMark:function(id,node){
    const m=(S.doc.marks||[]).find(x=>x.id===id); if(!m) return;
    const b=this.build();
    if(m.t==='hl'){ this.dots(b,c=>{ this.hide(); change(d=>{ const y=(d.marks||[]).find(x=>x.id===id); if(y) y.c=c; }); },m.c); b.appendChild(el('i','sep')); }
    if(m.t==='fx'){ this.fxIds=[id]; this.fxBar(b,Object.assign({},m.fx||{})); b.appendChild(el('i','sep')); }
    const x=el('button','tx',m.t==='hl'?'지우기':m.t==='fx'?'효과 지우기':m.t==='mask'?'가리기 풀기':'되살리기');
    on(x,'click',()=>{ this.fxIds=null; this.hide(); change(d=>{ d.marks=(d.marks||[]).filter(v=>v.id!==id); }); }); b.appendChild(x);
    const c=el('button','tx x',gico('x','✕')); on(c,'click',()=>this.hide()); b.appendChild(c);
    this.place(node.getBoundingClientRect());
  }
};
/* 고르기가 끝났을 때(손 떼기 · 폰은 선택이 멈춘 뒤): 삭제 · 가리기 도구면 바로, 아니면 칠하기 막대 */
function selectionDone(e){
  if(S.ui.split||!Preview.page) return;
  const sel=getSelection(); if(!sel||sel.isCollapsed||!sel.rangeCount) return;
  const rg=sel.getRangeAt(0); if(!Preview.page.contains(rg.commonAncestorContainer)) return;
  /* 삭제 · 가리기: 바로 하지 않고 고른 글 옆에 [삭제] [가리기] 단추를 띄워 누르면 한다 */
  if(S.ui.mark==='del'||S.ui.mark==='mask'){ if(rg.toString().trim()) MarkBar.showFor(rg.cloneRange(),{noHl:true}); return; }
  if(S.ui.mark==='fx'){ if(rg.toString().trim()) MarkBar.showFor(rg.cloneRange(),{fx:true}); return; }
  if(e&&e.detail>1){ sel.removeAllRanges(); return; }   /* 두 번 눌러 고른 낱말(글 옮기기 · 프로필 열기)은 칠하지 않는다 */
  if(!S.ui.mark&&!e) return;   /* 폰(손가락으로 고름)은 형광펜(고르기)을 켰을 때만 — 꾹 누르기는 다른 고치기에 쓰므로 */
  if(!rg.toString().trim()) return;
  MarkBar.showFor(rg.cloneRange());
}

/* 꾹 · 두 번 눌러 옮기는 글상자 (판화 자리 상자 · 높이가 정해진 장의 글상자) */
const MV_BOX='.mm-box[data-rgn],.mm-box[data-mv]';
/* ---------- 무대 이벤트 (하나로 모아서) ---------- */
function wireStage(){
  const host=$('#pageHost'), vp=$('#viewport');
  on(vp,'scroll',()=>{ Preview.zbPlace(); const b=$('.inl-ebar'); if(b&&b._anchor&&innerWidth<=860) clampBar(b); },{passive:true});
  on(window,'resize',debounce(()=>Preview.zbPlace(),120));
  let hold=0, hx=0, hy=0, hpid=null, holdTarget=null, swipe=null, holdWho=0, whoTap=0, bubTap=0;   /* hpid: 꾹 누른 손가락 */
  /* 1.10.6 꾹 눌러 사진을 고르고 손가락을 떼지 않은 채 끌면 그대로 옮기기 — 글상자 옮기기와 같은 손짓 */
  let pmHold=null;
  on(document,'pointerdown',function(e){
    if(!S.ui.sel) return;
    const t=e.target; if(!t||!t.closest) return;
    if(t.closest('#pageHost,.hbox,#railR,.modal,.cpick,.toast,.sheet-grip,#rszR,#rszX,#rszY,#zoomBar,#zoomRow,#histPill,.zoombar')) return;   /* 배율 · 되돌리기 · 손잡이는 고르기를 두고 쓴다 */
    S.ui.sel=null; Preview.drag=null; Preview.overlays(); refreshInspector();
  },true);
  /* 스티커 끌기: 움직임 · 손 떼기는 문서에서 (잡은 손잡이가 다시 만들어져도 이어지게) */
  on(document,'pointermove',function(e){ if(Preview._stkD&&Preview._stkMove) Preview._stkMove(e); });
  on(document,'pointerup',function(e){ if(Preview._stkUp) Preview._stkUp(e); });
  on(document,'pointercancel',function(e){ if(Preview._stkUp) Preview._stkUp(e); });
  /* 안전망: 화면에 손가락 · 마우스 단추가 하나도 없는데 끌기 상태가 남아 있으면 지운다
     (남은 끌기는 미리보기를 다시 그리지 않게 해 배율이 굳고, 막대가 안 닫히던 원인) */
  const downs=new Set();
  on(document,'pointerdown',e=>downs.add(e.pointerId),true);
  const lift=e=>{ downs.delete(e.pointerId); if(downs.size) return;
    setTimeout(()=>{ if(downs.size) return;
      if(Preview._stkD){ Preview._stkD=null; }
      if(Preview.drag&&!Preview._rgnSt&&!Preview._rz){ Preview.drag=null; scheduleRender(); }
    },60); };
  on(document,'pointerup',lift,true); on(document,'pointercancel',lift,true);
  on(host,'pointerdown',function(e){
    if(!Preview.page) return;
    if(!Preview.page.contains(e.target)){
      /* 사진 고치기 덮개 위라도 글상자 위를 꾹 누르면 글 옮기기 */
      if(e.pointerType!=='mouse'&&e.target.closest('.pnl-edit')&&!S.ui.split&&!S.ui.mark){
        const t=pageHit(e.clientX,e.clientY);
        if(t&&t.closest(MV_BOX)){
          hx=e.clientX; hy=e.clientY; hpid=e.pointerId;
          clearTimeout(hold); hold=setTimeout(()=>{ hold=0; S.ui.panel=null; openRgnEdit(); if(Preview.rgnDrag){ Preview.rgnDrag.start(hx,hy); if(Preview._rgnSt) Preview._rgnSt.g.pid=hpid; } },480);
        }
      }
      return;
    }
    if(S.ui.split||S.ui.mark) return;
    /* 스티커 고르기 (맨 위부터) */
    const p=Preview.toPage(e.clientX,e.clientY);
    const hit=(S.doc.stickers||[]).slice().sort((a,b)=>(b.z||0)-(a.z||0)).find(function(st){
      if((st.page|0)!==S.page&&!((st.page|0)>=S.pages&&S.page===S.pages-1)) return false;
      const n=$('[data-stk="'+st.id+'"]',Preview.page); if(!n) return false;
      const w=+st.w, h=parseFloat(n.style.height), a=-(st.rot||0)*Math.PI/180;
      const dx=p.x-st.x, dy=p.y-st.y, lx=dx*Math.cos(a)-dy*Math.sin(a), ly=dx*Math.sin(a)+dy*Math.cos(a);
      return Math.abs(lx)<=w/2+6&&Math.abs(ly)<=h/2+6;
    });
    if(hit){ S.ui.sel=hit.id; S.ui.panel=null; Preview.overlays(); refreshInspector();
      const mv=$('.hbox .mv',Preview.ovl); if(mv){ mv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,bubbles:true})); }
      return; }
    if(S.ui.sel){ S.ui.sel=null; Preview.overlays(); refreshInspector(); }
    const ph=slotHit(e.clientX,e.clientY);
    const rg=e.target.closest(MV_BOX);
    const wh=e.target.closest('[data-who]');
    const ip=e.target.closest('[data-inl]');
    const tt=titleHit(e.clientX,e.clientY);
    if(e.pointerType!=='mouse'){
      holdTarget=ph; hx=e.clientX; hy=e.clientY; hpid=e.pointerId;
      clearTimeout(hold); hold=setTimeout(()=>{ hold=0;
        if(ip){ holdWho=Date.now(); openInlEdit(ip.getAttribute('data-inl')); if(navigator.vibrate) try{ navigator.vibrate(12); }catch(_){} pmHold={kind:'inl',id:ip.getAttribute('data-inl'),pid:hpid,x:hx,y:hy}; }
        else if(tt){ holdWho=Date.now(); openTtlEdit(); }
        else if(wh&&rg&&rg.hasAttribute('data-flow')){ holdWho=Date.now(); openProfile(wh.getAttribute('data-who')); }
        else if(rg){ holdWho=Date.now(); openRgnEdit(); if(Preview.rgnDrag){ Preview.rgnDrag.start(hx,hy); if(Preview._rgnSt) Preview._rgnSt.g.pid=hpid; } }
        else if(wh){ holdWho=Date.now(); openProfile(wh.getAttribute('data-who')); }
        else if(holdTarget){ openPanelEdit(holdTarget); const pid=holdTarget.getAttribute('data-panel'); if(pid&&(S.doc.panels||[]).some(p=>p.id===pid)) pmHold={kind:'pnl',id:pid,pid:hpid,x:hx,y:hy}; } },480);
    }
    if(e.pointerType!=='mouse'&&S.pages>1) swipe={x:e.clientX,y:e.clientY,t:Date.now()};
  });
  on(host,'pointermove',function(e){
    if(hold&&Math.hypot(e.clientX-hx,e.clientY-hy)>9){ clearTimeout(hold); hold=0; }
    if(pmHold&&e.pointerId===pmHold.pid&&Math.hypot(e.clientX-pmHold.x,e.clientY-pmHold.y)>10){ const h=pmHold; pmHold=null; Preview.photoMove(h.kind,h.id,e); return; }
    /* 꾹 누른 손가락을 떼지 않고 바로 끌기 */
    if(S.ui.rgn&&Preview.rgnDrag&&Preview.rgnDrag.live()){ e.preventDefault(); Preview.rgnDrag.move(e.clientX,e.clientY,e); }
  });
  on(host,'pointerup',function(e){
    clearTimeout(hold); hold=0; pmHold=null;
    if(S.ui.rgn&&Preview.rgnDrag&&Preview.rgnDrag.live()){ Preview.rgnDrag.end(); swipe=null; return; }
    if(swipe){ const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y; if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-swipe.t<600) gotoPage(S.page+(dx<0?1:-1)); swipe=null; }
  });
  on(host,'pointercancel',()=>{ clearTimeout(hold); hold=0; swipe=null; pmHold=null; if(Preview.rgnDrag&&Preview.rgnDrag.live()) Preview.rgnDrag.end(true); });
  /* 꾹 누른 뒤에는 그 손가락으로 화면이 밀리지 않게 — 그래야 바로 끌 수 있다 */
  on(host,'touchmove',e=>{ if(((S.ui.rgn&&Preview.rgnDrag&&Preview.rgnDrag.live())||pmHold||Preview.pm)&&e.cancelable) e.preventDefault(); },{passive:false});
  on(host,'dblclick',function(e){
    clearTimeout(bubTap);
    if(!S.ui.mark){ const s0=getSelection(); if(s0&&!s0.isCollapsed&&Preview.page&&Preview.page.contains(s0.anchorNode)) s0.removeAllRanges(); }   /* 두 번 누르기면 대사 한 번 누르기(모아보기 ↔ 따로보기)는 취소 */
    if(S.ui.split||S.ui.mark||!Preview.page) return;
    if(titleHit(e.clientX,e.clientY)&&!(pageHit(e.clientX,e.clientY)||{closest:()=>null}).closest('[data-inl]')){ clearTimeout(whoTap); openTtlEdit(); return; }
    const t=pageHit(e.clientX,e.clientY); if(!t) return;
    const onOvl=!Preview.page.contains(e.target);
    const ip=t.closest('[data-inl]');
    if(ip){ clearTimeout(whoTap); openInlEdit(ip.getAttribute('data-inl')); return; }
    const mvb=t.closest(MV_BOX), wh0=t.closest('[data-who]');
    if(mvb&&wh0&&mvb.hasAttribute('data-flow')&&Preview.page.contains(e.target)){ clearTimeout(whoTap); openProfile(wh0.getAttribute('data-who')); return; }   /* 자동 높이 장: 이름은 프로필이 먼저 */
    if(mvb){ clearTimeout(whoTap); openRgnEdit(); return; }
    if(onOvl) return;
    const wh=t.closest('[data-who]');
    if(wh){ clearTimeout(whoTap); openProfile(wh.getAttribute('data-who')); return; }
    const ph=slotHit(e.clientX,e.clientY);
    if(ph) openPanelEdit(ph);
  });
  on(host,'contextmenu',e=>{ if(IS_TOUCH&&!S.ui.mark) e.preventDefault(); });
  /* 마크: 고른 글에 바로 / 표시를 누르면 지움 */
  /* PC: 미리보기 글 끌어 고르기 — 장이 배율로 줄어 있으면 브라우저 기본 끌어 고르기가 안 되는 일이 있어 직접 고른다
     (누른 곳 → 지금 마우스 자리, 글자 단위). 손을 떼면 칠하기 막대 */
  let selDrag=null;
  const caretXY=(x,y)=>{ try{ if(document.caretRangeFromPoint){ const r=document.caretRangeFromPoint(x,y); return r?{node:r.startContainer,off:r.startOffset}:null; } if(document.caretPositionFromPoint){ const q=document.caretPositionFromPoint(x,y); return q?{node:q.offsetNode,off:q.offset}:null; } }catch(_){} return null; };
  on(host,'mousedown',function(e){
    selDrag=null;
    if(e.button!==0||e.detail>1||S.ui.split||S.ui.sel||!Preview.page||!Preview.page.contains(e.target)||!e.target.closest('.mm-box')) return;
    const c=caretXY(e.clientX,e.clientY); if(!c||!Preview.page.contains(c.node)) return;
    selDrag={node:c.node,off:c.off,x:e.clientX,y:e.clientY,on:false};
    /* 브라우저의 기본 고르기는 끈다 — 섞이면 고른 글을 끌어 옮기기(drag)로 바뀌어 더 고를 수 없다 */
    e.preventDefault();
    const s0=getSelection(); if(s0&&!s0.isCollapsed) s0.removeAllRanges();
  });
  on(host,'dragstart',e=>{ if(selDrag||Preview.page&&Preview.page.contains(e.target)) e.preventDefault(); });
  on(document,'mousemove',function(e){
    if(!selDrag) return;
    if(!(e.buttons&1)){ selDrag=null; return; }
    if(!selDrag.on&&Math.hypot(e.clientX-selDrag.x,e.clientY-selDrag.y)<4) return;
    const c=caretXY(e.clientX,e.clientY); if(!c||!Preview.page||!Preview.page.contains(c.node)) return;
    selDrag.on=true; e.preventDefault();
    try{ getSelection().setBaseAndExtent(selDrag.node,selDrag.off,c.node,c.off); }catch(_){}
  });
  on(document,'mouseup',function(e){
    const d=selDrag; selDrag=null;
    if(!(d&&d.on)&&!host.contains(e.target)) return;
    const det=e.detail; setTimeout(()=>selectionDone({detail:d&&d.on?1:det}),0);
  });
  on(host,'touchend',()=>setTimeout(()=>selectionDone(null),350));
  on(document,'selectionchange',debounce(function(){ if(S.ui.mark&&IS_TOUCH) selectionDone(null); },900));
  /* 칠하기 막대 밖을 누르면 닫는다 (새로 끌면 다시 뜬다) · 스크롤하면 닫는다 */
  on(document,'pointerdown',e=>{ if(MarkBar.el&&!(e.target.closest&&e.target.closest('.mkbar,.cpick'))) MarkBar.hide(); },true);
  on(vp,'scroll',()=>{ if(MarkBar.el&&!Picker.el||MarkBar.el&&Picker.el&&Picker.el.hidden) MarkBar.hide(); },{passive:true});
  /* 이름(또는 프사)을 누르면 그 캐릭터 프사를 빼고 / 다시 넣는다 — 두 번 누르기와 헷갈리지 않게 잠깐 기다린다 */
  /* 글 위에 얹은 제목: 한 번 누를 때마다 정렬 왼쪽 → 가운데 → 오른쪽 (두 번 누르기 = 제목 고치기와 헷갈리지 않게 잠깐 기다린다) */
  let ttlTap=0;
  on(host,'click',function(e){
    if(S.ui.mark||S.ui.split||!Preview.page) return;
    clearTimeout(ttlTap); if(e.detail>1) return;
    const th=TH(); if(!th.title.show||th.title.pos!=='flow'||!titleHit(e.clientX,e.clientY)) return;
    const pg=pageHit(e.clientX,e.clientY); if(pg&&pg.closest&&pg.closest('[data-inl]')) return;
    if(Date.now()-holdWho<900) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    ttlTap=setTimeout(()=>{
      const A=['left','center','right'], i=(A.indexOf(TH().title.align||'left')+1)%3;
      setOv('title.align',A[i]); refreshPanes(['style']); if(typeof signBoxRefresh==='function') signBoxRefresh();
      toast('제목 '+['왼쪽','가운데','오른쪽'][i]+' 정렬');
    },260);
  });
  on(host,'click',function(e){
    if(S.ui.mark||S.ui.split||!Preview.page) return;
    const wh=e.target.closest('[data-who]'); if(!wh||!Preview.page.contains(wh)) return;
    if(Date.now()-holdWho<900) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    const name=wh.getAttribute('data-who'), isAv=wh.classList.contains('mm-av');
    clearTimeout(whoTap); whoTap=setTimeout(()=>isAv?avQuick(name):toggleAvatar(name),e.detail>1?0:260);
    if(e.detail>1) clearTimeout(whoTap);
  });
  /* 말풍선 · 웹소설 꼴: 대사(말풍선)를 누르면 모아보기(이어지는 같은 사람 대사는 프로필 한 번) ↔ 따로보기(대사마다 프로필)
     — 두 번 누르기 · 이름 누르기와 헷갈리지 않게 잠깐 기다린다 */
  on(host,'click',function(e){
    const L=TH().layout;
    if(S.ui.mark||S.ui.split||!Preview.page||(L!=='ooc'&&L!=='novel')) return;
    const bb=e.target.closest(L==='ooc'?'.mm-line .mm-bub,.mm-line .mm-rc':'.mm-row.dlg .mm-rc'); if(!bb||!Preview.page.contains(bb)||e.target.closest('[data-who]')||e.target.closest('[data-m]')) return;
    clearTimeout(bubTap); if(e.detail>1) return;   /* 두 번째 누르기는 (글자가 골라져도) 먼저 취소 */
    if(Date.now()-holdWho<900) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    bubTap=setTimeout(()=>{ const s2=getSelection(); if(s2&&!s2.isCollapsed) return; toggleBubGroup(); },260);
  });
  on(host,'click',function(e){
    if(S.ui.split) return;
    const sel=getSelection(); if(sel&&!sel.isCollapsed) return;
    const m=e.target.closest('[data-m]'); if(!m||!Preview.page||!Preview.page.contains(m)) return;
    const id=m.getAttribute('data-m');
    if((S.ui.mark==='del'||S.ui.mark==='mask')&&/mm-(del|mask)/.test(m.className)){ change(d=>{ d.marks=d.marks.filter(x=>x.id!==id); }); return; }
    if(e.detail>1) return;
    clearTimeout(bubTap); clearTimeout(whoTap);
    MarkBar.showMark(id,m);
  });
  on(window,'resize',debounce(()=>{ if(Preview.page){ Preview.under(); Preview.fit(); Preview.overlays(); } },120));
  on(vp,'wheel',function(e){
    if(!(e.ctrlKey||e.metaKey)||!Preview.page) return;
    e.preventDefault();
    S.ui.zoom=clamp((S.ui.zoom||Preview.scale||1)*Math.pow(1.0018,-e.deltaY),.1,3); Preview.fit(); Preview.overlays();
  },{passive:false});
  /* 두 손가락 확대·축소 — 아무 도구도 켜져 있지 않을 때만 (손가락 사이 점을 중심으로) */
  (function(){
    let pz=null, raf=0, last=null;
    const idle=()=>Preview.page&&!S.ui.mark&&!S.ui.sel&&!S.ui.split&&!S.ui.pageEdit&&!S.ui.rgn&&!S.ui.addPhoto&&!Preview.drag&&!Preview.pm&&!(typeof BSel!=='undefined'&&BSel.on)&&!document.querySelector('.eye-loupe');
    const pt=t=>({d:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
    const apply=()=>{ raf=0; if(!pz||!last) return;
      const host=$('#pageHost'), r0=host.getBoundingClientRect(), s0=Preview.scale||1;
      const cx=(last.x-r0.left)/s0, cy=(last.y-r0.top)/s0;
      S.ui.zoom=clamp(pz.z*last.d/pz.d,.1,3); Preview.fit();
      const r1=host.getBoundingClientRect(), s1=Preview.scale||1;
      vp.scrollLeft+=r1.left+cx*s1-last.x; vp.scrollTop+=r1.top+cy*s1-last.y;
      /* 두 손가락을 함께 끌면 화면도 따라 움직인다 */
      if(pz.px!=null){ vp.scrollLeft-=last.x-pz.px; vp.scrollTop-=last.y-pz.py; }
      pz.px=last.x; pz.py=last.y;
      Preview.overlays();
    };
    on(vp,'touchstart',e=>{
      if(e.touches.length!==2){ if(e.touches.length>2) pz=null; return; }
      if(!idle()) return;
      const p=pt(e.touches); if(p.d<8) return;
      pz={d:p.d,z:S.ui.zoom||Preview.scale||1,px:null,py:null}; last=null;
      if(e.cancelable) e.preventDefault();
    },{passive:false});
    on(vp,'touchmove',e=>{
      if(!pz) return;
      if(e.touches.length!==2){ pz=null; return; }
      if(e.cancelable) e.preventDefault();
      last=pt(e.touches); if(!raf) raf=requestAnimationFrame(apply);
    },{passive:false});
    const end=e=>{ if(pz&&e.touches.length<2){ if(raf){ cancelAnimationFrame(raf); apply(); } pz=null; last=null; } };
    on(vp,'touchend',end); on(vp,'touchcancel',end);
  })();
  /* 고치는 막대 · 손잡이는 다른 곳을 누르면 닫힌다 (장은 다시 그리지 않음 — 두 번 누르기가 이어지게) */
  on(document,'pointerdown',function(e){
    const t=e.target;
    if(t.closest('.modal,.cpick,.pop-al,#toolDock,.tools-row')) return;
    if(S.ui.bgOpen&&!t.closest('#bgBar')){ S.ui.bgOpen=false; bgBar(); }
    if(!(S.ui.pageEdit||S.ui.panel||S.ui.rgn||S.ui.addPhoto||S.ui.inl||S.ui.ttl)) return;
    if(t.closest('.ovl')||t.closest('#bgBar')||t.closest('.cpick')) return;
    const wasPage=S.ui.pageEdit;
    S.ui.pageEdit=false; S.ui.panel=null; S.ui.addPhoto=false; S.ui.inl=null;
    if(S.ui.rgn){ S.ui.rgn=false; Preview.rgnDrag=null; Preview._rgnSt=null; }
    S.ui.ttl=false;
    Preview.overlays(); Preview.under(); if(wasPage) bgBar();
  },true);
  on(document,'keydown',function(e){
    if(isTxMode()||!S.ui.sel||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const st=S.doc.stickers.find(x=>x.id===S.ui.sel); if(!st) return;
    if(e.key==='Delete'||e.key==='Backspace'){ e.preventDefault(); change(d=>{ d.stickers=d.stickers.filter(x=>x.id!==st.id); }); S.ui.sel=null; refreshInspector(); return; }
    const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(k){ e.preventDefault(); const m=e.shiftKey?10:1; change(()=>{ st.x+=k[0]*m; st.y+=k[1]*m; }); }
    if(e.key==='Escape'){ S.ui.sel=null; scheduleRender(); refreshInspector(); }
  });
}
const RATIOS_PORT=[['1:1',1,1],['4:5',4,5],['3:4',3,4],['2:3',2,3],['9:16',9,16]];
const RATIOS_LAND=[['1:1',1,1],['5:4',5,4],['4:3',4,3],['3:2',3,2],['16:9',16,9],['3:1',3,1]];
const RATIOS_SCR=[['2.39:1',2.39,1],['1.85:1',1.85,1],['16:9',16,9],['3:2',3,2],['4:3',4,3],['3:1',3,1]];   /* 스크린 테마 가로 */
const RATIOS=RATIOS_PORT.concat(RATIOS_LAND.slice(1),RATIOS_SCR.slice(0,2));
function ratioName(w,h){ const r=w/h; const f=RATIOS.find(q=>Math.abs(r/(q[1]/q[2])-1)<.004); return f?f[0]:''; }
/* 권장 비율 가까이(1.5% 안)면 살짝 붙인다 */
function snapRatio(w,h,k){
  const r=w/h;
  for(const q of RATIOS){
    const R=q[1]/q[2];
    if(Math.abs(r/R-1)<.015){ if(k==='r') w=Math.round(h*R); else h=Math.round(w/R); break; }
  }
  return [w,h];
}
function dockPlace(){
  const d=$('#rcol'), bb=$('#bgBar'), st=$('#stage'); if(!d||!st) return;
  /* 오른쪽 기둥(되돌리기 · 도구함 · 배율)은 미리보기 칸 맨 위부터 — 빈자리 없이. 위 배경 줄은 그 왼쪽까지만 펼쳐 겹치지 않게 */
  d.style.top='8px';
  if(bb){
    const sr=st.getBoundingClientRect(); let L=sr.right;
    $$('#histPill:not([hidden]), #rcol .dock-in').forEach(n=>{ if(!n.offsetWidth) return; L=Math.min(L,n.getBoundingClientRect().left); });
    const pr=L<sr.right?Math.ceil(sr.right-L+6):0;
    bb.style.paddingRight=pr?pr+'px':'';
  }
}
/* 그 자리 아래 깔린 사진 (배경 사진은 글 칸 밑에 있다) */
function slotHit(x,y){
  if(!Preview.page) return null;
  const els=document.elementsFromPoint(x,y);
  for(let i=0;i<els.length;i++){ if(!Preview.page.contains(els[i])) continue; const n=els[i].closest('[data-panel],[data-slot]'); if(n) return n; }
  /* 배경 사진 층은 누름을 받지 않으니, 장 안이면 그 층으로 */
  const bg=$('[data-slot="bg"]',Preview.page), r=Preview.page.getBoundingClientRect();
  return bg&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom?bg:null;
}
/* 덮개(.ovl)를 건너뛰고 그 자리의 장 요소 */
function pageHit(x,y){
  if(!Preview.page) return null;
  const els=document.elementsFromPoint(x,y);
  for(let i=0;i<els.length;i++) if(Preview.page.contains(els[i])) return els[i];
  return null;
}
/* 글 정렬 고르기 (도구함의 정렬 단추에서) */
/* 도구함 작은 창: 같은 단추를 다시 누르면 닫히고, 다른 단추면 바꿔 연다 */
function toolPop(anchor,up,kind,build){
  const old=$('.pop-al'); if(old){ const same=old.getAttribute('data-k')===kind; old.remove(); if(same) return; }
  const p=el('div','pop-al pop-'+kind); p.setAttribute('data-k',kind);
  build(p);
  document.body.appendChild(p);
  const r=anchor.getBoundingClientRect();
  if(up){ p.style.left=clamp(r.left+r.width/2-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8)+'px'; p.style.top=Math.max(8,r.top-p.offsetHeight-8)+'px'; }
  else { p.style.left=Math.max(8,r.left-p.offsetWidth-8)+'px'; p.style.top=clamp(r.top+r.height/2-p.offsetHeight/2,8,innerHeight-p.offsetHeight-8)+'px'; }
  /* 단추는 다시 그려질 수 있으니 종류로 알아본다 (그 단추를 누르면 단추 쪽에서 닫는다) */
  const close=function(e){
    if(!p.isConnected){ document.removeEventListener('pointerdown',close,true); return; }
    if(p.contains(e.target)||e.target.closest('[data-pop="'+kind+'"]')) return;
    p.remove(); document.removeEventListener('pointerdown',close,true);
  };
  setTimeout(()=>document.addEventListener('pointerdown',close,true),0);
  return p;
}
/* 글자 크기: 슬라이더 + 입력칸 (꾸미기 → 글자 와 같은 값) */
function sizePop(anchor,up){
  toolPop(anchor,up,'size',function(p){
    const after=()=>{ if(S.ui.tab==='style') paneStyle(); else stySums(); };
    /* 글꼴 (꾸미기 → 글자 와 같은 값) */
    const r1=el('div','pop-row'); r1.appendChild(el('span','pop-l','글꼴'));
    const fs=UI.select(Fonts.options(),TH().text.font,v=>{ setOv('text.font',v); after(); });
    fs.classList.add('pop-font'); r1.appendChild(fs); p.appendChild(r1);
    /* 크기 · 장평 — 하나를 누르면 아래에 슬라이더 */
    p.appendChild(sizeSxRow(after));
    /* 글자 색: 고르면 본문 · 대사 · 지문 모두 이 색, 자동이면 테마(사진 테마는 사진 따라) */
    const own=((Themes.ov[S.doc.theme]||{}).text||{}).color, cur=TH().text.color;
    const r3=el('div','pop-row'); r3.appendChild(el('span','pop-l','글자 색'));
    const dot=el('button','pop-cdot'+(own?' on':'')); dot.style.background=cur; dot.title='글자 색 고르기'; dot.setAttribute('aria-label','글자 색 고르기');
    const au=el('button','pop-auto'+(own?'':' on'),'자동'); au.title='테마 · 사진에 맞춘 글자 색으로 되돌리기';
    on(dot,'click',()=>Picker.open({value:cur,anchor:dot,onInput:v=>{ dot.style.background=v; dot.classList.add('on'); au.classList.remove('on');
      Themes.setOv(S.doc.theme,'dlg.color',''); Themes.setOv(S.doc.theme,'nar.color',''); setOv('text.color',v,true); }}));
    on(au,'click',()=>{ Themes.setOv(S.doc.theme,'dlg.color',undefined); Themes.setOv(S.doc.theme,'nar.color',undefined); setOv('text.color',undefined); after();
      au.classList.add('on'); dot.classList.remove('on'); setTimeout(()=>{ dot.style.background=TH().text.color; },60); });
    r3.appendChild(dot); r3.appendChild(au); p.appendChild(r3);
    /* 형광펜 글자 자동 반전 (글자와 형광펜이 같이 어둡거나 밝으면 칠한 글자를 바탕색으로) — 작은 한 줄 */
    const r4=el('div','pop-row pop-mini'); const inkOn=!(TH().hl&&TH().hl.ink===false);
    r4.appendChild(el('span','pop-l2','형광펜 글자 반전'));
    const tg=UI.toggle(inkOn,v=>{ setOv('hl.ink',v?undefined:false); after(); });
    tg.title='글자와 형광펜이 같이 어둡거나 같이 밝으면 칠한 글자를 바탕색으로'; tg.classList.add('sm');
    r4.appendChild(tg); p.appendChild(r4);
  });
}
/* 문단: 정렬 · 자간 · 행간 (꾸미기 → 글자 와 같은 값) */
function alignPop(anchor,up){
  return toolPop(anchor,up,'align',function(p){
    const after=()=>{ if(S.ui.tab==='style') paneStyle(); else stySums(); Preview.under(); };
    const row=(lbl,node)=>{ const r=el('div','pop-row'); r.appendChild(el('span','pop-l',lbl)); r.appendChild(node); p.appendChild(r); };
    const al=el('div','pop-btns'); alignButtons(al,true); row('정렬',al);
    row('자간',UI.slider({min:-.1,max:.3,step:.005,value:+TH().text.ls||0,unit:'em',
      onInput:v=>setOv('text.ls',v,true), onChange:v=>{ setOv('text.ls',v); after(); }}));
    row('행간',UI.slider({min:1,max:3,step:.05,value:+TH().text.lh||1.8,unit:'배',
      onInput:v=>setOv('text.lh',v,true), onChange:v=>{ setOv('text.lh',v); after(); }}));
  });
}
function alignButtons(p,keep){
  const cur=TH().text.align;
  [['left','al','왼쪽 정렬'],['center','ac','가운데 정렬'],['right','ar','오른쪽 정렬'],['justify','aj','양쪽 맞춤']].forEach(function(a){
    const x=el('button',cur===a[0]?'on':'',ico(a[1])); x.title=a[2]; x.setAttribute('aria-label',a[2]);
    on(x,'click',()=>{
      if(keep){ $$('button',p).forEach(b=>b.classList.toggle('on',b===x)); }
      else p.remove();
      setOv('text.align',a[0]); refreshPanes(['style']); Preview.under();
    });
    p.appendChild(x);
  });
}
/* 그 자리에 제목이 있나 (제목은 누름을 받지 않는 층에 있어 자리로 본다) */
function titleHit(x,y){
  if(!Preview.page) return null;
  const n=$('.mm-title',Preview.page)||$('.mm-title-flow',Preview.page); if(!n) return null;
  const r=n.getBoundingClientRect(), pad=6;
  return x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad?n:null;
}
function openTtlEdit(){
  if(S.ui.split||S.ui.mark||!Preview.page) return;
  S.ui.ttl=true; S.ui.rgn=false; S.ui.inl=null; S.ui.pageEdit=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false; Preview.drag=null;
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  refreshInspector(); Preview.overlays(); Preview.under();
}
function openRgnEdit(){
  if(S.ui.split||S.ui.mark||!Preview.page) return;
  /* 테마 편집 중에는 (판화가 아니면) 테마의 글상자 끌기를 쓴다 */
  if(S.ui.editTheme&&!$('.mm-box[data-rgn]',Preview.page)) return;
  const was=S.ui.rgn;
  S.ui.rgn=true; S.ui.ttl=false; S.ui.pageEdit=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false; Preview.drag=null;
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  if(!was&&innerWidth<=860) toast('끌어서 옮기기 · 오른쪽 끝 손잡이로 폭');
  refreshInspector(); Preview.overlays(); Preview.under();
}
/* 비율 알약 글자: 1:1 · 4:5 … / 맞는 게 없으면 폭×높이 / 높이 자동 */
function ratioLabel(th){ const P=th.page; return '비율 · '+(P.h>0?(ratioName(P.w,P.h)||(P.w+'×'+P.h)):'자동 높이'); }
/* 글 사이 사진 자리: 0 = 맨 앞, i = i번째 문단 뒤 (문서 전체 순서 — 나눈 장을 넘나든다) */
/* 나눈 장의 경계에서는 「앞 장 끝」 · 「다음 장 맨 앞」 두 자리 */
function inlGaps(){
  const ctx=makeCtx(S.doc,TH(),{}), bl=ctx.blocks.filter(b=>b&&b.key), first=new Set();
  pageGroups(ctx.blocks,S.doc,false).slice(1).forEach(g=>{ const f=g.find(b=>b&&b.key); if(f) first.add(f.key); });
  const G=[{at:bl.length?bl[0].key:'@top',pos:'before'}];
  bl.forEach((b,i)=>{ if(i>0&&first.has(b.key)) G.push({at:b.key,pos:'before'}); G.push({at:b.key,pos:'after'}); });
  return G;
}
function inlGapOf(x){
  const G=inlGaps(); if(!x) return -1;
  if(x.at==='@top') return 0;
  if(x.at==='@end') return G.length-1;
  const pos=x.pos||'before';
  const i=G.findIndex(g=>g.at===x.at&&g.pos===pos); if(i>=0) return i;
  /* 문단 앞(장 경계가 아닌 곳) = 앞 문단 뒤 */
  const j=G.findIndex(g=>g.at===x.at&&g.pos==='after');
  return j<0?-1:Math.max(0,j-1);
}
function moveInl(id,dir){
  const x=(S.doc.inl||[]).find(v=>v.id===id); if(!x) return;
  const G=inlGaps(), i=inlGapOf(x), j=clamp(i+dir,0,G.length-1);
  if(i<0||j===i) return;
  const g=G[j];
  change(d=>{ const y=(d.inl||[]).find(v=>v.id===id); if(y){ y.at=g.at; y.pos=g.pos; } });
  /* 다른 장으로 넘어갔으면 그 장을 보여 준다 */
  if(S.pages>1){
    const ctx=makeCtx(S.doc,TH(),{}), groups=pageGroups(ctx.blocks,S.doc,false);
    const pi=groups.findIndex(gr=>gr.some(b=>b.key===g.at));
    if(pi>=0&&pi!==S.page){ S.page=pi; S.ui.sel=null; S.ui.panel=null; }
  }
  scheduleRender();
}
function openInlEdit(id){
  if(S.ui.split||S.ui.mark||!Preview.page||!id) return;
  S.ui.inl=id; S.ui.pageEdit=false; S.ui.rgn=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false;
  Preview.rgnDrag=null; Preview._rgnSt=null;
  Preview.overlays(); Preview.under();
}
function openPageEdit(){
  if(S.ui.split||S.ui.mark||!Preview.page) return;
  S.ui.pageEdit=true; S.ui.rgn=false; S.ui.sel=null; S.ui.panel=null; S.ui.addPhoto=false; S.ui.bgOpen=false;
  bgBar();
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  refreshInspector(); Preview.overlays(); Preview.under();
}
function openPanelEdit(n){
  const id=n.getAttribute('data-slot')?'slot:bg':n.getAttribute('data-panel');
  if(n.hasAttribute('data-empty')){ choosePhoto(id); return; }
  S.ui.panel=id; S.ui.sel=null;
  if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  Preview.overlays();
}
