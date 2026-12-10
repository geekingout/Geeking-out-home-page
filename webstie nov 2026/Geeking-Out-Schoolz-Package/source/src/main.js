import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './fonts.css';
import './style.css';
import { createWorld } from './world.js';
import { canStand, slideMove, findPath, destinations } from './navigation.js';

const $ = id => document.getElementById(id);
const panels=['greeter-panel','station-panel','counter-panel','studio-panel','controls-panel'];
let activePanel=null,previousFocus=null,world,renderer,camera,scene,initialized=false;
let reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused=reducedMotion,arriving=true,greeted=false,yaw=.2,pitch=.03,targetYaw=yaw,targetPitch=pitch;
let walkingPath=[],onArrive=null,pathLook=null,nearest=null,lastTime=0,worldTime=0,lastHotspotTime=0;
let demoPhase=-1,demoRunning=false,demoElapsed=0,toastTimer;
const keys=new Set(),touchMoves=new Set();
const pointer={down:false,moved:false,x:0,y:0,originX:0,originY:0,id:null};
const raycaster=new THREE.Raycaster(),pointerNdc=new THREE.Vector2();
const up=new THREE.Vector3(0,1,0);
const reducedMedia=window.matchMedia('(prefers-reduced-motion: reduce)');
document.body.classList.add('arriving');

function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function finishArrival(){if(!arriving)return;arriving=false;document.body.classList.remove('arriving');$('arrival').classList.add('dismissed');setTimeout(()=>$('arrival').hidden=true,600)}
function stopWalking(){walkingPath=[];onArrive=null;pathLook=null;}

function closePanel(restoreFocus=true){
  panels.forEach(id=>$(id).hidden=true);activePanel=null;document.body.classList.remove('modal-open');keys.clear();touchMoves.clear();
  if(restoreFocus&&previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
}
function openPanel(id){
  finishArrival();stopWalking();$('directory').hidden=true;closePanel(false);previousFocus=document.activeElement;activePanel=id;$(id).hidden=false;document.body.classList.add('modal-open');
  $('interact-button').hidden=true;
  requestAnimationFrame(()=>$(id).querySelector('button,a,input')?.focus({preventScroll:true}));
  if(id==='greeter-panel')greeted=true;
}
function setMotion(value){
  paused=value;reducedMotion=value;$('motion-button').setAttribute('aria-pressed',String(paused));$('motion-button').setAttribute('aria-label',paused?'Resume ambient animations':'Pause ambient animations');
  $('motion-icon').textContent=paused?'▷':'Ⅱ';$('motion-label').textContent=paused?'Resume the world':'Pause the world';$('reduce-motion').checked=paused;
  try{localStorage.setItem('geeking-out-reduced-motion',String(paused))}catch{}
}
try{if(localStorage.getItem('geeking-out-reduced-motion')==='true')paused=reducedMotion=true}catch{}
setMotion(paused);
reducedMedia.addEventListener('change',event=>setMotion(event.matches));

function aimAt(x,z,y=1.65,immediate=false){
  targetYaw=Math.atan2(camera.position.x-x,camera.position.z-z);
  targetPitch=Math.atan2(y-camera.position.y,Math.hypot(x-camera.position.x,z-camera.position.z));
  if(immediate){yaw=targetYaw;pitch=targetPitch;camera.rotation.set(pitch,yaw,0,'YXZ')}
}
function navigate(name,callback=null){
  if(!initialized)return;
  const d=destinations[name];if(!d)return;
  closePanel(false);$('directory').hidden=true;if(name!=='outside')finishArrival();
  if(name==='counter')greeted=true;
  const path=findPath(camera.position,d);
  if(!path.length){toast('That route is blocked. Try moving into the aisle first.');return}
  walkingPath=path;onArrive=callback;pathLook={x:d.lookX,z:d.lookZ};
  if(reducedMotion){camera.position.set(d.x,1.68,d.z);walkingPath=[];aimAt(d.lookX,d.lookZ,1.65,true);const fn=onArrive;onArrive=null;pathLook=null;fn?.();}
  else toast(name==='outside'?'Heading back to the sidewalk.':name==='automation'?'Let’s see what an agent can take off your plate.':name==='entrance'?'Come on in. Olivia, our AI guide, is just inside.':name==='studio'?'A little peek behind the scenes.':'Let’s head to the front counter.');
}

$('enter-button').addEventListener('click',()=>navigate('entrance',()=>openPanel('greeter-panel')));
$('skip-button').addEventListener('click',()=>navigate('counter',()=>openPanel('counter-panel')));
$('brand-home').addEventListener('click',e=>{e.preventDefault();window.location.assign('/')});
$('help-button').addEventListener('click',()=>navigate('counter',()=>openPanel('counter-panel')));
$('directory-button').addEventListener('click',()=>{const wasHidden=$('directory').hidden;closePanel(false);$('directory').hidden=!wasHidden;if(wasHidden){stopWalking();$('directory').querySelector('button')?.focus()}});
document.querySelector('.close-directory').addEventListener('click',()=>{$('directory').hidden=true;$('directory-button').focus()});
document.querySelectorAll('[data-destination]').forEach(button=>button.addEventListener('click',()=>{const name=button.dataset.destination;const panel={entrance:'greeter-panel',counter:'counter-panel',automation:'station-panel',studio:'studio-panel'}[name];navigate(name,panel?()=>openPanel(panel):null)}));
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>closePanel()));
$('greeter-help').addEventListener('click',()=>navigate('counter',()=>openPanel('counter-panel')));
$('greeter-tour').addEventListener('click',()=>navigate('automation',()=>openPanel('station-panel')));
$('greeter-browse').addEventListener('click',()=>{closePanel();aimAt(0,-12,1.75);toast('Make yourself at home. Look for the orange station markers, or use Explore.')});
$('controls-button').addEventListener('click',()=>{if(activePanel==='controls-panel')closePanel();else openPanel('controls-panel')});
$('motion-button').addEventListener('click',()=>setMotion(!paused));
$('reduce-motion').addEventListener('change',e=>setMotion(e.target.checked));
$('discuss-button').addEventListener('click',()=>navigate('counter',()=>openPanel('counter-panel')));
$('interact-button').addEventListener('click',()=>nearest&&openPanel(nearest.panel));

