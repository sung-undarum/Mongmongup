/* ============================================================
   COLOR — 계산 + 직접 만든 색 선택기 (기본 선택기는 쓰지 않는다)
   ============================================================ */
function parseColor(s){
  s=String(s==null?'':s).trim();
  let m=/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if(m){
    let h=m[1];
    if(h.length<=4) h=h.split('').map(c=>c+c).join('');
    return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a:h.length===8?parseInt(h.slice(6,8),16)/255:1};
  }
  m=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if(m){ let a=m[4]==null?1:(/%$/.test(m[4])?parseFloat(m[4])/100:+m[4]); return {r:+m[1],g:+m[2],b:+m[3],a:a}; }
  return {r:0,g:0,b:0,a:s==='transparent'?0:1};
}
const hx=n=>('0'+Math.round(clamp(n,0,255)).toString(16)).slice(-2);
function toHex(c,alpha){ return '#'+hx(c.r)+hx(c.g)+hx(c.b)+(alpha&&c.a<1?hx(c.a*255):''); }
function colorCss(c,mul){ const a=c.a*(mul==null?1:mul); return a>=1?toHex(c):'rgba('+Math.round(c.r)+','+Math.round(c.g)+','+Math.round(c.b)+','+round(a,3)+')'; }
function withAlpha(hex,a){ const c=parseColor(hex); return colorCss(c,a); }
function mix(a,b,t){ const A=parseColor(a),B=parseColor(b); return toHex({r:A.r+(B.r-A.r)*t,g:A.g+(B.g-A.g)*t,b:A.b+(B.b-A.b)*t,a:1}); }
function lum(c){ c=typeof c==='string'?parseColor(c):c; const f=v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }; return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b); }
function contrast(a,b){ const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
function inkOn(bg){ return lum(bg)>.42?'#1b1b1f':'#ffffff'; }
function rgbToHsv(r,g,b){ r/=255; g/=255; b/=255; const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn; let h=0;
  if(d){ if(mx===r) h=((g-b)/d)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0) h+=360; }
  return {h:h,s:mx?d/mx:0,v:mx}; }
function hsvToRgb(h,s,v){ const f=n=>{ const k=(n+h/60)%6; return v-v*s*Math.max(0,Math.min(k,4-k,1)); }; return {r:f(5)*255,g:f(3)*255,b:f(1)*255}; }
const TINTS=['#7B8CDE','#59A7A0','#C77B8B','#C59A4B','#7FA05A','#8E7BB5','#D2875F','#5C93C4'];
function tintFor(name){ return TINTS[parseInt(hash(norm(name)),36)%TINTS.length]; }
const PRESET_COLORS=['#000000','#3a3a3c','#6e6e73','#aeaeb2','#d1d1d6','#e5e5ea','#f2f2f7','#ffffff','#fbfaf7','#13070f',
  '#ff3b30','#ff9500','#ffcc00','#34c759','#00c7be','#30b0c7','#0a84ff','#5856d6','#af52de','#ff2d55',
  '#f9d5d3','#ffe4c2','#fff3b0','#d8f3dc','#cdf7ec','#d7ecff','#e2dcff','#f6d6ff','#fde2e4','#b2c7d9'];

