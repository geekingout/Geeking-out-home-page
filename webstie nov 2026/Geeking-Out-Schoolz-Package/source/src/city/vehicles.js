import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { STREET, E85, AVENUES, PARKED, laneZ, parkedRect } from './plan.js';
import { shared, standIn } from './materials.js';
import { canvasTexture, random, shadeTexture } from '../textures.js';

/**
 * Cars. The bodies are lofted from side profiles — made-up shapes, no maker's design — and
 * one shader paints everything on them: glass, door gaps, trim, grille, lights. A model is
 * therefore one mesh, and every sedan on the street is one draw. The parked coupe is Khronos'
 * glTF sample car (CC BY 4.0, credited in ASSETS.md and Scene credits).
 */
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
export const curve = points => x => { // smooth interpolation through [x, y] points
  if (x <= points[0][0]) return points[0][1]; for (let i = 1; i < points.length; i++) if (x <= points[i][0]) { const [x0, y0] = points[i - 1], [x1, y1] = points[i], a = points[i - 2] || points[i - 1], b = points[i + 1] || points[i], h = x1 - x0, t = (x - x0) / h, m0 = (y1 - a[1]) / Math.max(1e-4, x1 - a[0]) * h, m1 = (b[1] - y0) / Math.max(1e-4, b[0] - x0) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * m1; } return points.at(-1)[1];
};
const MODELS = {
  sedan: {
    length: 4.74, width: 1.86, axle: [-1.40, 1.43], wheel: .335, arch: .395,
    deck: curve([[-2.37, .80], [-2.3, .95], [-2.05, 1.035], [-1.5, 1.045], [-.5, .985], [.6, .975], [1.1, .965], [1.7, .885], [2.1, .775], [2.37, .62]]),
    roof: curve([[-1.98, 1.03], [-1.55, 1.18], [-1.1, 1.365], [-.6, 1.452], [-.1, 1.468], [.3, 1.435], [.62, 1.325], [1.18, .96]]),
    cabin: [-1.95, 1.16], glass: { front: [.42, 1.12], rear: [-1.86, -1.02], side: [-1.44, .92], pillars: [-.28], belt: 1.03, eave: 1.375 }, doors: [.86, -.30, -1.16], sill: .235,
  },
  suv: {
    length: 4.78, width: 1.95, axle: [-1.40, 1.42], wheel: .375, arch: .445,
    deck: curve([[-2.39, .82], [-2.34, 1.0], [-2.2, 1.08], [-1.5, 1.09], [-.5, 1.07], [.8, 1.065], [1.2, 1.05], [1.8, .99], [2.15, .91], [2.39, .74]]),
    roof: curve([[-2.33, 1.07], [-2.2, 1.35], [-2.02, 1.60], [-1.6, 1.70], [-.8, 1.745], [-.1, 1.74], [.32, 1.69], [.62, 1.55], [1.2, 1.05]]),
    cabin: [-2.32, 1.18], glass: { front: [.44, 1.13], rear: [-2.29, -2.03], side: [-2.02, .95], pillars: [-.30, -1.34], belt: 1.13, eave: 1.63 }, doors: [.88, -.32, -1.22], sill: .29,
  },
};

