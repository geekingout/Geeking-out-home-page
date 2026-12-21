import * as THREE from 'three';

/**
 * Collects thousands of small pieces and hands the renderer a few dozen meshes: everything
 * sharing a material within a stretch of street becomes one geometry. Stretches are kept
 * separate so what is behind the camera is skipped.
 */
const v = new THREE.Vector3(), n = new THREE.Vector3(), normalMatrix = new THREE.Matrix3(), color = new THREE.Color();
const identity = new THREE.Matrix4();

// A box whose edges are bevelled but whose faces keep flat normals ("weighted normals"):
// the 24 corners of a plain box, pulled in, plus the slim faces that join them. Edges catch
// the light the way real ones do, for the same vertex count as a sharp box.
const corners = [], faces = [];
{
  const at = new Map(), sign = [-1, 1];
  for (const x of sign) for (const y of sign) for (const z of sign) for (let axis = 0; axis < 3; axis++) { at.set(`${x},${y},${z},${axis}`, corners.length); corners.push([x, y, z, axis]); }
  const id = (p, axis) => at.get(`${p[0]},${p[1]},${p[2]},${axis}`);
  const quad = (a, b, c, d) => faces.push([a, b, c, d]);
  for (let axis = 0; axis < 3; axis++) for (const s of sign) {
    const u = (axis + 1) % 3, w = (axis + 2) % 3, p = (i, j) => { const q = [0, 0, 0]; q[axis] = s; q[u] = i; q[w] = j; return id(q, axis); };
    s > 0 ? quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)) : quad(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1));
  }
  for (let axis = 0; axis < 3; axis++) for (const i of sign) for (const j of sign) { // edges run along `axis`
    const u = (axis + 1) % 3, w = (axis + 2) % 3, p = (s, side) => { const q = [0, 0, 0]; q[axis] = s; q[u] = i; q[w] = j; return id(q, side); };
    i * j > 0 ? quad(p(-1, w), p(1, w), p(1, u), p(-1, u)) : quad(p(-1, u), p(1, u), p(1, w), p(-1, w));
  }
}
function boxGeometry(w, h, d, bevel) {
  const position = [], normal = [], index = [], half = [w / 2, h / 2, d / 2], r = Math.min(bevel, w * .3, h * .3, d * .3);
  for (const [x, y, z, axis] of corners) {
    const s = [x, y, z]; for (let i = 0; i < 3; i++) { position.push(s[i] * (half[i] - (i === axis ? 0 : r))); normal.push(i === axis ? s[i] : 0); }
  }
  const quads = r > .001 ? faces : faces.slice(0, 6);
  for (const [a, b, c, e] of quads) index.push(a, b, c, a, c, e);
  if (r > .001) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const a = corners.findIndex(k => k[0] === x && k[1] === y && k[2] === z); x * y * z > 0 ? index.push(a, a + 1, a + 2) : index.push(a, a + 2, a + 1);
  }
  return { position, normal, uv: null, index };
}
const boxes = new Map();
export function box(w, h, d, bevel = .012) {
  const key = `${w.toFixed(3)}/${h.toFixed(3)}/${d.toFixed(3)}/${bevel}`; let g = boxes.get(key);
  if (!g) { g = boxGeometry(w, h, d, bevel); if (boxes.size < 4000) boxes.set(key, g); }
  return g;
}
export const fromGeometry = geometry => {
  const g = { position: geometry.attributes.position.array, normal: geometry.attributes.normal.array, uv: geometry.attributes.uv?.array || null, index: geometry.index ? geometry.index.array : null };
  return g;
};

