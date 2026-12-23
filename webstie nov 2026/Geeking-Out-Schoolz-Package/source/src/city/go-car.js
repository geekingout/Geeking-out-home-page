import * as THREE from 'three';
import { INK, ORANGE, PAPER } from '../brand.js';
import { markDecal, pillow, ring, setDetail, stroke } from '../robot-parts.js';
import { canvasTexture, shadeTexture } from '../textures.js';
import { GO_CAR } from '../drive.js';
import { STREET } from './plan.js';
import { carMaterial, curve, wheelGeometry } from './vehicles.js';

/**
 * The GO car: a small open electric roadster in brand orange, so the whole robot can be seen at the wheel.
 * The body is lofted like the street's other cars, with the cockpit let into it; like them it is a made-up
 * shape, nobody's design. It faces +X, stands on y = 0 and is driven by drive.js.
 */
const { lerp, clamp } = THREE.MathUtils;
const MODEL = {
  length: GO_CAR.length, width: GO_CAR.width, axle: [-1.2, 1.26], wheel: .34, arch: .4, sill: .235, doors: [.66, -.5, -.5],
  deck: curve([[-2.05, .74], [-1.98, .87], [-1.7, .955], [-1.15, .985], [-.4, .935], [.5, .925], [.95, .905], [1.45, .825], [1.82, .705], [2.05, .56]]),
  glass: { front: [.4, .7], rear: [-1, -.9], side: [-.5, .4], pillars: [], belt: 1, eave: 1.3 },
};
const PIT = [-.86, .6], RIM = .7, half = MODEL.length / 2;
const plan = x => MODEL.width / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / half, 7)), .24) * (1 - .05 * Math.pow(Math.abs(x) / half, 2));
/** The side of the body at a height: tucked at the sill, a soft shoulder, leaning in above it. */
const flank = (x, y) => { const top = MODEL.deck(x) - .06, low = MODEL.sill, h = clamp((y - low) / (top - low), 0, 1); return plan(x) * (1 - .06 * (1 - h) ** 3 + .012 * Math.exp(-(((h - .72) / .2) ** 2)) - .05 * Math.max(0, h - .8) ** 1.5 / .09); };

