import * as THREE from 'three';
import { box, createBatch } from './city/batch.js';
import { STAFFY, STAFFY_EXTRAS } from './city/plan.js';
import { STAFFY_PLAN } from './navigation.js';
import { fontSheet } from './brand.js';
import { character } from './characters.js';
import { createShopKit, ease, extrude, wrap } from './shop-kit.js';

/**
 * The shop on the other side: Staffy (staffy.io), our shared studio for musicians. The front
 * is the Staffy mark, a cassette under five staff lines: the two round windows are its reels
 * and they turn. The stripes run round the room and into a cassette on the back wall. The
 * palette, the mark, the type (Archivo) and every line of copy are staffy.io's own.
 */
const INK = '#1E211D', CREAM = '#F1EDE3', PAPER = '#E6E1D3', RUST = '#C4693C', SAGE = '#9BAA8C', DEEP = '#5E6F57', MUTED = '#4A4F46', WALL = '#F4F1E8';
const FACE = 'Archivo, "Archivo Black", Arial', SITE = 'https://staffy.io/', APP = 'https://apps.apple.com/app/staffy-music-together/id6813152955';
const STAVE = [SAGE, DEEP, RUST, DEEP, SAGE];

const type = (c, weight, size, track = weight > 700 ? -.045 : -.01) => { c.font = `${weight} ${size}px ${FACE}`; c.letterSpacing = `${size * track}px`; };
const label = (c, text, x, y, size, color = MUTED) => { type(c, 800, size, .1); c.fillStyle = color; c.fillText(text, x, y); const w = c.measureText(text).width; c.letterSpacing = '0px'; return w; };
/** The site's card: flat, a thin ink edge, a hard shadow down and to the right. */
const card = (c, x, y, w, h, { fill = CREAM, line = 4, drop = 9 } = {}) => { if (drop) { c.fillStyle = INK; c.fillRect(x + drop, y + drop, w, h); } c.fillStyle = fill; c.fillRect(x, y, w, h); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.strokeRect(x, y, w, h); } };
const headline = (c, lines, x, y, size, color = INK) => { type(c, 800, size); lines.forEach((text, i) => { c.fillStyle = color; const at = y + i * size * .98; c.fillText(text, x, at); if (i === lines.length - 1 && !/[.?]$/.test(text)) { const w = c.measureText(text).width; c.fillStyle = RUST; c.fillText('.', x + w, at); } }); };
/** The vector mark, `size` square. */
function drawMark(c, x, y, size, { ink = INK, ground = CREAM, hub = RUST } = {}) {
  const s = size / 100; c.save(); c.translate(x, y); c.scale(s, s);
  [4, 9.6, 15.2, 20.8, 26.4].forEach((top, i) => { c.fillStyle = i === 2 ? hub : ink; c.fillRect(0, top, 100, 3.6); }); c.fillStyle = ink; c.fillRect(0, 36, 100, 60);
  c.fillStyle = ground; for (const u of [30, 70]) { c.beginPath(); c.arc(u, 66, 16, 0, 7); c.fill(); } c.fillRect(30, 62, 40, 8); c.fillStyle = hub; for (const u of [30, 70]) { c.beginPath(); c.arc(u, 66, 7, 0, 7); c.fill(); } c.restore();
}
/** A waveform: bars whose heights are a fixed tune, lit up to `played`. */
function wave(c, x, y, w, h, tone, { seed = 1, bars = 28, played = 1, move = 0 } = {}) { const step = w / bars; for (let i = 0; i < bars; i++) { const v = .22 + .78 * Math.abs(Math.sin(i * .9 * seed + Math.sin(i * .37 + seed) * 2)) * (.82 + .18 * Math.sin(move * 5 + i)); c.globalAlpha = i / bars <= played ? 1 : .28; c.fillStyle = tone; c.fillRect(x + i * step, y - h * v / 2, Math.max(2, step * .5), h * v); } c.globalAlpha = 1; }
/** A cassette seen from the front, reels turned by `turn`. */
function cassette(c, x, y, w, turn, { title = 'ONE SHARED SONG' } = {}) {
  const h = w * .64; card(c, x, y, w, h, { drop: w * .022, line: w * .009 }); STAVE.forEach((tone, i) => { c.fillStyle = tone; c.fillRect(x + w * .05, y + h * (.07 + i * .042), w * .9, h * .024); });
  type(c, 800, w * .074); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(title, x + w / 2, y + h * .42); c.textAlign = 'left'; c.fillStyle = INK; c.fillRect(x + w * .1, y + h * .48, w * .8, h * .32); c.fillStyle = SAGE; c.fillRect(x + w * .3, y + h * .62, w * .4, h * .04);
  for (const u of [.3, .7]) { const X = x + w * u, Y = y + h * .64, r = h * .115; c.fillStyle = SAGE; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.strokeStyle = RUST; c.lineWidth = r * .22; for (let i = 0; i < 3; i++) { const a = turn + i * Math.PI / 3; c.beginPath(); c.moveTo(X - Math.cos(a) * r * .6, Y - Math.sin(a) * r * .6); c.lineTo(X + Math.cos(a) * r * .6, Y + Math.sin(a) * r * .6); c.stroke(); } }
  label(c, 'STAFFY', x + w * .1, y + h * .92, w * .036, INK); const made = 'MADE TOGETHER'; type(c, 800, w * .036, .1); const mw = c.measureText(made).width; label(c, made, x + w * .9 - mw, y + h * .92, w * .036, INK);
}
const progress = (c, w, h, k) => { c.fillStyle = PAPER; c.fillRect(0, h - 10, w, 10); c.fillStyle = RUST; c.fillRect(0, h - 10, w * Math.min(1, k), 10); };

