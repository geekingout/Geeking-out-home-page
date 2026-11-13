import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// A small, clearly nonhuman companion for the front counter, facing +Z.
// The desk companion is all brand orange (Victor, 2026-11-12): orange shell,
// a lighter orange face so the dark expression still reads, deeper orange
// details, and a cream name badge in place of the old brand tile.
export function createCounterBot({ name = '' } = {}) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.name = 'GeekingOut_CounterCompanion';
  body.name = 'CounterBot_FloatingAssembly';
  body.position.y = 1.50;
  group.add(body);
  group.userData.assetReady = true;
  group.userData.assetKey = 'geekingout-counter-bot';
  const peach = new THREE.MeshStandardMaterial({name:'CounterBot_OrangeHousing',color:'#ff5a1f',roughness:.5,metalness:0});
  const faceMaterial = new THREE.MeshStandardMaterial({name:'CounterBot_OpenFace',color:'#ffa877',roughness:.7,metalness:0});
  const orange = new THREE.MeshStandardMaterial({name:'CounterBot_DeepOrange',color:'#c9441a',roughness:.55,metalness:0});
  const ink = new THREE.MeshStandardMaterial({name:'CounterBot_Expression',color:'#30343d',roughness:.8,metalness:0});
  const glow = new THREE.MeshStandardMaterial({name:'CounterBot_HoverAccent',color:'#ff5a1f',emissive:'#ff5a1f',emissiveIntensity:.12,roughness:.7,metalness:0});

  const add = (name, geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.position.set(x,y,z);
    mesh.castShadow = mesh.receiveShadow = true;
    body.add(mesh); return mesh;
  };
  add('CounterBot_RoundedPeachShell',new RoundedBoxGeometry(.60,.35,.25,4,.085),peach,0,0,0);
  for (const x of [-.292,.292]) {
    const accent = add('CounterBot_OrangeSideAccent',new THREE.SphereGeometry(1,20,12),orange,x,-.025,-.015);
    accent.scale.set(.018,.075,.085);
  }
  const base = add('CounterBot_SoftOrangeBase',new THREE.SphereGeometry(1,28,16),orange,0,-.178,0);
  base.scale.set(.205,.038,.105);
  const hover = add('CounterBot_HoverRing',new THREE.TorusGeometry(.12,.007,8,40),glow,0,-.227,0);
  hover.rotation.x = Math.PI/2;

  // A peach face with two open oval icons and a simple curved smile.
  const width=.50,height=.255,radius=.072,x=-width/2,y=-height/2;
  const panel=new THREE.Shape();
  panel.moveTo(x+radius,y);panel.lineTo(x+width-radius,y);
  panel.quadraticCurveTo(x+width,y,x+width,y+radius);panel.lineTo(x+width,y+height-radius);
  panel.quadraticCurveTo(x+width,y+height,x+width-radius,y+height);panel.lineTo(x+radius,y+height);
  panel.quadraticCurveTo(x,y+height,x,y+height-radius);panel.lineTo(x,y+radius);
  panel.quadraticCurveTo(x,y,x+radius,y);
  add('CounterBot_PeachFace',new THREE.ExtrudeGeometry(panel,{depth:.012,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:3,curveSegments:16}),faceMaterial,0,.018,.126);
  const eyeGeometry=new THREE.TorusGeometry(.022,.0055,10,36);
  for (const [side,eyeX] of [['Left',-.105],['Right',.105]]) {
    const eye=add(`CounterBot_${side}OpenOval`,eyeGeometry,ink,eyeX,.050,.150);
    eye.scale.set(1,1.35,.7);
  }
  const smileCurve=new THREE.CubicBezierCurve3(
    new THREE.Vector3(-.068,-.028,.151),new THREE.Vector3(-.040,-.077,.151),
    new THREE.Vector3(.040,-.077,.151),new THREE.Vector3(.068,-.028,.151),
  );
  add('CounterBot_SoftSmile',new THREE.TubeGeometry(smileCurve,24,.006,8,false),ink,0,0,0);
  for (const smileX of [-.068,.068]) add('CounterBot_SmileRoundEnd',new THREE.SphereGeometry(.006,12,8),ink,smileX,-.028,.151);

  if (name) {
    // Name badge: cream tag, dark lettering, the g/ mark in brand orange.
    const badge = new THREE.MeshStandardMaterial({name:'CounterBot_NameBadge',color:'#f7f0dd',roughness:.6,metalness:0});
    add('CounterBot_NameBadge',new RoundedBoxGeometry(.235,.056,.012,3,.012),badge,0,-.147,.123);
    if (typeof document !== 'undefined') {
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=122;
      const context=canvas.getContext('2d');
      if (context) {
        context.textBaseline='middle';context.font='700 70px monospace';context.fillStyle='#e84d17';context.fillText('g/',26,64);
        context.font='700 74px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';context.fillStyle='#131714';context.textAlign='center';
        context.fillText(name.toUpperCase(),300,66,370);
        const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
        add('CounterBot_NameText',new THREE.PlaneGeometry(.222,.053),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),0,-.147,.1305);
      }
    }
  } else {
    add('CounterBot_OrangeBrandTile',new RoundedBoxGeometry(.070,.050,.012,3,.010),orange,0,-.145,.123);
  }

  const ready=Promise.resolve(body);
  group.userData.ready=ready;
  const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  let elapsed=0,previousTime=null,wasPaused=false;
  return {
    group,body,role:'desk-guide',ready,
    update(time,paused=false) {
      const dt=previousTime===null||!Number.isFinite(time)?0:Math.max(0,Math.min(.1,time-previousTime));
      previousTime=time;
      const still=paused||Boolean(reduced?.matches);
      if (!still&&!wasPaused) elapsed+=dt;
      body.position.y=1.50+Math.sin(elapsed*.72)*.006;
      body.rotation.z=Math.sin(elapsed*.43)*.003;
      wasPaused=still;
    },
  };
}
