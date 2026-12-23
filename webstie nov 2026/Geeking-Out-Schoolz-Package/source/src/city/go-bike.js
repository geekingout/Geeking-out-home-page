import * as THREE from 'three';
import { DISPLAY, INK, ORANGE, PAPER, drawMark, markWidth } from '../brand.js';
import { markDecal, pillow, ring, setDetail, stroke } from '../robot-parts.js';
import { canvasTexture } from '../textures.js';
import { GO_BIKE } from '../drive.js';
import { box, createBatch, fromGeometry } from './batch.js';
import { groundShade, headlight } from './go-car.js';

/**
 * The GO bike: an electric café racer in brand orange, left in a yard for whoever goes looking. Made up like the car,
 * nobody's design. It faces +X, its wheels stand on y = 0, and drive.js decides where it can go.
 */
const { clamp } = THREE.MathUtils, DARK = '#2a2322', STEEL = '#c9cccd', WHEEL = GO_BIKE.wheel, AXLE = GO_BIKE.wheelbase / 2;
const HEAD = [.47, .9], RAKE = Math.atan2(AXLE - HEAD[0], HEAD[1] - WHEEL), REACH = Math.hypot(AXLE - HEAD[0], HEAD[1] - WHEEL);
const TANK = { x: .12, y: .905, rx: .285, ry: .13, rz: .15, soft: .55 };
/** How far out the side of the tank is at a spot on it. */
const tankSide = (u, v) => { const e = 2 / TANK.soft, w = Math.max(0, 1 - Math.abs(v / TANK.ry) ** e) ** (TANK.soft / 2); return TANK.rz * w * Math.max(0, 1 - Math.abs(u / (TANK.rx * Math.max(w, .01))) ** e) ** (TANK.soft / 2); };

