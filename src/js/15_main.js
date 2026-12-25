/* ============================================================
   MAIN — 부팅 · 상단 바 · 저장 · 붙여넣기 · 확장앱 모드 · 헤드리스 API
   ============================================================ */
const DOC_KEY=ENV.popup?'local:popupdoc':'local:doc';
const SAMPLE=['# 첫눈',
'*창밖으로 첫눈이 내리고 있었다. 서윤은 식어 가는 찻잔을 두 손으로 감싼 채 한참 말이 없었다.*',
'서윤: "올해도 결국 같이 보네, 첫눈."',
'도하: "약속했잖아. 매년 보자고."',
'*도하가 웃으며 목도리를 고쳐 매 주었다. 손끝이 잠깐 서윤의 뺨에 닿았다가 떨어졌다.*',
'서윤: ‘…이러니까 자꾸 기대하게 되잖아.’',
'서윤: "**다음 해에도**, 그다음 해에도?"',
'도하: "그럼. ~~싫다고 해도~~ 올 거야."'].join('\n');
function sampleDoc(short){
  const d=newDoc(short?SAMPLE.split('\n').slice(1,5).join('\n'):SAMPLE);
  d.parse=Object.assign({},SETTINGS0.parse,{mode:'auto'});
  return d;
}
function loadSample(){ loadText(SAMPLE,'첫눈'); }
function loadText(t,title){
  const fresh=!S.doc.raw.trim();
  if(!fresh&&typeof srcSnap==='function') srcSnap();   /* 붙여넣은 글의 ↶ 되돌리기로 살릴 수 있게 */
  /* 글을 통째로 바꾸면 새 발췌(새 id) — 앞 발췌는 📁 모음에 그대로 남는다 */
  if(!fresh&&typeof XHist!=='undefined') XHist.touchNow();
  change(d=>{ if(!fresh) d.id='d'+uid(6); d.raw=t;
    /* 다른 글로 통째로 바꿨으면 앞 글 제목도 두지 않는다 (제목이 앞 글 것으로 남던 것) */
    if(!fresh){ d.title=title||''; delete d.ttl; delete d.clipT; } else if(title&&!d.title) d.title=title; d.marks=[]; d.breaks=[]; d.bov={}; d.boxBreaks=[]; });
  S.page=0;
  if(fresh) onFreshText();
  refreshPanes(['content']); const ti=$('#docTitle'); if(ti) ti.value=S.doc.title||'';
}
async function pasteFromClipboard(){
  let text='',html='';
  try{
    if(navigator.clipboard&&navigator.clipboard.read){
      const items=await navigator.clipboard.read();
      for(const it of items){
        if(it.types.indexOf('text/plain')>=0) text=await (await it.getType('text/plain')).text();
        if(it.types.indexOf('text/html')>=0) html=await (await it.getType('text/html')).text();
      }
    }else text=await navigator.clipboard.readText();
  }catch(e){
    try{ text=await navigator.clipboard.readText(); }catch(e2){ toast('붙여넣기 권한이 없습니다 — 글 칸에 직접 붙여넣어 주세요','warn'); const ta=$('#srcText'); if(ta){ setTab('content'); ta.focus(); } return; }
  }
  /* 화면에서 복사한 글은 지문(기울임)이 HTML 에만 남는 경우가 있다 */
  if(html&&/<(em|i)\b/i.test(html)&&!/\*[^*\n]+\*/.test(text)) text=htmlToMarked(html);
  if(!text.trim()){ toast('클립보드가 비어 있습니다','warn'); return; }
  loadText(text);
  toast('붙여넣었습니다');
}
/* 새 글이 들어오면 기본 테마로 — 단, 이 글에서 테마를 직접 골랐거나(themeSet) 지금 테마를 손대는 중이면 그대로 둔다
   (글을 지우고 새로 붙여넣거나 ‘새로 시작’ 한 뒤에도, 쓰던 테마가 기본 테마로 바뀌지 않게) */
async function onFreshText(){
  if(S.doc.themeSet||themeTouched(S.doc,S.doc.theme)) return;
  if(Themes.exists(Settings.defaultTheme)&&S.doc.theme!==Settings.defaultTheme){ S.doc.theme=Settings.defaultTheme; saveDoc(); refreshPanes(['theme','style']); favBar(); }
}