function renderDemo(){
  document.querySelectorAll('#pipeline li').forEach((li,index)=>{
    const complete=demoPhase>index||(!demoRunning&&demoPhase===3);
    li.classList.toggle('active',demoRunning&&demoPhase===index);li.classList.toggle('complete',complete);
    li.querySelector('.step-state').textContent=complete?'Done':demoPhase===index?'Working…':'Waiting';
    li.querySelector('.step-icon').textContent=complete?'✓':String(index+1).padStart(2,'0');
  });
  $('run-demo').disabled=demoRunning;$('run-demo').innerHTML=demoRunning?'Working through the order <span>…</span>':demoPhase===3?'Run it again <span>↻</span>':'Run the sample order <span>→</span>';
  $('demo-result').hidden=demoRunning||demoPhase!==3;world?.setDemoPhase(demoPhase);
}
$('run-demo').addEventListener('click',()=>{demoRunning=true;demoPhase=0;demoElapsed=0;renderDemo()});

const spots=[
  {id:'greeter',label:'Meet your greeter',panel:'greeter-panel',position:new THREE.Vector3(-2.1,2.18,-1.5),range:4.1,visibleRange:18},
  {id:'automation',label:'Try an automation',panel:'station-panel',position:new THREE.Vector3(-4.0,2.0,-6.05),range:3.1,visibleRange:12},
  {id:'counter',label:'Start a conversation',panel:'counter-panel',position:new THREE.Vector3(0,2.0,-12.55),range:4.2,visibleRange:17},
  {id:'studio',label:'Inside the workshop',panel:'studio-panel',position:new THREE.Vector3(-1.85,2.5,-15.9),range:3.4,visibleRange:9},
];
for(const spot of spots){const button=document.createElement('button');button.className='hotspot';button.setAttribute('aria-label',spot.label);button.innerHTML=`<span aria-hidden="true">+</span>${spot.label}`;button.hidden=true;button.addEventListener('click',()=>{const d=Math.hypot(camera.position.x-spot.position.x,camera.position.z-spot.position.z);if(d<spot.range)openPanel(spot.panel);else navigate(spot.id==='greeter'?'entrance':spot.id,()=>openPanel(spot.panel))});$('hotspots').append(button);spot.button=button;}

