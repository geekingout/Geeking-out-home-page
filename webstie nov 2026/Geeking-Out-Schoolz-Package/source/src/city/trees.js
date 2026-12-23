import * as THREE from 'three';
import { TREES, PARK } from './plan.js';
import { shared, standIn } from './materials.js';
import { random } from '../textures.js';

/** Street trees: a branching trunk and a canopy of leaf-cluster cards, lit as one soft volume. */
export function createTrees(scene, batch, M, { low = false } = {}) {
  const loader = new THREE.TextureLoader(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const bark = new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: .95 }); bark.name = 'City_bark';
  const leaves = new THREE.MeshStandardMaterial({ color: '#5d7a3c', roughness: .62, side: THREE.DoubleSide, alphaTest: .42, alphaToCoverage: !low, envMapIntensity: .9 }); leaves.name = 'City_leaves'; leaves.map = standIn(255, 255, 255); bark.map = standIn(255, 255, 255); bark.normalMap = standIn(128, 128, 255);
  leaves.onBeforeCompile = shader => {
    shader.uniforms.cityTime = shared.time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float cityTime; attribute float sway; varying float vShade; attribute float shade;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vShade = shade; { vec3 root = ( instanceMatrix * vec4( position, 1. ) ).xyz; float gust = sin( cityTime * .7 + root.x * .13 ) * .5 + .5;
        transformed += vec3( sin( cityTime * 1.7 + root.x * 1.1 + root.y * 2. ), .5 * sin( cityTime * 2.3 + root.z * 1.7 ), cos( cityTime * 1.4 + root.z * 1.3 ) ) * sway * ( .018 + gust * .045 ); }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ) ), .24 ) * vShade;')
      // Cards keep the canopy's own rounded normals whichever side faces the camera.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          float through = max( dot( - normal, directionalLights[ 0 ].direction ), 0. ) * .30 + pow( max( dot( - geometryViewDir, directionalLights[ 0 ].direction ), 0. ), 4. ) * .35;
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3( 1.1, 1.05, .55 ) * directionalLights[ 0 ].color * through * vShade * RECIPROCAL_PI;
          reflectedLight.directDiffuse = min( reflectedLight.directDiffuse, vec3( .85 ) ); // a lamp beside a branch shouldn't blow it out
        #endif`);
  };
  const ready = Promise.all([loader.loadAsync('/city/surfaces/leaves.webp'), loader.loadAsync('/city/surfaces/bark-color.webp'), loader.loadAsync('/city/surfaces/bark-normal.webp')]).then(([leaf, color, normal]) => {
    leaf.colorSpace = color.colorSpace = THREE.SRGBColorSpace; leaf.anisotropy = 4; for (const t of [color, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.anisotropy = 4; }
    leaves.map = leaf; leaves.color.set('#ffffff'); bark.map = color; bark.normalMap = normal; bark.color.set('#b7ab9c');
  });

  function limb(out, points, r0, r1, sides = 8) { // a tapered tube through `points`
    const curve = new THREE.CatmullRomCurve3(points), rings = points.length * 3, frames = curve.computeFrenetFrames(rings), base = out.position.length / 3, length = curve.getLength(), p = new THREE.Vector3();
    for (let i = 0; i <= rings; i++) { const t = i / rings; curve.getPointAt(t, p); const r = THREE.MathUtils.lerp(r0, r1, Math.pow(t, .8)) * (1 + (i === 0 && r0 > .14 ? .45 : 0)); for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a)); out.position.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); out.normal.push(n.x, n.y, n.z); out.uv.push(k / sides * Math.max(1, Math.round(r0 * 9)), t * length / .9); } }
    for (let i = 0; i < rings; i++) for (let k = 0; k < sides; k++) { const a = base + i * (sides + 1) + k, b = a + sides + 1; out.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const pack = (o, extra = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); for (const [name, values] of Object.entries(extra)) g.setAttribute(name, new THREE.Float32BufferAttribute(values, 1)); g.setIndex(o.index); return g; };

  function grow() {
    const wood = { position: [], normal: [], uv: [], index: [] }, leaf = { position: [], normal: [], uv: [], index: [] }, sway = [], shade = [], tips = [];
    const lean = (random() - .5) * .5, crown = new THREE.Vector3(lean, 5.7 + random() * .5, (random() - .5) * .4), fork = new THREE.Vector3(lean * .5, 2.9 + random() * .3, 0);
    limb(wood, [new THREE.Vector3(0, -.05, 0), new THREE.Vector3(lean * .12, 1.1, .03), new THREE.Vector3(lean * .3, 2.1, -.03), fork], .17, .115, 10);
    const limbs = 6; for (let i = 0; i < limbs; i++) {
      const a = i / limbs * Math.PI * 2 + random() * .7, rise = i === 0 ? 3.6 : 1.7 + random() * 1.6, spread = i === 0 ? .3 : 1.5 + random() * .7, start = fork.clone().add(new THREE.Vector3(0, -random() * .5, 0)), end = start.clone().add(new THREE.Vector3(Math.cos(a) * spread, rise, Math.sin(a) * spread)), mid = start.clone().lerp(end, .5).add(new THREE.Vector3(Math.cos(a) * .22, -.12, Math.sin(a) * .22));
      limb(wood, [start, mid, end], .075, .022, 6);
      for (let j = 0; j < 4; j++) { const from = start.clone().lerp(end, .4 + j * .18), b = a + (random() - .5) * 2.6, to = from.clone().add(new THREE.Vector3(Math.cos(b) * (.7 + random() * .6), .35 + random() * .7, Math.sin(b) * (.7 + random() * .6))); limb(wood, [from, from.clone().lerp(to, .5).add(new THREE.Vector3(0, .07, 0)), to], .028, .008, 4); tips.push(to, from.clone().lerp(to, .6)); } tips.push(end);
    }
    const cards = low ? 75 : 190, right = new THREE.Vector3(), above = new THREE.Vector3(), facing = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < cards; i++) {
      if (i < tips.length) p.copy(tips[i]); else { const t = random() * 6.283, y = random() * 1.7 - .7, r = Math.pow(random(), .4), ring = Math.sqrt(Math.max(0, 1 - y * y * .85)); p.set(crown.x + Math.cos(t) * ring * r * 2.35, crown.y + y * r * 1.75, crown.z + Math.sin(t) * ring * r * 2.2); }
      facing.copy(p).sub(crown); const away = facing.length(); facing.normalize().add(new THREE.Vector3(random() - .5, random() - .3, random() - .5).multiplyScalar(1.5)).normalize(); right.crossVectors(Math.abs(facing.y) > .9 ? new THREE.Vector3(1, 0, 0) : up, facing).normalize(); above.crossVectors(facing, right); const spin = random() * 6.283, rr = right.clone().multiplyScalar(Math.cos(spin)).addScaledVector(above, Math.sin(spin)), aa = above.clone().multiplyScalar(Math.cos(spin)).addScaledVector(right, -Math.sin(spin));
      const s = (low ? .95 : .60) + random() * .36, cell = Math.floor(random() * 4), u0 = (cell % 2) * .5, v0 = Math.floor(cell / 2) * .5, base = leaf.position.length / 3, inner = THREE.MathUtils.clamp(.45 + away * .28 + (p.y - crown.y) * .1, .42, 1.12);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const bend = a || b ? -.16 * s : .06 * s, q = p.clone().addScaledVector(rr, a * s).addScaledVector(aa, b * s).addScaledVector(facing, bend); leaf.position.push(q.x, q.y, q.z); n.copy(q).sub(crown).setY((q.y - crown.y) * 1.25 + .5).normalize(); leaf.normal.push(n.x, n.y, n.z); leaf.uv.push(u0 + (a + 1) * .25, v0 + (b + 1) * .25); sway.push(.5 + away * .3); shade.push(inner * (.86 + random() * .22)); }
      for (let k = 0; k < 4; k++) leaf.index.push(base + k, base + (k + 1) % 4, base + 4);
    }
    return { wood: pack(wood), leaf: pack(leaf, { sway, shade }) };
  }

  const planted = [], kinds = Array.from({ length: low ? 2 : 4 }, grow), lists = kinds.map(() => []), tint = new THREE.Color();
  TREES.forEach(([x, z], i) => { const s = .86 + random() * .3; lists[i % kinds.length].push(new THREE.Matrix4().compose(new THREE.Vector3(x, .02, z), new THREE.Quaternion().setFromAxisAngle(up, random() * 6.283), new THREE.Vector3(s, s * (.94 + random() * .14), s))); });
  // Trees are grouped by stretch of street as well as kind, so the ones behind the visitor cost nothing.
  kinds.forEach((kind, k) => { const near = new Map(); for (const m of lists[k]) { const cell = `${Math.floor(m.elements[12] / 40)}|${Math.floor(m.elements[14] / 45)}`; if (!near.has(cell)) near.set(cell, []); near.get(cell).push(m); } for (const list of near.values()) for (const [geometry, material] of [[kind.wood, bark], [kind.leaf, leaves]]) { const mesh = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((m, i) => { mesh.setMatrixAt(i, m); if (material === leaves) mesh.setColorAt(i, tint.setHSL(.24 + random() * .05, .25 + random() * .15, .82 + random() * .1)); }); mesh.castShadow = mesh.receiveShadow = true; mesh.name = material.name; mesh.computeBoundingSphere(); scene.add(mesh); planted.push(mesh); } });

  // Pits: soil, a cobble edge and a low iron guard.
  return { ready, planted, pits(box) { const m = new THREE.Matrix4(), put = (w, h, d, x, y, z, material, tintColor = '#ffffff', bevel = 0) => batch.add(box(w, h, d, bevel), material, { matrix: m.makeTranslation(x, y, z), tint: tintColor }); for (const [x, z] of TREES.filter(([x, z]) => !(x > PARK.x0 && x < PARK.x1 && z > PARK.z0))) { put(1.3, .05, 1.3, x, .005, z, M.tar, '#4a3a2c'); for (const s of [-1, 1]) { put(1.5, .09, .1, x, .03, z + s * .7, M.granite, '#b8b3aa', .015); put(.1, .09, 1.5, x + s * .7, .03, z, M.granite, '#b8b3aa', .015); if (low) continue; put(1.4, .028, .028, x, .5, z + s * .66, M.iron); put(.028, .028, 1.4, x + s * .66, .5, z, M.iron); for (let i = -3; i <= 3; i++) { put(.016, .48, .016, x + i * .22, .25, z + s * .66, M.iron); put(.016, .48, .016, x + s * .66, .25, z + i * .22, M.iron); } } } } };
}
