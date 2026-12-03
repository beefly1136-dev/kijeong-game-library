/* 발명과 발견 · 장면 C: 역사 속 발명(시계·연필·자전거·글라이더), 발명의 가치, 연필 퀴즈 */
(function(){
'use strict';
if(!window.S3||!S3.ok)return;
const H=S3.H,{T,PI,TAU,clamp,seg,lerp,eo,eio,eback,rnd,V3,tiny,LIN,M,B,add,G,box,cyl,sph,rod,setRod,lights,canvasTex,sky,stars,grass,tree,rock,bush,cloud,lathe,gearGeo,spokeWheel,solidWheel,person,sit,camKeys,plane,ground,glow,pop}=H;

/* ---------------- 해리슨의 해상 시계 ---------------- */
S3.def('clock',()=>{
  const scene=new T.Scene();sky(scene,[[0,'#26385e'],[.45,'#6a6a8a'],[.7,'#e8a070'],[.82,'#f4c890'],[1,'#f4c890']]);
  scene.fog=new T.Fog(0xd8a080,30,110);
  lights(scene,{sky:0xffe0c0,ground:0x20384a,hemi:.75,sun:0xffd0a0,si:1.5,dir:[-10,7,-14],ss:10,fill:0x9fb8ff,fi:.5});
  const key=new T.DirectionalLight(0xfff0dc,.7);key.position.set(6,8,10);scene.add(key);
  glow(scene,0xffc070,28,-20,5,-90,.55);
  // 바다
  const seaG=new T.PlaneGeometry(220,160,90,70);seaG.rotateX(-PI/2);const base=seaG.attributes.position.array.slice();
  const sea=add(scene,seaG,M(0x2a5a7a,{r:.35,m:.1,flat:true}),0,0,-40,{cast:false});
  // 멀리 범선
  function ship(x,z,s){
    const g=G(scene,x,0,z,{s,ry:.35});if(H.glb(g,'sailing_ship',{face:'x',s:1.9,y:-.5}))return g;const hull=new T.Shape();hull.moveTo(-3.6,1.6);hull.lineTo(3.4,1.6);hull.quadraticCurveTo(4.4,1.8,4.6,2.3);hull.lineTo(3.2,0);hull.lineTo(-3.0,0);hull.quadraticCurveTo(-3.7,.6,-3.9,2.4);hull.lineTo(-3.6,1.6);
    const hg=new T.ExtrudeGeometry(hull,{depth:2.2,bevelEnabled:true,bevelSize:.15,bevelThickness:.25,bevelSegments:2});hg.translate(0,-.6,-1.1);
    add(g,hg,M(0x4a2e1c,{r:.8}),0,0,0);add(g,box(7,.12,2.3),M(0xc9a46a),0,1.12,0);add(g,box(7.2,.18,2.5),M(0xe0c070,{m:.3}),0,.7,0);
    add(g,box(1.6,.9,2.2),M(0x5a3a24),-2.8,1.6,0);
    const sailM=M(0xf4ead6,{r:.9,side:T.DoubleSide});
    [[-1.6,6.5],[.6,7.6],[2.6,5.6]].forEach(([mx,h],i)=>{add(g,cyl(.08,.1,h,8),M(0x5a3a24),mx,1.1+h/2,0);
      [.42,.72].forEach((f,j)=>{const w=(1-j*.25)*(i===1?3:2.4),sh=h*.26;const sg=new T.PlaneGeometry(.1,sh,1,6);const p=sg.attributes.position;
        const sg2=new T.PlaneGeometry(w,sh,6,4);const q=sg2.attributes.position;for(let k=0;k<q.count;k++){const x=q.getX(k),y=q.getY(k);q.setZ(k,.35*Math.cos(x/w*PI)*(.6+.4*Math.cos(y/sh*PI)));}sg2.computeVertexNormals();
        const s=add(g,sg2,sailM,mx,1.1+h*f,.12,{ry:PI/2});s.rotation.y=PI/2;rod(g,[mx,1.1+h*f+sh/2,-w/2],[mx,1.1+h*f+sh/2,w/2],.04,M(0x5a3a24),5);});
      add(g,box(.02,.35,.6),M(0xc8302a,{side:T.DoubleSide}),mx,1.25+h,-.3);});
    rod(g,[4.4,2.2,0],[6.2,3.0,0],.06,M(0x5a3a24),6);
    return g;}
  const s1=ship(-6,-22,1.25),s2=ship(14,-46,1.0);
  // 앞쪽 갑판
  const deck=G(scene,0,0,0);
  add(deck,box(16,.3,6),M(0x9a7048,{r:.8}),0,1.1,4.6);for(let i=0;i<16;i++)add(deck,box(.02,.01,6),M(0x6b4a30),-8+i,1.26,4.6,{cast:false});
  for(let i=0;i<11;i++)add(deck,box(.16,1.0,.16),M(0x6b4a30),-7.5+i*1.5,1.75,1.75);add(deck,box(16,.14,.24),M(0x7a5535),0,2.3,1.75);
  // 해도 책상
  add(deck,box(3.4,.14,1.9),M(0x6b4428,{r:.6}),1.4,2.15,3.6);[[-1.5,-.8],[1.5,-.8],[-1.5,.8],[1.5,.8]].forEach(([x,z])=>add(deck,box(.12,.9,.12),M(0x5a3a22),1.4+x,1.7,3.6+z));
  const map=canvasTex(512,360,(c,w,h)=>{c.fillStyle='#e8dbb6';c.fillRect(0,0,w,h);c.fillStyle='#c9b48a';for(let i=0;i<6;i++){c.beginPath();c.ellipse(80+rnd(i)*360,60+rnd(i*3)*240,30+rnd(i*5)*60,20+rnd(i*7)*40,rnd(i)*3,0,TAU);c.fill();}
    c.strokeStyle='#8a6a40';c.setLineDash([6,6]);c.lineWidth=3;c.beginPath();c.moveTo(40,300);c.bezierCurveTo(160,220,300,260,470,80);c.stroke();c.setLineDash([]);c.strokeStyle='#a08860';for(let i=0;i<16;i++){c.beginPath();c.moveTo(256,180);c.lineTo(256+Math.cos(i/16*TAU)*170,180+Math.sin(i/16*TAU)*170);c.stroke();}});
  add(deck,new T.PlaneGeometry(2.6,1.5),M(0xffffff,{map:map,r:.9}),.9,2.23,3.7,{rx:-PI/2,cast:false}).rotation.z=.08;
  const cbox=G(deck,2.15,2.22,3.4,{ry:-.35});const chB=H.chronoBox(cbox,1.5);if(!chB){add(cbox,box(1.25,.55,1.25),M(0x6a3a20,{r:.45}),0,.27,0);add(cbox,box(1.3,.05,1.3),M(0xc99a52,{m:.8,r:.3}),0,.56,0);
  add(cbox,box(1.25,1.15,.08),M(0x6a3a20,{r:.45}),0,.56+.55,-.62,{rx:-.25});
  }const ch=chB||H.chronometer(cbox,.5);if(!chB){ch.g.position.set(0,.68,0);ch.g.rotation.x=-PI/2+.55;}
  const comp=G(deck,-.3,2.22,3.2);add(comp,cyl(.32,.34,.14,28),M(0xc99a52,{m:.85,r:.3}),0,.07,0);add(comp,cyl(.28,.28,.02,28),M(0xf0e8d6),0,.15,0);const needle=add(comp,box(.46,.02,.05),M(0xc0302a),0,.17,0);
  const spy=H.telescope(deck,{body:0x3a2a1a});spy.position.set(.4,2.3,4.3);spy.scale.setScalar(.45);spy.rotation.y=.4;
  [[-4.5,2.1],[-5.4,1.9]].forEach(([x,z])=>{add(deck,cyl(.4,.4,.8,16),M(0x7a5535,{r:.9}),x,1.65,z+2.8);add(deck,new T.TorusGeometry(.4,.03,6,24),M(0x333333,{m:.6}),x,1.85,z+2.8,{rx:PI/2});});
  rod(deck,[-6.5,1.25,3],[-6.5,6,3],.12,M(0x5a3a22),8);
  function update(lt){
    const p=sea.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=base[i*3],z=base[i*3+2];p.array[i*3+1]=.35*Math.sin(x*.22+lt*1.2)+.25*Math.sin(z*.31+lt*.9)+.12*Math.sin((x+z)*.6+lt*2);}p.needsUpdate=true;sea.geometry.computeVertexNormals();
    [s1,s2].forEach((s,i)=>{s.position.y=Math.sin(lt*.9+i)*.18;s.rotation.z=Math.sin(lt*.7+i)*.04;s.rotation.x=Math.sin(lt*.6+i*2)*.03;s.position.x+=.0;});
    s1.position.x=-6+lt*.25;
    deck.rotation.z=Math.sin(lt*.6)*.012;deck.position.y=Math.sin(lt*.8)*.05;
    ch.sec.rotation.z=-lt*2*PI/60*6;ch.mn.rotation.z=-(lt*.02+1.2);ch.hr.rotation.z=-(lt*.002+3.6);
    needle.rotation.y=Math.sin(lt*.8)*.15+.4;
  }
  const cam=camKeys([[0,[5.6,4.0,9.4],[0,2.4,-2]],[8,[4.6,3.6,7.4],[1.2,2.6,0]]],{sway:.05});
  const labels=[
    {at:()=>cbox.localToWorld(V3(0,1.3,0)),text:'해리슨의 해상 시계',t0:.8,t1:8,cls:'gold'},
    {at:()=>s1.localToWorld(V3(-1,4.2,0)),text:'먼 바다로 나가는 배',t0:1.8,t1:8,cls:'blue'},
    {at:[.9,2.5,3.4],text:'정확한 항해',t0:3.2,t1:8,cls:'gold'}];
  return {scene,update,cam,labels};
});

/* ---------------- 콩테의 연필 ---------------- */
S3.def('pencil',()=>{
  const scene=new T.Scene();scene.background=new T.Color(0x1e1a18);
  lights(scene,{sky:0xffeedd,ground:0x3a2a1a,hemi:.6,sun:0xfff0dc,si:1.35,dir:[-4,10,6],ss:8,fill:0xa8c0ff,fi:.35});
  add(scene,box(14,.3,6),M(0x8a5a34,{r:.7}),0,-.15,0);for(let i=0;i<10;i++)add(scene,box(14,.002,.02),M(0x6e4527),0,.001,-2.7+i*.6,{cast:false});
  add(scene,box(16,9,.3),M(0x5a4a3e,{r:.95}),0,4,-3.2);
  for(let r=0;r<5;r++)for(let c=0;c<9;c++)add(scene,box(.95,.42,.1),M(r%2?0x8a4a32:0x9a5a3e,{r:1}),-6.2+c*1.0+(r%2)*.5,1.0+r*.46,-3.02,{cast:false});
  // 흑연과 점토
  const gr=G(scene,-4.2,0,.2);add(gr,new T.DodecahedronGeometry(.42,0),M(0x3a3e44,{m:.65,r:.35,flat:true}),0,.32,0,{s:[1.3,.8,1]});add(gr,new T.DodecahedronGeometry(.22,0),M(0x34383e,{m:.65,r:.35,flat:true}),.55,.18,.3);
  const clay=G(scene,-2.9,0,.9);add(clay,sph(.38,20,14),M(0xa8988a,{r:.95}),0,.26,0,{s:[1.2,.7,1]});add(clay,sph(.2,14,10),M(0xb0a090,{r:.95}),.42,.14,-.2,{s:[1,.7,1]});
  const bowl=lathe(scene,[[0,0],[.5,0],[.7,.3],[.72,.42],[.66,.42],[.46,.08],[0,.08]],M(0xc0a078,{r:.8}),-1.4,0,0);
  const paste=add(scene,cyl(.6,.6,.06,24),M(0x55585c,{r:.7}),-1.4,.33,0,{cast:false});
  // 심 막대들
  const tray=G(scene,.2,0,.2);add(tray,box(1.4,.06,.9),M(0x7a5535),0,.03,0);
  const rods=[0,1,2,3,4].map(i=>{const r=add(tray,cyl(.045,.045,1.2,10),M(0x2e3236,{m:.5,r:.35,e:0xff5a10,ei:0}),0,.1,-.32+i*.16,{rz:PI/2});return r;});
  // 가마
  const kiln=G(scene,3.6,0,-1.5);const brick=M(0x9a4a32,{r:.95,flat:true});
  const kG=H.glb(kiln,'brick_kiln',{s:1.15});if(!kG){add(kiln,sph(1.3,20,12,0,TAU,0,PI/2),brick,0,0,0);add(kiln,cyl(.3,.35,1.2,12),brick,.3,1.6,-.3);}
  const mouth=kG?{material:{emissiveIntensity:0}}:add(kiln,cyl(.45,.45,.2,20,1,false,0,PI),M(0x1a0a05,{e:0xff7a20,ei:1.4}),0,.3,1.25,{rx:PI/2,rz:PI/2,cast:false});
  const fire=glow(kiln,0xff8a30,2.4,0,.45,1.4,.8);const kl=new T.PointLight(0xff8a40,2,7,1.6);kl.position.set(0,.6,1.8);kiln.add(kl);if(kG){fire.position.set(-.32,.55,1.05);kl.position.set(-.3,.6,1.6);}
  // 나무 두 쪽
  const wood=G(scene,1.2,0,1.6);const wm=M(0xd8b07a,{r:.8});
  const lowW=add(wood,box(2.6,.14,.32),wm,0,.07,0);const lead=add(wood,cyl(.045,.045,2.5,10),M(0x2e3236,{m:.5,r:.35}),0,.15,0,{rz:PI/2});
  const upW=add(wood,box(2.6,.14,.32),wm,0,.23,0);
  for(let i=0;i<3;i++)add(wood,box(2.6,.002,.01),M(0xa8804a),0,.141,-.1+i*.1,{cast:false});
  const done=G(scene,1.2,0,1.6);const fin=H.pencil(done,2.6,0xe8b23a,{r:.09});fin.position.y=.18;
  // 소품
  const cup=lathe(scene,[[0,0],[.28,0],[.3,.65],[.27,.65],[.25,.04],[0,.04]],M(0x4a6a7a,{r:.5}),5.3,0,.6);
  [0x2a2a2a,0x8a5a34,0xe8b23a].forEach((c,i)=>{const p=H.pencil(scene,1.2,c);p.position.set(5.3+Math.cos(i*2)*.1,.85,.6+Math.sin(i*2)*.1);p.rotation.set(0,i*2,PI/2-.25);});
  const sk=canvasTex(512,360,(c,w,h)=>{c.fillStyle='#f0e8d6';c.fillRect(0,0,w,h);c.strokeStyle='#3a3a3a';c.lineWidth=3;c.beginPath();c.moveTo(60,280);c.bezierCurveTo(150,80,330,60,450,240);c.stroke();c.lineWidth=2;for(let i=0;i<20;i++){c.beginPath();c.moveTo(80+i*18,300);c.lineTo(100+i*18,250-Math.sin(i/3)*40);c.stroke();}});
  add(scene,new T.PlaneGeometry(1.6,1.1),M(0xffffff,{map:sk,r:.9}),4.4,.012,1.8,{rx:-PI/2,cast:false}).rotation.z=.2;
  [[-5.6,-1.8],[-5.2,-1.2]].forEach(([x,z],i)=>add(scene,box(2.2,.2,.5),M(0xc89a6a,{r:.8}),x,.1+i*.2,z,{ry:.1}));
  const saw=G(scene,-5.4,.42,-1.5,{ry:.2});add(saw,box(1.3,.02,.34),M(0xb8bcc2,{m:.85,r:.3}),0,0,0);add(saw,box(.35,.06,.3),M(0x6b4428),.8,0,0);
  function update(lt){
    const mix=seg(lt,.6,2.0);gr.position.x=lerp(-4.2,-2.4,eio(mix));gr.position.y=Math.sin(mix*PI)*.5;pop(gr,1-seg(lt,1.8,2.2));
    clay.position.x=lerp(-2.9,-1.9,eio(mix));clay.position.y=Math.sin(mix*PI)*.4;pop(clay,1-seg(lt,1.8,2.2));
    paste.material.color.copy(LIN(0x55585c)).lerp(LIN(0x6a6a6a),seg(lt,1.8,2.4));paste.rotation.y=lt*2;
    rods.forEach((r,i)=>{const k=eback(seg(lt,2.2+i*.12,2.8+i*.12));pop(r,k);r.position.y=.1+Math.max(0,1-seg(lt,2.2,3))*.0;
      const heat=seg(lt,3.4,4.4)*(1-seg(lt,5.2,5.8));r.material.emissiveIntensity=heat*1.6;});
    tray.position.x=lerp(.2,2.4,eio(seg(lt,3.2,3.9)))-lerp(0,2.2,eio(seg(lt,5.0,5.6)));tray.position.z=lerp(.2,-.2,seg(lt,3.2,3.9));
    fire.material.opacity=.6+.25*Math.sin(lt*13)+.25*seg(lt,3.4,4.4);kl.intensity=1.6+.6*Math.sin(lt*11);
    const w=seg(lt,5.6,6.4),cls=eio(seg(lt,6.4,7.4));pop(wood,eback(w)*(1-seg(lt,7.6,7.9)));
    upW.position.y=lerp(1.0,.23,cls);lead.position.y=lerp(.55,.15,eio(seg(lt,6.0,6.8)));
    const f=eback(seg(lt,7.6,8.3));pop(done,f);done.rotation.set(0,lt*.5,0);done.position.y=f*.25;
  }
  const cam=camKeys([[0,[-2.6,3.4,5.0],[-2.4,.4,0]],[2.6,[-.6,3.6,5.4],[0,.4,-.2]],[4.6,[1.6,3.4,5.6],[2.2,.7,-.6]],[6.2,[1.4,2.8,5.0],[1.2,.4,1.0]],[9,[1.0,2.4,4.4],[1.2,.5,1.4]]],{sway:.04});
  const labels=[
    {at:()=>gr.localToWorld(V3(0,.8,0)),text:'흑연',t0:.3,t1:2,cls:'gold'},
    {at:()=>clay.localToWorld(V3(0,.7,0)),text:'점토',t0:.5,t1:2,cls:'gold'},
    {at:[-1.4,.9,0],text:'섞어서 반죽',t0:1.9,t1:3.4,cls:'gold'},
    {at:[3.6,2.0,-.6],text:'가마에서 굽기',t0:3.6,t1:5.8,cls:'pink'},
    {at:[1.2,1.2,1.6],text:'반으로 가른 나무 두 쪽',t0:5.8,t1:7.6,cls:'gold'},
    {at:[1.2,.9,1.6],text:'최초의 현대식 연필',t0:7.6,t1:9,cls:'gold'}];
  return {scene,update,cam,labels};
});

/* ---------------- 맥밀런의 자전거 ---------------- */
S3.def('bicycle',()=>{
  const scene=new T.Scene();sky(scene,[[0,'#6fa8d8'],[.6,'#b9d8ee'],[1,'#e8f0e0']]);scene.fog=new T.Fog(0xc8e0f0,26,80);
  lights(scene,{sky:0xeaf4ff,ground:0x4a5a2a,hemi:.85,sun:0xfff2da,si:1.4,dir:[6,14,9],ss:9,fill:0xbfd8ff,tg:[0,0,0]});
  const sunL=scene.children.find(o=>o.isDirectionalLight);
  ground(scene,140,80,0x86a858,{z:-20});add(scene,box(140,.02,2.4),M(0xc0a070,{r:1}),0,.01,0,{cast:false});
  for(let i=0;i<70;i++)add(scene,sph(.12+rnd(i)*.1,6,4),M(0xa08a6a,{r:1,flat:true}),-30+rnd(i*3)*60,.02,(rnd(i*7)-.5)*2,{s:[1,.3,1],cast:false});
  grass(scene,{x0:-30,x1:40,z0:-12,z1:5,n:7000,avoid:(x,z)=>Math.abs(z)<1.35});
  for(let i=0;i<24;i++)tree(scene,-28+i*2.9+rnd(i)*1.5,-4-rnd(i*3)*8,.8+rnd(i*5)*.6,rnd(i*7)>.6?'pine':'round');
  for(let i=0;i<30;i++){add(scene,box(.12,.9,.12),M(0x8a6a4a),-28+i*2,.45,-1.9);}add(scene,box(60,.07,.06),M(0x9a7a5a),2,.7,-1.9);add(scene,box(60,.07,.06),M(0x9a7a5a),2,.4,-1.9);
  [[-10,-22],[4,-26],[18,-22],[30,-28]].forEach(([x,z],i)=>{const h=G(scene,x,0,z,{s:1.6});add(h,box(2.4,1.6,1.8),M([0xe8dcc4,0xd8c4a4,0xeee4d0][i%3],{r:.9}),0,.8,0);const roof=new T.ConeGeometry(1.9,1.2,4);roof.rotateY(PI/4);add(h,roof,M(0x8a3a2a,{r:.9,flat:true}),0,2.2,0,{s:[1,1,.75]});add(h,box(.4,.7,.05),M(0x5a3a22),0,.35,.92);});
  [[-12,10,-30,2],[6,11,-34,2.4],[24,9.5,-28,1.8]].forEach(([x,y,z,s])=>cloud(scene,x,y,z,s));
  [[-20,-40,14],[0,-46,18],[24,-42,15]].forEach(([x,z,r])=>add(scene,sph(r,24,12),M(0x7a9a50,{r:1}),x,-r*.75,z,{cast:false}));
  // 자전거(앞이 +x)
  const bike=G(scene,0,0,0);const wd=M(0x8a5a30,{r:.6}),ir=M(0x3a3a3a,{m:.6,r:.4}),red=M(0xa8302a,{r:.6});
  const RW=V3(-1.0,.62,0),FW=V3(1.1,.48,0);const bG=H.glb(bike,'mcmillan_bicycle',{face:'x'});const old=G(bike,0,0,0);old.visible=!bG;
  const rear=spokeWheel(old,.62,{n:16,rt:.03,sr:.008,rim:red,spoke:M(0xb83a30),iron:true,hub:.14});rear.position.copy(RW);
  const front=G(old,FW.x,0,0);const fw=spokeWheel(front,.48,{n:14,rt:.03,sr:.008,rim:red,spoke:M(0xb83a30),iron:true,hub:.14});fw.position.set(0,FW.y,0);
  const beam=new T.CatmullRomCurve3([V3(1.05,1.18,0),V3(.4,1.02,0),V3(-.4,.98,0),V3(-1.0,.78,0)]);add(old,new T.TubeGeometry(beam,24,.06,8,false),wd,0,0,0);
  [-1,1].forEach(s=>{rod(front,[0,1.18,0],[0,FW.y,s*.08],.022,ir,6);rod(old,[-.55,.95,0],[RW.x,RW.y,s*.1],.022,ir,6);});
  rod(front,[0,1.18,0],[-.12,1.45,0],.022,ir,6);rod(front,[-.12,1.45,-.32],[-.12,1.45,.32],.02,ir,6);
  const hh=G(front,.06,1.22,0);add(hh,box(.32,.18,.14),wd,.12,.05,0,{rz:-.3});add(hh,box(.1,.14,.12),wd,-.02,.15,0);
  add(old,box(.38,.08,.26),M(0x3a2a1a,{r:.8}),-.35,1.06,0);
  // 발판 페달과 연결 막대
  const PV=V3(.5,1.0,0),L=.62;const side=[-1,1].map(s=>{const arm=add(old,cyl(.02,.02,1,6),ir,0,0,0);const pad=add(old,box(.2,.04,.12),wd,0,0,0);const cr=add(old,cyl(.018,.018,1,6),M(0xc9a04a,{m:.8,r:.3}),0,0,0);return {s,arm,pad,cr};});
  const mcG=H.glb(bike,'person_mcmillan',{face:'x',x:-.42,y:.3});const rider=person(old,{cloth:0x4a5a3a,pants:0x6a5a46,hat:'top',skin:0xe2b48a});rider.g.position.set(-.38,.2,0);rider.g.rotation.y=PI/2;rider.torso.rotation.x=.15;
  rider.armL.rotation.x=rider.armR.rotation.x=-1.25;
  const v=1.25;
  function update(lt){
    const x=-6+v*lt;bike.position.set(x,0,.1);
    const th=x/.62;rear.rotation.z=-th;fw.rotation.z=-x/.48;if(bG){bG.spin('wheel_rear','x',x/.65);bG.spin('wheel_front','x',x/.46);bG.spin('treadle_left','x',.22*Math.sin(-th));bG.spin('treadle_right','x',.22*Math.sin(-th+PI));if(mcG)mcG.g.position.y=.3+Math.abs(Math.sin(th))*.01;}
    const steer=Math.sin(lt*.7)*.12;front.rotation.y=steer;
    side.forEach(({s,arm,pad,cr},i)=>{const ph=-th+(i?PI:0);const P=V3(RW.x+.14*Math.cos(ph),RW.y+.14*Math.sin(ph),s*.24);
      const phi=.35+.32*Math.sin(ph);const F=V3(PV.x-L*Math.sin(phi),PV.y-L*Math.cos(phi),s*.24);
      setRod(arm,V3(PV.x,PV.y,s*.1),F);pad.position.copy(F);setRod(cr,F,P);
      const leg=i?rider.legR:rider.legL;leg.rotation.x=-1.05-.35*Math.sin(ph);});
    rider.g.position.y=.2+Math.abs(Math.sin(th))*.01;
  }
  const cam=lt=>{const x=-6+v*lt;const k=eio(seg(lt,0,8));return {pos:[x+lerp(3.6,-1.2,k),lerp(1.6,1.9,k),lerp(4.2,4.8,k)],tg:[x+lerp(-.4,.4,k),.9,0],fov:36};};
  const labels=[
    {at:()=>bike.localToWorld(V3(.42,.25,.3)),text:'발판형 페달',t0:.6,t1:4.6,cls:'gold'},
    {at:()=>bike.localToWorld(V3(-.4,.6,.3)),text:'커넥팅 로드',t0:1.4,t1:5.4,cls:'gold'},
    {at:()=>bike.localToWorld(V3(-1.0,1.4,0)),text:'뒷바퀴로 구동',t0:3.6,t1:8,cls:'blue'},
    {at:()=>bike.localToWorld(V3(1.1,1.75,0)),text:'앞바퀴로 방향 조절',t0:5,t1:8,cls:'blue'}];
  return {scene,update,cam,labels};
});

/* ---------------- 릴리엔탈의 글라이더 ---------------- */
function stork(parent,s=1){
  const sg=H.glb(parent,'stork',{face:'x',s:s*.8});
  if(sg)return {g:sg.g,flap(t){sg.anim('flap',t/TAU*1.16);}};
  const g=G(parent,0,0,0,{s});const wh=M(0xf2efe6,{r:.8}),bk=M(0x1e1e22,{r:.8}),rd=M(0xd8452a,{r:.5});
  add(g,sph(.35,16,12),wh,0,0,0,{s:[1.7,.7,.75]});
  rod(g,[.5,.05,0],[.95,.25,0],.07,wh,8);add(g,sph(.1,12,10),wh,1.0,.28,0);rod(g,[1.05,.27,0],[1.55,.18,0],.03,rd,6,{r2:.005});
  rod(g,[-.55,-.05,.06],[-1.3,-.15,.06],.018,rd,5);rod(g,[-.55,-.05,-.06],[-1.3,-.15,-.06],.018,rd,5);
  add(g,new T.ConeGeometry(.18,.4,6),wh,-.65,0,0,{rz:PI/2});
  const wings=[-1,1].map(sd=>{const w=G(g,0,.12,sd*.18);
    for(let i=0;i<9;i++){const u=i/8;const f=add(w,box(.32,.018,1.5-.4*Math.abs(u-.4)),u>.55?bk:wh,.35-u*.7,0,sd*(.72+.08*Math.sin(u*PI)),{ry:sd*(u-.5)*.35});f.castShadow=true;}
    for(let i=0;i<5;i++){add(w,box(.12,.016,.5),bk,-.42-i*.06,-.01,sd*(1.4+i*.1),{ry:sd*(.4+i*.12)});}
    return {w,sd};});
  return {g,wings,flap(t,a=.5){wings.forEach(({w,sd})=>{w.rotation.x=sd*(Math.sin(t)*a+.05);});}};
}
S3.def('glider',()=>{
  const scene=new T.Scene();sky(scene,[[0,'#5f97cc'],[.55,'#a9cdea'],[1,'#eef2e2']]);scene.fog=new T.Fog(0xcfe2ee,34,110);
  lights(scene,{sky:0xeaf4ff,ground:0x4a5a2a,hemi:.85,sun:0xfff2da,si:1.45,dir:[10,16,8],ss:16,fill:0xbfd8ff});
  ground(scene,200,200,0x8aa85a,{z:-30});
  const hill=add(scene,new T.ConeGeometry(9,5.4,48,1,true),M(0x9ab865,{r:1,flat:true}),0,2.7,-8,{cast:false});
  add(scene,cyl(1.6,1.6,.2,24),M(0x9ab865,{r:1}),0,5.3,-8);
  const hut=G(scene,-.6,5.4,-8.6);add(hut,box(1.5,1.0,1.2),M(0x7a5a3a,{r:.9}),0,.5,0);add(hut,new T.ConeGeometry(1.2,.8,4),M(0x5a3a22,{flat:true}),0,1.4,0,{ry:PI/4});
  for(let i=0;i<14;i++)add(scene,sph(1,10,8),M([0xc8a85a,0x9ab865,0xb8c070][i%3],{r:1,flat:true}),-40+i*6,-.7,-30-rnd(i)*20,{s:[3+rnd(i)*2,1,2],cast:false});
  grass(scene,{x0:-24,x1:24,z0:-2,z1:14,n:5500,h:.4});
  for(let i=0;i<20;i++)tree(scene,-30+i*3.2+rnd(i)*2,-16-rnd(i*3)*14,1+rnd(i*5)*.6,rnd(i*7)>.5?'pine':'round');
  [[-14,12,-30,2.2],[8,13,-36,2.6],[24,11,-26,2]].forEach(([x,y,z,s])=>cloud(scene,x,y,z,s));
  if(H.has('people_spectators'))[[-4.6,5.0,-.25],[-.6,5.6,.1],[3.6,4.9,.3]].forEach(([x,z,r])=>H.glb(scene,'people_spectators',{face:'-z',x,z,ry:r}));else for(let i=0;i<10;i++){const p=person(scene,{cloth:[0x3a4a6a,0x6a3a2a,0x4a5a3a][i%3],hat:i%2?'top':undefined,skin:0xe2b48a});p.g.position.set(-6+i*1.2+rnd(i)*.5,0,4.5+rnd(i*3)*1.5);p.g.rotation.y=PI+(rnd(i)-.5)*.6;p.head.rotation.x=-.4;p.g.scale.setScalar(.95);}
  // 황새
  const hero=stork(scene,1.3);const flock=[];for(let i=0;i<9;i++){const b=stork(scene,.55+rnd(i)*.2);flock.push({b,o:i});}
  // 글라이더
  const gl=G(scene,0,0,0);const gm=G(gl,0,0,0);H.lilienthal(gm);
  const plG=H.glb(gl,'person_lilienthal',{y:-1.95});const pilot=person(plG?new T.Group():gl,{cloth:0x2a2a2e,pants:0x2a2a2e,skin:0xe2b48a,hat:'cap',capc:0x2a2a2e});pilot.g.position.set(0,-1.45,0);pilot.armL.rotation.set(0,0,-2.6);pilot.armR.rotation.set(0,0,2.6);pilot.legL.rotation.x=.2;pilot.legR.rotation.x=-.15;
  const P0=V3(.4,6.9,-7.4),P1=V3(9,3.35,5.5);
  function update(lt){
    hero.g.position.set(-3.2+lt*.5,3.7+Math.sin(lt*.9)*.15,.6);hero.g.rotation.y=-.12;hero.flap(lt*3.4,.55);
    flock.forEach(({b,o})=>{const t=lt+o*1.7;b.g.position.set(-14+((t*1.1+o*3)%30),6+o*.5+Math.sin(t*.5)*.3,-4-o*1.2);b.flap(t*4+o,.6);});
    const u=eio(seg(lt,8.6,15.8));gl.position.copy(P0).lerp(P1,u);gl.position.y+=Math.sin(u*PI)*.6;
    const dir=P1.clone().sub(P0);gl.rotation.set(0,Math.atan2(dir.x,dir.z),0);gm.rotation.x=.1+Math.sin(lt*1.3)*.03;gm.rotation.z=Math.sin(lt*.9)*.05;
    pilot.legL.rotation.x=.25*Math.sin(lt*2);pilot.legR.rotation.x=-.25*Math.sin(lt*2);gl.visible=lt>7.6;
  }
  const c1=camKeys([[0,[-1.6,4.2,9.6],[-1.6,3.7,.4]],[7.8,[1.8,4.0,9.2],[1.6,3.7,.4]]],{sway:.05});
  const cam=lt=>{if(lt<8.2)return c1(lt);const u=eio(seg(lt,8.6,15.8));const p=P0.clone().lerp(P1,u);p.y+=Math.sin(u*PI)*.6;const k=eio(seg(lt,8.2,9.4));
    return {pos:[p.x+lerp(5,4.2,k)+u*1.5,p.y+lerp(2.4,1.2,u),p.z+lerp(9,6.5,k)],tg:[p.x-.3,p.y-.5,p.z],fov:38};};
  const labels=[
    {at:()=>hero.g.localToWorld(V3(0,.5,1.1)),text:'새 날개의 구조',t0:1.0,t1:7.6,cls:'green'},
    {at:()=>hero.g.localToWorld(V3(-.2,.4,-1.5)),text:'넓게 펼친 깃털',t0:2.6,t1:7.6,cls:'green'},
    {at:[3.4,5.8,-8],text:'인공 언덕',t0:8.8,t1:13,cls:'green'},
    {at:()=>gl.localToWorld(V3(0,.9,0)),text:'릴리엔탈의 글라이더',t0:9.6,t1:16,cls:'gold'}];
  return {scene,update,cam,labels};
});

/* ---------------- 발명의 영향과 가치 ---------------- */
S3.def('value',()=>{
  const scene=new T.Scene();sky(scene,[[0,'#08141c'],[.6,'#10303a'],[1,'#1c4a52']]);
  lights(scene,{sky:0xd8f0ff,ground:0x1a2a30,hemi:.7,sun:0xfff2e0,si:1.3,dir:[4,12,9],ss:10,fill:0x8fd0c8,fi:.5});
  stars(scene,500,60,{size:.16,upper:true,op:.7});
  add(scene,cyl(11,11,.3,64),M(0x1a2c34,{r:.5,m:.3}),0,-.15,0,{cast:false});
  for(let i=1;i<=4;i++)add(scene,new T.TorusGeometry(i*2.6,.02,4,96),B(0x9bd4c8,{t:true,o:.35}),0,.01,0,{rx:PI/2,cast:false});
  const PED=[[-5.1,-.6,0xf1c991],[-1.75,-1.7,0x9bd4c8],[1.75,-1.7,0x8fc6ef],[5.1,-.6,0xeab0c8]];
  const peds=PED.map(([x,z,c])=>{const g=G(scene,x,0,z);add(g,cyl(1.15,1.3,1.0,40),M(0x2a3e48,{r:.4,m:.4}),0,.5,0);add(g,new T.TorusGeometry(1.15,.04,6,48),M(c,{e:c,ei:1.2}),0,1.0,0,{rx:PI/2,cast:false});glow(g,c,3,0,1.2,0,.25);return G(g,0,1.0,0);});
  // 1 생활: 집
  const house=G(peds[0],0,0,0,{s:.9});add(house,box(1.3,.9,1.1),M(0xf0e2c8,{r:.8}),0,.45,0);const rf=new T.ConeGeometry(1.1,.7,4);rf.rotateY(PI/4);add(house,rf,M(0xc0503a,{flat:true}),0,1.25,0,{s:[1.15,1,1]});
  [[-.35,.5],[.35,.5]].forEach(([x,y])=>add(house,box(.28,.28,.02),M(0xffe6a0,{e:0xffc060,ei:1.2}),x,y,.56,{cast:false}));add(house,box(.3,.5,.02),M(0x6b4428),0,.25,.56);
  const wa=G(house,1.0,0,.5,{s:.55});add(wa,box(.7,.3,.5),M(0x4a7ab0),0,.35,0);[-.22,.22].forEach(x=>{const w=solidWheel(wa,.14,.06,{c:0x333333});w.position.set(x,.14,.27);});
  // 2 기술 혁신: 톱니
  const gs=[[0,.9,.55,12,0xc9a04a],[.82,1.35,.38,8,0x9aa3ab],[-.7,1.45,.32,7,0xb07a45]].map(([x,y,r,n,c])=>{const m=add(peds[1],gearGeo(r,n,.16,r*.2),M(c,{m:.85,r:.3}),x,y,0);m.userData.n=n;return m;});
  add(peds[1],box(.14,.9,.14),M(0x5a646a,{m:.6}),0,.45,-.1);
  // 3 사회 발전: 도시
  const winT=canvasTex(64,128,(c,w,h)=>{c.fillStyle='#2a3a4a';c.fillRect(0,0,w,h);for(let y=6;y<h;y+=14)for(let x=6;x<w;x+=14){c.fillStyle=rnd(x*y)>.4?'#ffe2a0':'#3a4a5a';c.fillRect(x,y,8,8);}});
  const city=[[-.5,-.3,.4,1.6],[.1,.1,.45,2.2],[.6,-.35,.38,1.3],[-.1,.5,.32,1.0],[.55,.45,.3,1.5],[-.6,.35,.3,.8]].map(([x,z,w,h])=>{const b=G(peds[2],x,0,z);const m=add(b,box(w,h,w),M(0xffffff,{map:winT,e:0xffffff,ei:.25,r:.5}),0,h/2,0);return b;});
  // 4 국가 경쟁력: 지구본 + 막대
  const eT=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#2a6aa8';c.fillRect(0,0,w,h);c.fillStyle='#5aa860';for(let i=0;i<18;i++){c.beginPath();c.ellipse(rnd(i)*w,20+rnd(i*3)*(h-40),8+rnd(i*5)*26,6+rnd(i*7)*16,rnd(i),0,TAU);c.fill();}});
  const earth=add(peds[3],sph(.55,32,20),M(0xffffff,{map:eT,r:.6}),-.2,1.05,0);
  const bars=[0,1,2].map(i=>{const b=G(peds[3],.55+i*.0,0,-.45+i*.4);add(b,box(.22,1,.22),M([0xeab0c8,0xf1c991,0x9bd4c8][i],{e:[0xeab0c8,0xf1c991,0x9bd4c8][i],ei:.3}),0,.5,0);return b;});
  // 가운데 전구 + 학생들
  const bulb=G(scene,0,0,2.2);add(bulb,sph(.9,32,20),M(0xfff6d8,{t:true,o:.55,r:.05,e:0xffe8a0,ei:.8}),0,0,0,{cast:false});
  add(bulb,cyl(.4,.32,.6,24),M(0xc9ccd2,{m:.9,r:.3}),0,-1.05,0);for(let i=0;i<4;i++)add(bulb,new T.TorusGeometry(.37,.04,6,24),M(0xa8acb2,{m:.9}),0,-.9-i*.13,0,{rx:PI/2});
  const fil=add(bulb,new T.TorusKnotGeometry(.18,.025,60,6,2,5),M(0xffd27a,{e:0xffb030,ei:3}),0,.05,0,{cast:false});
  const bg2=glow(bulb,0xffd890,6,0,0,0,.6);const bl=new T.PointLight(0xffd090,0,12,1.4);bulb.add(bl);
  const sp=[];for(let i=0;i<16;i++)sp.push(glow(scene,0xfff0c0,.4,0,0,0,.9));
  const kidG=H.has('students')?[[-1.9,4.0],[1.9,4.0]].map(([x,z])=>{const s=H.glb(scene,'students',{x,z});s.g.lookAt(0,0,2.2);return s;}):null;
  const kids=kidG?[]:[[-1.9,3.6,0x3f6f9a],[1.9,3.6,0xd8584a],[-.9,4.4,0x5fae6b],[.9,4.4,0xe8b23a]].map(([x,z,c],i)=>{const p=person(scene,{cloth:c,skin:0xe2b48a,hair:0x1e1610});p.g.position.set(x,0,z);p.g.rotation.y=PI+Math.atan2(x,z-2.2)*-1+PI;p.g.lookAt(0,0,2.2);p.head.rotation.x=-.45;if(i<2){p.armR.rotation.x=-2.6;}return p;});
  function update(lt){
    city.forEach((b,i)=>pop(b,eback(seg(lt,1.4+i*.15,2.2+i*.15))));
    bars.forEach((b,i)=>{b.scale.set(1,Math.max(tiny,eo(seg(lt,2.2+i*.2,3.4+i*.2))*(.6+i*.35)),1);});
    earth.rotation.y=lt*.5;gs.forEach((g,i)=>g.rotation.z=(i?-1:1)*lt*.9*12/g.userData.n);
    wa.position.x=1.0+Math.sin(lt*.9)*.25;house.rotation.y=Math.sin(lt*.3)*.2;
    const bk=eo(seg(lt,8.2,9.6));bulb.position.y=lerp(-2.4,2.6,bk)+Math.sin(lt*1.2)*.08;bulb.visible=bk>.01;bl.intensity=2.2*bk;
    fil.material.emissiveIntensity=2.4+Math.sin(lt*5)*.6;bg2.material.opacity=.55*bk;
    sp.forEach((s,i)=>{const a=lt*.8+i/16*TAU,r=1.6+.3*Math.sin(lt*2+i);s.position.set(Math.cos(a)*r,bulb.position.y+Math.sin(a*2)*.5,2.2+Math.sin(a)*r);s.material.opacity=.8*bk*(.5+.5*Math.sin(lt*3+i));});
    if(kidG)kidG.forEach((k,i)=>{const sc=eo(seg(lt,9+i*.3,9.8+i*.3));k.g.visible=sc>.001;k.g.scale.setScalar(Math.max(tiny,sc));});kids.forEach((k,i)=>{pop(k.g,eo(seg(lt,9+i*.2,9.8+i*.2)));if(i<2)k.armR.rotation.x=-2.6+Math.sin(lt*3+i)*.2;});
  }
  const cam=camKeys([[0,[0,4.6,12.4],[0,1.4,-1]],[8,[0,4.0,10.6],[0,1.6,-1]],[9.2,[0,3.2,10.4],[0,2.4,1.2]],[16,[2.2,3.4,10.0],[0,2.5,1.2]]],{sway:.06});
  const labels=[
    {at:()=>peds[0].localToWorld(V3(0,1.9,0)),text:'생활의 불편 해결',t0:.6,t1:8,cls:'gold'},
    {at:()=>peds[1].localToWorld(V3(0,2.2,0)),text:'기술 혁신',t0:1.2,t1:8,cls:'green'},
    {at:()=>peds[2].localToWorld(V3(0,2.6,0)),text:'사회 발전',t0:1.8,t1:8,cls:'blue'},
    {at:()=>peds[3].localToWorld(V3(0,2.0,0)),text:'국가 경쟁력',t0:2.4,t1:8,cls:'pink'},
    {at:()=>bulb.localToWorld(V3(0,1.2,0)),text:'창의적 사고력',t0:9.4,t1:16,cls:'big gold'},
    {at:[0,1.9,4.0],text:'기술적 문제 해결 능력',t0:10.4,t1:16,cls:'green'}];
  return {scene,update,cam,labels};
});

/* ---------------- 발명일까, 발견일까? ---------------- */
S3.def('quiz',()=>{
  const scene=new T.Scene();scene.background=new T.Color(0x1a2026);
  lights(scene,{sky:0xfff4e6,ground:0x3a2a1a,hemi:.7,sun:0xfff0dc,si:1.3,dir:[-3,10,6],ss:7,fill:0xa8c0ff,fi:.4});
  add(scene,box(14,.3,8),M(0x8a5a34,{r:.7}),0,-.15,0);for(let i=0;i<12;i++)add(scene,box(14,.002,.02),M(0x6e4527),0,.001,-3.6+i*.66,{cast:false});
  // 종이 + 흑연 자국
  const paper=add(scene,new T.PlaneGeometry(3.0,2.1),M(0xf6f2e8,{r:.95}),-1.9,.01,.3,{rx:-PI/2,cast:false});paper.rotation.z=.06;
  const streak=G(scene,-3.1,.015,.3);const st=add(streak,new T.PlaneGeometry(1,.16),M(0x3a3d42,{r:.6,m:.3}),.5,0,0,{rx:-PI/2,cast:false});
  const st2=G(scene,-3.1,.015,.75);add(st2,new T.PlaneGeometry(1,.1),M(0x44474c,{r:.6,m:.3}),.5,0,0,{rx:-PI/2,cast:false});
  const gr=G(scene,0,0,0);add(gr,new T.DodecahedronGeometry(.3,0),M(0x3a3e44,{m:.65,r:.35,flat:true}),0,.22,0,{s:[1.4,.8,1]});
  // 연필 조립
  const asm=G(scene,2.0,0,.4,{ry:-.15});const wm=M(0xd8b07a,{r:.8});
  const lowW=add(asm,box(2.6,.12,.3),wm,0,.06,0);const lead=add(asm,cyl(.04,.04,2.4,10),M(0x2e3236,{m:.5,r:.35}),0,.6,0,{rz:PI/2});const upW=add(asm,box(2.6,.12,.3),wm,0,1.0,0);
  const fin=G(asm,0,0,0);const pc=H.pencil(fin,2.6,0xe8b23a,{r:.08});pc.position.y=.12;
  // 번호 원판
  const badge=(txt,col)=>canvasTex(256,256,(c,w)=>{c.fillStyle=col;c.beginPath();c.arc(128,128,120,0,TAU);c.fill();c.fillStyle='#1b1309';c.font='bold 150px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,128,138);});
  const b1=add(scene,cyl(.42,.42,.08,40),[M(0xf1c991),M(0xffffff,{map:badge('1','#f1c991')}),M(0xf1c991)],-1.9,1.45,-.4,{rx:PI/2,cast:false});
  const b2=add(scene,cyl(.42,.42,.08,40),[M(0xf1c991),M(0xffffff,{map:badge('2','#f1c991')}),M(0xf1c991)],2.0,1.45,-.4,{rx:PI/2,cast:false});
  // 소품
  H.bookStack(scene,-5.4,0,-1.6,5);H.bookStack(scene,5.6,0,-1.4,4,{colors:[0x2f5f6b,0x6b3b5a,0x8a6a2f]});
  add(scene,box(3.2,.03,.36),M(0xe8d8a0,{r:.6}),.2,.02,2.4,{ry:.08});for(let i=0;i<16;i++)add(scene,box(.01,.005,.1),M(0x3a3a3a),-1.3+i*.2,.04,2.3,{ry:.08,cast:false});
  add(scene,box(.5,.22,.28),M(0xe48a9a,{r:.7}),4.4,.11,1.6,{ry:.5});add(scene,box(.3,.24,.3),M(0x4a7ab0,{r:.5}),-4.6,.12,1.6);
  const cup=lathe(scene,[[0,0],[.3,0],[.32,.7],[.29,.7],[.27,.04],[0,.04]],M(0x3d6c88,{r:.5}),4.9,0,-.2);
  [0xe8b23a,0xd8584a,0x5fae6b].forEach((c,i)=>{const p=H.pencil(scene,1.3,c);p.position.set(4.9+Math.cos(i*2)*.1,.9,-.2+Math.sin(i*2)*.1);p.rotation.set(0,i*2,PI/2-.25);});
  const lamp=G(scene,-5.0,0,.6);add(lamp,cyl(.35,.4,.08,20),M(0x2a3a3a,{m:.6}),0,.04,0);rod(lamp,[0,.08,0],[.3,1.4,-.2],.03,M(0x2a3a3a,{m:.6}),8);rod(lamp,[.3,1.4,-.2],[1.0,1.7,0],.03,M(0x2a3a3a,{m:.6}),8);
  add(lamp,new T.ConeGeometry(.3,.4,20,1,true),M(0x3f8a6a,{r:.5,side:T.DoubleSide}),1.1,1.55,0,{rz:.6});const ll=new T.SpotLight(0xfff0d0,1.2,10,.8,.6);ll.position.set(1.1,1.5,.6);ll.target.position.set(1.6,0,.6);lamp.add(ll);lamp.add(ll.target);
  function update(lt){
    const dr=seg(lt,.4,3.4);const xx=-3.1+2.4*dr;gr.position.set(xx+Math.sin(lt*8)*.06*(dr<1&&dr>0?1:0),.02+Math.abs(Math.sin(lt*8))*.03,.3);gr.rotation.y=-.4;
    st.parent.scale.set(Math.max(tiny,2.4*dr),1,1);st2.scale.set(Math.max(tiny,1.8*seg(lt,1.6,3.8)),1,1);
    const c=eio(seg(lt,3.2,5.2));upW.position.y=lerp(1.0,.18,c);lead.position.y=lerp(.6,.14,eio(seg(lt,2.8,4.4)));
    const f=seg(lt,5.4,6.0);[lowW,upW,lead].forEach(o=>o.visible=f<1);pop(fin,eback(f));fin.rotation.x=f>0?lt*.0:0;
    const flip=eio(seg(lt,8.1,8.8));[b1,b2].forEach((b,i)=>{b.rotation.set(PI/2,0,0);b.rotateY(PI/2+flip*PI*2);b.position.y=1.45+Math.sin(lt*1.5+i)*.06;});
    const hl=(b,on)=>b.material.forEach(m=>{m.emissive=LIN(on);m.emissiveIntensity=flip*.45;});hl(b1,0x8fc6ef);hl(b2,0xf1c991);
  }
  const cam=camKeys([[0,[0,3.9,7.2],[0,.75,-.2]],[8,[0,3.6,6.6],[0,.8,-.2]],[9,[-.9,3.5,6.8],[0,1.2,-.2]],[16,[.9,3.4,6.4],[0,1.2,-.2]]],{sway:.04});
  // 뒷벽
  add(scene,box(16,8,.3),M(0x3a4a52,{r:.95}),0,3.6,-3.9);add(scene,box(6,.12,.6),M(0x6b4428),-3.6,2.4,-3.5);H.bookStack(scene,-4.6,2.46,-3.5,3);
  const board=canvasTex(512,256,(c,w,h)=>{c.fillStyle='#24413a';c.fillRect(0,0,w,h);c.strokeStyle='#8a6a40';c.lineWidth=14;c.strokeRect(0,0,w,h);c.fillStyle='#e8efe6';c.font='bold 52px "Malgun Gothic",sans-serif';c.fillText('발명 ? 발견 ?',90,110);c.font='32px "Malgun Gothic",sans-serif';c.fillText('만든 것 / 알아낸 것',110,180);});
  add(scene,new T.PlaneGeometry(4,2),M(0xffffff,{map:board,r:.9}),2.2,3.2,-3.72,{cast:false});
  const pot=lathe(scene,[[0,0],[.35,0],[.42,.55],[0,.55]],M(0xb5714a),-1.2,2.46,-3.5);[0,1,2,3,4].forEach(i=>add(scene,sph(.28,10,8),M(0x5f8f43,{flat:true}),-1.2+Math.cos(i*1.3)*.2,3.2+i*.08,-3.5+Math.sin(i*1.3)*.15));
  const labels=[
    {at:[-1.9,.5,.3],text:'흑연이 종이에 남긴 자국',t0:2.2,t1:8,cls:'gold'},
    {at:()=>asm.localToWorld(V3(0,.6,0)),text:'흑연 심 + 나무 두 쪽',t0:3.4,t1:8,cls:'gold'},
    {at:[-1.9,2.05,-.4],text:'① 발견 · 원래 있던 성질을 알아냄',t0:8.8,t1:16,cls:'big blue'},
    {at:[2.0,2.05,-.4],text:'② 발명 · 새로 만든 물건',t0:9.4,t1:16,cls:'big gold'}];
  return {scene,update,cam,labels};
});
})();
