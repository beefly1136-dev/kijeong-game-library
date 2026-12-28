(()=>{'use strict';
/* 읽지 못한 영수증 — 「읽지 못한 마음」 2편. 화면 구성과 UI는 1편 엔진을 그대로 씀 */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const won=n=>n.toLocaleString('ko-KR')+'원';
const A=n=>'assets/'+n;
const KEY='unread-receipt-v2';
const store={get(k=KEY){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(v,k=KEY){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(){try{localStorage.removeItem(KEY)}catch(e){}}};
const fresh=()=>({v:1,name:'',sid:'',stage:'intro',ch:0,map:'home',x:0,y:0,dir:0,f:{},rights:[],bud:{shoe:0,gift:0},pay:[],chat:{},shown:{},end:0,rep:null,clues:[],hintUsed:{}});
let S=fresh();
const P={x:0,y:0,dir:0,moving:false,path:null,then:null,trail:[],sis:{x:0,y:0,dir:0,mv:false}};
const save=()=>{S.x=P.x;S.y=P.y;S.dir=P.dir;store.set(S)};
const F=k=>!!S.f[k];
const setF=(k,v=1)=>{S.f[k]=v;save();hud()};
/* ---------- 소리 ---------- */
const SND={on:store.get('ur-snd')!=='off',vol:+(store.get('ur-vol')??.8),bgm:null,cur:'',cache:{},last:{}},SV={};
function sfx(n){if(!SND.on)return null;const now=Date.now();if(now-(SND.last[n]||0)<140)return null;SND.last[n]=now;
  try{const a=(SND.cache[n]=SND.cache[n]||new Audio('assets/snd/'+n+'.mp3')).cloneNode();a.volume=Math.min(1,SND.vol*(SV[n]||1));a.play().catch(()=>{});return a}catch(e){return null}}
function bgm(n){const g=SND.vol*.7;if(n===SND.cur&&SND.bgm){SND.bgm.volume=SND.on?g:0;if(SND.on)SND.bgm.play().catch(()=>{});else SND.bgm.pause();return}
  const old=SND.bgm;SND.cur=n;SND.bgm=null;if(old){let v=old.volume;const t=setInterval(()=>{v-=.04;if(v<=0){clearInterval(t);old.pause()}else old.volume=v},60)}
  if(!n)return;let a;try{a=new Audio('assets/snd/'+n+'.mp3')}catch(e){return}a.loop=true;a.volume=0;SND.bgm=a;if(!SND.on)return;a.play().catch(()=>{});
  let v=0;const t=setInterval(()=>{if(SND.bgm!==a){clearInterval(t);return}const m=SND.on?SND.vol*.7:0;v+=.02;if(v>=m){a.volume=m;clearInterval(t)}else a.volume=v},60)}
const sndApply=()=>bgm(SND.cur);
/* 배경음악 — M1 타이틀·프롤로그, M2 집, M3 버스, M4 쇼핑몰 1층, M5 푸드코트, M6 긴장, M7 5장 집, M8 생신·엔딩 */
const bgmFor=()=>S.stage==='play'?(S.ch===5&&S.map==='home'?'M7':{home:'M2',mall1:'M4',mall2:'M5'}[S.map]):S.stage==='ch2'?'M3':S.stage==='intro'?'M1':'M8';
const bgmNow=()=>bgm(bgmFor()),tense=()=>bgm('M6');
addEventListener('pointerdown',()=>{if(SND.on&&SND.bgm&&SND.bgm.paused)SND.bgm.play().catch(()=>{})},true);
function sndWarm(){if(SND.warm)return;SND.warm=1;for(const i of[1,2,3,4,8,9,10,11,14,15]){try{const a=new Audio('assets/snd/S'+i+'.mp3');a.preload='auto';SND.cache['S'+i]=a}catch(e){}}}
/* ---------- 이미지 ---------- */
const IMG={};
const NEED=['bg_home.jpg','bg_mall1.jpg','bg_mall2.jpg','title.jpg',...['yunseul','sister','mother','grandma','clerk'].map(k=>`npc_${k}.png`),
  ...['yunseul','sister'].flatMap(k=>[0,1,2,3,4].map(i=>`p_${k}_${i}.webp`)),...['mother','grandma','clerk'].flatMap(k=>[0,1,2].map(i=>`p_${k}_${i}.webp`)),
  ...[1,2,3,4].map(i=>`end_${i}.webp`),...[1,2,3,4,5,6,7,8,9].map(i=>`av_${i}.webp`),...[1,2,3,4,5,6,7,8].map(i=>`sns_${i}.webp`),...['v1_1','v1_2','v1_3','v2_1','v2_2','v2_3','v3_1','v3_2','v3_3'].map(k=>k+'.webp'),
  ...['label_tag','warranty','shoe_aero','shoe_cheap','shoe_step','cream_shelf','parcel','pad_ad','pad_real','lightstick','birthday','chat_harin','chat_oldshoe','food_tteok','food_fry','food_sundae','food_eomuk','food_drink'].map(k=>k+'.webp'),'bus.jpg','bus_sisters.webp','photo_bday.webp','photo_autumn.webp'];
const loadImgs=()=>{let d=0;return Promise.all(NEED.map(n=>new Promise(r=>{const i=new Image();i.onerror=()=>{const k=(i._n=(i._n||0)+1);if(k<4)setTimeout(()=>{i.src='assets/'+n+'?r='+k},400*k);else done()};i.onload=()=>done();const done=()=>{if(i._d)return;i._d=1;d++;$('#tLoad').textContent=`그림을 불러오는 중… ${Math.round(d/NEED.length*100)}%`;r()};i.src='assets/'+n;IMG[n.split('.')[0]]=i})))};
/* ---------- 맵 ---------- */
const MAP={};
for(const k in MAPS){const m=MAPS[k],s=m.s,sc=r=>r.map(v=>v*s);
  MAP[k]={k,bg:m.bg.split('/').pop().split('.')[0],W:1536*s,H:1024*s,walk:m.walk.map(sc),block:m.block.map(sc),start:sc(m.start),
    spots:Object.fromEntries(Object.entries(m.spots).map(([n,p])=>{p=sc(p);return[n,{x:p[0],y:p[1],ax:p[2]??p[0],ay:p[3]??p[1]+44*s}]}))}}
const inR=(r,x,y)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
function ptFree(m,x,y){let ok=false;for(const r of m.walk)if(inR(r,x,y)){ok=true;break}if(!ok)return false;for(const r of m.block)if(inR(r,x,y))return false;return true}
const boxFree=(m,x,y)=>ptFree(m,x-11,y-7)&&ptFree(m,x+11,y-7)&&ptFree(m,x-11,y+2)&&ptFree(m,x+11,y+2)&&ptFree(m,x,y-7)&&ptFree(m,x,y+2);
function findPath(m,sx,sy,tx,ty){
  const C=16,cols=Math.ceil(m.W/C),rows=Math.ceil(m.H/C),memo=new Int8Array(cols*rows);
  const fr=(cx,cy)=>{if(cx<0||cy<0||cx>=cols||cy>=rows)return false;const i=cy*cols+cx;if(!memo[i])memo[i]=boxFree(m,cx*C+8,cy*C+8)?1:2;return memo[i]===1};
  const nearFree=(cx,cy,R)=>{if(fr(cx,cy))return[cx,cy];for(let r=1;r<=R;r++){let b=null,bd=1e9;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(fr(cx+dx,cy+dy)){const d=dx*dx+dy*dy;if(d<bd){bd=d;b=[cx+dx,cy+dy]}}}if(b)return b}return null};
  const t=nearFree(Math.floor(tx/C),Math.floor(ty/C),8),s=nearFree(Math.floor(sx/C),Math.floor(sy/C),3);if(!t||!s)return null;
  const prev=new Int32Array(cols*rows).fill(-1),q=[s[1]*cols+s[0]],goal=t[1]*cols+t[0];prev[q[0]]=q[0];
  const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  for(let h=0;h<q.length;h++){const c=q[h];if(c===goal)break;const cx=c%cols,cy=(c/cols)|0;
    for(const[dx,dy]of D){const nx=cx+dx,ny=cy+dy;if(!fr(nx,ny))continue;if(dx&&dy&&(!fr(cx+dx,cy)||!fr(cx,cy+dy)))continue;const n=ny*cols+nx;if(prev[n]<0){prev[n]=c;q.push(n)}}}
  if(prev[goal]<0)return null;const out=[];for(let c=goal;c!==prev[c];c=prev[c])out.push([(c%cols)*C+8,((c/cols)|0)*C+8]);out.reverse();
  if(boxFree(m,tx,ty)&&Math.floor(tx/C)===t[0]&&Math.floor(ty/C)===t[1])out.push([tx,ty]);return out}

/* ---------- 화면 공통 ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');let dpr=1,zoom=1,camx=0,camy=0,busy=false,touch=false;
function resize(){dpr=Math.min(window.devicePixelRatio||1,2);const w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(!w||!h||w===cv.width&&h===cv.height)return;cv.width=w;cv.height=h}
cv.addEventListener('contextrestored',()=>{cv.width=0;resize()});
const overlayOpen=()=>busy||!$('#zoom').hidden||!$('#miniOv').hidden||!$('#dlg').hidden||!$('#phone').hidden||!$('#modal').hidden||!$('#title').hidden||!$('#ch2').hidden||S.stage!=='play';
const reImg=k=>{const i=IMG[k];if(!i||!i.complete||i._w)return;i._w=1;setTimeout(()=>{i._w=0;i.src='assets/'+NEED.find(n=>n.split('.')[0]===k)+'?t='+Date.now()},1500)};
function toast(t){for(const o of $('#toast').children)if(o.textContent===t)return;const d=el('div',null,esc(t));$('#toast').append(d);setTimeout(()=>d.remove(),2600)}
const PLACE={home:'집',mall1:'쇼핑몰 1층',mall2:'쇼핑몰 2층 푸드코트'};
async function fade(fn,to){const f=$('#fade');f.innerHTML=`<div class="fbg" style="background-image:url(assets/${MAP[to].bg}.jpg)"></div><b>${PLACE[to]}</b>`;f.classList.add('on');await wait(420);await fn();await wait(650);f.classList.remove('on')}

/* ---------- 대화 (1편과 같은 큰 팝업) ---------- */
const CH={yunseul:{n:'윤슬',p:'yunseul'},sister:{n:'언니',p:'sister'},mother:{n:'엄마',p:'mother'},grandma:{n:'할머니',p:'grandma'},clerk:{n:'판매원',p:'clerk'},counsel:{n:'상담원 (1372 소비자상담센터)'},seller:{n:'판매자'},nar:{n:''},note:{n:'소비 노트'}};
const KM2={y:'yunseul',s:'sister',m:'mother',g:'grandma',c:'clerk',v:'counsel',r:'seller',x:'nar',n:'note'};
let advance=null,pick=null;
function showLine(who,text,ex=0){const c=CH[who],por=$('#dPor'),box=$('#dBox');$('#dlg').hidden=false;
  if(c.p){por.src=`assets/p_${c.p}_${typeof ex==="number"?ex:0}.webp`;por.style.visibility='visible';por.alt=c.n+' 초상'}else por.style.visibility='hidden';
  box.className=who==='note'?'note':who==='nar'?'nar':'';$('#dlg').classList.toggle('center',!c.p);
  const di=$('#dImg'),pic=typeof ex==='string'&&ex[0]==='@';di.hidden=!pic;$('#dlg').classList.toggle('doc',pic);$('#dZoom').hidden=!pic;if(pic){di.src=`assets/${ex.slice(1)}`;di.alt=''}
  $('#dName').textContent=c.n;$('#dName').style.visibility=c.n?'visible':'hidden';
  const dn=$('#dNext');dn.className='';dn.textContent='▼ 스페이스 또는 터치';
  if(who==='note'){const q=typeof ex==='string'&&ex[0]!=='@'?ex:'';$('#dText').innerHTML=(q?`<div class="ntq"><small>방금 고른 말</small>${esc(q)}</div>`:'')+`<div class="ntw"><small>${q?'왜 아쉬울까?':'기억해 두기'}</small>${hl(text)}</div>`;dn.className='ntb';dn.textContent=q?'다시 골라 보기 ▶':'확인 ▶'}
  else $('#dText').textContent=text;$('#dCh').innerHTML='';box.scrollTop=0}
const HL=/(신유형 광고|개인적 원천|상업적 원천|중립적 원천|문제 인식|정보 탐색|대안 평가|구매 후 평가|단위 가격|청약 철회|모방 소비|과시 소비|충동 소비|과소비|나 전달법|공감적 경청|맞춤형 광고|소비자 문제|피해 구제|사업자 정보|보증 기간|별점 테러)/g;
const hl=t=>esc(t).replace(/\n/g,'<br>').replace(HL,m=>`<b>${m}</b>`);
const say1=(who,text,ex)=>new Promise(r=>{showLine(who,text,ex);$('#dNext').hidden=false;pick=null;advance=()=>{advance=null;r()}});
const ask1=(line,opts)=>new Promise(r=>{showLine(...line);$('#dNext').hidden=true;advance=null;
  pick=i=>{if(i<0||i>=opts.length)return;pick=null;r(i)};
  opts.forEach((o,i)=>{const b=el('button','ch',`<i>${i+1}</i>${esc(o.t)}`);if(o.ok)b.dataset.ok='1';b.onclick=()=>pick&&pick(i);$('#dCh').append(b)})});
/* 짧은 표기: 'y3' = 윤슬 표정 3, 'n' = 소비 노트, 'x' = 해설 */
const L=(k,t,img)=>[KM2[k[0]],t,img?'@'+img:(k.length>1?+k.slice(1):0)];
const say=(k,t,img)=>say1(...L(k,t,img));
async function talk(lines){for(const l of lines)await say(...l);$('#dlg').hidden=true}
async function quiz(k,t,opts){for(;;){const i=await ask1(L(k,t||'…'),opts),o=opts[i];if(!o.ok)sfx('S9');if(o.r)await say(...o.r);if(o.ok){return i}await say1('note',o.why,o.t)}}
async function scene(fn){if(busy)return;busy=true;P.path=null;P.then=null;keys.clear();try{await fn()}finally{if(!advance&&!pick)$('#dlg').hidden=true;busy=false;save();hud()}}
$('#dlg').addEventListener('click',e=>{if(e.target.closest('.ch'))return;if(e.target.id==='dImg'||e.target.id==='dZoom'){zoomImg($('#dImg').src);return}advance&&advance()});
function zoomImg(src){$('#zImg').src=src;$('#zoom').hidden=false}
$('#zoom').onclick=()=>{$('#zoom').hidden=true};
document.addEventListener('click',e=>{const z=e.target.closest&&e.target.closest('img.zm');if(z){e.stopPropagation();zoomImg('assets/'+z.dataset.z)}},true);

/* ---------- 모달 ---------- */
const modal=h=>{const b=$('#mBox');b.innerHTML=h;b.classList.remove('wide','full');$('#modal').hidden=false;b.scrollTop=0;keys.clear();return b};
const closeModal=()=>{$('#modal').hidden=true};
let mDone=null;
function mp(html,o={}){$('#dlg').hidden=true;const b=modal(html);b.classList.toggle('wide',!!o.wide);b.classList.toggle('full',!!o.full);return new Promise(r=>{mDone=v=>{mDone=null;closeModal();r(v)}})}
const mdone=v=>mDone&&mDone(v);const mb=()=>$('#mBox');
function pickUI(q,opts,n,btn){return `<div class="pkq">${q}</div><div class="pkn">눌러서 고르기 (다시 누르면 취소)<span id="pkc">0 / ${n}</span></div><div class="pk">${opts.map((o,i)=>`<button data-i="${i}" ${o[1]?'data-ok="1"':''}><i><span>${i+1}</span></i>${o[0]}</button>`).join('')}</div><button class="btn" id="cok">${btn}</button>`}
function pickBind(n){const bs=[...mb().querySelectorAll('.pk button')],up=()=>{mb().querySelector('#pkc').textContent=`${bs.filter(b=>b.classList.contains('on')).length} / ${n}`};
  bs.forEach(b=>b.onclick=()=>{if(!b.classList.contains('on')&&bs.filter(x=>x.classList.contains('on')).length>=n){toast(`${n}가지까지 고를 수 있어요. 먼저 하나를 취소하세요.`);return}b.classList.toggle('on');sfx('S3');up()});
  mb().querySelector('#cok').onclick=()=>{const s=bs.filter(b=>b.classList.contains('on')).map(b=>+b.dataset.i);if(s.length<n)return toast(`${n}가지를 골라 주세요.`);mdone(s)}}
function chipsPick(sel,max){mb().querySelectorAll(sel).forEach(c=>c.onclick=()=>{if(!c.classList.contains('on')&&max&&mb().querySelectorAll(sel+'.on').length>=max)return;c.classList.toggle('on');sfx('S3')})}

/* ---------- 소비자 권리 카드 ---------- */
const RIGHTS={safe:['안전할 권리','상품이나 서비스로부터 생명·신체·재산상의 위험에서 안전하게 보호받을 권리'],info:['정보를 제공받을 권리','상품을 선택할 때 필요한 지식과 정보를 제공받을 권리'],choice:['선택할 권리','거래 상대, 구입 장소, 가격, 거래 조건 등을 자유롭게 선택할 권리'],voice:['의견을 반영시킬 권리','소비 생활에 영향을 주는 정책과 사업 활동에 의견을 표현하고 반영시킬 권리'],comp:['피해 보상을 받을 권리','피해에 대해 신속하고 공정한 절차에 따라 적절한 보상을 받을 권리'],edu:['교육을 받을 권리','합리적인 소비 생활을 위해 필요한 교육을 받을 권리'],group:['단체 조직 및 활동할 권리','스스로의 권익을 높이기 위해 단체를 조직하고 활동할 권리'],env:['쾌적한 환경에서 소비할 권리','안전하고 쾌적한 소비 생활 환경에서 소비할 권리']};
const WHERE={info:'2장 · 광고와 정보 가려내기',edu:'2장 · 정보 카드 나누기',choice:'3장 · 운동화 비교하고 고르기',safe:'3장 · 표시 없는 운동화 피하기',env:'3장 · 쇼핑백 대신 가방',group:'4장 · 중고 거래 사기 신고',comp:'5장 · 패딩 환불받기',voice:'5장 · 사실에 근거한 후기'};
const ORDER=['safe','info','choice','voice','comp','edu','group','env'];
const rightsView=()=>`<div class="rc">${ORDER.map((k,ix)=>S.rights.includes(k)?`<div><i class="rn">${ix+1}</i><b>${RIGHTS[k][0]}</b>${RIGHTS[k][1]}<br><small>${WHERE[k]}</small></div>`:`<div class="off"><i class="rn">${ix+1}</i><b>?</b>아직 얻지 못한 카드</div>`).join('')}</div>`;
async function gainRight(k,why){if(S.rights.includes(k))return;S.rights.push(k);save();hud();sfx('S11');
  const p=mp(`<h2>소비자 권리 카드 획득 (${S.rights.length}/8)</h2><div class="rc" style="margin:10px 0"><div><i class="rn">${ORDER.indexOf(k)+1}</i><b>${RIGHTS[k][0]}</b>${RIGHTS[k][1]}</div></div><div class="note2">${why}</div><button class="btn" id="cok">확인</button>`);mb().querySelector('#cok').onclick=()=>mdone();await p}
function rightsModal(){const b=modal(`<h2>소비자 8대 권리 카드 (${S.rights.length}/8)</h2><p>소비자기본법은 소비자의 8대 권리를 정하고 있어요. 게임을 하며 하나씩 모아 보세요.</p>${rightsView()}<button class="btn" id="cok">닫기</button>`);b.classList.add('wide');b.querySelector('#cok').onclick=closeModal}
/* ---------- 단서 수첩 · 힌트 · 자물쇠 (방탈출) ---------- */
const CLUE={
  note:['서랍 포스트잇','내 글씨로 적혀 있다: <b>"서랍 비밀번호는 내 생일! (월·일)"</b>'],
  idcard:['학생증','책가방 앞주머니에 있던 윤슬의 학생증. 생년월일이 <b>2013년 5월</b>까지만 보이고, 뒷자리는 스티커로 가려져 있다.'],
  photo:['벽에 걸린 사진','케이크 앞에서 찍은 사진. 아래에 <b>"열한 번째 내 생일, 23일 ♡"</b>이라고 적혀 있다.'],
  frame:['침대 옆 액자','은행나무 앞에서 언니와 찍은 사진. <b>"언니 생일, 11월 2일"</b>이라고 적혀 있다.'],
  money:['용돈 봉투','할머니 선물을 사려고 모아 둔 30,000원'],
  hoodad:['후디랩 광고 캡처','스냅로그 광고 "hoodie.lab": <b>한정판 자수 후드</b>, 오늘 자정까지만! 언니가 장바구니에 넣어 둔 후드다.'],
  story:['언니가 보낸 사진','언니의 모아톡 사진. 뒤로 <b>후드티가 걸린 옷걸이</b>, <b>피팅룸 커튼</b>, <b>"한정판 10분 타임세일"</b> 포스터가 보인다.','story'],
  guide:['1층 안내도','신발 매장 A(에어로런) · 할인 매대 · 신발 매장 C(스텝핏) · <b>후디랩(의류·피팅룸)</b> · 모아 드럭스토어 · 고객센터'],
  account:['사기 의심 계좌','모아은행 <b>302-1188-104577</b> (김○○) — 이웃장터 채팅에서'],
  rc1:['영수증 조각 ①','비닐 포장 사이에 끼어 있던 종이 조각'],rc2:['영수증 조각 ②','테이프 조각 밑에 붙어 있던 종이 조각'],rc3:['영수증 조각 ③','상자 뚜껑 안쪽에 붙어 있던 종이 조각'],
  label:['택배 송장 스티커','보내는 곳 패션하우스 모아 → 받는 사람 윤○○ (언니)<br><b>배송 완료: 12월 24일</b>'],
  receipt:['되살린 주문 영수증','주문일 12월 19일 23:58 · 숏패딩 49,000원 · <b>계좌 이체(현금)</b> · 판매자 연락처 <b>휴대 전화 번호뿐</b> · 사업자 번호 없음'],
  boxnote:['선물 상자 쪽지','언니의 퀴즈: 오늘까지 지킨 권리 네 가지의 <b>카드 번호</b>를 차례로 누르면 열린다.']};
const CLUE_ORDER=Object.keys(CLUE);
function addClue(k,quiet){S.clues=S.clues||[];if(S.clues.includes(k))return;S.clues.push(k);save();hud();if(!quiet){sfx('S11');toast('📒 단서 수첩에 추가: '+CLUE[k][0])}}
const clueImg=k=>k==='story'?`<img src="${A('story.webp')}" alt="" class="zm" data-z="story.webp">`:k==='photo'||k==='frame'?`<img src="${A(k==='photo'?'photo_bday.webp':'photo_autumn.webp')}" alt="" class="zm" data-z="${k==='photo'?'photo_bday.webp':'photo_autumn.webp'}">`:k==='label'?`<img src="${A('label_box.webp')}" alt="" class="zm" data-z="label_box.webp">`:'';
const clueCards=()=>{const c=(S.clues||[]).filter(k=>CLUE[k]).sort((a,b)=>CLUE_ORDER.indexOf(a)-CLUE_ORDER.indexOf(b));return c.length?`<div class="clues">${c.map(k=>`<div class="clue">${clueImg(k)}<div><b>${CLUE[k][0]}</b><p>${CLUE[k][1]}</p></div></div>`).join('')}</div>`:'<p>아직 모은 단서가 없어요. 조사하면서 단서를 모아 보세요.</p>'};
/* 힌트: 3단계, 단계를 열 때마다 사용 횟수를 남긴다 */
function hintNow(){const f=S.f;
  if(S.ch===1&&F('cart')&&F('grandma')&&F('sis')&&!f.drawer)return HINTS.drawer;
  if(S.ch===3&&f.lost&&!f.found)return HINTS.find;
  if(S.ch===5&&f.refund&&!f.box)return HINTS.box;
  const g=goal()[0]||G2.goal||'';return{k:'goal',t:'지금 할 일',h:[`지금 목표는 "${g}"예요. 왼쪽 위 노란 목표를 확인하세요.`,'미니맵의 노란 점, 바닥의 노란 원, 머리 위 ! 표시가 있는 곳으로 가서 스페이스(또는 [조사])를 눌러요.','휴대전화가 필요한 목표라면 위쪽 [휴대전화] 버튼에서 노란 테두리가 깜빡이는 앱을 눌러요.']}}
const HINTS={drawer:{k:'drawer',t:'책상 서랍 자물쇠',h:['포스트잇에 적힌 "내 생일"을 알아내야 해요. 윤슬의 방 안에서 ! 표시가 있는 물건을 조사해 보세요.','한 가지 단서만으로는 부족해요. 생일의 "월"과 "일"이 서로 다른 물건에 적혀 있어요.','다른 사람의 기념일이 섞여 있을 수 있어요. 윤슬의 생일인지 확인하고, 월과 일을 이어서 세 자리로 누르세요. (예: 8월 15일 → 815)']},
  find:{k:'find',t:'사라진 언니 찾기',h:['언니가 보낸 사진을 눌러 크게 보고, 언니 뒤에 무엇이 있는지 살펴보세요.','그런 물건이 필요한 가게는 어떤 가게일까요? 안내도의 매장 설명을 하나씩 읽어 보세요.','버스에서 언니가 사고 싶어 하던 물건이 있었죠. 수첩의 단서와 사진을 비교해 보세요.']},
  rcfind:{k:'rcfind',t:'영수증 조각 찾기',h:['상자 안, 상자 바깥쪽, 바닥을 나눠서 차례로 살펴보세요.','물건이 겹쳐 있거나 무언가 붙어 있는 곳을 눌러 보세요.','은은하게 깜빡이는 곳을 모두 눌러 보세요. 아무것도 없는 곳도 섞여 있어요.']},
  rcjoin:{k:'rcjoin',t:'영수증 맞추기',h:['집에 있는 영수증을 떠올려 보세요. 맨 위에는 보통 무엇이 적혀 있나요?','찢어진 자리를 보세요. 맨 위 조각과 맨 아래 조각은 한쪽 가장자리가 반듯해요.','조각마다 적힌 내용이 가게, 물건, 결제 중 무엇에 대한 것인지 먼저 나눠 보세요.']},
  rclight:{k:'rclight',t:'흐린 글씨 읽기',h:['[손전등 켜기]를 누른 다음, 영수증 위를 손가락이나 마우스로 문질러 보세요.','별표(★)가 붙은 줄이 중요한 줄이에요.','오른쪽 목록에서 아직 체크되지 않은 항목이 무엇인지 보고, 영수증을 위에서 아래로 천천히 비춰 보세요.']},
  rcdate:{k:'rcdate',t:'청약 철회 마감일',h:['언제 받았는지가 중요해요. 송장 스티커에서 날짜를 찾아보세요.','주문한 날이 아니라 "받은 날"부터 날짜를 세어야 해요.','받은 날에 7일을 더한 날짜를 월 두 자리, 일 두 자리로 이어서 누르세요. (예: 3월 5일 → 0305)']},
  box:{k:'box',t:'선물 상자 자물쇠',h:['쪽지에 적힌 네 가지 일이 게임의 몇 장에서 있었는지 떠올려 보세요.','권리 카드를 펼치면 카드마다 어디에서 얻었는지 적혀 있어요. 쪽지의 내용과 비교해 보세요.','쪽지에 적힌 순서대로 카드 왼쪽 위의 번호를 이어서 누르세요. 카드 번호는 1번부터 8번까지 있어요.']}};
function hintHTML(H){const n=(S.hintUsed||{})[H.k]||0;return `<div class="hintb" data-k="${H.k}"><div class="hh">💡 힌트 · ${H.t} <small>(${n}/3 사용)</small></div>${H.h.slice(0,n).map((t,i)=>`<p><b>힌트 ${i+1}</b> ${t}</p>`).join('')}${n<3?`<button class="hbtn">힌트 ${n+1} 보기</button>`:''}</div>`}
function hintBind(root,H){const b=root.querySelector(`.hintb[data-k="${H.k}"] .hbtn`);if(b)b.onclick=()=>{S.hintUsed=S.hintUsed||{};S.hintUsed[H.k]=Math.min(3,(S.hintUsed[H.k]||0)+1);save();sfx('S3');const box=root.querySelector(`.hintb[data-k="${H.k}"]`);box.outerHTML=hintHTML(H);hintBind(root,H)}}
const hintTotal=()=>Object.values(S.hintUsed||{}).reduce((a,b)=>a+b,0);
/* 수첩: 단서 / 권리 카드 / 힌트 */
function noteModal(tab='clue'){const H=hintNow(),b=modal(`<h2>📒 윤슬의 수첩</h2><div class="ntabs">${[['clue',`단서 (${(S.clues||[]).length})`],['right',`권리 카드 (${S.rights.length}/8)`],['hint','💡 힌트']].map(([k,t])=>`<button data-t="${k}" class="${k===tab?'on':''}">${t}</button>`).join('')}</div>
  <div class="nbody">${tab==='clue'?clueCards():tab==='right'?`<p>소비자기본법이 정한 소비자의 8대 권리예요. 카드 왼쪽 위 숫자가 카드 번호예요.</p>${rightsView()}`:hintHTML(H)}</div><button class="btn" id="cok">닫기</button>`);
  b.classList.add('wide');b.querySelectorAll('.ntabs button').forEach(x=>x.onclick=()=>{sfx('S3');noteModal(x.dataset.t)});if(tab==='hint')hintBind(b,H);b.querySelector('#cok').onclick=closeModal}
/* 통일된 자물쇠 화면 (1편 codeLock과 같은 모양) */
function lockUI(o){return new Promise(res=>{let v='';const p=mp(`${o.art||''}<h2>🔒 ${o.title}</h2><div class="note2">${o.desc}</div>${o.extra||''}<div class="code">${'<i></i>'.repeat(o.ans.length)}</div>
   <div class="kp">${[...'123456789'].map(k=>`<button>${k}</button>`).join('')}<button class="x">지움</button><button>0</button><button class="ok">확인</button></div><p id="gMsg" class="gmsg"></p>${o.hint?hintHTML(o.hint):''}<button class="btn sub" id="lx">${o.quit||'나중에 다시 하기'}</button>`,{wide:true});
  const b=mb();window.__lockAns=o.ans;const m=b.querySelector('#gMsg'),draw=()=>b.querySelectorAll('.code i').forEach((e,i)=>e.textContent=v[i]||'');
  b.querySelectorAll('.kp button').forEach(x=>x.onclick=()=>{if(x.classList.contains('x'))v=v.slice(0,-1);
    else if(x.classList.contains('ok')){if(v===o.ans){m.textContent='찰칵! 열렸다.';sfx('S10');b.querySelectorAll('.kp button,#lx').forEach(y=>y.disabled=true);b.querySelector('.code').classList.add('open');setTimeout(()=>mdone(true),800);return}
      m.textContent=v.length<o.ans.length?`숫자 ${o.ans.length}개를 눌러 주세요.`:(o.wrong||'번호가 맞지 않는다.');m.style.color='#c0392b';sfx('S9');v=''}
    else{if(v.length<o.ans.length){v+=x.textContent;sfx('S8')}m.textContent='';m.style.color=''}draw()});
  if(o.hint)hintBind(b,o.hint);if(o.bind)o.bind(b);b.querySelector('#lx').onclick=()=>mdone(false);p.then(res)})}
const lockArt=(kind)=>({
  drawer:`<div class="lkw drw"><img src="${A('drawer.webp')}" alt="잠긴 책상 서랍"><div class="memo"><span>비밀번호는</span><b>내 생일!</b><span>(월·일)</span></div></div>`,
  box:`<div class="lkw"><img src="${A('giftbox.webp')}" alt="자물쇠를 채운 선물 상자"><div class="pit card" style="left:59%;top:55%;width:14%;height:12%;transform:rotate(9deg);white-space:nowrap">퀴즈다!<br><small>- 언니 -</small></div></div>`,
  date:`<svg class="lkart" viewBox="0 0 320 120"><rect x="100" y="14" width="120" height="96" rx="10" fill="#fffdf8" stroke="#1b2233" stroke-width="3"/><rect x="100" y="14" width="120" height="28" rx="10" fill="#e0704f"/><text x="160" y="34" font-size="15" text-anchor="middle" fill="#fff" font-weight="900">12월</text><text x="160" y="88" font-size="40" text-anchor="middle" fill="#1b2233" font-weight="900">?</text></svg>`})[kind];
const labelArt=()=>`<div class="lkw lbw"><img src="${A('label_box.webp')}" alt="택배 송장 스티커"><div class="lt" style="left:28%;top:34%">받는 분<br><b>윤○○ (언니)</b></div><div class="lt" style="left:51%;top:33.5%"><b>배송 완료</b></div><div class="lt big" style="left:51%;top:38.5%"><b>2026.12.24</b></div><div class="lt" style="left:28%;top:44%">보내는 분<br><b>패션하우스 모아</b></div><div class="lt" style="left:51%;top:43.5%">내용물: 의류(패딩) 1</div><div class="lt" style="left:30%;top:64.5%">☎ 010-****-1234</div></div>`;
function walletModal(){const b=modal(`<h2>지갑 · 모아페이</h2><div class="wal"><div>운동화 예산<b>${won(S.bud.shoe)}</b></div><div>할머니 선물 예산<b>${won(S.bud.gift)}</b></div></div><h3>이용 내역</h3>${S.pay.length?`<table class="t">${S.pay.map(l=>`<tr><td style="text-align:left">${esc(l[0])}</td><td>${esc(l[1])}</td></tr>`).join('')}</table>`:'<p>아직 내역이 없어요.</p>'}<button class="btn" id="cok">닫기</button>`);b.querySelector('#cok').onclick=closeModal}

/* ---------- 휴대전화 (1편 화면) ---------- */
const RM={sis:{n:'언니',av:'p_sister_0.webp'},cls:{n:'1학년 3반',av:null},mom:{n:'엄마',av:'p_mother_0.webp'},ad1:{n:'모아쇼핑',av:null,c:'#ff5a5f',ad:1},ad2:{n:'에어로런 공식',av:null,c:'#8a6fb0',ad:1},ad3:{n:'후디랩 (광고)',av:null,c:'#b08a3a',ad:1}};
const ROOMS=['sis','ad1','cls','ad2','ad3','mom'];
const AVC=['#c0735a','#5f8f6a','#8a6fb0','#b08a3a','#4f86a8','#a8607c'];
const avc=w=>AVC[[...w].reduce((a,c)=>a+c.charCodeAt(0),0)%AVC.length];
const avH=(w,k)=>{const r=k&&RM[k];if(r&&r.av)return `<span class="av" style="background:#e8e1d2 url(assets/${r.av}) center/cover"></span>`;if(r&&r.c)return `<span class="av" style="background:${r.c}">${esc(r.n.slice(0,1))}</span>`;
  if(k==='cls'&&w==='1학년 3반')return '<span class="av" style="background:#52679f">3반</span>';if(w==='언니')return `<span class="av" style="background:#e8e1d2 url(assets/p_sister_0.webp) center/cover"></span>`;if(w==='엄마')return `<span class="av" style="background:#e8e1d2 url(assets/p_mother_0.webp) center/cover"></span>`;return `<span class="av" style="background:${avc(w)}">${esc(w.slice(0,1))}</span>`};
let ph={app:'home',room:null},revT=0,noteT=0;
const phOpen=()=>!$('#phone').hidden;
const chat=k=>S.chat[k]||(S.chat[k]=[]);
const unread=k=>chat(k).slice(S.shown[k]??0).filter(m=>!m.sys&&!m.me).length;
const totU=()=>ROOMS.reduce((a,k)=>a+unread(k),0);
function notify(room){const ms=chat(room).slice(S.shown[room]??0).filter(m=>!m.sys&&!m.me),f=ms[0];if(!f)return;sfx('S2');const more=ms.length>1?` 외 ${ms.length-1}개`:'';
  if(!phOpen()){toast(`${RM[room].n}: ${f.t.length>24?f.t.slice(0,24)+'…':f.t}`);return}
  const n=$('#phNote');n.innerHTML=`${avH(f.w,room)}<div><b>${esc(RM[room].n)}${more}</b><small>${esc(f.t)}</small></div>`;n.hidden=false;
  n.onclick=()=>{n.hidden=true;ph.app='room';ph.room=room;renderPhone()};clearTimeout(noteT);noteT=setTimeout(()=>n.hidden=true,3600)}
function pushMsg(room,w,t,o={}){const all=(S.shown[room]??0)>=chat(room).length,inRoom=phOpen()&&ph.app==='room'&&ph.room===room;chat(room).push({w,t,...o});
  if(o.me||o.sys||(inRoom&&all)){if(all)S.shown[room]=chat(room).length;if(inRoom&&all&&!o.me&&!o.sys)sfx('S1')}else if(!inRoom)notify(room);
  if(phOpen())renderPhone(!inRoom);hud();store.set(S)}
let phLock=false,phWait=null;
function openPhone(app='home'){ph={app,room:null,num:''};$('#phone').hidden=false;keys.clear();renderPhone()}
function closePhone(){if(S.stage==='intro')return;if(phLock){toast('지금 하던 일을 먼저 마쳐요.');return}$('#phone').hidden=true;if(camRes){const r=camRes;camRes=null;r('cancel')}const w=phWait;phWait=null;w&&w()}
/* ---------- 앱 아이콘 (직접 그린 SVG, 그림 파일처럼 불러와 서로 간섭하지 않게 함) ---------- */
const APPSVG=(()=>{const bg=(a,b,x='')=>`<defs><linearGradient id="g" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9edf4"/></linearGradient><filter id="s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.4" flood-color="#000" flood-opacity=".28"/></filter>${x}</defs><rect width="64" height="64" fill="url(#g)"/>`;
 const teeth=Array.from({length:8},(_,i)=>`<rect x="27.500" y="10" width="9" height="12" rx="2.500" transform="rotate(${i*45} 32 32)"/>`).join('');
 return{
 talk:bg('#54d6c2','#187a6d')+`<path d="M44 22c7 0 11 4 11 9.500 0 3-1.300 5.500-3.500 7.200l.8 5.300-5.800-3c-1 .2-2 .2-3 .1z" fill="#fff" opacity=".45"/><g filter="url(#s)"><path d="M28 14c10.500 0 18.500 6.300 18.500 15S38.500 44 28 44c-1.900 0-3.700-.2-5.400-.6L13.500 48l1.700-8.600C11.600 36.700 9.500 33 9.500 29 9.500 20.300 17.500 14 28 14z" fill="url(#w)"/></g><circle cx="20" cy="29" r="2.700" fill="#1f8a7b"/><circle cx="28" cy="29" r="2.700" fill="#1f8a7b"/><circle cx="36" cy="29" r="2.700" fill="#1f8a7b"/>`,
 video:bg('#ff9a5a','#cf1f4a')+`<g filter="url(#s)"><rect x="10" y="20" width="44" height="31" rx="8" fill="url(#w)"/></g><path d="M27.500 28.500v14.500a1.500 1.500 0 0 0 2.300 1.300l11.300-7.200a1.500 1.500 0 0 0 0-2.600l-11.300-7.300a1.500 1.500 0 0 0-2.300 1.300z" fill="url(#g)"/><path d="M41 26V15.500a5.500 5.500 0 0 1 11 0V29a3.300 3.300 0 0 1-6.600 0V17" fill="none" stroke="#ffe3c9" stroke-width="2.800" stroke-linecap="round"/>`,
 sns:bg('#ffb25e','#6a45e0','<linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd37a"/><stop offset=".5" stop-color="#ff6f91"/><stop offset="1" stop-color="#7a55ea"/></linearGradient>').replace('<stop offset="1" stop-color="#6a45e0"/>','<stop offset=".5" stop-color="#ee4f8b"/><stop offset="1" stop-color="#6a45e0"/>')+`<rect x="18" y="12" width="32" height="36" rx="5" fill="#fff" opacity=".5" transform="rotate(12 34 30)"/><g filter="url(#s)"><rect x="13" y="15" width="33" height="38" rx="5" fill="url(#w)"/></g><rect x="16.500" y="18.500" width="26" height="24" rx="3" fill="url(#p)"/><circle cx="35" cy="25.500" r="3.400" fill="#fff3c4"/><path d="M16.500 39.500l7.500-8.500 6 6 4-3.500 8.500 8v-2a3 3 0 0 1-3 3h-20a3 3 0 0 1-3-3z" fill="#fff" opacity=".85"/><path d="M29.500 51.200c-3-2-4.600-3.300-4.600-5a2.400 2.400 0 0 1 4.600-1 2.400 2.400 0 0 1 4.600 1c0 1.700-1.600 3-4.600 5z" fill="#ee4f8b"/>`,
 market:bg('#b6e36a','#3c9a4e')+`<g filter="url(#s)"><path d="M15 31h34v18a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3z" fill="url(#w)"/><path d="M14 14h36l5 13H9z" fill="#fff"/></g><path d="M14 14h7.200L18.200 27H9zM28.400 14h7.200l1.400 13H27zM42.800 14H50l5 13h-9.200z" fill="#ff8a3d"/><path d="M9 27h9.200a4.600 4.600 0 0 1-9.200 0zM27 27h10a5 5 0 0 1-10 0zM45.800 27H55a4.600 4.600 0 0 1-9.200 0z" fill="#ff8a3d"/><path d="M18.200 27H27a4.400 4.400 0 0 1-8.800 0zM37 27h8.800a4.400 4.400 0 0 1-8.800 0z" fill="#fff"/><path d="M32 47.500c-5-3.300-7.300-5.400-7.300-8.100a3.700 3.700 0 0 1 7.300-1.400 3.700 3.700 0 0 1 7.300 1.400c0 2.700-2.300 4.800-7.300 8.100z" fill="#3c9a4e"/>`,
 shop:bg('#ff9d86','#e93552')+`<path d="M24 24v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><g filter="url(#s)"><path d="M15.500 23h33l2.700 24.500a5 5 0 0 1-5 5.500H17.800a5 5 0 0 1-5-5.500z" fill="url(#w)"/></g><circle cx="24" cy="30" r="2" fill="#e93552"/><circle cx="40" cy="30" r="2" fill="#e93552"/><path d="M24 36a8 8 0 0 0 16 0" fill="none" stroke="#e93552" stroke-width="3.400" stroke-linecap="round"/>`,
 pay:bg('#63a8ff','#1b3fd0')+`<rect x="13" y="13" width="38" height="25" rx="5" fill="#fff" opacity=".4" transform="rotate(-8 32 25)"/><g filter="url(#s)"><rect x="9" y="21" width="46" height="30" rx="6" fill="url(#w)"/></g><rect x="9" y="27" width="46" height="6" fill="#23345f"/><rect x="14" y="40" width="13" height="4" rx="2" fill="#b7c3dc"/><circle cx="45" cy="42.500" r="6.500" fill="#ffc93c"/><path d="M41.300 40l1.700 5.300L45 40.500l2 4.800 1.700-5.300M41 42.300h8" fill="none" stroke="#7a5200" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/>`,
 call:bg('#7be489','#179447')+`<g filter="url(#s)"><path d="M22.300 13.500l5.600 1.200c1.200.3 2 1.200 2.200 2.400l1 7c.1 1-.3 2-1.100 2.600l-4 3a24 24 0 0 0 9.500 9.500l3-4c.6-.8 1.600-1.200 2.600-1.100l7 1c1.200.2 2.100 1 2.400 2.200l1.200 5.600c.3 1.300-.4 2.700-1.600 3.200A19 19 0 0 1 42 47.800C28.500 45.800 18 35.200 16 21.800c0-2.900.8-5 3-6.700 1-.9 2-1.900 3.300-1.600z" fill="url(#w)"/></g>`,
 cam:bg('#8b93a5','#262a35','<radialGradient id="l" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#7fb7ff"/><stop offset=".45" stop-color="#2b4c92"/><stop offset="1" stop-color="#0c1430"/></radialGradient>')+`<g filter="url(#s)"><path d="M12 20h9l3.200-5.200A3 3 0 0 1 26.800 13h10.400a3 3 0 0 1 2.600 1.800L43 20h9a5 5 0 0 1 5 5v21a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V25a5 5 0 0 1 5-5z" fill="url(#w)"/></g><circle cx="32" cy="35" r="12" fill="#2d333f"/><circle cx="32" cy="35" r="9.300" fill="url(#l)"/><circle cx="28.500" cy="31.500" r="2.500" fill="#fff" opacity=".85"/><circle cx="49" cy="27" r="2.200" fill="#ffb02e"/>`,
 gal:bg('#9bdcff','#e9f7ff')+`<circle cx="45" cy="19" r="7" fill="#ffcf3f"/><circle cx="45" cy="19" r="10.500" fill="#ffcf3f" opacity=".25"/><path d="M-2 52l20-25a3 3 0 0 1 4.700 0L42 52v14H-2z" fill="#3fae7a"/><path d="M22 58l17-19a3 3 0 0 1 4.500 0L66 62v6H18z" fill="#2a8c64"/><path d="M20.300 25.700a3 3 0 0 1 2.400 1.300l4.500 5.900-3.600 2.600-3-2.700-3.400 2.500-2.400-1.900 3.200-6.400a3 3 0 0 1 2.300-1.300z" fill="#fff" opacity=".9"/>`,
 set:bg('#c9ced8','#666e7c')+`<g filter="url(#s)" fill="#fff">${teeth}<circle cx="32" cy="32" r="15.500"/></g><circle cx="32" cy="32" r="7" fill="#7b8392"/><circle cx="32" cy="32" r="3.200" fill="#d9dde5"/>`,
 cal:bg('#ffffff','#eef1f6')+`<path d="M0 0h64v19H0z" fill="#f0503f"/><text x="32" y="14" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" font-family="sans-serif">12월</text><text x="32" y="50" font-size="30" font-weight="800" fill="#23293a" text-anchor="middle" font-family="sans-serif">19</text>`,
 music:bg('#ff8fb8','#7440dd')+`<g filter="url(#s)" fill="url(#w)"><path d="M25 18.500a2.500 2.500 0 0 1 2-2.400l18-3.900a2 2 0 0 1 2.500 2v25.600h-4.300V23.300L29.300 26v18H25z"/><ellipse cx="22.300" cy="44.300" rx="7" ry="5.800"/><ellipse cx="40.500" cy="40.300" rx="7" ry="5.800"/></g>`}})();
const appIcon=k=>`<img class="apic" src="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+APPSVG[k]+'</svg>')}" alt="" draggable="false">`;
/* 앱 안에서 쓰는 선 아이콘 */
const LI=(()=>{const w=d=>`<svg class="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;return{
 heart:w('<path d="M12 20.500C6 16.600 3 13.500 3 9.600A4.700 4.700 0 0 1 12 7.800a4.700 4.700 0 0 1 9 1.800c0 3.900-3 7-9 10.900z"/>'),talk:w('<path d="M20.500 11.500a8.300 8.300 0 0 1-12 7.500L3.500 20.500 5 15.700a8.300 8.300 0 1 1 15.500-4.200z"/>'),send:w('<path d="M21 3.500L10.500 14M21 3.500l-6.500 17-4-6.500-6.500-4z"/>'),save:w('<path d="M6 3.500h12v17l-6-4.700-6 4.700z"/>'),
 home:w('<path d="M3.500 11L12 3.800l8.500 7.200v9a1 1 0 0 1-1 1H15v-6H9v6H4.500a1 1 0 0 1-1-1z"/>'),find:w('<circle cx="10.800" cy="10.800" r="6.800"/><path d="M16 16l4.700 4.700"/>'),plus:w('<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>'),reel:w('<rect x="3.500" y="4.500" width="17" height="15" rx="4"/><path d="M10 9.200v5.600l4.800-2.800z"/>'),me:w('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>'),
 up:w('<path d="M7 10.500l4-7a2.500 2.500 0 0 1 2.500 2.800L13 10h5.500a2 2 0 0 1 2 2.400l-1.300 6.400a2 2 0 0 1-2 1.700H7zM7 10.500H3.500v10H7"/>'),down:w('<path d="M17 13.500l-4 7a2.500 2.500 0 0 1-2.500-2.800L11 14H5.500a2 2 0 0 1-2-2.400l1.300-6.400a2 2 0 0 1 2-1.700H17zM17 13.500h3.500v-10H17"/>'),share:w('<path d="M13 5.500l7.500 6-7.500 6V14c-5 0-7.500 1.500-9.500 4.500.5-5 3.500-9 9.500-9.500z"/>'),dl:w('<path d="M12 4v11M7.500 10.800L12 15.300l4.500-4.500M4.500 19.500h15"/>'),clip:w('<circle cx="6.500" cy="6.500" r="2.800"/><circle cx="6.500" cy="17.500" r="2.800"/><path d="M8.800 8.200L20 17M8.800 15.800L20 7"/>'),pin:w('<path d="M9 3.500h6l-.8 6 3.300 3.500h-11l3.300-3.500zM12 13v7.500"/>'),bell:w('<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4"/>'),cart:w('<path d="M3 4.500h2.800l2.500 11h9.500l2.200-8H6.600"/><circle cx="9.500" cy="19.500" r="1.400"/><circle cx="16.500" cy="19.500" r="1.400"/>')}})();
function renderPhone(keep){const top=$('#phTop'),scr=$('#phScr'),bot=$('#phBot'),st=scr.scrollTop,f=S.f;
  $('#phClock').textContent=S.ch>=5?'11:20':S.ch>=3?'14:05':'21:40';top.innerHTML='';scr.innerHTML='';scr.classList.remove('camscr');bot.innerHTML='';bot.hidden=true;
  const bar=(title,back)=>{if(back){const b=el('button',null,'‹');b.setAttribute('aria-label','뒤로');b.onclick=back;top.append(b)}top.append(el('span',null,esc(title)));
    if(!phLock&&S.stage!=='intro'){const x=el('button',null,'✕');x.setAttribute('aria-label','휴대전화 닫기');x.onclick=closePhone;top.append(x)}};
  const btn=(t,cls,on)=>{bot.hidden=false;const b=el('button',cls,esc(t));b.onclick=on;bot.append(b);return b};
  if(ph.app==='home'){bar('홈');const w=el('div','wall',`<h3>${$('#phClock').textContent}</h3><p>${S.ch>=5?'토요일':S.ch>=2?'토요일':'금요일'}</p>`),g=el('div','apps');
    const mk=(id,name,bg,badge,on)=>{const a=el('button','app',`<span class="ic">${appIcon(id==='cart'?'shop':id)}</span>${name}${badge?`<span class="bd">${badge}</span>`:''}`);a.onclick=on;g.append(a)};
    mk('talk','모아톡','#2c8c80',totU(),()=>{ph.app='talk';renderPhone()});
    mk('cart','장바구니','#ff5a5f',S.ch===1&&F('mom')&&F('foot')&&!F('cart')?'!':0,()=>{if(S.ch===1&&!F('cart')&&!(F('mom')&&F('foot'))){toast('엄마와 이야기하고 발 길이를 잰 다음에 정리해요.');return}ph.app='cart';renderPhone()});
    mk('pay','모아페이','#2f6bff',0,()=>{ph.app='pay';renderPhone()});
    mk('call','전화','#4f86c6',0,()=>{if(!(S.ch===5&&F('step4')&&!F('called'))){toast('지금은 전화할 곳이 없어요.');return}ph.app='call';ph.num='';renderPhone()});
    if(S.ch>=3){mk('cam','카메라','#4a4f5c',S.camK?'!':0,()=>{ph.app='camera';ph.cam=null;renderPhone()});if(S.camK)g.lastChild.classList.add('guide');mk('gal','사진첩','#e0a33a',0,()=>{ph.app='gal';renderPhone()})}
    mk('set','설정','#8e8e93',0,()=>{ph.app='set';renderPhone()});
    w.append(g);if(S.stage==='intro')w.append(el('p',null,'모아톡을 눌러 새 메시지를 하나씩 확인하세요.'));scr.append(w)}
  else if(ph.app==='talk'){bar('모아톡',()=>{ph.app='home';renderPhone()});
    for(const k of ROOMS){const ms=chat(k);if(!ms.length)continue;const last=[...ms].reverse().find(m=>!m.sys)||ms[ms.length-1],un=unread(k);
      const b=el('button','rm',`${avH(RM[k].n,k)}<div><b>${esc(RM[k].n)}${k==='cls'?' <small style="display:inline">28</small>':''}${RM[k].ad?' <small style="display:inline;color:#e0704f">광고</small>':''}</b><small>${esc((k==='cls'&&last.w&&!last.me?last.w+': ':'')+last.t.replace(/<[^>]+>/g,'[사진]').split('\n')[0])}</small></div>${un?`<span class="bd">${un}</span>`:''}`);
      b.onclick=()=>{ph.app='room';ph.room=k;renderPhone()};scr.append(b)}}
  else if(ph.app==='room'){const k=ph.room,ms=chat(k);if(S.shown[k]==null||RM[k].ad)S.shown[k]=ms.length;const n=S.shown[k],done=n>=ms.length;bar(RM[k].n,()=>{ph.app='talk';renderPhone()});
    const box=el('div','msgs');for(const m of ms.slice(0,n)){
      if(m.sys){box.append(el('div','m sys',esc(m.t)));continue}
      const d=el('div','m'+(m.me?' me':'')),tm=m.tm?`<span class="tm">${m.tm}</span>`:'';
      const body=`<div>${m.me?'':`<div class="w">${esc(m.w)}</div>`}<div class="b">${m.img?`<img src="assets/${m.img}" class="zm" data-z="${m.img}" style="width:190px;border-radius:10px;display:block;cursor:zoom-in">`:esc(m.t)}</div></div>`;
      d.innerHTML=m.me?tm+body:avH(m.w,k==='cls'?null:k)+body+tm;box.append(d)}
    if(!done&&!ms[n].sys&&!ms[n].me)box.append(el('div','m typing',`${avH(ms[n].w,k==='cls'?null:k)}<div><div class="w">${esc(ms[n].w)}</div><div class="b"><i></i><i></i><i></i></div></div>`));
    scr.append(box);clearTimeout(revT);
    if(!done)revT=setTimeout(()=>{if(phOpen()&&ph.app==='room'&&ph.room===k){if(!ms[n].sys&&!ms[n].me)sfx('S1');S.shown[k]++;store.set(S);hud();renderPhone()}},ms[n].sys||ms[n].me?700:2600);
    if(done)roomDone(k,btn);
    if(!keep)setTimeout(()=>scr.scrollTop=scr.scrollHeight,0)}
  else if(ph.app==='cart')cartApp(bar,scr,btn);
  else if(ph.app==='pay'){bar('모아페이',()=>{ph.app='home';renderPhone()});scr.append(el('div',null,`<div style="padding:14px"><div style="background:#2f6bff;color:#fff;border-radius:18px;padding:18px;margin-bottom:12px"><small>잔액</small><div style="font-size:1.8em;font-weight:900">${won(S.bud.shoe+S.bud.gift)}</div><small>운동화 ${won(S.bud.shoe)} · 선물 ${won(S.bud.gift)}</small></div><div class="sec" style="margin:8px 0">이용 내역</div>${S.pay.map(l=>`<div style="display:flex;justify-content:space-between;padding:9px 2px;border-bottom:1px solid #e8e1d2"><span>${esc(l[0])}</span><b>${esc(l[1])}</b></div>`).join('')||'<p>아직 내역이 없어요.</p>'}</div>`))}
  else if(ph.app==='camera'){bar('카메라',()=>{ph.app='home';renderPhone()});camApp(scr)}
  else if(ph.app==='gal'){bar('사진첩',()=>{ph.app='home';renderPhone()});const P2=S.f.photos||{},ks=Object.keys(P2);const d=el('div','gal',ks.length?`<p>사진을 누르면 크게 볼 수 있어요.</p><div class="gg">${ks.map(x=>`<button class="shot done thumb" data-k="${x[0]}" data-t="${x[1]}">${cardH(x[0],x[1])}</button>`).join('')}</div>`:'<p>아직 찍은 사진이 없어요.</p>');scr.append(d);d.querySelectorAll('.thumb').forEach(b=>b.onclick=()=>cardZoom(b.dataset.k,b.dataset.t))}
  else if(ph.app==='set'){bar('설정',()=>{ph.app='home';renderPhone()});const d=el('div','set2',`<div class="grp"><div>맞춤형 광고<button class="sw ${F('adOff')?'off':''}" id="sw0"></button></div></div><p class="pnote">켜 두면 내가 본 상품과 검색 기록을 바탕으로 광고가 표시됩니다.</p>`);scr.append(d);d.querySelector('#sw0').onclick=()=>{S.f.adOff=!F('adOff');save();renderPhone()}}
  else if(ph.app==='call'){bar('전화',()=>{ph.app='home';renderPhone()});const d=el('div','dial');
    d.append(el('div','num',esc(ph.num)||'<span>번호를 누르세요</span>'));
    const kp=el('div','kp');for(const k of'123456789*0#'){const b=el('button',null,k);b.dataset.k=k;b.onclick=()=>{if(ph.num.length<11&&/\d/.test(k)){ph.num+=k;sfx('S8');renderPhone()}};kp.append(b)}d.append(kp);
    const row=el('div','crow'),del=el('button','del','지우기'),go=el('button','go','통화');go.id='callGo';del.onclick=()=>{ph.num=ph.num.slice(0,-1);renderPhone()};go.onclick=()=>dial(ph.num);row.append(del,go);d.append(row);
    d.append(el('div','tip','소비자상담센터: 국번 없이 1372'));scr.append(d)}
  else if(ph.app==='calling'){bar('통화 중',()=>{sfx('S3');ph.app='call';ph.num='';renderPhone()});scr.append(el('div','call2',`<small>통화 중</small><h2>1372</h2><div>소비자상담센터</div><div class="ivr" id="ivr">${esc(ph.ivr||'연결 중…')}</div>${ph.kp?`<div class="kp" id="ck">${[...'123456789*0#'].map(k=>`<button data-k="${k}" ${k==='1'?'data-ok="1"':''}>${k}</button>`).join('')}</div>`:''}`));
    scr.querySelectorAll('#ck button').forEach(b=>b.onclick=()=>ivrKey(b.dataset.k))}
  else if(ph.app==='custom'){ph.render(bar,scr,btn)}
  if(keep)scr.scrollTop=st}
function openPhoneRoom(k){$('#phone').hidden=false;ph={app:'room',room:k,num:''};renderPhone()}
function phoneCustom(title,render){ph={app:'custom',render:(bar,scr,btn)=>{render(scr,btn);bar(ph.title||title,ph.back||null)}};$('#phone').hidden=false;keys.clear();renderPhone()}

/* ---------- 목표·HUD ---------- */
function goal(){const f=S.f,c=S.ch;
  if(c===1){if(!f.mom)return['주방의 엄마와 이야기하기','mother'];if(!f.foot)return['현관 신발장에서 발 길이 재기','shoes'];if(!f.cart)return['책상에서 휴대전화 [장바구니] 정리하기','desk'];if(!f.grandma)return['거실의 할머니와 이야기하기','grandma'];if(!f.sis)return['언니 방에 들르기','sister'];const cl=S.clues||[],n=['idcard','photo'].filter(k=>cl.includes(k)).length;if(!f.drawer){if(!cl.includes('note'))return['윤슬 책상 서랍에서 용돈 꺼내기','desk'];if(n<2)return[`방 안의 물건을 조사해 서랍 비밀번호 단서 찾기 (${n}/2)`,null];return['찾은 단서로 책상 서랍 열기','desk']}return['책상에서 용돈 기입장 살펴보기','desk']}
  if(c===3){if(S.camK)return['위쪽 [휴대전화] → [카메라] 앱으로 라벨·'+(S.camK==='B'?'가격표':'보증서')+' 찍기','shoe'+S.camK];for(const k of['A','B','C'])if(!f['lab'+k])return[`신발 매장 세 곳에서 라벨·보증서 사진 찍고 읽기 (${['A','B','C'].filter(x=>f['lab'+x]).length}/3)`,'shoe'+k];
    if(!f.shoe)return['신발 매장 C 판매원에게 가서 사진으로 비교표 채우기','clerk'];if(!f.cream)return['드럭스토어에서 할머니 선물 고르기','cream'];if(f.lost&&!f.found)return['언니 찾기: 받은 사진과 가운데 통로의 1층 안내도로 언니가 있는 매장 추리하기','guide'];if(!f.hood)return['후디랩(의류 매장)으로 가서 언니 찾기','sisterH'];return['에스컬레이터로 2층 푸드코트 가기','esc']}
  if(c===4){if(!f.kiosk)return['키오스크로 떡볶이 주문하기 (9,000원 안에서)','kiosk'];if(!f.trade)return['빈 테이블에 앉기','table'];return['에스컬레이터로 내려가 집에 가기','esc']}
  if(c===5){if(!f.read5)return['위쪽 [휴대전화] → [모아톡]에서 언니 메시지 확인하기',null];if(!f.refund)return['거실의 언니에게 가기','sister5'];return['주방에서 할머니 생신 저녁 먹기','grandma5']}
  return['',null]}
const CHN=['','1장 · 문제 인식','2장 · 정보 탐색','3장 · 대안 평가와 구매','4장 · 소비 환경','5장 · 구매 후 평가'];
function hud(){$('#fsBtn').hidden=$('#mtBtn').hidden=S.stage==='play'||S.stage==='ch2';const play=S.stage==='play';$('#hud').hidden=!(play||S.stage==='ch2');$('#mini').hidden=!play;if(!play)miniT(false);$('#pad').hidden=$('#act').hidden=!(play&&touch);
  $('#cc').textContent=(S.clues||[]).length;$('#wl').textContent=S.ch>=1?won(S.bud.shoe+S.bud.gift):'지갑';$('#bPhone').hidden=S.stage==='ch2';
  if(!(play||S.stage==='ch2')){$('#hint').hidden=true;return}const g=S.stage==='ch2'?[G2.goal||'']:goal(),o=$('#obj'),txt=g[0];
  if(o.dataset.g!==txt){o.dataset.g=txt;o.innerHTML=`<small>목표</small><span>${esc(txt)}</span>`;o.classList.remove('pop');void o.offsetWidth;o.classList.add('pop')}
  const u=totU();$('#bdP').hidden=!u;$('#bdP').textContent=u}

/* ======================================================
   시작 이야기 · 프롤로그 (휴대전화)
   ====================================================== */
const STORY=['「읽지 못한 마음」 그 후, 한 달.','단합대회는 무사히 끝났고,\n윤슬과 언니는 다시 말을 하기 시작했다.','12월의 금요일 밤.\n언니의 기말고사가 끝났다.','그리고 윤슬의 휴대전화가\n쉬지 않고 울리기 시작했다.'];
function newGame(i=0){const b=modal(`<div class="step"><p>${STORY[i]}</p></div><div class="dots">${STORY.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div><button class="btn" id="nx">다음</button>`);
  b.querySelector('#nx').onclick=()=>i<STORY.length-1?newGame(i+1):askId()}
function askId(){const b=modal(`<h2>학번과 이름</h2><p>마지막에 만드는 학습 보고서에 들어갑니다. 이 기기에만 저장됩니다.</p>
  <h3>학번 (숫자 4자리)</h3><input type="text" id="sid" inputmode="numeric" maxlength="4" placeholder="예: 1307" autocomplete="off">
  <h3>이름</h3><input type="text" id="nm" maxlength="8" placeholder="이름을 적어 주세요" autocomplete="off">
  <p id="nmErr" style="color:#a2461f;font-weight:700;min-height:1.4em;margin:6px 0 0"></p><button class="btn" id="go">시작</button>`);
  const sid=b.querySelector('#sid');sid.oninput=()=>{sid.value=sid.value.replace(/\D/g,'').slice(0,4)};
  b.querySelector('#go').onclick=()=>{const id=sid.value,nm=b.querySelector('#nm').value.trim(),er=b.querySelector('#nmErr');
    if(!/^\d{4}$/.test(id)){er.textContent='학번을 숫자 4자리로 적어 주세요.';sid.focus();return}if(!nm){er.textContent='이름을 적어 주세요.';b.querySelector('#nm').focus();return}
    S=fresh();S.sid=id;S.name=nm;seedIntro();store.set(S);closeModal();$('#title').hidden=true;$('#phone').classList.add('intro');openPhone('talk')}}
function seedIntro(){S.stage='intro';
  S.chat.sis=[{sys:1,t:'오늘'},{w:'언니',t:'시험 끝!!!!!!!',tm:'21:31'},{w:'언니',t:'너 운동화 작아졌다며. 내일 쇼핑 갈래?',tm:'21:31'},{w:'언니',t:'돈은 각자 내기 ㅋㅋ 대신 고르는 건 도와줄게',tm:'21:32'}];
  S.chat.ad1=[{w:'모아쇼핑',t:'[광고] 윤슬님이 본 그 운동화, 지금 20% 할인! 🔥',tm:'21:33'},{w:'모아쇼핑',t:'에어로런 89,000원 → 71,200원\n오늘 자정까지 쿠폰 할인',tm:'21:33'}];
  S.chat.cls=[{w:'반장',t:'요즘 다들 신는 에어로런 👟',tm:'21:35'},{w:'반장',t:'',img:'sns_1.webp',tm:'21:35'},{w:'하린',t:'나도 샀음ㅋㅋ',tm:'21:36'},{w:'지민',t:'다음 주 체육 수행평가 줄넘기래',tm:'21:37'}];
  S.chat.ad2=[{w:'에어로런 공식',t:'[광고] 반 친구들이 다 신는 그 운동화, 너만 없어? 😢',tm:'21:38'},{w:'에어로런 공식',t:'지금 친구 초대하면 추가 5% 할인!',tm:'21:38'}];
  S.chat.ad3=[{w:'후디랩',t:'[광고] 시험 끝난 너에게 주는 선물 🎁 한정판 자수 후드 오늘만 39,000원',tm:'21:39'}];
  S.chat.mom=[{w:'엄마',t:'윤슬아, 내일 언니랑 쇼핑 간다며? 잠깐 주방으로 올래? 운동화 얘기 좀 하자.',tm:'21:40'}];
  for(const k of ROOMS)S.shown[k]=k==='sis'?1:0}
function roomDone(k,btn){const f=S.f;
  if(S.ch===5&&k==='sis'&&!f.read5){btn('알았어, 지금 거실로 갈게!',null,()=>{f.read5=1;save();$('#bPhone').classList.remove('guide');pushMsg('sis','나','알았어, 지금 거실로 갈게!',{me:1,tm:'11:21'});setTimeout(()=>{$('#phone').hidden=true;hud();scene(async()=>{await talk([['y0','되게 급해 보이는데? 무슨 일이지. 거실로 가 보자.']])})},700)});return}
  if(S.stage!=='intro')return;
  if(!f['read_'+k]){f['read_'+k]=1;store.set(S)}
  if(k==='sis'&&!f.sisR){btn('좋아! 근데 언니가 고르면 비싼 거 고를 것 같은데…',null,()=>{f.sisR=1;pushMsg('sis','나','좋아! 근데 언니가 고르면 비싼 거 고를 것 같은데…',{me:1,tm:'21:41'});setTimeout(()=>pushMsg('sis','언니','ㅋㅋㅋ 들켰네. 아무튼 내일 1시!',{tm:'21:41'}),900)});return}
  const left=ROOMS.filter(r=>!f['read_'+r]);
  if(left.length){$('#phBot').hidden=false;$('#phBot').append(el('div','tip',`아직 읽지 않은 대화방이 ${left.length}개 있어요. 뒤로 가서 하나씩 눌러 보세요.`));return}
  if(!f.introDone){btn('휴대전화를 내려놓는다',null,()=>{f.introDone=1;startCh1()})}}
async function startCh1(){for(const k of ROOMS)S.shown[k]=chat(k).length;S.stage='play';S.ch=1;$('#phone').hidden=true;$('#phone').classList.remove('intro');setMap('home',360*1,350*1);hud();save();await wait(60);
  scene(async()=>{await talk([['y4','광고가 세 개나 왔네. 아까 운동화 한 번 검색한 것뿐인데…'],['y0','내일 가기 전에 뭘 살지부터 정해야겠다. 엄마가 부르셨으니까 주방부터 가 보자.']])})}

/* ======================================================
   1장 · 문제 인식 (집)
   ====================================================== */
const SC={};
SC.mother=async()=>{if(F('mom'))return talk([['m0','운동화 예산은 6만 원! 남으면 돌려주기다?']]);
  await talk([['m0','운동화가 작아졌다며? 이번엔 네가 직접 골라 볼래?'],['y4','그래도 돼? 근데 뭘 보고 골라야 할지 모르겠어.'],['m2','어떤 운동화가 필요한지부터 생각해 볼까? 꼭 필요한 조건 세 가지만 말해 봐. 참고로 돈은 6만 원까지야.']]);
  const OPT=[['체육 수업에서 오래 신을 튼튼한 것',1],['반 친구들이 다 신는 것',0,'친구들이 신어서 사고 싶은 마음은 모방 소비일 수 있어요. 내게 필요한 조건이 아니에요.'],['발이 편한 것',1],['비싸 보이는 브랜드',0,'남에게 보여 주려고 고르는 것은 과시 소비예요.'],['6만 원 안의 것',1],['오늘 할인하는 것',0,'할인은 조건이 아니라 그날의 상황이에요. 할인에 끌려 사면 충동 소비가 되기 쉬워요.']];
  for(;;){const p=mp(`<h2>👟 필요한 운동화의 조건</h2>`+pickUI('엄마: "어떤 운동화가 <b>필요한지</b> 세 가지만 말해 줘."<br><small style="font-weight:500">갖고 싶은 마음이 아니라, 꼭 필요한 조건을 골라요.</small>',OPT,3,'이렇게 말할게'),{wide:true});pickBind(3);
    const s=await p,bad=s.find(i=>!OPT[i][1]);if(bad===undefined)break;sfx('S9');await say1('note',OPT[bad][2],OPT[bad][0])}
  await talk([['m2','튼튼하고, 발이 편하고, 6만 원 안쪽. 좋은데? 운동화 값은 모아페이로 보내 줄게. 남으면 돌려주기!'],['y3','응! 고마워.'],['m0','참, 다음 주 토요일이 할머니 생신인 거 알지?'],['y0','당연하지. 모아 둔 용돈으로 선물 살 거야.']]);
  S.bud.shoe=60000;S.pay.push(['엄마 → 운동화 예산','+60,000원']);toast('모아페이에 60,000원이 들어왔어요');sfx('S10');setF('mom')};
SC.shoes=async()=>{if(F('foot'))return talk([['y0','발 길이 233mm. 운동화는 235로!']]);if(!F('mom'))return talk([['y0','엄마한테 먼저 가 보자.']]);
  await talk([['y4','지금 신는 건 꽉 껴서 발가락이 아파. 내 발이 몇 mm인지 재 보자.']]);
  const p=mp(`<h2>발 길이 재기</h2><p>종이 위에 발을 올리고, 빨간 선을 <b>가장 긴 발가락 끝</b>에 맞추세요.</p>
   <svg viewBox="0 0 520 210" style="width:100%;background:#fffdf3;border-radius:12px;border:2px solid #e8e1d2">
    <rect x="20" y="150" width="480" height="40" fill="#f7d774" stroke="#b8901c"/>
    ${Array.from({length:61},(_,i)=>{const x=20+i*8,big=i%10===0;return `<line x1="${x}" y1="150" x2="${x}" y2="${big?172:162}" stroke="#6b4e00" stroke-width="${big?2:1}"/>${big?`<text x="${x}" y="186" font-size="11" text-anchor="middle" fill="#6b4e00">${200+i}</text>`:''}`}).join('')}
    <g transform="translate(20 0) scale(0.774 1) translate(-20 0)"><path d="M20 95 C 20 60 60 52 120 56 C 200 60 260 50 300 46 C 330 44 344 40 354 46 C 366 52 366 70 352 78 C 330 92 300 96 260 104 C 200 116 120 132 60 128 C 34 126 20 116 20 95 Z" fill="#f2c9a8" stroke="#b07a55" stroke-width="2"/><circle cx="352" cy="60" r="9" fill="#f2c9a8" stroke="#b07a55"/></g>
    <line x1="20" y1="20" x2="20" y2="150" stroke="#555" stroke-dasharray="4 3"/><text x="24" y="30" font-size="11" fill="#555">뒤꿈치 (200mm 눈금부터)</text>
    <line id="ln" x1="300" y1="20" x2="300" y2="150" stroke="#e53935" stroke-width="3"/></svg>
   <input type="range" id="rg" min="200" max="260" value="215" style="width:100%;accent-color:#2c8c80"><div class="disp" id="mm">215 mm</div><button class="btn" id="cok">여기가 발끝!</button>`);
  const rg=mb().querySelector('#rg'),ln=mb().querySelector('#ln'),up=()=>{const x=20+(rg.value-200)*8;ln.setAttribute('x1',x);ln.setAttribute('x2',x);mb().querySelector('#mm').textContent=rg.value+' mm'};rg.oninput=up;up();
  mb().querySelector('#cok').onclick=()=>{const v=+rg.value;if(Math.abs(v-233)<=1)mdone(v);else{sfx('S9');toast(v<233?'아직 발가락이 선 밖으로 나와 있어요.':'선이 발끝보다 너무 멀어요.')}};await p;
  sfx('S10');await say('y3','233mm! 지금 신는 게 225니까… 8mm나 작았네.');
  await quiz('y0','그럼 새 운동화는 몇 사이즈로 사지?',[{t:'230',why:'발 길이보다 작은 신발은 발가락을 눌러요. 지금처럼 아플 거예요.'},{t:'235',ok:1},{t:'250 (오래 신으려고 크게)',why:'너무 크면 신발이 헐떡여서 넘어지기 쉬워요. 보통 발 길이보다 5mm 정도 여유를 둬요.'}]);
  await talk([['n','문제 인식: 운동화가 작아져서 못 신게 된 것은 꼭 필요한 구매예요. 갖고 싶어서 사는 것과 구분해요. (교과서 102쪽)']]);S.f.size=235;setF('foot')};
const CSV={"shoe": "<path d=\"M5 30c0-6 2-12 5-14l6 2c2 3 6 4 9 3l3-3c6 5 12 7 16 9 2 1 2 5 1 7H7c-1-1-2-2-2-4z\" fill=\"#4f6fa8\"/><path d=\"M4 34h41v4c0 1-1 2-2 2H6c-1 0-2-1-2-2z\" fill=\"#f4f1ea\" stroke=\"#c9c2b2\"/><path d=\"M17 22l3 4M21 21l3 4M25 20l2 3\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\"/><circle cx=\"12\" cy=\"27\" r=\"1.6\" fill=\"#fff\"/>", "pants": "<path d=\"M13 7h22l3 34h-9l-5-22-5 22h-9z\" fill=\"#2f3f6b\"/><path d=\"M13 7h22v5H13z\" fill=\"#24325a\"/><path d=\"M15 13l-2 28M33 13l2 28\" stroke=\"#fff\" stroke-width=\"2\"/><ellipse cx=\"31\" cy=\"30\" rx=\"3\" ry=\"2.4\" fill=\"#f4f1ea\" stroke=\"#c9c2b2\"/>", "lead": "<rect x=\"8\" y=\"14\" width=\"32\" height=\"20\" rx=\"3\" fill=\"#2c8c80\"/><rect x=\"8\" y=\"14\" width=\"32\" height=\"6\" rx=\"2\" fill=\"#226f66\"/><text x=\"24\" y=\"31\" font-size=\"9\" font-weight=\"900\" text-anchor=\"middle\" fill=\"#fff\" font-family=\"sans-serif\">0.5</text><path d=\"M12 8l26 0\" stroke=\"#555\" stroke-width=\"1.6\"/><path d=\"M14 10l24 0\" stroke=\"#777\" stroke-width=\"1.2\"/>", "gift": "<rect x=\"9\" y=\"20\" width=\"30\" height=\"20\" rx=\"2\" fill=\"#e0704f\"/><rect x=\"7\" y=\"14\" width=\"34\" height=\"8\" rx=\"2\" fill=\"#ea8a6c\"/><rect x=\"21\" y=\"14\" width=\"6\" height=\"26\" fill=\"#ffd35a\"/><path d=\"M24 14c-3-6-11-7-10-2 1 3 7 2 10 2zm0 0c3-6 11-7 10-2-1 3-7 2-10 2z\" fill=\"#ffd35a\" stroke=\"#c99a1d\"/>", "rshoe": "<path d=\"M5 30c0-6 2-12 5-14l6 2c2 3 6 4 9 3l3-3c6 5 12 7 16 9 2 1 2 5 1 7H7c-1-1-2-2-2-4z\" fill=\"#fff\" stroke=\"#bbb\"/><path d=\"M10 24c8 2 16 0 22-2 4 2 8 4 12 5\" stroke=\"#ff6b6b\" stroke-width=\"3\" fill=\"none\"/><path d=\"M8 29c10 1 22 0 37 0\" stroke=\"#8a6fd8\" stroke-width=\"3\"/><path d=\"M4 34h41v4c0 1-1 2-2 2H6c-1 0-2-1-2-2z\" fill=\"#ffd35a\"/><text x=\"38\" y=\"14\" font-size=\"9\" fill=\"#e0704f\" font-weight=\"900\" font-family=\"sans-serif\">★</text>", "keyring": "<circle cx=\"16\" cy=\"12\" r=\"6\" fill=\"none\" stroke=\"#9aa3ad\" stroke-width=\"2.5\"/><path d=\"M19 17l4 6\" stroke=\"#9aa3ad\" stroke-width=\"2\"/><circle cx=\"29\" cy=\"31\" r=\"11\" fill=\"#ffd35a\"/><circle cx=\"25\" cy=\"29\" r=\"1.8\" fill=\"#1b2233\"/><circle cx=\"33\" cy=\"29\" r=\"1.8\" fill=\"#1b2233\"/><path d=\"M26 34q3 3 6 0\" stroke=\"#1b2233\" stroke-width=\"1.6\" fill=\"none\"/><circle cx=\"22.500\" cy=\"32.500\" r=\"1.8\" fill=\"#f4a5a5\"/><circle cx=\"35.500\" cy=\"32.500\" r=\"1.8\" fill=\"#f4a5a5\"/>", "buds": "<rect x=\"8\" y=\"22\" width=\"32\" height=\"18\" rx=\"9\" fill=\"#f4f4f4\" stroke=\"#bbb\"/><path d=\"M8 30h32\" stroke=\"#ccc\"/><path d=\"M16 8c-4 0-5 6-2 8l1 6h3l1-6c2-2 1-8-3-8zM32 8c-4 0-5 6-2 8l1 6h3l1-6c2-2 1-8-3-8z\" fill=\"#fff\" stroke=\"#999\"/><text x=\"24\" y=\"38\" font-size=\"6\" text-anchor=\"middle\" fill=\"#2f6bff\" font-weight=\"900\" font-family=\"sans-serif\">NEW</text>", "case": "<rect x=\"14\" y=\"5\" width=\"20\" height=\"38\" rx=\"5\" fill=\"#a8607c\"/><rect x=\"17\" y=\"8\" width=\"7\" height=\"9\" rx=\"3\" fill=\"#1b2233\"/><circle cx=\"20.500\" cy=\"12.500\" r=\"2\" fill=\"#555\"/><circle cx=\"27\" cy=\"28\" r=\"4\" fill=\"#ffd1dc\"/><circle cx=\"21\" cy=\"34\" r=\"2.500\" fill=\"#ffd1dc\"/>", "balm": "<rect x=\"17\" y=\"18\" width=\"14\" height=\"24\" rx=\"3\" fill=\"#f6a5b8\"/><rect x=\"17\" y=\"14\" width=\"14\" height=\"6\" fill=\"#d97d95\"/><path d=\"M19 14V8c0-2 10-4 10 0v6z\" fill=\"#e9506e\"/><rect x=\"6\" y=\"22\" width=\"9\" height=\"16\" rx=\"2\" fill=\"#f6a5b8\" opacity=\".6\"/><text x=\"38\" y=\"20\" font-size=\"9\" font-weight=\"900\" fill=\"#e53935\" font-family=\"sans-serif\">+1</text>", "card": "<rect x=\"9\" y=\"9\" width=\"22\" height=\"30\" rx=\"3\" fill=\"#c7b7ef\" transform=\"rotate(-10 20 24)\"/><rect x=\"17\" y=\"8\" width=\"22\" height=\"30\" rx=\"3\" fill=\"#8a6fd8\"/><text x=\"28\" y=\"28\" font-size=\"14\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"900\" font-family=\"sans-serif\">?</text><path d=\"M20 12l2 2M36 34l-2-2\" stroke=\"#fff\"/>"};
const csv=k=>`<svg viewBox="0 0 48 48">${CSV[k]}</svg>`;
const CART=[['shoe','운동화','발에 작아짐, 발가락이 아픔',1],['pants','체육복 바지','무릎에 구멍이 났음',1],['lead','샤프심','다 써서 없음',1],['gift','할머니 생신 선물','다음 주가 생신',1],['rshoe','에어로런 한정 색상','반 친구들이 다 신음',0],['keyring','캐릭터 키링','친구들 가방에 다 달려 있음',0],['buds','무선 이어폰 새 모델','쓰던 것도 멀쩡함',0],['case','휴대폰 케이스','지금 것도 멀쩡함',0],['balm','립밤 1+1','아직 2개 남았음',0],['card','포토카드 랜덤 팩','랜덤이라 또 사고 싶어짐',0]];
function cartApp(bar,scr,btn){bar('장바구니',()=>{ph.app='home';renderPhone()});
  if(F('cart')){scr.append(el('div',null,`<p style="padding:14px">이번 쇼핑: <b>운동화, 할머니 선물</b><br>체육복·샤프심은 엄마와 상의해서 따로 사기로 했어요.</p>`));return}
  const st=S.f.cartSt||{},d=el('div','cart',`<p style="padding:10px 12px 0;margin:0;font-size:.86em">하나씩 <b>필요</b>(다 썼거나 못 쓰게 됨)와 <b>갖고 싶음</b>으로 나눠요.</p>${(S.f.cartOrd||(S.f.cartOrd=CART.map((_,i)=>i).sort(()=>Math.random()-.5))).map(i=>[CART[i],i]).map(([c,i])=>`<div class="it"><div class="e">${csv(c[0])}</div><div class="t"><b>${c[1]}</b><small>${c[2]}</small></div><div class="tg"><button data-i="${i}" data-v="1" class="${st[i]===1?'on':''}" ${c[3]?'data-ok="1"':''}>필요</button><button data-i="${i}" data-v="0" class="${st[i]===0?'on':''}" ${c[3]?'':'data-ok="1"'}>갖고 싶음</button></div></div>`).join('')}`);
  scr.append(d);d.querySelectorAll('.tg button').forEach(b=>b.onclick=()=>{const s=S.f.cartSt||{};s[b.dataset.i]=+b.dataset.v;S.f.cartSt=s;sfx('S3');renderPhone(true)});
  btn('정리 끝',null,async()=>{const s=S.f.cartSt||{};if(Object.keys(s).length<CART.length)return toast('아직 안 나눈 물건이 있어요.');const wrong=CART.map((c,i)=>i).filter(i=>s[i]!==CART[i][3]);
    if(wrong.length){sfx('S9');toast(`「${CART[wrong[0]][1]}」을(를) 다시 생각해 봐요. (${wrong.length}개 틀림)`);return}
    sfx('S10');S.f.cart=1;save();$('#phone').hidden=true;scene(async()=>{await talk([['y0','필요한 건 네 개, 나머지 여섯 개는 그냥 갖고 싶은 거였네.'],['y4','에어로런은… 반 애들이 다 신으니까 나도 갖고 싶었던 거구나.'],['n','구매하고 싶은 마음이 생기면 "다 썼거나 못 쓰게 되어서인지, 꼭 필요하지 않지만 갖고 싶어서인지"부터 구분해요. 이것이 문제 인식이에요. 내일은 운동화와 할머니 선물만 사요.']])})})}
SC.grandma=async()=>{if(F('grandma'))return talk([['g0','선물은 무슨. 너희 얼굴만 봐도 좋다.']]);
  await talk([['g0','아이고, 우리 윤슬이. 내일 언니랑 쇼핑 간다며?'],['y0','네. 할머니 생신 선물도 살 거예요.'],['g1','선물은 무슨. 돈 아껴 써라.']]);
  await quiz('y0','(할머니는 뭐가 필요하실까? 어떻게 여쭤보지?)',[{t:'할머니, 요즘 불편하신 데는 없으세요?',ok:1},{t:'그래도 제일 비싼 거 사 드릴게요!',r:['g1','아이고, 비싼 거 싫다니까.'],why:'비싼 선물이 꼭 좋은 선물은 아니에요. 받는 사람에게 필요한 게 뭔지 먼저 물어봐요. 1편에서 배운 공감적 경청이에요.'}]);
  await talk([['g0','불편한 데? 글쎄… 겨울만 되면 손이 터서 따갑지. 설거지하고 나면 더 그래.'],['y3','(핸드크림이면 좋겠다!)'],['g2','우리 때는 새로 사기보다 고쳐 쓰고 아껴 썼어.']]);
  await quiz('y0','(뭐라고 대답하면 좋을까?)',[{t:'요즘은 그냥 새로 사는 게 더 편해요.',r:['g1','…그래, 요즘은 그렇다더라.'],why:'세대마다 소비 가치가 달라요. 할머니의 "아껴 쓰기"는 자원을 아끼는 지속가능한 소비와도 이어져요. 무시하기보다 공통점을 찾아봐요.'},{t:'저도 오래 쓸 수 있는 걸로 잘 따져 보고 살게요.',ok:1}]);
  await talk([['g2','그래, 그렇게 사면 된다.']]);setF('grandma')};
SC.sister=async()=>{if(F('sis'))return talk([['s0','내일 1시! 늦지 마.']]);
  await talk([['y0','(똑똑) 언니, 들어가도 돼?'],['s3','어, 들어와! 마침 잘 왔다. 이거 봐 봐.']]);
  let left=2*3600+18*60+10;const p=mp(`<h2>언니 노트북 화면</h2><div class="lap"><img src="${A('laptop.jpg')}" alt="언니 책상 위 노트북"><div class="scr"><div class="in">
   <div class="lbar"><i></i><i></i><i></i><span class="lurl">🔒 moashop.kr/cart</span></div>
   <div class="lhd"><b>모아쇼핑</b><span>🛒 장바구니 (3)</span></div><div class="ltmr">⏰ 자정까지 특가! 남은 시간 <span id="tmr">02:18:10</span></div>
   <div class="lrow"><img src="${A('pad_ad.webp')}"><div>숏패딩 (아이보리)<br><s>129,000원</s><em>49,000원</em></div></div>
   <div class="lrow"><img src="${A('sns_6.webp')}"><div>한정판 자수 후드티<br><s>79,000원</s><em>39,000원</em></div></div>
   <div class="lrow"><span class="ph" style="background:linear-gradient(135deg,#c0735a 0 25%,#e8c9a0 25% 50%,#c0735a 50% 75%,#e8c9a0 75%)"></span><div>니트 머플러<br><s>39,000원</s><em>19,000원</em></div></div>
   <div class="ltot"><span>합계 <b>107,000원</b></span><span class="lbuy">결제하기</span></div></div></div></div>
   <div class="note2">언니 용돈 통장 잔액: <b>100,000원</b></div><button class="btn" id="cok">언니에게 말하기</button>`,{wide:true});
  const tm=setInterval(()=>{left--;const e=mb().querySelector('#tmr');if(e)e.textContent=`${String(left/3600|0).padStart(2,'0')}:${String((left/60|0)%60).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`},1000);
  mb().querySelector('#cok').onclick=()=>mdone();await p;clearInterval(tm);
  await quiz('s3','시험도 끝났잖아. 나한테 주는 상! 세 개 다 사도 되겠지?',[{t:'와, 예쁘다! 다 사!',r:['s3','그치? 결제 누른다~'],why:'시험이 끝났다는 보상 심리로 한꺼번에 사면 과소비나 충동 소비가 되기 쉬워요. 합계가 언니 용돈(10만 원)보다 많아요.'},{t:'이거 다 지금 필요한 거야? 합치면 언니 용돈보다 많은데.',ok:1}]);
  await talk([['s4','어, 진짜네. 패딩은 작년 게 낡아서 필요하긴 한데… 일단 오늘은 안 사고, 내일 쇼핑몰 구경하면서 생각해 볼게.'],['n','결정을 하루 미루는 것만으로도 충동 소비를 줄일 수 있어요. 그런데 "자정까지 특가"는 계속 언니를 부르고 있어요…']]);setF('sis')};
SC.desk=async()=>{if(!F('mom')||!F('foot'))return talk([['y4','장바구니 정리는 엄마 이야기를 듣고, 발 길이도 잰 다음에 하자.']]);
  if(!F('cart')){busy=false;openPhone('cart');return}
  if(!(F('grandma')&&F('sis')))return talk([['y0','할머니랑 언니한테도 들렀다가 오자.']]);
  if(!F('drawer')){if(!hasClue('note'))await talk([['y0','서랍에 모아 둔 용돈이 있는데… 어, 잠갔었지.'],['y4','비밀번호가 뭐였더라? 까먹을까 봐 포스트잇에 힌트를 붙여 두긴 했는데.']]);addClue('note');
    const ok=await lockUI({title:'책상 서랍 다이얼 자물쇠',art:lockArt('drawer'),desc:'포스트잇의 힌트를 보고 <b>숫자 3자리</b>를 맞추세요. 답은 윤슬의 방 안에서 찾을 수 있어요.',ans:'523',hint:HINTS.drawer,wrong:'딸깍… 안 열린다. 방 안의 단서를 다시 확인해 보자.',quit:'방 안을 더 살펴보기'});
    if(!ok)return talk([['y0',hasClue('idcard')&&hasClue('photo')?'월이랑 일을 이어서 다시 맞춰 보자.':'방 안에 내 생일이 적힌 물건이 있을 거야. 둘러보자.']]);
    await talk([['y3','열렸다! 내 생일이었네.'],['n','생일, 전화번호, 학번처럼 다른 사람이 쉽게 알아낼 수 있는 개인 정보는 비밀번호로 쓰지 않는 것이 안전해요. 쇼핑 앱이나 간편 결제 비밀번호도 마찬가지예요.'],['x','(서랍 안에 "할머니 선물"이라고 적힌 봉투와 용돈 기입장이 있다.)']]);addClue('money');S.bud.gift=30000;S.pay.push(['모아 둔 용돈 (서랍 봉투)','+30,000원']);toast('선물 예산 30,000원을 챙겼어요');setF('drawer')}
  await talk([['y0','용돈 기입장도 있네. 지난달에 어디에 썼는지 한번 볼까?']]);await ledger();
  await talk([['y0','운동화 6만 원, 할머니 선물 3만 원. 내일은 딱 이 두 가지만 사는 거야.'],['n','1장 완료. 무엇이 왜 필요한지, 얼마까지 쓸 수 있는지, 나는 어떤 소비 습관이 있는지 확인했어요. 소비자 의사 결정 과정의 첫 단계, 문제 인식이에요.'],['x','다음 날, 토요일 오후.']]);
  setF('budget');setTimeout(()=>startCh2(),50)};
const hasClue=k=>(S.clues||[]).includes(k),roomQ=()=>S.ch===1&&hasClue('note')&&!F('drawer');
/* 방 안의 단서: 학생증(월) + 벽 사진(일), 액자는 언니 생일이라 함정 */
async function clueCard(title,html,key){const p=mp(`<h2>${title}</h2>${html}<button class="btn" id="cok">수첩에 적어 두기</button>`);mb().querySelector('#cok').onclick=()=>mdone();await p;addClue(key)}
SC.bag=async()=>{const had=hasClue('idcard');await clueCard('🎒 책가방 앞주머니',`<div class="idc"><div class="idh">학 생 증</div><div class="idb"><img src="${A('p_yunseul_0.webp')}" alt="윤슬 사진"><dl><dt>이름</dt><dd>윤슬</dd><dt>학년 반</dt><dd>1학년 3반</dd><dt>생년월일</dt><dd>2013. 5. <i class="stk2">🐰</i></dd></dl></div></div>`,'idcard');
  if(!had)await talk([['y4','토끼 스티커를 붙여 놔서 날짜가 안 보이네.'],['y0',hasClue('photo')?'그래도 몇 월인지는 알았다. 이제 서랍을 열어 보자.':'그래도 몇 월인지는 알았다. 날짜는 다른 데서 찾아보자.']])};
SC.photos=async()=>{const had=hasClue('photo');await clueCard('📸 벽에 걸린 사진',`<div class="pola"><div class="pw"><img class="zm" data-z="photo_bday.webp" src="${A('photo_bday.webp')}" alt="생일 케이크 앞에서 언니와 함께 웃는 윤슬"></div><p>열한 번째 내 생일, 23일 ♡</p></div>`,'photo');
  if(!had)await talk([['y3','생일 때 찍은 사진이다. 23일이라고 적어 놨네.'],['y0',hasClue('idcard')?'이제 월이랑 일을 다 알았어. 서랍을 열어 보자.':'그럼 이제 몇 월인지만 알면 되겠다.']])};
SC.frame=async()=>{const had=hasClue('frame');await clueCard('🖼️ 침대 옆 액자',`<div class="pola fr"><div class="pw"><img class="zm" data-z="photo_autumn.webp" src="${A('photo_autumn.webp')}" alt="은행나무 앞에서 꽃다발을 안은 언니와 윤슬"></div><p>언니 생일, 11월 2일</p></div>`,'frame');if(!had)await talk([['y0','이건 언니 생일에 찍은 거네.']])};
/* 용돈 기입장: 지난달 소비를 돌아보고 새는 돈과 내 습관 찾기 */
const LED=[['11/2','공책이랑 볼펜',4500,'다 써서 새로 샀다.',0],['11/6','뽑기 스티커',6000,'우리 반 애들이 다 하길래 나도 했다.',1],['11/11','편의점 신상 젤리 3개',5400,'계산대 앞에 있길래 그냥 집었다. 맛은 별로.',2],['11/15','교통카드 충전',10000,'학교 갈 때 쓴다.',0],['11/20','로고 양말',8000,'브랜드 로고가 보여야 멋있어 보일 것 같아서.',3],['11/27','머리끈 세트',5000,'오늘만 세일이래서 샀는데 아직 한 번도 안 썼다.',2]];
const LTY=[['필요한 소비','꼭 필요해서 산 것','#2c8c80'],['모방 소비','남을 따라 산 것','#8a6fd8'],['충동 소비','계획 없이 갑자기 산 것','#e0704f'],['과시 소비','남에게 보여 주려고 산 것','#d09a1e']];
const PROM=['사고 싶은 게 생기면 하루 기다려 보기','살 것 목록에 없는 물건은 사지 않기','친구를 따라 사는 건지 스스로 물어보기'];
async function ledger(){let i=0,msg='',done=false;const p=mp('',{wide:true}),leak=()=>LED.slice(0,done?i+1:i).filter(l=>l[4]).reduce((a,l)=>a+l[2],0),all=LED.reduce((a,l)=>a+l[2],0);
  const draw=()=>{const l=LED[i],lk=leak();mb().innerHTML=`<h2>📓 윤슬의 용돈 기입장 <small>(${i+1}/${LED.length})</small></h2><p>메모를 읽고 <b>왜 산 물건인지</b> 도장을 찍어 보세요.</p>
    <div class="ledw"><div class="ledc"><div class="ledt"><span>${l[0]}</span><b>${l[1]}</b><em>${won(l[2])}</em></div><p>“${l[3]}”</p>${done?`<div class="lst" style="color:${LTY[l[4]][2]}">${LTY[l[4]][0]}</div>`:''}</div>
    <div class="ledj"><div class="jar"><i style="height:${Math.round(lk/all*100)}%"></i></div><small>새어 나간 돈</small><b>${won(lk)}</b></div></div>
    <div class="lbtn">${LTY.map((t,k)=>`<button data-k="${k}" ${k===l[4]?'data-ok="1"':''} style="--c:${t[2]}" ${done?'disabled':''}><b>${t[0]}</b><small>${t[1]}</small></button>`).join('')}</div><p class="gmsg" style="color:#c0392b">${msg}</p>`;
    mb().querySelectorAll('.lbtn button').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(k!==l[4]){sfx('S9');msg=l[4]===0?'메모를 다시 읽어 보세요. 없으면 생활이 불편한 물건이었나요?':'메모에서 산 이유가 드러나는 말을 찾아보세요. 누구 때문에, 또는 무엇 때문에 샀나요?';return draw()}
      sfx('S8');msg='';done=true;draw();setTimeout(()=>{if(i<LED.length-1){i++;done=false;draw()}else mdone()},900)})};draw();await p;
  const lk=LED.filter(l=>l[4]).reduce((a,l)=>a+l[2],0);sfx('S10');
  await talk([['y4',`한 달에 ${won(all)}을 썼는데, 그중에 ${won(lk)}이 안 사도 되는 거였어?`],['y0','할머니 선물 예산이 3만 원인데… 거의 그만큼을 흘려보냈네.'],['n','청소년기에는 친구를 따라 사는 모방 소비, 갑자기 사는 충동 소비, 남에게 보여 주려는 과시 소비를 하기 쉬워요. 내 습관을 알면 다음 소비가 달라져요. (교과서 101쪽)']]);
  const p2=mp(`<h2>✍️ 내일 지킬 쇼핑 약속</h2><div class="pkq">기입장 맨 뒷장에 약속을 하나 적어 둘까요?<br><small style="font-weight:500">정답은 없어요. 나에게 가장 필요한 약속을 고르세요.</small></div><div class="pk one">${PROM.map((t,k)=>`<button data-i="${k}" data-ok="1"><i><span>${k+1}</span></i>${t}</button>`).join('')}</div>`,{wide:true});
  mb().querySelectorAll('.pk button').forEach(b=>b.onclick=()=>{sfx('S10');mdone(+b.dataset.i)});S.f.promise=PROM[await p2];save();await talk([['y3',`좋아. 내일은 "${S.f.promise}"!`]])}

/* ======================================================
   2장 · 정보 탐색 (버스 안, 휴대전화 두 대)
   ====================================================== */
const G2={};
const CARD={friend:'친구 하린의 착용 후기',sister:'언니의 쇼핑 경험담',sponsor:'협찬 받은 리뷰 영상',honest:'일반인의 6개월 착용 후기',test:'소비자 단체 비교 시험 결과',flyer:'매장 할인 전단',clerk:'판매원의 상품 설명',manual:'운동화 사용 설명서',mark:'품질 인증 마크',public:'공공 기관 상품 정보'};
const ANS={friend:0,sister:0,honest:0,sponsor:1,flyer:1,clerk:1,manual:1,test:2,mark:2,public:2};
const ADS=['윤슬님이 본 에어로런, 지금 20% 할인!','[모아쇼핑] 오늘만! 친구들이 산 그 운동화','장바구니에 담은 상품의 가격이 내려갔어요','윤슬님 또래가 많이 본 상품 TOP 5'];
const VID=[
 {id:'v1',t:'요즘 중학생 필수템?! 에어로런 한 달 리뷰 (솔직함 100%)',ch:'운동화왕 슈킹',sub:'구독자 84.2만명',av:'av_8.webp',views:'조회수 128만회 · 2주 전',len:'12:48',imgs:['v1_1.webp','v1_2.webp','v1_3.webp'],caps:['안녕하세요 여러분! 슈킹입니다!','이번에 받은 에어로런… 쿠션 진짜 미쳤어요','신고 뛰어 보면 바로 알아요! 무조건 사세요!'],
  desc:'에어로런 한 달 동안 직접 신어 본 솔직 리뷰입니다! 학생들한테 진짜 인기 많은 이유가 있더라고요.\n\n00:00 인트로\n01:12 디자인\n04:30 착용감\n09:02 총평\n\n🔥 구매 링크 & 할인 코드 SHUKING20 (설명란 링크)\n\n#에어로런 #운동화추천 #중학생운동화',fine:'본 영상은 업체로부터 제품과 소정의 원고료를 받아 제작되었습니다.',
  cm:[['av_1.webp','슈킹 · 고정됨','할인 코드 SHUKING20 쓰면 20% 할인! 오늘까지예요 🔥',1],['av_4.webp','@달리는토끼','나도 이거 샀는데 발볼 넓으면 좀 아파요ㅠ'],['av_2.webp','@민트초코','근데 이거 광고 아님?']],likes:'3.1만',cmn:'2,184'},
 {id:'v2',t:'스텝핏 6개월 신어 본 후기 (내돈내산)',ch:'평범한 출근길',sub:'구독자 312명',av:'av_9.webp',views:'조회수 2,041회 · 3개월 전',len:'4:21',imgs:['v2_1.webp','v2_2.webp','v2_3.webp'],caps:['6개월 동안 거의 매일 신었어요','밑창은 고르게 닳았는데 아직 멀쩡해요','유행 운동화는 석 달 만에 앞이 들떴어요'],
  desc:'제 돈 주고 산 운동화 6개월 사용기입니다. 광고 아니에요.\n발볼 넓은 편이고 하루 1만 보 정도 걷습니다. 사람마다 발 모양이 다르니 꼭 신어 보고 사세요!',fine:'',cm:[['av_6.webp','@산책러','이런 후기가 제일 도움 돼요'],['av_3.webp','@봄봄','발볼 넓은 사람한테 좋은가요?']],likes:'84',cmn:'17'},
 {id:'v3',t:'[비교 시험] 학생 러닝화 5종, 무게·쿠션·내구성 비교',ch:'소비자 정보 채널 (소비자 단체)',sub:'구독자 9.1만명',av:'av_4.webp',views:'조회수 4.3만회 · 1개월 전',len:'8:05',imgs:['v3_1.webp','v3_2.webp','v3_3.webp'],caps:['같은 조건에서 러닝화 5종을 시험했습니다','밑창을 3만 번 구부려 내구성을 확인합니다','무게도 같은 저울로 쟀습니다. 결과는 영상 끝에!'],
  desc:'소비자 단체가 시중 러닝화 5종을 직접 구매해 같은 조건에서 시험한 결과입니다. 업체로부터 어떤 지원도 받지 않았습니다.\n\n시험 항목: 무게, 쿠션(충격 흡수), 밑창 내구성, 가격',fine:'',cm:[['av_5.webp','@엄마는바빠','아이 운동화 고를 때 참고할게요']],likes:'1.2천',cmn:'96'}];
const POSTS=[{u:'harin_0312',img:'sns_1.webp',sub:'운동장',lk:'좋아요 48개',c:'우리 반 에어로런 클럽 👟👟',av:'av_1.webp'},{u:'dalbit.cafe',img:'sns_2.webp',sub:'',lk:'좋아요 1,021개',c:'겨울 딸기 시작했어요 🍓 주말에 놀러 오세요',av:'av_6.webp'},{u:'mint_choco',img:'sns_3.webp',sub:'',lk:'좋아요 23개',c:'오늘 노을 미쳤다',av:'av_3.webp'},
 {u:'aerorun_official',img:'sns_4.webp',sub:'광고',lk:'좋아요 5,318개',c:'너의 첫 러닝을 더 가볍게. 겨울 방학 기획전 20% 할인 중 🎁',av:'av_8.webp',ad:1},{u:'happy_maltese',img:'sns_5.webp',sub:'',lk:'좋아요 302개',c:'산책 가자고 했더니 이 표정 ㅋㅋ',av:'av_9.webp'},
 {u:'hoodie.lab',img:'sns_6.webp',sub:'광고',lk:'좋아요 2,770개',c:'오늘 자정까지만! 한정판 자수 후드 단독 특가. 다시는 없을 가격.',av:'av_2.webp',ad:1},{u:'study_with_jun',img:'sns_7.webp',sub:'',lk:'좋아요 77개',c:'기말 D-3 오늘도 4시간 완료 ✍️',av:'av_7.webp'},
 {u:'yeonnie.daily',img:'sns_8.webp',sub:'',lk:'좋아요 9,402개',c:'드디어 왔다!! 요즘 다들 신는 그 운동화 언박싱 💜 착용감 너무 좋고 가벼워요. 발이 편해서 매일 신을 듯! 다들 고민 말고 바로 사세요~ 할인 코드는 프로필 링크에 있어요 ',more:'#에어로런 #데일리룩 #운동화추천 #협찬 #광고',av:'av_5.webp',ad:1}];
const CMP=[['A','에어로런',295,'보통','보통',89000],['B','할인 러닝화',270,'낮음','낮음',39000],['C','스텝핏',260,'높음','높음',59000],['D','러너원',240,'높음','보통',62000],['E','클라우드9',255,'보통','높음',55000]];
let adT=null,vT=null;
function push2(p,app,t){const e=$('#push'+p);e.innerHTML=`<b>${esc(app)} · 지금</b>${esc(t)}`;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),3200);sfx('S2')}
function addCard(k){if(G2.cards.includes(k))return;G2.cards.push(k);sfx('S11');toast('정보 카드 획득: '+CARD[k]+` (${G2.cards.length}/10)`)}
function goal2(t){G2.goal=t;hud()}
function setTab(p){$$('.tabs2 button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));$('#phY').classList.toggle('hide2',p!=='Y');$('#phS').classList.toggle('hide2',p!=='S')}
$$('.tabs2 button').forEach(b=>b.onclick=()=>setTab(b.dataset.p));
$$('.ges2').forEach(b=>b.onclick=()=>home2(b.dataset.h));
async function startCh2(at){S.ch=2;S.stage='ch2';save();Object.assign(G2,{step:0,cards:[],seen:{},adFound:false,marks:new Set(),harin:0,cmpDone:false,adOff:false,HM:[['h','슈킹 운동화 영상 봤어? ㅋㅋ','오전 11:02']]});
  bgm('M3');$('#hud').hidden=true;
  if(!at){const p=mp(`<div style="position:relative;border-radius:14px;overflow:hidden"><img class="busimg" src="${A('bus_sisters.webp')}" alt="버스 안에서 언니가 윤슬에게 휴대전화를 보여 주는 장면">
    <div style="position:absolute;left:12px;top:12px;background:#1b2233d9;color:#ffd35a;font-weight:900;border-radius:10px;padding:6px 12px">🚌 2장 · 정보 탐색</div></div>
    <h2 style="margin:10px 4px 2px">쇼핑몰로 가는 버스 안</h2><p style="font-size:1.05em;margin:0 4px 10px">토요일 오후 1시. 윤슬과 언니는 버스에 나란히 앉았다.<br>쇼핑몰까지는 20분. 그동안 휴대전화로 운동화 정보를 찾아보기로 했다.</p><button class="btn" id="cok">휴대전화 같이 보기</button>`,{full:true});mb().querySelector('#cok').onclick=()=>mdone();await p}
  $('#ch2').hidden=false;miniT(false);goal2('버스 안에서 운동화 정보 찾기');home2('Y');home2('S');setTab('S');hud();
  clearInterval(adT);adT=setInterval(()=>{if(!G2.adOff&&G2.step>0&&S.stage==='ch2')push2('Y','모아쇼핑',ADS[Math.random()*4|0])},15000);
  if(at)return ch2At(at);
  await talk([['s3','아, 시험 끝나니까 살 것 같다! 가는 동안 운동화 좀 찾아볼까?'],['y0','좋아. 난 발 편하고 튼튼한 거면 돼. 6만 원 안에서.'],['s0','그럼 리뷰 영상부터 보자. 내 폰에서 [클립온] 눌러 봐.']]);
  G2.step=1;home2('S');goal2('언니 폰 [클립온]에서 첫 번째 리뷰 영상 보기');setTimeout(()=>push2('Y','모아쇼핑',ADS[0]),2500)}
async function ch2At(at){const O=['video','compare','sns','harin','sister','cards','ads'],n=O.indexOf(at),C=G2.cards;if(n>0){G2.adFound=true;G2.seen.hint=G2.seen.v1=G2.seen.v2=G2.seen.v3=1;C.push('sponsor','honest','test')}if(n>2)C.push('flyer');if(n>3){C.push('friend');G2.harin=2}if(n>4)C.push('sister','clerk','manual','mark','public');
  G2.step=n<2?1:n===2?2:n<6?4:5;home2('Y');home2('S');setTab(n>2?'Y':'S');
  if(n===0)return goal2('언니 폰 [클립온]에서 첫 번째 리뷰 영상 보기');if(n===1){goal2('비교 시험 결과로 운동화 후보 줄이기');await compare2();checkVids();return}
  if(n===2)return goal2('언니 폰 홈에서 [스냅로그]를 눌러 광고 게시물 3개 찾아 표시하기');if(n===3)return goal2('윤슬 폰 [모아톡]에서 하린에게 착용감 물어보기');if(n===4)return sisterStory();if(n===5)return sortCards();goal2('윤슬 폰 [설정]에서 맞춤형 광고 끄기')}
/* 앱 공통 머리글: 어느 앱이든 왼쪽에 뒤로가기 */
const hd2=(t,ic,right='',cls='')=>`<div class="hd2 ${cls}"><button class="bk2" aria-label="뒤로">‹</button>${ic?appIcon(ic):''}<b>${t}</b><span>${right}</span></div>`;
const bk2=(a,f)=>{const b=a.querySelector('.bk2');if(b)b.onclick=()=>{sfx('S3');f()}};
const sisHome=(scr,ic,name,on)=>{const w=el('div','wall',`<h3>${$('#phClock').textContent}</h3><p>언니의 휴대전화</p>`),g=el('div','apps');const b=el('button','app guide',`<span class="ic">${appIcon(ic)}</span>${name}`);b.onclick=on;g.append(b);w.append(g);scr.append(w)};
function home2(p){const isY=p==='Y',a=$('#app'+p);clearInterval(vT);
  const apps=isY?[['모아톡','talk','chat',G2.step===4?1:0],['설정','set','set',G2.step===5?1:0],['모아쇼핑','shop','shop',3],['카메라','cam','cam',0],['일정','cal','cal',0],['음악','music','music',0]]
    :[['클립온','video','video',G2.step===1?1:0],['스냅로그','sns','sns',G2.step===2?1:0],['모아톡','talk','stalk',0],['이웃장터','market','market',0],['모아쇼핑','shop','sshop',0],['설정','set','sset',0]];
  exitVfs();a.innerHTML=`<div class="home2">${apps.map(([n,ic,k,bd])=>`<button class="ic2 ${bd&&k!=='shop'?'guide':''}" data-a="${k}"><i>${appIcon(ic)}</i>${n}${bd?`<b>${bd}</b>`:''}</button>`).join('')}</div>`;
  a.querySelectorAll('.ic2').forEach(b=>b.onclick=()=>openApp2(p,b.dataset.a))}
function openApp2(p,k){if(!k)return;sfx('S3');const a=$('#app'+p),put=h=>{a.innerHTML=h;a.scrollTop=0;bk2(a,()=>home2(p))};
  if(k==='video'){if(G2.step<1)return;return videoList()}
  if(k==='sns'){if(G2.step<2)return toast('언니: "영상부터 보자!"');return sns()}
  if(k==='chat'){if(G2.step<4)return toast('언니: "톡은 조금 이따가!"');return chatList2()}
  if(k==='set')return settings2();
  if(k==='shop')return put(hd2('모아쇼핑','shop',LI.find+LI.cart)+`<div style="padding:0 12px"><img src="${A('shoe_aero.webp')}" style="width:100%" alt=""><b>에어로런</b><div style="color:#ff5a5f;font-weight:900">20% 71,200원 <s style="color:#999;font-weight:400">89,000</s></div><div style="font-size:12px;color:#888">★4.9 (리뷰 3,120) · 체험단 리뷰 포함</div><p style="font-size:12px">오늘 자정까지 쿠폰 할인</p></div>`);
  if(k==='cam')return put(hd2('카메라','cam')+'<div class="camnone" style="flex:1"><p>지금은 찍을 것이 없어요.<br>쇼핑몰에 도착하면 써 보세요.</p></div>');
  if(k==='cal')return put(hd2('일정','cal')+`<div class="calw"><h4>2026년 12월</h4><div class="calg">${['일','월','화','수','목','금','토'].map(d=>`<small>${d}</small>`).join('')}<span></span><span></span>${Array.from({length:31},(_,i)=>`<span class="${i===18?'td':i===25?'ev':''}">${i+1}</span>`).join('')}</div><p><i style="background:#2c8c80"></i><b>19일(토)</b> 언니랑 쇼핑</p><p><i style="background:#e0704f"></i><b>26일(토)</b> 할머니 생신</p></div>`);
  if(k==='music')return put(hd2('음악','music',LI.find)+`<div class="muw">${[['등굣길','아침에 듣는 노래 24곡'],['줄넘기 연습','빠른 노래 12곡'],['자기 전에','조용한 노래 18곡']].map(([t,d],i)=>`<div class="mur"><i style="background:linear-gradient(135deg,${['#ff9a8b,#ff6a88','#7fd0c4,#2c8c80','#8a6fd8,#3f3a7a'][i]})"></i><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>`);
  if(k==='stalk')return put(hd2('모아톡','talk',LI.find)+[['p_yunseul_0.webp','윤슬','좋아! 근데 언니가 고르면 비싼 거 고를 것 같은데…'],['p_mother_0.webp','엄마','윤슬이 잘 챙겨 주고, 늦지 않게 와.']].map(r=>`<div class="rm"><span class="av" style="background:#e8e1d2 url(${A(r[0])}) center/cover"></span><div><b>${r[1]}</b><small>${r[2]}</small></div></div>`).join(''));
  if(k==='market')return put(hd2('이웃장터','market',LI.find)+[['lightstick.webp','[미개봉] 공식 응원봉 V3','15,000원'],['shoe_step.webp','러닝화 235 (두 번 신음)','30,000원'],['sns_7.webp','고등 문제집 일괄','10,000원']].map(r=>`<div class="mkr"><img src="${A(r[0])}" alt=""><div>${r[1]}<b>${r[2]}</b></div></div>`).join(''));
  if(k==='sshop')return put(hd2('모아쇼핑','shop',LI.find+LI.cart)+[['pad_ad.webp','숏패딩 (아이보리)','49,000원'],['sns_6.webp','한정판 자수 후드티','39,000원']].map(r=>`<div class="mkr"><img src="${A(r[0])}" alt=""><div>${r[1]}<b style="color:#e53935">${r[2]}</b><small>장바구니에 담은 상품</small></div></div>`).join(''));
  if(k==='sset')return put(hd2('설정','set')+'<div class="set2"><div class="grp"><div>Wi-Fi<span style="color:#888">켬</span></div><div>알림<span>›</span></div><div>개인정보 보호<span>›</span></div></div></div>')}
const recH=(w,i)=>{const need=G2.adFound&&!G2.seen[w.id]&&w.id!=='v1'||!G2.seen.v1&&w.id==='v1'&&!G2.adFound;
  return `<div class="rec ${G2.seen[w.id]?'seen':''} ${need?'guide':''}" data-i="${i}"><div class="th"><img src="${A(w.imgs[0])}"><em>${w.len}</em></div><div class="t">${w.t}<small>${w.ch} · ${w.views}</small>${G2.seen[w.id]?'<span class="tag">✓ 다 봤어요</span>':need?'<span class="tag">▶ 봐야 할 영상</span>':''}</div></div>`};
function exitVfs(){const f=document.querySelector('body>.player.vfs');if(f){f.remove()}}
function videoList(){exitVfs();clearInterval(vT);const a=$('#appS');a.innerHTML=hd2('클립온','video',LI.find+LI.bell)+VID.map((v,i)=>recH(v,i)).join('');
  bk2(a,()=>home2('S'));a.querySelectorAll('.rec').forEach(r=>r.onclick=()=>playVid(+r.dataset.i))}
function nextVidTask(){if(!G2.adFound)return{m:'아직 할 일이 남았어요!<br>영상 아래 <b>설명란의 [더보기]</b>를 눌러 펼친 뒤,<br>맨 아래 <b>작은 글씨</b>를 찾아 눌러 보세요.',b:'설명란 열러 가기',f:()=>{setVfs(false);const d=$('#vdesc');if(d){d.classList.add('guide');d.scrollIntoView({behavior:'smooth',block:'center'})}}};
  const n=VID.findIndex(w=>w.id!=='v1'&&!G2.seen[w.id]);if(n<0)return null;const done=['v2','v3'].filter(k=>G2.seen[k]).length;
  return{m:`다음으로 볼 영상 (${done}/2)<br>「${esc(VID[n].t)}」<br><small style="font-weight:500">끝까지 보면 정보 카드를 얻어요.</small>`,b:'▶ 다음 영상 보기',f:()=>playVid(n)}}
function showEnd(){const pl=document.querySelector('.player');if(!pl)return;const t=nextVidTask();pl.querySelector('.end')?.remove();if(!t)return;
  const e=el('div','end',`<div>${t.m}</div><button>${t.b}</button>`);e.querySelector('button').onclick=ev=>{ev.stopPropagation();e.remove();t.f()};pl.append(e)}
function setVfs(on){const pl=document.querySelector('.player');if(!pl)return;if(on&&!pl.classList.contains('vfs')){pl._home=pl.parentNode;pl._next=pl.nextSibling;document.body.append(pl);pl.classList.add('vfs')}
  else if(!on&&pl.classList.contains('vfs')){pl.classList.remove('vfs');pl._home.insertBefore(pl,pl._next)}const b=pl.querySelector('.fsb');if(b){b.textContent=on?'✕':'⛶';b.setAttribute('aria-label',on?'전체 화면 닫기':'전체 화면으로 보기')}}
function playVid(i){exitVfs();const v=VID[i],a=$('#appS');clearInterval(vT);let open=false;const short=`<span>${esc(v.desc.split('\n')[0].slice(0,46))}…</span> <span class="more">더보기</span>`;
  a.innerHTML=hd2('클립온','video',LI.find+LI.bell)+`<div class="player"><img id="vimg" src="${A(v.imgs[0])}"><div class="cap"><span id="vcap">${v.caps[0]}</span></div><button class="pp" id="vpp">❚❚</button><div class="tm2" id="vtm">0:00 / ${v.len}</div><button class="fsb" aria-label="전체 화면으로 보기">⛶</button><div class="bar"><div id="vbar"></div></div></div>
   <div class="vt">${v.t}</div><div class="vm">${v.views} <span style="color:#065fd4">...더보기</span></div><div class="chn"><img src="${A(v.av)}"><div class="nm">${v.ch}<small>${v.sub}</small></div><button class="sub">구독</button></div>
   <div class="acts"><span>${LI.up} ${v.likes}</span><span>${LI.down}</span><span>${LI.share} 공유</span><span>${LI.dl} 저장</span><span>${LI.clip} 클립</span></div><div class="desc" id="vdesc">${short}</div>
   <div class="cm"><h4>댓글 ${v.cmn}개</h4>${v.cm.map(([av,n,t,pin])=>`<div class="cmt"><img src="${A(av)}"><div>${pin?`<div class="pin">${LI.pin} 고정됨</div>`:''}<small>${n}</small><div>${t}</div></div></div>`).join('')}</div>
   <div id="nextH" style="padding:0 12px 4px;font-weight:800;font-size:13px">다음 동영상</div>`+VID.map((w,j)=>j===i?'':recH(w,j)).join('');
  bk2(a,videoList);a.scrollTop=0;a.querySelectorAll('.rec').forEach(r=>r.onclick=()=>playVid(+r.dataset.i));
  a.querySelector('.fsb').onclick=e=>{e.stopPropagation();setVfs(!document.querySelector('.player').classList.contains('vfs'))};
  let k=0,tt=0,playing=true;const total=v.caps.length*3,len=v.len.split(':').reduce((m,s)=>m*60+ +s,0);
  const tick=()=>{if(!playing||S.stage!=='ch2'||!$('#dlg').hidden)return;tt+=.5;const s=Math.min(v.caps.length-1,Math.floor(tt/3));if(s!==k){k=s;const im=$('#vimg');if(im){im.style.opacity=0;setTimeout(()=>{im.src=A(v.imgs[k]);im.style.opacity=1},200)}$('#vcap').textContent=v.caps[k]}
    const pct=Math.min(1,tt/total),sec=Math.round(pct*len);$('#vbar').style.width=pct*100+'%';$('#vtm').textContent=`${sec/60|0}:${String(sec%60).padStart(2,'0')} / ${v.len}`;
    if(tt>=total){clearInterval(vT);playing=false;$('#vpp').textContent='↻';vidDone(v)}};
  vT=setInterval(tick,500);
  $('#vpp').onclick=()=>{document.querySelector('.player .end')?.remove();if(tt>=total){tt=0;playing=true;clearInterval(vT);vT=setInterval(tick,500)}else playing=!playing;$('#vpp').textContent=playing?'❚❚':'▶'};
  $('#vdesc').onclick=e=>{$('#vdesc').classList.remove('guide');if(!open){open=true;$('#vdesc').innerHTML=esc(v.desc).replace(/\n/g,'<br>')+(v.fine?`<span class="fine ${G2.adFound?'':'guide'}" id="fine">${v.fine}</span>`:'')+'<br><span class="more">간략히</span>';const f=$('#fine');if(f)f.onclick=ev=>{ev.stopPropagation();f.classList.remove('guide');findFine(f)};return}
    if(e.target.classList.contains('more')){open=false;$('#vdesc').innerHTML=short}};
  if(i===0&&!G2.seen.hint){G2.seen.hint=1;setTimeout(async()=>{setVfs(false);await talk([['s3','구독자가 84만이야. 이 사람 말이면 믿어도 되지 않아?'],['y0','음… 진짜 솔직한 후기일까? 설명란도 끝까지 볼게.']]);goal2('영상 아래 설명란 [더보기]를 눌러 펼치고, 맨 아래 작은 글씨를 찾아 누르기');const d=$('#vdesc');if(d){d.classList.add('guide');d.scrollIntoView({behavior:'smooth',block:'center'})}},1500)}}
async function vidDone(v){const first=!G2.seen[v.id];G2.seen[v.id]=1;
  if(first&&v.id==='v2'){setVfs(false);addCard('honest');await talk([['s0','이 사람은 자기 돈으로 샀대. 6개월이나 신었네.'],['y0','발볼이 넓은 편이래. 나랑 비슷하다.'],['n','직접 써 본 사람의 경험은 개인적 원천의 정보예요. 소비자 입장의 정보라 유용하지만, 한 사람의 경험이라 주관적일 수 있어요.']])}
  else if(first&&v.id==='v3'){setVfs(false);addCard('test');await compare2()}
  if(checkVids()!=='next')showEnd()}
async function findFine(f){if(G2.adFound)return;G2.adFound=true;f.classList.add('hit');addCard('sponsor');setVfs(false);
  await talk([['y0','여기 봐, 맨 아래에 엄청 작게 적혀 있어. "업체로부터 제품과 소정의 원고료를 받아…"'],['s4','뭐야, 돈 받고 만든 영상이었어? 나 이거 보고 살 뻔했는데.'],['y0','고정 댓글에 할인 코드도 있잖아. 결국 사게 만들려는 거네.'],['n','판매를 목적으로 하는 정보는 상업적 원천이에요. 후기처럼 보여도 업체가 돈을 낸 영상은 광고예요(신유형 광고). 설명란·고정 댓글·해시태그 끝까지 확인해요. (교과서 98쪽)'],['s0','그럼 광고 아닌 것도 찾아보자. 밑에 [다음 동영상]에 두 개 더 있다.'],['n','다음 할 일: 화면을 아래로 내려 노란 테두리가 깜빡이는 영상 두 개를 끝까지 보세요.']]);
  const a=$('#appS');a.querySelectorAll('.rec').forEach(r=>{const w=VID[+r.dataset.i];if(w.id!=='v1'&&!G2.seen[w.id]){r.classList.add('guide');const t=r.querySelector('.t');if(t&&!t.querySelector('.tag'))t.insertAdjacentHTML('beforeend','<span class="tag">▶ 봐야 할 영상</span>')}});
  const h=$('#nextH');if(h)h.scrollIntoView({behavior:'smooth',block:'start'});checkVids()}
function checkVids(){if(!G2.adFound){goal2('영상 아래 설명란 [더보기]를 눌러 펼치고, 맨 아래 작은 글씨를 찾아 누르기');return}
  const left=['v2','v3'].filter(k=>!G2.seen[k]);if(left.length){goal2(`언니 폰 화면 아래 [다음 동영상]에서 노란 테두리 영상 끝까지 보기 (${2-left.length}/2)`);return}
  if(G2.step!==1)return;G2.step=2;exitVfs();home2('S');goal2('언니 폰 홈에서 [스냅로그]를 눌러 광고 게시물 3개 찾아 표시하기');
  talk([['s3','영상은 이만하면 됐다. 이제 스냅로그 볼까? 요즘 다들 뭐 신는지 궁금해.'],['y0','여기에도 광고가 섞여 있을 것 같아. 내가 찾아볼게.'],['n','다음 할 일: 언니 폰 홈 화면에서 노란 테두리가 깜빡이는 [스냅로그]를 누르세요.']]);return 'next'}
/* 비교 시험: 조건을 하나씩 적용해 후보를 줄여 가는 방식 */
const LV={'낮음':1,'보통':2,'높음':3};
const CROUND=[{k:5,t:'예산',q:'<b>6만 원</b>을 넘는 운동화를 모두 빼세요.',out:r=>r[5]>60000,no:r=>`${r[1]}은(는) ${won(r[5])}이라 예산 안이에요.`},{k:4,t:'튼튼함',q:'밑창 내구성이 <b>높음이 아닌</b> 운동화를 빼세요.',out:r=>r[4]!=='높음',no:r=>`${r[1]}은(는) 내구성이 높아요. 튼튼한 운동화는 남겨 둬요.`},{k:3,t:'발 편함',q:'쿠션이 <b>높음이 아닌</b> 운동화를 빼세요.',out:r=>r[3]!=='높음',no:r=>`${r[1]}은(는) 쿠션이 높아요. 발이 편한 운동화는 남겨 둬요.`}];
const CIMG=['shoe_aero.webp','shoe_cheap.webp','shoe_step.webp','shoe_step.webp','shoe_cheap.webp'],CFL=['','','','hue-rotate(150deg) saturate(1.3)','sepia(.6) saturate(1.5) brightness(1.08)'];
async function compare2(){const gone=new Set();let r=0,msg='',busy2=false;const p=mp('',{wide:true});mb().classList.add('full');
  const pip=(n,v)=>`<span class="pip v${LV[v]}">${'<i></i>'.repeat(3)}<b>${v}</b></span>`;
  const draw=()=>{const R0=CROUND[r],end=r>=CROUND.length,left=CMP.length-gone.size;mb().innerHTML=`<h2>👟 비교 시험 결과로 후보 줄이기</h2>
    <div class="csteps">${CROUND.map((c,i)=>`<div class="${i<r?'ok':i===r?'on':''}"><i>${i<r?'✓':i+1}</i>${c.t}</div>`).join('')}</div>
    <div class="cq">${end?'<div>세 조건을 모두 통과한 운동화가 <b>하나</b> 남았어요!</div>':`<small>조건 ${r+1}</small><div>${R0.q}</div>`}<span>남은 후보 ${left}켤레</span></div>
    <div class="cgrid">${CMP.map((c,i)=>{const o=gone.has(i),hot=k=>!end&&R0.k===k?'hot':'';return `<button class="cc ${o?'out':''} ${end&&!o?'win':''}" data-i="${i}" ${!end&&!o&&R0.out(c)?'data-ok="1"':''} ${o||end?'disabled':''}><img src="${A(CIMG[i])}" style="filter:${CFL[i]||'none'}" alt=""><b>${c[1]}</b><div class="cr ${hot(5)}"><small>가격</small><em>${won(c[5])}</em></div><div class="cr ${hot(4)}"><small>튼튼함</small>${pip('',c[4])}</div><div class="cr ${hot(3)}"><small>쿠션</small>${pip('',c[3])}</div>${o?'<span class="xx">탈락</span>':''}</button>`}).join('')}</div>
    <p class="gmsg" style="color:#c0392b">${msg}</p>${end?'<button class="btn" id="cok">이 운동화를 1순위 후보로!</button>':''}`;
    mb().querySelectorAll('.cc').forEach(b=>b.onclick=()=>{if(busy2||end)return;const i=+b.dataset.i;if(!R0.out(CMP[i])){sfx('S9');msg=R0.no(CMP[i]);return draw()}
      gone.add(i);sfx('S8');msg='';draw();if(CMP.every((c,j)=>gone.has(j)||!R0.out(c))){busy2=true;setTimeout(()=>{r++;busy2=false;sfx('S10');draw()},700)}});
    const k=mb().querySelector('#cok');if(k)k.onclick=()=>mdone()};draw();await p;
  G2.cmpDone=true;await talk([['y3','스텝핏이 남았다! 튼튼하고 쿠션도 좋은데 5만 9천 원이야.'],['s4','에어로런은 제일 비싼데 쿠션은 보통이네. 좀 의외다.'],['n','소비자 단체나 공공 기관의 시험 결과는 중립적 원천의 정보예요. 믿을 수 있고 객관적이지만, 찾는 데 시간과 노력이 들어요.']])}
function sns(){const a=$('#appS');a.innerHTML=hd2('스냅로그','sns',LI.heart+LI.send,'sn')+`<div class="st">${['내 스토리','harin_0312','mint_choco','study_jun','happy_m','dalbit'].map((n,i)=>`<div><img src="${A('av_'+(i+1)+'.webp')}"><br>${n}</div>`).join('')}</div>`+
  POSTS.map((p,i)=>`<div class="post ${G2.marks.has(i)?'mk':''}" data-i="${i}"><div class="ph1"><img src="${A(p.av)}"><div class="u">${p.u}<small>${p.sub}</small></div><span class="dots2">⋯</span></div><img class="pimg" src="${A(p.img)}"><div class="pa">${LI.heart}${LI.talk}${LI.send}<span class="sv">${LI.save}</span></div><div class="lk2">${p.lk}</div><div class="capt"><b>${p.u}</b> ${p.c}${p.more?`<span class="mo"> ...더 보기</span><span class="mh" hidden><span class="tag">${p.more}</span></span>`:''}</div><button class="mkb" ${p.ad?'data-ok="1"':''}>${G2.marks.has(i)?'표시 취소':'광고로 표시'}</button></div>`).join('')+`<div style="padding:12px;text-align:center"><button class="mbtn" id="snsok">찾았다! (${G2.marks.size}개 표시)</button></div><div class="tabbar">${LI.home}${LI.find}${LI.plus}${LI.reel}${LI.me}</div>`;bk2(a,()=>home2('S'));
  a.querySelectorAll('.capt .mo').forEach(m=>m.onclick=()=>{m.hidden=true;m.nextElementSibling.hidden=false});
  a.querySelectorAll('.mkb').forEach(b=>b.onclick=()=>{const i=+b.closest('.post').dataset.i;G2.marks.has(i)?G2.marks.delete(i):G2.marks.add(i);sfx('S3');const y=a.scrollTop;sns();a.scrollTop=y});
  $('#snsok').onclick=checkSns}
async function checkSns(){const ok=[3,5,7],m=[...G2.marks].sort().join();
  if(m===ok.join()){G2.step=3;addCard('flyer');addClue('hoodad');await talk([['y0','세 개 찾았다! 운동화 회사 계정이랑 후드 광고, 그리고 이 언박싱. 해시태그 맨 끝에 #협찬 #광고라고 적혀 있어.'],['s3','연니 언박싱도 협찬이었어? 진짜 좋아서 올린 줄 알았는데.'],['s4','…저 후드, 내 장바구니에도 있는데.'],['n','SNS 광고, 맞춤형 광고, 협찬 게시물처럼 광고인지 알아보기 어려운 신유형 광고가 많아요. "광고", "#협찬", "할인 코드"를 끝까지 확인해요.'],['s0','직접 신어 본 사람한테 물어보는 게 낫겠다. 하린이가 에어로런 신는다며? 톡 해 봐.']]);
    G2.step=4;home2('Y');setTab('Y');goal2('윤슬 폰 [모아톡]에서 하린에게 착용감 물어보기');return}
  const miss=ok.filter(i=>!G2.marks.has(i)).length,extra=[...G2.marks].filter(i=>!ok.includes(i)).length;sfx('S9');
  await talk([['n',extra?'광고가 아닌 게시물도 표시했어요. 친구가 직접 찍은 사진은 광고가 아니에요.'+(miss?` 그리고 아직 ${miss}개를 못 찾았어요.`:''):`아직 ${miss}개를 못 찾았어요. 아이디 아래 작은 "광고" 표시와, 글 끝 해시태그("더 보기")를 확인해 보세요.`]])}
function chatList2(){const a=$('#appY');const rooms=[['av_1.webp','하린',G2.harin>=2?'사진을 보냈습니다.':'슈킹 운동화 영상 봤어? ㅋㅋ',G2.harin<1?1:0,'h'],['av_7.webp','1학년 3반 (28)','반장: 요즘 다들 신는 에어로런 👟',0,''],['p_mother_0.webp','엄마','윤슬아, 내일 쇼핑 간다며?',0,''],['p_sister_0.webp','언니','ㅋㅋㅋ 들켰네. 아무튼 내일 1시!',0,'']];
  a.innerHTML=`${hd2('모아톡','talk',LI.find)}${rooms.map(r=>`<button class="rm" data-k="${r[4]}"><span class="av" style="background:#e8e1d2 url(${A(r[0])}) center/cover"></span><div><b>${r[1]}</b><small>${r[2]}</small></div>${r[3]?`<span class="bd">${r[3]}</span>`:''}</button>`).join('')}`;
  bk2(a,()=>home2('Y'));a.querySelectorAll('.rm').forEach(r=>r.onclick=()=>r.dataset.k==='h'?harin():toast('지금은 하린이한테 물어보자.'))}
function harin(){const a=$('#appY');
  a.innerHTML=`${hd2('하린','','')}<div class="msgs" style="background:var(--cream);flex:1">${G2.HM.map(([w,t,tm])=>w==='me'?`<div class="m me"><span class="tm">${tm}</span><div><div class="b">${t}</div></div></div>`:`<div class="m"><span class="av" style="width:34px;height:34px;border-radius:12px;background:#e8e1d2 url(${A('av_1.webp')}) center/cover"></span><div><div class="w">하린</div><div class="b">${t}</div></div><span class="tm">${tm}</span></div>`).join('')}<div id="typ"></div></div>`;
  bk2(a,chatList2);
  if(G2.harin===0){const inp=el('div',null,`<div style="padding:8px 10px;display:flex;flex-direction:column;gap:6px;background:var(--paper);border-top:1px solid var(--line)"><button class="mbtn" data-c="0" data-ok="1" style="margin:0;text-align:left">너 에어로런 신잖아. 실제로 신어 보니까 어때? 발 편해?</button><button class="mbtn light" data-c="1" style="margin:0;text-align:left">에어로런 진짜 예쁘지? 나도 살래!</button></div>`);a.append(inp);
    inp.querySelectorAll('button').forEach(b=>b.onclick=async()=>{if(b.dataset.c==='1'){sfx('S9');await say1('note','"예쁘지? 나도 살래"는 답을 정해 놓고 묻는 말이에요. 정보를 얻으려면 직접 써 본 경험(착용감, 불편한 점)을 물어봐야 해요.',b.textContent);$('#dlg').hidden=true;return}
      G2.HM.push(['me',esc(b.textContent),'1:44']);G2.harin=1;sfx('S3');harin();
      const typ=()=>{$('#typ').innerHTML=`<div class="m typing"><span class="av" style="width:34px;height:34px;border-radius:12px;background:#e8e1d2 url(${A('av_1.webp')}) center/cover"></span><div><div class="w">하린</div><div class="b"><i></i><i></i><i></i></div></div></div>`;a.scrollTop=1e5};
      for(const m of[`<img src="${A('chat_harin.webp')}" style="width:190px;border-radius:10px;display:block">`,'예쁘긴 한데 솔직히 발 아파ㅠ 나 발볼 넓잖아. 옆이 꽉 껴서 체육 시간엔 안 신어','반 애들이 다 신어서 산 건데… 너는 꼭 신어 보고 사']){typ();await wait(2400);G2.HM.push(['h',m,'1:45']);sfx('S1');harin()}
      G2.harin=2;addCard('friend');await wait(700);await talk([['y4','발이 아프대. 사진 보니까 옆이 불룩하네.'],['s4','나도 작년에 신발 때문에 고생했는데.']]);sisterStory()})}
  a.scrollTop=1e5}
async function sisterStory(){goal2('언니의 이야기 듣기');await talk([['s4','작년에 쇼핑 앱에서 반값 운동화를 샀거든? 잠깐만, 사진이 있을 텐데.'],['s0','이거 봐.','chat_oldshoe.webp']]);
  await quiz('s0','한 달 만에 밑창이 이렇게 떨어진 거야. 환불받으려고 했는데…',[{t:'판매자한테 연락은 해 봤어?',ok:1},{t:'그러니까 싼 걸 왜 샀어.',r:['s4','…나도 알아. 그래서 말 안 했잖아.'],why:'상대의 실수를 탓하는 말은 대화를 닫아요. 1편에서 배운 공감적 경청처럼, 무슨 일이 있었는지 먼저 물어봐요.'}]);
  await talk([['s0','했지. 근데 연락처가 휴대폰 번호 하나뿐인데 계속 안 받더라. 결국 환불 못 받았어.'],['y0','그 쇼핑몰은 어떻게 골랐는데?'],['s4','그냥 제일 싸서. 맨 밑에 있는 사업자 정보 같은 건 볼 생각도 못 했어.'],['n','언니의 경험도 개인적 원천의 정보예요. 그리고 이 이야기는 5장에서 다시 중요해져요.']]);
  for(const k of['sister','clerk','manual','mark','public'])G2.cards.includes(k)||G2.cards.push(k);sfx('S11');
  await talk([['s3','아, 나도 찾아 둔 거 있어. 매장 직원 설명, 사용 설명서, 품질 인증 마크, 공공 기관 상품 정보. 다 보내 줄게.'],['y0','그럼 전부 열 장이네. 누가 준 정보인지에 따라 나눠 보자.']]);sortCards()}
async function sortCards(){goal2('정보 카드 10장을 개인적·상업적·중립적 원천으로 나누기');let sel=null;const placed={};
  const why={sponsor:'후기처럼 보여도 업체가 돈을 냈다면 판매를 위한 정보예요.',honest:'광고가 아닌, 직접 써 본 사람의 경험이에요.',test:'업체의 지원 없이 소비자 단체가 같은 조건에서 시험했어요.',mark:'국가나 믿을 수 있는 기관이 주는 인증이에요.',manual:'사용 설명서는 생산자가 만든 정보예요.',clerk:'판매원은 파는 쪽의 사람이에요.',flyer:'할인 전단은 판매를 위한 정보예요.',friend:'친구가 직접 신어 본 경험이에요.',sister:'가족이 직접 겪은 경험이에요.',public:'공공 기관이 제공하는 정보예요.'};
  const p=mp('',{wide:true});
  const draw=msg=>{mb().innerHTML=`<h2>정보 카드 나누기 (교과서 98쪽)</h2><p>카드를 누른 다음, 들어갈 칸을 누르세요.</p><div>${G2.cards.filter(k=>placed[k]===undefined).map(k=>`<button class="chip ${sel===k?'on':''}" data-k="${k}" data-ans="${ANS[k]}">${CARD[k]}</button>`).join('')||'<b>모두 넣었어요!</b>'}</div>
    <div class="bins">${['개인적 원천|나, 가족, 친구의 경험','상업적 원천|판매자·생산자가 주는 정보','중립적 원천|공공 기관·소비자 단체'].map((b,i)=>{const [h,s]=b.split('|');return `<div class="bin" data-b="${i}"><h4>${h}<small>${s}</small></h4>${G2.cards.filter(k=>placed[k]===i).map(k=>`<span class="chip">${CARD[k]}</span>`).join('')}</div>`}).join('')}</div>${msg?`<div class="note2 warn">${msg}</div>`:''}`;
    mb().querySelectorAll('button.chip').forEach(c=>c.onclick=()=>{sel=c.dataset.k;sfx('S3');draw()});
    mb().querySelectorAll('.bin').forEach(b=>b.onclick=()=>{if(!sel)return;const i=+b.dataset.b;if(ANS[sel]!==i){sfx('S9');return draw(`「${CARD[sel]}」은(는) ${['개인적','상업적','중립적'][ANS[sel]]} 원천이에요. ${why[sel]}`)}
      placed[sel]=i;sel=null;sfx('S10');draw();if(Object.keys(placed).length===G2.cards.length)setTimeout(()=>mdone(),700)})};
  draw();await p;
  await talk([['y0','나눠 보니까 다 장단점이 있네. 친구나 가족 얘기는 듣기 쉬운데 사람마다 다르고, 파는 쪽은 좋은 점만 말하고, 소비자 단체 정보는 믿을 만한데 찾기가 힘들어.'],['s3','그럼 1순위는 스텝핏! 매장에서 직접 신어 보고 정하자.'],['y4','근데 아까부터 운동화 광고가 계속 떠. 나만 따라다니는 것 같아.'],['s0','아, 그거 [설정]에서 끌 수 있어. 맞춤형 광고 찾아봐.']]);
  G2.step=5;home2('Y');setTab('Y');goal2('윤슬 폰 [설정]에서 맞춤형 광고 끄기')}
function settings2(){const a=$('#appY');a.innerHTML=hd2('설정','set')+`<div class="set2"><div class="grp"><div>Wi-Fi<span style="color:#888">켬</span></div><div>알림<span>›</span></div><div>개인정보 보호<span>›</span></div></div><div class="grp"><div>맞춤형 광고<button class="sw ${G2.adOff?'off':''}" id="sw" aria-label="맞춤형 광고"></button></div><div>광고 ID 재설정<span>›</span></div></div><p class="pnote">켜 두면 내가 본 상품과 검색 기록을 바탕으로 광고가 표시됩니다. 꺼도 광고 수는 같지만, 나를 따라다니는 광고가 줄어듭니다.</p></div>`;
  bk2(a,()=>home2('Y'));$('#sw').onclick=async()=>{G2.adOff=!G2.adOff;sfx('S3');settings2();if(G2.adOff&&G2.step===5){G2.step=6;await wait(500);
    await talk([['y3','껐다. 이제 좀 조용하네.'],['s4','나도 꺼야겠다. 후드 광고가 계속 뜨니까 자꾸 사고 싶어지더라.'],['n','빅데이터로 만든 맞춤형 광고는 내가 본 상품을 계속 보여 주며 구매 욕구를 자극해요. 설정에서 끌 수 있어요.']]);
    S.f.adOff=1;await gainRight('info','광고와 정보를 가려내고, 원고료 문구와 비교 시험 결과까지 찾아냈어요. 소비자는 정확한 정보를 제공받을 권리가 있고, 그 정보를 스스로 찾아 따져 보는 역할도 해요.');
    await gainRight('edu','정보 원천의 장단점을 직접 나눠 보며 배웠어요. 합리적인 소비를 위해 필요한 교육을 받을 권리예요.');
    await talk([['x','버스가 쇼핑몰 앞에 도착했다.']]);startCh3()}}}

/* ======================================================
   3장 · 대안 평가와 구매 (쇼핑몰 1층)
   ====================================================== */
async function startCh3(){clearInterval(adT);clearInterval(vT);S.ch=3;S.f.photos=S.f.photos||{};S.stage='play';$('#fade').style.zIndex=20;await fade(async()=>{$('#ch2').hidden=true;setMap('mall1',765*1.5,880*1.5)},'mall1');$('#fade').style.zIndex='';hud();save();
  scene(async()=>{await talk([['s3','도착! 운동화부터 보러 가자. 바로 사지 말고 세 군데 다 둘러보는 거다?'],['y0','응. 이번엔 라벨이랑 보증서도 꼼꼼히 볼 거야.'],['n','노란 표시가 있는 신발 진열대로 가서 조사해 보세요.']])})}
const LAB={A:{n:'에어로런',shop:'신발 매장 A',img:'shoe_aero.webp',brand:'AERO RUN',
   L:[['품명','에어로런 러닝화'],['소재','겉감 합성피혁·메시 / 안감 폴리에스터'],['제조일','2026년 10월'],['제조자','(주)에어로'],['연락처','080-000-1234'],['사이즈','235mm'],['취급 주의','세탁기 사용 금지, 그늘에서 말리기']],
   W:{kind:'war',per:'구입일로부터 3개월',what:'제조 결함 시 교환·수리',price:'89,000원',mark:1}},
  B:{n:'할인 러닝화',shop:'할인 매대',img:'shoe_cheap.webp',brand:'',
   L:[['품명','러닝화'],['소재',''],['제조일',''],['제조자',''],['연락처',''],['사이즈','230~250']],
   W:{kind:'none',price:'39,000원',old:'78,000원'}},
  C:{n:'스텝핏',shop:'신발 매장 C',img:'shoe_step.webp',brand:'STEPFIT',
   L:[['품명','스텝핏 러닝화'],['소재','겉감 메시 / 밑창 고무·EVA 쿠션'],['제조일','2026년 9월'],['제조자','(주)스텝'],['연락처','080-000-5678'],['사이즈','235mm'],['취급 주의','물세탁 가능, 직사광선 피하기']],
   W:{kind:'war',per:'구입일로부터 6개월',what:'결함 시 교환·수리·환불',price:'59,000원',mark:1}}};
function cardH(k,t){const L=LAB[k];
  if(t==='L')return `<div class="tg2 L${k}">${L.brand?`<div class="brand">${L.brand}</div>`:''}<h5>품질 표시</h5><dl>${L.L.map(([a,b])=>`<dt>${a}</dt><dd>${b?esc(b):'<span class="na">(표시 없음)</span>'}</dd>`).join('')}</dl></div>`;
  const W=L.W;if(W.kind==='none')return `<div class="tg2 W${k}"><div class="stk">오늘만<br>반값!</div><div class="pr"><s>${W.old}</s><b>${W.price}</b></div><div class="nb">보증서 없음</div><div class="nr">※ 교환·환불 불가</div></div>`;
  return `<div class="tg2 W${k}">${L.brand?`<div class="brand">${L.brand}</div>`:''}<h5>품질 보증서</h5><dl><dt>제품명</dt><dd>${L.L[0][1]}</dd><dt>보증 기간</dt><dd>${W.per}</dd><dt>보증 내용</dt><dd>${W.what}</dd><dt>판매가</dt><dd>${W.price}</dd><dt>고객 센터</dt><dd>${L.L[4][1]}</dd></dl>${W.mark?'<div class="seal">품질<br>인증</div>':''}</div>`}
function cardZoom(k,t){const z=el('div','czoom',`<div class="cz">${cardH(k,t)}</div><small>아무 곳이나 누르면 닫혀요</small>`);z.onclick=()=>z.remove();document.body.append(z)}
const LQ={A:{q:'사진을 보고 답해요. 에어로런의 <b>보증 기간</b>은 얼마인가요?',o:[['구입일로부터 3개월',1],['구입일로부터 6개월',0,'6개월은 다른 매장 운동화예요. 보증서의 "보증 기간" 줄을 다시 읽어 보세요.'],['보증 기간 없음',0,'보증서가 있어요. "보증 기간" 줄을 찾아보세요.']],
    note:'보증 정보: 보증 기간 안에 제조 결함이 생기면 교환·수리를 받을 수 있어요. 기간이 길수록 오래 안심하고 쓸 수 있어요.',
    talk:[['y4','반 애들이 다 신는 게 이거야. 근데 8만 9천 원… 예산을 넘네.'],['s0','예쁘긴 하다. 근데 너 발 편하고 튼튼한 거, 6만 원 안에서 찾는다며.']]},
  B:{q:'이 운동화의 라벨에 <b>표시되지 않은 정보</b>를 모두 고르세요.',multi:1,o:[['소재',1],['제조일',1],['제조자',1],['연락처',1],['품명',0]],
    note:'품질 표시에는 소재·제조일·제조자·연락처가 있어야 해요. 표시가 없으면 문제가 생겨도 누구에게 책임을 물을지 알 수 없어요. (교과서 99쪽)',
    talk:[['s3','39,000원? 반값이네! 이거 사면 돈도 남겠다.'],['y4','근데 라벨에 소재도, 만든 곳도, 연락처도 안 적혀 있어. 교환이랑 환불도 안 된대.'],['s4','…내가 작년에 산 운동화도 그랬어. 밑창이 떨어졌는데 연락할 데가 없더라.']]},
  C:{q:'스텝핏을 신다가 밑창이 떨어지면 <b>어디로 연락</b>하면 될까요?',o:[['(주)스텝 고객 센터 080-000-5678',1],['판매원 개인 휴대 전화',0,'판매원 개인 번호가 아니라, 라벨과 보증서에 적힌 제조자 연락처로 해요.'],['연락할 곳이 없다',0,'라벨의 "제조자", "연락처"와 보증서의 "고객 센터"를 확인해 보세요.']],
    note:'제조자와 연락처가 표시되어 있으면 문제가 생겼을 때 교환·수리·환불을 요구할 곳이 분명해요. 보증 기간도 6개월로 더 길어요.',
    talk:[['y3','이게 스텝핏이구나. 비교 시험에서 쿠션도 내구성도 높았던 거!'],['s0','보증 기간도 6개월이네. 괜찮은데?']]}};
const SCW=1000,SCH=620,TGT={L:[90,150,250,330],W:[660,150,250,330]};
function sceneH(k){const Lb=LAB[k];return `<div class="scn"><div class="wall"></div><div class="shelfb"></div>
  <img class="sshoe" src="${A(Lb.img)}" alt=""><div class="sprice">${Lb.shop}</div>
  <div class="spos" data-t="L" style="left:${TGT.L[0]}px;top:${TGT.L[1]}px;width:${TGT.L[2]}px">${cardH(k,'L')}</div>
  <div class="spos" data-t="W" style="left:${TGT.W[0]}px;top:${TGT.W[1]}px;width:${TGT.W[2]}px">${cardH(k,'W')}</div></div>`}
let camRes=null;
function camApp(scr){const k=S.camK,Lb=k&&LAB[k],ph2=S.f.photos||(S.f.photos={});
  if(!k){scr.append(el('div','camnone','<div>📷</div><p>찍을 것이 없어요.<br>신발 진열대 앞에서 카메라를 켜 보세요.</p>'));return}
  const w=el('div','pcam',`<div class="vf" id="vf"><div class="vfin">${sceneH(k)}</div><div class="brk"></div><div class="vfmsg" id="vfmsg"></div><div class="zl" id="zl"></div><div class="camtip">${Lb.shop} · 화면을 끌어서 옮기고, ＋로 확대해요</div></div>
    <div class="camst" id="camst"></div><div class="cctl"><button data-m="zo" aria-label="축소">－</button><button data-m="l" aria-label="왼쪽">◀</button><button data-m="u" aria-label="위">▲</button><button data-m="d" aria-label="아래">▼</button><button data-m="r" aria-label="오른쪽">▶</button><button data-m="zi" aria-label="확대">＋</button></div>
    <div class="shrow"><span class="lastp" id="lastp"></span><button class="shut" id="shut" aria-label="셔터"><i></i></button><span class="lastp"></span></div>`);
  scr.append(w);scr.classList.add('camscr');
  const vf=w.querySelector('#vf'),vin=w.querySelector('.vfin .scn');let VW=0,VH=0,zmin=.2;const cam=ph.cam||(ph.cam={cx:SCW/2,cy:SCH/2,z:0});
  const st=()=>{const n=['L','W'].filter(t=>ph2[k+t]).length;w.querySelector('#camst').innerHTML=['L','W'].map(t=>`<span class="${ph2[k+t]?'ok':''}">${ph2[k+t]?'✓':'○'} ${t==='L'?'품질 표시(라벨)':(Lb.W.kind==='none'?'가격표':'보증서')}</span>`).join('');
    $('#phBot').innerHTML='';$('#phBot').hidden=n<2;if(n>=2){const bt=el('button',null,'다 찍었어요 · 카메라 닫기');bt.onclick=()=>{const r=camRes;camRes=null;S.camK=null;save();$('#phone').hidden=true;r&&r('done')};$('#phBot').append(bt)}return n};
  const clamp=()=>{const hw=VW/2/cam.z,hh=VH/2/cam.z;cam.cx=Math.max(Math.min(hw,SCW/2),Math.min(SCW-Math.min(hw,SCW/2),cam.cx));cam.cy=Math.max(Math.min(hh,SCH/2),Math.min(SCH-Math.min(hh,SCH/2),cam.cy))};
  const render=()=>{VW=vf.clientWidth;VH=vf.clientHeight;if(!VW)return;zmin=Math.min(VW/SCW,VH/SCH);if(!cam.z)cam.z=zmin;cam.z=Math.max(zmin,cam.z);clamp();
    vin.style.transform=`translate(${VW/2-cam.cx*cam.z}px,${VH/2-cam.cy*cam.z}px) scale(${cam.z})`;w.querySelector('#zl').textContent=`${(cam.z/zmin).toFixed(1)}×`};
  const zoom=f=>{cam.z=Math.max(zmin,Math.min(zmin*7,cam.z*f));render()};
  const pan=(dx,dy)=>{cam.cx+=dx/cam.z;cam.cy+=dy/cam.z;render()};
  w.querySelectorAll('.cctl button').forEach(x=>x.onclick=()=>{const m=x.dataset.m,d=50;sfx('S3');if(m==='zi')zoom(1.25);else if(m==='zo')zoom(.8);else pan(m==='l'?-d:m==='r'?d:0,m==='u'?-d:m==='d'?d:0)});
  let drag=null,pin=null;const pts=new Map();
  vf.onpointerdown=e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);vf.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];if(pts.size===2){const [a,b]=[...pts.values()];pin=Math.hypot(a[0]-b[0],a[1]-b[1])}};
  vf.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin){zoom(d/pin);pin=d}return}if(drag){pan(drag[0]-e.clientX,drag[1]-e.clientY);drag=[e.clientX,e.clientY]}};
  vf.onpointerup=vf.onpointercancel=e=>{pts.delete(e.pointerId);if(pts.size<2)pin=null;if(!pts.size)drag=null};
  vf.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:.89)};
  const msg=(t,ok)=>{const m=w.querySelector('#vfmsg');m.textContent=t;m.className='vfmsg on'+(ok?' good':'');clearTimeout(m._t);m._t=setTimeout(()=>m.className='vfmsg',2400)};
  w.querySelector('#shut').onclick=()=>{sfx('S3');vf.classList.remove('flash');void vf.offsetWidth;vf.classList.add('flash');
    const hw=VW/2/cam.z,hh=VH/2/cam.z,v=[cam.cx-hw,cam.cy-hh,cam.cx+hw,cam.cy+hh];let best=null;
    for(const t of['L','W']){const [x,y,ww]=TGT[t],h=w.querySelector(`.vfin .spos[data-t="${t}"]`).offsetHeight||300,inside=x>=v[0]-4&&y>=v[1]-4&&x+ww<=v[2]+4&&y+h<=v[3]+4,vis=Math.max(0,Math.min(x+ww,v[2])-Math.max(x,v[0]))*Math.max(0,Math.min(y+h,v[3])-Math.max(y,v[1]))/(ww*h),size=Math.max(ww*cam.z/VW,h*cam.z/VH);
      if(!best||vis>best.vis)best={t,inside,vis,size}}
    const nm=t=>t==='L'?'품질 표시(라벨)':(Lb.W.kind==='none'?'가격표':'보증서');
    if(!best||best.vis<.25)return msg('찍을 것이 화면에 없어요. 라벨이나 보증서 쪽으로 옮겨요.');
    if(!best.inside)return msg(`${nm(best.t)}이(가) 화면 밖으로 잘렸어요. 가운데로 옮겨요.`);
    if(best.size<.6)return msg('너무 멀어서 글씨가 안 보여요. ＋로 확대해요.');
    if(ph2[k+best.t])return msg(`${nm(best.t)}은(는) 이미 찍었어요. 다른 것을 찍어요.`);
    ph2[k+best.t]=1;save();msg(`찰칵! ${nm(best.t)} 사진을 저장했어요.`,1);w.querySelector('#lastp').innerHTML=`<button class="shot done thumb" data-k="${k}" data-t="${best.t}">${cardH(k,best.t)}</button>`;w.querySelector('#lastp .thumb').onclick=e=>cardZoom(k,e.currentTarget.dataset.t);toast('사진첩에 저장했어요 ('+Object.keys(ph2).length+'/6)');if(st()===2)sfx('S10')};
  window.__cam={go:t=>{const [x,y,ww]=TGT[t],h=w.querySelector(`.vfin .spos[data-t="${t}"]`).offsetHeight;cam.cx=x+ww/2;cam.cy=y+h/2;cam.z=Math.min(VW/(ww*1.12),VH/(h*1.12));render()}};
  requestAnimationFrame(()=>{render();st()})}
