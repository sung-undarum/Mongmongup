/* ============================================================
   RULES — 확장앱이 배운 사이트 규칙 (채팅 사이트마다: 메시지 상자 · 내 것 가르기 · 방제 · 캐릭터 · 유저 이름 자리)
   확장 라벨에서 처음 온 사이트를 ‘알려 주기’ 로 배우고, 여기(설정 · 관리 화면)서 읽고 고치고 내보낸다.
   키 'siterules' = {t, rules:{host: rule}} — 사이트 ↔ 확장 동기화와 깃헙 백업(site-rules.json, 사람이 읽는 꼴)에 같이 간다
   ============================================================ */
const SiteRules={
  v:{rules:{}},
  load:function(items){ if(items&&items.siterules) this.v=Object.assign({rules:{}},items.siterules); },
  list:function(){ const R=this.v.rules||{}; return Object.keys(R).sort().map(h=>({host:h,rule:R[h]})); },
  save:async function(){ this.v.t=Date.now(); await Store.set('siterules',this.v); },
  put:async function(host,rule){ this.v.rules=Object.assign({},this.v.rules||{}); if(rule) this.v.rules[host]=rule; else delete this.v.rules[host]; await this.save(); },
  /* 사람이 읽는 설명 */
  who:function(u){
    if(!u) return '—';
    if(u.attr) return '속성 '+u.attr+'="'+u.is+'" 이면 내 것';
    if(u.has) return '속성 '+u.has+' 이 있으면 내 것';
    if(u.hasNot) return '속성 '+u.hasNot+' 이 없으면 내 것';
    if(u.cls) return 'class "'+u.cls+'" 가 있으면 내 것';
    if(u.notCls) return 'class "'+u.notCls+'" 가 없으면 내 것';
    if(u.sub) return '안쪽 상자에 class "'+u.subCls+'" 가 있으면 내 것';
    if(u.pos!=null) return (u.right?'오른쪽':'왼쪽')+' 말풍선이 내 것';
    return '—';
  },
  spec:function(s,kind){
    if(!s) return '—';
    if(s.story) return '여러 캐릭터 (스토리챗 — 이름 없이)';
    if(s.fixed) return '늘 「'+s.fixed+'」';
    if(s.doc) return '문서 제목에서';
    if(s.in) return (s.in==='user'?'내':'캐릭터')+' 메시지의 이름표 자리';
    if(s.sel) return '화면의 그 자리';
    if(s.ask) return '방마다 (라벨에서 쓴 값을 그 방에 기억)';
    return '—';
  },
  file:function(){ return {mongmongup:'site-rules',v:1,t:Date.now(),설명:'먼백업 확장앱이 채팅 사이트마다 배운 규칙 — 메시지 상자(messages.sel), 내 메시지 가르기(messages.user), 방제(title) · 캐릭터(char) · 유저(user) 이름을 어디서 읽는지',rules:this.v.rules||{}}; },
  import:async function(o){
    const rules=(o&&o.rules)||o; if(!rules||typeof rules!=='object') throw new Error('규칙 파일이 아닙니다');
    let n=0; this.v.rules=Object.assign({},this.v.rules||{});
    Object.keys(rules).forEach(h=>{ const r=rules[h]; if(r&&r.messages&&r.messages.sel){ this.v.rules[h]=r; n++; } });
    if(!n) throw new Error('읽을 규칙이 없습니다');
    await this.save(); return n;
  }
};
function rulesPane(){
  const g=UI.grp('사이트 규칙',{fold:true,key:'rules',open:ENV.manage&&/rules/.test(location.hash)});
  g.id='rulesGrp';
  g.body.appendChild(el('p','grp-d','확장앱 라벨이 처음 온 채팅 사이트에서 <b>알려 주기</b>로 배운 규칙입니다 — 내 메시지 · 캐릭터 메시지를 한 번씩 누르고 찾은 응답이 맞는지 확인한 뒤, 캐릭터 이름 · 방 제목 · 내 이름 자리를 누르면, 다음부터 묻지 않고 그대로 방제 · 이름을 채우고 메시지마다 나눠 담습니다. 범위의 <b>응답 단위</b>(응답 옆 여기부터 · 여기까지)도 이 응답 나뉨을 씁니다. 깃헙 백업이 켜져 있으면 <code>site-rules.json</code> 으로도 올라갑니다.'));
  const L=SiteRules.list();
  if(!L.length) g.body.appendChild(el('div','hint','아직 배운 사이트가 없습니다.'));
  L.forEach(function(x){
    const r=x.rule||{}, sn=r.seen||{};
    const c=el('div','rule-card');
    const h=el('div','rule-h','<b>'+esc(x.host)+'</b><small>'+(r.partial?'응답 나뉨만 · ':'')+(r.made?esc(new Date(r.made).toLocaleDateString('ko-KR')):'')+'</small>');   /* 응답 단위로 고르려고 응답 나뉨만 알려 준 규칙 (이름 자리는 라벨에서 물음) */
    c.appendChild(h);
    const line=(k,v,ex)=>c.appendChild(el('div','rule-l','<span>'+k+'</span><span>'+esc(v)+(ex?' <i>예: '+esc(ex)+'</i>':'')+'</span>'));
    line('메시지',r.messages&&r.messages.sel?SiteRules.who(r.messages.user):'—');
    line('방제',SiteRules.spec(r.title,'title'),sn.title);
    line('캐릭터',SiteRules.spec(r.char,'char'),sn.char);
    line('유저',SiteRules.spec(r.user,'user'),sn.user);
    const row=el('div','row wrap'); row.style.marginTop='6px';
    row.appendChild(UI.btn('규칙 보기 · 고치기',()=>ruleEdit(x.host),'ghost sm'));
    row.appendChild(UI.btn('지우기',async()=>{ if(await Modal.confirm('규칙 지우기',x.host+' 의 규칙을 지웁니다. 다음에 그 사이트에서 다시 알려 줄 수 있어요.','지우기')){ await SiteRules.put(x.host,null); paneSettings(); } },'ghost sm'));
    c.appendChild(row);
    g.body.appendChild(c);
  });
  const ft=el('div','row wrap'); ft.style.marginTop='8px';
  if(L.length) ft.appendChild(UI.btn(ico('save')+'파일로 내보내기',()=>downloadBlob(new Blob([JSON.stringify(SiteRules.file(),null,2)],{type:'application/json'}),'site-rules.json'),'ghost sm'));
  ft.appendChild(UI.btn(ico('file')+'파일 불러오기',async()=>{
    const fs=await pickFile('.json,application/json'); if(!fs||!fs[0]) return;
    try{ const n=await SiteRules.import(JSON.parse(await fs[0].text())); toast(n+'개 사이트 규칙을 불러왔습니다'); paneSettings(); }
    catch(e){ toast('불러오지 못했습니다 — '+e.message,'warn'); }
  },'ghost sm'));
  g.body.appendChild(ft);
  return g;
}
function ruleEdit(host){
  const r=(SiteRules.v.rules||{})[host]; if(!r) return;
  const body=el('div');
  body.appendChild(el('p','hint','messages.sel = 메시지 상자, messages.user = 내 메시지 가르기, title · char · user = 이름을 읽는 자리 (sel: 화면 자리 · in: 메시지 이름표 · doc: 문서 제목 · fixed: 늘 같은 이름 · ask: 방마다 직접 · story: 여러 캐릭터).'));
  const ta=el('textarea','tx rule-json'); ta.value=JSON.stringify(r,null,2); ta.spellcheck=false;
  body.appendChild(ta);
  Modal.open({title:host,body:body,buttons:[{t:'취소'},{t:'저장',pri:true,fn:()=>{
    let v; try{ v=JSON.parse(ta.value); }catch(e){ toast('JSON 이 아닙니다 — '+e.message,'warn'); return false; }
    if(!v||!v.messages||!v.messages.sel){ toast('messages.sel 이 있어야 합니다','warn'); return false; }
    SiteRules.put(host,v).then(()=>{ toast('저장했습니다'); paneSettings(); });
  }}]});
}
