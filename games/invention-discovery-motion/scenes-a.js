/* 발명과 발견 · 장면 A: 도입/정리 작업실, 바퀴의 발명 이후, 발명과 발견의 개념 */
(function(){
'use strict';
if(!window.S3||!S3.ok)return;
const H=S3.H,{T,PI,TAU,clamp,seg,lerp,eo,eio,eback,rnd,V3,tiny,LIN,M,B,add,G,box,cyl,sph,rod,lights,canvasTex,sky,stars,grass,tree,rock,bush,cloud,lathe,gearGeo,spokeWheel,solidWheel,tireWheel,person,sit,horse,gait,camKeys,plane,ground,glow,pop}=H;

/* ---------------- 도입 · 정리: 발명가의 작업실 ---------------- */
function buildStudy(outro){
  const scene=new T.Scene();scene.background=new T.Color(0x0e1820);
  lights(scene,{sky:0xc9d6ff,ground:0x3a2a1a,hemi:.55,sun:0xffe0b0,si:1.15,dir:[5,9,9],ss:9,fill:0x8fb4ff,fi:.35});
  const wallM=M(0x6b5a48,{r:.95}),frameM=M(0x5a3a22,{r:.7});
  // 책상
  add(scene,box(15,.3,5.4),M(0x8a5a34,{r:.7}),0,-.15,0);
  for(let i=0;i<9;i++)add(scene,box(15,.002,.02),M(0x6e4527),0,.001,-2.4+i*.6,{cast:false});
  // 벽과 창
  const wz=-2.75;
  add(scene,box(9,9,.3),wallM,-5,2.5,wz);add(scene,box(6,9,.3),wallM,7.5,2.5,wz);
  add(scene,box(4.8,2.6,.3),wallM,2.1,-.7,wz);add(scene,box(4.8,2.4,.3),wallM,2.1,6,wz);
  [[ -.35,3,.25,3.8],[4.55,3,.25,3.8],[2.1,1.05,5.15,.25],[2.1,4.9,5.15,.25],[2.1,3,.1,3.6],[2.1,3,4.8,.1]].forEach(([x,y,w,h])=>add(scene,box(w,h,.4),frameM,x,y,wz+.05));
  // 바깥 밤하늘
  const nightTex=canvasTex(1024,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#071022');g.addColorStop(.7,'#13284a');g.addColorStop(1,'#2a3f63');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<500;i++){c.fillStyle=`rgba(255,255,255,${.3+rnd(i)*.7})`;const r=rnd(i*3)*1.6+.3;c.beginPath();c.arc(rnd(i*7)*w,rnd(i*11)*h*.9,r,0,TAU);c.fill();}});
  plane(scene,40,22,B(0xffffff,{map:nightTex}),2,4,-16);
  const jup=add(scene,sph(.55,32,20),M(0xffffff,{map:H.jupiterTex(),e:0x6b5a44,ei:.5}),3.6,3.55,-13,{cast:false});
  const moons=[[-1.1,.1],[-.75,.12],[.9,.09],[1.45,.1]].map(([x,r])=>add(scene,sph(r,10,8),B(0xfff6e0),3.6+x,3.55,-13,{cast:false}));
  glow(scene,0xffe7c4,2.2,3.6,3.55,-13.2,.35);
  // 벽 선반
  add(scene,box(5.5,.12,.7),frameM,-5.4,3.7,-2.3);
  [[-7.6,0x7a3b2a],[-7.3,0x2f5f6b],[-7.05,0x8a6a2f],[-6.8,0x3f4f7a]].forEach(([x,c],i)=>H.book(scene,x,3.76,-2.3,.22,.7-i*.05,.55,c,{ry:PI/2}));
  [[-5.9,.22],[-5.1,.3],[-4.3,.2]].forEach(([x,r],i)=>lathe(scene,[[0,0],[r,.02],[r*1.15,r*.8],[r*.7,r*1.5],[r*.75,r*1.8],[0,r*1.8]],M([0xb5714a,0x9a8a6a,0x7d9a8a][i],{r:.8}),x,3.76,-2.3));
  add(scene,box(.12,.5,.5),frameM,-7.9,3.42,-2.3);add(scene,box(.12,.5,.5),frameM,-3,3.42,-2.3);
  // 망원경(창밖 목성을 향함)
  const tp=H.tripod(scene,1.85);tp.position.set(2.3,0,-1.0);
  const piv=G(scene,2.3,1.95,-1.0,{s:1.45});const aim=V3(3.6,3.55,-13).sub(piv.position);
  piv.rotation.set(0,Math.atan2(-aim.z,aim.x),Math.atan2(aim.y,Math.hypot(aim.x,aim.z)));
  const scope=H.telescope(piv);scope.position.x=-1.35;
  // 바퀴들
  const bw=spokeWheel(scene,1.05,{n:12,iron:true});bw.position.set(-4.3,1.12,-1.75);bw.rotation.set(.0,.35,-.06);
  const sw=solidWheel(scene,.48,.16);sw.position.set(-2.85,.48,-1.0);sw.rotation.y=.6;
  // 매달린 글라이더 모형
  const gl=G(scene,-2.4,3.35,-.6,{s:.42});gl.rotation.x=.25;H.lilienthal(gl);
  [-.6,.6].forEach(x=>rod(scene,[-2.4+x,3.4,-.6],[-2.4+x,7,-.6],.006,M(0xd8d0c0),4));
  // 연필꽂이와 연필
  const cup=lathe(scene,[[0,0],[.32,0],[.34,.75],[.31,.75],[.29,.04],[0,.04]],M(0x3d6c88,{r:.5}),4.7,0,-.4);
  [0xe8b23a,0x6aa3d8,0xd8584a,0x5fae6b,0xe8b23a].forEach((c,i)=>{const p=H.pencil(scene,1.4,c);p.position.set(4.7+Math.cos(i*1.3)*.12,.95,-.4+Math.sin(i*1.3)*.12);p.rotation.set(0,i*1.3,PI/2-.25+(i%2)*.18);});
  [[3.3,1.35,.2],[3.6,1.55,-.15]].forEach(([x,z,r],i)=>{const p=H.pencil(scene,1.5,i?0x6aa3d8:0xe8b23a);p.position.set(x,.055,z);p.rotation.y=r;});
  // 도꼬마리 병
  const jar=lathe(scene,[[0,0],[.38,0],[.42,.1],[.42,.9],[.32,1.05],[.3,1.15],[0,1.15]],M(0xcfe6e6,{t:true,o:.3,r:.08,dw:false}),-1.9,0,-1.5);jar.castShadow=false;
  const stemM=M(0x6f7f3f,{r:.8});[[-1.9,-1.5,-2.1,1.9,-1.6],[-1.9,-1.5,-1.55,2.05,-1.35],[-1.9,-1.5,-1.75,1.7,-1.2]].forEach(([x0,z0,x1,y1,z1])=>rod(scene,[x0,.15,z0],[x1,y1,z1],.018,stemM,5));
  const burrs=[[-2.1,1.95,-1.6],[-1.55,2.1,-1.35],[-1.75,1.75,-1.2],[-1.9,1.55,-1.48]].map(([x,y,z])=>{const b=H.burrBall(scene,.1,{n:40});b.position.set(x,y,z);return b;});
  // 붙임띠 조각
  add(scene,box(1.2,.05,.32),M(0x2c4f8a,{r:.9}),-.6,.025,1.35,{ry:.2});add(scene,box(1.2,.05,.32),M(0x9aa3ab,{r:1}),-.35,.06,1.55,{ry:.08});
  // 톱니바퀴
  const gA=add(scene,gearGeo(.5,12,.12,.12),M(0xb08a4a,{m:.8,r:.35}),-3.6,.07,.85,{rx:-PI/2}),gB=add(scene,gearGeo(.33,8,.12,.08),M(0x8c949a,{m:.8,r:.35}),-2.8,.07,1.25,{rx:-PI/2});
  // 돋보기, 공책, 시계, 촛불, 책
  const mg=H.magnifier(scene,.34);mg.position.set(.55,.05,1.35);mg.rotation.set(-PI/2,0,.9);
  const note=canvasTex(512,360,(c,w,h)=>{c.fillStyle='#efe6cf';c.fillRect(0,0,w,h);c.strokeStyle='#c9bb98';for(let y=40;y<h;y+=28){c.beginPath();c.moveTo(20,y);c.lineTo(w-20,y);c.stroke();}
    c.fillStyle='#2b2418';c.font='bold 26px serif';c.fillText('Jan. 7',30,64);c.fillText('Jan. 8',30,148);c.fillText('Jan. 10',30,232);c.fillText('Jan. 13',30,316);
    [[[-60,-30,40],[]],[[30,50,80],[]],[[-40,60],[]],[[-70,-30,40,70],[]]].forEach(([d],i)=>{const y=56+i*84;c.beginPath();c.arc(300,y,13,0,TAU);c.stroke();d.forEach(x=>{c.font='22px serif';c.fillText('*',300+x*1.2-6,y+9);});});});
  add(scene,new T.PlaneGeometry(1.5,1.05),M(0xffffff,{map:note,r:.9}),.85,.012,.35,{rx:-PI/2,cast:false}).rotation.z=-.12;
  const chB=H.chronoBox(scene,1.15);if(chB){chB.g.position.set(-.45,0,-1.6);chB.g.rotation.y=.15;}
  else{const ch=H.chronometer(scene,.34);ch.g.position.set(-.4,.42,-1.7);ch.g.rotation.x=-.15;add(scene,box(.85,.08,.6),frameM,-.4,.04,-1.75);}
  const cd=H.candle(scene,5.6,0,.55,1.1);
  H.bookStack(scene,6.2,0,-1.3,5);H.bookStack(scene,-6.3,0,-1.2,4,{colors:[0x2f5f6b,0x8a6a2f,0x6b3b5a]});
  const lamp=new T.PointLight(0xffd8a0,.7,14,1.5);lamp.position.set(-2,3.5,2);scene.add(lamp);
  function update(lt){
    gl.rotation.y=Math.sin(lt*.4)*.12;gl.position.y=3.35+Math.sin(lt*.7)*.04;
    gA.rotation.z=lt*.6;gB.rotation.z=-lt*.6*12/8+.2;jup.rotation.y=lt*.15;
    cd.flick(lt);moons.forEach((m,i)=>{m.material.opacity=1;});
    burrs.forEach((b,i)=>b.rotation.y=lt*.1+i);
  }
  const cam=outro?camKeys([[0,[1.0,4.2,11.5],[1.2,1.6,-1.5]],[9,[.4,3.0,8.6],[.9,1.5,-1.2]],[30,[.2,2.8,8]]].map(k=>k.length<3?[k[0],k[1],[.9,1.5,-1.2]]:k))
    :camKeys([[0,[-1.6,2.7,8.6],[.3,1.45,-.8]],[7,[1.4,2.3,7.0],[1.0,1.4,-1.0]],[30,[3.6,2.1,6.2],[1.6,1.5,-1.2]]]);
  const labels=outro?[
    {at:()=>scope.localToWorld(V3(2.4,.25,0)),text:'망원경의 발명',t0:.6,t1:9,cls:'gold'},
    {at:[3.6,4.25,-13],text:'목성 위성의 발견',t0:1.4,t1:9,cls:'blue'},
    {at:[-1.75,2.35,-1.35],text:'갈고리의 발견',t0:2.6,t1:9,cls:'green'},
    {at:[-.5,.25,1.45],text:'붙임띠의 발명',t0:3.4,t1:9,cls:'gold'}]
   :[{at:[-4.3,2.4,-1.75],text:'바퀴 · 만들어 낸 것',t0:2.4,t1:7.2,cls:'gold'},{at:[3.6,4.25,-13],text:'목성의 위성 · 알아낸 것',t0:3.4,t1:7.2,cls:'blue'}];
  return {scene,update,cam,labels};
}
S3.def('intro',()=>buildStudy(false));
S3.def('outro',()=>buildStudy(true));

/* ---------------- 바퀴의 발명 이후 ---------------- */
S3.def('wheel',()=>{
  const scene=new T.Scene();const skyE=LIN(0x9cc8ea),skyM=LIN(0xd6a06e),bg=new T.Color();scene.background=bg;
  scene.fog=new T.Fog(0x9cc8ea,24,70);
  const L=lights(scene,{sky:0xeaf4ff,ground:0x4a5a2a,hemi:.85,sun:0xfff2da,si:1.35,dir:[6,14,8],ss:12,fill:0xbfd8ff});
  // 땅
  ground(scene,55,60,0x7da352,{x:10.5,z:-18});ground(scene,40,60,0xb8653c,{x:58,z:-18});
  add(scene,box(55,.01,40),M(0x7da352,{r:1}),10.5,-.01,32,{cast:false});add(scene,box(40,.01,40),M(0xb8653c,{r:1}),58,-.01,32,{cast:false});
  add(scene,box(27.5,.03,2.2),M(0xb89062,{r:1}),11.5,.012,0,{cast:false});
  add(scene,box(12.5,.035,2.6),M(0x4a4d52,{r:.85}),31.5,.015,0,{cast:false});
  for(let x=26;x<37.5;x+=1.4)add(scene,box(.7,.04,.1),M(0xf2f0e6),x,.02,0,{cast:false});
  grass(scene,{x0:-10,x1:37.4,z0:-14,z1:5,n:5200,avoid:(x,z)=>Math.abs(z)<1.45});
  for(let i=0;i<34;i++){const x=-9+i*1.4+rnd(i)*1.2,z=-4.5-rnd(i*3)*10;if(x>37)continue;tree(scene,x,z,.8+rnd(i*7)*.7,rnd(i*5)>.6?'pine':'round');}
  for(let i=0;i<14;i++)bush(scene,-8+i*3.2+rnd(i)*1.2,-2.6-rnd(i*2)*1.2,.7+rnd(i*4)*.5);
  [[-6,-30,9],[8,-34,11],[24,-32,10],[2,-40,14]].forEach(([x,z,r])=>add(scene,sph(r,24,12),M(0x6d9448,{r:1}),x,-r*.72,z,{cast:false}));
  [[50,-30,10],[66,-34,13],[42,-40,12]].forEach(([x,z,r])=>add(scene,sph(r,24,12),M(0xa9573a,{r:1}),x,-r*.75,z,{cast:false}));
  [[-3,8,-14,1.4],[9,9,-18,1.8],[20,8.5,-15,1.5],[30,9.5,-20,2]].forEach(([x,y,z,s])=>cloud(scene,x,y,z,s));
  for(let i=0;i<40;i++)rock(scene,37.8+rnd(i)*18,0,-1.6-rnd(i*3)*9,.15+rnd(i*5)*.5,0x9a4b2e);
  for(let i=0;i<16;i++)rock(scene,38+rnd(i*9)*14,0,1.6+rnd(i*4)*3,.1+rnd(i*2)*.3,0xa65636);
  [[37.6,-2,1],[37.9,2.6,.7],[37.2,-5,1.3]].forEach(([x,z,s])=>rock(scene,x,0,z,s,0x8d8478));
  // 1) 물레와 그릇
  const hut=G(scene,-2.4,0,-4.2);add(hut,cyl(1.5,1.6,1.8,20),M(0xcaa77a,{r:1}),0,.9,0);add(hut,new T.ConeGeometry(2.1,1.6,20),M(0xa88a4a,{r:1,flat:true}),0,2.6,0);add(hut,box(.7,1.2,.1),M(0x3b2a1a),0,.6,1.56);
  const potter=G(scene,.2,0,.15);
  const pwG=H.glb(potter,'potters_wheel',{s:1});let turn;
  if(pwG)turn=pwG.p('turntable');
  else{add(potter,cyl(.3,.4,.62,16),M(0x7a5535,{r:.9}),0,.31,0);
    turn=G(potter,0,.66,0);add(turn,cyl(.5,.5,.07,28),M(0x8a6a4a,{r:.8}),0,0,0);
    lathe(turn,[[0,0],[.18,0],[.27,.12],[.3,.24],[.2,.38],[.15,.46],[.19,.52],[0,.52]],M(0xb5714a,{r:.85}),0,.035,0);
    for(let i=0;i<6;i++)add(turn,box(.04,.01,.42),M(0x6b4a2e),0,.04,0,{ry:i*PI/6});}
  if(!H.glb(potter,'person_potter',{face:'x',x:-.78})){
    add(potter,box(.6,.45,.5),M(0x7a5535),-1.0,.22,0);
    const pp=person(potter,{cloth:0xd9c7a0,pants:0x8a6a4a,skin:0xc98f62,hair:0x1e1610});pp.g.position.set(-1.0,.0,0);pp.g.rotation.y=PI/2;sit(pp);pp.g.position.y=-.38;pp.armL.rotation.x=pp.armR.rotation.x=-1.1;pp.torso.rotation.x=.25;}
  const shelf=G(scene,1.6,0,-1.6);add(shelf,box(1.8,.08,.5),M(0x7a5535),0,.7,0);[-.8,.8].forEach(x=>add(shelf,box(.08,.7,.5),M(0x7a5535),x,.35,0));
  [[-.55,.2],[-.1,.24],[.35,.18],[.68,.15]].forEach(([x,r],i)=>lathe(shelf,[[0,0],[r,0],[r*1.3,r*.8],[r*.7,r*1.6],[r*.85,r*1.9],[0,r*1.9]],M([0xb5714a,0xa0603c,0xc48a5a,0x9a5a3a][i],{r:.85}),x,.74,0));
  // 2) 통나무 바퀴 수레 + 말
  const cart=G(scene,0,0,0);let cw,cartR=.45;
  const cartG=H.glb(cart,'wooden_cart',{face:'x'});
  if(cartG){cartR=.52;cw=['wheel_left','wheel_right'].map(k=>({set z(a){cartG.spin(k,'x',-a);}}));}
  else{add(cart,box(1.5,.55,1.0),M(0xa67646,{r:.9}),0,.85,0);add(cart,box(1.55,.06,1.05),M(0x7a5535),0,.56,0);
  cw=[-1,1].map(s=>{const w=solidWheel(cart,.45,.16);w.position.set(-.15,.45,s*.62);return w.rotation;});
  [[-.35,1.2,.2,.25],[.25,1.22,-.15,.28],[.1,1.25,.25,.22]].forEach(([x,y,z,r])=>add(cart,sph(r,12,10),M(0xc9b089,{r:1}),x,y,z,{s:[1,.85,1]}));
  rod(cart,[.75,.75,.3],[2.0,1.15,.3],.04,M(0x6b4a2e),6);rod(cart,[.75,.75,-.3],[2.0,1.15,-.3],.04,M(0x6b4a2e),6);}
  const h1=horse(cart,0x9a6a40);h1.g.position.set(cartG?2.35:2.6,0,0);h1.g.scale.multiplyScalar(.85);
  // 3) 바퀴살 전차 + 흰 말
  const char=G(scene,0,0,0);let chw,charR=.62;
  const charG=H.glb(char,'chariot',{face:'x'});
  if(charG){charR=.57;chw=['wheel_left','wheel_right'].map(k=>({set z(a){charG.spin(k,'x',-a);}}));}
  else{add(char,box(1.0,.12,1.1),M(0x9a6a3a),0,.78,0);add(char,box(.1,.55,1.1),M(0xb5884a,{m:.3,r:.5}),.45,1.1,0);[-1,1].forEach(s=>add(char,box(.9,.4,.06),M(0xb5884a,{m:.3,r:.5}),0,1.0,s*.52));
  chw=[-1,1].map(s=>{const w=spokeWheel(char,.62,{n:6,rt:.06,sr:.035,rim:M(0x7a4a28),spoke:M(0x9a6a3a)});w.position.set(-.1,.62,s*.72);return w.rotation;});
  rod(char,[.5,.75,0],[2.1,1.2,0],.045,M(0x6b4a2e),6);}
  const h2=horse(char,0xeee8dc,{mane:0xb0a890});h2.g.position.set(2.6,0,0);h2.g.scale.multiplyScalar(.9);
  if(!H.glb(char,'person_charioteer',{face:'x',x:-.35,y:.55})){
    const rider=person(char,{cloth:0xc0453a,pants:0xdcc8a0,skin:0xd09a6a});rider.g.position.set(-.05,.84,0);rider.g.rotation.y=PI/2;rider.armL.rotation.x=rider.armR.rotation.x=-.9;rider.g.scale.setScalar(.92);}
  // 4) 마차
  const car4=G(scene,0,0,0);let c4w;
  const c4G=H.glb(car4,'carriage',{face:'x'});
  if(c4G){c4w=[['wheel_front_left',.46],['wheel_front_right',.46],['wheel_rear_left',.64],['wheel_rear_right',.64]].map(([k,r])=>({r,set(d){c4G.spin(k,'x',d/r);}}));}
  else{const dk=M(0x2b3a32,{r:.5,m:.2});
  add(car4,box(1.7,1.15,1.25),dk,-.25,1.55,0);add(car4,box(1.9,.1,1.4),M(0x1d2a24),-.25,2.17,0);
  [-1,1].forEach(s=>add(car4,box(.7,.5,.02),M(0xfff0c4,{e:0xffd890,ei:.4,r:.3}),-.25,1.7,s*.63,{cast:false}));
  add(car4,box(.7,.12,1.1),M(0x5a3a22),.95,1.25,0);add(car4,box(.1,.5,1.0),M(0x5a3a22),1.25,1.45,0);
  add(car4,box(2.6,.1,.9),M(0x3a2a1a),.1,.9,0);
  const wM={rim:M(0x6b4a2e),spoke:M(0xb08a4a),iron:true,n:12};
  c4w=[[-.75,.62],[1.05,.46]].flatMap(([x,r])=>[-1,1].map(s=>{const w=spokeWheel(car4,r,wM);w.position.set(x,r,s*.78);return {r,set(d){w.rotation.z=-d/r;}};}));
  [-1,1].forEach(s=>rod(car4,[1.4,.85,s*.3],[2.7,1.15,s*.3],.04,M(0x3a2a1a),6));}
  const cmG=H.glb(car4,'person_coachman',{face:'x',x:1.05,y:.85});
  if(!cmG){const drv=person(car4,{cloth:0x22252b,hat:'top',pants:0x22252b});drv.g.position.set(1.0,1.2,0);drv.g.rotation.y=PI/2;sit(drv);drv.g.position.y=.86;drv.armL.rotation.x=drv.armR.rotation.x=-1.2;}
  const h3=horse(car4,0x6b4028);h3.g.position.set(c4G?3.3:3.4,0,0);
  // 5) 자동차
  const auto=G(scene,0,0,0);let aw,autoR=.4;
  const autoG=H.glb(auto,'car',{face:'x',s:1.12});
  if(autoG){autoR=.45;aw=['wheel_front_left','wheel_front_right','wheel_rear_left','wheel_rear_right'].map(k=>({set z(a){autoG.spin(k,'x',-a);}}));}
  else{
  const prof=new T.Shape();prof.moveTo(-1.75,.25);prof.lineTo(1.8,.25);prof.quadraticCurveTo(1.95,.3,1.95,.6);prof.lineTo(1.85,.85);prof.quadraticCurveTo(1.2,1.0,.75,1.02);prof.lineTo(.25,1.52);prof.quadraticCurveTo(-.3,1.66,-1.15,1.6);prof.quadraticCurveTo(-1.65,1.5,-1.75,1.1);prof.lineTo(-1.75,.25);
  const bodyG=new T.ExtrudeGeometry(prof,{depth:1.5,bevelEnabled:true,bevelThickness:.12,bevelSize:.1,bevelSegments:3,curveSegments:10});bodyG.translate(0,0,-.75);
  add(auto,bodyG,M(0xdfe8f2,{m:.4,r:.28}),0,0,0);
  const win=new T.Shape();win.moveTo(.68,1.06);win.lineTo(.22,1.47);win.quadraticCurveTo(-.3,1.58,-1.1,1.53);win.quadraticCurveTo(-1.5,1.44,-1.55,1.1);win.lineTo(.68,1.06);
  const wg=new T.ExtrudeGeometry(win,{depth:1.72,bevelEnabled:false});wg.translate(0,0,-.86);add(auto,wg,M(0x22323f,{m:.6,r:.15}),0,0,0,{cast:false});
  [[-1,0xffffff],[1,0xffffff]].forEach(([s])=>{add(auto,box(.08,.12,.32),M(0xfff6d8,{e:0xfff0c0,ei:1}),1.98,.62,s*.5,{cast:false});add(auto,box(.06,.12,.3),M(0xc83a3a,{e:0x801818,ei:.6}),-1.88,.85,s*.55,{cast:false});});
  aw=[[-1.15],[1.2]].flatMap(([x])=>[-1,1].map(s=>{const w=tireWheel(auto,.4);w.position.set(x,.4,s*.82);return w.rotation;}));
  const drv2=person(auto,{cloth:0x3a5a8a,skin:0xd9a77a});drv2.g.position.set(-.2,.32,.3);drv2.g.rotation.y=PI/2;sit(drv2);drv2.g.scale.setScalar(.85);}
  // 6) 화성 탐사 로버
  const rov=G(scene,0,0,0);let headR,rw,rovR=.27;
  const rovG=H.glb(rov,'mars_rover',{face:'x',s:1.05});
  if(rovG){rovR=.32;headR=rovG.p('camera_mast');rw=['front','middle','rear'].flatMap(p=>['left','right'].map(s=>{const k='wheel_'+p+'_'+s;return {set z(a){rovG.spin(k,'x',-a);}};}));}
  else{const wh=M(0xe9e6de,{r:.5,m:.2}),gold=M(0xc9a04a,{m:.9,r:.3});
  add(rov,box(1.5,.42,1.05),wh,0,.92,0);add(rov,box(1.56,.05,1.1),gold,0,.7,0);
  add(rov,cyl(.04,.05,.95,8),wh,.55,1.6,.3);headR=G(rov,.55,2.12,.3);add(headR,box(.32,.2,.22),wh,0,0,0);add(headR,cyl(.05,.05,.05,10),M(0x111111),.17,.02,.05,{rz:-PI/2});add(headR,cyl(.05,.05,.05,10),M(0x111111),.17,.02,-.05,{rz:-PI/2});
  add(rov,cyl(.15,.15,.5,12),M(0x8a8f96,{m:.7,r:.4}),-.85,1.05,0,{rz:.6});
  add(rov,cyl(.24,.24,.04,20),M(0xdadada,{m:.4}),.1,1.25,-.25);rod(rov,[.1,1.14,-.25],[.1,1.25,-.25],.03,wh,6);
  const arm=G(rov,.8,.85,-.4);rod(arm,[0,0,0],[.55,-.15,0],.035,wh,6);rod(arm,[.55,-.15,0],[.75,-.5,0],.03,wh,6);add(arm,box(.14,.14,.14),gold,.75,-.55,0);
  rw=[];[-1,1].forEach(s=>{rod(rov,[-.65,.5,s*.68],[.1,.85,s*.68],.03,wh,6);rod(rov,[.1,.85,s*.68],[.72,.5,s*.68],.03,wh,6);
    [-.65,.05,.72].forEach(x=>{const w=G(rov,x,.28,s*.75);add(w,cyl(.27,.27,.26,18),M(0xb9bcc2,{m:.7,r:.4}),0,0,0,{rx:PI/2});for(let i=0;i<10;i++)add(w,box(.04,.04,.27),M(0x777b80,{m:.7}),Math.cos(i/10*TAU)*.27,Math.sin(i/10*TAU)*.27,0,{rz:i/10*TAU,cast:false});rw.push(w.rotation);});});}
  function update(lt){
    turn.rotation.y=lt*5;if(pwG)pwG.spin('kick_wheel','y',lt*5);
    const cx=4.9+.3*lt;cart.position.set(cx,0,0);cw.forEach(w=>w.z=-cx/cartR);gait(h1,lt,6,.4);
    const chx=12.8+.45*lt;char.position.set(chx,0,0);chw.forEach(w=>w.z=-chx/charR);gait(h2,lt,7.5,.5);
    const k4=19.4+.35*lt;car4.position.set(k4,0,0);c4w.forEach(w=>w.set(k4));gait(h3,lt,6.5,.42);
    const ax=31+.25*Math.max(0,lt-13);auto.position.set(ax,0,-.1);aw.forEach(w=>w.z=-ax/autoR);auto.position.y=Math.sin(lt*9)*.006;
    const rx=41.6+.12*Math.max(0,lt-20);rov.position.set(rx,0,0);rw.forEach(w=>w.z=-rx/rovR);headR.rotation.y=Math.sin(lt*.6)*.5;
    const k=seg(lt,13.6,20.8);bg.copy(skyE).lerp(skyM,k);scene.fog.color.copy(bg);
    L.sun.color.set(k>.5?0xffd6b0:0xfff2da);
  }
  const cam=camKeys([
    [0,[-1.4,2.3,6.4],[.5,.9,-.4]],[3.2,[3.4,2.2,7.2],[5.6,.9,-.2]],[6.4,[6.6,2.2,7.0],[8.4,1.0,0]],
    [7.6,[13.6,2.5,7.4],[15.8,1.0,0]],[10.4,[17.8,2.5,7.8],[20.6,1.1,0]],[13.6,[21.9,2.5,7.6],[24.2,1.2,0]],
    [14.8,[30.0,1.5,5.8],[31.6,.75,0]],[20.4,[33.6,1.9,5.6],[33.2,.7,0]],
    [21.8,[40.2,1.5,4.8],[42.4,.8,0]],[28,[44.6,2.1,4.6],[43.4,.7,0]]]);
  const labels=[
    {at:[.2,1.45,.15],text:'물레 · 그릇 빚기',t0:.6,t1:5.6,cls:'gold'},
    {at:()=>cart.localToWorld(V3(-.15,1.6,.6)),text:'통나무 바퀴 수레',t0:2.8,t1:7.2,cls:'gold'},
    {at:()=>char.localToWorld(V3(-.1,1.5,.72)),text:'가운데를 잘라 낸 바퀴',t0:7.8,t1:11.4,cls:'gold'},
    {at:()=>car4.localToWorld(V3(-.75,2.5,.78)),text:'쇠테를 두른 튼튼한 바퀴',t0:11,t1:14.2,cls:'gold'},
    {at:()=>auto.localToWorld(V3(1.2,1.05,.82)),text:'공기를 채운 고무 타이어',t0:15.2,t1:21,cls:'blue'},
    {at:()=>rov.localToWorld(V3(-.3,1.5,.3)),text:'화성 탐사 로버',t0:22.2,t1:28,cls:'pink'}];
  return {scene,update,cam,labels};
});

/* ---------------- 발명과 발견의 개념 ---------------- */
S3.def('concept',()=>{
  const scene=new T.Scene();sky(scene,[[0,'#0b1430'],[.55,'#2a3a6a'],[.85,'#6a5a80'],[1,'#b08a7a']]);
  scene.fog=new T.Fog(0x2a3a6a,22,60);
  lights(scene,{sky:0xdfe6ff,ground:0x3a3040,hemi:.75,sun:0xffe9cc,si:1.4,dir:[4,12,9],ss:11,fill:0x9fb8ff,fi:.5});
  stars(scene,700,60,{size:.18,upper:true});
  function island(x,top,side){const g=G(scene,x,0,0);add(g,cyl(3.3,3.3,.4,48),M(top,{r:.95}),0,-.2,0);add(g,new T.ConeGeometry(3.25,3.6,48),M(side,{r:1,flat:true}),0,-2.2,0,{rx:PI,cast:false});
    for(let i=0;i<9;i++)rock(g,Math.cos(i*.7)*2.6,-.9-rnd(i)*1.4,Math.sin(i*.7)*2.6,.3+rnd(i*3)*.3,side);return g;}
  const L=island(-4.7,0xd9b88a,0x8a6a4a),R=island(4.7,0x7fae5a,0x6a5040);
  // 발명의 섬
  const bench=G(L,-1.1,0,-1.2);add(bench,box(2.0,.12,.9),M(0x8a5a34),0,.9,0);[[-.9,-.35],[.9,-.35],[-.9,.35],[.9,.35]].forEach(([x,z])=>add(bench,box(.1,.9,.1),M(0x6b4428),x,.45,z));
  add(bench,cyl(.03,.03,.5,8),M(0x6b4428),-.4,1.0,.1,{rz:PI/2});add(bench,box(.12,.12,.25),M(0x55595e,{m:.8,r:.35}),-.62,1.0,.1);
  add(bench,box(.6,.03,.08),M(0x9aa0a6,{m:.8,r:.3}),.3,.97,.15,{ry:.4});add(bench,new T.TorusGeometry(.06,.02,6,12),M(0x9aa0a6,{m:.8}),.62,.98,.03,{rx:PI/2});
  const gears=[[0,0,.62,12,0xc9a04a],[.98,.32,.42,8,0x9aa3ab],[.2,-.95,.36,7,0xb07a45]].map(([x,y,r,n,c])=>{const m=add(L,gearGeo(r,n,.16,r*.2),M(c,{m:.85,r:.3}),1.6+x,1.6+y,-.9);m.userData={r,n};return m;});
  add(L,box(.12,1.6,.12),M(0x6b4428),1.6,.8,-1.0);
  const bulb=G(L,0,3.2,.2);add(bulb,sph(.5,32,20),M(0xfff6d8,{t:true,o:.35,r:.05,e:0xffe8a0,ei:.4}),0,0,0,{cast:false});
  add(bulb,cyl(.22,.18,.35,20),M(0xc9ccd2,{m:.9,r:.3}),0,-.6,0);for(let i=0;i<4;i++)add(bulb,new T.TorusGeometry(.2,.025,6,20),M(0xa8acb2,{m:.9,r:.3}),0,-.5-i*.08,0,{rx:PI/2});
  const fil=add(bulb,new T.TorusKnotGeometry(.1,.015,40,6,2,5),M(0xffd27a,{e:0xffb030,ei:3}),0,.02,0,{cast:false});
  const bglow=glow(bulb,0xffd890,3.2,0,0,0,.7);const blight=new T.PointLight(0xffd090,1.5,9,1.5);bulb.add(blight);
  const bp=canvasTex(512,360,(c,w,h)=>{c.fillStyle='#1d4f8a';c.fillRect(0,0,w,h);c.strokeStyle='#9cc7f0';c.lineWidth=1;for(let x=0;x<w;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}for(let y=0;y<h;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
    c.strokeStyle='#eaf4ff';c.lineWidth=4;c.strokeRect(120,120,260,110);c.beginPath();c.arc(170,250,42,0,TAU);c.stroke();c.beginPath();c.arc(330,250,42,0,TAU);c.stroke();c.beginPath();c.moveTo(380,160);c.lineTo(470,110);c.stroke();
    c.fillStyle='#eaf4ff';c.font='bold 30px sans-serif';c.fillText('NEW CART  v.2',120,80);});
  const bpm=add(L,new T.PlaneGeometry(1.5,1.05),M(0xffffff,{map:bp,r:.8,side:T.DoubleSide}),-.4,.75,1.6,{rx:-.5,ry:.3});
  add(L,box(1.5,.05,.05),M(0x6b4428),-.4,.33,1.84,{ry:.3});
  const mini=G(L,1.6,0,1.3);add(mini,box(1.0,.35,.6),M(0xd9584a,{r:.6}),0,.45,0);
  const mw=[[-.33,.38],[.33,.38],[-.33,-.38],[.33,-.38]].map(([x,z])=>{const w=solidWheel(mini,.2,.08,{c:0x3a3a3a});w.position.set(x,.2,z);return w;});
  // 발견의 섬
  const tr=tree(R,1.2,-1.4,1.25,'round',{leaf:0x4f8a3f,leaf2:0x6aa04a});
  const apples=[[.4,2.0,.6],[-.5,2.2,.5],[.3,2.6,-.4],[-.2,1.8,-.6]].map(([x,y,z])=>add(tr,sph(.1,10,8),M(0xd23a2a,{r:.5}),x,y,z));
  const fall=add(R,sph(.13,12,10),M(0xd23a2a,{r:.5}),.55,0,-.75);
  const crystal=G(R,-1.6,0,-.6);rock(crystal,0,.2,0,.8,0x7a7468);
  const cr=[[0,.9,0,.35],[.35,.7,.2,.25],[-.3,.75,.15,.22],[.1,.65,-.35,.2]].map(([x,y,z,s],i)=>add(crystal,new T.OctahedronGeometry(s,0),M(0x8fe6ff,{e:0x3fb6e6,ei:.9,r:.15,m:.1,t:true,o:.9}),x,y,z,{s:[.7,1.6,.7],rz:(i-1.5)*.25}));
  const cglow=glow(crystal,0x7fdcff,2.4,0,.9,0,.5);
  const leaf=G(R,-.2,0,1.5);add(leaf,cyl(.02,.03,.6,6),M(0x4f7a2f),0,.3,0);
  [0,1,2,3,4].forEach(i=>add(leaf,sph(.28,12,8),M(i%2?0x6aa04a:0x5a9040,{r:.8}),Math.cos(i*1.25)*.3,.62,Math.sin(i*1.25)*.3,{s:[1,.18,.55],ry:-i*1.25}));
  for(let i=0;i<8;i++){const f=G(R,-2.2+rnd(i)*4.4,0,.2+rnd(i*3)*2.4);add(f,cyl(.015,.015,.35,5),M(0x4f7a2f),0,.17,0);add(f,sph(.07,8,6),M([0xf2d04a,0xffffff,0xe98ab0][i%3],{r:.6}),0,.36,0);}
  const mag=H.magnifier(R,.42);mag.position.set(-.2,1.5,1.5);mag.rotation.set(-.9,0,.3);
  grass(R,{x0:-3,x1:3,z0:-3,z1:3,n:900,avoid:(x,z)=>x*x+z*z>8.8});
  const sparks=G(R,0,0,0);const sp=[];for(let i=0;i<14;i++)sp.push(glow(sparks,0xfff0c0,.35,-2.5+rnd(i)*5,3+rnd(i*2)*2.5,-2+rnd(i*3)*3,.8));
  // 서로 영향: 두 섬 사이 빛의 흐름
  const flow=G(scene,0,0,0);const dots=[];
  for(let i=0;i<26;i++){const up=i<13;dots.push({m:glow(flow,up?0xffcf7a:0x7fdcff,.55,0,0,0,.95),up,o:(i%13)/13});}
  function arc(u,up){const a=V3(-3.2,up?3.6:1.6,.6),b=V3(3.2,up?3.6:1.6,.6),c=V3(0,up?6.2:-.2,1.2);if(!up)u=1-u;const p=a.clone().multiplyScalar((1-u)*(1-u)).add(c.clone().multiplyScalar(2*u*(1-u))).add(b.clone().multiplyScalar(u*u));return p;}
  function update(lt){
    L.position.y=Math.sin(lt*.6)*.08;R.position.y=Math.sin(lt*.6+1.4)*.08;
    gears.forEach(g=>{const d=g.userData;g.rotation.z=(g===gears[0]?1:-1)*lt*.8*12/d.n;});
    fil.material.emissiveIntensity=2.6+Math.sin(lt*4)*.5;bulb.position.y=3.2+Math.sin(lt*1.1)*.12;bulb.rotation.y=lt*.3;
    mw.forEach(w=>w.rotation.z=-lt*2);mini.position.x=1.6+Math.sin(lt*.8)*.15;
    const ft=(lt%3.2)/3.2;fall.position.set(.55,lerp(3.1,.14,Math.min(1,ft*ft*2.6)),-.75);fall.visible=lt>8;
    mag.position.y=1.5+Math.sin(lt*1.3)*.1;mag.rotation.z=.3+Math.sin(lt*.7)*.15;
    cr.forEach((c,i)=>c.material.emissiveIntensity=.7+.4*Math.sin(lt*2+i));cglow.material.opacity=.35+.15*Math.sin(lt*2);
    sp.forEach((s,i)=>s.material.opacity=.3+.5*Math.max(0,Math.sin(lt*2+i*1.7)));
    const fk=seg(lt,16.2,17.2);flow.visible=fk>0;dots.forEach(d=>{const u=(lt*.28+d.o)%1;d.m.position.copy(arc(u,d.up));d.m.material.opacity=.95*fk*Math.sin(PI*u);});
  }
  const cam=camKeys([[0,[-5.0,3.9,10.4],[-4.6,1.7,0]],[7.4,[-4.2,3.5,9.4],[-4.6,1.8,0]],[8.5,[4.0,3.6,10.0],[4.6,1.6,0]],[15.6,[5.0,3.2,9.0],[4.6,1.7,0]],[16.8,[0,4.4,16.5],[0,1.6,0]],[24,[0,3.8,14.6],[0,1.7,0]]]);
  const labels=[
    {at:()=>L.localToWorld(V3(0,4.6,.2)),text:'발명',t0:.3,t1:24,cls:'big gold'},
    {at:()=>R.localToWorld(V3(0,4.6,.2)),text:'발견',t0:8.3,t1:24,cls:'big blue'},
    {at:()=>L.localToWorld(V3(1.6,.95,1.3)),text:'새로운 물건',t0:2,t1:8,cls:'gold'},
    {at:()=>L.localToWorld(V3(-.4,1.3,1.6)),text:'새로운 방법',t0:3,t1:8,cls:'gold'},
    {at:()=>R.localToWorld(V3(.55,3.2,-.75)),text:'자연 현상',t0:10,t1:16,cls:'blue'},
    {at:()=>R.localToWorld(V3(-1.6,1.9,-.6)),text:'숨은 사실',t0:11,t1:16,cls:'blue'},
    {at:[0,5.4,1],text:'발명의 결과가 발견을 돕고',t0:17.4,t1:24,cls:'gold'},
    {at:[0,.6,1],text:'발견한 사실로 새 발명을',t0:18.4,t1:24,cls:'blue'}];
  return {scene,update,cam,labels};
});
})();
