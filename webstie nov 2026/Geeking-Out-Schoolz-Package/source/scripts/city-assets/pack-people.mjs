/**
 * People for the city, from Microsoft Rocketbox (MIT): realistic scanned-texture avatars and their motion clips.
 * node pack-people.mjs <folder holding rocketbox/Assets> <public/people>
 *
 * Each person becomes one small mesh on 60-odd joints with two surfaces: skin and clothes together, and hair cards.
 * Their body and head pictures are laid side by side in one picture, so a whole person is two draw calls. Shine comes
 * from the old specular maps, and where bare skin is (for a little light through it) rides along in the same picture.
 * The clips share one skeleton: rotations only, trimmed to loops that join up, so any clip plays on any person.
 */
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'; import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js';
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt, resample, prune, weld } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const [,, FROM, OUT] = process.argv, ASSETS = path.join(FROM, 'Assets'); fs.mkdirSync(OUT, { recursive: true }); await MeshoptEncoder.ready;
export const CAST = {
  coderM: ['Adults/Male_Adult_04', 'm006'], coderF: ['Adults/Female_Adult_09', 'f009'], planner: ['Adults/Female_Adult_11', 'f011'], producer: ['Adults/Male_Adult_08', 'm014'],
  schoolz: ['Adults/Female_Adult_14', 'f017'], staffy: ['Adults/Male_Adult_09', 'm017'],
  walkerA: ['Professions/Business_Female_01', 'f014'], walkerB: ['Adults/Male_Adult_12', 'm007'], walkerC: ['Adults/Male_Adult_03', 'm004'], walkerD: ['Adults/Female_Adult_06', 'f202'], walkerE: ['Professions/Business_Male_02', 'm008'], courier: ['Professions/Delivery_Male_01', 'm112'],
};
// clip: [file, folder, frames a second, longest loop in seconds]
const CLIPS = {
  fWalk: ['f_walk_neutral_01', 'xy', 30], fStride: ['f_walk_self-assured', 'xy', 30], mWalk: ['m_walk_neutral_01', 'xy', 30],
  fIdle: ['f_idle_neutral_02', 'static', 15, 12], fRest: ['f_idle_neutral_09', 'static', 15, 12], mIdle: ['m_idle_neutral_01', 'static', 15, 12], mRest: ['m_idle_neutral_02', 'static', 15, 16],
  fWave: ['f_wave_01', 'static', 20], mWave: ['m_wave_01', 'static', 20], fSit: ['f_sit_table_idle_neutral_02', 'static', 15, 14], mSit: ['m_sit_table_idle_neutral_02', 'static', 15, 14],
  fTalk: ['f_gestic_talk_neutral_01', 'static', 15, 14], mTalk: ['m_gestic_talk_neutral_01', 'static', 15, 14], mCall: ['m_cell_phone_talk_01', 'static', 15, 12],
};
// Of the 27 bones of a face, the ones that blink, look and smile. The rest are folded into the head.
const FACE = /Eye|Mouth|Lip|Jaw|Cheek|Nose|Masseter|Caninus|Tongue|brow/i, KEPT_FACE = /_(L|R)Eye$|EyeBlink|MouthCorner|InnerEyebrow/;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
THREE.TextureLoader.prototype.load = () => new THREE.Texture(); // the pictures are read below, not by the FBX reader
const readFbx = file => { const b = fs.readFileSync(file); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); };
const readTga = file => { const b = fs.readFileSync(file), t = new TGALoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); return sharp(Buffer.from(t.data), { raw: { width: t.width, height: t.height, channels: 4 } }); };
const kb = file => Math.round(fs.statSync(file).size / 1024); let rest = null;

