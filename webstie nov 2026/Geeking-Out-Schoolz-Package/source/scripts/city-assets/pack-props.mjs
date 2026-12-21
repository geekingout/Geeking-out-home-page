// Picks the parts we use, simplifies, shrinks textures to WebP, and packs one file.
import fs from 'node:fs'; import path from 'node:path';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, flatten, join, mergeDocuments, unpartition, meshopt, transformMesh, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp';
const [,,SRC,OUT]=process.argv; await MeshoptSimplifier.ready; await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
// name: [folder, parts to keep (regex), triangle ratio, texture size]
const props={
  hydrant:['fire_hydrant',/_aged$/,.16,512,/chain/], lamp:['street_lamp_01',/./,.35,512], can:['metal_trash_can',/^metal_trash_can(_handle_(left|right))?$/,.55,512],
  bag:['trashbag',/./,.6,512], ac:['exterior_aircon_unit',/^exterior_aircon_unit$/,.3,512], manhole:['water_manhole_cover',/./,.25,512], utility:['utility_box_02',/./,.4,512],
  cafe:['outdoor_table_chair_set_01',/./,.6,512], board:['standing_chalkboard_01',/./,.8,512], tarpcar:['covered_car',/./,.8,1024], shrub:['shrub_03',/./,1,512],
  planter:['planter_box_01',/./,.5,512], houseplant:['potted_plant_02',/pot$|leaves$/,.6,512], bench:['modular_street_seating',/^(crossbar|legs_single|legs_double|back_support_[lr]|arm_rest_01|arm_rest_02|seat|seat_back)$/,.5,512],
  barrier:['concrete_road_barrier_02',/./,.12,512], escape:['modular_fire_escape',/./,.8,1024],
};
const only=process.argv[4]?.split(',');
const doc=new Document();
for(const [name,[folder,keep,ratio,size,drop]] of Object.entries(props)){
  if(only&&!only.includes(name))continue;
  const src=await io.read(path.join(SRC,folder,folder+'.gltf'));
  for(const node of src.getRoot().listNodes())if(node.getMesh()&&(!keep.test(node.getName())||drop?.test(node.getName())))node.setMesh(null);
  await src.transform(prune(),flatten(),dedup(),join({keepNamed:name==='escape'}),weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:.012}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[size,size],quality:80}),prune());
  const scene=src.getRoot().listScenes()[0],wrap=src.createNode('prop_'+name);
  for(const child of scene.listChildren()){scene.removeChild(child);wrap.addChild(child)} scene.addChild(wrap);
  let tris=0;for(const m of src.getRoot().listMeshes())for(const p of m.listPrimitives())tris+=p.getIndices().getCount()/3;
  console.log(name.padEnd(11),Math.round(tris),'tris',src.getRoot().listMeshes().length,'meshes');
  mergeDocuments(doc,src);
}
const root=doc.getRoot(),main=root.listScenes()[0];for(const s of root.listScenes().slice(1)){for(const c of s.listChildren())main.addChild(c);s.dispose()}
await doc.transform(unpartition(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'high'}));
await io.write(OUT,doc);console.log(OUT,(fs.statSync(OUT).size/1e6).toFixed(2),'MB');