/* 미리보기 스포이드: 지금 장을 그림으로 그려 두고, 미리보기를 누른 자리의 색을 돌려준다 */
async function previewEyedrop(){
  if(typeof Preview==='undefined'||!Preview.page){ toast('미리보기에서만 색을 딸 수 있습니다','warn'); return null; }
  toast('스포이드 — 미리보기를 누른 채 움직이면 픽셀 미리보기, 떼면 그 색 (밖을 누르면 그만둡니다)');
  let why='';
  const draw=async function(){
    const files=await exportDoc(S.doc,TH(),{only:S.page,scale:1});
    const f=files&&files[0]; if(!f) throw new Error('그림 없음');
    const im=await loadImage(URL.createObjectURL(f.blob));
    const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0);
    c.getContext('2d').getImageData(0,0,1,1);   /* 읽을 수 있는지 미리 */
    return c;
  };
  /* 한 번 실패하면 한 번 더(글꼴 · 사진이 덜 올라왔을 때) */
  const cv=draw().catch(()=>new Promise(r=>setTimeout(r,500)).then(draw)).catch(e=>{ why=(e&&e.message)||String(e||''); return null; });
  /* 픽셀 미리보기(돋보기): 누른 채 움직이면 손가락 위에 둘레 픽셀을 크게 — 떼면 그 색. PC 는 마우스만 올려도 보이고 누르면 그 색 */
  const N=11, Z=10, hexAt=function(d){ return '#'+[d[0],d[1],d[2]].map(v=>('0'+v.toString(16)).slice(-2)).join(''); };
  let canvas=null; cv.then(c=>{ canvas=c; });
  const lp=el('div','eye-loupe'); lp.innerHTML='<canvas width="'+(N*Z)+'" height="'+(N*Z)+'"></canvas><i></i><b>…</b>'; lp.hidden=true; document.body.appendChild(lp);
  const lc=$('canvas',lp).getContext('2d'); lc.imageSmoothingEnabled=false;
  const pg=Preview.page;
  const rel=function(e){ const r=pg.getBoundingClientRect(); return {in:e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}; };
  const show=function(e){
    const q=rel(e); if(!q.in){ lp.hidden=true; return null; }
    lp.hidden=false;
    const off=e.pointerType==='mouse'?24:90, sz=N*Z+8;
    let lx=e.clientX-sz/2, ly=e.clientY-off-sz; if(ly<6) ly=e.clientY+(e.pointerType==='mouse'?24:60);
    lp.style.left=clamp(lx,6,innerWidth-sz-6)+'px'; lp.style.top=clamp(ly,6,innerHeight-sz-30)+'px';
    if(!canvas){ $('b',lp).textContent='준비 중…'; return q; }
    const cx=clamp(Math.round(q.x*canvas.width),0,canvas.width-1), cy=clamp(Math.round(q.y*canvas.height),0,canvas.height-1), h=(N-1)/2;
    lc.fillStyle='#fff'; lc.fillRect(0,0,N*Z,N*Z);
    try{
      const sx=Math.max(0,cx-h), sy=Math.max(0,cy-h), sw=Math.min(canvas.width,cx+h+1)-sx, sh=Math.min(canvas.height,cy+h+1)-sy;
      lc.drawImage(canvas,sx,sy,sw,sh,(sx-(cx-h))*Z,(sy-(cy-h))*Z,sw*Z,sh*Z);
      const d=canvas.getContext('2d').getImageData(cx,cy,1,1).data, hx=hexAt(d);
      $('b',lp).textContent=hx.toUpperCase(); $('i',lp).style.boxShadow='0 0 0 1px '+(lum(hx)>.55?'#000':'#fff');
    }catch(err){}
    return q;
  };
  const stage=pg.closest('.stage')||pg.parentNode, ta0=stage.style.touchAction; stage.style.touchAction='none';
  const de=document.documentElement, ta1=de.style.touchAction; de.style.touchAction='none';
  const pt=await new Promise(function(res){
    let down=false, last=null;
    /* 폰: 끌기가 화면 밀기로 넘어가면 pointercancel 이 와서 끊긴다 → 터치 시작부터 밀기를 막고, 그래도 끊기면 touch 이벤트로 이어 간다 */
    const ts=function(e){ const t=e.touches&&e.touches[0]; if(t&&rel(t).in&&e.cancelable) e.preventDefault(); };
    const tm=function(e){ if(!down) return; if(e.cancelable) e.preventDefault(); const t=e.touches&&e.touches[0]; if(t){ last={clientX:t.clientX,clientY:t.clientY,pointerType:'touch'}; show(last); } };
    const te=function(e){ if(!down) return; const t=(e.changedTouches&&e.changedTouches[0])||last; if(t) up({clientX:t.clientX,clientY:t.clientY,pointerType:'touch',preventDefault(){},stopPropagation(){}}); };
    const end=function(v){ document.removeEventListener('pointerdown',dn,true); document.removeEventListener('pointermove',mv,true); document.removeEventListener('pointerup',up,true); document.removeEventListener('pointercancel',cc,true);
      document.removeEventListener('touchstart',ts,true); document.removeEventListener('touchmove',tm,true); document.removeEventListener('touchend',te,true);
      lp.remove(); stage.style.touchAction=ta0; de.style.touchAction=ta1; res(v); };
    const eat=function(){ const f=function(ev){ ev.preventDefault(); ev.stopPropagation(); document.removeEventListener('click',f,true); }; document.addEventListener('click',f,true); setTimeout(()=>document.removeEventListener('click',f,true),700); };
    const dn=function(e){
      if(!rel(e).in){ end(null); return; }
      e.preventDefault(); e.stopPropagation(); down=true; last={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType}; show(e);
    };
    const mv=function(e){ if(down||e.pointerType==='mouse'){ if(down){ e.preventDefault(); e.stopPropagation(); last={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType}; } show(e); } };
    const up=function(e){
      if(!down) return; down=false; e.preventDefault(); e.stopPropagation();
      /* 뒤따르는 click 도 삼킨다 — 미리보기의 누르기 동작(글상자 고치기 · 제목 정렬 등)이 이어 일어나 색 고르기를 덮지 않게 */
      eat();
      const q=rel(e); if(!q.in){ lp.hidden=true; return; }   /* 미리보기 밖에서 떼면 다시 고르기 */
      end({x:q.x,y:q.y});
    };
    const cc=function(){ /* 끊겨도 손가락을 뗄 때까지(touchend) 이어서 고른다 */ };
    setTimeout(()=>{ document.addEventListener('pointerdown',dn,true); document.addEventListener('pointermove',mv,true); document.addEventListener('pointerup',up,true); document.addEventListener('pointercancel',cc,true);
      document.addEventListener('touchstart',ts,{capture:true,passive:false}); document.addEventListener('touchmove',tm,{capture:true,passive:false}); document.addEventListener('touchend',te,true); },0);
  });
  if(!pt) return null;
  const c=await cv; if(!c){ toast('스포이드: 미리보기를 그림으로 만들지 못해 색을 따지 못했습니다'+(why?' ('+why+')':''),'warn'); return null; }
  let d;
  try{ d=c.getContext('2d').getImageData(clamp(Math.round(pt.x*c.width),0,c.width-1),clamp(Math.round(pt.y*c.height),0,c.height-1),1,1).data; }
  catch(e){ toast('스포이드: 색을 읽지 못했습니다 ('+((e&&e.message)||e)+')','warn'); return null; }
  toast('스포이드: '+hexAt(d)+' 을(를) 땄습니다');
  return hexAt(d);
}
const Picker={
  el:null, st:null, recent:[],
  build:function(){
    if(this.el) return this.el;
    const p=el('div','cpick'); p.hidden=true;
    p.innerHTML='<div class="cp-top" hidden></div><div class="cp-sv"><div class="cp-dot"></div></div>'+
      '<div class="cp-bar cp-hue"><div class="cp-dot"></div></div>'+
      '<div class="cp-bar cp-alpha"><i></i><div class="cp-dot"></div></div>'+
      '<div class="cp-row"><span class="cp-prev"><i></i></span><input class="cp-hex" spellcheck="false" maxlength="9" inputmode="text">'+
      '<button class="cp-eye" title="스포이드 — 화면(미리보기)에서 색 따기">'+ico('drop')+'</button></div>'+
      '<div class="cp-sw"></div><div class="cp-done"><button class="btn primary sm">완료</button></div>';
    document.body.appendChild(p);
    this.el=p;
    const self=this, sv=$('.cp-sv',p), hue=$('.cp-hue',p), al=$('.cp-alpha',p);
    function drag(target,fn){
      on(target,'pointerdown',function(e){ e.preventDefault(); target.setPointerCapture(e.pointerId); fn(e); });
      on(target,'pointermove',function(e){ if(target.hasPointerCapture(e.pointerId)) fn(e); });
    }
    drag(sv,function(e){ const r=sv.getBoundingClientRect(); self.st.s=clamp((e.clientX-r.left)/r.width,0,1); self.st.v=1-clamp((e.clientY-r.top)/r.height,0,1); self.commit(); });
    drag(hue,function(e){ const r=hue.getBoundingClientRect(); self.st.h=clamp((e.clientX-r.left)/r.width,0,1)*360; self.commit(); });
    drag(al,function(e){ const r=al.getBoundingClientRect(); self.st.a=round(clamp((e.clientX-r.left)/r.width,0,1),2); self.commit(); });
    const hexI=$('.cp-hex',p);
    on(hexI,'change',function(){ const c=parseColor(hexI.value); Object.assign(self.st,rgbToHsv(c.r,c.g,c.b),{a:self.st.alpha?c.a:1}); self.commit(); });
    on(hexI,'keydown',e=>{ if(e.key==='Enter') hexI.blur(); });
    const eye=$('.cp-eye',p);
    const take=function(hex){ if(!hex) return; const c=parseColor(hex); Object.assign(self.st,rgbToHsv(c.r,c.g,c.b)); self.commit(); };
    if(eye) on(eye,'click',function(){
      /* 브라우저 스포이드: 고르는 동안(확인 ✓ 누르기 포함) 화면을 누른 것으로 색 고르기 창이 닫히지 않게 — 닫히면 고른 색이 저장되지 않았다 */
      /* 폰의 브라우저 스포이드(✓ 로 확인)는 고른 색을 돌려주지 않고 열린 채 남아 다음엔 열리지도 않는 일이 있어 — 폰 · 터치는 늘 미리보기 스포이드 */
      const viaPreview=function(){
        self.sampling=true; p.style.visibility='hidden';
        previewEyedrop().then(take).catch(e=>toast('스포이드: '+((e&&e.message)||e),'warn')).finally(()=>{ self.sampling=false; p.style.visibility=''; });
      };
      /* 뷰어앱(안드로이드 웹뷰) · 확장앱 창 · 터치 기기는 늘 먼백업 자체 스포이드 */
      const own=IS_TOUCH||ENV.ext||/; wv\)/.test(navigator.userAgent);
      if(window.EyeDropper&&!own){
        if(self.eyeAbort){ try{ self.eyeAbort.abort(); }catch(e){} }
        const ac=typeof AbortController!=='undefined'?new AbortController():null; self.eyeAbort=ac;
        self.sampling=true;
        new EyeDropper().open(ac?{signal:ac.signal}:undefined).then(r=>take(r.sRGBHex))
          .catch(e=>{ if(e&&e.name!=='AbortError'){ self.sampling=false; viaPreview(); } })
          .finally(()=>{ if(self.eyeAbort===ac) self.eyeAbort=null; setTimeout(()=>{ self.sampling=false; },400); });
        return;
      }
      /* 브라우저 스포이드가 없거나 폰: 미리보기를 한 장 그려 두고, 누른 자리의 색 */
      viaPreview();
    });
    on($('.cp-done button',p),'click',()=>self.close());
    on(document,'pointerdown',function(e){
      if(p.hidden||self.sampling) return;
      if(p.contains(e.target)||(self.st&&self.st.anchor&&self.st.anchor.contains(e.target))) return;
      self.close();
    },true);
    on(document,'keydown',e=>{ if(e.key==='Escape'&&!p.hidden) self.close(true); });
    return p;
  },
  /* opts: {value, alpha, onInput(hex), anchor, extra:[colors], top:{label, colors:[..]|()=>Promise}} */
  open:function(opts){
    const p=this.build();
    const c=parseColor(opts.value||'#000000');
    this.st=Object.assign(rgbToHsv(c.r,c.g,c.b),{a:opts.alpha?c.a:1,alpha:!!opts.alpha,fn:opts.onInput,anchor:opts.anchor,start:opts.value,onClose:opts.onClose||null});   /* onClose: 닫을 때 (골라 닫은 색으로 칠하기 등) */
    $('.cp-alpha',p).hidden=!opts.alpha;
    let sw=$('.cp-sw',p); sw.innerHTML='';
    const self=this;
    function row(lbl,list){
      if(!list||!list.length) return;
      sw.appendChild(el('div','cp-lbl',lbl));
      const g=el('div','cp-picks');
      list.slice(0,20).forEach(function(col){
        const b=el('button'); b.style.background=col; b.title=col;
        on(b,'click',function(){ const k=parseColor(col); Object.assign(self.st,rgbToHsv(k.r,k.g,k.b),{a:self.st.alpha?k.a:1}); self.commit(); });
        g.appendChild(b);
      });
      sw.appendChild(g);
    }
    /* 맨 위 추천 한 줄 (프사 색 등) — 늦게 와도 그 자리에 */
    const tp=$('.cp-top',p); tp.innerHTML=''; tp.hidden=true;
    if(opts.top){ const tk=this.topTk=(this.topTk||0)+1;
      Promise.resolve(typeof opts.top.colors==='function'?opts.top.colors():opts.top.colors).then(function(L){
        if(tk!==self.topTk||!L||!L.length) return;
        const keep=sw; tp.hidden=false; sw=tp; row(opts.top.label||'추천',L.slice(0,10)); sw=keep;
        $('.cp-lbl',tp).style.marginTop='0'; if(!p.hidden) self.place(opts.anchor);
      }).catch(function(){}); }
    const ex=(opts.extra||[]).filter((v,i,a)=>v&&a.indexOf(v)===i);
    row('지금 테마',ex);
    row('최근',this.recent);
    row('기본',PRESET_COLORS);
    p.hidden=false;
    this.draw();
    this.place(opts.anchor);
  },
  place:function(a){
    const p=this.el;
    if(window.innerWidth<=860||!a){ p.style.left=''; p.style.top=''; return; }
    const r=a.getBoundingClientRect(), pw=p.offsetWidth, ph=p.offsetHeight;
    let x=r.right-pw, y=r.bottom+6;
    if(x<8) x=8; if(x+pw>innerWidth-8) x=innerWidth-pw-8;
    if(y+ph>innerHeight-8) y=Math.max(8,r.top-ph-6);
    p.style.left=x+'px'; p.style.top=y+'px';
  },
  hex:function(){ const c=hsvToRgb(this.st.h,this.st.s,this.st.v); c.a=this.st.a; return toHex(c,this.st.alpha); },
  draw:function(){
    const p=this.el, st=this.st;
    const base=hsvToRgb(st.h,1,1), c=hsvToRgb(st.h,st.s,st.v);
    $('.cp-sv',p).style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,rgb('+Math.round(base.r)+','+Math.round(base.g)+','+Math.round(base.b)+'))';
    const d=$('.cp-sv .cp-dot',p); d.style.left=(st.s*100)+'%'; d.style.top=((1-st.v)*100)+'%'; d.style.background=toHex(c);
    const hd=$('.cp-hue .cp-dot',p); hd.style.left=(st.h/360*100)+'%'; hd.style.background=toHex(base);
    $('.cp-alpha i',p).style.background='linear-gradient(90deg,transparent,'+toHex(c)+')';
    $('.cp-alpha .cp-dot',p).style.left=(st.a*100)+'%';
    $('.cp-prev i',p).style.background=colorCss(Object.assign({a:st.a},c));
    const hi=$('.cp-hex',p); if(document.activeElement!==hi) hi.value=this.hex();
  },
  commit:function(){ this.draw(); if(this.st.fn) this.st.fn(this.hex()); },
  close:function(esc){   /* esc: Esc 로 닫음 */
    if(!this.el||this.el.hidden) return;
    this.el.hidden=true;
    const v=this.hex();
    if(v&&v!==this.st.start){ this.recent=[v].concat(this.recent.filter(x=>x!==v)).slice(0,20); try{ localStorage.setItem('mm.recentColors',JSON.stringify(this.recent)); }catch(e){} }
    if(this.st.onClose) this.st.onClose(esc===true);
  }
};
try{ Picker.recent=JSON.parse(localStorage.getItem('mm.recentColors')||'[]'); }catch(e){}

