/* ============================================================
   BACKUP — 깃헙 자동 백업 · 파일 백업 · 불러오기
   깃헙: git data API 로 한 번 백업 = 커밋 하나. 사진 · 글꼴은 바뀐 것만 올린다.
   ============================================================ */
const Backup={
  cfg:{owner:'',repo:'',branch:'main',dir:'mongmongup-backup',token:'',auto:false,last:0,sent:{}},
  state:'',
  loadCfg:async function(){ const v=await Store.get('local:github'); if(v) this.cfg=Object.assign(this.cfg,v); },
  saveCfg:function(){ Store.set('local:github',this.cfg); },
  ready:function(){ const c=this.cfg; return !!(c.owner&&c.repo&&c.token); },
  /* ‘아이디/저장소’ 한 줄 (주소 · /tree/브랜치 · /폴더 도 됨) */
  parseLoc:function(s){
    s=String(s||'').trim().replace(/^https?:\/\/(www\.)?github\.com\//i,'').replace(/\.git$/i,'').replace(/^\/+|\/+$/g,'');
    const p=s.split('/').filter(Boolean); if(p.length<2) return null;
    const o={owner:p[0],repo:p[1],branch:'',dir:''};
    let rest=p.slice(2);
    if(rest[0]==='tree'&&rest[1]){ o.branch=rest[1]; rest=rest.slice(2); }
    o.dir=rest.join('/');
    return o;
  },
  locText:function(){ const c=this.cfg; if(!c.owner||!c.repo) return ''; return c.owner+'/'+c.repo+(c.branchSet&&c.branch?'/tree/'+c.branch:'')+(c.dir&&c.dir!=='mongmongup-backup'?'/'+c.dir:''); },
  /* 브랜치를 모르면 저장소의 기본 브랜치로 */
  prep:async function(){ if(!this.cfg.branch){ await this.check(); this.saveCfg(); } },
  api:async function(path,opt){
    opt=opt||{};
    const r=await fetch('https://api.github.com'+path,{method:opt.method||'GET',cache:'no-store',
      headers:{'Authorization':'Bearer '+this.cfg.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},
      body:opt.body?JSON.stringify(opt.body):undefined});
    if(opt.raw) return r;
    if(!r.ok){
      const t=await r.text().catch(()=>'');
      const e=new Error({401:'토큰이 맞지 않습니다',403:'이 토큰으로는 쓸 수 없습니다 (권한 확인)',404:'저장소를 찾지 못했습니다',409:'저장소가 비어 있습니다',422:'요청이 거절되었습니다'}[r.status]||('깃헙 오류 '+r.status));
      e.status=r.status; e.body=t; throw e;
    }
    return r.status===204?null:r.json();
  },
  repoPath:function(){ return '/repos/'+encodeURIComponent(this.cfg.owner)+'/'+encodeURIComponent(this.cfg.repo); },
  check:async function(){
    const r=await this.api(this.repoPath());
    if(!r.permissions||!r.permissions.push) throw new Error('이 토큰으로는 저장소에 쓸 수 없습니다');
    if(!this.cfg.branch) this.cfg.branch=r.default_branch||'main';
    return r;
  },
  /* 비어 있는 저장소면 첫 파일을 contents API 로 만든다 */
  ensureRef:async function(){
    const rp=this.repoPath(), br=encodeURIComponent(this.cfg.branch);
    let ref=await this.api(rp+'/git/ref/heads/'+br,{raw:true});
    if(ref.status===200) return (await ref.json()).object.sha;
    if(ref.status===404||ref.status===409){
      const repo=await this.api(rp);
      if(repo.size>0&&ref.status===404){
        const def=await this.api(rp+'/git/ref/heads/'+encodeURIComponent(repo.default_branch));
        await this.api(rp+'/git/refs',{method:'POST',body:{ref:'refs/heads/'+this.cfg.branch,sha:def.object.sha}});
        return def.object.sha;
      }
      await this.api(rp+'/contents/'+this.cfg.dir+'/README.md',{method:'PUT',body:{message:'먼백업 백업 폴더 만들기',branch:this.cfg.branch,
        content:btoa(unescape(encodeURIComponent('# 먼백업 백업\n\n먼백업 발췌 이미지 메이커가 테마 · 캐릭터 · 사진 · 설정을 백업하는 폴더입니다.\n')))}});
      const r2=await this.api(rp+'/git/ref/heads/'+br);
      return r2.object.sha;
    }
    throw new Error('브랜치를 읽지 못했습니다 ('+ref.status+')');
  },
  collect:async function(){
    const all=await Store.all(), lib={}, files={};
    Object.keys(all).forEach(function(k){
      if(/^local:|^clip:/.test(k)) return;
      if(/^(asset|font):/.test(k)) files[k]=all[k]; else lib[k]=all[k];
    });
    return {lib:lib,files:files};
  },
  push:async function(manual){
    if(!this.ready()){ if(manual) toast('깃헙 저장소와 토큰을 먼저 넣어 주세요','warn'); return; }
    if(this.busy) return; this.busy=true; this.status('백업 중…');
    try{
      await this.prep();
      const rp=this.repoPath(), c=this.cfg;
      const head=await this.ensureRef();
      const commit=await this.api(rp+'/git/commits/'+head);
      const data=await this.collect();
      const tree=[];
      const blob=async(content)=>(await this.api(rp+'/git/blobs',{method:'POST',body:{content:content,encoding:'utf-8'}})).sha;
      const sent=Object.assign({},c.sent), keys=Object.keys(data.files);
      const jobs=keys.filter(k=>sent[k]!==(data.files[k].t||1));
      const libSig=hash(JSON.stringify(data.lib))+'|'+c.owner+'/'+c.repo+'/'+c.branch+'/'+c.dir;
      if(!manual&&!jobs.length&&c.libSig===libSig){ this.status('최신 상태 · '+new Date().toLocaleTimeString('ko-KR')); return; }
      tree.push({path:c.dir+'/library.json',mode:'100644',type:'blob',sha:await blob(JSON.stringify({mongmongup:'library',v:1,t:Date.now(),items:data.lib}))});
      /* 확장앱이 배운 사이트 규칙은 사람이 읽고 고칠 수 있게 따로 (불러올 때는 library.json 쪽을 쓴다) */
      if(data.lib.siterules&&data.lib.siterules.rules&&Object.keys(data.lib.siterules.rules).length) tree.push({path:c.dir+'/site-rules.json',mode:'100644',type:'blob',sha:await blob(JSON.stringify(SiteRules.file(),null,2))});
      for(let i=0;i<jobs.length;i+=4){
        await Promise.all(jobs.slice(i,i+4).map(async k=>{
          const v=data.files[k], path=c.dir+'/'+k.replace(':','/')+'.json';
          if(v.del){ if(sent[k]) tree.push({path:path,mode:'100644',type:'blob',sha:null}); }
          else tree.push({path:path,mode:'100644',type:'blob',sha:await blob(JSON.stringify(v))});
          sent[k]=v.t||1;
        }));
      }
      let nt;
      try{ nt=await this.api(rp+'/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree}}); }
      catch(e){ /* 지울 파일이 이미 없으면 422 — 지우기 빼고 다시 */ nt=await this.api(rp+'/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree.filter(t=>t.sha!==null)}}); }
      const nc=await this.api(rp+'/git/commits',{method:'POST',body:{message:'먼백업 백업 '+new Date().toLocaleString('ko-KR'),tree:nt.sha,parents:[head]}});
      for(let i=0;i<3;i++){
        try{ await this.api(rp+'/git/refs/heads/'+encodeURIComponent(c.branch),{method:'PATCH',body:{sha:nc.sha}}); break; }
        catch(e){ if(i===2) throw e; await sleep(700*(i+1)); }
      }
      c.sent=sent; c.last=Date.now(); c.libSig=libSig; this.saveCfg();
      this.status('백업했습니다 · '+new Date().toLocaleTimeString('ko-KR'));
      if(manual) toast('깃헙에 백업했습니다');
    }catch(e){
      console.warn(e); this.status('백업 실패: '+e.message);
      if(manual) toast('백업하지 못했습니다 — '+e.message,'warn');
    }finally{ this.busy=false; }
  },
  pull:async function(o){
    o=o||{};
    if(!this.ready()){ if(!o.quiet) toast('깃헙 저장소와 토큰을 먼저 넣어 주세요','warn'); return 0; }
    if(!o.quiet) busy(true,'백업을 불러오는 중…');
    try{
      await this.prep();
      const rp=this.repoPath(), c=this.cfg;
      const ref=await this.api(rp+'/git/ref/heads/'+encodeURIComponent(c.branch));
      const tr=await this.api(rp+'/git/trees/'+ref.object.sha+'?recursive=1');
      const mine=(tr.tree||[]).filter(t=>t.type==='blob'&&t.path.indexOf(c.dir+'/')===0);
      const libF=mine.find(t=>t.path===c.dir+'/library.json');
      if(!libF){ if(o.quiet) return 0; throw new Error('이 저장소에 먼백업 백업이 없습니다'); }
      const dec=async sha=>{ const b=await this.api(rp+'/git/blobs/'+sha); const bin=atob(b.content.replace(/\n/g,'')); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return JSON.parse(new TextDecoder().decode(u)); };
      const lib=await dec(libF.sha);
      const items=Object.assign({},lib.items||{});
      const have=await Store.all();
      const need=mine.filter(t=>/\/(asset|font)\/[^/]+\.json$/.test(t.path)).filter(t=>{ const k=t.path.slice(c.dir.length+1).replace(/\.json$/,'').replace('/',':'); return !have[k]; });
      for(let i=0;i<need.length;i+=4){
        await Promise.all(need.slice(i,i+4).map(async t=>{ const k=t.path.slice(c.dir.length+1).replace(/\.json$/,'').replace('/',':'); items[k]=await dec(t.sha); }));
      }
      const take=await Store.mergeIn(items);
      const n=Object.keys(take).length;
      if(n) reloadLibrary(take);
      if(!o.quiet) toast('백업을 불러왔습니다 ('+n+'개 바뀜)');
      return n;
    }catch(e){ console.warn(e); if(o.quiet) throw e; toast('불러오지 못했습니다 — '+e.message,'warn'); return 0; }
    finally{ if(!o.quiet) busy(false); }
  },
  /* 사이트에 들어올 때마다: 브라우저 저장소를 지워지지 않게 부탁하고, 깃헙 연결을 다시 확인한 뒤
     다른 기기에서 바뀐 것을 합치고(새것이 이김) 여기서 바뀐 것을 올린다 — 캐시가 지워져도 깃헙에 남게 */
  visit:async function(){
    try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }catch(e){}
    if(!this.ready()) return;
    const c=this.cfg;
    try{
      this.status('연결 확인 중…');
      await this.check(); this.saveCfg();
      const n=await this.pull({quiet:true});
      await this.push(false);
      if(typeof XHist!=='undefined'){ await XHist.load(); await this.pushX(); }
      c.verified=Date.now(); this.saveCfg();
      this.status('연결 확인됨 · '+c.owner+'/'+c.repo+' · '+new Date(c.verified).toLocaleTimeString('ko-KR')+(n?' · '+n+'개 받아 옴':''));
    }catch(e){
      console.warn(e);
      this.status('연결 안 됨 — '+e.message);
      toast('깃헙 백업 연결을 확인하지 못했습니다 — 설정 → 백업에서 저장소 · 토큰을 확인해 주세요','warn');
    }
  },
  exportFile:async function(){
    busy(true,'백업 파일을 만드는 중…');
    try{
      const d=await this.collect();
      const items=Object.assign({},d.lib,d.files);
      const blob=new Blob([JSON.stringify({mongmongup:'backup',v:1,t:Date.now(),items:items})],{type:'application/json'});
      downloadBlob(blob,'먼백업_백업_'+stamp()+'.json');
      toast('백업 파일을 저장했습니다');
    }finally{ busy(false); }
  },
  importFile:async function(){
    const f=await pickFile('.json,application/json'); if(!f) return;
    let o; try{ o=JSON.parse(await readFile(f,'text')); }catch(e){ toast('백업 파일을 읽지 못했습니다','warn'); return; }
    if(!o||!o.items){ if(o&&(o.theme||o.layout)){ const id=await Themes.importJson(o.theme||o); applyTheme(id); toast('테마 파일로 불러왔습니다'); return; } toast('먼백업 백업 파일이 아닙니다','warn'); return; }
    const how=await Modal.choice('백업 불러오기',Object.keys(o.items).length+'개 항목이 있습니다.',[
      {t:'합치기',d:'둘 중 더 최근에 고친 것을 남깁니다',v:'merge'},{t:'백업으로 덮어쓰기',d:'백업에 있는 것은 모두 백업 것으로',v:'over'}]);
    if(!how) return;
    busy(true,'불러오는 중…');
    try{
      let take;
      if(how==='over'){ const now=Date.now(); const it={}; Object.keys(o.items).forEach(k=>{ if(!/^local:/.test(k)){ it[k]=Object.assign({},o.items[k],{t:now}); } }); await Store.setMany(it); take=it; }
      else take=await Store.mergeIn(o.items);
      reloadLibrary(take);
      toast('불러왔습니다 ('+Object.keys(take).length+'개)');
    }finally{ busy(false); }
  },
  status:function(t){ this.state=t; const n=$('#ghState'); if(n) n.textContent=t; },
  auto:debounce(function(){ if(Backup.cfg.auto&&Backup.ready()) Backup.push(false); },25000),
  /* 떠날 때(탭을 숨기거나, 앱이 먼백업 창을 벗어날 때): 여기서 바뀐 것이 있으면 자동 백업의 25초를 기다리지 않고 바로 올린다 —
     그 사이에 탭 · 앱을 닫아도 깃헙에 남게. 자동 백업을 꺼 두었어도(들어올 때 visit 이 맞추는 것과 같은 규칙).
     바뀐 것이 없으면 깃헙에 묻지도 않는다(올린 것과 같은지는 push 가 남긴 libSig · sent 로 이 기기에서 잰다) */
  flush:async function(){
    if(!this.ready()) return false;
    for(let i=0;i<40&&this.busy;i++) await sleep(250);              /* 올리는 중이면 끝나기를(최대 10초) */
    if(this.busy) return false;
    const c=this.cfg, data=await this.collect(), sent=c.sent||{};
    const libSig=hash(JSON.stringify(data.lib))+'|'+c.owner+'/'+c.repo+'/'+c.branch+'/'+c.dir;
    const dirty=c.libSig!==libSig||Object.keys(data.files).some(k=>sent[k]!==(data.files[k].t||1));
    if(!dirty) return false;
    this.auto.cancel();
    await this.push(false);
    return true;
  },
  pane:function(){
    const g=UI.grp('백업',{fold:true,key:'backup'});
    const c=this.cfg, self=this;
    g.body.appendChild(el('p','grp-d','테마 · 캐릭터 · 사진 목록 · 올린 글꼴 · 설정을 백업합니다. 깃헙이 없어도 <b>파일로 백업 · 불러오기</b>가 됩니다.'));
    const fr=el('div','row wrap');
    fr.appendChild(UI.btn(ico('save')+'백업 파일 저장',()=>self.exportFile()));
    fr.appendChild(UI.btn(ico('file')+'백업 파일 불러오기',()=>self.importFile()));
    g.body.appendChild(fr);
    g.body.appendChild(el('div','cp-lbl','깃헙 자동 백업')).style.marginTop='14px';
    /* 위치와 토큰만: 둘 다 있으면 바로 연결을 확인한다 */
    const tryLink=debounce(async function(){
      if(!self.ready()) return;
      try{ self.status('연결 확인 중…'); await self.check(); self.saveCfg(); self.status('연결됨 · '+c.owner+'/'+c.repo+' ('+c.branch+')'); }
      catch(e){ self.status('연결 안 됨 — '+e.message); }
    },600);
    const loc=UI.text(this.locText(),v=>{
      const o=self.parseLoc(v);
      if(!o){ if(v.trim()) toast('아이디/저장소 모양으로 적어 주세요','warn'); return; }
      c.owner=o.owner; c.repo=o.repo; c.branch=o.branch; c.branchSet=!!o.branch; c.dir=o.dir||'mongmongup-backup';
      self.saveCfg(); loc.value=self.locText(); tryLink();
    },{ph:'아이디/저장소   예) myname/my-backup'});
    g.body.appendChild(UI.fld('저장소 위치',loc,{hint:'깃헙 주소를 그대로 붙여도 됩니다. 저장소 안 폴더를 정하려면 아이디/저장소/폴더 (기본: mongmongup-backup).'}));
    const tk=UI.text(c.token,v=>{ c.token=v.trim(); self.saveCfg(); tryLink(); },{ph:'ghp_… / github_pat_…'}); tk.type='password';
    g.body.appendChild(UI.fld('토큰',tk));
    g.body.appendChild(el('div','hint','토큰은 깃헙 설정 → Developer settings → Fine-grained token 에서, 이 저장소의 <b>Contents: Read and write</b> 권한으로 만드세요. 브랜치는 저장소의 기본 브랜치를 씁니다. 토큰은 이 기기에만 저장되고 백업 · 동기화에 섞이지 않습니다.'));
    g.body.appendChild(UI.fld('바꿀 때마다 자동 백업',UI.toggle(c.auto,v=>{ c.auto=v; self.saveCfg(); if(v) self.auto(); })));
    const br=el('div','row wrap'); br.style.marginTop='6px';
    br.appendChild(UI.btn('연결 확인',async()=>{ try{ busy(true,'확인 중…'); await self.check(); self.saveCfg(); toast('연결됐습니다 — 쓸 수 있습니다'); }catch(e){ toast(e.message,'warn'); } finally{ busy(false); } }));
    br.appendChild(UI.btn('지금 백업',()=>self.push(true),'primary'));
    br.appendChild(UI.btn('깃헙에서 불러오기',()=>self.pull()));
    g.body.appendChild(br);
    g.body.appendChild(el('div','hint','저장소와 토큰을 넣어 두면 사이트에 들어올 때마다 연결을 다시 확인하고, 바뀐 내용을 깃헙과 맞춥니다.'));
    const st=el('div','hint'); st.id='ghState'; st.style.marginTop='6px'; st.textContent=this.state||(c.last?'마지막 백업 · '+new Date(c.last).toLocaleString('ko-KR'):'');
    g.body.appendChild(st);
    return g;
  }
};
function reloadLibrary(items){
  Set_.load(items); Themes.load(items); Chars.load(items); Assets.load(items); Fonts.loadUser(items); Lib.load(items); SiteRules.load(items); Skins.load(items);
  if(S.doc&&!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
  refreshAll();
}

/* ---------- 확장앱 설정 ---------- */
const verNum=v=>String(v||'0').split('-')[0].split('.').map(n=>parseInt(n,10)||0);
function verNewer(a,b){ const x=verNum(a), y=verNum(b); for(let i=0;i<Math.max(x.length,y.length);i++){ if((x[i]||0)!==(y[i]||0)) return (x[i]||0)>(y[i]||0); } return false; }
/* 확장앱 판: 압축해제로 깐 확장은 저절로 바뀌지 않는다 — 사이트에 올라간 판과 견줘 새 판이 있으면 받는 법을 */
function extVerBox(){
  const vb=el('div','ext-ver'); vb.id='extVer';
  (async function(){
    let mine='', latest='';
    if(ENV.ext&&typeof chrome!=='undefined'&&chrome.runtime&&chrome.runtime.getManifest){
      mine=chrome.runtime.getManifest().version;
      try{ const u=await chrome.runtime.sendMessage({type:'update-check',force:true}); latest=(u&&u.latest)||''; }catch(e){}
    }else if(Bridge.on&&Bridge.isExt){ mine=Bridge.v||''; latest=String(VERSION).split('-')[0]; }
    if(!mine){ vb.remove(); return; }
    const newer=!!latest&&verNewer(latest,mine);
    vb.classList.toggle('new',newer);
    vb.innerHTML=newer?'<b>확장앱 새 버전 '+esc(latest)+'</b> 이 있어요 <small>지금 '+esc(mine)+'</small>':'확장앱 '+esc(mine)+(latest?' <small>· 최신</small>':'');
    if(newer){
      const r=el('div','row wrap'); r.style.marginTop='6px';
      const a=el('a','btn primary sm',ico('save')+'새 zip 받기'); a.href=SITE_URL+EXT_ZIP; a.target='_blank'; a.rel='noopener'; a.setAttribute('download','mongmongup-extension.zip');
      r.appendChild(a); vb.appendChild(r);
      vb.appendChild(el('p','hint','받은 zip 을 <b>처음 깐 그 폴더에 덮어 풀고</b>(같은 이름은 바꾸기) → <code>chrome://extensions</code> 에서 먼백업의 <b>↻ 새로고침</b>. 같은 폴더면 설정 · 테마 · 사이트 규칙이 그대로 남아요(다른 폴더로 풀면 새 확장으로 깔려 처음부터예요). 사이트 쪽(발췌기로 · 사이트로)은 늘 최신이라 받을 필요가 없어요.'));
    }
  })();
  return vb;
}
function extPane(){
  const g=UI.grp('확장앱',{fold:true,key:'ext',open:ENV.manage});
  const X=Settings.ext;
  if(ENV.ext||(Bridge.on&&Bridge.isExt)) g.body.appendChild(extVerBox());
  if(!ENV.ext&&!Bridge.on){
    g.body.appendChild(el('p','grp-d','크롬 확장앱을 깔면 AI 채팅 사이트에서 대화를 긁자마자 <b>바로 내보내기 · 편집 · 이 사이트로</b> 단추가 뜹니다.'));
    const dl=el('a','btn primary',ico('save')+'확장앱 받기 (zip)'); dl.href=(/github\.io|localhost|127\.0\.0\.1/.test(location.host)?BASE:SITE_URL)+EXT_ZIP; dl.setAttribute('download','mongmongup-extension.zip');
    const r=el('div','row wrap'); r.style.margin='4px 0 8px'; r.appendChild(dl); g.body.appendChild(r);
    g.body.appendChild(el('div','hint','설치: 받은 zip 을 풀고 → 크롬 <code>chrome://extensions</code> → 오른쪽 위 <b>개발자 모드</b> 켜기 → <b>압축해제된 확장 프로그램을 로드합니다</b> → 푼 <b>mongmongup-extension</b> 폴더를 고릅니다. 폴더는 지우지 말고 두세요. 글꼴은 이 사이트에서 받아 오므로 인터넷이 필요합니다. 설치하면 이 사이트와 테마 · 캐릭터 · 설정이 서로 맞춰집니다.'));
  }else if(!ENV.ext){
    g.body.appendChild(el('div','ov-note','<span>확장앱과 연결됨 — 테마 · 캐릭터 · 설정이 서로 맞춰집니다</span>'));
  }
  g.body.appendChild(UI.fld('확장앱 켜기',UI.toggle(X.enabled,v=>{ X.enabled=v; Set_.save(); extNotify(); })));
  g.body.appendChild(UI.fld('바로 내보내기 테마',UI.select([{v:'',l:'기본 테마 따라가기'}].concat(Themes.all().map(t=>({v:t.id,l:t.name}))),X.quickTheme,v=>{ X.quickTheme=v; Set_.save(); })));
  g.body.appendChild(UI.fld('내보낼 때 ★ 테마 중에 고르기',UI.toggle(X.quickPick!==false,v=>{ X.quickPick=v; Set_.save(); paneSettings(); }),{hint:'긁으면 라벨의 테마 줄에 별표 해 둔 테마가 뜨고, 고른 테마로 바로 내보내기 · 편집 · 사이트로 보냅니다. 우클릭 메뉴에도 같은 목록이 붙습니다.'}));
  if(X.quickPick!==false){
    /* 고를 테마: 별표 (위 테마 줄 · 테마 탭의 별표와 같은 것) */
    const fw=el('div','fav-pick');
    Themes.all().forEach(function(t){
      const onF=Settings.favs.indexOf(t.id)>=0;
      const b=el('button','fpk'+(onF?' on':''),'<b>'+(onF?'★':'☆')+'</b>'+esc(t.name));
      on(b,'click',()=>{ const f=Settings.favs, i=f.indexOf(t.id); if(i>=0) f.splice(i,1); else f.push(t.id); Set_.save(); favBar(); paneSettings(); if(typeof paneTheme==='function'&&S.ui.tab==='theme') paneTheme(); });
      fw.appendChild(b);
    });
    g.body.appendChild(el('div','cp-lbl','고를 테마 (★)'));
    g.body.appendChild(fw);
  }
  g.body.appendChild(UI.fld('바로 내보내기 배율',UI.seg([[1,'1×'],[2,'2×'],[3,'3×']],X.quickScale,v=>{ X.quickScale=+v; Set_.save(); })));
  const lk=X.labelLook==='light'||X.labelLook==='dark'?X.labelLook:'auto';
  g.body.appendChild(UI.fld('라벨 색',UI.seg([['auto','자동'],['dark','어둡게'],['light','흰색']],lk,v=>{ X.labelLook=v; X.lookV=1; Set_.save(); })));
  g.body.appendChild(el('div','hint','자동: 라벨이 뜨는 자리의 페이지 배경이 밝으면 흰 라벨, 어두우면 어두운 라벨'));
  g.body.appendChild(el('div','cp-lbl','긁었을 때 뜨는 단추'));
  [['quick','바로 내보내기'],['text','텍스트 발췌'],['edit','발췌 이미지 편집'],['site','발췌짤 사이트로'],['range','범위 (응답 단위 · 직접 설정)']].forEach(function(b){
    g.body.appendChild(UI.fld(b[1],UI.toggle(X.labels[b[0]]!==false,v=>{ X.labels[b[0]]=v; Set_.save(); })));
  });
  g.body.appendChild(UI.fld('사이트 주소',UI.text(X.siteUrl,v=>{ X.siteUrl=v.trim(); Set_.save(); extNotify(); },{ph:'https://…'}),{stack:true,hint:'‘발췌짤 사이트로’가 여는 주소입니다. 비우면 확장앱 안의 편집기를 엽니다.'}));
  g.body.appendChild(el('div','cp-lbl','확장앱이 켜지는 AI 사이트'));
  const list=el('div','blist');
  X.sites.forEach(function(s,i){
    const it=el('div','bitem'); it.appendChild(el('div','tx',esc(s)));
    const x=el('button','btn ico sm',gico('x','✕')); on(x,'click',()=>{ X.sites.splice(i,1); Set_.save(); extNotify(); paneSettings(); });
    const a=el('div','act'); a.appendChild(x); it.appendChild(a); list.appendChild(it);
  });
  g.body.appendChild(list);
  const add=el('div','row'); add.style.marginTop='6px';
  const inp=el('input','tx'); inp.placeholder='예: https://example.ai 또는 https://*.example.ai/*';
  add.appendChild(inp);
  add.appendChild(UI.btn('더하기',async()=>{
    let v=inp.value.trim(); if(!v) return;
    if(!/^https?:\/\//.test(v)) v='https://'+v;
    try{ const u=new URL(v.replace('*.','wild.')); if(!/\*$/.test(v)) v=u.origin.replace('wild.','*.')+'/*'; }catch(e){ toast('주소가 올바르지 않습니다','warn'); return; }
    if(ENV.ext&&chrome.permissions){
      const ok=await chrome.permissions.request({origins:[v]}).catch(()=>false);
      if(!ok){ toast('권한을 받지 못했습니다','warn'); return; }
    }
    if(X.sites.indexOf(v)<0) X.sites.push(v);
    Set_.save(); extNotify(); paneSettings();
    if(!ENV.ext) toast('더했습니다 — 확장앱 관리 페이지에서 한 번 허용해야 켜집니다');
  },'primary'));
  g.body.appendChild(add);
  return g;
}
function extNotify(){
  Set_.save.flush&&Set_.save.flush();
  if(ENV.ext&&chrome.runtime) setTimeout(()=>chrome.runtime.sendMessage({type:'sites-changed'}).catch(()=>{}),400);
}