/* ---------- 저장 ---------- */
async function doExport(o){
  o=o||{};
  if(!S.doc.raw.trim()){ toast('먼저 글을 넣어 주세요','warn'); return; }
  const th=TH();
  const empty=Themes.slots(th).filter(s=>!themePhoto(S.doc,th.id)&&!th.sampleImg).length+(S.doc.panels||[]).filter(p=>!p.asset).length;
  if(empty){
    const v=await Modal.choice('사진을 아직 안 골랐습니다','지금은 대신 무늬가 깔려 있습니다.',[{t:'사진 고르기',v:'pick'},{t:'무늬 그대로 저장',v:'go'}]);
    if(!v) return;
    if(v==='pick'){ const slot=Themes.slots(th)[0]; if(slot) choosePhoto('slot:'+slot); return; }
  }
  await SaveDir.ready('img');   /* 고른 폴더 권한은 누른 순간에 받아 둔다 */
  busy(true,'이미지를 만드는 중…');
  try{
    const files=await exportDoc(S.doc,th,{scale:Settings.scale,only:o.only,progress:(i,n)=>busy(true,'이미지를 만드는 중… ('+(i+1)+'/'+n+')')});
    const w=await SaveDir.save(files,'img');
    if(w.k==='dl'&&(files.length>1||IS_TOUCH)) showOutputs(files);
    else toast('저장했습니다'+(files.length>1?' ('+files.length+'장)':' · '+files[0].w+'×'+files[0].h)+' · '+w.label);
    if(files.some(f=>f.scale<(Settings.scale||2)-.01)) toast('장이 너무 커서 배율을 '+files[0].scale+'× 로 낮췄습니다','warn');
  }catch(e){
    console.error(e);
    toast('이미지를 만들지 못했습니다 — 브라우저를 최신으로 올려 주세요','warn');
  }finally{ busy(false); }
}
function exportMenu(){
  const m=$('#expMenu');
  if(!m.hidden){ m.hidden=true; return; }
  m.innerHTML='';
  m.appendChild(el('div','mh','배율'));
  [1,2,3].forEach(function(k){ const b=el('button',Settings.scale===k?'on':'',k+'× '+(k===1?'(가볍게)':k===2?'(보통)':'(선명하게)')); on(b,'click',()=>{ Set_.set('scale',k); m.hidden=true; }); m.appendChild(b); });
  m.appendChild(el('hr'));
  const all=el('button',null,S.pages>1?'모든 장 저장 ('+S.pages+'장)':'저장'); on(all,'click',()=>{ m.hidden=true; doExport(); }); m.appendChild(all);
  if(S.pages>1){ const one=el('button',null,'지금 보는 장만 ('+(S.page+1)+'장)'); on(one,'click',()=>{ m.hidden=true; doExport({only:S.page}); }); m.appendChild(one); }
  m.hidden=false;
  setTimeout(()=>{ const off=e=>{ if(!m.contains(e.target)&&e.target.id!=='btnExportOpt'){ m.hidden=true; document.removeEventListener('pointerdown',off,true); } }; document.addEventListener('pointerdown',off,true); },0);
}
/* 사용법 (1.13.17): 맨 위 확장앱 받기 + 무리마다 탭(기본 · 내용 · 미리보기 · 텍스트 발췌 · 확장앱) — 마지막에 본 탭을 기억 */
const HELP_TABS=[
['basic','기본',
 '<h4>시작</h4><ul>'+
 '<li>왼쪽 <b>내용</b>에 AI 채팅에서 긁은 글을 붙여넣으면 <b>기본 테마</b>로 바로 그려집니다. <b>저장</b>으로 이미지가 됩니다(사진이 든 장은 JPG, 아니면 PNG).</li>'+
 '<li>위쪽 <b>발췌 이미지 | 텍스트 발췌</b>로 두 도구를 오갑니다. 글 · 테마 · 캐릭터 · 설정은 이 기기에 남고, 설정 → 백업으로 깃헙에도 둘 수 있습니다.</li></ul>'+
 '<h4>화자 읽기</h4><ul>'+
 '<li><code>이름: 대사</code> · <code>이름 | 대사</code> · <code>**이름 |** 대사</code> · <code>[이름] 대사</code> · <code>"대사"</code> 와 지문 · <code>*지문*</code> 을 읽습니다. 따옴표가 없어도 막대(|)는 한 줄이면 화자로 봅니다.</li>'+
 '<li>등록한 캐릭터(프로필) 이름 뒤에 기호가 오면(<code>니힐 ⸾ 대사</code>) 무슨 기호든 대사로, 글에서 배운 기호는 다음 글에서도 기억합니다.</li>'+
 '<li><b>즐겨찾기 프로필</b>: 설정 → 캐릭터 카드의 ✎ 옆 ★(또는 프로필 창의 즐겨찾기)를 노랗게 켜 두면, 화자를 고를 때 검색 칸 아래 작은 알약으로 먼저 떠서 바로 고릅니다.</li>'+
 '<li>HTML 은 그대로, <code>&lt; 보낸사람 / 시간 / 받는사람 &gt;</code> + <code>[ 문자 ]</code> 는 채팅, <code>&lt; 날짜 / 제목 &gt;</code> 은 메모로 읽습니다.</li></ul>'+
 '<h4>테마 · 꾸미기</h4><ul>'+
 '<li>★ 로 즐겨찾기, <b>기본</b>으로 처음 쓸 테마를 정합니다. 즐겨찾기는 미리보기 위에 늘어섭니다.</li>'+
 '<li><b>꾸미기</b>에서 바꾼 값은 그 테마 안에서만, 테마마다 기억됩니다. <b>테마 편집</b>을 켜면 글상자 위치 · 여백 · 배경 · 오버레이 · 정렬 · 가이드가 열립니다.</li>'+
 '<li>강조 기호 <code>**굵게**</code> <code>*기울임*</code> <code>~~취소선~~</code> <code>__밑줄__</code> <code>~~~물결~~~</code> <code>==형광==</code> <code># 제목</code> — 모양 입히기 · 기호만 지우기 · 그대로 중 고릅니다.</li></ul>'],
['content','내용',
 '<h4>붙여넣은 글</h4><ul>'+
 '<li><b>줄글로 간주</b>(칸 아래 맨 왼쪽): 켜면 대사 · 지문 · 화자를 나누지 않고 붙여넣은 그대로(줄바꿈 포함, 별표만 걷고) 들어갑니다.</li>'+
 '<li><b>읽는 방법 → 예시로 배우기</b>: 대사 한 덩어리를 이름부터 붙여넣고 화자를 적으면 같은 꼴을 자동으로 잡습니다. 글에서 배워 기억한 이름 구분 기호는 그 아래 칩의 ✕ 로 잊습니다.</li></ul>'+
 '<h4>문단 목록</h4><ul>'+
 '<li>문단 앞 <b>대사 / 지문 / 속마음</b>을 누르면 종류가, 이름을 누르면 화자가 바뀝니다. ● 로 빼고, ✂ 로 그 뒤에서 이미지를 나눕니다.</li>'+
 '<li><b>💬 화자 설정</b>: 화자 일괄 바꾸기 · 골라서 화자 지정(Shift 로 사이를 한꺼번에).</li>'+
 '<li><b>≡ 지문 · 대사 설정</b> — 접힌 두 줄: <b>지문 · 대사 바꾸기</b>(종류마다 <b>일괄 바꾸기</b> · 문단을 <b>골라서 바꾸기</b>) · <b>지문 · 대사 합치기</b>(붙은 문단 <b>일괄 합치기</b> ↵ 줄바꿈 / ␣ 띄어쓰기 · <b>골라 합치기</b> — 바로 이어진 같은 종류끼리만, 대사는 같은 화자끼리 · <b>합친 문단 분리</b>). 원본 글은 그대로입니다.</li>'+
 '<li><b>번역 연결</b>: 한국어가 아닌 대사에 아래 문단을 번역으로 잇거나 직접 씁니다. 같은 꼴(괄호 · 줄머리 기호)로 쓴 짝이 더 있으면 <b>모두 연결</b>.</li>'+
 '<li><b>괄호 글 빼기</b>: [ ] · ( ) 같은 괄호 안 글을 모양마다 켜고 끕니다(별표 지문 · 대사 따옴표 · 줄 앞 [이름]은 그대로).</li></ul>'],
['preview','미리보기',
 '<ul>'+
 '<li><b>가장자리 ＋</b>: 그 쪽에 사진 창을 더합니다. 사진을 <b>꾹(PC는 두 번)</b> 누르면 폭과 자르는 위치를 고칩니다.</li>'+
 '<li><b>비율</b> 알약: 장 크기 손잡이와 1:1 · 4:5 · 9:16 같은 비율 단추.</li>'+
 '<li><b>단 나누기</b>(2단 펼침 같은 여러 단 테마): 문단 사이 단추로 그 문단부터 다음 단으로 — 고르게 / 직접.</li>'+
 '<li><b>흑백 판화</b>: 글을 <b>꾹(PC는 두 번)</b> 눌러 글 자리를 옮깁니다. 반대 명도로 옮기면 글자도 반전되고, ‘자동 자리’로 되돌립니다.</li>'+
 '<li><b>이미지 나누기</b>: 문단 사이 ✂ 로 다음 장을 만들고, 다시 누르면 합칩니다. 나뉜 장은 ‹ › 나 밀어서 넘겨 봅니다.</li>'+
 '<li><b>삭제 · 가리기 · 형광펜</b>: 도구를 고르고 글을 끌어 고르면 바로 칠합니다. 칠한 곳을 누르면 지워집니다.</li>'+
 '<li><b>스티커</b>: 손잡이 상자로 옮기고 · 크기 · 각도를 바꿉니다. 화자 칩을 누르면 그 자리에서 프로필 사진을 바꿉니다.</li></ul>'],
['text','텍스트 발췌',
 '<ul>'+
 '<li><b>입력</b>: 채팅방 통째를 서식째 붙여넣거나 MHT · HTML · Markdown · TXT 파일을 엽니다. 범위 자르기 · 파일 이름 · 글자 수.</li>'+
 '<li><b>정리</b>: <b>지우기</b>(꾸밈 · 빈 줄 · 태그 · 표) · <b>삭제 키워드</b>(그 단어가 든 문단 — 화자 이름 · 이름표는 빼고 봄) · <b>보호 키워드</b>(어떤 정리에도 남김) · 중복 · OOC 찾기 · 따옴표 · 들여쓰기 · 프리셋.</li>'+
 '<li><b>이름</b>: 대사마다 화자 이름 · 색. 이름 자리(위에 따로 / 대사 앞에), 이름 앞 기호, 대사 앞에일 때 <b>이름 뒤 기호</b>(<code>이름: 대사</code> · <code>이름 | 대사</code> …).</li>'+
 '<li><b>검토</b>: 중복 답변 · OOC · 삭제 키워드가 든 문단을 남길지 지울지 고릅니다. 결과에서 문단을 누르면 화자를 바꿉니다.</li>'+
 '<li><b>EPUB</b>: 책 정보 · 표지 · 장 나누기 · 모양을 정해 EPUB 으로. TXT · HTML · Markdown 은 결과 위 단추로.</li></ul>'],
['ext','확장앱',
 '<ul>'+
 '<li>AI 채팅 사이트에서 글을 끌어 고르면 그 자리에 <b>동그란 단추</b>가 뜨고, 누르면 라벨이 펼쳐집니다 — <b>이미지 | 텍스트</b> 탭, 테마 ▼ · 프로필, <b>바로 내보내기 · 편집 · 사이트로</b>.</li>'+
 '<li><b>범위</b>: <b>전체</b>(방 처음부터) · <b>응답 단위</b>(응답마다 <b>여기부터</b> · 그 아래 <b>여기까지</b> — 어느 쪽을 먼저 골라도 됨) · <b>직접 설정</b>(시작 · 끝 글을 드래그). 고른 범위는 <b>선택 취소</b> 전까지 라벨에 남습니다.</li>'+
 '<li><b>스크린샷</b>: 라벨 아래 단추 → 막대에서 시작점 · 종료점, 삭제 · 가리기 · 형광펜, ⚙ 설정(배경 사진 · 위아래 · 좌우 여백 · 형광펜 색 · 자동 가림 키워드). 사이트 모습 · 글꼴 그대로 PNG 로 저장합니다.</li>'+
 '<li><b>선택 범위 삭제</b>(wrtn 채팅 · 로판): 고른 응답을 아래(최신)부터 하나씩 지웁니다 — 멈추기 가능.</li>'+
 '<li>라벨 ✕ 왼쪽 <b>⚙ 뷰어 설정</b>: 이 사이트의 채팅 글에만 글꼴 · 글자 크기 · 굵기.</li>'+
 '<li>내 응답은 그 방의 유저 이름(대화 프로필)으로 넘어갑니다. 새 버전이 나오면 라벨에 <b>새 버전</b> 알림이 뜹니다.</li></ul>']
];
function showHelp(){
  const b=el('div','help-b');
  /* 맨 위: 크롬 확장앱 받기 (설정 → 확장앱과 같은 zip) */
  const ex=el('div','help-ext');
  ex.appendChild(el('h4',null,'크롬 확장앱 <small>v'+esc(String(VERSION).split('-')[0])+'</small>'));
  ex.appendChild(el('p',null,'AI 채팅 사이트에서 글을 끌어 고르면 라벨이 떠서 <b>바로 내보내기 · 편집 · 텍스트 발췌 · 스크린샷</b>을 그 자리에서 합니다.'));
  const dl=el('a','btn primary sm',ico('save')+'확장앱 받기 (zip)');
  dl.href=(/github\.io|localhost|127\.0\.0\.1/.test(location.host)?BASE:SITE_URL)+EXT_ZIP; dl.setAttribute('download','mongmongup-extension.zip');
  const up=el('a','btn sm',ico('save')+'업데이트 커맨드 받기');
  up.href=(/github\.io|localhost|127\.0\.0\.1/.test(location.host)?BASE:SITE_URL)+UPD_ZIP; up.setAttribute('download','mongmongup-updater.zip');
  const r=el('div','row wrap'); r.appendChild(dl); r.appendChild(up); ex.appendChild(r);
  ex.appendChild(el('ol',null,'<li>받은 zip 을 풉니다 (폴더는 지우지 말고 두세요).</li><li>크롬 주소창에 <code>chrome://extensions</code> → 오른쪽 위 <b>개발자 모드</b> 켜기.</li><li><b>압축해제된 확장 프로그램을 로드합니다</b> → 푼 <b>mongmongup-extension</b> 폴더를 고릅니다.</li><li>새 버전: <b>업데이트 커맨드</b>를 풀어 맥은 <code>mongmongup-update.command</code>(처음엔 우클릭 → 열기), 윈도는 <code>mongmongup-update.bat</code> 을 더블클릭 — 처음 한 번 확장앱 폴더를 알려 주면 다음부터는 받기 · 바꾸기까지 알아서 하고, 확장앱은 1분 안에 스스로 다시 불러옵니다. 설정 · 테마 · 사이트 규칙은 그대로.</li><li>편집 창은 사이트를 작은 창으로 띄우므로, 사이트만 바뀐 판은 확장앱을 새로 받지 않아도 바로 쓰여요.</li>'));
  b.appendChild(ex);
  /* 무리 탭 */
  const ui=S.ui=S.ui||{};
  let cur=HELP_TABS.some(t=>t[0]===ui.helpTab)?ui.helpTab:(typeof Mode!=='undefined'&&Mode.cur==='tx'?'text':'basic');
  const tabs=el('div','help-tabs'), pane=el('div','help-pane');
  const paint=function(){ const t=HELP_TABS.find(x=>x[0]===cur)||HELP_TABS[0]; pane.innerHTML=t[2]; };
  tabs.appendChild(UI.seg(HELP_TABS.map(t=>[t[0],t[1]]),cur,v=>{ cur=v; ui.helpTab=v; paint(); pane.scrollTop=0; }));
  b.appendChild(tabs); b.appendChild(pane);
  paint();
  Modal.open({title:'먼백업 사용법',body:b,buttons:[{t:'글꼴 저작권',fn:()=>{ showLicenses(); return false; }},{t:'닫기',pri:true}]});
}

