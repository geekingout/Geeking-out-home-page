import * as THREE from 'three';

const loader=new THREE.TextureLoader();
const surfaces=new Map();
let ready;
const ids=['brick_wall_001','wood_floor','concrete_pavement'];

export function preloadRealMaterials(){
  if(!ready)ready=Promise.all(ids.map(async id=>{
    const maps=await Promise.all(['color','normal','roughness'].map(channel=>loader.loadAsync(`/pbr/${id}-${channel}.webp`)));
    maps.forEach((texture,index)=>{texture.colorSpace=index===0?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=8;});
    surfaces.set(id,{map:maps[0],normalMap:maps[1],roughnessMap:maps[2]});
  }));
  return ready;
}

export function applyRealMaterials(scene){
  const visited=new Set(),oldTextures=new Set();
  const rules={
    Store_brick:{id:'brick_wall_001',repeat:[14.5/1.2,10/1.2],normal:.65},
    Store_interiorBrick:{id:'brick_wall_001',repeat:[20.4/1.2,4.6/1.2],normal:.65},
    Store_floor:{id:'wood_floor',repeat:[14/1.7,20/1.7],normal:.35},
    Store_wood:{id:'wood_floor',repeat:[1.4,.7],normal:.25},
    Store_oak:{id:'wood_floor',repeat:[1.1,.6],normal:.25},
    Store_pavement:{id:'concrete_pavement',repeat:[48/3.6,13/3.6],normal:.5},
  };
  scene.traverse(object=>{
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(!material||visited.has(material))continue;
      if(material.name==='Store_cream'){material.color.set('#69635e');material.needsUpdate=true;}
      if(material.name==='Store_ceiling'){material.color.set('#4c4a48');material.needsUpdate=true;}
      if(material.name==='Store_paper'){material.color.set('#b39a71');material.needsUpdate=true;}
      if(material.name==='Store_light'){material.color.set('#f6c17c');material.needsUpdate=true;}
      // A material can also carry its own rule (street facades sized per
      // building); those keep their tint, which multiplies the brick color.
      const own=material.userData?.real,rule=rules[material.name]||own,source=rule&&surfaces.get(rule.id);if(!source)continue;
      visited.add(material);
      for(const key of ['map','normalMap','roughnessMap','bumpMap'])if(material[key])oldTextures.add(material[key]);
      for(const [key,value] of Object.entries(source)){const texture=value.clone();texture.repeat.set(...rule.repeat);material[key]=texture;}
      material.bumpMap=null;material.normalScale.setScalar(rule.normal);if(!own)material.color.set('#ffffff');material.needsUpdate=true;
    }
  });
  oldTextures.forEach(texture=>texture.dispose());
  return visited.size;
}