function loft(model) {
  const { length: L, width: W, axle, arch, wheel, deck, roof, cabin, sill } = model, position = [], zone = [], index = [], half = L / 2;
  const grid = (xs, ring, kind) => { const base = position.length / 3, columns = ring(0).length * 2 - 1; for (const x of xs) { const points = ring(x), full = [...points.map(p => [p[0], p[1], p[2]]), ...points.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])]; for (const p of full) { position.push(...p); zone.push(kind); } }
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < columns - 1; k++) { const a = base + i * columns + k, b = a + columns; index.push(a, b, a + 1, b, b + 1, a + 1); } };
  // Stations bunch up around the wheel arches and the rounded ends.
  const xs = new Set(); for (let i = 0; i <= 26; i++) xs.add(+(Math.sin((i / 26 - .5) * Math.PI) * half).toFixed(4)); for (const a of axle) for (let i = -7; i <= 7; i++) xs.add(+(a + Math.sin(i / 7 * Math.PI / 2) * (arch + .012)).toFixed(4));
  const body = [...xs].filter(x => Math.abs(x) <= half).sort((a, b) => a - b);
  const plan = x => W / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / half, 9)), .2) * (1 - .035 * Math.pow(Math.abs(x) / half, 2));
  const rows = 19;
  grid(body, x => {
    const w = plan(x), top = deck(x), end = Math.pow(Math.abs(x) / half, 14), low = sill + end * .05 + .02 * Math.pow(Math.abs(x) / half, 4), points = [];
    let cut = low; for (const a of axle) { const dx = Math.abs(x - a); if (dx < arch) cut = Math.max(cut, wheel + Math.sqrt(arch * arch - dx * dx)); }
    for (let k = 0; k <= rows; k++) {
      const t = k / rows; let y, z;
      if (t < .68) { // the side: tucked sill, a shoulder crease, slight inward lean above it
        const s = t / .68, height = top - .055; y = lerp(low, height, s); const h = (y - low) / (height - low); z = w * (1 - .055 * Math.pow(1 - h, 3) - .018 * Math.exp(-Math.pow((h - .46) / .16, 2)) - .045 * Math.pow(Math.max(0, h - .74) / .26, 2)); if (y < cut) y = cut;
      } else { const a = (t - .68) / .32, round = Math.min(1, a * 3.2), curl = Math.sin(round * Math.PI / 2); y = Math.max(cut, top - .055 + .055 * curl + .022 * Math.sin(clamp((a - .1) / .9, 0, 1) * Math.PI / 2)); z = w * lerp(.955, .955 - .09 * (1 - Math.cos(round * Math.PI / 2)), 1) * (a < .3125 ? 1 : lerp(1, 0, (a - .3125) / .6875)); }
      // Bumpers swell, the nose and tail lean back.
      const lean = -Math.sign(x) * end * (.16 * Math.pow(Math.max(0, y - .5), 1.4) + .10 * Math.pow(Math.max(0, .42 - y), 1.2)); points.push([x + lean, y, z]);
    }
    return points;
  }, 0);
  const span = cabin[1] - cabin[0], cx = Array.from({ length: 25 }, (_, i) => cabin[0] + span * (i / 24));
  grid(cx, x => {
    const base = deck(x) - .05, top = Math.max(base + .012, roof(x)), t0 = (x - cabin[0]) / span, taper = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t0 * 2 - 1), 5)), .22), foot = W / 2 * .905 * lerp(.86, 1, taper), head = W / 2 * .70 * lerp(.90, 1, taper), points = [];
    for (let k = 0; k <= 15; k++) { const t = k / 15; if (t < .55) { const s = t / .55; points.push([x, lerp(base, top - .07, s), lerp(foot, head, Math.pow(s, 1.25)) - .012 * Math.sin(s * Math.PI) * -1]); } else { const a = (t - .55) / .45, r = Math.min(1, a * 3); points.push([x, top - .07 + .058 * Math.sin(r * Math.PI / 2) + .014 * Math.sin(a * Math.PI / 2), head * (a < .333 ? 1 - .07 * (1 - Math.cos(r * Math.PI / 2)) : lerp(.93, 0, (a - .333) / .667))]); } }
    return points;
  }, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(zone, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
}