function bodyGeometry(low) {
  const position = [], zone = [], index = [], xs = new Set(), rows = low ? 20 : 30, side = Math.round(rows * .5), n = low ? 24 : 40;
  for (let i = 0; i <= n; i++) xs.add(+(Math.sin((i / n - .5) * Math.PI) * half).toFixed(4)); for (const a of MODEL.axle) for (let i = -8; i <= 8; i++) xs.add(+(a + Math.sin(i / 8 * Math.PI / 2) * (MODEL.arch + .012)).toFixed(4)); for (const p of PIT) for (const d of [-.05, -.025, 0, .001, .03]) xs.add(+(p + d * (p < 0 ? -1 : 1) * -1).toFixed(4));
  const stations = [...xs].filter(x => Math.abs(x) <= half).sort((a, b) => a - b), columns = rows * 2 + 1;
  for (const x of stations) {
    const top = MODEL.deck(x), end = Math.pow(Math.abs(x) / half, 12), low0 = MODEL.sill + end * .06, pit = x >= PIT[0] && x <= PIT[1], points = []; let cut = low0; for (const a of MODEL.axle) { const d = Math.abs(x - a); if (d < MODEL.arch) cut = Math.max(cut, MODEL.wheel + Math.sqrt(MODEL.arch ** 2 - d * d)); }
    for (let k = 0; k <= rows; k++) {
      let y, z; if (k <= side) { y = lerp(low0, top - .06, k / side); z = flank(x, y); y = Math.max(y, cut); }
      else { // over the shoulder, then across the deck; in the cockpit the deck rolls over a rim and drops
        const a = (k - side) / (rows - side), shoulder = flank(x, top - .06), round = Math.min(1, a / .34), arc = round * Math.PI / 2, crown = .03 * Math.sin(clamp((a - .1) / .9, 0, 1) * Math.PI / 2);
        if (!pit) { y = Math.max(cut, top - .06 + .06 * Math.sin(arc) + crown); z = a < .34 ? shoulder - .085 * (1 - Math.cos(arc)) : lerp(shoulder - .085, 0, (a - .34) / .66); }
        else { const inner = Math.min(RIM, shoulder - .1); if (a < .34) { y = top - .06 + .06 * Math.sin(arc); z = lerp(shoulder, inner + .03, 1 - Math.cos(arc)); } else { const b = (a - .34) / .66; z = inner + .03 * (1 - Math.min(1, b * 3)) - .004; y = top - (b < .33 ? .03 * (1 - Math.cos(b * 3 * Math.PI / 2)) : .03 + (b - .33) / .67 * .16); } }
      }
      const lean = -Math.sign(x) * end * (.17 * Math.max(0, y - .48) ** 1.4 + .11 * Math.max(0, .42 - y) ** 1.2); points.push([x + lean, y, z]);
    }
    for (const p of [...points, ...points.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])]) { position.push(...p); zone.push(0); }
  }
  for (let i = 0; i < stations.length - 1; i++) { const pit = stations[i] >= PIT[0] && stations[i + 1] <= PIT[1]; for (let k = 0; k < columns - 1; k++) { if (pit && (k === rows - 1 || k === rows)) continue; const a = i * columns + k, b = a + columns; index.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(zone, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
}

/** The soft shade under something with wheels. */
export function groundShade(long, wide) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(long, wide).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeTexture(), transparent: true, depthWrite: false, opacity: .6, polygonOffset: true, polygonOffsetFactor: -4 })); mesh.position.y = .012; mesh.renderOrder = 1; mesh.name = 'GoCar_shade'; return mesh;
}
/** At night, light on the road ahead: starts at x = 0 and runs along +X. */
export function headlight(long, wide) {
  const map = canvasTexture(256, 128, (c, w, h) => { const image = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = x / w, a = Math.abs(y / h - .5) * 2, spread = .22 + d * .7; image.data.set([255, 246, 228, 255 * Math.exp(-((a / spread) ** 2) * 2.2) * (1 - d) ** 1.5 * Math.min(1, d * 12)], (y * w + x) * 4); } c.putImageData(image, 0, 0); });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(long, wide).rotateX(-Math.PI / 2).translate(long / 2, 0, 0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(.62, .56, .46), polygonOffset: true, polygonOffsetFactor: -5, map })); mesh.renderOrder = 2; mesh.visible = false; mesh.name = 'GoCar_beam'; return mesh;
}

