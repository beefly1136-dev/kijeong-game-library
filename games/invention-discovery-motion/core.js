/* 발명과 발견 · 3D 공통 엔진 (three.js r128)
   S3.def(key, build)            장면 등록. build() → {scene, update(lt), cam(lt), labels:[{at, text, t0, t1, cls}]}
   S3.frame(key, lt, w, h)       장면 시간 lt의 화면을 그림
   S3.labels(key, lt)            이름표 화면 위치 [{text, x, y, op, cls}] (x, y는 0~1)
   모든 움직임은 장면 시간 lt만으로 정해집니다(되감기·건너뛰기 가능). */
(function(){
'use strict';
const T=window.THREE;
const BUILD={},S={};
window.S3={ok:false,def:(k,f)=>{BUILD[k]=f;}};
if(!T)return;
let renderer;
try{
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  if(!renderer.getContext())throw 0;
}catch(e){return;}
renderer.outputEncoding=T.sRGBEncoding;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;

const PI=Math.PI,TAU=PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,k)=>a+(b-a)*k;
const eo=x=>1-Math.pow(1-x,3);
const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const eback=x=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};
const rnd=i=>{const s=Math.sin(i*12.9898+78.233)*43758.5453;return s-Math.floor(s);};
const V3=(x,y,z)=>new T.Vector3(x,y,z);
const tiny=.0001;
const LIN=h=>new T.Color(h).convertSRGBToLinear();

function M(color,o={}){
  return new T.MeshStandardMaterial({color:LIN(color),roughness:o.r??.7,metalness:o.m??0,
    emissive:LIN(o.e??0x000000),emissiveIntensity:o.ei??1,transparent:!!o.t,opacity:o.o??1,
    flatShading:!!o.flat,side:o.side??T.FrontSide,depthWrite:o.dw??true,map:o.map||null});
}
function B(color,o={}){return new T.MeshBasicMaterial({color:LIN(color),transparent:!!o.t,opacity:o.o??1,side:o.side??T.FrontSide,depthWrite:o.dw??true,blending:o.add?T.AdditiveBlending:T.NormalBlending,map:o.map||null,fog:o.fog??true});}
function add(parent,geo,mat,x=0,y=0,z=0,o={}){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);
  m.castShadow=o.cast??true;m.receiveShadow=o.recv??true;
  if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;
  if(o.s!==undefined){if(Array.isArray(o.s))m.scale.set(...o.s);else m.scale.setScalar(o.s);}
  parent.add(m);return m;
}
function G(parent,x=0,y=0,z=0,o={}){const g=new T.Group();g.position.set(x,y,z);if(o.ry)g.rotation.y=o.ry;if(o.rx)g.rotation.x=o.rx;if(o.rz)g.rotation.z=o.rz;if(o.s)g.scale.setScalar(o.s);parent.add(g);return g;}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const cyl=(rt,rb,h,s=24)=>new T.CylinderGeometry(rt,rb,h,s);
const sph=(r,w=24,h=16,...a)=>new T.SphereGeometry(r,w,h,...a);
const YA=V3(0,1,0);
function rod(parent,a,b,r,mat,s=10,o={}){
  a=Array.isArray(a)?V3(...a):a;b=Array.isArray(b)?V3(...b):b;
  const d=b.clone().sub(a),len=d.length();
  const m=add(parent,cyl(o.r2??r,r,len,s),mat,0,0,0,o);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(YA,d.normalize());return m;
}
function setRod(m,a,b){const d=b.clone().sub(a),len=d.length();m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(YA,d.normalize());m.scale.set(1,Math.max(tiny,len/m.geometry.parameters.height),1);}

