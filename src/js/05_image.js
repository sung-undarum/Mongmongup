/* ============================================================
   ASSETS · 사진 처리 · 스티커 효과
   ============================================================ */
const Assets={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('asset:')!==0) return;
      const v=items[k], id=k.slice(6);
      if(!v||v.del) delete self.map[id]; else self.map[id]=v;
    });
  },
  url:function(id){ const a=id&&this.map[id]; return a?a.data:''; },
  info:function(id){ return this.map[id]||null; },
  add:async function(data,meta){
    const id='a'+hash(data.slice(0,4096)+data.length)+uid(3);
    const v=Object.assign({data:data,t:Date.now()},meta||{});
    if(!v.w){ try{ const im=await loadImage(data); v.w=im.naturalWidth; v.h=im.naturalHeight; }catch(e){} }
    this.map[id]=v;
    await Store.set('asset:'+id,v);
    return id;
  },
  remove:async function(id){ delete this.map[id]; await Store.set('asset:'+id,{del:true,t:Date.now()}); }
};

/* 이미지 → 캔버스 (긴 변 max 로 줄임) */
function toCanvas(img,max){
  const w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
  const s=max?Math.min(1,max/Math.max(w,h)):1;
  const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c;
}
function hasAlpha(c){
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<d.length;i+=16) if(d[i]<250) return true;
  return false;
}
function canvasOut(c,alpha,q){ return alpha?c.toDataURL('image/png'):c.toDataURL('image/jpeg',q||.92); }
/* 투명 픽셀을 걷어 낸 경계 (알파 > th) */
function alphaBounds(c,th){
  th=th==null?8:th;
  const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++){ const r=y*w*4; for(let x=0;x<w;x++){ if(d[r+x*4+3]>th){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; y1=y; } } }
  if(x1<0) return null;
  return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
