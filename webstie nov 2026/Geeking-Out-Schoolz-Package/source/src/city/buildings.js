import * as THREE from 'three';
import { createSolids } from '../solids.js';
import { NORTH, SOUTH, NORTH_85, SOUTH_85, AVENUES, STREET, E85, DEPTH, FAR, PARK, YARD, SHEDS } from './plan.js';
import { box } from './batch.js';
import { roomGlass, WALLS } from './materials.js';
import { canvasTexture, random } from '../textures.js';
import { ORANGE, PAPER, drawMark, markWidth } from '../brand.js';

const SHOP_HEIGHT = 4.4, FLOOR = 3.3;
/** The middle of the landing pad on our own roof. */
export const PAD = { x: 0, z: -8.4, radius: 3.1 };
const BRICK_TINTS = ['#ffffff', '#f1e2d6', '#dccdc2', '#fff3e6', '#cfc2b8'];
const CORNICES = ['#3c4a43', '#4d3b33', '#2f3237', '#8b8272', '#5b4a3c'];

// Neighborhood shops: made-up, generic names only — nothing here is a real business.
export const SHOPS = {
  books: { name: 'BOOKS & THINGS', paint: '#5a2320', ink: '#f0d9ae', awning: ['#5a2320'], hue: .02, stock: 0 },
  market: { name: 'FRESH MARKET', paint: '#1f4d33', ink: '#fbf3dc', awning: ['#2f7a4b', '#f3efe2'], hue: .3, stock: 1, crates: true },
  pharmacy: { name: 'PHARMACY', paint: '#e8e4da', ink: '#b3262b', hue: .55, stock: 1, neon: ['+', '#4cff9d'] },
  barber: { name: 'BARBER SHOP', paint: '#1d2a44', ink: '#f4ead2', hue: .6, stock: 2, pole: true },
  ramen: { name: 'NOODLE HOUSE', paint: '#201b1a', ink: '#ff6b4a', hue: .02, stock: 3, neon: ['NOODLES', '#ff5a3c'], lanterns: true },
  laundry: { name: 'LAUNDROMAT', paint: '#2b6b8e', ink: '#ffffff', hue: .55, stock: 2, neon: ['OPEN', '#ff4f6d'] },
  wine: { name: 'WINE & CHEESE', paint: '#3c1a28', ink: '#ecd2a0', awning: ['#3c1a28'], hue: .95, stock: 1 },
  bank: { name: 'SAVINGS BANK', paint: '#8d8574', ink: '#2b2a26', hue: .12, stock: 2, stone: true },
  pizza: { name: 'SLICE SHOP', paint: '#a3231d', ink: '#fff4d8', awning: ['#a3231d', '#f6f1e4'], hue: .06, stock: 3, neon: ['PIZZA', '#ff6a3d'] },
  flowers: { name: 'FLOWERS', paint: '#4e6b52', ink: '#fff3e0', awning: ['#d9b7b1', '#f7efe6'], hue: .9, stock: 2, flowers: true },
  bagels: { name: 'BAGELS', paint: '#d8a53c', ink: '#2a211a', awning: ['#2a2622'], hue: .1, stock: 3, neon: ['HOT', '#ffb13d'] },
  hardware: { name: 'HARDWARE', paint: '#b5551f', ink: '#fdf2da', awning: ['#33322f'], hue: .07, stock: 1 },
  cinema: { name: 'CINEMA', paint: '#7f1f2a', ink: '#ffe6b0', hue: .0, stock: 2, marquee: true },
  diner: { name: 'DINER', paint: '#2f6f73', ink: '#fff1d6', hue: .55, stock: 3, neon: ['OPEN LATE', '#ff5f7a'] },
  records: { name: 'RECORDS', paint: '#2a2430', ink: '#f3c14b', hue: .75, stock: 2, neon: ['VINYL', '#ffb13d'] },
  cycles: { name: 'BIKE REPAIR', paint: '#1f4f52', ink: '#f5ead2', awning: ['#1f4f52', '#e9e2d0'], hue: .5, stock: 1 },
  bakery: { name: 'BAKERY', paint: '#efe3cd', ink: '#6b2f1d', awning: ['#b9573b', '#f7eedd'], hue: .08, stock: 3 },
  toys: { name: 'TOYS & GAMES', paint: '#2c5aa0', ink: '#ffe08a', awning: ['#d8432f', '#f7f1e4'], hue: .6, stock: 1 },
  deli: { name: 'DELI & GROCERY', paint: '#27543a', ink: '#fff4d8', awning: ['#e0a92e'], hue: .12, stock: 3, neon: ['SANDWICHES', '#6dff9a'], crates: true },
  icecream: { name: 'ICE CREAM', paint: '#e9b7b4', ink: '#5a2230', awning: ['#e58d8b', '#fdf5ec'], hue: .95, stock: 3 },
  library: { name: 'PUBLIC LIBRARY', paint: '#8f8776', ink: '#2b2a26', hue: .02, stock: 0, stone: true, solo: true },
  plants: { name: 'HOUSE PLANTS', paint: '#3e5a3c', ink: '#f4ecd6', hue: .3, stock: 2, flowers: true },
  music: { name: 'MUSIC SCHOOL', paint: '#43294a', ink: '#f3dfae', awning: ['#43294a'], hue: .8, stock: 2 },
};

/** The room shader reads what a shop sells off its color seed: 0 books, 1 boxes, 2 pictures over boxes, 3 a menu board. This is the seed nearest the shop's own hue that says so. */
const roomHueFor = ({ hue = .1, stock = 1 } = {}) => [0, 1, 2, 3, 4, 5, 6].map(k => (k + (stock + .5) / 4 - .13) / 5.7).reduce((a, b) => Math.abs(b - hue) < Math.abs(a - hue) ? b : a);

