/* 발명과 발견 · 여러 장면에서 함께 쓰는 3D 모형 */
(function(){
'use strict';
if(!window.S3||!S3.ok)return;
const H=S3.H,{T,PI,TAU,M,B,add,G,box,cyl,sph,rod,rnd,canvasTex,glow,V3}=H;

/* 망원경: 접안부가 원점, 경통이 +x 방향 */
H.telescope=function(parent,o={}){
  const g=G(parent,0,0,0),brass=M(0xc99a52,{m:.85,r:.32}),body=M(o.body??0x2f6f6c,{r:.55,m:.1}),dark=M(0x2a3236,{m:.5,r:.4});
  const X={rz:-PI/2};
  add(g,cyl(.05,.06,.22,16),dark,.11,0,0,X);
  add(g,cyl(.075,.075,.4,20),brass,.42,0,0,X);
  add(g,cyl(.12,.15,2.0,28),body,1.6,0,0,X);
  [.62,.9,1.6,2.3,2.58].forEach(x=>add(g,cyl(.155,.155,.05,28),brass,x,0,0,X));
  add(g,cyl(.18,.17,.18,28),brass,2.68,0,0,X);
  add(g,cyl(.15,.15,.02,28),M(0x8fd0e8,{m:.2,r:.05,e:0x3d7e9a,ei:.5}),2.78,0,0,X);
  return g;
};
H.tripod=function(parent,h,o={}){
  const g=G(parent,0,0,0),wood=M(o.wood??0xa06b3c,{r:.7}),brass=M(0xc99a52,{m:.85,r:.32});
  for(let i=0;i<3;i++){const a=i/3*TAU+.4;rod(g,[0,h,0],[Math.cos(a)*h*.45,0,Math.sin(a)*h*.45],.035*h,wood,8);}
  add(g,cyl(.09*h,.09*h,.08*h,16),brass,0,h,0);
  return g;
};
/* 렌즈: 축이 y */
H.lens=function(parent,r,convex=true,mat){
  const t=r*.28,pts=[];
  if(convex){for(let i=0;i<=12;i++){const a=i/12;pts.push(new T.Vector2(r*Math.sin(a*PI/2),-t*Math.cos(a*PI/2)));}for(let i=12;i>=0;i--){const a=i/12;pts.push(new T.Vector2(r*Math.sin(a*PI/2),t*Math.cos(a*PI/2)));}}
  else{pts.push(new T.Vector2(0,-t*.3));for(let i=1;i<=12;i++){const a=i/12;pts.push(new T.Vector2(r*a,-t*.3-t*a*a));}pts.push(new T.Vector2(r,t*1.3));for(let i=12;i>=0;i--){const a=i/12;pts.push(new T.Vector2(r*a,t*.3+t*a*a));}}
  return add(parent,new T.LatheGeometry(pts,40),mat??M(0xbfe8f5,{r:.05,m:.1,t:true,o:.55,e:0x5aa7c4,ei:.35}),0,0,0);
};
H.magnifier=function(parent,r){
  const g=G(parent,0,0,0);
  add(g,new T.TorusGeometry(r,r*.09,12,48),M(0xc99a52,{m:.85,r:.3}),0,0,0);
  add(g,cyl(r,r,r*.04,40),M(0xd6f1ff,{t:true,o:.28,r:.05,m:.1}),0,0,0,{rx:PI/2,cast:false});
  add(g,cyl(r*.11,r*.13,r*1.3,12),M(0x3b2618,{r:.6}),0,-r*1.7,0);
  return g;
};
H.candle=function(parent,x,y,z,s=1){
  const g=G(parent,x,y,z,{s});
  add(g,cyl(.24,.28,.06,20),M(0xb88a4a,{m:.8,r:.35}),0,.03,0);
  add(g,cyl(.07,.07,.42,14),M(0xf1e6cc,{r:.6}),0,.27,0);
  const flame=add(g,new T.ConeGeometry(.035,.12,10),B(0xffd27a),0,.56,0,{cast:false});
  const gl=glow(g,0xffb45a,.9,0,.57,0,.9);
  const light=new T.PointLight(0xffb065,1.6,9,1.6);light.position.set(0,.7,0);light.castShadow=false;g.add(light);
  return {g,flame,gl,light,flick(t){const f=1+.12*Math.sin(t*23)+.08*Math.sin(t*37+1);flame.scale.set(1,f,1);light.intensity=1.5*f;gl.material.opacity=.75*f;}};
};
H.book=function(parent,x,y,z,w,h,d,color,o={}){
  const g=G(parent,x,y,z,{ry:o.ry??0});if(o.rz)g.rotation.z=o.rz;
  add(g,box(w,h,d),M(color,{r:.75}),0,h/2,0);
  add(g,box(w*.96,h*.86,d*1.01),M(0xeee4cc,{r:.9}),w*.03,h/2,0);
  return g;
};
H.bookStack=function(parent,x,y,z,n,o={}){
  const cols=o.colors??[0x7a3b2a,0x2f5f6b,0x8a6a2f,0x3f4f7a,0x6b3b5a];let yy=0;const g=G(parent,x,y,z);
  for(let i=0;i<n;i++){const h=.12+rnd(i+x)*.08;H.book(g,(rnd(i*3+z)-.5)*.15,yy,0,.9+rnd(i)*.3,h,.65+rnd(i*7)*.2,cols[i%cols.length],{ry:(rnd(i*5)-.5)*.3});yy+=h;}
  return g;
};
/* 연필: 축이 x, 길이 len */
H.pencil=function(parent,len=1.6,color=0xe8b23a,o={}){
  const g=G(parent,0,0,0),r=o.r??.055;
  add(g,cyl(r,r,len*.82,6),M(color,{r:.5}),0,0,0,{rz:-PI/2});
  add(g,new T.ConeGeometry(r,len*.14,6),M(0xe6c49a,{r:.8}),len*.48,0,0,{rz:-PI/2});
  add(g,new T.ConeGeometry(r*.35,len*.05,8),M(0x2a2d33,{m:.4,r:.35}),len*.56,0,0,{rz:-PI/2});
  if(o.eraser){add(g,cyl(r*1.05,r*1.05,len*.06,12),M(0xb9bcc2,{m:.8,r:.3}),-len*.43,0,0,{rz:-PI/2});add(g,cyl(r,r,len*.06,12),M(0xe48a9a,{r:.7}),-len*.49,0,0,{rz:-PI/2});}
  return g;
};
/* 도꼬마리 열매: 가시를 인스턴스로 */
H.burrBall=function(parent,r,o={}){
  const g=G(parent,0,0,0);
  add(g,sph(r,16,12),M(o.c??0x8a7340,{r:.9}),0,0,0,{s:[1,1.25,1]});
  const n=o.n??60,cone=new T.ConeGeometry(r*.1,r*.55,5);cone.translate(0,r*.27,0);
  const inst=new T.InstancedMesh(cone,M(o.sc??0xb39858,{r:.8}),n);inst.castShadow=true;const d=new T.Object3D();
  for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,rr=Math.sqrt(1-y*y),a=i*2.39996;const dir=V3(Math.cos(a)*rr,y*1.25,Math.sin(a)*rr).normalize();
    d.position.copy(dir).multiplyScalar(r*.95).multiply(V3(1,1.2,1));d.quaternion.setFromUnitVectors(V3(0,1,0),dir);d.updateMatrix();inst.setMatrixAt(i,d.matrix);}
  g.add(inst);return g;
};
/* 해상 시계: 문자판이 +z */
H.chronometer=function(parent,r=1){
  const g=G(parent,0,0,0),silver=M(0xd9d6cc,{m:.9,r:.25});
  add(g,cyl(r,r,r*.35,48),silver,0,0,0,{rx:PI/2});
  add(g,new T.TorusGeometry(r*.98,r*.06,12,48),M(0xc99a52,{m:.9,r:.25}),0,0,r*.18);
  const face=canvasTex(512,512,(c,w)=>{c.fillStyle='#f4efe1';c.fillRect(0,0,w,w);c.translate(256,256);
    c.strokeStyle='#3a3329';c.lineWidth=3;c.beginPath();c.arc(0,0,236,0,TAU);c.stroke();
    const R=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];c.fillStyle='#262019';c.font='bold 46px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    R.forEach((s,i)=>{const a=i/12*TAU-PI/2;c.save();c.translate(Math.cos(a)*188,Math.sin(a)*188);c.rotate(a+PI/2);c.fillText(s,0,0);c.restore();});
    for(let i=0;i<60;i++){const a=i/60*TAU;c.lineWidth=i%5?2:5;c.beginPath();c.moveTo(Math.cos(a)*222,Math.sin(a)*222);c.lineTo(Math.cos(a)*(i%5?210:200),Math.sin(a)*(i%5?210:200));c.stroke();}
    c.lineWidth=2;c.beginPath();c.arc(0,90,52,0,TAU);c.stroke();c.beginPath();c.arc(0,-82,40,0,TAU);c.stroke();
    c.font='bold 22px Georgia,serif';c.fillText('H4',0,-82);});
  add(g,new T.CircleGeometry(r*.93,48),M(0xffffff,{map:face,r:.5}),0,0,r*.181,{cast:false});
  const hand=(len,w,col,z)=>{const p=G(g,0,0,r*.19+z);add(p,box(w,len,.01),M(col,{m:.6,r:.3}),0,len*.4,0,{cast:false});return p;};
  const hr=hand(r*.5,r*.07,0x1d1a16,.01),mn=hand(r*.78,r*.045,0x1d1a16,.02),sec=G(g,0,r*.35,r*.22);add(sec,box(r*.015,r*.18,.01),M(0x2b4a8a),0,r*.07,0,{cast:false});
  add(g,sph(r*.05,10,8),M(0xc99a52,{m:.9,r:.3}),0,0,r*.24);
  add(g,cyl(r*.1,r*.1,r*.18,16),silver,0,r*1.06,0);add(g,new T.TorusGeometry(r*.13,r*.03,8,20),M(0xc99a52,{m:.9,r:.3}),0,r*1.22,0);
  return {g,hr,mn,sec};
};
/* 릴리엔탈 글라이더: 날개 폭이 x, 앞이 +z */
H.lilienthal=function(parent,o={}){
  const g=G(parent,0,0,0),cloth=M(o.cloth??0xe8dcc0,{r:.85,side:T.DoubleSide,t:true,o:.94}),rib=M(0x6b4a2e,{r:.7});
  const LE=u=>.75*(1-u*u)+.1,TE=u=>-1.35*(1-Math.pow(u,1.5))-.06*Math.abs(Math.sin(PI*u*7));
  [-1,1].forEach(sgn=>{
    const s=new T.Shape(),N=40;s.moveTo(.18,TE(0));
    for(let i=0;i<=N;i++){const u=i/N;s.lineTo(.18+3.3*u,LE(u)-.05*u);}
    for(let i=N;i>=0;i--){const u=i/N;s.lineTo(.18+3.3*u,TE(u)*(1-u*.25)-.03);}
    const geo=new T.ShapeGeometry(s);geo.rotateX(PI/2);
    const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,.12*Math.sin(PI*Math.min(1,x/3.5))+.06*Math.cos(z));}geo.computeVertexNormals();
    const w=add(g,geo,cloth,0,0,0,{s:[sgn,1,1]});w.castShadow=true;
    for(let k=0;k<=8;k++){const u=k/8,x=(.18+3.3*u)*sgn,zt=TE(u)*(1-u*.25)-.03;rod(g,[sgn*.2,.06,.1],[x,.12*Math.sin(PI*Math.min(1,Math.abs(x)/3.5))+.02,zt],.018,rib,5);}
    rod(g,[sgn*.18,.06,LE(0)],[sgn*3.48,.04,.05],.02,rib,5);
  });
  // 꼬리
  const tail=new T.Shape();tail.moveTo(0,0);tail.absarc(0,0,.7,PI*.15,PI*.85,false);tail.lineTo(0,0);
  const tg=new T.ShapeGeometry(tail);tg.rotateX(PI/2);add(g,tg,cloth,0,.1,-2.6,{rx:0});
  const vg=new T.ShapeGeometry(tail);vg.rotateY(PI/2);add(g,vg,cloth,0,.1,-2.55,{rz:0,s:[1,.8,1]}).rotation.set(0,0,0);
  rod(g,[0,.08,.8],[0,.1,-2.6],.025,rib,6);
  // 몸을 거는 틀
  rod(g,[-.3,.04,.2],[.3,.04,.2],.02,rib,5);rod(g,[-.3,.04,-.4],[.3,.04,-.4],.02,rib,5);
  return g;
};
/* 목성 무늬 */
H.jupiterTex=function(){
  return canvasTex(1024,512,(c,w,h)=>{
    const bands=[[0,'#e9dcc4'],[.08,'#c9a27e'],[.16,'#efe3cc'],[.24,'#b98a63'],[.31,'#e8d7b8'],[.38,'#a9764f'],[.45,'#f2e6cf'],[.5,'#e0c49c'],[.56,'#f1e4cb'],[.62,'#b57f58'],[.7,'#e6d3b2'],[.78,'#c49b74'],[.86,'#ede1c8'],[.93,'#b7977c'],[1,'#d8c8ad']];
    const gr=c.createLinearGradient(0,0,0,h);bands.forEach(([p,col])=>gr.addColorStop(p,col));c.fillStyle=gr;c.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){const y=rnd(i)*h,x=rnd(i*3.3)*w,l=20+rnd(i*7)*120;c.strokeStyle=`rgba(${rnd(i*2)>.5?'120,80,50':'250,240,225'},${.05+rnd(i*5)*.12})`;c.lineWidth=1+rnd(i*9)*3;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.3,y+4*Math.sin(i),x+l*.6,y-4,x+l,y+2);c.stroke();}
    c.save();c.translate(w*.62,h*.64);c.scale(1.9,1);const rs=c.createRadialGradient(0,0,2,0,0,26);rs.addColorStop(0,'#b8513a');rs.addColorStop(.7,'#c96a4a');rs.addColorStop(1,'rgba(200,120,90,0)');c.fillStyle=rs;c.beginPath();c.arc(0,0,26,0,TAU);c.fill();c.restore();
  });
};
/* 단순한 개: 머리가 +x */
H.dog=function(parent,o={}){
  const g=G(parent,0,0,0),fur=M(o.c??0xc8955a,{r:.9}),dark=M(o.d??0x6b4428,{r:.9});
  add(g,sph(.35,18,12),fur,0,.62,0,{s:[1.5,.85,.8]});
  const head=G(g,.55,.92,0);add(head,sph(.2,16,12),fur,0,0,0);add(head,box(.22,.13,.15),fur,.18,-.05,0);add(head,sph(.04,8,6),M(0x1a1a1a),.3,-.02,0);
  [-.11,.11].forEach(z=>add(head,box(.07,.18,.1),dark,-.04,.02,z*1.2,{rx:z>0?.4:-.4}));
  const tail=G(g,-.5,.75,0,{rz:.8});add(tail,cyl(.03,.05,.35,8),fur,0,.17,0);
  const legs=[[.32,.14],[.32,-.14],[-.32,.14],[-.32,-.14]].map(([x,z])=>{const l=G(g,x,.5,z);add(l,cyl(.06,.05,.5,8),fur,0,-.25,0);return l;});
  return {g,head,tail,legs};
};
})();
