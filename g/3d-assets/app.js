(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {models,categories}=window.ASSET_CATALOG;
  const filters=$('filters'), groups=$('groups'), query=$('query'), dialog=$('viewer');
  const normalize=text=>text.normalize('NFKC').toLocaleLowerCase('ko').replace(/[\s_-]+/g,'');
  const revision=asset=>asset.revision?`?v=${encodeURIComponent(asset.revision)}`:'';
  const file=asset=>`./models/${asset.id}.glb${revision(asset)}`;
  const downloadName=asset=>asset.downloadName??asset.id+'.glb';
  const preview=asset=>`./previews/${asset.id}.png${revision(asset)}`;
  const formatCount=new Intl.NumberFormat('ko-KR');
  const MB=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
  const formatSize=bytes=>bytes<1000000?`${formatCount.format(Math.round(bytes/1000))} KB`:`${MB.format(bytes/1000000)} MB`;
  const noMotion='none';
  const clipNames={
    bridge_traffic:'자동차 주행·보행자 걷기',
    walk:'걷기',flap:'날갯짓',tail_wag:'꼬리 흔들기',shape_pottery:'그릇 빚기',
    guide_reins:'고삐 조종',tug_reins:'고삐 당기기',look_up:'하늘 올려다보기',
    inspect_burr:'도꼬마리 살피기',shift_weight:'몸의 중심 옮기기',pedal:'페달 밟기',
    point_up:'하늘 가리키기',raise_hand:'손 들기',sail_away:'항해와 깃발 흔들림',
    open_strap:'붙임띠 열기',open_flap:'가방 덮개 열기',spin_clay:'물레 돌리기',
    roll_wheels:'바퀴 돌리기',survey:'카메라와 탐사 팔 조작',scan_sky:'망원경 방향 조절',
    tick:'초침 움직이기',treadle_drive:'발판과 바퀴 구동',glide:'활공',fire_flicker:'불꽃 타오르기'
  };
  let category='all', activeAsset, opener, attempt=0, pending, player, engines;

  const filterButtons=new Map();
  const categoryEntries=Object.entries(categories);
  const counts=new Map(categoryEntries.map(([key])=>[key,models.filter(asset=>asset.category===key).length]));
  for(const [key,label] of [['all','전체'],...categoryEntries]) {
    const b=document.createElement('button'); b.type='button'; b.textContent=label;
    const count=document.createElement('small'); count.textContent=key==='all'?models.length:counts.get(key);
    b.append(count);
    b.addEventListener('click',()=>{category=key;render();});
    filters.append(b); filterButtons.set(key,b);
  }

  const entries=models.map(asset=>{
    const card=$('card-template').content.firstElementChild.cloneNode(true);
    card.dataset.type=asset.category;
    card.querySelector('img').src=preview(asset);
    card.querySelector('.card-title').textContent=asset.name;
    const motion=card.querySelector('.motion-pill');
    motion.hidden=asset.clips.length===0;
    if(asset.clips.length)motion.textContent=clipNames[asset.clips[0]]??asset.clips[0];
    const button=card.querySelector('button');
    button.setAttribute('aria-label',`${asset.name} 3D로 보기`);
    button.addEventListener('click',()=>open(asset,button));
    const download=card.querySelector('a'); download.href=file(asset); download.download=downloadName(asset);
    download.setAttribute('aria-label',`${asset.name} GLB 받기`);
    const terms=normalize([asset.name,asset.id,downloadName(asset),asset.collection,asset.scene,asset.description,categories[asset.category],...asset.clips.map(name=>clipNames[name]??name)].join(' '));
    return {asset,card,terms};
  });
  function render(){
    for(const [key,b] of filterButtons)b.setAttribute('aria-pressed',String(key===category));
    const keywords=query.value.trim().split(/\s+/).map(normalize).filter(Boolean);
    const matches=entries.filter(({asset,terms})=>(category==='all'||asset.category===category)&&keywords.every(term=>terms.includes(term)));
    const fragment=document.createDocumentFragment();
    for(const [key,label] of categoryEntries){
      const group=matches.filter(({asset})=>asset.category===key);
      if(!group.length)continue;

      const section=document.createElement('section');
      section.className='asset-group';
      section.setAttribute('aria-labelledby',`group-${key}`);

      const heading=document.createElement('h3');
      heading.id=`group-${key}`;
      heading.textContent=label;
      const count=document.createElement('small');
      count.textContent=`${group.length}종`;
      heading.append(count);

      const grid=document.createElement('div');
      grid.className='cards';
      grid.append(...group.map(({card})=>card));
      section.append(heading,grid);
      fragment.append(section);
    }
    groups.replaceChildren(fragment);
    $('results').textContent=matches.length===models.length?`에셋 ${models.length}종`:`${models.length}종 중 ${matches.length}종`;
    $('empty').hidden=matches.length>0;
  }
  query.addEventListener('input',render);
  $('clear').addEventListener('click',()=>{category='all';query.value='';render();query.focus();});
  $('featured').addEventListener('click',event=>open(models.find(a=>a.id==='lilienthal_glider'),event.currentTarget));
  render();

  function updateUrl(asset){
    const url=new URL(location.href);
    if(asset)url.searchParams.set('model',asset.id);
    else url.searchParams.delete('model');
    history.replaceState(null,'',url);
    return url.href;
  }

  function source(path){
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script'); s.src=path;
      s.onload=resolve; s.onerror=()=>{s.remove();reject(new Error('3D script unavailable'));};
      document.head.append(s);
    });
  }

  function loadEngines(){
    engines??=(async()=>{
      if(!window.THREE)await source('./vendor/three.min.js');
      const imports=[];
      if(!window.THREE.GLTFLoader)imports.push(source('./vendor/GLTFLoader.js'));
      if(!window.THREE.OrbitControls)imports.push(source('./vendor/OrbitControls.js'));
      await Promise.all(imports);
      return window.THREE;
    })().catch(error=>{engines=undefined;throw error;});
    return engines;
  }

  async function copy(value){
    if(navigator.clipboard){
      try{await navigator.clipboard.writeText(value);return;}catch{}
    }
    const field=document.createElement('textarea');field.value=value;
    field.className='sr-only';dialog.append(field);field.select();
    const copied=document.execCommand('copy');field.remove();
    if(!copied)throw Error('Copy unavailable');
  }

  function disposeModel(model){
    const geometries=new Set(), materials=new Set(), maps=new Set();
    model.traverse(node=>{
      if(node.geometry)geometries.add(node.geometry);
      const sources=Array.isArray(node.material)?node.material:[node.material];
      for(const mat of sources)if(mat){materials.add(mat);for(const texture of Object.values(mat))if(texture?.isTexture)maps.add(texture);}
    });
    for(const geometry of geometries)geometry.dispose();
    for(const material of materials)material.dispose();
    for(const map of maps){map.dispose();map.image?.close?.();}
  }

  function makePlayer(T,gltf,asset){
    const stage=$('stage'), frame=$('viewport');
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
    renderer.outputEncoding=T.sRGBEncoding;
    stage.append(renderer.domElement);
    const scene=new T.Scene(), model=gltf.scene;
    const traffic=asset.category==='bridges'?model.getObjectByName('Bridge_Traffic'):null;
    scene.add(model,new T.HemisphereLight(0xfff5e8,0x8c83a9,1.04));
    const key=new T.DirectionalLight(0xfff4de,1.32); key.position.set(3,5,5); scene.add(key);
    const fill=new T.DirectionalLight(0xe0ecff,.45); fill.position.set(-4,3,-4); scene.add(fill);
    const bounds=new T.Box3().setFromObject(model), target=bounds.getCenter(new T.Vector3());
    const radius=Math.max(.01,bounds.getSize(new T.Vector3()).length()/2);
    const camera=new T.PerspectiveCamera(37,1,radius*.009,radius*35);
    const controls=new T.OrbitControls(camera,renderer.domElement);
    controls.enableDamping=true;controls.enablePan=false;controls.minDistance=radius*.60;controls.maxDistance=radius*9;
    controls.target.copy(target);
    const side=/horse|dog|sailing|bicycle|cart|chariot|carriage|^car$/.test(asset.id);
    const tall=/stork|glider/.test(asset.id);
    const direction=asset.camera??[side?6:2.8,tall?6:2.6,side?3.45:5.5];
    const vector=new T.Vector3(...direction).normalize();
    const start=target.clone().addScaledVector(vector,radius*3.71);
    const reset=()=>{controls.target.copy(target);camera.position.copy(start);controls.update();};
    reset();
    const resize=()=>{
      const width=frame.clientWidth, height=frame.clientHeight;
      if(!width||!height)return;
      renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
    };
    const observer=new ResizeObserver(resize);observer.observe(frame);resize();
    const mixer=new T.AnimationMixer(model), clock=new T.Clock();
    const moves=asset.parts.flatMap(name=>{
      const node=model.getObjectByName(name);
      return node?[{name,node,base:node.rotation.clone()}]:[];
    });
    let raf, elapsed=0, current, playing=false;
    function adjust(time){
      for(const {name,node,base} of moves){
        node.rotation.copy(base);
        if(name.startsWith('wheel_'))node.rotation.x+=time*2.7;
        else if(name.startsWith('treadle_'))node.rotation.x+=Math.sin(time*2.7+(name.endsWith('left')?0:Math.PI))*.23;
        else if(name==='turntable'||name==='kick_wheel')node.rotation.y+=time*2.3;
        else node.rotation.z-=time*({second_hand:.72,minute_hand:.16,hour_hand:.03}[name]??0);
      }
    }
    function frameLoop(){
      const dt=Math.min(clock.getDelta(),.05);
      if(playing){if(current==='parts'){elapsed+=dt;adjust(elapsed);}else mixer.update(dt);}
      controls.update();renderer.render(scene,camera);raf=requestAnimationFrame(frameLoop);
    }
    frameLoop();
    return {
      reset, zoom(factor){
        const offset=camera.position.clone().sub(controls.target);
        offset.setLength(T.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance));
        camera.position.copy(controls.target).add(offset);controls.update();
      },
      choose(next){
        mixer.stopAllAction();adjust(0);elapsed=0;playing=false;current=next;
        if(traffic)traffic.visible=next!==noMotion;
      },
      play(enabled){
        playing=enabled&&current!==noMotion;
        if(current==='parts'||current===noMotion)return;
        const clip=T.AnimationClip.findByName(gltf.animations,current);
        if(clip){const action=mixer.clipAction(clip);action.paused=!enabled;if(enabled)action.play();}
      },
      destroy(){cancelAnimationFrame(raf);observer.disconnect();controls.dispose();mixer.stopAllAction();mixer.uncacheRoot(model);disposeModel(model);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
    };
  }

  function setPlaying(playing){
    const button=$('play');
    button.disabled=$('motion-type').value===noMotion;
    const active=playing&&!button.disabled;
    button.setAttribute('aria-pressed',String(active));
    button.textContent=active?'일시 정지':'재생';
    player?.play(active);
  }

  async function open(asset,from){
    if(!asset)return;
    activeAsset=asset;opener=from;
    const id=++attempt;
    pending?.abort();pending=new AbortController();
    const signal=pending.signal;
    player?.destroy();player=null;
    $('model-title').textContent=asset.name;
    $('model-category').textContent=categories[asset.category];
    $('model-description').textContent=asset.description;
    $('model-file').textContent=downloadName(asset);
    $('model-context-label').textContent=asset.collection?'컬렉션':'출연 장면';
    $('model-scene').textContent=asset.collection??asset.scene;
    $('model-size').textContent=formatSize(asset.bytes);
    $('model-faces').textContent=formatCount.format(asset.faces);
    $('download').href=file(asset);$('download').download=downloadName(asset);
    $('poster').src=preview(asset);$('poster').alt=`${asset.name} 렌더링`;
    $('load-status').textContent='3D 모형을 불러오는 중입니다.';
    $('feedback').textContent='';$('viewport').classList.remove('is-ready');
    $('view-controls').hidden=true;$('motion').hidden=true;
    const selector=$('motion-type');
    selector.replaceChildren(...asset.clips.map(name=>new Option(clipNames[name]??name,name)));
    if(asset.parts.length)selector.append(new Option('분리 부품 움직이기','parts'));
    if(selector.options.length)selector.append(new Option('동작 없음',noMotion));
    setPlaying(false);
    updateUrl(asset);
    if(!dialog.open)dialog.showModal();document.body.classList.add('has-dialog');
    let gltf;
    try{
      const [T,res]=await Promise.all([loadEngines(),fetch(file(asset),{signal})]);
      if(!res.ok)throw Error('GLB is unavailable');
      const data=await res.arrayBuffer();
      gltf=await new Promise((resolve,reject)=>new T.GLTFLoader().parse(data,new URL('./models/',location.href).href,resolve,reject));
      if(id!==attempt){disposeModel(gltf.scene);return;}
      player=makePlayer(T,gltf,asset);
      $('viewport').classList.add('is-ready');$('load-status').textContent='';$('view-controls').hidden=false;
      if(selector.options.length){
        $('motion').hidden=false;
        player.choose(selector.value);
        if(asset.autoplay&&!matchMedia('(prefers-reduced-motion: reduce)').matches)setPlaying(true);
      }
    }catch(error){
      if(id!==attempt)return;
      if(gltf&&!player)disposeModel(gltf.scene);
      $('load-status').textContent='이 기기에서 3D 미리보기를 열 수 없습니다. 아래에서 GLB를 받을 수 있습니다.';
      console.warn(error);
    }
  }

  $('reset').addEventListener('click',()=>player?.reset());
  $('zoom-out').addEventListener('click',()=>player?.zoom(1.20));
  $('zoom-in').addEventListener('click',()=>player?.zoom(.83));
  $('play').addEventListener('click',()=>setPlaying($('play').getAttribute('aria-pressed')==='false'));
  $('motion-type').addEventListener('change',()=>{player?.choose($('motion-type').value);setPlaying(false);});
  $('share').addEventListener('click',async()=>{
    const url=updateUrl(activeAsset);
    try{await copy(url);$('feedback').textContent='개별 링크를 복사했습니다.';}
    catch{$('feedback').textContent=url;}
  });
  $('close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{
    attempt++;pending?.abort();player?.destroy();player=null;activeAsset=null;
    updateUrl(null);document.body.classList.remove('has-dialog');opener?.focus();
  });
  const shared=models.find(asset=>asset.id===new URL(location.href).searchParams.get('model'));
  if(shared)open(shared);
})();
