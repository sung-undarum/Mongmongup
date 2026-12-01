/* ============================================================
   THEMES — 테마는 '큰 틀'. 값 하나하나는 테마 안에서 다시 바꿀 수 있고(덧씌움),
   덧씌움은 테마마다 따로 남는다.
   ============================================================ */
const T0={
  v:1, name:'', layout:'prose',
  page:{w:1080,h:0,pad:{t:90,r:90,b:90,l:90}},
  bg:{type:'solid',color:'#ffffff',
    grad:{kind:'linear',angle:180,a:'#ffffff',b:'#e8e8ee',mid:'',cx:50,cy:35,stops:null},
    pat:{kind:'dots',fg:'#000000',bg:'#ffffff',size:12,gap:36,angle:0,op:.12},
    photo:{filter:'none',duoA:'#1e1e1e',duoB:'#bdbdbd',th:50,blur:0,bright:100,contrast:100,sat:100,ox:50,oy:50,zoom:1}},
  sample:{a:'#dbe6ea',b:'#6d8894'},
  ovl:{on:false,mode:'full',fill:'solid',color:'#000000',op:.3,inset:60,radius:0,
    grad:{kind:'linear',angle:180,cx:50,cy:50,stops:[{c:'#00000000',p:0},{c:'#000000',p:100}]}},
  panels:[],
  box:{w:0,ah:'center',av:'middle',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000'}},
  box2:{on:false,w:0,ah:'left',av:'bottom',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000'}},
  text:{font:'pretendard',size:30,lh:1.8,ls:0,weight:400,align:'left',color:'#2a2a2e',pgap:.6,blank:.9,cols:1,colGap:80,indent:0},
  md:{mode:'style',b:true,i:true,s:true,u:true,wv:true,hl:true},
  split:{mode:'auto',lines:'line',thought:true,guess:true},
  dlg:{color:'#1d1d1f',bold:false,italic:false,op:1,quote:'keep',addq:false,bub:false,tint:false,bubBg:'#f2f2f5',bubC:'',bubR:18,bubBw:0,bubBc:'#dddddd',bubPx:.75,bubPy:.45},
  nar:{color:'#6e6e76',bold:false,italic:false,op:1,indent:0},
  tht:{color:'',bold:false,italic:true,op:.92},
  sp:{avatar:true,name:true,shape:'circle',size:76,gap:22,nameFont:'',nameSize:24,nameW:700,nameColor:'char',nameGap:6,group:true,namePos:'top',sep:'|',userRight:false},
  title:{show:false,text:'',font:'',size:54,color:'',weight:700,pos:'flow',align:'left',mx:90,my:80,gap:40},
  sign:{show:false,text:'',font:'',size:22,color:'',pos:'br',mx:46,my:38,op:.75},
  frame:{on:false,inset:60,w:3,color:'#000000',radius:0},
  orn:{kind:'none',color:'',size:22},
  art:{on:false,text:'',size:20,lh:1.12,color:'',op:.16,x:50,y:50,rot:0,bold:false},
  hr:{style:'line',color:'',len:28},
  mask:{kind:'blur',color:'#5a5a5a'},
  hl:{op:.5},
  chat:{bg:'#B2C7D9',barBg:'#B2C7D9',barC:'#1B2328',meBg:'#FEE500',meC:'#1B1B1B',youBg:'#FFFFFF',youC:'#1B1B1B',
    nameC:'#333B42',timeC:'#5D6A75',dateBg:'#5E7284',dateC:'#FFFFFF',inputBg:'#FFFFFF',r:.95,avR:'38%',
    status:true,top:true,input:true,time:true,clock:'9:41',title:'',date:''},
  memo:{bg:'#F6F6F8',barBg:'#F6F6F8',title:'#191919',body:'#3F4348',sub:'#71767C',acc:'#1DAC89',tagBg:'#CDF7EC',tagC:'#0E6B55',top:true,date:true,head:'',when:'',tag:''},
  thumb:''
};
const CHAT_SKINS={
  kakao:{n:'카카오톡',bg:'#B2C7D9',barBg:'#B2C7D9',barC:'#1B2328',meBg:'#FEE500',meC:'#1B1B1B',youBg:'#FFFFFF',youC:'#1B1B1B',nameC:'#333B42',timeC:'#5D6A75',dateBg:'#5E7284',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  mint:{n:'민트 & 레몬',bg:'#7FD1BD',barBg:'#C2E9DF',barC:'#11504A',meBg:'#FFD426',meC:'#2A2200',youBg:'#E8F7F3',youC:'#13332F',nameC:'#1E5F58',timeC:'#40635C',dateBg:'#60AD9D',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  blue:{n:'블루 & 레몬',bg:'#8FC8E6',barBg:'#C9E5F3',barC:'#0F3E5C',meBg:'#FFD426',meC:'#2A2200',youBg:'#EBF5FB',youC:'#12324A',nameC:'#245A7E',timeC:'#3F6480',dateBg:'#5E9CC0',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  imsg:{n:'아이메시지',bg:'#FFFFFF',barBg:'#F6F6F8',barC:'#111111',meBg:'#0A84FF',meC:'#FFFFFF',youBg:'#E9E9EB',youC:'#111111',nameC:'#6E6E73',timeC:'#8E8E93',dateBg:'#FFFFFF',dateC:'#8E8E93',inputBg:'#FFFFFF'},
  dark:{n:'다크',bg:'#1C1C1E',barBg:'#232326',barC:'#F2F2F7',meBg:'#5E5CE6',meC:'#FFFFFF',youBg:'#2C2C2E',youC:'#F2F2F7',nameC:'#AEAEB2',timeC:'#8E8E93',dateBg:'#2C2C2E',dateC:'#C7C7CC',inputBg:'#2C2C2E'},
  rose:{n:'로즈',bg:'#F6E3E6',barBg:'#FBEFF1',barC:'#5A2A33',meBg:'#E9677F',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#3B2227',nameC:'#7C4A54',timeC:'#9B7178',dateBg:'#D9A5AF',dateC:'#FFFFFF',inputBg:'#FFFFFF'}
};
const MEMO_SKINS={
  whitemint:{n:'화이트 민트',bg:'#F6F6F8',barBg:'#F6F6F8',title:'#191919',body:'#3F4348',sub:'#71767C',acc:'#1DAC89',tagBg:'#CDF7EC',tagC:'#0E6B55'},
  whiteblue:{n:'화이트 블루',bg:'#F6F6F8',barBg:'#F6F6F8',title:'#191919',body:'#3F4348',sub:'#71767C',acc:'#0085E6',tagBg:'#B3DAF8',tagC:'#0A4C80'},
  yellow:{n:'노란 메모',bg:'#FFF9E6',barBg:'#FFF9E6',title:'#2A2310',body:'#4A4232',sub:'#8A7F63',acc:'#DE8D00',tagBg:'#FFEFB8',tagC:'#7A5A00'},
  night:{n:'밤',bg:'#1E1E20',barBg:'#1E1E20',title:'#F2F2F7',body:'#D1D1D6',sub:'#8E8E93',acc:'#FFD60A',tagBg:'#3A3A3C',tagC:'#FFD60A'}
};

const BUILTIN=[
  {id:'novel',name:'웹소설',desc:'프로필 · 이름 · 대사',layout:'novel',thumb:'#fbfaf7',
    page:{w:1080,h:0,pad:{t:100,r:84,b:110,l:84}},
    bg:{type:'solid',color:'#fbfaf7'},
    text:{font:'pretendard',size:31,lh:1.72,color:'#2b2b30',pgap:.9},
    dlg:{color:'#1d1d22',bub:false},
    nar:{color:'#7d7a72'},tht:{color:'#8b7fa6'},
    sp:{avatar:true,name:true,shape:'circle',size:86,gap:22,nameSize:25},
    sign:{show:false,text:'',size:20,pos:'bc',my:40}},
  {id:'kakao',name:'카톡',desc:'말풍선 채팅 화면',layout:'chat',thumb:'#B2C7D9',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#B2C7D9'},
    text:{font:'pretendard',size:40,lh:1.45,color:'#1b1b1b'},
    dlg:{color:'#1b1b1b'},nar:{color:'#1b1b1b'},
    sp:{avatar:true,name:true}},
  {id:'memo',name:'메모장',desc:'아이폰 메모 상세',layout:'memo',thumb:'#F6F6F8',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#F6F6F8'},
    text:{font:'pretendard',size:38,lh:1.66,color:'#3F4348'},
    dlg:{color:'#3F4348'},nar:{color:'#3F4348'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'photo',name:'사진 배경',desc:'사진 위에 글',layout:'prose',thumb:'#9fb7c0',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#dfe9ec',photo:{filter:'none'}},
    sample:{a:'#e9f2f4',b:'#527684'},
    ovl:{on:true,mode:'full',color:'#ffffff',op:.32},
    box:{w:780,ah:'center',av:'middle'},
    text:{font:'kopubbatang',size:27,lh:1.85,color:'#1b252a',align:'justify',pgap:.5,indent:0},
    dlg:{color:'#0f171b'},nar:{color:'#2c3b42'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'engrave',name:'흑백 판화',desc:'두 글상자 · 판화 사진',layout:'prose',thumb:'#7f7f7f',
    page:{w:1280,h:1280,pad:{t:210,r:64,b:150,l:64}},
    bg:{type:'photo',color:'#262626',photo:{filter:'thresh',duoA:'#262626',duoB:'#a6a6a6',th:48}},
    sample:{a:'#cfcfcf',b:'#2a2a2a'},
    box:{w:700,ah:'right',av:'top',color:'#161616'},
    box2:{on:true,w:640,ah:'left',av:'bottom',color:'#f4f4f4'},
    text:{font:'chosunsg',size:21,lh:1.78,color:'#161616',align:'justify',pgap:.35},
    dlg:{color:''},nar:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'halfmoon',name:'반쪽 사진',desc:'한쪽 사진이 바탕으로 스미는',layout:'prose',thumb:'#ffffff',
    page:{w:1280,h:0,pad:{t:70,r:80,b:70,l:64}},
    bg:{type:'solid',color:'#ffffff'},
    panels:[{side:'left',size:40,fade:'end',fadeSize:42,slot:'p1',filter:'mono'}],
    sample:{a:'#f1f1f1',b:'#1b1b1b'},
    text:{font:'kopubbatang',size:22,lh:1.78,color:'#141414',pgap:.55},
    dlg:{color:'#141414'},nar:{color:'#141414'},
    mask:{kind:'blur',color:'#6a6a6a'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'spread',name:'2단 펼침',desc:'두 단 · 뒤에 아스키아트',layout:'prose',thumb:'#fdf6ef',
    page:{w:1200,h:0,pad:{t:150,r:140,b:150,l:140}},
    bg:{type:'solid',color:'#fdf6ef'},
    text:{font:'kopubdotum',size:20,lh:1.95,color:'#5f7086',align:'justify',cols:2,colGap:140,pgap:.4,indent:1},
    dlg:{color:'#4d5d73'},nar:{color:'#66778c'},
    art:{on:true,preset:'book',size:21,lh:1.1,color:'#8b9aad',op:.2,x:50,y:50},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'frame',name:'액자 소설체',desc:'어두운 액자 · 머리말',layout:'prose',thumb:'#13070f',
    page:{w:1280,h:0,pad:{t:200,r:200,b:200,l:200}},
    bg:{type:'solid',color:'#13070f',photo:{filter:'mono',bright:70}},
    frame:{on:true,inset:170,w:4,color:'#3a2d36'},
    box:{w:0,fill:{on:true,color:'#0c0309',op:1,radius:0},pad:{t:40,r:44,b:40,l:44}},
    title:{show:true,text:'<소설체>',font:'pretendard',size:30,color:'#ffffff',weight:400,pos:'flow',align:'left',gap:14},
    sign:{show:true,text:'@ 작성자',size:22,color:'#ffffff',pos:'br',mx:180,my:110,op:.85},
    text:{font:'kopubdotum',size:21,lh:1.62,color:'#f2f0f1',pgap:.3},
    dlg:{color:'#ffffff'},nar:{color:'#e9e6e8'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'dusk',name:'그라데이션 타이틀',desc:'남색에서 연분홍으로 · 제목 · 서명',layout:'prose',
    page:{w:1080,h:1350,pad:{t:200,r:90,b:200,l:90}},
    bg:{type:'grad',color:'#4a4f8c',grad:{kind:'linear',angle:180,a:'#141c45',b:'#f7d3dc',
      stops:[{c:'#141c45',p:0},{c:'#2c3770',p:24},{c:'#5b5f9e',p:50},{c:'#b08fbf',p:76},{c:'#f7d3dc',p:100}]}},
    box:{w:600,ah:'center',av:'middle'},
    title:{show:true,text:'英雄',font:'chosunmj',size:44,color:'#ffffff',weight:400,pos:'tl',mx:70,my:64},
    sign:{show:true,text:'@ 작성자',size:16,color:'#2a2f5c',pos:'br',mx:60,my:50,op:.8},
    text:{font:'chosunmj',size:23,lh:1.95,color:'#fbf7fb',align:'justify',pgap:.3},
    dlg:{color:'#ffffff'},nar:{color:'#f1eaf3'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'ooc',name:'말풍선',desc:'얼굴 · 이름 · 말풍선',layout:'ooc',thumb:'#f5f2ec',
    page:{w:1080,h:0,pad:{t:90,r:76,b:100,l:76}},
    bg:{type:'solid',color:'#f5f2ec'},
    text:{font:'pretendard',size:30,lh:1.72,color:'#2b2b30',pgap:.85},
    dlg:{color:'#1d1d22',bub:true,bubBg:'#ffffff',bubR:24,bubBw:2,bubBc:'#e9e3d8',bubPx:.8,bubPy:.5},
    nar:{color:'#7d7a72'},tht:{color:'#8b7fa6'},
    sp:{avatar:true,name:true,shape:'circle',size:80,gap:20,nameSize:24,userRight:true}},
  {id:'log',name:'대화 내역',desc:'화자 줄 · 종이',layout:'log',thumb:'#ffffff',
    page:{w:1080,h:0,pad:{t:90,r:90,b:100,l:90}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:28,lh:2.0,color:'#2e4a56',pgap:.5},
    dlg:{color:'#2e4a56'},nar:{color:'#567784',italic:true,op:.95},
    sp:{avatar:false,name:true,nameSize:23}}
];

/* 뒤 그림 견본 — 직접 그린 아스키아트 */
const ASCII_ART={
book:String.raw`
          .             *                .            *
     *          .   ______________     ______________     .
           .      /|              \   /              |\        *
       .         | |  ~~~~~~~~~~   | |   ~~~~~~~~~~  | |
                 | |  ~~~~~~~~~    | |   ~~~~~~~~~~~ | |    .
     *           | |  ~~~~~~~~~~~  | |   ~~~~~~~~    | |
                 | |  ~~~~~~~      | |   ~~~~~~~~~~  | |
          .      | |  ~~~~~~~~~~   | |   ~~~~~~~~~   | |  *
                 | |______________ | | ______________| |
       *         |/_______________\|/_______________\|      .
                  '---------------'~'---------------'
             .              *               .            *
`,
moon:String.raw`
                 _..._              *
       .       .'     '.      .            .
             .'   .-.   '.         *
    *       /    (   )    \                   .
           ;      '-'      ;   .
   .       ;               ;          *
            \             /                .
         *   '.         .'      .
               '-.___.-'              .
      .                    *                    *
`,
waves:String.raw`
   .        *                 .              *          .
        _.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._
   *  ~"   _.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._   "~     .
     ~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~
          ~"~._.~"~._.~"~._.~"~._.~"~._.~"~._.~"~
    .       _.~"~._.~"~._.~"~._.~"~._.~"~._.~"~._        *
`,
stars:String.raw`
     .        +          .               *            .
         *        .            +     .         .
   +          .        *                 +          *
        .         *---------+           .
             .    |          \     *          .
     *            +           *--------+            +
          .            .     /          \    .
     +         *          *              *       .
          .          +           .           *
`,
cat:String.raw`
          *        .         *
     .        /\_____/\           .
             /  o   o  \     *
     *      ( ==  ^  == )
             )         (        .
     .      (           )
           ( (  )   (  ) )    *
          (__(__)___(__)__)
     *           .            .
`,
rain:String.raw`
     '    ,     '    ,    '     ,     '    ,    '
        ,     '    ,    '     ,    '    ,    '
     '     ,    '     ,    '    ,     '    ,    '
        '     ,    '     ,    '    ,    '     ,
     ,    '     ,    '     ,    '     ,    '    ,
        '    ,     '    ,     '    ,    '     ,
`
};
const ART_NAMES=[['book','펼친 책'],['moon','달'],['waves','물결'],['stars','별자리'],['cat','고양이'],['rain','비']];

const BUILTIN_BY={}; BUILTIN.forEach(t=>{ BUILTIN_BY[t.id]=t; });
const LAYOUTS=[['prose','본문'],['novel','웹소설'],['chat','말풍선'],['memo','메모'],['ooc','스레드'],['log','대화 내역']];

const Themes={
  user:{},     /* id -> theme (사용자 테마) */
  ov:{},       /* id -> 덧씌움 */
  all:function(){
    const out=BUILTIN.map(t=>Object.assign({builtin:true},t));
    Object.keys(this.user).sort((a,b)=>(this.user[a].ct||0)-(this.user[b].ct||0)).forEach(k=>out.push(this.user[k]));
    return out;
  },
  base:function(id){ return BUILTIN_BY[id]||this.user[id]||BUILTIN[0]; },
  exists:function(id){ return !!(BUILTIN_BY[id]||this.user[id]); },
  eff:function(id,extra){ return merge(T0,this.base(id),this.ov[id]||{},extra||{}); },
  hasOv:function(id){ const o=this.ov[id]; return !!(o&&Object.keys(o).length); },
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      const v=items[k];
      if(k.indexOf('theme:')===0){ const id=k.slice(6); if(!v||v.del) delete self.user[id]; else self.user[id]=v; }
      if(k.indexOf('ov:')===0){ const id=k.slice(3); if(!v||v.del) delete self.ov[id]; else self.ov[id]=v.ov||{}; }
    });
  },
  setOv:function(id,path,val){
    const o=this.ov[id]||(this.ov[id]={});
    if(val===undefined) delPath(o,path); else setPath(o,path,clone(val));
    prune(o);
    this.saveOv(id);
  },
  saveOv:debounce(function(){ /* replaced below */ },0),
  resetOv:function(id,prefix){
    if(!prefix){ this.ov[id]={}; }
    else delPath(this.ov[id]||{},prefix);
    this._persistOv(id);
  },
  _persistOv:function(id){ Store.set('ov:'+id,{ov:this.ov[id]||{},t:Date.now()}); },
  /* 덧씌움을 새 테마로 굳힌다 */
  saveAs:async function(id,name){
    const t=merge(this.base(id),this.ov[id]||{});
    delete t.builtin;
    t.id='u'+uid(6); t.name=name||((t.name||'테마')+' 사본'); t.ct=Date.now(); t.t=Date.now();
    this.user[t.id]=t;
    await Store.set('theme:'+t.id,t);
    return t.id;
  },
  bake:async function(id){
    if(!this.user[id]) return this.saveAs(id);
    const t=merge(this.user[id],this.ov[id]||{}); t.t=Date.now();
    this.user[id]=t; this.ov[id]={};
    await Store.setMany({['theme:'+id]:t,['ov:'+id]:{ov:{},t:Date.now()}});
    return id;
  },
  rename:async function(id,name){ const t=this.user[id]; if(!t) return; t.name=name; t.t=Date.now(); await Store.set('theme:'+id,t); },
  remove:async function(id){ delete this.user[id]; await Store.set('theme:'+id,{del:true,t:Date.now()}); },
  importJson:async function(obj){
    const t=merge(obj); t.id='u'+uid(6); t.ct=Date.now(); t.t=Date.now(); delete t.builtin;
    this.user[t.id]=t; await Store.set('theme:'+t.id,t); return t.id;
  },
  /* 테마가 사진 자리를 갖는가 */
  slots:function(th){
    const out=[];
    if(th.bg.type==='photo') out.push('bg');
    (th.panels||[]).forEach(p=>{ if(p.slot) out.push(p.slot); });
    return out;
  },
  usesAvatar:function(th){ return th.sp.avatar && (th.layout==='novel'||th.layout==='chat'||th.layout==='ooc'||(th.layout==='log'&&th.sp.logAvatar)); },
  swatch:function(t){
    const th=merge(T0,t);
    if(t.thumb) return t.thumb;
    if(th.bg.type==='grad') return gradCss(Object.assign({},th.bg.grad,{kind:'linear',angle:135}));
    return th.bg.type==='pattern'?th.bg.pat.bg:th.bg.color;
  }
};
Themes.saveOv=debounce(function(id){ Themes._persistOv(id); },300);