function lights(scene,o={}){
  const h=new T.HemisphereLight(o.sky??0xfff1dc,o.ground??0x3a3020,o.hemi??.8);scene.add(h);
  const d=new T.DirectionalLight(o.sun??0xffffff,o.si??1.3);
  d.position.set(...(o.dir??[8,14,9]));d.castShadow=o.shadow??true;
  d.shadow.mapSize.set(o.sm??2048,o.sm??2048);
  const s=o.ss??14,c=d.shadow.camera;c.left=-s;c.right=s;c.top=s;c.bottom=-s;c.near=.5;c.far=80;
  d.shadow.bias=-.0005;d.shadow.normalBias=.03;
  if(o.tg){d.target.position.set(...o.tg);d.position.add(V3(...o.tg));}
  scene.add(d);scene.add(d.target);
  if(o.fill){const f=new T.DirectionalLight(o.fill,o.fi??.4);f.position.set(-8,5,-6);scene.add(f);}
  return {hemi:h,sun:d};
}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
function sky(scene,stops){
  scene.background=canvasTex(8,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);stops.forEach(([p,c])=>g.addColorStop(p,c));x.fillStyle=g;x.fillRect(0,0,w,h);});
}
function stars(parent,n,R,o={}){
  const pos=[],col=[];
  for(let i=0;i<n;i++){
    const u=rnd(i*3.1+1),v=rnd(i*7.7+2);let th=TAU*u,ph=Math.acos(2*v-1);
    if(o.upper)ph=ph*.5;
    const r=R*(.85+.3*rnd(i+.5));pos.push(r*Math.sin(ph)*Math.cos(th),r*Math.cos(ph),r*Math.sin(ph)*Math.sin(th));
    const k=.6+.4*rnd(i*1.3),tint=rnd(i*5.1);col.push(k*(tint>.8?1:.85),k*.92,k*(tint<.25?1:.9));
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const p=new T.Points(g,new T.PointsMaterial({size:o.size??.12,vertexColors:true,sizeAttenuation:true,transparent:true,opacity:o.op??1,fog:false,depthWrite:false}));
  parent.add(p);return p;
}
/* 풀잎 무리: 범위 안에 원뿔 잎을 흩뿌림 */
function grass(parent,o){
  const n=o.n??3000,geo=new T.ConeGeometry(o.w??.035,o.h??.32,3,1);geo.translate(0,(o.h??.32)/2,0);
  const mesh=new T.InstancedMesh(geo,M(0xffffff,{r:.9}),n);mesh.receiveShadow=true;
  const d=new T.Object3D(),cols=o.colors??[0x6f9a45,0x88ad4f,0x5c8a3e,0x9fbf5c];let k=0;
  for(let i=0;i<n*3&&k<n;i++){
    const x=lerp(o.x0,o.x1,rnd(i*1.7+.3)),z=lerp(o.z0,o.z1,rnd(i*2.9+.7));
    if(o.avoid&&o.avoid(x,z))continue;
    d.position.set(x,o.y??0,z);d.rotation.set((rnd(i)-.5)*.5,rnd(i*3)*TAU,(rnd(i*5)-.5)*.5);d.scale.set(1,.6+rnd(i*9)*.9,1);d.updateMatrix();
    mesh.setMatrixAt(k,d.matrix);mesh.setColorAt(k,LIN(cols[Math.floor(rnd(i*11)*cols.length)]));k++;
  }
  mesh.count=k;parent.add(mesh);return mesh;
}
function tree(parent,x,z,s=1,kind='round',o={}){
  const g=G(parent,x,o.y??0,z,{s,ry:rnd(x*3+z)*TAU});
  const trunk=M(o.trunk??0x7a5535,{r:.95});
  if(kind==='pine'){
    add(g,cyl(.12,.18,1,8),trunk,0,.5,0);
    const c=M(o.leaf??0x3f6e45,{r:.9,flat:true});
    [[1.1,1.5,1.2],[.85,1.3,2],[.6,1.1,2.7]].forEach(([r,h,y])=>add(g,new T.ConeGeometry(r,h,8),c,0,y,0));
  }else{
    add(g,cyl(.13,.2,1.6,8),trunk,0,.8,0);
    const c=M(o.leaf??0x5f8f43,{r:.9,flat:true}),c2=M(o.leaf2??0x77a54d,{r:.9,flat:true});
    [[0,2.1,0,.95],[.55,1.8,.2,.7],[-.5,1.85,-.15,.72],[.1,2.6,-.1,.65],[-.2,1.7,.45,.6]].forEach(([a,b,c3,r],i)=>add(g,new T.IcosahedronGeometry(r,1),i%2?c2:c,a,b,c3));
  }
  return g;
}
function rock(parent,x,y,z,s=1,color=0x8a8478,o={}){
  const geo=new T.DodecahedronGeometry(1,o.det??0);
  return add(parent,geo,M(color,{r:.95,flat:true}),x,y,z,{s:[s*(1+rnd(x)*.4),s*(.55+rnd(z)*.3),s*(.9+rnd(x+z)*.4)],ry:rnd(x*z)*TAU});
}
function bush(parent,x,z,s=1,color=0x5f8f43){const g=G(parent,x,0,z,{s});const m=M(color,{r:.9,flat:true});[[0,.35,0,.5],[.4,.28,.1,.38],[-.38,.3,-.05,.4]].forEach(([a,b,c,r])=>add(g,new T.IcosahedronGeometry(r,1),m,a,b,c));return g;}
function cloud(parent,x,y,z,s=1){const g=G(parent,x,y,z,{s});const m=M(0xffffff,{r:1,e:0xffffff,ei:.25});[[0,0,0,1],[1,-.2,0,.75],[-1,-.25,.1,.7],[.4,.45,0,.7],[-.45,.35,0,.6]].forEach(([a,b,c,r])=>add(g,sph(r,14,10),m,a,b,c,{cast:false,recv:false}));return g;}
function lathe(parent,pts,mat,x=0,y=0,z=0,seg=40){const g=new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(a,b)),seg);return add(parent,g,mat,x,y,z);}
function gearGeo(r,teeth,th,hole=.0){
  const s=new T.Shape(),n=teeth*4;
  for(let i=0;i<=n;i++){const a=i/n*TAU,q=i%4,rr=q===1||q===2?r:r*.82;const x=rr*Math.cos(a),y=rr*Math.sin(a);i?s.lineTo(x,y):s.moveTo(x,y);}
  if(hole){const h=new T.Path();h.absarc(0,0,hole,0,TAU,true);s.holes.push(h);}
  const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelSize:th*.12,bevelThickness:th*.12,bevelSegments:1,curveSegments:6});g.translate(0,0,-th/2);return g;
}
/* 바퀴들: 모두 z축이 굴대 */
function spokeWheel(parent,r,o={}){
  const g=G(parent,0,0,0),rimM=o.rim??M(0x8a5a32,{r:.8}),spM=o.spoke??M(0xb07a45,{r:.8});
  add(g,new T.TorusGeometry(r,o.rt??r*.07,10,48),rimM,0,0,0);
  if(o.iron)add(g,new T.TorusGeometry(r+r*.06,r*.035,8,48),M(0x3d3d3d,{m:.6,r:.45}),0,0,0);
  const n=o.n??10;for(let i=0;i<n;i++){const a=i/n*TAU;rod(g,[0,0,0],[r*Math.cos(a),r*Math.sin(a),0],o.sr??r*.035,spM,6);}
  add(g,cyl(r*.16,r*.16,o.hub??r*.35,16),o.hubM??M(0x5a3a22,{r:.7}),0,0,0,{rx:PI/2});
  return g;
}
function solidWheel(parent,r,th,o={}){
  const g=G(parent,0,0,0),w=M(o.c??0xa67646,{r:.95});
  add(g,cyl(r,r,th,32),w,0,0,0,{rx:PI/2});
  const dark=M(0x6d4a2b,{r:.95});[-r*.35,r*.35].forEach(y=>add(g,box(r*1.9,r*.03,th*1.02),dark,0,y,0));
  add(g,cyl(r*.2,r*.2,th*1.6,14),M(0x5a3a22),0,0,0,{rx:PI/2});
  return g;
}
function tireWheel(parent,r,o={}){
  const g=G(parent,0,0,0);
  add(g,new T.TorusGeometry(r*.78,r*.24,14,40),M(0x1d1d1f,{r:.85}),0,0,0);
  add(g,cyl(r*.6,r*.6,r*.36,28),M(o.rim??0xc9ccd2,{m:.8,r:.3}),0,0,0,{rx:PI/2});
  const d=M(0x55585e,{m:.7,r:.4});for(let i=0;i<5;i++){const a=i/5*TAU;add(g,box(r*.5,r*.12,r*.4),d,Math.cos(a)*r*.28,Math.sin(a)*r*.28,0,{rz:a});}
  return g;
}
/* 사람: 키 약 1.7, 발이 원점 */
function person(parent,o={}){
  const g=G(parent,0,0,0),skin=M(o.skin??0xe7b98f,{r:.8}),cloth=M(o.cloth??0x3f6f9a,{r:.85}),pants=M(o.pants??0x3b3a46,{r:.9}),hairM=M(o.hair??0x2b2118,{r:.9});
  const legL=G(g,-.11,.86,0),legR=G(g,.11,.86,0);
  [legL,legR].forEach(l=>{add(l,cyl(.075,.065,.82,10),pants,0,-.41,0);add(l,box(.13,.08,.26),M(0x2a211c),0,-.82,.05);});
  const torso=G(g,0,.86,0);
  add(torso,cyl(.2,.17,.62,14),cloth,0,.31,0);
  if(o.coat)add(torso,cyl(.22,.3,.55,14),cloth,0,-.05,0);
  const head=G(torso,0,.78,0);add(head,sph(.15,18,14),skin,0,.06,0);
  add(head,sph(.155,18,12,0,TAU,0,PI*.55),hairM,0,.08,-.01,{s:[1,1,1]});
  if(o.beard)add(head,sph(.1,12,10),hairM,0,-.04,.08,{s:[1,1,.6]});
  if(o.hat==='top'){add(head,cyl(.13,.13,.24,16),M(0x1f1f24),0,.3,0);add(head,cyl(.22,.22,.02,16),M(0x1f1f24),0,.19,0);}
  if(o.hat==='cap')add(head,sph(.16,16,10,0,TAU,0,PI/2),M(o.capc??0x7a3b2a),0,.12,0);
  const armL=G(torso,-.25,.56,0),armR=G(torso,.25,.56,0);
  [armL,armR].forEach(a=>{add(a,cyl(.06,.05,.58,8),cloth,0,-.29,0);add(a,sph(.055,8,6),skin,0,-.6,0);});
  return {g,torso,head,armL,armR,legL,legR};
}
function sit(p,k=1){p.legL.rotation.x=p.legR.rotation.x=-1.45*k;}
/* 말: 머리가 +x */
function horse(parent,color=0x8a5a3a,o={}){
  const g=G(parent,0,0,0),m=M(color,{r:.75}),dark=M(o.mane??0x2d1f17,{r:.9});
  add(g,sph(.5,20,14),m,0,1.25,0,{s:[1.55,.85,.78]});
  const neck=G(g,.62,1.42,0,{rz:-.75});add(neck,cyl(.2,.27,.8,12),m,0,.35,0);
  add(neck,box(.08,.75,.06),dark,-.18,.38,0);
  const head=G(neck,0,.78,0,{rz:.3});add(head,box(.62,.24,.26),m,.22,0,0);add(head,box(.2,.2,.22),M(0x3a2a20),.53,-.03,0);
  [-.07,.07].forEach(z=>add(head,new T.ConeGeometry(.05,.16,6),m,-.02,.17,z));
  const tail=G(g,-.78,1.35,0,{rz:.6});add(tail,cyl(.05,.11,.7,8),dark,0,-.35,0);
  const legs=[[.5,.2],[.5,-.2],[-.52,.2],[-.52,-.2]].map(([x,z])=>{const l=G(g,x,1.05,z);add(l,cyl(.08,.06,1.02,8),m,0,-.5,0);add(l,cyl(.075,.085,.1,8),M(0x222222),0,-1.0,0);return l;});
  return {g,legs,neck,tail};
}
function gait(h,t,sp=7,amp=.45){h.legs.forEach((l,i)=>{l.rotation.z=Math.sin(t*sp+(i===0||i===3?0:PI))*amp;});h.neck.rotation.z=-.75+Math.sin(t*sp*2)*.04;h.tail.rotation.z=.6+Math.sin(t*3)*.08;}
/* 카메라 키프레임: [[t,[px,py,pz],[tx,ty,tz]], ...] */
function camKeys(keys,o={}){
  return lt=>{
    let i=0;while(i<keys.length-1&&lt>keys[i+1][0])i++;
    const a=keys[i],b=keys[Math.min(i+1,keys.length-1)];
    const k=a===b?0:eio(seg(lt,a[0],b[0]));
    const pos=a[1].map((v,j)=>lerp(v,b[1][j],k)),tg=a[2].map((v,j)=>lerp(v,b[2][j],k));
    const sw=o.sway??.06;pos[0]+=Math.sin(lt*.4)*sw;pos[1]+=Math.sin(lt*.33+1)*sw*.6;
    return {pos,tg,fov:a[3]!==undefined?lerp(a[3],b[3]??a[3],k):o.fov};
  };
}
function plane(parent,w,h,mat,x=0,y=0,z=0,o={}){return add(parent,new T.PlaneGeometry(w,h,o.sx??1,o.sy??1),mat,x,y,z,{...o,cast:o.cast??false});}
function ground(parent,w,d,color,o={}){return add(parent,new T.PlaneGeometry(w,d),M(color,{r:1}),o.x??0,o.y??0,o.z??0,{rx:-PI/2,cast:false});}
function glow(parent,color,size,x=0,y=0,z=0,op=.8){
  const t=canvasTex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,color:LIN(color),transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  s.position.set(x,y,z);s.scale.setScalar(size);parent.add(s);return s;
}
function pop(obj,k){obj.visible=k>.001;obj.scale.setScalar(Math.max(tiny,k));}