/* ---------- 부팅 ---------- */
/* 받은 글이 지금 글과 같은가 (앱이 같은 발췌로 페이지를 다시 띄운 경우) */
function sameClip(doc,c){ return !!(doc&&doc.raw&&c&&String(c.text||'').trim()&&String(doc.raw).trim()===String(c.text).trim()); }
/* 넘겨받은 새 글도 직전 글의 사진 꾸밈을 그대로 — 테마 사진 · 사진 손질(위치 · 배율 · 효과) · 가장자리 사진 창은
   글(문서)마다 저장돼, 앱 · 확장이 새 발췌를 넘기면(편집기로 · 바로 내보내기) 사진이 비고 무늬로 돌아갔다 */
const LOOK_KEYS=['mainPhoto','photoT','photoAdj','panels'];   /* 판화 글 자리(rgnT)는 글 길이에 따라 달라 새 글로 넘기지 않는다 */
/* 1.11.8 — 앱이 넣은 방 배경 사진(로판 뷰어앱 「배경 에셋 함께 내보내기」: id rfbg… · 예전 pcv… , 앱이 들인 사진 cv…)은 그 방 그 발췌의 것이라
   다음 글로 넘기지 않는다(배경을 끄고 다른 방 글을 넘겨도 앞 방 배경이 남던 것). 사람이 넣은 사진 창은 그대로 넘긴다 */
const appBgPart=x=>!!(x&&typeof x.id==='string'&&/^(rfbg|pcv)/.test(x.id)&&String(x.asset||'').indexOf('cv')===0);
function carryLook(d,prev){
  if(!prev||typeof prev!=='object') return d;
  let p=null;
  try{ p=migrateDoc(merge(newDoc(),clone(prev))); }catch(e){ p=null; }
  if(!p) return d;
  LOOK_KEYS.forEach(k=>{ if(p[k]!=null) d[k]=clone(p[k]); });
  if(Array.isArray(d.panels)) d.panels=d.panels.filter(x=>!appBgPart(x));
  return d;
}
/* 넘어온 제목은 적힌 그대로 — 파일 이름에 못 쓰는 글자(? : \" …)는 저장할 때만 뺀다 */
function clipTitle(c){ return String((c&&c.title)||'').replace(/\s+/g,' ').trim().slice(0,200); }
/* 같은 글을 다시 넘겼으면: 편집은 그대로 두고, 여기서 직접 고치지 않은 제목만 새로 온 것으로 */
function sameClipTitle(d,c){ const t=clipTitle(c); if(!d||!t||t===d.title) return false; if(d.title&&d.title!==d.clipT) return false; d.title=d.clipT=t; return true; }
function docFromClip(c,prev,keep){
  const d=carryLook(newDoc(c.text||''),prev);
  d.title=d.clipT=clipTitle(c);
  /* 넘겨준 방(앱 · 확장): 프사 방 연결(avFor)이 이 글에서 쓸 프사를 고른다 */
  if(c.room&&typeof c.room==='object'){ const t=v=>String(v||'').slice(0,300); const rm={url:t(c.room.url),chat:t(c.room.chat),room:t(c.room.room)}; if(rm.url||rm.chat||rm.room) d.room=rm; }
  /* 테마를 정해 보낸 발췌는 그 테마 그대로 — 새 글이라도 기본 테마로 바꾸지 않는다 */
  if(c.theme&&Themes.exists(c.theme)){ d.theme=c.theme; d.themeSet=true; }
  clipPics(d,c,keep);
  return d;
}
/* 확장에서 긁은 글의 본문 사진: 사진 바로 앞 글이 든 문단 뒤에 글 사이 사진으로.
   keep — 편집할 글이면 사진을 저장소에도 (바로 내보내기 · 미리 재기는 이번 한 번만 쓰고 버린다) */