/** Paint, glass and everything that would otherwise be a hundred small meshes. */
export function carMaterial(model) {
  const material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: .32, roughness: .38, clearcoat: 1, clearcoatRoughness: .045, side: THREE.DoubleSide }), g = model.glass, half = model.length / 2, f = n => n.toFixed(3); material.name = 'City_car';
  material.onBeforeCompile = shader => {
    shader.uniforms.cityNight = shared.night;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float zone; attribute float brake; varying float vBrake; varying float vZone; varying vec3 vCar; varying vec3 vCarNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = zone; vCar = position; vCarNormal = normal; vBrake = brake;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        uniform float cityNight; varying float vBrake; varying float vZone; varying vec3 vCar; varying vec3 vCarNormal;
        float carLine( float d, float w ){ float a = fwidth( d ) * .8; return 1. - smoothstep( w - a, w + a, abs( d ) ); }
        float carIn( float v, float a, float b ){ float e = fwidth( v ) * .8 + 1e-5; return smoothstep( a - e, a + e, v ) * ( 1. - smoothstep( b - e, b + e, v ) ); }`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float x = vCar.x, y = vCar.y, side = abs( vCar.z ), glassy = 0., dark = 0., chrome = 0.; vec3 carN = normalize( vCarNormal );
        float head = 0., tail = 0., plate = 0.;
        if( vZone > .5 ){
          float flank = smoothstep( .45, .6, abs( carN.z ) ), slope = 1. - flank;
          float window = carIn( x + ( y - ${f(g.belt)} ) * ( x > 0. ? .92 : -.62 ), ${f(g.side[0])}, ${f(g.side[1])} ) * carIn( y, ${f(g.belt)}, ${f(g.eave)} );
          ${g.pillars.map(p => `window *= 1. - carLine( x - ${f(p)}, .035 );`).join(' ')}
          float rim = carIn( x + ( y - ${f(g.belt)} ) * ( x > 0. ? .92 : -.62 ), ${f(g.side[0] - .035)}, ${f(g.side[1] + .035)} ) * carIn( y, ${f(g.belt - .028)}, ${f(g.eave + .02)} );
          float screenEdge = .70 - ( y - ${f(g.belt)} ) * .42;
          float screens = max( carIn( x, ${f(g.front[0])}, ${f(g.front[1])} ), carIn( x, ${f(g.rear[0])}, ${f(g.rear[1])} ) ) * ( 1. - smoothstep( screenEdge - .012, screenEdge, side * ${f(1.86 / model.width)} ) );
          glassy = max( window * flank, screens * slope ); dark = max( rim * flank, 0. ) * ( 1. - glassy );
        } else {
          float flank = smoothstep( .5, .7, abs( carN.z ) ), front = smoothstep( .35, .6, carN.x ), back = smoothstep( .35, .6, - carN.x );
          ${model.doors.map(d => `dark = max( dark, carLine( x - ${f(d)} + ( y - .6 ) * .04, .0045 ) * carIn( y, ${f(model.sill + .1)}, 1.06 ) * flank );`).join('\n          ')}
          dark = max( dark, carLine( y - ${f(model.sill + .1)}, .004 ) * carIn( x, ${f(model.doors.at(-1))}, ${f(model.doors[0])} ) * flank );
          dark = max( dark, ( 1. - smoothstep( ${f(model.sill + .035)}, ${f(model.sill + .045)}, y ) ) );
          dark = max( dark, carLine( x - ${f(half - 1.22)} + side * side * .10, .005 ) * step( .7, carN.y ) * step( side, .74 ) ); // bonnet
          dark = max( dark, carLine( side - .76, .005 ) * step( ${f(half - 1.22)}, x ) * smoothstep( .5, .8, carN.y ) );
          dark = max( dark, carLine( side - .70, .005 ) * step( x, ${f(-half + .62)} ) * carIn( y, .62, 2. ) * ( 1. - flank ) ); // boot
          dark = max( dark, carLine( y - .60, .005 ) * step( x, ${f(-half + .3)} ) * step( side, .70 ) );
          float face = smoothstep( ${f(half - .30)}, ${f(half - .27)}, x ), stern = smoothstep( ${f(half - .24)}, ${f(half - .21)}, - x );
          float lampY = y - .655 - side * .03;
          head = face * carIn( side, .47, 2. ) * carIn( lampY, -.045, .055 + side * .012 );
          float grille = face * step( side, .43 ) * carIn( y, .50, .68 ); dark = max( dark, grille ); chrome = max( chrome, grille * step( .62, fract( y * 26. ) ) * .55 ); chrome = max( chrome, face * carLine( y - .69, .008 ) * step( side, .45 ) );
          dark = max( dark, face * carIn( y, .30, .42 ) * step( side, .66 ) ); chrome = max( chrome, carLine( y - 1.035, .0 ) );
          tail = stern * carIn( side, .42, 2. ) * carIn( y - side * .02, ${f(model === MODELS.suv ? .80 : .74)}, ${f(model === MODELS.suv ? .95 : .87)} );
          plate = stern * step( side, .26 ) * carIn( y, .66, .78 ) + face * step( side, .15 ) * carIn( y, .43, .50 ) * 0.; dark = max( dark, stern * carIn( y, .30, .40 ) );
        }
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .018 ), dark ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .012, .014, .016 ), glassy ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .75 ), chrome );
        float lens = step( .5, fract( side * 9. ) ) * .25 + .75; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .72, .75, .78 ) * lens, head ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .34, .012, .01 ) * lens, tail ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .78, .72, .5 ) * ( .55 + .45 * step( .012, abs( y - .72 ) ) + .0 ), plate );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .55, dark ); roughnessFactor = mix( roughnessFactor, .04, max( glassy, head * .8 ) ); roughnessFactor = mix( roughnessFactor, .2, chrome );')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix( metalnessFactor, 0., max( max( dark, glassy ), max( tail, plate ) ) ); metalnessFactor = mix( metalnessFactor, 1., max( chrome, head * .5 ) );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += head * vec3( 1., .93, .8 ) * ( .25 + cityNight * 9. ) * step( -.5, vBrake ) + head * .12 + tail * vec3( 1., .04, .02 ) * ( max( vBrake, 0. ) * ( 2.6 + cityNight * 3. ) + cityNight * 1.1 * step( -.5, vBrake ) + .06 );');
  };
  material.customProgramCacheKey = () => `car-${model.length}`; return material;
}

export function wheelGeometry(radius) { // tire, rim and five double spokes as one mesh, colored by vertex
  const parts = [], add = (g, color, m = new THREE.Matrix4()) => parts.push([g.index ? g.toNonIndexed() : g, new THREE.Color(color), m]), R = radius, w = .215;
  const tire = [[R * .68, -w / 2 + .012], [R * .80, -w / 2], [R * .94, -w / 2 + .008], [R * .985, -w / 2 + .035], [R, -w / 4], [R, w / 4], [R * .985, w / 2 - .035], [R * .94, w / 2 - .008], [R * .80, w / 2], [R * .68, w / 2 - .012]].map(([r, y]) => new THREE.Vector2(r, y));
  const lay = new THREE.Matrix4().makeRotationX(Math.PI / 2); add(new THREE.LatheGeometry(tire, 26), '#141415', lay); add(new THREE.LatheGeometry([[R * .69, -w / 2 + .012], [R * .66, -w / 2 + .03], [R * .62, w / 2 - .06], [R * .66, w / 2 - .03], [R * .69, w / 2 - .012]].map(([r, y]) => new THREE.Vector2(r, y)), 26), '#8d9194', lay);
  add(new THREE.CylinderGeometry(R * .44, R * .44, .02, 24), '#4b4d50', lay.clone().setPosition(0, 0, .02)); add(new THREE.CylinderGeometry(R * .13, R * .16, .05, 16), '#a8acb0', lay.clone().setPosition(0, 0, w / 2 - .045));
  for (let i = 0; i < 5; i++) for (const s of [-.13, .13]) { const a = i / 5 * Math.PI * 2 + s, spoke = new THREE.BoxGeometry(R * .6, .026, .035); add(spoke, '#b3b7ba', new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(R * .36, 0, w / 2 - .055))); }
  const position = [], normal = [], color = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); for (const [g, c, m] of parts) { nm.getNormalMatrix(m); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); position.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); normal.push(v.x, v.y, v.z); color.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
}

// ── Routes ──────────────────────────────────────────────────────────────────
// Each is a one-way line through the four blocks, out of the haze and back into it.
function route(points, stops) { // points: [x, z, corner radius]
  const line = []; for (let i = 0; i < points.length; i++) { const [x, z, r = 0] = points[i], p = new THREE.Vector2(x, z); if (!r) { line.push(p); continue; } const a = new THREE.Vector2(...points[i - 1]).sub(p).normalize(), b = new THREE.Vector2(...points[i + 1]).sub(p).normalize(), from = p.clone().addScaledVector(a, r), to = p.clone().addScaledVector(b, r); for (let k = 0; k <= 14; k++) { const t = k / 14, u = 1 - t; line.push(new THREE.Vector2(u * u * from.x + 2 * u * t * p.x + t * t * to.x, u * u * from.y + 2 * u * t * p.y + t * t * to.y)); } }
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + line[i].distanceTo(line[i - 1])); const length = at.at(-1);
  const sample = (s, out) => { s = clamp(s, 0, length - .001); let i = 1; while (at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1]), a = line[i - 1], b = line[i]; out.x = lerp(a.x, b.x, t); out.z = lerp(a.y, b.y, t); out.heading = Math.atan2(-(b.y - a.y), b.x - a.x); return out; };
  // A stop is where a red light holds the front bumper, found as the nearest point on the line.
  const lights = stops.map(([x, z, way]) => { let best = 0, near = Infinity; const o = {}; for (let s = 0; s < length; s += .25) { sample(s, o); const d = Math.hypot(o.x - x, o.z - z); if (d < near) { near = d; best = s; } } return { s: best, way }; }); return { length, sample, lights };
}
const { eastbound: E, westbound: W } = STREET, { eastbound: E2, westbound: W2 } = E85, line86 = STREET.southCurb + 5, line85 = E85.southCurb + 5, [westAve, midAve, eastAve] = AVENUES.map(a => (a.x0 + a.x1) / 2), START = 158, END = -80;
const north = (x, ...lines) => lines.map(z => [x, z, 'avenue']);
const ROUTES = [
  // Up Lexington and along 86th, or along 85th; the two share a lane as far as 85th. The same again from 2 Av, the other way.
  { ...route([[westAve + 3.2, START], [westAve + 3.2, E, 5], [eastAve - 1.2, E, 7], [eastAve - 1.2, END]], [...north(westAve + 3.2, line85, line86), [29.6, E, 'street'], [99.6, E, 'street']]), cars: 6 },
  { ...route([[eastAve - 3.4, START], [eastAve - 3.4, W, 7], [westAve - 1.4, W, 6], [westAve - 1.4, END]], [...north(eastAve - 3.4, line85, line86), [48.4, W, 'street'], [-29.6, W, 'street']]), cars: 6 },
  { ...route([[midAve - 3.2, START], [midAve - 3.2, END]], north(midAve - 3.2, line85, line86)), cars: 4 },
  { ...route([[midAve + 1.6, START], [midAve + 1.6, END]], north(midAve + 1.6, line85, line86)), cars: 3 },
  { ...route([[westAve + 3.2, START], [westAve + 3.2, E2, 5], [eastAve + 1.8, E2, 8], [eastAve + 1.8, END]], [...north(westAve + 3.2, line85), [29.6, E2, 'street'], [99.6, E2, 'street'], ...north(eastAve + 1.8, line86)]), cars: 5 },
  { ...route([[eastAve - 3.4, START], [eastAve - 3.4, W2, 7], [westAve - 1.4, W2, 6], [westAve - 1.4, END]], [...north(eastAve - 3.4, line85), [48.4, W2, 'street'], [-29.6, W2, 'street'], ...north(westAve - 1.4, line86)]), cars: 5 },
];

const PAINTS = ['#c8cbcd', '#1b1d21', '#7d858c', '#23344b', '#6d1519', '#e6e6e2', '#3a4a42', '#8f8b82', '#0f2d4d', '#43474c'];

export function createVehicles(scene, { low = false, signals, hide } = {}) {
  const cars = []; // {kind, matrix source, color, moving…}
  for (const [x, lane, kind, paint, street] of PARKED) if (MODELS[kind]) cars.push({ kind, x, z: laneZ(lane, street), heading: (lane === 'n' ? Math.PI : 0) + (random() - .5) * .025, color: paint, parked: true });
  ROUTES.forEach((way, r) => { const count = low ? Math.ceil(way.cars / 2) : way.cars; for (let i = 0; i < count; i++) { const taxi = (i + r) % 3 === 0; cars.push({ kind: taxi ? 'sedan' : random() < .5 ? 'suv' : 'sedan', taxi, color: taxi ? '#f0a90f' : PAINTS[Math.floor(random() * PAINTS.length)], route: way, s: way.length * ((i + .35 + r * .17) / count % 1), v: 6, pace: 7.4 + random() * 1.8, x: 0, z: 0, heading: 0, brake: 0, spin: random() * 6 }); } });
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), local = new THREE.Matrix4(), turn = new THREE.Matrix4(), color = new THREE.Color(), kinds = {};
  const trim = new THREE.MeshStandardMaterial({ color: '#0d0e10', roughness: .8, side: THREE.DoubleSide }), chrome = new THREE.MeshStandardMaterial({ color: '#c3c7ca', roughness: .2, metalness: .9 }); trim.name = 'City_carTrim'; chrome.name = 'City_carChrome';
  for (const [kind, model] of Object.entries(MODELS)) {
    const list = cars.filter(car => car.kind === kind), body = new THREE.InstancedMesh(loft(model), carMaterial(model), list.length), wheels = new THREE.InstancedMesh(wheelGeometry(model.wheel), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .45 }), list.length * 4); wheels.material.name = 'City_wheel';
    // Floor pan and wheel wells keep daylight out from under the body; mirrors and handles finish the outline.
    const under = new THREE.BoxGeometry(model.length - .5, .5, model.width - .52).translate(0, .5, 0), mirror = new THREE.SphereGeometry(.1, 12, 8).scale(.62, .74, 1.05), handle = new THREE.BoxGeometry(.17, .024, .03), belly = new THREE.InstancedMesh(under, trim, list.length), mirrors = new THREE.InstancedMesh(mirror, body.material, list.length * 2), handles = new THREE.InstancedMesh(handle, chrome, list.length * 4);
    for (const extra of [mirror]) { extra.setAttribute('zone', new THREE.Float32BufferAttribute(new Float32Array(extra.attributes.position.count), 1)); extra.setAttribute('brake', new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2).fill(-1), 1)); }
    const brake = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1); brake.setUsage(THREE.DynamicDrawUsage); body.geometry.setAttribute('brake', brake);
    body.setColorAt(0, color); mirrors.setColorAt(0, color);
    for (const mesh of [body, wheels, belly, mirrors, handles]) { mesh.frustumCulled = false; mesh.castShadow = mesh === body || mesh === wheels; mesh.receiveShadow = true; mesh.name = `Car_${kind}`; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh); }
    kinds[kind] = { model, body, wheels, belly, mirrors, handles, brake, drawn: 0, at: [] };
  }
  // Taxi roof lights, and at night the light cars throw on the road and into the lens.
  const taxis = cars.filter(car => car.taxi), signMap = canvasTexture(256, 80, (c, w, h) => { c.fillStyle = '#fff7df'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1a'; c.font = '700 62px "Barlow Condensed", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TAXI', w / 2, h / 2 + 4); }), signMaterial = new THREE.MeshStandardMaterial({ map: signMap, emissiveMap: signMap, emissive: '#ffd27a', emissiveIntensity: .3 }); signMaterial.name = 'City_taxiSign';
  const taxiSigns = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .14, .5), signMaterial, Math.max(1, taxis.length)); taxiSigns.frustumCulled = false; taxiSigns.count = taxis.length; scene.add(taxiSigns);
  const moving = cars.filter(car => !car.parked), soft = canvasTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.12, 'rgba(255,255,255,.55)'); g.addColorStop(.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const beamMap = canvasTexture(256, 128, (c, w, h) => { const image = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = x / w, a = Math.abs(y / h - .5) * 2, width = .22 + d * .7, fall = Math.exp(-Math.pow(a / width, 2) * 2.2) * Math.pow(1 - d, 1.5) * Math.min(1, d * 12); image.data.set([255, 246, 228, 255 * fall], (y * w + x) * 4); } c.putImageData(image, 0, 0); });
  const additive = extra => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...extra });
  const beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 5.4).rotateX(-Math.PI / 2).translate(5.5, 0, 0), additive({ map: beamMap, color: new THREE.Color(.62, .56, .46), polygonOffset: true, polygonOffsetFactor: -5 }), moving.length);
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), additive({ map: soft, fog: false }), moving.length * 4), shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.3, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeTexture(), transparent: true, depthWrite: false, opacity: .62, polygonOffset: true, polygonOffsetFactor: -4 }), cars.length);
  for (const mesh of [beams, halos, shades]) { mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh); } shades.renderOrder = 1; beams.visible = halos.visible = false;

  const y = STREET.roadY, frame = new THREE.Matrix4(), spinAt = new THREE.Matrix4(), put = (x, yy, z) => local.makeTranslation(x, yy, z).premultiply(frame);
  /** Only the cars in sight take a place in their model's list, so its first `drawn` are all there is to draw. */
  let shaded = 0;
  function place(car) {
    const kind = kinds[car.kind], { model, body, wheels, belly, mirrors, handles } = kind, i = kind.drawn++; kind.brake.setX(i, car.parked ? -1 : car.brake);
    if (kind.at[i] !== car) { kind.at[i] = car; color.set(car.color); body.setColorAt(i, color); mirrors.setColorAt(i * 2, color); mirrors.setColorAt(i * 2 + 1, color); body.instanceColor.needsUpdate = mirrors.instanceColor.needsUpdate = true; }
    frame.compose(new THREE.Vector3(car.x, y, car.z), q.setFromAxisAngle(up, car.heading), one);
    body.setMatrixAt(i, frame); belly.setMatrixAt(i, frame);
    let w = 0; for (const ax of model.axle) for (const s of [-1, 1]) { local.makeTranslation(ax, model.wheel, s * (model.width / 2 - .125)); if (s < 0) local.multiply(turn.makeRotationY(Math.PI)); if (ax > 0 && car.steer) local.multiply(turn.makeRotationY(car.steer)); local.multiply(spinAt.makeRotationZ(s < 0 ? car.spin || 0 : -(car.spin || 0))).premultiply(frame); wheels.setMatrixAt(i * 4 + w++, local); }
    [-1, 1].forEach((s, k) => mirrors.setMatrixAt(i * 2 + k, put(model.glass.front[1] - .32, model.glass.belt + .045, s * (model.width / 2 + .035)))); let h = 0; for (const dx of [model.doors[1] + .16, model.doors[2] + .17]) for (const s of [-1, 1]) handles.setMatrixAt(i * 4 + h++, put(dx, model.glass.belt - .16, s * (model.width / 2 - .008)));
    shades.setMatrixAt(shaded++, put(0, .012, 0));
  }
  function placeAll() {
    for (const kind of Object.values(kinds)) kind.drawn = 0; shaded = 0; for (const car of cars) { car.out = !!hide?.spot(car.x, car.z) || car.z > 150 || car.z < -72; if (!car.out) place(car); }
    for (const kind of Object.values(kinds)) { kind.body.count = kind.belly.count = kind.drawn; kind.wheels.count = kind.handles.count = kind.drawn * 4; kind.mirrors.count = kind.drawn * 2; kind.brake.needsUpdate = true; } shades.count = shaded;
  }
  const sync = () => { for (const kind of Object.values(kinds)) for (const mesh of [kind.body, kind.wheels, kind.belly, kind.mirrors, kind.handles]) mesh.instanceMatrix.needsUpdate = true; for (const mesh of [taxiSigns, beams, halos, shades]) mesh.instanceMatrix.needsUpdate = true; };
  const spot = {}, ahead = {}, rects = moving.map(() => ({ minX: 0, maxX: 0, minZ: 0, maxZ: 0 })), toCamera = new THREE.Quaternion(); let last = null, night = 0, honk = false;

  function drive(dt, inWay = []) {
    for (const car of moving) {
      const { route: way } = car; let gap = 60, target = car.pace;
      for (const other of moving) if (other !== car && other.route === way) { let d = other.s - car.s; if (d < 0) d += way.length; if (d > 0 && d < gap + 5.6) gap = Math.min(gap, d - 5.6); }
      // Someone from another route in the same lane is followed too, until the lanes part.
      const cc = Math.cos(car.heading), cs = Math.sin(car.heading); for (const other of moving) if (other.route !== way) { const dx = other.x - car.x, dz = other.z - car.z, along = dx * cc - dz * cs, across = Math.abs(dx * cs + dz * cc); if (along > 0 && along < 26 && across < 1.9 && Math.cos(other.heading - car.heading) > .3) gap = Math.min(gap, along - 5.6); }
      for (const light of way.lights) { const d = light.s - car.s - 2.4; if (d > -.4 && d < 34) { const state = signals[light.way]; if (state === 'red' || (state === 'amber' && d > car.v * car.v / 7)) gap = Math.min(gap, d); } }
      // Turning cars slow down, and everyone stops for whoever is in the road, and honks after a while at a car.
      way.sample(car.s + 6, ahead); way.sample(car.s, spot); let bend = Math.abs(THREE.MathUtils.euclideanModulo(ahead.heading - spot.heading + Math.PI, Math.PI * 2) - Math.PI); if (bend > .08) target = Math.min(target, 3.8);
      let held = false; for (const thing of inWay) { const c = Math.cos(spot.heading), s = Math.sin(spot.heading), dx = thing.x - spot.x, dz = thing.z - spot.z, along = dx * c - dz * s, across = Math.abs(dx * s + dz * c); if (along > 0 && along < 20 && across < 2 + (thing.wide || 0)) { const room = along - 3.6 - (thing.long || 0); if (thing.long && room < 1.6) held = true; gap = Math.min(gap, room); } }
      car.held = held ? (car.held || 0) + dt : 0; if (car.held > 2.6) { car.held = -5; honk = true; }
      const safe = 1.1 + car.v * 1.15 + car.v * (car.v - (gap > 40 ? 0 : 0)) / 7.5, accel = 2.1 * (1 - Math.pow(car.v / target, 4) - (gap < 40 ? Math.pow(safe / Math.max(.3, gap + .6), 2) : 0)); const before = car.v; car.v = Math.max(0, car.v + clamp(accel, -7, 2.1) * dt); if (gap < .35) car.v = 0;
      car.brake = lerp(car.brake, car.v < before - .012 * (dt * 60) || car.v < .15 ? 1 : 0, Math.min(1, dt * 9)); car.s += car.v * dt; car.spin += car.v * dt / .35; if (car.s > way.length) { car.s -= way.length; }
      way.sample(car.s - 1.3, ahead); const rear = { x: ahead.x, z: ahead.z }; way.sample(car.s + 1.4, ahead); car.x = (rear.x + ahead.x) / 2; car.z = (rear.z + ahead.z) / 2; car.heading = Math.atan2(-(ahead.z - rear.z), ahead.x - rear.x); car.steer = clamp(THREE.MathUtils.euclideanModulo(ahead.heading - car.heading + Math.PI, Math.PI * 2) - Math.PI, -.5, .5);
    }
  }
  function draw(camera) {
    placeAll(); moving.forEach((car, i) => { const r = rects[i], c = Math.abs(Math.cos(car.heading)), s = Math.abs(Math.sin(car.heading)), hx = 2.35 * c + .95 * s, hz = 2.35 * s + .95 * c; r.minX = car.x - hx; r.maxX = car.x + hx; r.minZ = car.z - hz; r.maxZ = car.z + hz;
      if (night) { frame.compose(new THREE.Vector3(car.x, y, car.z), q.setFromAxisAngle(up, car.heading), one); beams.setMatrixAt(i, put(2.3, .02, 0)); const m = kinds[car.kind].model; let k = 0; for (const [dx, dy, size] of [[m.length / 2 + .02, .68, .95], [-m.length / 2 - .02, m === MODELS.suv ? .88 : .81, .5 + car.brake * .4]]) for (const s of [-.68, .68]) { const p = new THREE.Vector3(dx, dy, s).applyMatrix4(frame), facing = camera ? Math.max(0, (dx > 0 ? 1 : -1) * ((camera.position.x - car.x) * Math.cos(car.heading) - (camera.position.z - car.z) * Math.sin(car.heading)) / Math.max(1, camera.position.distanceTo(p))) : 0; matrix.compose(p, toCamera, new THREE.Vector3().setScalar(Math.max(.001, size * Math.pow(facing, 1.5)))); halos.setMatrixAt(i * 4 + k, matrix); halos.setColorAt(i * 4 + k++, color.set(dx > 0 ? '#fff0d6' : '#ff2a14').multiplyScalar(dx > 0 ? .9 : .55 + car.brake * .5)); } } });
    taxis.forEach((car, i) => { frame.compose(new THREE.Vector3(car.x, y, car.z), q.setFromAxisAngle(up, car.heading), one); taxiSigns.setMatrixAt(i, put(-.12, 1.545, 0)); });
    if (halos.instanceColor) halos.instanceColor.needsUpdate = true; sync();
  }
  // Let the lights sort the traffic out before anyone sees it.
  for (let i = 0; i < 240; i++) drive(.05); draw();

  // The showpiece: two parked coupes.
  const spots = PARKED.filter(p => p[2] === 'coupe');
  const ready = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/city/coupe.glb').then(gltf => { gltf.scene.updateMatrixWorld(true); const place = new THREE.Object3D(); gltf.scene.traverse(node => { if (!node.isMesh) return; const material = node.material; const paint = /^Paint/.test(material.name); if (/glass/i.test(material.name)) { material.transparent = true; material.opacity = .42; material.color.set('#0a0d0f'); material.roughness = .04; material.transmission = 0; material.depthWrite = false; } if (paint) { material.color.set(/1/.test(material.name) ? '#ffffff' : '#111214'); material.map = null; if ('clearcoat' in material) { material.clearcoat = 1; material.clearcoatRoughness = .04; } material.roughness = .32; material.metalness = .35; } if (!paint && !material.transparent) { material.normalMap = material.roughnessMap = material.metalnessMap = material.aoMap = null; if (!material.map) material.map = standIn(255, 255, 255); } material.name = `City_coupe_${material.name}`; const mesh = new THREE.InstancedMesh(node.geometry, material, spots.length); spots.forEach(([x, lane, , tint, street], i) => { place.position.set(x, y, laneZ(lane, street)); place.rotation.set(0, lane === 'n' ? -Math.PI / 2 : Math.PI / 2, 0); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix.clone().multiply(node.matrixWorld)); if (paint && /1/.test(material.name)) mesh.setColorAt(i, color.set(tint)); }); mesh.castShadow = !material.transparent; mesh.receiveShadow = true; mesh.name = 'Car_coupe'; mesh.computeBoundingSphere(); scene.add(mesh); }); });

  return {
    ready, rects, cars,
    setNight(value) { night = value; beams.visible = halos.visible = value > .01; signMaterial.emissiveIntensity = .25 + value * 1.6; draw(); },
    /** `inWay`: whoever and whatever is standing in the road, which traffic stops for. */
    update(time, camera, inWay) { const dt = last === null ? 0 : clamp(time - last, 0, .1); last = time; if (!dt) return; if (camera) toCamera.copy(camera.quaternion); drive(dt, inWay); draw(camera); if (honk) { honk = false; document.dispatchEvent(new CustomEvent('store-sfx', { detail: { name: 'honk' } })); } },
  };
}
export { parkedRect };