const H={T,PI,TAU,clamp,seg,lerp,eo,eio,eback,rnd,V3,tiny,LIN,M,B,add,G,box,cyl,sph,rod,setRod,lights,canvasTex,sky,stars,grass,tree,rock,bush,cloud,lathe,gearGeo,spokeWheel,solidWheel,tireWheel,person,sit,horse,gait,camKeys,plane,ground,glow,pop};

/* ---------- 렌더 ---------- */
const camera=new T.PerspectiveCamera(38,16/9,.1,400);
function get(k){if(!S[k]&&window.S3.gate&&!window.S3.gate())return null;if(!S[k]&&BUILD[k]){S[k]=BUILD[k](H);S[k].camera=camera.clone();}return S[k];}
// 느린 컴퓨터: 프레임 간격이 계속 길면 해상도를 단계적으로 낮춥니다.
const CAPS=[1920,1440,1100,820];let level=0,lastCall=0,samples=[];
function watch(){const now=performance.now(),dt=now-lastCall;lastCall=now;if(dt>8&&dt<250)samples.push(dt);
  if(samples.length>=50){const avg=samples.reduce((a,b)=>a+b,0)/samples.length;samples=[];
    if(avg>40&&level<CAPS.length-1){level++;if(level>=2&&renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;
      Object.values(S).forEach(s=>s.scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);}));}}}}
