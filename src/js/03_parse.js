/* ============================================================
   PARSE — 붙여넣은 글 → 문단(블록) 목록
   블록: {key,type:'p'|'html'|'hd'|'hr'|'chat'|'memo', kind:'d'|'n'|'t'|'x', who, text, gap, ...}
     kind  d=대사 n=지문 t=속마음 x=구분 없음
   ============================================================ */
const QUOTE_PAIRS=[['“','”'],['"','"'],['「','」'],['『','』'],['＂','＂'],['«','»']];
const THOUGHT_PAIRS=[['‘','’'],["'","'"]];
const BLOCK_TAGS=/^<\s*(div|p|table|details|section|article|blockquote|ul|ol|style|figure|center|h[1-6]|aside|header|footer|main|nav|pre|dl|hr|img|svg|picture|video|audio|summary|tbody|tr|td)\b/i;
const VOID_TAGS=/^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
const INLINE_OK=/^(b|strong|i|em|u|s|del|strike|small|big|sub|sup|mark|br|span|font|ruby|rt|rp)$/i;

/* ---------- 잡음 걷기 (OOC · details · 상태줄) ---------- */
function stripNoise(src,opt){
  let s=String(src||'').replace(/\r\n?/g,'\n');
  if(opt.details==='drop'){
    s=s.replace(/<details[\s\S]*?<\/details>/gi,'\n');
    s=s.replace(/<\/?(details|summary)\b[^>]*>/gi,'');
  }
  if(opt.ooc!==false){
    let guard=0;
    for(;;){
      const m=/[\[(（]\s*ooc\s*[:：)]/i.exec(s);
      if(!m||guard++>60) break;
      const open=s[m.index], close=open==='['?']':open==='('?')':'）';
      let d=0,end=-1;
      for(let k=m.index;k<s.length;k++){ const c=s[k]; if(c===open) d++; else if(c===close){ d--; if(d===0){ end=k; break; } } }
      s=end<0?s.slice(0,m.index):s.slice(0,m.index)+s.slice(end+1);
    }
    s=s.split('\n').filter(L=>!/^\s*\(?\s*ooc\s*[:：]/i.test(L)).join('\n');
  }
  /* 채팅 화면에서 같이 긁힌 입력 모드 표시: ‘:대화’ · ‘이름 | :대화’ · ‘[이름] :지문’ 같은 줄 */
  const MODE=/^\s*(?:[\[【(]?[^\s|｜:：\]】)]{1,14}[\]】)]?\s*)?[|｜:：]{1,2}\s*[:：]?\s*(대화|지문|상황|나레이션|행동|생각|독백|묘사|서술|대사)\s*$/;
  const drop=[MODE,/^\s*(ooc\s*원본|원본|채팅\s*내역|메모\s*내역|메모장\s*내역|출력\s*내용|실제\s*출력(\s*내용)?)\s*[:：]?\s*$/i,/^\s*\/?\s*박스\s*생성\s*금지\s*\]?\s*$/];
  s=s.replace(/(["”」』])[ \t]*[:：][ \t]*(대화|지문|상황|나레이션|행동|생각|독백|묘사|서술|대사)[ \t]*$/gm,'$1');
  s=s.split('\n').filter(function(L){
    if(opt.status!==false && /[📆🕜🏙🚪⏰🗓]/.test(L)&&L.indexOf('|')>=0) return false;
    for(let i=0;i<drop.length;i++) if(drop[i].test(L)) return false;
    return true;
  }).join('\n');
  if(Array.isArray(opt.brk)&&opt.brk.length) s=stripBrk(s,opt.brk);
  return s;
}
/* ---------- 괄호 글 빼기 (문단 목록에서 고른 괄호 모양) ----------
   [상태창] · (속삭이며) 처럼 괄호 안에 든 글을 문단에서 뺀다 — 원본 글은 그대로(다시 끄면 돌아온다).
   별표 *지문* · 대사 따옴표는 해당 없음. 줄 앞의 [이름] 화자 표시와 마크다운 링크 [글](주소)는 남긴다.
   ASCII < > 는 채팅 머리(<보낸 사람 / 시간>) 꼴이라 넣지 않는다 */
const BRK={sq:['[',']'],paren:['(',')'],fparen:['（','）'],lent:['【','】'],tort:['〔','〕'],curly:['{','}'],dang:['《','》'],ang:['〈','〉'],fsq:['［','］']};
const BRK_LABEL={sq:'[ ]',paren:'( )',fparen:'（ ）',lent:'【 】',tort:'〔 〕',curly:'{ }',dang:'《 》',ang:'〈 〉',fsq:'［ ］'};
const reEsc=s=>s.replace(/[\\^$.*+?()[\]{}|]/g,'\\$&');
function brkSpans(line,k){
  const p=BRK[k]; if(!p) return [];
  const o=reEsc(p[0]), c=reEsc(p[1]);
  const re=new RegExp(o+'[^'+o+c+'\\n]{0,400}'+c,'g'), out=[];
  let tagEnd=-1;
  if(k==='sq'||k==='lent'){
    const t=/^\s*[\[【]\s*([^\]】\n]{1,14}?)\s*[\]】]\s*\S/.exec(line);
    if(t&&!NOT_A_NAME.test(t[1])&&!/ooc/i.test(t[1])) tagEnd=line.indexOf(p[1])+1;   /* [이름] 대사 — 화자 표시 */
  }
  let m;
  while((m=re.exec(line))){
    const a=m.index, z=a+m[0].length;
    if(tagEnd>0&&z<=tagEnd) continue;
    if(k==='sq'&&line[z]==='(') continue;                 /* [글](주소) */
    if(k==='paren'&&a>0&&line[a-1]===']') continue;
    out.push([a,z,m[0]]);
  }
  return out;
}
function stripBrk(s,kinds){
  return s.split('\n').map(function(L){
    if(!L.trim()) return L;
    let x=L;
    kinds.forEach(function(k){ const sp=brkSpans(x,k); for(let i=sp.length-1;i>=0;i--) x=x.slice(0,sp[i][0])+x.slice(sp[i][1]); });
    if(x===L) return L;
    x=x.replace(/[ \t]{2,}/g,' ').replace(/^[ \t]+|[ \t]+$/g,'').replace(/\*\*(\s*)\*\*/g,'$1').replace(/(^|[^*])\*\s*\*(?!\*)/g,'$1')
      .replace(/(^|\s)(\*{1,2})\s+(?=\S)/g,'$1$2').replace(/(\S)\s+(\*{1,2})(?=\s|$)/g,'$1$2');   /* 빠진 자리 옆 별표 안쪽 빈칸 */
    return /^[\s*_~]*$/.test(x)?null:x;   /* 괄호 글뿐이던 줄은 통째로 */
  }).filter(L=>L!==null).join('\n');
}
/* 글에 든 괄호 모양마다 몇 곳 · 보기 */
function brkCount(raw){
  const out={};
  String(raw||'').split('\n').forEach(function(L){
    if(L.indexOf('<')>=0&&/<\/?[a-z][^>]*>/i.test(L)) L=L.replace(/<[^>]+>/g,' ');
    Object.keys(BRK).forEach(function(k){
      const sp=brkSpans(L,k); if(!sp.length) return;
      const o=out[k]=out[k]||{n:0,ex:[]};
      o.n+=sp.length; sp.forEach(s=>{ if(o.ex.length<3) o.ex.push(s[2].slice(0,40)); });
    });
  });
  return out;
}

/* ---------- 대사 / 지문 / 속마음 나누기 ---------- */
function singleStarSpans(t){
  /* *…* that is not part of ** … ** */
  const out=[]; let i=0;
  while(i<t.length){
    if(t[i]==='*'&&t[i+1]!=='*'&&t[i-1]!=='*'){
      let j=i+1;
      while(j<t.length){ if(t[j]==='*'&&t[j+1]!=='*'&&t[j-1]!=='*') break; j++; }
      if(j<t.length){ out.push([i,j]); i=j+1; continue; }
      out.push([i,t.length]); break;
    }
    i++;
  }
  return out;
}
/* 1.10.6 — 지문 별표가 여러 문단에 걸쳐 열리고 닫히면(「*첫 문단 지문.」 ⏎⏎ 「둘째 문단 지문.*」) 줄마다 읽는 파서가
   둘째 줄부터 대사로 읽었다(닫는 별표를 새로 여는 것으로). 여는 줄 끝을 닫고, 사이 줄은 감싸고, 닫는 줄 앞을 연다 → 지문 문단 둘.
   닫는 줄이 없거나(20줄 안) HTML 줄을 만나면 그대로 둔다. ** 굵게 는 세지 않는다 */
function starCount(t){ let n=0; for(let i=0;i<t.length;i++){ if(t[i]==='*'&&t[i+1]!=='*'&&t[i-1]!=='*') n++; } return n; }
function balanceStars(src){
  const L=String(src).split('\n'), html=t=>/^\s*</.test(t);
  for(let i=0;i<L.length;i++){
    if(html(L[i])||starCount(L[i])%2===0) continue;
    let j=i+1;
    while(j<L.length&&j-i<=20&&!html(L[j])&&starCount(L[j])%2===0) j++;
    if(j>=L.length||j-i>20||html(L[j])) continue;
    L[i]=L[i].replace(/\s*$/,m=>'*'+m);
    for(let k=i+1;k<j;k++) if(L[k].trim()) L[k]=L[k].replace(/^(\s*)([\s\S]*?)(\s*)$/,(m,a,b,c)=>a+'*'+b+'*'+c);
    L[j]=L[j].replace(/^(\s*)/,'$1*');
    i=j;
  }
  return L.join('\n');
}
function detectMode(text){
  const spans=singleStarSpans(text);
  if(!spans.length) return 'quote';
  let n=0; spans.forEach(s=>{ n+=s[1]-s[0]; });
  const total=text.replace(/\s/g,'').length||1;
  return (n/total>0.12||spans.length>=3) ? 'asterisk' : 'quote';
}
function quoteSpans(t,thought){
  const out=[]; let i=0;
  const pairs=thought?QUOTE_PAIRS.concat(THOUGHT_PAIRS):QUOTE_PAIRS;
  while(i<t.length){
    let hit=null;
    for(let p=0;p<pairs.length;p++){
      const o=pairs[p][0];
      if(t[i]!==o) continue;
      /* ' inside a word (it's, 걔's) is not a quote */
      if((o==="'"||o==='"')&&i>0&&/[A-Za-z0-9가-힣]/.test(t[i-1])&&o==="'") continue;
      const c=pairs[p][1];
      const j=t.indexOf(c,i+1);
      if(j<0) continue;
      if(j-i>600) continue;
      hit=[i,j+1,p>=QUOTE_PAIRS.length?'t':'d']; break;
    }
    if(hit){ out.push(hit); i=hit[1]; } else i++;
  }
  return out;
}
/* -> [{k,s}]  (s keeps its quote marks; asterisk markers are dropped) */
function segment(text,mode,opt){
  if(mode==='none') return [{k:'x',s:text}];
  const thought=opt.thought!==false;
  const segs=[];
  function pushPlain(s,base){
    if(!s) return;
    /* 글 속 HTML 태그(<span style="…">)의 따옴표는 대사 따옴표로 보지 않는다 — 길이는 그대로 두고 가려서 찾기 */
    const qs=quoteSpans(s.indexOf('<')<0?s:s.replace(/<\/?[a-zA-Z][^<>]*>/g,m=>m.replace(/["'“”‘’「」『』]/g,'\u0001')),thought); let c=0;
    /* 대사 문장 속 ' ' 는 속마음이 아니라 대사 그대로 (줄 전체가 ' ' 하나일 때만 속마음) */
    const lone=qs.length===1&&qs[0][2]==='t'&&!s.slice(0,qs[0][0]).trim()&&!s.slice(qs[0][1]).trim();
    qs.forEach(function(q){
      if(q[0]>c) segs.push({k:base,s:s.slice(c,q[0])});
      segs.push({k:q[2]==='t'&&base==='d'&&!lone?'d':q[2],s:s.slice(q[0],q[1])}); c=q[1];
    });
    if(c<s.length) segs.push({k:base,s:s.slice(c)});
  }
  if(mode==='asterisk'){
    const sp=singleStarSpans(text); let c=0;
    sp.forEach(function(r){
      if(r[0]>c) pushPlain(text.slice(c,r[0]),'d');
      segs.push({k:'n',s:text.slice(r[0]+1,r[1])}); c=r[1]+1;
    });
    if(c<text.length) pushPlain(text.slice(c),'d');
  }else pushPlain(text,'n');
  /* whitespace-only plain runs take the kind of their neighbour so a line does not flip colour on a space */
  const out=[];
  segs.forEach(function(g){
    if(!g.s) return;
    const L=out[out.length-1];
    if(L&&L.k===g.k){ L.s+=g.s; return; }
    if(!g.s.trim()&&L){ L.s+=g.s; return; }
    out.push(g);
  });
  return out;
}
function lineKind(segs,explicit){
  if(explicit){ const sig=segs.filter(g=>g.s.trim()); return sig.length&&sig.every(g=>g.k==='t')?'t':'d'; }
  let d=0,n=0,t=0,x=0;
  segs.forEach(function(g){ const L=g.s.replace(/\s/g,'').length; if(g.k==='d') d+=L; else if(g.k==='n') n+=L; else if(g.k==='t') t+=L; else x+=L; });
  if(x) return 'x';
  const first=segs.find(g=>g.s.trim());
  if(first&&first.k==='d'&&d>=n*0.5) return 'd';
  const tot=d+n+t||1;
  if(d/tot>=0.6) return 'd';
  if(t/tot>=0.6) return 't';
  return 'n';
}

/* ---------- 화자 ---------- */
const NOT_A_NAME=/[.,!?…"'“”‘’()[\]{}<>/\\~]|\d{1,2}\s*$|^(주의|참고|경고|팁|메모|시간|장소|날짜|상태|tip|note|ps|p\.s)$/i;
/* 이름 + 구분 기호 + 대사:  하킴 | "…"  /  이름: 대사  /  @이름 » 대사  /  **이름** ｜ 대사 */
const SEP_CH='|｜:：/／>›»▶▷►→~∥·•⋮–—Ιǀ│┃∣¦ㅣ\\-';
const SEP_RE=new RegExp('^\\s*@?\\**\\s*([^\\s"“”\'‘’「」『』(\\[<#*'+SEP_CH+'][^"“”\'‘’「『\\n*'+SEP_CH+']{0,15}?)\\s*\\**\\s*(\\|\\||>>|->|-{1,2}|[|｜:：/／>›»▶▷►→~∥·•⋮–—Ιǀ│┃∣¦ㅣ])\\s*\\**\\s*(\\S[\\s\\S]*)$');
/* 이름 + (위 목록에 없는) 특수 기호 하나 + 따옴표 대사:  레비 ⸾ "…"  /  레비 ♡ "…"  /  레비 ★ 「…」
   기호는 글자 · 숫자 · 따옴표 · 괄호 · 흔한 문장부호가 아닌 것이면 무엇이든(이모지 포함). 지문과 헷갈리지 않게
   기호 바로 뒤에 따옴표가 와야 하고, 이름이 ‘~다’로 끝나면(문장) 이름으로 보지 않는다 */
const SYM_SEP_RE=/^\s*([가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,13}?(?:\s[가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,9}?)?)\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…~\-–—])\uFE0F?\s*([“"「『‘'«][\s\S]*)$/u;
/* [앱 v63 · 사용자: 이름과 대사 사이에 특수문자, 따옴표는 있을 수도 없을 수도] 같은 꼴이되 따옴표가 없어도 — 글에서 그 기호를 거듭 쓰거나 등록된 이름일 때만 인정(learnSeps) */
const SYM_SEP_NOQ=/^\s*([가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,13}?(?:\s[가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,9}?)?)\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…~\-–—])\uFE0F?\s*(\S[\s\S]*)$/u;
/* 막대 모양 글자는 모두 | 로 본다 (그리스 Ι · 세로줄 · 한글 ㅣ 등) */
const BAR_LIKE=/^[|｜Ιǀ│┃∣¦ㅣ]$/;
/* 눈에 안 보이는 글자(폭 없는 빈칸 · 이음표 · 방향 표시 · 결합 부호)는 이름 구분 기호가 아니다 —
   붙여 온 글의 문단 첫 글자 뒤에 끼어 있으면 모든 문단 첫 글자를 화자로 읽던 것 */
const INVIS_SEP=/^[\p{Cf}\p{M}\p{Z}⠀ㅤᅟᅠﾠ]+$/u;
/* 빈 칸처럼 보이는 글자(점자 빈칸 · 한글 채움 글자)가 낱말 한가운데 끼어 있으면 걷는다 — 줄 하나를 비우는 데 쓴 것은 남긴다 */
const BLANK_IN=/(?<=\S)[⠀ㅤᅟᅠﾠ]+(?=\S)/gu;
const visSep=s=>!!s&&!INVIS_SEP.test(s);
/* 한 낱말이 가운데서 끊긴 꼴: 한 글자 이름 + 문장부호 + 바로 한글(빈칸 없이) — 녹?스의 · 하·루 . 화자 구분으로 읽지 않는다 */
function glued(line,nm,sep){
  nm=String(nm||'').trim(); if(nm.length!==1||!/[가-힣]/.test(nm)||sep===':'||sep==='：'||BAR_LIKE.test(sep)) return false;   /* 쌍점 · 막대는 이름 구분 그대로 */
  if(!/^\p{P}+$/u.test(sep)) return false;   /* 기호(♡ ▷ ★ …)는 붙어 있어도 이름 구분 — 문장부호(? . , … · 등)만 끊긴 낱말로 본다 */
  const t=String(line||'').replace(/^[\s*]+/,'');
  return t.indexOf(nm+sep)===0&&/^\uFE0F?[가-힣]/.test(t.slice(nm.length+sep.length));
}
const sepOk=(line,nm,sep)=>visSep(sep)&&!glued(line,nm,sep);
/* 글을 읽기 전에 걷는 보이지 않는 글자 (이모지를 잇는 ZWJ 는 남긴다) */
const INVIS_RE=/[\u00ad\u034f\u180e\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]|\u200d(?!\p{Extended_Pictographic}|[\u2640\u2642\u2695\u2696\u2708\u2764])/gu;
function okName(nm){
  nm=String(nm||'').trim();
  return nm.length>=1&&nm.length<=14&&nm.split(/\s+/).length<=2&&!NOT_A_NAME.test(nm)&&!/^https?$/i.test(nm)&&!/^\d+$/.test(nm);
}
/* 글 전체에서 어떤 기호가 이름과 대사를 가르는지 읽는다:
   기호 바로 뒤에 따옴표가 온 적이 있거나, 같은 이름이 두 번 이상 / 이름 여럿이 그 기호를 쓰거나, 등록된 프로필이 쓰면 인정.
   막대(| ｜ │ ㅣ …)는 늘 — 이 글에서 배운 막대가 아니면 약하게(speakerOf0 의 거르개) */
const SEP_BARS=['|','｜','Ι','ǀ','│','┃','∣','¦','ㅣ'];
/* known: 등록된 프로필(그 이름이 쓴 기호는 이 글에서 인정), keep: 전에 배워 기억해 둔 기호(처음부터 인정) */
function learnSeps(lines,known,keep){
  const st={}, sym={};
  known=Array.isArray(known)?known:[];
  lines.forEach(function(L){
    const m=SEP_RE.exec(L);
    if(m&&okName(m[1])&&!glued(L,m[1],m[2])){
      const nm=m[1].trim(), s=st[m[2]]||(st[m[2]]={n:0,q:0,names:{},known:0});
      s.n++; if(/^[“"「『‘'«]/.test(m[3])) s.q++; s.names[nm]=(s.names[nm]||0)+1; if(known.length&&matchName(nm,known,true)) s.known++;
      return;
    }
    /* 이름 ⸾ 대사 — 목록 밖 특수 기호도 센다(따옴표가 있든 없든) */
    const y=SYM_SEP_NOQ.exec(L);
    if(y&&okName(y[1])&&sepOk(L,y[1],y[2])&&!/[다요]$/.test(y[1].trim())){
      const nm=y[1].trim(), s=sym[y[2]]||(sym[y[2]]={n:0,q:0,names:{},known:0});
      s.n++; if(/^[“"「『‘'«]/.test(y[3])) s.q++; s.names[nm]=(s.names[nm]||0)+1; if(known.length&&matchName(nm,known,true)) s.known++;
    }
  });
  const ok=new Set([':','：']);
  const kept=new Set((keep||[]).filter(s=>typeof s==='string'&&visSep(s))), fresh=[];
  kept.forEach(s=>ok.add(s));
  const rep=s=>{ const c=Object.keys(s.names).map(k=>s.names[k]); return s.n>=2&&(c.some(x=>x>=2)||c.length>=2); };
  /* 목록 밖 기호: 따옴표 대사가 뒤따랐거나 · 같은 글에서 거듭 쓰거나(이름 반복 · 이름 여럿) · 등록된 이름이 쓰면 인정.
     따옴표 · 거듭으로 배운 것은 기억해 다음 글에서도 처음부터 */
  Object.keys(sym).forEach(function(k){ const s=sym[k]; if(s.q>=1||s.known||rep(s)){ ok.add(k); if((s.q>=1||rep(s))&&!kept.has(k)) fresh.push(k); } });
  /* 막대 모양끼리는 같은 기호로 센다 */
  const bar=Object.keys(st).filter(k=>BAR_LIKE.test(k));
  if(bar.length>1){ const B={n:0,q:0,names:{},known:0}; bar.forEach(k=>{ const s=st[k]; B.n+=s.n; B.q+=s.q; B.known+=s.known||0; Object.keys(s.names).forEach(nm=>{ B.names[nm]=(B.names[nm]||0)+s.names[nm]; }); }); bar.forEach(k=>{ st[k]=B; }); }
  Object.keys(st).forEach(function(sep){
    const s=st[sep], c=Object.keys(s.names).map(k=>s.names[k]);
    if(s.q>=1||s.known||rep(s)) ok.add(sep);
    /* 기억할 것: 따옴표 대사가 뒤따른 적이 있는 기호(이 글로 새로 배운 것) — 다음 글에서도 처음부터 이름 구분으로 */
    if(s.q>=1&&sep!==':'&&sep!=='：'&&!kept.has(sep)&&fresh.indexOf(sep)<0) fresh.push(sep);
  });
  ok.fresh=fresh;
  /* 막대(| ｜ │ ㅣ …)는 따옴표 없이 한 번만 나와도 이름 구분 — 이 글에서 배우지 않은 막대는 ‘약하게’(speakerOf0 의 거르개를 거친다) */
  ok.weak=new Set();
  SEP_BARS.forEach(function(b){ if(!ok.has(b)){ ok.add(b); ok.weak.add(b); } });
  return ok;
}
/* 이름을 떼어 낸 대사 앞에 남은 구분 기호(| : 등)는 버린다 */
function speakerOf(line,known,seps){
  const r=speakerOf0(line,known,seps);
  if(r&&r.rest) r.rest=r.rest.replace(/^[\s|｜:：]+/,'');
  if(r&&statusLine(r.rest)) return null;   /* 「파트너: 하킴 / 유신 / 니힐」 — 이름표가 아니라 상태줄의 칸 이름 */
  return r;
}
/* 상태줄: 따옴표 없이 「 | 」 나 「 / 」 로 칸을 둘 이상 나눈 줄 — 「TURN 8 | D 41 | 날짜 | 장소」 · 「하킴 / 유신 / 니힐」.
   대사로 읽지 않는다(따옴표 · 화자를 붙이지 않게) */
function statusLine(t){
  t=String(t||'').replace(/\*\*/g,'');
  if(!t.trim()||t.length>400||/["“”「」『』]/.test(t)) return false;
  return (t.match(/\s[|｜]\s/g)||[]).length>=2||(t.match(/\s\/\s/g)||[]).length>=2;
}
function speakerOf0(line,known,seps){
  let m;
  /* **이름 |** 대사   /  **이름:** 대사 */
  m=/^\s*\*\*\s*([^*|:：\n]{1,20}?)\s*([|｜:：])?\s*\*\*\s*([|｜:：]|[^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…~\-–—]\uFE0F?(?=\s))?\s*(\S[\s\S]*)$/u.exec(line);   /* **이름** ♡ 대사 — 굵은 이름 뒤 기호 하나도 구분 */
  /* 1.13.14 — 구분 기호도 따옴표도 없이 굵은 글로 시작하는 줄(**갑자기** 바람이 불었다)은 화자가 아니다 (등록된 프로필 이름이면 예외) */
  if(m&&!NOT_A_NAME.test(m[1].trim())&&(m[2]||m[3]||/^[“"「『‘'«]/.test(m[4])||(known&&known.length&&matchName(m[1].trim(),known,true)))) return {who:m[1].trim(),rest:m[4]};
  m=SEP_RE.exec(line);
  const sp=seps||learnSeps([]);
  if(m&&okName(m[1])&&sp.has(m[2])&&!glued(line,m[1],m[2])){
    /* 따옴표 없이 막대 하나뿐인 줄(이 글에서 배운 막대가 아님): 한 낱말 이름(또는 등록된 프로필)이고 ‘~다 · ~요’ 로 끝나지 않을 때만 — 지문 속 | 를 이름으로 읽지 않게 */
    const nm=m[1].trim(), weak=sp.weak&&sp.weak.has(m[2])&&!/^[“"「『‘'«]/.test(m[3]);
    if(!weak||((!/\s/.test(nm)||(known&&known.length&&matchName(nm,known,true)))&&!/[다요]$/.test(nm))) return {who:nm,rest:m[3]};
  }
  /* 이름 I "대사" — 알파벳 I · l 을 막대 삼아 쓴 경우 (이름이 한글이고 바로 따옴표가 올 때만) */
  m=/^\s*([가-힣][^\s"“”'‘’「」『』]{0,13}(?:\s[가-힣][^\s"“”'‘’「」『』]{0,9})?)\s+[Il]\s+([“"「『][\s\S]*)$/.exec(line);
  if(m&&okName(m[1])) return {who:m[1].trim(),rest:m[2]};
  /* 이름 ⸾ "대사" — 이름과 대사 사이의 특수 기호 */
  m=SYM_SEP_RE.exec(line);
  if(m&&okName(m[1])&&sepOk(line,m[1],m[2])&&!/[다요]$/.test(m[1].trim())) return {who:m[1].trim(),rest:m[3]};
  /* 이름 ⸾ 대사(따옴표 없음) — 그 기호를 이 글에서 거듭 썼거나 · 등록된 이름이 썼거나 · 전에 배워 기억해 둔 것일 때(learnSeps 가 seps 에 넣는다) */
  m=/^\s*\**\s*([가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,13}?(?:\s[가-힣A-Za-z][^\s"“”'‘’「」『』()\[\]<>#*]{0,9}?)?)\s*\**\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…])\uFE0F?\s*\**\s*(\S[\s\S]*)$/u.exec(line);
  if(m&&sepOk(line,m[1],m[2])&&sp.has(m[2])&&!(sp.weak&&sp.weak.has(m[2]))&&m[2]!==':'&&m[2]!=='：'&&okName(m[1])&&!/[다요]$/.test(m[1].trim())) return {who:m[1].trim(),rest:m[3]};
  /* [이름] 대사 */
  m=/^\s*[\[【]\s*([^\]】\n]{1,14}?)\s*[\]】]\s*(\S[\s\S]*)$/.exec(line);
  if(m&&!NOT_A_NAME.test(m[1])&&!/ooc/i.test(m[1])) return {who:m[1].trim(),rest:m[2]};
  /* 알려진 이름 바로 뒤 따옴표:  정현 "안녕"  /  정현 「안녕」 */
  if(known&&known.length){
    m=/^\s*(\S{1,14})\s+([“"「『][\s\S]*)$/.exec(line);
    if(m&&matchName(m[1],known)) return {who:m[1],rest:m[2]};
    /* 등록된 프로필 이름 바로 뒤 기호 하나(무엇이든) — 따옴표가 없어도 대사 구분:  니힐 ⸾ 대사 · 니힐 ▷ 대사 · **니힐** ♡ 대사 */
    m=/^\s*\**\s*([^\s"“”'‘’「」『』()\[\]<>#*]{1,14}(?:\s[^\s"“”'‘’「」『』()\[\]<>#*]{1,8})?)\s*\**\s*([^\p{L}\p{N}\s"“”'‘’「」『』«»()\[\]{}<>（）【】*#@_.,，。、!?！？…]{1,2})\uFE0F?\s*\**\s*(\S[\s\S]*)$/u.exec(line);
    if(m&&sepOk(line,m[1],m[2])&&matchName(m[1],known,true)) return {who:m[1].trim(),rest:m[3]};
  }
  return null;
}
/* 외국어 대사 · 한국어 뜻풀이 가르기 */
function scriptMix(t){
  t=String(t||'').replace(/<[^>]+>/g,'');
  const ko=(t.match(/[가-힣]/g)||[]).length;
  /* 외국어 = 한글이 아닌 모든 글자 (라틴 · 그리스 · 키릴 · 히브리 · 아랍 · 가나 · 한자 · 태국 …) */
  const fo=(t.match(/(?![\p{Script=Hangul}])\p{L}/gu)||[]).length;
  return {ko:ko,fo:fo,foreign:fo>=3&&ko/(ko+fo)<.15,korean:ko>=2&&ko/(ko+fo)>.5};
}
/* 괄호 · 따옴표로 감싼 해석 줄 — 이 꼴이면 짧은 외국어(嗯…… · Hm.) · 짧은 해석(응……)도 뜻풀이로 본다 */
const GLOSS_WRAP=/^[(（\[［『「"“'‘]([\s\S]+)[)）\]］』」"”'’]$/;
function foreignFor(prev,line){
  const k=scriptMix(prev); if(k.foreign) return true;
  return k.fo>=1&&k.ko===0&&GLOSS_WRAP.test(String(line||'').trim());
}
/* 외국어 대사 바로 뒤의 한국어 줄이 그 뜻인가: 괄호 · 따옴표로 감쌌거나, 짧고 지문처럼 ‘~다.’로 끝나지 않을 때 */
function glossOf(prevText,line,loose){
  const t=String(line||'').trim(); if(!t) return null;
  const m=GLOSS_WRAP.exec(t);
  const inner=m?m[1].trim():t;
  const k=scriptMix(inner); if(!(k.korean||(m&&k.ko>=1&&k.fo===0))) return null;
  /* 짧은 외국어(OK. · 嗯) 뒤 괄호 줄이 ‘~다’ 로 끝나면 해석이 아니라 행동 지문 — (고개를 끄덕인다) */
  if(m) return loose&&/다[.。…!?]*$/.test(inner)?null:inner;
  const plen=String(prevText||'').replace(/<[^>]+>/g,'').length;
  if(/다[.。…]*["”]?\s*$/.test(inner)) return null;
  /* 지문 문장(‘~다.’)이 들어 있거나 따옴표 대사를 품은 줄은 뜻풀이가 아니다 */
  if(/다[.。!?…]/.test(inner)||/["“「『][^"”」』]+["”」』]/.test(inner)) return null;
  if(inner.length>Math.max(60,plen*1.8)) return null;
  return inner;
}
/* 줄 전체가 괄호인 한국어 줄이 바로 앞 외국어 줄의 번역인가 → 번역 글 | null.
   보내는 쪽이 줄마다 같은 화자 이름을 붙였어도(이름 | 외국어 ↵ 이름 | (한국어)) · 따옴표가 없어 지문으로 읽힌 줄이어도 번역으로 붙인다 */
const PAREN_LINE=/^[(（\[［][^()（）\[\]［］]+[)）\]］]$/;
function parenGloss(prevText,line,named){   /* named: 두 줄에 같은 화자 이름이 붙어 있다 — 짧은 외국어(嗯… · Ja.)도 */
  const t=String(line||'').trim(); if(!PAREN_LINE.test(t)) return null;
  const f=scriptMix(prevText).foreign;
  return f||(named&&foreignFor(prevText,t))?glossOf(prevText,t,!f):null;
}
/* 이름만 있는 짧은 줄 (다음 줄이 ‘: 대사’ 처럼 기호로 시작할 때 화자로 본다) */
function nameLine(L){
  const t=String(L||'').trim();
  if(!t||t.length>20||/[.,!?…"'“”‘’「」『』()\[\]<>:：|｜]/.test(t)) return '';
  if(t.split(/\s+/).length>4) return '';
  return t;
}
const LEAD_SEP=/^\s*[:：|｜Ιǀ│┃∣¦ㅣ»›]\s*/;
/* 이름 + 구분 기호만 있는 줄 (하킴 | · **하킴 |** · 하킴:) — 이름이 대사 위 칸에 따로 있을 때. 다음 줄이 따옴표로 시작해야 */
const NAME_SEP_LINE=new RegExp('^\\s*\\**\\s*([^\\s"“”\'‘’「」『』(\\[<#*'+SEP_CH+'][^"“”\'‘’「『\\n*'+SEP_CH+']{0,15}?)\\s*\\**\\s*(?:\\|\\||>>|->|[|｜:：>›»▶▷►→~∥Ιǀ│┃∣¦ㅣ])\\s*\\**\\s*$');
const DLG_START=/^\s*\**\s*[“"「『‘'«]/;
function nameSepLine(L){ const m=NAME_SEP_LINE.exec(String(L||'')); return m&&okName(m[1])?m[1].trim():''; }

/* ---------- 예시로 배운 읽는 방법 ----------
   예시 한 덩어리(화자 이름부터 대사 끝까지, 해석이 있으면 해석까지)와 그 화자 이름 → 규칙
   {id, head:'inline'|'line', pre, post, gloss:null|{pre,post}|{ko:true}, name, ex}
   · inline : 이름 + 꾸밈 + 대사가 한 줄      【엘리오】 "…"  /  엘리오 » "…"
   · line   : 이름(+꾸밈)만 한 줄, 다음 줄이 대사   ⟪엘리오⟫ ↵ "…"
   · gloss  : 대사 뒤 해석 줄의 꼴 — 앞뒤 꾸밈((…) · → …)이 있으면 그것, 없으면 외국어 대사 뒤 한국어 줄
   별표(**)는 꾸밈으로 보지 않는다(텍스트 발췌는 굵게 표시를 먼저 걷는다) */
const RULE_OPEN=/^[“"「『‘'«(（\[]/;
function ruleLit(s){
  return String(s||'').replace(/\*/g,'').trim().split(/\s+/).filter(Boolean)
    .map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\d+/g,'\\d+')).join('\\s*');
}
const RULE_NAME='([^\\s"“”\'‘’「」『』*]{1,20}?(?:\\s[^\\s"“”\'‘’「」『』*]{1,12}?)?)';
const _ruleRe={};
function ruleRe(r){
  const k=[r.head,r.pre,r.post].join('\u0001');
  if(_ruleRe[k]!==undefined) return _ruleRe[k];
  const B='\\s*\\**\\s*', pre=ruleLit(r.pre), post=ruleLit(r.post);
  let src='^'+B+(pre?pre+B:'')+RULE_NAME;
  if(r.head==='line') src+=B+(post?post+B:'')+'$';
  else src+=post?B+post+B+'(\\S[\\s\\S]*)$':'\\**\\s+(?=[“"「『‘\'«(（\\[])(\\S[\\s\\S]*)$';
  let re=null; try{ re=new RegExp(src); }catch(e){}
  return (_ruleRe[k]=re);
}
function ruleName(nm){ nm=String(nm||'').trim(); return nm.length>=1&&nm.length<=20&&nm.split(/\s+/).length<=2&&!NOT_A_NAME.test(nm); }
/* 이 줄이 배운 꼴의 머리인가 → {rule, who, line:true} | {rule, who, rest} | null.  next: 다음 줄(꾸밈 없는 이름 줄일 때만 본다) */
function ruleHead(line,rules,next){
  const L=String(line||'');
  for(let i=0;i<(rules||[]).length;i++){
    const r=rules[i]; if(!r||!r.head) continue;
    const re=ruleRe(r); if(!re) continue;
    const m=re.exec(L); if(!m||!ruleName(m[1])) continue;
    if(r.head==='line'){
      if(!String(r.pre||'').replace(/\*/g,'').trim()&&!String(r.post||'').replace(/\*/g,'').trim()&&!DLG_START.test(next||'')) continue;
      return {rule:r,who:m[1].trim(),line:true};
    }
    return {rule:r,who:m[1].trim(),rest:m[2]};
  }
  return null;
}
/* 배운 꼴로 읽은 대사 뒤의 줄이 그 해석인가 → 해석 글(꾸밈 뗀 것) | null */
function ruleGloss(line,r,prevText){
  const g=r&&r.gloss; if(!g) return null;
  const t=String(line||'').trim(); if(!t) return null;
  if(g.ko) return scriptMix(prevText).foreign&&scriptMix(t).korean?t:null;
  const a=g.pre||'', b=g.post||''; if(!a&&!b) return null;
  if(a&&t.indexOf(a)!==0) return null;
  if(b&&(t.length<a.length+b.length||t.slice(-b.length)!==b)) return null;
  const inner=t.slice(a.length,b?t.length-b.length:t.length).trim();
  return inner||null;
}
/* 대사가 아직 안 닫혔나(여러 줄 대사) */
function quoteOpen(t){
  t=String(t||'');
  const n=(re)=>(t.match(re)||[]).length;
  return n(/"/g)%2===1||n(/“/g)>n(/”/g)||n(/「/g)>n(/」/g)||n(/『/g)>n(/』/g);
}
const RULE_LEAD=/^(?:ㄴ(?=\s)|[^\p{L}\p{N}])*/u, RULE_TAIL=/[^\p{L}\p{N}.!?…~。]*$/u;
function learnRule(ex,who){
  who=String(who||'').trim();
  const lines=String(ex||'').replace(/\r\n?/g,'\n').split('\n').map(x=>x.trim()).filter(Boolean);
  if(!lines.length) return {err:'예시 글을 넣어 주세요'};
  if(!who) return {err:'이 예시의 화자 이름을 적어 주세요'};
  const L0=lines[0], at=L0.toLowerCase().indexOf(who.toLowerCase());
  if(at<0) return {err:'첫 줄에서 「'+who+'」 를 찾지 못했습니다 — 화자 이름이 있는 줄부터 넣어 주세요'};
  const pre=L0.slice(0,at).replace(/\*/g,'').trim();
  if(pre.length>12) return {err:'이름 앞 글이 깁니다 — 예시는 화자 이름(과 그 꾸밈)부터 시작해 주세요'};
  const after=L0.slice(at+who.length);
  const pm=/^[^\p{L}\p{N}"“”'‘’「『«(（]*/u.exec(after);
  const post=pm[0].replace(/\*/g,'').trim(), rest=after.slice(pm[0].length).trim();
  const head=rest?'inline':'line';
  const body=head==='inline'?[rest].concat(lines.slice(1)):lines.slice(1);
  if(!body.length) return {err:'이름 다음 줄에 대사가 있어야 합니다'};
  if(head==='inline'&&!post&&!RULE_OPEN.test(rest)) return {err:'이름과 대사 사이에 구분 기호(| : 】 » 등)나 따옴표가 있어야 같은 꼴을 찾을 수 있습니다'};
  let gloss=null;
  if(body.length>=2){
    const last=body[body.length-1], lead=(RULE_LEAD.exec(last)||[''])[0].trim(), tail=(RULE_TAIL.exec(last)||[''])[0].trim();
    const flead=(RULE_LEAD.exec(body[0])||[''])[0].trim();
    const kL=scriptMix(last), kF=scriptMix(body.slice(0,-1).join(' '));
    if(lead&&lead!==flead) gloss={pre:lead,post:tail};
    else if(kL.korean&&kF.foreign) gloss={ko:true};
  }
  return {rule:{id:'r'+uid(6),head:head,pre:pre,post:post,gloss:gloss,name:who,ex:lines.join('\n').slice(0,240),t:Date.now()}};
}
/* 규칙을 사람 말로: 【이름】 대사 · 해석 (…) */
function ruleLabel(r){
  if(!r) return '';
  const nm=(r.pre||'')+'이름'+(r.post||'');
  let s=r.head==='line'?nm+' ↵ 대사':nm+(r.post?' ':' ')+'대사';
  if(r.gloss) s+=' · 해석 '+(r.gloss.ko?'(다음 줄 한국어)':(r.gloss.pre||'')+'…'+(r.gloss.post||''));
  return s;
}
/* 글에서 이 규칙으로 잡히는 화자 머리 수 */
function ruleCount(raw,r){
  const L=String(raw||'').replace(/\r\n?/g,'\n').split('\n'); let n=0;
  for(let i=0;i<L.length;i++){ if(!L[i].trim()) continue; let j=i+1; while(j<L.length&&!L[j].trim()) j++; if(ruleHead(L[i],[r],L[j]||'')) n++; }
  return n;
}
/* a line that only names who speaks next (rofan export label, ■ 이름, **이름**) */
function labelOf(line,known){
  let m=/^\s*(?:[▪▫■□●•◆◇▶▸➤]︎?\s*)\**\s*([^*\n]{1,16}?)\s*\**\s*$/.exec(line);
  if(m&&/^\s*[▪▫■□●•◆◇▶▸➤]/.test(line)&&!NOT_A_NAME.test(m[1])) return m[1].trim();
  m=/^\s*\*\*([^*\n]{1,14})\*\*\s*$/.exec(line);
  if(m&&known&&matchName(m[1],known)) return m[1].trim();
  m=/^\s*([^\s][^\n]{0,13})\s*$/.exec(line);
  if(m&&known&&matchName(m[1],known,true)) return m[1].trim();
  return '';
}
/* 이름 비교 열쇠: 유니코드 꼴(NFC — 자모가 풀려 온 한글) · 눈에 안 보이는 글자 · 빈칸 · 대소문자를 무시 */
const norm=s=>{ s=String(s||''); try{ s=s.normalize('NFC'); }catch(e){} return s.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g,'').replace(/\s+/g,'').toLowerCase(); };
/* 프로필 찾기 열쇠: 위에 더해 이름을 감싼 꾸밈(**이름** · [이름] · 「이름」 · 이름: · 이름 |)도 뗀다 */
const nameKey=s=>norm(s).replace(/^[*_~\[(（「『【〔<《"'“‘■]+/,'').replace(/[*_~\])）」』】〕>》"'”’:：|｜]+$/,'');
function matchName(s,known,exact){
  const k=nameKey(s); if(!k) return null;
  const all=known.map(c=>[c,[c.name].concat(c.aliases||[]).map(nameKey).filter(Boolean)]);
  /* 같은 이름(다른 이름 포함)이 있으면 언제나 그 프로필 — 앞쪽 프로필의 ‘~님 · ~이’ 꼴 짐작보다 먼저 */
  for(let i=0;i<all.length;i++) if(all[i][1].indexOf(k)>=0) return all[i][0];
  if(exact) return null;
  for(let i=0;i<all.length;i++){
    const names=all[i][1];
    for(let j=0;j<names.length;j++) if(names[j].length>=2&&k.indexOf(names[j])===0&&k.length-names[j].length<=2) return all[i][0];   /* 성지후님, 정현이 */
  }
  return null;
}
/* 화자 짐작(앞뒤 지문의 낱말로 화자 고르기)은 뺐다 — 대사 앞(위)에 붙은 이름 · 예시로 배운 읽는 방법으로만 나눈다 */

/* ---------- HTML ---------- */
function sanitizeHtml(src,scope,opt){
  opt=opt||{};
  const d=new DOMParser().parseFromString('<!doctype html><html><head></head><body>'+src+'</body></html>','text/html');
  let css='';
  $$('style',d).forEach(function(s){ css+=scopeCss(s.textContent,'.'+scope)+'\n'; s.remove(); });
  $$('script,iframe,object,embed,link,meta,base,noscript,template,form,input,textarea,select,button,frame,frameset,applet',d).forEach(n=>n.remove());
  $$('*',d.body).forEach(function(n){
    Array.prototype.slice.call(n.attributes).forEach(function(a){
      const nm=a.name.toLowerCase(), v=a.value;
      if(nm.indexOf('on')===0||nm==='srcdoc'||nm==='formaction') n.removeAttribute(a.name);
      else if((nm==='href'||nm==='src'||nm==='xlink:href')&&/^\s*javascript:/i.test(v)) n.removeAttribute(a.name);
      else if(nm==='style'&&/expression\(|javascript:|position\s*:\s*fixed/i.test(v)) n.setAttribute('style',v.replace(/position\s*:\s*fixed/ig,'position:absolute'));
    });
    if(n.tagName==='DETAILS'&&opt.detailsOpen) n.setAttribute('open','');
    if(n.tagName==='A') n.removeAttribute('href');
  });
  return {html:d.body.innerHTML,css:css};
}
function scopeCss(css,scope){
  try{
    const sh=new CSSStyleSheet(); sh.replaceSync(css.replace(/@import[^;]+;/g,''));
    return Array.prototype.map.call(sh.cssRules,r=>scopeRule(r,scope)).join('\n');
  }catch(e){ return ''; }
}
function scopeRule(r,scope){
  if(r.type===1){
    const sel=r.selectorText.split(',').map(function(s){
      s=s.trim().replace(/^(html|body|:root)(\s+|$)/,'').replace(/^(html|body)\b/,'');
      return s?scope+' '+s:scope;
    }).join(',');
    return sel+'{'+r.style.cssText+'}';
  }
  if(r.type===4) return '@media '+r.conditionText+'{'+Array.prototype.map.call(r.cssRules,x=>scopeRule(x,scope)).join('')+'}';
  if(r.type===7||r.type===5) return r.cssText;
  return '';
}
/* HTML → 표시 글 (지문 = *…*, 굵게 = **…**) — 형식 '글'을 골랐을 때 HTML 을 풀어 읽는다 */
function htmlToMarked(html){
  const d=new DOMParser().parseFromString('<body>'+html+'</body>','text/html');
  $$('script,style,template',d).forEach(n=>n.remove());
  let out='';
  /* 줄바꿈을 글자 그대로 두는 곳(<pre>, white-space: pre · pre-wrap · pre-line · break-spaces) 안의 줄바꿈은 지킨다 */
  const PRE_WS=/white-space\s*:\s*(pre|pre-wrap|pre-line|break-spaces)\b/i;
  (function walk(n,pre){
    if(n.nodeType===3){ out+=pre?n.nodeValue.replace(/\r\n?/g,'\n').replace(/[ \t\f\v]+/g,' '):n.nodeValue.replace(/\s+/g,' '); return; }
    if(n.nodeType!==1) return;
    const tg=n.tagName;
    pre=pre||tg==='PRE'||PRE_WS.test(n.getAttribute('style')||'');
    const kid=c=>walk(c,pre);
    if(tg==='BR'){ out+='\n'; return; }
    const block=/^(P|DIV|LI|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR|DETAILS|SUMMARY|UL|OL|TABLE|HR)$/.test(tg);
    const kind=(n.getAttribute('data-kind')||'').toLowerCase();
    if(block&&out&&!/\n$/.test(out)) out+='\n';
    if(tg==='HR'){ out+='---\n'; return; }
    const it=tg==='EM'||tg==='I'||/scene|narration/.test(kind);
    const bd=(tg==='B'||tg==='STRONG');
    if(it||bd){
      /* 안쪽 글만 감싼다: 빈 칸은 표시 없이, 줄마다 따로 (표시가 문단 경계를 넘지 않게) */
      const save=out; out='';
      Array.prototype.forEach.call(n.childNodes,kid);
      const inner=out, a=it?'*':'', z=a;   /* 굵게는 표시하지 않는다 (예전과 같이) */
      out=save+inner.split('\n').map(function(l){ const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(l); return m[2]?m[1]+a+m[2]+z+m[3]:l; }).join('\n');
    }
    else Array.prototype.forEach.call(n.childNodes,kid);
    if(block&&!/\n$/.test(out)) out+='\n';
    if(/rofan-block/.test(n.className||'')) out+='\n';
  })(d.body,false);
  /* 띄어 붙은 기울임(*a* *b*)은 하나로 — 줄은 넘지 않는다 */
  return out.replace(/(?<!\*)\*([ \t]+)\*(?!\*)/g,'$1').replace(/\n{3,}/g,'\n\n').trim();
}

/* ---------- 채팅 · 메모 헤더 ---------- */
function bracketSegs(block){
  const out=[]; let d=0,start=-1;
  for(let i=0;i<block.length;i++){
    const c=block[i];
    if(c==='['){ if(d===0) start=i+1; d++; }
    else if(c===']'){ d--; if(d===0&&start>=0){ out.push(block.slice(start,i)); start=-1; } if(d<0) d=0; }
  }
  if(d>0&&start>=0) out.push(block.slice(start));
  return out.map(t=>t.replace(/^\n+|\n+$/g,'')).filter(t=>t.trim()!=='');
}
function splitNames(v){ return String(v||'').split(/\s*[,،、;]\s*|\s+및\s+|\s+와\s+|\s+과\s+|\s+and\s+/i).map(x=>x.trim()).filter(Boolean); }
const LB_FROM=/^\s*(?:(?:보낸\s*(?:사람|이|분)|발신\s*(?:자|인)|송신\s*(?:자|인)|작성자|sender)\s*(?:[:：]|\s|$)|(?:발신|송신|from)\s*(?:[:：]|$))/i;
const LB_TIME=/^\s*(?:(?:발신\s*(?:시간|시각|일시)|보낸\s*(?:시간|시각|날짜)|받은\s*(?:시간|시각)|전송\s*(?:시간|시각)|수신\s*(?:시간|시각)|작성\s*(?:시간|시각|일시))\s*(?:[:：]|\s|$)|(?:시간|시각|일시|날짜|time|date)\s*(?:[:：]|$))/i;
const LB_TO=/^\s*(?:(?:받는\s*(?:사람|이|분|곳)|받은\s*(?:사람|이)|수신\s*(?:자|인)|recipient)\s*(?:[:：]|\s|$)|(?:수신|to)\s*(?:[:：]|$))/i;
const LB_TITLE=/^\s*(?:(?:메모\s*제목|제목|타이틀|표제|subject)\s*(?:[:：]|\s|$)|(?:title)\s*(?:[:：]|$))/i;
const LB_ANY=[LB_FROM,LB_TIME,LB_TO,LB_TITLE];
function stripLab(s,re){ const v=String(s==null?'':s); return (re&&re.test(v)?v.replace(re,''):v).replace(/^\s*[:：]\s*/,'').trim(); }
function hasLab(s){ return LB_ANY.some(r=>r.test(s)); }
function isTimeish(s){ return /\d{1,2}\s*[:：]\s*\d{2}/.test(s)||/(오전|오후|AM|PM)\s*\d/i.test(s); }
function isDateish(s){ return /\d{1,2}\s*[\/.\-]\s*\d{1,2}/.test(s)||/\d{1,2}\s*월\s*\d{1,2}/.test(s)||/\d{4}\s*[.\-\/]\s*\d{1,2}/.test(s)||/\d{1,2}\s*월/.test(s); }
function isWhenish(s){ return isTimeish(s)||isDateish(s); }
/* 머리줄 <이름 / 시간 …> — 글 속 HTML 태그(<span style="…"> 등)는 머리줄이 아님 (줄이 갈려 줄 간격이 튀었다) */
const HTML_TAG_RE=/^\/?\s*([a-zA-Z][\w-]*)(\s+[\w:-]+(\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?)*\s*\/?$/;
const HTML_TAG_OK=/^(b|strong|i|em|u|s|del|strike|small|big|sub|sup|mark|br|span|font|ruby|rt|rp|div|p|a|img|hr|h[1-6]|ul|ol|li|table|tr|td|th|tbody|thead|blockquote|pre|code|details|summary|section|article|header|footer|figure|figcaption|center|q|abbr|cite|label|wbr|ins)$/i;
function headInner(L){ const m=/^\s*<\s*([^<>]*?)\s*>\s*$/.exec(String(L==null?'':L)); if(!m) return null; const t=HTML_TAG_RE.exec(m[1]); if(t&&HTML_TAG_OK.test(t[1])) return null; return m[1]; }
function headFields(inner){
  const raw=String(inner==null?'':inner).split('/'), out=[raw[0]];
  for(let i=1;i<raw.length;i++){
    const prev=out[out.length-1];
    if(/(?:^|[\s:：,([\/])\d{1,4}\s*$/.test(prev)&&/^\s*\d{1,2}(?!\d)/.test(raw[i])&&!/^\s*\d{1,2}\s*[:：]\s*\d{2}/.test(raw[i])) out[out.length-1]=prev+'/'+raw[i];
    else out.push(raw[i]);
  }
  return out.map(x=>x.trim());
}
function chatSlots(f){
  const n=f.length, idx={who:-1,time:-1,to:-1};
  for(let i=0;i<n;i++){
    if(idx.who<0&&LB_FROM.test(f[i])) idx.who=i;
    if(idx.time<0&&LB_TIME.test(f[i])) idx.time=i;
    if(idx.to<0&&LB_TO.test(f[i])) idx.to=i;
  }
  const taken=[idx.who,idx.time,idx.to].filter(i=>i>=0);
  const free=[]; for(let i=0;i<n;i++) if(taken.indexOf(i)<0) free.push(i);
  if(idx.who<0&&idx.time<0&&idx.to<0){
    if(n>=3){ idx.who=0; idx.time=1; idx.to=2; }
    else if(n===2){ idx.who=0; if(isWhenish(f[1])) idx.time=1; else idx.to=1; }
    return idx;
  }
  ['who','time','to'].forEach(function(k){
    if(idx[k]>=0) return;
    for(let i=0;i<free.length;i++){
      const c=free[i];
      if(k==='time'&&!isWhenish(f[c])&&free.length>1) continue;
      if(k!=='time'&&isWhenish(f[c])&&!hasLab(f[c])&&free.length>1) continue;
      idx[k]=c; free.splice(i,1); return;
    }
  });
  return idx;
}
function chatHead(L){
  const inner=headInner(L);
  if(inner==null||inner==='') return null;
  let f=headFields(inner);
  if(f.length<2) return null;
  if(f.length>3&&!f.some(hasLab)) f=[f[0],f.slice(1,-1).join(' '),f[f.length-1]];
  const named=f.some(x=>LB_FROM.test(x)||LB_TO.test(x));
  if(!named&&(f.some(x=>LB_TITLE.test(x))||isWhenish(f[0]))) return null;
  const idx=chatSlots(f);
  const who=idx.who>=0?stripLab(f[idx.who],LB_FROM):'';
  const time=idx.time>=0?stripLab(f[idx.time],LB_TIME):'';
  let to=idx.to>=0?stripLab(f[idx.to],LB_TO):'';
  if(!who) return null;
  let mis='';
  const mm=/^([\s\S]*?)\s*[（(]\s*(?:본래|원래|실제|진짜)?\s*(?:보내려\s*한?|보낼)?\s*사람\s*[:：]?\s*([\s\S]*?)\s*[）)]\s*$/.exec(to);
  if(mm){ to=mm[1].trim(); mis=mm[2].trim(); }
  return {who:who,time:time,to:to,tos:splitNames(to),mis:mis};
}
function memoHead(L){
  const inner=headInner(L);
  if(inner==null||inner===''||inner.length>90) return null;
  const f=headFields(inner);
  if(f.some(x=>LB_FROM.test(x)||LB_TO.test(x))) return null;
  if(f.length>=3&&chatHead(L)) return null;
  let wi=-1,ti=-1;
  for(let i=0;i<f.length;i++){ if(wi<0&&LB_TIME.test(f[i])) wi=i; if(ti<0&&LB_TITLE.test(f[i])) ti=i; }
  if(wi<0) for(let i=0;i<f.length;i++) if(i!==ti&&isWhenish(f[i])){ wi=i; break; }
  if(ti<0) for(let i=f.length-1;i>=0;i--) if(i!==wi&&f[i]){ ti=i; break; }
  let when=wi>=0?stripLab(f[wi],LB_TIME):'';
  let tag=ti>=0?stripLab(f[ti],LB_TITLE):'';
  if(wi>=0&&ti!==wi+1&&f.length>2&&isDateish(f[wi])&&f[wi+1]&&isTimeish(f[wi+1])&&wi+1!==ti) when=when+' '+stripLab(f[wi+1],LB_TIME);
  if(wi===ti) tag='';
  if(!when&&!f.some(hasLab)) return null;
  if(/^(제목\s*없음|없음|무제|없다|-|—)$/.test(tag)) tag='';
  return {when:when,tag:tag};
}
function memoDate(s){
  s=String(s||''); const out={mo:0,dy:0,hh:-1,mi:0};
  let m=/(\d{4})[.\-\/]\s*(\d{1,2})[.\-\/]\s*(\d{1,2})/.exec(s);
  if(m){ out.mo=+m[2]; out.dy=+m[3]; }
  else{ m=/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})/.exec(s); if(m){ out.mo=+m[1]; out.dy=+m[2]; } else { m=/(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(s); if(m){ out.mo=+m[1]; out.dy=+m[2]; } } }
  const t=/(\d{1,2})\s*[:：]\s*(\d{2})/.exec(s);
  if(t){ out.hh=+t[1]; out.mi=+t[2]; if(/오후|PM/i.test(s)&&out.hh<12) out.hh+=12; if(/오전|AM/i.test(s)&&out.hh===12) out.hh=0; }
  return out;
}
function memoWhenLabel(w){
  const n=memoDate(w); if(!n.mo) return w||'';
  const tm=n.hh<0?'':' '+(n.hh<12?'오전 ':'오후 ')+(n.hh%12===0?12:n.hh%12)+':'+('0'+n.mi).slice(-2);
  return n.mo+'월 '+n.dy+'일'+tm;
}

/* ---------- 본체 ---------- */
/* 앱에서 긁어 오며 줄이 합쳐진 채팅 · 메모: 한 줄에 머리(<보낸 사람 / 발신시간 … >)와 내용이 붙어 있으면 머리를 제 줄로 떼어 낸다.
   <b> 같은 꾸밈 태그는 머리가 아니라 그대로 둔다 */
function splitHeads(raw){
  if(raw.indexOf('<')<0) return raw;
  return raw.split('\n').map(function(L){
    if(L.indexOf('<')<0||headInner(L)!=null) return L;
    const re=/<[^<>\n]*>/g, parts=[]; let m, last=0;
    while((m=re.exec(L))){
      const h=m[0]; if(!(chatHead(h)||memoHead(h))) continue;
      const before=L.slice(last,m.index).trim(); if(before) parts.push(before);
      parts.push(h); last=m.index+h.length;
    }
    if(!parts.length) return L;
    const rest=L.slice(last).trim(); if(rest) parts.push(rest);
    return parts.join('\n');
  }).join('\n');
}
function detectFmt(raw){
  if(/data-rofan-export|class=["']rofan-block/.test(raw)) return 'rofan';
  const lines=raw.split('\n');
  let ch=0,mm=0;
  for(let i=0;i<lines.length&&i<4000;i++){ if(chatHead(lines[i])) ch++; else if(memoHead(lines[i])) mm++; }
  if(ch>=1) return 'chat';
  if(mm>=1) return 'memo';
  return 'text';
}
function makeKeys(blocks){
  const seen={};
  blocks.forEach(function(b){
    const base=b.type+':'+hash((b.who||'')+'|'+(b.text||b.html||b.title||'')+'|'+(b.time||''));
    seen[base]=(seen[base]||0)+1;
    b.key=base+(seen[base]>1?'_'+seen[base]:'');
  });
  return blocks;
}

/* opt: {fmt, split:'line'|'blank', mode:'auto'|'quote'|'asterisk'|'none', thought, details, ooc, known:[chars], rules:[예시로 배운 읽는 방법]} */
/* 줄글로 간주(내용 칸의 켬/끔): 대사 · 지문 · 화자를 가르지 않고 글 그대로 — 줄마다 문단(빈 줄은 문단 사이),
   별표(*)만 걷는다. 이름 · 따옴표 · 뜻풀이 · OOC 걷기 같은 읽기는 하지 않는다 */
function parseProse(raw,opt){
  let s=String(raw||'');
  if(/data-rofan-export|class=["']rofan-block/.test(s)||(/^\s*</.test(s)&&/<\/(p|div|span|em|br)\b/i.test(s))) s=htmlToMarked(s);
  s=s.replace(/\*+/g,'');
  const blocks=[]; let gap=false;
  s.split('\n').forEach(function(L){
    const t=L.trim();
    if(!t){ gap=blocks.length>0; return; }
    blocks.push({type:'p',kind:'x',who:'',text:t,segs:[{k:'x',s:t}],gap:gap,explicit:false,lead:''}); gap=false;
  });
  return {fmt:'text',mode:'none',prose:true,blocks:makeKeys(blocks),names:[]};
}
function parseDoc(raw,opt){
  opt=opt||{};
  raw=String(raw||'').replace(/\r\n?/g,'\n').replace(/ /g,' ').replace(INVIS_RE,'').replace(BLANK_IN,'');
  if(opt.prose) return parseProse(raw,opt);   /* 줄글로 간주 */
  if(opt.fmt!=='html') raw=splitHeads(raw);
  let fmt=opt.fmt&&opt.fmt!=='auto'?opt.fmt:detectFmt(raw);
  const known=opt.known||[];
  if(fmt==='rofan'){ raw=htmlToMarked(raw); fmt='text'; }
  if(opt.fmt==='text'&&/^\s*</.test(raw)&&/<\/(p|div|span|em)>/i.test(raw)) raw=htmlToMarked(raw);
  if(fmt==='html') return {fmt:'html',mode:'none',blocks:makeKeys([htmlBlock(raw,opt)]),names:[]};
  const src=stripNoise(raw,opt);
  if(fmt==='chat') return parseChatDoc(src,opt);
  if(fmt==='memo') return parseMemoDoc(src,opt);
  return parseTextDoc(src,opt,known);
}
function htmlBlock(html,opt){
  const scope='mmh'+hash(html).slice(0,6);
  const s=sanitizeHtml(html,scope,{detailsOpen:opt.details==='open'});
  return {type:'html',kind:'x',html:s.html,css:s.css,scope:scope,text:'',who:''};
}
function parseTextDoc(src,opt,known){
  src=balanceStars(src);
  const mode=opt.mode&&opt.mode!=='auto'?opt.mode:detectMode(src);
  const lines=src.split('\n');
  const seps=learnSeps(lines,known,opt.seps);
  const blocks=[];
  /* 화자 처리 제거(문단별 줄글 간주): 고른 줄은 이름 · 따옴표를 가르지 않고 글 그대로 한 문단.
     어느 줄에서 나온 문단인지(src) 적어 두어 고를 때 그 줄을 기억한다 */
  const plainSet=new Set((opt.plain||[]).map(x=>String(x).trim()));
  let curL='';
  const push0=blocks.push;
  blocks.push=function(b){ if(b&&b.src==null) b.src=curL; return push0.call(this,b); };
  let gap=false,label='',once='',onceN='',onceL='';
  /* 예시로 배운 읽는 방법: rWho = 이름 줄 다음 대사가 이어지는 동안의 화자, rLast = 그 꼴로 읽은 마지막 대사(뒤 해석 줄을 붙일 자리) */
  const rules=(opt.rules||[]).filter(r=>r&&r.head);
  let rWho='',rRule=null,rLead='',rLast=null,rLastRule=null;
  const nextLine=i=>{ for(let j=i+1;j<lines.length;j++){ if(lines[j].trim()) return lines[j]; } return ''; };
  for(let i=0;i<lines.length;i++){
    const L=lines[i];
    if(!L.trim()){ gap=blocks.length>0; rWho=''; continue; }
    const tL=L.trim(); curL=tL;
    if(plainSet.size&&plainSet.has(tL)){
      const t=tL.replace(/\*+/g,'').trim();
      if(t) blocks.push({type:'p',kind:'x',who:'',text:t,segs:[{k:'x',s:t}],gap:gap,explicit:true,lead:'',plain:true});
      gap=false; label=''; once=''; onceN=''; rWho=''; rLast=null; continue;
    }
    /* HTML 덩어리 */
    if(BLOCK_TAGS.test(tL)){
      let buf=[L],depth=tagDepth(L),j=i;
      while(depth>0&&j+1<lines.length){ j++; buf.push(lines[j]); depth+=tagDepth(lines[j]); }
      i=j;
      const b=htmlBlock(buf.join('\n'),opt); b.gap=gap; gap=false; blocks.push(b); continue;
    }
    if(/^\s*(-{3,}|\*{3,}|_{3,}|={3,}|ㅡ{3,}|(\*\s*){3,}|(-\s*){3,}|[～~]{3,}|[◇◆·•∙○●]{3,})\s*$/.test(L)){
      blocks.push({type:'hr',kind:'x',text:tL,gap:gap}); gap=false; label=''; continue;
    }
    let m=/^\s*(#{1,3})\s+(.+)$/.exec(L);
    if(m&&opt.md!=='raw'){ blocks.push({type:'hd',kind:'x',text:m[2],lv:m[1].length,gap:gap}); gap=false; continue; }
    let rh=null;
    if(rules.length){
      /* 배운 꼴로 읽은 대사 바로 뒤의 해석 줄 */
      const pb0=blocks[blocks.length-1];
      if(rLast&&pb0===rLast&&!pb0.gloss){ const g=ruleGloss(L,rLastRule,pb0.text); if(g){ pb0.gloss=g; gap=false; rWho=''; rLast=null; continue; } }
      if(!rWho){
        rh=ruleHead(L,rules,nextLine(i));
        if(rh&&rh.line){ rWho=rh.who; rRule=rh.rule; rLead=tL.replace(/\*\*/g,'').trim(); onceN=''; once=''; continue; }
      }
    }
    if(!rh&&!rWho){
      /* 하킴 |  ← 이름만 따로 한 줄, 다음 줄이 대사 */
      const ns=nameSepLine(L);
      if(ns&&DLG_START.test(nextLine(i))){ onceN=ns; onceL=tL.replace(/\*\*/g,'').trim(); continue; }
      const lb=labelOf(L,known);
      if(lb){ label=lb; continue; }
      /* 이름만 있는 줄 다음 줄이 ‘: 대사’ — 그 한 줄의 화자 */
      const nl=nameLine(L);
      if(nl&&LEAD_SEP.test(nextLine(i))&&!LEAD_SEP.test(L)){ once=nl; continue; }
    }
    let who='',text=L,explicit=false,lead='',byRule=null;
    if(rh){
      who=rh.who; text=rh.rest; explicit=true; byRule=rh.rule; once=''; onceN='';
      lead=L.slice(0,Math.max(0,L.length-rh.rest.length)).replace(/\*\*/g,'').trim();
      rWho=quoteOpen(text)?who:''; rRule=rh.rule; rLead='';   /* 안 닫힌 대사는 다음 줄로 이어진다 */
    }
    else if(rWho){
      who=rWho; explicit=true; byRule=rRule; lead=rLead; rLead='';
      /* 이름 줄 아래 대사: 안 닫혔거나 다음 줄도 대사로 시작하면 같은 사람 */
      if(!quoteOpen(text)&&!(rRule&&rRule.head==='line'&&DLG_START.test(nextLine(i)))) rWho='';
    }
    else if(once&&LEAD_SEP.test(L)){ who=once; text=L.replace(LEAD_SEP,''); explicit=true; lead=once+' :'; once=''; }
    else if(onceN){ who=onceN; explicit=true; lead=onceL; onceN=''; once=''; }
    else{
      once='';
      const sp=speakerOf(L,known,seps);
      if(sp){ who=sp.who; text=sp.rest; explicit=true; lead=L.slice(0,Math.max(0,L.length-sp.rest.length)).replace(/\*\*/g,'').trim(); }
      else if(label) who=label;
    }
    /* 외국어 대사 바로 뒤 한국어 뜻풀이는 그 대사에 붙인다 */
    const pb=blocks[blocks.length-1];
    if(pb&&pb.type==='p'&&pb.kind==='d'&&!pb.gloss&&!explicit&&foreignFor(pb.text,L)){
      const g=glossOf(pb.text,L,!scriptMix(pb.text).foreign);
      if(g){ pb.gloss=g; gap=false; continue; }
    }
    if(pb&&pb.type==='p'&&!pb.gloss&&!pb.plain&&(explicit?pb.explicit&&who===pb.who:pb.kind!=='d')){
      const g=parenGloss(pb.text,text,explicit);
      if(g){ pb.gloss=g; gap=false; rLast=null; continue; }
    }
    /* 외국어 대사 바로 뒤 같은 줄 괄호 속 한국어 뜻풀이:  "English…" (한국어…) → 대사 + 뜻풀이(다음 줄 뜻풀이와 같게) */
    let gl0=null;
    { const gm=/^(\s*[“"「『‘'«][\s\S]*[”"」』’'»])\s*[(（]([^()（）]+)[)）]\s*$/.exec(text);
      if(gm){ const a=scriptMix(gm[1]), b=scriptMix(gm[2]);
        if((a.foreign||(a.fo>=1&&a.ko===0))&&(b.korean||(b.ko>=1&&b.fo===0))){ text=gm[1].trim(); gl0=gm[2].trim(); } } }
    let segs=segment(text,mode,opt);
    if(!explicit&&mode!=='none'&&statusLine(text)) segs=[{k:'n',s:text}];   /* 상태줄은 지문처럼 */
    /* '이름: 대사' 처럼 화자가 분명한데 따옴표가 없으면 그 줄은 대사다 */
    if(explicit&&mode!=='none'&&!segs.some(g=>g.k==='d'||g.k==='t')&&!/^\s*\*[^*]/.test(text)) segs=segs.map(g=>({k:'d',s:g.s}));
    const kind=lineKind(segs,explicit&&!/^\s*\*[^*]/.test(text));
    /* [1.13.39] 이름표 줄(■ 이름)로만 정해진 화자는 *…* 지문에 붙이지 않는다 — 사용자: 로판에서 지문 긁어오니까 대사 말고 지문까지 화자가 방 char 이름으로 뜬다.
       이름표는 그 아래 대사 · 따옴표 없는 줄(내 응답의 줄글) · 지문 섞인 대사를 그 사람 말로 놓기 위한 것 — 별표로 감싼 지문은 누구 말도 아니다 */
    if(!explicit&&who&&kind==='n'&&/^\s*\*[^*]/.test(text)) who='';
    const nb={type:'p',kind:kind,who:who,text:text,segs:segs,gap:gap,explicit:explicit,lead:lead};
    if(gl0) nb.gloss=gl0;
    blocks.push(nb);
    if(byRule){ rLast=nb; rLastRule=byRule; } else rLast=null;
    gap=false;
  }
  /* 문단 모으기: 빈 줄 사이를 한 덩어리로 */
  let out=blocks;
  if(opt.split==='blank'){
    out=[];
    blocks.forEach(function(b){
      const L=out[out.length-1];
      if(L&&b.type==='p'&&L.type==='p'&&!b.gap&&!b.explicit&&!L.plain&&(b.who===L.who)){
        L.text+='\n'+b.text; L.segs=L.segs.concat([{k:L.segs.length?L.segs[L.segs.length-1].k:'n',s:'\n'}],b.segs);
        if(L.kind!==b.kind) L.kind=L.kind==='d'||b.kind==='d'?'d':L.kind;
        return;
      }
      out.push(b);
    });
  }
  const names=[];
  out.forEach(b=>{ if(b.who&&names.indexOf(b.who)<0) names.push(b.who); });
  return {fmt:'text',mode:mode,blocks:makeKeys(out),names:names,newSeps:seps.fresh||[]};
}
function tagDepth(line){
  let d=0; const re=/<\s*(\/)?\s*([a-zA-Z][\w-]*)([^<>]*?)(\/)?\s*>/g; let m;
  while((m=re.exec(line))){ if(VOID_TAGS.test(m[2])||m[4]) continue; d+=m[1]?-1:1; }
  return d;
}
function parseChatDoc(src,opt){
  const lines=src.split('\n'), groups=[];
  let cur=null,buf=[],pre=[];
  function flush(){
    if(!cur) return;
    const segs=bracketSegs(buf.join('\n'));
    cur.msgs=segs.length?segs:buf.join('\n').split('\n').map(t=>t.trim()).filter(Boolean);
    if(cur.msgs.length) groups.push(cur);
    cur=null; buf=[];
  }
  lines.forEach(function(L){
    const h=chatHead(L);
    if(h){ flush(); cur=h; return; }
    if(cur) buf.push(L); else if(L.trim()) pre.push(L.trim());
  });
  flush();
  const seen={}, blocks=[], rooms={};
  let room=-1, rk='';
  groups.forEach(function(g){
    const all=[g.who].concat(g.tos.length?g.tos:[g.to]).filter(Boolean);
    const uniq=all.filter((n,i)=>all.indexOf(n)===i);
    const key=uniq.slice().sort().join('|');
    if(rooms[key]==null) rooms[key]={i:Object.keys(rooms).length,names:uniq};
    uniq.forEach(n=>{ seen[n]=(seen[n]||0)+1; });
    g.msgs.forEach(function(t,bi){
      blocks.push({type:'chat',kind:'d',who:g.who,to:g.to,time:g.time,mis:bi===0?g.mis:'',text:t,room:rooms[key].i,roomNames:rooms[key].names});
    });
  });
  /* 나(오른쪽): 가장 많이 받은 사람 — 1:1 에서 상대(캐릭터)가 보내고 내가 받는 꼴이 흔하다.
     같으면 첫 메시지를 받은 사람, 받는 사람이 없는 글이면 가장 자주 나온 사람 */
  const recv={}; groups.forEach(g=>{ (g.tos.length?g.tos:[g.to]).filter(Boolean).forEach(n=>{ if(n!==g.who) recv[n]=(recv[n]||0)+1; }); });
  let me='',best=-1;
  const first=groups.length?((groups[0].tos.length?groups[0].tos:[groups[0].to]).filter(Boolean)[0]||''):'';
  Object.keys(recv).forEach(k=>{ if(recv[k]>best||(recv[k]===best&&k===first)){ best=recv[k]; me=k; } });
  if(!me){ best=-1; Object.keys(seen).forEach(k=>{ if(seen[k]>best){ best=seen[k]; me=k; } }); }
  pre.forEach((t,i)=>blocks.splice(i,0,{type:'chat',kind:'n',who:'',text:t,room:0,sys:true}));
  return {fmt:'chat',mode:'quote',blocks:makeKeys(blocks),names:Object.keys(seen),me:me};
}
function parseMemoDoc(src,opt){
  const lines=src.split('\n'), notes=[];
  let cur=null,buf=[];
  function flush(){
    if(!cur) return;
    const body=buf.join('\n').replace(/^\n+|\n+$/g,'');
    if(body.trim()||cur.tag){
      const bl=body.split('\n'); let ti=-1;
      for(let i=0;i<bl.length;i++) if(bl[i].trim()){ ti=i; break; }
      const raw=ti>=0?bl[ti].trim():'';
      const bold=raw&&(/^\*\*([\s\S]+)\*\*$/.exec(raw)||/^<\s*(?:b|strong)\s*>([\s\S]+)<\s*\/\s*(?:b|strong)\s*>$/i.exec(raw));
      let title='',rest=body;
      if(bold){ title=bold[1].trim(); rest=bl.slice(ti+1).join('\n').replace(/^\n+/,''); }
      else if(cur.tag){ title=cur.tag; cur.tag=''; }
      else if(ti>=0){ title=raw; rest=bl.slice(ti+1).join('\n').replace(/^\n+/,''); }
      notes.push({type:'memo',kind:'x',when:cur.when,tag:cur.tag,title:title,text:rest});
    }
    cur=null; buf=[];
  }
  lines.forEach(function(L){
    const h=memoHead(L);
    if(!h&&chatHead(L)) return;
    if(h){ flush(); cur={when:h.when,tag:h.tag}; return; }
    if(cur) buf.push(L); else if(L.trim()){ cur={when:'',tag:''}; buf.push(L); }
  });
  flush();
  return {fmt:'memo',mode:'none',blocks:makeKeys(notes),names:[]};
}

/* ---------- 줄 안의 글 → HTML (따옴표 · * # 기호 · 허용된 태그) ---------- */
const QSTYLE={curly:['“','”'],straight:['"','"'],corner:['「','」'],dcorner:['『','』']};
const TSTYLE={curly:['‘','’'],straight:["'","'"],corner:['「','」'],dcorner:['『','』']};
function requote(s,k,style,add){ return requoteParts(s,k,style,add).join(''); }
/* -> [앞 공백, 여는 따옴표, 본문, 닫는 따옴표, 뒤 공백] — 따옴표는 따로 (형광펜 자리를 셀 때 빼려고) */
function requoteParts(s,k,style,add){
  const pairs=k==='t'?THOUGHT_PAIRS:QUOTE_PAIRS;
  const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  let body=m[2], had=null;
  for(let i=0;i<pairs.length;i++){
    if(body.length>=2&&body[0]===pairs[i][0]&&body[body.length-1]===pairs[i][1]){ body=body.slice(1,-1); had=pairs[i]; break; }
  }
  const P=(a,b)=>[m[1],a,body,b,m[3]], keep=()=>had?P(had[0],had[1]):P('','');
  if(!style||style==='keep') return keep();
  if(style==='none') return P('','');
  /* 있는 따옴표는 그대로, 없으면 " " 를 붙인다 */
  if(style==='addkeep') return had||!worthQuoting(body)?keep():P('"','"');
  if(!had&&(!add||!worthQuoting(body))) return keep();
  const q=(k==='t'?TSTYLE:QSTYLE)[style]; if(!q) return keep();
  return P(q[0],q[1]);
}
/* 이모지 · 기호 · 태그만 있는 줄에는 따옴표를 붙이지 않는다 */
function worthQuoting(t){
  const s=t.replace(/<[^<>]*>/g,'').replace(/\p{Extended_Pictographic}/gu,'').replace(/[‍︎️]/g,'').trim();
  if(!s) return false;
  return /[\p{L}\p{N}]/u.test(s);
}
function inlineHtml(src,md){
  md=md||{};
  const toks=[], parts=[];
  String(src).split(/(<\/?[a-zA-Z][^<>]*>)/).forEach(function(p,i){
    if(i%2===0){ parts.push(esc(p)); return; }
    const m=/^<\s*(\/)?\s*([a-zA-Z][\w-]*)([^<>]*)>$/.exec(p);
    if(!m||!INLINE_OK.test(m[2])){ parts.push(esc(p)); return; }
    const tag=m[2].toLowerCase();
    let t;
    if(m[1]) t='</'+(tag==='font'?'span':tag)+'>';
    else if(tag==='br') t='\n';
    else{
      let attr='';
      const st=/style\s*=\s*(["'])([\s\S]*?)\1/i.exec(m[3]);
      if(st&&!/url\(|expression|javascript/i.test(st[2])) attr=' style="'+esc(st[2])+'"';
      if(tag==='font'){
        const c=/color\s*=\s*["']?([#\w(),.\s%]+?)["'\s>]/i.exec(m[3]+' ');
        const z=/size\s*=\s*["']?(\d)/i.exec(m[3]);
        let css='';
        if(c) css+='color:'+c[1]+';';
        if(z) css+='font-size:'+([0,.62,.8,1,1.15,1.4,1.75,2.3][+z[1]]||1)+'em;';
        t='<span style="'+esc(css)+'">';
      }else if(tag==='big') t='<span class="mm-big"'+attr+'>';
      else if(tag==='small') t='<span class="mm-small"'+attr+'>';
      else t='<'+tag+attr+'>';
    }
    if(m[1]&&(tag==='big'||tag==='small')) t='</span>';
    parts.push(''+toks.length+''); toks.push({t:t});
  });
  let s=parts.join('');
  const mode=md.mode||'style';
  if(mode!=='raw'){
    const R=[
      ['bi',/\*\*\*([^*\n][\s\S]*?)\*\*\*/g,'<b><i>$1</i></b>'],
      ['b',/\*\*([^*\n][\s\S]*?)\*\*/g,'<b>$1</b>'],
      ['i',/(^|[^*])\*([^*\s][^*\n]*?)\*(?!\*)/g,'$1<i>$2</i>'],
      ['wv',/~~~([^~\n][\s\S]*?)~~~/g,'<span class="mm-wv">$1</span>'],
      ['s',/~~([^~\n][\s\S]*?)~~/g,'<span class="mm-s">$1</span>'],
      ['u',/__([^_\n][\s\S]*?)__/g,'<span class="mm-u">$1</span>'],
      ['hl',/==([^=\n][\s\S]*?)==/g,'<span class="mm-mdhl">$1</span>']
    ];
    R.forEach(function(r){
      const k=r[0]==='bi'?'b':r[0];
      const use=mode==='style'&&md[k]!==false;
      if(r[0]==='i'&&md.noItalic) return;
      s=s.replace(r[1],use?r[2]:(r[0]==='i'?'$1$2':'$1'));
    });
  }
  s=s.replace(/(\d+)/g,(a,n)=>toks[+n].t||'');
  return s;
}
