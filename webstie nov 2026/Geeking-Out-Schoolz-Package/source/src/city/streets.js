import * as THREE from 'three';
import { STREET, STREETS, AVENUES, OPEN, LAMPS, BIKES, SUBWAY, FOOD_CART, SHELTER, GO_CAFE } from './plan.js';
import { box, fromGeometry } from './batch.js';
import { canvasTexture, random } from '../textures.js';
import { INK, CREAM, ORANGE, DISPLAY, drawMark, markWidth } from '../brand.js';

const at = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), euler = new THREE.Euler();
const place = (x, y, z, ry = 0, rx = 0, rz = 0) => at.compose(new THREE.Vector3(x, y, z), q.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), one);

/** Road, sidewalks, paint, signals and the furniture bolted to the pavement. */
export function createStreets(scene, batch, M, { low = false } = {}) {
  const piece = (w, h, d, x, y, z, material, tint = '#ffffff', { bevel = .012, ry = 0, rx = 0, rz = 0, cast = true } = {}) => batch.add(box(w, h, d, bevel), material, { matrix: place(x, y, z, ry, rx, rz), tint, cast });
  const shape = (geometry, x, y, z, material, tint = '#ffffff', { ry = 0, rx = 0, rz = 0, cast = true, worldUv = false } = {}) => batch.add(fromGeometry(geometry), material, { matrix: place(x, y, z, ry, rx, rz), tint, cast, worldUv });

  // One road surface under everything; each block's sidewalk sits on it as a curbed slab.
  const roadGeometry = new THREE.PlaneGeometry(230, 270).rotateX(-Math.PI / 2);
  batch.add(fromGeometry(roadGeometry), M.asphalt, { matrix: place(35, STREET.roadY, 45), cast: false });
  const blockXs = [[-90, -44], [-34, 34], [44, 104], [114, 170]], blockZs = [-120, ...STREETS.flatMap(s => [s.northCurb, s.southCurb]), 180].reduce((list, z, i, all) => i % 2 ? [...list, [all[i - 1], z]] : list, []);
  const roundedRect = (x0, x1, z0, z1, r) => { const s = new THREE.Shape(); s.moveTo(x0 + r, z0); s.lineTo(x1 - r, z0); s.absarc(x1 - r, z0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, z1 - r); s.absarc(x1 - r, z1 - r, r, 0, Math.PI / 2); s.lineTo(x0 + r, z1); s.absarc(x0 + r, z1 - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, z0 + r); s.absarc(x0 + r, z0 + r, r, Math.PI, Math.PI * 1.5); return s; };
  for (const [x0, x1] of blockXs) for (const [z0, z1] of blockZs) {
    // Shapes are drawn in x/y and laid flat, which mirrors z.
    // Our shops have their own floors, so their block's slab stops at the building line.
    const corner = 2.6, outer = roundedRect(x0, x1, -z1, -z0, corner), inner = roundedRect(x0 + .17, x1 - .17, -z1 + .17, -z0 - .17, corner - .17);
    const top = inner.clone();
    if (x0 === -34 && z1 === STREET.northCurb) { const hole = new THREE.Path(); hole.moveTo(GO_CAFE.x0, .1); hole.lineTo(GO_CAFE.x0, 60); hole.lineTo(17, 60); hole.lineTo(17, .1); hole.closePath(); top.holes.push(hole); }
    const walk = new THREE.ShapeGeometry(top, 10).rotateX(-Math.PI / 2); batch.add(fromGeometry(walk), M.sidewalk, { matrix: place(0, 0, 0), cast: false });
    const ring = outer.clone(); ring.holes.push(new THREE.Path(inner.getPoints(10).reverse()));
    const curb = new THREE.ExtrudeGeometry(ring, { depth: .2, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 10 }).rotateX(-Math.PI / 2);
    batch.add(fromGeometry(curb), M.curb, { matrix: place(0, -.21, 0), cast: false });
  }
  // The T-ends have no block to cross to: fill the road there with sidewalk on the far side only.
  // Joints in the granite curb.
  for (let x = -33; x < 104; x += 1.9) for (const z of STREETS.flatMap(s => [s.northCurb - .08, s.southCurb + .08])) if (!AVENUES.some(a => x > a.x0 + a.walk - 1 && x < a.x1 - a.walk + 1)) piece(.012, .2, .2, x, -.085, z, M.iron, '#6d6a66', { bevel: 0, cast: false });

  // ── Paint on the road, worn by tires ───────────────────────────────────────
  const worn = canvasTexture(512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { c.globalAlpha = .1 + random() * .6; c.beginPath(); c.ellipse(random() * w, random() * h, random() * random() * 9, random() * random() * 5, random() * 3, 0, 7); c.fill(); } c.globalAlpha = .5; c.lineWidth = 1.2; for (let i = 0; i < 34; i++) { c.beginPath(); let x = random() * w, y = random() * h; c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x += (random() - .5) * 60, y += (random() - .5) * 60); c.stroke(); } });
  worn.wrapS = worn.wrapT = THREE.RepeatWrapping;
  const paint = new THREE.MeshStandardMaterial({ map: worn, transparent: true, depthWrite: false, roughness: .62, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); paint.name = 'City_roadPaint'; paint.userData.tile = 2.7;
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), stripe = (x, z, w, d, tint = '#e9e7df', ry = 0) => { const g = flat.clone().scale(w, 1, d); batch.add(fromGeometry(g), paint, { matrix: place(x, STREET.roadY + .006, z, ry), tint, cast: false }); };
  const yellow = '#d9a22a';
  for (const street of STREETS) for (const [a, b] of [[-29, 29], [49, 99]]) {
    const mid = (street.northCurb + street.southCurb) / 2;
    for (const dz of [-.12, .12]) stripe((a + b) / 2, mid + dz, b - a, .1, yellow);
    for (const [z, s] of [[street.northCurb + 2.45, 1], [street.southCurb - 2.45, -1]]) { stripe((a + b) / 2, z, b - a, .1); for (let x = a + 1; x < b; x += 6.1) stripe(x, z - s * 1.15, .1, 2.2); }
    // Crosswalk ladders and stop bars at each end of the block.
    for (const [x, s] of [[a - 2.4, -1], [b + 2.4, 1]]) { for (let z = street.northCurb + .55; z < street.southCurb - .2; z += 1.05) stripe(x, z, 3.1, .56); stripe(x - s * 2.6, s > 0 ? street.eastbound : street.westbound, .5, 3.3); }
  }
  for (const avenue of AVENUES) {
    const cx = (avenue.x0 + avenue.x1) / 2, w = avenue.x1 - avenue.x0 - avenue.walk * 2;
    for (const [z0, z1] of [[-60, STREET.northCurb - 6], [STREET.southCurb + 6, STREETS[1].northCurb - 6], [STREETS[1].southCurb + 6, 144]]) { for (const dx of [-1.65, 1.65]) for (let z = z0; z < z1; z += 5.5) stripe(cx + dx, z, .11, 2.4); }
    for (const [z, s] of STREETS.flatMap(street => [[street.northCurb - 2.6, -1], [street.southCurb + 2.6, 1]])) { for (let x = cx - w / 2 + .55; x < cx + w / 2 - .2; x += 1.05) stripe(x, z, .56, 3.1); stripe(cx, z + s * 2.6, w - .8, .5); }
    for (const [x, z] of [-9, 40, 96].flatMap(z => [[cx - 3.2, z], [cx, z], [cx + 3.2, z]])) { stripe(x, z, .14, 1.6); stripe(x - .22, z + .72, .14, .7, '#e9e7df', .7); stripe(x + .22, z + .72, .14, .7, '#e9e7df', -.7); }
  }
  // Loading zone in front of our shops: this is why nobody parks there.
  for (let x = -5; x < 18.6; x += 2.1) stripe(x, STREET.northCurb + 1.2, .1, 2.5, '#e9e7df', .75);

  // ── Signals and signs ──────────────────────────────────────────────────────
  const lens = new THREE.CircleGeometry(.1, 18), hood = new THREE.CylinderGeometry(.115, .115, .16, 14, 1, true, Math.PI * .5, Math.PI), dark = '#1d1f1e';
  const lensMaterial = color => new THREE.MeshStandardMaterial({ color: '#17110e', emissive: color, emissiveIntensity: 0, roughness: .35, name: 'City_lens' });
  const lamps = {}; for (const way of ['street', 'avenue']) lamps[way] = { red: lensMaterial('#ff2a17'), amber: lensMaterial('#ffa21f'), green: lensMaterial('#1dff9a') };
  const walkFace = (color, draw) => { const map = canvasTexture(64, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; draw(c); }); return { map, color: new THREE.Color(color) }; };
  const man = c => { c.beginPath(); c.arc(33, 11, 6, 0, 7); c.fill(); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = '#fff'; for (const [a, b, d, e] of [[32, 20, 30, 38], [30, 38, 20, 56], [30, 38, 42, 55], [32, 22, 21, 33], [32, 22, 43, 32]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } };
  const hand = c => { c.beginPath(); c.roundRect(20, 28, 25, 28, 8); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(20 + i * 6.6, 10 + Math.abs(i - 1.4) * 3, 5, 26, 2.5); c.fill(); } c.beginPath(); c.roundRect(12, 30, 6, 18, 3); c.fill(); };
  for (const way of ['streetWalk', 'avenueWalk']) { const walk = walkFace('#f4f7ff', man), stop = walkFace('#ff7a2a', hand); lamps[way] = { walk, stop, face: new THREE.MeshStandardMaterial({ color: '#0c0b0a', emissive: stop.color, emissiveMap: stop.map, emissiveIntensity: 0, roughness: .5, name: 'City_walkFace' }) }; }
  const walkPlate = new THREE.PlaneGeometry(.34, .34);
  function signalHead(x, y, z, ry, way) {
    const c = Math.sin(ry), s = Math.cos(ry); piece(.31, .92, .22, x, y, z, M.paint, '#c99a1f', { ry, bevel: .03 });
    ['red', 'amber', 'green'].forEach((name, i) => { shape(lens, x + c * .125, y + .29 - i * .29, z + s * .125, lamps[way][name], '#ffffff', { ry, cast: false }); shape(hood, x + c * .18, y + .29 - i * .29, z + s * .18, M.paint, '#c99a1f', { ry: ry, rx: Math.PI / 2 }); });
  }
  function walkHead(x, y, z, ry, way) { const c = Math.sin(ry), s = Math.cos(ry); piece(.42, .42, .2, x, y, z, M.paint, dark, { ry, bevel: .03 }); shape(walkPlate, x + c * .107, y, z + s * .107, lamps[way].face, '#ffffff', { ry, cast: false }); }
  const blade = (text, brown) => { const map = canvasTexture(512, 112, (c, w, h) => { c.fillStyle = brown ? '#5b3a22' : '#0c5b3a'; c.beginPath(); c.roundRect(0, 0, w, h, 12); c.fill(); c.strokeStyle = '#f3f5f0'; c.lineWidth = 5; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 9); c.stroke(); c.fillStyle = '#f7f9f4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 21px "Barlow Condensed", Arial'; c.letterSpacing = '7px'; c.fillText('GOHATTAN', w / 2 + 3, 25); c.letterSpacing = '0px'; c.font = '600 66px "Barlow Condensed", Arial'; c.fillText(text, w / 2, h / 2 + 15, w - 50); }); return new THREE.MeshStandardMaterial({ map, roughness: .4, name: 'City_streetSign' }); };
  const signFaces = { e86: blade('E 86 ST'), e85: blade('E 85 ST'), west: blade('LEXINGTON AV'), mid: blade('3 AV'), east: blade('2 AV'), way: blade('GEEKING OUT WAY', true) };
  const pole = new THREE.CylinderGeometry(.075, .11, 6.2, 12), foot = new THREE.CylinderGeometry(.2, .26, .35, 12);
  for (const avenue of AVENUES) for (const street of STREETS) {
    const xs = [avenue.x0 + avenue.walk - .55, avenue.x1 - avenue.walk + .55], zs = [street.northCurb - .65, street.southCurb + .65];
    // Two diagonal corners carry a mast arm over the avenue or the street.
    for (const [i, x] of xs.entries()) for (const [j, z] of zs.entries()) {
      shape(pole, x, 3.1, z, M.iron, '#ffffff'); shape(foot, x, .17, z, M.iron, '#ffffff');
      const inX = i ? -1 : 1, inZ = j ? -1 : 1;
      if (i === j) { piece(4.2, .09, .09, x + inX * 2.1, 5.9, z, M.iron, '#ffffff', { bevel: .02 }); signalHead(x + inX * 3.6, 5.5, z, j ? Math.PI : 0, 'avenue'); signalHead(x + inX * 1.4, 5.5, z, j ? Math.PI : 0, 'avenue'); signalHead(x, 3.4, z + inZ * .28, i ? Math.PI / 2 : -Math.PI / 2, 'street'); }
      else { piece(.09, .09, 4.4, x, 5.9, z + inZ * 2.2, M.iron, '#ffffff', { bevel: .02 }); signalHead(x, 5.5, z + inZ * 3.8, i ? Math.PI / 2 : -Math.PI / 2, 'street'); signalHead(x, 5.5, z + inZ * 1.5, i ? Math.PI / 2 : -Math.PI / 2, 'street'); signalHead(x + inX * .28, 3.4, z, j ? Math.PI : 0, 'avenue'); }
      walkHead(x + inX * .02, 2.55, z - inZ * -.3, j ? Math.PI : 0, 'streetWalk'); walkHead(x + inX * .3, 2.55, z, i ? -Math.PI / 2 : Math.PI / 2, 'avenueWalk');
      const addSign = (material, w, y, ry) => { for (const face of [ry, ry + Math.PI]) shape(new THREE.PlaneGeometry(w, w * .22), x + (ry ? 0 : w / 2 + .08) * (i ? 1 : -1), y, z + (ry ? w / 2 + .08 : 0) * (j ? 1 : -1), material, '#ffffff', { ry: face }); }; // printed on both sides, so neither reads backwards
      addSign(signFaces[street.id], 1.0, 3.95, 0); addSign(signFaces[avenue.id], 1.25, 4.25, Math.PI / 2); if (street === STREETS[0] && avenue.id === 'mid' && i === 0 && j === 0) addSign(signFaces.way, 1.5, 4.32, 0);
    }
  }
  // Parking signs, a bus stop, meters.
  const parking = canvasTexture(128, 192, (c, w, h) => { c.fillStyle = '#f7f7f3'; c.beginPath(); c.roundRect(0, 0, w, h, 8); c.fill(); c.strokeStyle = '#b3262b'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#b3262b'; c.textAlign = 'center'; c.font = '700 40px "Barlow Condensed", Arial'; c.fillText('LOADING', w / 2, 60); c.fillText('ONLY', w / 2, 102); c.font = '600 27px "Barlow Condensed", Arial'; c.fillText('8AM–6PM', w / 2, 142); c.fillText('← →', w / 2, 174); });
  const parkingFace = new THREE.MeshStandardMaterial({ map: parking, roughness: .4 }), post = new THREE.CylinderGeometry(.028, .028, 2.7, 8);
  for (const [x, z] of [[-5.2, 6.05], [19.2, 6.05], [58, 6.05], [-3, 18.75], [84, 6.05], [-14.9, 66.05], [18.6, 66.05], [62, 66.05], [77, 78.75], [4.6, 78.75]]) { const ry = x > 0 ? .1 : -.1, plate = new THREE.PlaneGeometry(.3, .45); shape(post, x, 1.35, z, M.steel, '#9da19f'); shape(plate, x, 2.4, z + .035, parkingFace, '#ffffff', { ry }); shape(plate, x, 2.4, z + .031, M.steel, '#ffffff', { ry: ry + Math.PI }); }

  // ── Street lamps: head positions feed the night lights ─────────────────────
  const lampHeads = []; const shaft = new THREE.CylinderGeometry(.06, .1, 7.4, 14), arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 7.2, 0), new THREE.Vector3(0, 7.9, .25), new THREE.Vector3(0, 8.15, .9), new THREE.Vector3(0, 8.1, 1.7)]), 14, .045, 8), head = new THREE.SphereGeometry(.3, 18, 10).scale(.62, .34, 1.15), lampBase = new THREE.CylinderGeometry(.17, .24, .85, 12);
  /** Which side of a street a lamp stands on: 1 north, -1 south, 0 on an avenue. */
  const sideOf = (x, z) => x < -34 || x > 104 || (x > 34 && x < 44) ? 0 : STREETS.some(s => Math.abs(z - s.northCurb) < 1.4) ? 1 : STREETS.some(s => Math.abs(z - s.southCurb) < 1.4) ? -1 : 0;
  const lantern = new THREE.CylinderGeometry(.17, .11, .34, 8), hat = new THREE.ConeGeometry(.24, .2, 8), slim = new THREE.CylinderGeometry(.045, .075, 3.2, 12);
  for (const [x, z, turned] of LAMPS) {
    if (turned !== undefined) { shape(slim, x, 1.6, z, M.iron); shape(lampBase, x, .3, z, M.iron); shape(lantern, x, 3.38, z, M.lampGlow, '#ffffff', { cast: false }); shape(hat, x, 3.65, z, M.iron); piece(.26, .04, .26, x, 3.2, z, M.iron); lampHeads.push(new THREE.Vector3(x, 3.4, z)); continue; } // the park's are lanterns, at the height of a tree's first branch
    const side = sideOf(x, z), ry = side ? (side > 0 ? 0 : Math.PI) : Math.abs(x + 44) < 2 || Math.abs(x - 44) < 2 ? -Math.PI / 2 : x > 110 ? -Math.PI / 2 : Math.PI / 2; shape(shaft, x, 3.7, z, M.iron); shape(lampBase, x, .42, z, M.iron); shape(arm, x, 0, z, M.iron, '#ffffff', { ry }); const hx = x + Math.sin(ry) * 1.95, hz = z + Math.cos(ry) * 1.95; shape(head, hx, 8.08, hz, M.iron, '#ffffff', { ry }); piece(.3, .03, .52, hx, 7.98, hz, M.lampGlow, '#ffffff', { ry, cast: false }); lampHeads.push(new THREE.Vector3(hx, 7.9, hz)); }

  // The neighborhood's own banners, on the lamp posts along the street.
  const bannerArt = canvasTexture(384, 1024, (c, w, h) => { const top = 300; c.fillStyle = CREAM; c.fillRect(0, 0, w, top); c.fillStyle = ORANGE; c.fillRect(0, top, w, h - top); drawMark(c, (w - markWidth(128)) / 2, 92, 128); c.save(); c.translate(w / 2, top + (h - top) / 2); c.rotate(Math.PI / 2); c.fillStyle = INK; c.font = `400 206px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GOHATTAN', 0, 8, h - top - 60); c.restore(); });
  const bannerCloth = new THREE.MeshStandardMaterial({ map: bannerArt, roughness: .82 }), bannerFace = new THREE.PlaneGeometry(.66, 1.76); bannerCloth.name = 'City_banner';
  for (const [x, z, turned] of LAMPS) if (turned === undefined && sideOf(x, z)) { const away = -sideOf(x, z), hung = z + away * .47; for (const y of [2.98, 4.8]) piece(.03, .03, .86, x, y, z + away * .4, M.iron); for (const side of [-1, 1]) shape(bannerFace, x + side * .006, 3.89, hung, bannerCloth, '#ffffff', { ry: side * Math.PI / 2, cast: side > 0 }); }

  // ── Bicycles ───────────────────────────────────────────────────────────────
  const tire = new THREE.TorusGeometry(.34, .022, 8, 40), rim = new THREE.TorusGeometry(.315, .009, 5, 40);
  const rod = (a, b, r, material, tint, matrix) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 8); const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), one).premultiply(matrix); batch.add(fromGeometry(g), material, { matrix: m, tint, worldUv: false }); };
  BIKES.forEach(([x, z, ry], k) => {
    const base = new THREE.Matrix4().compose(new THREE.Vector3(x, .02, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(.1, ry, 0)), one), tint = ['#3d5a73', '#a5342a', '#c9a227'][k % 3], put = (g, px, py, pz, m, t) => batch.add(fromGeometry(g), m, { matrix: new THREE.Matrix4().makeTranslation(px, py, pz).premultiply(base), tint: t, worldUv: false });
    for (const dx of [-.52, .52]) { put(tire, dx, .36, 0, M.rubber); put(rim, dx, .36, 0, M.steel); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; rod([dx, .36, .012 * (i % 2 ? 1 : -1)], [dx + Math.cos(a) * .315, .36 + Math.sin(a) * .315, 0], .0022, M.steel, '#ffffff', base); } }
    for (const [a, b] of [[[-.52, .36, 0], [-.08, .3, 0]], [[-.52, .36, 0], [-.2, .82, 0]], [[-.24, .92, 0], [-.08, .3, 0]], [[-.08, .3, 0], [.38, .74, 0]], [[-.2, .8, 0], [.36, .84, 0]], [[.33, .96, 0], [.52, .36, 0]]]) rod(a, b, .016, M.gloss, tint, base);
    rod([.33, .96, 0], [.4, 1.02, 0], .012, M.steel, '#ffffff', base); rod([.4, 1.02, -.23], [.4, 1.02, .23], .012, M.iron, '#ffffff', base); put(new THREE.SphereGeometry(.12, 12, 8).scale(1.2, .3, .7), -.26, .95, 0, M.rubber); rod([-.08, .3, -.1], [-.02, .18, -.1], .009, M.iron, '#ffffff', base); rod([-.08, .3, .1], [-.14, .42, .1], .009, M.iron, '#ffffff', base);
    // the rack it leans on
    const loop = new THREE.TorusGeometry(.33, .025, 8, 20, Math.PI); shape(loop, x - .1, .55, z - .13, M.steel, '#8b8f90'); for (const s of [-.33, .33]) shape(new THREE.CylinderGeometry(.025, .025, .55, 8), x - .1 + s, .275, z - .13, M.steel, '#8b8f90');
  });

  // ── Subway stairs ──────────────────────────────────────────────────────────
  { const { x0, x1, z0, z1 } = SUBWAY, green = '#1f4a37', cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    // Stairs sink away from the east end; a black throat stands in for the station below.
    piece(w - .3, .02, d - .3, cx, .012, cz, M.rubber, '#000000', { bevel: 0, cast: false });
    for (let i = 0; i < 7; i++) piece(.3, .015, d - .34, x1 - .35 - i * .31, .03 - i * .001, cz, M.granite, ['#a9a49a', '#8c877e', '#6c6861', '#4d4a46', '#33312f', '#1f1e1d', '#121111'][i], { bevel: 0, cast: false });
    for (const z of [z0, z1]) { piece(w, .1, .14, cx, .05, z, M.granite); for (const y of [.42, 1.05]) piece(w, .045, .045, cx, y, z, M.paint, green); for (let x = x0 + .1; x < x1; x += .16) piece(.022, .95, .022, x, .57, z, M.paint, green, { bevel: 0 }); }
    for (const y of [.42, 1.05]) piece(.045, .045, d, x0, y, cz, M.paint, green); for (let z = z0 + .1; z < z1; z += .16) piece(.022, .95, .022, x0, .57, z, M.paint, green, { bevel: 0 });
    const globe = new THREE.SphereGeometry(.17, 20, 14); for (const z of [z0, z1]) { piece(.14, 2.5, .14, x1, 1.25, z, M.paint, green); shape(globe, x1, 2.72, z, M.subwayGlobe); }
    const sign = canvasTexture(1024, 170, (c, W, H) => { c.fillStyle = '#121212'; c.fillRect(0, 0, W, H); c.fillStyle = '#f7f7f5'; c.fillRect(0, 12, W, 4); c.font = '600 82px "Barlow Condensed", Arial'; c.textBaseline = 'middle'; c.fillText('Gohattan–86 St', 92, H * .56); const from = 92 + c.measureText('Gohattan–86 St').width + 82; for (const [i, n] of ['4', '5', '6'].entries()) { c.fillStyle = '#0a8a4a'; c.beginPath(); c.arc(from + i * 106, H * .54, 43, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 60px "Barlow Condensed", Arial'; c.fillText(n, from + i * 106, H * .57); c.textAlign = 'left'; } });
    const face = new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: '#ffffff', emissiveIntensity: .12, side: THREE.DoubleSide }); const m = new THREE.Mesh(new THREE.PlaneGeometry(d, .27), face); m.position.set(x1 + .02, 2.2, cz); m.rotation.y = Math.PI / 2; scene.add(m); piece(.04, .3, d, x1 - .01, 2.2, cz, M.iron); }

  // ── Food cart ──────────────────────────────────────────────────────────────
  { const { x0, x1, z0, z1 } = FOOD_CART, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; piece(x1 - x0 - .4, 1.05, 1.15, cx, .95, cz, M.steel, '#dfe3e4', { bevel: .04 }); piece(x1 - x0 - .3, .05, 1.35, cx, 1.5, cz, M.steel, '#f0f3f4', { bevel: .015 }); for (const x of [x0 + .6, x1 - .6]) for (const z of [cz - .55, cz + .55]) shape(new THREE.CylinderGeometry(.24, .24, .09, 20), x, .24, z, M.rubber, '#ffffff', { rx: Math.PI / 2 }); for (const x of [x0 + .3, x1 - .3]) for (const z of [cz - .55, cz + .55]) piece(.035, 1.3, .035, x, 2.1, z, M.steel);
    for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(1.75, .62, 1, 1, true, i * Math.PI / 4, Math.PI / 4); shape(g, cx, 3.0, cz, M.cloth, i % 2 ? '#f4c430' : '#d1372c'); } for (let i = 0; i < 6; i++) piece(.3, .16, .2, x0 + .55 + i * .38, 1.6, cz + .25, M.gloss, ['#c9582b', '#e3a52a', '#7a4a2a'][i % 3], { bevel: .03 });
    const menu = canvasTexture(512, 256, (c, W, H) => { c.fillStyle = '#d1372c'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffe9b8'; c.textAlign = 'center'; c.font = '700 92px "Barlow Condensed", Arial'; c.fillText('HOT DOGS', W / 2, 108); c.font = '600 54px "Barlow Condensed", Arial'; c.fillText('PRETZELS · COLD SODA', W / 2, 190, W - 40); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .72), new THREE.MeshStandardMaterial({ map: menu, roughness: .5 })); m.position.set(cx, .98, z0 + .265); m.rotation.y = Math.PI; scene.add(m); }

  // ── Bus shelter ────────────────────────────────────────────────────────────
  const shelterGlass = M.shopGlass;
  { const { x0, x1, z0, z1 } = SHELTER, cx = (x0 + x1) / 2, w = x1 - x0; piece(w + .3, .1, z1 - z0 + .3, cx, 2.62, (z0 + z1) / 2, M.steel, '#c9cdcf', { bevel: .03 }); for (const x of [x0, cx, x1]) piece(.08, 2.6, .08, x, 1.3, z1, M.steel); for (const x of [x0, x1]) piece(.08, 2.6, .08, x, 1.3, z0, M.steel); const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), shelterGlass); pane.position.set(cx, 1.35, z1); scene.add(pane); piece(w - 1.6, .06, .38, cx - .4, .48, z1 - .3, M.steel, '#aab0b2'); for (const s of [-1, 1]) piece(.06, .48, .3, cx - .4 + s * (w / 2 - 1), .24, z1 - .3, M.steel); }

  // ── Barriers where the walkable street ends ────────────────────────────────
  const boards = canvasTexture(512, 96, (c, w, h) => { c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8641b'; for (let x = -100; x < w + 100; x += 84) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 42, h); c.lineTo(x + 92, 0); c.lineTo(x + 50, 0); c.fill(); } }), board = new THREE.MeshStandardMaterial({ map: boards, roughness: .55, side: THREE.DoubleSide });
  board.name = 'City_barrier'; const plank = new THREE.PlaneGeometry(2, .24);
  const ends = []; for (const a of AVENUES) for (const [z, s] of [[OPEN.minZ + .1, 1], [OPEN.maxZ - .1, -1]]) { const cx = (a.x0 + a.x1) / 2, inner = a.x1 - a.x0; for (let i = 0; i < 8; i++) { const x = a.x0 + (i + .5) * inner / 8, onRoad = x > a.x0 + a.walk && x < a.x1 - a.walk, y = onRoad ? STREET.roadY : 0; for (const h of [.95, .55]) shape(plank, x, y + h, z, board, '#ffffff', { ry: s < 0 ? Math.PI : 0 }); for (const dx of [-.9, .9]) piece(.05, 1.15, .05, x + dx, y + .57, z - s * .04, M.steel, '#d9dbd8', { bevel: 0 }); } ends.push([cx, z]); }

  // ── Signal cycle ───────────────────────────────────────────────────────────
  const CYCLE = 26, state = { street: 'green', avenue: 'red' };
  function update(time, night) {
    const t = ((time + 6) % CYCLE + CYCLE) % CYCLE; state.street = t < 11 ? 'green' : t < 13.5 ? 'amber' : 'red'; state.avenue = t < 14.5 ? 'red' : t < 23 ? 'green' : t < 25.2 ? 'amber' : 'red';
    const power = 2.6 + night * 1.2; for (const way of ['street', 'avenue']) for (const name of ['red', 'amber', 'green']) lamps[way][name].emissiveIntensity = state[way] === name ? power : .02;
    // People cross the street while the avenue moves, and the avenue while the street moves.
    const flash = Math.sin(time * 6) > 0, crossStreet = state.avenue === 'green', crossAvenue = state.street === 'green';
    for (const [way, on, ending] of [['streetWalk', crossStreet, t > 19], ['avenueWalk', crossAvenue, t > 7]]) { const walking = on && !ending, { face } = lamps[way], shows = walking ? lamps[way].walk : lamps[way].stop; face.emissiveMap = shows.map; face.emissive.copy(shows.color); face.emissiveIntensity = walking ? 1.7 : !on || flash ? 1.9 : 0; }
  }
  update(0, 0);
  return { update, state, lampHeads, paint, board, ends, low };
}
