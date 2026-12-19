/* ============================================================
   뷰어 앱 새 판 알림 — 앱 안에서 발췌를 넘겨받았을 때만
   · 앱 안: window.AILogNative(앱 다리)가 있을 때. 확장 · 일반 브라우저에서는 보지 않는다.
   · 어느 앱인지: 넘어온 글의 주소(서비스 도메인)로 가린다. 공지(app_notice.json)도 그 도메인마다
     { code: 최신 판(0 이면 끔), name, url: 받기 링크, own: 앱이 스스로 알리는 첫 판, notes:[{v, t}] }.
   · 앱 판: AILogNative.call('app_version') → "1\t<base64 판 이름>". 대답이 없으면(아주 옛 판) 0 으로 본다.
   · 이미 최신(판 ≥ code)이거나 앱이 스스로 알리는 판(판 ≥ own)이면 띄우지 않는다.
   · 「건너뛰기」 는 그 판을 다시 안 띄우고, 「나중에」 는 하루 쉰다. 페이지마다 한 번만 본다.
   · 「받기」 는 앱 웹뷰 안에서 내려받기가 막혀 있어 intent: 로 휴대폰 브라우저에 넘긴다(Drive 주소만).
   · 글을 넘기지 않고 탭만 연 때(사용자: 탭만 열어도 뜨게): 앱마다 웹뷰 저장소가 따로라, 이 저장소에서 전에 넘겨받은
     글의 서비스(기억) → 지금 글의 방 링크 → 공지의 판 범위(vr:[낮은, 높은] — 하나에만 들 때) 순으로 서비스를 정한다.
     못 정하면 띄우지 않는다(나중에 글을 넘겨받으면 그때 본다).
   ============================================================ */
const AppNote={
  done:false,
  go:function(u){ location.href=u; },
  svc:function(u){ try{ return new URL(u).hostname.toLowerCase().split('.').slice(-2).join('.'); }catch(e){ return ''; } },
  ver:function(){
    try{
      const r=String(window.AILogNative.call('app_version')||'');
      if(r.slice(0,2)!=='1\t') return 0;
      const s=decodeURIComponent(escape(atob(r.slice(2)))), n=parseInt(s,10);
      return isFinite(n)?n:0;
    }catch(e){ return 0; }
  },
  safe:function(u){
    try{ const p=new URL(u); return p.protocol==='https:'&&/^(drive\.google\.com|drive\.usercontent\.google\.com|docs\.google\.com)$/.test(p.hostname)?p.href:''; }
    catch(e){ return ''; }
  },
  pick:function(n,v){
    const code=+n.code||0;
    if(!code||v>=code) return null;                 /* 꺼 둠 · 이미 최신 */
    if(+n.own&&v>=+n.own) return null;              /* 앱이 스스로 알린다 */
    const lines=(Array.isArray(n.notes)?n.notes:[]).filter(x=>x&&x.t&&+x.v>v&&+x.v<=code).slice(0,12).map(x=>String(x.t));
    return {code:code,name:String(n.name||code),url:this.safe(n.url||''),lines:lines};
  },
  inApp:function(){ const B=window.AILogNative; return !ENV.ext&&!ENV.offscreen&&!!B&&typeof B.call==='function'; },
  load:async function(){
    try{ const r=await fetch('app_notice.json?t='+Date.now(),{cache:'no-store'}); if(r.ok) return await r.json(); }catch(e){}
    return null;
  },
  /* 글을 넘겨받았을 때 */
  check:async function(clip){
    if(!this.inApp()) return;
    const svc=this.svc((clip&&(clip.url||(clip.room&&clip.room.url)))||''); if(!svc) return;
    try{ localStorage.setItem('mm.appnote.svc',svc); }catch(e){}
    if(this.done) return;
    this.done=true;
    const j=await this.load();
    if(j&&j[svc]) this.show(svc,j[svc],this.ver());
  },
  /* 탭만 열었을 때 */
  idle:async function(){
    if(this.done||!this.inApp()) return;
    const v=this.ver();
    let svc='';
    try{ svc=localStorage.getItem('mm.appnote.svc')||''; }catch(e){}
    if(!svc) try{ svc=this.svc((S.doc&&S.doc.room&&S.doc.room.url)||''); }catch(e){}
    const j=await this.load(); if(!j||this.done) return;
    if(!svc&&v>0){
      const hit=Object.keys(j).filter(k=>j[k]&&Array.isArray(j[k].vr)&&v>=+j[k].vr[0]&&v<=+j[k].vr[1]);
      if(hit.length===1) svc=hit[0];
    }
    if(!svc||!j[svc]) return;
    this.done=true;
    this.show(svc,j[svc],v);
  },
  show:function(svc,entry,v){
    const n=this.pick(entry,v); if(!n) return;
    const key='mm.appnote.'+svc; let st={};
    try{ st=JSON.parse(localStorage.getItem(key)||'{}')||{}; }catch(e){}
    if(+st.skip>=n.code) return;
    if(+st.later===n.code&&Date.now()-(+st.t||0)<864e5) return;
    const save=o=>{ try{ localStorage.setItem(key,JSON.stringify(Object.assign(st,o))); }catch(e){} };
    const body=el('div','appnote');
    if(n.lines.length){ const ul=el('ul'); n.lines.forEach(t=>ul.appendChild(el('li',null,esc(t)))); body.appendChild(ul); }
    body.appendChild(el('p','hint','Google Drive에서 받을 수 있어요.'));
    const go=n.url;
    Modal.open({title:'새 버전 v'+n.name+' 이 나왔어요',cls:'small appnote-m',body:body,buttons:[
      {t:'건너뛰기',fn:()=>save({skip:n.code})},
      {t:'나중에',fn:()=>save({later:n.code,t:Date.now()})},
      {t:'받기',pri:true,fn:()=>{ if(go) AppNote.go('intent://'+go.replace(/^https:\/\//,'')+'#Intent;scheme=https;action=android.intent.action.VIEW;end'); }}
    ]});
  }
};