function trimCanvas(c,th){
  const b=alphaBounds(c,th); if(!b) return c;
  if(b.x===0&&b.y===0&&b.w===c.width&&b.h===c.height) return c;
  const o=document.createElement('canvas'); o.width=b.w; o.height=b.h;
  o.getContext('2d').drawImage(c,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
  return o;
}

/* ---------- 사진 처리 기억(기기에 남김) ----------
   흑백 판화 등 사진 효과 처리본(data:) · 사진 명도 · 판화 글 자리 찾기 결과를 열쇠별로 둔다.
   페이지를 다시 열어도(앱을 다시 켜도) 같은 사진 · 같은 효과면 처리를 건너뛴다(예전에는 페이지가 살아 있는 동안만).
   라이브러리 저장소(mongmongup)와 다른 데이터베이스 — 열 때 모두 읽기 · 백업 · 동기화에 끼지 않는다.
   크기 제한: 모두 40MB · 60개, 넘으면 오래 안 쓴 것부터 버린다 */
const PhotoDisk=(function(){
  const DB='mongmongup-cache', ST='photo', MAX=40*1024*1024, MAXN=60;
  let dbp=null, idx=null;
  function db(){
    if(dbp) return dbp;
    dbp=new Promise(function(res,rej){
      try{
        if(ENV.offscreen||!window.indexedDB) return rej(new Error('no idb'));
        const r=indexedDB.open(DB,1);
        r.onupgradeneeded=()=>{ if(!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST); };
        r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
      }catch(e){ rej(e); }
    });
    dbp.catch(()=>{});
    return dbp;
  }
  function req(mode,fn){
    return db().then(d=>new Promise(function(res,rej){
      const t=d.transaction(ST,mode), r=fn(t.objectStore(ST));
      t.oncomplete=()=>res(r&&r.result); t.onerror=t.onabort=()=>rej(t.error);
    }));
  }
  function index(){ if(!idx) idx=req('readonly',st=>st.get('#idx')).then(v=>v&&typeof v==='object'?v:{}).catch(()=>({})); return idx; }
  return {
    get:function(k){ return req('readonly',st=>st.get('p:'+k)).then(v=>v==null?undefined:v).catch(()=>undefined); },
    put:function(k,v,n){
      n=n||(typeof v==='string'?v.length:2048);
      if(n>MAX/4) return Promise.resolve();
      return index().then(function(I){
        I['p:'+k]=[Date.now(),n];
        const keys=Object.keys(I).sort((a,b)=>I[a][0]-I[b][0]), drop=[];
        let tot=keys.reduce((a,x)=>a+I[x][1],0);
        while(keys.length>1&&(tot>MAX||keys.length>MAXN)){ const x=keys.shift(); tot-=I[x][1]; drop.push(x); delete I[x]; }
        return req('readwrite',st=>{ st.put(v,'p:'+k); drop.forEach(x=>st.delete(x)); st.put(I,'#idx'); });
      }).catch(()=>{});
    }
  };
})();

/* ---------- 사진 필터 ---------- */
function hexRgb(h){ const c=parseColor(h); return [c.r,c.g,c.b]; }
const Photo={
  cache:{}, jobs:{},
  /* 같은 사진 · 같은 효과의 바로 전 처리본 — 새 처리본을 만드는 동안 원본(색 사진)이나 빈 자리 대신 잠깐 보인다
     (판화 색 · 계조를 바꿀 때 번쩍이지 않게). 효과 종류가 다르면 쓰지 않는다 */
  last:{}, grp:{},
  keep:function(g,k,v){
    this.cache[k]=v; this.last[g]=v;
    /* 같은 사진 · 같은 효과로 만든 처리본은 메모리에 몇 개만 (계조를 이리저리 끌면 쌓이므로) — 디스크 캐시에는 남는다 */
    const a=this.grp[g]=(this.grp[g]||[]).filter(x=>x!==k); a.push(k);
    while(a.length>6) delete this.cache[a.shift()];
  },
  key:function(id,f){ return id+'|'+[f.filter,f.duoA,f.duoB,f.th,f.blur,f.bright,f.contrast,f.sat].join(','); },
  plain:function(f){ return (!f.filter||f.filter==='none')&&!+f.blur&&(+f.bright||100)===100&&(+f.contrast||100)===100&&(+f.sat||100)===100; },
  /* 동기: 준비된 처리본, 아직이면 원본을 주고 뒤에서 만든다 */
  get:function(id,f){
    const raw=Assets.url(id); if(!raw) return '';
    if(this.plain(f)) return raw;
    const k=this.key(id,f);
    if(this.cache[k]) return this.cache[k];
    this.make(id,f).then(()=>{ if(typeof scheduleRender==='function') scheduleRender(); });
    return this.last[id+'|'+f.filter]||raw;
  },
  make:function(id,f){
    const k=this.key(id,f);
    if(this.cache[k]) return Promise.resolve(this.cache[k]);
    if(this.jobs[k]) return this.jobs[k];
    const self=this;
    const g=id+'|'+f.filter;
    this.jobs[k]=PhotoDisk.get('m|'+k).then(function(hit){
      if(hit){ self.keep(g,k,hit); delete self.jobs[k]; return hit; }
      return loadImage(Assets.url(id)).then(function(im){
        const c=toCanvas(im,2400);
        self.apply(c,f);
        const out=canvasOut(c,false,.93);
        self.keep(g,k,out); delete self.jobs[k];
        PhotoDisk.put('m|'+k,out);
        return out;
      });
    }).catch(()=>{ delete self.jobs[k]; return ''; });
    return this.jobs[k];
  },
  apply:function(c,f){
    const x=c.getContext('2d'), w=c.width, h=c.height;
    if(+f.blur>0&&'filter' in x){
      const t=document.createElement('canvas'); t.width=w; t.height=h;
      const tx=t.getContext('2d'); tx.filter='blur('+(+f.blur*Math.max(w,h)/1000)+'px)'; tx.drawImage(c,0,0);
      x.clearRect(0,0,w,h); x.drawImage(t,0,0);
    }
    const id=x.getImageData(0,0,w,h), d=id.data;
    const br=(+f.bright||100)/100, ct=(+f.contrast||100)/100, sa=(+f.sat||100)/100;
    const A=hexRgb(f.duoA||'#000'), B=hexRgb(f.duoB||'#fff'), th=(f.th==null?50:+f.th)*2.55;
    const mode=f.filter||'none';
    for(let i=0;i<d.length;i+=4){
      let r=d[i],g=d[i+1],b=d[i+2];
      r*=br; g*=br; b*=br;
      r=(r-128)*ct+128; g=(g-128)*ct+128; b=(b-128)*ct+128;
      const L=0.2126*r+0.7152*g+0.0722*b;
      if(sa!==1){ r=L+(r-L)*sa; g=L+(g-L)*sa; b=L+(b-L)*sa; }
      if(mode==='mono'){ r=g=b=L; }
      else if(mode==='duo'){ const t=clamp(L/255,0,1); r=A[0]+(B[0]-A[0])*t; g=A[1]+(B[1]-A[1])*t; b=A[2]+(B[2]-A[2])*t; }
      else if(mode==='thresh'){ const o=L>=th?B:A; r=o[0]; g=o[1]; b=o[2]; }
      else if(mode==='sepia'){ const t=clamp(L/255,0,1); r=40+t*215; g=28+t*195; b=18+t*150; }
      d[i]=r; d[i+1]=g; d[i+2]=b;
    }
    x.putImageData(id,0,0);
  },
  /* 사진을 아직 안 골랐을 때 깔리는 구름 무늬 — 테마 사진 효과도 입힌다 */
  sampleF:function(a,b,f){
    const raw=this.sample(a,b);
    if(!f||this.plain(f)) return raw;
    const k='S|'+a+b+'|'+this.key('',f);
    if(this.cache[k]) return this.cache[k];
    const c=this._sc[a+b]; if(!c) return raw;
    const t=document.createElement('canvas'); t.width=c.width; t.height=c.height; t.getContext('2d').drawImage(c,0,0);
    this.apply(t,f);
    return (this.cache[k]=t.toDataURL('image/jpeg',.88));
  },
  _sc:{},
  /* 테마에 딸린 기본 사진 (저장소 파일) — 처음 한 번 읽어 효과를 입히고 data: 로 둔다 */
  urlJobs:{},
  sampleUrl:function(url,f){
    const k='U|'+url+'|'+this.key('',f||{});
    if(this.cache[k]) return this.cache[k];
    this.sampleUrlReady(url,f).then(()=>{ if(typeof scheduleRender==='function'&&!ENV.offscreen) scheduleRender(); });
    return this.last['U|'+url+'|'+(f&&f.filter)]||'';
  },
  sampleUrlReady:function(url,f){
    const k='U|'+url+'|'+this.key('',f||{}), self=this;
    if(this.cache[k]) return Promise.resolve(this.cache[k]);
    if(this.urlJobs[k]) return this.urlJobs[k];
    const dk='u|'+VERSION+'|'+k, g='U|'+url+'|'+(f&&f.filter);   /* 사이트가 바뀌면 견본 사진도 바뀔 수 있다 */
    this.urlJobs[k]=PhotoDisk.get(dk).then(function(hit){
      if(hit){ self.keep(g,k,hit); delete self.urlJobs[k]; return hit; }
      return loadImage(BASE+url).then(function(im){
        const c=toCanvas(im,1600);
        if(f&&!self.plain(f)) self.apply(c,f);
        self.keep(g,k,c.toDataURL('image/jpeg',.9)); delete self.urlJobs[k];
        if(f&&!self.plain(f)) PhotoDisk.put(dk,self.cache[k]);
        return self.cache[k];
      });
    }).catch(function(){ delete self.urlJobs[k]; return ''; });
    return this.urlJobs[k];
  },
  samples:{},
  sample:function(a,b){
    const k=a+b; if(this.samples[k]) return this.samples[k];
    const W=480,H=600,c=document.createElement('canvas'); c.width=W; c.height=H;
    const x=c.getContext('2d'), id=x.createImageData(W,H), d=id.data;
    const A=hexRgb(a), B=hexRgb(b);
    const seed=parseInt(hash(k),36)%1000;
    function n2(xx,yy){ const s=Math.sin(xx*127.1+yy*311.7+seed)*43758.5453; return s-Math.floor(s); }
    function noise(xx,yy){ const xi=Math.floor(xx),yi=Math.floor(yy),xf=xx-xi,yf=yy-yi; const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
      return (n2(xi,yi)*(1-u)+n2(xi+1,yi)*u)*(1-v)+(n2(xi,yi+1)*(1-u)+n2(xi+1,yi+1)*u)*v; }
    for(let yy=0;yy<H;yy++) for(let xx=0;xx<W;xx++){
      let t=0,amp=.5,fr=1/90;
      for(let o=0;o<5;o++){ t+=noise(xx*fr+o*13,yy*fr*1.6+o*7)*amp; amp*=.5; fr*=2.1; }
      t=clamp((t-.18)*1.5+yy/H*.25,0,1);
      const i=(yy*W+xx)*4; d[i]=A[0]+(B[0]-A[0])*t; d[i+1]=A[1]+(B[1]-A[1])*t; d[i+2]=A[2]+(B[2]-A[2])*t; d[i+3]=255;
    }
    x.putImageData(id,0,0);
    this._sc[k]=c;
    return (this.samples[k]=c.toDataURL('image/jpeg',.86));
  }
};

/* ---------- 흑백 판화: 사진에서 가장 넓은 밝은 면 / 어두운 면 ---------- */
/* 사진이 보이는 자리(가운데 70%)의 평균색과 밝기 — 사진 배경의 오버레이 · 글자색 자동 */
function measureTone(im,W,H,o){
  const cols=320, rows=Math.max(64,Math.round(cols*H/W));   /* 눈송이 · 조명처럼 작은 밝은 점도 뭉개지지 않게 넉넉히 */
  const c=document.createElement('canvas'); c.width=cols; c.height=rows;
  const x=c.getContext('2d');
  const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, z=o.zoom||1;
  const ox=(o.ox==null?50:o.ox)/100, oy=(o.oy==null?50:o.oy)/100;
  const s0=Math.max(cols/iw,rows/ih), dw=iw*s0, dh=ih*s0;
  const X0=(cols-dw)*ox, Y0=(rows-dh)*oy, Ox=cols*ox, Oy=rows*oy;
  x.drawImage(im,Ox+(X0-Ox)*z+(+o.dx||0)/100*cols,Oy+(Y0-Oy)*z+(+o.dy||0)/100*rows,dw*z,dh*z);
  const d=x.getImageData(0,0,cols,rows).data;
  let r=0,g=0,b=0,L=0,n=0;
  for(let yy=Math.floor(rows*.15);yy<Math.ceil(rows*.85);yy++) for(let xx=Math.floor(cols*.15);xx<Math.ceil(cols*.85);xx++){
    const i=(yy*cols+xx)*4; r+=d[i]; g+=d[i+1]; b+=d[i+2]; L+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255; n++;
  }
  const h=v=>('0'+Math.round(v/n).toString(16)).slice(-2);
  /* 글상자 색 후보 5 (사진 전체의 명도 분포에서):
     가장 어두운 색 · 가장 밝은 색 = 사분위 범위(IQR) 1.5 배 밖의 튀는 화소를 뺀 양 끝,
     나머지 셋 = 명도 25% · 50% · 75% 자리. 그 자리 둘레 화소 가운데 가장 많은 색(4비트 묶음의 평균)을 쓴다 — 섞어 탁해지지 않게 */
  const P=[]; let LA=0;
  for(let i=0;i<d.length;i+=4){ if(d[i+3]<128) continue; const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255; P.push({l:l,i:i}); LA+=l; }
  const N=P.length, hx=v=>('0'+Math.round(v).toString(16)).slice(-2);
  let pal=null;
  if(N){
    P.sort((a,b)=>a.l-b.l);
    const at=q=>P[Math.min(N-1,Math.max(0,Math.round(q*(N-1))))].l;
    /* 튀는 화소 빼기 — 다만 한쪽에서 0.1% 넘게는 빼지 않는다(눈송이 · 조명 같은 작은 밝은 점은 남게, 낱낱의 잡티만 빠지게) */
    const q1=at(.25), q3=at(.75), iqr=q3-q1, loF=Math.min(q1-1.5*iqr,at(.001)), hiF=Math.max(q3+1.5*iqr,at(.999));
    let lo=0, hi=N-1; while(lo<N-1&&P[lo].l<loF) lo++; while(hi>0&&P[hi].l>hiF) hi--;
    if(hi<lo){ lo=0; hi=N-1; }
    const win=Math.max(3,Math.round(N*.025));
    const pick=(a,b)=>{ a=Math.max(lo,a); b=Math.min(hi,b); if(b<a) b=a;
      const Bk={}; let best=null;
      for(let j=a;j<=b;j++){ const i=P[j].i, k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|(d[i+2]>>4), q=Bk[k]||(Bk[k]={n:0,r:0,g:0,b:0}); q.n++; q.r+=d[i]; q.g+=d[i+1]; q.b+=d[i+2]; if(!best||q.n>best.n) best=q; }
      return '#'+hx(best.r/best.n)+hx(best.g/best.n)+hx(best.b/best.n); };
    const mid=q=>{ const j=lo+Math.round(q*(hi-lo)); return pick(j-(win>>1),j+(win>>1)); };
    /* 양 끝은 끝자리 0.2% 화소의 평균(거의 같은 밝기라 탁해지지 않는다) */
    const edge=Math.max(2,Math.round(N*.002)), avgOf=(a,b)=>{ a=Math.max(lo,a); b=Math.min(hi,b); if(b<a) b=a; let R=0,G=0,B2=0,c=0; for(let j=a;j<=b;j++){ const i=P[j].i; R+=d[i]; G+=d[i+1]; B2+=d[i+2]; c++; } return '#'+hx(R/c)+hx(G/c)+hx(B2/c); };
    pal=[avgOf(lo,lo+edge-1),avgOf(hi-edge+1,hi),mid(.25),mid(.5),mid(.75)];
  }
  return {avg:'#'+h(r)+h(g)+h(b),L:L/n,La:N?LA/N:L/n,pal:pal,pv:3};
}
Photo.tones={}; Photo.tjobs={};
Photo.toneKey=function(src,W,H,o){ return hash(src.length+'|'+src.slice(-80))+'|'+W+'x'+H+'|'+[o.ox,o.oy,o.zoom,o.dx,o.dy].join(','); };
Photo.tone=function(src,W,H,o){
  const k=this.toneKey(src,W,H,o), self=this;
  if(k in this.tones) return this.tones[k];
  if(!this.tjobs[k]) this.tjobs[k]=PhotoDisk.get('t|'+k).then(function(hit){
      if(hit&&hit.pal&&hit.pv===3) return hit;
      return loadImage(src).then(function(im){ const t=measureTone(im,W,H,o); PhotoDisk.put('t|'+k,t,64); return t; });
    }).then(function(t){ self.tones[k]=t; delete self.tjobs[k]; if(typeof scheduleRender==='function'&&!ENV.offscreen) scheduleRender();
      /* 새 사진의 색을 다 쟀으면 글상자 색 칩도 새로 */
      if(!ENV.offscreen&&typeof bgBar==='function'&&typeof S!=='undefined'&&S.ui&&S.ui.bgOpen==='box') setTimeout(bgBar,0);
      return t; })
    .catch(function(){ self.tones[k]=null; delete self.tjobs[k]; return null; });
  return null;
};
Photo.toneReady=function(src,W,H,o){
  const k=this.toneKey(src,W,H,o);
  if(k in this.tones) return Promise.resolve(this.tones[k]);
  this.tone(src,W,H,o);
  return this.tjobs[k]||Promise.resolve(this.tones[k]);
};
Photo.regions={}; Photo.rjobs={};
Photo.regionKey=function(src,W,H,o){ return hash(src.length+'|'+src.slice(-80))+'|'+W+'x'+H+'|'+[o.ox,o.oy,o.zoom,o.dx,o.dy,Math.round(o.th||128)].join(','); };
Photo.region=function(src,W,H,o){
  const k=this.regionKey(src,W,H,o), self=this;
  if(k in this.regions) return this.regions[k];
  if(!this.rjobs[k]) this.rjobs[k]=PhotoDisk.get('r|'+k).then(function(hit){
      if(hit&&hit.grid&&hit.grid.I) return {grid:{cols:hit.grid.cols,rows:hit.grid.rows,I:Float64Array.from(hit.grid.I)},tone:hit.tone};
      return loadImage(src).then(function(im){
        const R=findRegion(im,W,H,o);
        PhotoDisk.put('r|'+k,{grid:{cols:R.grid.cols,rows:R.grid.rows,I:Array.from(R.grid.I)},tone:R.tone},R.grid.I.length*8);
        return R;
      });
    }).then(function(R){ self.regions[k]=R; delete self.rjobs[k]; if(typeof scheduleRender==='function'&&!ENV.offscreen) scheduleRender(); return R; })
    .catch(function(){ self.regions[k]=null; delete self.rjobs[k]; return null; });
  return null;
};
Photo.regionReady=function(src,W,H,o){
  const k=this.regionKey(src,W,H,o);
  if(k in this.regions) return Promise.resolve(this.regions[k]);
  this.region(src,W,H,o);
  return this.rjobs[k]||Promise.resolve(this.regions[k]);
};
function findRegion(im,W,H,o){
  const cols=48, rows=Math.max(8,Math.round(cols*H/W));
  const c=document.createElement('canvas'); c.width=cols; c.height=rows;
  const x=c.getContext('2d');
  const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, z=o.zoom||1;
  const ox=(o.ox==null?50:o.ox)/100, oy=(o.oy==null?50:o.oy)/100;
  const s0=Math.max(cols/iw,rows/ih), dw=iw*s0, dh=ih*s0;
  const X0=(cols-dw)*ox, Y0=(rows-dh)*oy, Ox=cols*ox, Oy=rows*oy;
  x.fillStyle='#808080'; x.fillRect(0,0,cols,rows);
  x.drawImage(im,Ox+(X0-Ox)*z+(+o.dx||0)/100*cols,Oy+(Y0-Oy)*z+(+o.dy||0)/100*rows,dw*z,dh*z);
  const d=x.getImageData(0,0,cols,rows).data, th=o.th==null?128:o.th;
  /* 어두운 칸의 누적합 — 어떤 네모든 어두운 비율을 바로 구한다 */
  const I=new Float64Array((cols+1)*(rows+1));
  let dark=0;
  for(let r=0;r<rows;r++){ let run=0; for(let cc=0;cc<cols;cc++){ const i=(r*cols+cc)*4, l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]; const v=clamp((th+28-l)/56,0,1); run+=v; dark+=v; I[(r+1)*(cols+1)+cc+1]=I[r*(cols+1)+cc+1]+run; } }
  return {grid:{cols:cols,rows:rows,I:I},tone:dark>=cols*rows/2?'dark':'light'};
}
function darkIn(g,x0,y0,x1,y1){ const C=g.cols+1, I=g.I; return I[y1*C+x1]-I[y0*C+x1]-I[y1*C+x0]+I[y0*C+x0]; }
/* 글상자의 장 안 위치 (부모를 거슬러 더한다 — 미리보기 확대와 무관) */
function offIn(n,root){ let x=0,y=0; while(n&&n!==root){ x+=n.offsetLeft; y+=n.offsetTop; n=n.offsetParent; } return {x:x,y:y}; }
/* 글상자 크기를 실제로 재서, 덮는 자리가 가장 어두운(판화 2: 더 넓은 쪽 명도) 곳에 둔다.
   손으로 옮긴 자리(doc.rgn)가 있으면 그대로 */
