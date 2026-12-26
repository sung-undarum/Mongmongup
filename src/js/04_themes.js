/* ============================================================
   THEMES — 테마는 '큰 틀'. 값 하나하나는 테마 안에서 다시 바꿀 수 있고(덧씌움),
   덧씌움은 테마마다 따로 남는다.
   ============================================================ */
const T0={
  v:1, name:'', layout:'prose',
  page:{w:1080,h:0,pad:{t:90,r:90,b:90,l:90},fit:true},
  bg:{type:'solid',color:'#ffffff',
    grad:{kind:'linear',angle:180,a:'#ffffff',b:'#e8e8ee',mid:'',cx:50,cy:35,stops:null},
    pat:{kind:'dots',fg:'#000000',bg:'#ffffff',size:12,gap:36,angle:0,op:.12},
    photo:{filter:'none',duoA:'#1e1e1e',duoB:'#bdbdbd',th:50,blur:0,bright:100,contrast:100,sat:100,ox:50,oy:50,zoom:1}},
  sample:{a:'#dbe6ea',b:'#6d8894'},
  sampleImg:'',
  ovl:{on:false,mode:'full',fill:'solid',color:'#000000',op:.3,inset:60,radius:0,gdir:'down',gfrom:25,
    grad:{kind:'linear',angle:180,cx:50,cy:50,stops:[{c:'#00000000',p:0},{c:'#000000',p:100}]}},
  panels:[],
  box:{w:0,auto:'',ah:'center',av:'middle',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000',mode:'text',inset:56}},
  box2:{on:false,w:0,ah:'left',av:'bottom',x:0,y:0,color:'',pad:{t:0,r:0,b:0,l:0},fill:{on:false,color:'#ffffff',op:.88,radius:20,bw:0,bc:'#000000'}},
  text:{font:'pretendard',size:30,lh:1.8,ls:-.02,weight:400,halo:false,blend:'',align:'left',color:'#2a2a2e',pgap:.6,blank:.9,cols:1,colGap:80,indent:0,indentMode:'auto'},
  md:{mode:'style',b:true,i:true,s:true,u:true,wv:true,hl:true},
  split:{mode:'auto',lines:'line',thought:true},
  dlg:{color:'#1d1d1f',bold:false,italic:false,op:1,quote:'auto',addq:false,bub:false,tint:false,bubBg:'#f2f2f5',bubC:'',bubR:18,bubBw:0,bubBc:'#dddddd',bubPx:.75,bubPy:.45},
  nar:{color:'#58585e',bold:false,italic:false,op:1,indent:0,box:true,boxBg:'',bar:true,barC:''},   /* box · bar: 말풍선 테마의 지문 상자 바탕 · 왼쪽 줄 ('' = 말풍선 색 따라 자동) */
  tht:{color:'',bold:false,italic:true,op:.92},
  sp:{avatar:true,name:true,shape:'circle',size:76,gap:18,nameFont:'',nameSize:24,nameW:700,nameColor:'char',nameGap:6,group:true,namePos:'top',sep:'|',userRight:false,avInit:false,avBg:'',autoTint:false},
  title:{show:false,text:'',font:'',size:54,color:'',weight:700,pos:'flow',align:'left',mx:90,my:80,gap:40},
  sign:{show:false,text:'{캐릭터} | {제작자}',font:'',size:22,color:'',pos:'br',mx:46,my:38,op:.75},
  frame:{on:false,inset:60,w:3,color:'#000000',radius:0},
  term:{on:false,frame:false,win:false,app:'',head:'',right:'',title:'',status:'',prompt:'',barBg:'#c4c4cc',barC:'#0b0ba8',frameC:'#e6e6f2'},
  log:{rule:'turn'},
  orn:{kind:'none',color:'',size:22},
  art:{on:false,text:'',size:20,lh:1.12,color:'',op:.16,x:50,y:50,rot:0,bold:false,weight:0,font:''},
  hr:{style:'line',color:'',len:28},
  mask:{kind:'blur',color:'#5a5a5a'},
  hl:{op:.5},
  chat:{bg:'#BACEE0',barBg:'#BACEE0',barC:'#1B2833',meBg:'#FEE500',meC:'#191919',youBg:'#FFFFFF',youC:'#191919',
    nameC:'#3A4957',name2:'',timeC:'#5C6E80',dateBg:'#9FB3C6',dateC:'#FFFFFF',inputBg:'#FFFFFF',r:1,avR:'38%',
    status:true,top:true,input:true,time:true,clock:'9:41',title:'',date:''},
  memo:{bg:'#FFFFFF',barBg:'#FFFFFF',title:'#111114',body:'#2B2B30',sub:'#8E8E93',acc:'#E5A800',tagBg:'#FFF3C2',tagC:'#7A5A00',top:true,date:true,head:'',when:'',tag:'',status:true,clock:'9:41',line:true,home:true},
  thumb:''
};
/* 채팅 색 조합 — 카톡 · 아이메시지 · 빨 파 노 초 보라 · 다크 */
const CHAT_SKINS={
  kakao:{n:'카카오톡',bg:'#BACEE0',barBg:'#BACEE0',barC:'#1B2833',meBg:'#FEE500',meC:'#191919',youBg:'#FFFFFF',youC:'#191919',nameC:'#3A4957',timeC:'#5C6E80',dateBg:'#9FB3C6',dateC:'#FFFFFF',inputBg:'#FFFFFF'},
  imsg:{n:'아이메시지',bg:'#FFFFFF',barBg:'#F8F8FA',barC:'#111114',meBg:'#0A84FF',meC:'#FFFFFF',youBg:'#E9E9EB',youC:'#111114',nameC:'#6E6E73',timeC:'#8E8E93',dateBg:'#EFEFF2',dateC:'#6E6E73',inputBg:'#FFFFFF'},
  coral:{n:'코랄',bg:'#FFF1EF',barBg:'#FFF7F6',barC:'#4A1D19',meBg:'#FF6B5E',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#2B1715',nameC:'#8A3B34',timeC:'#B07A74',dateBg:'#F7CFCA',dateC:'#7A2E28',inputBg:'#FFFFFF'},
  sky:{n:'하늘',bg:'#EAF4FF',barBg:'#F3F8FF',barC:'#14304F',meBg:'#3B8BFF',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#13253A',nameC:'#2D5A8A',timeC:'#7392B3',dateBg:'#D2E5FB',dateC:'#2D5A8A',inputBg:'#FFFFFF'},
  lemon:{n:'레몬',bg:'#FFF9DB',barBg:'#FFFBEA',barC:'#3F3200',meBg:'#FFD43B',meC:'#2E2500',youBg:'#FFFFFF',youC:'#2B2614',nameC:'#7A6318',timeC:'#A3915A',dateBg:'#F6E8A9',dateC:'#6B5610',inputBg:'#FFFFFF'},
  mint:{n:'민트',bg:'#E7F8F0',barBg:'#F1FBF6',barC:'#123F2C',meBg:'#12B886',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#13291F',nameC:'#1F6B4D',timeC:'#6A9A86',dateBg:'#C4ECDA',dateC:'#1F6B4D',inputBg:'#FFFFFF'},
  lavender:{n:'라벤더',bg:'#F1EDFF',barBg:'#F7F5FF',barC:'#2E2160',meBg:'#7C5CFF',meC:'#FFFFFF',youBg:'#FFFFFF',youC:'#231A3D',nameC:'#4E3D99',timeC:'#8E84B8',dateBg:'#DED6FF',dateC:'#4E3D99',inputBg:'#FFFFFF'},
  dark:{n:'다크',bg:'#17181C',barBg:'#1E2025',barC:'#F2F3F7',meBg:'#6E6BFF',meC:'#FFFFFF',youBg:'#2A2C33',youC:'#ECEDF2',nameC:'#A9ACB8',timeC:'#7E8290',dateBg:'#2A2C33',dateC:'#B9BCC7',inputBg:'#24262C'}
};
/* 메모 색 — 애플 메모처럼 바탕은 차분하게, 강조색만 바꾼다 */
const MEMO_SKINS={
  apple:{n:'애플 메모',bg:'#FFFFFF',barBg:'#FFFFFF',title:'#111114',body:'#2B2B30',sub:'#8E8E93',acc:'#E5A800',tagBg:'#FFF3C2',tagC:'#7A5A00'},
  gray:{n:'회색',bg:'#F4F5F7',barBg:'#F4F5F7',title:'#17181B',body:'#33353A',sub:'#8A8D94',acc:'#5B6170',tagBg:'#E6E8EC',tagC:'#40444D'},
  paper:{n:'미색 종이',bg:'#FBF8F1',barBg:'#FBF8F1',title:'#2A2519',body:'#433C2E',sub:'#978C78',acc:'#B08A3E',tagBg:'#F2E9D2',tagC:'#6B5426'},
  coral:{n:'코랄',bg:'#FFF7F6',barBg:'#FFF7F6',title:'#1F1413',body:'#3A2A28',sub:'#A08680',acc:'#FF6B5E',tagBg:'#FFE3DF',tagC:'#9A3329'},
  sky:{n:'하늘',bg:'#F5F9FF',barBg:'#F5F9FF',title:'#111A26',body:'#2A3442',sub:'#8292A6',acc:'#3B8BFF',tagBg:'#DDEBFF',tagC:'#1F4F99'},
  mint:{n:'민트',bg:'#F3FBF7',barBg:'#F3FBF7',title:'#0F1F18',body:'#28372F',sub:'#7F9A8D',acc:'#12B886',tagBg:'#D3F4E6',tagC:'#0D6B4E'},
  lavender:{n:'라벤더',bg:'#F8F6FF',barBg:'#F8F6FF',title:'#17132A',body:'#302A45',sub:'#8D86A8',acc:'#7C5CFF',tagBg:'#E7E0FF',tagC:'#4430A6'},
  night:{n:'밤',bg:'#16171B',barBg:'#16171B',title:'#F4F5F8',body:'#D3D5DC',sub:'#8B8F9A',acc:'#FFD43B',tagBg:'#2A2C33',tagC:'#FFD43B'}
};

const BUILTIN=[
  {id:'plain',name:'기본',desc:'붙여넣은 그대로',layout:'prose',
    page:{w:1080,h:0,pad:{t:104,r:88,b:112,l:88}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:30,lh:1.75,color:'#2b2b30',pgap:.5,blank:.5},
    dlg:{color:'#26262b',quote:'keep'},
    nar:{color:'#6e6e75'},tht:{color:''},
    sp:{avatar:false,name:true,namePos:'inline',sep:'src',srcOnly:true,nameColor:'#8a8a91',nameW:400,group:false}},
  {id:'novel',name:'웹소설',desc:'프로필 · 이름 · 대사',layout:'novel',
    page:{w:1080,h:0,pad:{t:104,r:88,b:112,l:88}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:31,lh:1.72,color:'#2b2b30',pgap:1.0},
    dlg:{color:'#1d1d22',bub:false},
    nar:{color:'#64646b',italic:true},tht:{color:''},
    sp:{avatar:true,name:true,shape:'circle',size:80,gap:18,nameSize:24,nameGap:8,group:false}},   /* 이어지는 대사: 기본 따로보기 — 미리보기에서 대사를 누르면 모아보기 */
  {id:'kakao',name:'카톡',desc:'말풍선 채팅 화면',layout:'chat',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#BACEE0'},
    text:{font:'pretendard',size:36,lh:1.5,color:'#1b1b1b'},
    dlg:{color:'#1b1b1b'},nar:{color:'#1b1b1b'},
    sp:{avatar:true,name:true,shape:'circle'}},
  {id:'memo',name:'메모장',desc:'아이폰 메모 상세',layout:'memo',
    page:{w:1080,h:0,pad:{t:0,r:0,b:0,l:0}},
    bg:{type:'solid',color:'#FFFFFF'},
    text:{font:'pretendard',size:37,lh:1.66,ls:-.014,color:'#2B2B30',pgap:.62},
    dlg:{color:'#2B2B30'},nar:{color:'#2B2B30'},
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
  {id:'screen',name:'스크린',desc:'영화 자막 · 사진 가운데',layout:'prose',
    page:{w:1920,h:803,pad:{t:60,r:120,b:56,l:120}},
    bg:{type:'photo',color:'#000000',photo:{filter:'none'}},
    scr:{fit:'band',band:74},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:false,mode:'full',color:'#000000',op:0},
    box:{w:1500,ah:'center',av:'bottom'},
    text:{font:'chosungu',size:40,lh:1.5,color:'#ffe14a',align:'center',pgap:.3,stroke:{on:true,c:'#000000',w:3}},
    dlg:{color:'',quote:'none',bold:true},nar:{color:''},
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
  {id:'photo3',name:'사진 배경 3',desc:'사진 색 글상자',layout:'prose',
    page:{w:1080,h:1350,pad:{t:120,r:110,b:120,l:110}},
    bg:{type:'photo',color:'#16303a',photo:{filter:'none'}},
    sample:{a:'#3f6f7d',b:'#0f2a33'},
    sampleImg:'assets/samples/photo.jpg',
    ovl:{on:false,mode:'full',color:'auto',op:.2},
    box:{w:780,ah:'center',av:'middle',pad:{t:64,r:66,b:64,l:66},fill:{on:true,color:'pal',op:1,radius:4,bw:0,bc:'#000000'}},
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
    dlg:{color:'#ffffff'},nar:{color:'#fcfafc'},tht:{color:''},
    sp:{avatar:false,name:false,namePos:'inline'}},
  {id:'ooc',name:'말풍선',desc:'얼굴 · 이름 · 말풍선',layout:'ooc',
    page:{w:1080,h:0,pad:{t:96,r:80,b:104,l:80}},
    bg:{type:'solid',color:'#ffffff'},
    text:{font:'pretendard',size:30,lh:1.7,color:'#2b2b30',pgap:1.0},
    dlg:{color:'#1d1d22',bub:true,bubBg:'#f2f3f5',bubR:28,bubBw:0,bubBc:'#e6e6ea',bubPx:.9,bubPy:.62},
    nar:{color:'#606067'},tht:{color:''},
    sp:{avatar:true,name:true,shape:'circle',size:78,gap:22,nameSize:23,nameGap:10,userRight:true}},
  {id:'log',name:'가로줄',desc:'화자 줄 · 종이',layout:'log',
    page:{w:1080,h:0,pad:{t:96,r:92,b:104,l:92}},
    bg:{type:'solid',color:'#FCFCFD'},
    text:{font:'pretendard',size:28,lh:1.95,color:'#2A2D35',pgap:.55},
    dlg:{color:'#1B1E25'},nar:{color:'#626977',italic:true,op:1},
    sp:{avatar:false,name:true,nameSize:23,autoTint:true}}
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
const THEME_ORDER=['plain','novel','photo','photo2','photo3','ooc','log','kakao','memo','engrave','engrave2','pc','halfmoon','spread','frame','dusk'];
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
  /* 사진 색 글상자 테마(사진 배경 3): 자동 글자 색을 사진에서 뽑은 색으로 */
  palText:function(th){ return !!th&&(th.id==='photo3'||th.palText===true||th.desc==='사진 색 글상자'); },   /* 예전에 만든 사본도(설명이 같다) */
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
    if(typeof UI!=='undefined'&&UI._cap){ UI._cap.push([id,path]); return; }   /* 슬라이더 ‘기본으로’가 어느 값을 바꾸는지 알아보는 중 */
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
  /* 테마에 박힌 제목 글({제목} 자리가 없는 글) — 어느 글에서든 그 제목이 나온다 */
  fixedTitle:function(id){ const x=String((this.eff(id).title||{}).text||'').trim(); return x&&!/\{제목\}/.test(x)?x:''; },
  /* 제목 고정 풀기: 다시 글마다 제 제목 */
  freeTitle:async function(id){
    const o=this.ov[id]; if(o&&o.title){ delete o.title.text; prune(o); this._persistOv(id); }
    if(!this.fixedTitle(id)) return;
    if(this.user[id]){ const t=this.user[id]; t.title.text=''; t.t=Date.now(); await Store.set('theme:'+id,t); }
    else{ this.setOv(id,'title.text','{제목}'); this._persistOv(id); }
  },
  /* doc 을 주면: 지금 글의 사진 · 효과를 새 테마의 기본값으로, 이 글의 제목은 테마가 아니라 글에 */
  saveAs:async function(id,name,doc,pi){
    const t=merge(this.base(id),this.ov[id]||{}), fx=doc?this.fixedTitle(id):'';
    if(fx){ t.title.text=''; if(!doc.ttl&&fx!==String(doc.title||'').trim()) doc.ttl=fx; }
    const mh=doc&&t.layout==='memo'?String((t.memo||{}).head||'').trim():'';   /* 메모의 제목 칸도 같게 */
    if(mh){ t.memo.head=''; if(!doc.ttl&&mh!==String(doc.title||'').trim()) doc.ttl=mh; }
    if(doc&&typeof bakeThemePhoto==='function') bakeThemePhoto(t,doc,id,pi);
    delete t.builtin;
    if(this.palText(Object.assign({},t,{id:id}))) t.palText=true;   /* 사진 색 글상자 테마의 사본도 글자 색은 사진 색에서 */
    t.id='u'+uid(6); t.name=name||((t.name||'테마')+' 사본'); t.ct=Date.now(); t.t=Date.now();
    this.user[t.id]=t;
    await Store.set('theme:'+t.id,t);
    /* 덧씌움도 그대로 옮긴다 — 직접 고른 글자 색 · 자동 여부가 사본에서도 같게 */
    const o=this.ov[id]; if(o&&Object.keys(o).length){
      const c=JSON.parse(JSON.stringify(o));
      if(fx&&c.title) delete c.title.text;
      if(mh&&c.memo) delete c.memo.head;
      if(t.photo0){ if(c.bg) delete c.bg.photo; delete c.panels; }   /* 사진 효과는 방금 테마에 담았다 */
      prune(c); this.ov[t.id]=c; this._persistOv(t.id);
    }
    return t.id;
  },
  /* doc 을 주면 지금 글의 사진 · 자리 · 효과도 이 테마의 기본값으로 (뒤에 dropBaked 로 글 쪽을 비운다) */
  bake:async function(id,doc,pi){
    if(!this.user[id]) return this.saveAs(id);
    const t=merge(this.user[id],this.ov[id]||{}); t.t=Date.now();
    if(doc&&typeof bakeThemePhoto==='function') bakeThemePhoto(t,doc,id,pi);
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
