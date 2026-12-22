import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK, ORANGE, PAPER, drawMark, markWidth } from './brand.js';

/**
 * What every robot in Gohattan is made of, so the visitor's own robot, the door greeter and
 * Olivia read as one family: soft moulded shells, painted and lacquered, with dark rubber where
 * something bends. The face is always light, with open eyes and a smile. No dark visor, no lenses,
 * no sharp edges and nothing that could pass for a weapon: these are company, not machinery.
 */
export const SHELL = '#F1E8D8', GRAPHITE = '#2b2a2d', STONE = '#b9b1a4';

let detail = 1; const cuts = n => Math.max(6, Math.round(n * detail));
/** How finely everything after this is cut: 1 for something held up to the eye, less for a phone. */
export const setDetail = value => { detail = value; };
const power = (value, exponent) => Math.sign(value) * Math.abs(value) ** exponent;

/** A pillow: between a ball (soft = 1) and a box (soft near 0). Normals are exact, so highlights slide over it like paint. */
export function pillow(rx, ry, rz, soft = .6, { around = 32, up = 20, taper = 0, softUp = soft } = {}) {
  const position = [], normal = [], uv = [], index = [], n = new THREE.Vector3(); around = cuts(around); up = cuts(up);
  for (let j = 0; j <= up; j++) for (let i = 0; i <= around; i++) {
    const v = (j / up - .5) * Math.PI, u = i / around * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v), cu = Math.cos(u), su = Math.sin(u), y = power(sv, softUp), waist = 1 + taper * y;
    position.push(rx * power(cv, softUp) * power(cu, soft) * waist, ry * y, rz * power(cv, softUp) * power(su, soft) * waist);
    n.set(power(cv, 2 - softUp) * power(cu, 2 - soft) / rx, power(sv, 2 - softUp) / ry - taper * .5 / ry * cv, power(cv, 2 - softUp) * power(su, 2 - soft) / rz).normalize(); normal.push(n.x, n.y, n.z);
    uv.push(i / around * 2, j / up);
  }
  for (let j = 0; j < up; j++) for (let i = 0; i < around; i++) { const a = j * (around + 1) + i, b = a + around + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g;
}

/** A turned part from a few [radius, height] points, smoothed. */
export function turned(points, { around = 26, along = 18, sharp = false } = {}) {
  if (points[0][1] > points[points.length - 1][1]) points = [...points].reverse(); // the lathe wants to be fed from the bottom up, or the part comes out inside out
  const path = points.map(([r, y]) => new THREE.Vector2(Math.max(r, .0001), y));
  return new THREE.LatheGeometry(sharp ? path : new THREE.SplineCurve(path).getPoints(cuts(along)).map(p => p.set(Math.max(p.x, .0001), p.y)), cuts(around));
}
export const ball = (r, rows = 14) => new THREE.SphereGeometry(r, cuts(rows + 6), cuts(rows));
export const ring = (r, tube, around = 32) => new THREE.TorusGeometry(r, tube, 8, cuts(around));
/** A coin lying on its side, facing +X, with a rolled edge. */
export const disc = (r, depth, around = 30) => turned([[0, -depth / 2], [r * .8, -depth / 2], [r * .96, -depth * .38], [r, 0], [r * .96, depth * .38], [r * .8, depth / 2], [0, depth / 2]], { around, along: 16 }).rotateZ(-Math.PI / 2);

/** Fine mottling for the lacquer: a perfectly even gloss is what gives a computer drawing away. */
let grain = null;
function lacquerGrain() {
  if (grain) return grain; const size = 128, data = new Uint8Array(size * size * 4); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const lattice = [8, 24, 64].map(cells => ({ cells, v: Float32Array.from({ length: cells * cells }, rnd) }));
  const at = ({ cells, v }, x, y) => { const X = x / size * cells, Y = y / size * cells, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), p = (a, b) => v[(b % cells) * cells + a % cells]; return (p(i, j) * (1 - s) + p(i + 1, j) * s) * (1 - t) + (p(i, j + 1) * (1 - s) + p(i + 1, j + 1) * s) * t; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const n = at(lattice[0], x, y) * .5 + at(lattice[1], x, y) * .3 + at(lattice[2], x, y) * .2, k = (y * size + x) * 4; data[k] = 255; data[k + 1] = 150 + n * 105; data[k + 2] = 0; data[k + 3] = 255; }
  grain = new THREE.DataTexture(data, size, size); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.needsUpdate = true; return grain;
}