/* 다른 테마의 글상자: 손으로 옮긴 자리(장 기준 비율 x · y · 폭)가 있으면 그 자리에 */
function placeManual(page){
  if(typeof Preview!=='undefined'&&Preview._rgnSt&&Preview.page===page) return;
  const box=page.querySelector('.mm-box[data-mv]'), M=page._boxMan, P=page._boxP; if(!box||!M||!P) return;
  if(P.flow){ flowPlace(box,page,P,M.x!=null?(+M.x||0)*P.w:null,+M.w?clamp(Math.round(M.w*P.w),120,P.w):0); return; }
  const host=box.offsetParent||page, co=offIn(host,page);
  if(+M.w) box.style.width=clamp(Math.round(M.w*P.w),120,P.w)+'px';
  const bw=box.offsetWidth, bh=box.offsetHeight;
  /* 높이가 글에 맞던 장에서 옮긴 자리는 가로(x · 폭)만 있다 — 없는 쪽은 테마가 정한 자리 그대로 (예전엔 0 으로 읽혀 위로 붙었다) */
  const pr=page.getBoundingClientRect(), br=box.getBoundingClientRect(), k=(pr.width/(page.offsetWidth||P.w))||1;
  const cx=(br.left-pr.left)/k, cy=(br.top-pr.top)/k;
  const L=clamp(M.x!=null?(+M.x||0)*P.w:cx,0,Math.max(0,P.w-bw)), T=clamp(M.y!=null?(+M.y||0)*P.h:cy,0,Math.max(0,P.h-bh));
  box.style.right='auto'; box.style.bottom='auto'; box.style.transform='none';
  box.style.left=(L-co.x)+'px'; box.style.top=(T-co.y)+'px';
}
/* 높이가 글에 맞춰지는 장의 글상자: 폭(W)과 장 안 가로 자리(L, 왼쪽 끝)만 — 세로는 글 흐름 그대로 */
function flowPlace(box,page,P,L,W){
  if(W) box.style.width=W+'px';
  if(L==null) return;
  box.style.alignSelf='flex-start'; box.style.transform='none'; box.style.marginLeft='0px';
  const base=offIn(box,page).x, bw=box.offsetWidth;
  box.style.marginLeft=Math.round(clamp(L,0,Math.max(0,P.w-bw))-base)+'px';
}
function placeRegion(page,noTwin){
  placeRegion0(page);
  try{ hlInk(page); }catch(e){}
  if(!noTwin) invTwin(page);
}
/* 판화 2(겹치면 반전): 글자를 사진과 ‘차이’로 섞으면, 글자색이 두 계조의 합(A+B)일 때
   어두운 면(A) 위에선 B, 밝은 면(B) 위에선 A — 계조 두 색이 서로 바뀌어 보인다.
   A+B 가 255 를 넘는 채널은 잘리므로, 같은 글을 한 겹 더 ‘더하기(plus-lighter)’로 얹어 넘친 만큼(A+B−255)을 채운다.
   겹은 놓은 뒤 그대로 복제하고, 원본이 바뀌면(옮기기 · 폭 · 사진 높이 등) 다음 프레임에 다시 복제 */
