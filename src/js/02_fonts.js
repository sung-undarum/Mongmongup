/* ============================================================
   FONTS — 묶어 둔 글꼴(조각) + 직접 올린 글꼴
   ============================================================ */
const FontScheme=(function(){
  const b64='__KSX__';
  const bin=atob(b64);
  const COMMON=[], RARE=[];
  const idx=new Int32Array(11172);
  for(let i=0;i<11172;i++){
    const on=(bin.charCodeAt(i>>3)>>(i&7))&1;
    if(on){ idx[i]=COMMON.length; COMMON.push(0xAC00+i); } else { idx[i]=-1-RARE.length; RARE.push(0xAC00+i); }
  }
  const CS=Math.ceil(COMMON.length/4), RS=Math.ceil(RARE.length/8), JS=Math.ceil((0xA000-0x4E00)/6);
  function toRanges(cps){ const out=[]; cps.forEach(function(c){ const l=out[out.length-1]; if(l&&c===l[1]+1) l[1]=c; else out.push([c,c]); }); return out; }
  const R={
    'latin':[[0x0,0x24F]], 'latin-ext':[[0x250,0x52F]],
    'jamo':[[0x1100,0x11FF],[0x3000,0x303F],[0x3130,0x318F],[0xA960,0xA97F],[0xD7B0,0xD7FF],[0xFF00,0xFFEF]],
    'kana':[[0x3040,0x30FF],[0x3190,0x33FF]], 'marks':[[0x2000,0x2BFF]]
  };
  for(let i=0;i<6;i++) R['cjk-'+(i+1)]=[[0x4E00+i*JS, Math.min(0x9FFF,0x4E00+(i+1)*JS-1)]];
  for(let i=0;i<4;i++) R['hangul-common-'+(i+1)]=toRanges(COMMON.slice(i*CS,(i+1)*CS));
  for(let i=0;i<8;i++) R['hangul-rare-'+(i+1)]=toRanges(RARE.slice(i*RS,(i+1)*RS));
  /* symbols = everything else */
  const taken=[]; Object.keys(R).forEach(k=>R[k].forEach(r=>taken.push(r)));
  taken.sort((a,b)=>a[0]-b[0]);
  const sym=[]; let cur=0x20;
  taken.forEach(function(r){ if(r[0]>cur) sym.push([cur,r[0]-1]); cur=Math.max(cur,r[1]+1); });
  if(cur<=0x10FFFF) sym.push([cur,0x10FFFF]);
  R.symbols=sym;
  function sliceOf(cp){
    if(cp>=0xAC00&&cp<=0xD7A3){ const j=idx[cp-0xAC00]; return j>=0?'hangul-common-'+(1+Math.floor(j/CS)):'hangul-rare-'+(1+Math.floor((-1-j)/RS)); }
    if(cp<=0x24F) return 'latin';
    if(cp<=0x52F) return 'latin-ext';
    if(cp>=0x4E00&&cp<=0x9FFF) return 'cjk-'+(1+Math.floor((cp-0x4E00)/JS));
    if(cp>=0x2000&&cp<=0x2BFF) return 'marks';
    const J=R.jamo; for(let i=0;i<J.length;i++) if(cp>=J[i][0]&&cp<=J[i][1]) return 'jamo';
    if((cp>=0x3040&&cp<=0x30FF)||(cp>=0x3190&&cp<=0x33FF)) return 'kana';
    return 'symbols';
  }
  function css(r){ return r.map(p=>p[0]===p[1]?'U+'+p[0].toString(16):'U+'+p[0].toString(16)+'-'+p[1].toString(16)).join(','); }
  return {ranges:R, sliceOf:sliceOf, css:css};
})();

