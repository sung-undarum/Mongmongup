/* ============================================================
   STATE — 설정 · 캐릭터 · 지금 문서 · 되돌리기 · 자동 저장
   ============================================================ */
const DEFAULT_SITES=['https://crack.wrtn.ai/*','https://rofan.ai/*','https://*.rofan.ai/*','https://zeta-ai.io/*','https://babechat.ai/*',
  'https://character.ai/*','https://janitorai.com/*','https://teapotchat.com/*'];
/* 예전 기본 사이트에 있던 범용 AI — 확장앱이 켜지지 않게 저장된 목록에서도 한 번 뺀다 */
const DROP_SITES=/^https:\/\/(chatgpt\.com|claude\.ai|gemini\.google\.com)\//;
const SETTINGS0={
  defaultTheme:'plain', favs:['plain','novel','kakao','photo','log'], scale:2, fmt:'auto', author:'',
  parse:{fmt:'auto',mode:'auto',lines:'line',thought:true,details:'keep',ooc:true,rules:[],seps:[]},
  hlColors:['#FFE25A','#A8F0C6','#FFC2D6','#BFE0FF','#E2CCFF'],
  askPhoto:true,
  skins:{chat:[],memo:[],print:[]},      /* 내가 저장한 색 조합(채팅 · 메모 · 판화) */
  ext:{enabled:true,quickTheme:'',quickPick:true,favList:[],quickScale:2,labelLook:'auto',lookV:1,txQuick:null,sites:DEFAULT_SITES.slice(),siteUrl:'https://sung-undarum.github.io/Mongmongup/',labels:{quick:true,text:true,edit:true,site:true,range:true}}
};
let Settings=clone(SETTINGS0);
const Set_={
  load:function(items){ if(items.settings&&!items.settings.del) Settings=merge(SETTINGS0,items.settings); },
  save:debounce(function(){ favListSync(); Settings.t=Date.now(); Store.set('settings',Settings); },300),
  set:function(path,v){ setPath(Settings,path,v); this.save(); }
};

/* 예시로 배운 읽는 방법(설정에 남아 기기끼리 같이 간다) — 이미지 발췌 · 텍스트 발췌 둘 다 읽는다 */
function readRules(){ try{ const L=Settings.parse&&Settings.parse.rules; return Array.isArray(L)?L.filter(r=>r&&r.head):[]; }catch(e){ return []; } }
/* 글에서 배워 기억해 둔 이름 구분 기호(따옴표 대사가 뒤따른 적이 있는 것) — 다음 글에서도 처음부터 */
function readSeps(){ try{ const L=Settings.parse&&Settings.parse.seps; return Array.isArray(L)?L.filter(s=>typeof s==='string'&&s&&s.length<=2&&!/^[\p{Cf}\p{M}\p{Z}⠀ㅤᅟᅠﾠ]+$/u.test(s)):[]; }catch(e){ return []; } }
function rememberSeps(add){
  const L=readSeps(), n=(add||[]).filter(s=>typeof s==='string'&&s&&s.length<=2&&L.indexOf(s)<0);
  if(!n.length||(typeof ENV!=='undefined'&&ENV.offscreen)) return false;
  Set_.set('parse.seps',L.concat(n).slice(-24)); PCache.k='';
  if(typeof paintLearnSeps==='function') setTimeout(()=>paintLearnSeps(),0);
  return true;
}
function rulesSig(L){ return L&&L.length?hash(JSON.stringify(L.map(r=>[r.head,r.pre,r.post,r.gloss]))):''; }
function saveRules(L){
  Set_.set('parse.rules',L); PCache.k='';
  scheduleRender();
  if(typeof TX!=='undefined'&&TX.st&&typeof txRunSoon==='function') txRunSoon();
}
/* 확장앱이 볼 수 있게: ★ 테마의 이름 목록 (확장앱 쪽에는 테마 정의가 없다) */
function favListSync(){
  try{
    const all=Themes.all(), L=Settings.favs.map(id=>all.find(t=>t.id===id)).filter(Boolean).map(t=>({id:t.id,name:t.name}));
    if(JSON.stringify(L)===JSON.stringify(Settings.ext.favList||[])) return false;
    Settings.ext.favList=L; return true;
  }catch(e){ return false; }
}
const Chars={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('char:')!==0) return;
      const v=items[k], id=k.slice(5);
      if(!v||v.del) delete self.map[id]; else self.map[id]=v;
    });
    PCache.k='';
  },
  list:function(){ return Object.keys(this.map).map(k=>this.map[k]).sort((a,b)=>(a.ct||0)-(b.ct||0)); },
  known:function(){ return this.list().map(c=>({id:c.id,name:c.name,aliases:c.aliases||[]})).filter(c=>c.name); },
  sig:function(){ return hash(this.list().map(c=>c.name+'/'+(c.aliases||[]).join(',')).join('|')); },
  find:function(name){ const k=matchName(name,this.known()); return k?this.map[k.id]:null; },
  hasUser:function(){ return this.list().some(c=>c.role==='user'); },
  save:function(c){ c.t=Date.now(); this.map[c.id]=c; PCache.k=''; return Store.set('char:'+c.id,c); },
  add:function(o){
    o=o||{};
    /* 이름이 같은 프로필이 이미 있으면 새로 만들지 않고 그 프로필에 (비어 있던 값만 채워) 얹는다 */
    if(o.name&&!o.force){
      const k=matchName(o.name,this.known(),true), old=k&&this.map[k.id];
      if(old){
        Object.keys(o).forEach(function(f){ if(f==='id'||f==='ct'||f==='name') return; const v=o[f]; if(f==='aliases'){ const al=(old.aliases||[]).slice(); (v||[]).forEach(a=>{ if(a&&norm(a)!==norm(old.name)&&!al.some(x=>norm(x)===norm(a))) al.push(a); }); old.aliases=al; } else if(v!==undefined&&v!==''&&v!==null) old[f]=v; });
        this.save(old); return old;
      }
    }
    delete o.force;
    const c=Object.assign({id:'c'+uid(6),name:'',aliases:[],avatar:'',color:'',role:'char',ct:Date.now()},o); this.save(c); return c;
  },
  remove:function(id){ delete this.map[id]; PCache.k=''; return Store.set('char:'+id,{del:true,t:Date.now()}); }
};