async function person(id, [folder, code]) {
  const dir = path.join(ASSETS, 'Avatars', folder), group = readFbx(path.join(dir, 'Export', `${path.basename(folder)}.fbx`)); group.updateMatrixWorld(true);
  const mesh = group.getObjectByProperty('isSkinnedMesh', true), g = mesh.geometry, bones = mesh.skeleton.bones, materials = [mesh.material].flat();
  const all = []; group.traverse(o => { if (o.isBone && !/Nub$/.test(o.name)) all.push(o); }); // the root carries no skin of its own, but the clips move it
  const keep = all.filter(b => !FACE.test(b.name) || KEPT_FACE.test(b.name)), slot = bones.map(b => { let k = b; while (!keep.includes(k)) k = k.parent; return keep.indexOf(k); });
  // Skin the vertices once at rest, in meters: the pose the joints stand in is the pose the mesh is bound in.
  const matrices = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix)), v = new THREE.Vector3(), n = new THREE.Vector3(), sum = new THREE.Vector3(), nsum = new THREE.Vector3(), t = new THREE.Vector3();
  const parts = { body: [], hair: [] }, box = new THREE.Box3();
  for (const range of g.groups) {
    const name = materials[range.materialIndex].name, half = /head/i.test(name) ? .5 : 0, part = /opacity/i.test(name) ? 'hair' : 'body';
    for (let i = range.start; i < range.start + range.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i); n.fromBufferAttribute(g.attributes.normal, i); sum.set(0, 0, 0); nsum.set(0, 0, 0); const weights = new Map();
      for (let k = 0; k < 4; k++) { const w = g.attributes.skinWeight.getComponent(i, k); if (!w) continue; const j = g.attributes.skinIndex.getComponent(i, k); sum.addScaledVector(t.copy(v).applyMatrix4(matrices[j]), w); nsum.addScaledVector(t.copy(n).transformDirection(matrices[j]), w); weights.set(slot[j], (weights.get(slot[j]) || 0) + w); }
      nsum.normalize(); sum.multiplyScalar(.01); box.expandByPoint(sum); const list = [...weights].sort((a, b) => b[1] - a[1]), total = list.reduce((s, x) => s + x[1], 0); while (list.length < 4) list.push([0, 0]);
      const U = Math.min(1, Math.max(0, g.attributes.uv.getX(i))), V = 1 - Math.min(1, Math.max(0, g.attributes.uv.getY(i)));
      parts[part].push({ p: sum.toArray(), n: nsum.toArray(), uv: part === 'hair' ? [U, V] : [half + U / 2, V], j: list.map(x => x[0]), w: list.map(x => x[1] / total) });
    }
  }
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(), nodes = keep.map(b => doc.createNode(b.name)), m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), inverse = [];
  keep.forEach((b, i) => { const parent = keep.indexOf(b.parent); m.copy(b.matrixWorld); if (parent >= 0) m.premultiply(keep[parent].matrixWorld.clone().invert()); m.decompose(p, q, s); nodes[i].setTranslation(p.multiplyScalar(.01).toArray()).setRotation(q.toArray()); if (parent >= 0) nodes[parent].addChild(nodes[i]); b.matrixWorld.decompose(p, q, s); inverse.push(...new THREE.Matrix4().compose(p.multiplyScalar(.01), q, new THREE.Vector3(1, 1, 1)).invert().elements); });
  if (!rest) rest = {}; rest[code[0]] ||= keep.map(b => b.name);
  const skin = doc.createSkin().setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(new Float32Array(inverse)).setBuffer(buffer)); nodes.forEach(node => skin.addJoint(node)); skin.setSkeleton(nodes[0]);
  const out = doc.createMesh(id);
  for (const [part, list] of Object.entries(parts)) { if (!list.length) continue; const at = (type, key, A = Float32Array) => doc.createAccessor().setType(type).setArray(new A(list.flatMap(x => x[key]))).setBuffer(buffer); out.addPrimitive(doc.createPrimitive().setMaterial(doc.createMaterial(part)).setAttribute('POSITION', at('VEC3', 'p')).setAttribute('NORMAL', at('VEC3', 'n')).setAttribute('TEXCOORD_0', at('VEC2', 'uv')).setAttribute('JOINTS_0', at('VEC4', 'j', Uint8Array)).setAttribute('WEIGHTS_0', at('VEC4', 'w'))); }
  scene.addChild(nodes[0]); scene.addChild(doc.createNode(id).setMesh(out).setSkin(skin));
  doc.setLogger({ debug() {}, info() {}, warn: console.warn, error: console.error }); await doc.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const file = path.join(OUT, `${id}.glb`); await io.write(file, doc);

  // Pictures: body on the left, head on the right.
  const tex = kind => ['body', 'head'].map(which => path.join(dir, 'Textures', `${code}_${which}_${kind}.tga`));
  const beside = async (kind, size, background) => { const [a, b] = await Promise.all(tex(kind).map(f => readTga(f).removeAlpha().resize(size, size, { kernel: 'lanczos3' }).png().toBuffer())); return sharp({ create: { width: size * 2, height: size, channels: 3, background } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: size, top: 0 }]).png().toBuffer(); };
  const sizes = {}, save = async (name, image, options) => { const f = path.join(OUT, `${id}-${name}.webp`); await image.webp({ effort: 6, ...options }).toFile(f); sizes[name] = kb(f); };
  const color = await beside('color', 1024, '#000'), normal = await beside('normal', 1024, '#8080ff'), spec = await beside('specular', 512, '#000');
  await save('color', sharp(color), { quality: 84, smartSubsample: true }); await save('color-low', sharp(color).resize(1024, 512), { quality: 80 });
  await save('normal', sharp(normal).resize(1536, 768), { quality: 80 }); await save('normal-low', sharp(normal).resize(768, 384), { quality: 76 });
  // Green: roughness, from the specular map. Blue: bare skin, told by its colour.
  const small = await sharp(color).resize(1024, 512).removeAlpha().raw().toBuffer(), shine = await sharp(spec).removeAlpha().raw().toBuffer(), mixed = Buffer.alloc(1024 * 512 * 3);
  for (let i = 0; i < 1024 * 512; i++) { const [r, G, b] = [small[i * 3], small[i * 3 + 1], small[i * 3 + 2]], sp = shine[i * 3] / 255, head = i % 1024 >= 512, max = Math.max(r, G, b), warm = r > G && G >= b * .92 && (r - b) / (max + 1) > .22 && (r - b) / (max + 1) < .72 && max > (head ? 58 : 96); mixed[i * 3] = 255; mixed[i * 3 + 1] = Math.round(255 * Math.min(.95, Math.max(.44, warm ? .74 - sp * .75 : .92 - sp * 1.1))); mixed[i * 3 + 2] = warm && (head || sp > .03) ? 255 : 0;
    const eyeX = (i % 1024 - 512) / 512 - .262, eyeY = Math.floor(i / 1024) / 512 - .93; if (eyeX * eyeX + eyeY * eyeY < .0064) { mixed[i * 3 + 1] = 26; mixed[i * 3 + 2] = 0; } } // the eyeball sits in the same corner of every head: wet, so it catches the light
  await save('surface', sharp(mixed, { raw: { width: 1024, height: 512, channels: 3 } }).blur(1.1).resize(512, 256), { quality: 82 });
  // Hair: the empty part of the picture takes the colour of the nearest hair, so no light fringe shows where a strand ends.
  const opacity = path.join(dir, 'Textures', `${code}_opacity_color.tga`); if (parts.hair.length && fs.existsSync(opacity)) {
    const S = 1024, hair = await readTga(opacity).resize(S, S).raw().toBuffer(), solid = Buffer.alloc(S * S * 4); for (let i = 0; i < S * S * 4; i += 4) if (hair[i + 3] > 150) hair.copy(solid, i, i, i + 4);
    let filled = await sharp(solid, { raw: { width: S, height: S, channels: 4 } }).png().toBuffer(); const layers = []; for (const blur of [2, 5, 12, 30, 80]) { const l = await sharp(solid, { raw: { width: S, height: S, channels: 4 } }).blur(blur).raw().toBuffer(); for (let i = 3; i < l.length; i += 4) l[i] = l[i] > 2 ? 255 : 0; layers.unshift({ input: l, raw: { width: S, height: S, channels: 4 } }); }
    const mean = [0, 0, 0]; let count = 0; for (let i = 0; i < solid.length; i += 4) if (solid[i + 3]) { count++; for (let c = 0; c < 3; c++) mean[c] += solid[i + c]; }
    const rgb = await sharp({ create: { width: S, height: S, channels: 3, background: { r: mean[0] / count | 0, g: mean[1] / count | 0, b: mean[2] / count | 0 } } }).composite([...layers, { input: filled }]).removeAlpha().raw().toBuffer(), whole = Buffer.alloc(S * S * 4); for (let i = 0; i < S * S; i++) { rgb.copy(whole, i * 4, i * 3, i * 3 + 3); whole[i * 4 + 3] = Math.max(2, hair[i * 4 + 3]); } // never quite 0: the encoder throws away colour it thinks nobody sees
    const sheet = () => sharp(whole, { raw: { width: S, height: S, channels: 4 } }); await save('hair', sheet(), { quality: 78, alphaQuality: 70, exact: true }); await save('hair-low', sheet().resize(512, 512), { quality: 74, alphaQuality: 65, exact: true });
  }
  console.log(id.padEnd(9), code, 'height', box.max.y.toFixed(3), 'tris', parts.body.length / 3 | 0, '+', parts.hair.length / 3 | 0, 'joints', keep.length, 'mesh', kb(file), 'KB', JSON.stringify(sizes));
  return { height: +box.max.y.toFixed(3), hair: parts.hair.length > 0 };
}