/* 가변 글꼴(굵기 범위가 있는 것, 예: 프리텐다드 45~920)이면 [가장 가는, 가장 굵은] — 굵기를 슬라이더로 곱게 고른다 */
function fontVarRange(key){
  const f=key&&Fonts.byKey[key]; const m=f&&/^\s*(\d+)\s+(\d+)\s*$/.exec(String(f.weight||''));
  return m&&+m[2]>+m[1]?[Math.max(100,+m[1]),Math.min(900,+m[2])]:null;
}
const Fonts={
  list:[], byKey:{}, user:{}, registered:{}, b64:{}, ready:null,
  SYS:[
    {key:'sys-sans',label:'기기 고딕',family:'',stack:'-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif',cat:'기기'},
    {key:'sys-serif',label:'기기 명조',family:'',stack:'"AppleMyungjo","Noto Serif KR","Batang",serif',cat:'기기'}
  ],
  base:BASE,
  init:function(){
    if(this.ready) return this.ready;
    const self=this;
    this.SYS.forEach(f=>{ self.byKey[f.key]=f; });
    /* 가벼운 확장앱 꾸러미에는 글꼴이 없다 — 그럴 땐 먼백업 사이트에서 받아 온다 */
    const get=b=>fetch(b+'fonts/fonts.json').then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(m=>{ self.base=b; return m; });
    this.ready=get(BASE).catch(e=>ENV.ext?get(FONT_REMOTE):Promise.reject(e)).then(function(m){
      self.list=m.fonts||[];
      self.list.forEach(f=>{ self.byKey[f.key]=f; });
    }).catch(function(e){ console.warn('fonts.json',e); });
    return this.ready;
  },
  style:function(){
    let s=$('#mm-ff');
    if(!s){ s=el('style'); s.id='mm-ff'; document.head.appendChild(s); }
    return s;
  },
  /* register @font-face rules for one bundled family (lazy) */
  ensure:function(key){
    if(!key||this.registered[key]) return;
    const f=this.byKey[key];
    if(!f) return;
    if(key.indexOf('u:')===0){ this.registerUser(f); return; }
    if(!f.slices){ this.registered[key]=true; return; }
    const rules=f.slices.map(function(n){
      const r=FontScheme.ranges[n]; if(!r) return '';
      return '@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:swap;'+
        'src:url("'+Fonts.base+'fonts/'+key+'/'+key+'-'+n+'.woff2") format("woff2");unicode-range:'+FontScheme.css(r)+'}';
    }).join('\n');
    this.style().appendChild(document.createTextNode(rules+'\n'));
    this.registered[key]=true;
  },
  stack:function(key){
    const f=this.byKey[key]||this.byKey.pretendard;
    if(!f) return 'sans-serif';
    if(f.stack) return f.stack;
    this.ensure(f.key);
    const serif=/명조|바탕|궁서/.test(f.cat+f.label);
    return '"'+f.family+'",'+(serif?'"Noto Serif KR",serif':'"Apple SD Gothic Neo","Noto Sans KR",sans-serif');
  },
  label:function(key){ const f=this.byKey[key]; return f?f.label:key; },
  /* make the browser fetch the slices this text needs */
  load:async function(keys,text){
    const self=this, sample=(text||'가나다').slice(0,4000);
    await Promise.all(keys.filter(Boolean).map(function(k){
      const f=self.byKey[k]; if(!f||f.stack) return null;
      self.ensure(k);
      const w=String(f.weight||'400').split(' ')[0]==='45'?'400':'400';
      return Promise.all([
        document.fonts.load(w+' 20px "'+f.family+'"',sample).catch(()=>null),
        document.fonts.load('700 20px "'+f.family+'"',sample).catch(()=>null)
      ]);
    }));
  },
  /* @font-face rules with data: URIs for exactly the slices this text touches */
  /* text: 글 전체(모든 글꼴에 같은 글자) 또는 {글꼴: 그 글꼴로 그려지는 글자} — 글자가 없는 글꼴은 심지 않는다 */
  embed:async function(keys,text){
    const self=this, out=[], need={}, per=text&&typeof text==='object';
    const cpsOf=function(t){ const s=new Set(); for(const ch of String(t||'')) s.add(ch.codePointAt(0)); return s; };
    const all=per?null:cpsOf(text);
    keys.filter(Boolean).forEach(function(k){
      const f=self.byKey[k]; if(!f||f.stack) return;
      if(per&&!String(text[k]||'').trim()) return;
      const cps=per?cpsOf(text[k]):all;
      if(k.indexOf('u:')===0){ need[k]=need[k]||{user:true}; return; }
      const have=new Set(f.slices||[]), names=new Set();
      cps.forEach(function(cp){ const n=FontScheme.sliceOf(cp); if(have.has(n)) names.add(n); });
      need[k]={names:Array.from(names)};
    });
    const jobs=[];
    Object.keys(need).forEach(function(k){
      const f=self.byKey[k];
      if(need[k].user){ out.push('@font-face{font-family:"'+f.family+'";src:url("'+f.data+'");font-display:block}'); return; }
      need[k].names.forEach(function(n){
        const url=Fonts.base+'fonts/'+k+'/'+k+'-'+n+'.woff2';
        jobs.push(self.fetchB64(url).then(function(b){
          if(!b) return;
          out.push('@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:block;'+
            'src:url(data:font/woff2;base64,'+b+') format("woff2");unicode-range:'+FontScheme.css(FontScheme.ranges[n])+'}');
        }));
      });
    });
    await Promise.all(jobs);
    return out.join('\n');
  },
  fetchB64:function(url){
    if(this.b64[url]) return this.b64[url];
    const p=fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?bufToB64(b):null).catch(()=>null);
    this.b64[url]=p; return p;
  },

  /* ---------- 직접 올린 글꼴 ---------- */
  loadUser:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('font:')!==0) return;
      const v=items[k]; const id=k.slice(5);
      if(!v||v.del){ delete self.user[id]; delete self.byKey['u:'+id]; return; }
      const f={key:'u:'+id,id:id,family:'MMU '+id,label:v.name,cat:'올린 글꼴',data:v.data,weight:'400',user:true};
      self.user[id]=f; self.byKey[f.key]=f;
    });
  },
  registerUser:function(f){
    if(this.registered[f.key]) return;
    this.registered[f.key]=true;
    try{
      const buf=dataUrlToBlob(f.data);
      buf.arrayBuffer().then(function(ab){
        const face=new FontFace(f.family,ab,{display:'swap'});
        return face.load().then(()=>{ document.fonts.add(face); if(typeof scheduleRender==='function') scheduleRender(); });
      }).catch(e=>console.warn('font',e));
    }catch(e){ console.warn(e); }
  },
  addFile:async function(file){
    if(!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('ttf · otf · woff · woff2 파일만 올릴 수 있습니다');
    if(file.size>40*1024*1024) throw new Error('40MB 보다 큰 글꼴은 올릴 수 없습니다');
    const buf=await readFile(file,'buf');
    let name=fontName(buf)||file.name.replace(/\.[^.]+$/,'');
    const face=new FontFace('MMtest'+uid(4),buf);
    await face.load();   /* throws on a broken file */
    const mime=/woff2$/i.test(file.name)?'font/woff2':/woff$/i.test(file.name)?'font/woff':/otf$/i.test(file.name)?'font/otf':'font/ttf';
    const id=uid(6);
    const v={name:name,data:'data:'+mime+';base64,'+bufToB64(buf),t:Date.now()};
    await Store.set('font:'+id,v);
    this.loadUser({['font:'+id]:v});
    return 'u:'+id;
  },
  removeUser:async function(key){
    const id=key.slice(2);
    await Store.set('font:'+id,{del:true,t:Date.now()});
    this.loadUser({['font:'+id]:{del:true}});
  },
  options:function(){
    const self=this, out=[];
    this.list.forEach(f=>out.push({v:f.key,l:f.label,g:f.cat||'기타'}));
    Object.keys(this.user).forEach(id=>out.push({v:'u:'+id,l:self.user[id].label,g:'올린 글꼴'}));
    this.SYS.forEach(f=>out.push({v:f.key,l:f.label,g:'기기'}));
    /* 분류마다 한 묶음으로 (목록 순서대로 늘어놓으면 같은 분류가 여러 번 나온다) */
    const ORDER=['고딕','명조','제목','손글씨','픽셀','기타','올린 글꼴','기기'];
    const rank=g=>{ const i=ORDER.indexOf(g); return i<0?ORDER.length-3:i; };
    return out.map((o,i)=>({o:o,i:i})).sort((a,b)=>rank(a.o.g)-rank(b.o.g)||a.i-b.i).map(x=>x.o);
  }
};
/* read the family name from a TTF/OTF 'name' table */
function fontName(buf){
  try{
    const dv=new DataView(buf);
    const tag=dv.getUint32(0);
    if(tag===0x774F4646||tag===0x774F4632) return '';     /* woff/woff2: compressed — use the file name */
    const n=dv.getUint16(4);
    for(let i=0;i<n;i++){
      const o=12+i*16;
      const t=String.fromCharCode(dv.getUint8(o),dv.getUint8(o+1),dv.getUint8(o+2),dv.getUint8(o+3));
      if(t!=='name') continue;
      const off=dv.getUint32(o+8);
      const cnt=dv.getUint16(off+2), so=off+dv.getUint16(off+4);
      let best='',score=-1;
      for(let j=0;j<cnt;j++){
        const r=off+6+j*12;
        const pid=dv.getUint16(r), lid=dv.getUint16(r+4), nid=dv.getUint16(r+6), len=dv.getUint16(r+8), po=dv.getUint16(r+10);
        if(nid!==1&&nid!==16&&nid!==4) continue;
        let s='';
        if(pid===3||pid===0){ for(let k=0;k<len;k+=2) s+=String.fromCharCode(dv.getUint16(so+po+k)); }
        else { for(let k=0;k<len;k++) s+=String.fromCharCode(dv.getUint8(so+po+k)); }
        const sc=(nid===16?3:nid===4?1:2)+(lid===0x412?10:0);
        if(s&&sc>score){ score=sc; best=s; }
      }
      return best.trim();
    }
  }catch(e){}
  return '';
}