export function createBuildings(scene, batch, M, { low = false } = {}) {
  const panes = new Map(), signs = [], glow = [], spill = [];
  const paneMaterials = { room: roomGlass(), shop: roomGlass({ shop: true }), far: roomGlass({ muntins: true }) };
  const at = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const TURNS = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };

  /** A front's own axes: x along it from its left end, y up, z out toward the street. */
  function front(face, x0, x1, z0, z1) {
    const origin = { '+z': [x0, z1], '-z': [x1, z0], '+x': [x1, z1], '-x': [x0, z0] }[face], angle = TURNS[face];
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(origin[0], 0, origin[1]), new THREE.Quaternion().setFromAxisAngle(up, angle), one);
    const piece = (w, h, d, x, y, z, material, tint = '#ffffff', bevel = .012, tilt = 0, options = {}) => {
      at.compose(new THREE.Vector3(x, y, z), turn.setFromEuler(new THREE.Euler(tilt, 0, options.roll || 0)), one).premultiply(matrix);
      batch.add(box(w, h, d, bevel), material, { matrix: at, tint, cast: options.cast !== false });
    };
    const shape = (geometry, x, y, z, material, tint = '#ffffff', rotation = new THREE.Euler(), scale = one, options = {}) => {
      at.compose(new THREE.Vector3(x, y, z), turn.setFromEuler(rotation), scale).premultiply(matrix);
      batch.add(geometry, material, { matrix: at, tint, worldUv: false, ...options });
    };
    const pane = (kind, w, h, x, y, z, room, seed) => {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, 1)).premultiply(matrix);
      const key = `${kind}|${Math.floor(m.elements[12] / 52)}|${Math.floor(m.elements[14] / 39)}`; if (!panes.has(key)) panes.set(key, []);
      panes.get(key).push({ m, room, seed: seed || [random(), random(), random(), random()] });
    };
    const plane = (w, h, x, y, z, material, rotationX = 0) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); mesh.matrixAutoUpdate = false;
      mesh.matrix.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rotationX, 0, 0)), one).premultiply(matrix); scene.add(mesh); return mesh;
    };
    const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(matrix);
    return { piece, shape, pane, plane, world, matrix, angle };
  }

  function lettering(text, w, h, ink, { family = '"Barlow Condensed", Arial', weight = 700, spacing = 0, glowBy = 1 } = {}) {
    const px = Math.min(1024, Math.round(w * 200)), py = Math.max(48, Math.round(px * h / w));
    const map = canvasTexture(px, py, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${Math.round(H * .8)}px ${family}`; if (spacing) c.letterSpacing = `${spacing}px`; c.fillText(text, W / 2, H * .54, W * .96); });
    const material = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .5, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .05, polygonOffset: true, polygonOffsetFactor: -2 });
    signs.push({ material, day: .05, night: .95 * glowBy }); return material;
  }
  function neonSign(text, color, w, h) {
    const px = 512, py = Math.round(512 * h / w);
    const map = canvasTexture(px, py, (c, W, H) => {
      c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `600 ${Math.round(H * .66)}px "Barlow Condensed", Arial`;
      for (const [width, alpha, stroke] of [[26, .10, color], [14, .22, color], [7, .9, color], [2.4, 1, '#fff6ee']]) { c.globalAlpha = alpha; c.strokeStyle = stroke; c.lineWidth = width; c.strokeText(text, W / 2, H / 2, W * .84); }
    });
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    signs.push({ material, neon: true }); return material;
  }

  function awning(f, x0, x1, y, stripes, reach = 1.25) {
    const drop = .62, count = Math.max(2, Math.round((x1 - x0) / .42)), w = (x1 - x0) / count, slope = Math.hypot(reach, drop), tilt = Math.atan2(drop, reach);
    for (let i = 0; i < count; i++) {
      const x = x0 + w * (i + .5), tint = stripes[i % stripes.length];
      f.piece(w, .025, slope, x, y - drop / 2, reach / 2, M.cloth, tint, 0, tilt);
      f.piece(w, .2, .02, x, y - drop - .1, reach, M.cloth, tint, 0);
    }
    for (const x of [x0 + .03, x1 - .03]) { f.piece(.02, .02, reach, x, y - drop - .02, reach / 2, M.iron, '#ffffff', 0); f.piece(.018, .018, slope, x, y - drop / 2 - .02, reach / 2, M.iron, '#ffffff', 0, tilt); }
  }
  const lampShade = new THREE.ConeGeometry(.17, .15, 16, 1, true), bulb = new THREE.SphereGeometry(.055, 10, 8);
  function gooseneck(f, x, y) {
    f.piece(.03, .03, .5, x, y + .2, .25, M.iron, '#ffffff', 0, -.5); f.piece(.03, .16, .03, x, y + .3, .5, M.iron, '#ffffff', 0);
    f.shape(lampShade, x, y + .2, .5, M.iron); f.shape(bulb, x, y + .16, .5, M.lampGlow); glow.push(f.world(x, y + .1, .5));
  }

  // ── The shop at street level ───────────────────────────────────────────────
  function shopfront(f, width, key, { detail = 1 } = {}) {
    const shop = SHOPS[key], tint = shop.paint, inset = .3, material = shop.stone ? M.stone : M.paint, glassTop = 3.18;
    const pier = .42, inner = width - pier * 2, bays = Math.max(2, Math.round(inner / 2.5)), bay = inner / bays, doorBay = bays > 3 ? 1 : bays - 1;
    f.piece(width, .95, .5, width / 2, 3.86, -.1, material, tint, .03); f.piece(width + .06, .12, .66, width / 2, 4.36, -.02, material, tint, .03); f.piece(width, .08, .58, width / 2, 3.36, -.06, material, tint, .02);
    for (const x of [pier / 2, width - pier / 2]) { f.piece(pier, 3.4, .44, x, 1.7, -.08, material, tint, .025); f.piece(pier + .08, .32, .52, x, .16, -.06, material, tint, .02); f.piece(pier + .06, .14, .5, x, 3.25, -.05, material, tint, .02); f.piece(pier - .16, 2.4, .02, x, 1.72, .15, material, tint, .008); }
    f.piece(width, .1, 1.4, width / 2, -.03, -.5, M.granite);
    const roomSeed = [roomHueFor(shop), random(), random(), random()];
    for (let i = 0; i < bays; i++) {
      const x = pier + bay * (i + .5), door = i === doorBay, back = door ? -1.0 : -inset;
      if (door) {
        // A recessed doorway with splayed glass, the way old shopfronts were built.
        for (const s of [-1, 1]) { f.piece(.05, 3.2, .72, x + s * bay * .5, 1.6, -.62, material, tint, .01); }
        const dw = Math.min(1.05, bay - .3);
        f.piece(.07, 2.35, .07, x - dw / 2, 1.18, back, material, tint); f.piece(.07, 2.35, .07, x + dw / 2, 1.18, back, material, tint); f.piece(bay, .1, .09, x, 2.38, back, material, tint); f.piece(dw, .24, .06, x, .14, back, material, tint);
        for (const s of [-1, 1]) { const side = (bay - dw) / 2; if (side > .1) f.piece(side, .5, .07, x + s * (dw / 2 + side / 2), .27, back, material, tint); }
        f.piece(.03, .5, .05, x + dw * .36, 1.12, back + .06, M.steel, '#d9b877'); f.piece(bay, .04, .95, x, .01, -.52, M.granite, '#8f8a80', 0);
        f.pane('shop', bay - .06, 3.0, x, 1.68, back, [bay * 1.7, 3.3, 5], roomSeed);
      } else {
        f.piece(bay, .55, .2, x, .3, -inset + .06, material, tint, .015); f.piece(bay - .4, .3, .02, x, .31, -inset + .17, material, tint, .012); f.piece(bay, .06, .28, x, .6, -inset + .08, material, tint, .01);
        f.pane('shop', bay, glassTop - .6, x, .6 + (glassTop - .6) / 2, -inset, [bay * 1.5, 3.3, 5.5], [roomHueFor(shop), random() * .4 + .3, random(), random()]);
      }
      if (i) f.piece(.075, glassTop, .13, pier + bay * i, glassTop / 2, -inset + .05, material, tint, .01);
      f.piece(bay, .06, .1, x, 2.62, (door ? back : -inset) + .03, material, tint, .01);
    }
    if (!detail) return;
    const text = f.plane(Math.min(width - 1, shop.name.length * .5), .62, width / 2, 3.86, .156, lettering(shop.name, Math.min(width - 1, shop.name.length * .5), .62, shop.ink)); text.renderOrder = 1;
    if (shop.awning) awning(f, pier + .05, width - pier - .05, 3.34, shop.awning); else for (let i = 0; i < Math.round(width / 3.2); i++) gooseneck(f, width / Math.round(width / 3.2) * (i + .5), 4.16);
    if (shop.neon) { const [word, color] = shop.neon, w = word.length > 2 ? 1.3 : .62; f.plane(w, .56, pier + bay * (doorBay === 1 ? 2.5 : .5), 2.05, -inset + .07, neonSign(word, color, w, .56)).renderOrder = 3; }
    spill.push({ at: f.world(width / 2, 0, 1.7), angle: f.angle, width: width * .95, color: shop.neon ? shop.neon[1] : '#ffc98a', strength: shop.neon ? .5 : .62 });
    if (shop.crates) for (let i = 0; i < 5; i++) { const x = pier + bay * 2 + i * .82; if (x > width - .8) break; f.piece(.76, .3, .55, x, .5, .42, M.paint, '#9a7a4f', .01, .28); f.piece(.7, .5, .5, x, .25, .32, M.paint, '#6f5636', .01);
      const fruit = new THREE.IcosahedronGeometry(.058, 1), tones = [['#c9301f', '#d6472b'], ['#e88a1a', '#f09d33'], ['#6f9c2f', '#86b03c'], ['#e3c02c', '#eecf4a'], ['#5a2a4a', '#6d3658']][i]; for (let j = 0; j < 26; j++) f.shape(fruit, x + (j % 7 - 3) * .098, .685 - (Math.floor(j / 7) - 1.5) * .033, .42 + (Math.floor(j / 7) - 1.5) * .115, M.gloss, tones[j % 2], undefined, one, { cast: false }); }
    if (shop.flowers) { const petal = new THREE.IcosahedronGeometry(.05, 0), stem = new THREE.ConeGeometry(.17, .3, 8), pail = new THREE.CylinderGeometry(.15, .11, .3, 14); for (let i = 0; i < 9; i++) { const x = pier + .3 + i * .62, tier = i % 2; if (Math.abs(x - (pier + bay * (doorBay + .5))) < .9) continue; f.shape(pail, x, .15 + tier * .3, .5 - tier * .28, M.steel, '#c4ccd0'); if (tier) f.piece(.6, .3, .4, x, .15, .2, M.paint, '#5d6b58', .01); f.shape(stem, x, .42 + tier * .3, .5 - tier * .28, M.cloth, '#4d6b35', new THREE.Euler(Math.PI, 0, 0)); const hue = ['#e8547c', '#f6c343', '#ffffff', '#c04ac2', '#ff7a4d', '#f2a7bd'][i % 6]; for (let j = 0; j < 22; j++) { const a = random() * 6.28, r = Math.sqrt(random()) * .19; f.shape(petal, x + Math.cos(a) * r, .58 + tier * .3 + random() * .1 - r * .3, .5 - tier * .28 + Math.sin(a) * r, M.cloth, hue, undefined, one, { cast: false }); } } }
    if (shop.pole) { const c = new THREE.CylinderGeometry(.075, .075, .15, 14, 1, true); for (let i = 0; i < 6; i++) f.shape(c, .2, 1.75 + i * .15, .32, M.gloss, ['#c4282d', '#f4f4f2', '#2a4c94'][i % 3]); const cap = new THREE.SphereGeometry(.1, 14, 10); f.shape(cap, .2, 2.7, .32, M.steel); f.shape(cap, .2, 1.65, .32, M.steel); }
    if (shop.lanterns) { const l = new THREE.SphereGeometry(.17, 14, 10); for (let i = 0; i < 5; i++) { const x = width * (.16 + i * .17); f.shape(l, x, 3.0, .45, M.lampGlow, '#ffffff', undefined, new THREE.Vector3(1, 1.2, 1)); f.piece(.01, .25, .01, x, 3.3, .45, M.iron, '#ffffff', 0); } }
    if (shop.marquee) { const w = 8.4, x = width * .5; f.piece(w, 1.25, 1.9, x, 4.75, 1.05, M.paint, tint, .05); f.piece(w + .1, .1, 2, x, 5.4, 1.05, M.steel, '#e4c27a', .02); f.piece(w + .1, .1, 2, x, 4.1, 1.05, M.steel, '#e4c27a', .02);
      const board = canvasTexture(1024, 140, (c, W, H) => { c.fillStyle = '#fff6df'; c.fillRect(0, 0, W, H); c.strokeStyle = '#c9bda0'; for (let y = 47; y < H; y += 47) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = '#1d1a18'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 64px "Barlow Condensed", Arial'; c.fillText('FOUR BLOCKS  ·  ONE GOOD WALK', W / 2, H * .53, W * .92); });
      const m = new THREE.MeshStandardMaterial({ map: board, emissiveMap: board, emissive: '#ffffff', emissiveIntensity: .1 }); signs.push({ material: m, day: .12, night: 1.15 }); f.plane(w - .3, 1.02, x, 4.75, 2.012, m);
      for (let i = 0; i < 26; i++) f.shape(bulb, x - w / 2 + .2 + i * (w - .4) / 25, 4.03, 1.9, M.lampGlow, '#ffffff', undefined, one, { cast: false }); }
  }

  // ── A brownstone's stoop and garden level ──────────────────────────────────
  function stoop(f, width, tint) {
    const y0 = 1.45, x = 1.85, w = 1.7, steps = 8;
    for (let i = 0; i < steps; i++) f.piece(w, y0 / steps * (steps - i), .23, x, y0 / steps * (steps - i) / 2, .12 + i * .215, M.stone, tint, .015);
    for (const s of [-1, 1]) {
      f.piece(.24, y0 + .06, .3, x + s * (w / 2 + .12), y0 / 2, .15, M.stone, tint, .02); f.piece(.22, .62, .26, x + s * (w / 2 + .11), .31, 1.72, M.stone, tint, .02); f.piece(.3, .07, .34, x + s * (w / 2 + .11), .65, 1.72, M.stone, tint, .02);
      f.piece(.045, .045, 1.95, x + s * (w / 2 + .1), 1.62, .95, M.iron, '#ffffff', .01, .56);
      for (let i = 0; i < 9; i++) f.piece(.018, .86, .018, x + s * (w / 2 + .1), 2.02 - i * .129, .18 + i * .2, M.iron, '#ffffff', 0);
    }
    f.piece(1.62, .2, .4, x, 4.12, .1, M.stone, tint, .03); f.piece(1.86, .14, .56, x, 4.28, .16, M.stone, tint, .03); for (const s of [-1, 1]) { f.piece(.2, 2.6, .22, x + s * .7, 2.75, .02, M.stone, tint, .02); f.piece(.24, .4, .34, x + s * .7, 3.98, .1, M.stone, tint, .02); }
    const paint = ['#1f3a34', '#4a1518', '#1b2435', '#2b2420'][Math.floor(random() * 4)]; f.piece(1.1, 2.3, .08, x, 2.6, -.24, M.gloss, paint, .015); for (const [dx, dy] of [[-.24, .5], [.24, .5], [-.24, -.5], [.24, -.5]]) f.piece(.34, .74, .03, x + dx, 2.6 + dy, -.19, M.gloss, paint, .012); f.piece(.05, .05, .07, x + .4, 2.55, -.17, M.steel, '#e2bd6a', .01);
    f.pane('room', 1.1, .3, x, 3.88, -.2, [2, 2.4, 3]);
    f.shape(bulb, x + .98, 3.2, .25, M.lampGlow, '#ffffff', undefined, new THREE.Vector3(1.6, 2.2, 1.6)); glow.push(f.world(x + .98, 3.1, .3));
    // Railings around the front garden, and two planted urns.
    for (let i = 0; i < Math.floor((width - 3.5) / .14); i++) f.piece(.02, .85, .02, 3.3 + i * .14, .48, 1.1, M.iron, '#ffffff', 0); f.piece(width - 3.5, .035, .035, 3.25 + (width - 3.5) / 2, .88, 1.1, M.iron, '#ffffff', 0); f.piece(width - 3.5, .035, .035, 3.25 + (width - 3.5) / 2, .16, 1.1, M.iron, '#ffffff', 0);
  }

  function fireEscape(f, x, floors, base) {
    const w = 3.5, d = 1.1;
    for (let i = 0; i < floors; i++) {
      const y = base + i * FLOOR + .72;
      for (let k = 0; k < 9; k++) f.piece(w, .02, .055, x, y, .14 + k * .115, M.iron, '#ffffff', 0); f.piece(w, .07, .04, x, y - .03, d, M.iron, '#ffffff', 0); for (const s of [-1, 1]) f.piece(.04, .07, d, x + s * w / 2, y - .03, d / 2, M.iron, '#ffffff', 0);
      for (const h of [.5, .95]) { f.piece(w, .035, .035, x, y + h, d, M.iron, '#ffffff', 0); for (const s of [-1, 1]) f.piece(.035, .035, d, x + s * w / 2, y + h, d / 2, M.iron, '#ffffff', 0); }
      for (let k = 0; k <= 22; k++) f.piece(.016, .95, .016, x - w / 2 + k * w / 22, y + .48, d, M.iron, '#ffffff', 0); for (const s of [-1, 1]) { for (let k = 1; k < 6; k++) f.piece(.016, .95, .016, x + s * w / 2, y + .48, k * d / 6, M.iron, '#ffffff', 0); f.piece(.04, .04, 1.25, x + s * w * .42, y - .42, d * .5, M.iron, '#ffffff', 0, .72); }
      if (i < floors - 1) { // the diagonal stair up to the next landing
        const rise = FLOOR, run = 2.2, length = Math.hypot(rise, run), roll = Math.atan2(rise, run) * (i % 2 ? -1 : 1);
        for (const z of [.52, .98]) f.piece(length, .09, .025, x, y + rise / 2, z, M.iron, '#ffffff', 0, 0, { roll });
        for (let k = 1; k < 13; k++) f.piece(.17, .018, .46, x + (k / 13 - .5) * run * (i % 2 ? -1 : 1), y + rise * k / 13, .75, M.iron, '#ffffff', 0);
      } else if (i === floors - 1) for (const s of [-1, 1]) f.piece(.03, 2.4, .03, x + 1.2 + s * .2, y + 1.9, .2, M.iron, '#ffffff', 0);
    }
    for (const s of [-1, 1]) f.piece(.035, 2.3, .035, x - 1.2 + s * .2, base - .5, .9, M.iron, '#ffffff', 0); for (let k = 0; k < 8; k++) f.piece(.4, .022, .022, x - 1.2, base - 1.5 + k * .28, .9, M.iron, '#ffffff', 0);
  }

  function cornice(f, width, y, tint, detail) {
    f.piece(width, .62, .16, width / 2, y - .5, .05, M.paint, tint, .015); f.piece(width + .1, .16, .74, width / 2, y - .06, .26, M.paint, tint, .03); f.piece(width + .2, .1, .88, width / 2, y + .07, .32, M.paint, tint, .03); f.piece(width, .08, .26, width / 2, y - .84, .1, M.paint, tint, .02);
    if (!detail) return;
    const brackets = Math.max(2, Math.round(width / 1.35)); for (let i = 0; i <= brackets; i++) { const x = .16 + i * (width - .32) / brackets; f.piece(.15, .5, .34, x, y - .42, .25, M.paint, tint, 0); f.piece(.15, .24, .2, x, y - .72, .16, M.paint, tint, 0, 0, { cast: false }); }
    const dentils = Math.floor(width / .3); for (let i = 0; i < dentils; i++) f.piece(.12, .12, .13, .15 + i * .3, y - .2, .2, M.paint, tint, 0, 0, { cast: false });
  }

  /** The wall above a shop: real openings, so sills, lintels and reveals all catch the sun. */
  function wall(f, width, lot, { base = SHOP_HEIGHT, detail = 1, tint, cap = true } = {}) {
    const brick = M[WALLS[lot.brick] || lot.brick], stoneTint = lot.trim === 'iron' ? '#8f7f72' : lot.brick === 'brownstone' ? '#8a6251' : '#d9cfbd';
    const count = Math.max(2, Math.round(width / (lot.brick === 'limestone' ? 2.9 : 2.55))), gap = width / count, ww = lot.trim === 'iron' ? 1.24 : 1.14, hh = 1.98, sill = .78, top = base + lot.floors * FLOOR + .95;
    const frame = lot.trim === 'iron' ? '#1d1e20' : ['#e9e3d5', '#2c3b34', '#e9e3d5', '#3a2c27'][Math.floor(random() * 4)], thick = .34;
    if (!detail) {
      f.piece(width, top - base, thick, width / 2, base + (top - base) / 2, -thick / 2, brick, tint, 0);
      for (let i = 0; i < lot.floors; i++) for (let k = 0; k < count; k++) { const x = gap * (k + .5), y = base + i * FLOOR + sill; f.pane('far', ww, hh, x, y + hh / 2, .012, [2.7, 2.9, 3.6]); if (!low) f.piece(ww + .3, .13, .2, x, y - .08, .08, M.stone, stoneTint, 0, 0, { cast: false }); }
    } else {
      let from = base;
      for (let i = 0; i < lot.floors; i++) {
        const y = base + i * FLOOR + sill; f.piece(width, y - from, thick, width / 2, (from + y) / 2, -thick / 2, brick, tint, 0); from = y + hh;
        for (let k = 0; k <= count; k++) { const a = k === 0 ? 0 : gap * (k - .5) + ww / 2, b = k === count ? width : gap * (k + .5) - ww / 2; f.piece(b - a, hh, thick, (a + b) / 2, y + hh / 2, -thick / 2, brick, tint, 0); }
        for (let k = 0; k < count; k++) {
          const x = gap * (k + .5), z = -.2;
          f.pane('room', ww, hh, x, y + hh / 2, z - .02, [2.7, 2.9, 3.6]);
          for (const s of [-1, 1]) f.piece(.075, hh, .1, x + s * (ww / 2 - .037), y + hh / 2, z + .03, M.paint, frame, 0, 0, { cast: false }); f.piece(ww, .08, .1, x, y + hh - .04, z + .03, M.paint, frame, 0, 0, { cast: false }); f.piece(ww, .09, .1, x, y + .045, z + .03, M.paint, frame, 0, 0, { cast: false }); f.piece(ww, .06, .08, x, y + hh * .5, z + .03, M.paint, frame, 0, 0, { cast: false });
          if (lot.trim === 'iron') f.piece(.04, hh, .05, x, y + hh / 2, z + .03, M.paint, frame, 0, 0, { cast: false });
          f.piece(ww + .34, .14, .42, x, y - .07, -.02, M.stone, stoneTint, .02);
          if (lot.trim === 'stone') { f.piece(ww + .36, .3, .3, x, y + hh + .15, -.08, M.stone, stoneTint, .02); f.piece(ww + .5, .08, .4, x, y + hh + .34, -.04, M.stone, stoneTint, .02); f.piece(.2, .38, .34, x, y + hh + .18, -.05, M.stone, stoneTint, .02); }
          else f.piece(ww + .3, .26, .36, x, y + hh + .13, -.15, M.stone, stoneTint, .015);
          if (random() < .13) { f.piece(.62, .4, .55, x, y + .28, .08, M.paint, '#d8d5cc', .02); for (let g = 0; g < 7; g++) f.piece(.5, .012, .01, x, y + .14 + g * .042, .36, M.iron, '#ffffff', 0, 0, { cast: false }); }
        }
      }
      f.piece(width, top - from, thick, width / 2, (from + top) / 2, -thick / 2, brick, tint, 0);
      if (lot.sides || lot.brick === 'limestone') for (const x of [.2, width - .2]) for (let y = base + .25, i = 0; y < top - 1.2; y += .42, i++) f.piece(i % 2 ? .4 : .56, .36, .06, x + (x < 1 ? 1 : -1) * (i % 2 ? 0 : .08), y, .02, M.stone, stoneTint, .015, 0, { cast: false });
      f.piece(width + .02, .2, .3, width / 2, base + .06, .02, M.stone, stoneTint, .02);
      if (lot.floors > 3) f.piece(width + .02, .16, .24, width / 2, base + (lot.floors - 1) * FLOOR + .28, .0, M.stone, stoneTint, .02);
    }
    if (cap) cornice(f, width, top, lot.cornice, detail);
    return top;
  }

  /** What the jetpack can land on and must not fly through. */
  const solids = createSolids();
  // Now that the visitor can fly, a roof is a place: gravel, seams, a low wall round the edge that one can step
  // onto, and what New York keeps up there. Its own dice, so that the street below stays as it was.
  let rolls = 4211; const roll = () => (rolls = rolls * 16807 % 2147483647) / 2147483647;
  function dress(x0, x1, z0, z1, y, { units = 3, wood = false } = {}) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, put = (sx, sy, sz, x, up, z, m, t, b = 0) => batch.add(box(sx, sy, sz, b), m, { matrix: at.makeTranslation(x, y + up + sy / 2, z), tint: t });
    const round = (r, h, x, up, z, m, t, top = r) => batch.add(new CylinderSource(top, r, h, 14), m, { matrix: at.makeTranslation(x, y + up + h / 2, z), tint: t, worldUv: false }), solid = (x, z, sx, sz, h) => solids.add({ minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2, bottom: y - .1, top: y + h });
    const gravel = ['#8d877c', '#7d7a74', '#968c7c'][Math.floor(roll() * 3)]; put(w, .1, d, cx, -.1, cz, M.curb, gravel);
    for (let x = x0 + 2.4; x < x1 - .8; x += 2.4) put(.07, .012, d - .5, x, 0, cz, M.tar, '#5d5a55'); for (let i = 0; i < 2; i++) put(1.2 + roll() * 1.6, .014, 1 + roll() * 1.4, x0 + 1.8 + roll() * (w - 3.6), 0, z0 + 2 + roll() * (d - 4), M.tar, roll() < .5 ? '#6a665f' : '#a39d92');
    const wall = roll() < .5 ? '#c9b3a2' : '#a99a8f'; for (const [sx, sz, x, z] of [[.3, d, x0 + .1, cz], [.3, d, x1 - .1, cz], [w, .3, cx, z0 + .1], [w, .3, cx, z1 - .1]]) { put(sx, .34, sz, x, 0, z, M.brickBrown, wall); put(sx + .1, .07, sz + .1, x, .34, z, M.stone, '#cdc6b8'); solid(x, z, sx, sz, .41); }
    const taken = [], spot = (sx, sz) => { for (let i = 0; i < 24; i++) { const x = x0 + .9 + sx / 2 + roll() * Math.max(0, w - 1.8 - sx), z = z0 + .9 + sz / 2 + roll() * Math.max(0, d - 1.8 - sz); if (![...solids.all, ...taken].some(o => (o.bottom ?? 0) >= y - .6 && o.top > y + .5 && x > o.minX - sx / 2 - .3 && x < o.maxX + sx / 2 + .3 && z > o.minZ - sz / 2 - .3 && z < o.maxZ + sz / 2 + .3) && !(Math.hypot(x, z + 8.4) < 4.4)) return [x, z]; } return null; };
    for (let i = 0; i < units; i++) { const p = spot(1.5, 1.2); if (!p) break; const [x, z] = p; put(1.5, .12, 1.2, x, 0, z, M.iron, '#ffffff'); put(1.4, .86, 1.1, x, .12, z, M.paint, '#c4c6c2', .03); for (let k = 0; k < 4; k++) put(1.42, .03, 1.12, x, .3 + k * .16, z, M.steel, '#8f9290'); round(.4, .07, x, .98, z, M.iron, '#ffffff'); round(.33, .03, x, 1.04, z, M.steel, '#777a7a'); solid(x, z, 1.5, 1.2, 1); }
    const light = w > 7 && spot(2.1, 1.5); if (light) { const [x, z] = light; put(2.1, .34, 1.5, x, 0, z, M.paint, '#dcd8cd', .02); for (const s of [-1, 1]) put(.94, .05, 1.3, x + s * .5, .34, z, M.gloss, '#5d7f8e', .01); solid(x, z, 2.1, 1.5, .4); }
    for (let i = 0; i < 3; i++) { const p = spot(.4, .4); if (!p) break; const [x, z] = p, h = .5 + roll() * .5; round(.1, h, x, 0, z, M.steel, '#a9aaa6'); round(.2, .14, x, h, z, M.steel, '#a9aaa6', .05); }
    if (wood) { const p = spot(3.2, 2.6); if (p) { const [x, z] = p; for (let k = 0; k < 11; k++) put(3.2, .05, .2, x, .1, z - 1.2 + k * .24, M.paint, k % 2 ? '#a9825a' : '#9c7650'); for (const s of [-1, 1]) { put(.5, .3, 1.2, x + s * .9, .15, z, M.paint, s < 0 ? '#d9500f' : '#2f5d4c', .04); put(.12, .5, 1.2, x + s * 1.2, .35, z, M.paint, s < 0 ? '#d9500f' : '#2f5d4c', .04); } round(.07, .5, x, .15, z, M.iron, '#ffffff'); round(.36, .04, x, .62, z, M.paint, '#efe6d4'); solid(x, z, 2.6, 1.3, .8); } }
  }
  function roof(x0, x1, z0, z1, top, detail) {
    solids.add({ minX: x0 - .3, maxX: x1 + .3, minZ: z0 - .3, maxZ: z1 + .3, top: top - .45 });
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, plain = (sx, sy, sz, x, y, z, m, t, b = .02) => batch.add(box(sx, sy, sz, b), m, { matrix: at.makeTranslation(x, y, z), tint: t });
    plain(w, .1, d, cx, top - .5, cz, M.tar, '#8b867c', 0);
    if (!detail) return;
    const hut = cx + (random() - .5) * w * .3; plain(2.4, 2.4, 2.8, hut, top + .7, cz, M.brickBrown, '#d8c8bb'); solids.add({ minX: hut - 1.2, maxX: hut + 1.2, minZ: cz - 1.4, maxZ: cz + 1.4, bottom: top - .5, top: top + 1.9 });
    if (random() < .6) { // a water tower on its steel legs
      const x = cx + (random() < .5 ? -1 : 1) * w * .24, z = cz + (random() - .5) * 4, y = top - .4, wood = '#6d5137'; solids.add({ minX: x - 1.25, maxX: x + 1.25, minZ: z - 1.25, maxZ: z + 1.25, bottom: top - .5, top: y + 6.4 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) plain(.12, 3, .12, x + a * .95, y + 1.5, z + b * .95, M.iron, '#ffffff', 0); plain(2.4, .12, 2.4, x, y + 3, z, M.iron, '#ffffff', 0);
      batch.add(new CylinderSource(1.3, 1.38, 2.7, 22), M.paint, { matrix: at.makeTranslation(x, y + 4.4, z), tint: wood, worldUv: false }); batch.add(new CylinderSource(.05, 1.48, 1, 22), M.tar, { matrix: at.makeTranslation(x, y + 6.25, z), tint: '#7c6a57', worldUv: false });
      for (const h of [3.4, 4.1, 4.9, 5.5]) batch.add(new CylinderSource(1.4, 1.4, .06, 22), M.iron, { matrix: at.makeTranslation(x, y + h, z), worldUv: false });
    }
    for (let i = 0; i < 3; i++) { random(); random(); }
    dress(x0, x1, z0, z1, top - .45, { units: 2 + Math.floor(roll() * 2), wood: roll() < .4 });
  }
  class CylinderSource { constructor(a, b, h, s) { const g = new THREE.CylinderGeometry(a, b, h, s); return { position: g.attributes.position.array, normal: g.attributes.normal.array, uv: g.attributes.uv.array, index: g.index.array }; } }

  function lotBuilding(lot, face, z0, z1, { detail = 1, solid = true, base = SHOP_HEIGHT, corner = true } = {}) {
    lot.cornice ??= CORNICES[Math.floor(random() * CORNICES.length)];
    const horizontal = face.endsWith('z'), width = horizontal ? lot.x1 - lot.x0 : z1 - z0, f = front(face, lot.x0, lot.x1, z0, z1);
    const tint = lot.tint || (lot.brick === 'brownstone' ? '#8d6350' : lot.brick === 'limestone' ? '#e2d8c6' : BRICK_TINTS[Math.floor(random() * BRICK_TINTS.length)]);
    const top = wall(f, width, lot, { base, detail, tint });
    if (solid) {
      if (lot.stoop) {
        const m = M.stone, t = lot.brick === 'brownstone' ? '#86604f' : '#cfc4b2';
        // Garden level: a rusticated base with one tall parlor window beside the stoop.
        f.piece(width, .5, .4, width / 2, .25, -.16, m, t, .02); f.piece(1.15, 3.9, .34, .575, 2.45, -.17, m, t, .01); f.piece(width - 5.35, 3.9, .34, 5.35 + (width - 5.35) / 2, 2.45, -.17, m, t, .01); f.piece(.75, 3.9, .34, 2.93, 2.45, -.17, m, t, .01); f.piece(2.05, .55, .34, 4.32, .77, -.17, m, t, .01); f.piece(2.05, 1.0, .34, 4.32, 3.9, -.17, m, t, .01); f.piece(1.4, .2, .34, 1.85, 4.3, -.17, m, t, .01);
        f.pane('room', 2.0, 2.4, 4.32, 2.2, -.22, [3, 3, 4]); for (const x of [3.36, 4.32, 5.28]) f.piece(.08, 2.4, .1, x, 2.2, -.18, M.paint, '#e9e3d5', .01); for (const y of [1.05, 2.3, 3.36]) f.piece(2, .08, .1, 4.32, y, -.18, M.paint, '#e9e3d5', .01); f.piece(2.3, .14, .42, 4.32, .98, -.02, m, t, .02); f.piece(2.4, .3, .32, 4.32, 3.6, -.06, m, t, .02);
        for (let y = .95; y < 4.3; y += .42) f.piece(width, .02, .012, width / 2, y, .004, M.iron, '#8b7568', 0, 0, { cast: false });
        stoop(f, width, t);
      } else if (lot.shop) shopfront(f, width, lot.shop, { detail });
      if (lot.escape && detail) fireEscape(f, width * .5, lot.floors, base);
      // The mass behind the front keeps the sun and the sky out.
      const cx = (lot.x0 + lot.x1) / 2, cz = (z0 + z1) / 2, m = new THREE.Matrix4().makeTranslation(cx, (top - .6) / 2, cz), pad = 1.2;
      const floor = lot.shop ? SHOP_HEIGHT - .3 : 0, rest = top - .6 - floor;
      batch.add(box(lot.x1 - lot.x0 - (horizontal ? .02 : pad), rest, z1 - z0 - (horizontal ? pad : .02), 0), M.brickBrown, { matrix: m.makeTranslation(cx, floor + rest / 2, cz), tint: '#a3978d' });
      if (floor) batch.add(box(lot.x1 - lot.x0 - (horizontal ? .02 : pad * 2), floor, z1 - z0 - (horizontal ? pad * 2 : .02), 0), M.brickBrown, { matrix: m.makeTranslation(cx, floor / 2, cz), tint: '#a3978d' }); // further back at street level, behind the recessed doors
    }
    for (const side of lot.sides || []) {
      const s = front(side, lot.x0, lot.x1, z0, z1), sideWidth = horizontal ? z1 - z0 : lot.x1 - lot.x0;
      wall(s, sideWidth, lot, { base, detail, tint }); if (!corner) continue;
      // The corner shop wraps the corner for one window; the rest of the side is wall.
      const near = side === '+x' ? face === '+z' : face === '-z', material = M[WALLS[lot.brick] || lot.brick], glassX = near ? 2.6 : sideWidth - 2.6;
      s.piece(sideWidth, .55, .36, sideWidth / 2, .27, -.17, M.granite); s.piece(sideWidth, 1.2, .34, sideWidth / 2, base - .6, -.17, material, tint, 0);
      const a = near ? glassX + 1.8 : 0, b = near ? sideWidth : glassX - 1.8; s.piece(b - a, base, .34, (a + b) / 2, base / 2, -.17, material, tint, 0); const c = near ? 0 : glassX + 1.8, e = near ? glassX - 1.8 : sideWidth; s.piece(e - c, base, .34, (c + e) / 2, base / 2, -.17, material, tint, 0);
      s.pane('shop', 3.6, 2.7, glassX, 1.88, -.2, [5, 3.3, 5], [roomHueFor(SHOPS[lot.shop]), .5, random(), random()]); for (const dx of [-1.8, 0, 1.8]) s.piece(.09, 2.75, .12, glassX + dx, 1.88, -.14, M.paint, SHOPS[lot.shop]?.paint || '#333333', .01); for (const y of [.55, 3.24]) s.piece(3.7, .1, .16, glassX, y, -.12, M.paint, SHOPS[lot.shop]?.paint || '#333333', .01);
    }
    if (solid) roof(lot.x0 + .3, lot.x1 - .3, z0 + .3, z1 - .3, top, detail);
    return top;
  }
  /** The back of a row, as seen from the yard and from the air: plain brick down to the ground. */
  function backOf(lot, face, z0, z1) {
    const f = front(face, lot.x0, lot.x1, z0, z1), width = lot.x1 - lot.x0, material = lot.brick === 'brownstone' || lot.brick === 'limestone' ? M.brickBrown : M[lot.brick], tint = ['#d9cbbf', '#c9b9ab', '#e4d8cc'][Math.floor(roll() * 3)];
    wall(f, width, { ...lot, brick: lot.brick === 'brownstone' || lot.brick === 'limestone' ? 'brickBrown' : lot.brick }, { detail: 0, tint, cap: false }); f.piece(width, SHOP_HEIGHT, .34, width / 2, SHOP_HEIGHT / 2, -.17, material, tint, 0);
  }

  // ── The street ─────────────────────────────────────────────────────────────
  for (const lot of NORTH) lotBuilding(lot, '+z', -DEPTH, STREET.northWall);
  for (const lot of SOUTH) lotBuilding(lot, '-z', STREET.southWall, STREET.southWall + DEPTH);
  for (const lot of SOUTH) backOf(lot, '+z', STREET.southWall, STREET.southWall + DEPTH);
  // The four shops one can walk into bring their own ground floors.
  lotBuilding({ x0: -7.25, x1: 7.25, floors: 3, brick: 'brickRed', trim: 'iron', cornice: '#2f3237', tint: '#ffffff' }, '+z', -20.4, 0, { solid: false, base: 4.82 });
  fireEscape(front('+z', -7.25, 7.25, -20.4, 0), 12.4, 3, 4.82); // clear of the raised sign
  lotBuilding({ x0: 7.25, x1: 17.25, floors: 4, brick: 'brickTan', trim: 'stone', cornice: '#8b8272', tint: '#fff3e6' }, '+z', -DEPTH, 0, { solid: false, base: 4.82 });
  lotBuilding({ x0: -17.6, x1: -7.25, floors: 3, brick: 'brickPale', trim: 'stone', cornice: '#e4ddcc', tint: '#fff8ea' }, '+z', -DEPTH, 0, { solid: false, base: 4.88 });
  lotBuilding({ x0: -30, x1: -17.6, floors: 3, brick: 'brickRed', trim: 'iron', sides: ['-x'], cornice: '#2b211a', tint: '#fff3e6' }, '+z', -DEPTH, 0, { solid: false, base: 4.82, corner: false });
  for (const [x0, x1, back, top] of [[-30, -17.6, -DEPTH, 15.6], [-17.6, -7.25, -DEPTH, 15.6], [-7.25, 7.25, -20.4, 15.6], [7.25, 17.25, -DEPTH, 18.9]]) solids.add({ minX: x0, maxX: x1, minZ: back, maxZ: 0, top, eaves: 4.7 }), batch.add(box(x1 - x0, top - 4.82, -back - 1, 0), M.brickBrown, { matrix: new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (top + 4.82) / 2, (back - 1) / 2), tint: '#a3978d' });
  // Our own roof is where a robot comes home to: a painted landing pad with a ring of lights.
  { const y = 15.62, pad = canvasTexture(1024, 1024, c => { const ring = (r, color, line) => { c.beginPath(); c.arc(512, 512, r, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = line; c.stroke(); }; c.fillStyle = '#2b211a'; c.beginPath(); c.arc(512, 512, 506, 0, Math.PI * 2); c.fill(); ring(474, ORANGE, 40); ring(424, PAPER, 9); drawMark(c, 512 - markWidth(270) / 2, 512 - 135, 270, { g: PAPER, o: ORANGE }); });
    const paint = new THREE.MeshStandardMaterial({ map: pad, roughness: .78, emissiveMap: pad, emissive: '#ffffff', emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 }); paint.name = 'City_pad'; signs.push({ material: paint, day: 0, night: .35 });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 64).rotateX(-Math.PI / 2), paint); disc.position.set(PAD.x, y + .02, PAD.z); disc.receiveShadow = true; disc.name = 'Landing_pad'; scene.add(disc);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; batch.add(new CylinderSource(.07, .1, .1, 10), M.lampGlow, { matrix: at.makeTranslation(PAD.x + Math.cos(a) * 3.3, y + .06, PAD.z + Math.sin(a) * 3.3), worldUv: false }); }
    dress(-30, -17.6, -DEPTH, 0, 15.62, { units: 2, wood: true }); dress(-17.6, -7.25, -DEPTH, 0, 15.62, { units: 2, wood: true }); dress(-7.25, 7.25, -20.4, 0, 15.62, { units: 3 }); dress(7.25, 17.25, -DEPTH, 0, 18.92, { units: 2, wood: true }); }

  // ── 85th Street, and the backs of both ─────────────────────────────────────
  for (const lot of NORTH_85) { lotBuilding(lot, '+z', E85.northWall - DEPTH, E85.northWall, { detail: 1 }); backOf(lot, '-z', E85.northWall - DEPTH, E85.northWall); }
  for (const lot of SOUTH_85) lotBuilding(lot, '-z', E85.southWall, E85.southWall + DEPTH);
  // Low workshops fill the gap between the backs, with a roll-down door on each avenue.
  for (const shed of SHEDS) {
    const { x0, x1, z0, z1, height } = shed, d = z1 - z0; batch.add(box(x1 - x0 - .1, height - .3, d, 0), M.brickBrown, { matrix: new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (height - .3) / 2, (z0 + z1) / 2), tint: '#c8b9ab' });
    solids.add({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, top: height }); dress(x0 + .1, x1 - .1, z0, z1, height, { units: x1 - x0 > 20 ? 4 : 0 });
    for (const face of ['-x', '+x']) { const x = face === '-x' ? x0 : x1; if (x === YARD.x0 || x === YARD.x1) continue; const f = front(face, x0, x1, z0, z1); f.piece(d, height, .3, d / 2, height / 2, -.1, M.brickDark, '#e9ddd2', 0); f.piece(d + .02, .16, .42, d / 2, height + .02, -.08, M.stone, '#cdbfae', .02); f.piece(3.5, 3.05, .1, d / 2, 1.53, .05, M.paint, '#5b6a63', 0); for (let y = .2; y < 3; y += .22) f.piece(3.4, .035, .05, d / 2, y, .11, M.paint, '#4b5953', 0, 0, { cast: false }); f.piece(3.8, .3, .4, d / 2, 3.2, .14, M.steel, '#8b918f', .02); gooseneck(f, d / 2, 3.72); }
  }

  // ── Up and down the avenues ────────────────────────────────────────────────
  const names = Object.keys(SHOPS).filter(name => !SHOPS[name].solo), bricks = ['brickRed', 'brickTan', 'brickBrown', 'brickPale', 'brickDark', 'limestone'];
  let next = 0;
  const filler = (x0, x1, z0, z1, face, detail, floors) => lotBuilding({ x0, x1, floors: floors || 4 + Math.floor(random() * 4), brick: bricks[next % bricks.length], shop: names[(next++ * 5 + 3) % names.length], trim: next % 3 ? 'stone' : 'iron' }, face, z0, z1, { detail });
  const north = [[-DEPTH, -28], [-28, -44], [-44, FAR.minZ]], row = PARK.z1 + 1, byPark = [[row + DEPTH, FAR.maxZ]], byLibrary = [[E85.southWall + DEPTH, 114], [114, 130], [130, FAR.maxZ]];
  for (const [x, face] of [[-30, '-x'], [30, '+x'], [48, '-x'], [100, '+x']]) for (const [i, [a, b]] of [...north, ...(Math.abs(x) === 30 ? byPark : byLibrary)].entries()) {
    const z0 = Math.min(a, b), z1 = Math.max(a, b), x0 = face === '-x' ? x : x - 12; filler(x0, x0 + 12, z0, z1, face, i % 3 === 0 && !low ? 1 : 0); // 12 m deep: any more and they reach into the shops' back corners
  }
  // Tall houses look over the park from its far side.
  for (const [i, [x0, x1, floors]] of [[-30, -18, 6], [-18, -5.4, 5], [-5.4, 7, 7], [7, 18, 5], [18, 30, 6]].entries()) {
    const f = front('-z', x0, x1, row, row + DEPTH); f.piece(x1 - x0, .62, .5, (x1 - x0) / 2, .31, -.05, M.granite); lotBuilding({ x0, x1, floors, brick: ['limestone', 'brickRed', 'brickPale', 'brickTan', 'brickDark'][i], trim: i % 2 ? 'iron' : 'stone', sides: i === 0 ? ['-x'] : i === 4 ? ['+x'] : [] }, '-z', row, row + DEPTH, { detail: low ? 0 : 1, base: .55, corner: false });
  }
  // Each street ends at an avenue on both sides: a taller corner closes each view.
  for (const [x0, face] of [[-62, '+x'], [118, '-x']]) { const cuts = [FAR.minZ, -40, -18, 1, 23, 42, 61, 83, 102, 122, FAR.maxZ]; for (let i = 0; i < cuts.length - 1; i++) filler(x0, x0 + 14, cuts[i], cuts[i + 1], face, i > 1 && i < 8 && !low ? 1 : 0, i === 3 || i === 6 ? 9 : 5 + (i * 7) % 4); }
  for (const avenue of AVENUES) { filler(avenue.x0 - 6, avenue.x1 + 6, FAR.minZ - 14, FAR.minZ, '+z', 0, 8); filler(avenue.x0 - 6, avenue.x1 + 6, FAR.maxZ, FAR.maxZ + 14, '-z', 0, 7); }

  // ── Skyline: distant towers the haze can sit in front of ───────────────────
  const towerMap = canvasTexture(256, 512, (c, w, h) => { c.fillStyle = '#7d8790'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 5; x < w; x += 12) { const s = random(); c.fillStyle = s > .75 ? '#9fb0bd' : s > .3 ? '#4f5d69' : '#65727c'; c.fillRect(x, y, 8, 8); } });
  const towerGlow = canvasTexture(256, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 5; x < w; x += 12) if (random() < .3) { c.fillStyle = ['#ffcf8a', '#ffe6bd', '#cfe0ff'][Math.floor(random() * 3)]; c.fillRect(x, y, 8, 8); } });
  for (const t of [towerMap, towerGlow]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const tower = new THREE.MeshStandardMaterial({ map: towerMap, emissiveMap: towerGlow, emissive: '#ffffff', emissiveIntensity: 0, roughness: .45, metalness: .25, vertexColors: true }); tower.name = 'City_tower'; tower.userData.tile = 34; signs.push({ material: tower, day: 0, night: 1.1 });
  const place = (w, h, d, x, z, tint) => { batch.add(box(w, h, d, 0), tower, { matrix: at.makeTranslation(x, h / 2, z), tint, cast: false, receive: false }); };
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = 170 + random() * 90, w = 16 + random() * 20, h = 42 + random() * random() * 120, x = 35 + Math.cos(a) * r * 1.2, z = 41 + Math.sin(a) * r, tint = ['#c9d2da', '#d8cfc4', '#b2bfcb', '#e0dcd4', '#a9a49d'][i % 5]; place(w, h, w * (.7 + random() * .5), x, z, tint); if (h > 80) { place(w * .7, h * .16, w * .6, x, z, tint); batch.add(box(w * .66, h * .2, w * .6, 0), tower, { matrix: at.makeTranslation(x, h * 1.1, z), tint, cast: false }); batch.add(box(.8, h * .25, .8, 0), M.steel, { matrix: at.makeTranslation(x, h * 1.32, z), cast: false }); } }

  function finish() {
    const quad = new THREE.PlaneGeometry(1, 1), meshes = [];
    for (const [key, list] of panes) {
      const kind = key.split('|')[0], g = quad.clone(), size = new Float32Array(list.length * 3), seed = new Float32Array(list.length * 4);
      const mesh = new THREE.InstancedMesh(g, paneMaterials[kind], list.length); list.forEach((p, i) => { mesh.setMatrixAt(i, p.m); size.set(p.room, i * 3); seed.set(p.seed, i * 4); });
      g.setAttribute('roomSize', new THREE.InstancedBufferAttribute(size, 3)); g.setAttribute('roomSeed', new THREE.InstancedBufferAttribute(seed, 4)); mesh.receiveShadow = kind !== 'far'; mesh.name = `Panes_${kind}`; mesh.computeBoundingSphere(); scene.add(mesh); meshes.push(mesh);
    }
    return meshes;
  }
  return { finish, solids, signs, glow, spill, front, lettering, neonSign, gooseneck, dress, paneMaterials };
}
