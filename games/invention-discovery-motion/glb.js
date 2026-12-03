/* 발명과 발견 · 외부 3D 모형(GLB) 불러오기
   models/*.glb 를 모두 불러온 뒤에 장면을 만듭니다(S3.gate).
   파일이 없거나 불러오지 못한 모형은 코드로 만든 기존 모형이 그대로 쓰입니다. */
(function(){
'use strict';
if(!window.S3||!S3.ok)return;
const H=S3.H,T=H.T,PI=Math.PI,TAU=PI*2;
const ALL=['horse_brown','horse_white','stork','dog','person_potter','person_charioteer','person_coachman','person_galileo','person_demestral','person_lilienthal','person_mcmillan','people_spectators','students','sailing_ship','sneaker_velcro','backpack_velcro','potters_wheel','wooden_cart','chariot','carriage','car','mars_rover','galileo_telescope','marine_chronometer','mcmillan_bicycle','lilienthal_glider','brick_kiln'];
const NAMES=window.GLB_ONLY||ALL;
const lib={};
S3.modelsTotal=NAMES.length;S3.modelsLoaded=0;S3.modelsDone=!T.GLTFLoader;
S3.gate=()=>S3.modelsDone;
if(T.GLTFLoader){
  const L=new T.GLTFLoader();
  const fin=()=>{S3.modelsLoaded++;if(S3.modelsLoaded>=NAMES.length){S3.modelsDone=true;S3.modelsAt=performance.now();}};
  const ok=n=>g=>{
    g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    g.scene.updateMatrixWorld(true);g.box=new T.Box3().setFromObject(g.scene);lib[n]=g;fin();};
  // window.GLB_DATA(이름→base64)가 있으면 그것을, 없으면 models/*.glb 파일을 씀
  const D=window.GLB_DATA||{};
  NAMES.forEach(n=>{
    if(D[n]){try{const b=atob(D[n]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);L.parse(u.buffer,'',ok(n),()=>fin());}catch(e){fin();}}
    else L.load('models/'+n+'.glb',ok(n),undefined,()=>fin());
  });
}
H.has=n=>!!lib[n];
/* H.glb(부모, 이름, {face:'x'|'-x'|'-z', s, h, x,y,z, ry})
   face:'x' → 모형의 앞(+z)이 +x를 향하게. h: 높이를 h로 맞춤. */
H.glb=function(parent,name,o={}){
  const src=lib[name];if(!src)return null;
  const g=new T.Group(),root=src.scene.clone(true);g.add(root);
  root.rotation.y={x:PI/2,'-x':-PI/2,'-z':PI}[o.face]||0;
  const sz=src.box.getSize(new T.Vector3());
  g.scale.setScalar(o.h?o.h/sz.y:(o.s??1));
  g.position.set(o.x||0,o.y||0,o.z||0);if(o.ry)g.rotation.y=o.ry;
  parent.add(g);
  const parts={};root.traverse(x=>{if(x.name&&!parts[x.name])parts[x.name]=x;});
  const base={};Object.entries(parts).forEach(([k,v])=>base[k]=v.rotation.clone());
  let mixer=null;const acts={};
  if(src.animations.length){mixer=new T.AnimationMixer(root);src.animations.forEach(c=>acts[c.name]=mixer.clipAction(c));}
  return {g,root,parts,
    p:k=>parts[k],
    /* 기본 자세에 더해 축 회전(바퀴·바늘) */
    spin(k,axis,a){const n=parts[k];if(n)n.rotation[axis]=base[k][axis]+a;},
    /* 애니메이션을 시간 t(초)로 맞춤(되감기 가능) */
    anim(clip,t){if(!mixer||!acts[clip])return;Object.values(acts).forEach(a=>{if(a!==acts[clip])a.stop();});
      const a=acts[clip];a.play();a.time=((t%a.getClip().duration)+a.getClip().duration)%a.getClip().duration;mixer.update(0);},
    hide(...ks){ks.forEach(k=>{if(parts[k])parts[k].visible=false;});}
  };
};

/* ---- 기존 모형 함수 바꿔 끼우기 ---- */
// 말: 머리가 +x, 높이 약 2.3
const _horse=H.horse,_gait=H.gait;
H.horse=function(parent,color=0x8a5a3a,o={}){
  const c=new T.Color(color),light=(c.r+c.g+c.b)/3>.75;
  const m=H.glb(parent,light?'horse_white':'horse_brown',{face:'x',h:2.3});
  if(!m)return _horse(parent,color,o);
  return {g:m.g,glb:m,legs:[],neck:null,tail:null};
};
H.gait=function(h,t,sp=7,amp=.45){if(h.glb)h.glb.anim('walk',t*sp/TAU*1.2);else _gait(h,t,sp,amp);};

// 개: 머리가 +x
const _dog=H.dog;
H.dog=function(parent,o={}){
  const m=H.glb(parent,'dog',{face:'x',h:1.05});
  if(!m)return _dog(parent,o);
  const dummy=()=>new T.Object3D();
  return {g:m.g,glb:m,head:m.p('head'),tail:dummy(),legs:[dummy(),dummy(),dummy(),dummy()]};
};

// 망원경: 접안부가 원점, 경통이 +x, 길이 2.78
const _scope=H.telescope,_tripod=H.tripod;
H.telescope=function(parent,o={}){
  const src=lib.galileo_telescope;if(!src)return _scope(parent,o);
  const tube=src.scene.getObjectByName('optical_tube');if(!tube||!tube.geometry)return _scope(parent,o);
  tube.geometry.computeBoundingBox();const bb=tube.geometry.boundingBox,len=bb.max.z-bb.min.z;
  const g=new T.Group();parent.add(g);
  const m=new T.Mesh(tube.geometry,tube.material);m.castShadow=true;m.receiveShadow=true;
  m.rotation.y=PI/2;const k=2.78/len;m.scale.setScalar(k);m.position.x=-bb.min.z*k;
  m.position.y=-(bb.min.y+bb.max.y)/2*k;
  g.add(m);return g;
};
// 삼각대: 높이 h에 망원경 받침
H.tripod=function(parent,h,o={}){
  const m=H.glb(parent,'galileo_telescope',{});
  if(!m)return _tripod(parent,h,o);
  m.hide('optical_tube');const piv=lib.galileo_telescope.scene.getObjectByName('optical_tube').position.y;
  m.g.scale.setScalar(h/piv);return m.g;
};

// 해상 시계: 상자째. {g,hr,mn,sec} (바늘은 rotation.z 로 돌림)
const _chrono=H.chronometer;
H.chronoBox=function(parent,width){
  const m=H.glb(parent,'marine_chronometer',{});if(!m)return null;
  const sz=lib.marine_chronometer.box.getSize(new T.Vector3());m.g.scale.setScalar(width/sz.x);
  const hand=k=>({rotation:{set z(v){m.spin(k,'z',v);}}});
  return {g:m.g,glb:m,hr:hand('hour_hand'),mn:hand('minute_hand'),sec:hand('second_hand')};
};

// 릴리엔탈 글라이더: 날개 폭 x(±3.5), 앞 +z
const _lil=H.lilienthal;
H.lilienthal=function(parent,o={}){
  const m=H.glb(parent,'lilienthal_glider',{s:1.16});
  if(!m)return _lil(parent,o);
  m.g.position.y=-.35;return m.g;
};
})();
