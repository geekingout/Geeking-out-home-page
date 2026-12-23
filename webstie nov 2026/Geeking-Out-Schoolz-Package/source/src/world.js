import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createLiveScreens } from './live-screens.js';
import { brickTexture, woodTexture, plasterTexture, leafTexture, surfaceMaps, canvasTexture, labelTexture, screenTexture, shadowTexture, random } from './textures.js';
import { INK, CREAM, PAPER, PANEL, ORANGE, LABEL, MUTED, DISPLAY, TEXT, MONO, drawMark, markWidth } from './brand.js';
import { character, personOnRay } from './characters.js';
import { createHelper } from './robot.js';
import { SERVICES, PRODUCTS, TEAM, QUOTES } from './content.ts';
import { ADVISERS, adviceFrom } from './advice.js';
import { STANDING, ROUTINES, ARCADE_NOOK, findPath, personRect, zoneAt } from './navigation.js';
import { createRoutine } from './routine.js';
import { createGoCar } from './city/go-car.js';
import { createGoBike } from './city/go-bike.js';
import { createSchoolz } from './schoolz.js';
import { createStaffy } from './staffy.js';
import { createCafe } from './cafe.js';
import { createCity } from './city/index.js';
import { mergeStatic } from './city/batch.js';

export function createWorld(scene) {
  const characters=[],arcadeTargets=[];
  const mobile=matchMedia("(pointer:coarse)").matches;
  const live=createLiveScreens({mobile});
  const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...extra});
  const brick=brickTexture(),wood=woodTexture(),floorWood=woodTexture({floor:true});
  function brickMaps(width,height){return Object.fromEntries(Object.entries(surfaceMaps(brick)).map(([key,map])=>{const texture=map.clone();texture.repeat.set(width/1.024,height/1.024);return [key,texture]}))}
  const M={
    cream:material('#ffffff',{...surfaceMaps(plasterTexture()),bumpScale:.003,roughness:.95}),
    ceiling:material('#ffffff',{...surfaceMaps(plasterTexture({ceiling:true})),bumpScale:.003,roughness:.96}),
    wood:material('#ffffff',{...surfaceMaps(wood),bumpScale:.005,roughness:.66}),
    floor:new THREE.MeshPhysicalMaterial({color:'#ffffff',...surfaceMaps(floorWood),bumpScale:.006,roughness:.72,clearcoat:.10,clearcoatRoughness:.6}),
    oak:material('#e0c29a',{...surfaceMaps(wood),bumpScale:.003,roughness:.59}),
    interiorBrick:material('#ffffff',{...brickMaps(20.4,4.6),bumpScale:.025,roughness:.98}),
    metal:material('#312721',{roughness:.34,metalness:.78}),brass:material('#ba9b66',{roughness:.29,metalness:.8}),
    black:material('#261d17',{roughness:.45,metalness:.3}),orange:material(ORANGE,{roughness:.46}),paper:material(CREAM),
    leaf:material('#ffffff',{map:leafTexture(),roughness:.57,side:THREE.DoubleSide}),
    leafLight:material('#7b8754',{roughness:.7}),leafDark:material('#405b3f',{roughness:.74}),bark:material('#66523b'),
    pot:material('#bca786',{roughness:.79}),soil:material('#3b3327',{roughness:1}),
    glass:new THREE.MeshPhysicalMaterial({color:'#e4e4e3',transparent:true,opacity:.055,roughness:.065,metalness:.015,clearcoat:.22,clearcoatRoughness:.07,ior:1.5,envMapIntensity:.3,depthWrite:false,side:THREE.DoubleSide}),
    light:new THREE.MeshBasicMaterial({color:'#fff1cf'}),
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
  function stool(x,z,h=.69){cyl(.32,.30,.1,x,h-.05,z,M.oak);for(const dx of [-.19,.19])for(const dz of [-.19,.19])box(.035,h-.09,.035,x+dx,(h-.09)/2,z+dz,M.metal);shadow(x,z,.7,.7)}
  const pendantProfile=[new THREE.Vector2(.035,.16),new THREE.Vector2(.075,.15),new THREE.Vector2(.11,.09),new THREE.Vector2(.19,.025),new THREE.Vector2(.32,-.065),new THREE.Vector2(.42,-.105),new THREE.Vector2(.43,-.115),new THREE.Vector2(.43,-.125)];
  const pendantShade=new THREE.LatheGeometry(pendantProfile,32);
  function pendant(x,z){
    cyl(.009,.009,.9,x,4.0,z);cyl(.06,.06,.08,x,3.57,z,M.brass,scene,16);
    const shade=new THREE.Mesh(pendantShade,M.metal);shade.position.set(x,3.43,z);shade.castShadow=true;scene.add(shade);
    cyl(.405,.405,.018,x,3.307,z,M.light,scene,32);
  }
  function addCharacter(x,z,options={},rotation=0){const c=character({low:mobile,room:'store',...options});c.group.position.set(x,0,z);c.group.rotation.y=rotation;scene.add(c.group);characters.push(c);return c}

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
  const strip=new THREE.MeshBasicMaterial({color:ORANGE});
  box(.105,.008,10,0,.039,-6.4,strip,scene,false);
  for(const z of [-1.75,-4.6,-8.8]){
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
  // The GO mark and the name in raised letters: a painted face, and thin slices of the same
  // shapes behind it, so the sign has sides when it is seen from along the street.
  const signLetters=canvasTexture(2048,256,(c,w,h)=>{c.clearRect(0,0,w,h);const mark=186,gap=74;c.font=`400 196px ${DISPLAY}`;c.letterSpacing='5px';const name=c.measureText('GEEKING OUT').width,x=(w-markWidth(mark)-gap-name)/2;drawMark(c,x,(h-mark)/2,mark,{g:CREAM});c.fillStyle=CREAM;c.textBaseline='alphabetic';c.fillText('GEEKING OUT',x+markWidth(mark)+gap,(h+mark)/2-8)});
  const signShape=new THREE.PlaneGeometry(8.6,1.075),signSides=new THREE.InstancedMesh(signShape,new THREE.MeshStandardMaterial({map:signLetters,color:'#8d8073',alphaTest:.5,roughness:.6}),7),slice=new THREE.Matrix4();
  for(let i=0;i<7;i++)signSides.setMatrixAt(i,slice.makeTranslation(0,4.1,.29+i*.011));signSides.castShadow=true;scene.add(signSides);
  const signFace=new THREE.Mesh(signShape,new THREE.MeshStandardMaterial({map:signLetters,transparent:true,depthWrite:false,roughness:.5,emissiveMap:signLetters,emissive:'#ffffff',emissiveIntensity:.42}));signFace.position.set(0,4.1,.29+7*.011);signFace.renderOrder=1;scene.add(signFace);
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
  // It carries the seal from the home page: the mark, ringed by the name, the place and the year.
  const seal=canvasTexture(1024,1024,(c,w)=>{const r=w/2;c.fillStyle=PAPER;c.fillRect(0,0,w,w);c.strokeStyle='#D8CBB6';c.lineWidth=5;c.setLineDash([5,17]);c.beginPath();c.arc(r,r,286,0,7);c.stroke();c.setLineDash([]);drawMark(c,r-markWidth(208)/2,r-104,208);c.fillStyle=INK;c.font=`700 66px ${MONO}`;c.textAlign='center';c.textBaseline='middle';const line='GEEKING OUT · NYC · EST. 2007 · ';for(let i=0;i<line.length;i++){c.save();c.translate(r,r);c.rotate(i/line.length*Math.PI*2-1.02);c.fillText(line[i],0,-392);c.restore()}});
  const sealRim=new THREE.Mesh(new THREE.CylinderGeometry(.66,.66,.1,64),M.metal);sealRim.rotation.z=Math.PI/2;sealRim.position.set(0,3.28,1.15);sealRim.castShadow=true;hangingSign.add(sealRim);
  const sealFace=new THREE.MeshStandardMaterial({map:seal,roughness:.5,emissiveMap:seal,emissive:'#ffffff',emissiveIntensity:.14}),sealDisc=new THREE.CircleGeometry(.6,64);
  for(const side of [-1,1]){const face=new THREE.Mesh(sealDisc,sealFace);face.position.set(side*.056,3.28,1.15);face.rotation.y=side*Math.PI/2;hangingSign.add(face)}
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
  if(mobile){plant(-6.25,.26,1.0);plant(6.25,.26,1.0)}

  // The help counter is visible all the way from the sidewalk.
  roundedBox(5.2,1.03,1.25,0,.515,-13.2,M.wood,scene,.035);roundedBox(5.4,.12,1.4,0,1.09,-13.2,M.oak,scene,.025);box(5.15,.1,.02,0,.06,-12.566,M.metal);
  const deskSign=canvasTexture(1536,256,(c,w,h)=>{c.fillStyle=CREAM;c.fillRect(0,0,w,h);const mark=128,gap=52;c.font=`400 138px ${DISPLAY}`;c.letterSpacing='4px';const name=c.measureText('GEEKING OUT').width,x=(w-markWidth(mark)-gap-name)/2;drawMark(c,x,(h-mark)/2,mark);c.fillStyle=INK;c.fillText('GEEKING OUT',x+markWidth(mark)+gap,(h+mark)/2-5)});
  const deskPlate=new THREE.Mesh(new THREE.PlaneGeometry(3.3,.55),new THREE.MeshStandardMaterial({map:deskSign,roughness:.7}));deskPlate.position.set(0,.59,-12.563);scene.add(deskPlate);

  monitor(.9,1.3,-13.35,'code',Math.PI,.65,.42);plant(-1.8,-13.1,.55,1.16);
  const counterGuide=createHelper({name:'Olivia',low:mobile,turns:.55,notice:9});
  counterGuide.group.position.set(-.2,.17,-14.18);
  scene.add(counterGuide.group);characters.push(counterGuide);
  shadow(0,-13.2,6,2);

  // Three physical destinations, with actual website content and no interaction layer.
  function stationTexture(section,entries,{paper=false}={}){
    return canvasTexture(1200,900,(c,w,h)=>{
      const bg=paper?PAPER:CREAM,ink=INK,muted=MUTED,accent=LABEL;
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.textBaseline='top';c.textAlign='left';
      drawMark(c,54,44,32);
      c.fillStyle=ink;c.font=`400 34px ${DISPLAY}`;c.fillText(section.toUpperCase(),138,38);
      c.fillStyle='#D8CBB6';c.fillRect(54,107,w-108,2);
      const rowHeight=Math.min(228,(h-180)/entries.length);
      entries.forEach((item,i)=>{
        const top=143+i*rowHeight;
        c.fillStyle=accent;c.font=`700 22px ${TEXT}`;c.fillText(String(i+1).padStart(2,'0'),56,top+9);
        c.fillStyle=ink;c.font=`400 ${entries.length>4?36:44}px ${DISPLAY}`;
        c.fillText(item.title,121,top,w-175);
        c.fillStyle=muted;c.font=`400 ${entries.length>4?26:29}px ${TEXT}`;
        const words=item.detail.split(' ');let line='',yy=top+(entries.length>4?49:63),lines=0;
        for(const word of words){const trial=line?line+' '+word:word;if(c.measureText(trial).width>w-182&&line){c.fillText(line,121,yy);yy+=36;line=word;lines++;if(lines>=2)break}else line=trial}
        if(lines<2)c.fillText(line,121,yy,w-182);
        if(i<entries.length-1){c.fillStyle='#D8CBB6';c.fillRect(121,top+rowHeight-20,w-180,1)}
      });
      c.fillStyle=muted;c.font=`500 17px ${MONO}`;c.fillText('GEEKING OUT  /  EST. 2007  /  NEW YORK CITY',54,h-42);
    });
  }
  function contentScreen(screen,section,entries,options){screen.material.map.dispose();screen.material.map=stationTexture(section,entries,options);screen.material.toneMapped=false;}
  // Painted lettering is integrated into the room, without separate black placards.
  function wallLetters(text,width,height,x,y,z,rotation=0,color=CREAM){
    const map=canvasTexture(1400,Math.round(1400*height/width),(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.font=`400 ${Math.round(h*.74)}px ${DISPLAY}`;c.fillStyle=color;c.fillText(text,w/2,h/2,w-22)});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.rotation.y=rotation;scene.add(mesh);return mesh;
  }
  // Coordinates are world-space: anchor is the sign face to project into the DOM;
  // position is a walkable ground point for nearby keyboard activation. Radius is
  // the proximity threshold in meters, not the projected link's visibility range.
  const stationLinks=[
    {id:'services',label:'View services',href:'/services/',anchor:new THREE.Vector3(-5.68,2.72,-6.1),position:new THREE.Vector3(-2.85,0,-5.8),radius:3.6},
    {id:'products',label:'View products',href:'/products/',anchor:new THREE.Vector3(3.4,2.38,-3.49),position:new THREE.Vector3(0,0,-2.7),radius:3.6},
    {id:'team',label:'Meet the team',href:'/team/',anchor:new THREE.Vector3(5.68,2.72,-6.1),position:new THREE.Vector3(2.85,0,-5.8),radius:3.6},
    {id:'desk-concierge',label:'Ask the desk assistant',href:'/concierge/',anchor:new THREE.Vector3(-.2,2.14,-14.02),position:new THREE.Vector3(0,0,-11.8),radius:2.4},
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
    c.fillStyle=CREAM;c.fillRect(0,0,w,h);
    c.textBaseline='top';c.fillStyle=LABEL;c.font=`700 32px ${MONO}`;c.fillText('CLIENT FEEDBACK',97,102);
    c.fillStyle='#D8CBB6';c.fillRect(97,168,w-194,2);
    const quote=QUOTES.find(item=>item.name==='John Vogel');
    const excerpt=quote.text.split('. ').find(sentence=>sentence.startsWith('He respects'))+'.';
    c.fillStyle=INK;c.font=`400 50px ${DISPLAY}`;
    const words=excerpt.split(' ');let line='',y=238;
    for(const word of words){const trial=line?line+' '+word:word;if(c.measureText(trial).width>w-214&&line){c.fillText(line,97,y);y+=74;line=word}else line=trial}
    c.fillText(line,97,y,w-214);
    c.fillStyle=INK;c.font=`700 27px ${TEXT}`;c.fillText(quote.name.toUpperCase(),97,638);
    c.fillStyle=MUTED;c.font=`500 22px ${TEXT}`;c.fillText('IT & PRODUCTION SUPPORT',97,685);
  });
  const feedbackFace=new THREE.Mesh(new THREE.PlaneGeometry(1.30,.79),new THREE.MeshBasicMaterial({map:feedbackMap,toneMapped:false}));feedbackFace.position.z=.055;feedback.add(feedbackFace);
  const indicator=new THREE.MeshBasicMaterial({color:ORANGE,toneMapped:false});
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
  const arcadeOrange=material(ORANGE,{roughness:.38,metalness:.24});
  const arcadePeach=material(PANEL,{roughness:.44,metalness:.18});
  const arcadeMarquee=material(PAPER,{roughness:.44,metalness:.12});
  const arcadeEdge=material('#414550',{roughness:.32,metalness:.7});
  const arcadeIndicator=new THREE.MeshStandardMaterial({color:ORANGE,emissive:ORANGE,emissiveIntensity:.38,roughness:.45});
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
    label(game,.62,.10,0,1.87,.273,{background:index===0?ORANGE:PANEL,color:INK},0,cabinet);
    shadow(x,ARCADE_NOOK.z,.95,1.15);
  }
  ARCADE_NOOK.cabinetXs.forEach(arcadeCabinet);
  const arcadeCenter=(ARCADE_NOOK.cabinetXs[0]+ARCADE_NOOK.cabinetXs[1])/2;
  roundedBox(1.89,.29,.065,arcadeCenter,2.145,ARCADE_NOOK.z-.19,arcadeMarquee,scene,.025);
  wallLetters('ARCADE',1.42,.205,arcadeCenter,2.145,ARCADE_NOOK.z-.151,0,INK);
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
    if(side<0)label('OUR PRODUCTS',1.65,.19,x,.75,z+.607,{width:1024,height:100,size:49,background:CREAM,color:INK});
    for(let i=0;i<3;i++)box(.28,.26,.26,x-.65+i*.5,.42,z,M.orange);
  }

  // Studio glass, open doorway, working desks, and the project board.
  for(const [x,w] of [[-4.8,4.4],[2.95,8.1]]){
    box(w,3.9,.018,x,1.95,-16,M.glass,scene,false);box(w,.07,.08,x,3.9,-16,M.metal);box(w,.09,.08,x,.06,-16,M.metal);
    for(let dx=-w/2;dx<=w/2;dx+=1.45)box(.045,3.9,.07,x+dx,1.95,-16,M.metal);
    box(w,.04,.07,x,2.4,-16,M.metal);
  }
  box(.055,3.9,.07,-2.65,1.95,-16,M.metal);box(.055,3.9,.07,-1.15,1.95,-16,M.metal);

  for(const x of [-5,2]){table(x,-18.2,2.5,1.15,.68);live.add(monitor(x,.77,-18.35,'code',0,1.1,.65).screen,live.code());laptop(x+.8,.76,-18.3,'loomino',-.3);plant(x-.9,-18.3,.35,.76);const seat=x<0?STANDING.coderA:STANDING.coderB;stool(seat.x,seat.z,.47);addCharacter(seat.x,seat.z,{who:x<0?'coderF':'coderM',habit:'sit',roams:true},Math.PI)}
  box(3.5,1.75,.08,3.8,2.1,-19.75,M.paper);
  const board=labelTexture('PLAN    BUILD    REVIEW    SHIP',{width:1024,height:512,size:47,background:CREAM,color:INK});
  const c=board.image.getContext('2d');
  c.fillStyle=CREAM;c.fillRect(0,0,1024,512);c.fillStyle=INK;c.font=`400 40px ${DISPLAY}`;c.textAlign='center';['PLAN','BUILD','REVIEW','SHIP'].forEach((t,i)=>{c.fillText(t,128+i*256,75);c.fillStyle='#D8CBB6';c.fillRect(254+i*256,100,2,350);for(let j=0;j<(i%2?2:3);j++){c.fillStyle=[ORANGE,'#F7C59E',PANEL][j%3];c.fillRect(42+i*256,130+j*96,166,73);c.fillStyle=INK;c.fillRect(62+i*256,151+j*96,112,4);c.fillRect(62+i*256,165+j*96,80,4)}c.fillStyle=INK});board.needsUpdate=true;
  const boardMesh=new THREE.Mesh(new THREE.PlaneGeometry(3.45,1.72),new THREE.MeshBasicMaterial({map:board}));boardMesh.position.set(3.8,2.1,-19.70);scene.add(boardMesh);
  // At the planning board, talking it through; and someone on a call by the glass.
  addCharacter(STANDING.planner.x,STANDING.planner.z,{who:'planner',habit:'talk',roams:true},-2.35);
  addCharacter(STANDING.producer.x,STANDING.producer.z,{who:'producer',habit:'call',holds:'phone',roams:true},Math.PI/2);
  const greeter=createHelper({low:mobile,facing:.12});greeter.group.position.set(STANDING.greeter.x,0,STANDING.greeter.z);scene.add(greeter.group);characters.push(greeter);

  for(const [x,z,s] of [[-6.3,-1.1,1.2],[6.3,-1.1,1.2],[-6.3,-13.3,1.3],[6.25,-14.7,1.3],[-6.3,-19,1.1],[.1,-19,1.1]])plant(x,z,s);
  // Peg shelving and books add workshop texture without loading external assets.
  for(const side of [-1,1])for(const z of [-6.1,-10.1]){
    for(const y of [1.25,3.85]){
      box(.38,.07,2.6,side*6.5,y,z,M.oak);
      for(let i=0;i<7;i++){const h=.20+random()*.19;box(.20,h,.07,side*6.5,y+.04+h/2,z-1+i*.25,[M.orange,M.paper,M.metal][i%3])}
    }
  }
  box(2.6,.008,1.05,0,.038,-.6,material(INK),scene,false);
  const matMark=new THREE.Mesh(new THREE.PlaneGeometry(1.24,.6),new THREE.MeshStandardMaterial({map:canvasTexture(496,240,(c,w,h)=>drawMark(c,0,0,h,{g:CREAM})),transparent:true,depthWrite:false,roughness:.95}));matMark.rotation.x=-Math.PI/2;matMark.position.set(0,.0435,-.6);matMark.renderOrder=1;scene.add(matMark);

  // The shop was built mesh by mesh; what never moves is drawn as one piece per material.
  const moving=new Set([...characters.map(c=>c.group),...arcadeTargets.map(t=>t.group),...live.targets.map(t=>t.group)]);
  mergeStatic(scene,object=>moving.has(object)||object===floor,new Set([shadowMat]));
  const schoolz=createSchoolz(scene,{live,low:mobile}),staffy=createStaffy(scene,{live,low:mobile}),cafe=createCafe(scene,{live,low:mobile,work:live.products(PRODUCTS)}),neighbors=[schoolz,staffy,cafe];
  for(const shop of neighbors){characters.push(...shop.characters);stationLinks.push(...shop.stations)}
  const city=createCity(scene,{low:mobile,shadowMaterial:shadowMat});
  // From another street a shop is behind its own building, with everything in it.
  for(const shop of neighbors)city.hide.add([shop.group,shop.front],{minX:shop===cafe?-31.2:shop===staffy?-17.6:7.2,maxX:shop===cafe?-17.6:shop===staffy?-7.2:17.3,minY:0,maxY:4.9,minZ:-15.4,maxZ:1.6});
  // The people outside the cafe. They have a round of their own, and advice for whoever asks (advice.js).
  const crowd=ADVISERS.filter(one=>one.stops&&(one.phone||!mobile)).map((one,i)=>{const person=character({who:one.who,habit:'sit',roams:true,low:mobile,outfit:one.outfit||{},seed:40+i*3});person.group.userData.street=true;person.group.position.set(one.stops[0].x,0,one.stops[0].z);scene.add(person.group);return [one.id,person,.92+i%4*.05]});
  const people=[...characters,...city.people,...crowd.map(([,person])=>person)].filter(person=>person.who),robots=characters.filter(person=>person.role==='robot');
  const goCar=createGoCar(scene,{low:mobile}),goBike=createGoBike(scene,{low:mobile});
  // Everyone has somewhere to be. Olivia and Joe keep to their side of the counter; the rest find their own way round the furniture.
  const by=who=>people.find(person=>person.who===who),movers=[['greeter',greeter,1.05],['olivia',counterGuide,.8],['producer',by('producer'),.85],['planner',by('planner'),1],['coderA',by('coderF'),1],['coderB',by('coderM'),.95],['schoolz',by('schoolz'),1],['staffy',by('staffy'),.95],['caller',by('walkerC'),.8],['shopper',by('walkerB'),1.02],...cafe.movers,...crowd].filter(([,person])=>person).map(([name,person,pace],i)=>{
    const olivia=name==='olivia'||name==='barista',foot=olivia?null:new THREE.Mesh(new THREE.PlaneGeometry(.9,.65).rotateX(-Math.PI/2),shadowMat);if(foot){foot.position.y=.013;foot.userData.street=true;scene.add(foot)}
    const round=(from,to)=>findPath(from,to,movers?.filter(other=>other.person!==person&&!other.routine.walking&&Math.hypot(other.routine.x-from.x,other.routine.z-from.z)<16).map(other=>personRect(other.routine,.28)));
    return {name,person,foot,here:null,wait:0,advice:adviceFrom(name),talking:false,routine:createRoutine({stops:ROUTINES[name],pace,seed:i*5+2,findPath:olivia?(from,to)=>[{x:to.x,z:to.z}]:round})};
  });
  function rounds(dt,paused,visitor,moved){
    for(const mover of movers){
      const {person,routine,foot}=mover,away=visitor?Math.hypot(visitor.x-routine.x,visitor.z-routine.z):99;
      if(!paused&&dt){
        const inWay=movers.filter(other=>other!==mover&&Math.abs(other.routine.x-routine.x)<2&&Math.abs(other.routine.z-routine.z)<2).map(other=>other.routine);if(away<2.5)inWay.push(visitor);
        // Someone who is being greeted, or spoken to at a robot's distance, stays to hear it out for a while.
        mover.wait=away<2.1&&!routine.walking?mover.wait+dt:Math.max(0,mover.wait-dt*.5);routine.update(dt,{inWay,toward:mover.talking?visitor:null,hold:mover.talking||Boolean(person.waving||person.robot?.waving)||(mover.wait>0&&mover.wait<14&&away<2.1)});
      }
      const place=person.group.position;place.x=routine.x;place.z=routine.z;if(foot){foot.position.set(routine.x,.013,routine.z);foot.visible=person.group.visible}
      if(person.role==='robot')person.facing=routine.heading;else{person.group.rotation.y=routine.heading;person.act(mover.talking&&routine.doing!=='sit'?'talk':routine.walking?'stand':routine.doing)}
      const area=zoneAt(place.x,place.z),room=area==='sidewalk'?null:area==='studio'?'store':area;if(mover.here!==room){mover.here=room;if(person.who){person.room=room;moved?.(person)}}
      person.pace=paused?0:routine.speed;
    }
  }
  rounds(0,true,null);let clock=null;

  return {
    // Light is captured once inside each shop and shared by everything that stands in it.
    rooms:[{name:'store',gain:1.2,position:new THREE.Vector3(0,2.2,-7.5),collect(add){for(const [key,mat] of Object.entries(M))if(!['glass','light'].includes(key))add(mat);const visit=object=>{if(object.userData.street||object.userData.room)return;const mat=object.material;if(object.isMesh&&mat&&!Array.isArray(mat)&&mat.isMeshStandardMaterial&&!mat.name.startsWith('City_')&&(!mat.transparent||mat.name.startsWith('Person_')))add(mat);object.children.forEach(visit)};visit(scene)}},...neighbors.map(shop=>shop.room)],
    loads:[...city.loads,...neighbors.map(shop=>shop.ready)],setNight(value){city.setNight(value);goCar.setNight(value);goBike.setNight(value);for(const shop of neighbors)shop.setNight(value)},
    city, floor, greeter, counterGuide, stationLinks, arcadeTargets, people, goCar, goBike, movers,
    /** The room taken up by everyone on their feet, except whoever is behind a counter. */
    get crowd(){return [...city.walkers,...movers.filter(mover=>mover.name!=='olivia'&&mover.name!=='barista'&&(mover.person===greeter||mover.person.bones)).map(mover=>personRect(mover.routine,.28))]},
    /** Called when someone has walked from one room's light into another's. */
    onRoom:null,
    /** Whoever the visitor is looking at, close enough to greet. */
    personOn:(ray,visitor)=>personOnRay(people,ray,visitor),
    /** The visitor waved: everyone near waves back, the nearest first. */
    hello(visitor){const near=[...people,...robots].map(person=>[person,Math.hypot(person.group.position.x-visitor.x,person.group.position.z-visitor.z)]).filter(([person,away])=>away<6.5&&!person.seated).sort((a,b)=>a[1]-b[1]).slice(0,4);near.forEach(([person],i)=>person.hello(.35+i*.28));return near.length},
    get screenTargets(){return live.targets},
    /** `visitor`: where they stand, or null while they are high above everyone. `inWay`: what the traffic must stop for. */
    update(time,paused,visitor,camera,inWay){
      const dt=clock===null?0:Math.min(.1,Math.max(0,time-clock));clock=time;rounds(dt,paused,visitor,this.onRoom);
      characters.forEach(person=>person.update(time,paused,person.pace||0,visitor));
      const seen=visitor||camera?.position;for(const [,person] of crowd){const at=person.group.position;person.group.visible=!seen||(Math.hypot(at.x-seen.x,at.z-seen.z)<58&&!city.hide.spot(at.x,at.z,.7,2));if(person.group.visible)person.update(time,paused,person.pace||0,visitor)}
      live.update(time,paused,visitor||camera?.position);
      for(const shop of neighbors)shop.update(time,paused);city.update(time,paused,camera,visitor,inWay);
    },
    setDemoPhase(phase){
      const old=automationScreen.material.map;automationScreen.material.map=screenTexture('automation',phase);old.dispose();
    },
  };
}