/* 내가 저장한 색 조합(채팅 · 메모 · 판화) — 하나씩 따로(skin:id) 남겨, 기기끼리 · 깃헙 백업을 불러올 때 하나하나 합쳐진다.
   예전에는 설정 한 덩어리(Settings.skins)에 있어서, 다른 기기 설정이 더 새것이면 통째로 밀려 저장한 색이 사라졌다
   — 그 목록은 읽을 때마다 아직 없는 것만 옮겨 온다(지운 것은 지운 표시가 남아 되살아나지 않음) */
const Skins={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){ if(k.indexOf('skin:')!==0) return; const v=items[k]; if(v) self.map[k.slice(5)]=v; });
    this.migrate();
  },
  migrate:function(){
    const old=(typeof Settings!=='undefined'&&Settings.skins)||{}, self=this, now=Date.now(); let i=0;
    ['chat','memo','print'].forEach(function(kind){
      (Array.isArray(old[kind])?old[kind]:[]).forEach(function(s){
        if(!s||!s.id||self.map[s.id]) return;
        const v=Object.assign({},s,{kind:kind,ct:now-100000+(i++),t:now});
        self.map[s.id]=v; Store.set('skin:'+s.id,v);
      });
    });
  },
  list:function(kind){ const M=this.map; return Object.keys(M).map(k=>M[k]).filter(s=>s&&!s.del&&s.kind===kind).sort((a,b)=>(a.ct||0)-(b.ct||0)); },
  add:function(kind,o){ const v=Object.assign({id:'k'+uid(6),kind:kind,ct:Date.now()},o||{},{t:Date.now()}); this.map[v.id]=v; Store.set('skin:'+v.id,v); return v; },
  remove:function(id){ const v={del:true,t:Date.now()}; this.map[id]=v; Store.set('skin:'+id,v); }
};

