import * as THREE from 'three';
import { ALLEY, E85, YARD, YARD_THINGS } from './plan.js';
import { box, fromGeometry } from './batch.js';
import { canvasTexture } from '../textures.js';
import { CREAM, DISPLAY, INK, ORANGE, drawMark, markWidth } from '../brand.js';

/** An alley off 85th Street and the yard at its end, where something has been left. */
export function createYard(scene, batch, M, { low = false, buildings } = {}) {
  const at = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
  const add = (source, x, y, z, material, tint, { ry = 0, rx = 0, rz = 0, cast = true, worldUv = true } = {}) => batch.add(source, material, { matrix: at.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one), tint, cast, worldUv });
  const put = (w, h, d, x, y, z, material, tint = '#ffffff', { bevel = .012, ...rest } = {}) => add(box(w, h, d, bevel), x, y, z, material, tint, rest);
  const shape = (geometry, x, y, z, material, tint = '#ffffff', rest = {}) => add(fromGeometry(geometry), x, y, z, material, tint, { worldUv: false, ...rest });
  const { x0, x1, z0, z1 } = YARD, mid = (ALLEY.x0 + ALLEY.x1) / 2, wide = ALLEY.x1 - ALLEY.x0;

  // Old asphalt underfoot, a gutter down the middle, and a curb cut where the alley meets the street.
  put(x1 - x0, .02, z1 - z0, (x0 + x1) / 2, .004, (z0 + z1) / 2, M.asphalt, '#d9d2c8', { bevel: 0, cast: false }); put(wide, .02, E85.northWall - z1, mid, .004, (E85.northWall + z1) / 2, M.asphalt, '#cfc8bf', { bevel: 0, cast: false });
  put(.34, .012, E85.northWall - z1 + 3, mid, .012, (E85.northWall + z1) / 2 - 1.5, M.granite, '#857d74', { bevel: 0, cast: false }); for (const s of [-1, 1]) put(.12, .16, E85.northWall - z1 - .4, mid + s * (wide / 2 - .06), .06, (E85.northWall + z1) / 2, M.granite, '#a89f93', { cast: false });
  { const ramp = new THREE.PlaneGeometry(wide - .3, 1.1).rotateX(-Math.PI / 2); shape(ramp, mid, -.075, E85.northCurb + .42, M.curb, '#b5afa5', { rx: .15, cast: false }); put(wide - .3, .012, 6.4, mid, .008, E85.northWall + 3.3, M.asphalt, '#e6dfd5', { bevel: 0, cast: false }); }

  // Lamps on the backs of the houses, and a string of bulbs from wall to wall.
  const wall = buildings.front('+z', x0, x1, z0, z0), north = buildings.front('-z', x0, x1, z1, z1), side = buildings.front('+x', ALLEY.x0, ALLEY.x0, z1, E85.northWall);
  // The workshop painted its brick cream, as high as a ladder reaches, which is what makes the yard bright.
  const limed = canvasTexture(512, 512, (c, w, h) => { let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; c.fillStyle = '#c9bca9'; c.fillRect(0, 0, w, h); const rows = 12, v = h / rows, u = w / 4; for (let j = 0; j < rows; j++) for (let i = -1; i < 4; i++) { const tone = 232 + r() * 20; c.fillStyle = `rgb(${tone},${tone - 7},${tone - 19})`; c.beginPath(); c.roundRect(i * u + (j % 2) * u / 2 + 2, j * v + 2, u - 4, v - 4, 4); c.fill(); } for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(120,96,74,${.04 + r() * .12})`; c.fillRect(r() * w, r() * h, 2 + r() * 16, 1 + r() * 4); } }); limed.wrapS = limed.wrapT = THREE.RepeatWrapping;
  const lime = new THREE.MeshStandardMaterial({ map: limed, bumpMap: limed, bumpScale: 1.4, roughness: .9, vertexColors: true }); lime.name = 'City_lime'; lime.userData.tile = .96; const CREAMED = '#fff6e8', high = 3.5; wall.piece(x1 - x0, high, .04, (x1 - x0) / 2, high / 2, .01, lime, CREAMED, 0); north.piece(ALLEY.x0 - x0, high, .04, (ALLEY.x0 - x0) / 2, high / 2, .01, lime, CREAMED, 0); put(.05, high, z1 - z0, x0 + .02, high / 2, (z0 + z1) / 2, lime, CREAMED, { bevel: 0 });
  for (const f of [wall, north]) f.piece(f === wall ? x1 - x0 : ALLEY.x0 - x0, .5, .05, (f === wall ? x1 - x0 : ALLEY.x0 - x0) / 2, .25, .02, M.paint, '#3a3230', 0);
  for (const x of [3.6, 13, 21]) buildings.gooseneck(wall, x, 3.1); buildings.gooseneck(north, 5.2, 3.1); buildings.gooseneck(side, 4.4, 3.3); buildings.gooseneck(side, 11.4, 3.3);
  const bulb = new THREE.SphereGeometry(.05, 10, 8), wire = (a, b, sag, count) => { const points = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector3().lerpVectors(a, b, t).setY(a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag); }), line = new THREE.CatmullRomCurve3(points); shape(new THREE.TubeGeometry(line, low ? 14 : 28, .009, 4), 0, 0, 0, M.iron, '#ffffff', { cast: false }); for (let i = 1; i < count; i++) { const p = line.getPointAt(i / count); shape(bulb, p.x, p.y - .07, p.z, M.lampGlow, '#ffffff', { cast: false }); } };
  const v = (x, y, z) => new THREE.Vector3(x, y, z); for (const [a, b] of [[4.2, 9.4], [9.4, 4.2], [14.6, 19.4]]) wire(v(a, 3.8, z0), v(b, 3.8, z1), .5, 9); for (const z of [48.4, 53.4]) wire(v(ALLEY.x0, 4.2, z), v(ALLEY.x1, 4.2, z + 1.6), .34, 6);

  // Doors, pipes and a ladder on the walls.
  for (const [f, x] of [[wall, 8.2], [wall, 17.2], [north, 9.2]]) { f.piece(1.1, 2.2, .1, x, 1.1, .02, M.paint, '#4a5b52', .01); f.piece(1.3, .12, .16, x, 2.28, .04, M.steel, '#8b918f'); f.piece(.05, .16, .08, x + .4, 1.05, .1, M.steel, '#c4c7c5'); f.piece(1.5, .14, .7, x, .07, .3, M.granite, '#9b948a', .02); }
  for (const [f, x] of [[wall, 1.2], [wall, 15.2], [north, 14.9], [side, 7.6]]) { f.shape(fromGeometry(new THREE.CylinderGeometry(.055, .055, 12, 10)), x, 6, .1, M.steel, '#80867f'); for (const y of [1.2, 4.6, 8]) f.piece(.2, .05, .14, x, y, .07, M.iron, '#ffffff', 0); }

  // What a yard collects.
  const jug = new THREE.CylinderGeometry(.29, .29, .88, 18), tire = new THREE.TorusGeometry(.27, .105, 10, 22).rotateX(Math.PI / 2), rib = new THREE.TorusGeometry(.292, .012, 5, 20).rotateX(Math.PI / 2);
  const crate = (x, y, z, w, h, d, tint, ry = 0) => { put(w, .05, d, x, y + .03, z, M.paint, tint, { ry }); const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const py = y + .1 + i * (h - .1) / 3.6; put(w, h / 5.2, .025, x + s * k * d / 2, py, z + c * k * d / 2, M.paint, tint, { ry, bevel: .004 }); put(.025, h / 5.2, d, x + c * k * w / 2, py, z - s * k * w / 2, M.paint, tint, { ry, bevel: .004 }); } };
  for (const [kind, x, z, w, d, h] of YARD_THINGS) {
    if (kind === 'skip') { put(w, h - .25, d, x, (h - .25) / 2 + .12, z, M.paint, '#2f5d4c', { bevel: .03 }); put(w + .1, .08, d + .1, x, h - .1, z, M.paint, '#274d3f'); for (const s of [-1, 1]) { put(w / 2 - .03, .06, d + .04, x + s * w / 4, h - .01, z, M.paint, '#1e2623', { rx: .05 }); put(.08, h - .4, .06, x + s * (w / 2 - .3), h / 2, z - d / 2 - .02, M.paint, '#274d3f'); } }
    if (kind === 'crates') { crate(x - .12, 0, z, w * .72, .46, d * .72, '#a98455', .08); crate(x + .06, .47, z + .04, w * .62, .42, d * .62, '#94714a', -.22); if (h > 1) crate(x - .05, .9, z, w * .4, .28, d * .4, '#b08e60', .4); }
    if (kind === 'tires') for (let i = 0; i < 4; i++) shape(tire, x + (i % 2) * .05, .11 + i * .212, z - (i % 3) * .03, M.rubber);
    if (kind === 'bench') { put(w, .07, d, x, h - .1, z, M.paint, '#9a744a', { bevel: .01 }); for (const a of [-1, 1]) for (const b of [-1, 1]) put(.09, h - .14, .09, x + a * (w / 2 - .1), (h - .14) / 2, z + b * (d / 2 - .1), M.paint, '#7f5e3b'); put(w - .2, .04, d - .1, x, .25, z, M.paint, '#7f5e3b'); put(.5, .24, .28, x - .55, h + .05, z, M.gloss, ORANGE, { bevel: .03 }); put(.3, .05, .05, x - .55, h + .2, z, M.steel, '#c4c7c5'); shape(new THREE.CylinderGeometry(.06, .06, .2, 12), x + .3, h + .03, z + .05, M.gloss, '#2b2a2d'); put(.34, .03, .06, x + .62, h - .04, z, M.steel, '#c4c7c5', { ry: .5 }); }
    if (kind === 'drums') for (const s of [-1, 1]) { shape(jug, x + s * .31, .45, z + s * .08, M.paint, s < 0 ? '#3d5a73' : '#7c5a34'); for (const y of [.18, .45, .72]) shape(rib, x + s * .31, y, z + s * .08, M.paint, s < 0 ? '#34506a' : '#6d4e2c'); }
    if (kind === 'pallets') for (let i = 0; i < 5; i++) { for (let k = 0; k < 6; k++) put(w, .025, .13, x + (i % 2) * .05, .13 + i * .15, z - d / 2 + .07 + k * .172, M.paint, k % 2 ? '#a5835a' : '#93724a', { bevel: 0 }); for (const s of [-1, 0, 1]) put(.09, .09, d, x + s * (w / 2 - .06), .06 + i * .15, z, M.paint, '#83633f', { bevel: 0 }); }
    if (kind === 'bin') { put(w - .04, h - .14, d - .06, x, h / 2 - .02, z, M.paint, '#33484a', { bevel: .04 }); put(w + .02, .09, d + .02, x, h - .05, z, M.paint, '#26383a', { bevel: .03 }); }
  }

  // Painted on the workshop wall, over the thing worth finding.
  const mural = canvasTexture(1240, 780, (c, w, h) => { c.fillStyle = ORANGE; c.fillRect(0, 0, w, h); c.fillStyle = CREAM; c.beginPath(); c.arc(w / 2, h + 250, 640, 0, 7); c.fill(); drawMark(c, (w - markWidth(250)) / 2, 74, 250, { g: INK, o: CREAM }); c.fillStyle = INK; c.font = `400 190px ${DISPLAY}`; c.letterSpacing = '4px'; c.textAlign = 'center'; c.fillText('YOU FOUND IT', w / 2, 640, w - 120);
    c.globalCompositeOperation = 'destination-out'; let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { c.globalAlpha = .12 + r() * .35; c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3); } c.globalAlpha = .2; for (let y = 0; y < h; y += 14.6) c.fillRect(0, y, w, 1.6); });
  const painted = new THREE.MeshStandardMaterial({ map: mural, transparent: true, roughness: .88, polygonOffset: true, polygonOffsetFactor: -2 }); painted.name = 'City_mural';
  shape(new THREE.PlaneGeometry(5.6, 3.52), x0 + .06, 2.12, (z0 + z1) / 2, painted, '#ffffff', { ry: Math.PI / 2, cast: false });
  return { mural: painted };
}