function clipPics(d,c,keep){
  const L=(c&&Array.isArray(c.imgs)?c.imgs:[]).filter(x=>x&&typeof x.data==='string'&&/^data:image\//.test(x.data));
  if(!L.length) return;
  let blocks=[]; try{ blocks=parseFor(d).blocks||[]; }catch(e){ blocks=[]; }
  const norm=s=>String(s||'').replace(/[\s*_~"“”'‘’「」『』]/g,'');
  let acc=''; const ends=[];
  blocks.forEach(b=>{ acc+=norm((b.lead||'')+(b.text||b.title||'')); ends.push(acc.length); });
  d.inl=Array.isArray(d.inl)?d.inl:[];
  let from=0;
  L.forEach(function(x){
    const id='c'+hash(x.data.slice(0,4096)+x.data.length);
    if(!Assets.map[id]) Assets.map[id]={data:x.data,w:+x.w||0,h:+x.h||0,t:Date.now()};
    if(keep) Promise.resolve().then(()=>Store.set('asset:'+id,Assets.map[id])).catch(()=>{});
    let at='@top', pos='before';
    const p=norm(x.prev).slice(-30);
    if(p&&blocks.length){
      let k=acc.indexOf(p,from); if(k<0) k=acc.lastIndexOf(p);
      let e=k>=0?k+p.length:-1;
      if(e<0){ const q=p.slice(-10), j=acc.indexOf(q,from); if(j>=0) e=j+q.length; }
      if(e>=0){ let bi=ends.findIndex(v=>v>=e); if(bi<0) bi=blocks.length-1; at=blocks[bi].key; pos='after'; from=e; }
      else at='@end';
    }
    d.inl.push({id:'i'+uid(5),asset:id,at:at,pos:pos,w:100});
  });
}
/* 확장 스크린샷이 넘긴 사이트 글꼴 — @font-face 중 data: 글꼴(woff2 · woff · ttf · otf)만 골라 다시 쓴다(그 밖의 CSS 는 버림) */
function shotFontCss(css){
  const faces=[]; let out='';
  String(css||'').replace(/@font-face\s*\{([^}]*)\}/gi,function(_,b){
    const fam=/font-family\s*:\s*"([^"<>{};\\]{1,80})"/i.exec(b);
    const src=/src\s*:\s*url\((data:(?:font\/(?:woff2|woff|ttf|otf|sfnt)|application\/(?:font-woff2?|x-font-(?:ttf|otf|woff)|octet-stream|font-sfnt|vnd\.ms-opentype));base64,[A-Za-z0-9+/=]+)\)/i.exec(b);
    if(!fam||!src) return '';
    const w=/font-weight\s*:\s*(\d{1,4}(?:\s+\d{1,4})?)/i.exec(b), st=/font-style\s*:\s*(normal|italic)/i.exec(b), ur=/unicode-range\s*:\s*([Uu+0-9A-Fa-f?,\s-]{1,6000})/.exec(b);
    out+='@font-face{font-family:"'+fam[1]+'";src:url('+src[1]+');font-weight:'+(w?w[1]:'400')+';font-style:'+(st?st[1]:'normal')+';'+(ur?'unicode-range:'+ur[1].trim()+';':'')+'font-display:block}';
    const f={fam:fam[1],w:w?w[1].split(/\s+/)[0]:'400',st:st?st[1]:'normal'};
    if(!faces.some(x=>x.fam===f.fam&&x.w===f.w&&x.st===f.st)) faces.push(f);
    return '';
  });
  return {css:out,faces:faces};
}
/* 바로 내보내기(확장 오프스크린처럼 편집 중인 글이 없을 때도): 저장해 둔 직전 글 */
async function lastDoc(){
  if(S.doc) return S.doc;
  try{ return (await Promise.race([Store.get(DOC_KEY),new Promise(r=>setTimeout(()=>r(null),1500))]))||null; }catch(e){ return null; }   /* 저장소가 대답이 없어도 그리기는 그대로 */
}
async function loadLibrary(){
  const items=await Store.all()||{};
  Set_.load(items); Themes.load(items); Chars.load(items); Assets.load(items); Fonts.loadUser(items); Lib.load(items); SiteRules.load(items); Skins.load(items);
  return items;
}
function injectRenderCss(){
  if($('#mm-render')) return;
  const s=el('style'); s.id='mm-render'; s.textContent=RENDER_CSS; document.head.appendChild(s);
}
/* 폰: 아래 칸(내용 · 테마 · 꾸미기 · 설정)에서 글을 쓰는 동안 키보드가 떠 있으면
   미리보기 · 즐겨찾기 줄을 위에 붙여 두지 않는다 — 윗줄만 남기고 전체가 키보드 위로 올라가고, 스크롤로 미리보기도 본다.
   키보드는 보이는 칸(visualViewport)이 가장 컸을 때보다 줄었는지로 안다 (웹뷰가 창째 줄어드는 앱도 같게) */
function kbWatch(){
  const FIELD='input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=color]),textarea,[contenteditable="true"]';
  const vv=window.visualViewport;
  const inRail=n=>!!(n&&n.matches&&n.matches(FIELD)&&n.closest('.rail'));
  let base=vv?vv.height:innerHeight, t=0;
  const kbUp=()=>!vv||vv.height<base-120;
  const sync=function(){
    const field=inRail(document.activeElement);
    if(vv&&!field) base=vv.height;   /* 글을 안 쓸 때의 높이가 기준 (화면을 돌리면 다시 잰다) */
    const on=innerWidth<=860&&field&&kbUp();
    if(document.body.classList.contains('kb-open')!==on){
      document.body.classList.toggle('kb-open',on);
      if(typeof Preview!=='undefined'&&Preview.page) requestAnimationFrame(()=>Preview.zbPlace());
    }
    if(on){
      const a=document.activeElement, r=a.getBoundingClientRect();
      const H=vv?vv.offsetTop+vv.height:innerHeight, top=($('.topbar')||{offsetHeight:48}).offsetHeight;
      if(r.bottom>H-10||r.top<top+6) a.scrollIntoView({block:'center'});
    }
  };
  const soon=d=>{ clearTimeout(t); t=setTimeout(sync,d); };
  on(document,'focusin',()=>soon(60));
  on(document,'focusout',()=>soon(150));
  if(vv) on(vv,'resize',()=>soon(60));
  imeGuard(FIELD);
}
/* 글자판이 끊긴 입력 칸: 앱이 이 화면을 살려 둔 채 다른 화면과 바꿔 보여 주거나(탭처럼) 다른 창 · 앱에 다녀오면,
   전에 눌러 둔 입력 칸이 ‘눌린 채’ 남아 휴대폰 글자판의 연결만 낡는다 — 한글 조합 글자는 어디에도 안 들어가고
   글쇠로 가는 띄어쓰기 · 지우기만 들어가는 증상(다시 켜면 됨). 화면을 떠날 때 입력 칸에서 손을 떼 두면,
   돌아와 칸을 누를 때 새로 눌린 것이 되어 글자판이 다시 이어진다 (떼는 순간 쓰던 값은 평소처럼 저장된다) */
