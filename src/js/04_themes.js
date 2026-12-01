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
  sampleImg:'',
  ovl:{on:false,mode:'full',fill:'solid',color:'#000000',op:.3,inset:60,radius:0,
    grad:{kind:'linear',angle:180,cx:50,cy:50,stops:[{c:'#00000000',p:0},{c:'#000000',p:100}]}},
  panels:[],
  box:{w:0,auto:'',ah:'center',av:'middle',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000'}},
  box2:{on:false,w:0,ah:'left',av:'bottom',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000'}},
  text:{font:'pretendard',size:30,lh:1.8,ls:-.01,weight:400,halo:false,blend:'',align:'left',color:'#2a2a2e',pgap:.6,blank:.9,cols:1,colGap:80,indent:0},
  md:{mode:'style',b:true,i:true,s:true,u:true,wv:true,hl:true},
  split:{mode:'auto',lines:'line',thought:true,guess:true},
  dlg:{color:'#1d1d1f',bold:false,italic:false,op:1,quote:'auto',addq:false,bub:false,tint:false,bubBg:'#f2f2f5',bubC:'',bubR:18,bubBw:0,bubBc:'#dddddd',bubPx:.75,bubPy:.45},
  nar:{color:'#58585e',bold:false,italic:false,op:1,indent:0},
  tht:{color:'',bold:false,italic:true,op:.92},
  sp:{avatar:true,name:true,shape:'circle',size:76,gap:22,nameFont:'',nameSize:24,nameW:700,nameColor:'char',nameGap:6,group:true,namePos:'top',sep:'|',userRight:false,avInit:false},
  title:{show:false,text:'',font:'',size:54,color:'',weight:700,pos:'flow',align:'left',mx:90,my:80,gap:40},
  sign:{show:false,text:'{캐릭터} | {제작자}',font:'',size:22,color:'',pos:'br',mx:46,my:38,op:.75},
  frame:{on:false,inset:60,w:3,color:'#000000',radius:0},
  term:{on:false,frame:false,win:false,app:'',head:'',right:'',title:'',status:'',prompt:'',barBg:'#c4c4cc',barC:'#0b0ba8',frameC:'#e6e6f2'},
  log:{rule:'turn'},
  orn:{kind:'none',color:'',size:22},
  art:{on:false,text:'',size:20,lh:1.12,color:'',op:.16,x:50,y:50,rot:0,bold:false},
  hr:{style:'line',color:'',len:28},
  mask:{kind:'blur',color:'#5a5a5a'},
  hl:{op:.5},
  chat:{bg:'#B2C7D9',barBg:'#B2C7D9',barC:'#1B2328',meBg:'#FEE500',meC:'#1B1B1B',youBg:'#FFFFFF',youC:'#1B1B1B',
    nameC:'#2F3A44',timeC:'#55636F',dateBg:'#8A9BAA',dateC:'#FFFFFF',inputBg:'#FFFFFF',r:1,avR:'38%',
    status:true,top:true,input:true,time:true,clock:'9:41',title:'',date:''},
  memo:{bg:'#F6F6F8',barBg:'#F6F6F8',title:'#1C1C1E',body:'#3A3A3C',sub:'#8E8E93',acc:'#48484A',tagBg:'#E9E9ED',tagC:'#3A3A3C',top:true,date:true,head:'',when:'',tag:'',status:true,clock:'9:41',line:true,home:true},
  thumb:''
};
/* 채팅 색 조합 — 카톡 · 아이메시지 · 빨 파 노 초 보라 · 다크 */
const CHAT_SKINS={
  kakao:{n:'카카오톡',bg:'#B2C7D9',barBg:'#B2C7D9',barC:'#1B2328',meBg:'#FEE500',meC:'#1B1B1B',youBg:'#FFFFFF',youC:'#1B1B1B',nameC:'#2F3A44',timeC:'#55636F',dateBg:'#8A9BAA',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  imsg:{n:'아이메시지',bg:'#FFFFFF',barBg:'#F7F7F9',barC:'#111111',meBg:'#0A84FF',meC:'#FFFFFF',youBg:'#E9E9EB',youC:'#111111',nameC:'#6E6E73',timeC:'#8E8E93',dateBg:'#E9E9EB',dateC:'#6E6E73',inputBg:'#FFFFFF'},
  red:{n:'빨강',bg:'#F4DADA',barBg:'#F9E9E9',barC:'#4E1C1C',meBg:'#E5484D',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#2A1717',nameC:'#6B3434',timeC:'#8E6767',dateBg:'#CF9A9A',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  blue:{n:'파랑',bg:'#D7E5F5',barBg:'#E8F0FA',barC:'#16334F',meBg:'#2F7BEA',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#14273A',nameC:'#2F4F70',timeC:'#617A94',dateBg:'#94AECB',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  yellow:{n:'노랑',bg:'#F8EFC8',barBg:'#FBF5DD',barC:'#463600',meBg:'#FFCC1A',meC:'#2B2300',youBg:'#FFFFFF',youC:'#2B2614',nameC:'#6A5718',timeC:'#8C7D4C',dateBg:'#CDBA74',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  green:{n:'초록',bg:'#D8EDDF',barBg:'#E8F5EC',barC:'#143F27',meBg:'#2FB457',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#16301F',nameC:'#2B5B3E',timeC:'#5C7F69',dateBg:'#8DBD9C',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  purple:{n:'보라',bg:'#E5DEF4',barBg:'#F0ECF9',barC:'#33215A',meBg:'#8257E6',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#24183A',nameC:'#4E3A7A',timeC:'#7D6F9B',dateBg:'#A898CC',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  dark:{n:'다크',bg:'#1C1C1E',barBg:'#232326',barC:'#F2F2F7',meBg:'#5E5CE6',meC:'#FFFFFF',youBg:'#2C2C2E',youC:'#F2F2F7',nameC:'#AEAEB2',timeC:'#8E8E93',dateBg:'#2C2C2E',dateC:'#C7C7CC',inputBg:'#2C2C2E'}
};
/* 메모 색 — 애플 메모처럼 바탕은 차분하게, 강조색만 바꾼다 */
const MEMO_SKINS={
  gray:{n:'기본',bg:'#F6F6F8',barBg:'#F6F6F8',title:'#1C1C1E',body:'#3A3A3C',sub:'#8E8E93',acc:'#48484A',tagBg:'#E9E9ED',tagC:'#3A3A3C'},
  apple:{n:'애플 메모',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#1C1C1E',body:'#2C2C2E',sub:'#8E8E93',acc:'#D9A300',tagBg:'#FFF3C7',tagC:'#6B5200'},
  paper:{n:'미색 종이',bg:'#FAF6EC',barBg:'#FAF6EC',title:'#2A241A',body:'#3E372B',sub:'#8C8170',acc:'#8A6D3B',tagBg:'#EFE6D2',tagC:'#5E4A28'},
  red:{n:'빨강',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#1C1C1E',body:'#2C2C2E',sub:'#8E8E93',acc:'#E5484D',tagBg:'#FDE4E4',tagC:'#8A2226'},
  blue:{n:'파랑',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#1C1C1E',body:'#2C2C2E',sub:'#8E8E93',acc:'#2F7BEA',tagBg:'#E1ECFC',tagC:'#1A4B91'},
  green:{n:'초록',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#1C1C1E',body:'#2C2C2E',sub:'#8E8E93',acc:'#2FA457',tagBg:'#DFF3E5',tagC:'#1B6235'},
  purple:{n:'보라',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#1C1C1E',body:'#2C2C2E',sub:'#8E8E93',acc:'#8257E6',tagBg:'#ECE5FB',tagC:'#4B2F94'},
  night:{n:'밤',bg:'#1C1C1E',barBg:'#1C1C1E',title:'#F2F2F7',body:'#D1D1D6',sub:'#8E8E93',acc:'#FFD60A',tagBg:'#3A3A3C',tagC:'#FFD60A'}
};

const BUILTIN=[
  {id:'novel',name:'웹소설',desc:'프로필 · 이름 · 대사',layout:'novel',
    page:{w:1080,h:0,pad:{t:104,r:88,b:112,l:88}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:31,lh:1.72,color:'#2b2b30',pgap:1.0},
    dlg:{color:'#1d1d22',bub:false},
    nar:{color:'#64646b'},tht:{color:'#8b7fa6'},
    sp:{avatar:true,name:true,shape:'circle',size:80,gap:24,nameSize:24,nameGap:8}},
  {id:'kakao',name:'카톡',desc:'말풍선 채팅 화면',layout:'chat',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#B2C7D9'},
    text:{font:'pretendard',size:36,lh:1.5,color:'#1b1b1b'},
    dlg:{color:'#1b1b1b'},nar:{color:'#1b1b1b'},
    sp:{avatar:true,name:true,shape:'circle'}},
  {id:'memo',name:'메모장',desc:'아이폰 메모 상세',layout:'memo',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#F6F6F8'},
    text:{font:'pretendard',size:37,lh:1.66,ls:-.014,color:'#3A3A3C',pgap:.62},
    dlg:{color:'#3A3A3C'},nar:{color:'#3A3A3C'},
    sp:{avatar:false,name:false}},
  {id:'photo',name:'사진 배경',desc:'사진 위에 글',layout:'prose',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#16303a',photo:{filter:'none'}},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:true,mode:'full',color:'auto',op:.58},
    box:{w:780,ah:'center',av:'middle'},
    text:{font:'kopubbatang',size:27,lh:1.85,color:'#e9f0f2',align:'justify',pgap:.55},
    dlg:{color:'#ffffff'},nar:{color:'#e5ecee'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'photo2',name:'사진 배경 2',desc:'사진 위 글상자',layout:'prose',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#16303a',photo:{filter:'none'}},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:true,mode:'full',color:'auto',op:.28},
    box:{w:780,ah:'center',av:'middle',pad:{t:64,r:66,b:64,l:66},fill:{on:true,color:'auto',op:.84,radius:4,bw:0,bc:'#000000'}},
    text:{font:'kopubbatang',size:27,lh:1.85,color:'#e9f0f2',align:'justify',pgap:.55},
    dlg:{color:'#ffffff'},nar:{color:'#e5ecee'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'engrave',name:'흑백 판화 1',desc:'어두운 면에 밝은 글 · 은은한 번짐',layout:'prose',
    page:{w:1280,h:1280,pad:{t:72,r:72,b:72,l:72}},
    bg:{type:'photo',color:'#262626',photo:{filter:'thresh',duoA:'#2a2a2a',duoB:'#b8b8b8',th:48}},
    sample:{a:'#d6d6d6',b:'#262626'},
    sampleImg:'assets/samples/engrave.jpg',
    box:{w:0,auto:'region',pad:{t:46,r:46,b:46,l:46},fill:{on:true,color:'auto',op:.9,radius:0,bw:0,bc:'#000000'}},
    ovl:{on:false,mode:'full',color:'#111111',op:.25},
    text:{font:'chosunsg',size:23,lh:1.82,color:'#1a1a1a',align:'justify',pgap:.45,halo:false},
    dlg:{color:''},nar:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'engrave2',name:'흑백 판화 2',desc:'사진 명암 그대로 · 겹치면 반전',layout:'prose',
    page:{w:1280,h:1280,pad:{t:72,r:72,b:72,l:72}},
    bg:{type:'photo',color:'#262626',photo:{filter:'thresh',duoA:'#2a2a2a',duoB:'#b8b8b8',th:48}},
    sample:{a:'#d6d6d6',b:'#262626'},
    sampleImg:'assets/samples/engrave.jpg',
    box:{w:0,auto:'region'},
    ovl:{on:false,mode:'full',color:'#111111',op:.25},
    text:{font:'chosunsg',size:23,lh:1.82,color:'#e2e2e2',align:'justify',pgap:.45,halo:false,blend:'invert'},
    dlg:{color:''},nar:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'halfmoon',name:'반쪽 사진',desc:'한쪽 사진이 바탕으로 스미는',layout:'prose',
    page:{w:1280,h:0,pad:{t:80,r:84,b:80,l:68}},
    bg:{type:'solid',color:'#ffffff'},
    panels:[{side:'left',size:40,fade:'end',fadeSize:42,slot:'p1',filter:'mono'}],
    sample:{a:'#f1f1f1',b:'#1b1b1b'},
    sampleImg:'assets/samples/photo.jpg',
    text:{font:'kopubbatang',size:23,lh:1.8,color:'#1a1a1c',pgap:.6},
    dlg:{color:'#141416'},nar:{color:'#232327'},
    mask:{kind:'blur',color:'#6a6a6a'},
    title:{show:true,text:'{제목}',font:'',size:34,color:'#141416',weight:700,pos:'flow',align:'left',gap:44},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'spread',name:'2단 펼침',desc:'책처럼 두 단',layout:'prose',
    page:{w:1200,h:0,pad:{t:140,r:130,b:140,l:130}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'kopubdotum',size:21,lh:1.95,color:'#2f3440',align:'justify',cols:2,colGap:110,pgap:.45,indent:1},
    dlg:{color:'#1d1f26'},nar:{color:'#484c56'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'frame',name:'테두리',desc:'테두리만',layout:'prose',
    page:{w:1280,h:0,pad:{t:200,r:200,b:200,l:200}},
    bg:{type:'solid',color:'#13070f',photo:{filter:'mono',bright:70}},
    frame:{on:true,inset:170,w:4,color:'#5a4652'},
    ovl:{on:false,mode:'box',color:'#0c0309',op:1,inset:44,radius:0},
    title:{show:true,text:'{제목}',font:'pretendard',size:30,color:'#ffffff',weight:400,pos:'flow',align:'left',gap:16},
    sign:{show:true,text:'{캐릭터} | {제작자}',size:22,color:'#ffffff',pos:'br',mx:180,my:110,op:.85},
    text:{font:'kopubdotum',size:22,lh:1.75,color:'#f2f0f1',pgap:.45},
    dlg:{color:'#ffffff'},nar:{color:'#f0eeef'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'dusk',name:'그라데이션 타이틀',desc:'남색에서 연분홍으로 · 제목 · 서명',layout:'prose',
    page:{w:1080,h:1350,pad:{t:200,r:90,b:200,l:90}},
    bg:{type:'grad',color:'#4a4f8c',grad:{kind:'linear',angle:180,a:'#141c45',b:'#f7d3dc',
      stops:[{c:'#141c45',p:0},{c:'#2c3770',p:24},{c:'#5b5f9e',p:50},{c:'#b08fbf',p:76},{c:'#f7d3dc',p:100}]}},
    box:{w:620,ah:'center',av:'middle'},
    title:{show:true,text:'{제목}',font:'chosunmj',size:44,color:'#ffffff',weight:400,pos:'tl',mx:70,my:64},
    sign:{show:true,text:'{캐릭터} | {제작자}',size:18,color:'#2a2f5c',pos:'br',mx:60,my:50,op:.85},
    text:{font:'chosunmj',size:23,lh:2.0,color:'#fbf7fb',align:'justify',pgap:.4},
    dlg:{color:'#ffffff'},nar:{color:'#fcfafc'},tht:{color:'#ffffff'},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'ooc',name:'말풍선',desc:'얼굴 · 이름 · 말풍선',layout:'ooc',
    page:{w:1080,h:0,pad:{t:96,r:80,b:104,l:80}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:30,lh:1.7,color:'#2b2b30',pgap:1.0},
    dlg:{color:'#1d1d22',bub:true,bubBg:'#f2f3f5',bubR:28,bubBw:0,bubBc:'#e6e6ea',bubPx:.9,bubPy:.62},
    nar:{color:'#606067'},tht:{color:'#8b7fa6'},
    sp:{avatar:true,name:true,shape:'circle',size:78,gap:22,nameSize:23,nameGap:10,userRight:true}},
  {id:'log',name:'가로줄',desc:'화자 줄 · 종이',layout:'log',
    page:{w:1080,h:0,pad:{t:96,r:92,b:104,l:92}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:28,lh:1.95,color:'#2b2b30',pgap:.55},
    dlg:{color:'#1d1d22'},nar:{color:'#58585f',italic:true,op:1},
    sp:{avatar:false,name:true,nameSize:23}}
];

/* PC통신 — 파란 화면 · 갈무리11 · 창 테두리 */
BUILTIN.push({id:'pc',name:'PC통신',desc:'파란 화면 · 갈무리11',layout:'prose',
  page:{w:960,h:0,pad:{t:0,r:0,b:0,l:0}},
  bg:{type:'solid',color:'#0b0ba8'},
  box:{pad:{t:30,r:40,b:30,l:40}},
  term:{on:true,frame:true,win:true,app:'',head:'{캐릭터} | {제작자}',right:'초기화면 T',title:'',status:'명령어안내(H)  다음(N)  이전(P)  초기화면(T)  끝(X)',prompt:'선택>',barBg:'#c4c4cc',barC:'#0b0ba8',frameC:'#e6e6f2'},
  text:{font:'galmuri',size:22,lh:1.8,ls:0,color:'#e8e8f2',pgap:.55},
  dlg:{color:'#ffffff'},nar:{color:'#c7cbe7'},tht:{color:'#55ffff',italic:false,op:1},
  sp:{avatar:false,name:true,namePos:'inline',sep:':',nameColor:'#ffff55',nameW:400},
  mask:{kind:'bar',color:'#aaaaaa'},hr:{style:'dots',color:'#aeb4dc'}});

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

/* 테마 고르기 순서 */
const THEME_ORDER=['novel','photo','photo2','ooc','log','kakao','memo','engrave','engrave2','pc','halfmoon','spread','frame','dusk'];
BUILTIN.sort((a,b)=>{ const i=THEME_ORDER.indexOf(a.id), j=THEME_ORDER.indexOf(b.id); return (i<0?99:i)-(j<0?99:j); });
const BUILTIN_BY={}; BUILTIN.forEach(t=>{ BUILTIN_BY[t.id]=t; });
const LAYOUTS=[['prose','본문'],['novel','웹소설'],['chat','말풍선'],['memo','메모'],['ooc','스레드'],['log','가로줄']];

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