export function createGoCar(scene, { low = false, shadowMaterial } = {}) {
  setDetail(low ? .6 : 1);
  const group = new THREE.Group(), body = new THREE.Group(), seat = new THREE.Object3D(); group.name = 'GoCar'; group.userData.street = true; group.add(body); scene.add(group);
  const std = (name, options) => { const m = new THREE.MeshStandardMaterial(options); m.name = `GoCar_${name}`; return m; };
  const trim = std('trim', { color: '#1a1718', roughness: .78, side: THREE.DoubleSide }), hide = std('seats', { color: PAPER, roughness: .62 }), rubber = std('rubber', { color: '#242124', roughness: .6 }), chrome = std('chrome', { color: '#d9dcde', roughness: .2, metalness: .92 }), lamp = std('lamp', { color: '#ffb27a', emissive: ORANGE, emissiveIntensity: 1.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#10181c', transparent: true, opacity: .24, roughness: .03, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }); glass.name = 'GoCar_glass';
  const add = (geometry, material, x = 0, y = 0, z = 0, { parent = body, rx = 0, ry = 0, rz = 0, cast = true, name } = {}) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = cast; mesh.receiveShadow = true; mesh.name = name || material.name; parent.add(mesh); return mesh; };

  // Body: one instance of the street cars' paint, whose lamps and door gaps come with it.
  const shell = new THREE.InstancedMesh(bodyGeometry(low), carMaterial(MODEL), 1), brake = new THREE.InstancedBufferAttribute(new Float32Array(1), 1); shell.material.name = 'City_goCar'; shell.geometry.setAttribute('brake', brake); shell.setMatrixAt(0, new THREE.Matrix4()); shell.setColorAt(0, new THREE.Color('#ee5f12')); shell.castShadow = shell.receiveShadow = true; shell.frustumCulled = false; shell.name = 'GoCar_body'; body.add(shell);
  add(new THREE.BoxGeometry(3.4, .34, 1.24), trim, 0, .42, 0, { cast: false });
  // Cockpit: a dark tub, two cream seats with a roll hoop behind each, a dash, a wheel to hold.
  const deep = PIT[1] - PIT[0], mid = (PIT[0] + PIT[1]) / 2, wall = (w, h, d, x, y, z, m = trim) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, { cast: false });
  wall(deep, .03, 1.36, mid, .33, 0); for (const s of [-1, 1]) wall(deep, .56, .03, mid, .6, s * (RIM - .015)); wall(.03, .6, 1.4, PIT[0] + .012, .62, 0); wall(.03, .56, 1.4, PIT[1] - .012, .6, 0); add(pillow(.52, .1, .07, .4), hide, mid + .1, .5, 0, { cast: false });
  for (const z of [-.36, .36]) {
    add(pillow(.27, .075, .25, .45), hide, -.36, .475, z); add(pillow(.075, .33, .245, .45), hide, -.66, .745, z, { rz: .2 }); add(pillow(.05, .085, .13, .5), hide, -.755, 1.1, z, { rz: .2 });
    for (const [dy, w] of [[.62, .19], [.76, .2], [.9, .19]]) add(pillow(.012, .02, w, .5, { around: 20, up: 8 }), rubber, -.578 - (dy - .62) * .2, dy, z, { rz: .2, cast: false });
    add(stroke([[-.93, .9, z - .24], [-.95, 1.12, z - .215], [-.955, 1.2, z - .13], [-.955, 1.215, z], [-.955, 1.2, z + .13], [-.95, 1.12, z + .215], [-.93, .9, z + .24]], .022), chrome);
  }
  add(pillow(.17, .1, .66, .4, { around: 40 }), rubber, .5, .86, 0); for (const z of [-.44, -.28]) add(ring(.055, .007, 24), lamp, .335, .905, z, { ry: Math.PI / 2, rz: 0, cast: false });
  const column = new THREE.Group(); column.position.set(.2, .84, -.36); column.rotation.z = .42; body.add(column); const wheel = new THREE.Group(); column.add(wheel); add(ring(.155, .0165, 40), rubber, 0, 0, 0, { parent: wheel, ry: Math.PI / 2 }); add(pillow(.014, .028, .14, .5), rubber, .004, 0, 0, { parent: wheel }); add(pillow(.02, .045, .045, .9), lamp, -.008, 0, 0, { parent: wheel, cast: false }); add(new THREE.CylinderGeometry(.022, .022, .24, 12), rubber, .12, 0, 0, { parent: column, rz: Math.PI / 2 });
  // A low curved windshield in a slim frame.
  const columns = 18, up = 4, at = (u, v) => { const a = (u - .5) * 2, bow = .2 * a * a; return [.66 - bow - v * .24 - v * .02 * a * a, MODEL.deck(.6) - .015 + v * (.33 - .05 * a ** 4), a * lerp(.7, .61, v)]; }, pane = []; for (let j = 0; j <= up; j++) for (let i = 0; i <= columns; i++) pane.push(...at(i / columns, j / up)); const face = []; for (let j = 0; j < up; j++) for (let i = 0; i < columns; i++) { const a = j * (columns + 1) + i, b = a + columns + 1; face.push(a, b, a + 1, b, b + 1, a + 1); }
  const screen = new THREE.BufferGeometry(); screen.setAttribute('position', new THREE.Float32BufferAttribute(pane, 3)); screen.setIndex(face); screen.computeVertexNormals(); add(screen, glass, 0, 0, 0, { cast: false }).renderOrder = 3;
  add(stroke([...Array.from({ length: 5 }, (_, i) => at(0, i / 4)), ...Array.from({ length: 11 }, (_, i) => at((i + 1) / 12, 1)), ...Array.from({ length: 5 }, (_, i) => at(1, 1 - i / 4))], .013), chrome);
  for (const s of [-1, 1]) { add(pillow(.05, .062, .098, .7), rubber, .47, 1.04, s * .85); add(new THREE.CylinderGeometry(.012, .012, .17, 8), rubber, .48, .985, s * .775, { rx: s * .9, cast: false }); }
  // The mark on the bonnet, read from the driver's side, and on both doors.
  const mark = markDecal({ g: PAPER, o: INK }), decal = new THREE.MeshStandardMaterial({ map: mark, transparent: true, depthWrite: false, roughness: .35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); decal.name = 'GoCar_mark';
  if (mark) {
    const print = (w, place) => { const g = new THREE.PlaneGeometry(w, w / mark.userData.aspect, 14, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...place(p.getX(i), p.getY(i))); g.computeVertexNormals(); const mesh = add(g, decal, 0, 0, 0, { cast: false }); mesh.renderOrder = 1; };
    print(.62, (u, v) => { const x = 1.13 + v, across = Math.abs(u) / flank(x, .8), crown = .03 * Math.sin(clamp(1 - across, 0, 1) * Math.PI / 2 * 1.3); return [x, MODEL.deck(x) + Math.min(.03, crown) + .008, u]; });
    for (const s of [-1, 1]) print(.46, (u, v) => { const x = .08 + u * s, y = .62 + v; return [x, y, s * (flank(x, y) + .006)]; });
  }
  // Wheels, and the soft shade under the car.
  const tyre = wheelGeometry(MODEL.wheel), rim = std('wheel', { vertexColors: true, roughness: .42, metalness: .45 }), wheels = MODEL.axle.flatMap(x => [-1, 1].map(s => { const turn = new THREE.Group(), spin = new THREE.Mesh(tyre, rim), hold = new THREE.Group(); turn.position.set(x, MODEL.wheel, s * (MODEL.width / 2 - .12)); hold.rotation.y = s < 0 ? Math.PI : 0; spin.castShadow = spin.receiveShadow = true; spin.name = 'GoCar_wheel'; hold.add(spin); turn.add(hold); group.add(turn); return { turn, spin, s, front: x > 0 }; }));
  group.add(groundShade(4.6, 2.3)); const beam = headlight(10, 5); beam.position.set(half - .05, .02, 0); group.add(beam);
  // The robot sits facing the bonnet; its feet would be this far under the road if it stood there.
  seat.position.set(-.41, -.245, -.36); seat.rotation.y = Math.PI / 2; body.add(seat);

  let pitch = 0, roll = 0, was = 0;
  return {
    group, seat, get position() { return group.position; },
    /** Puts the model where the driving rules say the car is, and lets it lean on its springs. */
    show(car, dt = 0) {
      group.position.set(car.x, STREET.roadY, car.z); group.rotation.y = car.heading; const push = dt ? clamp((car.v - was) / dt, -14, 9) : 0, bend = car.v * car.v * Math.tan(car.steer) / GO_CAR.wheelbase; was = car.v; const ease = dt ? 1 - Math.exp(-dt * 6) : 1;
      pitch += (push * .0042 - pitch) * ease; roll += (clamp(bend, -9, 9) * .0062 - roll) * ease; body.rotation.set(roll, 0, pitch); wheel.rotation.x = car.steer * 2.1;
      for (const w of wheels) { w.turn.rotation.y = w.front ? -car.steer : 0; w.spin.rotation.z = w.s < 0 ? car.spin : -car.spin; } if (brake.getX(0) !== car.brake) { brake.setX(0, car.brake); brake.needsUpdate = true; }
    },
    setNight(value) { beam.visible = value > .01; lamp.emissiveIntensity = 1.1 + value * .5; },
  };
}
