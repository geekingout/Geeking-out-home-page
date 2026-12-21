import fs from 'node:fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, flatten, join, meshopt, dequantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp';
const [,,SRC,OUT]=process.argv; await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(SRC);const r=d.getRoot();
console.log('materials',r.listMaterials().map(m=>m.getName()+':'+[m.getBaseColorTexture(),m.getNormalTexture(),m.getEmissiveTexture()].map(t=>t?.getURI()||'-').join('|')).join('\n  '));
console.log('nodes',r.listNodes().filter(n=>n.getMesh()).map(n=>n.getName()).join(' '));
// No Khronos marks: the plate, the steering emblem and anything drawn with the logo texture.
const logo=m=>[m.getBaseColorTexture(),m.getEmissiveTexture()].some(t=>t&&/Khronos/i.test(t.getURI()+t.getName()));
for(const n of r.listNodes()){const m=n.getMesh();if(!m)continue;if(/Wipers$|Emblem|Pedal|License|Hardware|Underside|FloormatLogo/i.test(n.getName())){n.setMesh(null);continue}for(const p of m.listPrimitives()){const mat=p.getMaterial();if(mat&&(logo(mat)||/License|Khronos|Logo/i.test(mat.getName())))m.removePrimitive(p)}}
for(const m of r.listMaterials())if(logo(m)){m.setBaseColorTexture(null);m.setEmissiveTexture(null)}
for(const e of r.listExtensionsUsed())if(/variants|iridescence|transmission|volume/i.test(e.extensionName))e.dispose();
await d.transform(prune(),flatten(),dedup(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.42,error:.004}),join(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:78}),prune());
let tris=0;for(const m of r.listMeshes())for(const p of m.listPrimitives())tris+=p.getIndices().getCount()/3;console.log('tris',tris,'meshes',r.listMeshes().length,'textures',r.listTextures().map(t=>t.getURI()||t.getName()));
await d.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(OUT,d);console.log((fs.statSync(OUT).size/1e6).toFixed(2),'MB');