export function robotMaterials(name) {
  const make = (id, Type, options) => { const m = new Type(options); m.name = `${name}_${id}`; return m; };
  return {
    shell: make('shell', THREE.MeshPhysicalMaterial, { color: '#ffffff', vertexColors: true, roughness: .46, roughnessMap: lacquerGrain(), metalness: 0, clearcoat: .55, clearcoatRoughness: .16 }),
    rubber: make('rubber', THREE.MeshStandardMaterial, { color: '#ffffff', vertexColors: true, roughness: .72 }),
    metal: make('metal', THREE.MeshStandardMaterial, { color: '#ffffff', vertexColors: true, roughness: .3, metalness: .9 }),
    // The face is lit from behind like a lampshade, so it stays bright and readable at night.
    face: make('face', THREE.MeshPhysicalMaterial, { color: PAPER, emissive: '#fff1d8', emissiveIntensity: .34, roughness: .5, clearcoat: 1, clearcoatRoughness: .07 }),
    ink: make('ink', THREE.MeshPhysicalMaterial, { color: '#1d1713', roughness: .28, clearcoat: 1, clearcoatRoughness: .1 }),
    glow: make('glow', THREE.MeshStandardMaterial, { color: '#ffb27a', emissive: ORANGE, emissiveIntensity: 1.1, roughness: .5 }),
  };
}

/** The GO mark as a decal. */
export function markDecal({ g = INK, o = ORANGE } = {}) {
  if (typeof document === 'undefined') return null; const h = 150, pad = 20, canvas = document.createElement('canvas'); canvas.width = Math.ceil(markWidth(h) + pad * 2); canvas.height = h + pad * 2;
  drawMark(canvas.getContext('2d'), pad, pad, h, { g, o }); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.userData = { aspect: canvas.width / canvas.height }; return map;
}

/**
 * Collects parts and turns them into one mesh per material. With bones, every part follows its
 * own bone rigidly, so a whole robot with thirty joints is still only a handful of draw calls.
 * A part's `region` splits it off into meshes of its own, so that region can be hidden alone.
 */
export function assemble({ materials, bones = null, name }) {
  const lists = new Map(), order = bones ? Object.values(bones) : null, color = new THREE.Color();
  return {
    add(geometry, material, { bone, region = '', at = [0, 0, 0], turn = [0, 0, 0], scale = 1, tint = '#ffffff' } = {}) {
      const g = geometry.clone(), s = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale);
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), s));
      for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
      const count = g.attributes.position.count; color.set(tint); const tints = new Float32Array(count * 3); for (let i = 0; i < count; i++) color.toArray(tints, i * 3); g.setAttribute('color', new THREE.BufferAttribute(tints, 3));
      if (bones) { const index = order.indexOf(bones[bone]); if (index < 0) throw new Error(`No bone ${bone}`); const joints = new Uint16Array(count * 4), weights = new Float32Array(count * 4); for (let i = 0; i < count; i++) { joints[i * 4] = index; weights[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4)); }
      const key = `${region}|${material}`; if (!lists.has(key)) lists.set(key, []); lists.get(key).push(g);
    },
    /**
     * Bones are bound where they stand now. `shadow` adds one mesh of everything that is never
     * drawn and only casts, so a hidden region still has its shadow on the ground.
     */
    finish(parent, { shadow = false } = {}) {
      const skeleton = bones ? new THREE.Skeleton(order) : null, meshes = [], all = [];
      const make = (geometry, material, id) => { const mesh = bones ? new THREE.SkinnedMesh(geometry, material) : new THREE.Mesh(geometry, material); mesh.name = `${name}_${id}`; if (bones) { mesh.frustumCulled = false; mesh.bind(skeleton, new THREE.Matrix4()); } parent.add(mesh); return mesh; };
      for (const [key, list] of lists) {
        const [region, material] = key.split('|'), geometry = mergeGeometries(list), mesh = make(geometry, materials[material], `${region || 'all'}_${material}`); mesh.userData.region = region; mesh.castShadow = !shadow && material !== 'glow'; mesh.receiveShadow = true; meshes.push(mesh); all.push(geometry);
      }
      if (shadow) { const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); unseen.name = `${name}_unseen`; const caster = make(mergeGeometries(all.map(g => { const slim = new THREE.BufferGeometry(); for (const key of ['position', 'normal', 'skinIndex', 'skinWeight']) if (g.attributes[key]) slim.setAttribute(key, g.attributes[key]); slim.setIndex(g.index); return slim; })), unseen, 'shadow'); caster.castShadow = true; }
      return meshes;
    },
  };
}

/** A smile, or any soft line, as a rounded tube through points. */
export function stroke(points, thickness, segments = 26) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), first = points[0], last = points[points.length - 1];
  return mergeGeometries([new THREE.TubeGeometry(curve, segments, thickness, 10), ...[first, last].map(p => ball(thickness, 8).translate(...p))]);
}

/** Blinks at uneven, unhurried moments. Returns how open the eyes are, 0 to 1. */
export function blinker(offset = 0) {
  let next = 2.4 + offset, count = 0;
  return time => { if (time > next + .19) { count++; next = time + 2.6 + (Math.sin(count * 12.9 + offset) * .5 + .5) * 3.2; } const t = (time - next) / .19; return t < 0 || t > 1 ? 1 : Math.max(.06, Math.abs(t * 2 - 1)); };
}