async function motion(sex) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(), names = rest[sex], nodes = new Map(names.map(name => [name, doc.createNode(name)])), about = {}; scene.addChild(nodes.get('Bip01'));
  const euler = new THREE.Euler();
  for (const [id, [file, folder, fps, longest]] of Object.entries(CLIPS)) {
    if (id[0] !== sex) continue; const group = readFbx(path.join(ASSETS, 'Animations', `all_animations_max_motextr_${folder}`, `${file}.max.fbx`)), clip = group.animations[0], bones = new Map(); group.traverse(o => { if (o.isBone && !bones.has(o.name)) bones.set(o.name, o); });
    if (bones.size && !nodes.get('done')) for (const name of names) { const parent = bones.get(name)?.parent?.name; if (parent && nodes.has(parent) && !nodes.get(name).listParents().some(x => x.propertyType === 'Node')) nodes.get(parent).addChild(nodes.get(name)); }
    const track = (name, kind) => clip.tracks.find(x => x.name === `${name}.${kind}`), moving = names.filter(name => track(name, 'quaternion')), frames = Math.max(2, Math.round(clip.duration * 30) + 1), q = new THREE.Quaternion();
    const poses = moving.map(name => { const f = track(name, 'quaternion').createInterpolant(new Float32Array(4)); return Array.from({ length: frames }, (_, i) => new THREE.Quaternion().fromArray(f.evaluate(Math.min(clip.duration, i / 30)))); });
    const drift = names.map(name => { const x = track(name, 'position'); if (!x || name === 'Bip01') return 0; let d = 0; for (let i = 3; i < x.values.length; i++) d = Math.max(d, Math.abs(x.values[i] - x.values[i % 3])); return d; }), loose = names.filter((_, i) => drift[i] > .15).map((name) => `${name.replace('Bip01_', '')}:${drift[names.indexOf(name)].toFixed(1)}`);
    // A long clip is cut to the stretch whose ends match best, and its last half second leans into its first.
    let a = 0, b = frames - 1, blend = 0; if (longest && clip.duration > longest) { let best = 1e9; blend = 15; for (let i = 0; i < frames - 240; i += 3) for (let j = i + Math.round(longest * 21); j < Math.min(frames - 1, i + longest * 30); j += 3) { let d = 0; for (const pose of poses) d += 1 - Math.abs(pose[i].dot(pose[j])); if (d < best) { best = d; a = i; b = j; } } }
    const root = track('Bip01', 'position'), at = root.createInterpolant(new Float32Array(3)), first = [...at.evaluate(a / 30)], last = [...at.evaluate(b / 30)], stride = folder === 'xy' ? (last[2] - first[2]) / 100 : 0, step = 30 / fps, count = Math.round((b - a) / step), times = new Float32Array(count + 1).map((_, i) => i / fps), animation = doc.createAnimation(id), input = doc.createAccessor().setType('SCALAR').setArray(times).setBuffer(buffer);
    const sample = i => { const f = Math.min(b, a + i * step); return f; }, blendAt = f => blend ? Math.max(0, (f - (b - blend)) / blend) : 0;
    moving.forEach((name, k) => { const values = new Float32Array((count + 1) * 4); for (let i = 0; i <= count; i++) { const f = sample(i), w = blendAt(f); q.copy(poses[k][Math.round(f)]); if (w > 0) q.slerp(poses[k][Math.max(0, Math.round(f) - (b - a))] || poses[k][a], w * w * (3 - 2 * w)); if (i === count && longest) q.copy(poses[k][a]); if (i && q.dot(new THREE.Quaternion().fromArray(values, i * 4 - 4)) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(values, i * 4); } const sampler = doc.createAnimationSampler().setInput(input).setOutput(doc.createAccessor().setType('VEC4').setArray(values).setBuffer(buffer)).setInterpolation('LINEAR'); animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes.get(name)).setTargetPath('rotation').setSampler(sampler)); });
    for (const name of names) { // hips and collarbones slide a little as well as turn
      const x = track(name, 'position'); if (!x || name === 'Bip01' || FACE.test(name) || drift[names.indexOf(name)] < .25) continue; const f = x.createInterpolant(new Float32Array(3)), values = new Float32Array((count + 1) * 3), start = [...f.evaluate(a / 30)];
      for (let i = 0; i <= count; i++) { const at = sample(i), w = blendAt(at), v = f.evaluate(at / 30); for (let c = 0; c < 3; c++) values[i * 3 + c] = (v[c] + (start[c] - v[c]) * w) / 100; }
      const sampler = doc.createAnimationSampler().setInput(input).setOutput(doc.createAccessor().setType('VEC3').setArray(values).setBuffer(buffer)).setInterpolation('LINEAR'); animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes.get(name)).setTargetPath('translation').setSampler(sampler));
    }
    // The root only rides up and down (and sways): forward travel is the city's business.
    const values = new Float32Array((count + 1) * 3); for (let i = 0; i <= count; i++) { const f = sample(i), w = blendAt(f), x = [...at.evaluate(f / 30)], start = at.evaluate(a / 30); for (let c = 0; c < 3; c++) { let value = x[c]; if (stride && c === 2) value -= stride * 100 * (f - a) / (b - a); else if (w) value += (start[c] - value) * w; values[i * 3 + c] = value / 100; } }
    const sampler = doc.createAnimationSampler().setInput(input).setOutput(doc.createAccessor().setType('VEC3').setArray(values).setBuffer(buffer)).setInterpolation('LINEAR'); animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes.get('Bip01')).setTargetPath('translation').setSampler(sampler));
    const swing = name => { const k = moving.indexOf(name); if (k < 0) return 0; let d = 0; for (const pose of poses[k]) d = Math.max(d, pose.angleTo(poses[k][0])); return +d.toFixed(2); };
    about[id] = { seconds: +(count / fps).toFixed(3), ...(stride ? { stride: +stride.toFixed(3) } : {}) }; console.log(id.padEnd(8), 'of', clip.duration.toFixed(1), 's →', (a / 30).toFixed(1), '–', (b / 30).toFixed(1), JSON.stringify(about[id]), 'blink', swing('Bip01_LEyeBlinkTop'), 'mouth', swing('Bip01_LMouthCorner'), loose.length ? `positions that move: ${loose.slice(0, 8).join(' ')}` : '');
  }
  doc.setLogger({ debug() {}, info() {}, warn: console.warn, error: console.error }); await doc.transform(resample(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' })); const file = path.join(OUT, `motion-${sex}.glb`); await io.write(file, doc); console.log(`motion-${sex}`, kb(file), 'KB'); return about;
}

const index = {}, cast = Object.entries(CAST); for (let i = 0; i < cast.length; i += 4) await Promise.all(cast.slice(i, i + 4).map(async ([id, entry]) => { index[id] = null; index[id] = { sex: entry[1][0], ...(await person(id, entry)) }; }));
const clips = { ...(await motion('f')), ...(await motion('m')) }; fs.writeFileSync(path.join(OUT, 'people.json'), JSON.stringify({ people: index, clips }));
const total = fs.readdirSync(OUT).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0); console.log('all', (total / 1e6).toFixed(2), 'MB');
