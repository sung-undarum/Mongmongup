/* ============================================================
   XHIST — 지난 발췌 모음 (붙여넣은 글 머리의 📁)
   · 이 기기: 고친 마지막 판으로 최근 5개 (local:xhist — 백업 · 동기화에 섞이지 않음)
   · 깃헙 백업이 연결돼 있으면: 백업 폴더 안 excerpts/ 에 발췌마다 한 파일 + 목록(index.json)으로 자동으로 올린다 (개수 제한 없음)
   · 📁 를 누르면 둘을 합친 목록(같은 발췌는 더 새것) — 한 줄 미리보기(처음 나오는 캐릭터 대사, 없으면 지문)를 골라 다시 불러온다
   ============================================================ */
const XHist={
  KEY:'local:xhist', MAX:5, list:null, gh:null, ghAt:0,
  load:async function(){ if(this.list) return this.list; let v=null; try{ v=await Store.get(this.KEY); }catch(e){} this.list=Array.isArray(v)?v:[]; return this.list; },
  /* 한 줄 미리보기: 처음 나오는 캐릭터 대사 (이름: 대사), 없으면 처음 지문 */
  preview:function(doc){
    let blocks=[];
    try{ blocks=(doc===S.doc?docBlocks(doc):{blocks:parseDoc(doc.raw||'',{fmt:'auto',mode:'auto',split:'line'}).blocks}).blocks||[]; }catch(e){}
    const clean=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/[*_~=`#]+/g,'').replace(/\s+/g,' ').trim();
    const unq=t=>t.replace(/^["“「『'‘]\s*|\s*["”」』'’]$/g,'');
    const d=blocks.find(b=>b.type==='p'&&b.kind==='d'&&clean(b.text));
    if(d) return ((d.who?d.who+': ':'')+unq(clean(d.text))).slice(0,90);
    const n=blocks.find(b=>clean(b.text||b.title||''));
    return n?clean(n.text||n.title).slice(0,90):clean(doc.raw).slice(0,90);
  },
  entry:function(doc){ return {id:doc.id,t:Date.now(),title:String(doc.title||'').trim(),prev:this.preview(doc),theme:doc.theme,doc:clone(doc)}; },
  /* 지금 글을 모음에 (고칠 때마다 — 같은 발췌는 마지막 판으로 덮어씀) */
  touch:debounce(function(){ XHist.saveNow(); },1500),
  saveNow:async function(){
    if(ENV.offscreen) return;   /* 확장앱 편집 창에서 고친 발췌도 📁 모음에 (사이트와 같게) */
    const d=S.doc; if(!d||!d.id||!String(d.raw||'').trim()) return;
    /* 지금 판을 바로 찍어 둔다 — 기다리는 사이 글이 통째로 바뀌어도(새 글 붙여넣기) 앞 발췌는 앞 글 그대로 */
    const e=XHist.entry(d);
    const L=await XHist.load(), i=L.findIndex(x=>x.id===e.id);
    if(i>=0&&L[i].doc&&JSON.stringify(L[i].doc)===JSON.stringify(e.doc)) return;
    if(i>=0) L.splice(i,1);
    L.unshift(e); L.sort((a,b)=>b.t-a.t); L.length=Math.min(L.length,XHist.MAX);
    try{ await Store.set(XHist.KEY,L); }catch(e2){}
    XHist.ghAuto();
  },
  ghAuto:debounce(function(){ if(Backup.ready()) Backup.pushX(); },45000),
  /* 합친 목록 (이 기기 + 깃헙) — 깃헙은 열 때마다 새로 읽되, 읽는 동안에는 이 기기 것부터 */
  merged:function(){
    const map={};
    (this.list||[]).forEach(e=>{ map[e.id]=Object.assign({src:'local'},e); });
    (this.gh||[]).forEach(e=>{ const m=map[e.id]; if(!m||(e.t||0)>(m.t||0)) map[e.id]=Object.assign({},e,{src:m?'both':'gh',doc:m&&m.t>=e.t?m.doc:null}); else m.src='both'; });
    return Object.values(map).sort((a,b)=>(b.t||0)-(a.t||0));
  },
  /* 고른 발췌를 다시 불러오기 — 그 발췌의 마지막 판으로 (지금 글은 이미 모음에 있다) */
  open:async function(it){
    let doc=it.doc;
    if(!doc&&Backup.ready()){ busy(true,'깃헙에서 불러오는 중…'); try{ const f=await Backup.getX(it.id); doc=f&&f.doc; }catch(e){ toast('불러오지 못했습니다 — '+e.message,'warn'); } finally{ busy(false); } }
    if(!doc){ toast('이 발췌를 찾지 못했습니다','warn'); return; }
    await this.touchNow();
    S.doc=migrateDoc(merge(newDoc(),doc));
    if(!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
    S.page=0; S.ui.sel=null; S.ui.panel=null; Hist.reset(); saveDoc(); refreshAll();
    const ti=$('#docTitle'); if(ti) ti.value=S.doc.title||'';
    toast('불러왔습니다 — '+(S.doc.title||it.prev||'').slice(0,24));
  },
  touchNow:async function(){ this.touch.cancel(); await this.saveNow(); },
  /* 📁 펼침: 붙여넣은 글 칸 위 목록 */
  ago:function(t){ const s=(Date.now()-t)/1000; if(s<60) return '방금'; if(s<3600) return Math.floor(s/60)+'분 전'; if(s<86400) return Math.floor(s/3600)+'시간 전'; if(s<86400*7) return Math.floor(s/86400)+'일 전'; const d=new Date(t); return (d.getMonth()+1)+'/'+d.getDate(); },
  toggle:async function(anchor){
    const old=$('#xhPop'); if(old){ old.remove(); return; }
    const pop=el('div','xh-pop'); pop.id='xhPop';
    const list=el('div','xh-list'); pop.appendChild(list);
    const foot=el('div','xh-foot'); pop.appendChild(foot);
    anchor.parentNode.insertBefore(pop,anchor.nextSibling);
    const self=this, STEP=40;
    /* 줄은 40개씩만 그리고, 아래로 내리면 더 — 깃헙에 발췌가 수백 개여도 열 때 버벅이지 않게 */
    let L=[], shown=0, sig='';
    const row=function(it){
      const cur=S.doc&&it.id===S.doc.id;
      const b=el('button','xh-it'+(cur?' on':''));
      b.appendChild(el('span','xh-p',esc(it.prev||it.title||'(빈 글)')));
      const meta=(it.title&&it.title!==it.prev?it.title.slice(0,14)+' · ':'')+self.ago(it.t)+(it.src==='gh'?' · ☁':'');
      b.appendChild(el('span','xh-m',esc(cur?'지금 글':meta)));
      b.title=(it.title?it.title+'\n':'')+(it.prev||'');
      if(!cur) on(b,'click',()=>{ pop.remove(); self.open(it); });
      return b;
    };
    const more=function(){
      if(shown>=L.length) return;
      const f=document.createDocumentFragment();
      L.slice(shown,shown+STEP).forEach(it=>f.appendChild(row(it)));
      shown=Math.min(L.length,shown+STEP); list.appendChild(f);
    };
    const paint=function(){
      const next=self.merged(), ns=next.map(x=>x.id+':'+x.t+':'+x.src).join('|')+'#'+(S.doc&&S.doc.id);
      if(ns===sig) return;   /* 그대로면 다시 그리지 않는다 (스크롤 자리도 그대로) */
      sig=ns; L=next; const keep=list.scrollTop, want=Math.max(STEP,shown);
      list.innerHTML=''; shown=0;
      if(!L.length){ list.appendChild(el('div','hint xh-empty','아직 모아 둔 발췌가 없습니다 — 글을 넣으면 최근 '+self.MAX+'개가 이 기기에'+(Backup.ready()?', 모두 깃헙에':'')+' 남습니다')); return; }
      while(shown<Math.min(want,L.length)) more();
      list.scrollTop=keep;
    };
    on(list,'scroll',()=>{ if(list.scrollTop+list.clientHeight>list.scrollHeight-80) more(); },{passive:true});
    const footTxt=()=>Backup.ready()?'이 기기 최근 '+self.MAX+'개 + 깃헙 '+((self.gh||[]).length)+'개':'이 기기에 최근 '+self.MAX+'개 · 깃헙 백업을 연결하면 모두 깃헙에도 남습니다';
    foot.textContent=footTxt();
    await this.load(); paint();
    /* 깃헙 목록: 1분 안에 읽었으면 그것을 쓰고, 아니면 뒤에서 새로 읽는다 (그동안 목록은 그대로 쓸 수 있다) */
    if(Backup.ready()&&!(this.gh&&Date.now()-this.ghAt<60000)){
      foot.textContent='깃헙 목록을 읽는 중…';
      try{ this.gh=await Backup.listX(); this.ghAt=Date.now(); if(pop.isConnected){ paint(); foot.textContent=footTxt(); } }
      catch(e){ if(pop.isConnected) foot.textContent='깃헙 목록을 읽지 못했습니다 — '+e.message; }
    }
    /* 다른 곳을 누르면 닫기 */
    setTimeout(()=>{
      const close=e=>{ if(!pop.isConnected){ document.removeEventListener('pointerdown',close,true); return; } if(pop.contains(e.target)||e.target.closest('#srcFolder')) return; pop.remove(); document.removeEventListener('pointerdown',close,true); };
      document.addEventListener('pointerdown',close,true);
    },0);
  }
};

/* ---------- 깃헙: excerpts/ 폴더 ---------- */
Object.assign(Backup,{
  xdir:function(){ return this.cfg.dir+'/excerpts'; },
  readJson:async function(path){
    const r=await this.api(this.repoPath()+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(this.cfg.branch),{raw:true});
    if(r.status===404) return null;
    if(!r.ok) throw new Error('깃헙 오류 '+r.status);
    const j=await r.json(); let b64=j.content||'';
    if(!b64&&j.git_url){ const bl=await this.api(this.repoPath()+'/git/blobs/'+j.sha); b64=bl.content||''; }
    const bin=atob(String(b64).replace(/\n/g,'')), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(u));
  },
  listX:async function(){ await this.prep(); const j=await this.readJson(this.xdir()+'/index.json'); return (j&&Array.isArray(j.items))?j.items:[]; },
  getX:async function(id){ await this.prep(); return this.readJson(this.xdir()+'/'+id+'.json'); },
  /* 이 기기 모음에서 아직 안 올린(또는 그 뒤 고친) 발췌를 한 커밋으로 */
  pushX:async function(){
    if(!this.ready()) return;
    if(this.busy){ XHist.ghAuto(); return; }
    const c=this.cfg; c.xsent=c.xsent||{};
    const L=await XHist.load(), dirty=L.filter(e=>e.doc&&c.xsent[e.id]!==e.t);
    if(!dirty.length) return;
    this.busy=true;
    try{
      await this.prep();
      const rp=this.repoPath(), head=await this.ensureRef(), commit=await this.api(rp+'/git/commits/'+head);
      let idx=[]; try{ const j=await this.readJson(this.xdir()+'/index.json'); if(j&&Array.isArray(j.items)) idx=j.items; }catch(e){}
      const tree=[];
      dirty.forEach(function(e){
        idx=idx.filter(x=>x.id!==e.id); idx.push({id:e.id,t:e.t,title:e.title,prev:e.prev,theme:e.theme});
        tree.push({path:Backup.xdir()+'/'+e.id+'.json',mode:'100644',type:'blob',content:JSON.stringify({mongmongup:'excerpt',v:1,id:e.id,t:e.t,title:e.title,prev:e.prev,theme:e.theme,doc:e.doc})});
      });
      idx.sort((a,b)=>(b.t||0)-(a.t||0));
      tree.push({path:this.xdir()+'/index.json',mode:'100644',type:'blob',content:JSON.stringify({mongmongup:'excerpts',v:1,t:Date.now(),items:idx},null,1)});
      const nt=await this.api(rp+'/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree}});
      const nc=await this.api(rp+'/git/commits',{method:'POST',body:{message:'먼백업 발췌 '+new Date().toLocaleString('ko-KR'),tree:nt.sha,parents:[head]}});
      for(let i=0;i<3;i++){
        try{ await this.api(rp+'/git/refs/heads/'+encodeURIComponent(c.branch),{method:'PATCH',body:{sha:nc.sha}}); break; }
        catch(e){ if(i===2) throw e; await sleep(700*(i+1)); }
      }
      dirty.forEach(e=>{ c.xsent[e.id]=e.t; }); this.saveCfg();
      XHist.gh=idx; XHist.ghAt=Date.now();
    }catch(e){ console.warn('발췌 올리기',e); }
    finally{ this.busy=false; }
  }
});

/* 페이지를 떠나거나 앱으로 돌아갈 때: 마지막 판을 남기고, 깃헙 연결돼 있으면 바로 올린다
   (보관함 · 테마 같은 것은 25초, 📁 모음은 45초를 기다리지 않고). 앱은 먼백업 창을 벗어날 때 MM.flush 로 같은 일을 시킨다.
   겹쳐 불리면(숨김 + 앱의 부름) 앞의 것을 같이 기다린다 */
let leaving=null;
function leaveSync(){
  if(leaving) return leaving;
  leaving=XHist.touchNow().then(async()=>{
    if(!Backup.ready()) return;
    await Backup.flush();
    XHist.ghAuto.cancel(); await Backup.pushX();
  }).catch(()=>{}).then(()=>{ leaving=null; });
  return leaving;
}
if(typeof document!=='undefined'&&!ENV.offscreen) document.addEventListener('visibilitychange',function(){
  if(document.visibilityState!=='hidden') return;
  leaveSync();
});