function invTwin(page){
  $$('.mm-inv2',page).forEach(n=>n.remove());
  const P=page._rgnP; if(!P||!P.invert||!P.inkHi) return;
  const srcs=[page.querySelector('.mm-cell'),page.querySelector('.mm-deco-inv')].filter(Boolean);
  srcs.forEach(function(src){
    const tw=src.cloneNode(true);
    [tw].concat($$('*',tw)).forEach(function(n){
      if(n.id) n.removeAttribute('id');
      Array.from(n.attributes).forEach(a=>{ if(/^data-/.test(a.name)) n.removeAttribute(a.name); });
    });
    tw.classList.add('mm-inv2'); tw.setAttribute('aria-hidden','true');
    tw.style.mixBlendMode='plus-lighter'; tw.style.setProperty('--inv2',P.inkHi);
    src.parentNode.insertBefore(tw,src.nextSibling);
  });
  if(!page._invObs&&typeof MutationObserver!=='undefined'){
    let q=0;
    const ob=new MutationObserver(function(){ if(q) return; q=requestAnimationFrame(function(){ q=0; if(page.isConnected&&page._rgnP) invTwin(page); }); });
    srcs.forEach(s=>ob.observe(s,{attributes:true,childList:true,subtree:true,characterData:true}));
    page._invObs=ob;
  }
}
function placeRegion0(page){
  placeManual(page);
  if(typeof Preview!=='undefined'&&Preview._rgnSt&&Preview.page===page) return;
  const box=page.querySelector('.mm-box[data-rgn]'); if(!box) return;
  const R=page._rgn, P=page._rgnP; if(!R||!R.grid||!P) return;
  const g=R.grid, cw=P.w/g.cols, ch=P.h/g.rows;
  const host=box.offsetParent||page, co=offIn(host,page);
  const AW=host.offsetWidth||P.w-P.pad.l-P.pad.r, AH=host.offsetHeight||P.h-P.pad.t-P.pad.b;
  box.style.transform='none';
  if(P.manual){
    const bw=clamp(Math.round((+P.manual.w||.5)*P.w),160,P.w);
    box.style.width=bw+'px';
    const bh=box.offsetHeight;
    /* 장보다 긴 글이면 위에서부터 (넘친 만큼은 아래로 — 넘침 안내가 뜬다) */
    const L=clamp((+P.manual.x||0)*P.w,0,Math.max(0,P.w-bw)), T=clamp((+P.manual.y||0)*P.h,0,Math.max(0,P.h-bh));
    box.style.left=(L-co.x)+'px'; box.style.top=(T-co.y)+'px';
    inkRegion(page); return;
  }
  const want=P.invert?(R.tone||'dark'):'';
  /* 자리 찾기: 상자가 들어가는 자리 중 명도가 고른 곳. 긴 글이라 안 들어가면 더 넓은 상자로,
     그래도 안 들어가면 위에서부터 놓고(넘친 만큼은 넘침 안내) 가로 자리만 고른다 */
  function search(widths,allowClip){
    let best=null;
    widths.forEach(function(bw){
      box.style.width=bw+'px';
      const bh=box.offsetHeight;
      const wc=Math.max(1,Math.round(bw/cw)), hc=Math.max(1,Math.round(bh/ch));
      const x0=Math.ceil(co.x/cw), x1=Math.max(x0,Math.floor((co.x+AW)/cw)-wc);
      const y0=Math.ceil(co.y/ch), y1=Math.max(y0,Math.floor((co.y+AH)/ch)-hc);
      for(let y=y0;y<=y1;y++) for(let xx=x0;xx<=x1;xx++){
        if(xx+wc>g.cols) continue;
        const hcc=Math.min(hc,g.rows-y);
        if(hcc<1||(hcc<hc&&!allowClip)) continue;
        const f=darkIn(g,xx,y,xx+wc,y+hcc)/(wc*hcc);
        const sc=want?(want==='dark'?f:1-f):P.boxAuto?Math.max(f,1-f):Math.max(f,1-f-.12);
        if(!best||sc>best.sc) best={sc:sc,bw:bw,bh:bh,x:xx,y:y};
      }
    });
    return best;
  }
  const base=P.fixedW?[P.fixedW]:[.5,.6,.72].map(f=>Math.round(AW*f));
  let best=search(base,false);
  if(!best&&!P.fixedW) best=search([.86,1].map(f=>Math.round(AW*f)),false);
  if(!best) best=search([P.fixedW||Math.round(AW)],true);
  if(!best) return;
  box.style.width=best.bw+'px';
  const L=clamp(best.x*cw,co.x,Math.max(co.x,co.x+AW-best.bw)), T=clamp(best.y*ch,co.y,Math.max(co.y,co.y+AH-best.bh));
  box.style.left=(L-co.x)+'px'; box.style.top=(T-co.y)+'px';
  inkRegion(page);
}
/* 판화 1: 글상자가 덮은 자리의 명도로 글자색 · 번짐을 정한다 (옮기면 바로 바뀜) */
function inkRegion(page){
  const box=page.querySelector('.mm-box[data-rgn]'); if(!box) return;
  /* 글상자 위 오버레이가 그라데이션이면 놓인 자리에 맞춰 장 기준으로 */
  const fo=box.querySelector('.mm-fill-ovl'), P0=page._rgnP;
  if(fo&&P0){ const q=offIn(box,page); ovlAlign(fo,P0,q.x,q.y); }
  const R=page._rgn, P=page._rgnP; if(!R||!R.grid||!P||(!P.ink&&!P.boxAuto)) return;
  const g=R.grid, cw=P.w/g.cols, ch=P.h/g.rows, o=offIn(box,page);
  const x0=clamp(Math.floor(o.x/cw),0,g.cols-1), y0=clamp(Math.floor(o.y/ch),0,g.rows-1);
  const x1=clamp(Math.ceil((o.x+box.offsetWidth)/cw),x0+1,g.cols), y1=clamp(Math.ceil((o.y+box.offsetHeight)/ch),y0+1,g.rows);
  const f=darkIn(g,x0,y0,x1,y1)/((x1-x0)*(y1-y0));
  const dark=f>=.5;
  if(P.boxAuto){
    /* 글상자 바탕을 놓인 면의 명도로 — 면에 스며들고, 글자는 그 반대 */
    const fill=dark?P.dark:P.light, ink2=dark?P.light:P.dark;   /* 글자는 판화 계조의 반대 색 */
    const fe=box.querySelector('.mm-fill'); if(fe) fe.style.background=withAlpha(fill,P.op==null?.9:P.op);
    box.style.color=ink2; ['--c-text','--dlg-c','--nar-c'].forEach(v=>box.style.setProperty(v,ink2));
    return;
  }
  const ink=dark?P.light:P.dark, halo=dark?P.dark:P.light;
  box.style.color=ink; ['--c-text','--dlg-c','--nar-c'].forEach(v=>box.style.setProperty(v,ink));
  const fl=box.querySelector('.mm-flow');
  if(fl&&P.halo) fl.style.textShadow='0 0 .18em '+withAlpha(halo,.9)+',0 0 .5em '+withAlpha(halo,.7);
}