const lab=k=>async()=>{const Lb=LAB[k],ph=S.f.photos||(S.f.photos={});
  if(!(ph[k+'L']&&ph[k+'W'])){if(!S.f.camHow){S.f.camHow=1;await talk([['y0',`${Lb.shop} 진열대야. 라벨이랑 ${Lb.W.kind==='none'?'가격표':'보증서'}를 휴대전화로 찍어 두자.`],['s0','맞아, 찍어 두면 나중에 비교하기 편하지.'],['n','찍는 방법: ① 위쪽 [휴대전화] 버튼 → ② [카메라] 앱 → ③ 화면을 끌어 품질 표시(라벨) 쪽으로 옮기고 ＋로 확대 → ④ 셔터 누르기']])}
    else await talk([['y0',`여기 라벨이랑 ${Lb.W.kind==='none'?'가격표':'보증서'}도 찍어 두자.`]]);
    S.camK=k;save();$('#bPhone').classList.add('guide');hud();
    const r=await new Promise(res=>{camRes=res});$('#bPhone').classList.remove('guide');
    if(r!=='done'){S.camK=null;save();toast('진열대에서 다시 찍을 수 있어요.');return}}
  else{const p=mp(`<h2>📷 ${Lb.shop} · ${Lb.n}</h2><p>이미 찍은 사진이에요. 누르면 크게 볼 수 있어요.</p><div class="shots">${['L','W'].map(t=>`<button class="shot done" data-t="${t}">${cardH(k,t)}</button>`).join('')}</div><button class="btn" id="cok">닫기</button>`,{wide:true});
    mb().querySelectorAll('.shot').forEach(x=>x.onclick=()=>cardZoom(k,x.dataset.t));mb().querySelector('#cok').onclick=()=>mdone();await p}
  if(F('lab'+k))return;
  const Q=LQ[k];
  for(;;){const p2=mp('',{wide:true});
    mb().innerHTML=`<h2>🔍 사진 읽기 · ${Lb.n}</h2><div class="shots sm">${['L','W'].map(t=>`<button class="shot done" data-t="${t}">${cardH(k,t)}</button>`).join('')}</div>`+(Q.multi?pickUI(Q.q,Q.o,Q.o.filter(o=>o[1]).length,'정답 확인'):`<div class="pkq">${Q.q}</div><div class="pk">${Q.o.map((o,i)=>`<button data-i="${i}" ${o[1]?'data-ok="1"':''}><i><span>${i+1}</span></i>${o[0]}</button>`).join('')}</div>`);
    mb().querySelectorAll('.shot').forEach(b=>b.onclick=()=>cardZoom(k,b.dataset.t));
    if(Q.multi)pickBind(Q.o.filter(o=>o[1]).length);else mb().querySelectorAll('.pk button').forEach(b=>b.onclick=()=>mdone([+b.dataset.i]));
    const s=await p2,bad=s.find(i=>!Q.o[i][1]);if(bad===undefined)break;sfx('S9');await say1('note',Q.o[bad][2]||'라벨을 다시 확대해서 읽어 보세요. "(표시 없음)"이라고 적힌 줄이 빠진 정보예요.',Q.o[bad][0]);$('#dlg').hidden=true}
  sfx('S10');await talk([...Q.talk,['n',Q.note]]);
  setF('lab'+k);if(k==='B')await gainRight('safe','표시 없는 상품의 위험을 알아보고 피했어요. 소비자는 상품을 사용할 때 생명·신체·재산상의 위험에서 보호받을 권리가 있어요.')};