/* 한 번만: 기본 테마를 ‘기본(붙여넣은 그대로)’으로, 즐겨찾기 맨 앞에도 */
function settingsMigrate(){
  let ch=false;
  if(Settings.ext&&Settings.ext.sitesV!==1){ Settings.ext.sitesV=1; if(Array.isArray(Settings.ext.sites)) Settings.ext.sites=Settings.ext.sites.filter(s=>!DROP_SITES.test(String(s))); ch=true; }
  if(Settings.defV!==2){
    Settings.defV=2;
    if(!Settings.defaultTheme||Settings.defaultTheme==='novel') Settings.defaultTheme='plain';
    if(Settings.favs.indexOf('plain')<0) Settings.favs.unshift('plain');
    ch=true;
  }
  /* 확장앱 라벨 색: 예전 기본 ‘어둡게’ → ‘자동’(페이지 배경이 밝으면 흰 라벨, 어두우면 어두운 라벨). 흰색을 골라 둔 것은 그대로 */
  if(Settings.ext&&Settings.ext.lookV!==1){ Settings.ext.lookV=1; if(Settings.ext.labelLook!=='light') Settings.ext.labelLook='auto'; ch=true; }
  return ch;
}
/* 문서에는 읽는 방법 옵션만 — 배운 규칙(rules)은 설정 하나에서 읽는다 */
function docParse(){ const p=clone(Settings.parse); delete p.rules; delete p.seps; return p; }
function newDoc(raw){
  return {v:1,id:'d'+uid(6),title:'',raw:raw||'',theme:Settings.defaultTheme||'plain',
    parse:docParse(),bov:{},marks:[],breaks:[],boxBreaks:[],stickers:[],photos:{},mainPhoto:'',photoT:{},photoAdj:{},rgnT:{},panels:[],chatMe:'',t:Date.now()};
}
const S={
  doc:null, page:0, pages:1,
  ui:{tab:'content',editTheme:false,mark:null,hlColor:0,split:false,guide:false,sel:null,panel:null,boxDrag:false}
};
function TH(){ return Themes.eff(S.doc.theme); }

/* ---------- 되돌리기 ---------- */
const Hist={
  past:[], fut:[], cur:null, max:80,
  snap:function(){ return JSON.stringify({doc:S.doc,ov:Themes.ov[S.doc.theme]||{}}); },
  reset:function(){ this.past=[]; this.fut=[]; this.cur=this.snap(); this.ui(); },
  commit:debounce(function(){
    const s=Hist.snap(); if(s===Hist.cur) return;
    if(Hist.cur) Hist.past.push(Hist.cur);
    if(Hist.past.length>Hist.max) Hist.past.shift();
    Hist.cur=s; Hist.fut=[]; Hist.ui();
  },350),
  apply:function(s){
    const o=JSON.parse(s); S.doc=o.doc; Themes.ov[S.doc.theme]=o.ov||{}; Themes._persistOv(S.doc.theme);
    this.cur=s; saveDoc(); refreshAll();
  },
  undo:function(){ this.commit.flush(); if(!this.past.length) return; this.fut.push(this.cur); this.apply(this.past.pop()); this.ui(); },
  redo:function(){ if(!this.fut.length) return; this.past.push(this.cur); this.apply(this.fut.pop()); this.ui(); },
  ui:function(){ const p=!this.past.length, f=!this.fut.length; ['#btnUndo','#btnUndoM'].forEach(s=>{ const n=$(s); if(n) n.disabled=p; }); ['#btnRedo','#btnRedoM'].forEach(s=>{ const n=$(s); if(n) n.disabled=f; }); }
};

const saveDoc=debounce(function(){ if(S.doc&&!ENV.offscreen){ Store.set('local:doc',S.doc); if(typeof XHist!=='undefined') XHist.touch(); } },400);
/* 문서를 고치는 길은 하나 */
function change(fn,o){
  o=o||{};
  fn(S.doc);
  S.doc.t=Date.now();
  saveDoc();
  if(o.hist!==false) Hist.commit();
  if(o.render!==false) scheduleRender();
  if(o.panes) refreshPanes(o.panes);
}
function setOv(path,val,live){
  Themes.setOv(S.doc.theme,path,val);
  Hist.commit();
  scheduleRender();
  if(!live) refreshOvNote();
}
let renderQ=0;
function scheduleRender(){ if(renderQ) return; renderQ=requestAnimationFrame(function(){ renderQ=0; if(typeof Preview!=='undefined'&&!ENV.offscreen) Preview.render(); }); }
