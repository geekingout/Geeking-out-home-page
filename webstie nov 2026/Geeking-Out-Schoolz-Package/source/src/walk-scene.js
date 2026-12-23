import * as THREE from 'three';
import { createWorld } from './world.js';
import { preloadCharacters } from './characters.js';
import { preloadRealMaterials, applyRealMaterials } from './real-materials.js';
import { canStand, slideMove, findPath, zoneAt, ARCADE_NOOK } from './navigation.js';
import { GO_BIKE, GO_CAR, newCar, driveStep, parkNear, besideCar, carRect } from './drive.js';
import { createTalk } from './talk.js';
import { flyStep, roofStep, takeOff } from './flight.js';
import { PAD } from './city/buildings.js';
import { installLook } from './city/look.js';
import { ORANGE, brandFonts } from './brand.js';
import { createPicture } from './city/picture.js';
import { createPlayer, groundAt } from './player.js';
import { walkingIntentForKey, canClaimSceneKeys, readWalkAxes, walkStep, joystickAxes, mouseLook, LOOK_DOWN, WALK_SPEED, RUN_SPEED, FOLLOW_SPEED } from './walk-controls.js';
import { TOUR } from './content.ts';
import { EYE_HEIGHT as EYES } from './robot.js';
export async function mountWalkScene(stage){
  const host=stage.querySelector('.world-canvas');
  const hero=stage.closest('.hero');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer:coarse)');
  const keys=new Set(),moves=new Set(),heldCodes=new Map(),pointerCaptures=new Map();
  let visible=true,disposed=false,lastTime=0,worldTime=0,lastDraw=0,frame=0,needsFrame=true;
  let keyboardReleased=false,nearestStation=null,running=false;
  let yaw=.34,pitch=.045,targetYaw=yaw,targetPitch=pitch;
  const input={down:false,id:null,x:0,y:0,startX:0,startY:0,dragged:false,type:''};
  // The phone joystick's analog axes; id is the pointer holding it, null when at rest.
  const stick={forward:0,side:0,id:null},lift=new Set();let resetStick=()=>{stick.forward=stick.side=0;stick.id=null};
  let renderer,world,scene,camera,picture;
  const cleanup=[];
  const on=(el,event,fn,options)=>{el.addEventListener(event,fn,options);cleanup.push(()=>el.removeEventListener(event,fn,options))};
  const suspended=()=>stage.dataset.suspended==='true';
  const releasePointer=id=>{const element=pointerCaptures.get(id);pointerCaptures.delete(id);if(element?.hasPointerCapture(id))element.releasePointerCapture(id)};
  const capturePointer=(element,id)=>{try{element.setPointerCapture(id);pointerCaptures.set(id,element)}catch{}}; // refused while the mouse is caught
  const clearInput=()=>{keys.clear();running=false;heldCodes.clear();moves.clear();lift.clear();resetStick();input.down=false;input.id=null;for(const id of [...pointerCaptures.keys()])releasePointer(id);if(renderer)renderer.domElement.style.cursor=''};
  let player=null,playing=false; // playing: the mouse is caught and does the looking
  const explore=()=>{hero.classList.add('is-exploring');player?.enter()};
  const chasing=()=>player.mode==='chase';
  const fail=error=>{if(error)console.error('Unable to render the storefront:',error);stage.dataset.failed='true';clearInput()};
  try{
    await Promise.race([brandFonts().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,2600))]); // a sign painted before its typeface arrives stays wrong, so allow a slow connection time
    installLook(); // before any material compiles
    // Desktops with room for it get the full lens in city/picture.js; phones get the grade alone.
    const composed=!mobile.matches&&stage.clientWidth>=850&&(navigator.deviceMemory||8)>=6;
    renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.CustomToneMapping;
    const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Walk through the city as our robot, with the keyboard. Up or W walks forward, Down or S walks back, A and D walk left and right, and the Left and Right arrows turn the view. Enter opens nearby station content. E drives the orange car, or whatever else you find to ride, when you are beside it. Space takes off with the jetpack. F waves hello. V looks out of the robot’s eyes. Tab selects controls. Escape opens the menu. Home returns to the entrance.');
    host.append(canvas);
    scene=new THREE.Scene();
    camera=new THREE.PerspectiveCamera(mobile.matches?64:54,1,.08,420);
    // The start: the robot in front of the store, seen from behind like everything that follows. `yaw` and `pitch` are
    // the camera's; `lowered` aims it below the robot, which lifts the robot in the picture and clear of the welcome card.
    let baseFov=54,zoom=1;
    const opening=()=>{const width=stage.clientWidth,card=stage.dataset.welcome==='true';
      if(width>stage.clientHeight)return{x:card?1.5:.4,z:5.6,yaw:card?.16:.1,pitch:-.03,lowered:.12,aside:card?besideCard():0,wide:1};
      return{x:.05,z:5.1,yaw:0,pitch:-.02,lowered:card?clearOfCard():.1,aside:0,wide:1.17}};
    // How far below the robot to aim so that its feet stand just above the card, whatever height the card came out at.
    const metre=wider=>stage.clientHeight/(2*4.3*Math.tan(THREE.MathUtils.degToRad(baseFov*wider)/2)); // in pixels, where the robot stands
    const clearOfCard=()=>{const height=stage.clientHeight,card=stage.querySelector('.world-welcome')?.offsetTop||height*.62;return THREE.MathUtils.clamp(1.24-(card-16-height/2)/metre(1.17),.1,1.5)};
    // On a wide screen the card is at the left, and the robot moves over when it would stand behind it.
    const besideCard=()=>{const card=stage.querySelector('.world-welcome');return card?-THREE.MathUtils.clamp((card.offsetLeft+card.offsetWidth+20-stage.clientWidth/2)/metre(1)+.42,0,2.4):0};
    picture=createPicture({renderer,scene,camera,low:mobile.matches,composed});
    // Buildings arrive with the world, a moment after the player.
    const solids={hides:(...at)=>Boolean(world?.city.solids.hides(...at))};
    player=createPlayer({scene,camera,picture,low:mobile.matches,reduced:()=>reduced.matches,solids});
    const me=player.at; // where the visitor stands; the camera is somewhere near it