SC.shoeA=lab('A');SC.shoeB=lab('B');SC.shoeC=lab('C');
SC.clerk=async()=>{if(F('shoe'))return talk([['c0','잘 신으세요! 교환은 7일 안에 영수증 가지고 오시면 돼요.']]);
  const n=['A','B','C'].filter(k=>F('lab'+k)).length;if(n<3)return talk([['c0','어서 오세요! 천천히 둘러보세요.'],['y0',`(매장 세 곳 라벨을 다 읽고 오자. ${n}/3)`]]);
  await talk([['c0','어서 오세요! 찾으시는 거 있으세요?'],['y4','아, 저… 그게…'],['s0','(작게) 천천히 말해도 돼.'],['y0','운동화 세 개를 비교해 보고 있어요. 잠깐 정리해 봐도 될까요?']]);
  const ROWS=[['가격',['39,000원','59,000원','89,000원'],['89,000원','39,000원','59,000원'],'보증서·가격표의 판매가'],['보증 기간',['없음','3개월','6개월'],['3개월','없음','6개월'],'보증서의 보증 기간'],['제조자 연락처',['있음','없음'],['있음','없음','있음'],'라벨의 제조자·연락처'],['품질 인증 마크',['있음','없음'],['있음','없음','있음'],'보증서의 둥근 인증 도장']];
  const st=ROWS.map(()=>['','','']);let msg='',chk=false;const p=mp('',{wide:true});mb().classList.add('full');
  const drawT=()=>{mb().innerHTML=`<h2>📋 운동화 비교표 (대안 평가)</h2><p style="margin:2px 0 8px">휴대전화 사진첩의 사진을 보며 빈칸을 고르세요. <b>사진을 누르면 크게</b> 볼 수 있어요.</p>
    <div class="cmpw"><div class="album"><div class="ah">📱 사진첩 (6)</div>${['A','B','C'].map(k=>`<div class="ar"><b>${k} ${LAB[k].n}</b><div>${['L','W'].map(t=>`<button class="shot done thumb" data-k="${k}" data-t="${t}">${cardH(k,t)}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="ctab"><table class="t"><tr><th>기준</th><th>A 에어로런</th><th>B 할인 러닝화</th><th>C 스텝핏</th></tr><tr><td>쿠션 <small>(비교 시험)</small></td><td>보통</td><td>낮음</td><td>높음</td></tr><tr><td>내구성 <small>(비교 시험)</small></td><td>보통</td><td>낮음</td><td>높음</td></tr>
    ${ROWS.map((r,i)=>`<tr><td>${r[0]}<small style="display:block;color:#888">${r[3]}</small></td>${[0,1,2].map(j=>`<td><select class="cs ${chk&&st[i][j]!==r[2][j]?'bad':''} ${st[i][j]&&!(chk&&st[i][j]!==r[2][j])?'ok':''}" data-r="${i}" data-c="${j}" data-ans="${r[2][j]}"><option value="">선택 ▾</option>${r[1].map(o=>`<option ${st[i][j]===o?'selected':''}>${o}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}</table>
    ${msg?`<div class="note2 warn">${msg}</div>`:''}<div class="row"><button class="btn" id="cok">비교표 완성</button><button class="btn sub" id="back">매장 다시 보러 가기</button></div></div></div>`;
    mb().querySelectorAll('.thumb').forEach(b=>b.onclick=()=>cardZoom(b.dataset.k,b.dataset.t));
    mb().querySelectorAll('select.cs').forEach(s=>s.onchange=()=>{st[+s.dataset.r][+s.dataset.c]=s.value;s.classList.remove('bad');s.classList.toggle('ok',!!s.value);sfx('S3')});
    mb().querySelector('#back').onclick=()=>mdone('back');
    mb().querySelector('#cok').onclick=()=>{const empty=st.flat().filter(v=>!v).length;if(empty){msg=`아직 비어 있는 칸이 ${empty}개 있어요.`;chk=false;sfx('S9');drawT();return}
      let wrong=0;ROWS.forEach((r,i)=>[0,1,2].forEach(j=>{if(st[i][j]!==r[2][j])wrong++}));if(wrong){sfx('S9');chk=true;msg=`빨간 칸 ${wrong}개가 사진과 달라요. 왼쪽 사진첩에서 해당 사진을 눌러 다시 확인해 보세요.`;drawT();return}mdone('ok')}};
  drawT();if(await p==='back')return talk([['y0','다시 보고 올게요!'],['c0','네, 천천히 보세요.']]);sfx('S10');
  await quiz('y0','표로 정리하니까 한눈에 보인다. 어떤 걸로 할까?',[{t:'A 에어로런 — 반 친구들이 다 신으니까',r:['s4','네 발볼이면 하린이처럼 아플 수도 있어. 예산도 넘고.'],why:'유행이나 친구를 따라 사는 것은 모방 소비예요. 내가 정한 기준(발 편함·튼튼함·6만 원)으로 비교해요.'},{t:'B 할인 러닝화 — 제일 싸니까',r:['s4','그거 내가 작년에 산 거랑 똑같다니까.'],why:'가격만 보면 품질·보증을 놓쳐요. 보증도 연락처도 없으면 문제가 생겨도 해결하기 어려워요.'},{t:'C 스텝핏 — 쿠션·내구성 높고, 보증 6개월, 예산 안',ok:1}]);
  await gainRight('choice','가격·품질·보증을 비교해 내 기준에 맞는 상품을 스스로 골랐어요. 거래 상대, 장소, 가격, 조건을 자유롭게 선택할 권리예요.');
  await quiz('c0','스텝핏으로 드릴까요? 사이즈는 어떻게 되세요?',[{t:'230이요.',why:'1장에서 잰 발 길이는 233mm였어요. 발보다 작은 신발은 안 돼요.'},{t:'235요. 한번 신어 봐도 돼요?',ok:1},{t:'240이요. 오래 신게 큰 걸로요.',why:'너무 크면 헐떡거려요. 발 길이보다 5mm 정도 여유가 알맞아요.'}]);
  await talk([['x','(235를 신고 매장을 몇 걸음 걸어 본다.)'],['y3','와, 폭신해. 발볼도 안 껴!'],['c1','방수 스프레이 세트도 같이 많이 사 가세요. 지금 1만 5천 원이고, 멤버십 가입하시면 더 할인돼요.']]);
  await quiz('y4',S.f.promise?`(어… 어떡하지. 어젯밤에 약속했는데. "${S.f.promise}")`:'(어… 어떡하지.)',[{t:'아… 네, 그럼 그것도 주세요.',r:['s4','야, 그거 사면 예산 넘어.'],why:'계획에 없던 추가 구매는 예산을 넘게 해요. 거절하는 것도 소비자의 선택이에요.'},{t:'필요 없어요. 왜 자꾸 권하세요?',r:['c2','아… 네.'],why:'판매원도 자기 일을 하는 거예요. 상대를 탓하는 말보다 내 상황을 전하는 말(나 전달법)이 좋아요.'},{t:'오늘은 운동화만 살게요. 예산을 정하고 왔거든요. 알려 주셔서 감사해요.',ok:1}]);
  await talk([['c2','네, 그럼요! 계산 도와드릴게요.'],['s3','오, 윤슬이 말 잘하는데?']]);
  await quiz('y0','(아, 근데 온라인이 더 싸려나?)',[{t:'지금 이 매장에서, 신어 본 걸로 산다.',ok:1},{t:'집에 가서 온라인 최저가로 산다. (3천 원 더 쌈)',r:['s0','온라인은 배송비 3천 원 붙더라. 사이즈 안 맞으면 반품도 귀찮고.'],why:'구매 단계에서는 구매 시기, 장소, 지불 방법을 함께 따져요. 가격 차이가 배송비와 교환 수고보다 작다면 신어 보고 바로 사는 게 나아요.'}]);
  await quiz('c0','결제는 어떻게 하시겠어요?',[{t:'모아페이로 할게요. (잔액 60,000원)',ok:1},{t:'언니 신용카드로 3개월 할부요.',r:['s4','야, 그거 엄마 카드야!'],why:'할부는 나중에 갚아야 할 빚이에요. 청소년은 가진 돈 안에서, 충전한 돈이나 체크카드로 결제하는 습관이 좋아요.'}]);
  await quiz('c0','쇼핑백 필요하세요? 100원이에요.',[{t:'네, 주세요.',why:'잘못은 아니에요. 하지만 가방이 있다면 쇼핑백 대신 쓰는 것으로 쓰레기를 줄일 수 있어요. 소비자의 역할에는 환경 친화적인 소비도 있어요.'},{t:'가방에 넣어 갈게요.',ok:1}]);
  await gainRight('env','쇼핑백 대신 가방을 썼어요. 쾌적한 환경에서 소비할 권리는, 소비자가 환경을 지키는 소비를 실천할 때 함께 지켜져요.');
  await quiz('c0','영수증 드릴까요?',[{t:'버려 주세요.',why:'영수증은 교환·환불·보증을 받을 때의 증거예요. 보증 기간 동안 보관해요.'},{t:'네, 주세요. 교환할 수도 있으니까요.',ok:1}]);
  S.bud.shoe=1000;S.pay.push(['스텝핏 러닝화 235','-59,000원']);sfx('S10');
  const p2=mp(`<h2>영수증</h2><div style="font-family:monospace;background:#fff;border:1px dashed #999;padding:14px;max-width:340px;margin:auto;font-size:14px;line-height:1.7"><div style="text-align:center;font-weight:800">신발 매장 C · 스텝핏</div>----------------------------<br>스텝핏 러닝화 235 · 1개<br><span style="float:right">59,000</span><br>----------------------------<br>합계<span style="float:right">59,000</span><br>결제 (모아페이)<span style="float:right">59,000</span><br>----------------------------<br>※ 품질 보증 6개월<br>※ 교환·환불: 구입 후 7일 이내, 영수증 지참<br>2026.12.19 14:32</div><button class="btn" id="cok">영수증 챙기기</button>`);mb().querySelector('#cok').onclick=()=>mdone();await p2;
  await talk([['n','대안 평가에서는 가격·품질·디자인 등의 기준으로 비교해 우선순위를 정하고, 구매 단계에서는 시기·장소·지불 방법을 따져요. 영수증은 구매 후 평가 때까지 보관해요. (교과서 102~103쪽)'],['s3','다음은 할머니 선물! 드럭스토어로 가자.']]);setF('shoe')};
SC.cream=async()=>{if(!F('shoe'))return talk([['s0','운동화부터 사고 오자.']]);if(F('cream'))return talk([['y0','할머니 핸드크림은 샀어.']]);
  await talk([['y0','같은 핸드크림인데 크기가 세 가지네. 뭐가 제일 이득이지?']]);const T=[['50ml','9,000원'],['100ml','15,000원'],['20ml × 4개 묶음','16,800원']];
  for(;;){const p=mp(`<h2>핸드크림 선반</h2><div class="crw"><img src="${A('cream_shelf.webp')}" alt="핸드크림 선반">
    ${[[27,46,'50ml'],[50,42,'100ml'],[73,64,'20ml × 4개']].map(([x,y,t])=>`<div class="cvol" style="left:${x}%;top:${y}%">핸드크림<br><b>${t}</b></div>`).join('')}
    ${[[17.2,'50ml','9,000원'],[41.6,'100ml','15,000원'],[66.1,'20ml × 4개 묶음','16,800원']].map(([x,a,b])=>`<div class="ctag" style="left:${x}%"><small>${a}</small><b>${b}</b></div>`).join('')}
    <div class="cbad">기획<br>특가!</div></div>
    <div class="note2">할머니 선물 예산: <b>30,000원</b> · 같은 크림이면 <b>10ml당 가격(단위 가격)</b>을 비교해요.</div><div>${T.map((t,i)=>`<button class="chip" data-i="${i}" ${i===1?'data-ok="1"':''}>${t[0]} · ${t[1]}</button>`).join('')}</div><button class="btn" id="cok">이걸로 살래</button>`,{full:true});
    chipsPick('.chip',1);mb().querySelector('#cok').onclick=()=>{const c=mb().querySelector('.chip.on');if(!c)return toast('하나를 골라 주세요.');mdone(+c.dataset.i)};const i=await p;if(i===1)break;sfx('S9');
    await say1('note',i===2?'"기획 특가" 묶음은 싸 보이지만, 10ml당 16,800÷8 = 2,100원으로 가장 비싸요. 50ml는 9,000÷5 = 1,800원, 100ml는 15,000÷10 = 1,500원이에요.':'50ml는 10ml당 1,800원이에요. 100ml는 10ml당 1,500원이라 더 알뜰해요. 할머니가 오래 쓰시기에도 좋아요.',T[i].join(' · '))}
  S.bud.gift=15000;S.pay.push(['핸드크림 100ml','-15,000원']);sfx('S10');
  await talk([['y3','100ml로 해야겠다. 양으로 따지면 제일 싸고, 할머니도 오래 쓰실 수 있으니까.'],['n','단위 가격은 용량이나 무게가 다른 상품을 같은 기준으로 비교하게 해 주는 가격 정보예요. "1+1", "기획 특가"는 단위 가격으로 다시 따져 봐요.'],['y0','남은 돈 1만 5천 원은 저금! …어? 언니?']]);
  S.f.lost=1;setF('cream');P.trail=[];toast('언니가 사라졌다!');
  await wait(600);pushMsg('sis','언니','',{img:'story.webp',tm:'14:31'});pushMsg('sis','언니','여기 대박 ㅋㅋㅋ 10분만 구경하고 갈게!',{tm:'14:31'});addClue('story');
  await talk([['y4','언니가 사진만 보내고 어디인지는 안 썼네.'],['y0','사진 뒤에 보이는 걸 안내도랑 맞춰 보면 알 수 있을 것 같아.'],['n','단서 찾기: 사진 속 단서(📒 수첩)와 가운데 통로의 1층 안내도를 보고 언니가 있는 매장을 추리하세요.']])};
SC.guide=async()=>{addClue('guide');const ST=[['신발 매장 A','에어로런 운동화','운동화 매장에는 피팅룸 커튼도 옷걸이도 없어요.'],['할인 매대','반값 러닝화','할인 매대는 통로의 운동화 바구니예요. 사진 속 옷걸이가 없어요.'],['신발 매장 C','스텝핏 운동화','방금 운동화를 산 곳이에요. 사진과 배경이 달라요.'],['후디랩','의류 · 피팅룸 · 한정판 후드',''],['모아 드럭스토어','화장품 · 생활용품','방금 핸드크림을 산 곳이에요. 피팅룸이 없어요.'],['고객센터','안내 · 분실물','언니 사진에는 안내 데스크가 아니라 옷이 걸려 있어요.']];
  for(;;){const p=mp(`<h2>🗺️ 1층 안내도</h2><div class="gmap">${ST.map((x,i)=>`<div class="gs g${i}"><b>${x[0]}</b><small>${x[1]}</small></div>`).join('')}<div class="gs gc">통로 · 에스컬레이터</div><div class="you">● 지금 위치</div></div>
    <div class="gclue"><img src="${A('story.webp')}" alt="언니가 보낸 사진" class="zm" data-z="story.webp" title="눌러서 크게 보기"><div><b>언니가 보낸 사진</b><p>옷걸이에 걸린 후드티, 피팅룸 커튼, "한정판 10분 타임세일" 포스터</p>${(S.clues||[]).includes('hoodad')?'<p class="cl2">📒 후디랩 광고 캡처: 한정판 자수 후드, 오늘 자정까지만!</p>':''}</div></div>
    ${pickUI('언니는 지금 <b>어느 매장</b>에 있을까요?',ST.map((x,i)=>[x[0],i===3]),1,'여기로 가 보자')}${hintHTML(HINTS.find)}`,{wide:true});pickBind(1);hintBind(mb(),HINTS.find);
    const [i]=await p;if(i===3)break;sfx('S9');await say1('note',ST[i][2],ST[i][0]);$('#dlg').hidden=true}
  sfx('S10');await talk([['y3','후디랩이구나! 버스에서 본 후드 광고, 거기 매장이야.'],['n','언니가 광고 속 한정판에 끌려 매장으로 간 거예요. 광고 → 구경 → 충동구매로 이어지는 흐름을 기억해 두세요.']]);setF('found')};
SC.sisterH=async()=>{await talk([['y4','언니! 여기서 뭐 해?'],['s3','윤슬아, 이거 봐! 아까 본 그 후드인데 10분만 세일한대!']]);
  let left=60;const asked=new Set();const Q=[['언니, 이거 정말 필요해?',1,'…집에 회색 후드 두 개 있긴 해.'],['빨리 사! 시간 없어!',0],['비슷한 옷 집에 있지 않아?',1,'회색 맨투맨도 있고… 지금 입고 있는 게 그거네.'],['언니 돈인데 알아서 해.',0],['이거 사면 이번 달 용돈 얼마 남아?',1,'10만 원에서 3만 9천 원 빼면… 패딩까지 사면 거의 안 남겠다.']];
  const p=mp('',{wide:true});
  const drawH=msg=>{mb().innerHTML=`<h2>의류 매장 · 계산대 줄</h2><div class="row2"><img src="${A('sns_6.webp')}" style="border-radius:12px;max-width:240px"><div><div style="background:#e53935;color:#fff;border-radius:12px;padding:10px;font-weight:900;font-size:1.2em;text-align:center">⏰ 타임세일 <span id="tmr">${String(left/60|0).padStart(2,'0')}:${String(left%60).padStart(2,'0')}</span></div><p style="font-weight:800">한정판 자수 후드<br><s>79,000원</s> → <span style="color:#e53935">39,000원</span></p><p>언니가 계산대 줄에 서 있다. 시간이 끝나기 전에 언니에게 <b>질문 세 개</b>를 해서 생각할 시간을 주자.</p></div></div>
    <div>${Q.map((q,i)=>`<button class="chip ${asked.has(i)?'ok':''}" data-i="${i}" ${q[1]?'data-ok="1"':''}>${q[0]}</button>`).join('')}</div>${msg?`<div class="note2 ${msg[0]==='!'?'warn':''}">${msg.replace(/^!/,'')}</div>`:''}`;
    mb().querySelectorAll('.chip').forEach(c=>c.onclick=()=>{const i=+c.dataset.i,q=Q[i];if(!q[1]){sfx('S9');return drawH(i===1?'!서두르게 만드는 말은 충동구매를 부추겨요. 언니가 생각할 시간을 줘야 해요.':'!모른 척하는 말은 도움이 안 돼요. 1편처럼, 상대가 스스로 생각해 볼 질문을 건네요.')}
      if(asked.has(i))return;asked.add(i);sfx('S10');drawH('언니: "'+q[2]+'"');if(asked.size>=3){clearInterval(tm);setTimeout(()=>mdone(),1300)}})};
  drawH();tense();const tm=setInterval(()=>{left--;if(left<=0){left=600;sfx('S14');drawH('!타이머가 끝났는데… "타임세일 연장! 10분 더!"가 떴다. 시간 압박은 서두르게 만드는 판매 방법이었어.')}const e=mb().querySelector('#tmr');if(e)e.textContent=`${String(left/60|0).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`},1000);
  await p;clearInterval(tm);bgmNow();
  await talk([['s4','…일단 오늘은 안 살래. 내일도 생각나면 그때 다시 볼게.'],['y3','잘 생각했어. 아까 그것도 광고였잖아.'],['s4','그러게. "다시는 없을 가격"이라더니 맨날 하더라.'],['n','"한정", "타임세일", "오늘만"은 서두르게 해서 충동구매를 부르는 판매 방법이에요. 사고 싶을 때 바로 사지 말고 필요·예산·대안을 질문해 봐요.'],['s3','배고프다! 2층 푸드코트 가자.']]);
  setF('hood');P.trail=[];P.sis.x=P.x;P.sis.y=P.y+60};
SC.esc1=async()=>{if(!F('hood'))return talk([['y0',!F('shoe')?'운동화부터 사고 올라가자.':!F('cream')?'할머니 선물도 사야 해.':'언니부터 찾아야 해!']]);S.ch=4;await travel('mall2',560*1.5,800*1.5);
  await talk([['x','2층 푸드코트.'],['s3','떡볶이랑 튀김 먹자! 내가 살게. 9천 원 안에서 네가 주문해 볼래?']])};

/* ======================================================
   4장 · 소비 환경 (2층 푸드코트)
   ====================================================== */
SC.kiosk=async()=>{if(F('kiosk'))return talk([['y0','주문 끝! 번호 부르면 받으러 가자.']]);
  const MENU=[['tteok','떡볶이',4500,'food_tteok.webp',[['set','세트로 변경 (+순대·음료)',5500,1],['big','곱빼기',1500,1],['cheese','치즈 추가',1000,0]]],['fry','모둠 튀김',4000,'food_fry.webp',[['up','사이즈 업',1000,1]]],['sundae','순대',4000,'food_sundae.webp',[]],['eomuk','어묵',2000,'food_eomuk.webp',[]],['drink','탄산음료',2000,'food_drink.webp',[['l','L 사이즈',500,1]]]];
  let cart=[];
  for(;;){const p=mp('',{wide:true});let pend=null;const total=()=>cart.reduce((a,c)=>a+c.price,0);
    const drawK=()=>{mb().innerHTML=`<h2>키오스크 주문</h2><p>언니: "떡볶이랑 튀김 하나씩, 9천 원 안에서!"</p>
      ${pend?`<div style="border:3px solid var(--navy);border-radius:14px;padding:12px"><b>${pend.m[1]}</b> ${won(pend.m[2])}<div style="margin:8px 0">${pend.m[4].map((o,i)=>`<label style="display:flex;gap:8px;align-items:center;padding:6px 0;font-weight:700"><input type="checkbox" data-o="${i}" ${pend.opt[i]?'checked':''} style="width:22px;height:22px"> ${o[1]} <span style="color:#e53935">+${won(o[2])}</span></label>`).join('')||'<small>옵션 없음</small>'}</div><div class="row"><button class="btn" id="add">장바구니 담기</button><button class="btn sub" id="cancel">취소</button></div></div>`
        :`<div class="kio">${MENU.map((m,i)=>`<button data-i="${i}"><img src="${A(m[3])}"><br>${m[1]}<br>${won(m[2])}</button>`).join('')}</div>`}
      <div style="margin-top:10px;background:#f1eee8;border-radius:12px;padding:10px"><b>장바구니</b>${cart.map((c,i)=>`<div style="display:flex;justify-content:space-between;font-size:.9em;padding:3px 0"><span>${c.name}${c.opts.length?` (${c.opts.join(', ')})`:''}</span><span>${won(c.price)} <button class="chip" data-del="${i}" style="padding:2px 8px">✕</button></span></div>`).join('')||'<div style="font-size:.85em;color:#888">비어 있어요</div>'}
      <div style="text-align:right;font-weight:900;font-size:1.1em">합계 ${won(total())}</div></div><button class="btn" id="pay">결제하기</button>`;
      mb().querySelectorAll('.kio button').forEach(b=>b.onclick=()=>{const m=MENU[+b.dataset.i];pend={m,opt:m[4].map(o=>!!o[3])};sfx('S3');drawK()});
      mb().querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.del,1);drawK()});
      if(pend){mb().querySelectorAll('input[data-o]').forEach(c=>c.onchange=()=>{pend.opt[+c.dataset.o]=c.checked});mb().querySelector('#cancel').onclick=()=>{pend=null;drawK()};
        mb().querySelector('#add').onclick=()=>{const m=pend.m,os=m[4].filter((o,i)=>pend.opt[i]);cart.push({id:m[0],name:m[1],opts:os.map(o=>o[1].split(' (')[0]),price:m[2]+os.reduce((a,o)=>a+o[2],0)});pend=null;sfx('S8');drawK()}}
      mb().querySelector('#pay').onclick=()=>mdone({cart:[...cart],total:total()})};
    drawK();const r=await p,ids=r.cart.map(c=>c.id).sort().join();if(ids==='fry,tteok'&&r.total<=9000)break;sfx('S9');
    if(ids==='fry,tteok')await talk([['s4','잠깐! 합계가 '+won(r.total)+'이야. 세트 변경이랑 곱빼기, 사이즈 업이 처음부터 체크돼 있었어.'],['n','키오스크는 추가 옵션이 미리 선택된 경우가 있어요. 결제 전에 옵션과 합계를 꼭 확인하고, 필요 없는 것은 해제해요.']]);
    else await talk([['s0','떡볶이 하나, 모둠 튀김 하나만 담아 줘. 다른 건 빼고!']]);cart=[]}
  sfx('S10');await talk([['x','(띵동) "주문번호 127번 고객님~"'],['s3','오, 8,500원! 옵션 다 뺐네. 저기 빈 테이블에 앉자.'],['n','점원 없이 주문·결제하는 키오스크나 무인 점포가 늘고 있어요. 편리하지만 화면을 꼼꼼히 확인하는 것도 소비자의 몫이에요.']]);setF('kiosk')};
SC.table=async()=>{if(!F('kiosk'))return talk([['s0','주문 먼저 하자!']]);if(F('trade'))return talk([['s0','배부르다. 이제 집에 가자.']]);
  await talk([['x','(떡볶이를 먹으며)'],['s3','아 맞다! 나 다음 주에 콘서트 가잖아. 이웃장터에 응원봉이 엄청 싸게 올라왔더라. 이거 봐.']]);
  await tradeFlow();
  await gainRight('group','사기 의심 계좌를 조회하고 신고했어요. 신고가 모이면 소비자 단체·기관이 함께 대응해 다른 사람의 피해를 막을 수 있어요. 소비자는 권익을 위해 단체를 만들고 함께 활동할 권리가 있어요.');
  await talk([['s4','휴, 너 아니었으면 1만 5천 원 날릴 뻔했다.'],['y3','수수료까지 하면 1만 8천 원!'],['s3','하하, 맞네. 이제 집에 가자!']]);setF('trade')};
async function tradeFlow(){const seq=[['me','안녕하세요! 응원봉 아직 있나요?'],['r','네 아직 있어요~ 미개봉이에요'],['r','지금 입금하시면 바로 택배 보내드려요'],['r','안전결제는 이 링크로 해주세요 👉 http://moa-safe-pay.kr/x8f',1],['r','아 그리고 앱 수수료 3,000원은 먼저 따로 보내주셔야 해요',1],['r','다른 분도 연락 와서요 10분 안에 결정해 주세요',1],['r','계좌: 모아은행 302-1188-104577 (김○○)']];
  const shown=[],picked=new Set(),flags={L:1,3:1,4:1,5:1};let mode='list',typing=false;phLock=true;
  const sAv=`<span class="av" style="background:#4f86a8">급</span>`;
  let resolveStep=null;
  let over=null;const go=v=>{sfx('S3');over=v;renderPhone()},setM=m=>{mode=m;over=null;renderPhone()};
  const render=(scr,btn)=>{const vw=over||mode;ph.title=null;ph.back=null;if(vw==='home'){ph.title='언니 폰';sisHome(scr,'market','이웃장터',()=>go(mode==='list'?null:'list'));return}
    if(vw==='list'){ph.title='이웃장터';ph.back=()=>go('home');scr.append(el('div',null,`<div style="padding:12px"><img src="${A('lightstick.webp')}" style="width:100%;border-radius:12px"><div style="font-weight:800;margin-top:6px">[미개봉] 공식 응원봉 V3 팝니다</div><div style="font-size:1.3em;font-weight:900">15,000원</div><div style="font-size:.8em;color:#888">최근 거래가 38,000~42,000원 · 판매자: 급처합니다 · 거래 후기 0</div></div>`));btn(mode==='list'?'채팅하기':'채팅으로 돌아가기',null,()=>{if(mode!=='list')return go(null);mode='chat';over=null;renderPhone();resolveStep&&resolveStep()});return}
    ph.back=mode==='look'?()=>{sfx('S3');mode='peek';renderPhone()}:mode==='peek'?()=>{sfx('S3');mode='look';renderPhone()}:mode==='result'?()=>go('home'):()=>go('list');ph.title=mode==='look'||mode==='result'?'사기 의심 계좌 조회':'이웃장터 · 채팅';
    if(mode==='chat'||mode==='flag'||mode==='peek'){const box=el('div','msgs');box.append(el('div','m sys pick'+(picked.has('L')?' sel':''),`📦 [미개봉] 공식 응원봉 V3 · 15,000원 · 최근 거래가 38,000~42,000원`));box.lastChild.dataset.k='L';if(flags.L)box.lastChild.dataset.ok='1';
      shown.forEach((m,i)=>{const d=el('div','m'+(m[0]==='me'?' me':' pick')+(picked.has(String(i))?' sel':''));d.dataset.k=i;if(flags[i])d.dataset.ok='1';d.innerHTML=m[0]==='me'?`<div><div class="b">${esc(m[1])}</div></div>`:`${sAv}<div><div class="w">급처합니다</div><div class="b">${mode==='peek'&&m[1].includes('계좌')?esc(m[1]).replace('302-1188-104577','<mark style="background:#ffd35a;font-weight:900;padding:0 3px">302-1188-104577</mark>'):esc(m[1])}</div></div>`;box.append(d)});
      if(typing)box.append(el('div','m typing',`${sAv}<div><div class="w">급처합니다</div><div class="b"><i></i><i></i><i></i></div></div>`));
      scr.append(box);setTimeout(()=>scr.scrollTop=scr.scrollHeight,0);
      if(mode==='flag'){box.querySelectorAll('.pick').forEach(m=>m.onclick=()=>{const k=m.dataset.k;picked.has(k)?picked.delete(k):picked.add(k);sfx('S3');renderPhone(true)});btn(`위험 신호 다 찾았어 (${picked.size}개)`,null,()=>resolveStep&&resolveStep('ok'))}
      if(mode==='peek'){btn('계좌 번호 확인했어 · 조회 화면으로',null,()=>{sfx('S3');mode='look';renderPhone()})}}
    else if(mode==='look'){scr.append(el('div',null,`<div style="padding:12px"><b>사기 의심 계좌·전화번호 조회</b><div style="font-size:.78em;color:#888">경찰청 누리집 (게임 속 화면)</div><p style="font-size:.85em">채팅 속 계좌 번호를 숫자만 입력하세요.<br><button id="peekb" style="margin-top:6px;border:2px solid #2c8c80;background:#e6f3f1;color:#1f6f66;font-weight:800;border-radius:10px;padding:5px 10px;cursor:pointer">‹ 채팅으로 돌아가 계좌 번호 다시 보기</button></p><div class="disp" style="border-bottom:2px solid #333">${G2.num||'&nbsp;'}</div><p style="color:#e53935;font-size:.85em;min-height:1.2em">${G2.err||''}</p></div>`));
      const kp=el('div','kp');for(const k of['1','2','3','4','5','6','7','8','9','⌫','0','조회']){const b=el('button',k==='조회'?'ok':k==='⌫'?'x':null,k);b.dataset.k=k;b.onclick=()=>{sfx('S8');if(k==='⌫')G2.num=(G2.num||'').slice(0,-1);else if(k==='조회'){if(G2.num==='3021188104577'){resolveStep&&resolveStep('ok');return}G2.err='계좌 번호가 달라요. 채팅의 "302-1188-104577"을 숫자만 입력해요.'}else if((G2.num||'').length<13)G2.num=(G2.num||'')+k;renderPhone()};kp.append(b)}scr.append(kp);const pb=scr.querySelector('#peekb');if(pb)pb.onclick=()=>{sfx('S3');mode='peek';renderPhone()}}
    else if(mode==='result')scr.append(el('div',null,`<div style="padding:16px"><b>조회 결과</b><div style="background:#fdecea;border:2px solid #e53935;border-radius:12px;padding:12px;margin-top:10px;line-height:1.6"><b style="color:#e53935">⚠ 사기 의심 신고 3건</b><br>모아은행 302-1188-104577<br>최근 3개월 동안 이 계좌로 사기 피해 신고가 접수되었습니다.</div></div>`))};
  const step=()=>new Promise(r=>resolveStep=r);
  phoneCustom('이웃장터 · 언니 폰',render);await step();
  for(const m of seq){if(m[0]!=='me'){typing=true;renderPhone();await wait(2200);typing=false}shown.push(m);sfx('S1');if(m[2])tense();renderPhone();await wait(m[0]==='me'?600:300)}
  await talk([['s3','4만 원 가까이 하는 게 1만 5천 원이야! 얼른 입금해야겠다.'],['y4','언니, 잠깐만. 뭔가 이상한데?'],['n','위험 신호를 세 개 이상 찾아 눌러 보세요. (교과서 101쪽 「중고 거래 유의점」)']]);
  setM('flag');
  for(;;){await step();const wrong=[...picked].filter(k=>!flags[k]),right=[...picked].filter(k=>flags[k]);
    if(wrong.length){sfx('S9');await say1('note','평범한 인사나 안내까지 고른 것 같아요. "너무 싼 가격", "외부 링크", "수수료 요구", "서두르게 하는 말"을 찾아보세요.');$('#dlg').hidden=true;picked.clear();renderPhone();continue}
    if(right.length<3){sfx('S9');await say1('note',`아직 ${3-right.length}개 더 찾아야 해요.`);$('#dlg').hidden=true;continue}break}
  sfx('S10');setM('chat');
  await talk([['y0','값도 너무 싸고, 이상한 링크를 보내고, 수수료부터 내라고 하고, 10분 안에 정하래. 수상하지 않아?'],['n','시세보다 싸면 미끼 상품, 대화 중 외부 링크는 피싱, 판매 수수료를 요구하면 사기를 의심해요. 의심되면 경찰청 누리집에서 사기 의심 계좌·전화번호를 조회해 볼 수 있어요.'],['s4','…듣고 보니 그러네. 계좌 번호 한번 조회해 볼까?']]);
  addClue('account');G2.num='';G2.err='';setM('look');await step();sfx('S14');setM('result');await wait(600);
  await quiz('s4','신고가 세 건이나 있어! 어떡하지?',[{t:'그래도 싸니까 일단 입금해 본다.',why:'사기 신고가 있는 계좌로 돈을 보내면 돌려받기 어려워요. 바로 거래를 멈춰요.'},{t:'거래를 멈추고, 앱에 판매자를 신고한다.',ok:1}]);
  phLock=false;$('#phone').hidden=true;bgmNow();
  await talk([['x','(언니가 이웃장터에 판매자를 신고했다.)'],['s0','다른 사람이랑 직접 만나서 사는 건 괜찮겠지? 언제, 어디서 만나는 게 좋을까?']]);
  await quiz('y0','(어떻게 만나야 안전할까?)',[{t:'밤 9시, 사람 없는 공원에서 혼자 만난다.',why:'직접 거래할 때는 사람이 많은 공공장소에서, 보호자와 함께 만나는 것이 안전해요.'},{t:'토요일 낮, 주민센터 앞에서 엄마랑 같이 만난다.',ok:1}]);
  await talk([['n','오프라인에서 직접 거래할 때는 보호자와 동행하고, 공공 기관이나 사람이 많은 큰 건물 앞에서 만나요. (교과서 101쪽)']])}
SC.esc2=async()=>{if(!F('trade'))return talk([['s0','떡볶이 먹고 가자!']]);
  await talk([['x','그날 밤, 언니는 장바구니 속 패딩을 한참 보다가…\n결국 "결제" 버튼을 눌렀다.'],['x','일주일 뒤, 토요일.']]);
  S.ch=5;for(const k of ROOMS)S.shown[k]=chat(k).length;await travel('home',360,350);await ch5Call()};
async function ch5Call(){
  await wait(500);sfx('S2');await talk([['y4','(지잉—) …어? 휴대전화가 울리네.']]);
  pushMsg('sis','언니','윤슬아!!!!! 거실로 와 봐 ㅠㅠㅠ',{tm:'11:20'});pushMsg('sis','언니','그저께 온 패딩, 오늘 뜯어 봤는데 이상해',{tm:'11:20'});pushMsg('sis','언니','사진이랑 완전 달라… 빨리 와 줘',{tm:'11:21'});
  $('#bPhone').classList.add('guide');hud();await talk([['n','위쪽 [휴대전화] 버튼 → [모아톡] → 언니 대화방을 눌러 메시지를 확인하세요.']])}

/* ======================================================
   5장 · 구매 후 평가 (일주일 뒤, 집)
   ====================================================== */
SC.sister5=async()=>{if(!F('read5'))return talk([['y0','(아까 휴대전화가 울렸는데… 메시지부터 확인하자.)']]);if(F('refund'))return talk([['s3','환불 들어왔다! 다음엔 진짜 꼼꼼히 볼게.']]);
  if(!F('step2')){
  await talk([['s4','나 그날 밤에 결국 패딩 샀거든. 자정까지 특가라길래… 근데 이거 봐.'],['x','(거실 바닥에 택배 상자가 열려 있다.)','parcel.webp']]);
  const OPT=[['색이 상품 사진(아이보리)과 다르다',1],['오른쪽 어깨 솔기가 터졌다',1],['사이즈가 작다',0],['지퍼가 고장 났다',0]];
  for(;;){const p=mp(`<h2>① 문제 인식하기</h2><div class="row2"><div><img src="${A('pad_ad.webp')}" style="width:100%;border-radius:12px"><small>쇼핑몰 상품 사진</small></div><div><img src="${A('pad_real.webp')}" style="width:100%;border-radius:12px"><small>실제로 온 패딩</small></div></div>`+pickUI('두 그림을 비교해 <b>문제 두 가지</b>를 고르세요.',OPT,2,'이게 문제야'),{wide:true});pickBind(2);const s=await p;
    if(s.every(i=>OPT[i][1]))break;sfx('S9');await say1('note','그림에서 확인할 수 있는 것만 골라요. 사이즈와 지퍼는 그림으로 알 수 없어요.')}
  sfx('S10');await talk([['y0','색이 사진이랑 완전 다르네. 어깨도 터져서 털이 빠져나와.'],['n','소비자 문제란 구매한 상품을 사용하면서 불만족하거나 피해를 입는 것이에요. 지금은 "부적절한 정보 전달(사진과 다름)"과 "상품 불량" 문제가 함께 있어요. (교과서 106쪽)']]);
  await quiz('y0','언니, 어떻게 하고 싶어?',[{t:'(언니) 별점 0점 주고 욕 써서 복수할 거야.',why:'화나는 마음은 당연하지만, 복수는 문제를 해결하지 못해요. 먼저 내가 원하는 결과(목표)를 정해요.'},{t:'(언니) 귀찮으니까 그냥 입을래.',why:'문제를 그냥 넘기면 같은 피해가 계속 생겨요. 해결하려는 노력은 소비자의 권리이자 책임이에요.'},{t:'(언니) 환불받고 싶어.',ok:1}]);
  await talk([['n','② 기대하는 목표 설정하기: "패딩 환불". 이제 왜 이런 일이 생겼는지 맥락을 살펴봐요.'],['s4','쇼핑몰 페이지 열어 볼게.']]);setF('step2')}
  if(!F('rcdone')){await talk([['y0','잠깐, 영수증부터 찾아보자. 언제 사고 언제 받았는지 알아야 환불해 달라고 하지.'],['s4','영수증? 상자 뜯을 때 같이 찢어진 것 같은데…'],['n','단서 찾기: 택배 상자를 조사해 영수증 조각과 송장 스티커를 찾으세요.']]);await receiptPuzzle();setF('rcdone')}
  if(!F('step3')){await shopFooter();
  await talk([['s4','작년이랑 똑같은 실수를 했네. 이번에도 사업자 정보를 안 봤어.'],['n','③ 문제의 맥락 이해하기: 믿을 수 있는 쇼핑몰은 사업자 정보와 통신판매업 신고 번호를 공개해요. 휴대 전화 번호만 있는 곳은 피해요. (교과서 102쪽)']]);setF('step3')}
  if(!F('step4')){
  await talk([['s4','진짜 화난다. "사기꾼아, 당장 환불해!" 이렇게 보낼래.'],['y4','잠깐만. 그렇게 보내면 싸움만 나. 같이 다시 써 보자.']]);
  await composeMsg(false);
  tense();await talk([['r','세일 상품은 교환·환불이 안 된다고 공지해 두었습니다. 환불은 어렵습니다.'],['s4','거봐… 안 된대.'],['y0','진짜 안 되는 건지 전문가한테 물어보자. 소비자상담센터가 1372지? 내가 걸어 볼게.'],['n','휴대전화에서 [전화] 앱을 열고 소비자상담센터(1372)에 전화해 보세요.']]);setF('step4')}
  if(!F('called')){
  phLock=true;openPhone('home');await new Promise(r=>phWait=r);
  bgmNow();await talk([['v','소비자상담센터입니다. 무엇을 도와드릴까요?'],['y0','언니가 인터넷에서 패딩을 샀는데, 사진이랑 색이 다르고 어깨가 터져 있었어요. 그런데 세일 상품이라 환불이 안 된대요.'],['v','인터넷으로 산 물건은 받은 날부터 7일 안에 청약 철회를 할 수 있어요. 계약을 취소하고 환불받는 거예요.'],['v','그리고 받은 물건이 광고나 계약 내용과 다르면, 받은 날부터 3개월, 그 사실을 안 날부터 30일 안에 청약 철회를 할 수 있어요. 판매자가 "환불 불가"라고 공지했어도 마찬가지예요.'],['v','판매자에게 이 내용을 근거로 다시 요청해 보세요. 그래도 거부하면 한국소비자원에 피해 구제를 신청할 수 있어요.'],['y3','아, 그렇군요. 알려 주셔서 감사합니다!']]);
  const steps=['판매자·제조업자에게 수리·교환·환불 요구','1372 소비자상담센터·소비자 단체에 상담','한국소비자원 분쟁조정위원회의 조정','법원에 소송'],shuf=[2,0,3,1];let order=[];
  {const p=mp('');const dr=msg=>{mb().innerHTML=`<h2>소비자 문제 해결 과정 (교과서 107쪽)</h2><p>해결이 안 될 때 다음 단계로 넘어가요. <b>순서대로</b> 누르세요.</p><div>${shuf.map(i=>`<button class="chip ${order.includes(i)?'ok':''}" data-i="${i}" data-ok="${i===order.length?1:0}">${order.includes(i)?(order.indexOf(i)+1)+'. ':''}${steps[i]}</button>`).join('')}</div>${msg?`<div class="note2 warn">${msg}</div>`:''}`;
    mb().querySelectorAll('.chip').forEach(c=>c.onclick=()=>{const i=+c.dataset.i;if(order.includes(i))return;if(i!==order.length){sfx('S9');order=[];return dr('처음부터 다시! 가장 먼저 할 일은 판매한 쪽에 직접 요구하는 거예요.')}order.push(i);sfx('S10');dr();if(order.length===4)setTimeout(()=>mdone(),700)})};dr();await p}
  setF('called')}
  if(!F('refmsg')){await talk([['s0','상담원이 알려 주신 내용을 넣어서 다시 보내 볼게.']]);await composeMsg(true);
  sfx('S2');await talk([['r','확인했습니다. 반품 접수해 드리겠습니다. 상품 회수 후 49,000원 환불 처리됩니다.'],['s3','됐다! 환불해 준대!'],['n','④ 대안적 행동과 방법 탐색하기 → ⑤ 행동의 파급 효과 생각하기: 근거를 들어 요구하면 해결될 수 있고, 다른 소비자의 피해도 막을 수 있어요.']]);
  await gainRight('comp','청약 철회를 근거로 요구해 환불받았어요. 소비자는 피해에 대해 신속하고 공정한 절차로 보상받을 권리가 있어요.');setF('refmsg')}
  const CK=[['사업자 정보·통신판매업 신고 번호 확인하기',1],['교환·환불 규정과 진짜 후기 확인하기',1],['"자정 특가"에 바로 사지 말고 하루 미루기',1],['무조건 가장 싼 곳에서 사기',0]];
  for(;;){const p=mp(`<h2>⑥ 평가하기 — 다음에 인터넷으로 살 때</h2>`+pickUI('언니와 함께 체크리스트를 만들어요. 알맞은 것 <b>세 가지</b>를 고르세요.',CK,3,'체크리스트 완성'),{wide:true});pickBind(3);const s=await p;if(s.every(i=>CK[i][1]))break;sfx('S9');await say1('note','가장 싼 곳이 가장 위험할 수도 있어요. 언니의 작년 운동화처럼요.','무조건 가장 싼 곳에서 사기')}
  await talk([['s4','후기도 남길래. 다른 사람은 나처럼 안 당하게.']]);
  await quiz('y0','어떤 후기가 좋을까?',[{t:'★☆☆☆☆ 사기꾼 쇼핑몰. 다들 여기서 사지 마세요. 망해라.',why:'감정만 담은 별점 테러는 다른 소비자에게 정확한 정보를 주지 못하고, 판매자에게 억울한 피해를 줄 수도 있어요. (교과서 104쪽)'},{t:'★★★★★ 결국 환불받았어요!',why:'환불받았다고 상품이 좋은 것은 아니에요. 다른 소비자가 판단할 수 있게 사실을 적어요.'},{t:'★☆☆☆☆ 상품 사진과 색이 다르고 어깨 솔기가 터져 왔어요. 처음엔 환불이 안 된다고 했지만, 청약 철회를 근거로 요청해 환불받았어요. 사업자 정보도 꼭 확인하세요.',ok:1}]);
  await gainRight('voice','사실에 근거한 후기로 다른 소비자를 돕고 판매자가 고치도록 의견을 냈어요. 소비자는 사업 활동에 의견을 표현하고 반영시킬 권리가 있어요.');
  await talk([['s0','근데 너 운동화는 어때?'],['y3','일주일 신어 봤는데 발이 하나도 안 아파. 줄넘기도 잘 되고. 영수증이랑 보증서는 상자에 넣어 놨어.'],['n','구매 후 평가: 만족하면 다음에 정보 탐색·대안 평가 없이 재구매할 수 있고, 불만족하면 교환·수리·환불을 요구하거나 다음에 새 정보를 탐색해요. (교과서 103쪽)'],['s3','맞다, 오늘 할머니 생신이지! 주방으로 가자.']]);
  setF('refund')};
async function receiptPuzzle(){
  /* A. 상자에서 조각 찾기 */
  const SPOT=[['rc1',48,44,'비닐 포장 사이'],['rc2',76,76,'바닥의 테이프 조각'],['rc3',22,40,'상자 뚜껑 안쪽'],['label',51.6,72,'상자 옆 흰 스티커'],[null,84,22,'소파 밑'],[null,12,70,'바닥']];
  {const p=mp('',{wide:true});const draw=m=>{const got=SPOT.filter(x=>x[0]&&(S.clues||[]).includes(x[0])).length;
    mb().innerHTML=`<h2>📦 택배 상자 조사하기 <small>(${got}/4)</small></h2><p>상자와 주변을 눌러 <b>영수증 조각 3개</b>와 <b>송장 스티커</b>를 찾으세요.</p><div class="pbox"><img src="${A('parcel.webp')}" alt="열린 택배 상자">${SPOT.map((x,i)=>`<button class="hs ${x[0]&&(S.clues||[]).includes(x[0])?'got':''}" data-i="${i}" ${x[0]?'data-ok="1"':''} style="left:${x[1]}%;top:${x[2]}%" aria-label="${x[3]} 조사"></button>`).join('')}</div>
      <p class="gmsg">${m||''}</p>${hintHTML(HINTS.rcfind)}<button class="btn" id="cok" ${got<4?'disabled':''}>${got<4?'아직 더 있어요':'다 찾았어'}</button>`;hintBind(mb(),HINTS.rcfind);
      mb().querySelectorAll('.hs').forEach(b=>b.onclick=()=>{const x=SPOT[+b.dataset.i];sfx('S3');if(!x[0])return draw(`${x[3]}에는 아무것도 없다.`);if((S.clues||[]).includes(x[0]))return draw(`${x[3]}은(는) 이미 살펴봤다.`);addClue(x[0]);draw(`${x[3]}에서 「${CLUE[x[0]][0]}」을(를) 찾았다!`)});
      mb().querySelector('#cok').onclick=()=>{if(got>=4)mdone()}};draw();await p}
  /* B. 조각 맞추기 */
  const PC={t:['패션하우스 모아','주문 영수증','───────────'],m:['숏패딩 (아이보리) 1','49,000원','───────────'],b:['결제: 계좌 이체','판매자 ☎ 010-****-1234','사업자 번호: (없음)']};
  {const p=mp('',{wide:true});const slot=[null,null,null],order=['m','b','t'];let sel=null,msg='';
    const pieceH=k=>`<div class="rpc rp-${k}">${PC[k].map(t=>`<span>${t}</span>`).join('')}</div>`;
    const draw=()=>{mb().innerHTML=`<h2>🧩 영수증 조각 맞추기</h2><p>조각을 누른 다음, 들어갈 칸(위·가운데·아래)을 누르세요. 글씨가 많이 바래서 잘 안 보여요.</p>
      <div class="rjoin"><div class="rpool">${order.filter(k=>!slot.includes(k)).map(k=>`<button class="rpb ${sel===k?'on':''}" data-k="${k}">${pieceH(k)}</button>`).join('')||'<p>모두 놓았어요!</p>'}</div>
      <div class="rslots">${['위','가운데','아래'].map((n,i)=>`<button class="rsl" data-i="${i}">${slot[i]?pieceH(slot[i]):`<em>${n}</em>`}</button>`).join('')}</div></div>
      <p class="gmsg" style="color:#c0392b">${msg}</p>${hintHTML(HINTS.rcjoin)}<div class="row"><button class="btn sub" id="rr">다시 놓기</button><button class="btn" id="cok">맞췄어</button></div>`;hintBind(mb(),HINTS.rcjoin);
      mb().querySelectorAll('.rpb').forEach(b=>b.onclick=()=>{sel=b.dataset.k;sfx('S3');draw()});
      mb().querySelectorAll('.rsl').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(sel&&!slot[i]){slot[i]=sel;sel=null;sfx('S8');msg='';draw()}else if(slot[i]){slot[i]=null;draw()}});
      mb().querySelector('#rr').onclick=()=>{slot.fill(null);sel=null;draw()};
      mb().querySelector('#cok').onclick=()=>{if(slot.includes(null)){msg='세 칸을 모두 채워 주세요.';sfx('S9');return draw()}if(slot.join()!=='t,m,b'){msg='이어지지 않는 곳이 있어요. 찢어진 자리와 적힌 내용을 다시 살펴보세요.';sfx('S9');slot.fill(null);return draw()}sfx('S10');mdone()}};
    window.__rcj=()=>{slot.splice(0,3,'t','m','b');draw()};draw();await p}
  /* C. 손전등으로 흐린 글씨 읽기 */
  {const p=mp('',{wide:true});const L=[['패션하우스 모아 · 주문 영수증',0],['주문일: 2026.12.19 23:58',1],['숏패딩 (아이보리) 1개 ····· 49,000원',0],['결제: 계좌 이체 (현금)',1],['판매자 ☎ 010-****-1234',1],['사업자 등록 번호: (없음)',0],['※ 세일 상품 교환·환불 불가',0]];const seen=new Set();let on=false;
    mb().innerHTML=`<h2>🔦 흐린 글씨 읽기</h2><p>맞춘 영수증의 글씨가 거의 지워졌어요. <b>휴대전화 손전등</b>을 켜고 영수증을 문질러 노란 표시 <b>세 줄</b>을 모두 비추세요.</p>
      <div class="rlit"><div class="rpaper" id="rpaper">${L.map(([t,k],i)=>`<div class="rl ${k?'key':''}" data-i="${i}">${k?'<i>★</i>':''}${t}</div>`).join('')}<div class="beam" id="beam"></div></div>
      <div class="rside"><button class="btn" id="torch">📱 손전등 켜기</button><div class="rfound" id="rfound"></div></div></div>${hintHTML(HINTS.rclight)}<button class="btn" id="cok" disabled>세 줄을 모두 비춰 주세요</button>`;hintBind(mb(),HINTS.rclight);
    const pa=mb().querySelector('#rpaper'),beam=mb().querySelector('#beam'),keys=[...pa.querySelectorAll('.rl.key')];
    const up=()=>{mb().querySelector('#rfound').innerHTML=['주문일','결제 방법','판매자 연락처'].map((n,j)=>`<span class="${seen.has(j)?'ok':''}">${seen.has(j)?'✓':'○'} ${n}</span>`).join('');const c=mb().querySelector('#cok');c.disabled=seen.size<3;c.textContent=seen.size<3?`세 줄을 모두 비춰 주세요 (${seen.size}/3)`:'다 읽었어'};
    const shine=(x,y)=>{if(!on)return;const r=pa.getBoundingClientRect();beam.style.left=(x-r.left)+'px';beam.style.top=(y-r.top)+'px';
      pa.querySelectorAll('.rl').forEach(l=>{const q=l.getBoundingClientRect();const hit=y>=q.top-30&&y<=q.bottom+30;l.classList.toggle('lit',hit);if(hit&&l.classList.contains('key')){const j=keys.indexOf(l);if(!seen.has(j)){seen.add(j);l.classList.add('done');sfx('S3');up()}}})};
    mb().querySelector('#torch').onclick=e=>{on=!on;pa.classList.toggle('dark',on);e.target.textContent=on?'📱 손전등 끄기':'📱 손전등 켜기';sfx('S3');if(on){const r=pa.getBoundingClientRect();shine(r.left+r.width/2,r.top+20)}};
    pa.onpointermove=e=>shine(e.clientX,e.clientY);pa.onpointerdown=e=>{pa.setPointerCapture(e.pointerId);shine(e.clientX,e.clientY)};
    window.__rcl=()=>{on=true;pa.classList.add('dark');keys.forEach(l=>{const q=l.getBoundingClientRect();shine(q.left+20,q.top+q.height/2)})};
    up();mb().querySelector('#cok').onclick=()=>{if(seen.size>=3)mdone()};await p}
  addClue('receipt');
  await talk([['y0','12월 19일 밤에 주문했고, 계좌 이체로 냈고… 판매자 연락처는 휴대폰 번호밖에 없네.'],['n','현금(계좌 이체) 결제를 유도하고 휴대 전화 번호만 적힌 쇼핑몰은 문제가 생기면 연락이 끊기기 쉬워요. 결제는 신용 카드나 안전 결제를 이용해요. (교과서 102쪽)'],['y0','송장도 있으니까 언제 받았는지 알 수 있겠다. 인터넷으로 산 건 받은 날부터 7일 안에 청약 철회를 할 수 있다던데, 그럼 언제까지지?']]);
  for(;;){const ok=await lockUI({title:'청약 철회 마감일 자물쇠',desc:'단서 수첩의 <b>송장 스티커</b>를 보고 계산하세요.<br>인터넷으로 산 물건은 <b>받은 날부터 7일 이내</b>에 청약 철회(계약 취소)를 할 수 있어요.<br><small>마감일을 월·일 4자리로 누르세요. (예: 3월 5일 → 0305)</small>',ans:'1231',hint:HINTS.rcdate,wrong:'날짜가 맞지 않아요. 받은 날(배송 완료일)에 7일을 더해 보세요.',quit:'단서 수첩 다시 보기',
      extra:labelArt()});if(ok)break;await talk([['y0','송장 스티커의 배송 완료 날짜를 다시 보자.']])}
  await talk([['y3','12월 31일! 오늘이 26일이니까 아직 5일 남았어.'],['s3','다행이다, 아직 안 늦었네!']])}
async function shopFooter(){const Lf=[['상호: 패션하우스 모아',0],['대표자: -',1],['연락처: 010-****-1234 (휴대 전화만)',1],['사업자 등록 번호: (표시 없음)',1],['통신판매업 신고 번호: (표시 없음)',1],['※ 세일 상품은 교환·환불 불가',2]];const hit=new Set();let msg='',res=null;phLock=true;
  let away=false;phoneCustom('패션하우스 모아 · 언니 폰',(scr,btn)=>{if(away){ph.title='언니 폰';ph.back=null;sisHome(scr,'shop','모아쇼핑',()=>{sfx('S3');away=false;renderPhone()});return}ph.title=null;ph.back=()=>{sfx('S3');away=true;renderPhone()};scr.append(el('div',null,`<div style="padding:10px 12px"><img src="${A('pad_ad.webp')}" style="width:100%;border-radius:10px"><b>숏패딩 (아이보리)</b><div style="color:#ff5a5f;font-weight:900">62% 49,000원 <s style="color:#999;font-weight:400">129,000</s></div><p style="font-size:.8em;color:#888">⏰ 자정까지 특가 · 리뷰 0</p></div>`));
    const ft=el('div','shopft',`<b>③ 문제의 맥락 이해하기</b><br>쇼핑몰 맨 아래 정보에서 <b>문제가 되는 줄을 세 개 이상</b> 눌러 보세요.${Lf.map((l,i)=>`<p data-i="${i}" class="${hit.has(i)?'hit':''}" ${l[1]===1?'data-ok="1"':''}>${l[0]}</p>`).join('')}${msg?`<div style="color:#e53935;font-weight:700;margin-top:6px">${msg}</div>`:''}`);scr.append(ft);setTimeout(()=>scr.scrollTop=scr.scrollHeight,0);
    ft.querySelectorAll('p').forEach(p=>p.onclick=()=>{const i=+p.dataset.i;sfx('S3');msg=Lf[i][1]===0?'상호는 있으니 괜찮아요.':Lf[i][1]===2?'이 공지는 판매자가 써 놓은 말일 뿐이에요. 법으로 정한 소비자의 권리를 없앨 수는 없어요. (뒤에서 확인!)':'';if(Lf[i][1]===1)hit.has(i)?hit.delete(i):hit.add(i);renderPhone(true)});
    btn(`찾았어 (${[...hit].length}개)`,null,()=>{if(hit.size<3){sfx('S9');msg='아직 더 있어요. 누가, 어디서 파는지 알 수 있는 정보가 있나요?';renderPhone(true);return}sfx('S10');res&&res()})});
  await new Promise(r=>res=r);phLock=false;$('#phone').hidden=true}
async function composeMsg(second){const SL=second?[['근거',[['인터넷에서 그렇다던데요.',0],['받은 상품이 광고와 달라, 받은 날부터 3개월·안 날부터 30일 안에 할 수 있는 청약 철회를 요청합니다.',1],['소비자원에 다 말할 거예요.',0]]]]
   :[['사실',[['패딩이 이상해요.',0],['12월 24일 받은 패딩이 상품 사진과 색이 다르고, 오른쪽 어깨 솔기가 터져 있습니다.',1],['완전 쓰레기를 보내셨네요.',0]]],['내 마음 (나 전달법)',[['사기꾼 같으니라고.',0],['기다렸던 옷을 입을 수 없어서 많이 속상했습니다.',1]]],['요구',[['알아서 해 주세요.',0],['환불 안 해 주면 가만 안 둬요.',0],['환불을 요청합니다. 사진을 함께 보냅니다.',1]]]];
  const pk=SL.map(()=>-1),p=mp('',{wide:true});
  const dr=msg=>{mb().innerHTML=`<h2>${second?'근거를 넣어 다시 요청하기':'판매자에게 보낼 메시지'}</h2><p>${second?'상담원에게 들은 내용을 근거로 한 문장을 더해요.':'칸마다 한 문장씩 골라요. 사실 → 내 마음 → 요구 순서예요.'}</p>
    ${SL.map((s,i)=>`<label class="l">${s[0]}</label><div>${s[1].map((o,j)=>`<button class="chip ${pk[i]===j?'on':''}" data-s="${i}" data-j="${j}" ${o[1]?'data-ok="1"':''}>${o[0]}</button>`).join('')}</div>`).join('')}
    <div class="note2">미리보기: ${pk.every(x=>x>=0)?esc(SL.map((s,i)=>s[1][pk[i]][0]).join(' ')):'(모든 칸을 골라요)'}</div>${msg?`<div class="note2 warn">${msg}</div>`:''}<button class="btn" id="cok">보내기</button>`;
    mb().querySelectorAll('.chip').forEach(c=>c.onclick=()=>{pk[+c.dataset.s]=+c.dataset.j;sfx('S3');dr()});
    mb().querySelector('#cok').onclick=()=>{if(pk.some(x=>x<0))return toast('모든 칸을 골라 주세요.');const bad=SL.findIndex((s,i)=>!s[1][pk[i]][1]);if(bad>=0){sfx('S9');return dr(second?'상담원에게 들은 법적 근거를 정확히 적어요.':bad===0?'무엇이 어떻게 문제인지 구체적인 사실을 적어야 판매자가 확인할 수 있어요.':bad===1?'상대를 비난하는 말 대신 내 마음을 전해요(나 전달법).':'원하는 것을 분명하고 정중하게 요구해요. 위협하는 말은 대화를 막아요.')}mdone()}};
  dr();await p;sfx('S1');toast('메시지를 보냈어요')}
async function dial(n){if(n!=='1372'){sfx('S9');toast('소비자상담센터 번호는 국번 없이 1372예요.');return}sfx('S4');ph.app='calling';ph.ivr='연결 중…';ph.kp=0;renderPhone();await wait(1300);if(ph.app!=='calling')return;ph.ivr='안녕하세요, 소비자상담센터입니다. 상담원과 통화를 원하시면 1번을 눌러 주세요.';ph.kp=1;renderPhone()}
async function ivrKey(k){sfx('S8');if(k!=='1'){ph.ivr='잘못 누르셨습니다. 상담원 연결은 1번입니다.';renderPhone();return}ph.ivr='상담원에게 연결합니다. 잠시만 기다려 주세요…';ph.kp=0;renderPhone();await wait(1300);if(ph.app!=='calling')return;phLock=false;closePhone()}
SC.grandma5=async()=>{if(!F('refund'))return talk([['g0','언니가 거실에서 찾던데?']]);
  if(!F('box')){if(!(S.clues||[]).includes('boxnote'))await talk([['s3','선물 포장은 내가 했지! 근데 그냥 주면 재미없잖아. 자물쇠 채워 놨어.'],['y4','뭐? 번호는?'],['s0','쪽지에 퀴즈 적어 놨어. 그동안 모은 권리 카드를 보면 풀 수 있을걸?']]);addClue('boxnote');
    const ok=await lockUI({title:'할머니 선물 상자 번호 자물쇠',art:lockArt('box'),desc:`언니의 쪽지: <b>"네가 지킨 권리의 카드 번호를 차례로!"</b><ol class="bq"><li>할인 매대 운동화를 피하며 지킨 권리</li><li>언니 패딩을 환불받으며 쓴 권리</li><li>중고 거래 사기를 신고하며 쓴 권리</li><li>쇼핑백 대신 가방을 쓰며 지킨 권리</li></ol><small>권리 카드의 번호는 카드 왼쪽 위에 있어요.</small>`,extra:`<details class="rcd"><summary>📒 내 권리 카드 펼쳐 보기</summary>${rightsView()}</details>`,ans:'1578',hint:HINTS.box,wrong:'안 열린다. 네 가지 일을 권리 카드와 하나씩 다시 짝지어 봐.'});
    if(!ok)return talk([['y0','권리 카드를 다시 보고 오자.']]);
    await talk([['y3','1, 5, 7, 8! 열렸다!'],['s3','오~ 권리 카드 다 외웠네?']]);setF('box')}

  bgm('M8');await talk([['x','할머니 생신 저녁.','birthday.webp'],['y3','할머니, 생신 축하드려요!'],['g0','아이고, 이게 다 뭐냐?'],['y0','핸드크림이에요. 겨울마다 손이 트신다고 하셨잖아요.'],['g1','비싼 거 아니냐? 돈 아껴 쓰라니까.']]);
  await quiz('y0','(할머니가 걱정하시네. 뭐라고 말씀드리지?)',[{t:'걱정 마세요, 제일 비싼 거예요!',r:['g1','…그러니까 걱정이지.'],why:'할머니는 아껴 쓰기를 중요하게 여기세요. 어떻게 골랐는지 설명하면 서로의 소비 가치를 이해할 수 있어요.'},{t:'양이랑 가격을 다 따져서 제일 알뜰한 걸로 골랐어요. 오래 쓰시라고 큰 걸로요.',ok:1}]);
  await talk([['g2','그걸 다 따져 보고 샀어? 우리 윤슬이 다 컸네.'],['s3','포장은 제가 했어요!'],['g2','그래그래, 둘 다 고맙다.']]);
  S.stage='ending';S.end=0;save();setTimeout(ending,50)};

/* ---------- 상호작용 대상 ---------- */
const E=[
 {id:'mother',map:'home',kind:'npc',img:'npc_mother',label:'엄마',act:SC.mother,show:()=>S.ch===1,mark:()=>!F('mom')},
 {id:'grandma',map:'home',kind:'npc',img:'npc_grandma',label:'할머니',act:SC.grandma,show:()=>S.ch===1,mark:()=>F('mom')&&!F('grandma')},
 {id:'sister',map:'home',kind:'npc',img:'npc_sister',label:'언니',act:SC.sister,show:()=>S.ch===1,mark:()=>F('grandma')&&!F('sis')},
 {id:'shoes',map:'home',kind:'obj',label:'신발장 (발 길이 재기)',act:SC.shoes,show:()=>S.ch===1,mark:()=>F('mom')&&!F('foot')},
 {id:'desk',map:'home',kind:'obj',label:'윤슬 책상',act:SC.desk,show:()=>S.ch===1,mark:()=>F('foot')&&!F('cart')||F('sis')&&!F('budget')&&(!hasClue('note')||hasClue('idcard')&&hasClue('photo'))},
 {id:'bag',map:'home',kind:'obj',nc:1,label:'책가방',act:SC.bag,show:()=>roomQ(),mark:()=>!hasClue('idcard')},
 {id:'photos',map:'home',kind:'obj',label:'벽에 걸린 사진',act:SC.photos,show:()=>roomQ(),mark:()=>!hasClue('photo')},
 {id:'frame',map:'home',kind:'obj',label:'침대 옆 액자',act:SC.frame,show:()=>roomQ(),mark:()=>!hasClue('frame')},
 {id:'grandma5',map:'home',kind:'npc',img:'npc_grandma',label:'할머니',act:SC.grandma5,show:()=>S.ch===5,mark:()=>F('refund')},
 {id:'sister5',map:'home',kind:'npc',img:'npc_sister',label:'언니',act:SC.sister5,show:()=>S.ch===5,mark:()=>F('read5')&&!F('refund')},
 {id:'shoeA',map:'mall1',kind:'obj',label:'신발 매장 A 진열대',act:SC.shoeA,show:()=>S.ch===3,mark:()=>!F('labA')},
 {id:'shoeB',map:'mall1',kind:'obj',label:'할인 매대',act:SC.shoeB,show:()=>S.ch===3,mark:()=>!F('labB')},
 {id:'shoeC',map:'mall1',kind:'obj',label:'신발 매장 C 진열대',act:SC.shoeC,show:()=>S.ch===3,mark:()=>!F('labC')},
 {id:'clerk',map:'mall1',kind:'npc',img:'npc_clerk',label:'판매원',act:SC.clerk,show:()=>S.ch===3,mark:()=>F('labA')&&F('labB')&&F('labC')&&!F('shoe')},
 {id:'cream',map:'mall1',kind:'obj',label:'핸드크림 선반',act:SC.cream,show:()=>S.ch===3,mark:()=>F('shoe')&&!F('cream')},
 {id:'sisterH',map:'mall1',kind:'npc',img:'npc_sister',label:'언니',act:SC.sisterH,show:()=>S.ch===3&&F('found')&&!F('hood'),mark:()=>true},
 {id:'guide',map:'mall1',kind:'obj',label:'1층 안내도',act:SC.guide,show:()=>S.ch===3,mark:()=>F('lost')&&!F('found')},
 {id:'esc',map:'mall1',kind:'obj',label:'에스컬레이터 (2층 푸드코트)',act:SC.esc1,show:()=>S.ch===3,mark:()=>F('hood')},
 {id:'kiosk',map:'mall2',kind:'obj',label:'키오스크',act:SC.kiosk,show:()=>S.ch===4,mark:()=>!F('kiosk')},
 {id:'table',map:'mall2',kind:'obj',label:'빈 테이블',act:SC.table,show:()=>S.ch===4,mark:()=>F('kiosk')&&!F('trade')},
 {id:'esc',map:'mall2',kind:'obj',label:'에스컬레이터 (집으로)',act:SC.esc2,show:()=>S.ch===4,mark:()=>F('trade')}];
const ents=()=>E.filter(e=>e.map===S.map&&(!e.show||e.show())).map(e=>Object.assign(e,MAP[S.map].spots[e.id]));
const RNG=64,ZB=520;
function near(){let b=null,bd=RNG,bm=false;for(const e of ents()){const d=Math.min(Math.hypot(P.x-e.ax,P.y-e.ay),e.kind==='obj'&&!e.nc?Math.hypot(P.x-e.x,P.y-e.y)-40:1e9);if(d>=RNG)continue;const m=!!(e.mark&&e.mark());if(!b||m&&!bm||m===bm&&d<bd){bd=d;b=e;bm=m}}return b}
function interact(){if(overlayOpen())return;const e=near();if(e)scene(e.act)}
function goTo(x,y,then){const p=findPath(MAP[S.map],P.x,P.y,x,y);if(p&&p.length){P.path=p;P.then=then||null}else if(then&&Math.hypot(P.x-x,P.y-y)<RNG)then()}
async function travel(map,x,y){sfx('S15');await fade(async()=>{setMap(map,x,y)},map);save()}
const following=()=>S.map!=='home'&&(S.ch===4||S.ch===3&&(!F('lost')||F('hood')));
function setMap(map,x,y){S.map=map;bgmNow();const m=MAP[map];P.x=x??m.start[0];P.y=y??m.start[1];P.dir=2;P.path=null;P.trail=[];P.sis.x=P.x;P.sis.y=P.y+60;hud()}

/* ---------- 입력 ---------- */
const keys=new Set(),KM={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select'))return;
  if(!$('#zoom').hidden){if(e.code==='Escape'||e.code==='Space'||e.code==='Enter'){e.preventDefault();$('#zoom').hidden=true}return}
  if(!$('#dlg').hidden){if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat&&advance)advance()}else if(pick&&/^Digit[1-9]$/.test(e.code))pick(+e.code.slice(5)-1);return}
  if(!$('#modal').hidden){const k=$('#mBox .kp');if(k&&/^[0-9]$/.test(e.key)){const d=[...k.querySelectorAll('button')].find(b=>b.textContent===e.key);d&&d.click();return}
    if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(e.repeat)return;const ae=document.activeElement;ae&&ae.blur&&ae.blur();const p=$('#mBox #cok')||$('#mBox #nx,#mBox #go,#mBox #sClose');p&&p.click()}return}
  if(e.code==='Escape'){if(phOpen())closePhone();return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)interact();return}
  if(KM[e.code]){e.preventDefault();if(!overlayOpen())keys.add(KM[e.code])}});
addEventListener('keyup',e=>{if(KM[e.code])keys.delete(KM[e.code])});
addEventListener('blur',()=>keys.clear());
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')setTouch();if(overlayOpen())return;
  const r=cv.getBoundingClientRect(),wx=camx+(e.clientX-r.left)/zoom,wy=camy+(e.clientY-r.top)/zoom;let hit=null;
  for(const en of ents())if(Math.hypot(wx-en.x,wy-(en.kind==='obj'?en.y:en.y-40))<48||Math.hypot(wx-en.ax,wy-en.ay)<26){hit=en;break}
  if(hit){const go=()=>{if(Math.hypot(P.x-hit.ax,P.y-hit.ay)<RNG)scene(hit.act)};if(Math.hypot(P.x-hit.ax,P.y-hit.ay)<RNG)go();else goTo(hit.ax,hit.ay,go)}else goTo(wx,wy)});
function setTouch(){if(touch)return;touch=true;$('#app').classList.add('touch');hud()}
for(const b of document.querySelectorAll('#pad button')){const k=b.dataset.k,on=e=>{e.preventDefault();setTouch();if(!overlayOpen()){keys.add(k);b.classList.add('on')}},off=()=>{keys.delete(k);b.classList.remove('on')};
  b.addEventListener('pointerdown',on);for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,off)}
$('#act').addEventListener('pointerdown',e=>{e.preventDefault();interact()});
$('#bPhone').onclick=()=>openPhone('home');$('#bClue').onclick=()=>noteModal();$('#bWal').onclick=walletModal;$('#bSet').onclick=()=>settings();
/* 음량: 0이면 소리 끔 */
const volNow=()=>SND.on?Math.round(SND.vol*100):0;
function sndBtn(){const v=volNow();for(const id of['#mtBtn','#bSnd']){const b=$(id);b.classList.toggle('off',!v);b.classList.toggle('lo',v>0&&v<50);b.querySelector('span').textContent=v+'%'}
  $$('.vols').forEach(w=>{const r=w.querySelector('input');if(+r.value!==v)r.value=v;r.style.setProperty('--v',v+'%');w.querySelector('output').textContent=v+'%'})}
function setVol(v){v=Math.max(0,Math.min(100,Math.round(v)));SND.on=v>0;if(v)SND.vol=v/100;store.set(SND.on?'on':'off','ur-snd');store.set(SND.vol,'ur-vol');sndApply();sndBtn()}
const volHTML=()=>`<div class="vols"><button type="button" data-d="-10" aria-label="소리 작게">－</button><input type="range" min="0" max="100" step="5" value="${volNow()}" style="--v:${volNow()}%" aria-label="음량"><button type="button" data-d="10" aria-label="소리 크게">＋</button><output>${volNow()}%</output></div>`;
function volBind(w){const r=w.querySelector('input');r.oninput=()=>setVol(+r.value);r.onchange=()=>{sfx('S3');r.blur()};w.querySelectorAll('button[data-d]').forEach(b=>b.onclick=()=>{setVol(volNow()+ +b.dataset.d);sfx('S3')})}
function volPop(btn){const o=$('#volp');if(o){o.remove();return}const w=el('div',null,'<b>음량</b>'+volHTML());w.id='volp';document.body.append(w);volBind(w);keys.clear();
  const r=btn.getBoundingClientRect(),W=w.offsetWidth;w.style.top=r.bottom+8+'px';w.style.left=Math.max(8,Math.min(innerWidth-W-8,r.right-W))+'px'}
document.addEventListener('pointerdown',e=>{const o=$('#volp');if(o&&!e.target.closest('#volp,#bSnd,#mtBtn'))o.remove()},true);
$('#mtBtn').onclick=$('#bSnd').onclick=e=>volPop(e.currentTarget);sndBtn();
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
function toggleFull(){const a=document.documentElement,no='이 기기에서는 전체화면 버튼을 쓸 수 없어요. 아이폰은 공유 버튼에서 "홈 화면에 추가"로 열면 크게 볼 수 있어요.';
  try{if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
    const rq=a.requestFullscreen||a.webkitRequestFullscreen;if(!rq||document.fullscreenEnabled===false||document.webkitFullscreenEnabled===false){toast(document.fullscreenEnabled===false&&window.top!==window?'이 화면 안에서는 전체화면이 막혀 있어요. 게임을 새 창에서 열어 주세요.':no);return}
    const pr=rq.call(a);pr&&pr.catch&&pr.catch(()=>toast(no))}catch(x){toast(no)}}
const fsSync=()=>{const on=!!fsEl();$('#fsBtn span').textContent=on?'나가기':'전체화면';$('#fsBtn').classList.toggle('on',on)};
document.addEventListener('fullscreenchange',fsSync);document.addEventListener('webkitfullscreenchange',fsSync);
$('#bFull').onclick=toggleFull;$('#fsBtn').onclick=toggleFull;
const miniT=v=>{$('#mini').classList.toggle('big',v);$('#miniOv').hidden=!v};$('#mini').onclick=()=>miniT(!$('#mini').classList.contains('big'));$('#miniOv').onclick=()=>miniT(false);
$('#phone').addEventListener('pointerdown',e=>{if(e.target===$('#phone'))closePhone()});
if(matchMedia('(pointer:coarse)').matches){touch=true;$('#app').classList.add('touch')}

/* ---------- 갱신·그리기 ---------- */
function update(dt){if(overlayOpen()){P.moving=false;P.sis.mv=false;return}const m=MAP[S.map],sp=185*dt;let vx=0,vy=0;
  if(keys.has('left'))vx--;if(keys.has('right'))vx++;if(keys.has('up'))vy--;if(keys.has('down'))vy++;
  if(vx||vy){P.path=null;P.then=null;const l=Math.hypot(vx,vy);vx=vx/l*sp;vy=vy/l*sp;let mv=false;
    if(vx&&boxFree(m,P.x+vx,P.y)){P.x+=vx;mv=true}if(vy&&boxFree(m,P.x,P.y+vy)){P.y+=vy;mv=true}
    if(!mv){const st=Math.abs(vx||vy);for(let o=2;o<=26&&!mv;o+=2)for(const sg of[1,-1]){if(vy&&!vx&&boxFree(m,P.x+o*sg,P.y+vy)&&boxFree(m,P.x+Math.min(o,st)*sg,P.y)){P.x+=Math.min(o,st)*sg;mv=true;break}if(vx&&!vy&&boxFree(m,P.x+vx,P.y+o*sg)&&boxFree(m,P.x,P.y+Math.min(o,st)*sg)){P.y+=Math.min(o,st)*sg;mv=true;break}}}
    P.dir=vy>0?0:vy<0?2:vx>0?1:3;if(vx&&!vy||(vx&&!boxFree(m,P.x,P.y+vy)))P.dir=vx>0?1:3;P.moving=mv}
  else if(P.path){const[tx,ty]=P.path[0],dx=tx-P.x,dy=ty-P.y,d=Math.hypot(dx,dy);
    if(d<=sp){P.x=tx;P.y=ty;P.path.shift();if(!P.path.length){P.path=null;P.moving=false;const t=P.then;P.then=null;t&&t()}}
    else{P.x+=dx/d*sp;P.y+=dy/d*sp;P.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?0:2);P.moving=true}}
  else P.moving=false;
  if(P.moving){const t=P.trail,l2=t[t.length-1];if(!l2||Math.hypot(l2[0]-P.x,l2[1]-P.y)>4){t.push([P.x,P.y]);if(t.length>220)t.shift()}}
  const s=P.sis;s.mv=false;if(following()){const t=P.trail,D=58;let acc=0,hx=P.x,hy=P.y,tg=null,sx=0,sy=0;
    for(let i=t.length-1;i>=0;i--){const dx=hx-t[i][0],dy=hy-t[i][1],d=Math.hypot(dx,dy);if(acc+d>=D){const f=(D-acc)/d;tg=[hx-dx*f,hy-dy*f];sx=dx;sy=dy;break}acc+=d;hx=t[i][0];hy=t[i][1]}
    if(tg){const mvd=Math.hypot(tg[0]-s.x,tg[1]-s.y);if(mvd>.5){const v=Math.min(mvd,mvd>40?sp*1.6:mvd);s.x+=(tg[0]-s.x)/mvd*v;s.y+=(tg[1]-s.y)/mvd*v;s.mv=true;
      const ax=Math.abs(sx),ay=Math.abs(sy),nd=ax>ay?(sx>0?1:3):(sy>0?0:2);if(s.dir===undefined||nd!==s.dir&&(Math.max(ax,ay)>1.35*Math.min(ax,ay)))s.dir=nd}}
  }
  const e=near(),h=$('#hint');if(e){h.hidden=false;h.innerHTML=(touch?'<b>조사</b> ':'<b>스페이스</b> ')+esc(e.label)}else h.hidden=true}
function drawWalker(im,x,y,dir,mv,t){if(!im||!im.naturalWidth)return;ctx.fillStyle='#0003';ctx.beginPath();ctx.ellipse(x,y,17,6,0,0,7);ctx.fill();
  const fr=mv?Math.floor(t/130)%4:1,cw=im.naturalWidth/4;ctx.drawImage(im,fr*cw,dir*206,cw,206,x-cw/4,y-101,cw/2,103)}
function draw(t){const m=MAP[S.map],W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;resize();if(!isFinite(P.x)||!isFinite(P.y)){P.x=m.start[0];P.y=m.start[1]}zoom=Math.max(.5,Math.min(W,H)/ZB,W/m.W,H/m.H);const vw=W/zoom,vh=H/zoom;
  camx=m.W<=vw?(m.W-vw)/2:Math.max(0,Math.min(m.W-vw,P.x-vw/2));camy=m.H<=vh?(m.H-vh)/2:Math.max(0,Math.min(m.H-vh,P.y-52-vh/2+40));
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#cdbb9f';ctx.fillRect(0,0,cv.width,cv.height);ctx.setTransform(dpr*zoom,0,0,dpr*zoom,-camx*dpr*zoom,-camy*dpr*zoom);
  const bg=IMG[m.bg];if(bg&&bg.naturalWidth)ctx.drawImage(bg,0,0,m.W,m.H);else reImg(m.bg);
  const g=goal()[1],list=ents(),gs=g&&m.spots[g];
  if(gs){const r=16+Math.sin(t/260)*4;ctx.strokeStyle='#ffd35a';ctx.lineWidth=3;ctx.globalAlpha=.85;ctx.beginPath();ctx.ellipse(gs.ax,gs.ay,r*1.5,r*.75,0,0,7);ctx.stroke();ctx.globalAlpha=1}
  for(const e of list){if(!e.sign)continue;const x=e.x,y=e.y;ctx.fillStyle='#0003';ctx.beginPath();ctx.ellipse(x,y+2,26,7,0,0,7);ctx.fill();ctx.fillStyle='#6b7280';ctx.fillRect(x-3,y-34,6,36);ctx.fillStyle='#1b2233';ctx.beginPath();ctx.roundRect(x-30,y-92,60,60,8);ctx.fill();ctx.fillStyle='#fffdf8';ctx.beginPath();ctx.roundRect(x-25,y-87,50,50,5);ctx.fill();
    ctx.fillStyle='#2c8c80';ctx.fillRect(x-20,y-81,14,16);ctx.fillRect(x+6,y-81,14,16);ctx.fillStyle='#e0a33a';ctx.fillRect(x-20,y-61,14,16);ctx.fillStyle='#8a6fd8';ctx.fillRect(x+6,y-61,14,16);ctx.fillStyle='#1b2233';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('안내도',x,y-96)}
  const dr=list.filter(e=>e.kind==='npc').map(e=>({y:e.y,e}));dr.push({y:P.y,p:1});if(following())dr.push({y:P.sis.y,s:1});dr.sort((a,b)=>a.y-b.y);
  for(const d of dr){if(d.p){drawWalker(IMG.npc_yunseul,P.x,P.y,P.dir,P.moving,t);continue}
    if(d.s){drawWalker(IMG.npc_sister,P.sis.x,P.sis.y,P.sis.dir,P.sis.mv,t);continue}
    const e=d.e,im=IMG[e.img];if(!im||!im.naturalWidth)continue;const cw=im.naturalWidth/4,four=im.naturalHeight>400,dx=P.x-e.x,dy=P.y-e.y,f=Math.hypot(dx,dy)>220?0:Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?0:2);
    ctx.fillStyle='#0003';ctx.beginPath();ctx.ellipse(e.x,e.y,18,6,0,0,7);ctx.fill();ctx.drawImage(im,four?cw:f*cw,four?f*206:0,cw,206,e.x-cw/4,e.y-101,cw/2,103)}
  for(const e of list){if(!e.mark||!e.mark())continue;const top=e.kind==='npc'?e.y-112:e.y-18,by=top+Math.sin(t/220)*3;
    ctx.fillStyle='#e0704f';ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(e.x,by,10,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',e.x,by+.5)}
  const mc=$('#mini');if(!mc.hidden){const c=mc.getContext('2d'),k=mc.width/m.W;c.clearRect(0,0,mc.width,mc.height);if(bg&&bg.naturalWidth)c.drawImage(bg,0,0,mc.width,mc.height);
    const u=mc.width/264*($('#mini').classList.contains('big')?.55:1);if(gs){const gx=gs.ax*k,gy=gs.ay*k,ph=(t%1400)/1400;c.strokeStyle=`rgba(255,211,90,${1-ph})`;c.lineWidth=3*u;c.beginPath();c.arc(gx,gy,(9+ph*14)*u,0,7);c.stroke();c.fillStyle='#ffd35a';c.strokeStyle='#1b2233';c.lineWidth=2*u;c.beginPath();c.arc(gx,gy,(8+Math.sin(t/260))*u,0,7);c.fill();c.stroke()}
    c.fillStyle='#e0704f';c.strokeStyle='#fff';c.lineWidth=2*u;c.beginPath();c.arc(P.x*k,P.y*k,6.5*u,0,7);c.fill();c.stroke()}}
let last=0;function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(S.stage==='play'||S.stage==='ending'||S.stage==='report'||S.stage==='ch2'&&$('#ch2').hidden)try{update(dt);draw(t)}catch(e){console.warn(e)}}

/* ---------- 설정 ---------- */
const KEYS=`<div class="keys"><b>이동</b><span>방향키 · WASD · 바닥 클릭(터치) · 화면 방향 패드</span><b>조사·대화</b><span>스페이스 · [조사] 버튼 · 대상을 직접 클릭</span><b>대화 넘기기</b><span>스페이스 · 화면 터치 / 선택지는 숫자 키로도 고를 수 있어요</span><b>휴대전화</b><span>위쪽 [휴대전화] 버튼 · 권리 카드와 지갑도 위쪽 버튼</span></div>`;
function applyFs(){document.documentElement.style.setProperty('--fs',store.get('ur-fs')==='big'?'20px':'')}
function settings(){const big=store.get('ur-fs')==='big',b=modal(`<h2>설정</h2><h3>글자 크기</h3><div class="row"><button class="btn ${big?'sub':''}" id="fs0">보통</button><button class="btn ${big?'':'sub'}" id="fs1">크게</button></div>
  <h3>음량</h3>${volHTML()}<h3>조작 방법</h3>${KEYS}<button class="btn" id="sClose">닫기</button><button class="btn warn" id="sReset">처음부터 다시 시작</button>`);
  b.querySelector('#fs0').onclick=()=>{store.set('std','ur-fs');applyFs();settings()};b.querySelector('#fs1').onclick=()=>{store.set('big','ur-fs');applyFs();settings()};
  b.querySelector('#sClose').onclick=()=>{sndBtn();closeModal()};volBind(b);
  b.querySelector('#sReset').onclick=e=>{if(e.target.dataset.c){store.del();location.reload()}else{e.target.dataset.c=1;e.target.textContent='저장된 진행이 지워집니다. 한 번 더 누르면 다시 시작합니다.'}}}

/* ---------- 엔딩 · 보고서 ---------- */
const END=[['end_1','수행평가 날','발이 편하니 줄넘기도 가볍다.'],['end_2','그날 밤','언니는 장바구니의 절반을 지웠다.\n"하루 미루니까 반은 필요 없더라. 다음 쇼핑도 같이 가자."'],['end_3','할머니의 손','할머니의 손은 이제 덜 따갑다.'],['end_4','읽지 못한 영수증','읽지 못했던 영수증을,\n이제는 읽을 수 있게 되었다.']];
function ending(j=0){S.stage='ending';hud();bgm('M8');$('#ch2').hidden=true;
  if(j<END.length){const e=END[j],b=modal(`<img src="assets/${e[0]}.webp" style="width:100%;border-radius:12px;display:block"><h2 style="margin-top:12px">${e[1]}</h2><p style="white-space:pre-line;font-size:1.05em">${e[2]}</p><div class="dots">${END.map((_,k)=>`<i class="${k<=j?'on':''}"></i>`).join('')}</div><button class="btn" id="nx">다음</button>`);b.classList.add('wide');b.querySelector('#nx').onclick=()=>ending(j+1);return}
  const b=modal(`<h2>배운 것 정리</h2><table class="t"><tr><th>의사 결정 단계</th><th>게임에서 한 일</th></tr><tr><td>문제 인식</td><td>발 길이 재기, 필요와 욕구 나누기, 예산 정하기</td></tr><tr><td>정보 탐색</td><td>원고료 문구·광고 게시물 찾기, 정보 원천 나누기</td></tr><tr><td>대안 평가</td><td>라벨·보증서·비교 시험으로 운동화 비교, 단위 가격 계산</td></tr><tr><td>구매</td><td>구매 시기·장소·지불 방법 정하기, 영수증 받기</td></tr><tr><td>구매 후 평가</td><td>패딩 환불(청약 철회), 정직한 후기, 운동화 만족</td></tr></table><h3>모은 소비자 권리 카드 (${S.rights.length}/8)</h3>${rightsView()}<button class="btn" id="nx">나의 소비 돌아보기</button>`);
  b.classList.add('wide');b.querySelector('#nx').onclick=report}
const RT={item:'산 물건 또는 사고 싶은 물건',a:'① 문제 인식 — 왜 사려고 했나요?',b:'② 정보 탐색 — 어떤 정보를 어디에서 찾았나요? (개인적·상업적·중립적)',c:'③ 대안 평가 — 무엇과 비교했고, 기준은 무엇이었나요?',d:'④ 구매 — 언제, 어디서, 어떻게 결제했나요? (할 건가요?)',e:'⑤ 구매 후 평가 — 만족했나요? 다음엔 무엇을 다르게 할까요?',f:'⑥ 앞으로 지킬 나의 소비 약속 한 가지'};
const MIN={item:2,a:15,b:15,c:15,d:15,e:15,f:10};
function report(){S.stage='report';hud();bgm('M8');S.rep=S.rep||{kind:'',item:'',a:'',b:'',c:'',d:'',e:'',f:''};const R=S.rep;save();
  const b=modal(`<h2>나의 소비 돌아보기</h2><div class="note2">게임에서 배운 <b>소비자 의사 결정 과정</b>으로 나의 실제 소비를 따져 봐요.<br>가족의 수입이나 정확한 금액, 다른 사람의 이름은 적지 않아도 됩니다. 떠오르는 경험이 없다면 앞으로 사고 싶은 물건으로 적어도 됩니다.</div>
   <p style="font-weight:800">${esc(S.sid)} ${esc(S.name)}</p><label class="l">이 물건은…</label><div><button class="chip ${R.kind==='need'?'on':''}" data-k="need">다 썼거나 못 쓰게 되어서 필요했다</button><button class="chip ${R.kind==='want'?'on':''}" data-k="want">꼭 필요하진 않지만 갖고 싶었다</button></div>
   ${Object.entries(RT).map(([k,t])=>`<label class="l">${t} <small>(${MIN[k]}자 이상)</small></label>${k==='item'?`<input class="f" id="r_${k}" maxlength="40" value="${esc(R[k])}">`:`<textarea class="f" id="r_${k}" maxlength="300">${esc(R[k])}</textarea>`}<div class="cnt" id="c_${k}"></div>`).join('')}
   <div id="rmsg"></div><button class="btn" id="rok">보고서 완성</button><div id="rout"></div>`);b.classList.add('wide');
  b.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>{R.kind=c.dataset.k;b.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x===c));save()});
  for(const k in RT){const e=b.querySelector('#r_'+k),cn=b.querySelector('#c_'+k),up=()=>{R[k]=e.value;cn.textContent=e.value.trim().length+'자';store.set(S)};e.oninput=up;up()}
  b.querySelector('#rok').onclick=()=>{const miss=[];if(!R.kind)miss.push('물건 종류 선택');for(const k in RT)if(R[k].trim().length<MIN[k])miss.push(RT[k].split(' — ')[0]);
    if(miss.length){b.querySelector('#rmsg').innerHTML=`<div class="note2 warn">아직 부족해요: ${miss.map(esc).join(', ')}</div>`;sfx('S9');return}
    b.querySelector('#rmsg').innerHTML='';sfx('S10');const c=reportCanvas(),fn=`읽지못한영수증_${S.sid}_${S.name}`.replace(/[\\/:*?"<>|]/g,'');
    const out=b.querySelector('#rout');out.innerHTML=`<h3 style="margin-top:16px">완성! 이미지로 저장해 선생님께 제출하세요.</h3><img src="${c.toDataURL('image/jpeg',.9)}" style="width:100%;border:2px solid #e8e1d2;border-radius:10px"><div class="row"><button class="btn" id="sp">PNG로 저장</button><button class="btn sub" id="sj">JPG로 저장</button></div><button class="btn sub" id="tt">처음 화면으로</button>`;
    out.querySelector('#sp').onclick=()=>c.toBlob(bl=>saveBlob(bl,fn+'.png'),'image/png');out.querySelector('#sj').onclick=()=>c.toBlob(bl=>saveBlob(bl,fn+'.jpg'),'image/jpeg',.92);out.querySelector('#tt').onclick=()=>location.reload();out.scrollIntoView({behavior:'smooth',block:'start'})}}
async function saveBlob(blob,name){if(!blob){toast('이미지를 만들지 못했어요.');return}
  try{if(window.claude&&window.claude.use){const d=await window.claude.use('downloads');if(d){await d.save({filename:name,data:blob});toast('저장했어요.');return}}}catch(e){if(e&&e.code==='declined')return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();toast('저장을 시작했어요.')}catch(e){toast('이미지를 길게 눌러 저장해 주세요.')}}
function reportCanvas(){const W=1600,PAD=90,FT='"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif',R=S.rep,ops=[];let y=PAD;const m=document.createElement('canvas').getContext('2d');
  const text=(s,size,color,bold,indent=0,gap=1.55)=>{m.font=`${bold?'bold ':''}${size}px ${FT}`;const mw=W-PAD*2-indent;const lines=[];for(const para of String(s).split('\n')){let line='';for(const ch of para){if(m.measureText(line+ch).width>mw){lines.push(line);line=ch}else line+=ch}lines.push(line)}for(const l of lines){ops.push([l,size,color,bold,PAD+indent,y+size]);y+=size*gap}};
  text('읽지 못한 영수증 · 나의 소비 돌아보기',50,'#1b2233',true);y+=6;text(`${S.sid}  ${S.name}`,34,'#e0704f',true);y+=20;
  text('이 물건은: '+(R.kind==='need'?'다 썼거나 못 쓰게 되어서 필요했다':'꼭 필요하진 않지만 갖고 싶었다'),30,'#2c8c80',true);y+=10;
  for(const k in RT){text(RT[k],30,'#1b2233',true);text(R[k].trim(),28,'#333',false,24);y+=18}
  if(S.f.promise)text('게임에서 정한 나의 쇼핑 약속: '+S.f.promise,24,'#666',false);
  text(`모은 단서 ${(S.clues||[]).length}개 · 사용한 힌트 ${hintTotal()}번`,24,'#666',false);
  text(`모은 소비자 권리 카드 ${S.rights.length}/8: `+S.rights.map(k=>RIGHTS[k][0]).join(', '),24,'#666',false);
  const c=document.createElement('canvas');c.width=W;c.height=y+PAD;const g=c.getContext('2d');g.fillStyle='#fffdf8';g.fillRect(0,0,W,c.height);g.fillStyle='#ffd35a';g.fillRect(0,0,W,16);
  for(const [s,size,color,bold,x,yy] of ops){g.font=`${bold?'bold ':''}${size}px ${FT}`;g.fillStyle=color;g.fillText(s,x,yy)}return c}

/* ---------- 관리자 모드 (Ctrl+Shift+A) ---------- */
const admHash=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(const ch of 'ur|'+t){const c=ch.charCodeAt(0);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
const ADM_KEY='2c0p8665hb3',ADM_BAK='ur-adm-backup';
const addR=(...k)=>k.forEach(x=>S.rights.includes(x)||S.rights.push(x)),addC=(...k)=>k.forEach(x=>S.clues.includes(x)||S.clues.push(x)),fl=(...k)=>k.forEach(x=>S.f[x]=1);
/* [장, 이름, 시작 방법, 끝냈을 때의 상태] — 앞 미션은 모두 끝낸 것으로 채우고 시작한다 */
const MIS=[
 [1,'운동화의 조건 고르기',{e:'mother'},()=>{fl('mom');S.bud.shoe=60000;S.pay.push(['엄마 → 운동화 예산','+60,000원'])}],
 [1,'발 길이 재기',{e:'shoes'},()=>{fl('foot');S.f.size=235}],
 [1,'장바구니 나누기',{e:'desk'},()=>fl('cart')],
 [1,'할머니와 대화',{e:'grandma'},()=>fl('grandma')],
 [1,'언니 노트북',{e:'sister'},()=>fl('sis')],
 [1,'서랍 비밀번호 찾기',{e:'desk'},()=>{fl('drawer');addC('note','idcard','photo','money');S.bud.gift=30000;S.pay.push(['모아 둔 용돈 (서랍 봉투)','+30,000원'])}],
 [1,'용돈 기입장',{e:'desk'},()=>{fl('budget');S.f.promise=S.f.promise||PROM[0]}],
 [2,'협찬 영상 찾기',{b:'video'},()=>{}],
 [2,'비교 시험: 후보 줄이기',{b:'compare'},()=>{}],
 [2,'SNS 광고 찾기',{b:'sns'},()=>addC('hoodad')],
 [2,'하린에게 물어보기',{b:'harin'},()=>{}],
 [2,'언니의 경험담',{b:'sister'},()=>{}],
 [2,'정보 카드 나누기',{b:'cards'},()=>{}],
 [2,'맞춤형 광고 끄기',{b:'ads'},()=>{S.f.adOff=1;addR('info','edu');S.f.photos=S.f.photos||{}}],
 [3,'매장 A 촬영 (에어로런)',{e:'shoeA'},()=>{fl('labA','camHow');Object.assign(S.f.photos,{AL:1,AW:1})}],
 [3,'할인 매대 촬영',{e:'shoeB'},()=>{fl('labB');Object.assign(S.f.photos,{BL:1,BW:1});addR('safe')}],
 [3,'매장 C 촬영 (스텝핏)',{e:'shoeC'},()=>{fl('labC');Object.assign(S.f.photos,{CL:1,CW:1})}],
 [3,'비교표와 운동화 사기',{e:'clerk'},()=>{fl('shoe');addR('choice','env');S.bud.shoe=1000;S.pay.push(['스텝핏 러닝화 235','-59,000원'])}],
 [3,'핸드크림 단위 가격',{e:'cream'},()=>{fl('cream','lost');addC('story');S.bud.gift=15000;S.pay.push(['핸드크림 100ml','-15,000원'])}],
 [3,'사라진 언니 찾기',{e:'guide'},()=>{fl('found');addC('guide')}],
 [3,'타임세일 말리기',{e:'sisterH'},()=>fl('hood')],
 [4,'키오스크 주문',{e:'kiosk'},()=>fl('kiosk')],
 [4,'중고 거래 사기 찾기',{e:'table'},()=>{fl('trade');addC('account');addR('group')}],
 [5,'언니의 모아톡',{fn:'call'},()=>fl('read5')],
 [5,'패딩 문제 찾기',{e:'sister5'},()=>fl('step2')],
 [5,'영수증 되살리기',{e:'sister5'},()=>{fl('rcdone');addC('rc1','rc2','rc3','label','receipt')}],
 [5,'쇼핑몰 정보 확인',{e:'sister5'},()=>fl('step3')],
 [5,'판매자에게 메시지',{e:'sister5'},()=>fl('step4')],
 [5,'1372 상담 전화',{e:'sister5'},()=>fl('called')],
 [5,'근거를 넣어 환불 요청',{e:'sister5'},()=>{fl('refmsg');addR('comp')}],
 [5,'체크리스트와 후기',{e:'sister5'},()=>{fl('refund');addR('voice')}],
 [5,'선물 상자 자물쇠',{e:'grandma5'},()=>{fl('box');addC('boxnote')}],
 [6,'엔딩',{fn:'ending'},()=>{}],
 [6,'나의 소비 돌아보기 (보고서)',{fn:'report'},()=>{}]];
function admBuild(i){const keep=store.get()||{},old=S;S=fresh();S.sid=keep.sid||'0000';S.name=keep.name||'관리자';seedIntro();for(const k of ROOMS){S.f['read_'+k]=1;S.shown[k]=chat(k).length}fl('sisR','introDone');
  S.f.photos={};for(let j=0;j<i;j++)MIS[j][3]();const c=Math.min(5,MIS[i][0]);S.ch=c;S.stage=c===2?'ch2':'play';S.map=c===3?'mall1':c===4?'mall2':'home';S.adm=1;S.jump=MIS[i][2];if(keep.adm&&keep.unl){S.unl=1;admAll()}const r=S;S=old;return r}
function admAll(){addR(...ORDER);addC(...CLUE_ORDER)}
function admGo(st){const cur=store.get();if(cur&&!cur.adm&&cur.sid&&!store.get(ADM_BAK))store.set(cur,ADM_BAK);store.set(st);location.reload()}
/* 새로 고친 뒤 고른 미션을 바로 시작 */
function admStart(){S=Object.assign(fresh(),store.get());const j=S.jump||{};delete S.jump;store.set(S);sndWarm();$('#title').hidden=true;
  document.addEventListener('pointerdown',()=>sndApply(),{once:true});
  if(j.back){resume();return}
  if(j.fn==='ending')return ending();if(j.fn==='report')return report();
  if(j.b)return startCh2(j.b);
  resume();setTimeout(()=>{if(j.fn==='call')return scene(ch5Call);const e=E.find(x=>x.id===j.e&&x.map===S.map),sp=MAP[S.map].spots[j.e];if(!e||!sp)return;P.x=sp.ax;P.y=sp.ay;P.trail=[];P.sis.x=P.x+40;P.sis.y=P.y+20;scene(e.act)},500)}
function admOpen(){if($('#adm')){$('#adm').remove();return}keys.clear();const w=el('div');w.id='adm';document.body.append(w);let ok=false;try{ok=sessionStorage.getItem('ur-adm')==='1'}catch(e){}ok?admPanel():admLogin()}
function admLogin(){const w=$('#adm');w.innerHTML='<form class="abox small"><h2>🔑 관리자 모드</h2><p>비밀번호를 입력하세요.</p><input type="password" id="apw" autocomplete="off" aria-label="관리자 비밀번호"><p class="aer" id="aer"></p><div class="arow"><button class="btn" type="submit">들어가기</button><button class="btn sub" type="button" id="ax">닫기</button></div></form>';
  const i=w.querySelector('#apw');i.focus();w.querySelector('#ax').onclick=()=>w.remove();
  w.querySelector('form').onsubmit=e=>{e.preventDefault();if(admHash(i.value.trim())!==ADM_KEY){w.querySelector('#aer').textContent='비밀번호가 맞지 않아요.';i.value='';i.focus();sfx('S9');return}try{sessionStorage.setItem('ur-adm','1')}catch(x){}sfx('S10');admPanel()}}
function admPanel(note=''){const w=$('#adm'),bak=store.get(ADM_BAK),cur=store.get(),T=['','1장 · 문제 인식','2장 · 정보 탐색','3장 · 대안 평가와 구매','4장 · 소비 환경','5장 · 구매 후 평가','마무리'];
  w.innerHTML=`<div class="abox"><div class="ahd"><h2>🔑 관리자 모드</h2><button id="ax" aria-label="닫기">✕</button></div><p>미션을 누르면 앞 미션을 모두 끝낸 상태로 바로 시작합니다.</p>
   <div class="arow"><button class="btn" id="aun">🔓 권리 카드·단서 모두 해금</button><button class="btn sub" id="aan">자물쇠 정답 보기</button>${bak?`<button class="btn sub" id="abk">↩ 원래 진행으로 되돌리기 (${esc(bak.sid)} ${esc(bak.name)})</button>`:''}</div><div class="ano" ${note?'':'hidden'}>${note}</div>
   ${[1,2,3,4,5,6].map(c=>`<h3>${T[c]}</h3><div class="amis">${MIS.map((m,i)=>m[0]===c?`<button data-i="${i}"><i>${i+1}</i>${m[1]}</button>`:'').join('')}</div>`).join('')}</div>`;
  w.querySelector('#ax').onclick=()=>w.remove();w.querySelectorAll('.amis button').forEach(b=>b.onclick=()=>admGo(admBuild(+b.dataset.i)));
  w.querySelector('#aan').onclick=()=>admPanel('책상 서랍 <b>523</b> · 사기 계좌 조회 <b>3021188104577</b> · 청약 철회 마감일 <b>1231</b> · 선물 상자 <b>1578</b>');
  w.querySelector('#aun').onclick=()=>{if(!cur||!cur.sid)return admPanel('아직 시작한 게임이 없어요. 아래에서 미션을 먼저 골라 시작한 다음 해금하세요.');if(!cur.adm&&!bak)store.set(cur,ADM_BAK);if(!S.sid)S=Object.assign(fresh(),cur);S.adm=1;S.unl=1;admAll();store.set(S);hud();sfx('S11');admPanel('권리 카드 8장과 단서를 모두 열었어요. 위쪽 [수첩]에서 볼 수 있어요.')};
  const k=w.querySelector('#abk');if(k)k.onclick=()=>{const b=store.get(ADM_BAK);b.jump={back:1};try{localStorage.removeItem(ADM_BAK)}catch(e){}store.set(b);location.reload()}}
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.code==='KeyA'){e.preventDefault();e.stopPropagation();if(!e.repeat)admOpen();return}
  if($('#adm')){e.stopPropagation();if(e.code==='Escape')$('#adm').remove()}},true);

/* ---------- 시작 ---------- */
function resume(){sndWarm();S=Object.assign(fresh(),store.get());S.camK=null;$('#title').hidden=true;
  if(S.stage==='intro'){bgm('M1');$('#phone').classList.add('intro');openPhone('talk');return}
  if(S.stage==='ch2'||S.ch===2)return startCh2();
  if(S.stage==='ending')return ending();if(S.stage==='report')return report();
  setMap(S.map,S.x||undefined,S.y||undefined);P.dir=S.dir||0;if(!boxFree(MAP[S.map],P.x,P.y))setMap(S.map);hud()}
$('#tNew').onclick=()=>{sndWarm();bgm('M1');newGame(0)};$('#app').addEventListener('click',e=>{if(e.target.closest('.kp button,.ch,.app,.rm,.ic2'))sfx('S3')},true);$('#tCont').onclick=resume;$('#tSet').onclick=settings;
applyFs();resize();$('#title').style.backgroundImage='url(assets/title.jpg)';
const sv=store.get();$('#tNew').disabled=true;
loadImgs().then(()=>{$('#tLoad').hidden=true;$('#tNew').disabled=false;if(sv&&sv.v===1&&sv.sid)$('#tCont').hidden=false;requestAnimationFrame(loop);if(sv&&sv.jump)admStart()});
window.__g={goal,ph:()=>ph,get S(){return S},P,MAP,ents,near,interact,startCh2,startCh3,G2,tp(id){const s=MAP[S.map].spots[id];if(!s)return;P.x=s.ax;P.y=s.ay;P.path=null}};
})();