export function createStaffy(scene, { live, low = false } = {}) {
  const { x0, x1, back, doorX0, doorX1 } = STAFFY, cx = (x0 + x1) / 2, width = x1 - x0, depth = -back, cz = back / 2, height = 4.3;
  const { group, front, solid, satin, metal, soft, batch, facade, at, put, shape, art, panel, screen, phone, picture, lettered, lightRoom } = createShopKit(scene, { name: 'Staffy', room: 'staffy', bezelColor: INK, live });
  const glow = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff3df', emissiveIntensity: 1.5 }); glow.name = 'Staffy_glow';
  const wall = solid('front', { roughness: .42 }), flat = { to: facade, material: wall };
  const lit = solid('frontLit', { roughness: .42, emissive: '#ffe6c2' }), pale = { to: facade, material: lit }; // the cream parts, washed with light after dark
  const round = (r, d, segments = 40) => new THREE.CylinderGeometry(r, r, d, segments), facing = Math.PI / 2; // a disc looking down +z
  const turning = []; // [group, radians a second]
  /** A turning reel, facing +z: whatever `build` adds spins about its middle. */
  const reel = (parent, x, y, z, speed, build) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const b = createBatch(g, { cell: 1e4 }); build(b); b.flush('Staffy').forEach(mesh => { mesh.frustumCulled = true; }); turning.push([g, speed]); return g; };

  // ── The front: the mark, built ─────────────────────────────────────────────
  const L = -17.58, R = -7.27, F = R - L, mid = (L + R) / 2, top = 3.9, reelY = 1.74, reelR = 1.2, doorTop = 2.72, reels = [(L + doorX0 - .14) / 2, (R + doorX1 + .14) / 2];
  const face = new THREE.Shape(); face.moveTo(L, 0); face.lineTo(doorX0, 0); face.lineTo(doorX0, doorTop); face.lineTo(doorX1, doorTop); face.lineTo(doorX1, 0); face.lineTo(R, 0); face.lineTo(R, top); face.lineTo(L, top); face.closePath(); for (const x of reels) { const hole = new THREE.Path(); hole.absarc(x, reelY, reelR, 0, Math.PI * 2, true); face.holes.push(hole); }
  shape(new THREE.ExtrudeGeometry(face, { depth: .3, bevelEnabled: false, curveSegments: 40 }), 0, 0, -.2, INK, flat);
  put(F + .02, .26, .42, mid, .13, .02, '#2D312B', { ...flat, bevel: .025 });
  // The reels' cream rims, the bar between them (it meets at the door frame) and the frame itself.
  for (const x of reels) { const rim = new THREE.Shape(); rim.absarc(0, 0, reelR + .23, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, reelR - .012, 0, Math.PI * 2, true); rim.holes.push(hole); shape(new THREE.ExtrudeGeometry(rim, { depth: .34, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 48 }), x, reelY, -.2, CREAM, pale); }
  for (const [a, b] of [[reels[0] + reelR + .15, doorX0 - .1], [doorX1 + .1, reels[1] - reelR - .15]]) put(b - a, .36, .16, (a + b) / 2, reelY, .08, CREAM, { ...pale, bevel: .015 });
  for (const x of [doorX0 - .055, doorX1 + .055]) put(.14, doorTop + .125, .42, x, (doorTop + .125) / 2, -.03, CREAM, { ...pale, bevel: .015 }); put(doorX1 - doorX0 + .25, .14, .42, cx, doorTop + .055, -.03, CREAM, { ...pale, bevel: .015 });
  // The five staff lines over the block.
  put(F, .94, .28, mid, top + .47, -.04, CREAM, { ...pale, bevel: .01 }); for (let i = 0; i < 5; i++) put(F, .088, .06, mid, top + .5 + (2 - i) * .16, .1, i === 2 ? RUST : INK, { ...flat, bevel: .012 }); put(F + .06, .06, .56, mid, 4.85, .04, INK, { ...flat, bevel: .015 });
  // The wordmark, raised off the block.
  const word = art(2048, 300, (c, w, h) => { type(c, 800, 262, .2); c.fillStyle = CREAM; c.textAlign = 'center'; c.fillText('STAFFY', w / 2 + 26, h * .83); }, { transparent: true });
  { const sheet = new THREE.PlaneGeometry(4.3, .63), side = new THREE.MeshStandardMaterial({ map: word, color: '#8c897f', alphaTest: .5, roughness: .6 }); side.name = 'Staffy_frontLetters'; const slices = new THREE.InstancedMesh(sheet, side, 6), m = new THREE.Matrix4(); for (let i = 0; i < 6; i++) slices.setMatrixAt(i, m.makeTranslation(cx, 3.36, .112 + i * .011)); slices.castShadow = true; front.add(slices); panel(word, 4.3, .63, cx, 3.36, .112 + 6 * .011, 0, { parent: front, glowBy: .5 }); }
  // The mark as a hanging sign, in relief on both faces.
  { const x = R - .36, y = 3.42, z = 1.15, size = .86, s = size / 100; put(.06, .06, 1.5, x, 4.18, .72, INK, flat); for (const dz of [-.28, .28]) put(.02, .2, .02, x, 4.07, z + dz, INK, flat); put(.1, 1.1, 1.1, x, y, z, CREAM, { ...pale, bevel: .03 });
    for (const side of [-1, 1]) { const px = x + side * .055, bar = (u, v, w, h, tone, lift = .02) => put(lift, h * s, w * s, px + side * lift / 2, y + (50 - v - h / 2) * s, z + (u + w / 2 - 50) * s, tone, { ...flat, bevel: .003, cast: false }); [4, 9.6, 15.2, 20.8, 26.4].forEach((v, i) => bar(0, v, 100, 3.6, i === 2 ? RUST : INK)); bar(0, 36, 100, 60, INK); bar(30, 62, 40, 8, CREAM, .032); for (const u of [30, 70]) { shape(round(16 * s, .034), px + side * .017, y + (50 - 66) * s, z + (u - 50) * s, CREAM, { ...flat, rz: Math.PI / 2, cast: false }); shape(round(7 * s, .05), px + side * .025, y + (50 - 66) * s, z + (u - 50) * s, RUST, { ...flat, rz: Math.PI / 2, cast: false }); } } }
  // Glass in the reels, a hub turning in each, and two glass doors standing open.
  const glass = new THREE.MeshPhysicalMaterial({ color: '#e9eef2', transparent: true, opacity: .09, roughness: .03, envMapIntensity: 1.3, depthWrite: false, side: THREE.DoubleSide }); glass.name = 'Staffy_glass';
  for (const [i, x] of reels.entries()) {
    const pane = new THREE.Mesh(new THREE.CircleGeometry(reelR, 56), glass); pane.position.set(x, reelY, -.08); front.add(pane);
    reel(front, x, reelY, .02, i ? -.32 : -.26, b => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + i; put(.055, reelR - .2, .05, Math.cos(a + Math.PI / 2) * (reelR + .2) / 2, Math.sin(a + Math.PI / 2) * (reelR + .2) / 2, -.02, CREAM, { to: b, material: wall, rz: a, bevel: .01 }); } shape(round(.3, .13), 0, 0, 0, RUST, { to: b, material: wall, rx: facing }); shape(round(.17, .02), 0, 0, .07, INK, { to: b, material: wall, rx: facing, cast: false }); for (let k = 0; k < 3; k++) put(.05, .33, .03, 0, 0, .085, CREAM, { to: b, material: wall, rz: k * Math.PI / 3, bevel: .008, cast: false }); });
  }
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group(); leaf.position.set(side < 0 ? doorX0 + .03 : doorX1 - .03, 0, -.2); leaf.rotation.y = -side * Math.PI * .44; front.add(leaf); const dir = -side, w = (doorX1 - doorX0) / 2 - .05, h = doorTop - .06, b = createBatch(leaf, { cell: 1e4 }), to = { to: b, material: wall, bevel: .01 };
    for (const u of [.04, w - .04]) put(.08, h, .05, dir * u, h / 2 + .02, 0, INK, to); for (const [v, t] of [[.12, .2], [h - .02, .08]]) put(w, t, .05, dir * w / 2, v, 0, INK, to); shape(new THREE.CapsuleGeometry(.02, .7, 6, 12), dir * (w - .12), 1.2, .07, RUST, { to: b, material: wall }); shape(new THREE.CapsuleGeometry(.02, .7, 6, 12), dir * (w - .12), 1.2, -.07, RUST, { to: b, material: wall }); b.flush('Staffy');
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - .16, h - .26), glass); pane.position.set(dir * w / 2, h / 2 + .08, 0); leaf.add(pane);
  }

  // ── The room ───────────────────────────────────────────────────────────────
  let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // its own dice: the street's stay as they were
  const terrazzo = art(1024, 1024, (c, w, h) => { seed = 7; c.fillStyle = '#DED8C9'; c.fillRect(0, 0, w, h); const tones = [CREAM, '#C9C2B1', SAGE, RUST, DEEP, '#B7AF9C', INK]; for (let i = 0; i < 1500; i++) { const x = chance() * w, y = chance() * h, r = 2 + chance() * chance() * 15, n = 5 + Math.floor(chance() * 3), turn = chance() * 6; c.fillStyle = tones[Math.min(6, Math.floor(chance() * chance() * 8.4))]; for (const [ox, oy] of [[0, 0], [x < 20 ? w : x > w - 20 ? -w : 0, 0], [0, y < 20 ? h : y > h - 20 ? -h : 0]]) { c.beginPath(); for (let k = 0; k < n; k++) { const a = turn + k / n * 6.283, q = r * (.7 + ((k * 37 + i) % 10) * .05); c.lineTo(x + ox + Math.cos(a) * q, y + oy + Math.sin(a) * q); } c.closePath(); c.fill(); } } });
  terrazzo.wrapS = terrazzo.wrapT = THREE.RepeatWrapping; const floor = new THREE.MeshPhysicalMaterial({ map: terrazzo, color: '#ffffff', roughness: .38, clearcoat: .4, clearcoatRoughness: .25 }); floor.name = 'Staffy_floor'; floor.userData.tile = 2.1; batch.add(box(width + .3, .1, depth + .3, 0), floor, { matrix: at(cx, -.04, cz), cast: false });
  put(.16, height, depth, x0 - .02, height / 2, cz, WALL); put(.16, height, depth, x1 + .02, height / 2, cz, WALL); put(width + .3, height, .16, cx, height / 2, back, DEEP); put(width + .3, .12, depth, cx, height + .04, cz, '#FBF9F3', { cast: false });
  for (const x of [L + .12, R - .12]) put(.36, height, .16, x, height / 2, -.26, WALL);
  for (const [x, dir] of [[x0 + .07, 1], [x1 - .07, -1]]) { put(.05, .98, depth - .2, x, .5, cz, PAPER, { material: satin }); put(.08, .035, depth - .2, x, 1.0, cz, INK, { material: satin }); put(.07, .1, depth - .2, x, .05, cz, INK, { material: satin }); STAVE.forEach((tone, i) => put(.04, .066, depth - .1, x - dir * .005, 3.62 + (2 - i) * .108, cz, tone, { material: satin, bevel: .006, cast: false })); }
  // Ceiling lights are reels too: a lit disc, a hub and three spokes.
  const disc = round(.62, .07), rim = new THREE.TorusGeometry(.63, .035, 8, 48);
  for (const [x, z] of [[cx - 2.3, -3.1], [cx + 2.3, -3.1], [cx - 2.3, -7.4], [cx + 2.3, -7.4], [cx, -11.4]]) { batch.add(disc, glow, { matrix: at(x, 3.72, z), cast: false, worldUv: false }); shape(rim, x, 3.72, z, INK, { material: satin, rx: facing, cast: false }); shape(round(.2, .05, 28), x, 3.68, z, INK, { material: satin, cast: false }); shape(round(.075, .06, 20), x, 3.67, z, RUST, { material: satin, cast: false }); for (const a of [0, 2.094, 4.189]) { put(.05, .03, .46, x + Math.sin(a) * .4, 3.68, z + Math.cos(a) * .4, INK, { material: satin, ry: a, cast: false }); put(.008, .5, .008, x + Math.sin(a) * .5, 4.0, z + Math.cos(a) * .5, INK, { bevel: 0, cast: false }); } }

  // The back wall: the stripes run into one big cassette, and its reels turn.
  { const y = 2.62, z = back + .08, W = 4.9, H = 2.95; [SAGE, CREAM, RUST, CREAM, SAGE].forEach((tone, i) => put(width, .066, .04, cx, 3.62 + (2 - i) * .108, z + .01, tone, { material: satin, bevel: .006, cast: false }));
    put(W, H, .1, cx + .13, y - .13, z + .06, INK); put(W, H, .22, cx, y, z + .12, INK, { material: satin, bevel: .03 }); put(W - .1, H - .1, .05, cx, y, z + .22, CREAM, { material: satin, bevel: .015 });
    STAVE.forEach((tone, i) => put(W - .1, .066, .03, cx, 3.62 + (2 - i) * .108, z + .25, tone, { material: satin, bevel: .006, cast: false })); put(3.95, 1.0, .05, cx, 2.22, z + .24, INK, { material: satin, bevel: .012, cast: false }); put(2.1, .13, .05, cx, 2.22, z + .265, SAGE, { material: satin, cast: false });
    for (const side of [-1, 1]) reel(group, cx + side * 1.05, 2.22, z + .3, -.7, b => { shape(round(.43, .07, 48), 0, 0, 0, SAGE, { to: b, material: satin, rx: facing }); for (let k = 0; k < 3; k++) put(.085, .5, .05, 0, 0, .045, RUST, { to: b, material: satin, rz: k * Math.PI / 3, bevel: .012 }); shape(round(.06, .08, 20), 0, 0, .05, CREAM, { to: b, material: satin, rx: facing }); });
    panel(art(2048, 230, (c, w, h) => { type(c, 800, 226, -.03); c.fillStyle = INK; c.textAlign = 'center'; c.fillText('ONE SHARED SONG', w / 2, h * .85, w - 20); }, { transparent: true }), 4.2, .47, cx, 3.0, z + .252);
    panel(art(2048, 120, (c, w, h) => { label(c, 'STAFFY', 10, h * .8, 84, INK); type(c, 800, 84, .1); label(c, 'MADE TOGETHER', w - 10 - c.measureText('MADE TOGETHER').width, h * .8, 84, INK); }, { transparent: true }), 3.95, .231, cx, 1.545, z + .252);
    for (const u of [-1, 1]) for (const v of [-1, 1]) shape(round(.045, .02, 16), cx + u * (W / 2 - .16), y + v * (H / 2 - .16), z + .25, INK, { material: satin, rx: facing, cast: false }); }
  for (const { x, z } of STAFFY_EXTRAS.speakers) { put(.86, 1.9, .62, x, .98, z, INK, { material: satin, bevel: .03 }); for (const [y, r] of [[.62, .32], [1.36, .2]]) { shape(new THREE.TorusGeometry(r, .035, 10, 40), x, y, z + .315, CREAM, { material: satin, cast: false }); shape(new THREE.ConeGeometry(r, .12, 40, 1, true), x, y, z + .26, '#34382F', { rx: -facing, cast: false }); shape(new THREE.SphereGeometry(r * .36, 20, 10), x, y, z + .28, RUST, { material: satin, cast: false }); } }

  // ── Screens ────────────────────────────────────────────────────────────────
  const start = (c, w, h) => { c.textBaseline = 'alphabetic'; c.fillStyle = CREAM; c.fillRect(0, 0, w, h); };
  const session = { slides: 3, seconds: 9, draw(c, w, h, i, t, seconds) {
    start(c, w, h); const enter = ease(t / .7), up = (1 - enter) * 24;
    if (i === 0) {
      type(c, 800, 34); c.fillStyle = INK; c.fillText('Different places. Same song.', 44, 62); label(c, 'SIDE A', w - 140, 58, 19, INK); c.fillRect(44, 80, w - 88, 3);
      [['YOUR FIRST TAKE', 'A guitar idea', SAGE, 44, .1], ['THEIR NEXT VERSE', 'A vocal part', RUST, w - 344, .9]].forEach(([over, name, tone, x, wait], k) => { c.globalAlpha = ease((t - wait) / .5); const y = 112; card(c, x, y, 300, 158, { fill: CREAM, drop: 8 }); label(c, over, x + 22, y + 36, 15); type(c, 800, 33); c.fillStyle = INK; c.fillText(name, x + 22, y + 74); wave(c, x + 22, y + 116, 256, 54, tone, { seed: k + 1, bars: 26, move: t }); c.globalAlpha = 1; });
      const join = Math.min(1, Math.max(0, (t - 1.7) / 1.1)); c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([9, 8]); c.lineDashOffset = -t * 26; for (const side of [-1, 1]) { const x = side < 0 ? 194 : w - 194, to = w / 2 + side * 236; if (join <= 0) continue; c.beginPath(); c.moveTo(x, 286); c.lineTo(x, 286 + 110 * Math.min(1, join * 2)); if (join > .5) c.lineTo(x + (to - x) * (join - .5) * 2, 396); c.stroke(); } c.setLineDash([]);
      c.globalAlpha = ease((t - 2.6) / .6); cassette(c, w / 2 - 200, 292, 400, t * 2.4); c.globalAlpha = 1;
    } else if (i === 1) {
      headline(c, ['Make music.', 'Collaborate.', 'AI can help'], 50, 126 + up, 100); type(c, 600, 28); c.fillStyle = MUTED; wrap(c, 'Share your recording, invite musicians, and build the song together.', 54, 392, 560, 37);
      card(c, 54, 474, 210, 58, { fill: INK, line: 0, drop: 0 }); type(c, 800, 27); c.fillStyle = CREAM; c.fillText('staffy.io', 104, 512); c.globalAlpha = ease((t - .5) / .7); cassette(c, w - 372, 196, 320, t * 2.4); c.globalAlpha = 1;
    } else {
      label(c, '02 / DISCOVER → CONNECT → CREATE', 52, 74, 20); headline(c, ['Find a song.', 'Change its story.'], 50, 180 + up, 96); type(c, 600, 31); c.fillStyle = MUTED; wrap(c, 'A producer has a beat. You have the voice it needs. Find each other on Staffy, build a song together, and share the credit.', 54, 334, 840, 42);
      wave(c, 54, 512, w - 108, 66, SAGE, { bars: 70, seed: 1.3, played: t / seconds, move: t });
    }
    progress(c, w, h, t / seconds);
  } };
  const TRACKS = [['GUITAR', SAGE, [[0, .62], [.66, 1]]], ['VOICE', RUST, [[.2, .56], [.62, .94]]], ['BASS', DEEP, [[.36, 1]]]];
  const tracks = { slides: 1, seconds: 12, draw(c, w, h, _i, t, seconds) {
    start(c, w, h); label(c, 'MAKE IT TOGETHER', 44, 54, 20); headline(c, ['Build on the same song'], 42, 122, 62); const left = 190, right = w - 44, y0 = 176, row = 104, head = (t % 8) / 8;
    TRACKS.forEach(([name, tone, clips], k) => { const y = y0 + k * row, on = ease((t - k * .5) / .5); label(c, name, 44, y + 52, 21, INK); c.fillStyle = PAPER; c.fillRect(left, y, right - left, row - 16); clips.forEach(([a, b], n) => { const x = left + a * (right - left), W = (b - a) * (right - left) * on; c.save(); c.beginPath(); c.rect(x, y, W, row - 16); c.clip(); c.globalAlpha = .3; c.fillStyle = tone; c.fillRect(x, y, W, row - 16); c.globalAlpha = 1; wave(c, x + 8, y + (row - 16) / 2, (b - a) * (right - left) - 16, 58, tone, { seed: 1 + k * .4 + n, bars: Math.round((b - a) * 54) }); c.restore(); }); });
    const x = left + head * (right - left); c.fillStyle = INK; c.fillRect(x - 2, y0 - 12, 4, row * 3 + 6); c.beginPath(); c.arc(x, y0 - 12, 9, 0, 7); c.fill();
    if (t > 4 && t < 10.6) { c.globalAlpha = Math.min(ease((t - 4) / .4), ease((10.6 - t) / .4)); const px = left + .62 * (right - left), y = y0 + row - 6; c.fillStyle = RUST; c.beginPath(); c.arc(px, y + 8, 11, 0, 7); c.fill(); card(c, px + 20, y - 46, 262, 76, { fill: CREAM, line: 3, drop: 6 }); label(c, 'VOICE FEEDBACK', px + 38, y - 18, 15); wave(c, px + 38, y + 8, 220, 24, RUST, { bars: 30, played: (t - 4) / 5 }); c.globalAlpha = 1; }
    type(c, 600, 24); c.fillStyle = MUTED; c.fillText('Record parts, arrange tracks, and try alternate takes together.', 44, h - 38, w - 88); progress(c, w, h, t / seconds);
  } };
  const spark = { slides: 1, seconds: 10, draw(c, w, h, _i, t, seconds) {
    start(c, w, h); label(c, 'AI CREATIVE ASSISTANT', 50, 70, 24); headline(c, ['Start with a', 'spark from AI'], 48, 168, 104); type(c, 600, 28); c.fillStyle = MUTED; c.fillText('Listen first, keep what fits.', 54, 320); label(c, 'YOUR RECORDING', 54, 376, 18); wave(c, 54, 420, w - 108, 58, SAGE, { bars: 64, move: t, played: Math.min(1, t / 3) });
    [['Fresh beat', 3.2, 54], ['Backing idea', 4.2, w / 2 + 12]].forEach(([name, wait, x], k) => { c.globalAlpha = ease((t - wait) / .5); const kept = k === 0 && t > 6.4; card(c, x, 480, w / 2 - 74, 118, { fill: kept ? SAGE : CREAM, drop: 8 }); type(c, 800, 34); c.fillStyle = INK; c.fillText(name, x + 24, 526); wave(c, x + 24, 566, w / 2 - 122, 40, kept ? INK : RUST, { bars: 30, seed: 2 + k, move: t }); c.globalAlpha = 1; }); progress(c, w, h, t / seconds);
  } };
  const PATTERN = ['1000100010001010', '0010001000100010', '0000100000001000', '1001000100100100'], TONES = [RUST, CREAM, SAGE, DEEP];
  const pads = { slides: 1, seconds: 8, draw(c, w, h, _i, t) { c.fillStyle = '#2A2E28'; c.fillRect(0, 0, w, h); const beat = t * 8, step = Math.floor(beat) % 16, fade = 1 - beat % 1, size = w / 4; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const hit = PATTERN[r][step] === '1' && (step + r) % 4 === k; c.fillStyle = TONES[r]; c.globalAlpha = hit ? .45 + fade * .55 : .3; c.fillRect(k * size + 14, r * size + 14, size - 28, size - 28); } c.globalAlpha = 1; } };

  // Everything on the walls is framed like the site's cards.
  const framed = (w, h, y, z, side, tone = CREAM) => { const x = side < 0 ? x0 + .09 : x1 - .09, dir = side < 0 ? 1 : -1; put(.04, h, w, x, y - .07, z + dir * -.07, INK, { cast: false }); put(.07, h, w, x + dir * .02, y, z, INK, { material: satin, bevel: .01 }); if (tone) put(.02, h - .05, w - .05, x + dir * .05, y, z, tone, { bevel: .004, cast: false }); return [x + dir * .063, side < 0 ? facing : -facing]; };
  framed(3.3, 1.96, 2.14, -5.7, -1); screen(3.05, 1.72, x0 + .2, 2.14, -5.7, facing, session, SITE, { bezel: .03 });
  const POSTS = [['01 — DISCOVER', ['Hear what’s', 'next. Early.'], 'Discover songs while they’re still taking shape. Find artists looking for your instrument, your genre, or the words only you could write.', SAGE], ['02 — COLLABORATE', ['Your part could', 'change it.'], 'Offer a vocal, a bassline, a different direction. Build on each other’s ideas, and keep the conversation with the song.', RUST], ['03 — SUPPORT', ['Great ears', 'count, too.'], 'You don’t need to play an instrument to move music forward. Share useful feedback and follow artists whose songs you believe in.', DEEP]];
  POSTS.forEach(([over, lines, text, tone], i) => { const z = -7.46 + i * 1.78, [x, ry] = framed(1.42, 1.66, 2.3, z, 1); panel(art(860, 1010, (c, w) => { label(c, over, 52, 92, 34); c.fillStyle = tone; c.fillRect(52, 122, w - 104, 12); headline(c, lines, 50, 262, 112); type(c, 600, 45); c.fillStyle = MUTED; wrap(c, text, 52, 482, w - 104, 60); wave(c, 52, 918, w - 104, 84, tone, { bars: 34, seed: 1 + i * .5 }); }, { transparent: true }), 1.36, 1.6, x, 2.3, z, ry, { glowBy: .06 });
    // …and a pair of headphones waiting under each one.
    const sx = x1 - .24; put(.34, .05, 1.1, sx, 1.1, z, INK, { material: satin }); put(.025, .32, .025, sx, 1.28, z, INK, { material: metal }); shape(new THREE.TorusGeometry(.13, .016, 10, 30, Math.PI), sx, 1.31, z, INK, { material: satin, ry: facing }); shape(new THREE.TorusGeometry(.128, .02, 8, 16, Math.PI * .5), sx, 1.315, z, tone, { material: soft, ry: facing, rx: 0, rz: 0 }); for (const u of [-1, 1]) { shape(round(.07, .05, 28), sx, 1.27, z + u * .13, tone, { material: satin, rx: facing }); shape(round(.058, .04, 28), sx, 1.27, z + u * .098, '#2A2E28', { material: soft, rx: facing }); } });
  { const z = -9.24, [x, ry] = framed(1.42, 1.66, 2.3, z, 1, INK); panel(art(860, 1010, (c, w) => { drawMark(c, 54, 60, 190, { ink: CREAM, ground: INK }); headline(c, ['Music in', 'the making.'], 52, 420, 124, CREAM); headline(c, ['You in', 'the mix.'], 52, 700, 124, SAGE); label(c, 'STAFFY.IO', 54, 930, 38, CREAM); }, { transparent: true }), 1.36, 1.6, x, 2.3, z, ry, { glowBy: .1 }); }

  // Two tables: the app, and a spark to start from.
  const table = (x, z) => { put(2.0, .07, 1.1, x, .875, z, CREAM, { material: satin, bevel: .02 }); put(2.0, .05, 1.1, x, .815, z, INK, { material: satin }); for (const u of [-.92, .92]) { for (const v of [-.46, .46]) put(.05, .8, .05, x + u, .4, z + v, INK, { material: satin }); put(.05, .05, .92, x + u, .12, z, INK, { material: satin }); } STAVE.forEach((tone, i) => put(1.84, .03, .1, x, .13, z - .3 + i * .15, tone, { material: satin })); };
  const [first, second] = STAFFY_PLAN.tables; table(first.x, first.z); table(second.x, second.z);
  const stand = (x, z, ry, tilt = -.12) => { put(.98, .025, .6, x, .925, z + .22, '#cfd0ca', { material: metal, ry }); put(.1, .4, .08, x, 1.05, z - .08, INK, { material: satin, ry }); return { rx: tilt, bezel: .03 }; };
  screen(.98, .64, first.x - .4, 1.3, first.z + .02, .12, live.site('STAFFY.IO'), SITE, stand(first.x - .4, first.z, .12));
  phone(first.x + .56, first.z + .06, -.16, { slides: 1, seconds: 10, draw(c, w, h, _i, t, _n, s) { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); const shot = picture('/images/products/staffy-mobile.webp', s.invalidate); if (shot.ready) { const k = w / shot.img.width, spare = Math.max(0, shot.img.height * k - h); c.drawImage(shot.img, 0, -spare * ease((t - 1.5) / 5), w, shot.img.height * k); } } }, APP); put(.3, .05, .22, first.x + .56, .935, first.z + .03, INK, { material: satin, ry: -.16 });
  screen(.98, .64, second.x - .4, 1.3, second.z - .12, .1, spark, SITE, { rx: -.12, bezel: .03 }); put(.1, .4, .08, second.x - .4, 1.05, second.z - .21, INK, { material: satin }); put(.5, .025, .26, second.x - .4, .925, second.z - .16, INK, { material: satin });
  put(.6, .06, .6, second.x + .52, .945, second.z - .02, INK, { material: satin, bevel: .02, rx: .1 }); screen(.52, .52, second.x + .52, 1.005, second.z - .02, 0, pads, null, { rx: -facing + .1, bezel: .015 });
  { const x = second.x - .34, z = second.z + .32, n = 21, k = 1.04 / n; put(1.12, .06, .3, x, .94, z, INK, { material: satin, bevel: .015 }); for (let i = 0; i < n; i++) put(k - .004, .02, .2, x - .52 + (i + .5) * k, .975, z + .035, CREAM, { material: satin, bevel: .003, cast: false }); for (let i = 0; i < n - 1; i++) if (![2, 6].includes(i % 7)) put(k * .55, .022, .12, x - .52 + (i + 1) * k, .99, z - .005, INK, { material: satin, bevel: .003, cast: false }); for (let i = 0; i < 4; i++) shape(round(.014, .03, 14), x - .46 + i * .07, .98, z - .115, i ? SAGE : RUST, { material: satin, cast: false }); }
  const tag = (text, x, z, w = 1.5) => panel(art(900, 120, (c, W, H) => { card(c, 6, 6, W - 26, H - 26, { drop: 12, line: 5 }); type(c, 800, 52, -.02); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(text, W / 2 - 8, 70); }, { transparent: true }), w, w * 120 / 900, x, .62, z + .57, 0, { glowBy: .3 });
  tag('Out now on the App Store', first.x, first.z); tag('Your part. Their part.', second.x, second.z);

  // ── Instruments ────────────────────────────────────────────────────────────
  const bodyShape = new THREE.Shape(); { const p = [[.045, .15], [.1, .215], [.15, .185], [.138, .08], [.122, 0], [.165, -.1], [.15, -.2], [.07, -.25], [0, -.252], [-.07, -.25], [-.15, -.2], [-.165, -.1], [-.122, 0], [-.145, .1], [-.15, .215], [-.1, .255], [-.045, .15]].map(([u, v]) => new THREE.Vector2(u, v)); bodyShape.moveTo(p[0].x, p[0].y); bodyShape.splineThru([...p.slice(1), p[0]]); }
  const guitarBody = extrude(bodyShape, .045, .009), guard = extrude(bodyShape, .004, 0);
  const guitar = (x, y, z, ry, tone) => { const lean = -.14, c = Math.cos(ry), s = Math.sin(ry), on = (u, v, d) => { const dy = v * Math.cos(lean) - d * Math.sin(lean), dz = v * Math.sin(lean) + d * Math.cos(lean); return [x + u * c + dz * s, y + dy, z - u * s + dz * c]; }, bit = (w, h, d, u, v, o, color, material = satin) => { const [X, Y, Z] = on(u, v, o); put(w, h, d, X, Y, Z, color, { material, ry, rx: lean, bevel: .004 }); }; const k = 1.35, big = new THREE.Vector3(k, k, 1), [X, Y, Z] = on(0, 0, 0); shape(guitarBody, X, Y, Z, tone, { material: satin, ry, rx: lean, scale: big }); const [gx, gy, gz] = on(.03, -.02, .054); shape(guard, gx, gy, gz, CREAM, { material: satin, ry, rx: lean, scale: new THREE.Vector3(k * .6, k * .66, 1), cast: false }); bit(.058, .66, .028, 0, .5, .05, '#B98A5A'); bit(.046, .7, .006, 0, .47, .067, INK); bit(.085, .17, .024, .012, .9, .045, '#B98A5A'); for (const v of [.02, -.1]) bit(.11, .034, .02, 0, v, .068, INK); bit(.12, .03, .02, 0, -.2, .068, '#d9d9d2', metal); for (let i = 0; i < 6; i++) bit(.002, 1.02, .002, -.019 + i * .0076, .31, .079, '#e6e2d6', metal); for (let i = 0; i < 6; i++) bit(.03, .012, .012, -.045, .84 + i * .024, .045, '#d9d9d2', metal); };
  const cymbal = (x, y, z, r) => { shape(new THREE.ConeGeometry(r, .035, 40, 1, true), x, y, z, '#D8B25A', { material: metal, rx: .16 }); shape(new THREE.SphereGeometry(r * .2, 18, 8, 0, 6.3, 0, 1.4), x, y, z, '#D8B25A', { material: metal, rx: .16 }); shape(round(.012, y - .3, 10), x, (y + .3) / 2, z, '#cfd0ca', { material: metal }); };
  const drum = (r, h, x, y, z, tone, rx = 0) => { shape(round(r, h, 44), x, y, z, tone, { material: satin, rx }); for (const u of [-1, 1]) { const dy = Math.cos(rx) * u * h / 2, dz = Math.sin(rx) * u * h / 2; shape(new THREE.TorusGeometry(r + .006, .014, 8, 44), x, y + dy, z + dz, CREAM, { material: satin, rx: rx + facing }); shape(round(r - .008, .008, 40), x, y + dy, z + dz, '#F7F4EA', { rx, cast: false }); } };
  // The window displays: a drum kit wearing the mark, and a guitar with its amp.
  { const { x, z } = STAFFY_PLAN.drums; put(2.0, .34, 1.1, x, .17, z, INK, { material: satin, bevel: .02 }); put(2.04, .03, 1.14, x, .35, z, CREAM, { material: satin }); drum(.36, .42, x, .74, z + .08, RUST, facing); panel(art(512, 512, (c, w) => { c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fillStyle = '#F7F4EA'; c.fill(); drawMark(c, w * .23, w * .22, w * .54); }, { transparent: true }), .68, .68, x, .74, z + .302, 0, { glowBy: .08 }); drum(.17, .18, x - .2, 1.24, z, SAGE, .2); drum(.17, .18, x + .2, 1.24, z, SAGE, .2); drum(.22, .4, x + .68, .62, z - .12, SAGE); drum(.18, .13, x - .64, .88, z - .1, CREAM); for (const a of [0, 2.1, 4.2]) put(.018, .5, .018, x - .64 + Math.cos(a) * .1, .58, z - .1 + Math.sin(a) * .1, '#cfd0ca', { material: metal }); cymbal(x - .52, 1.72, z - .2, .25); cymbal(x + .6, 1.86, z - .2, .28); }
  { const { x, z } = STAFFY_PLAN.guitar; put(2.0, .34, 1.1, x, .17, z, INK, { material: satin, bevel: .02 }); put(2.04, .03, 1.14, x, .35, z, CREAM, { material: satin }); put(.86, .74, .4, x + .46, .735, z - .1, SAGE, { material: satin, bevel: .03 }); put(.74, .5, .02, x + .46, .66, z + .1, '#D8D2C2', { bevel: .006 }); for (let i = 0; i < 9; i++) put(.72, .006, .012, x + .46, .46 + i * .05, z + .112, '#B7AF9C', { bevel: 0, cast: false }); put(.74, .1, .02, x + .46, 1.0, z + .1, INK, { material: satin }); for (let i = 0; i < 6; i++) shape(round(.022, .03, 16), x + .18 + i * .11, 1.0, z + .12, i === 5 ? RUST : CREAM, { material: satin, rx: facing, cast: false }); guitar(x - .46, .78, z + .12, .22, RUST); for (const u of [-.1, .1]) put(.02, .3, .22, x - .46 + u, .5, z + .1, INK, { material: metal, rx: -.3 }); }

  // The recording corner: a rug like a reel, a stool, a microphone, foam on the wall around the session.
  { const b = STAFFY_PLAN.booth; for (const [r, tone, h] of [[1.4, INK, .02], [1.24, CREAM, .026], [.62, RUST, .032], [.3, INK, .036]]) shape(round(r, h, 60), b.x, .012 + h / 2, b.z, tone, { material: soft, cast: false });
    shape(round(.21, .06, 32), b.x, .7, b.z, RUST, { material: soft }); shape(round(.2, .03, 32), b.x, .66, b.z, INK, { material: satin }); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .78; put(.025, .68, .025, b.x + Math.cos(a) * .15, .34, b.z + Math.sin(a) * .15, INK, { material: satin, rz: Math.cos(a) * .12, rx: -Math.sin(a) * .12 }); }
    const mx = b.x - .1, mz = b.z + .52; shape(round(.17, .03, 32), mx + .4, .055, mz, INK, { material: satin }); shape(round(.014, 1.5, 12), mx + .4, .8, mz, '#cfd0ca', { material: metal }); shape(round(.011, .62, 10), mx + .14, 1.62, mz, '#cfd0ca', { material: metal, rz: 1.26 }); shape(round(.04, .16, 24), mx - .14, 1.42, mz, INK, { material: metal }); shape(new THREE.CapsuleGeometry(.041, .07, 8, 24), mx - .14, 1.55, mz, '#b9bcb2', { material: metal }); shape(new THREE.TorusGeometry(.09, .008, 8, 36), mx - .14, 1.53, mz - .13, INK, { material: satin }); shape(new THREE.CircleGeometry(.086, 30), mx - .14, 1.53, mz - .13, '#3a3e36', { material: soft, cast: false, ry: Math.PI });
    guitar(b.x - 1.25, .46, b.z - 1.5, .7, DEEP); for (const u of [-.1, .1]) put(.02, .36, .24, b.x - 1.22 + u, .2, b.z - 1.5, INK, { material: metal, rx: -.3 });
    const tile = .4, ridge = new THREE.Shape(); ridge.moveTo(-tile / 2, 0); for (let i = 0; i < 4; i++) { const a = -tile / 2 + i * tile / 4; ridge.lineTo(a + tile / 8, .075); ridge.lineTo(a + tile / 4, .012); } ridge.lineTo(tile / 2, 0); ridge.closePath(); const foam = new THREE.ExtrudeGeometry(ridge, { depth: tile - .008, bevelEnabled: false }); foam.translate(0, 0, -(tile - .008) / 2); foam.rotateX(facing); // ridges stand up out of the wall
    const z0 = b.z + .02, y0 = 2.14; for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { if (i > 1 && i < 6 && j > 0 && j < 4) continue; shape(foam, x0 + .09, y0 + (j - 2) * tile, z0 + (3.5 - i) * tile, (i + j) % 2 ? SAGE : DEEP, { material: soft, ry: facing, rz: (i + j) % 2 ? 0 : facing, cast: false }); }
    screen(1.52, 1.12, x0 + .14, y0, z0, facing, tracks, SITE, { bezel: .035 }); }

  // The desk is the mark again: five lines over a block with two reels. And a wall of tapes.
  const d = STAFFY_PLAN.counter; put(d.width, .8, d.depth, d.x, .4, d.z, INK, { material: satin, bevel: .02 }); put(d.width - .06, .24, d.depth - .06, d.x, .92, d.z, CREAM, { material: satin }); for (let i = 0; i < 5; i++) put(d.width + (i ? 0 : .08), .026, d.depth + (i ? 0 : .08), d.x, 1.035 - i * .05, d.z, i === 2 ? RUST : INK, { material: satin, bevel: .008 });
  { const z = d.z + d.depth / 2, y = .39; put(1.7, .13, .05, d.x, y, z, CREAM, { material: satin, cast: false }); for (const u of [-.85, .85]) { shape(round(.29, .06, 48), d.x + u, y, z, CREAM, { material: satin, rx: facing, cast: false }); shape(round(.127, .1, 32), d.x + u, y, z, RUST, { material: satin, rx: facing, cast: false }); } }
  screen(.52, .33, d.x - 1.35, 1.27, d.z - .05, Math.PI + .2, tracks, null, { rx: .1, bezel: .02 }); put(.5, .02, .32, d.x - 1.35, 1.07, d.z - .18, '#cfd0ca', { material: metal, ry: .2 });
  const tape = (x, y, z, tone, ry, rx = 0) => { const s = Math.sin(ry), c = Math.cos(ry), on = (w, h, u, v, o, color) => put(w, h, .008, x + u * c + o * s, y + v, z - u * s + o * c, color, { material: satin, ry, rx, bevel: .002, cast: false }); put(.27, .172, .03, x, y, z, tone, { material: satin, ry, rx, bevel: .008 }); on(.23, .075, 0, .035, .016, tone === CREAM ? PAPER : CREAM); on(.23, .012, 0, .05, .021, tone === RUST ? DEEP : RUST); on(.15, .04, 0, -.035, .016, tone === INK ? '#4A4F46' : INK); for (const u of [-.045, .045]) on(.022, .022, u, -.035, .021, CREAM); };
  tape(d.x + .7, 1.15, d.z + .22, SAGE, .3, -.2); tape(d.x + 1.02, 1.15, d.z + .16, RUST, -.1, -.2); tape(d.x + 1.36, 1.15, d.z + .2, CREAM, -.35, -.2);
  for (const { x, z, w, d: deep } of STAFFY_EXTRAS.shelves) { put(.03, 2.3, w, x + deep / 2 - .02, 1.15, z, DEEP, { material: satin }); for (const u of [-w / 2, w / 2]) put(deep, 2.3, .05, x, 1.15, z + u, INK, { material: satin }); const rows = 8, columns = 8; for (let j = 0; j <= rows; j++) put(deep, .03, w, x, .1 + j * .27, z, INK, { material: satin }); for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) { if (chance() < .07) continue; tape(x - .02 + chance() * .03, .115 + j * .27 + .088, z - w / 2 + (i + .5) * w / columns, [CREAM, SAGE, RUST, DEEP, INK, CREAM, SAGE][Math.floor(chance() * 7)], -facing + (chance() - .5) * .12); } }
  put(1.9, .02, 1.0, cx, .018, -.86, INK, { material: soft, cast: false }); panel(art(760, 300, (c, w) => { type(c, 800, 104); c.fillStyle = CREAM; c.textAlign = 'center'; c.fillText('Make it', w / 2, 132); c.fillText('together.', w / 2, 232); }, { transparent: true }), 1.7, .67, cx, .034, -.86, 0, { rx: -facing });

  batch.flush('Staffy'); facade.flush('StaffyFront');
  const lamp = low ? null : new THREE.PointLight('#fff4e2', 15, 15, 1.8); if (lamp) { lamp.position.set(cx, 3.2, -6.4); group.add(lamp); }
  const host = character({ who: 'staffy', habit: 'host', roams: true, low, room: 'staffy' }); host.group.position.set(d.x - .62, 0, d.z - .95); group.add(host.group);
  const ready = lettered(fontSheet().then(() => Promise.all([800, 600].map(weight => document.fonts.load(`${weight} 40px Archivo`)))));

  const V = (x, y, z) => new THREE.Vector3(x, y, z), site = { href: SITE, external: true, zone: 'staffy' };
  return {
    group, front, ready, characters: [host], lamp,
    room: lightRoom(.8, V(cx, 2.1, -5.6)),
    stations: [
      { id: 'staffy', label: 'Visit staffy.io', ...site, zone: undefined, outside: true, anchor: V(cx, 2.55, .35), position: V(cx, 0, 1.6), radius: 3.2 },
      { id: 'staffy-song', label: 'Different places. Same song.', ...site, anchor: V(x0 + .2, 1.12, -5.7), position: V(-15.3, 0, -5.7), radius: 2.6 },
      { id: 'staffy-app', label: 'Get it on the App Store', ...site, href: APP, anchor: V(first.x + .56, 1.95, first.z), position: V(first.x + .3, 0, first.z + 1.2), radius: 2.1 },
      { id: 'staffy-idea', label: 'How Staffy works', ...site, href: `${SITE}#the-idea`, anchor: V(x1 - .2, 1.3, -5.68), position: V(-9.1, 0, -5.7), radius: 2.3 },
      { id: 'staffy-story', label: 'How we built Staffy', href: '/products/staffy/', zone: 'staffy', anchor: V(d.x, 1.5, d.z + .3), position: V(d.x, 0, d.z + 1.3), radius: 2.3 },
    ],
    update(time, paused) { if (paused) return; for (const [g, speed] of turning) g.rotation.z = time * speed; },
    setNight(value) { glow.emissiveIntensity = 1.5 - value * .1; lit.emissiveIntensity = .05 + value * .3; },
  };
}