export function createGoBike(scene, { low = false } = {}) {
  setDetail(low ? .6 : 1);
  const group = new THREE.Group(), body = new THREE.Group(), seat = new THREE.Object3D(); group.name = 'GoBike'; group.userData.street = true; group.add(body); scene.add(group);
  const named = (m, name) => { m.name = `GoBike_${name}`; return m; }, tinted = (name, extra) => named(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, ...extra }), name);
  const paint = named(new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: .34, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }), 'paint'), dark = tinted('dark', { roughness: .52, metalness: .25 }), metal = tinted('metal', { roughness: .24, metalness: .92 }), soft = tinted('seat', { roughness: .68 });
  const lamp = named(new THREE.MeshStandardMaterial({ color: '#fff3df', emissive: '#ffd9a6', emissiveIntensity: 1.3 }), 'lamp'), tail = named(new THREE.MeshStandardMaterial({ color: '#d8321c', emissive: '#ff2a12', emissiveIntensity: .7 }), 'tail');
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  /** Everything that turns together becomes a few meshes, one per material. */
  const piece = parent => { const batch = createBatch(parent, { cell: 1e4 }); return { add(geometry, material, x, y, z, tint = '#ffffff', { rx = 0, ry = 0, rz = 0, scale = one, cast = true } = {}) { batch.add(geometry.isBufferGeometry ? fromGeometry(geometry) : geometry, material, { matrix: m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), scale), tint, cast, worldUv: false }); }, done() { batch.flush('GoBike'); } }; };
  const rod = (r, length, around = 14) => new THREE.CylinderGeometry(r, r, length, around), across = { rx: Math.PI / 2 };

  // ── Frame, motor, tank and seat ────────────────────────────────────────────
  const b = piece(body);
  b.add(pillow(TANK.rx, TANK.ry, TANK.rz, TANK.soft, { around: 44, up: 26 }), paint, TANK.x, TANK.y, 0, ORANGE, { rz: -.05 }); b.add(rod(.034, .02, 24), metal, TANK.x + .07, TANK.y + .127, 0, STEEL); b.add(box(.5, .012, .05, .004), paint, TANK.x - .01, TANK.y + .128, 0, INK, { rz: -.05 });
  b.add(pillow(.35, .052, .125, .5, { around: 40, up: 14 }), soft, -.34, .815, 0, PAPER, { rz: .03 }); for (let i = 0; i < 6; i++) b.add(box(.012, .012, .2, .004), soft, -.56 + i * .085, .866, 0, '#d9cdb9', { cast: false });
  b.add(pillow(.2, .085, .118, .6, { around: 34, up: 16 }), paint, -.64, .858, 0, ORANGE, { rz: -.16 }); b.add(pillow(.02, .024, .07, .5, { around: 20, up: 10 }), tail, -.838, .892, 0);
  b.add(stroke([[.44, .9, 0], [.1, .775, 0], [-.35, .745, 0], [-.78, .81, 0]], .023), dark, 0, 0, 0, DARK);
  for (const s of [-1, 1]) {
    b.add(stroke([[.43, .84, s * .03], [.36, .52, s * .1], [.18, .285, s * .115], [-.16, .285, s * .115], [-.2, .5, s * .105], [-.52, .76, s * .085]], .0175), dark, 0, 0, 0, DARK);
    b.add(stroke([[-.13, .4, s * .1], [-.42, .345, s * .115], [-AXLE, WHEEL, s * .115]], .022), metal, 0, 0, 0, STEEL); b.add(rod(.026, .03, 18), dark, -AXLE, WHEEL, s * .135, DARK, across);
    { const from = [-.44, .72], to = [-.6, .37], a = Math.atan2(to[0] - from[0], from[1] - to[1]), mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]; b.add(rod(.012, .38), metal, mid[0], mid[1], s * .125, STEEL, { rz: a }); for (let i = 0; i < 8; i++) { const t = (i + 1) / 10; b.add(ring(.028, .0065, 16), paint, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, s * .125, ORANGE, { rx: Math.PI / 2, cast: false }); } }
    b.add(rod(.015, .13), dark, -.17, .345, s * .19, DARK, across); b.add(rod(.02, .09), dark, -.17, .345, s * .2, '#171314', across);
    b.add(rod(.112, .03, 40), paint, .1, .5, s * .137, ORANGE, across); b.add(ring(.112, .009, 40), metal, .1, .5, s * .15, STEEL); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add(rod(.007, .01, 8), metal, .1 + Math.cos(a) * .094, .5 + Math.sin(a) * .094, s * .154, STEEL, { ...across, cast: false }); }
  }
  b.add(pillow(.245, .185, .125, .34, { around: 36, up: 18 }), dark, .1, .5, 0, DARK); for (let i = 0; i < 5; i++) { b.add(box(.4, .011, .285, .003), metal, .1, .63 - i * .024, 0, '#8f9293', { cast: false }); b.add(box(.012, .15, .22, .003), metal, .355 - i * .022, .5, 0, '#8f9293', { cast: false }); }
  b.add(box(.3, .15, .16, .03), dark, -.24, .62, 0, DARK, { rz: -.1 }); b.add(rod(.05, .245, 20), metal, -.1, .4, 0, STEEL, across); b.add(stroke([[-.08, .43, -.135], [-AXLE, WHEEL + .055, -.135]], .008), dark, 0, 0, 0, '#171314'); b.add(stroke([[-.08, .37, -.135], [-AXLE, WHEEL - .055, -.135]], .008), dark, 0, 0, 0, '#171314');
  // Behind the seat, the plate.
  b.add(stroke([[-.7, .8, 0], [-.86, .72, 0], [-.92, .62, 0]], .011), dark, 0, 0, 0, DARK); b.add(box(.012, .125, .2, .004), dark, -.932, .585, 0, INK, { rz: -.22 }); b.done();
  const flat = (texture, name, more) => named(new THREE.MeshStandardMaterial({ map: texture, transparent: true, depthWrite: false, roughness: .4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...more }), name), stick = (geometry, material, parent, x, y, z, ry = 0, rz = 0) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(0, ry, rz, 'YXZ'); mesh.renderOrder = 1; mesh.name = material.name; mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const plate = canvasTexture(320, 200, (c, w, h) => { c.fillStyle = PAPER; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 18); c.fill(); drawMark(c, 34, 42, 62); c.fillStyle = INK; c.font = `400 78px ${DISPLAY}`; c.textAlign = 'right'; c.fillText('07', w - 34, 105); c.font = '700 30px Manrope, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('GOHATTAN', w / 2, 158); }); stick(new THREE.PlaneGeometry(.19, .118), flat(plate, 'plate'), body, -.9395, .586, 0, -Math.PI / 2);
  const mark = markDecal({ g: PAPER, o: INK }); if (mark) { const w = .27, decal = flat(mark, 'mark'); for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(w, w / mark.userData.aspect, 18, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * s, v = p.getY(i); p.setXYZ(i, u, v, s * (tankSide(u, v) + .003)); } g.computeVertexNormals(); stick(g, decal, body, TANK.x - .01, TANK.y - .005, 0, 0, -.05); } }
  // The stand it leans on while nobody rides it.
  const stand = new THREE.Group(); body.add(stand); { const p = piece(stand); p.add(stroke([[-.12, .3, -.1], [-.08, .16, -.17], [-.02, .035, -.235]], .012), metal, 0, 0, 0, STEEL); p.add(pillow(.035, .008, .022, .5, { around: 16, up: 8 }), dark, -.015, .034, -.24, DARK); p.done(); }

  // ── Front end: turns with the bars, along the slant of the fork ────────────
  const slant = new THREE.Group(), front = new THREE.Group(); slant.position.set(...HEAD, 0); slant.rotation.z = RAKE; slant.add(front); body.add(slant);
  const f = piece(front); for (const s of [-1, 1]) {
    f.add(rod(.019, .36), metal, 0, -.1, s * .098, STEEL); f.add(rod(.027, .4, 18), dark, 0, -REACH + .19, s * .098, DARK); f.add(rod(.03, .016, 18), paint, 0, -.26, s * .098, ORANGE);
    f.add(stroke([[0, .085, 0], [0, .092, s * .09], [-.03, .148, s * .19], [-.068, .142, s * .27], [-.084, .136, s * .4]], .0115), metal, 0, 0, 0, STEEL); f.add(rod(.0195, .135, 16), dark, -.08, .138, s * .335, '#171314', { rx: Math.PI / 2 - s * .0, ry: s * .1 }); f.add(rod(.022, .012, 16), paint, -.088, .1355, s * .408, ORANGE, across);
    f.add(stroke([[-.045, .145, s * .25], [0, .135, s * .3], [.004, .128, s * .39]], .006), metal, 0, 0, 0, STEEL); f.add(stroke([[-.06, .15, s * .285], [-.03, .24, s * .33], [-.045, .295, s * .37]], .006), dark, 0, 0, 0, DARK); f.add(pillow(.012, .052, .06, .85, { around: 24, up: 12 }), dark, -.045, .305, s * .385, DARK, { rz: -RAKE });
    f.add(rod(.022, .035, 14), dark, 0, -REACH, s * .11, DARK, across);
  }
  f.add(box(.075, .026, .26, .01), dark, 0, .06, 0, DARK); f.add(box(.075, .026, .26, .01), dark, 0, -.1, 0, DARK); f.add(rod(.045, .04, 24), dark, .012, .1, 0, DARK, { rz: -.5 });
  { const fender = new THREE.CylinderGeometry(WHEEL + .035, WHEEL + .035, .125, 26, 1, true, -.62, 1.75); fender.rotateX(Math.PI / 2); f.add(fender, paint, 0, -REACH, 0, ORANGE, { rz: 2.95 }); }
  const lx = .185, ly = -.05; f.add(pillow(.085, .1, .1, .95, { around: 34, up: 18 }), dark, lx, ly, 0, DARK, { rz: -RAKE }); f.done();
  const eye = new THREE.Group(); eye.position.set(lx, ly, 0); eye.rotation.z = -RAKE; front.add(eye); { const p = piece(eye); p.add(ring(.093, .02, 44), paint, .066, 0, 0, ORANGE, { ry: Math.PI / 2 }); p.add(new THREE.SphereGeometry(.09, 30, 12, 0, Math.PI * 2, 0, .95), lamp, .028, 0, 0, '#ffffff', { rz: -Math.PI / 2, cast: false }); p.done(); } // the headlamp is the O of the mark

  // ── Wheels ─────────────────────────────────────────────────────────────────
  const wheel = parent => {
    const spin = new THREE.Group(), p = piece(spin); parent.add(spin); p.add(new THREE.TorusGeometry(WHEEL - .056, .056, low ? 10 : 16, low ? 30 : 52), dark, 0, 0, 0, '#171415', { scale: new THREE.Vector3(1, 1, 1.12) }); for (const s of [-1, 1]) p.add(ring(WHEEL - .108, .011, 44), paint, 0, 0, s * .036, ORANGE); p.add(new THREE.CylinderGeometry(WHEEL - .1, WHEEL - .1, .08, 44, 1, true), dark, 0, 0, 0, DARK, across);
    for (let i = 0; i < 6; i++) for (const s of [-.16, .16]) { const a = i / 6 * Math.PI * 2 + s, r = .125; p.add(box(.17, .016, .02, .004), dark, Math.cos(a) * r, Math.sin(a) * r, 0, '#40383a', { rz: a }); } p.add(rod(.042, .15, 22), dark, 0, 0, 0, DARK, across); for (const s of [-1, 1]) p.add(rod(.105, .005, 34), metal, 0, 0, s * .064, STEEL, across); p.done(); return spin;
  };
  const back = new THREE.Group(), nose = new THREE.Group(); back.position.set(-AXLE, WHEEL, 0); body.add(back); nose.position.set(0, -REACH, 0); front.add(nose); const spins = [wheel(back), wheel(nose)];

  const shade = groundShade(2.5, 1.05); group.add(shade); const beam = headlight(8, 3.4); beam.position.set(.8, .02, 0); group.add(beam);
  // The robot's hips over the seat; it faces the way the bike does.
  seat.position.set(-.24, .085, 0); seat.rotation.y = Math.PI / 2; body.add(seat);

  let lean = 0, pitch = 0, was = 0, y = null; body.rotation.order = 'YXZ';
  return {
    group, seat, get position() { return group.position; }, paint,
    /** Puts the model where the riding rules say it is; it leans into a turn, and onto its stand when it is left. */
    show(bike, dt = 0, ground = 0, ridden = false) {
      y = y === null || !dt || Math.hypot(group.position.x - bike.x, group.position.z - bike.z) > 3 ? ground : THREE.MathUtils.damp(y, ground, 12, dt); group.position.set(bike.x, y, bike.z); group.rotation.y = bike.heading; const bend = bike.v * bike.v * Math.tan(bike.steer) / GO_BIKE.wheelbase, push = dt ? clamp((bike.v - was) / dt, -12, 12) : 0; was = bike.v;
      const goal = ridden ? clamp(Math.atan(bend / 9.8) * .92, -.62, .62) + clamp(bike.steer * .1, -.05, .05) : -.17, ease = dt ? 1 - Math.exp(-dt * (ridden ? 7 : 5)) : 1; lean += (goal - lean) * ease; pitch += (push * .0055 - pitch) * ease; body.rotation.set(lean, 0, pitch * (pitch > 0 ? 1 : .5)); stand.visible = !ridden; front.rotation.y = -(ridden ? bike.steer * .75 : -.42);
      for (const w of spins) w.rotation.z = -bike.spin; tail.emissiveIntensity = bike.brake && ridden ? 2.6 : .7;
    },
    setNight(value) { beam.visible = value > .01; lamp.emissiveIntensity = 1.3 + value * 1.6; },
  };
}
