import * as THREE from 'three';
import { PARK, RAILINGS } from './plan.js';
import { box, fromGeometry } from './batch.js';
import { shared, weather } from './materials.js';
import { canvasTexture } from '../textures.js';
import { solidMark } from '../mark-solid.js';
import { CREAM, DISPLAY, INK, ORANGE } from '../brand.js';

/** Gohattan Green: lawns, paths that cross at a fountain with the GO mark standing in it, and a railing round the lot. */
export function createPark(scene, batch, M, { low = false, solids } = {}) {
  const { x0, x1, z0, z1, cx, cz, plaza, basin, path, gate } = PARK, at = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
  const put = (w, h, d, x, y, z, material, tint = '#ffffff', { bevel = .012, ry = 0, cast = true } = {}) => batch.add(box(w, h, d, bevel), material, { matrix: at.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), one), tint, cast });
  const shape = (geometry, x, y, z, material, tint = '#ffffff', { ry = 0, cast = true, worldUv = false } = {}) => batch.add(fromGeometry(geometry), material, { matrix: at.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), one), tint, cast, worldUv });
  let seed = 90210; const roll = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // ── Lawns ──────────────────────────────────────────────────────────────────
  const blades = canvasTexture(512, 512, (c, w, h) => { c.fillStyle = '#7c8f4c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const x = roll() * w, y = roll() * h, a = roll() * 6.28, l = 3 + roll() * 7; c.strokeStyle = ['#5f7a37', '#8ea457', '#6d8740', '#a3b069', '#4d662c'][Math.floor(roll() * 5)]; c.globalAlpha = .5; c.lineWidth = 1 + roll(); for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke(); } } });
  blades.wrapS = blades.wrapT = THREE.RepeatWrapping; blades.anisotropy = low ? 4 : 12;
  const grass = weather(new THREE.MeshStandardMaterial({ map: blades, color: '#7f8a6c', roughness: 1, vertexColors: true }), { macro: .3 }); grass.name = 'City_grass'; grass.userData.tile = 1.7;
  // Seen from above, z runs the other way in a shape laid flat; the two halves of each path are cut round the plaza.
  const edge = .4, dx = Math.sqrt(plaza ** 2 - path ** 2), lawns = [], quarter = s => { const l = new THREE.Shape(); l.moveTo(s * (x1 - edge), -(z0 + edge)); l.lineTo(s * path, -(z0 + edge)); l.lineTo(s * path, -(cz - dx)); const a = Math.atan2(dx, s * path), b = Math.atan2(path, s * dx); l.absarc(cx, -cz, plaza, a, b, s > 0); l.lineTo(s * (x1 - edge), -(cz - path)); l.closePath(); return l; };
  lawns.push(quarter(1), quarter(-1)); { const l = new THREE.Shape(); l.moveTo(x0 + edge, -(cz + path)); l.lineTo(cx - dx, -(cz + path)); l.absarc(cx, -cz, plaza, Math.atan2(-path, -dx) + Math.PI * 2, Math.atan2(-path, dx) + Math.PI * 2, false); l.lineTo(x1 - edge, -(cz + path)); l.lineTo(x1 - edge, -(z1 - edge)); l.lineTo(x0 + edge, -(z1 - edge)); l.closePath(); lawns.push(l); }
  for (const lawn of lawns) {
    shape(new THREE.ExtrudeGeometry(lawn, { depth: .035, bevelEnabled: false, curveSegments: 26 }).rotateX(-Math.PI / 2), 0, .01, 0, grass, '#ffffff', { cast: false, worldUv: true });
    const around = lawn.getPoints(26); for (let i = 0; i < around.length; i++) { const a = around[i], b = around[(i + 1) % around.length], far = a.distanceTo(b); if (far < .05) continue; put(far + .08, .1, .11, (a.x + b.x) / 2, .03, -(a.y + b.y) / 2, M.granite, '#c9c4ba', { ry: Math.atan2(b.y - a.y, b.x - a.x), bevel: .01, cast: false }); } // a stone edge
  }
  const onLawn = (x, z) => x > x0 + .8 && x < x1 - .8 && z > z0 + .8 && z < z1 - .8 && Math.abs(z - cz) > path + .2 && !(Math.abs(x) < path + .2 && z < cz) && Math.hypot(x - cx, z - cz) > plaza + .25;
  { // tufts, so a lawn has a nap and not just a picture of one
    const position = [], normal = [], tone = []; for (let i = 0; i < 9; i++) { const a = roll() * 6.28, r = roll() * .2, x = Math.cos(a) * r, z = Math.sin(a) * r, b = roll() * 6.28, h = .05 + roll() * .075, lean = (roll() - .5) * .06, w = .008; position.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + lean, h, z + lean); for (let k = 0; k < 3; k++) { normal.push(0, 1, 0); const t = k === 2 ? 1.12 : .62; tone.push(t, t, t); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
    const blade = new THREE.MeshStandardMaterial({ color: '#62713f', roughness: 1, side: THREE.DoubleSide, vertexColors: true }); blade.name = 'City_blades'; const cells = [[], [], [], []], m = new THREE.Matrix4(), tint = new THREE.Color();
    for (let i = 0; i < (low ? 2600 : 11000); i++) { const x = x0 + roll() * (x1 - x0), z = z0 + roll() * (z1 - z0); if (onLawn(x, z)) cells[Math.min(3, Math.floor((x - x0) / 15))].push([x, z, roll() * 6.28, .8 + roll() * .7]); }
    for (const list of cells) { const mesh = new THREE.InstancedMesh(g, blade, list.length); list.forEach(([x, z, a, s], i) => { m.compose(new THREE.Vector3(x, .04, z), q.setFromEuler(e.set(0, a, 0)), new THREE.Vector3(s, s, s)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, tint.setHSL(.22 + roll() * .05, .36 + roll() * .18, .62 + roll() * .22)); }); mesh.receiveShadow = true; mesh.name = 'City_blades'; mesh.computeBoundingSphere(); scene.add(mesh); }
  }

  // ── The plaza and its fountain ─────────────────────────────────────────────
  shape(new THREE.RingGeometry(basin - .1, plaza - .32, 72, 1).rotateX(-Math.PI / 2), cx, .014, cz, M.granite, '#d6cbb9', { cast: false, worldUv: true });
  shape(new THREE.RingGeometry(plaza - .32, plaza, 72, 1).rotateX(-Math.PI / 2), cx, .015, cz, M.granite, '#8a7f73', { cast: false, worldUv: true }); shape(new THREE.RingGeometry(4.3, 4.62, 72, 1).rotateX(-Math.PI / 2), cx, .018, cz, M.granite, '#8a7f73', { cast: false, worldUv: true });
  const lathe = points => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), low ? 40 : 72);
  shape(lathe([[basin + .08, 0], [basin + .08, .1], [basin, .13], [basin, .46], [basin + .07, .49], [basin + .07, .57], [basin - .02, .6], [basin - .3, .6], [basin - .34, .57], [basin - .34, .05], [0, .05]]), cx, 0, cz, M.granite, '#e2d9ca');
  shape(lathe([[1.62, .05], [1.62, .5], [1.5, .56], [0, .56]]), cx, 0, cz, M.granite, '#b9ada0');
  const water = new THREE.MeshPhysicalMaterial({ color: '#2c4d50', roughness: .06, metalness: 0, transparent: true, opacity: .82, envMapIntensity: 1.4 }); water.name = 'City_water';
  water.onBeforeCompile = shader => { shader.uniforms.cityTime = shared.time; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position.xz;'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool; uniform float cityTime;').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec2 ripple = vec2( 0. ); for( int i = 0; i < 6; i++ ){ float a = float( i ) * 1.0472 + .52; vec2 away = vPool - vec2( cos( a ), sin( a ) ) * 1.98; float r = length( away ); ripple += away / max( r, .05 ) * sin( r * 26. - cityTime * 7. - float( i ) ) * exp( - r * 1.9 ) * .16; } ripple += vec2( sin( vPool.x * 9. + cityTime * 1.6 ), sin( vPool.y * 8. - cityTime * 1.3 ) ) * .018; normal = normalize( normal + vec3( ripple.x, 0., ripple.y ) * .9 ); }`); };
  const pool = new THREE.Mesh(new THREE.RingGeometry(1.6, basin - .33, low ? 40 : 72, 1).rotateX(-Math.PI / 2), water); pool.position.set(cx, .44, cz); pool.name = 'City_water'; pool.receiveShadow = true; scene.add(pool);
  { // Six arcs of drops from the plinth's edge into the pool, worked out from the time alone.
    const each = low ? 16 : 34, drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.026, 0), new THREE.MeshStandardMaterial({ color: '#eef6f8', roughness: .08, transparent: true, opacity: .8 }), 6 * each), data = new Float32Array(6 * each * 2); drops.material.name = 'City_drops';
    for (let i = 0; i < 6 * each; i++) { data[i * 2] = Math.floor(i / each) * 1.0472 + .52 + (roll() - .5) * .05; data[i * 2 + 1] = (i % each + roll() * .6) / each; drops.setMatrixAt(i, at.identity()); } drops.geometry.setAttribute('arc', new THREE.InstancedBufferAttribute(data, 2)); drops.position.set(cx, 0, cz); drops.frustumCulled = false; drops.name = 'City_drops';
    drops.material.onBeforeCompile = shader => { shader.uniforms.cityTime = shared.time; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 arc; uniform float cityTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { float t = fract( arc.y + cityTime * .95 ), r = mix( 1.42, 2.02, t ), y = .58 + 3.1 * t * ( 1. - t ) - .14 * t; transformed = transformed * mix( 1., 1.7, t ) * vec3( 1., 1.5, 1. ) + vec3( cos( arc.x ) * r, y, sin( arc.x ) * r ); }`); };
    drops.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); drops.frustumCulled = true; scene.add(drops);
  }
  // The mark stands on a two-sided plate, so it reads GO from the street and from the far lawn alike.
  { const height = 1.36, k = height / 30, r = 17.4 * k, half = 16 * k, plate = new THREE.Shape(), y = .56 + .22 + r; plate.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false); plate.absarc(-half, 0, r, Math.PI / 2, Math.PI * 1.5, false); plate.closePath();
    const enamel = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .3, metalness: .12, vertexColors: true, emissive: '#000000' }); enamel.name = 'City_enamel';
    shape(new THREE.ExtrudeGeometry(plate, { depth: .2, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, -.1), cx, y, cz, enamel, INK);
    const mark = solidMark(height, .07); for (const s of [-1, 1]) { const ry = s < 0 ? Math.PI : 0; shape(mark.g, cx, y, cz + s * .155, enamel, CREAM, { ry }); shape(mark.o, cx, y, cz + s * .155, enamel, ORANGE, { ry }); }
    put(1.5, .26, .52, cx, .68, cz, M.granite, '#8a7f73', { bevel: .03 });
    solids.add({ minX: cx - 1.6, maxX: cx + 1.6, minZ: cz - .4, maxZ: cz + .4, top: y + r });
  }

  // ── The railing and its gates ──────────────────────────────────────────────
  const iron = '#22332c', pitch = low ? .3 : .15;
  for (const [a, b, c, d] of RAILINGS) { const along = b - a > d - c, length = along ? b - a : d - c, mx = (a + b) / 2, mz = (c + d) / 2; for (const y of [.16, .9]) put(along ? length : .04, .035, along ? .04 : length, mx, y, mz, M.paint, iron, { bevel: 0 }); put(along ? length : .2, .1, along ? .2 : length, mx, .05, mz, M.granite, '#b9b1a5', { bevel: .015 });
    for (let s = 0; s <= length; s += pitch) put(.018, .92, .018, along ? a + s : a, .53, along ? c : c + s, M.paint, iron, { bevel: 0 }); for (let s = 0; s <= length; s += length / Math.max(1, Math.round(length / 3))) put(.07, 1.08, .07, along ? a + s : a, .54, along ? c : c + s, M.paint, iron, { bevel: .01 }); }
  const sign = canvasTexture(1024, 150, (c, w, h) => { c.fillStyle = iron; c.fillRect(0, 0, w, h); c.strokeStyle = CREAM; c.lineWidth = 4; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = CREAM; c.font = `400 84px ${DISPLAY}`; c.letterSpacing = '6px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GOHATTAN GREEN', w / 2 + 3, h * .53, w - 80); }), board = new THREE.MeshStandardMaterial({ map: sign, roughness: .5, name: 'City_parkSign' });
  const globe = new THREE.SphereGeometry(.15, 16, 12);
  for (const [x, z, turned] of [[cx, z0, false], [x0, cz, true], [x1, cz, true]]) {
    for (const s of [-1, 1]) { const px = turned ? x : x + s * gate, pz = turned ? z + s * gate : z; put(.34, 2.5, .34, px, 1.25, pz, M.granite, '#cfc6b8', { bevel: .03 }); put(.46, .12, .46, px, 2.54, pz, M.granite, '#ded6c8', { bevel: .02 }); shape(globe, px, 2.77, pz, M.lampGlow, '#ffffff', { cast: false }); }
    if (turned) continue; put(gate * 2 - .3, .56, .06, x, 2.95, z, M.paint, iron, { bevel: .01 }); for (const s of [-1, 1]) { put(.05, .55, .05, x + s * (gate - .16), 2.85, z, M.paint, iron); shape(new THREE.PlaneGeometry(gate * 2 - .4, .5), x, 2.95, z + s * .034, board, '#ffffff', { ry: s < 0 ? Math.PI : 0, cast: false }); }
  }
  return { water };
}