export function createBatch(scene, { cell = 26 } = {}) {
  const buckets = new Map();
  function add(source, material, { matrix = identity, tint = '#ffffff', cast = true, receive = true, worldUv = true } = {}) {
    if (source.isBufferGeometry) source = fromGeometry(source);
    const e = matrix.elements, bx = Math.floor(e[12] / cell), bz = Math.floor(e[14] / (cell * 1.5));
    const key = `${material.uuid}|${bx}|${bz}|${cast}|${receive}`; let b = buckets.get(key);
    if (!b) buckets.set(key, b = { material, cast, receive, position: [], normal: [], uv: [], color: [], index: [], count: 0 });
    const { position, normal, uv, index } = source, tile = worldUv && material.userData.tile;
    normalMatrix.getNormalMatrix(matrix); color.set(tint);
    const vertices = position.length / 3;
    for (let i = 0; i < vertices; i++) {
      v.fromArray(position, i * 3).applyMatrix4(matrix); n.fromArray(normal, i * 3).applyMatrix3(normalMatrix).normalize();
      b.position.push(v.x, v.y, v.z); b.normal.push(n.x, n.y, n.z); b.color.push(color.r, color.g, color.b);
      if (tile) { const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); if (ay > ax && ay > az) b.uv.push(v.x / tile, v.z / tile); else if (ax > az) b.uv.push(v.z / tile, v.y / tile); else b.uv.push(v.x / tile, v.y / tile); }
      else b.uv.push(uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0);
    }
    if (index) for (let i = 0; i < index.length; i++) b.index.push(index[i] + b.count); else for (let i = 0; i < vertices; i++) b.index.push(b.count + i);
    b.count += vertices;
  }
  function flush(name = 'City') {
    const meshes = [];
    for (const b of buckets.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normal, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); if (b.material.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(b.color, 3));
      g.setIndex(b.count > 65535 ? new THREE.Uint32BufferAttribute(b.index, 1) : new THREE.Uint16BufferAttribute(b.index, 1));
      const mesh = new THREE.Mesh(g, b.material); mesh.name = `${name}_${b.material.name}`; mesh.castShadow = b.cast; mesh.receiveShadow = b.receive;
      mesh.matrixAutoUpdate = false; scene.add(mesh); meshes.push(mesh);
    }
    buckets.clear(); return meshes;
  }
  return { add, flush };
}

/** Merge a finished group's static meshes in place (the original store is built mesh by mesh). */
export function mergeStatic(root, keep = () => false, also = new Set()) {
  root.updateMatrixWorld(true);
  const groups = new Map(), doomed = [];
  root.traverse(object => {
    if (!object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || Array.isArray(object.material) || !object.visible) return;
    if (object.material.transparent ? !also.has(object.material) : object.renderOrder) return;
    for (let o = object; o && o !== root.parent; o = o.parent) if (keep(o)) return;
    const key = `${object.material.uuid}|${object.castShadow}|${object.receiveShadow}`;
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(object);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const position = [], normal = [], uv = [], index = []; let count = 0;
    for (const mesh of list) {
      const g = mesh.geometry, p = g.attributes.position, nn = g.attributes.normal, t = g.attributes.uv; normalMatrix.getNormalMatrix(mesh.matrixWorld);
      const flip = mesh.matrixWorld.determinant() < 0;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); position.push(v.x, v.y, v.z); if (nn) { n.fromBufferAttribute(nn, i).applyMatrix3(normalMatrix).normalize(); normal.push(n.x, n.y, n.z); } else normal.push(0, 1, 0); uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
      const length = g.index ? g.index.count : p.count; for (let i = 0; i < length; i += 3) { const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, c = g.index ? g.index.getX(i + 2) : i + 2; flip ? index.push(count + a, count + c, count + b) : index.push(count + a, count + b, count + c); }
      count += p.count; doomed.push(mesh);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    const merged = new THREE.Mesh(g, list[0].material); merged.name = `Merged_${list[0].material.name}`; merged.castShadow = list[0].castShadow; merged.receiveShadow = list[0].receiveShadow; merged.renderOrder = list[0].renderOrder; merged.matrixAutoUpdate = false; root.add(merged);
  }
  doomed.forEach(mesh => mesh.removeFromParent());
  return doomed.length;
}
