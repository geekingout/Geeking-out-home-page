import * as THREE from 'three';
import { createBatch, box } from './city/batch.js';

/**
 * What a walk-in shop next door is made with: pieces batched per material, artwork and
 * lettering painted on canvases, extruded shapes and working screens. Schoolz and Staffy
 * share it; each brings its own brand.
 */
export const rounded = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
export function wrap(c, text, x, y, width, lead) { let line = ''; for (const word of String(text).split(' ')) { const next = line ? `${line} ${word}` : word; if (c.measureText(next).width > width && line) { c.fillText(line, x, y); y += lead; line = word; } else line = next; } if (line) { c.fillText(line, x, y); y += lead; } return y; }
export const arch = (path, a, b, y0, y1, rise) => { path.moveTo(a, y0); path.lineTo(b, y0); path.lineTo(b, y1 - rise); path.absellipse((a + b) / 2, y1 - rise, (b - a) / 2, rise, 0, Math.PI, false); path.lineTo(a, y0); return path; };
export const extrude = (path, depth, bevel = .02) => new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 });

/** `room` is the zone's name; `name` prefixes every material, which is how the picture decides what to draw first. */
export function createShopKit(scene, { name, room, bezelColor, live }) {
  const group = new THREE.Group(); group.name = name; group.userData.room = room; scene.add(group);
  const front = new THREE.Group(); front.name = `${name}Front`; front.userData.street = true; scene.add(front);
  const solid = (id, extra) => { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, ...extra }); m.name = `${name}_${id}`; return m; };
  const matte = solid('matte', { roughness: .82 }), satin = solid('satin', { roughness: .34 }), metal = solid('metal', { roughness: .28, metalness: .85 }), soft = solid('soft', { roughness: .96 });
  const batch = createBatch(group, { cell: 1e4 }), facade = createBatch(front, { cell: 1e4 }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const at = (x, y, z, ry = 0, rx = 0, rz = 0, s = one) => m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s);
  const put = (w, h, d, x, y, z, color, { material = matte, bevel = .015, ry = 0, rx = 0, rz = 0, cast = true, to = batch } = {}) => to.add(box(w, h, d, bevel), material, { matrix: at(x, y, z, ry, rx, rz), tint: color, cast });
  const shape = (geometry, x, y, z, color, { material = matte, ry = 0, rx = 0, rz = 0, scale = one, cast = true, to = batch } = {}) => to.add(geometry, material, { matrix: at(x, y, z, ry, rx, rz, scale), tint: color, cast, worldUv: false });

  // Lettering and artwork repaint once the shop's own font has arrived; the canvases exist from the start.
  const repaint = [];
  const art = (w, h, paint, { transparent = false } = {}) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; const draw = () => { c.clearRect(0, 0, w, h); c.save(); c.textBaseline = 'alphabetic'; paint(c, w, h); c.restore(); texture.needsUpdate = true; }; draw(); repaint.push(draw); texture.userData = { transparent }; return texture; };
  const panel = (texture, w, h, x, y, z, ry = 0, { parent = group, lit = true, glowBy = 0, rx = 0 } = {}) => { const transparent = texture.userData.transparent, material = lit ? new THREE.MeshStandardMaterial({ map: texture, roughness: .6, transparent, depthWrite: !transparent, ...(glowBy ? { emissiveMap: texture, emissive: '#ffffff', emissiveIntensity: glowBy } : {}) }) : new THREE.MeshBasicMaterial({ map: texture, transparent, depthWrite: !transparent }); material.name = `${name}_art`; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0, 'YXZ'); mesh.receiveShadow = lit; if (transparent) mesh.renderOrder = 1; parent.add(mesh); return mesh; };

  const shown = [];
  function screen(w, h, x, y, z, ry, show, href, { rx = 0, parent = group, bezel = .06 } = {}) { const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.set(rx, ry, 0, 'YXZ'); parent.add(holder); const body = new THREE.Mesh(new THREE.BoxGeometry(w + bezel * 2, h + bezel * 2, .05), new THREE.MeshStandardMaterial({ color: bezelColor, roughness: .32 })); body.material.name = `${name}_bezel`; body.position.z = -.03; body.castShadow = true; holder.add(body); const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#d9d9d9' })); mesh.name = `${name}Screen`; holder.add(mesh); shown.push(live.add(mesh, show, href)); return holder; }
  const pictures = new Map(), picture = (src, ready) => { let p = pictures.get(src); if (!p) { p = { img: new Image(), ready: false, wait: [] }; p.img.onload = () => { p.ready = true; p.wait.splice(0).forEach(fn => fn()); }; p.img.src = src; pictures.set(src, p); } if (!p.ready) p.wait.push(ready); return p; };
  /** Resolves once `font` is in and everything lettered with it has been painted again. */
  const lettered = font => font.then(() => { repaint.forEach(fn => fn()); shown.forEach(item => item?.invalidate()); }).catch(() => {});
  /** The room's own light: one capture inside, shared by everything solid that stands there. */
  const lightRoom = (gain, position) => ({ name: room, gain, position, collect(add) { group.traverse(o => { const m = o.material; if (o.isMesh && m && !Array.isArray(m) && m.isMeshStandardMaterial && (!m.transparent || m.name.startsWith('Person_'))) add(m); }); } });
  /** A phone standing on a table with a live screen. */
  function phone(x, z, ry, show, href, scale = 1) { const holder = new THREE.Group(); holder.position.set(x, .94, z); holder.rotation.y = ry; holder.scale.setScalar(scale); group.add(holder); const s = new THREE.Shape(), w = .235, h = .5, r = .07; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); const shell = new THREE.Mesh(extrude(s, .04, .008), new THREE.MeshStandardMaterial({ color: bezelColor, roughness: .25, metalness: .3 })); shell.material.name = `${name}_phone`; shell.position.set(0, .52, -.05); shell.castShadow = true; holder.add(shell); const face = new THREE.Mesh(new THREE.PlaneGeometry(.435, .94), new THREE.MeshBasicMaterial({ color: '#d9d9d9' })); face.position.set(0, .52, .001); holder.add(face); shown.push(live.add(face, show, href)); }
  return { group, front, solid, matte, satin, metal, soft, batch, facade, at, put, shape, art, panel, screen, phone, picture, lettered, lightRoom, one };
}
