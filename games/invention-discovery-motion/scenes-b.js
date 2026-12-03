/* 발명과 발견 · 장면 B: 갈릴레이의 방, 목성과 네 위성, 도꼬마리 들판, 붙임띠 */
(function(){
'use strict';
if(!window.S3||!S3.ok)return;
const H=S3.H,{T,PI,TAU,clamp,seg,lerp,eo,eio,eback,rnd,V3,tiny,LIN,M,B,add,G,box,cyl,sph,rod,setRod,lights,canvasTex,sky,stars,grass,tree,rock,bush,cloud,lathe,gearGeo,person,sit,camKeys,plane,ground,glow,pop}=H;

/* ---------------- 갈릴레이의 방 ---------------- */
S3.def('galileo',()=>{
  const scene=new T.Scene();scene.background=new T.Color(0x0b1220);
  lights(scene,{sky:0x9fb4e0,ground:0x2a1e14,hemi:.45,sun:0xa8c0ff,si:.75,dir:[1,8,-10],ss:9,fill:0xffc890,fi:.35});
  const key=new T.DirectionalLight(0xffd6a6,.65);key.position.set(6,6,6);scene.add(key);
  const wallM=M(0x8a6f55,{r:.95}),frameM=M(0x4a3020,{r:.7});
  // 바닥과 벽
  add(scene,box(18,.2,12),M(0x6b4a30,{r:.85}),0,-.1,0,{cast:false});
  for(let i=0;i<20;i++)add(scene,box(.02,.005,12),M(0x4a3220),-9+i*.9,.002,0,{cast:false});
  const wz=-4;
  add(scene,box(7.5,9,.4),wallM,-5.25,4.5,wz);add(scene,box(6.5,9,.4),wallM,5.75,4.5,wz);
  add(scene,box(4,1.6,.4),wallM,.5,.8,wz);add(scene,box(4,3.6,.4),wallM,.5,7.2,wz);
  [[-1.5,3.5,.3,3.9],[2.5,3.5,.3,3.9],[.5,1.6,4.3,.3],[.5,5.4,4.3,.3],[.5,3.5,.08,3.8],[.5,3.5,4,.08]].forEach(([x,y,w,h])=>add(scene,box(w,h,.5),frameM,x,y,wz+.05));
  add(scene,box(.4,9,12),wallM,-9,4.5,2);
  // 밤하늘
  const nightTex=canvasTex(1024,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#050b1c');g.addColorStop(.75,'#102446');g.addColorStop(1,'#1c3358');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<700;i++){c.fillStyle=`rgba(255,255,255,${.25+rnd(i)*.75})`;c.beginPath();c.arc(rnd(i*7)*w,rnd(i*11)*h*.92,rnd(i*3)*1.5+.3,0,TAU);c.fill();}});
  plane(scene,60,30,B(0xffffff,{map:nightTex}),0,8,-30);
  const JP=V3(1.0,4.6,-26);
  const jup=add(scene,sph(.5,32,20),M(0xffffff,{map:H.jupiterTex(),e:0x7a6a50,ei:.6}),JP.x,JP.y,JP.z,{cast:false});
  const jg=glow(scene,0xfff0d0,2.8,JP.x,JP.y,JP.z-.3,.4);
  const dots=[-1.4,-.8,.9,1.6].map(x=>add(scene,sph(.09,10,8),B(0xfff6e0),JP.x+x,JP.y+(rnd(x)-.5)*.06,JP.z,{cast:false}));
  // 망원경
  const tp=H.tripod(scene,1.75,{wood:0x8a5a30});tp.position.set(.6,0,-1.2);
  const piv=G(scene,.6,1.82,-1.2,{s:1.55});const aim=JP.clone().sub(piv.position);
  piv.rotation.set(0,Math.atan2(-aim.z,aim.x),Math.atan2(aim.y,Math.hypot(aim.x,aim.z)));
  const scope=H.telescope(piv,{body:0x5a3a22});scope.position.x=-1.3;
  // 렌즈 분해 그림
  const lensG=G(scene,0,0,0);
  const objL=G(lensG,0,0,0);H.lens(objL,.5,true).rotation.z=PI/2;
  const eyeL=G(lensG,0,0,0);H.lens(eyeL,.3,false).rotation.z=PI/2;
  const rayM=B(0xffe9a8,{t:true,o:.7,add:true,dw:false});
  const rays=[0,1,2].map(i=>add(lensG,cyl(.012,.012,1,6),rayM,0,0,0,{cast:false}));
  // 책상
  const desk=G(scene,-4.2,0,-1.4);
  add(desk,box(3.6,.12,1.6),M(0x7a4a2a,{r:.7}),0,1.5,0);[[-1.65,-.65],[1.65,-.65],[-1.65,.65],[1.65,.65]].forEach(([x,z])=>add(desk,box(.14,1.5,.14),M(0x5a3a22),x,.75,z));
  const cd=H.candle(desk,1.1,1.56,.2,1.1);
  H.bookStack(desk,-1.2,1.56,-.25,4);
  const note=canvasTex(512,340,(c,w,h)=>{c.fillStyle='#ecdfbf';c.fillRect(0,0,w,h);c.fillStyle='#2b2418';c.strokeStyle='#2b2418';c.lineWidth=2.5;c.font='italic 24px serif';
    ['Ian. 7','Ian. 8','Ian. 10','Ian. 11'].forEach((s,i)=>{const y=50+i*78;c.fillText(s,24,y+8);c.beginPath();c.arc(300,y,12,0,TAU);c.stroke();
      [[-70,-35,45],[25,55,85],[-60,50],[-80,-45,40]][i].forEach(x=>{c.font='26px serif';c.fillText('*',300+x*1.3-7,y+10);});c.font='italic 24px serif';});});
  add(desk,new T.PlaneGeometry(1.2,.8),M(0xffffff,{map:note,r:.9}),-.05,1.565,.2,{rx:-PI/2,cast:false});
  add(desk,cyl(.07,.09,.14,12),M(0x1a1a20,{r:.3}),.55,1.63,-.35);rod(desk,[.55,1.66,-.35],[.8,2.25,-.2],.012,M(0xf2efe6),5);
  const globe=G(desk,.2,1.56,-.45);add(globe,cyl(.12,.16,.08,16),frameM,0,.04,0);
  const gT=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#d8c79a';c.fillRect(0,0,w,h);c.fillStyle='#8a6a3a';for(let i=0;i<14;i++){c.beginPath();c.ellipse(rnd(i)*w,rnd(i*3)*h,10+rnd(i*5)*28,6+rnd(i*7)*18,0,0,TAU);c.fill();}});
  const gs=add(globe,sph(.28,24,16),M(0xffffff,{map:gT,r:.6}),0,.42,0);add(globe,new T.TorusGeometry(.33,.012,6,32),M(0xc99a52,{m:.8,r:.3}),0,.42,0,{ry:PI/2});
  // 의자, 책장, 걸린 옷
  const chair=G(scene,-4.0,0,.2,{ry:.3});add(chair,box(.8,.08,.8),frameM,0,.9,0);add(chair,box(.8,1.0,.08),frameM,0,1.4,-.38);[[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35]].forEach(([x,z])=>add(chair,box(.07,.9,.07),frameM,x,.45,z));
  const shelf=G(scene,-8.6,0,1.2,{ry:PI/2});add(shelf,box(3.2,4.2,.6),M(0x5a3a22),0,2.1,0);
  for(let r=0;r<4;r++)for(let i=0;i<9;i++)H.book(shelf,-1.4+i*.33+rnd(i+r)*.05,.35+r*1.0,.05,.26,.62+rnd(i*r+1)*.2,.45,[0x7a3b2a,0x2f5f6b,0x8a6a2f,0x3f4f7a,0x6b3b5a][(i+r)%5],{ry:PI/2});
  if(!H.glb(scene,'person_galileo',{x:-.3,z:.75,ry:.95})){
  const gal=person(scene,{cloth:0x2a2230,coat:true,beard:true,hair:0x5a4a3a,skin:0xe0b090,pants:0x2a2230});
  gal.g.position.set(-.3,0,.75);gal.g.rotation.y=.95;gal.torso.rotation.x=.12;gal.head.rotation.x=-.15;gal.armR.rotation.set(-1.25,0,-.25);gal.armL.rotation.set(-.9,0,.4);}
  function update(lt){
    cd.flick(lt);jup.rotation.y=lt*.2;gs.rotation.y=lt*.3;
    const k=eo(seg(lt,.8,2.2))*(1-eio(seg(lt,6.4,7.2)));lensG.visible=k>.01;
    const base=piv.localToWorld(V3(-1.3+1.6,0,0));
    const ax=piv.localToWorld(V3(1,0,0)).sub(piv.localToWorld(V3(0,0,0))).normalize();
    const off=V3(.2,1.15,.5).multiplyScalar(k);
    objL.position.copy(piv.localToWorld(V3(-1.3+2.75,0,0))).add(off).add(ax.clone().multiplyScalar(.6*k));
    eyeL.position.copy(piv.localToWorld(V3(-1.3+.1,0,0))).add(off).add(ax.clone().multiplyScalar(-.5*k));
    [objL,eyeL].forEach(l=>{l.quaternion.setFromUnitVectors(V3(1,0,0),ax);l.scale.setScalar(Math.max(tiny,k)*1.05);});
    rays.forEach((r,i)=>{const o=(i-1)*.28*k,a=objL.position.clone().add(V3(0,o,0)).add(ax.clone().multiplyScalar(3)),b=objL.position.clone().add(V3(0,o*.6,0)),c=eyeL.position.clone().add(V3(0,o*.15,0));setRod(r,a,c);r.material.opacity=.55*k;});
    const g2=seg(lt,8.2,10.5);dots.forEach((d,i)=>{d.scale.setScalar(1+g2*1.2);});jg.material.opacity=.35+.25*g2+.08*Math.sin(lt*3);
  }
  const cam=camKeys([[0,[5.6,3.0,5.4],[-.9,2.2,-1.6]],[7,[4.6,2.8,4.2],[-.4,2.4,-1.8]],[8.2,[2.2,2.3,3.0],[.9,3.8,-14],30],[14,[1.3,2.6,1.2],[1.0,4.4,-24],17]],{sway:.04});
  const labels=[
    {at:()=>objL.position.clone().add(V3(0,.75,0)),text:'볼록 렌즈',t0:2,t1:6.6,cls:'gold'},
    {at:()=>eyeL.position.clone().add(V3(0,.5,0)),text:'오목 렌즈',t0:2.6,t1:6.6,cls:'gold'},
    {at:()=>piv.localToWorld(V3(1.2,.25,0)),text:'갈릴레이의 망원경',t0:.6,t1:6.6,cls:'gold'},
    {at:()=>JP.clone().add(V3(0,.75,0)),text:'목성',t0:9.4,t1:14,cls:'blue'},
    {at:()=>JP.clone().add(V3(1.6,-.45,0)),text:'작은 빛들',t0:10.4,t1:14,cls:'blue'}];
  return {scene,update,cam,labels};
});

/* ---------------- 목성과 네 위성 ---------------- */
S3.def('jupiter',()=>{
  const scene=new T.Scene();scene.background=new T.Color(0x02040a);
  scene.add(new T.AmbientLight(0x30364a,.55));
  const sun=new T.DirectionalLight(0xfff4e0,1.7);sun.position.set(-30,8,18);scene.add(sun);
  stars(scene,2600,140,{size:.35});
  const mw=canvasTex(1024,256,(c,w,h)=>{for(let i=0;i<1800;i++){const x=rnd(i)*w,y=h/2+(rnd(i*3)-.5)*h*.7*rnd(i*5);c.fillStyle=`rgba(${180+rnd(i*7)*70|0},${180+rnd(i*9)*60|0},255,${.05+rnd(i*2)*.12})`;c.beginPath();c.arc(x,y,rnd(i*4)*6+1,0,TAU);c.fill();}});
  add(scene,new T.PlaneGeometry(260,65),B(0xffffff,{map:mw,t:true,o:.7,dw:false,add:true}),0,10,-110,{rz:.35,cast:false});
  const J=add(scene,sph(3,64,40),M(0xffffff,{map:H.jupiterTex(),r:.85}),0,0,0,{cast:false});J.rotation.z=.05;
  glow(scene,0xffe8c8,10,0,0,-1,.12);
  const MO=[['이오',5.2,.26,0xe8d06a,1.77,.4],['유로파',6.9,.23,0xe6dccb,3.55,2.4],['가니메데',9.0,.36,0xa89a86,7.15,4.1],['칼리스토',11.6,.33,0x6b6158,16.7,5.6]];
  const moons=MO.map(([n,r,s,c,p,a0])=>{const m=add(scene,sph(s,28,18),M(c,{r:.9}),0,0,0,{cast:false});const ring=add(scene,new T.TorusGeometry(r,.025,6,160),B(0x8fc6ef,{t:true,o:0,dw:false}),0,0,0,{rx:PI/2,cast:false});return {m,ring,r,p,a0,n};});
  const ang=(mo,day)=>mo.a0+TAU*day/mo.p;
  // 갈릴레이 관측 기록(4일)
  const rows=[0,1,2,3].map(d=>{
    const tex=canvasTex(640,120,(c,w,h)=>{c.fillStyle='#efe4c8';c.fillRect(0,0,w,h);c.strokeStyle='#c8b892';c.strokeRect(4,4,w-8,h-8);
      c.fillStyle='#3a2e1e';c.font='bold 30px "Malgun Gothic",sans-serif';c.fillText((d+1)+'일째',22,72);
      c.strokeStyle='#2b2418';c.lineWidth=3;c.beginPath();c.arc(390,60,14,0,TAU);c.stroke();
      MO.forEach((mo,i)=>{const x=Math.cos(ang(moons[i],d*1.0))*mo[1];c.font='30px serif';c.fillText('*',390+x*17-8,72);});});
    const p=add(scene,new T.PlaneGeometry(4.6,.86),M(0xffffff,{map:tex,r:.9,e:0x30281c,ei:.2}),0,0,0,{cast:false});return p;});
  function update(lt){
    J.rotation.y=lt*.12;
    const day=lt*.5;
    moons.forEach(mo=>{const a=ang(mo,day);mo.m.position.set(Math.cos(a)*mo.r,0,-Math.sin(a)*mo.r);mo.m.rotation.y=lt*.3;});
    const ok=seg(lt,8.6,10.2);moons.forEach(mo=>mo.ring.material.opacity=.45*ok);
    const out=eio(seg(lt,7.6,8.8));
    rows.forEach((r,i)=>{const k=eback(seg(lt,.8+i*1.6,1.4+i*1.6))*(1-out);pop(r,k);r.position.set(9.6,-1.2-i*1.0,7.5);r.rotation.set(0,-.25,0);});
  }
  const cam=camKeys([[0,[3.5,.35,27],[3.2,-.6,0]],[8,[2.2,.5,25],[2.4,-.6,0]],[9.4,[0,10,23],[0,-.4,0]],[16,[-5,8.5,19],[0,-.6,0]]],{sway:.08});
  const labels=[
    ...moons.map((mo,i)=>({at:()=>mo.m.position.clone().add(V3(0,mo.m.geometry.parameters.radius+.25,0)),text:mo.n,t0:9.6+i*.4,t1:16,cls:'blue'})),
    {at:[0,3.5,0],text:'목성',t0:9.2,t1:16,cls:'gold'},
    {at:[9.4,-.4,7.5],text:'갈릴레이의 관측 기록',t0:1.2,t1:7.8,cls:'gold'}];
  return {scene,update,cam,labels};
});

/* ---------------- 도꼬마리 들판 + 갈고리 확대 ---------------- */
function hookGeo(len,r){
  const c=new T.CatmullRomCurve3([V3(0,0,0),V3(0,len*.6,0),V3(0,len*.9,0),V3(len*.08,len*1.02,0),V3(len*.2,len*1.0,0),V3(len*.25,len*.9,0)]);
  return new T.TubeGeometry(c,24,r,6,false);
}
S3.def('burr',()=>{
  const scene=new T.Scene();const bgA=LIN(0xa9d2ee),bgB=LIN(0x0f2a2e),bg=new T.Color();scene.background=bg;scene.fog=new T.Fog(0xa9d2ee,22,60);
  lights(scene,{sky:0xeaf6ff,ground:0x4a5a2a,hemi:.85,sun:0xfff0d0,si:1.4,dir:[7,12,6],ss:10,fill:0xbfd8ff});
  ground(scene,90,90,0x7aa04c,{z:-20});
  add(scene,box(40,.02,1.6),M(0xb89a6a,{r:1}),0,.01,-.2,{ry:.25,cast:false});
  grass(scene,{x0:-14,x1:14,z0:-16,z1:6,n:6000,h:.42,avoid:(x,z)=>Math.abs(z+.2-x*.25*0)<.0});
  for(let i=0;i<22;i++)tree(scene,-16+i*1.6+rnd(i)*1.2,-7-rnd(i*3)*10,.9+rnd(i*7)*.6,rnd(i*5)>.55?'pine':'round');
  [[-8,7,-16,1.6],[6,8,-20,2],[14,7.5,-14,1.3]].forEach(([x,y,z,s])=>cloud(scene,x,y,z,s));
  // 울타리
  for(let i=0;i<9;i++){add(scene,box(.14,1.2,.14),M(0x8a6a4a),-6+i*1.5,.6,-2.6);}
  [.5,.95].forEach(y=>add(scene,box(12.2,.08,.06),M(0x9a7a5a),0,y,-2.6));
  // 도꼬마리 풀
  const burrList=[];
  function plant(x,z,s){const g=G(scene,x,0,z,{s});const st=M(0x5f7a35,{r:.85});rod(g,[0,0,0],[0,1.1,0],.03,st,6);
    for(let i=0;i<4;i++){const a=i*1.6+rnd(x+i);add(g,sph(.32,12,8),M(i%2?0x5f8f3a:0x4f7f30,{r:.85}),Math.cos(a)*.3,.5+i*.15,Math.sin(a)*.3,{s:[1,.12,.7],ry:-a,rz:.3});}
    for(let i=0;i<6;i++){const b=H.burrBall(g,.07,{n:30,c:0x9a7a3a,sc:0xb8955a});b.position.set((rnd(x*i+1)-.5)*.35,.75+rnd(i+z)*.4,(rnd(i*z+2)-.5)*.35);burrList.push(b);}
    return g;}
  [[-4.4,-1.2,1.1],[-3.6,-1.9,.9],[3.8,-1.5,1.2],[4.6,-.9,1],[-5.5,.6,.8],[5.7,.4,.9]].forEach(a=>plant(...a));
  // 울타리에 걸린 외투(열매가 붙음)
  const coat=G(scene,1.6,0,-2.45);const cl=M(0x3f5a7a,{r:.9});
  add(coat,box(.9,1.0,.22),cl,0,.85,.1);[-1,1].forEach(s=>add(coat,cyl(.1,.12,.85,10),cl,s*.55,.75,.1,{rz:s*.15}));add(coat,box(.34,.14,.24),cl,0,1.4,.1);
  [[-.2,.9],[.15,.6],[.3,1.1],[-.35,.5],[.05,1.2],[.5,.4],[-.55,.9]].forEach(([x,y],i)=>{const b=H.burrBall(coat,.065,{n:28,c:0x9a7a3a,sc:0xb8955a});b.position.set(x,y,.24);});
  // 개(털에 열매)
  const dog=H.dog(scene,{c:0xd8a868});dog.g.position.set(-1.3,0,.4);dog.g.rotation.y=.5;
  if(!dog.glb){dog.legs[2].rotation.z=dog.legs[3].rotation.z=.9;dog.g.rotation.z=.12;dog.g.position.y=-.06;}
  (dog.glb?[[-.15,.8,.2],[.15,.82,-.2],[-.35,.74,.2],[.3,.84,.08],[.0,.86,-.18],[-.4,.76,-.16]]:[[-.1,.86,.25],[.2,.8,-.25],[-.35,.72,.24],[.35,.95,.1],[.0,.98,-.2],[-.45,.85,-.18],[.55,.92,.18]]).forEach(([x,y,z])=>{const b=H.burrBall(dog.glb?scene:dog.g,.06,{n:26,c:0x9a7a3a,sc:0xb8955a});if(dog.glb)dog.g.add(b);b.position.set(x,y,z);if(dog.glb)b.scale.setScalar(1/dog.g.scale.x);});
  // 드 메스트랄
  let man=null,handBurr;const dmG=H.glb(scene,'person_demestral',{x:.4,z:-.9,ry:-.6});
  if(dmG){handBurr=H.burrBall(dmG.g,.07,{n:28,c:0x9a7a3a,sc:0xb8955a});handBurr.position.set(.02,1.05,.78);}
  else{man=person(scene,{cloth:0x7a5a3a,pants:0x3b3a46,hat:'cap',capc:0x4a4a42,skin:0xe2b48a});man.g.position.set(.4,0,-.9);man.g.rotation.y=-.6;
  man.torso.rotation.x=.35;man.head.rotation.x=.25;man.armR.rotation.set(-1.0,0,.2);man.armL.rotation.set(-.6,0,-.3);
  handBurr=H.burrBall(man.armR,.07,{n:28,c:0x9a7a3a,sc:0xb8955a});handBurr.position.set(0,-.68,.05);}
  // ---- 확대 장면 (x=80) ----
  const mac=G(scene,80,0,0);
  const cloth=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#3f5a7a';c.fillRect(0,0,w,h);for(let i=0;i<w;i+=16){c.fillStyle=i%32?'#4a6888':'#35506e';c.fillRect(i,0,8,h);c.fillRect(0,i,w,7);}});
  cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(4,4);
  add(mac,new T.PlaneGeometry(26,18),M(0xffffff,{map:cloth,r:.95}),0,0,0,{rx:-PI/2,cast:false});
  const loopG=new T.TorusGeometry(.42,.045,6,24,PI*1.25);loopG.rotateZ(-PI*.125);
  const nL=170,loops=new T.InstancedMesh(loopG,M(0x8fb0d0,{r:.8}),nL);loops.castShadow=true;const d=new T.Object3D();
  for(let i=0;i<nL;i++){d.position.set(-10+rnd(i*1.3)*20,.0,-7+rnd(i*2.1)*12);d.rotation.set(0,rnd(i*3.7)*PI,0);d.scale.setScalar(.8+rnd(i*5)*.5);d.updateMatrix();loops.setMatrixAt(i,d.matrix);}
  mac.add(loops);
  const body=add(mac,sph(5,48,32),M(0x9a7a3a,{r:.85}),0,7.2,-1,{cast:true});
  const nH=120,stemG=new T.ConeGeometry(.12,2.2,8);stemG.translate(0,1.1,0);
  const hk=hookGeo(1.1,.055);hk.translate(0,1.9,0);
  const stems=new T.InstancedMesh(stemG,M(0xc9a868,{r:.7}),nH),hooks=new T.InstancedMesh(hk,M(0xe0c088,{r:.6}),nH);stems.castShadow=hooks.castShadow=true;
  const up=V3(0,1,0),cen=V3(0,7.2,-1);let k=0;
  for(let i=0;i<nH*3&&k<nH;i++){const y=-1+2*rnd(i*1.9),a=rnd(i*4.3)*TAU,rr=Math.sqrt(1-y*y);const dir=V3(rr*Math.cos(a),y,rr*Math.sin(a));if(dir.y>-.35)continue;
    d.position.copy(cen).add(dir.clone().multiplyScalar(4.95));d.quaternion.setFromUnitVectors(up,dir);d.rotateY(rnd(i)*TAU);d.scale.setScalar(1);d.updateMatrix();stems.setMatrixAt(k,d.matrix);hooks.setMatrixAt(k,d.matrix);k++;}
  stems.count=hooks.count=k;mac.add(stems);mac.add(hooks);
  const focus=glow(mac,0xfff2c0,4,0,1.2,1,.25);
  function update(lt){
    if(dog.glb)dog.glb.anim('tail_wag',lt);else{dog.tail.rotation.z=.8+Math.sin(lt*8)*.35;dog.head.rotation.y=Math.sin(lt*.8)*.3;}
    if(man)man.armR.rotation.x=-1.0+Math.sin(lt*.9)*.08;handBurr.rotation.y=lt;
    burrList.forEach((b,i)=>b.rotation.y=Math.sin(lt*.8+i)*.2);
    const mk=seg(lt,7.0,7.4);bg.copy(bgA).lerp(bgB,mk);scene.fog.color.copy(bg);scene.fog.near=lerp(22,8,mk);scene.fog.far=lerp(60,34,mk);
    mac.position.y=0;body.rotation.y=lt*.02;
  }
  const cam=camKeys([[0,[2.6,2.0,5.6],[-.2,.85,-.8]],[6.9,[1.2,1.6,4.2],[-.4,.9,-.9]],[7.0,[88,2.6,12],[80,2.0,-1]],[15,[84,1.5,7.6],[80,1.6,-1]]],{sway:.05});
  const labels=[
    {at:()=>dog.g.localToWorld(V3(.1,1.15,0)),text:'개의 털에 붙은 열매',t0:1.2,t1:6.9,cls:'green'},
    {at:[1.6,1.6,-2.3],text:'옷에 붙은 열매',t0:2.2,t1:6.9,cls:'green'},
    {at:[-4.4,1.6,-1.2],text:'도꼬마리',t0:3.2,t1:6.9,cls:'green'},
    {at:[80.6,3.4,1.6],text:'끝이 굽은 갈고리',t0:8.4,t1:15,cls:'gold'},
    {at:[77.2,.7,3.2],text:'섬유의 고리',t0:9.4,t1:15,cls:'blue'}];
  return {scene,update,cam,labels};
});

/* ---------------- 붙임띠의 발명 ---------------- */
S3.def('velcro',()=>{
  const scene=new T.Scene();sky(scene,[[0,'#1a2430'],[.6,'#2c3a46'],[1,'#4a4a52']]);
  lights(scene,{sky:0xf4f0ff,ground:0x3a3430,hemi:.75,sun:0xfff2e0,si:1.5,dir:[5,11,8],ss:9,fill:0xa8c8ff,fi:.6});
  const rim=new T.DirectionalLight(0xffc890,.6);rim.position.set(-6,4,-8);scene.add(rim);
  add(scene,cyl(9,9.4,.4,64),M(0x30363e,{r:.6,m:.2}),0,-.2,0,{cast:false});
  add(scene,new T.TorusGeometry(9,.05,6,96),M(0xe9b487,{e:0xe9b487,ei:.8}),0,.01,0,{rx:PI/2,cast:false});
  // 고리 띠(아래)
  const W=6,N=12,SW=W/N,D=1.6;
  const lower=G(scene,0,0,0);add(lower,box(W+.2,.6,D+.3),M(0x4a525a,{r:.5,m:.3}),0,.3,0);add(lower,box(W,.08,D),M(0xa8b0b8,{r:1}),0,.64,0);
  const lg=new T.TorusGeometry(.1,.016,5,14,PI*1.3);lg.rotateZ(-PI*.15);
  const nl=520,lm=new T.InstancedMesh(lg,M(0xc8d0d8,{r:.9}),nl);const d=new T.Object3D();
  for(let i=0;i<nl;i++){d.position.set(-W/2+.06+rnd(i*1.1)*(W-.12),.68,-D/2+.06+rnd(i*2.3)*(D-.12));d.rotation.set(0,rnd(i*3.1)*PI,0);d.updateMatrix();lm.setMatrixAt(i,d.matrix);}lower.add(lm);
  // 갈고리 띠(위): 마디를 이어 붙여 말려 올라가게
  const hg=hookGeo(.26,.017);hg.rotateX(PI);
  const segs=[];let parent=scene;
  for(let i=0;i<N;i++){const s=G(parent,i?SW:-W/2,0,0);const inner=G(s,SW/2,0,0);add(inner,box(SW*1.01,.08,D),M(0x2c5aa0,{r:.85}),0,.04,0);
    const hm=new T.InstancedMesh(hg,M(0x6a90d0,{r:.7}),40);for(let j=0;j<40;j++){d.position.set((rnd(i*40+j)-.5)*SW*.9,0,-D/2+.08+rnd(j*7+i)*(D-.16));d.rotation.set(0,rnd(j*3+i)*TAU,0);d.updateMatrix();hm.setMatrixAt(j,d.matrix);}
    inner.add(hm);if(i===N-1)add(inner,box(.12,.3,D*.8),M(0x2c5aa0,{r:.85}),SW/2,.15,0);segs.push(s);parent=s;}
  const top=segs[0];
  // 제품들
  const prod=G(scene,0,0,0);
  const shoe=G(prod,-4.6,0,-2.4,{ry:.5,s:1.25});
  if(H.glb(shoe,'sneaker_velcro',{face:'x',s:.95}));else{const sole=new T.Shape();sole.moveTo(-.9,-.3);sole.quadraticCurveTo(-1.05,0,-.9,.3);sole.lineTo(.6,.36);sole.quadraticCurveTo(1.1,.3,1.1,0);sole.quadraticCurveTo(1.1,-.3,.6,-.34);sole.lineTo(-.9,-.3);
  const sg=new T.ExtrudeGeometry(sole,{depth:.16,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2});sg.rotateX(-PI/2);
  add(shoe,sg,M(0xf2f2ee,{r:.7}),0,0,0);add(shoe,sph(.6,24,16,0,TAU,0,PI/2),M(0xd9483a,{r:.6}),-.15,.16,0,{s:[1.55,.85,.6]});add(shoe,sph(.3,16,12),M(0xf2f2ee,{r:.6}),.65,.18,0,{s:[1.2,.6,1.05]});
  add(shoe,cyl(.3,.32,.25,20),M(0xb83a2e,{r:.6}),-.5,.55,0,{s:[1,1,.9]});
  [-.15,.25].forEach(x=>{add(shoe,box(.2,.04,.78),M(0x2c5aa0,{r:.85}),x,.62-x*.2,0,{rx:0,rz:-.25});});}
  const bag=G(prod,4.6,0,-2.4,{ry:-.45,s:1.15});
  if(H.glb(bag,'backpack_velcro',{s:1.0}));else{const bm=M(0x3f8a6a,{r:.75});
  const rr=new T.Shape();const rx=.7,ry=.95,rc=.25;rr.moveTo(-rx+rc,-ry);rr.lineTo(rx-rc,-ry);rr.quadraticCurveTo(rx,-ry,rx,-ry+rc);rr.lineTo(rx,ry-rc);rr.quadraticCurveTo(rx,ry,rx-rc,ry);rr.lineTo(-rx+rc,ry);rr.quadraticCurveTo(-rx,ry,-rx,ry-rc);rr.lineTo(-rx,-ry+rc);rr.quadraticCurveTo(-rx,-ry,-rx+rc,-ry);
  const bgG=new T.ExtrudeGeometry(rr,{depth:.6,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:3});bgG.translate(0,0,-.3);
  add(bag,bgG,bm,0,1.05,0);add(bag,box(1.1,.7,.25),M(0x357a5c,{r:.75}),0,.75,.4);
  const flap=add(bag,box(1.1,.5,.06),M(0x2f6e52,{r:.75}),0,1.25,.55,{rx:-.1});add(bag,box(.5,.06,.07),M(0x2c5aa0),0,1.05,.58);
  [-1,1].forEach(s=>add(bag,new T.TorusGeometry(.5,.05,6,20,PI),M(0x2a2a2a),s*.4,1.4,-.4,{ry:PI/2,rz:PI/2}));}
  const sleeve=G(prod,2.6,0,2.6,{ry:-.8});add(sleeve,cyl(.38,.42,1.6,24),M(0xe0b040,{r:.85}),0,.42,0,{rz:PI/2});add(sleeve,cyl(.42,.42,.3,24),M(0xd0a030,{r:.85}),.85,.42,0,{rz:PI/2});
  add(sleeve,box(.22,.05,.5),M(0x2c5aa0),.82,.85,0);
  const kid=G(prod,-2.8,0,2.4,{ry:.6});const st=M(0xffffff,{r:.6});add(kid,box(1.4,.05,.5),M(0x2c5aa0),0,.05,0);add(kid,box(1.4,.05,.5),M(0xa8b0b8),.3,.1,0,{rz:.12});
  // 떠다니는 도꼬마리
  const fl=[[-3,3.6,-4],[3.6,3.2,-4.4],[0,4.2,-5],[-5.6,2.6,-3],[6,2.4,-3.2]].map(([x,y,z])=>{const b=H.burrBall(scene,.18,{n:40,c:0x9a7a3a,sc:0xb8955a});b.position.set(x,y,z);return b;});
  function update(lt){
    const dn=eio(seg(lt,.6,5.6));top.position.set(-W/2,lerp(2.4,.81,dn),0);
    const p=seg(lt,7.6,12.4);segs.forEach((s,i)=>{if(!i){s.rotation.z=0;return;}const a=clamp(p*N*1.3-(N-i));s.rotation.z=.24*a;});
    fl.forEach((b,i)=>{b.position.y+=Math.sin(lt*1.2+i)*.002;b.rotation.y=lt*.3+i;});
    prod.children.forEach((c,i)=>{c.position.y=Math.max(0,Math.sin(lt*1.5+i))*.0;});
  }
  const cam=camKeys([[0,[3.4,1.5,3.2],[1.2,.95,0],32],[5.6,[2.6,1.05,2.3],[1.4,.85,0],28],[7,[3.0,1.4,3.0],[1.0,.9,0],32],[8.2,[1.6,3.6,8.6],[0,1.0,-.6],38],[14,[0,4.6,10.6],[0,1.0,-.8],38]],{sway:.05});
  const labels=[
    {at:()=>top.localToWorld(V3(W*.75,.3,.8)),text:'갈고리 띠',t0:.8,t1:7.2,cls:'gold'},
    {at:[1.6,.75,.85],text:'고리 띠',t0:1.4,t1:7.2,cls:'blue'},
    {at:[-4.6,1.8,-2.4],text:'신발',t0:9,t1:14,cls:'gold'},
    {at:[4.6,2.7,-2.4],text:'가방',t0:9.5,t1:14,cls:'gold'},
    {at:[2.6,1.3,2.6],text:'옷 소매',t0:10,t1:14,cls:'gold'},
    {at:[-2.8,.5,2.4],text:'붙임띠',t0:10.5,t1:14,cls:'blue'}];
  return {scene,update,cam,labels};
});
})();
