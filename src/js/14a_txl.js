/* ============================================================
   TEXT · 옮겨 온 처리 — 채팅 HTML · MHT 읽기, 유저/캐릭터 응답 나누기, 지문/대사,
   중복 답변 · OOC · 특정 글자 검토, 꾸밈 줄 · 표 지우기, 압축(zip)
   (예전 텍스트 발췌기의 검증된 처리를 그대로 옮기고, 화면에 묶인 부분만 떼어 냈다)
   ============================================================ */
const TXL=(function(){
  const O={};                       /* 정리 옵션 — 화면 대신 여기서 읽는다 */
  const opt=k=>({get checked(){ return !!O[k]; }, get value(){ return O[k]==null?'':String(O[k]); }});
  const removeDetailsEl=opt('removeDetails');
  const removeEmptyLinesEl=opt('removeEmptyLines');
  const removeCellEmptyLinesEl=opt('removeCellEmptyLines');
  const removeHTMLEl=opt('removeHTML');
  const removeDecorEl=opt('removeDecor');
  const protectEnabledEl=opt('protectEnabled');
  const protectTokenEl=opt('protectToken');
  const quoteStyleEl=opt('quoteStyle');
  const quoteSkipEmojiEl=opt('quoteSkipEmoji');
  const quoteSkipTagsEl=opt('quoteSkipTags');
  const quoteSkipSymbolsEl=opt('quoteSkipSymbols');
  const indentOutputEl=opt('indentOutput');
  const deleteContainsEnabledEl=opt('deleteContainsEnabled');
  const deleteContainsTokenEl=opt('deleteContainsToken');
  const deleteContainsModeEl=opt('deleteContainsMode');
  const removeTablesEl=opt('removeTables');
  const oocCascadeModeEl=opt('oocCascadeMode');
  const chapterSeparatorEl=opt('chapterSeparator');
  const chapterSplitModeEl=opt('chapterSplitMode');
  let activeMode='chat', lastOwnerHintWeak=false, CRC_TABLE=null;
  let duplicateDecisions={}, oocDecisions={}, containsDecisions={};
  const EMOJI_RE = /\p{Extended_Pictographic}/u;
  const QUOTE_MARK_CHARS = "─━═―⎯﹘﹣－＿＝＊～〜⁓┄┈┉╌╍▬▭▮▯■□▪▫◆◇◈●○◎★☆✦✧✱✲❋※"
  + "【】〖〗〘〙〔〕◀▶▲▼◁▷△▽▣▤▥▦▧▨▩✓✔✗✘＃＠＄％＾＆＋";
  const RISK_TERMS = ["OOC", "시스템", "기록지", "설정", "요약", "이전 대화", "AI", "모델", "검열", "�"];

function parseRofanChatChunks(root){
  const chunks = [];
  const blocks = [];
  let chunkSeq = 0;
  let blockSeq = 0;

  const pushChunksFromElement = (el, baseOwner, baseOwnerWeak) => {
    const blockId = getElementBlockId(el) || ("b" + (blockSeq++));
    const baseKind = getElementKindHint(el);
    /* 앱이 만든 발췌 파일: 대사 블록마다 화자 표식(data-speaker)이 붙고 글에서는 「이름 |」 를 떼어 둔다 */
    const speaker = String((el.getAttribute && el.getAttribute("data-speaker")) || "").trim();
    const baseFromDetails = isInsideDetailsElement(el);
    const start = chunks.length;
    let buffer = "";
    let bufferKind = null;
    let bufferOwner = baseOwner || "";
    let bufferColor = "";
    let bufferFromTable = false;
    let bufferFromDetails = false;

    const flush = () => {
      let text = normalizeParagraphText(buffer);
      const kind = bufferKind || baseKind || "normal";
      let who = "";
      if(text && speaker && kind === "normal"){
        who = speaker;
        /* 예전 앱이 글 앞에 적어 넘긴 「이름 | 」 는 떼어 낸다(이름표로 다시 붙는다) */
        if(text.indexOf(speaker) === 0){ const m = /^\s*[|｜:：]\s*/.exec(text.slice(speaker.length)); if(m) text = text.slice(speaker.length + m[0].length); }
      }
      if(text){
        const chunk = {
          id: "c" + (chunkSeq++),
          kind,
          text,
          owner: bufferOwner || "",
          color: bufferColor || "",
          fromTable: bufferFromTable,
          fromDetails: bufferFromDetails,
          blockId
        };
        if(who) chunk.who = who;
        chunks.push(chunk);
      }
      buffer = "";
      bufferKind = null;
      bufferOwner = baseOwner || "";
      bufferColor = "";
      bufferFromTable = false;
      bufferFromDetails = false;
    };

    const addInlineText = (text, ctx) => {
      const raw = String(text || "").replace(/\r/g,"");
      if(!raw) return;
      const kind = ctx.kind || (ctx.italic ? "scene" : "normal");
      const owner = ctx.owner || ownerFromColor(ctx.color, "") || "";
      const parts = raw.split("\n");
      parts.forEach((part, idx) => {
        const normalized = part.replace(/\u00a0/g," ").replace(/[ \t]+/g," ");
        if(normalized){
          if(buffer && ((bufferKind && bufferKind !== kind) || (bufferOwner && owner && bufferOwner !== owner))) flush();
          if(!bufferKind) bufferKind = kind;
          if(!bufferOwner && owner) bufferOwner = owner;
          if(!bufferColor && ctx.color) bufferColor = ctx.color;
          buffer += normalized;
          if(ctx.fromTable) bufferFromTable = true;
          if(ctx.fromDetails) bufferFromDetails = true;
        }
        if(idx < parts.length - 1) flush();
      });
    };

    const walk = (node, ctx) => {
      if(!node) return;
      if(node.nodeType === Node.TEXT_NODE){
        addInlineText(node.nodeValue, ctx);
        return;
      }
      if(node.nodeType !== Node.ELEMENT_NODE) return;

      const childEl = node;
      if(isSkippableElement(childEl)) return;

      if(childEl.tagName === "BR"){
        flush();
        return;
      }

      const color = getInlineColor(childEl) || ctx.color || "";
      const ownerHint = getElementOwnerHint(childEl, color);
      const nextCtx = {
        italic: ctx.italic || isItalicElement(childEl),
        kind: getElementKindHint(childEl) || ctx.kind || "",
        fromTable: ctx.fromTable || isRemovableBlockElement(childEl),
        fromDetails: ctx.fromDetails || isInsideDetailsElement(childEl),
        owner: ownerHint || ctx.owner || "",
        color
      };

      const block = isBlockElement(childEl) && childEl !== el;
      if(block) flush();
      Array.from(childEl.childNodes).forEach(child => walk(child, nextCtx));
      if(block) flush();
    };

    Array.from(el.childNodes).forEach(child => walk(child, {
      italic: isItalicElement(el),
      kind: baseKind || "",
      fromTable: isRemovableBlockElement(el),
      fromDetails: baseFromDetails,
      owner: baseOwner || getElementOwnerHint(el, getInlineColor(el)) || "",
      color: getInlineColor(el) || ""
    }));
    flush();

    const blockText = chunks.slice(start).map(c => c.text).join("\n\n").trim();
    if(blockText){
      blocks.push({id:blockId, owner:baseOwner || "", ownerWeak: !!baseOwnerWeak, text:blockText, startChunk:start, endChunk:chunks.length});
    }else{
      chunks.splice(start);
    }
  };

  const semanticBlocks = collectRofanContentBlocks(root);
  if(semanticBlocks.length){
    semanticBlocks.forEach(block => pushChunksFromElement(block.el, block.owner, block.ownerWeak));
  }else{
    pushChunksFromElement(root, "", true);
  }

  const mergedBlocks = mergeRofanBlocksById(blocks, chunks);
  blocks.splice(0, blocks.length, ...mergedBlocks);
  preserveLeadingCharacterBlocks(blocks, chunks);
  const responseBlocks = normalizeResponseBlocks(blocks, chunks);
  blocks.splice(0, blocks.length, ...responseBlocks);
  return {chunks, blocks};
}

function collectRofanContentBlocks(root){
  const blocks = [];
  // 기본 대화는 p / div.mt-1로 잡히지만, MHT 저장본의 첫 캐릭터 메시지는
  // p로 감싸지지 않고 색상 span만 있는 경우가 있어 함께 후보에 넣습니다.
  // 부모 p가 이미 잡힌 span은 아래 contains 검사로 중복 제거됩니다.
  const candidates = Array.from(root.querySelectorAll('[data-owner][data-kind], .rofan-block, p, div.mt-1, span[style*="color"], div[style*="color"]'));
  // 예전에는 후보마다 '이미 담은 모든 블록'과 contains 검사를 했다(블록 n개 × 후보 n개).
  // 긴 로그(수천 문단)에서는 이 n² 비교가 페이지를 통째로 세워 버렸다.
  // querySelectorAll 은 문서 순서를 보장하므로 조상은 언제나 자손보다 먼저 온다.
  // 그래서 '아직 안이 안 끝난, 담아 둔 블록'만 스택으로 들고 있으면
  // 지금 후보가 어떤 블록 안에 있는지 스택 꼭대기만 보고 알 수 있다.
  // (반대 방향 — 나중 후보가 앞서 담은 조각을 포함하는 일 — 은 문서 순서상 없다)
  const openBlocks = [];   // 조상 사슬. 후보가 이 안에 있으면 이미 담은 블록의 내부다.
  candidates.forEach((el, index) => {
    while(openBlocks.length && !openBlocks[openBlocks.length - 1].contains(el)) openBlocks.pop();
    if(openBlocks.length) return;
    if(isSkippableElement(el) || hasSkippableAncestor(el, root)) return;
    const text = normalizeParagraphText(el.innerText || el.textContent || "");
    if(isUiOnlyText(text)) return;
    const color = getInlineColor(el);
    let owner = getElementOwnerHint(el, color);
    let ownerWeak = lastOwnerHintWeak;
    if(!owner) return;
    if(looksLikeUserPrompt(text)){ owner = "user"; ownerWeak = false; }   // 유저 프롬프트 형태는 확실한 근거다
    blocks.push({el, owner, ownerWeak, index});
    openBlocks.push(el);
  });
  return blocks;
}

function looksLikeUserPrompt(text){
  const t = String(text || "");
  if(!t.trim()) return false;
  const braces = t.match(/\{\{\s*[^}]{1,120}?\s*\}\}/g);
  if(braces && braces.some(x => !/^\{\{\s*(char|user|캐릭터|유저)\s*\}\}$/i.test(x))) return true;
  if(/^\s*[\[\(]?\s*ooc\b/i.test(t)) return true;
  return /(^|[\s\[\(>*＊\-–—·•])ooc\s*[:：\)\]]/i.test(t);
}

function mergeRofanBlocksById(blocks, chunks){
  if(!blocks || !blocks.length) return blocks || [];
  const map = new Map();
  const order = [];
  blocks.forEach(block => {
    const id = block && block.id;
    if(!id) return;
    if(!map.has(id)){
      map.set(id, {id, owner:block.owner || "", ownerWeak: block.ownerWeak !== false, text:"", startChunk:block.startChunk, endChunk:block.endChunk});
      order.push(id);
    }else{
      const cur = map.get(id);
      if(!cur.owner && block.owner) cur.owner = block.owner;
      if(block.ownerWeak === false) cur.ownerWeak = false;   // 근거 있는 판정이 하나라도 있으면 확실한 것으로 본다
      cur.startChunk = Math.min(cur.startChunk, block.startChunk);
      cur.endChunk = Math.max(cur.endChunk, block.endChunk);
    }
  });
  /* 예전에는 블록마다 chunks 전체를 filter + indexOf 로 다시 훑었다(블록 × 조각 n²).
     긴 로그에서 불러오기를 세우던 병목 중 하나다. 조각을 blockId 별로 한 번만
     묶어 두면(자리 번호도 그때 같이) 블록 쪽은 꺼내 쓰기만 하면 된다. */
  const relatedById = new Map();   // blockId → {list:[조각], positions:[자리]}
  (chunks || []).forEach((c, pos) => {
    if(!c || !c.blockId) return;
    if(!relatedById.has(c.blockId)) relatedById.set(c.blockId, {list:[], positions:[]});
    const entry = relatedById.get(c.blockId);
    entry.list.push(c); entry.positions.push(pos);
  });
  return order.map(id => {
    const b = map.get(id);
    const entry = relatedById.get(id);
    if(entry && entry.list.length){
      b.owner = b.owner || (entry.list.find(c => c.owner) || {}).owner || "";
      b.text = entry.list.map(c => c.text).filter(Boolean).join("\n\n").trim();
      b.startChunk = Math.min(...entry.positions);
      b.endChunk = Math.max(...entry.positions) + 1;
    }
    return b;
  }).filter(b => b.text);
}

function preserveLeadingCharacterBlocks(blocks, chunks){
  // 채팅방 맨 앞의 인트로/첫 답변은 캐릭터 발화인 경우가 많습니다.
  // 색상이나 구조 때문에 유저 p로 들어온 선행 블록은 첫 실제 유저 입력 전 캐릭터 블록으로 보정합니다.
  if(!blocks || !blocks.length) return;
  const firstCharacterIndex = blocks.findIndex(b => b.owner === "character");
  if(firstCharacterIndex <= 0) return;
  for(let i=0; i<firstCharacterIndex; i++){
    const block = blocks[i];
    if(block.owner !== "user") continue;
    const slice = chunks.slice(block.startChunk, block.endChunk);
    const hasCharacterColor = slice.some(c => ownerFromColor(c.color, "") === "character");
    /* 예전에는 '지문만 있는 블록'도 캐릭터로 넘겼다(allScene).
       그런데 유저가 상황 묘사로 대화를 여는 로그가 흔하다 — 그 첫 지문이 통째로
       캐릭터 것이 되어 다음 캐릭터 응답과 합쳐졌고, 화자 구분이 깨졌다.
       화자는 추측으로 뒤집으면 안 된다. 뒤집는 조건은 둘 중 하나뿐이다.
         ① 색이 캐릭터라고 말해 준다(hasCharacterColor)
         ② 애초에 근거 없이 "p 태그니까 유저" 로 찍은 것이다(ownerWeak) */
    const allScene = slice.length && slice.every(c => c.kind === "scene");
    /* 바로 뒤 블록도 '추측으로 유저' 라면, 이 지문은 그 유저 턴의 앞머리일 가능성이 크다
       (유저가 지문 한 줄을 쓰고 다음 문단에 대사를 쓴 흔한 형태).
       그런 경우까지 캐릭터로 넘기면 한 턴이 두 화자로 찢어진다. */
    const next = blocks[i + 1];
    const nextSlice = next ? chunks.slice(next.startChunk, next.endChunk) : [];
    const nextAllScene = nextSlice.length && nextSlice.every(c => c.kind === "scene");
    /* 다만 뒤 블록도 지문뿐이면 그건 인트로가 이어지는 것이므로 막지 않는다
       (막으면 인트로 첫 문단만 유저로 남는다). 뒤에 '대사'가 오는 경우만 같은 턴으로 본다. */
    const nextIsWeakUserLine = next && next.owner === "user" && next.ownerWeak !== false && !nextAllScene;
    if(hasCharacterColor || (allScene && block.ownerWeak !== false && !nextIsWeakUserLine)){
      block.owner = "character";
      slice.forEach(c => { c.owner = "character"; });
    }
  }
}

function normalizeResponseBlocks(blocks, chunks){
  if(!Array.isArray(blocks) || !blocks.length) return blocks || [];
  const sorted = blocks.slice().sort((a,b)=>(a.startChunk||0)-(b.startChunk||0));
  const grouped = [];
  let current = null;
  let seq = 0;
  const finish = () => {
    if(!current) return;
    const related = chunks.slice(current.startChunk, current.endChunk).filter(Boolean);
    current.text = related.map(c => c.text).filter(Boolean).join("\n\n").trim();
    const owners = related.map(c => c.owner).filter(Boolean);
    current.owner = current.owner || owners[0] || "";
    if(current.text) grouped.push(current);
    current = null;
  };
  sorted.forEach(block => {
    const start = Math.max(0, block.startChunk || 0);
    const end = Math.max(start, block.endChunk || start);
    const related = chunks.slice(start, end).filter(Boolean);
    const owner = block.owner || (related.find(c => c.owner) || {}).owner || "";
    const text = related.map(c => c.text).filter(Boolean).join("\n\n").trim();
    const separator = isLikelyChapterSeparatorText(text);
    const canMerge = current && !separator && owner && current.owner === owner && current.endChunk === start;
    if(!canMerge) finish();
    if(!current){
      current = {id:`rb${seq++}`, owner, text:"", startChunk:start, endChunk:end};
    }else{
      current.endChunk = Math.max(current.endChunk, end);
    }
    const id = current.id;
    for(let i=start; i<end; i++){
      if(chunks[i]) chunks[i].blockId = id;
    }
    if(separator){
      finish();
    }
  });
  finish();
  return grouped;
}

function normalizeChunkResponseBlocks(chunks){
  if(!Array.isArray(chunks) || !chunks.length) return chunks || [];
  let seq = 0;
  let currentId = "";
  let currentOwner = "";
  chunks.forEach(chunk => {
    const owner = chunk.owner || "character";
    const separator = isLikelyChapterSeparatorText(chunk.text);
    if(!currentId || separator || owner !== currentOwner){
      currentId = `md-rb${seq++}`;
      currentOwner = owner;
    }
    chunk.blockId = currentId;
    if(separator){
      currentId = "";
      currentOwner = "";
    }
  });
  return chunks;
}

function isLikelyChapterSeparatorText(text){
  const clean = String(text || "").replace(/<[^>]*>/g, "").replace(/\s+/g, "").trim();
  if(!clean) return false;
  /* "-_-" 가 하이픈·언더바 3자라 구분선으로 걸려, 한 턴이 세 블록으로 쪼개지고
     이름표가 같은 턴에 세 번 찍혔다. 이모티콘은 구분선이 아니다. */
  if(typeof isEmoticonLine === "function" && isEmoticonLine(clean)) return false;
  return /^[\-—―─━_]{3,}$/.test(clean);
}

function getElementOwnerHint(el, color){
  lastOwnerHintWeak = false;
  if(!el || el.nodeType !== 1) return "";
  const dataOwner = String(el.getAttribute("data-owner") || "").toLowerCase();
  if(/user|human|me|내|유저/.test(dataOwner)) return "user";
  if(/assistant|ai|character|bot|캐릭터/.test(dataOwner)) return "character";
  const author = String(el.getAttribute("data-author") || el.getAttribute("data-message-author") || el.getAttribute("data-role") || "").toLowerCase();
  if(/user|human|me|내|유저/.test(author)) return "user";
  if(/assistant|ai|character|bot|캐릭터/.test(author)) return "character";
  const className = String(el.className || "");

  /* ① 조상의 화자 표시. 깊이 제한이 4단이라 래퍼가 3겹만 넘어도 못 찾고
        아래 "p 태그면 유저" 추측으로 떨어졌다 — 실제 서비스 말풍선은
        행 > 정렬 > 최대폭 > 버블 > 본문 처럼 대여섯 겹이 예사다.
        문서 끝까지 올라가되 body 에서 멈춘다(전역 표시는 화자가 아니다). */
  for(let anc = el.parentElement, d = 0; anc && d < 24 && anc !== document.body; anc = anc.parentElement, d++){
    const ancOwner = String(anc.getAttribute("data-owner") || anc.getAttribute("data-author") || anc.getAttribute("data-message-author") || anc.getAttribute("data-role") || "").toLowerCase();
    if(/user|human|me|내|유저/.test(ancOwner)) return "user";
    if(/assistant|ai|character|bot|캐릭터/.test(ancOwner)) return "character";
  }

  /* ② 정렬 클래스. 좌우를 대칭으로 본다 —
        예전에는 오른쪽(유저)만 5종을 받고 왼쪽(캐릭터)은 3종뿐이라
        items-start·text-left 로 그린 캐릭터 말풍선이 유저로 흡수됐다. */
  let sawStart = false;   // 상대편(왼쪽 정렬) 표시를 봤는가
  /* 정렬 클래스가 '이 메시지'의 것인지 '전체를 감싼 레이아웃 상자'의 것인지 가른다.
     그 조상이 반대편 표시(왼쪽 정렬·mt-1 등)도 함께 품고 있으면 메시지 표시가 아니라
     컨테이너 스타일이다 — 그걸 믿으면 상자 하나가 안의 캐릭터 말풍선까지 유저로 덮는다. */
  const OTHER_SIDE = {
    user: ".justify-start,.self-start,.items-start,.mr-auto,.text-left,.text-start,.mt-1",
    character: ".justify-end,.self-end,.items-end,.ml-auto,.text-right,.text-end"
  };
  const isMessageLevel = (anc, side) => {
    try { return !anc.querySelector(OTHER_SIDE[side]); } catch(_){ return true; }
  };
  for(let anc = el, d = 0; anc && d < 24 && anc !== document.body; anc = anc.parentElement, d++){
    const c = " " + String(anc.className || "") + " ";
    if(/[\s](justify-end|self-end|items-end|ml-auto|text-right|text-end)[\s]/.test(c) && isMessageLevel(anc, "user")) return "user";
    if(/[\s](justify-start|self-start|items-start|mr-auto|text-left|text-start)[\s]/.test(c) && isMessageLevel(anc, "character")){ sawStart = true; break; }
  }

  /* 왼쪽 정렬(상대편) 표시를 봤다면 유저일 수 없다. */
  if(sawStart) return "character";

  /* ③ 마지막 보루로만 색을 본다 — 그것도 로판Ai 고정 팔레트뿐이다.
        HTML 에 화자 표시가 아예 없는 옛 MHT 저장본을 위한 것이고,
        구조로 판정이 되면 여기까지 오지 않는다.
        (문서에서 색을 '배워' 화자를 정하던 방식은 걷어냈다 — 같은 색이 문서마다
         다른 화자일 수 있어서 로그를 연달아 붙여 넣으면 화자가 뒤집혔다.) */
  const byColor = ownerFromColorFixed(normalizeColorValue(color || ""), className.toLowerCase());
  if(byColor) return byColor;
  /* 여기부터는 근거가 아니라 추측이다. 선행 블록 보정만 이 값을 뒤집을 수 있다. */
  if(/(^|\s)mt-1(\s|$)/.test(className)){ lastOwnerHintWeak = true; return "character"; }
  if(el.tagName === "P"){ lastOwnerHintWeak = true; return "user"; }
  return "";
}

function getElementKindHint(el){
  if(!el || el.nodeType !== 1) return "";
  const dataKind = String(el.getAttribute("data-kind") || "").toLowerCase();
  if(/scene|narration|지문/.test(dataKind)) return "scene";
  if(/normal|dialogue|대사/.test(dataKind)) return "normal";
  return "";
}

function getElementBlockId(el){
  if(!el || el.nodeType !== 1) return "";
  return (el.getAttribute("data-block-id") || el.getAttribute("data-block") || "").trim();
}

function isUiOnlyText(text){
  const s = normalizeParagraphText(text);
  if(!s) return true;
  if(/^\d+\s*\/\s*\d+$/.test(s)) return true;
  if(/^(복사|삭제|수정|북마크|분기|다시 생성|재생성)$/.test(s)) return true;
  return false;
}

function hasSkippableAncestor(el, root){
  let cur = el.parentElement;
  while(cur && cur !== root){
    if(isSkippableElement(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function isSkippableElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(["SCRIPT","STYLE","META","LINK","NOSCRIPT","IFRAME","OBJECT","EMBED","SVG","CANVAS","BUTTON","INPUT","TEXTAREA","SELECT","OPTION"].includes(el.tagName)) return true;
  const ariaHidden = (el.getAttribute("aria-hidden") || "").toLowerCase();
  const hidden = el.hasAttribute("hidden") || ariaHidden === "true";
  if(hidden) return true;
  const className = String(el.className || "").toLowerCase();
  if(/(^|\s)(select-none|sr-only|hidden|invisible)(\s|$)/.test(className)) return true;
  const style = String(el.getAttribute("style") || "").toLowerCase().replace(/\s+/g, "");
  if(/display:none/.test(style) || /visibility:hidden/.test(style)) return true;
  const title = el.getAttribute("title") || "";
  if(["북마크 추가", "분기 생성"].includes(title)) return true;
  return false;
}

function isItalicElement(el){
  if(!el || el.nodeType !== 1) return false;
  const dataKind = String(el.getAttribute("data-kind") || "").toLowerCase();
  if(/scene|narration|지문/.test(dataKind)) return true;
  if(/normal|dialogue|대사/.test(dataKind)) return false;
  const tag = el.tagName;
  if(tag === "I" || tag === "EM" || tag === "CITE") return true;
  if(String(el.getAttribute("data-narration") || "").toLowerCase() === "true") return true;

  const style = (el.getAttribute("style") || "").toLowerCase();
  if(/font-style\s*:\s*italic/.test(style)) return true;
  if(/font-style\s*:\s*oblique/.test(style)) return true;

  const className = String(el.className || "").toLowerCase();
  if(/\b(italic|italics|emphasis)\b/.test(className)) return true;

  try{
    const computed = window.getComputedStyle(el);
    if(computed && (computed.fontStyle === "italic" || computed.fontStyle === "oblique")) return true;
  }catch(_err){}

  return false;
}

function isBlockElement(el){
  if(!el || el.nodeType !== 1) return false;
  const blockTags = new Set([
    "ADDRESS","ARTICLE","ASIDE","BLOCKQUOTE","DD","DETAILS","DIALOG","DIV","DL","DT",
    "FIELDSET","FIGCAPTION","FIGURE","FOOTER","FORM","H1","H2","H3","H4","H5","H6",
    "HEADER","HR","LI","MAIN","NAV","OL","P","PRE","SECTION","SUMMARY","TABLE","TBODY",
    "TD","TFOOT","TH","THEAD","TR","UL"
  ]);
  if(blockTags.has(el.tagName)) return true;
  const role = (el.getAttribute("role") || "").toLowerCase();
  return ["article","paragraph","row","table","grid","list","listitem"].includes(role);
}

function isTableElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(["TABLE","TBODY","TFOOT","THEAD","TR","TD","TH","CAPTION","COL","COLGROUP"].includes(el.tagName)) return true;
  const role = (el.getAttribute("role") || "").toLowerCase();
  if(["table","grid","row","cell","columnheader","rowheader"].includes(role)) return true;
  const className = String(el.className || "").toLowerCase();
  if(/\b(table|grid)\b/.test(className)) return true;
  return false;
}

function isRemovableBlockElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(isTableElement(el)) return true;
  const text = (el.innerText || el.textContent || "").trim();
  if(/^🩸?\s*기록지\x08/.test(text) || /^기록지\x08/.test(text)) return true;
  return false;
}

function isRemovableBlockText(text){
  const s = normalizeParagraphText(text || "");
  if(!s) return false;
  if(/^🩸?\s*기록지\x08/.test(s) || /^기록지\x08/.test(s)) return true;
  if(isTableLikeText(s)) return true;
  return false;
}

function normalizeParagraphText(text){
  return (text || "")
    .replace(/\u00a0/g," ")
    .replace(/[ \t]+/g," ")
    .replace(/\s+([,.!?;:])/g,"$1")
    .trim();
}

function normalizeColorValue(value){
  let v = String(value || "").trim().replace(/!important/ig, "");
  if(!v) return "";
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if(hex){
    let h = hex[1];
    if(h.length === 3) h = h.split("").map(ch => ch + ch).join("");
    if(h.length === 8) h = h.slice(0,6);
    return "#" + h.toUpperCase();
  }
  const rgb = v.match(/^rgba?\(([^)]+)\)$/i);
  if(rgb){
    const nums = rgb[1].split(",").slice(0,3).map(x => Math.max(0, Math.min(255, parseInt(x, 10) || 0)));
    if(nums.length === 3) return "#" + nums.map(n => n.toString(16).padStart(2,"0")).join("").toUpperCase();
  }
  const named = {white:"#FFFFFF", black:"#000000", yellow:"#FFFF00", gray:"#808080", grey:"#808080"};
  return named[v.toLowerCase()] || v.toLowerCase();
}

function getInlineColor(el){
  if(!el || el.nodeType !== 1) return "";
  const style = el.getAttribute("style") || "";
  const colorMatch = style.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  if(colorMatch) return normalizeColorValue(colorMatch[1]);
  const colorAttr = el.getAttribute("color");
  if(colorAttr) return normalizeColorValue(colorAttr);
  const className = String(el.className || "");
  const arbitrary = className.match(/text-\[#([0-9a-f]{3,8})\]/i);
  if(arbitrary) return normalizeColorValue("#" + arbitrary[1]);
  const cls = className.toLowerCase();
  if(/\btext-white\b/.test(cls)) return "#FFFFFF";
  if(/\btext-indigo-400\b/.test(cls)) return "#818CF8";
  if(/\btext-yellow-400\b/.test(cls)) return "#FACC15";
  if(/\btext-neutral-400\b|\btext-zinc-400\b/.test(cls)) return "#A3A3A3";
  if(/\btext-neutral-200\b|\btext-zinc-200\b/.test(cls)) return "#E5E5E5";
  return "";
}

function ownerFromColorFixed(c, cls){
  if(["#818CF8", "#A5B4FC", "#6366F1"].includes(c)) return "user";
  if(["#FFC200", "#FACC15", "#EAB308", "#FEF08A"].includes(c)) return "character";
  if(/\btext-indigo-/.test(cls)) return "user";
  if(/\btext-yellow-|\btext-amber-/.test(cls)) return "character";
  return "";
}

function ownerFromColor(color, className){
  return ownerFromColorFixed(normalizeColorValue(color || ""), String(className || "").toLowerCase());
}

function isInsideDetailsElement(el){
  return isDetailsMarkedElement(el);
}

function isDetailsMarkedElement(el){
  if(!el || el.nodeType !== 1) return false;
  if(el.tagName === "DETAILS") return true;
  if(el.getAttribute && el.getAttribute("data-rofan-from-details") === "1") return true;
  return !!(el.closest && el.closest("details,[data-rofan-from-details='1']"));
}

function parseChunks(text){
  const s=(text||"").replace(/\r/g,"");
  const out=[];
  let i=0, normal="";

  const flush=()=>{
    if(!normal) return;
    normal.split(/\n\s*\n+/).map(p=>p.trim()).filter(Boolean)
      .forEach((p, idx)=>out.push({id:"classic-" + out.length + "-" + idx, kind:"normal", text:p, owner:"character", color:"", fromTable:false, fromDetails:false, blockId:"classic-" + out.length}));
    normal="";
  };

  while(i<s.length){
    if(s[i]!=="*"){ normal+=s[i++]; continue; }

    flush();
    i++;

    let content="";
    while(i<s.length && s[i]!=="*"){ content+=s[i++]; }
    if(i<s.length && s[i]==="*") i++;

    out.push({id:"classic-" + out.length, kind:"scene", text:content.trim(), owner:"user", color:"", fromTable:false, fromDetails:false, blockId:"classic-" + out.length});

    while(i<s.length && (s[i]===" " || s[i]==="\t" || s[i]==="\n")){
      i++;
      if(i<s.length && s[i]==="*") break;
    }
  }

  flush();
  return out;
}

function extractHTMLFromMHT(raw){
  const text = String(raw || "");
  const boundaryMatch = text.match(/boundary=(?:"([^"]+)"|([^;\r\n]+))/i);
  if(boundaryMatch){
    const boundary = (boundaryMatch[1] || boundaryMatch[2] || "").trim();
    const parts = text.split("--" + boundary);
    const htmlParts = [];
    for(const part of parts){
      const sepMatch = part.match(/\r?\n\r?\n/);
      if(!sepMatch) continue;
      const sepIndex = sepMatch.index;
      const sepLength = sepMatch[0].length;
      const headers = part.slice(0, sepIndex);
      if(!/Content-Type:\s*text\/html\b/i.test(headers)) continue;
      let body = part.slice(sepIndex + sepLength);
      body = body.replace(/\r?\n--\s*$/g, "");
      const encMatch = headers.match(/Content-Transfer-Encoding:\s*([^\r\n]+)/i);
      const enc = encMatch ? encMatch[1].trim().toLowerCase() : "";
      if(enc.includes("base64")) body = decodeBase64UTF8(body);
      else if(enc.includes("quoted-printable")) body = decodeQuotedPrintableUTF8(body);
      htmlParts.push(body);
    }
    if(htmlParts.length){
      htmlParts.sort((a,b) => scoreHTMLPart(b) - scoreHTMLPart(a));
      return htmlParts[0];
    }
  }

  const docMatch = text.match(/<!doctype\s+html[\s\S]*$/i) || text.match(/<html[\s\S]*$/i) || text.match(/<body[\s\S]*$/i);
  return docMatch ? docMatch[0] : text;
}

function scoreHTMLPart(part){
  const s = String(part || "");
  let score = Math.min(s.length, 500000);
  if(/<!doctype\s+html|<html\b/i.test(s)) score += 500000;
  score += (s.match(/data-narration/gi) || []).length * 1000;
  score += (s.match(/class=["'][^"']*mt-1/gi) || []).length * 1000;
  return score;
}

function decodeBase64UTF8(str){
  const cleaned = String(str || "").replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
  return new TextDecoder("utf-8").decode(bytes);
}

function decodeQuotedPrintableUTF8(str){
  const qp = String(str || "").replace(/=\r?\n/g, "");
  const bytes = [];
  for(let i=0; i<qp.length; i++){
    if(qp[i] === "=" && /^[0-9a-fA-F]{2}$/.test(qp.slice(i+1, i+3))){
      bytes.push(parseInt(qp.slice(i+1, i+3), 16));
      i += 2;
    }else{
      const code = qp.charCodeAt(i);
      if(code <= 0xff) bytes.push(code);
      else{
        const encoded = new TextEncoder().encode(qp[i]);
        encoded.forEach(b => bytes.push(b));
      }
    }
  }
  return new TextDecoder("utf-8").decode(Uint8Array.from(bytes));
}

function extractLikelyChatHTML(html){
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  markDetailsElements(doc.body || doc);
  try{
    const marked = doc.querySelector('[data-rofan-export]');
    if(marked && marked.innerHTML && marked.innerHTML.trim()) return marked.outerHTML;
  }catch(_markErr){}
  const scoreContainer = (el) => {
    if(!el) return 0;
    const textLen = (el.innerText || el.textContent || "").length;
    const pCount = el.querySelectorAll ? el.querySelectorAll("p").length : 0;
    const replyCount = el.querySelectorAll ? el.querySelectorAll("div.mt-1").length : 0;
    const narrationCount = el.querySelectorAll ? el.querySelectorAll("[data-narration]").length : 0;
    return replyCount * 100000 + narrationCount * 20000 + pCount * 1000 + Math.min(textLen, 100000);
  };

  const overflowCandidates = Array.from(doc.querySelectorAll("div"))
    .filter(el => /overflow-y-auto/.test(String(el.className || "")));
  if(overflowCandidates.length){
    overflowCandidates.sort((a,b) => scoreContainer(b) - scoreContainer(a));
    const container = overflowCandidates[0];
    const children = Array.from(container.children || []).filter(el => scoreContainer(el) > 0);
    if(children.length){
      children.sort((a,b) => scoreContainer(b) - scoreContainer(a));
      return children[0].innerHTML || children[0].outerHTML;
    }
    return container.innerHTML;
  }

  const candidates = Array.from(doc.querySelectorAll("main, section, article, div"));
  candidates.push(doc.body);
  candidates.sort((a,b) => scoreContainer(b) - scoreContainer(a));
  const best = candidates.find(el => scoreContainer(el) > 0) || doc.body;
  return best ? best.innerHTML : html;
}

function looksLikeHTML(text){
  return /<!doctype\s+html\b|<html\b|<body\b|<(div|p|span|br|i|em|details|table)\b/i.test(String(text || ""));
}

function decodeBytesSmart(bytes){
  if(bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe){
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if(bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff){
    return new TextDecoder("utf-16be").decode(bytes);
  }
  let text = new TextDecoder("utf-8").decode(bytes);
  const replacementCount = (text.match(/�/g) || []).length;
  if(replacementCount > Math.max(20, text.length * 0.01)){
    try{
      const alt = new TextDecoder("windows-949").decode(bytes);
      if((alt.match(/�/g) || []).length < replacementCount) text = alt;
    }catch(_err){}
  }
  return text.replace(/^\uFEFF/, "");
}

function isZipBytes(bytes){
  return bytes && bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function htmlToPlainText(html){
  const temp = document.createElement("div");
  temp.innerHTML = html || "";
  return (temp.innerText || temp.textContent || "").trim();
}

function sanitizePastedHTML(html){
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  markDetailsElements(doc.body || doc);
  doc.querySelectorAll("script,style,meta,link,iframe,object,embed").forEach(n => n.remove());
  doc.body.querySelectorAll("*").forEach(el => {
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      const value = String(attr.value || "").trim().toLowerCase();
      if(name.startsWith("on")) el.removeAttribute(attr.name);
      if((name === "href" || name === "src") && value.startsWith("javascript:")) el.removeAttribute(attr.name);
    });
  });
  return doc.body.innerHTML;
}

function normalizeForCompare(text){
  return String(text || "")
    .replace(/\s+/g, "")
    .replace(/[“”‘’"']/g, "")
    .trim();
}

function hashString(str){
  let h = 2166136261;
  const s = String(str || "");
  for(let i=0; i<s.length; i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function previewText(text, limit){
  // 중복 후보 검토에서는 내용을 확인해야 하므로 뒤를 생략하지 않고 전체를 보여준다.
  return normalizeParagraphText(text || "");
}

function findNextAnswerBlock(blocks, index){
  for(let i=index + 1; i<blocks.length; i++){
    if(blocks[i].owner === "character") return blocks[i];
    if(blocks[i].owner === "user") return null;
  }
  return null;
}

function findNextUserBlockAfter(blocks, block){
  if(!block) return null;
  const index = blocks.findIndex(b => b && b.id === block.id);
  if(index < 0) return null;
  for(let i=index + 1; i<blocks.length; i++){
    if(blocks[i].owner === "user") return blocks[i];
  }
  return null;
}

function findPrevUserBlock(blocks, index){
  for(let i=index - 1; i>=0; i--){
    if(blocks[i].owner === "user") return blocks[i];
    if(blocks[i].owner === "character") return null;
  }
  return null;
}

function splitSentencesForCompare(text){
  return String(text || "")
    .replace(/([.!?。！？]|[다요죠까네군니다]\.)/g, "$1\n")
    .split(/\n|(?<=[.!?。！？])\s+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => normalizeForCompare(s))
    .filter(s => s.length >= 8);
}

function overlapSentenceCount(a, b){
  const aSet = new Set(splitSentencesForCompare(a));
  const bList = splitSentencesForCompare(b);
  let count = 0;
  bList.forEach(s => { if(aSet.has(s)) count++; });
  return count;
}

function promptRepresentative(prompts){
  const map = new Map();
  prompts.forEach(p => {
    const key = normalizeForCompare(p.text);
    if(!map.has(key)) map.set(key, {text:p.text, count:0, length:p.text.length});
    const item = map.get(key);
    item.count++;
    if(p.text.length > item.length){ item.text = p.text; item.length = p.text.length; }
  });
  return Array.from(map.values()).sort((a,b) => b.count - a.count || b.length - a.length)[0]?.text || prompts[0]?.text || "";
}

function buildDuplicateAnswerGroups(blocks){
  const promptOccurrences = [];
  blocks.forEach((block, index) => {
    if(block.owner !== "user") return;
    const norm = normalizeForCompare(block.text);
    if(norm.length < 30) return;
    const answer = findNextAnswerBlock(blocks, index);
    if(!answer) return;
    promptOccurrences.push({promptBlock:block, answerBlock:answer, promptNorm:norm});
  });

  const parent = Array.from({length:promptOccurrences.length}, (_,i)=>i);
  const find = (x) => parent[x] === x ? x : (parent[x] = find(parent[x]));
  const unite = (a,b) => { const ra=find(a), rb=find(b); if(ra!==rb) parent[rb]=ra; };
  /* 예전에는 모든 지문 쌍(n²/2)을 돌며, 쌍마다 문장 쪼개기 정규식을 다시 돌렸다.
     수천 턴짜리 로그에서는 이것이 불러오기를 몇 분씩 세워 버린 주범이다.
     같은 결과를 이렇게 얻는다:
     ① 완전히 같은 지문(promptNorm 동일)은 Map 으로 한 번에 묶는다.
     ② '문장 2개 이상 겹침'은 문장 → 지문 색인을 만들어, 같은 문장을 가진
        지문끼리만 센다. 문장을 쪼개는 일도 지문마다 한 번씩만 한다.
        수십 개 지문에 다 들어 있는 문장은 상투구라 구분 근거가 못 되므로 넘긴다. */
  const byNorm = new Map();
  promptOccurrences.forEach((occ, idx) => {
    if(!byNorm.has(occ.promptNorm)) byNorm.set(occ.promptNorm, []);
    byNorm.get(occ.promptNorm).push(idx);
  });
  byNorm.forEach(list => { for(let k=1; k<list.length; k++) unite(list[0], list[k]); });
  const sentenceIndex = new Map();   // 문장 → 그 문장을 가진 대표 지문 번호들
  byNorm.forEach(list => {
    const rep = list[0];
    new Set(splitSentencesForCompare(promptOccurrences[rep].promptBlock.text)).forEach(s => {
      if(!sentenceIndex.has(s)) sentenceIndex.set(s, []);
      sentenceIndex.get(s).push(rep);
    });
  });
  const pairShared = new Map();      // "i:j" → 겹친 문장 수
  sentenceIndex.forEach(list => {
    if(list.length < 2 || list.length > 24) return;   // 상투구는 근거에서 뺀다
    for(let a=0; a<list.length; a++){
      for(let b=a+1; b<list.length; b++){
        const key = list[a] + ":" + list[b];
        const shared = (pairShared.get(key) || 0) + 1;
        pairShared.set(key, shared);
        if(shared === 2) unite(list[a], list[b]);
      }
    }
  });
  const promptMap = new Map();
  promptOccurrences.forEach((occ, idx) => {
    const r = find(idx);
    if(!promptMap.has(r)) promptMap.set(r, []);
    promptMap.get(r).push(occ);
  });
  const promptGroups = Array.from(promptMap.values())
    .filter(list => list.length > 1)
    .map(list => {
      const keySeed = list.map(o => o.promptBlock.id).join("|");
      return {key:"prompt-" + hashString(keySeed), type:"prompt", promptText:promptRepresentative(list.map(o => o.promptBlock)), occurrences:list.map(o => ({...o, nextUserBlock: findNextUserBlockAfter(blocks, o.answerBlock)}))};
    });

  const coveredAnswerIds = new Set();
  promptGroups.forEach(g => g.occurrences.forEach(o => coveredAnswerIds.add(o.answerBlock.id)));

  const answerGroups = new Map();
  blocks.forEach((block, index) => {
    if(block.owner !== "character" || coveredAnswerIds.has(block.id)) return;
    const norm = normalizeForCompare(block.text);
    if(norm.length < 80) return;
    const key = "answer-" + hashString(norm);
    if(!answerGroups.has(key)) answerGroups.set(key, {key, type:"answer", promptText:block.text, occurrences:[]});
    answerGroups.get(key).occurrences.push({promptBlock:findPrevUserBlock(blocks, index), answerBlock:block, nextUserBlock:findNextUserBlockAfter(blocks, block)});
  });

  return promptGroups.concat(Array.from(answerGroups.values()).filter(g => g.occurrences.length > 1)).slice(0, 80);
}

function getDroppedBlockIdsFromDuplicateDecisions(groups){
  const dropped = new Set();
  groups.forEach(group => {
    const decision = duplicateDecisions[group.key] || "all";
    if(decision === "all") return;
    group.occurrences.forEach(occ => {
      const keepId = occ.answerBlock ? occ.answerBlock.id : (occ.promptBlock ? occ.promptBlock.id : "");
      if(keepId === decision) return;
      /* prompt 묶음은 '같은 유저 지문이 반복된' 것이므로 지문·응답을 함께 지우는 게 맞다.
         answer 묶음은 '서로 다른 지문에 같은 응답이 돌아온' 것이라 지문은 각기 다른 내용이다.
         함께 지우면 사용자가 쓴 다른 지문까지 사라진다(실측: 중복 답변 정리 후 유저 지문 2개 증발). */
      if(group.type !== "answer" && occ.promptBlock) dropped.add(occ.promptBlock.id);
      if(occ.answerBlock) dropped.add(occ.answerBlock.id);
    });
  });
  return dropped;
}

function countSimpleSentences(text){
  const parts = String(text || "").split(/[.!?。！？\n]+/).map(s => s.trim()).filter(Boolean);
  return Math.max(1, parts.length || 0);
}

function isOocPrompt(text){
  return /ooc/i.test(String(text || ""));
}

function isTrivialContinuationPrompt(text){
  const t = normalizeParagraphText(text || "");
  if(!t) return true;
  if(/^[\s*＊·•・.。…\-—_]+$/.test(t)) return true;
  if(/이어|이어서|계속|계속해서|다음|출력|응답/.test(t) && countSimpleSentences(t) <= 1 && t.length <= 90) return true;
  return false;
}

function stripBracketedOocText(text){
  let t = String(text || "");
  const stripInline = value => String(value || "")
    .replace(/\[[^\]]*ooc[^\]]*\]/gi, "")
    .replace(/<[^>]*ooc[^>]*>/gi, "")
    .replace(/\*\*[^*]*ooc[^*]*\*\*/gi, "")
    .replace(/\([^)]*ooc[^)]*\)/gi, "")
    .replace(/【[^】]*ooc[^】]*】/gi, "")
    .replace(/「[^」]*ooc[^」]*」/gi, "");
  t = stripInline(t);
  const paragraphs = t.split(/\n\s*\n/).map(part => {
    const cleaned = stripInline(part).trim();
    if(/ooc/i.test(cleaned)) return "";
    return cleaned;
  }).filter(Boolean);
  return paragraphs.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

function getOocReviewKey(block){
  return "ooc-" + (block && block.id ? block.id : hashString(block ? block.text : ""));
}

function buildOocReviewItems(blocks, alreadyDropped){
  if(activeMode !== "chat") return [];
  const cascade = oocCascadeModeEl && oocCascadeModeEl.value === "cascade";
  const items = [];
  for(let i=0; i<blocks.length; i++){
    const block = blocks[i];
    if(!block || block.owner !== "user" || !isOocPrompt(block.text) || (alreadyDropped && alreadyDropped.has(block.id))) continue;
    const answerBlocks = [];
    const continuationBlocks = [];   // cascade 로 건너뛴 "계속." 류 이어쓰기 지문
    let j = i + 1;
    while(j < blocks.length){
      const cur = blocks[j];
      if(!cur) { j++; continue; }
      if(alreadyDropped && alreadyDropped.has(cur.id)){ j++; continue; }
      if(cur.owner === "character"){
        answerBlocks.push(cur);
        j++;
        continue;
      }
      if(cur.owner === "user"){
        if(cascade && isTrivialContinuationPrompt(cur.text)){
          /* "계속." 같은 이어쓰기 지문은 건너뛰기만 하고 어디에도 담지 않았다.
             그래서 "응답까지 삭제"를 골라도 앞뒤 응답만 지워지고 이 지문 한 줄이
             혼자 남았다. 함께 지울 수 있도록 목록에 담아 둔다. */
          continuationBlocks.push(cur);
          j++;
          continue;
        }
        break;
      }
      j++;
    }
    items.push({key:getOocReviewKey(block), promptBlock:block, answerBlocks, continuationBlocks});
  }
  return items.slice(0, 120);
}

function getDroppedBlockIdsFromOocDecisions(items){
  const dropped = new Set();
  (items || []).forEach(item => {
    const decision = oocDecisions[item.key] || "strip";
    if(decision === "prompt" || decision === "delete"){
      if(item.promptBlock) dropped.add(item.promptBlock.id);
    }
    if(decision === "delete"){
      item.answerBlocks.forEach(b => dropped.add(b.id));
      (item.continuationBlocks || []).forEach(b => dropped.add(b.id));
    }
  });
  return dropped;
}

function getOocStripMap(items){
  const map = new Map();
  (items || []).forEach(item => {
    const decision = oocDecisions[item.key] || "strip";
    if(decision === "strip" && item.promptBlock) map.set(item.promptBlock.id, true);
  });
  return map;
}

function mergeSets(){
  const merged = new Set();
  Array.from(arguments).forEach(set => {
    if(!set) return;
    set.forEach(v => merged.add(v));
  });
  return merged;
}

function splitTokens(raw){
  return (raw || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
}

function getProtectTokens(){
  if (!protectEnabledEl.checked) return [];
  return splitTokens(protectTokenEl.value || "");
}

function getDeleteContainsTokens(){
  if (!deleteContainsEnabledEl.checked) return [];
  /* 화자 구분에 쓰는 말(유저 · 캐릭터 · 찾은 이름 · 프로필)은 삭제 키워드로 치지 않는다 — 용도가 다르다 */
  let sw = null; try { sw = typeof txSpeakerWords === "function" ? txSpeakerWords() : null; } catch (e) { sw = null; }
  return splitTokens(deleteContainsTokenEl.value || "").filter(t => !(sw && sw.has(String(t).trim().toLowerCase())));
}
/* 삭제 키워드를 찾을 글: 문단의 화자 이름표(「이름 | 」 · 「이름: 」 · 「[이름] 」 · ■ 이름 줄)는 빼고 본다 */
function deleteScanText(t){
  let known = []; try { known = typeof txKnown === "function" ? txKnown() : []; } catch (e) { known = []; }
  return String(t || "").split("\n").map(function(L){
    try {
      if (typeof labelOf === "function" && labelOf(L, known)) return "";
      const r = typeof speakerOf === "function" ? speakerOf(L, known) : null;
      if (r && r.who && r.rest) return r.rest;
    } catch (e) {}
    return L;
  }).join("\n");
}

function isProtectedText(t, tokens){
  if (!t || !tokens || tokens.length === 0) return false;
  return tokens.some(tok => tok && t.includes(tok));
}

function shouldDeleteByContains(t, tokens){
  if (!t || !tokens || tokens.length === 0) return false;
  const text = deleteScanText(t);
  const lowerText = text.toLowerCase();
  return tokens.some(tok => {
    if(!tok) return false;
    const token = String(tok);
    return lowerText.includes(token.toLowerCase());
  });
}

function getContainsGroupKey(chunk){
  return "contains-" + hashString((chunk.owner || "") + "|" + (chunk.kind || "") + "|" + String(chunk.text || ""));
}

function getContainsSnippet(text){
  const t = normalizeParagraphText(text || "");
  if(!t) return "빈 문단";
  return t.length > 25 ? t.slice(0, 25) + "…" : t;
}

function getTokenKey(token){
  return "token-" + hashString(String(token || "").toLowerCase());
}

function tokenMatchesText(text, token){
  if(!text || !token) return false;
  return String(text).toLowerCase().includes(String(token).toLowerCase());
}

function getChunkKey(chunk, index){
  return "chunk-" + (chunk.blockId || "x") + "-" + hashString((chunk.owner || "") + "|" + (chunk.kind || "") + "|" + normalizeForCompare(chunk.text)) + "-" + index;
}

function buildContainsReviewItems(chunks, dropBlockIds, deleteTokens, dropChunkIds){
  const tokens = getProtectTokens();
  if(!deleteContainsEnabledEl.checked || deleteContainsModeEl.value !== "review" || !deleteTokens.length) return [];
  const tokenGroups = new Map();
  deleteTokens.forEach(rawToken => {
    const token = String(rawToken || "").trim();
    if(!token) return;
    const tokenKey = getTokenKey(token);
    if(!tokenGroups.has(tokenKey)) tokenGroups.set(tokenKey, { token, tokenKey, rows:new Map(), count:0 });
  });

  chunks.map((chunk, index) => ({chunk, index, key:getChunkKey(chunk, index), groupKey:getContainsGroupKey(chunk)}))
    .filter(item => !dropBlockIds.has(item.chunk.blockId))
    .filter(item => !(dropChunkIds && dropChunkIds.has(item.chunk.id)))
    .filter(item => !isProtectedText(item.chunk.text, tokens))
    .forEach(item => {
      const scan = deleteScanText(item.chunk.text);
      deleteTokens.forEach(rawToken => {
        const token = String(rawToken || "").trim();
        if(!token || !tokenMatchesText(scan, token)) return;
        const tokenKey = getTokenKey(token);
        const group = tokenGroups.get(tokenKey);
        if(!group) return;
        if(!group.rows.has(item.groupKey)) group.rows.set(item.groupKey, {...item, count:0, keys:[]});
        const row = group.rows.get(item.groupKey);
        row.count++;
        row.keys.push(item.key);
        group.count++;
      });
    });

  return Array.from(tokenGroups.values())
    .map(group => ({...group, rows:Array.from(group.rows.values())}))
    .filter(group => group.rows.length > 0);
}

function isEmoticonLine(value){
  const t = String(value || "").replace(/\s+/g, "");
  if(!t) return false;
  if(t.length <= 2) return true;                                   // ^^  :)  ;;  TT  ㅜㅜ
  /* 같은 기호만 3개 이상 이어지면 그건 구분선이다("---", "***", "~~~~").
     이 줄이 없으면 "---" 가 아래 '눈-입-눈' 꼴에 걸려 이모티콘으로 오인된다. */
  if(/^(.)\1+$/.test(t)) return false;
  if(t.length > 8) return false;
  if(/^(.)[-_~.·ㅡ,;'"^]{1,2}\1[;,]?$/.test(t)) return true;        // ^_^  -_-  T_T  @_@  ^ㅡ^  ^^;
  if(/^[:;=8xX][-~'^]?[)(\[\]dDpPoO03cC<>|\\/]{1,3}$/.test(t)) return true;   // :)  ;-D  =3  :'(
  if(/^[)(\[\]dDpP<>]{1,3}[-~'^]?[:;=8]$/.test(t)) return true;    // (:  D-;
  if(/^[\^><\-~][_\-.ㅡ~,;]?[\^><\-~][;,]?$/.test(t)) return true;  // >_<  ^-^  ~_~
  if(/^[(\[].{1,5}[)\]]$/.test(t) && /[\^_·ㅡ~><'"]/.test(t)) return true;   // (^_^)  (_ _)
  return false;
}

function isDecorOnlyLine(line, preserveSet){
  const s=(line||"").trim();
  if(!s) return false;
  if(isProtectedChapterSeparatorLine(s, preserveSet)) return false;
  if(isEmoticonLine(s)) return false;
  /* 문장부호만 있는 줄은 구분선이 아니라 대사다.
     "…" "!!!" "?!" "……" "," 같은 줄은 인물의 말이므로 지우지도, 따옴표를 빼지도 않는다.
     (아래 목록에서 . , ! ? ; : ' " · 을 뺀 이유. 예전에는 !!! 과 ;;; 이 구분선으로 지워졌다) */
  if(/^[.,!?;:'"·…‥、。！？，；：]+$/.test(s)) return false;
  if(/^[-*_—–]{3,}$/.test(s)) return true;
  if(/^[<>\[\]\(\){}|\\/•`~@#$%^&+=-]+$/.test(s)) return true;
  /* 여기까지는 아스키 대시 계열만 잡았다. 실제 로그에서 훨씬 자주 쓰이는
     ─ ━ ═ ― ┈ ▬ 같은 괘선·전각 기호와, 사이에 공백을 둔 "- - -" · "★ ★ ★" 꼴은
     그대로 남아 "구분선 제거"를 켜도 지워지지 않았다.
     기준은 그대로다 — 그 줄이 '기호와 공백뿐'이고 기호가 3개 이상일 때만.
     온점·말줄임표(. … ‥)는 v150 합의대로 여전히 제외한다(문장으로 오인 삭제 방지). */
  const symbols = "─━═―⎯﹘﹣－＿＝＊～〜⁓┄┈┉╌╍▬▭▮▯■□▪▫◆◇◈●○◎★☆✦✧✱✲❋※＃＠＄％＾＆＋";
  const symbolOnly = new RegExp("^[" + symbols + "\\-*_—–~=+#·•|/\\\\<>\\[\\](){}\\s]+$");
  if(symbolOnly.test(s)){
    const marks = s.replace(/\s+/g, "");
    if(marks.length >= 3) return true;
  }
  return false;
}

function isDecorOnlyParagraph(p, preserveSet){
  const lines=(p||"").split("\n").map(l=>l.trim()).filter(Boolean);
  if(!lines.length) return false;
  if(lines.some(l => isProtectedChapterSeparatorLine(l, preserveSet))) return false;
  return lines.every(l => isDecorOnlyLine(l, preserveSet));
}

function removeDecorLines(p, preserveSet){
  const kept = (p||"").split("\n").filter(l => !isDecorOnlyLine(l, preserveSet));
  return kept.join("\n").trim();
}

function shouldRemoveCellEmptyLines(){
  return !!(removeCellEmptyLinesEl && removeCellEmptyLinesEl.checked);
}

function normalizeBlankLinesInsideCell(text){
  if(removeEmptyLinesEl.checked || shouldRemoveCellEmptyLines()){
    return String(text || "").replace(/\n\s*\n+/g,"\n");
  }
  return text;
}

function isTableLikeText(t){
  const s = (t || "").trim();
  if (!s) return false;
  if (/^\|.*\|$/.test(s)) return true;
  if (/^[\s|:.-]{3,}$/.test(s) && s.includes("|")) return true;
  return false;
}

function stripFencedAndTableChunks(chunks){
  const list = chunks || [];
  const fence = /^\s*(?:```+|'{3,})\s*[^\s|]*\s*$/;
  const drop = new Set();
  let i = 0;
  while(i < list.length){
    const bid = list[i] && list[i].blockId;
    let j = i;
    while(j < list.length && ((list[j] && list[j].blockId) === bid)) j++;
    const local = [];
    for(let x = i; x < j; x++) if(fence.test(String(list[x] && list[x].text || ""))) local.push(x);
    let k = 0;
    while(k + 1 < local.length){
      for(let y = local[k]; y <= local[k + 1]; y++) drop.add(y);
      k += 2;
    }
    if(k < local.length){ for(let y = local[k]; y < j; y++) drop.add(y); }
    i = j;
  }
  const out = [];
  list.forEach((c, x) => {
    if(drop.has(x)) return;
    const t = String(c && c.text || "");
    if(c.fromTable || isTableLikeText(t)) return;
    out.push(c);
  });
  return out;
}

function createStructuralDeletePlan(chunks, dropBlockIds){
  const tokens = getProtectTokens();
  const dropChunkIds = new Set();
  (chunks || []).forEach(chunk => {
    if(!chunk || (dropBlockIds && dropBlockIds.has(chunk.blockId))) return;
    const t = String(chunk.text || "").trim();
    if(!t) return;
    const protectedHere = isProtectedText(t, tokens);
    if(removeTablesEl.checked && !protectedHere && (chunk.fromTable || isRemovableBlockText(t))){
      // 표/블록 제거는 문단 단위(chunk)로만 처리합니다.
      // 같은 응답 블록 안의 뒤쪽 지문까지 blockId로 삭제하지 않도록 여기에서 범위를 고정합니다.
      dropChunkIds.add(chunk.id);
    }
  });
  return { dropBlockIds: dropBlockIds || new Set(), dropChunkIds };
}

function stripEmojiChars(s){
  /* 이모지 본체와 그에 딸린 것들(이어붙임·표현선택자·피부색)만 걷어 낸다.
     Emoji_Component 를 통째로 쓰면 숫자·# 까지 딸려 와 "123" 이 이모지 줄이 된다. */
  return String(s || "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[\u200D\uFE0E\uFE0F\u20E3]/g, "")
    .replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");
}

function isEmojiOnlyLine(line){
  const t = String(line || "").trim();
  if(!t || !EMOJI_RE.test(t)) return false;
  return !stripEmojiChars(t).trim();
}

function hasQuoteMarkSymbol(text){
  const t = String(text || "");
  for(const ch of t){
    if(EMOJI_RE.test(ch)) continue;                  // 이모지는 다른 선택지가 맡는다
    if(QUOTE_MARK_CHARS.indexOf(ch) >= 0) return true;
    try{ if(/\p{S}/u.test(ch)) return true; }catch(_){}   // 수학·통화·기타 기호
  }
  return false;
}

function isTagOnlyLine(line){
  const t = String(line || "").trim();
  if(!t || t.indexOf("<") < 0) return false;
  return !t.replace(/<[^<>]*>/g, "").trim();
}

function everyTextLine(text, fn){
  const lines = String(text || "").split("\n").map(l => l.trim()).filter(Boolean);
  return lines.length ? lines.every(fn) : false;
}

function shouldSkipQuote(text){
  const mode = quoteSkipEmojiEl ? quoteSkipEmojiEl.value : "none";
  if(mode === "any" && EMOJI_RE.test(String(text || ""))) return true;
  if(mode === "only" && everyTextLine(text, isEmojiOnlyLine)) return true;
  if(quoteSkipTagsEl && quoteSkipTagsEl.checked && everyTextLine(text, isTagOnlyLine)) return true;
  if(quoteSkipSymbolsEl && quoteSkipSymbolsEl.checked && hasQuoteMarkSymbol(text)) return true;
  return false;
}

function isAlreadyQuoted(t){
  const pairs=[['"','"'],['“','”'],['‘','’']];
  return pairs.some(([o,c])=>t.startsWith(o) && t.endsWith(c) && t.length>=2);
}

function getQuotes(style){
  if(style==="straight") return ['"', '"'];
  if(style==="doubleCurly") return ['“', '”'];
  if(style==="singleCurly") return ['‘', '’'];
  return ["",""];
}

function wrapWithQuotes(text, openQ, closeQ){
  const t = String(text == null ? "" : text);
  if(!(quoteSkipTagsEl && quoteSkipTagsEl.checked)) return openQ + t + closeQ;
  const m = t.match(/^((?:\s*<[^<>]+>)*\s*)([\s\S]*?)(\s*(?:<[^<>]+>\s*)*)$/);
  if(!m) return openQ + t + closeQ;
  if(!m[2].trim()) return t;                 // 글자가 없으면 붙일 이유가 없다
  return m[1] + openQ + m[2] + closeQ + m[3];
}

function normalizeDetailsTagDelimiters(value){
  return String(value || "")
    .replace(/&lt;\s*(\/?)\s*(details\b[^&<>]*?)&gt;/gi, function(_m, slash, body){ return "<" + (slash || "") + body.trim() + ">"; })
    .replace(/&lt;\s*(\/?)\s*(summary\b[^&<>]*?)&gt;/gi, function(_m, slash, body){ return "<" + (slash || "") + body.trim() + ">"; });
}

function detailsLineToPlain(value){
  const holder = document.createElement("div");
  holder.innerHTML = String(value || "")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n")
    .replace(/<\/div\s*>/gi, "\n");
  return (holder.innerText || holder.textContent || String(value || ""))
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\r/g, "")
    .trim();
}

function protectedLinesFromDetailsText(value, tokens){
  if(!tokens || !tokens.length) return "";
  let inner = normalizeDetailsTagDelimiters(value)
    .replace(/<summary\b[^>]*>[\s\S]*?<\/summary\s*>/gi, function(summary){
      return "\n" + summary.replace(/<\/?summary\b[^>]*>/gi, "") + "\n";
    })
    .replace(/<\/?(?:details|summary)\b[^>]*>/gi, "\n");
  inner = inner
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n")
    .replace(/<\/div\s*>/gi, "\n");
  const lines = inner.split(/\n+/)
    .map(detailsLineToPlain)
    .map(line => line.trim())
    .filter(Boolean);
  return lines.filter(line => isProtectedText(line, tokens)).join("\n\n");
}

function appendDetailsKept(out, hidden, tokens){
  const kept = protectedLinesFromDetailsText(hidden, tokens);
  if(!kept) return out;
  return out + (out && !/\n\n$/.test(out) ? "\n\n" : "") + kept + "\n\n";
}

function stripDetailsSegmentsFromText(value, tokens, state){
  let src = normalizeDetailsTagDelimiters(value);
  if(!src) return "";
  const tagRe = /<\/?(?:details|summary)\b[^>]*>/gi;
  let out = "";
  let hidden = "";
  let idx = 0;
  let inDetails = !!(state && state.open);
  let match;
  while((match = tagRe.exec(src))){
    const tag = match[0];
    const before = src.slice(idx, match.index);
    const lower = tag.toLowerCase();
    if(inDetails) hidden += before;
    else out += before;

    if(/^<details\b/i.test(tag)){
      if(!inDetails){
        inDetails = true;
        hidden = "";
      }else{
        hidden += tag;
      }
    }else if(/^<\/details/i.test(tag)){
      if(inDetails){
        out = appendDetailsKept(out, hidden, tokens);
        hidden = "";
        inDetails = false;
      }
      // details 닫힘 태그 자체는 항상 버립니다.
    }else{
      // summary 태그는 접힘 토큰의 일부라서 밖에 있어도 버리고, 안에 있으면 보호어 판정용 숨김 버퍼에만 둡니다.
      if(inDetails) hidden += tag;
    }
    idx = tagRe.lastIndex;
  }
  const tail = src.slice(idx);
  if(inDetails){
    hidden += tail;
    out = appendDetailsKept(out, hidden, tokens);
  }else{
    out += tail;
  }
  if(state) state.open = inDetails;
  return out
    .replace(/^\s*<\/?summary\b[^>]*>.*?<\/summary\s*>\s*$/gim, "")
    .replace(/^\s*<\/?(?:details|summary)\b[^>]*>\s*$/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function filterDetailsByProtection(text, tokens){
  return stripDetailsSegmentsFromText(text, tokens || getProtectTokens(), {open:false});
}

function markDetailsElements(root){
  if(!root || !root.querySelectorAll) return;
  root.querySelectorAll("details, details *").forEach(function(el){
    try{ el.setAttribute("data-rofan-from-details", "1"); }catch(_err){}
  });
}

function applyDetailsRemovalToChunks(chunks){
  if(!removeDetailsEl || !removeDetailsEl.checked) return chunks || [];
  const tokens = getProtectTokens();
  const out = [];
  const state = {open:false};
  (chunks || []).forEach(function(chunk){
    if(!chunk) return;
    const next = Object.assign({}, chunk);
    if(next.fromDetails){
      next.text = protectedLinesFromDetailsText(next.text || "", tokens);
      next.fromDetails = false;
      state.open = false;
    }else{
      next.text = stripDetailsSegmentsFromText(next.text || "", tokens, state);
    }
    if(String(next.text || "").trim()) out.push(next);
  });
  return out;
}

function parseRofanCommentAttrs(src){
  const attrs = {};
  String(src || "").split(";").forEach(part => {
    const eq = part.indexOf("=");
    if(eq < 0) return;
    const key = part.slice(0, eq).trim().toLowerCase();
    const val = part.slice(eq + 1).trim();
    if(key) attrs[key] = val;
  });
  return attrs;
}

function parseStructuredMarkdownToChunks(raw){
  const text = String(raw || '').replace(/\r/g, '');
  const re = /<!--\s*rofan:([^>]*)-->/gi;
  let match, last = 0, items = [];
  while((match = re.exec(text))){
    if(items.length){ items[items.length - 1].body = text.slice(last, match.index).trim(); }
    const attrs = parseRofanCommentAttrs(match[1] || "");
    const owner = safeMetaValue(attrs.owner, 'character');
    const kind = safeMetaValue(attrs.kind, 'normal');
    let block = safeMetaValue(attrs.block || attrs.blockid || attrs['block-id'], '');
    if(!block){
      const prev = items[items.length - 1];
      block = prev && prev.owner === owner ? prev.block : ('md-' + items.length);
    }
    items.push({owner, kind, block, body:''});
    last = re.lastIndex;
  }
  if(!items.length) return null;
  items[items.length - 1].body = text.slice(last).trim();
  const chunks = [];
  let seq = 0;
  items.forEach((it) => {
    String(it.body || '').split(/\n\s*\n+/).map(p => p.trim()).filter(Boolean).forEach(p => {
      chunks.push({id:'mdc-' + (seq++), kind:it.kind || 'normal', owner:it.owner || 'character', text:p, color:'', fromTable:false, fromDetails:false, blockId:it.block || ('md-' + seq)});
    });
  });
  return chunks.length ? normalizeChunkResponseBlocks(chunks) : null;
}

function structuredMarkdownToHtml(raw){
  const chunks = parseStructuredMarkdownToChunks(raw);
  return chunks ? structuredItemsToHtml(chunks.map(c => ({blockId:c.blockId, owner:c.owner, kind:c.kind, text:c.text}))) : '';
}

function stripFoldedDetailsForImport(input){
  /* 접힘을 지우던 예전 경로. 접힘 내용도 본문이라 더는 지우지 않는다.
     호출자가 남아 있어도 안전하도록 원문을 그대로 돌려준다. */
  return String(input || '');
}

function parseHtmlToRofanChunks(html){
  /* 원본 웹 경로 그대로: 정리 → 본문 추출 → 청크 파싱.
     예전에는 여기서 stripFoldedDetailsForImport 로 접힘을 미리 지우고,
     그 뒤 details/detail/summary 노드까지 제거했다.
     가져오기 단계에서 접힘이 통째로 사라진 진짜 원인이 이 두 줄이었다.
     접힘 내용은 본문이므로 파서에 그대로 넘긴다. */
  const holder = document.createElement('div');
  holder.innerHTML = sanitizePastedHTML(extractLikelyChatHTML(String(html || '')));
  try{ if(typeof openAllFolds === "function") openAllFolds(holder); }catch(_foldErr){}
  return parseRofanChatChunks(holder).chunks || [];
}

function fileContentToChunks(raw, fileName){
  const lower = String(fileName || '').toLowerCase();
  const text = String(raw || '');
  if(/\.(md|markdown)$/i.test(lower) || /<!--\s*rofan:/i.test(text)){
    const chunks = parseStructuredMarkdownToChunks(text);
    if(chunks && chunks.length) return chunks;
  }
  if(/\.(mht|mhtml)$/i.test(lower) || /MIME-Version:\s*1\.0/i.test(text) || /Content-Type:\s*multipart\/related/i.test(text)){
    const html = extractHTMLFromMHT(text);
    const chunks = parseHtmlToRofanChunks(html);
    if(chunks && chunks.length) return chunks;
  }
  if(/\.(html|htm)$/i.test(lower) || looksLikeHTML(text)){
    const chunks = parseHtmlToRofanChunks(text);
    if(chunks && chunks.length) return chunks;
  }
  return null;
}

function getCRCTable(){
  if(CRC_TABLE) return CRC_TABLE;
  CRC_TABLE = new Uint32Array(256);
  for(let n=0; n<256; n++){
    let c=n;
    for(let k=0; k<8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[n] = c >>> 0;
  }
  return CRC_TABLE;
}

function crc32(bytes){
  const table = getCRCTable();
  let c = 0 ^ -1;
  for(let i=0; i<bytes.length; i++) c = (c >>> 8) ^ table[(c ^ bytes[i]) & 0xff];
  return (c ^ -1) >>> 0;
}

function dosDateTime(date){
  const d = date || new Date();
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds()/2)) & 31);
  const day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth()+1) << 5) | d.getDate();
  return {time, day};
}

function writeU16(dv, offset, value){ dv.setUint16(offset, value, true); }
function writeU32(dv, offset, value){ dv.setUint32(offset, value >>> 0, true); }
function createZipBlob(entries, type){
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const dt = dosDateTime(new Date());
  entries.forEach(entry => {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data || ""));
    const crc = crc32(dataBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    writeU32(dv,0,0x04034b50); writeU16(dv,4,20); writeU16(dv,6,0x0800); writeU16(dv,8,0);
    writeU16(dv,10,dt.time); writeU16(dv,12,dt.day); writeU32(dv,14,crc); writeU32(dv,18,dataBytes.length); writeU32(dv,22,dataBytes.length);
    writeU16(dv,26,nameBytes.length); writeU16(dv,28,0); local.set(nameBytes,30);
    chunks.push(local, dataBytes);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    writeU32(cdv,0,0x02014b50); writeU16(cdv,4,20); writeU16(cdv,6,20); writeU16(cdv,8,0x0800); writeU16(cdv,10,0);
    writeU16(cdv,12,dt.time); writeU16(cdv,14,dt.day); writeU32(cdv,16,crc); writeU32(cdv,20,dataBytes.length); writeU32(cdv,24,dataBytes.length);
    writeU16(cdv,28,nameBytes.length); writeU16(cdv,30,0); writeU16(cdv,32,0); writeU16(cdv,34,0); writeU16(cdv,36,0); writeU32(cdv,38,0); writeU32(cdv,42,offset);
    cd.set(nameBytes,46);
    central.push(cd);
    offset += local.length + dataBytes.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const centralOffset = offset;
  chunks.push(...central);
  const end = new Uint8Array(22);
  const edv = new DataView(end.buffer);
  writeU32(edv,0,0x06054b50); writeU16(edv,4,0); writeU16(edv,6,0); writeU16(edv,8,entries.length); writeU16(edv,10,entries.length); writeU32(edv,12,centralSize); writeU32(edv,16,centralOffset); writeU16(edv,20,0);
  chunks.push(end);
  return new Blob(chunks, {type:type || "application/zip"});
}

function writeU32(dv, offset, value){ dv.setUint32(offset, value >>> 0, true); }
function createZipBlob(entries, type){
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const dt = dosDateTime(new Date());
  entries.forEach(entry => {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data || ""));
    const crc = crc32(dataBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    writeU32(dv,0,0x04034b50); writeU16(dv,4,20); writeU16(dv,6,0x0800); writeU16(dv,8,0);
    writeU16(dv,10,dt.time); writeU16(dv,12,dt.day); writeU32(dv,14,crc); writeU32(dv,18,dataBytes.length); writeU32(dv,22,dataBytes.length);
    writeU16(dv,26,nameBytes.length); writeU16(dv,28,0); local.set(nameBytes,30);
    chunks.push(local, dataBytes);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    writeU32(cdv,0,0x02014b50); writeU16(cdv,4,20); writeU16(cdv,6,20); writeU16(cdv,8,0x0800); writeU16(cdv,10,0);
    writeU16(cdv,12,dt.time); writeU16(cdv,14,dt.day); writeU32(cdv,16,crc); writeU32(cdv,20,dataBytes.length); writeU32(cdv,24,dataBytes.length);
    writeU16(cdv,28,nameBytes.length); writeU16(cdv,30,0); writeU16(cdv,32,0); writeU16(cdv,34,0); writeU16(cdv,36,0); writeU32(cdv,38,0); writeU32(cdv,42,offset);
    cd.set(nameBytes,46);
    central.push(cd);
    offset += local.length + dataBytes.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const centralOffset = offset;
  chunks.push(...central);
  const end = new Uint8Array(22);
  const edv = new DataView(end.buffer);
  writeU32(edv,0,0x06054b50); writeU16(edv,4,0); writeU16(edv,6,0); writeU16(edv,8,entries.length); writeU16(edv,10,entries.length); writeU32(edv,12,centralSize); writeU32(edv,16,centralOffset); writeU16(edv,20,0);
  chunks.push(end);
  return new Blob(chunks, {type:type || "application/zip"});
}

function createZipBlob(entries, type){
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const dt = dosDateTime(new Date());
  entries.forEach(entry => {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data || ""));
    const crc = crc32(dataBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    writeU32(dv,0,0x04034b50); writeU16(dv,4,20); writeU16(dv,6,0x0800); writeU16(dv,8,0);
    writeU16(dv,10,dt.time); writeU16(dv,12,dt.day); writeU32(dv,14,crc); writeU32(dv,18,dataBytes.length); writeU32(dv,22,dataBytes.length);
    writeU16(dv,26,nameBytes.length); writeU16(dv,28,0); local.set(nameBytes,30);
    chunks.push(local, dataBytes);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    writeU32(cdv,0,0x02014b50); writeU16(cdv,4,20); writeU16(cdv,6,20); writeU16(cdv,8,0x0800); writeU16(cdv,10,0);
    writeU16(cdv,12,dt.time); writeU16(cdv,14,dt.day); writeU32(cdv,16,crc); writeU32(cdv,20,dataBytes.length); writeU32(cdv,24,dataBytes.length);
    writeU16(cdv,28,nameBytes.length); writeU16(cdv,30,0); writeU16(cdv,32,0); writeU16(cdv,34,0); writeU16(cdv,36,0); writeU32(cdv,38,0); writeU32(cdv,42,offset);
    cd.set(nameBytes,46);
    central.push(cd);
    offset += local.length + dataBytes.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const centralOffset = offset;
  chunks.push(...central);
  const end = new Uint8Array(22);
  const edv = new DataView(end.buffer);
  writeU32(edv,0,0x06054b50); writeU16(edv,4,0); writeU16(edv,6,0); writeU16(edv,8,entries.length); writeU16(edv,10,entries.length); writeU32(edv,12,centralSize); writeU32(edv,16,centralOffset); writeU16(edv,20,0);
  chunks.push(end);
  return new Blob(chunks, {type:type || "application/zip"});
}

function escapeXML(str){
  return String(str || "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");
}

function countTermInsensitive(text, term){
  const hay = String(text || "").toLowerCase();
  const needle = String(term || "").toLowerCase();
  if(!needle) return 0;
  let count = 0, pos = 0;
  while((pos = hay.indexOf(needle, pos)) !== -1){ count++; pos += needle.length; }
  return count;
}

function getTemplateRiskTerms(text){
  const source = String(text || "");
  const found = new Map();
  const re = new RegExp("\\{\\{\\s*([^{}\\n\\r]+?)\\s*\\}\\}", "g");
  let match;
  while((match = re.exec(source))){
    const inner = String(match[1] || "").trim();
    if(!inner) continue;
    const term = String(match[0] || "").trim();
    const key = term.toLowerCase();
    if(!found.has(key)) found.set(key, {term, count:0});
    found.get(key).count++;
  }
  return Array.from(found.values());
}

function escapeHTML(str){
  return String(str || "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#039;");
}

function escapeAttr(str){
  return escapeHTML(str).replace(/`/g,"&#096;");
}

function isProtectedChapterSeparatorLine(line, preserveSet){
  const s = (line || "").trim();
  return !!(s && preserveSet && preserveSet.has(s));
}

function getProtectedChapterSeparators(){
  const out = new Set();
  const sep = chapterSeparatorEl ? String(chapterSeparatorEl.value || "").trim() : "";
  const mode = chapterSplitModeEl ? chapterSplitModeEl.value : "";
  if(sep && mode === "separator") out.add(sep);
  return out;
}

function stripHTMLTags(text){
  return String(text || "").replace(/<[^>]*>/g, "");
}

function safeMetaValue(value, fallback){
  const v = String(value || "").replace(/[;\n>]/g, "").trim();
  return v || fallback;
}

function openAllFolds(root){
  if(!root || !root.querySelectorAll) return;
  try{
    root.querySelectorAll("details").forEach(d => { d.open = true; d.setAttribute("open",""); });
    root.querySelectorAll("[hidden]").forEach(d => d.removeAttribute("hidden"));
    root.querySelectorAll('[aria-hidden="true"]').forEach(d => d.removeAttribute("aria-hidden"));
    root.querySelectorAll('[style*="display"],[style*="visibility"]').forEach(d => {
      const v = String(d.getAttribute("style") || "")
        .replace(/display\s*:\s*none\s*;?/gi, "")
        .replace(/visibility\s*:\s*hidden\s*;?/gi, "");
      if(v.trim()) d.setAttribute("style", v); else d.removeAttribute("style");
    });
    root.querySelectorAll("[class]").forEach(d => {
      const kept = String(d.getAttribute("class") || "").split(/\s+/)
        .filter(c => c && !/^(hidden|invisible)$/.test(c));
      if(kept.length) d.setAttribute("class", kept.join(" ")); else d.removeAttribute("class");
    });
    let guard = 0;
    const deepest = () => {
      for(const d of root.querySelectorAll("details")) if(!d.querySelector("details")) return d;
      return null;
    };
    let d;
    while((d = deepest()) && guard++ < 200){
      const sum = d.querySelector(":scope > summary");
      const sumText = sum ? (sum.innerText || sum.textContent || "").trim() : "";
      if(sum) sum.remove();
      const inner = (d.innerText || d.textContent || "");
      const lines = ["<details>"];
      if(sumText) lines.push("<summary>" + sumText + "</summary>");
      inner.split(/\n/).forEach(l => { const t = l.replace(/\s+$/,""); if(t.trim()) lines.push(t); });
      lines.push("</details>");
      const box = document.createElement("div");
      lines.forEach((l, i) => {
        if(i) box.appendChild(document.createElement("br"));
        box.appendChild(document.createTextNode(l));
      });
      d.replaceWith(box);
    }
  }catch(_err){}
}

function plainTextToHtml(text){
  return String(text || "").replace(/\r/g, "").split(/\n\s*\n+/).map(p => `<p>${escapeHTML(p).replace(/\n/g,"<br>")}</p>`).join("\n");
}

function cloneChunks(chunks){
  return (chunks || []).map((c, idx) => Object.assign({}, c, {id:c.id || ('clone-' + idx)}));
}

function sliceChunksByStartEnd(chunks, startNeedle, endNeedle){
  const records = [];
  let text = "";
  (chunks || []).forEach((c, idx) => {
    if(idx) text += "\n\n";
    const start = text.length;
    text += c.text || "";
    const end = text.length;
    records.push({chunk:c, start, end});
  });
  let rangeStart = 0, rangeEnd = text.length;
  const start = String(startNeedle || "").trim();
  const end = String(endNeedle || "").trim();
  if(start){ const i = text.indexOf(start); if(i >= 0) rangeStart = i; }
  if(end){ const j = text.indexOf(end, rangeStart); if(j >= 0) rangeEnd = j + end.length; }
  return records.filter(r => r.end > rangeStart && r.start < rangeEnd).map(r => Object.assign({}, r.chunk));
}

function readFileAsArrayBuffer(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("file read error"));
    reader.readAsArrayBuffer(file);
  });
}

  /* 닫히지 않은 별표: 별표 묶음을 열기/닫기로 보고, 안 닫히면 응답 끝까지 지문 */
  function cleanSegment(value){
    return String(value == null ? '' : value).replace(/\u00a0/g, ' ').trim();
  }

  function copyChunkWith(chunk, text, kind, sequence){
    return Object.assign({}, chunk, {
      id: String(chunk && chunk.id ? chunk.id : 'chunk') + '-v22-' + sequence,
      text: cleanSegment(text),
      kind: kind
    });
  }

  // 한 응답 안에서 별표 묶음(* 또는 **)을 열기/닫기 토큰으로 본다.
  // 마지막 토큰이 닫히지 않으면 그 지점부터 해당 응답 끝까지 지문으로 유지한다.
  function splitResponseByAsterisks(sourceChunks){
    const result = [];
    let narrationOpen = false;
    let sequence = 0;

    (sourceChunks || []).forEach(chunk => {
      if(!chunk) return;
      const text = String(chunk.text == null ? '' : chunk.text);

      // 이미 HTML/구조 정보로 지문 판정된 조각은 그대로 보존한다.
      if(chunk.kind === 'scene'){
        if(cleanSegment(text)) result.push(copyChunkWith(chunk, text, 'scene', sequence++));
        return;
      }

      const marker = /\*+/g;
      let cursor = 0;
      let match;
      while((match = marker.exec(text))){
        const before = text.slice(cursor, match.index);
        const cleaned = cleanSegment(before);
        if(cleaned){
          result.push(copyChunkWith(chunk, before, narrationOpen ? 'scene' : 'normal', sequence++));
        }
        narrationOpen = !narrationOpen;
        cursor = marker.lastIndex;
      }

      const tail = text.slice(cursor);
      const cleanedTail = cleanSegment(tail);
      if(cleanedTail){
        result.push(copyChunkWith(chunk, tail, narrationOpen ? 'scene' : 'normal', sequence++));
      }
    });

    return result;
  }

  function applyUnclosedAsteriskRule(parsed){
    if(!parsed || !Array.isArray(parsed.chunks) || !Array.isArray(parsed.blocks)) return parsed;
    const hasLiteralAsterisk = parsed.blocks.some(block => {
      const start = Math.max(0, Number(block.startChunk) || 0);
      const end = Math.max(start, Number(block.endChunk) || start);
      return parsed.chunks.slice(start, end).some(chunk => chunk && chunk.kind !== 'scene' && /\*/.test(String(chunk.text || '')));
    });
    if(!hasLiteralAsterisk) return parsed;

    const oldChunks = parsed.chunks;
    const sortedBlocks = parsed.blocks.slice().sort((a,b) => (Number(a.startChunk)||0) - (Number(b.startChunk)||0));
    const newChunks = [];
    const newBlocks = [];
    let cursor = 0;

    sortedBlocks.forEach(block => {
      const start = Math.max(cursor, Math.max(0, Number(block.startChunk) || 0));
      const end = Math.max(start, Number(block.endChunk) || start);

      while(cursor < start && cursor < oldChunks.length){
        newChunks.push(oldChunks[cursor++]);
      }

      const processed = splitResponseByAsterisks(oldChunks.slice(start, end));
      const newStart = newChunks.length;
      processed.forEach(chunk => newChunks.push(chunk));
      const newEnd = newChunks.length;
      const text = processed.map(chunk => chunk.text).filter(Boolean).join('\n\n').trim();
      if(text){
        newBlocks.push(Object.assign({}, block, {
          startChunk: newStart,
          endChunk: newEnd,
          text: text
        }));
      }
      cursor = Math.max(cursor, end);
    });

    while(cursor < oldChunks.length) newChunks.push(oldChunks[cursor++]);
    return Object.assign({}, parsed, {chunks:newChunks, blocks:newBlocks});
  }


  const parseChat=root=>applyUnclosedAsteriskRule(parseRofanChatChunks(root));
  function showToast(m){ try{ toast(m); }catch(e){} }

  return {O:O,
    setDecisions:function(d){ duplicateDecisions=d.dup||{}; oocDecisions=d.ooc||{}; containsDecisions=d.kw||{}; },
    parseChat:parseChat, parseChunks:parseChunks, parseStructuredMarkdownToChunks:parseStructuredMarkdownToChunks,
    structuredMarkdownToHtml:structuredMarkdownToHtml, plainTextToHtml:plainTextToHtml, fileContentToChunks:fileContentToChunks,
    extractHTMLFromMHT:extractHTMLFromMHT, extractLikelyChatHTML:extractLikelyChatHTML, looksLikeHTML:looksLikeHTML,
    decodeBytesSmart:decodeBytesSmart, isZipBytes:isZipBytes, htmlToPlainText:htmlToPlainText, sanitizePastedHTML:sanitizePastedHTML,
    openAllFolds:openAllFolds, readFileAsArrayBuffer:readFileAsArrayBuffer,
    buildDuplicateAnswerGroups:buildDuplicateAnswerGroups, getDroppedBlockIdsFromDuplicateDecisions:getDroppedBlockIdsFromDuplicateDecisions,
    buildOocReviewItems:buildOocReviewItems, getDroppedBlockIdsFromOocDecisions:getDroppedBlockIdsFromOocDecisions, getOocStripMap:getOocStripMap,
    buildContainsReviewItems:buildContainsReviewItems, createStructuralDeletePlan:createStructuralDeletePlan,
    applyDetailsRemovalToChunks:applyDetailsRemovalToChunks, stripFencedAndTableChunks:stripFencedAndTableChunks,
    getProtectTokens:getProtectTokens, getDeleteContainsTokens:getDeleteContainsTokens, isProtectedText:isProtectedText,
    shouldDeleteByContains:shouldDeleteByContains, getContainsGroupKey:getContainsGroupKey, getChunkKey:getChunkKey,
    isRemovableBlockText:isRemovableBlockText, isDecorOnlyParagraph:isDecorOnlyParagraph, removeDecorLines:removeDecorLines,
    getProtectedChapterSeparators:getProtectedChapterSeparators, normalizeBlankLinesInsideCell:normalizeBlankLinesInsideCell,
    stripBracketedOocText:stripBracketedOocText, isAlreadyQuoted:isAlreadyQuoted, shouldSkipQuote:shouldSkipQuote,
    getQuotes:getQuotes, wrapWithQuotes:wrapWithQuotes, getTemplateRiskTerms:getTemplateRiskTerms, countTermInsensitive:countTermInsensitive,
    previewText:previewText, hashString:hashString, escapeXML:escapeXML, createZipBlob:createZipBlob, crc32:crc32,
    sliceChunksByStartEnd:sliceChunksByStartEnd, cloneChunks:cloneChunks, isOocPrompt:isOocPrompt, normalizeParagraphText:normalizeParagraphText,
    RISK_TERMS:RISK_TERMS};
})();
