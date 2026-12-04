(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {models,categories,kinds}=window.ASSET_CATALOG;
  const filters=$('filters'), groups=$('groups'), query=$('query'), dialog=$('viewer');
  const normalize=text=>text.normalize('NFKC').toLocaleLowerCase('ko').replace(/[\s_-]+/g,'');
  const revision=asset=>asset.revision?`?v=${encodeURIComponent(asset.revision)}`:'';
  const file=asset=>`./models/${asset.id}.glb${revision(asset)}`;
  const downloadName=asset=>asset.downloadName??asset.id+'.glb';
  const preview=asset=>asset.preview??`./previews/${asset.id}.png${revision(asset)}`;
  const referenceDialog=$('reference-viewer');
  const housingAtlas='./previews/housing-furniture-atlas.webp?v=housing-references';
  let referenceOpener;

  function setPreview(img,tile,asset){
    const grid=asset.previewTile;
    img.hidden=Boolean(grid);
    tile.hidden=!grid;
    if(!grid){img.src=preview(asset);return;}
    img.removeAttribute('src');
    const [x,y,columns,rows]=grid;
    tile.style.backgroundImage=`url("${housingAtlas}")`;
    tile.style.backgroundSize=`${columns*100}% ${rows*100}%`;
    tile.style.backgroundPosition=`${x/(columns-1)*100}% ${y/(rows-1)*100}%`;
  }

  const individualReferences=new Map();
  let atlasImage;

  function individualReference(asset){
    if(!individualReferences.has(asset.id)){
      atlasImage??=new Promise((resolve,reject)=>{
        const image=new Image();
        image.onload=()=>resolve(image);
        image.onerror=()=>reject(new Error('Furniture images are unavailable'));
        image.src=housingAtlas;
      }).catch(error=>{atlasImage=undefined;throw error;});
      const loaded=atlasImage.then(image=>{
        const [col,row,columns,rows]=asset.previewTile;
        const width=image.naturalWidth/columns, height=image.naturalHeight/rows;
        const canvas=document.createElement('canvas');
        canvas.width=width*2;canvas.height=height*2;
        const ctx=canvas.getContext('2d');
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(image,col*width,row*height,width,height,0,0,canvas.width,canvas.height);
        return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
          if(blob)resolve(URL.createObjectURL(blob));
          else reject(new Error('Furniture image is unavailable'));
        },'image/png'));
      }).catch(error=>{individualReferences.delete(asset.id);throw error;});
      individualReferences.set(asset.id,loaded);
    }
    return individualReferences.get(asset.id);
  }

  function openReferences(asset,from){
    referenceOpener=from;
    $('reference-title').textContent=asset.name;
    const single=asset.useIndividualReference;
    const sources=single?[{label:asset.name+' 개별 모델 이미지'}]:
      asset.references??[{src:preview(asset),label:'3D 모델 렌더링'}];
    const figures=sources.map(({src,label})=>{
      const figure=document.createElement('figure');
      figure.className='reference-item';
      const link=document.createElement('a');
      link.target='_blank';link.rel='noopener';
      link.setAttribute('aria-label',`${label} 이미지 크게 보기`);
      const image=document.createElement('img');
      image.alt=label;image.decoding='async';
      const caption=document.createElement('figcaption');
      caption.textContent=label;
      link.append(image);figure.append(link,caption);
      const show=url=>{image.src=url;link.href=url;};
      if(single){
        individualReference(asset).then(show).catch(()=>{
          link.remove();caption.textContent='개별 이미지를 불러오지 못했습니다.';
        });
      }else show(src);
      return figure;
    });
    $('reference-images').replaceChildren(...figures);
    referenceDialog.showModal();
    document.body.classList.add('has-dialog');
  }

  $('reference-close').addEventListener('click',()=>referenceDialog.close());
  referenceDialog.addEventListener('click',event=>{if(event.target===referenceDialog)referenceDialog.close();});
  referenceDialog.addEventListener('close',()=>{
    if(!dialog.open)document.body.classList.remove('has-dialog');
    referenceOpener?.focus();
  });
  const formatCount=new Intl.NumberFormat('ko-KR');
  const MB=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
  const formatSize=bytes=>bytes<1000000?`${formatCount.format(Math.round(bytes/1000))} KB`:`${MB.format(bytes/1000000)} MB`;
  const noMotion='none';
  const startupClip='powertrain_startup';
  const clipNames={
    excavate_swing_dump:"굴착 → 선회 → 흙 내려놓기",
    bucket_and_hydraulics:"붐·암·버킷과 유압 실린더",
    lift_slew_place:"철근 걸기 → 들어 올리기 → 선회·이동 → 내려놓기",
    trolley_and_hoist:"트롤리 주행과 후크 승강",
    deploy_and_pour:"지지대 전개 → 붐 펼치기 → 콘크리트 타설",
    fold_for_transport:"붐 접기와 지지대 수납",
    column_casting:"배근 → 거푸집 설치 → 타설 → 굳힌 뒤 탈형",
    open_column_section:"콘크리트 절개와 내부 철근 관찰",
    erect_three_floors:"기초부터 3층까지 시공 순서",
    exploded_floors:"층별 골조 펼쳐 보기",
    cabinet_doors:"수납장 문 열고 닫기",
    drawer_slide:"서랍 열고 닫기",
    drawer_and_doors:"서랍과 하부장 열기",
    sink_tap:"수전 열고 물 흘리기",
    induction_power:"인덕션 화구 켜고 끄기",
    fridge_doors:"냉장실·냉동실 문 열기",
    table_assembly:"상판과 다리 조립",
    chair_slide:"의자 당기고 밀기",
    sofa_cushions:"소파 방석 눌림과 복원",
    pillow_press:"쿠션 누르고 놓기",
    television_power:"TV 화면 켜고 끄기",
    rug_roll:"러그 말고 펼치기",
    curtains_open:"커튼 닫고 열기",
    bedding_fold:"이불 걷고 덮기",
    book_on_shelf:"책장에 책 넣기",
    desk_lamp_power:"책상 스탠드 켜고 끄기",
    toilet_lid:"변기 덮개 열고 닫기",
    shower_door:"샤워부스 문 열고 닫기",
    shower_spray:"샤워 수전과 물줄기",
    plant_sway:"화분 잎 흔들림",
    flower_sway:"꽃병의 꽃 흔들림",
    book_from_stack:"책 더미에서 한 권 꺼내기",
    daily_route:"생활 동선 · 현관에서 거실과 학생 방",
    housework_route:"가사 동선 · 주방에서 식탁",
    [startupClip]:'시동과 동력 전달',
    pistons_and_crankshaft:'피스톤·크랭크축 작동',
    transaxle_gears:'변속기 기어 회전',
    reduction_gears:'감속 기어 회전',
    motor_rotor:'모터 회전자 회전',
    inverter_flow:'직류 입력·3상 출력',
    fuel_flow:'연료 펌프에서 연료 공급',
    battery_flow:'배터리 전력 공급',
    differential_gears:'차동기어 작동',
    shaft_rotation:'등속 조인트와 축 회전',
    wheel_rotation:'휠·타이어 회전',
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
    card.dataset.type=asset.kind;
    setPreview(card.querySelector('img'),card.querySelector('.preview-atlas'),asset);
    card.querySelector('.card-title').textContent=asset.name;
    const motion=card.querySelector('.motion-pill');
    motion.hidden=asset.clips.length===0;
    if(asset.clips.length)motion.textContent=clipNames[asset.clips[0]]??asset.clips[0];
    const button=card.querySelector('.card-open');
    button.setAttribute('aria-label',`${asset.name} 3D로 보기`);
    button.addEventListener('click',()=>open(asset,button));
    const reference=card.querySelector('.card-reference');
    reference.setAttribute('aria-label',`${asset.name} 레퍼런스 보기`);
    reference.addEventListener('click',()=>openReferences(asset,reference));
    const download=card.querySelector('a'); download.href=file(asset); download.download=downloadName(asset);
    download.setAttribute('aria-label',`${asset.name} GLB 받기`);
    const terms=normalize([asset.name,asset.id,downloadName(asset),asset.collection,asset.scene,asset.description,categories[asset.category],kinds[asset.kind],...asset.clips.map(name=>clipNames[name]??name)].join(' '));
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
  $('featured').addEventListener('click',event=>open(models.find(a=>a.planView),event.currentTarget));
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
    const traffic=asset.kind==='bridges'?model.getObjectByName('Bridge_Traffic'):null;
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
    const engine=model.getObjectByName('Front_Gasoline_Engine');
    const engineButton=$('engine-view'), planButton=$('plan-view');
    const fullView={target,radius,vector};
    const topView={target,radius,vector:new T.Vector3(0,1,.001).normalize()};
    let planMode=false;
    planButton.hidden=!asset.planView;
    planButton.textContent='평면 보기';
    const engineBounds=engine?new T.Box3().setFromObject(engine):null;
    const engineView=engineBounds?{
      target:engineBounds.getCenter(new T.Vector3()),
      radius:engineBounds.getSize(new T.Vector3()).length()/2,
      vector:new T.Vector3(-10,2.3,2.2).normalize()
    }:null;
    let focused=false;
    const hiddenForEngine=[];
    for(let node=engine;node&&node!==model;node=node.parent){
      for(const sibling of node.parent.children)if(sibling!==node&&sibling.visible)hiddenForEngine.push(sibling);
    }
    function reset(){
      const view=focused?engineView:(planMode?topView:fullView);
      controls.minDistance=view.radius*.60;
      controls.maxDistance=view.radius*9;
      controls.target.copy(view.target);
      camera.position.copy(view.target).addScaledVector(view.vector,view.radius*3.71);
      controls.update();
    }
    engineButton.hidden=!engineView;
    engineButton.textContent='엔진 내부';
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
    let raf, elapsed=0, current, action, playing=false, complete=false;
    const stageStatus=$('startup-stage');
    function showStartupStage(){
      if(current!==startupClip||!asset.startup||!action)return;
      const index=asset.startup.findLastIndex(([time])=>time<=action.time);
      const description=asset.startup[index]?.[1]??'';
      const message=description?`${index+1}/${asset.startup.length} · ${description}`:'';
      if(stageStatus.textContent!==message)stageStatus.textContent=message;
    }
    mixer.addEventListener('finished',event=>{
      if(current!==startupClip||event.action!==action)return;
      playing=false;complete=true;
      showStartupStage();
      showPlayState(false,'다시 시동 걸기');
    });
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
      if(playing){
        if(current==='parts'){elapsed+=dt;adjust(elapsed);}
        else{mixer.update(dt);showStartupStage();}
      }
      controls.update();renderer.render(scene,camera);raf=requestAnimationFrame(frameLoop);
    }
    frameLoop();
    return {
      reset,
      togglePlanView(){
        if(!asset.planView)return;
        planMode=!planMode;
        planButton.textContent=planMode?'입체 보기':'평면 보기';
        reset();
      },
      toggleEngineView(){
        if(!engineView)return;
        focused=!focused;
        for(const node of hiddenForEngine)node.visible=!focused;
        engineButton.textContent=focused?'구동계 전체':'엔진 내부';
        reset();
      },
      zoom(factor){
        const offset=camera.position.clone().sub(controls.target);
        offset.setLength(T.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance));
        camera.position.copy(controls.target).add(offset);controls.update();
      },
      choose(next){
        mixer.stopAllAction();adjust(0);elapsed=0;playing=false;current=next;
        action=undefined;complete=false;
        if(traffic)traffic.visible=next!==noMotion;
        if(next!=='parts'&&next!==noMotion){
          const clip=T.AnimationClip.findByName(gltf.animations,next);
          if(clip)action=mixer.clipAction(clip);
        }
        stageStatus.hidden=next!==startupClip;
        stageStatus.textContent=next===startupClip?'시동을 걸면 동력 전달 순서가 표시됩니다.':'';
      },
      play(enabled){
        playing=enabled&&current!==noMotion;
        if(!action)return;
        if(current===startupClip){
          if(enabled&&(complete||action.time===0)){
            action.reset().setLoop(T.LoopOnce,1);
            action.clampWhenFinished=true;
            complete=false;
          }
          if(enabled)showStartupStage();
        }
        action.paused=!enabled;
        if(enabled)action.play();
      },
      destroy(){cancelAnimationFrame(raf);observer.disconnect();controls.dispose();mixer.stopAllAction();mixer.uncacheRoot(model);disposeModel(model);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
    };
  }

  function showPlayState(active,label){
    const button=$('play');
    button.setAttribute('aria-pressed',String(active));
    button.textContent=label;
  }

  function setPlaying(playing,{reset=false}={}){
    const button=$('play'), motion=$('motion-type').value;
    button.disabled=motion===noMotion;
    const active=playing&&!button.disabled;
    const wasPlaying=button.getAttribute('aria-pressed')==='true';
    const readyLabel=motion===startupClip?(wasPlaying&&!reset?'계속 재생':'시동 걸기'):'재생';
    showPlayState(active,active?'일시 정지':readyLabel);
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
    setPreview($('poster'),$('poster-atlas'),asset);
    $('poster').alt=`${asset.name} 렌더링`;
    $('poster-atlas').setAttribute('aria-label',`${asset.name} 렌더링`);
    $('load-status').textContent='3D 모형을 불러오는 중입니다.';
    $('feedback').textContent='';$('viewport').classList.remove('is-ready');
    $('view-controls').hidden=true;$('motion').hidden=true;
    $('startup-stage').hidden=true;$('startup-stage').textContent='';
    const selector=$('motion-type');
    selector.replaceChildren(...asset.clips.map(name=>new Option(clipNames[name]??name,name)));
    if(asset.parts.length)selector.append(new Option('분리 부품 움직이기','parts'));
    if(selector.options.length)selector.append(new Option('동작 없음',noMotion));
    setPlaying(false,{reset:true});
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
  $('engine-view').addEventListener('click',()=>player?.toggleEngineView());
  $('plan-view').addEventListener('click',()=>player?.togglePlanView());
  $('model-reference').addEventListener('click',event=>{if(activeAsset)openReferences(activeAsset,event.currentTarget);});
  $('zoom-out').addEventListener('click',()=>player?.zoom(1.20));
  $('zoom-in').addEventListener('click',()=>player?.zoom(.83));
  $('play').addEventListener('click',()=>setPlaying($('play').getAttribute('aria-pressed')==='false'));
  $('motion-type').addEventListener('change',()=>{player?.choose($('motion-type').value);setPlaying(false,{reset:true});});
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
