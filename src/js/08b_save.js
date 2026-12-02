/* ============================================================
   SAVE — PC 저장 폴더 (이미지 · 텍스트 따로)
   1) ‘폴더 고르기’로 고른 폴더가 있으면 그 폴더에 바로 (이 브라우저 · 이 페이지에서 고른 것 — File System Access)
   2) 확장앱이 있으면(확장 안 편집기 · 다리가 깔린 사이트) 다운로드 안의 먼백업_이미지 / 먼백업_텍스트 폴더에
   3) 둘 다 없으면 브라우저 다운로드 (폴더는 브라우저가 정함)
   폰 · 앱 화면은 지금처럼 (그쪽 저장 방식을 건드리지 않는다)
   ============================================================ */
const SaveDir={
  NAMES:{img:'먼백업_이미지',txt:'먼백업_텍스트'},
  pc:function(){ const fine=typeof matchMedia==='function'&&matchMedia('(any-pointer:fine)').matches; return (fine||!IS_TOUCH)&&!(typeof Bridge!=='undefined'&&Bridge.on&&!Bridge.isExt); },
  fsOk:function(){ return typeof window!=='undefined'&&typeof window.showDirectoryPicker==='function'&&this.pc(); },
  _db:null,
  db:function(){
    if(this._db) return this._db;
    this._db=new Promise(function(res,rej){
      const r=indexedDB.open('mm-savedir',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('h');
      r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
    });
    return this._db;
  },
  tx:async function(mode,fn){ const d=await this.db(); return new Promise(function(res,rej){ const t=d.transaction('h',mode), s=t.objectStore('h'); const q=fn(s); t.oncomplete=()=>res(q&&q.result); t.onerror=()=>rej(t.error); }); },
  get:async function(kind){ try{ return await this.tx('readonly',s=>s.get(kind)); }catch(e){ return null; } },
  put:function(kind,h){ return this.tx('readwrite',s=>s.put(h,kind)); },
  del:function(kind){ return this.tx('readwrite',s=>s.delete(kind)); },
  /* 확장앱으로 다운로드 폴더 안에 저장할 수 있나 */
  extDirect:function(){ return !!(ENV.ext&&typeof chrome!=='undefined'&&chrome.downloads&&chrome.downloads.download); },
  extBridge:function(){ return !!(typeof Bridge!=='undefined'&&Bridge.on&&Bridge.isExt&&Bridge.caps&&Bridge.caps.download); },
  /* 지금 어디에 저장되나 (설정 · 알림 글) */
  where:async function(kind){
    const h=this.fsOk()?await this.get(kind):null;
    if(h){ let perm='granted'; try{ perm=await h.queryPermission({mode:'readwrite'}); }catch(e){} return {k:'dir',label:'📁 '+h.name,perm:perm}; }
    if(this.extDirect()||this.extBridge()) return {k:'ext',label:'다운로드/'+this.NAMES[kind]};
    return {k:'dl',label:'브라우저 다운로드 폴더'};
  },
  pick:async function(kind){
    if(!this.fsOk()){ toast('이 브라우저에서는 폴더를 고를 수 없습니다 (PC 크롬 · 엣지에서 됩니다)','warn'); return false; }
    try{
      const h=await window.showDirectoryPicker({id:'mm-'+kind,mode:'readwrite',startIn:'downloads'});
      await this.put(kind,h); return true;
    }catch(e){ if(e&&e.name!=='AbortError') toast('폴더를 고르지 못했습니다 — '+e.message,'warn'); return false; }
  },
  /* 누른 순간에 미리 권한을 받아 둔다 (그림을 다 그린 뒤에는 브라우저가 다시 묻게 해 주지 않는다) */
  ready:async function(kind){
    if(!this.fsOk()) return;
    const h=await this.get(kind); if(!h) return;
    try{ if(await h.queryPermission({mode:'readwrite'})!=='granted') await h.requestPermission({mode:'readwrite'}); }catch(e){}
  },
  uniq:async function(dir,name){
    const m=/^(.*?)(\.[^.]+)?$/.exec(name), base=m[1], ext=m[2]||'';
    for(let i=0;i<200;i++){
      const n=i?base+' ('+(i+1)+')'+ext:name;
      try{ await dir.getFileHandle(n); }catch(e){ return n; }
    }
    return base+'_'+Date.now().toString(36)+ext;
  },
  /* files: [{blob, name}] → {k, label} */
  save:async function(files,kind){
    kind=kind==='txt'?'txt':'img';
    if(this.pc()){
      /* 1) 고른 폴더 */
      const h=this.fsOk()?await this.get(kind):null;
      if(h){
        let p='prompt'; try{ p=await h.queryPermission({mode:'readwrite'}); if(p!=='granted') p=await h.requestPermission({mode:'readwrite'}); }catch(e){}
        if(p==='granted'){
          try{
            for(const f of files){ const n=await this.uniq(h,safeFile(f.name)); const fh=await h.getFileHandle(n,{create:true}); const w=await fh.createWritable(); await w.write(f.blob); await w.close(); }
            return {k:'dir',label:'📁 '+h.name};
          }catch(e){ console.warn('save dir',e); toast('고른 폴더에 쓰지 못해 다른 곳에 저장합니다 — '+e.message,'warn'); }
        }else toast('고른 폴더에 쓸 권한이 없어 다른 곳에 저장합니다 — 설정 → 저장에서 폴더를 다시 골라 주세요','warn');
      }
      /* 2) 확장앱: 다운로드 안의 먼백업_이미지 / 먼백업_텍스트 */
      if(this.extDirect()){
        try{
          for(const f of files){
            const u=URL.createObjectURL(f.blob);
            await new Promise((res,rej)=>chrome.downloads.download({url:u,filename:this.NAMES[kind]+'/'+safeFile(f.name),conflictAction:'uniquify',saveAs:false},id=>{ if(chrome.runtime.lastError||id==null) rej(new Error(chrome.runtime.lastError?chrome.runtime.lastError.message:'download')); else res(id); }));
            setTimeout(()=>URL.revokeObjectURL(u),60000);
          }
          return {k:'ext',label:'다운로드/'+this.NAMES[kind]};
        }catch(e){ console.warn('ext download',e); }
      }
      if(this.extBridge()){
        const r=await Bridge.ask({type:'download',kind:kind,files:files.map(f=>({name:safeFile(f.name),blob:f.blob}))},60000);
        if(r&&r.ok) return {k:'ext',label:'다운로드/'+this.NAMES[kind]};
      }
    }
    /* 3) 브라우저 다운로드 */
    for(let i=0;i<files.length;i++){ downloadBlob(files[i].blob,files[i].name); if(i<files.length-1) await sleep(380); }
    return {k:'dl',label:'다운로드'};
  }
};
function safeFile(n){ return String(n||'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_'); }