function imeGuard(FIELD){
  const drop=function(){ const a=document.activeElement; if(a&&a!==document.body&&a.matches&&a.matches(FIELD)){ try{ a.blur(); }catch(e){} } };
  on(document,'visibilitychange',()=>{ if(document.visibilityState==='hidden') drop(); });
  on(window,'pagehide',drop);
  /* 터치 기기: 창 자체가 초점을 잃을 때도 (앱이 다른 화면을 앞으로 · 알림 창 등) — PC 는 창을 오가도 그대로 둔다 */
  on(window,'blur',()=>{ if(IS_TOUCH) drop(); });
}
async function boot(){
  Store.init();
  injectRenderCss();
  if(ENV.offscreen){ await loadLibrary(); await Fonts.init(); return; }
  try{ if(localStorage.getItem('mm.dark')==='1'||(localStorage.getItem('mm.dark')==null&&matchMedia('(prefers-color-scheme: dark)').matches)) setDark(true); }catch(e){}
  try{ UIScale.apply(); }catch(e){}
  if(IS_TOUCH) document.body.classList.add('touch');
  if(ENV.popup) document.body.classList.add('popup');
  await Bridge.init();
  if(Bridge.on) await Bridge.pullAll();
  const items=await loadLibrary();
  await Fonts.init();
  await Backup.loadCfg();
  let doc=items[DOC_KEY], freshClip=false, startClip=null;
  if(ENV.clip){
    const c=startClip=ENV.ext?await Store.get('clip:'+ENV.clip):await Bridge.clip(ENV.clip);
    if(c&&(ENV.tx||c.mode==='text')){ ENV.tx=true; TX.pendingClip=c; }   /* 텍스트 발췌로 온 것 */
    else if(c&&!sameClip(doc,c)){ doc=docFromClip(c,doc,true); freshClip=true; }
    else if(c) sameClipTitle(doc,c);
    /* 주소에서 clip 을 지워, 새로고침해도 같은 글로 다시 덮어쓰지 않게 */
    if(c&&!ENV.ext){ try{ const u=new URL(location.href); u.searchParams.delete('clip'); u.hash=u.hash.replace(/clip=[\w-]+&?/,'').replace(/^#$/,''); history.replaceState(null,'',u.pathname+u.search+u.hash); }catch(e){ history.replaceState(null,'',location.pathname+location.search); } }
  }
  const migrated=settingsMigrate();
  if(migrated) Set_.save();
  S.doc=migrateDoc(doc&&doc.v?merge(newDoc(),doc):newDoc());
  if(migrated&&S.doc.theme==='novel'&&!themeTouched(S.doc,'novel')) S.doc.theme='plain';
  if(!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
  if(favListSync()) Set_.save();
  Hist.reset();
  wire();
  let tab='content'; try{ tab=localStorage.getItem('mm.tab')||'content'; }catch(e){}
  if(ENV.manage) tab='settings';
  setTab(tab);
  refreshAll();
  saveDoc();
  if(freshClip&&S.doc.raw) setTimeout(onFreshText,300);
  /* 뷰어 앱에서 넘겨받았으면: 그 앱이 옛 판일 때 새 판 알림(14f_appnote) */
  if(startClip) setTimeout(()=>{ AppNote.check(startClip); },1200);
  else setTimeout(()=>{ AppNote.idle(); },1500);   /* 탭만 열었을 때도(넘겨받는 글이 곧 오면 그쪽이 먼저 본다) */
  /* 확장 라벨의 프로필 칩에서 왔으면: 그 캐릭터 프로필 창을 바로 연다 */
  try{ const pn=new URLSearchParams(location.search).get('prof')||decodeURIComponent((/[#&]prof=([^&]*)/.exec(location.hash)||[])[1]||''); if(pn) setTimeout(()=>{ if(typeof openProfile==='function') openProfile(pn); },500); }catch(e){}
  /* 다른 쪽(확장 ↔ 사이트)에서 바뀐 것 */
  Store.onChange(function(items){
    const lib={}; Object.keys(items).forEach(k=>{ if(!/^local:|^clip:/.test(k)) lib[k]=items[k]; });
    if(!Object.keys(lib).length) return;
    reloadLibrary(lib);
    if(lib.siterules&&!ENV.offscreen) Backup.auto();   /* 확장앱이 새로 배운 사이트 규칙도 깃헙에 */
  });
  Store.after=()=>Backup.auto();
  setTimeout(()=>Backup.visit(),1200);   /* 확장앱 편집 창도 사이트처럼 들어올 때 깃헙 확인 */
  if(ENV.manage){
    if(/save/.test(location.hash)){ const g=$$('.sv-row')[0]; if(g) g.scrollIntoView({block:'center'}); }
    else if(/rules/.test(location.hash)){ const g=$('#rulesGrp'); if(g){ g.classList.add('open'); g.scrollIntoView(); } }
    else if(/update/.test(location.hash)){ const g=$$('.grp.fold').find(x=>/확장앱/.test(x.textContent)); if(g){ g.classList.add('open'); setTimeout(()=>{ const v=$('#extVer'); (v||g).scrollIntoView({block:'center'}); },400); } }
    else{ const g=$$('.grp.fold').find(x=>/확장앱/.test(x.textContent)); if(g){ g.classList.add('open'); g.scrollIntoView(); } }
  }
}
function wire(){
  $$('#tabs button').forEach(b=>on(b,'click',()=>setTab(b.getAttribute('data-tab'))));
  on($('#btnRailL'),'click',()=>{ document.body.classList.toggle('rail-l-off'); requestAnimationFrame(()=>{ if(Preview.page){ Preview.fit(); Preview.overlays(); } }); });
  on($('#btnUndo'),'click',()=>Hist.undo()); on($('#btnRedo'),'click',()=>Hist.redo());
  /* 폰: 배율 줄 왼쪽 같은 줄의 되돌리기 · 다시 실행 (상단 줄에는 자리가 없다) */
  on($('#btnUndoM'),'click',()=>Hist.undo()); on($('#btnRedoM'),'click',()=>Hist.redo());
  on($('#btnDark'),'click',()=>setDark(!document.documentElement.classList.contains('dark')));
  on($('#btnHelp'),'click',showHelp);
  on($('#btnEditTheme'),'click',()=>toggleEditTheme());
  on($('#btnExport'),'click',()=>doExport());
  on($('#btnExportOpt'),'click',exportMenu);
  const ti=$('#docTitle'); ti.value=S.doc.title||'';
  on(ti,'input',debounce(()=>change(d=>{ d.title=ti.value; }),300));
  on(document,'keydown',function(e){
    const typing=/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');
    const mod=e.ctrlKey||e.metaKey;
    if(isTxMode()){ if(mod&&e.key.toLowerCase()==='s'){ e.preventDefault(); txDownload(Settings.txFmt||'txt'); } return; }
    if(mod&&e.key.toLowerCase()==='s'){ e.preventDefault(); doExport(); return; }
    if(typing) return;
    if(mod&&e.key.toLowerCase()==='z'){ e.preventDefault(); if(e.shiftKey) Hist.redo(); else Hist.undo(); }
    if(mod&&e.key.toLowerCase()==='y'){ e.preventDefault(); Hist.redo(); }
    if(e.key==='Escape'){ if(S.ui.mark) setMarkTool(null); else if(S.ui.split){ S.ui.split=false; scheduleRender(); } else if(S.ui.panel){ S.ui.panel=null; scheduleRender(); } else if(S.ui.pageEdit||S.ui.addPhoto){ S.ui.pageEdit=false; S.ui.addPhoto=false; scheduleRender(); } }
    if(!S.ui.sel&&S.pages>1&&(e.key==='ArrowRight'||e.key==='ArrowLeft')) gotoPage(S.page+(e.key==='ArrowRight'?1:-1));
  });
  /* 글 칸이 아닌 곳에 붙여넣어도 받아 준다 */
  on(document,'paste',function(e){
    const t=e.target; if(t&&(/INPUT|TEXTAREA/.test(t.tagName)||t.isContentEditable)) return;
    if(isTxMode()){   /* 텍스트 발췌: 아무 데나 붙여넣어도 원본에 */
      const h=e.clipboardData.getData('text/html'), x=e.clipboardData.getData('text/plain');
      if(h||x){ e.preventDefault(); txAppend(h?TXL.sanitizePastedHTML(h):esc(x).replace(/\n/g,'<br>')); toast('원본에 붙여넣었습니다'); }
      return;
    }
    let text=e.clipboardData.getData('text/plain'); const html=e.clipboardData.getData('text/html');
    if(html&&/<(em|i)\b/i.test(html)&&!/\*[^*\n]+\*/.test(text)) text=htmlToMarked(html);
    if(text.trim()){ e.preventDefault(); loadText(text); toast('붙여넣었습니다'); }
  });
  wireStage(); kbWatch();
  wireGrips();
  if(!ENV.offscreen) Mode.wire();
  if(ENV.popup||(ENV.ext&&ENV.txq)) wirePopup();
}
/* 패널 ↔ 미리보기 손잡이: 넓은 화면은 패널 폭, 폰은 미리보기 높이. 두 번 누르면 처음대로 */
function wireGrips(){
  const root=document.documentElement;
  try{ const w=+localStorage.getItem('mm.railW'); if(w) root.style.setProperty('--rail',w+'px'); const h=+localStorage.getItem('mm.stageH'); if(h) root.style.setProperty('--stage-h',h+'px');
    const r=+localStorage.getItem('mm.railRW'); if(r) root.style.setProperty('--rail-r',r+'px'); const sh=+localStorage.getItem('mm.sheetH'); if(sh) root.style.setProperty('--sheet-h',sh+'px'); }catch(e){}
  const refit=()=>{ if(Preview.page){ Preview.fit(); Preview.overlays(); } };
  /* 넓은 화면: 오른쪽 패널(스티커 · 테마 편집) 폭 */
  (function(){
    const n=$('#rszR'); if(!n) return; let st=null;
    on(n,'pointerdown',e=>{ e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag'); st={p:e.clientX,b:$('#railR').getBoundingClientRect().width}; st.v=st.b; });
    on(n,'pointermove',e=>{ if(!st) return; st.v=clamp(st.b-(e.clientX-st.p),240,Math.max(260,Math.min(620,innerWidth-480))); root.style.setProperty('--rail-r',Math.round(st.v)+'px'); refit(); });
    const up=()=>{ if(!st) return; n.classList.remove('drag'); try{ localStorage.setItem('mm.railRW',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',()=>{ root.style.removeProperty('--rail-r'); try{ localStorage.removeItem('mm.railRW'); }catch(e){} refit(); });
  })();
  /* 폰: 스티커 · 테마 편집 시트 높이 — 손잡이를 끌어 바꾸고, 누르면 접었다 폄. 미리보기는 남은 높이 전부 */
  (function(){
    const g=$('#railR .sheet-grip'); if(!g) return; let st=null, last=0;
    const MIN=64, setH=v=>{ root.style.setProperty('--sheet-h',Math.round(v)+'px'); document.body.classList.toggle('sheet-min',v<=MIN+2); };
    on(g,'pointerdown',e=>{ if(innerWidth>860) return; e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('drag'); st={p:e.clientY,b:$('#railR').getBoundingClientRect().height,moved:false}; st.v=st.b; });
    on(g,'pointermove',e=>{ if(!st) return; if(Math.abs(e.clientY-st.p)>4) st.moved=true; if(!st.moved) return; st.v=clamp(st.b-(e.clientY-st.p),MIN,innerHeight*.78); setH(st.v); refit(); });
    const up=()=>{ if(!st) return; g.classList.remove('drag');
      if(!st.moved){ const cur=st.b; if(cur>MIN+2){ last=cur; st.v=MIN; } else st.v=last||innerHeight*.36; setH(st.v); }
      try{ localStorage.setItem('mm.sheetH',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(g,'pointerup',up); on(g,'pointercancel',up);
  })();
  [[$('#rszX'),'x'],[$('#rszY'),'y']].forEach(function(g){
    const n=g[0], ax=g[1]; if(!n) return;
    let st=null;
    on(n,'pointerdown',function(e){ e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag');
      st={p:ax==='x'?e.clientX:e.clientY,b:ax==='x'?$('#railL').getBoundingClientRect().width:$('#stage').getBoundingClientRect().height}; st.v=st.b; });
    on(n,'pointermove',function(e){
      if(!st) return;
      if(ax==='x'){ st.v=clamp(st.b+e.clientX-st.p,240,Math.max(260,Math.min(640,innerWidth-420))); root.style.setProperty('--rail',Math.round(st.v)+'px'); }
      else if(document.body.classList.contains('insp-open')){
        st.v=clamp(st.b+e.clientY-st.p,160,innerHeight-$('#stage').getBoundingClientRect().top-64);
        const sh=Math.round(innerHeight-$('#stage').getBoundingClientRect().top-st.v); root.style.setProperty('--sheet-h',sh+'px'); st.sheet=sh;
      }
      else { st.v=clamp(st.b+e.clientY-st.p,200,Math.max(220,innerHeight-120)); root.style.setProperty('--stage-h',Math.round(st.v)+'px'); }
      refit();
    });
    const up=function(){ if(!st) return; n.classList.remove('drag'); try{ if(st.sheet) localStorage.setItem('mm.sheetH',st.sheet); else localStorage.setItem(ax==='x'?'mm.railW':'mm.stageH',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',function(){ root.style.removeProperty(ax==='x'?'--rail':'--stage-h'); try{ localStorage.removeItem(ax==='x'?'mm.railW':'mm.stageH'); }catch(e){} refit(); });
  });
}
/* 확장앱의 편집 창(이미지 · 텍스트): ‘사이트에서’ 를 누르면 지금 글을 사이트(큰 화면 편집기)로 넘기고 이 창은 닫는다 */
function wirePopup(){
  const tr=$('.tb-right'); if(!tr) return;
  if(!(Settings.ext.siteUrl||ENV.ext||ENV.popup)) return;
  /* 확장 안 편집 창이면 바로, 사이트로 뜬 편집 창이면 사이트에 깔린 다리(bridge.js)를 거쳐 확장에 부탁 */
  const send=m=>ENV.ext&&window.chrome&&chrome.runtime&&chrome.runtime.sendMessage?chrome.runtime.sendMessage(m):Bridge.ask({type:'relay',msg:m},8000).then(r=>{ if(!r) throw new Error('확장앱이 응답하지 않아요'); if(r.error) throw new Error(r.error); return r; });
  const b=el('button','btn ghost','‹ 사이트에서'); b.title='큰 화면 편집기(사이트)로 넘기고 이 창은 닫기';
  on(b,'click',async()=>{
    if(!ENV.ext&&!Bridge.on){ toast('확장앱과 이어지지 않았어요','warn'); return; }
    b.disabled=true;
    try{
      if(ENV.txq||isTxMode()){
        /* 텍스트 발췌: 원본 · 방제 · 이름 · 아직 반영 안 한 지우기 · 고치기까지 */
        const st=TX.st||{}, sp=st.sp||{};
        await send({type:'text',clip:{html:(st.src&&st.src.html)||'',text:TXL.htmlToPlainText((st.src&&st.src.html)||''),title:st.file||(st.src&&st.src.name)||'',user:(sp.user&&sp.user.name)||'',char:sp.mode==='one'?((sp.char&&sp.char.name)||''):'',ed:st.ed||{}}});
      }else await send({type:'open-site',clip:{text:S.doc.raw,title:S.doc.title,theme:S.doc.theme}});
      setTimeout(()=>{ if(ENV.ext){ try{ window.close(); }catch(e){} } else send({type:'close-window'}).catch(()=>{ try{ window.close(); }catch(e){} }); },150);
    }catch(e){ b.disabled=false; toast('사이트로 넘기지 못했습니다 — '+e.message,'warn'); }
  });
  const ref=$('#btnEditTheme'); if(ref&&ref.parentNode===tr) tr.insertBefore(b,ref); else tr.insertBefore(b,tr.firstChild);
}

/* 긁은 서식(HTML)에서 응답 경계를 찾아 문단마다 응답 번호를 붙인다 (못 찾으면 null) */
function clipResponses(clip,paras){
  if(!clip||!clip.html) return null;
  let P=null;
  const h=el('div','tx-holder'); document.body.appendChild(h);
  try{ h.innerHTML=TXL.sanitizePastedHTML(clip.html); TXL.openAllFolds(h); P=TXL.parseChat(h); }catch(e){ P=null; }
  h.remove();
  if(!P||!P.blocks||P.blocks.length<2) return null;
  const nz=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/[\s"'“”‘’*「」『』_~]/g,'');
  const R=P.blocks.map(b=>nz(b.text));
  let ri=0; const out=[];
  paras.forEach(function(p){
    const t=nz(p.full).slice(0,16);
    if(t){ let j=ri; while(j<R.length&&R[j].indexOf(t)<0) j++; if(j<R.length) ri=j; }
    out.push(ri);
  });
  return new Set(out).size>1?out:null;
}
/* ---------- 확장 오프스크린이 부르는 것 ---------- */
window.MM={
  ready:null,
  /* 앱 · 확장이 사이트가 할 줄 아는 것을 알 수 있게 — txSpeaker: 텍스트 발췌가 블록의 화자 표식(data-speaker)을 읽는다 */
  appNote:AppNote,   /* 뷰어 앱 새 판 알림(14f_appnote) — 시험이 받기 길을 바꿔 끼운다 */
  caps:{txSpeaker:true,rules:true,assets:true,openClip:true,flush:true,panels:true,swapParts:true},
  /* 앱이 먼백업 창을 벗어날 때: 지금 판을 📁 모음에 남기고, 깃헙 연결돼 있으면 바뀐 것을 바로 올린다(떠날 때의 숨김과 같은 일) */
  flush:async function(){ await this.ready; await leaveSync(); return true; },
  /* 이미 떠 있는 페이지에서 새 글을 편집기로 연다 — 앱이 「발췌기로 이동」 마다 페이지를 처음부터 다시 열던 것(시작에 수 초)을 건너뛴다.
     시작할 때 ?clip= 으로 받은 글과 같은 길(docFromClip) · 이미지 발췌 탭으로 */
  openClip:async function(clip){
    await this.ready;
    if(!clip||!(clip.text||'').trim()) return false;
    setTimeout(()=>{ AppNote.check(clip); },1200);   /* 뷰어 앱 새 판 알림 */
    if(Mode.cur!=='img') Mode.set('img',true);
    /* 지금 편집 중인 것과 같은 글이면 그대로 (쓰던 테마 · 표시 · 스티커를 지키고) */
    if(sameClip(S.doc,clip)){ setTab('content'); if(sameClipTitle(S.doc,clip)){ refreshAll(); saveDoc(); } return true; }
    if(typeof XHist!=='undefined') await XHist.touchNow();   /* 앞 발췌의 마지막 판을 📁 모음에 */
    let d=docFromClip(clip,S.doc,true);
    S.doc=migrateDoc(d&&d.v?merge(newDoc(),d):newDoc());
    if(!Themes.exists(S.doc.theme)) S.doc.theme=Settings.defaultTheme;
    S.page=0; Hist.reset(); setTab('content'); refreshAll(); saveDoc();
    if(S.doc.raw) setTimeout(onFreshText,300);
    return true;
  },
  /* 앱 · 확장이 사진을 들일 때: 저장소 전부를 다시 읽지(reload) 않고 그 사진만 — {'asset:<id>': {data,w,h,…}} */
  addAssets:function(items){ Assets.load(items||{}); PCache.k=''; scheduleRender(); return true; },
  /* 지금 열린 글에 글 사이 사진을 더한다 — 페이지를 다시 열지 않는다(앱의 「발췌기로 이동」 이 두 번 열던 것) */
  addInline:async function(inl){
    await this.ready;
    if(!Array.isArray(inl)||!inl.length) return 0;
    S.doc.inl=(Array.isArray(S.doc.inl)?S.doc.inl:[]).concat(inl); S.doc.t=Date.now();
    saveDoc(); Hist.commit(); refreshAll();
    return inl.length;
  },
  /* 지금 열린 글에 사진 창(가장자리 사진)을 더한다 — 로판 뷰어앱 「배경 에셋 함께 내보내기」 가 그 방 배경 사진을 고른 쪽(위 · 아래 · 왼쪽 · 오른쪽)에.
     문서 사진 창(doc.panels)과 같은 꼴 {id, side, size, fade, fadeSize, asset, ox, oy, zoom, filter} — ‘사진 추가’ 의 가장자리 ＋ 와 같다 */
  addPanels:async function(panels){
    await this.ready;
    if(!Array.isArray(panels)||!panels.length) return 0;
    const ok=panels.filter(p=>p&&p.asset&&/^(top|bottom|left|right)$/.test(p.side));
    if(!ok.length) return 0;
    S.doc.panels=(Array.isArray(S.doc.panels)?S.doc.panels:[]).concat(ok); S.doc.t=Date.now();
    saveDoc(); Hist.commit(); refreshAll();
    return ok.length;
  },
  /* 앱이 넣어 둔 사진 창 · 글 사이 사진을 새것으로 바꾼다(한 번에 그리고 되돌리기 한 칸) — 로판 뷰어앱 「배경 에셋 함께 내보내기」 가
     같은 글을 발췌기로 다시 옮길 때마다 사진이 쌓이던 것(addPanels · addInline 은 더하기만 한다).
     o.drop: 걷을 id 머리들, o.dropAsset: 그 가운데 사진 칸 id 가 이것으로 시작하는 것만(앱이 들인 사진 — 사람이 넣은 사진은 그대로),
     o.panels · o.inl: 새로 넣을 것(addPanels · addInline 과 같은 꼴) */
  swapParts:async function(o){
    await this.ready;
    o=o||{};
    const pre=(Array.isArray(o.drop)?o.drop:[]).filter(s=>typeof s==='string'&&s.length>=3), ap=typeof o.dropAsset==='string'?o.dropAsset:'';
    const gone=x=>!!(x&&typeof x.id==='string'&&pre.some(p=>x.id.indexOf(p)===0)&&String(x.asset||'').indexOf(ap)===0);
    const pans=(Array.isArray(o.panels)?o.panels:[]).filter(p=>p&&p.asset&&/^(top|bottom|left|right)$/.test(p.side));
    const inl=(Array.isArray(o.inl)?o.inl:[]).filter(x=>x&&x.asset);
    const P0=Array.isArray(S.doc.panels)?S.doc.panels:[], I0=Array.isArray(S.doc.inl)?S.doc.inl:[];
    const P1=P0.filter(x=>!gone(x)), I1=I0.filter(x=>!gone(x));
    const dropped=P0.length-P1.length+I0.length-I1.length;
    if(!dropped&&!pans.length&&!inl.length) return {dropped:0,panels:0,inl:0};
    S.doc.panels=P1.concat(pans); S.doc.inl=I1.concat(inl); S.doc.t=Date.now();
    saveDoc(); Hist.commit(); refreshAll();
    return {dropped:dropped,panels:pans.length,inl:inl.length};
  },
  /* 바로 내보내기 전에: 프로필이 없는 화자가 있는지 */
  analyze:async function(clip,o){
    await this.ready;
    o=o||{};
    const doc=docFromClip(clip,await lastDoc()), id=clip.theme||Settings.ext.quickTheme||Settings.defaultTheme;
    doc.theme=Themes.exists(id)?id:'novel';
    const th=Themes.eff(doc.theme);
    const sp=docSpeakers(doc,th);
    const out={theme:doc.theme,themeName:th.name,avatar:Themes.usesAvatar(th),missing:sp.filter(s=>s.missing).map(s=>s.name),speakers:sp.map(s=>s.name)};
    /* 확장 라벨의 프로필 줄: 이름 · 색 · 작은 프사 */
    if(o.chips){
      out.chips=[];
      for(const s of sp.slice(0,12)){
        let av='';
        if(s.av){ try{ av=await this.thumb(s.av,40); }catch(e){ av=''; } }
        out.chips.push({name:s.name,color:s.color,av:av,missing:!!s.missing,me:!!s.me,ini:initials(s.name)});
      }
      /* 라벨의 프로필 목록(폴더별): 이름 · 색 · 폴더 — 프사는 빼서 가볍게 */
      out.folders=charFolders();
      out.profs=Chars.list().filter(c=>c.name).map(c=>({name:c.name,folder:c.folder||'',color:c.color||tintFor(c.name),ini:initials(c.name),fav:!!c.fav}));
    }
    return out;
  },
  render:async function(clip,o){
    await this.ready;
    o=o||{};
    const doc=docFromClip(clip,await lastDoc()), id=clip.theme||Settings.ext.quickTheme||Settings.defaultTheme;
    doc.theme=Themes.exists(id)?id:'novel';
    if(o.doc){ const x=Object.assign({},o.doc);
      /* 1.11.8 — 앱이 이번에 넣는 사진 창(배경)은 넘겨받은 사진 창에 더한다(통째로 바꾸면 직전 글의 사진 창이 빠졌다) */
      if(Array.isArray(x.panels)) x.panels=(doc.panels||[]).filter(q=>!appBgPart(q)).concat(x.panels);
      Object.assign(doc,x); }
    let th=Themes.eff(doc.theme);
    if(o.ov) th=merge(JSON.parse(JSON.stringify(th)),o.ov);   /* 이번 한 번만 바꿔 그리기 */
    const files=await exportDoc(doc,th,{scale:o.scale||Settings.ext.quickScale||2,noMissing:!!o.noMissing,name:clip.title||'발췌'});
    const out=[];
    for(const f of files) out.push({name:f.name,url:await blobToDataUrl(f.blob),w:f.w,h:f.h});
    return out;
  },
  reload:async function(){ await loadLibrary(); },
  /* 확장 스크린샷: 사이트 글의 복제본(모양을 글자 그대로 옮긴 것) → 먼백업 프리텐다드를 심은 SVG → 캔버스 → PNG.
     바탕색 · 배경 사진(vis: 0 사진 없음 ~ 1 사진 그대로) · 위아래 여백 */
  shot:async function(o){
    await this.ready;
    o=o||{};
    const dp=new DOMParser().parseFromString('<!doctype html><html><body>'+String(o.html||'')+'</body></html>','text/html');
    dp.querySelectorAll('script,iframe,object,embed,link,meta,style,base,form,frame,frameset').forEach(n=>n.remove());
    dp.querySelectorAll('*').forEach(function(n){ Array.from(n.attributes).forEach(function(a){ const k=a.name.toLowerCase(); if(/^on/.test(k)||((k==='src'||k==='href'||k==='xlink:href')&&!/^data:image\//i.test(a.value))) n.removeAttribute(a.name); }); });
    const pad=Math.max(0,Math.min(150,+o.vpad||0));
    const box=document.createElement('div'); box.style.cssText='display:inline-block;padding:'+pad+'px 0;margin:0;background:transparent;line-height:normal';
    /* 바탕 규칙: 복제본은 사이트 CSS 없이 그려진다 — 브라우저 기본값(p 여백 1em · 표시 글 노란 바탕 …) 대신, 확장이 건너뛴 값(여백 0 · 테두리 없음 …)으로 */
    box.setAttribute('data-mmshot','');
    const rs=document.createElement('style');
    rs.textContent='[data-mmshot] *{margin:0;padding:0;border:0 none;border-radius:0;background:none;opacity:1;letter-spacing:normal;word-spacing:0;text-indent:0;text-transform:none;text-decoration:none;text-shadow:none;vertical-align:baseline;box-shadow:none;filter:none;min-width:auto;max-width:none;outline:0}';
    box.appendChild(rs);
    /* 사이트 글꼴(확장이 받아 data: 로 넘긴 @font-face 만) — 재기 전에 불러 둔다(글자 폭 · 줄바꿈이 그림과 같게) */
    const sf=shotFontCss(o.fontCss);
    if(sf.css){ const fs=document.createElement('style'); fs.textContent=sf.css; box.appendChild(fs); }
    Array.from(dp.body.childNodes).forEach(n=>box.appendChild(document.importNode(n,true)));
    const host=exportHost(); host.appendChild(box);
    await raf(); await raf();
    if(sf.faces.length){
      const tx=(box.textContent||'').slice(0,4000)||'가';
      await Promise.race([Promise.all(sf.faces.map(f=>document.fonts.load((f.st==='italic'?'italic ':'')+f.w+' 16px "'+f.fam+'"',tx).catch(()=>{}))),new Promise(r=>setTimeout(r,4000))]);
      try{ await document.fonts.ready; }catch(e){}
      await raf(); await raf();
    }
    const w=Math.max(1,Math.ceil(box.getBoundingClientRect().width)), h=Math.max(1,Math.ceil(box.getBoundingClientRect().height));
    const fontCss=await Fonts.embed(['pretendard'],box.textContent||'');
    const s=fitScale(w,h,+o.scale||2), W=Math.round(w*s), H=Math.round(h*s);
    const xml=new XMLSerializer().serializeToString(box);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+w+'px;height:'+h+'px;transform:scale('+s+');transform-origin:0 0;-webkit-text-size-adjust:100%">'+
      '<style>'+xmlText(fontCss)+'</style>'+xml+'</div></foreignObject></svg>';
    const im=new Image(); im.decoding='sync';
    try{ await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('svg')); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); }); try{ await im.decode(); }catch(e){} }
    finally{ box.remove(); try{ host.remove(); }catch(e){} }
    const c=document.createElement('canvas'); c.width=W; c.height=H;
    const g=c.getContext('2d');
    g.fillStyle=o.bg||'#ffffff'; g.fillRect(0,0,W,H);
    const vis=Math.max(0,Math.min(1,+o.vis||0));
    if(o.photo&&vis>0){
      try{
        const p=await loadImage(o.photo), k=Math.max(W/p.naturalWidth,H/p.naturalHeight), pw=p.naturalWidth*k, ph=p.naturalHeight*k;
        g.drawImage(p,(W-pw)/2,(H-ph)/2,pw,ph);
        g.globalAlpha=1-vis; g.fillStyle=o.bg||'#ffffff'; g.fillRect(0,0,W,H); g.globalAlpha=1;
      }catch(e){}
    }
    g.drawImage(im,0,0,W,H);
    const blob=await canvasToBlob(c,'image/png');
    return [{name:safeFile(o.name||'스크린샷.png'),url:await blobToDataUrl(blob),w:W,h:H}];
  },
  /* 확장 바로 내보내기: 관리 화면에서 고른 폴더가 있고 권한이 살아 있으면 거기에 (묻지 않는다 — 안 되면 확장이 다운로드 폴더로) */
  saveToDir:async function(files,kind){
    await this.ready;
    const h=await SaveDir.get(kind==='txt'?'txt':'img'); if(!h) return {ok:false};
    try{ if(await h.queryPermission({mode:'readwrite'})!=='granted') return {ok:false,reason:'perm',name:h.name}; }catch(e){ return {ok:false}; }
    try{
      for(const f of files){ const b=await (await fetch(f.url)).blob(); const n=await SaveDir.uniq(h,safeFile(f.name)); const fh=await h.getFileHandle(n,{create:true}); const w=await fh.createWritable(); await w.write(b); await w.close(); }
    }catch(e){ return {ok:false,reason:String(e&&e.message||e)}; }
    return {ok:true,label:'📁 '+h.name};
  },
  /* 확장 라벨 텍스트 탭의 바로 내보내기: 바로 내보내기 설정(없으면 기본)으로 파일 하나 */
  txQuick:async function(clip){
    await this.ready;
    const r=await txQuickFile(clip||{});
    if(r.error) return {error:r.error};
    const url=await new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=()=>rej(fr.error); fr.readAsDataURL(r.file.blob); });
    return {files:[{name:r.file.name,url:url}],fmt:r.fmt,preset:r.preset,preview:r.preview,paras:r.paras,chars:r.chars};
  },
  thumb:async function(url,max){
    if(!url) return '';
    const im=await loadImage(url), s=Math.min(1,(max||240)/Math.max(im.naturalWidth||1,im.naturalHeight||1));
    const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(im.naturalWidth*s)); c.height=Math.max(1,Math.round(im.naturalHeight*s));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height); return c.toDataURL('image/jpeg',.82);
  },
  /* 바로 내보내기 전에: 문단 높이를 재서 어디서 나눌 수 있는지 (긴 글이면 나누기 창) */
  /* 문단 열쇠 · 글만(그리지 않는다) — 앱이 글 사이 사진 자리를 고를 때. plan 은 장을 한 번 그려 높이까지 잰다 */
  paras:async function(clip){
    await this.ready;
    const full=b=>(b.segs?b.segs.map(g=>g.s).join(''):(b.text||b.title||'')).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
    return docBlocks(docFromClip(clip)).blocks.map(b=>({k:b.key,t:full(b).slice(0,90)}));
  },
  plan:async function(clip){
    await this.ready;
    const doc=docFromClip(clip,await lastDoc()), id=clip.theme||Settings.ext.quickTheme||Settings.defaultTheme;
    doc.theme=Themes.exists(id)?id:'novel';
    const th=Themes.eff(doc.theme), fixed=th.page.h>0;
    const r=renderDoc(doc,merge(JSON.parse(JSON.stringify(th)),{page:{h:0}}),{one:true,markEdit:true,noMissing:true});
    const host=exportHost(); host.appendChild(r.pages[0]);
    await raf();
    const page=r.pages[0], pr=page.getBoundingClientRect();
    const items=$$('.mm-flow [data-k]',page).filter(x=>!x.parentNode.closest('[data-k]'));
    const tops=[], keys=[];
    items.forEach(x=>{ const k=x.getAttribute('data-k'); if(keys[keys.length-1]===k) return; keys.push(k); tops.push(x.getBoundingClientRect().top-pr.top); });
    const total=page.offsetHeight;
    host.remove();
    const ext=tops.concat([total]);
    const by={}; docBlocks(doc).blocks.forEach(b=>{ by[b.key]=b; });
    const full=b=>b?(b.segs?b.segs.map(g=>g.s).join(''):(b.text||b.title||'')).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim():'';
    const ctx=makeCtx(doc,th,{});
    const paras=keys.map(function(k,i){
      const b=by[k], who=b&&b.who&&b.kind!=='n'?whoInfo(b.who,ctx):null;
      return {k:k,h:Math.round(ext[i+1]-ext[i]),t:full(b).slice(0,90),w:who?who.name:'',full:full(b)};
    });
    let fit=null;
    if(fixed&&keys.length>1){
      fit=[]; const cap=th.page.h-(th.page.pad.t+th.page.pad.b+60); let start=ext[0];
      for(let i=1;i<keys.length;i++){ if(ext[i+1]-start>cap){ fit.push(keys[i-1]); start=ext[i]; } }
    }
    const resp=clipResponses(clip,paras);
    paras.forEach(p=>{ delete p.full; });
    const long=keys.length>1&&(fixed?!!(fit&&fit.length):(total-ext[0])>th.page.w*1.6);
    return {theme:doc.theme,themeName:th.name,fixed:fixed,pageW:th.page.w,top:Math.round(ext[0]||0),total:Math.round(total),paras:paras,fit:fit,resp:resp,long:long};
  }
};
window.MM.ready=boot().catch(function(e){ console.error(e); if(!ENV.offscreen) toast('시작하지 못했습니다: '+e.message,'warn'); });
