import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createLiveScreens } from './live-screens.js';
import { brickTexture, woodTexture, plasterTexture, leafTexture, pavementTexture, surfaceMaps, canvasTexture, labelTexture, screenTexture, shadowTexture, random } from './textures.js';
import { character } from './characters.js';
import { createCounterBot } from './counter-bot.js';
import { SERVICES, PRODUCTS, TEAM, QUOTES } from './content.ts';
import { ARCADE_NOOK } from './navigation.js';

export function createWorld(scene) {
  const characters=[],windCanopies=[],vehicles=[],pedestrians=[],arcadeTargets=[];
  const live=createLiveScreens({mobile:matchMedia("(pointer:coarse)").matches});
  const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...extra});
  const brick=brickTexture(),wood=woodTexture(),floorWood=woodTexture({floor:true});
  function brickMaps(width,height){return Object.fromEntries(Object.entries(surfaceMaps(brick)).map(([key,map])=>{const texture=map.clone();texture.repeat.set(width/1.024,height/1.024);return [key,texture]}))}
  const M={
    cream:material('#ffffff',{...surfaceMaps(plasterTexture()),bumpScale:.003,roughness:.95}),
    ceiling:material('#ffffff',{...surfaceMaps(plasterTexture({ceiling:true})),bumpScale:.003,roughness:.96}),
    wood:material('#ffffff',{...surfaceMaps(wood),bumpScale:.005,roughness:.66}),
    floor:new THREE.MeshPhysicalMaterial({color:'#ffffff',...surfaceMaps(floorWood),bumpScale:.006,roughness:.72,clearcoat:.10,clearcoatRoughness:.6}),
    oak:material('#e0c29a',{...surfaceMaps(wood),bumpScale:.003,roughness:.59}),
    brick:material('#ffffff',{...brickMaps(14.5,10),bumpScale:.025,roughness:.98}),
    interiorBrick:material('#ffffff',{...brickMaps(20.4,4.6),bumpScale:.025,roughness:.98}),
    metal:material('#303034',{roughness:.34,metalness:.78}),brass:material('#ba9b66',{roughness:.29,metalness:.8}),
    black:material('#242427',{roughness:.45,metalness:.3}),orange:material('#ed713a',{roughness:.46}),paper:material('#ede5cf'),
    leaf:material('#ffffff',{map:leafTexture(),roughness:.57,side:THREE.DoubleSide}),
    leafLight:material('#7b8754',{roughness:.7}),leafDark:material('#405b3f',{roughness:.74}),bark:material('#66523b'),
    pot:material('#bca786',{roughness:.79}),soil:material('#3b3327',{roughness:1}),
    glass:new THREE.MeshPhysicalMaterial({color:'#e4e4e3',transparent:true,opacity:.055,roughness:.065,metalness:.015,clearcoat:.22,clearcoatRoughness:.07,ior:1.5,envMapIntensity:.3,depthWrite:false,side:THREE.DoubleSide}),
    pavement:material('#ffffff',{...surfaceMaps(pavementTexture()),bumpScale:.012,roughness:.96}),asphalt:material('#696868'),light:new THREE.MeshBasicMaterial({color:'#fff1cf'}),
  };
  for(const [key,mat] of Object.entries(M))mat.name=`Store_${key}`;
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const roundedGeometries=new Map();
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false,opacity:.72,toneMapped:false});
  function box(w,h,d,x,y,z,mat=M.metal,parent=scene,cast=true){const m=new THREE.Mesh(boxGeo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
  function roundedBox(w,h,d,x,y,z,mat=M.oak,parent=scene,radius=.025){
    const r=Math.min(radius,w*.18,h*.18,d*.18),key=`${w}/${h}/${d}/${r}`;
    if(!roundedGeometries.has(key))roundedGeometries.set(key,new RoundedBoxGeometry(w,h,d,2,r));
    const mesh=new THREE.Mesh(roundedGeometries.get(key),mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function cyl(rt,rb,h,x,y,z,mat=M.metal,parent=scene,segments=12){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
  function rod(from,to,radius=.025,mat=M.metal,parent=scene){const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),direction=b.clone().sub(a);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,direction.length(),8),mat);mesh.position.copy(a.add(b).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());mesh.castShadow=true;parent.add(mesh);return mesh}
  function sphere(r,x,y,z,mat=M.leafLight,parent=scene){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,2),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
  function label(text,w,h,x,y,z,options={},rotation=0,parent=scene){const height=Math.max(48,Math.round(1024*h/w));const textOptions={...options,width:1024,height,size:Math.round(height*.73)};const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:labelTexture(text,textOptions),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;parent.add(m);return m}
  function shadow(x,z,w=1,d=1,y=.034){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadowMat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=1;scene.add(m)}
  // A curved leaf with a raised midrib reads as foliage at walking distance.
  const leafGeometry=new THREE.BufferGeometry(),leafPositions=[],leafUVs=[],leafIndices=[];
  for(let i=0;i<=8;i++){const t=i/8,width=Math.sin(Math.PI*t)*.16,z=(t-.5)*.63,bend=Math.sin(t*Math.PI)*.065;leafPositions.push(-width,bend,z,0,bend+.018*Math.sin(t*Math.PI),z,width,bend,z);leafUVs.push(0,t,.5,t,1,t);if(i<8){const a=i*3;leafIndices.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5)}}
  leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute(leafPositions,3));leafGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(leafUVs,2));leafGeometry.setIndex(leafIndices);leafGeometry.computeVertexNormals();
  function plant(x,z,size=1,y=0,parent=scene){
    const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(size);parent.add(g);
    cyl(.24,.18,.43,0,.215,0,M.pot,g,24);cyl(.242,.242,.027,0,.423,0,M.pot,g,24);cyl(.224,.224,.025,0,.435,0,M.soil,g,24);
    const leaves=new THREE.InstancedMesh(leafGeometry,M.leaf,21),leafTransform=new THREE.Object3D();leaves.castShadow=true;leaves.receiveShadow=true;g.add(leaves);let leafIndex=0;
    for(let i=0;i<7;i++){
      const angle=i*2.4,dx=Math.sin(angle)*(.12+random()*.18),dz=Math.cos(angle)*(.12+random()*.18),height=.62+random()*.6;
      const stem=cyl(.012,.018,height,dx*.45,.44+height*.48,dz*.45,M.leafDark,g,5);stem.rotation.z=-dx*.5;
      for(let j=0;j<3;j++){
        leafTransform.position.set(dx+(j-1)*.12,.55+height*.55+j*.1,dz+(j%2)*.16);leafTransform.rotation.set(.15+random()*.65,angle+j,random()*.45);leafTransform.scale.setScalar(.8+random()*.35);leafTransform.updateMatrix();leaves.setMatrixAt(leafIndex,leafTransform.matrix);leaves.setColorAt(leafIndex,new THREE.Color(['#b8c79d','#c4cfad','#99ac81'][(i+j)%3]));leafIndex++;
      }
    }leaves.instanceMatrix.needsUpdate=true;
    if(y===0&&parent===scene)shadow(x,z,size*.9,size*.9);return g;
  }
  function table(x,z,w=2.1,d=1.15,h=.93){
    roundedBox(w,.13,d,x,h,z,M.wood);for(const dx of [-w/2+.12,w/2-.12])for(const dz of [-d/2+.12,d/2-.12])box(.08,h,.08,x+dx,h/2,z+dz,M.metal);
    box(w-.15,.07,d-.15,x,.25,z,M.oak);shadow(x,z,w*1.2,d*1.5);
  }
  function monitor(x,y,z,kind='code',rotation=0,w=1.15,h=.7){
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;scene.add(g);
    roundedBox(w+.055,h+.055,.065,0,h*.54,0,M.black,g,.018);
    const tex=screenTexture(kind);const screen=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));screen.position.set(0,h*.54,.036);g.add(screen);
    cyl(.035,.035,.20,0,-.055,0,M.metal,g,10);box(.37,.025,.23,0,-.16,.04,M.metal,g);
    return {group:g,screen};
  }
  function laptop(x,y,z,kind='schoolz',rotation=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;scene.add(g);box(.62,.025,.43,0,0,0,M.metal,g);const lid=box(.62,.38,.022,0,.19,-.18,M.black,g);lid.rotation.x=-.17;const screen=new THREE.Mesh(new THREE.PlaneGeometry(.57,.33),new THREE.MeshBasicMaterial({map:screenTexture(kind)}));screen.position.set(0,.19,-.164);screen.rotation.x=-.17;g.add(screen);live.add(screen,live.site(kind==='schoolz'?'SCHOOLZ':'LOOMINO.AI'),'/products/');for(let j=0;j<4;j++)box(.47,.001,.025,0,.014,-.10+j*.05,M.black,g,false);return g}
  function stool(x,z){cyl(.32,.30,.1,x,.64,z,M.oak);for(const dx of [-.19,.19])for(const dz of [-.19,.19])box(.035,.60,.035,x+dx,.30,z+dz,M.metal);shadow(x,z,.7,.7)}
  const pendantProfile=[new THREE.Vector2(.035,.16),new THREE.Vector2(.075,.15),new THREE.Vector2(.11,.09),new THREE.Vector2(.19,.025),new THREE.Vector2(.32,-.065),new THREE.Vector2(.42,-.105),new THREE.Vector2(.43,-.115),new THREE.Vector2(.43,-.125)];
  const pendantShade=new THREE.LatheGeometry(pendantProfile,32);
  function pendant(x,z){
    cyl(.009,.009,.9,x,4.0,z);cyl(.06,.06,.08,x,3.57,z,M.brass,scene,16);
    const shade=new THREE.Mesh(pendantShade,M.metal);shade.position.set(x,3.43,z);shade.castShadow=true;scene.add(shade);
    cyl(.405,.405,.018,x,3.307,z,M.light,scene,32);
  }
  function addCharacter(x,z,options={},rotation=0){const c=character(options);c.group.position.set(x,0,z);c.group.rotation.y=rotation;scene.add(c.group);characters.push(c);shadow(x,z,.9,.8);return c}

  // The street and pavement continue seamlessly through the open doorway.
  box(70,.2,70,0,-.20,4,material('#b9ae96'),scene,false);
  box(48,.16,13,0,-.08,6.5,M.pavement,scene,false);
  box(48,.24,.22,0,-.09,13,M.cream,scene,false);
  // Cast curb stones, drainage and worn lane paint give the street a human scale.
  for(let x=-23;x<24;x+=1.45)box(.012,.18,.24,x,-.025,13,M.metal,scene,false);
  const drain=new THREE.Group();drain.position.set(-6.5,-.15,13.7);scene.add(drain);for(let i=0;i<9;i++)box(.8,.018,.035,0,0,-.34+i*.085,M.metal,drain,false);
  box(60,.10,10,0,-.22,18.2,M.asphalt,scene,false);
  for(let x=-27;x<28;x+=6)box(2.7,.012,.1,x,-.16,18.2,material('#d6c392'),scene,false);
  for(let z=14;z<23;z+=1.2)box(4,.013,.62,16,-.158,z,M.paper,scene,false);
  box(50,.2,7,0,-.12,26.5,M.pavement,scene,false);

  // Warm oak floors, brick walls, exposed structure and a legible central aisle.
  const floor=box(14,.12,20,0,-.03,-10,M.floor,scene,false);
  box(.30,4.6,20.4,-7.1,2.3,-10,M.interiorBrick);box(.30,4.6,20.4,7.1,2.3,-10,M.interiorBrick);
  box(14.4,4.6,.35,0,2.3,-20,M.cream);
  for(const x of [-6.88,6.88]){box(.04,.15,20,x,.1,-10,M.metal);box(.04,1.25,19.8,x,1.85,-10,M.cream)}
  box(14.4,.15,20.5,0,4.55,-10,M.ceiling,scene,false);
  // Suspended services retain the open workshop ceiling without a flat blank slab.
  const duct=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,16,20),material('#a09c96',{roughness:.5,metalness:.72}));duct.rotation.x=Math.PI/2;duct.position.set(4.9,4.14,-10);scene.add(duct);
  const ductCollarGeo=new THREE.TorusGeometry(.145,.012,5,20);
  for(const z of [-3,-7,-11,-15,-18]){const collar=new THREE.Mesh(ductCollarGeo,M.metal);collar.position.set(4.9,4.14,z);scene.add(collar)}
  for(const x of [-6.78,6.78])shadow(x,-10,.8,19.5);
  for(const z of [-1,-5.2,-9.4,-13.6,-18]){box(14.2,.17,.16,0,4.28,z,M.metal);for(const x of [-6.7,6.7])box(.14,4.4,.15,x,2.2,z,M.metal)}
  for(const x of [-3.1,0,3.1])box(.07,.08,20,x,4.34,-10,M.metal);
  for(const z of [-2,-6,-10,-14,-18]){pendant(-2.5,z);pendant(2.5,z)}
  const strip=new THREE.MeshBasicMaterial({color:'#ff5a1f'});
  box(.105,.008,11.4,0,.039,-5.7,strip,scene,false);
  for(const z of [-1.1,-4,-8.8]){
    const arrow=new THREE.Shape();arrow.moveTo(-.24,.0);arrow.lineTo(0,.24);arrow.lineTo(.24,0);arrow.lineTo(.24,-.1);arrow.lineTo(0,.14);arrow.lineTo(-.24,-.1);arrow.closePath();
    const m=new THREE.Mesh(new THREE.ShapeGeometry(arrow),strip);m.rotation.x=-Math.PI/2;m.position.set(0,.045,z);scene.add(m);
  }

  // Street-level facade and its original open doors.
  roundedBox(14.5,1.2,.48,0,4.1,.04,M.metal,scene,.035);
  roundedBox(14.85,.14,.86,0,4.76,.10,M.metal,scene,.025);
  roundedBox(14.65,.10,.64,0,3.49,.10,M.metal,scene,.018);
  // Projecting cornice and layered cast-iron shopfront make the glass feel recessed.
  box(14.55,.06,.84,0,3.43,.23,M.black);
  for(const side of [-1,1]){roundedBox(.37,3.5,.37,side*7.02,1.75,.04,M.metal,scene,.022);box(.39,.13,.43,side*7.02,.13,.04,M.metal);box(.44,.15,.47,side*7.02,3.37,.04,M.metal)}
  label('g/  GEEKING OUT',11,.85,0,4.1,.30,{background:'#303034',color:'#f97636',size:110});
  box(.32,3.55,.3,-7.05,1.775,0,M.metal);box(.32,3.55,.3,7.05,1.775,0,M.metal);
  for(const side of [-1,1]){
    const center=side*4.35;
    box(5.4,.13,.22,center,.15,.0,M.metal);box(5.4,.13,.22,center,3.45,0,M.metal);
    box(5.4,3.20,.025,center,1.8,.015,M.glass,scene,false);
    for(const x of [side*1.65,side*4.35])box(.09,3.5,.16,x,1.75,0,M.metal);
    box(5.4,.07,.12,center,2.6,.02,M.metal);
    roundedBox(5.35,.28,.26,center,.19,.11,M.metal,scene,.025);

  }
  // A perpendicular physical sign is visible from the oblique sidewalk approach.
  const hangingSign=new THREE.Group();hangingSign.position.set(6.94,0,.02);scene.add(hangingSign);
  rod([0,4.30,.02],[0,4.30,1.9],.035,M.metal,hangingSign);rod([0,4.30,.12],[0,4.72,.12],.04,M.metal,hangingSign);
  rod([0,4.67,.13],[0,4.31,1.2],.018,M.metal,hangingSign);
  for(const z of [.75,1.55])rod([0,4.30,z],[0,3.93,z],.013,M.brass,hangingSign);
  roundedBox(.10,1.17,1.50,0,3.36,1.15,M.metal,hangingSign,.04);
  label('g/',1.25,.93,-.056,3.36,1.15,{background:'#303034',color:'#f1773e'},-Math.PI/2,hangingSign);
  label('g/',1.25,.93,.056,3.36,1.15,{background:'#303034',color:'#f1773e'},Math.PI/2,hangingSign);
  // Gooseneck fixtures catch the real environment light, with warm visible bulbs.
  for(const x of [-5.1,0,5.1]){
    const arm=new THREE.CatmullRomCurve3([new THREE.Vector3(x,4.92,.12),new THREE.Vector3(x,5.16,.33),new THREE.Vector3(x,5.20,.73),new THREE.Vector3(x,5.02,.88)]);
    const fixture=new THREE.Mesh(new THREE.TubeGeometry(arm,16,.025,7,false),M.metal);scene.add(fixture);
    cyl(.07,.21,.12,x,4.98,.88,M.metal,scene,24);cyl(.185,.185,.012,x,4.915,.88,M.light,scene,24);
  }
  for(const side of [-1,1]){
    const door=new THREE.Group();door.position.set(side*1.65,0,0);door.rotation.y=side*Math.PI*.36;scene.add(door);
    const dx=side*-.72;
    box(1.44,3.40,.025,dx,1.7,0,M.glass,door,false);for(const x of [0,side*-1.44])box(.065,3.45,.09,x,1.725,0,M.metal,door);
    for(const y of [.06,3.39])box(1.44,.075,.09,dx,y,0,M.metal,door);
    box(.035,.55,.045,side*-1.23,1.45,.12,M.oak,door);
  }
  box(14.5,10,.6,0,9.7,-.3,M.brick);
  for(const y of [6.5,10,13.3]){
    for(const x of [-5.3,-2.1,2.1,5.3]){
      box(1.55,2.2,.13,x,y,.06,M.metal);box(1.34,1.99,.04,x,y,.14,material('#56595d',{roughness:.2,metalness:.4}));box(.045,2.1,.08,x,y,.19,M.metal);box(1.48,.055,.08,x,y,.19,M.metal);box(1.8,.12,.4,x,y-1.1,.12,M.cream);
    }
    // Black iron fire escape on the right-hand side of the brick facade.
    box(4.3,.10,1.25,3.7,y-1.17,.65,M.metal);for(let x=1.65;x<=5.8;x+=.27)box(.025,.95,.025,x,y-.65,1.25,M.metal);
    box(4.3,.04,.04,3.7,y-.2,1.25,M.metal);for(const x of [1.55,5.85])box(.035,.95,1.3,x,y-.65,.65,M.metal);
    if(y<13){const ladder=box(.07,3.2,.07,5.5,y+.8,.72,M.metal);ladder.rotation.z=-.22;for(let i=0;i<10;i++)box(.72,.035,.07,5.45+i*.025,y-.6+i*.29,.72,M.metal)}
  }

  // ── Street windows ─────────────────────────────────────────────────────
  // Every facade window is trim, glass (a few warmly lit), a cross mullion, a
  // stone sill and lintel. They're collected as instances and drawn as one
  // mesh per part, so a whole street of windows costs a handful of draw
  // calls — fewer than the flat two-box windows they replace.
  const windowParts={frame:[],glass:[],lit:[],mullion:[],sill:[],lintel:[]};
  const windowMats={
    frame:material('#ebe4d4',{roughness:.62}),
    glass:new THREE.MeshPhysicalMaterial({color:'#1d242b',roughness:.06,metalness:.25,envMapIntensity:1.7,clearcoat:.5,clearcoatRoughness:.05}),
    lit:material('#4f3a24',{emissive:'#ffc27a',emissiveIntensity:.5,roughness:.35}),
    mullion:material('#ebe4d4',{roughness:.62}),
    sill:material('#d7cdb8',{roughness:.88}),
    lintel:material('#cdc2ab',{roughness:.9}),
  };
  const windowPlacement=new THREE.Matrix4(),windowRotation=new THREE.Quaternion();
  function placePart(key,sx,sy,sz,px,py,pz){windowParts[key].push(windowPlacement.clone().compose(new THREE.Vector3(px,py,pz),windowRotation,new THREE.Vector3(sx,sy,sz)))}
  // `facing` is +1 for a wall seen from +z (beside the shop), -1 from -z (across the street).
  function streetWindow(x,y,z,w=1.1,h=1.8,facing=1){
    const f=facing;
    placePart('frame',w+.22,h+.22,.08,x,y,z);
    placePart(random()<.2?'lit':'glass',w,h,.05,x,y,z+.035*f);
    placePart('mullion',.055,h,.04,x,y,z+.07*f);
    placePart('mullion',w,.055,.04,x,y+h*.14,z+.07*f);
    placePart('sill',w+.42,.12,.34,x,y-h/2-.15,z+.16*f);
    placePart('lintel',w+.38,.24,.14,x,y+h/2+.19,z+.07*f);
  }
  function drawStreetWindows(){
    for(const [key,parts] of Object.entries(windowParts)){
      if(!parts.length)continue;
      const mesh=new THREE.InstancedMesh(boxGeo,windowMats[key],parts.length);
      parts.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  // Brick facades share the storefront's brick (procedural now, the real PBR
  // maps once they load), tinted per building for a varied block.
  function brickFacade(width,height,tint){
    const facade=material(tint,{...brickMaps(width,height),bumpScale:.02,roughness:.95});
    facade.userData.real={id:'brick_wall_001',repeat:[width/1.2,height/1.2],normal:.55};
    return facade;
  }

  function neighbor(x,width,color,sign){
    const facade=brickFacade(width,17,'#'+new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.5).getHexString());box(width,17,1,x,8.5,-.65,facade);
    for(const y of [6.6,10.3,14])for(let dx=-width/2+1.1;dx<width/2-.5;dx+=2.4)streetWindow(x+dx,y,-.11,1.1,1.8,1);
    box(width-.35,3.4,.08,x,1.7,-.07,material('#454549'));label(sign,width-.8,.6,x,3.65,.05,{background:'#343438',color:'#e7dcc3',size:70});
    for(let dx=-width/2+.7;dx<width/2;dx+=2)box(.08,3.4,.14,x+dx,1.7,.04,M.metal);
    box(width+.15,.22,.5,x,4.3,.0,M.cream);box(width+.15,.27,.6,x,16.9,.0,M.cream);
  }
  neighbor(-12.1,9.7,'#a48973','CORNER COFFEE');neighbor(12.1,9.7,'#b4a18b','THE NEIGHBORHOOD');neighbor(-22,10,'#9b8975','BOOKS & THINGS');neighbor(22,10,'#b6ab94','NEW YORK');
  // The block across the street: brick walk-ups in varied tones, each with a
  // storefront and awning at street level, a stone belt course, trimmed
  // windows and a projecting cornice. Facades abut (no sky slits between).
  const brickTints=['#ffffff','#ead2bf','#cdb9a8','#f3e3d2','#bfae9f','#e2c4ae'];
  const awningColors=['#2f5a46','#8e2f2a','#24364f','#c8662f','#4a3f37','#6b2f45'];
  const stone=material('#d3c8b2',{roughness:.88}),shopfront=material('#26292c',{roughness:.45,metalness:.2});
  for(let x=-24,i=0;x<28;x+=7,i++){
    const width=7,height=14+random()*9,front=28.5;
    box(width,height,3,x,height/2,30,brickFacade(width,height,brickTints[i%brickTints.length]),scene,false);
    box(width-.5,3.25,.1,x,1.62,front-.06,shopfront,scene,false);
    box(width-1.3,2.3,.05,x,1.45,front-.12,windowMats.glass,scene,false);
    box(width,.3,.38,x,3.55,front-.18,stone,scene,false);
    const awning=box(width-.7,.07,1.25,x,3.05,front-.72,material(awningColors[i%awningColors.length],{roughness:.86}),scene,false);awning.rotation.x=-.3;
    box(width+.2,.5,.85,x,height-.25,front-.35,stone,scene,false);
    box(width+.05,.18,.55,x,height-.62,front-.2,stone,scene,false);
    for(let y=5.4;y<height-1.7;y+=3.1)for(const dx of [-2.15,0,2.15])streetWindow(x+dx,y,front-.04,1.1,1.8,-1);
  }
  drawStreetWindows();

  function tree(x,z){
    box(1.6,.05,1.6,x,.02,z,M.soil);cyl(.105,.20,4.65,x,2.325,z,M.bark,scene,14);
    const canopy=new THREE.Group();canopy.position.set(x,4.7,z);scene.add(canopy);
    // Real leaf silhouettes replace large geometric blobs. One draw per tree.
    const count=780,foliage=new THREE.InstancedMesh(leafGeometry,M.leaf,count),transform=new THREE.Object3D();
    const lean=x>0?-.8:.5;
    for(let i=0;i<count;i++){
      const theta=random()*Math.PI*2,vertical=random()*2-1,radius=Math.cbrt(random()),ring=Math.sqrt(1-vertical*vertical);
      transform.position.set(lean+Math.cos(theta)*ring*radius*2.8,vertical*radius*1.35,Math.sin(theta)*ring*radius*2.15);
      transform.rotation.set((random()-.5)*2,random()*Math.PI*2,(random()-.5)*1.4);transform.scale.setScalar(.65+random()*.4);transform.updateMatrix();foliage.setMatrixAt(i,transform.matrix);
      foliage.setColorAt(i,new THREE.Color(['#c6cc9d','#b5c18e','#95aa74','#d3ce9e','#a8b782'][i%5]));
    }
    foliage.castShadow=true;foliage.receiveShadow=true;foliage.instanceMatrix.needsUpdate=true;canopy.add(foliage);windCanopies.push({group:canopy,phase:random()*Math.PI*2});
    for(let i=0;i<7;i++){const angle=i*2.4,length=1.25+random()*.5;rod([x,3.05,z],[x+lean+Math.sin(angle)*length,4.3+random()*.65,z+Math.cos(angle)*length],.045,M.bark)}
    // A fine cast-iron tree guard keeps the original walking footprint.
    for(const side of [-1,1]){box(1.9,.035,.035,x,.7,z+side*.95,M.metal);box(.035,.035,1.9,x+side*.95,.7,z,M.metal);for(let i=-3;i<=3;i++){box(.018,.65,.018,x+i*.26,.36,z+side*.95,M.metal);box(.018,.65,.018,x+side*.95,.36,z+i*.26,M.metal)}}
    shadow(x,z,3,2.8);
  }tree(-10,6.6);tree(11,6.6);tree(-19,8);tree(21,8);
  for(const x of [-15,15]){
    cyl(.055,.10,5.4,x,2.7,11,M.metal,scene,16);cyl(.16,.21,.22,x,.11,11,M.metal,scene,16);
    const lampArm=new THREE.CatmullRomCurve3([new THREE.Vector3(x,5.35,11),new THREE.Vector3(x+.3,5.62,11),new THREE.Vector3(x+1,5.65,11),new THREE.Vector3(x+1.2,5.4,11)]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(lampArm,16,.035,8,false),M.metal));cyl(.16,.32,.17,x+1.2,5.34,11,M.metal,scene,24);cyl(.29,.29,.015,x+1.2,5.25,11,M.light,scene,24);
  }
  // Familiar sidewalk details are modeled at their real scale, away from the entrance.
  const bench=new THREE.Group();bench.position.set(-10,0,5.55);bench.rotation.y=.2;scene.add(bench);
  for(let i=0;i<5;i++)roundedBox(1.55,.045,.09,0,.46,-.25+i*.105,M.oak,bench,.012);
  for(let i=0;i<4;i++){const slat=roundedBox(1.55,.085,.04,0,.70+i*.095,-.27,M.oak,bench,.012);slat.rotation.x=-.12}
  for(const x of [-.58,.58]){rod([x,.07,-.22],[x,.46,-.18],.035,M.metal,bench);rod([x,.07,.24],[x,.46,.18],.035,M.metal,bench);rod([x,.46,-.23],[x,1.04,-.32],.025,M.metal,bench)}
  function bike(x,z){
    const g=new THREE.Group();g.position.set(x,.02,z);g.rotation.y=.35;scene.add(g);
    const tireGeo=new THREE.TorusGeometry(.355,.025,7,36),rimGeo=new THREE.TorusGeometry(.32,.008,4,36),spokes=[];
    for(const dx of [-.61,.61]){
      const tire=new THREE.Mesh(tireGeo,M.black);tire.position.set(dx,.39,0);tire.castShadow=true;g.add(tire);
      const rim=new THREE.Mesh(rimGeo,M.brass);rim.position.set(dx,.39,0);g.add(rim);
      for(let i=0;i<16;i++){const a=i/16*Math.PI*2;spokes.push(dx,.39,.005,dx+Math.cos(a)*.32,.39+Math.sin(a)*.32,.005)}
    }
    const spokeGeometry=new THREE.BufferGeometry();spokeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(spokes,3));g.add(new THREE.LineSegments(spokeGeometry,new THREE.LineBasicMaterial({color:'#aaa7a2'})));
    const paint=material('#57585c',{roughness:.38,metalness:.5});
    for(const [a,b] of [[[-.61,.39,0],[-.16,.4,0]],[[-.61,.39,0],[-.25,.88,0]],[[-.25,.88,0],[-.16,.4,0]],[[-.16,.4,0],[.34,.87,0]],[[-.25,.88,0],[.34,.87,0]],[[.34,.87,0],[.61,.39,0]]])rod(a,b,.018,paint,g);
    rod([.34,.87,0],[.29,1.05,0],.015,M.metal,g);rod([.29,1.05,-.19],[.29,1.05,.19],.012,M.metal,g);roundedBox(.26,.04,.13,-.26,.96,0,M.black,g,.018);rod([-.25,.88,0],[-.26,.95,0],.012,M.metal,g);
    return g;
  }bike(-8.95,6.65);
  const post=new THREE.Group();post.position.set(-15.4,0,9);scene.add(post);const postBlue=material('#405868',{roughness:.57,metalness:.35});
  roundedBox(.61,.88,.48,0,.79,0,postBlue,post,.16);for(const x of [-.2,.2])box(.045,.34,.045,x,.17,0,M.metal,post);roundedBox(.43,.035,.025,0,1.0,.25,M.black,post,.008);shadow(-15.4,9,.95,.8);
  plant(-6.25,.26,1.0);plant(6.25,.26,1.0);

  // Continuous curved bodywork, inset glazing and round tires replace the block taxi.
  function sedan({color='#cc9e38',taxi=false,x=0,z=17,direction=1,moving=false,speed=1.5}={}){
    const group=new THREE.Group();group.position.set(x,-.155,z);group.rotation.y=direction<0?Math.PI:0;scene.add(group);
    // Low metalness lets the paint color read; the clearcoat still carries
    // the reflections (at .56 metalness every car mirrored the gray street).
    const paint=new THREE.MeshPhysicalMaterial({color,metalness:.22,roughness:.32,clearcoat:1,clearcoatRoughness:.1});
    const glass=material('#3e4147',{roughness:.11,metalness:.65,envMapIntensity:1.25});
    const bodyShape=new THREE.Shape();bodyShape.moveTo(-2.23,.42);bodyShape.lineTo(-2.31,.77);bodyShape.quadraticCurveTo(-2.30,.96,-2.03,1.0);bodyShape.lineTo(-1.25,1.04);bodyShape.lineTo(.9,1.01);bodyShape.lineTo(1.95,.87);bodyShape.quadraticCurveTo(2.31,.82,2.34,.65);bodyShape.lineTo(2.29,.43);bodyShape.closePath();
    const bodyGeometry=new THREE.ExtrudeGeometry(bodyShape,{depth:1.67,bevelEnabled:true,bevelSegments:3,bevelSize:.07,bevelThickness:.07,steps:1,curveSegments:24});bodyGeometry.translate(0,0,-.835);bodyGeometry.computeVertexNormals();
    const body=new THREE.Mesh(bodyGeometry,paint);body.castShadow=true;body.receiveShadow=true;group.add(body);
    const cabinShape=new THREE.Shape();cabinShape.moveTo(-1.48,1.01);cabinShape.quadraticCurveTo(-1.12,1.57,-.76,1.60);cabinShape.lineTo(.26,1.60);cabinShape.quadraticCurveTo(.5,1.57,1.06,1.01);cabinShape.closePath();
    const cabinGeometry=new THREE.ExtrudeGeometry(cabinShape,{depth:1.43,bevelEnabled:true,bevelSegments:3,bevelSize:.045,bevelThickness:.045,steps:1,curveSegments:20});cabinGeometry.translate(0,0,-.715);const cabin=new THREE.Mesh(cabinGeometry,paint);cabin.castShadow=true;group.add(cabin);
    function glazing(points,mat=glass){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,mat);mesh.material.side=THREE.DoubleSide;group.add(mesh);return mesh}
    for(const side of [-1,1]){
      const zz=side*.766;
      glazing([[-1.25,1.08,zz],[-.78,1.52,zz],[-.3,1.52,zz],[-.3,1.08,zz]]);
      glazing([[-.22,1.08,zz],[-.22,1.52,zz],[.27,1.52,zz],[.87,1.08,zz]]);
      roundedBox(.18,.028,.018,-.55,1.04,side*.917,M.brass,group,.005);roundedBox(.18,.028,.018,.54,1.02,side*.917,M.brass,group,.005);
      roundedBox(3.65,.065,.045,0,.38,side*.90,M.black,group,.012);
    }
    function windshield(rear=false){
      const positions=[],indices=[];
      for(let i=0;i<=8;i++){const t=i/8,u=1-t;const xx=rear?u*u*-1.48+2*u*t*-1.12+t*t*-.76:u*u*.26+2*u*t*.5+t*t*1.06;const yy=rear?u*u*1.01+2*u*t*1.57+t*t*1.60:u*u*1.60+2*u*t*1.57+t*t*1.01;positions.push(xx,yy+.052,-.69,xx,yy+.052,.69);if(i<8){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}}
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();group.add(new THREE.Mesh(geometry,glass));
    }windshield();windshield(true);
    const wheels=[];
    for(const xx of [-1.47,1.47])for(const zz of [-.91,.91]){
      const wheel=new THREE.Group();wheel.position.set(xx,.37,zz);group.add(wheel);
      const tire=new THREE.Mesh(new THREE.TorusGeometry(.275,.087,10,32),M.black);tire.castShadow=true;wheel.add(tire);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.245,.245,.14,20),material('#aeaba6',{metalness:.85,roughness:.22}));rim.rotation.x=Math.PI/2;wheel.add(rim);
      const hub=new THREE.Mesh(new THREE.CircleGeometry(.16,5),M.metal);hub.position.z=zz<0?-.076:.076;hub.material.side=THREE.DoubleSide;wheel.add(hub);wheels.push(wheel);
    }
    roundedBox(.05,.18,.77,2.365,.58,0,M.black,group,.012);
    for(const side of [-1,1]){roundedBox(.045,.13,.34,2.342,.78,side*.58,M.light,group,.02);roundedBox(.04,.12,.33,-2.345,.75,side*.6,new THREE.MeshBasicMaterial({color:'#a94e3b'}),group,.015);roundedBox(.045,.065,.21,2.365,.45,side*.68,M.brass,group,.012)}
    if(taxi){roundedBox(.45,.14,.30,-.12,1.76,0,M.paper,group,.035);label('TAXI',.40,.105,-.12,1.76,.158,{width:256,height:90,size:55},0,group)}
    const vehicleShadow=new THREE.Mesh(new THREE.PlaneGeometry(5.3,2.4),shadowMat);vehicleShadow.rotation.x=-Math.PI/2;vehicleShadow.position.set(0,.01,0);group.add(vehicleShadow);
    vehicles.push({group,wheels,moving,speed,direction,initialX:x});return group;
  }
  sedan({color:'#f2b51e',taxi:true,x:-11,z:16.4,moving:true,speed:2.2});
  sedan({color:'#b9bcbf',x:8.4,z:14.1});sedan({color:'#2c4466',x:-8,z:14.1,direction:-1});
  sedan({color:'#8a2c28',x:14,z:20.2,direction:-1,moving:true,speed:1.7});
  // Straight visible walks join smooth U-turns beyond either edge of the storefront.
  // The path has constant arc-length speed, so a person's stride never slides to a stop.
  function sidewalkRoute(distance,baseZ){
    const halfWidth=22,radius=.65,straight=halfWidth*2,arc=Math.PI*radius,total=straight*2+arc*2;
    let d=THREE.MathUtils.euclideanModulo(distance,total);
    if(d<straight)return {x:-halfWidth+d,z:baseZ,heading:Math.PI/2};
    d-=straight;
    if(d<arc){const angle=-Math.PI/2+d/radius;return {x:halfWidth+Math.cos(angle)*radius,z:baseZ+radius+Math.sin(angle)*radius,heading:Math.atan2(-Math.sin(angle),Math.cos(angle))}}
    d-=arc;
    if(d<straight)return {x:halfWidth-d,z:baseZ+radius*2,heading:-Math.PI/2};
    d-=straight;const angle=Math.PI/2+d/radius;
    return {x:-halfWidth+Math.cos(angle)*radius,z:baseZ+radius+Math.sin(angle)*radius,heading:Math.atan2(-Math.sin(angle),Math.cos(angle))};
  }
  for(let i=0;i<3;i++){
    const person=character({role:'pedestrian',female:i!==1,skin:['#b6815b','#8b5f42','#cbad8b'][i],hair:['#352a24','#282725','#705743'][i],height:[1.70,1.81,1.67][i]});
    const offset=[16.2,44+Math.PI*.65+16.2,23.7][i],z=[3.2,3.9,4.8][i],pose=sidewalkRoute(offset,z);
    person.group.position.set(pose.x,0,pose.z);person.group.rotation.y=pose.heading;scene.add(person.group);characters.push(person);
    const footShadow=new THREE.Mesh(new THREE.PlaneGeometry(.9,.65),shadowMat);footShadow.rotation.x=-Math.PI/2;footShadow.position.set(pose.x,.013,pose.z);scene.add(footShadow);
    person.walkSpeed=0;
    pedestrians.push({person,offset,speed:[.92,1.04,.86][i],z,shadow:footShadow});
  }

  // The help counter is visible all the way from the sidewalk.
  roundedBox(5.2,1.03,1.25,0,.515,-13.2,M.wood,scene,.035);roundedBox(5.4,.12,1.4,0,1.09,-13.2,M.oak,scene,.025);box(5.15,.1,.02,0,.06,-12.566,M.metal);
  label('g/  GEEKING OUT',3.5,.48,0,.59,-12.563,{background:'#c39b68',color:'#c9582b',size:95});

  monitor(.9,1.3,-13.35,'code',Math.PI,.65,.42);plant(-1.8,-13.1,.55,1.16);
  const counterGuide=createCounterBot({name:'Olivia'});
  counterGuide.group.position.set(-.2,0,-14.18);
  scene.add(counterGuide.group);characters.push(counterGuide);
  shadow(0,-13.2,6,2);

  // Three physical destinations, with actual website content and no interaction layer.
  function stationTexture(section,entries,{paper=false}={}){
    return canvasTexture(1200,900,(c,w,h)=>{
      const bg=paper?'#e6deca':'#242429',ink=paper?'#292a2e':'#ede2c8',muted=paper?'#726e67':'#bcb5aa',accent='#d88a4e';
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.textBaseline='top';c.textAlign='left';
      c.fillStyle=accent;c.font='700 32px "Barlow Condensed", Arial';c.fillText('g/',54,42);
      c.fillStyle=ink;c.font='600 38px "Barlow Condensed", Arial';c.fillText(section.toUpperCase(),126,40);
      c.fillStyle=paper?'#b6b0a5':'#545259';c.fillRect(54,107,w-108,2);
      const rowHeight=Math.min(228,(h-180)/entries.length);
      entries.forEach((item,i)=>{
        const top=143+i*rowHeight;
        c.fillStyle=accent;c.font='500 22px Barlow, Arial';c.fillText(String(i+1).padStart(2,'0'),56,top+9);
        c.fillStyle=ink;c.font=`600 ${entries.length>4?42:51}px "Barlow Condensed", Arial`;
        c.fillText(item.title,121,top,w-175);
        c.fillStyle=muted;c.font=`400 ${entries.length>4?26:29}px Barlow, Arial`;
        const words=item.detail.split(' ');let line='',yy=top+(entries.length>4?49:63),lines=0;
        for(const word of words){const trial=line?line+' '+word:word;if(c.measureText(trial).width>w-182&&line){c.fillText(line,121,yy);yy+=36;line=word;lines++;if(lines>=2)break}else line=trial}
        if(lines<2)c.fillText(line,121,yy,w-182);
        if(i<entries.length-1){c.fillStyle=paper?'#c7bfb2':'#47454a';c.fillRect(121,top+rowHeight-20,w-180,1)}
      });
      c.fillStyle=muted;c.font='400 18px Barlow, Arial';c.fillText('GEEKING OUT  /  EST. 2007  /  NEW YORK CITY',54,h-42);
    });
  }
  function contentScreen(screen,section,entries,options){screen.material.map.dispose();screen.material.map=stationTexture(section,entries,options);screen.material.toneMapped=false;}
  // Painted lettering is integrated into the room, without separate black placards.
  function wallLetters(text,width,height,x,y,z,rotation=0,color='#c68c5d'){
    const map=canvasTexture(1400,Math.round(1400*height/width),(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.font=`600 ${Math.round(h*.80)}px "Barlow Condensed", Arial`;c.fillStyle=color;c.fillText(text,w/2,h/2,w-22)});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.rotation.y=rotation;scene.add(mesh);return mesh;
  }
  // Coordinates are world-space: anchor is the sign face to project into the DOM;
  // position is a walkable ground point for nearby keyboard activation. Radius is
  // the proximity threshold in meters, not the projected link's visibility range.
  const stationLinks=[
    {id:'services',label:'View services',href:'/services/',anchor:new THREE.Vector3(-5.68,2.72,-6.1),position:new THREE.Vector3(-2.85,0,-5.8),radius:3.6},
    {id:'products',label:'View products',href:'/products/',anchor:new THREE.Vector3(3.4,2.38,-3.49),position:new THREE.Vector3(0,0,-2.7),radius:3.6},
    {id:'team',label:'Meet the team',href:'/team/',anchor:new THREE.Vector3(5.68,2.72,-6.1),position:new THREE.Vector3(2.85,0,-5.8),radius:3.6},
    {id:'desk-concierge',label:'Ask the desk assistant',href:'/concierge/',anchor:new THREE.Vector3(-.2,1.76,-14.02),position:new THREE.Vector3(0,0,-11.8),radius:2.4},
  ];
  // The supplied credential artwork replaces the entry's oversized story billboard.
  // The natural oak frame and copper reveal belong to the interior rather than a UI.
  const partnerFrame=new THREE.Group();partnerFrame.position.set(-6.82,2.42,-1.6);partnerFrame.rotation.y=Math.PI/2;scene.add(partnerFrame);
  roundedBox(1.44,1.65,.09,0,0,0,M.oak,partnerFrame,.025);
  roundedBox(1.32,1.53,.035,0,0,.045,M.brass,partnerFrame,.012);
  roundedBox(1.27,1.48,.015,0,0,.069,material('#dcbaa0',{roughness:.9}),partnerFrame,.008);
  const partnerMaterial=new THREE.MeshBasicMaterial({color:'#dcbaa0',toneMapped:false,transparent:true});
  const partnerArtwork=new THREE.Mesh(new THREE.PlaneGeometry(1.19,1.37),partnerMaterial);partnerArtwork.position.z=.080;partnerFrame.add(partnerArtwork);
  new THREE.TextureLoader().load('/images/claude-partner-badge.png',texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
    const aspect=texture.image.width/texture.image.height;let width=1.19,height=width/aspect;
    if(height>1.37){height=1.37;width=height*aspect}
    partnerArtwork.geometry.dispose();partnerArtwork.geometry=new THREE.PlaneGeometry(width,height);partnerMaterial.map=texture;partnerMaterial.color.set('#ffffff');partnerMaterial.needsUpdate=true;
  });

  // A compact client-feedback display belongs to the digital studio's architecture.
  const feedback=new THREE.Group();feedback.position.set(6.86,1.95,-12.8);feedback.rotation.y=-Math.PI/2;scene.add(feedback);
  const aluminum=material('#929aa5',{roughness:.37,metalness:.86});
  roundedBox(1.42,.90,.065,0,0,0,aluminum,feedback,.022);
  roundedBox(1.37,.85,.025,0,0,.040,M.black,feedback,.015);
  const feedbackMap=canvasTexture(1400,850,(c,w,h)=>{
    c.fillStyle='#252a33';c.fillRect(0,0,w,h);
    c.strokeStyle='#414956';c.lineWidth=1;
    for(let x=32;x<w;x+=64){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
    for(let y=24;y<h;y+=64){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
    c.fillStyle='#2c323d';c.fillRect(56,62,w-112,h-124);
    c.textBaseline='top';c.fillStyle='#ef8174';c.font='500 34px Barlow, Arial';c.fillText('CLIENT FEEDBACK',97,102);
    c.fillStyle='#505b6b';c.fillRect(97,168,w-194,2);
    const quote=QUOTES.find(item=>item.name==='John Vogel');
    const excerpt=quote.text.split('. ').find(sentence=>sentence.startsWith('He respects'))+'.';
    c.fillStyle='#ccd3de';c.font='400 54px "Barlow Condensed", Arial';
    const words=excerpt.split(' ');let line='',y=238;
    for(const word of words){const trial=line?line+' '+word:word;if(c.measureText(trial).width>w-214&&line){c.fillText(line,97,y);y+=74;line=word}else line=trial}
    c.fillText(line,97,y,w-214);
    c.fillStyle='#abb6c6';c.font='500 28px Barlow, Arial';c.fillText(quote.name.toUpperCase(),97,638);
    c.fillStyle='#8492a6';c.font='400 23px Barlow, Arial';c.fillText('IT & PRODUCTION SUPPORT',97,685);
  });
  const feedbackFace=new THREE.Mesh(new THREE.PlaneGeometry(1.30,.79),new THREE.MeshBasicMaterial({map:feedbackMap,toneMapped:false}));feedbackFace.position.z=.055;feedback.add(feedbackFace);
  const indicator=new THREE.MeshBasicMaterial({color:'#ff5a1f',toneMapped:false});
  roundedBox(.095,.012,.006,.54,-.421,.058,indicator,feedback,.003);
  // A compact, copper-framed signal column represents the wider community.
  const signal=new THREE.Group();signal.position.set(6.95,0,-2.1);signal.rotation.y=-Math.PI/2;scene.add(signal);
  roundedBox(.54,.15,.16,0,.14,0,M.metal,signal,.018);
  roundedBox(.48,1.82,.12,0,1.14,0,M.metal,signal,.020);
  for(const x of [-.235,.235])rod([x,.23,.065],[x,2.04,.065],.012,M.brass,signal);
  const signalGlass=M.glass.clone();signalGlass.color.set('#bab7b0');signalGlass.opacity=.25;signalGlass.roughness=.13;
  roundedBox(.43,1.69,.025,0,1.14,.073,signalGlass,signal,.012);
  const signalGlow=new THREE.MeshStandardMaterial({color:'#d67b40',emissive:'#a94e20',emissiveIntensity:.6,metalness:.5,roughness:.35});
  for(let i=0;i<4;i++){
    const x=i%2===0?-.095:.095,y=.50+i*.38;const node=new THREE.Mesh(new THREE.SphereGeometry(.048,12,8),signalGlow);node.position.set(x,y,.083);signal.add(node);
    if(i<3)rod([x,y,.08],[-x,y+.38,.08],.009,M.brass,signal);
  }
  wallLetters('CONNECT',1.05,.22,6.82,2.32,-2.1,-Math.PI/2);
  stationLinks.push(
    {id:'partner',label:'Claude partner credential',href:'https://www.credly.com/badges/faf855ee-e76d-4697-808d-d801b1a0891b/linked_in?t=tocrjh',anchor:new THREE.Vector3(-6.68,3.20,-1.6),position:new THREE.Vector3(-4.7,0,-1.6),radius:3.3,outside:false,external:true},
    {id:'testimonials',label:'Client feedback',href:'/testimonials/',anchor:new THREE.Vector3(6.64,2.30,-12.8),position:new THREE.Vector3(4.3,0,-12.2),radius:3.4,outside:false},
    {id:'connect',label:'Let’s connect',href:'/connect/',anchor:new THREE.Vector3(6.54,2.65,-2.1),position:new THREE.Vector3(5.85,0,-1.9),radius:3.0,outside:false},
  );

  // A pair of original cabinets occupies the empty nook before the studio glass,
  // leaving the main counter aisle and the glass doorway completely clear.
  const arcadeOrange=material('#ff5a1f',{roughness:.38,metalness:.24});
  const arcadePeach=material('#edcdb9',{roughness:.44,metalness:.18});
  const arcadeMarquee=material('#f6dccb',{roughness:.44,metalness:.12});
  const arcadeEdge=material('#414550',{roughness:.32,metalness:.7});
  const arcadeIndicator=new THREE.MeshStandardMaterial({color:'#ff5a1f',emissive:'#ff5a1f',emissiveIntensity:.38,roughness:.45});
  function arcadeScreen(game){
    return canvasTexture(640,480,(c,w,h)=>{
      c.fillStyle='#17202b';c.fillRect(0,0,w,h);
      c.strokeStyle='#263447';c.lineWidth=1;
      for(let x=20;x<w;x+=40){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
      for(let y=20;y<h;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
      if(game==='Breakout'){
        const colors=['#f08665','#e8af92','#b6a5a5','#8fa4ba','#eb7847'];
        for(let row=0;row<5;row++)for(let column=0;column<8;column++){
          if((row===3&&column===4)||(row===4&&column>2&&column<6))continue;
          c.fillStyle=colors[row];c.fillRect(35+column*72,52+row*31,63,22);
          c.fillStyle='#c5d0dd35';c.fillRect(36+column*72,53+row*31,61,2);
        }
        c.strokeStyle='#d79a7360';c.lineWidth=3;c.beginPath();c.moveTo(278,383);c.lineTo(335,284);c.lineTo(383,246);c.stroke();
        c.fillStyle='#efac7c';c.beginPath();c.arc(383,246,7,0,Math.PI*2);c.fill();
        c.fillStyle='#eb9470';c.fillRect(219,419,122,13);
      }else{
        const alien=[[0,0,1,0,0,0,0,0,1,0,0],[0,0,0,1,0,0,0,1,0,0,0],[0,0,1,1,1,1,1,1,1,0,0],[0,1,1,0,1,1,1,0,1,1,0],[1,1,1,1,1,1,1,1,1,1,1],[1,0,1,1,1,1,1,1,1,0,1],[1,0,1,0,0,0,0,0,1,0,1],[0,0,0,1,1,0,1,1,0,0,0]];
        for(let row=0;row<4;row++)for(let column=0;column<7;column++){
          if(row===3&&column===3)continue;
          c.fillStyle=['#9faec0','#d5a18b','#e98d68','#ee7648'][row];
          alien.forEach((line,y)=>line.forEach((pixel,x)=>{if(pixel)c.fillRect(43+column*81+x*4,54+row*66+y*4,4,4)}));
        }
        c.fillStyle='#b0bdcb';for(let i=0;i<3;i++){c.fillRect(102+i*172,338,78,20);c.fillRect(102+i*172,358,22,14);c.fillRect(158+i*172,358,22,14)}
        c.fillStyle='#ee9971';c.fillRect(304,413,48,13);c.fillRect(317,400,22,14);c.fillRect(325,388,6,14);c.fillRect(327,303,4,21);
      }
      // Subtle scan lines belong to the cabinet display, without extra labels.
      c.fillStyle='#111a2424';for(let y=1;y<h;y+=4)c.fillRect(0,y,w,1);
    });
  }
  function arcadeCabinet(x,index){
    const game=index===0?'Breakout':'Invaders',paint=index===0?arcadeOrange:arcadePeach;
    const cabinet=new THREE.Group();cabinet.name=`ArcadeCabinet_${game}`;cabinet.position.set(x,0,ARCADE_NOOK.z);scene.add(cabinet);
    const gameId=game.toLowerCase(),href=`/arcade/?game=${gameId}`;
    cabinet.userData.arcadeGame=gameId;arcadeTargets.push({group:cabinet,game:gameId,href,maxDistance:6});
    const profile=new THREE.Shape();profile.moveTo(-.44,.065);profile.lineTo(.43,.065);profile.lineTo(.43,.91);profile.lineTo(.31,1.04);profile.lineTo(.16,1.04);profile.lineTo(.045,1.63);profile.lineTo(.27,1.78);profile.lineTo(.27,1.98);profile.lineTo(-.44,1.98);profile.closePath();
    const sideGeometry=new THREE.ExtrudeGeometry(profile,{depth:.035,bevelEnabled:true,bevelSize:.005,bevelThickness:.005,bevelSegments:2,steps:1});sideGeometry.translate(0,0,-.0175);
    for(const side of [-1,1]){const panel=new THREE.Mesh(sideGeometry,paint);panel.position.x=side*.396;panel.rotation.y=-Math.PI/2;panel.castShadow=true;panel.receiveShadow=true;cabinet.add(panel)}
    roundedBox(.76,.76,.79,0,.45,-.015,paint,cabinet,.025);
    roundedBox(.77,.08,.85,0,.09,-.005,arcadeEdge,cabinet,.012);
    roundedBox(.75,1.05,.14,0,1.34,-.32,arcadeEdge,cabinet,.015);
    const screenFrame=roundedBox(.74,.65,.055,0,1.37,.13,arcadeEdge,cabinet,.02);screenFrame.rotation.x=-.18;
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(.64,.53),new THREE.MeshBasicMaterial({map:arcadeScreen(game),toneMapped:false}));screen.name=`ArcadeScreen_${game}`;screen.position.set(0,1.37,.162);screen.rotation.x=-.18;cabinet.add(screen);
    const deck=roundedBox(.79,.085,.36,0,.985,.255,paint,cabinet,.018);deck.rotation.x=.10;
    const joystick=cyl(.018,.018,.10,-.18,1.07,.26,arcadeEdge,cabinet,12);
    sphere(.037,joystick.position.x,1.135,.26,arcadeEdge,cabinet);
    for(let i=0;i<3;i++)cyl(.027,.027,.018,.07+i*.075,1.047,.275,index===0?arcadePeach:arcadeOrange,cabinet,20);
    roundedBox(.16,.22,.012,0,.49,.386,arcadeEdge,cabinet,.012);
    roundedBox(.07,.012,.009,0,.53,.396,arcadeIndicator,cabinet,.003);
    roundedBox(.74,.18,.09,0,1.86,.225,paint,cabinet,.015);
    label(game,.62,.10,0,1.87,.273,{background:index===0?'#ff5a1f':'#edcdb9',color:'#303843'},0,cabinet);
    shadow(x,ARCADE_NOOK.z,.95,1.15);
  }
  ARCADE_NOOK.cabinetXs.forEach(arcadeCabinet);
  const arcadeCenter=(ARCADE_NOOK.cabinetXs[0]+ARCADE_NOOK.cabinetXs[1])/2;
  roundedBox(1.89,.29,.065,arcadeCenter,2.145,ARCADE_NOOK.z-.19,arcadeMarquee,scene,.025);
  wallLetters('ARCADE',1.42,.205,arcadeCenter,2.145,ARCADE_NOOK.z-.151,0,'#38404c');
  arcadeTargets.forEach(target=>stationLinks.push({id:`arcade-${target.game}`,label:`Play ${target.game==='breakout'?'Breakout':'Invaders'}`,href:target.href,arcadeGame:target.game,anchor:new THREE.Vector3(target.group.position.x,1.38,ARCADE_NOOK.z+.24),position:new THREE.Vector3(target.group.position.x,0,ARCADE_NOOK.standingZ),radius:3.5}));

  let automationScreen;
  for(const side of [-1,1])for(const row of [0,1]){
    const x=side*5.4,z=-6.1-row*4,rotation=side<0?Math.PI/2:-Math.PI/2;
    table(x,z,2.05,2.7,.98);
    const title=side<0?'SERVICES':'THE TEAM';
    const entries=side<0?SERVICES.slice(row*3,row*3+3).map(item=>({title:item.title,detail:item.description})):TEAM.slice(row===0?0:5,row===0?5:9).map(item=>({title:item.name,detail:item.role}));
    const monitorInfo=monitor(x+side*.35,1.20,z,'code',rotation,2.15,1.40);
    live.add(monitorInfo.screen,side<0?live.services(SERVICES.slice(row*3,row*3+3),row*3):live.team(TEAM.slice(row===0?0:5,row===0?5:9)),side<0?'/services/':'/team/');
    if(side<0&&row===0)automationScreen=monitorInfo.screen;
    if(row===0)wallLetters(title,2.15,.36,side*6.84,3.12,z,rotation);
    plant(x,z-1.05,.34,1.07);stool(x-side*1.65,z+.8);
  }
  for(const side of [-1,1]){
    const x=side*3.4,z=-3.0;table(x,z,2.2,1.2,.88);
    laptop(x-.45,.96,z-.08,side<0?'schoolz':'loomino',0);laptop(x+.4,.96,z-.08,side<0?'loomino':'schoolz',0);
    const entries=PRODUCTS.slice(side<0?0:4,side<0?4:PRODUCTS.length).map(product=>({title:product.name,detail:product.category}));
    const productBoard=new THREE.Mesh(new THREE.PlaneGeometry(1.65,1.18),new THREE.MeshBasicMaterial({map:stationTexture('OUR PRODUCTS',entries),toneMapped:false}));productBoard.position.set(x,1.72,z-.49);scene.add(productBoard);live.add(productBoard,live.products(PRODUCTS.slice(side<0?0:4,side<0?4:PRODUCTS.length)),'/products/');
    roundedBox(1.72,1.25,.065,x,1.72,z-.53,M.metal,scene,.018);
    if(side<0)label('OUR PRODUCTS',1.65,.19,x,.75,z+.607,{width:1024,height:100,size:49,background:'#bf995e',color:'#303034'});
    for(let i=0;i<3;i++)box(.28,.26,.26,x-.65+i*.5,.42,z,M.orange);
  }

  // Studio glass, open doorway, working desks, and the project board.
  for(const [x,w] of [[-4.8,4.4],[2.95,8.1]]){
    box(w,3.9,.018,x,1.95,-16,M.glass,scene,false);box(w,.07,.08,x,3.9,-16,M.metal);box(w,.09,.08,x,.06,-16,M.metal);
    for(let dx=-w/2;dx<=w/2;dx+=1.45)box(.045,3.9,.07,x+dx,1.95,-16,M.metal);
    box(w,.04,.07,x,2.4,-16,M.metal);
  }
  box(.055,3.9,.07,-2.65,1.95,-16,M.metal);box(.055,3.9,.07,-1.15,1.95,-16,M.metal);

  for(const x of [-5,2]){table(x,-18.2,2.5,1.15,.9);live.add(monitor(x,.99,-18.35,'code',0,1.1,.65).screen,live.code());laptop(x+.8,.98,-18.3,'loomino',-.3);plant(x-.9,-18.3,.35,.98);stool(x,-17.2);const c=addCharacter(x,-17.25,{skin:x<0?'#c99c76':'#835737',hair:'#312b24',role:'typing'},Math.PI);c.group.position.y=-.28}
  box(3.5,1.75,.08,3.8,2.1,-19.75,M.paper);
  const board=labelTexture('PLAN    BUILD    REVIEW    SHIP',{width:1024,height:512,size:47,background:'#26262b',color:'#cbb28c'});
  const c=board.image.getContext('2d');
  c.fillStyle='#26262b';c.fillRect(0,130,1024,382);c.fillStyle='#cbb28c';c.font='bold 42px Arial';c.textAlign='center';['PLAN','BUILD','REVIEW','SHIP'].forEach((t,i)=>{c.fillText(t,128+i*256,75);c.fillStyle='#565258';c.fillRect(254+i*256,100,2,350);for(let j=0;j<(i%2?2:3);j++){c.fillStyle=['#c48d40','#ac9566','#b47743'][j%3];c.fillRect(42+i*256,130+j*96,166,73);c.fillStyle='#51442e';c.fillRect(62+i*256,151+j*96,112,4);c.fillRect(62+i*256,165+j*96,80,4)}c.fillStyle='#cbb28c'});board.needsUpdate=true;
  const boardMesh=new THREE.Mesh(new THREE.PlaneGeometry(3.45,1.72),new THREE.MeshBasicMaterial({map:board}));boardMesh.position.set(3.8,2.1,-19.70);scene.add(boardMesh);
  addCharacter(4.3,-18.85,{skin:'#c49b78',hair:'#55402a',female:true,role:'board'},Math.PI);
  const walker=addCharacter(4.8,-14.2,{skin:'#a97351',hair:'#352c24',female:true,role:'staff'},Math.PI/2);
  // An orange tablet gives the walking character a legible task.
  const tablet=box(.28,.19,.025,0,-.34,.1,M.orange,walker.leftArm);tablet.rotation.x=.3;
  const greeter=addCharacter(-.75,-.85,{skin:'#b8845e',hair:'#3e2c24',female:true,role:'greeter'},.12);
  const guideRestYaw=.12;

  for(const [x,z,s] of [[-6.3,-1.1,1.2],[6.3,-1.1,1.2],[-6.3,-13.3,1.3],[6.25,-14.7,1.3],[-6.3,-19,1.1],[.1,-19,1.1]])plant(x,z,s);
  // Peg shelving and books add workshop texture without loading external assets.
  for(const side of [-1,1])for(const z of [-6.1,-10.1]){
    for(const y of [1.25,3.85]){
      box(.38,.07,2.6,side*6.5,y,z,M.oak);
      for(let i=0;i<7;i++){const h=.20+random()*.19;box(.20,h,.07,side*6.5,y+.04+h/2,z-1+i*.25,[M.orange,M.paper,M.metal][i%3])}
    }
  }
  const rugMat=material('#353439');box(2.6,.008,1.05,0,.038,-.6,rugMat,scene,false);

  let previousWorldTime=null;
  return {
    floor, greeter, counterGuide, stationLinks, arcadeTargets,
    get screenTargets(){return live.targets},
    update(time,paused,visitor){
      const dt=previousWorldTime===null?0:Math.max(0,time-previousWorldTime);previousWorldTime=time;
      if(!paused){
        // Acknowledge arrivals with a small, slow turn; keep facing the entrance
        // when someone passes behind or comes into the guide's personal space.
        let guideTarget=guideRestYaw;
        if(visitor){
          const dx=visitor.x-greeter.group.position.x,dz=visitor.z-greeter.group.position.z,distance=Math.hypot(dx,dz);
          const interest=THREE.MathUtils.smoothstep(distance,1.5,2.4)*(1-THREE.MathUtils.smoothstep(distance,3.8,5.2))*THREE.MathUtils.smoothstep(dz,.25,1.1);
          const offset=THREE.MathUtils.euclideanModulo(Math.atan2(dx,dz)-guideRestYaw+Math.PI,Math.PI*2)-Math.PI;
          guideTarget+=THREE.MathUtils.clamp(offset,-.55,.55)*interest;
        }
        const facingDt=Math.min(dt,.1),facingError=guideTarget-greeter.group.rotation.y;
        if(Math.abs(facingError)>.015)greeter.group.rotation.y+=THREE.MathUtils.clamp(facingError*(1-Math.exp(-facingDt*1.5)),-facingDt*.3,facingDt*.3);
        for(const canopy of windCanopies){canopy.group.rotation.z=Math.sin(time*.53+canopy.phase)*.014;canopy.group.rotation.x=Math.sin(time*.37+canopy.phase)*.01}
        for(const vehicle of vehicles)if(vehicle.moving){vehicle.group.position.x=THREE.MathUtils.euclideanModulo(vehicle.initialX+time*vehicle.speed*vehicle.direction+30,60)-30;for(const wheel of vehicle.wheels)wheel.rotation.z=-time*vehicle.speed/.36}
        for(const pedestrian of pedestrians){const point=sidewalkRoute(pedestrian.offset+time*pedestrian.speed,pedestrian.z);const distance=Math.hypot(point.x-pedestrian.person.group.position.x,point.z-pedestrian.person.group.position.z);pedestrian.person.walkSpeed=dt>0?Math.min(1.5,distance/dt):0;pedestrian.person.group.position.set(point.x,0,point.z);pedestrian.person.group.rotation.y=point.heading;pedestrian.shadow.position.x=point.x;pedestrian.shadow.position.z=point.z}
      }
      characters.forEach(person=>person.update(time,paused,paused?0:(person.walkSpeed||0)));
      live.update(time,paused,visitor);
    },
    setDemoPhase(phase){
      const old=automationScreen.material.map;automationScreen.material.map=screenTexture('automation',phase);old.dispose();
    },
  };
}
