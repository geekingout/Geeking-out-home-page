import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createWorld } from './world.js';
import { preloadCharacters } from './characters.js';
import { preloadRealMaterials, applyRealMaterials } from './real-materials.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { slideMove, findPath, ARCADE_NOOK } from './navigation.js';
import { walkingIntentForKey, canClaimSceneKeys, readWalkAxes, walkStep, joystickAxes, WALK_SPEED } from './walk-controls.js';
import { TOUR } from './content.ts';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Glass should stay transparent to the depth/normal pass as well as the beauty pass.
class StoreAmbientOcclusion extends GTAOPass {
  _overrideVisibility(){
    super._overrideVisibility();
    this.scene.traverse(object=>{
      const materials=Array.isArray(object.material)?object.material:[object.material];
      if(object.visible&&materials.some(material=>material?.transparent&&(material.opacity<.5||material.depthWrite===false))){
        object.visible=false;this._visibilityCache.push(object);
      }
    });
  }
}

export async function mountWalkScene(stage){
  const host=stage.querySelector('.world-canvas');
  const hero=stage.closest('.hero');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer:coarse)');
  const keys=new Set(),moves=new Set(),heldCodes=new Map(),pointerCaptures=new Map();
  let visible=true,disposed=false,lastTime=0,worldTime=0,lastDraw=0,frame=0,needsFrame=true;
  let keyboardReleased=false,nearestStation=null;
  let yaw=.34,pitch=.045,targetYaw=yaw,targetPitch=pitch;
  const input={down:false,id:null,x:0,y:0,startX:0,startY:0,dragged:false,type:''};
  // The phone joystick's analog axes; id is the pointer holding it, null when at rest.
  const stick={forward:0,turn:0,id:null};let resetStick=()=>{stick.forward=stick.turn=0;stick.id=null};
  let renderer,world,scene,camera,composer,occlusion,antialias,output,citySky;
  const cleanup=[];
  const on=(el,event,fn,options)=>{el.addEventListener(event,fn,options);cleanup.push(()=>el.removeEventListener(event,fn,options))};
  const suspended=()=>stage.dataset.suspended==='true';
  const releasePointer=id=>{const element=pointerCaptures.get(id);pointerCaptures.delete(id);if(element?.hasPointerCapture(id))element.releasePointerCapture(id)};
  const capturePointer=(element,id)=>{element.setPointerCapture(id);pointerCaptures.set(id,element)};
  const clearInput=()=>{keys.clear();heldCodes.clear();moves.clear();resetStick();input.down=false;input.id=null;for(const id of [...pointerCaptures.keys()])releasePointer(id);if(renderer)renderer.domElement.style.cursor=''};
  const explore=()=>hero.classList.add('is-exploring');
  const fail=error=>{if(error)console.error('Unable to render the storefront:',error);stage.dataset.failed='true';clearInput()};
  try{
    await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1000))]);
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile.matches?1.25:1.5));
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
    const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Walk through the store with the keyboard. Up or W moves forward, Down or S moves back, Left or A turns left, Right or D turns right. Enter opens nearby station content. Tab selects controls. Escape opens the menu. Home returns to the entrance.');
    host.append(canvas);
    scene=new THREE.Scene();scene.background=new THREE.Color('#b5c3ce');scene.fog=new THREE.Fog('#c1c8ce',38,95);
    camera=new THREE.PerspectiveCamera(mobile.matches?64:54,1,.06,120);
    if(stage.clientWidth<650){camera.position.set(.1,1.72,7.7);yaw=targetYaw=.015;pitch=targetPitch=.035;}else camera.position.set(2.2,1.72,6.2);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    const entrancePosition=camera.position.clone(),entranceYaw=yaw,entrancePitch=pitch;
    const hemisphere=new THREE.HemisphereLight('#e2e5e7','#7e7b78',1.3);scene.add(hemisphere);
    const sun=new THREE.DirectionalLight('#ffdbad',3.1);sun.position.set(-12,10,18);sun.castShadow=true;sun.shadow.mapSize.set(mobile.matches?1024:2048,mobile.matches?1024:2048);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:78});sun.shadow.bias=-.00035;sun.shadow.normalBias=.025;sun.shadow.radius=4;sun.target.position.set(0,0,-4);scene.add(sun,sun.target);
    const indoor=new THREE.PointLight('#ffd79c',65,28,2);indoor.position.set(0,3.3,-8);scene.add(indoor);
    const studio=new THREE.PointLight('#fff0c6',35,15,2);studio.position.set(0,3.4,-18);scene.add(studio);
    const fill=new THREE.DirectionalLight('#eef0f3',.25);fill.position.set(3,6,8);scene.add(fill);
    // Day sky: a painted equirectangular gradient (zenith blue to a warm haze
    // at the horizon) instead of one flat color. The fog matches its horizon,
    // so the far end of the street dissolves into the sky rather than a gray.
    const daySky=(()=>{
      // 2:1 like any equirectangular panorama — the background blur runs it
      // through PMREM, which renders a thin strip as solid black.
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
      const context=canvas.getContext('2d'),gradient=context.createLinearGradient(0,0,0,256);
      gradient.addColorStop(0,'#5f93cc');gradient.addColorStop(.3,'#8fb6dc');gradient.addColorStop(.46,'#cfdbe2');
      gradient.addColorStop(.5,'#e4ddce');gradient.addColorStop(.58,'#cfc7b8');gradient.addColorStop(1,'#a69f92');
      context.fillStyle=gradient;context.fillRect(0,0,512,256);
      const texture=new THREE.CanvasTexture(canvas);texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
      return texture;
    })();
    const applyTheme=()=>{
      const day=document.documentElement.dataset.siteTheme!=='dark';
      stage.dataset.lighting=day?'day':'dark';
      renderer.toneMappingExposure=day?1.02:.94;
      scene.background=day?daySky:(citySky||new THREE.Color('#74767b'));
      scene.backgroundBlurriness=.09;scene.backgroundIntensity=day?.95:.65;
      scene.environmentIntensity=day?.92:.6;
      scene.fog.color.set(day?'#d6d6cf':'#8a8c91');
      hemisphere.color.set(day?'#dce2e7':'#ffe9cf');hemisphere.groundColor.set(day?'#99938c':'#7d7976');hemisphere.intensity=day?1.4:.35;
      sun.color.set(day?'#f5e5bf':'#ffdbad');sun.intensity=day?2.5:3.1;
      sun.position.set(day?-8:-12,day?17:10,18);
      fill.intensity=day?.7:.25;indoor.intensity=day?28:65;studio.intensity=day?16:35;
      needsFrame=true;
    };
    on(document,'site-theme-change',applyTheme);applyTheme();
    // Draw the actual world immediately. Textured people, surfaces and city
    // lighting arrive progressively; there is no image standing in for 3D.
    const progressiveLoads=[];progressiveLoads.push(preloadCharacters().then(()=>{needsFrame=true}).catch(error=>console.warn('Some store characters could not load.',error)));
    progressiveLoads.push(preloadRealMaterials().then(()=>{if(!disposed){stage.dataset.materials=String(applyRealMaterials(scene));needsFrame=true}}).catch(error=>console.warn('Some store surface maps could not load.',error)));
    const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
    scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();
    progressiveLoads.push(new HDRLoader().loadAsync('/pbr/urban-courtyard-512.hdr').then(city=>{
      if(disposed){city.dispose();return}
      city.mapping=THREE.EquirectangularReflectionMapping;citySky=city;
      scene.environment?.dispose();scene.environment=pmrem.fromEquirectangular(city).texture;
      scene.environmentRotation.y=.5;scene.backgroundRotation.y=.5;applyTheme();
    }).catch(()=>{}).finally(()=>pmrem.dispose()));
    world=createWorld(scene);
    const stationNav=stage.querySelector('.world-station-links');
    const stationCue=stage.querySelector('.world-station-cue');
    const stationCueLabel=stationCue?.querySelector('span');
    let cueKey=null,cueHidden=true;
    const guideGroup=world.greeter?.group;
    const stationDefinitions=[...(world.stationLinks||[])];
    if(guideGroup)stationDefinitions.push({id:'concierge',label:'Ask Olivia',href:'/concierge/',anchor:guideGroup.position.clone().add(new THREE.Vector3(0,1.72,0)),position:guideGroup.position.clone(),radius:2.6,outside:true});
    const stations=stationDefinitions.map(station=>{
      const link=document.createElement('a');link.href=station.href;link.className='world-station-link';
      if(station.arcadeGame)link.classList.add('world-arcade-link');
      if(station.id==='concierge')link.classList.add('world-guide-station');
      link.innerHTML=`<span>${station.label}</span><b aria-hidden="true">↗</b>`;
      link.setAttribute('aria-label',station.label);link.title=station.label;
      if(station.external){link.target='_blank';link.rel='noopener noreferrer'}
      link.hidden=true;stationNav?.append(link);
      return {...station,link,shown:false,left:null,top:null};
    });
    // The greeter speaks first: a speech bubble above the guide, visible from the doorway,
    // whose line follows where the visitor is. It is the guide's link into the chat.
    const guideBubble=guideGroup?document.createElement('a'):null;
    const guideBubbleAnchor=new THREE.Vector3();
    let guideBubbleShown=false,guideBubbleLine='',guideBubbleLeft='',guideBubbleTop='';
    if(guideBubble){guideBubble.href='/concierge/';guideBubble.className='world-guide-bubble';guideBubble.setAttribute('aria-label','Ask Olivia, our AI guide');guideBubble.hidden=true;guideBubble.innerHTML='<span></span>';stationNav?.append(guideBubble)}
    function updateGuideBubble(inside){
      if(!guideBubble)return;
      guideBubbleAnchor.copy(guideGroup.position);guideBubbleAnchor.y+=1.98;
      const point=guideBubbleAnchor.clone().project(camera);
      const range=camera.position.distanceTo(guideBubbleAnchor);
      const distance=Math.hypot(camera.position.x-guideGroup.position.x,camera.position.z-guideGroup.position.z);
      const show=distance<9&&range<14&&point.z>-1&&point.z<1&&Math.abs(point.x)<.8&&point.y>-.6&&point.y<.88;
      if(guideBubbleShown!==show){guideBubble.hidden=!show;guideBubbleShown=show}
      if(!show)return;
      const line=!inside?'Welcome! Come on in.':distance>2.8?'Hi there! Looking for something?':'How can I help you?';
      if(guideBubbleLine!==line){guideBubble.firstChild.textContent=line;guideBubbleLine=line}
      const left=`${Math.round(THREE.MathUtils.clamp((point.x*.5+.5)*stage.clientWidth,110,stage.clientWidth-110)*10)/10}px`;
      const top=`${Math.round((-point.y*.5+.5)*stage.clientHeight*10)/10}px`;
      if(guideBubbleLeft!==left){guideBubble.style.left=left;guideBubbleLeft=left}
      if(guideBubbleTop!==top){guideBubble.style.top=top;guideBubbleTop=top}
    }
    function updateStationLinks(){
      const inside=camera.position.z<.8;let closest=null,closestDistance=Infinity;
      camera.updateMatrixWorld();
      updateGuideBubble(inside);
      for(const station of stations){
        const point=station.anchor.clone().project(camera);
        const range=camera.position.distanceTo(station.anchor);
        const distance=Math.hypot(camera.position.x-station.position.x,camera.position.z-station.position.z);
        const accessible=inside||station.outside===true;
        // Screen-height arcade pills stay reachable when the cabinet fills the
        // view; the old overhead marker disappeared above a close visitor.
        const inFrame=station.arcadeGame?Math.abs(point.x)<1.15:Math.abs(point.x)<.84&&point.y>-.72&&point.y<.82;
        const show=accessible&&distance<station.radius&&range<13&&point.z>-1&&point.z<1&&inFrame;
        if(station.shown!==show){station.link.hidden=!show;station.shown=show;}
        if(show){
          const x=THREE.MathUtils.clamp((point.x*.5+.5)*stage.clientWidth,100,stage.clientWidth-100);
          const projectedY=(-point.y*.5+.5)*stage.clientHeight;
          const y=station.arcadeGame?THREE.MathUtils.clamp(projectedY,100,Math.max(110,stage.clientHeight-175)):projectedY;
          const left=`${Math.round(x*10)/10}px`,top=`${Math.round(y*10)/10}px`;
          if(station.left!==left){station.link.style.left=left;station.left=left;}
          if(station.top!==top){station.link.style.top=top;station.top=top;}
        }
        // The Enter cue names what the visitor is facing, so a station only
        // qualifies while it is in view — in range but turned away (or looking
        // at the floor) left a stale "View products" pinned to the screen.
        if(show&&distance<closestDistance){closest=station;closestDistance=distance;}
      }
      nearestStation=closest;
      if(stationCue){
        const hidden=!closest;
        if(cueHidden!==hidden){stationCue.hidden=hidden;cueHidden=hidden;}
        const nextKey=closest?`${closest.id}|${closest.label}|${closest.href}`:null;
        if(cueKey!==nextKey){
          cueKey=nextKey;
          if(closest){
            if(stationCue.getAttribute('href')!==closest.href)stationCue.href=closest.href;
            if(closest.external){stationCue.target='_blank';stationCue.rel='noopener noreferrer'}else{stationCue.removeAttribute('target');stationCue.removeAttribute('rel')}
            if(stationCueLabel&&stationCueLabel.textContent!==closest.label)stationCueLabel.textContent=closest.label;
            const label=`${closest.label}. Press Enter when exploring the view.`;
            if(stationCue.getAttribute('aria-label')!==label)stationCue.setAttribute('aria-label',label);
          }
        }
      }
    }

    const AO_BLEND=.72;let aoBlend=AO_BLEND;
    if(!mobile.matches&&stage.clientWidth>=850&&(navigator.deviceMemory||8)>=6){
      composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
      occlusion=new StoreAmbientOcclusion(scene,camera,1,1);occlusion.blendIntensity=AO_BLEND;occlusion.updateGtaoMaterial({radius:.38,thickness:.8,distanceExponent:1.6,samples:8});occlusion.updatePdMaterial({radius:5,samples:8});composer.addPass(occlusion);
      antialias=new SMAAPass();composer.addPass(antialias);output=new OutputPass();composer.addPass(output);
    }
    // Lens: baseFov follows the layout; zoom narrows it for the push-in before a panel opens.
    let baseFov=54,zoom=1,focusAnim=null;
    // Adaptive quality: a machine that can't hold ~40fps steps its resolution down in
    // quarter steps toward 1x, then drops ambient occlusion — a slightly softer image
    // instead of a store that lags. Only ever down, never back up, so it can't oscillate.
    // It is judged on the median frame of each second, so texture uploads and model arrivals
    // (single long frames) don't count, and only once the progressive loads have settled.
    let pixelRatio=renderer.getPixelRatio(),aoOff=false,perfStart=0,perfLast=0,perfSlow=0,loadsSettled=false;
    const perfFrames=[];
    stage.dataset.pixelRatio=String(pixelRatio);
    Promise.allSettled(progressiveLoads).then(()=>setTimeout(()=>{loadsSettled=true},2500));
    function adaptQuality(time,measuring){
      if(!measuring||!loadsSettled){perfStart=0;return}
      if(!perfStart){perfStart=perfLast=time;perfFrames.length=0;return}
      perfFrames.push(time-perfLast);perfLast=time;if(time-perfStart<1000)return;
      perfFrames.sort((a,b)=>a-b);const median=perfFrames[perfFrames.length>>1];perfStart=time;perfFrames.length=0;
      perfSlow=median>25?perfSlow+1:0;if(perfSlow<2)return;perfSlow=0;
      if(pixelRatio>1){pixelRatio=Math.max(1,pixelRatio-.25);renderer.setPixelRatio(pixelRatio);composer?.setPixelRatio(pixelRatio);resize();stage.dataset.pixelRatio=String(pixelRatio)}
      else if(occlusion&&!aoOff){aoOff=true;stage.dataset.occlusion='off'}
    }
    const resize=()=>{const {width,height}=stage.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height);camera.aspect=width/height;baseFov=width<650?64:54;camera.fov=baseFov*zoom;camera.updateProjectionMatrix();if(composer){composer.setSize(width,height);occlusion.setSize(Math.ceil(width*.8),Math.ceil(height*.8));occlusion.enabled=width>=850;}needsFrame=true;};
    const ro=new ResizeObserver(resize);ro.observe(stage);cleanup.push(()=>ro.disconnect());resize();
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)clearInput();lastTime=0},{threshold:.03});observer.observe(stage);cleanup.push(()=>observer.disconnect());
    const focus=()=>{if(suspended())return;keyboardReleased=false;canvas.focus({preventScroll:true})};
    const resetView=()=>{if(suspended())return;clearInput();endTour();cancelAuto();camera.position.copy(entrancePosition);yaw=targetYaw=entranceYaw;pitch=targetPitch=entrancePitch;camera.rotation.set(pitch,yaw,0,'YXZ');hero.classList.remove('is-exploring');updateStationLinks();focus()};
    on(document,'world-overlay-change',event=>{
      stage.dataset.suspended=String(Boolean(event.detail?.open));
      clearInput();lastTime=0;lastDraw=0;needsFrame=true;
      if(!suspended()){
        // Back from a panel: the lens eases out again; the visitor keeps facing the station.
        if(zoom!==1){
          if(reduced.matches){focusAnim?.resolve?.();focusAnim=null;zoom=1;camera.fov=baseFov;camera.updateProjectionMatrix()}
          else focusAnim={start:performance.now(),dur:480,fromYaw:yaw,toYaw:yaw,fromPitch:pitch,toPitch:pitch,fromZoom:zoom,toZoom:1,resolve:null};
        }
        focus();
      }
    });
    const resetButton=stage.querySelector('.world-reset');if(resetButton)on(resetButton,'click',resetView);
    const sceneRay=new THREE.Raycaster(),scenePointer=new THREE.Vector2();
    const clickTargets=[
      ...(guideGroup?[{group:guideGroup,href:'/concierge/',maxDistance:12}]:[]),
      ...(world.counterGuide?.group?[{group:world.counterGuide.group,href:'/concierge/',maxDistance:5}]:[]),
      ...(world.arcadeTargets||[]),
      ...(world.screenTargets||[]),
    ];
    const targetAt=(clientX,clientY)=>{
      if(suspended())return null;
      const bounds=canvas.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return null;
      scenePointer.set((clientX-bounds.left)/bounds.width*2-1,-(clientY-bounds.top)/bounds.height*2+1);
      camera.updateMatrixWorld();
      const available=clickTargets.filter(target=>target.group.visible);
      available.forEach(target=>target.group.updateWorldMatrix(true,true));
      sceneRay.setFromCamera(scenePointer,camera);
      for(const hit of sceneRay.intersectObjects(available.map(target=>target.group),true)){
        if(!hit.object.visible)continue;
        const target=available.find(candidate=>{let object=hit.object;while(object){if(object===candidate.group)return true;object=object.parent}return false});
        if(target&&hit.distance<=(target.maxDistance||6))return target;
      }
      return null;
    };
    const openTargetAt=(clientX,clientY)=>{
      const target=targetAt(clientX,clientY);if(!target)return walkToPoint(clientX,clientY);
      clearInput();
      const navigation=new CustomEvent('world-navigate',{detail:{path:target.href},cancelable:true});
      if(document.dispatchEvent(navigation))window.location.assign(target.href);
    };

    // ── Tap to walk, and the guided tour ──────────────────────────────────────
    // A click or tap on open floor walks there along the navigation grid; a
    // drag still looks around. The tour reuses the same walker between stops.
    const sfx=(name,detail={})=>document.dispatchEvent(new CustomEvent('store-sfx',{detail:{name,...detail}}));
    const angleDelta=(a,b)=>THREE.MathUtils.euclideanModulo(a-b+Math.PI,Math.PI*2)-Math.PI;
    const auto={path:[],look:null,done:null,stuck:0,tour:false};
    const marker=new THREE.Mesh(new THREE.RingGeometry(.17,.25,40),new THREE.MeshBasicMaterial({color:'#ff5a1f',transparent:true,opacity:.9,depthWrite:false,toneMapped:false}));
    marker.rotation.x=-Math.PI/2;marker.position.y=.035;marker.visible=false;marker.renderOrder=2;scene.add(marker);
    const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),floorHit=new THREE.Vector3();
    function cancelAuto(){if(!auto.path.length&&!auto.look)return;auto.path=[];auto.look=null;auto.done=null;marker.visible=false;needsFrame=true}
    function walkTo(goal,{look=null,done=null,tour=false,showMarker=true}={}){
      const path=findPath({x:camera.position.x,z:camera.position.z},goal);
      if(!path.length)return false;
      explore();
      if(reduced.matches){
        const end=path[path.length-1];camera.position.x=end.x;camera.position.z=end.z;auto.path=[];auto.look=null;
        if(look){const dx=look.x-end.x,dz=look.z-end.z;yaw=targetYaw=Math.atan2(-dx,-dz);pitch=targetPitch=THREE.MathUtils.clamp(Math.atan2(look.y-camera.position.y,Math.hypot(dx,dz)),-.5,.4)}
        needsFrame=true;done?.();return true;
      }
      Object.assign(auto,{path,look,done,stuck:0,tour});
      const end=path[path.length-1];marker.position.x=end.x;marker.position.z=end.z;marker.visible=showMarker;needsFrame=true;
      return true;
    }
    function walkToPoint(clientX,clientY){
      if(suspended())return false;
      const bounds=canvas.getBoundingClientRect();
      scenePointer.set((clientX-bounds.left)/bounds.width*2-1,-(clientY-bounds.top)/bounds.height*2+1);
      camera.updateMatrixWorld();sceneRay.setFromCamera(scenePointer,camera);
      if(!sceneRay.ray.intersectPlane(floorPlane,floorHit))return false;
      if(camera.position.distanceTo(floorHit)>30)return false;
      if(tour.active)endTour();
      return walkTo({x:floorHit.x,z:floorHit.z});
    }
    // Eased steering: the turn slows as it closes on its heading (an exponential
    // approach, never faster than maxRate), so the camera settles instead of snapping.
    const ease=(err,dt,rate,maxRate)=>Math.sign(err)*Math.min(Math.abs(err),Math.max(.2*dt,Math.min(maxRate*dt,Math.abs(err)*(1-Math.exp(-rate*dt)))));
    const lookAngles=look=>{const dx=look.x-camera.position.x,dz=look.z-camera.position.z;return {yaw:Math.atan2(-dx,-dz),pitch:THREE.MathUtils.clamp(Math.atan2(look.y-camera.position.y,Math.hypot(dx,dz)),-.5,.4)}};
    function followAuto(dt){
      if(auto.path.length){
        const next=auto.path[0],dx=next.x-camera.position.x,dz=next.z-camera.position.z,dist=Math.hypot(dx,dz);
        if(dist<.14){auto.path.shift();if(!auto.path.length){marker.visible=false;if(!auto.look){const done=auto.done;auto.done=null;done?.()}}return}
        // Speed follows the distance left to the destination, not to the next waypoint,
        // so the walk is one glide that slows once, at the end.
        let remaining=dist;for(let i=1;i<auto.path.length;i++)remaining+=Math.hypot(auto.path[i].x-auto.path[i-1].x,auto.path[i].z-auto.path[i-1].z);
        const moveErr=angleDelta(Math.atan2(-dx,-dz),yaw);
        // On the final approach the head turns to the stop's subject while the feet finish
        // the walk, so arriving and looking are one motion rather than walk, stop, turn.
        const approach=auto.look&&auto.path.length===1&&remaining<1.6;
        const face=approach?lookAngles(auto.look):{yaw:yaw+moveErr,pitch:.03};
        yaw=targetYaw=yaw+ease(angleDelta(face.yaw,yaw),dt,approach?4:7,4.2);
        pitch=targetPitch=pitch+ease(face.pitch-pitch,dt,4,1.2);
        if(approach||Math.abs(moveErr)<1.1){
          const speed=WALK_SPEED*(auto.tour?1.35:1.15)*Math.min(1,remaining/1.2+.25),k=Math.min(dist,speed*dt)/dist;
          const moved=slideMove(camera.position,dx*k,dz*k);
          if(Math.hypot(moved.x-camera.position.x,moved.z-camera.position.z)<1e-4){auto.stuck+=dt;if(auto.stuck>.7)cancelAuto()}else auto.stuck=0;
          camera.position.x=moved.x;camera.position.z=moved.z;
        }
        return;
      }
      if(auto.look){
        const face=lookAngles(auto.look),err=angleDelta(face.yaw,yaw),pitchErr=face.pitch-pitch;
        yaw=targetYaw=yaw+ease(err,dt,5,3);pitch=targetPitch=pitch+ease(pitchErr,dt,5,1.2);
        if(Math.abs(err)<.02&&Math.abs(pitchErr)<.02){auto.look=null;const done=auto.done;auto.done=null;done?.()}
      }
    }

    const tourPlaces={
      welcome:{at:{x:.1,z:1.7},look:{x:-.75,y:1.4,z:-.85}},
      products:{at:{x:-3.4,z:-.9},look:{x:-3.4,y:1.25,z:-3.49}},
      services:{at:{x:-1.75,z:-6.1},look:{x:-5.75,y:1.1,z:-6.1}},
      team:{at:{x:1.75,z:-6.1},look:{x:5.75,y:1.1,z:-6.1}},
      desk:{at:{x:.15,z:-10.7},look:{x:-.2,y:1.45,z:-14}},
      arcade:{at:{x:ARCADE_NOOK.standingX,z:ARCADE_NOOK.standingZ},look:{x:(ARCADE_NOOK.cabinetXs[0]+ARCADE_NOOK.cabinetXs[1])/2,y:1.35,z:ARCADE_NOOK.z}},
      studio:{at:{x:-1.6,z:-16.9},look:{x:3.8,y:1.7,z:-19.7}},
    };
    const tourEsc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const tour={active:false,index:0};
    const tourStart=document.createElement('button');tourStart.type='button';tourStart.className='world-tour-start';
    tourStart.innerHTML='<span aria-hidden="true" class="world-tour-play"></span>Take the tour';stage.append(tourStart);
    const tourCard=document.createElement('section');tourCard.className='world-tour';tourCard.hidden=true;tourCard.setAttribute('aria-label','Guided tour');
    tourCard.innerHTML='<div class="world-tour-head"><span class="world-tour-bot" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="5"/><path d="M12 4v3M8 12h1M15 12h1M9 16q3 2 6 0"/></svg></span><span class="world-tour-step"></span><button type="button" class="world-tour-close" aria-label="End the tour">×</button></div><div class="world-tour-copy" aria-live="polite"><h2 class="world-tour-title" tabindex="-1"></h2><p class="world-tour-line"></p></div><div class="world-tour-actions"><button type="button" class="world-tour-back">← Back</button><a class="world-tour-open"></a><button type="button" class="world-tour-next"></button></div>';
    stage.append(tourCard);
    const q=selector=>tourCard.querySelector(selector);
    function showStop(index,{focusTitle=false}={}){
      const stop=TOUR[index],place=tourPlaces[stop.id];tour.index=index;
      q('.world-tour-step').textContent=`Stop ${index+1} of ${TOUR.length}`;
      q('.world-tour-title').textContent=stop.title;q('.world-tour-line').textContent=stop.line;
      const open=q('.world-tour-open');open.hidden=!stop.href;if(stop.href){open.href=stop.href;open.innerHTML=`${tourEsc(stop.cta)} <span aria-hidden="true">↗</span>`}
      q('.world-tour-back').disabled=index===0;
      q('.world-tour-next').innerHTML=index===TOUR.length-1?'Finish':'Next stop <span aria-hidden="true">→</span>';
      if(focusTitle)q('.world-tour-title').focus({preventScroll:true});
      if(place)walkTo(place.at,{look:place.look,tour:true,showMarker:false});
    }
    function startTour(){if(suspended())return;tour.active=true;tourCard.hidden=false;tourStart.hidden=true;stage.dataset.touring='true';showStop(0,{focusTitle:true});sfx('click')}
    function endTour(){if(!tour.active)return;tour.active=false;tourCard.hidden=true;tourStart.hidden=false;delete stage.dataset.touring;cancelAuto()}
    // Push-in before a panel opens (game-shell.js waits on detail.wait). The camera turns
    // to the panel's station when it is in view from here — inside the store and within
    // a dozen metres, or the greeter from the sidewalk — and narrows the lens either way,
    // so every page opens as a step into the store rather than a box over it. Nothing
    // walks: a turn and a lens change cannot clip through a wall. Reduced motion skips it.
    const panelStations={services:['services'],products:['products'],team:['team'],about:['products'],testimonials:['testimonials'],connect:['connect'],contact:['desk-concierge'],concierge:['concierge','desk-concierge'],arcade:['arcade-breakout','arcade-invaders']};
    on(document,'world-focus',event=>{
      const detail=event.detail||{};
      if(suspended()||!visible||document.hidden||reduced.matches||stage.dataset.failed==='true'||stage.dataset.rendered!=='true')return;
      cancelAuto();clearInput();
      const inside=camera.position.z<.8;let target=null,best=Infinity;
      for(const id of panelStations[detail.key]||[]){
        const station=stations.find(candidate=>candidate.id===id);if(!station)continue;
        const range=camera.position.distanceTo(station.anchor);
        if((inside?station.anchor.z<.8:station.outside)&&range<12&&range<best){best=range;target=station.anchor}
      }
      let toYaw=yaw,toPitch=pitch;
      if(target){
        const dx=target.x-camera.position.x,dz=target.z-camera.position.z;
        const turn=angleDelta(Math.atan2(-dx,-dz),yaw);
        if(Math.abs(turn)<2.4){toYaw=yaw+turn;toPitch=THREE.MathUtils.clamp(Math.atan2(target.y-camera.position.y,Math.hypot(dx,dz)),-.35,.3)}
      }
      const turning=Math.abs(toYaw-yaw)>.05;
      focusAnim?.resolve?.();
      detail.wait=new Promise(resolve=>{focusAnim={start:performance.now(),dur:turning?760:420,fromYaw:yaw,toYaw,fromPitch:pitch,toPitch,fromZoom:zoom,toZoom:.8,resolve}});
      needsFrame=true;
    });
    on(tourStart,'click',startTour);
    on(q('.world-tour-close'),'click',()=>{endTour();focus()});
    on(q('.world-tour-back'),'click',()=>{if(tour.index>0)showStop(tour.index-1)});
    on(q('.world-tour-next'),'click',()=>{if(tour.index<TOUR.length-1)showStop(tour.index+1);else{endTour();focus()}});
    on(tourCard,'keydown',event=>{if(event.key==='Escape'){event.stopPropagation();endTour();focus()}});
    on(q('.world-tour-open'),'click',event=>{const href=q('.world-tour-open').getAttribute('href');const navigation=new CustomEvent('world-navigate',{detail:{path:href},cancelable:true});if(!document.dispatchEvent(navigation))event.preventDefault()});
    if(new URLSearchParams(location.search).get('tour')==='1')setTimeout(startTour,600);
    // The welcome card asks for the tour before the first frame may have drawn; it starts once there is a picture.
    let tourQueued=false;
    on(document,'world-tour-start',()=>{if(stage.dataset.rendered==='true')startTour();else tourQueued=true});
    on(canvas,'focus',()=>keyboardReleased=false);on(canvas,'blur',clearInput);
    on(canvas,'pointerdown',event=>{if(suspended()||event.button!==0)return;focus();input.down=true;input.id=event.pointerId;input.x=input.startX=event.clientX;input.y=input.startY=event.clientY;input.dragged=false;input.type=event.pointerType;canvas.style.cursor='grabbing';capturePointer(canvas,event.pointerId)});
    on(canvas,'pointermove',event=>{
      if(suspended())return;
      if(!input.down){if(event.pointerType!=='touch')canvas.style.cursor=targetAt(event.clientX,event.clientY)?'pointer':'';return}
      if(input.id!==event.pointerId)return;
      const dx=event.clientX-input.x,dy=event.clientY-input.y;
      if(Math.hypot(event.clientX-input.startX,event.clientY-input.startY)>6)input.dragged=true;
      if(input.dragged){cancelAuto();if(input.type==='touch'&&Math.abs(event.clientY-input.startY)>Math.abs(event.clientX-input.startX)*1.25){input.down=false;return}explore();yaw=targetYaw-=dx*.003;if(input.type!=='touch')pitch=targetPitch=THREE.MathUtils.clamp(targetPitch-dy*.0024,-.8,.7)}
      input.x=event.clientX;input.y=event.clientY;
    });
    on(canvas,'pointerup',event=>{
      const click=!suspended()&&event.button===0&&input.down&&input.id===event.pointerId&&!input.dragged&&Math.hypot(event.clientX-input.startX,event.clientY-input.startY)<=6;
      input.down=false;input.id=null;releasePointer(event.pointerId);canvas.style.cursor='';
      if(click)openTargetAt(event.clientX,event.clientY);
    });on(canvas,'pointercancel',clearInput);
    on(canvas,'pointerleave',()=>{if(!input.down)canvas.style.cursor=''});
    on(canvas,'lostpointercapture',event=>{pointerCaptures.delete(event.pointerId);if(input.id===event.pointerId){input.down=false;input.id=null}});
    on(document,'keydown',event=>{
      if(suspended())return;
      if(event.key==='Tab'||event.key==='Escape'){
        clearInput();keyboardReleased=true;
        if(event.key==='Escape'&&document.activeElement===canvas)canvas.blur();
        return; // Native Tab navigation and page scrolling remain available.
      }
      const active=document.activeElement;
      const focusKind=active===canvas?'canvas':active===document.body?'body':'widget';
      const rect=stage.getBoundingClientRect();
      const keyboardVisible=visible&&(focusKind==='canvas'||(rect.bottom>innerHeight*.55&&rect.top<innerHeight*.45));
      if(!canClaimSceneKeys({visible:keyboardVisible,released:keyboardReleased,focus:focusKind,modified:event.ctrlKey||event.metaKey||event.altKey}))return;
      if(event.key==='Home'){event.preventDefault();resetView();return}
      if(event.key==='Enter'&&nearestStation){
        event.preventDefault();clearInput();
        if(nearestStation.external){window.open(nearestStation.href,'_blank','noopener,noreferrer');return}
        const navigation=new CustomEvent('world-navigate',{detail:{path:nearestStation.href},cancelable:true});
        if(document.dispatchEvent(navigation))window.location.assign(nearestStation.href);
        return;
      }
      const intent=walkingIntentForKey(event.code)||walkingIntentForKey(event.key);
      if(!intent)return;
      event.preventDefault();cancelAuto();heldCodes.set(event.code||event.key,intent);keys.add(intent);explore();focus();
    });
    on(document,'keyup',event=>{const intent=walkingIntentForKey(event.code)||walkingIntentForKey(event.key);heldCodes.delete(event.code||event.key);if(intent&&![...heldCodes.values()].includes(intent))keys.delete(intent)});
    on(window,'blur',clearInput);on(document,'visibilitychange',()=>{lastTime=0;if(document.hidden)clearInput()});
    for(const button of stage.querySelectorAll('[data-world-move]')){
      on(button,'pointerdown',event=>{if(suspended())return;event.preventDefault();cancelAuto();focus();capturePointer(button,event.pointerId);moves.add(button.dataset.worldMove);explore()});
      for(const event of ['pointerup','pointercancel','lostpointercapture'])on(button,event,e=>{moves.delete(button.dataset.worldMove);releasePointer(e.pointerId)});
      on(button,'keydown',event=>{if(suspended())return;if(event.key===' '||event.key==='Enter'){event.preventDefault();moves.add(button.dataset.worldMove);explore()}});
      on(button,'keyup',event=>{if(event.key===' '||event.key==='Enter')moves.delete(button.dataset.worldMove)});
      on(button,'blur',()=>moves.delete(button.dataset.worldMove));
    }
    // Phones walk with a thumb joystick instead of the four buttons (which stay for
    // keyboards and screen readers). Press anywhere on the pad: the knob jumps under the
    // thumb, so a press-and-hold works without dragging; release springs it back.
    const joystick=stage.querySelector('.world-joystick'),knob=joystick?.querySelector('.world-joystick-knob');
    if(joystick&&knob){
      const aim=event=>{
        const rect=joystick.getBoundingClientRect(),reach=rect.width*.36;
        let dx=event.clientX-(rect.left+rect.width/2),dy=event.clientY-(rect.top+rect.height/2);
        const distance=Math.hypot(dx,dy);if(distance>reach){dx*=reach/distance;dy*=reach/distance}
        knob.style.setProperty('--x',`${dx}px`);knob.style.setProperty('--y',`${dy}px`);
        const axes=joystickAxes(dx,dy,reach);stick.forward=axes.forward;stick.turn=axes.turn;
      };
      resetStick=()=>{stick.forward=stick.turn=0;stick.id=null;joystick.dataset.active='false';knob.style.removeProperty('--x');knob.style.removeProperty('--y')};
      on(joystick,'pointerdown',event=>{if(suspended()||stick.id!==null)return;event.preventDefault();cancelAuto();focus();try{capturePointer(joystick,event.pointerId)}catch{}stick.id=event.pointerId;joystick.dataset.active='true';aim(event);explore()});
      on(joystick,'pointermove',event=>{if(event.pointerId===stick.id)aim(event)});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])on(joystick,type,event=>{if(event.pointerId!==stick.id)return;resetStick();releasePointer(event.pointerId)});
    }
    on(canvas,'webglcontextlost',event=>{event.preventDefault();fail()});
    function render(time){
      if(disposed)return;frame=requestAnimationFrame(render);
      if(!visible||document.hidden||stage.dataset.failed==='true'){lastTime=0;return}
      const paused=suspended();
      if(paused&&!needsFrame){lastTime=0;return}
      // Phones idle at 30fps to save battery, but a moving camera always gets every frame.
      const moving=!paused&&Boolean(auto.path.length||auto.look||focusAnim||keys.size||moves.size||stick.id!==null||(input.down&&input.dragged));
      if(mobile.matches&&!needsFrame&&!moving&&time-lastDraw<32)return;
      adaptQuality(time,!paused&&lastTime>0&&(moving||!mobile.matches));
      const dt=paused?0:lastTime?Math.min((time-lastTime)/1000,.1):1/60;lastTime=paused?0:time;lastDraw=time;
      const axes=paused?{forward:0,turn:0}:readWalkAxes(keys,moves,stick);
      const beforeX=camera.position.x,beforeZ=camera.position.z;
      // Ambient occlusion is the costliest pass, and its noise shimmers on a moving
      // camera: it fades out while the view moves (keys, touch pad, tap-to-walk, the
      // tour, the push-in) and back in once it settles, rather than popping.
      if(occlusion){
        const aoTarget=stage.clientWidth>=850&&!moving&&!aoOff?AO_BLEND:0;
        aoBlend+=(aoTarget-aoBlend)*Math.min(1,(dt||1/60)*(aoTarget?3:10));
        if(Math.abs(aoTarget-aoBlend)<.005)aoBlend=aoTarget;
        occlusion.blendIntensity=aoBlend;occlusion.enabled=aoBlend>.005;
        if(aoBlend!==aoTarget)needsFrame=true;
      }
      const step=walkStep(axes,yaw,dt);
      yaw=targetYaw=step.yaw;
      if(step.dx||step.dz){const next=slideMove(camera.position,step.dx,step.dz);camera.position.x=next.x;camera.position.z=next.z}
      if(!paused&&!axes.forward&&!axes.turn&&(auto.path.length||auto.look))followAuto(dt);
      if(focusAnim){
        const t=Math.min(1,(performance.now()-focusAnim.start)/focusAnim.dur),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
        yaw=targetYaw=focusAnim.fromYaw+(focusAnim.toYaw-focusAnim.fromYaw)*e;
        targetPitch=focusAnim.fromPitch+(focusAnim.toPitch-focusAnim.fromPitch)*e;
        zoom=focusAnim.fromZoom+(focusAnim.toZoom-focusAnim.fromZoom)*e;camera.fov=baseFov*zoom;camera.updateProjectionMatrix();
        needsFrame=true;
        if(t>=1){const done=focusAnim.resolve;focusAnim=null;done?.()}
      }
      pitch=targetPitch;camera.rotation.set(pitch,yaw,0,'YXZ');
      if(marker.visible)marker.scale.setScalar(1+Math.sin(time*.006)*.08);
      stride+=Math.hypot(camera.position.x-beforeX,camera.position.z-beforeZ);if(stride>.66){stride=0;sfx('step')}
      const nowInside=camera.position.z<.8;if(nowInside!==wasInside){if(nowInside)sfx('chime');wasInside=nowInside}
      updateStationLinks();
      if(!paused&&!reduced.matches)worldTime+=dt;world.update(worldTime,paused||reduced.matches,camera.position);if(composer)composer.render(dt);else renderer.render(scene,camera);
      needsFrame=false;
      if(stage.dataset.rendered!=='true'){stage.dataset.rendered='true';if(tourQueued){tourQueued=false;setTimeout(startTour,400)}}
      const area=camera.position.z>0?'sidewalk':camera.position.z<-15.5?'studio':'store';if(stage.dataset.area!==area){stage.dataset.area=area;document.dispatchEvent(new CustomEvent('store-area',{detail:{area}}))}
    }
    // Development only (Vite drops it from the build): photograph a pose, read the cost of a frame.
    if(import.meta.env.DEV)window.__studio={THREE,scene,camera,renderer,world,composer,
      pose(x,z,nextYaw,nextPitch=0,y=1.72){camera.position.set(x,y,z);yaw=targetYaw=nextYaw;pitch=targetPitch=nextPitch;needsFrame=true},
      stats(){const auto=renderer.info.autoReset;renderer.info.autoReset=false;renderer.info.reset();const start=performance.now();for(let i=0;i<10;i++){if(composer)composer.render(.016);else renderer.render(scene,camera)}const pixel=new Uint8Array(4),gl=renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);const ms=(performance.now()-start)/10;const {calls,triangles}=renderer.info.render;renderer.info.autoReset=auto;return {ms:+ms.toFixed(2),calls:Math.round(calls/10),triangles:Math.round(triangles/10),textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}}};
    let stride=0,wasInside=camera.position.z<.8;
    frame=requestAnimationFrame(render);
    const dispose=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);clearInput();cleanup.forEach(fn=>fn());scene.traverse(object=>{object.geometry?.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];for(const material of materials){if(!material)continue;for(const value of Object.values(material))if(value?.isTexture)value.dispose();material.dispose()}});scene.environment?.dispose();citySky?.dispose();occlusion?.dispose();antialias?.dispose();output?.dispose();composer?.dispose();renderer.dispose()};
    on(window,'pagehide',event=>{clearInput();if(!event.persisted)dispose()});
    return dispose;
  }catch(error){disposed=true;renderer?.dispose();fail(error)}
}
