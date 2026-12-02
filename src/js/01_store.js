/* ============================================================
   STORE — 키 하나에 값 하나.
   웹: IndexedDB · 확장 페이지: chrome.storage.local · 오프스크린: 백그라운드에 물어봄
   'local:' 로 시작하는 키는 이 기기에만 둔다(동기화·백업 제외).
   값에는 t(고친 시각)가 붙고, 동기화는 키마다 더 늦게 고친 쪽이 이긴다.
   ============================================================ */
const Store=(function(){
  let backend=null;
  const listeners=[];
  const seen={};   /* 이 창이 쓴 값의 t — 되돌아오는 변경 알림은 무시한다 */
  function idb(){
    let dbp=null;
    function db(){
      if(dbp) return dbp;
      dbp=new Promise(function(res,rej){
        const r=indexedDB.open('mongmongup',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('kv');
        r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
      });
      return dbp;
    }
    function tx(mode,fn){
      return db().then(d=>new Promise(function(res,rej){
        const t=d.transaction('kv',mode), s=t.objectStore('kv');
        const out=fn(s);
        t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out);
        t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error);
      }));
    }
    return {
      get:k=>tx('readonly',s=>s.get(k)),
      set:(k,v)=>tx('readwrite',s=>{ s.put(v,k); }),
      setMany:o=>tx('readwrite',s=>{ Object.keys(o).forEach(k=>s.put(o[k],k)); }),
      del:k=>tx('readwrite',s=>{ s.delete(k); }),
      all:function(){
        return db().then(d=>new Promise(function(res,rej){
          const out={}, t=d.transaction('kv','readonly'), r=t.objectStore('kv').openCursor();
          r.onsuccess=function(){ const c=r.result; if(c){ out[c.key]=c.value; c.continue(); } };
          t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error);
        }));
      }
    };
  }
  function chromeLocal(){
    const L=chrome.storage.local;
    chrome.storage.onChanged.addListener(function(ch,area){
      if(area!=='local') return;
      const items={}; let n=0;
      Object.keys(ch).forEach(k=>{ const v=ch[k].newValue; if(v&&seen[k]!==undefined&&seen[k]===v.t) return; items[k]=v; n++; });
      if(n) listeners.forEach(fn=>fn(items,'ext'));
    });
    return {
      get:k=>L.get(k).then(o=>o[k]),
      set:(k,v)=>L.set({[k]:v}),
      setMany:o=>L.set(o),
      del:k=>L.remove(k),
      all:()=>L.get(null)
    };
  }
  function remote(){
    const ask=msg=>new Promise(r=>chrome.runtime.sendMessage(msg,r));
    return {
      get:k=>ask({type:'store-get',k:k}),
      set:(k,v)=>ask({type:'store-set',items:{[k]:v}}),
      setMany:o=>ask({type:'store-set',items:o}),
      del:k=>ask({type:'store-del',k:k}),
      all:()=>ask({type:'store-all'})
    };
  }
  function memory(){
    const m={};
    return { get:k=>Promise.resolve(m[k]), set:(k,v)=>{ m[k]=v; return Promise.resolve(); },
      setMany:o=>{ Object.assign(m,o); return Promise.resolve(); }, del:k=>{ delete m[k]; return Promise.resolve(); }, all:()=>Promise.resolve(Object.assign({},m)) };
  }
  function init(){
    if(ENV.offscreen) backend=remote();
    else if(ENV.ext && chrome.storage && chrome.storage.local) backend=chromeLocal();
    else{
      try{ backend=window.indexedDB?idb():memory(); }catch(e){ backend=memory(); }
    }
    return backend;
  }
  const S={
    init:init,
    get:k=>backend.get(k),
    set:function(k,v){ seen[k]=v&&v.t; return backend.set(k,v).then(()=>{ if(!/^local:/.test(k)){ S._out({[k]:v}); S.after(); } }); },
    setMany:function(o){ Object.keys(o).forEach(k=>{ seen[k]=o[k]&&o[k].t; }); return backend.setMany(o).then(()=>{ const sync={}; Object.keys(o).forEach(k=>{ if(!/^local:/.test(k)) sync[k]=o[k]; }); if(Object.keys(sync).length){ S._out(sync); S.after(); } }); },
    after:function(){},
    del:k=>backend.del(k),
    all:()=>backend.all(),
    onChange:fn=>listeners.push(fn),
    _emit:(items,src)=>listeners.forEach(fn=>fn(items,src)),
    _out:function(){},          /* bridge hook — set by sync */
    /* LWW merge of incoming items; returns the keys that changed here */
    mergeIn:async function(items){
      const cur=await backend.all();
      const take={};
      Object.keys(items||{}).forEach(function(k){
        if(/^local:/.test(k)) return;
        const a=cur[k], b=items[k];
        if(b==null) return;
        if(a==null || ((b.t||0)>(a.t||0))) take[k]=b;
      });
      Object.keys(take).forEach(k=>{ seen[k]=take[k]&&take[k].t; });
      if(Object.keys(take).length) await backend.setMany(take);
      return take;
    }
  };
  return S;
})();

/* ---------- 웹 ↔ 확장 동기화 (사이트에 깔린 bridge.js 와 postMessage 로) ---------- */
const Bridge={
  on:false, pending:{}, seq:0,
  init:function(){
    if(ENV.ext||ENV.offscreen) return Promise.resolve(false);
    const self=this;
    on(window,'message',function(e){
      if(e.source!==window||!e.data||e.data.mmFrom!=='ext') return;
      const d=e.data;
      if(d.re && self.pending[d.re]){ self.pending[d.re](d); delete self.pending[d.re]; return; }
      if(d.type==='changed') Store.mergeIn(d.items).then(take=>{ if(Object.keys(take).length) Store._emit(take,'ext'); });
    });
    return this.ask({type:'hello'},600).then(function(r){
      if(!r) return false;
      self.on=true; self.isExt=!!r.ext; self.caps=r.caps||{}; self.v=r.v||'';   /* 확장앱 다리: 다운로드 폴더에 저장할 수 있다 */
      Store._out=function(items){ self.post({type:'push',items:items}); };
      return true;
    });
  },
  post:function(m){ m.mmFrom='page'; window.postMessage(m,location.origin==='null'?'*':location.origin); },
  ask:function(m,timeout){
    const id=++this.seq, self=this; m.id=id;
    return new Promise(function(res){
      self.pending[id]=res; self.post(m);
      setTimeout(function(){ if(self.pending[id]){ delete self.pending[id]; res(null); } },timeout||4000);
    });
  },
  pullAll:async function(){
    if(!this.on) return {};
    const r=await this.ask({type:'pull'},8000);
    if(!r||!r.items) return {};
    const take=await Store.mergeIn(r.items);
    /* push back what this side has that is newer */
    const mine=await Store.all(), back={};
    Object.keys(mine).forEach(function(k){
      if(/^local:/.test(k)) return;
      const a=mine[k], b=r.items[k];
      if(!b || (a&&(a.t||0)>(b.t||0))) back[k]=a;
    });
    if(Object.keys(back).length) this.post({type:'push',items:back});
    return take;
  },
  clip:async function(id){ if(!this.on) return null; const r=await this.ask({type:'clip',cid:id},5000); return r&&r.clip; }
};