/* ---------- 스티커: 외곽선 → (그것까지 한 덩어리로) 외부광선 · 그림자 ---------- */
/* 1차원 거리 변환 (Felzenszwalb) */
function edt1d(f,n,d,v,z){
  let k=0; v[0]=0; z[0]=-Infinity; z[1]=Infinity;
  for(let q=1;q<n;q++){
    let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
    while(s<=z[k]){ k--; s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]); }
    k++; v[k]=q; z[k]=s; z[k+1]=Infinity;
  }
  k=0;
  for(let q=0;q<n;q++){ while(z[k+1]<q) k++; d[q]=(q-v[k])*(q-v[k])+f[v[k]]; }
}
/* 알파 ≥128 픽셀까지의 거리 (제곱근 전) */
function distField(alpha,w,h){
  const INF=1e20, g=new Float64Array(w*h);
  for(let i=0;i<w*h;i++) g[i]=alpha[i]>=128?0:INF;
  const n=Math.max(w,h), f=new Float64Array(n), d=new Float64Array(n), v=new Int32Array(n), z=new Float64Array(n+1);
  for(let x=0;x<w;x++){ for(let y=0;y<h;y++) f[y]=g[y*w+x]; edt1d(f,h,d,v,z); for(let y=0;y<h;y++) g[y*w+x]=d[y]; }
  for(let y=0;y<h;y++){ for(let x=0;x<w;x++) f[x]=g[y*w+x]; edt1d(f,w,d,v,z); for(let x=0;x<w;x++) g[y*w+x]=d[x]; }
  return g;
}
const Stk={
  cache:{}, jobs:{},
  key:function(s){ const f=s.fx||{}; return s.asset+'|'+JSON.stringify([f.ol,f.gl,f.sh]); },
  /* -> {url, pad:[l,t,r,b] (원본 픽셀 단위), w, h (원본 크기)} or null */
  get:function(s){
    const k=this.key(s);
    if(this.cache[k]) return this.cache[k];
    if(!this.jobs[k]) this.jobs[k]=this.make(s).then(r=>{ this.cache[k]=r; delete this.jobs[k]; if(typeof scheduleRender==='function') scheduleRender(); return r; }).catch(e=>{ console.warn(e); delete this.jobs[k]; });
    const a=Assets.info(s.asset);
    return a?{url:a.data,pad:[0,0,0,0],w:a.w,h:a.h,raw:true}:null;
  },
  ready:function(s){ const k=this.key(s); return this.cache[k]?Promise.resolve(this.cache[k]):(this.jobs[k]||this.make(s).then(r=>(this.cache[k]=r))); },
  make:async function(s){
    const a=Assets.info(s.asset); if(!a) return null;
    const im=await loadImage(a.data);
    const src=toCanvas(im,1400);
    const sc=src.width/(a.w||src.width);       /* 처리 해상도 / 원본 */
    const f=s.fx||{};
    const ol=f.ol&&f.ol.on?Math.max(0,+f.ol.w||0):0;            /* 원본 픽셀 기준 */
    const gl=f.gl&&f.gl.on?Math.max(0,+f.gl.s||0):0;
    const sh=f.sh&&f.sh.on?f.sh:null;
    if(!ol&&!gl&&!sh) return {url:a.data,pad:[0,0,0,0],w:a.w,h:a.h};
    const olp=ol*sc, glp=gl*sc;
    const shb=sh?(+sh.b||0)*sc:0, shx=sh?(+sh.x||0)*sc:0, shy=sh?(+sh.y||0)*sc:0;
    const extra=Math.ceil(olp+Math.max(glp*2.2,shb*2.2)+Math.max(Math.abs(shx),Math.abs(shy))+4);
    const W=src.width+extra*2, H=src.height+extra*2;
    const base=document.createElement('canvas'); base.width=W; base.height=H;
    base.getContext('2d').drawImage(src,extra,extra);
    /* 1) 외곽선: 알파 거리장으로 정확히 부풀린다 */
    let body=base;
    if(olp>0){
      const bx=base.getContext('2d'), id=bx.getImageData(0,0,W,H), d=id.data;
      const al=new Uint8Array(W*H); for(let i=0;i<W*H;i++) al[i]=d[i*4+3];
      const df=distField(al,W,H);
      const oc=document.createElement('canvas'); oc.width=W; oc.height=H;
      const ox=oc.getContext('2d'), od=ox.createImageData(W,H), o=od.data;
      const C=parseColor(f.ol.c||'#ffffff');
      for(let i=0;i<W*H;i++){
        const dist=Math.sqrt(df[i]);
        const cov=clamp(olp+.5-dist,0,1);
        const aa=Math.max(cov,al[i]/255);
        if(aa<=0) continue;
        o[i*4]=C.r; o[i*4+1]=C.g; o[i*4+2]=C.b; o[i*4+3]=Math.round(aa*255*C.a);
      }
      ox.putImageData(od,0,0);
      ox.drawImage(base,0,0);
      body=oc;
    }
    /* 2) 외부광선 · 그림자: 외곽선까지 한 덩어리의 실루엣으로 */
    const out=document.createElement('canvas'); out.width=W; out.height=H;
    const x=out.getContext('2d');
    function silhouette(color){
      const t=document.createElement('canvas'); t.width=W; t.height=H;
      const tx=t.getContext('2d'); tx.drawImage(body,0,0); tx.globalCompositeOperation='source-in';
      tx.fillStyle=color; tx.fillRect(0,0,W,H); return t;
    }
    if(sh){
      const sil=silhouette(colorCss(parseColor(sh.c||'#000000'),1));
      x.save(); x.globalAlpha=clamp(+sh.o||.5,0,1);
      x.shadowColor=colorCss(parseColor(sh.c||'#000000'),1); x.shadowBlur=shb; x.shadowOffsetX=shx+W*3; x.shadowOffsetY=shy;
      x.drawImage(sil,-W*3,0); x.restore();
    }
    if(glp>0){
      const gc=colorCss(parseColor(f.gl.c||'#ffffff'),1), sil=silhouette(gc);
      x.save(); x.globalAlpha=clamp(f.gl.o==null?.9:+f.gl.o,0,1);
      for(let i=0;i<2;i++){ x.shadowColor=gc; x.shadowBlur=glp*(i?1:2); x.shadowOffsetX=W*3; x.drawImage(sil,-W*3,0); }
      x.restore();
    }
    x.drawImage(body,0,0);
    /* 남는 투명 여백은 다시 걷는다 */
    const b=alphaBounds(out,1)||{x:0,y:0,w:W,h:H};
    const fin=document.createElement('canvas'); fin.width=b.w; fin.height=b.h;
    fin.getContext('2d').drawImage(out,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
    const inv=1/sc;
    const pad=[(extra-b.x)*inv,(extra-b.y)*inv,(b.x+b.w-extra-src.width)*inv,(b.y+b.h-extra-src.height)*inv];
    return {url:fin.toDataURL('image/png'),pad:pad,w:a.w,h:a.h};
  }
};

/* 이모지 스티커: 트위모지 글꼴(COLR)로 크게 그려 투명 PNG 로 — 확대해도 깨지지 않게 넉넉한 크기로 */
const Emoji={
  fam:'MM Twemoji', p:null,
  load:function(){
    if(this.p) return this.p;
    const self=this;
    this.p=Promise.resolve(Fonts.init()).then(function(){
      const ff=new FontFace(self.fam,'url("'+Fonts.base+'fonts/twemoji/twemoji.woff2") format("woff2")');
      return ff.load().then(function(f){ document.fonts.add(f); return true; });
    }).catch(function(e){ console.warn('twemoji',e); return false; });
    return this.p;
  },
  render:async function(ch,size){
    size=size||720;
    await this.load();
    const px=Math.round(size*.8), font=px+'px "'+this.fam+'", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    try{ await document.fonts.load(px+'px "'+this.fam+'"',ch); }catch(e){}
    const x0=document.createElement('canvas').getContext('2d'); x0.font=font;
    const w=Math.ceil(Math.max(size,x0.measureText(ch).width+size*.3));
    const c=document.createElement('canvas'); c.width=w; c.height=Math.round(size*1.25);
    const x=c.getContext('2d'); x.font=font; x.textAlign='center'; x.textBaseline='middle';
    x.fillText(ch,c.width/2,c.height/2+size*.03);
    return trimCanvas(c,6);
  }
};
/* 기본 스티커 = 예전 도형과 비슷한 이모지 + 자주 쓰는 이모지 */
const EMOJI_BASIC=['⭐','🌟','❤️','🤍','✨','💫','🌙','⚪','🌸','💧','📝','🎀'];
const EMOJI_MORE=['🧡','💛','💚','💙','💜','🖤','💔','💕','☀️','☁️','🌧️','⚡','❄️','🔥','🌹','🌷','🍀','🍂','🌿','🎵','💬','💭','❗','❓','💢','💦','💤','👀',
  '😊','😢','😭','😡','😳','🥺','😶','🤔','👍','🙏','🐾','🐱','🐶','🐰','🦊','🐦','🍰','☕','🍷','🗡️','🛡️','👑','💎','🔮','🕯️','📜','💌','🔒','🔑','🎁'];