function updateHotspots(){
  nearest=null;let nearestDistance=Infinity;
  for(const spot of spots){
    const distance=Math.hypot(camera.position.x-spot.position.x,camera.position.z-spot.position.z);
    const point=spot.position.clone().project(camera);
    // Keep markers from revealing rear rooms through walls or cluttering arrival.
    const interiorVisible=camera.position.z<1||spot.id==='greeter';
    const withinFrame=point.z<1&&point.z>-1&&Math.abs(point.x)<.86&&Math.abs(point.y)<.83;
    const visible=!activePanel&&$('directory').hidden&&interiorVisible&&withinFrame&&distance<spot.visibleRange;
    spot.button.hidden=!visible;
    if(visible){spot.button.style.left=`${(point.x*.5+.5)*innerWidth}px`;spot.button.style.top=`${(-point.y*.5+.5)*$('scene').clientHeight}px`}
    if(interiorVisible&&distance<spot.range&&distance<nearestDistance){nearest=spot;nearestDistance=distance}
  }
  $('interact-button').hidden=!nearest||!!activePanel||arriving||!$('directory').hidden;
  if(nearest)$('interact-label').textContent=nearest.label;
  const z=camera.position.z;
  $('location-name').textContent=z>1?'Outside the shop':z>-3?'The welcome area':z<-15.5?'The working studio':camera.position.x<-2&&z>-9?'Automation & agents':z<-10?'The front counter':'The showroom';
}

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){stopWalking();closePanel();$('directory').hidden=true;return}
  if(activePanel){
    if(event.key==='Tab'){
      const focusables=[...$(activePanel).querySelectorAll('button:not(:disabled),a[href],input')].filter(el=>!el.hidden);
      const first=focusables[0],last=focusables.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }return;
  }
  if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)||event.ctrlKey||event.metaKey||event.altKey)return;
  const k=event.key.toLowerCase();
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','r'].includes(k)){
    event.preventDefault();keys.add(k);stopWalking();finishArrival();
  }
  if(k==='e'&&nearest){event.preventDefault();openPanel(nearest.panel)}
});
document.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();touchMoves.clear();pointer.down=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();touchMoves.clear();pointer.down=false;lastTime=0}});
document.querySelectorAll('[data-move]').forEach(button=>{
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);touchMoves.add(button.dataset.move);stopWalking();finishArrival()});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>touchMoves.delete(button.dataset.move));
});

function handlePointer(){
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{
    if(activePanel){closePanel(false);return}
    $('directory').hidden=true;
    pointer.down=true;pointer.moved=false;pointer.id=e.pointerId;pointer.x=pointer.originX=e.clientX;pointer.y=pointer.originY=e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointer.down||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(Math.hypot(e.clientX-pointer.originX,e.clientY-pointer.originY)>5)pointer.moved=true;
    if(pointer.moved){targetYaw-=dx*.003;targetPitch=THREE.MathUtils.clamp(targetPitch-dy*.0025,-.85,.7);stopWalking()}
    pointer.x=e.clientX;pointer.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointer.down)return;pointer.down=false;
    if(pointer.moved||activePanel)return;
    const rect=canvas.getBoundingClientRect();pointerNdc.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointerNdc,camera);
    const floorPoint=new THREE.Vector3();
    if(raycaster.ray.intersectPlane(new THREE.Plane(up,0),floorPoint)&&floorPoint.distanceTo(camera.position)<35){
      if(!canStand(floorPoint.x,floorPoint.z,.34)){toast('Try a clear spot on the floor, or choose a destination in Explore.');return}
      const path=findPath(camera.position,floorPoint);if(path.length){finishArrival();walkingPath=path;pathLook=null;onArrive=null;if(reducedMotion){camera.position.set(floorPoint.x,1.68,floorPoint.z);stopWalking()}}
    }
  });
  canvas.addEventListener('pointercancel',()=>pointer.down=false);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
}

function updateMovement(dt){
  if(activePanel||!$('directory').hidden)return;
  let forward=0,strafe=0;
  if(keys.has('w')||keys.has('arrowup')||touchMoves.has('forward'))forward++;
  if(keys.has('s')||keys.has('arrowdown')||touchMoves.has('backward'))forward--;
  if(keys.has('a')||keys.has('arrowleft')||touchMoves.has('left'))strafe--;
  if(keys.has('d')||keys.has('arrowright')||touchMoves.has('right'))strafe++;
  if(keys.has('q'))targetYaw+=dt*1.6;if(keys.has('r'))targetYaw-=dt*1.6;
  let dx=0,dz=0;
  if(forward||strafe){const norm=Math.hypot(forward,strafe);dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*strafe)/norm*2.7*dt;dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe)/norm*2.7*dt;}
  else if(walkingPath.length){
    const next=walkingPath[0],vx=next.x-camera.position.x,vz=next.z-camera.position.z,distance=Math.hypot(vx,vz);
    if(distance<.07){walkingPath.shift();if(!walkingPath.length){if(pathLook)aimAt(pathLook.x,pathLook.z);const callback=onArrive;onArrive=null;pathLook=null;callback?.();}}
    else{const step=Math.min(distance,3.2*dt);dx=vx/distance*step;dz=vz/distance*step;targetYaw=Math.atan2(-vx,-vz);targetPitch=THREE.MathUtils.lerp(targetPitch,0,Math.min(1,dt*2))}
  }
  if(dx||dz){const next=slideMove(camera.position,dx,dz);camera.position.x=next.x;camera.position.z=next.z;}
  if(!greeted&&!arriving&&!walkingPath.length&&camera.position.z<-.65&&camera.position.z>-3.2&&Math.abs(camera.position.x)<2.7){greeted=true;openPanel('greeter-panel')}
}