let started=false,lowered=0,aside=0,wide=1,measured=0; // started: the visitor has taken over. wide: how much more the lens takes in for the opening
    const toEntrance=()=>{const start=opening();me.set(start.x,0,start.z);yaw=targetYaw=start.yaw;pitch=targetPitch=start.pitch;lowered=start.lowered;aside=start.aside;wide=start.wide;started=false;player.greet(start.yaw);player.update(0,{yaw,pitch,lowered})};
    toEntrance();
    /** Is someone right in front of the lens, or between it and the robot? */
    const inTheShot=spot=>{const ax=spot.x-camera.position.x,az=spot.z-camera.position.z;if(camera.position.y>2.9)return false;if(Math.hypot(ax,az)<.95)return true;if(!chasing()||player.way!=='walk')return false;
      const bx=me.x-camera.position.x,bz=me.z-camera.position.z,long=Math.hypot(bx,bz)||1,along=(ax*bx+az*bz)/long;return along>0&&along<long-.25&&Math.abs(ax*bz-az*bx)/long<.62};
    /** Where the robot is, for whoever asks about rooms: above the street it is in none of them. */
    const placeOf=()=>player.way==='walk'?zoneAt(me.x,me.z):'sidewalk';
    const indoor=new THREE.PointLight('#ffd79c',65,28,2);indoor.position.set(0,3.3,-8);scene.add(indoor);
    const studio=new THREE.PointLight('#fff0c6',35,15,2);studio.position.set(0,3.4,-18);scene.add(studio);
    // A phone gets no extra lamp for the shops either side: the back room's, which can't be seen from them, goes with the visitor.
    const NEXT_DOOR={schoolz:['#fff8ee',12.3],staffy:['#fff4e2',-12.425],cafe:['#ffe9cf',-23.6]},nextDoorAt=x=>x>6.6?'schoolz':x<-17.6?'cafe':x<-6.6?'staffy':null;
    let lampNextDoor=null;
    const lampFor=nextDoor=>{if(!mobile.matches)return;lampNextDoor=nextDoor;if(nextDoor){const [color,x]=NEXT_DOOR[nextDoor];studio.color.set(color);studio.position.set(x,3.2,-6.4);studio.intensity=15}else{studio.color.set('#fff0c6');studio.position.set(0,3.4,-18);studio.intensity=document.documentElement.dataset.siteTheme!=='dark'?22:34}};
    // Day or dark: the sky, the sun and the lamps change at once; the light they throw into
    // the street and the shops is captured again as soon as the new sky has arrived.
    let relightQueued=0;
    const relight=()=>{if(disposed||relightQueued)return;relightQueued=requestAnimationFrame(()=>{relightQueued=0;if(disposed)return;picture.relight();needsFrame=true})};
    const arrived=()=>{if(disposed)return;picture.admit();needsFrame=true;relight()};
    const applyTheme=()=>{
      const day=document.documentElement.dataset.siteTheme!=='dark';
      stage.dataset.lighting=day?'day':'dark';
      indoor.intensity=day?38:62;studio.intensity=day?22:34;lampFor(lampNextDoor);
      world?.setNight(day?0:1);needsFrame=true;
      return picture.setTheme(day).then(relight);
    };
    // Draw the actual world immediately. Textured people, surfaces and city
    // lighting arrive progressively; there is no image standing in for 3D.
    const progressiveLoads=[];preloadCharacters().catch(()=>{});
    progressiveLoads.push(preloadRealMaterials().then(()=>{if(!disposed){stage.dataset.materials=String(applyRealMaterials(scene));arrived()}}).catch(error=>console.warn('Some store surface maps could not load.',error)));
    world=createWorld(scene);
    // A person walks in lit by the room they stand in, with no need to capture the light again.
    const joined=person=>{if(disposed)return;picture.admit();const light=picture.lightIn(person.room);person.group.traverse(o=>{const m=o.material;if(!m?.isMeshStandardMaterial)return;if(!person.room)picture.lightOutside(m);else if(light.map){m.envMap=light.map;m.envMapIntensity=light.intensity*(m.userData.envScale??=1)}});needsFrame=true};
    world.onRoom=person=>{if(person.bones)joined(person)}; // someone walked in from the street, or out to it
    for(const person of world.people)progressiveLoads.push(person.ready.then(joined).catch(error=>console.warn('Someone could not come in today.',error)));
    for(const load of world.loads)progressiveLoads.push(load.then(arrived).catch(error=>console.warn('Some of the street could not load.',error)));
    // Materials inside a shop are lit by that shop, not by the sky.
    picture.interiors.push(...world.rooms);picture.lookFrom=place=>world.city.hide.lookFrom(place);picture.show=object=>world.city.hide.show(object);picture.enterRoom=room=>lampFor(room?NEXT_DOOR[room.name]?room.name:null:nextDoorAt(me.x));
    on(document,'site-theme-change',applyTheme);progressiveLoads.push(applyTheme());
    const stationNav=stage.querySelector('.world-station-links');
    const stationCue=stage.querySelector('.world-station-cue');
    const stationCueLabel=stationCue?.querySelector('span');
    let cueKey=null,cueHidden=true,nearestDistance=Infinity,talk=null,asked=null,frameTime=0; // asked: whoever E would talk to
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
    // Where the robot stands in the picture: no label may cover it.
    const box={x:0,top:0,bottom:0,half:0,on:false},head=new THREE.Vector3(),feet=new THREE.Vector3();
    function findRobot(){
      box.on=chasing();if(!box.on)return;player.robot.group.getWorldPosition(feet);head.copy(feet);head.y+=1.95;feet.y-=.05;head.project(camera);feet.project(camera);
      box.x=(head.x+feet.x)/4*stage.clientWidth+stage.clientWidth/2;box.top=(.5-head.y*.5)*stage.clientHeight;box.bottom=(.5-feet.y*.5)*stage.clientHeight;box.half=(box.bottom-box.top)*.24;
    }
    const labelTop=()=>stage.clientWidth<650?156:96; // clear of the buttons along the top
    /** A label this size, centred on x with its foot at y, would sit on the robot. */
    const onRobot=(x,y,width,height)=>box.on&&Math.abs(x-box.x)<box.half+width/2+6&&y>box.top-4&&y-height<box.bottom;
    function updateGuideBubble(inside){
      if(!guideBubble)return;
      guideBubbleAnchor.copy(guideGroup.position);guideBubbleAnchor.y+=1.98;
      const point=guideBubbleAnchor.clone().project(camera);
      const range=camera.position.distanceTo(guideBubbleAnchor);
      const distance=Math.hypot(me.x-guideGroup.position.x,me.z-guideGroup.position.z);
      const bubbleX=THREE.MathUtils.clamp((point.x*.5+.5)*stage.clientWidth,110,stage.clientWidth-110),bubbleY=(-point.y*.5+.5)*stage.clientHeight;
      const show=started&&player.way==='walk'&&distance<9&&range<14&&point.z>-1&&point.z<1&&Math.abs(point.x)<.8&&point.y>-.6&&point.y<.88&&!onRobot(bubbleX,bubbleY-12,215,46);
      if(guideBubbleShown!==show){guideBubble.hidden=!show;guideBubbleShown=show}
      if(!show)return;
      const line=!inside?'Welcome! Come on in.':distance>2.8?'Hi there! Looking for something?':'How can I help you?';
      if(guideBubbleLine!==line){guideBubble.firstChild.textContent=line;guideBubbleLine=line}
      const left=`${Math.round(bubbleX*10)/10}px`,top=`${Math.round(bubbleY*10)/10}px`;
      if(guideBubbleLeft!==left){guideBubble.style.left=left;guideBubbleLeft=left}
      if(guideBubbleTop!==top){guideBubble.style.top=top;guideBubbleTop=top}
    }
    function updateStationLinks(){
      const zone=placeOf(),inside=zone==='store'||zone==='studio',walking=player.way==='walk';let closest=null,closestDistance=Infinity;
      camera.updateMatrixWorld();findRobot();
      updateGuideBubble(inside);
      for(const station of stations){
        const point=station.anchor.clone().project(camera);
        const range=camera.position.distanceTo(station.anchor);
        const distance=Math.hypot(me.x-station.position.x,me.z-station.position.z);
        const accessible=station.zone?station.zone===zone||station.outside===true:inside||station.outside===true;
        // Screen-height arcade pills stay reachable when the cabinet fills the
        // view; the old overhead marker disappeared above a close visitor.
        const inFrame=station.arcadeGame?Math.abs(point.x)<1.15:Math.abs(point.x)<.84&&point.y>-.72&&point.y<.82;
        const show=walking&&accessible&&distance<station.radius&&range<13&&point.z>-1&&point.z<1&&inFrame;
        if(station.shown!==show){station.link.hidden=!show;station.shown=show;}
        if(show){
          const x=THREE.MathUtils.clamp((point.x*.5+.5)*stage.clientWidth,100,stage.clientWidth-100);
          const projectedY=(-point.y*.5+.5)*stage.clientHeight;
          let y=station.arcadeGame?THREE.MathUtils.clamp(projectedY,100,Math.max(110,stage.clientHeight-175)):projectedY;
          if(onRobot(x,y+22,190,44))y=Math.max(labelTop(),box.top-30);
          const left=`${Math.round(x*10)/10}px`,top=`${Math.round(y*10)/10}px`;
          if(station.left!==left){station.link.style.left=left;station.left=left;}
          if(station.top!==top){station.link.style.top=top;station.top=top;}
        }
        // The Enter cue names what the visitor is facing, so a station only
        // qualifies while it is in view — in range but turned away (or looking
        // at the floor) left a stale "View products" pinned to the screen.
        if(show&&distance<closestDistance){closest=station;closestDistance=distance;}
      }
      nearestStation=closest;nearestDistance=closestDistance;talk?.update(frameTime,zone);const spoken=talk?.near;asked=spoken&&(!closest||spoken.away<closestDistance)?spoken.mover:null;updateCarTag(walking);
      if(stationCue){
        const hidden=!closest||nearCar||asked;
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

    // The car and the bike say what they are for when someone comes near. The bike is hidden, and says nothing until it is found;
    // from then on it comes when it is called, like the car.
    const FOUND='geeking-out-found-bike',car=newCar(),bike=newCar(null,GO_BIKE),garage=[{it:car,name:'car',say:'Drive the GO car',height:1.75},{it:bike,name:'bike',say:'Ride the GO bike',height:1.5}];
    let found=false,ride=car;try{found=localStorage.getItem(FOUND)==='1'}catch{} // ride: the one in use, or used last
    const carTag=document.createElement('button');carTag.type='button';carTag.className='world-station-link world-car-tag';carTag.innerHTML='<span></span><kbd>E</kbd>';carTag.hidden=true;stationNav?.append(carTag);
    let nearCar=null,carTagShown=null;const carAt=new THREE.Vector3(),fromMe=({it})=>Math.hypot(me.x-it.x,me.z-it.z);
    function updateCarTag(walking){
      const one=fromMe(garage[0])<=fromMe(garage[1])?garage[0]:garage[1],away=fromMe(one);nearCar=walking&&placeOf()==='sidewalk'&&away<3.3&&!nearestStation&&!asked&&!talk?.busy?one:null;
      if(!found&&one.it===bike&&walking&&away<6.5&&started&&Math.abs(me.z-bike.z)<4){found=true;garage[1].say='You found it! Ride the GO bike';try{localStorage.setItem(FOUND,'1')}catch{}stage.dataset.found='bike';sfx('chime',{pitch:1.35});player.hello();goBy('walk')}
      carAt.set(one.it.x,one.height,one.it.z).project(camera);
      const show=started&&walking&&away<7&&(one.it===car||found)&&carAt.z<1&&Math.abs(carAt.x)<.86&&carAt.y>-.7&&carAt.y<.84?one.say:null;if(carTagShown!==show){carTag.hidden=!show;if(show)carTag.firstChild.textContent=show;carTagShown=show}if(!show)return;
      const half=show.length>20?145:95,x=THREE.MathUtils.clamp((carAt.x*.5+.5)*stage.clientWidth,half,stage.clientWidth-half);let y=(.5-carAt.y*.5)*stage.clientHeight;if(onRobot(x,y+20,half*2-20,40))y=box.top-30;y=Math.max(labelTop(),y);carTag.style.left=`${x.toFixed(1)}px`;carTag.style.top=`${y.toFixed(1)}px`;
    }

    // Lens: baseFov follows the layout; zoom narrows it for the push-in before a panel opens.
    let focusAnim=null;
    // Adaptive quality: a machine that can't hold ~40fps steps its resolution down in
    // quarter steps toward 1x, then drops the wet road's reflection and ambient occlusion — a slightly softer image
    // instead of a store that lags. Only ever down, never back up, so it can't oscillate.
    // It is judged on the median frame of each second, so texture uploads and model arrivals
    // (single long frames) don't count, and only once the progressive loads have settled.
    let pixelRatio=renderer.getPixelRatio(),perfStart=0,perfLast=0,perfSlow=0,loadsSettled=false;
    const perfFrames=[];
    stage.dataset.pixelRatio=String(pixelRatio);
    Promise.allSettled(progressiveLoads).then(()=>setTimeout(()=>{loadsSettled=true},2500));
    function adaptQuality(time,measuring){
      if(!measuring||!loadsSettled){perfStart=0;return}
      if(!perfStart){perfStart=perfLast=time;perfFrames.length=0;return}
      perfFrames.push(time-perfLast);perfLast=time;if(time-perfStart<1000)return;
      perfFrames.sort((a,b)=>a-b);const median=perfFrames[perfFrames.length>>1];perfStart=time;perfFrames.length=0;
      perfSlow=median>25?perfSlow+1:0;if(perfSlow<2)return;perfSlow=0;
      if(pixelRatio>1){pixelRatio=Math.max(1,pixelRatio-.25);renderer.setPixelRatio(pixelRatio);picture.composer?.setPixelRatio(pixelRatio);resize();stage.dataset.pixelRatio=String(pixelRatio)}
      else if(picture.quality.mirror&&stage.dataset.lighting==='dark'){picture.quality.dropMirror();stage.dataset.mirror='off'}
      else if(picture.occlusion&&!picture.quality.aoOff){picture.quality.aoOff=true;stage.dataset.occlusion='off'}
    }
    const resize=()=>{const {width,height}=stage.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height);camera.aspect=width/height;baseFov=width<650?64:54;camera.fov=baseFov*zoom;camera.updateProjectionMatrix();player.fit(width,height);if(!started&&player.way==='walk'){const start=opening();me.set(start.x,0,start.z);yaw=targetYaw=start.yaw;pitch=targetPitch=start.pitch;lowered=start.lowered;aside=start.aside;wide=start.wide}picture.resize(width,height);needsFrame=true;};
    const ro=new ResizeObserver(resize);ro.observe(stage);cleanup.push(()=>ro.disconnect());resize();
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)clearInput();lastTime=0},{threshold:.03});observer.observe(stage);cleanup.push(()=>observer.disconnect());
    const focus=()=>{if(suspended())return;keyboardReleased=false;canvas.focus({preventScroll:true})};
    const resetView=()=>{if(suspended())return;clearInput();endTour();cancelAuto();stopPlaying();onFoot();Object.assign(car,newCar());Object.assign(bike,newCar(null,GO_BIKE));toEntrance();needsFrame=true;hero.classList.remove('is-exploring');updateStationLinks();focus()};
    on(document,'world-overlay-change',event=>{
      stage.dataset.suspended=String(Boolean(event.detail?.open));if(suspended())stopPlaying();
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
      if(suspended()||player.way!=='walk')return null;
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
        if(target&&Math.hypot(hit.point.x-me.x,hit.point.z-me.z)<=(target.maxDistance||6))return target;
      }
      return null;
    };
    /** Someone close enough to greet, under a point of the picture. */
    const personAt=(clientX,clientY)=>{
      const bounds=canvas.getBoundingClientRect();scenePointer.set((clientX-bounds.left)/bounds.width*2-1,-(clientY-bounds.top)/bounds.height*2+1);camera.updateMatrixWorld();sceneRay.setFromCamera(scenePointer,camera);
      return world.personOn?.(sceneRay.ray,me)||null;
    };
    const greetAt=(clientX,clientY)=>{const person=personAt(clientX,clientY);if(!person)return false;const one=talk.of(person);if(one)talk.start(one);else sayHello();return true};
    const carUnder=(clientX,clientY)=>{const bounds=canvas.getBoundingClientRect();scenePointer.set((clientX-bounds.left)/bounds.width*2-1,-(clientY-bounds.top)/bounds.height*2+1);camera.updateMatrixWorld();sceneRay.setFromCamera(scenePointer,camera);return garage.find(one=>{const {it}=one,long=it.spec.length*.75;return fromMe(one)<16&&(it===car||found)&&sceneRay.ray.intersectsBox(carBox.setFromCenterAndSize(carAt.set(it.x,.6,it.z),carSize.set(long,1.5,long)))})},carBox=new THREE.Box3(),carSize=new THREE.Vector3();
    const openTargetAt=(clientX,clientY)=>{
      if(player.way!=='walk')return;
      const target=targetAt(clientX,clientY);if(target)return openTarget(target);
      const wheels=carUnder(clientX,clientY);if(wheels)return goDrive(wheels.it);
      if(greetAt(clientX,clientY))return;
      return walkToPoint(clientX,clientY);
    };
    const openTarget=target=>{
      clearInput();player.press();stopPlaying();
      if(/^https?:/.test(target.href)){window.open(target.href,'_blank','noopener,noreferrer');return}
      const navigation=new CustomEvent('world-navigate',{detail:{path:target.href},cancelable:true});
      if(document.dispatchEvent(navigation))window.location.assign(target.href);
    };

    // ── Tap to walk, and the guided tour ──────────────────────────────────────
    // A click or tap on open floor walks there along the navigation grid; a
    // drag still looks around. The tour reuses the same walker between stops.
    const sfx=(name,detail={})=>document.dispatchEvent(new CustomEvent('store-sfx',{detail:{name,...detail}}));
    const angleDelta=(a,b)=>THREE.MathUtils.euclideanModulo(a-b+Math.PI,Math.PI*2)-Math.PI;
    let facing=null; // which way the robot stands once it has walked somewhere to look at something
    const auto={path:[],look:null,done:null,stuck:0,tour:false};
    const marker=new THREE.Mesh(new THREE.RingGeometry(.17,.25,40),new THREE.MeshBasicMaterial({color:ORANGE,transparent:true,opacity:.9,depthWrite:false,toneMapped:false}));
    marker.rotation.x=-Math.PI/2;marker.position.y=.035;marker.visible=false;marker.renderOrder=2;scene.add(marker);
    const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),floorHit=new THREE.Vector3();
    function cancelAuto(){if(!auto.path.length&&!auto.look)return;auto.path=[];auto.look=null;auto.done=null;marker.visible=false;needsFrame=true}
    function walkTo(goal,{look=null,done=null,tour=false,showMarker=true}={}){
      const path=findPath({x:me.x,z:me.z},goal,world.crowd);
      if(!path.length)return false;
      explore();started=true;
      if(reduced.matches){
        const end=path[path.length-1];me.x=end.x;me.z=end.z;auto.path=[];auto.look=null;
        if(look){const to=lookAngles(look);yaw=targetYaw=to.yaw;pitch=targetPitch=to.pitch;facing=to.face}
        needsFrame=true;done?.();return true;
      }
      Object.assign(auto,{path,look,done,stuck:0,tour,tries:0});
      const end=path[path.length-1];marker.position.x=end.x;marker.position.z=end.z;marker.visible=showMarker;needsFrame=true;
      return true;
    }
    function walkToPoint(clientX,clientY){
      if(suspended()||player.way!=='walk')return false;
      const bounds=canvas.getBoundingClientRect();
      scenePointer.set((clientX-bounds.left)/bounds.width*2-1,-(clientY-bounds.top)/bounds.height*2+1);
      camera.updateMatrixWorld();sceneRay.setFromCamera(scenePointer,camera);
      if(!sceneRay.ray.intersectPlane(floorPlane,floorHit))return false;
      if(Math.hypot(me.x-floorHit.x,me.z-floorHit.z)>30)return false;
      if(tour.active)endTour();
      return walkTo({x:floorHit.x,z:floorHit.z});
    }
    // Eased steering: the turn slows as it closes on its heading (an exponential
    // approach, never faster than maxRate), so the camera settles instead of snapping.
    const ease=(err,dt,rate,maxRate)=>Math.sign(err)*Math.min(Math.abs(err),Math.max(.2*dt,Math.min(maxRate*dt,Math.abs(err)*(1-Math.exp(-rate*dt)))));
    // `look.turn`: from behind, the camera swings this far round, so the robot is not in front of whoever it talks to.
    const lookAngles=look=>{const dx=look.x-me.x,dz=look.z-me.z,face=Math.atan2(-dx,-dz);return {face,yaw:face+(chasing()&&look.turn||0),pitch:THREE.MathUtils.clamp(Math.atan2(look.y-EYES,Math.hypot(dx,dz)),-.5,.4)}};
    function followAuto(dt){
      if(auto.path.length){
        const next=auto.path[0],dx=next.x-me.x,dz=next.z-me.z,dist=Math.hypot(dx,dz);
        if(dist<.14){auto.path.shift();if(!auto.path.length){marker.visible=false;if(!auto.look){const done=auto.done;auto.done=null;done?.()}}return}
        // Speed follows the distance left to the destination, not to the next waypoint,
        // so the walk is one glide that slows once, at the end.
        let remaining=dist;for(let i=1;i<auto.path.length;i++)remaining+=Math.hypot(auto.path[i].x-auto.path[i-1].x,auto.path[i].z-auto.path[i-1].z);
        const moveErr=angleDelta(Math.atan2(-dx,-dz),yaw);
        // On the final approach the head turns to the stop's subject while the feet finish
        // the walk, so arriving and looking are one motion rather than walk, stop, turn.
        const approach=auto.look&&auto.path.length===1&&remaining<1.6;
        const face=approach?lookAngles(auto.look):{yaw:yaw+moveErr,pitch:.03};
        yaw=targetYaw=yaw+ease(angleDelta(face.yaw,yaw),dt,approach?3.4:chasing()?2.2:7,chasing()?2:4.2);if(approach)facing=face.face;
        pitch=targetPitch=pitch+ease(face.pitch-(chasing()?.05:0)-pitch,dt,4,1.2);
        if(chasing()||approach||Math.abs(moveErr)<1.1){
          const speed=WALK_SPEED*(auto.tour?1.35:1.15)*Math.min(1,remaining/1.2+.25),k=Math.min(dist,speed*dt)/dist;
          const moved=slideMove(me,dx*k,dz*k,[...world.city.traffic,...world.crowd]);
          if(Math.hypot(moved.x-me.x,moved.z-me.z)<1e-4){auto.stuck+=dt;if(auto.stuck>.45){const end=auto.path[auto.path.length-1],way=(auto.tries=(auto.tries||0)+1)<6?findPath({x:me.x,z:me.z},end,[...world.city.traffic,...world.crowd]):[];if(way.length){auto.path=way;auto.stuck=0}else if(auto.look&&Math.hypot(end.x-me.x,end.z-me.z)<1.6)auto.path=[];else cancelAuto()}}else auto.stuck=0;
          me.x=moved.x;me.z=moved.z;
        }
        return;
      }
      if(auto.look){
        const face=lookAngles(auto.look);facing=face.face;const err=angleDelta(face.yaw,yaw),pitchErr=face.pitch-pitch;
        yaw=targetYaw=yaw+ease(err,dt,5,3);pitch=targetPitch=pitch+ease(pitchErr,dt,5,1.2);
        if(Math.abs(err)<.02&&Math.abs(pitchErr)<.02){auto.look=null;const done=auto.done;auto.done=null;done?.()}
      }
    }

    const tourPlaces={
      welcome:{at:{x:.1,z:1.7},look:{x:-.75,y:1.4,z:-.85}},
      products:{at:{x:-2,z:-1.15},look:{x:-4.1,y:1.3,z:-3.5}},
      services:{at:{x:-1.75,z:-6.1},look:{x:-5.75,y:1.1,z:-6.1}},
      team:{at:{x:1.75,z:-6.1},look:{x:5.75,y:1.1,z:-6.1}},
      desk:{at:{x:.15,z:-10.7},look:{x:-.2,y:1.45,z:-14}},
      arcade:{at:{x:ARCADE_NOOK.standingX,z:ARCADE_NOOK.standingZ},look:{x:(ARCADE_NOOK.cabinetXs[0]+ARCADE_NOOK.cabinetXs[1])/2,y:1.35,z:ARCADE_NOOK.z}},
      studio:{at:{x:-.6,z:-18.55},look:{x:3.8,y:1.5,z:-18.95}},
      schoolz:{at:{x:12.3,z:-4.9},look:{x:12.3,y:1.75,z:-12}},
      staffy:{at:{x:-12.425,z:-4.9},look:{x:-12.425,y:1.75,z:-12}},
      cafe:{at:{x:-22.5,z:-4.4},look:{x:-22.3,y:1.7,z:-9}},
    };
    const tourEsc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const tour={active:false,index:0};
    const tourStart=document.createElement('button');tourStart.type='button';tourStart.className='world-tour-start';
    tourStart.innerHTML='<span aria-hidden="true" class="world-tour-play"></span>Take the tour';(stage.querySelector('.world-actions')||stage).prepend(tourStart);
    const tourCard=document.createElement('section');tourCard.className='world-tour';tourCard.hidden=true;tourCard.setAttribute('aria-label','Guided tour');
    tourCard.innerHTML='<div class="world-tour-head"><span class="world-tour-bot" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="5"/><path d="M12 4v3M8 12h1M15 12h1M9 16q3 2 6 0"/></svg></span><span class="world-tour-step"></span><button type="button" class="world-tour-close" aria-label="End the tour">×</button></div><div class="world-tour-copy" aria-live="polite"><h2 class="world-tour-title" tabindex="-1"></h2><p class="world-tour-line"></p></div><div class="world-tour-actions"><button type="button" class="world-tour-back">← Back</button><a class="world-tour-open"></a><button type="button" class="world-tour-next"></button></div>';
    stage.append(tourCard);
    const q=selector=>tourCard.querySelector(selector);
    function showStop(index,{focusTitle=false}={}){
      const stop=TOUR[index],place=tourPlaces[stop.id];tour.index=index;
      q('.world-tour-step').textContent=`Stop ${index+1} of ${TOUR.length}`;
      q('.world-tour-title').textContent=stop.title;q('.world-tour-line').textContent=stop.line;
      const open=q('.world-tour-open');open.hidden=!stop.href;if(/^https?:/.test(stop.href)){open.target='_blank';open.rel='noopener noreferrer'}else{open.removeAttribute('target');open.removeAttribute('rel')}if(stop.href){open.href=stop.href;open.innerHTML=`${tourEsc(stop.cta)} <span aria-hidden="true">↗</span>`}
      q('.world-tour-back').disabled=index===0;
      q('.world-tour-next').innerHTML=index===TOUR.length-1?'Finish':'Next stop <span aria-hidden="true">→</span>';
      if(focusTitle)q('.world-tour-title').focus({preventScroll:true});
      if(place)walkTo(place.at,{look:place.look,tour:true,showMarker:false});
    }
    function startTour(){if(suspended())return;stopPlaying();onFoot();started=true;tour.active=true;tourCard.hidden=false;tourStart.hidden=true;stage.dataset.touring='true';showStop(0,{focusTitle:true});sfx('click')}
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
      const zone=placeOf(),inside=zone==='store'||zone==='studio';let target=null,best=Infinity;
      for(const id of panelStations[detail.key]||[]){
        const station=stations.find(candidate=>candidate.id===id);if(!station)continue;
        const range=camera.position.distanceTo(station.anchor);
        if(player.way==='walk'&&(inside?station.anchor.z<.8:station.outside)&&range<12&&range<best){best=range;target=station.anchor}
      }
      let toYaw=yaw,toPitch=pitch;
      if(target){
        const dx=target.x-me.x,dz=target.z-me.z;
        const turn=angleDelta(Math.atan2(-dx,-dz),yaw);
        if(Math.abs(turn)<2.4){toYaw=yaw+turn;toPitch=THREE.MathUtils.clamp(Math.atan2(target.y-EYES,Math.hypot(dx,dz)),-.35,.3)}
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
    on(q('.world-tour-open'),'click',event=>{const href=q('.world-tour-open').getAttribute('href');if(/^https?:/.test(href))return;const navigation=new CustomEvent('world-navigate',{detail:{path:href},cancelable:true});if(!document.dispatchEvent(navigation))event.preventDefault()});
    // ── Being the robot ───────────────────────────────────────────────────────
    // With a mouse, the visitor can hand it over to the camera: it is caught (pointer lock) and looks around the
    // robot, and a click uses whatever is ahead. Escape gives the mouse back.
    const canPlay=!mobile.matches&&matchMedia('(pointer:fine)').matches&&typeof canvas.requestPointerLock==='function';
    const playStart=stage.querySelector('.world-play-start'),viewButton=stage.querySelector('.world-view'),reticle=stage.querySelector('.world-reticle'),reticleLabel=reticle?.querySelector('span');
    if(canPlay)stage.dataset.canPlay='true';
    async function startPlaying(){if(!canPlay||suspended()||playing)return;endTour();explore();started=true;focus();try{await canvas.requestPointerLock()}catch{/* the browser said no: dragging and the keys still work */}}
    function stopPlaying(){if(document.pointerLockElement===canvas)document.exitPointerLock();setPlaying(false)}
    function setPlaying(value){if(playing===value)return;playing=value;keys.clear();heldCodes.clear();input.down=false;input.dragged=false;stage.dataset.playing=String(value);if(value)sfx('blip');needsFrame=true}
    on(document,'pointerlockchange',()=>setPlaying(document.pointerLockElement===canvas));
    if(playStart)on(playStart,'click',startPlaying);on(document,'world-play-start',()=>{started=true;if(canPlay)startPlaying();else{explore();focus()}});
    function useWhatIsAhead(){if(player.way!=='walk')return;const target=aim?.target||(aim?.person?null:nearestStation);if(target)return openTarget(target);const one=aim?.person&&talk.of(aim.person);if(one&&talk.active)talk.onward();else if(one)talk.start(one);else if(aim?.person)sayHello();else player.press()}
    function sayHello(){explore();started=true;if(player.hello()){let near=null,best=6.5;for(const person of world.people){const away=Math.hypot(person.group.position.x-me.x,person.group.position.z-me.z);if(person.bones&&away<best){best=away;near=person.group.position}}if(near&&player.way==='walk')facing=Math.atan2(me.x-near.x,me.z-near.z);world.hello?.(me);sfx('chime',{pitch:1.35});needsFrame=true}}
    function toggleOutside(on){started=true;player.outside(on);const eyes=player.mode==='eyes';stage.dataset.eyes=String(eyes);if(viewButton){viewButton.setAttribute('aria-pressed',String(eyes));viewButton.querySelector('.world-view-label').textContent=eyes?'See your robot':'Robot’s eyes'}needsFrame=true}
    if(viewButton)on(viewButton,'click',()=>{explore();toggleOutside();focus()});
    // ── Driving and flying ────────────────────────────────────────────────────
    // On foot, at the wheel, in the air or up on a roof: `player.way` says which, and the buttons follow it.
    const body={x:0,y:0,z:0,vx:0,vy:0,vz:0,air:0},rideButtons=[...stage.querySelectorAll('[data-world-ride]')],outLabels=stage.querySelectorAll('[data-world-out]');let landing=false,leaving=false,motor=0,lookedAt=0;
    const sky={get solids(){return world.city.solids},ground:groundAt,open:(x,z)=>canStand(x,z,.34)&&!moversAt(x,z)},moversAt=(x,z)=>[...world.city.traffic,...garage.map(({it})=>carRect(it))].some(o=>x>o.minX-.4&&x<o.maxX+.4&&z>o.minZ-.4&&z<o.maxZ+.4);
    const left=()=>garage.filter(({it})=>player.way!=='drive'||it!==ride).map(({it})=>it),inTheWay=()=>[...world.city.traffic,...world.crowd,...left().map(carRect)];
    function goBy(way){
      player.travel(way,ride===bike);stage.dataset.way=way;stage.dataset.ride=ride===bike?'bike':'car';for(const label of outLabels){const say=ride===bike?'et off':'et out';label.textContent=(label.tagName==='I'?'g':'G')+say}facing=null;lowered=0;started=true;const shown={walk:['drive',...(found?['bike']:[]),'fly'],roof:['fly'],drive:['out','horn'],fly:['land']}[way];for(const button of rideButtons)button.hidden=!shown.includes(button.dataset.worldRide);
      if(viewButton)viewButton.hidden=way==='drive'||way==='fly';if(stage.dataset.eyes==='true'&&player.mode==='chase')toggleOutside(true);needsFrame=true;
    }
    function getIn(){cancelAuto();clearInput();leaving=false;if(ride===bike)garage[1].say='Ride the GO bike';ride.v=0;ride.steer=0;goBy('drive');me.set(ride.x,0,ride.z);targetPitch=-.13;sfx('door')}
    function getOut(){const spot=besideCar(ride,(x,z)=>canStand(x,z,.3)&&!world.city.traffic.some(o=>x>o.minX-.5&&x<o.maxX+.5&&z>o.minZ-.5&&z<o.maxZ+.5));if(!spot)return false;leaving=false;ride.v=0;ride.steer=0;ride.brake=0;ride.empty=0;me.set(spot.x,0,spot.z);goBy('walk');clearInput();sfx('door');return true}
    /** Back on two feet at once, wherever the visitor was: for the tour, and for going back to the entrance. */
    function onFoot(){if(player.way==='walk')return;if(player.way!=='drive'||!getOut()){let spot=null;for(let ring=0;ring<30&&!spot;ring+=.5)for(let a=0;a<16&&!spot;a++){const x=me.x+Math.cos(a/8*Math.PI)*ring,z=me.z+Math.sin(a/8*Math.PI)*ring;if(canStand(x,z,.34)&&zoneAt(x,z)==='sidewalk')spot={x,z}}spot||={x:0,z:3};me.set(spot.x,0,spot.z);goBy('walk')}player.snap(yaw,pitch)}
    /** Walks to the car or the bike and gets on; from far off, it comes to the nearest curb first. */
    function goDrive(which=car){
      if(suspended()||player.way!=='walk')return;ride=which;endTour();explore();started=true;const away=Math.hypot(ride.x-me.x,ride.z-me.z);if(away<2.7&&placeOf()==='sidewalk')return getIn();
      const door=()=>besideCar(ride,(x,z)=>canStand(x,z,.36));if(away>17)Object.assign(ride,newCar(parkNear(me,[...world.city.traffic,...world.crowd,...garage.filter(({it})=>it!==ride).map(({it})=>carRect(it))],ride.spec),ride.spec));
      const spot=door();if(!spot||!walkTo(spot,{done:getIn,showMarker:false}))getIn();
    }
    function goFly(){
      if(suspended()||player.way==='drive'||player.way==='fly')return;endTour();explore();started=true;const from=placeOf();
      if(from!=='sidewalk'){const door=from==='schoolz'?12.3:from==='staffy'?-12.425:from==='cafe'?-21.1:0;walkTo({x:door,z:3.2},{done:goFly,showMarker:false});return} // outdoors first
      cancelAuto();Object.assign(body,{x:me.x,z:me.z,y:player.way==='roof'?me.y:groundAt(me.x,me.z),vx:0,vz:0});takeOff(body);landing=false;goBy('fly');sfx('whoosh');
    }
    const RIDES={drive:()=>goDrive(car),bike:()=>goDrive(bike),fly:goFly,out:()=>{leaving=true},horn:()=>sfx('honk'),land:()=>{landing=true}};
    for(const button of rideButtons)on(button,'click',()=>{RIDES[button.dataset.worldRide]();focus()});on(carTag,'click',()=>{if(nearCar)goDrive(nearCar.it);else goDrive(fromMe(garage[1])<fromMe(garage[0])?bike:car);focus()});
    for(const button of stage.querySelectorAll('[data-world-lift]')){const way=`pad${button.dataset.worldLift}`;on(button,'pointerdown',event=>{if(suspended())return;event.preventDefault();landing=false;capturePointer(button,event.pointerId);lift.add(way)});for(const type of ['pointerup','pointercancel','lostpointercapture'])on(button,type,event=>{lift.delete(way);releasePointer(event.pointerId)});on(button,'keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();landing=false;lift.add(way)}});for(const type of ['keyup','blur'])on(button,type,()=>lift.delete(way))}
    /** One frame of driving. The camera comes round behind the car unless the visitor has just looked elsewhere. */
    function driveOn(axes,dt,time){
      const throttle=leaving?0:axes.forward,steer=axes.side-axes.turn;driveStep(ride,{throttle,steer,hold:leaving||lift.has('up')},dt,[...world.city.traffic,...world.crowd,...left().map(carRect)]);
      if(ride.hit>1.5)sfx('thud',{pitch:ride.hit>6?.8:1.1});me.x=ride.x;me.z=ride.z;if(leaving&&Math.abs(ride.v)<.3&&!getOut()){leaving=false;return}
      if(time-lookedAt>1100){const behind=ride.heading-Math.PI/2;yaw=targetYaw=yaw+angleDelta(behind,yaw)*(1-Math.exp(-dt*(2.2+Math.abs(ride.v)*.12)));if(Math.abs(ride.v)>1)targetPitch+=(-.13-targetPitch)*(1-Math.exp(-dt*1.5))}
    }
    /** One frame in the air. */
    function flyOn(axes,dt){
      const rise=landing?-1:Number(lift.has('up')||lift.has('pad1'))-Number(lift.has('down')||lift.has('pad-1'));if(rise>0)landing=false;const height=body.y,down=flyStep(body,{forward:axes.forward,side:axes.side,lift:rise,fast:running},yaw,dt,sky);me.set(body.x,body.y,body.z);
      if(down){landing=false;const roof=body.y>1;goBy(roof?'roof':'walk');if(!roof)me.y=0;sfx('step');if(roof&&Math.hypot(me.x-PAD.x,me.z-PAD.z)<PAD.radius){sfx('chime',{pitch:1.2});player.hello()}}return dt?(body.y-height)/dt:0;
    }
    // Whatever is left standing where others drive goes back to its place once nobody is by it.
    function minTheCars(dt){
      for(const {it} of garage){const {home}=it.spec;if((player.way==='drive'&&it===ride)||Math.hypot(it.x-home.x,it.z-home.z)<3){it.empty=0;continue}const away=Math.hypot(it.x-me.x,it.z-me.z);it.empty=away>9||player.way!=='walk'?(it.empty||0)+dt:0;if(it.empty>14)Object.assign(it,newCar(null,it.spec),{empty:0})}
    }
    function hum(level){if(Math.abs(level-motor)<.02&&(level||!motor))return;motor=level;document.dispatchEvent(new CustomEvent('store-motor',{detail:{kind:player.way==='drive'&&ride===bike?'bike':player.way,level}}))}
    // What the visitor is looking at: something to use, or someone to wave at. Asked a few times a second.
    let aim=null,aimAt=0,aimKey='';
    function takeAim(time){
      if(!playing){if(aimKey){aimKey='';aim=null;delete reticle.dataset.on}return}
      if(time-aimAt<90)return;aimAt=time;const box=canvas.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2,target=targetAt(x,y),person=target?null:personAt(x,y);
      aim=target||person?{target,person}:null;const label=target?target.label||nearestStation?.label||'Open':person?talk.active?'':talk.of(person)?`Ask ${talk.of(person).advice.name}`:'Say hello':'';if(label===aimKey)return;aimKey=label;if(label){reticle.dataset.on='true';reticleLabel.textContent=label}else delete reticle.dataset.on;
    }
    if(new URLSearchParams(location.search).get('tour')==='1')setTimeout(startTour,600);
    talk=createTalk({stage,nav:stationNav,on,movers:world.movers,camera,me,auto,box,onRobot,labelTop,metre,sfx,focus,walkTo,player,
      free:()=>started&&player.way==='walk'&&!tour.active&&!suspended()&&!focusAnim,pointed:stopPlaying,leave(){explore();started=true},
      turnTo(look){facing=lookAngles(look).face;if(playing)return;if(reduced.matches){const face=lookAngles(look);yaw=targetYaw=face.yaw;pitch=targetPitch=face.pitch-.05}else Object.assign(auto,{path:[],look,done:null,tour:false});needsFrame=true}});
    // Escape ends a conversation before it does anything else.
    on(window,'keydown',event=>{if(event.key!=='Escape'||!talk.active||suspended())return;event.preventDefault();event.stopImmediatePropagation();talk.stop();focus()},true);
    // The welcome card asks for the tour before the first frame may have drawn; it starts once there is a picture.
    let tourQueued=false;
    on(document,'world-tour-start',()=>{if(stage.dataset.rendered==='true')startTour();else tourQueued=true});
    on(canvas,'focus',()=>keyboardReleased=false);on(canvas,'blur',clearInput);
    on(canvas,'pointerdown',event=>{if(suspended()||event.button!==0)return;focus();if(playing){useWhatIsAhead();return}input.down=true;input.id=event.pointerId;input.x=input.startX=event.clientX;input.y=input.startY=event.clientY;input.dragged=false;input.type=event.pointerType;canvas.style.cursor='grabbing';capturePointer(canvas,event.pointerId)});
    on(canvas,'pointermove',event=>{
      if(suspended())return;
      if(playing){const look=mouseLook(targetYaw,targetPitch,event.movementX,event.movementY);lookedAt=performance.now();yaw=targetYaw=look.yaw;pitch=targetPitch=chasing()?THREE.MathUtils.clamp(look.pitch,-1.15,.8):look.pitch;if(auto.path.length||auto.look)cancelAuto();needsFrame=true;return}
      if(!input.down){if(event.pointerType!=='touch')canvas.style.cursor=targetAt(event.clientX,event.clientY)||personAt(event.clientX,event.clientY)||(player.way==='walk'&&carUnder(event.clientX,event.clientY))?'pointer':'';return}
      if(input.id!==event.pointerId)return;
      const dx=event.clientX-input.x,dy=event.clientY-input.y;
      if(Math.hypot(event.clientX-input.startX,event.clientY-input.startY)>6)input.dragged=true;
      if(input.dragged){cancelAuto();explore();started=true;lookedAt=performance.now();const touch=input.type==='touch';yaw=targetYaw-=dx*(touch?.0062:.0034);pitch=targetPitch=THREE.MathUtils.clamp(targetPitch-dy*(touch?.004:.0026),chasing()?-1.15:LOOK_DOWN,.8)}
      input.x=event.clientX;input.y=event.clientY;
    });
    on(canvas,'pointerup',event=>{
      const click=!suspended()&&event.button===0&&input.down&&input.id===event.pointerId&&!input.dragged&&Math.hypot(event.clientX-input.startX,event.clientY-input.startY)<=6;
      input.down=false;input.id=null;releasePointer(event.pointerId);canvas.style.cursor='';
      if(click)openTargetAt(event.clientX,event.clientY);
    });on(canvas,'pointercancel',clearInput);
    on(canvas,'pointerleave',()=>{if(!input.down)canvas.style.cursor=''});
    on(canvas,'lostpointercapture',event=>{pointerCaptures.delete(event.pointerId);if(input.id===event.pointerId){input.down=false;input.id=null}});
    const readShift=event=>{running=event.shiftKey};on(document,'keydown',readShift);on(document,'keyup',readShift);on(window,'blur',()=>{running=false});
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
      const letter=event.key.length===1?event.key.toLowerCase():'';
      const way=player.way;
      if(event.code==='Space'){event.preventDefault();if(way==='walk'||way==='roof'){if(!event.repeat)goFly()}else{landing=false;lift.add('up')}focus();return}
      if(letter==='c'&&way==='fly'){event.preventDefault();landing=false;lift.add('down');return}
      if(letter==='h'&&way==='drive'&&!event.repeat){event.preventDefault();sfx('honk');return}
      if((event.key==='Enter'||letter==='e')&&way!=='walk'){if(event.repeat||way==='roof')return;event.preventDefault();RIDES[way==='drive'?'out':'land']();return}
      if(talk.active&&(event.key==='Enter'||letter==='e')){event.preventDefault();if(!event.repeat){if(letter==='e')talk.onward();else talk.contact()}return}
      if((event.key==='Enter'||letter==='e')&&asked&&!event.repeat){event.preventDefault();talk.start(asked);return}
      if((event.key==='Enter'||letter==='e')&&nearCar&&!event.repeat){event.preventDefault();goDrive(nearCar.it);return}
      if((event.key==='Enter'||letter==='e')&&nearestStation){event.preventDefault();openTarget(nearestStation);return}
      if(letter==='f'&&!event.repeat){event.preventDefault();sayHello();return}
      if(letter==='v'&&!event.repeat){event.preventDefault();toggleOutside();return}
      const intent=walkingIntentForKey(event.code)||walkingIntentForKey(event.key);
      if(!intent)return;
      event.preventDefault();cancelAuto();started=true;facing=null;heldCodes.set(event.code||event.key,intent);keys.add(intent);explore();focus();
    });
    on(document,'keyup',event=>{if(event.code==='Space')lift.delete('up');if(event.key.toLowerCase()==='c')lift.delete('down');const code=event.code||event.key,intent=heldCodes.get(code);heldCodes.delete(code);if(intent&&![...heldCodes.values()].includes(intent))keys.delete(intent)});
    on(window,'blur',clearInput);on(document,'visibilitychange',()=>{lastTime=0;if(document.hidden)clearInput()});
    for(const button of stage.querySelectorAll('[data-world-move]')){
      on(button,'pointerdown',event=>{if(suspended())return;event.preventDefault();cancelAuto();focus();capturePointer(button,event.pointerId);moves.add(button.dataset.worldMove);started=true;facing=null;explore()});
      for(const event of ['pointerup','pointercancel','lostpointercapture'])on(button,event,e=>{moves.delete(button.dataset.worldMove);releasePointer(e.pointerId)});
      on(button,'keydown',event=>{if(suspended())return;if(event.key===' '||event.key==='Enter'){event.preventDefault();moves.add(button.dataset.worldMove);started=true;facing=null;explore()}});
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
        const axes=joystickAxes(dx,dy,reach);stick.forward=axes.forward;stick.side=axes.side;
      };
      resetStick=()=>{stick.forward=stick.side=0;stick.id=null;joystick.dataset.active='false';knob.style.removeProperty('--x');knob.style.removeProperty('--y')};
      on(joystick,'pointerdown',event=>{if(suspended()||stick.id!==null)return;event.preventDefault();cancelAuto();focus();try{capturePointer(joystick,event.pointerId)}catch{}stick.id=event.pointerId;joystick.dataset.active='true';started=true;facing=null;aim(event);explore()});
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
      const moving=!paused&&Boolean(player.moving||playing||auto.path.length||auto.look||focusAnim||keys.size||moves.size||stick.id!==null||(input.down&&input.dragged));
      if(mobile.matches&&!needsFrame&&!moving&&time-lastDraw<32)return;
      adaptQuality(time,!paused&&lastTime>0&&(moving||!mobile.matches));
      const dt=paused?0:lastTime?Math.min((time-lastTime)/1000,.1):1/60;lastTime=paused?0:time;lastDraw=time;frameTime=dt;
      const axes=paused?{forward:0,turn:0,side:0}:readWalkAxes(keys,moves,stick),busy=Boolean(axes.forward||axes.turn||axes.side);
      const beforeX=me.x,beforeZ=me.z;let climbing=0;
      if(player.way==='drive'){if(!paused)driveOn(axes,dt,time)}
      else{
        const flying=player.way==='fly',onRoof=player.way==='roof',step=walkStep(axes,yaw,dt,running&&axes.forward>=0?RUN_SPEED:WALK_SPEED,playing?0:FOLLOW_SPEED);yaw=targetYaw=step.yaw;
        if(flying){if(!paused)climbing=flyOn(axes,dt)}
        else if(onRoof){if(step.dx||step.dz){Object.assign(body,{x:me.x,y:me.y,z:me.z});const off=roofStep(body,step.dx,step.dz,world.city.solids);me.set(body.x,body.y,body.z);if(off){Object.assign(body,{vx:step.dx/Math.max(dt,.001),vy:-1,vz:step.dz/Math.max(dt,.001),air:9});goBy('fly')}}} // over the edge, the pack catches it
        else if(step.dx||step.dz){const next=slideMove(me,step.dx,step.dz,inTheWay());me.x=next.x;me.z=next.z}
        if(!paused&&!busy&&(auto.path.length||auto.look))followAuto(dt);
      }
      if(!started&&time-measured>400){measured=time;({lowered,aside}=opening())}
      if(!paused)minTheCars(dt);const onBike=player.way==='drive'&&ride===bike;world.goCar.show(car,dt);world.goBike.show(bike,dt,groundAt(bike.x,bike.z),onBike);
      if(focusAnim){
        const t=Math.min(1,(performance.now()-focusAnim.start)/focusAnim.dur),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
        yaw=targetYaw=focusAnim.fromYaw+(focusAnim.toYaw-focusAnim.fromYaw)*e;
        targetPitch=focusAnim.fromPitch+(focusAnim.toPitch-focusAnim.fromPitch)*e;
        zoom=focusAnim.fromZoom+(focusAnim.toZoom-focusAnim.fromZoom)*e;needsFrame=true;
        if(t>=1){const done=focusAnim.resolve;focusAnim=null;done?.()}
      }
      pitch=targetPitch;
      const walked=Math.hypot(me.x-beforeX,me.z-beforeZ),onFeet=player.way==='walk'||player.way==='roof',hurried=dt>0&&walked/dt>3.6;if(started&&lowered)lowered=0;
      // The camera looks past the robot's shoulder at whatever it has stopped in front of, and at the mouse's mark.
      const looking=onFeet&&chasing()&&(auto.look||tour.active||playing||nearestStation&&!busy||talk.busy),shoulder=looking?(camera.aspect<.8?.7:.85)*(talk.busy?talk.side:1):started?0:aside;
      // A short phone screen has the joystick and buttons over its lower half: the robot walks a little higher up.
      const higher=started&&stage.clientWidth<650&&stage.clientHeight<760?.42:stage.clientHeight<480?.2:0;
      player.update(dt,{yaw,pitch,running:hurried,paused,face:facing,shoulder,lowered:lowered||higher+talk.lift,seat:onBike?world.goBike.seat:world.goCar.seat,steer:ride.steer/ride.spec.lock,lift:climbing/6});
      if(started&&wide!==1)wide=Math.abs(wide-1)<.002?1:1+(wide-1)*Math.exp(-dt*2.2);const lens=baseFov*zoom*player.lens*wide;if(Math.abs(camera.fov-lens)>.001){camera.fov=lens;camera.updateProjectionMatrix()}
      if(marker.visible)marker.scale.setScalar(1+Math.sin(time*.006)*.08);
      if(onFeet)stride+=walked;hum(paused?0:player.way==='drive'?.25+Math.abs(ride.v)/ride.spec.top*.75:player.way==='fly'?.55+Math.max(0,climbing)*.07:0);if(stride>(hurried?.95:.64)){stride=0;sfx('step')}
      const area=placeOf(),nowInside=area!=='sidewalk';if(nowInside!==wasInside){if(nowInside)sfx('chime');wasInside=nowInside}
      updateStationLinks();takeAim(time);
      if(!paused&&!reduced.matches)worldTime+=dt;const aloft=me.y>3;world.update(worldTime,paused||reduced.matches,aloft?null:me,camera,[...(aloft?[]:[player.way==='drive'?{x:ride.x,z:ride.z,long:1.7,wide:.2}:{x:me.x,z:me.z}]),...left().map(it=>({x:it.x,z:it.z,long:1.7,wide:.2}))]);
      for(const person of [...world.people,world.greeter])if(person===world.greeter)person.group.visible=!inTheShot(person.group.position);else if(person.bones){const shown=!inTheShot(person.group.position);if(!shown){person.group.visible=false;person.cut=true}else if(person.cut){person.group.visible=true;person.cut=false}} // nobody stands between the camera and the robot
      if(mobile.matches){const beside=nextDoorAt(me.x);if(beside!==lampNextDoor)lampFor(beside)}
      world.city.hide.look(camera.position);picture.adapt=area==='store'||area==='studio'?1.26:1;needsFrame=picture.render(dt,moving);
      if(stage.dataset.rendered!=='true'&&picture.presentable){stage.dataset.rendered='true';if(tourQueued){tourQueued=false;setTimeout(startTour,400)}}
      if(stage.dataset.area!==area){stage.dataset.area=area;document.dispatchEvent(new CustomEvent('store-area',{detail:{area}}))}
    }
    // Development only (Vite drops it from the build): photograph a pose, read the cost of a frame.
    if(import.meta.env.DEV)window.__studio={THREE,scene,camera,renderer,world,picture,
      player,car,bike,body,talk,goBy,goDrive,goFly,getIn,getOut,auto,meet(){onFoot();toEntrance();needsFrame=true},play:setPlaying,look(nextYaw,nextPitch=pitch){yaw=targetYaw=nextYaw;pitch=targetPitch=nextPitch;lookedAt=performance.now();needsFrame=true},go(x,z,nextYaw,nextPitch=-.08){onFoot();explore();started=true;facing=nextYaw;me.set(x,0,z);yaw=targetYaw=nextYaw;pitch=targetPitch=nextPitch;player.snap(yaw,pitch);needsFrame=true},
      pose(x,z,nextYaw,nextPitch=0,y=EYES,bare=false){me.set(x,0,z);player.settle(y,bare); /* bare: an empty street, for photographs */ yaw=targetYaw=nextYaw;pitch=targetPitch=nextPitch;started=true;player.update(0,{yaw,pitch});player.update(.5,{yaw,pitch});needsFrame=true},
      stats(){const auto=renderer.info.autoReset;renderer.info.autoReset=false;renderer.info.reset();const start=performance.now();for(let i=0;i<10;i++)picture.render(.016,false);const pixel=new Uint8Array(4),gl=renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);const ms=(performance.now()-start)/10;const {calls,triangles}=renderer.info.render;renderer.info.autoReset=auto;return {ms:+ms.toFixed(2),calls:Math.round(calls/10),triangles:Math.round(triangles/10),textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}}};
    world.goCar.show(car);world.goBike.show(bike,0,0);stage.dataset.way='walk';if(found)for(const button of rideButtons)if(button.dataset.worldRide==='bike')button.hidden=false;let stride=0,wasInside=zoneAt(me.x,me.z)!=='sidewalk';
    picture.admit();
    frame=requestAnimationFrame(render);
    const dispose=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);clearInput();cleanup.forEach(fn=>fn());scene.traverse(object=>{object.geometry?.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];for(const material of materials){if(!material)continue;for(const value of Object.values(material))if(value?.isTexture)value.dispose();material.dispose()}});picture?.dispose();renderer.dispose()};
    on(window,'pagehide',event=>{clearInput();if(!event.persisted)dispose()});
    return dispose;
  }catch(error){disposed=true;renderer?.dispose();fail(error)}
}