/* 그림의 많이 나온 색: 투명 픽셀은 빼고, 비슷한 색(관용도)은 한 무리로 — 많은 차례 */
async function imagePalette(url,n){
  if(!url) return [];
  const im=await loadImage(url), S=64, k=Math.min(1,S/Math.max(im.naturalWidth||S,im.naturalHeight||S));
  const w=Math.max(1,Math.round((im.naturalWidth||S)*k)), h=Math.max(1,Math.round((im.naturalHeight||S)*k));
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d',{willReadFrequently:true}); x.imageSmoothingEnabled=false; x.drawImage(im,0,0,w,h);   /* 줄일 때 섞인 경계색이 끼지 않게 */
  const d=x.getImageData(0,0,w,h).data, B={};
  let tot=0;
  for(let i=0;i<d.length;i+=4){ if(d[i+3]<160) continue; tot++;
    const key=(d[i]>>3)+','+(d[i+1]>>3)+','+(d[i+2]>>3), b=B[key]||(B[key]={n:0,r:0,g:0,b:0}); b.n++; b.r+=d[i]; b.g+=d[i+1]; b.b+=d[i+2]; }
  const T=15*15, C=[];   /* 관용도: 밝기 가중 거리 15 안쪽만 한 무리 */
  Object.keys(B).map(q=>B[q]).sort((a,b)=>b.n-a.n).forEach(function(b){
    const r=b.r/b.n, g=b.g/b.n, bl=b.b/b.n;
    const m=C.find(o=>{ const dr=o.r/o.n-r, dg=o.g/o.n-g, db=o.b/o.n-bl; return dr*dr*.3+dg*dg*.59+db*db*.11<T; });
    if(m){ m.n+=b.n; m.r+=b.r; m.g+=b.g; m.b+=b.b; } else C.push({n:b.n,r:b.r,g:b.g,b:b.b});
  });
  const hx=v=>('0'+Math.round(v).toString(16)).slice(-2);
  return C.sort((a,b)=>b.n-a.n).filter(o=>o.n>=Math.max(2,tot*.01)).slice(0,n||10).map(o=>('#'+hx(o.r/o.n)+hx(o.g/o.n)+hx(o.b/o.n)).toUpperCase());
}