function render(time){
  if(!initialized)return;
  requestAnimationFrame(render);if(document.hidden){lastTime=0;return}
  const dt=lastTime?Math.min((time-lastTime)/1000,.045):1/60;lastTime=time;
  if(!paused)worldTime+=dt;
  updateMovement(dt);
  const yawDelta=THREE.MathUtils.euclideanModulo(targetYaw-yaw+Math.PI,Math.PI*2)-Math.PI;
  yaw+=yawDelta*(reducedMotion?1:1-Math.exp(-dt*8));pitch=THREE.MathUtils.lerp(pitch,targetPitch,reducedMotion?1:1-Math.exp(-dt*9));
  camera.rotation.set(pitch,yaw,0,'YXZ');
  world.update(worldTime,paused,camera.position);
  if(demoRunning){demoElapsed+=dt;const next=Math.min(3,Math.floor(demoElapsed/1.25));if(next!==demoPhase){demoPhase=next;renderDemo()}if(demoElapsed>=5.3){demoRunning=false;renderDemo()}}
  if(time-lastHotspotTime>90){camera.updateMatrixWorld();updateHotspots();lastHotspotTime=time}
  renderer.render(scene,camera);
}

async function init(){
  try{
    await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1400))]);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:1.75));renderer.setSize($('scene').clientWidth,$('scene').clientHeight);
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    $('scene').append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive 3D store. Drag to look, click the floor to walk, or use the Explore menu.');
    scene=new THREE.Scene();scene.background=new THREE.Color('#d6dfdb');scene.fog=new THREE.Fog('#d6dfdb',32,90);
    const environment=new THREE.PMREMGenerator(renderer);const environmentRoom=new RoomEnvironment();scene.environment=environment.fromScene(environmentRoom,.04).texture;scene.environmentIntensity=.3;environmentRoom.dispose();environment.dispose();
    camera=new THREE.PerspectiveCamera(innerWidth<700?68:59,$('scene').clientWidth/$('scene').clientHeight,.06,120);
    camera.position.set(destinations.outside.x,1.68,destinations.outside.z);aimAt(-.8,-2,2.5,true);
    scene.add(new THREE.HemisphereLight('#fff1d7','#a2a694',2.1));
    const sun=new THREE.DirectionalLight('#ffdda3',3.0);sun.position.set(-12,19,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-24;sun.shadow.camera.right=24;sun.shadow.camera.top=24;sun.shadow.camera.bottom=-24;sun.shadow.camera.near=1;sun.shadow.camera.far=65;sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun);sun.target.position.set(0,0,-4);scene.add(sun.target);
    const interior=new THREE.PointLight('#ffd79c',65,28,2);interior.position.set(0,3.3,-8);scene.add(interior);
    const studioLight=new THREE.PointLight('#fff0c6',35,15,2);studioLight.position.set(0,3.4,-18);scene.add(studioLight);
    const windowLight=new THREE.DirectionalLight('#edf5e7',1);windowLight.position.set(3,6,8);scene.add(windowLight);
    world=createWorld(scene);handlePointer();initialized=true;
    window.addEventListener('resize',()=>{renderer.setSize($('scene').clientWidth,$('scene').clientHeight);camera.aspect=$('scene').clientWidth/$('scene').clientHeight;camera.fov=innerWidth<700?68:59;camera.updateProjectionMatrix()});
    renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();initialized=false;$('fallback').hidden=false;closePanel(false)});
    requestAnimationFrame(render);$('loading').classList.add('ready');setTimeout(()=>$('loading').hidden=true,600);
  }catch(error){console.error('Unable to open the 3D shop:',error);$('loading').hidden=true;$('fallback').hidden=false;}
}
init();