function frame(key,lt,w,h){
  const s=get(key);if(!s)return null;watch();
  const cap=Math.min(1,CAPS[level]/Math.max(1,w)),rw=Math.max(2,Math.round(w*cap)),rh=Math.max(2,Math.round(h*cap));
  const el=renderer.domElement;if(el.width!==rw||el.height!==rh)renderer.setSize(rw,rh,false);
  s.update(lt);const c=s.cam(lt),cam=s.camera;
  cam.fov=c.fov??38;cam.aspect=rw/rh;cam.position.set(...c.pos);cam.lookAt(...c.tg);cam.updateProjectionMatrix();
  renderer.render(s.scene,cam);s.ready=true;s.lt=lt;return el;
}
const tmp=new T.Vector3();
function labels(key,lt){
  const s=S[key];if(!s||!s.ready||!s.labels)return [];
  return s.labels.filter(l=>lt>=l.t0-.4&&lt<=l.t1+.4).map(l=>{
    const at=typeof l.at==='function'?l.at(lt):l.at;tmp.copy(Array.isArray(at)?V3(...at):at).project(s.camera);
    const op=Math.min(seg(lt,l.t0-.01,l.t0+.4),1-seg(lt,l.t1-.4,l.t1));
    return {text:l.text,x:(tmp.x+1)/2,y:(1-tmp.y)/2,op:tmp.z<1?op:0,cls:l.cls||''};
  });
}
function warm(keys){keys.forEach(k=>get(k));}
// 장면을 미리 만들고 셰이더를 컴파일해, 처음 보일 때 멈칫하지 않게 함(숨은 물체 포함)
function prepare(k){const s=get(k);if(!s||s.prepared)return;s.update(0);const hid=[];s.scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true;}});
  try{const c=s.cam(0),cam=s.camera;cam.fov=c.fov??38;cam.aspect=16/9;cam.position.set(...c.pos);cam.lookAt(...c.tg);cam.updateProjectionMatrix();
    renderer.compile(s.scene,cam);renderer.setRenderTarget(warmRT);renderer.render(s.scene,cam);renderer.setRenderTarget(null);}catch(e){}
  hid.forEach(o=>o.visible=false);s.prepared=true;}
const warmRT=new T.WebGLRenderTarget(160,90);warmRT.texture.encoding=T.sRGBEncoding;
Object.assign(window.S3,{ok:true,H,canvas:renderer.domElement,frame,labels,warm,prepare,get quality(){return level;}});
})();
