import * as THREE from 'three';
import { canvasTexture } from '../textures.js';

/**
 * What street lamps and shop windows put on the pavement. A block has thirty lamps; lighting
 * the scene with all of them would cost every surface thirty lights, so each one paints a
 * soft pool (one additive draw for the lot) and a few real lights walk along with the
 * visitor, sitting at whichever lamps are nearest.
 */
export function createGroundLight(scene, { lamps, spill, sconces, low }) {
  const pool = canvasTexture(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); for (const [t, a] of [[0, .9], [.12, .74], [.28, .43], [.5, .17], [.75, .045], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const window = canvasTexture(256, 256, (c, w, h) => { // a shopfront's light, falling away from the wall
    const image = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = y / h, side = Math.abs(x / w - .5) * 2, reach = Math.pow(1 - d, 2.2) * Math.min(1, d * 14 + .35), edge = 1 - Math.min(1, Math.max(0, (side - .62 + d * .1) / (.38 + d * .0))); image.data.set([255, 255, 255, 255 * reach * edge * edge * (3 - 2 * edge)], (y * w + x) * 4); } c.putImageData(image, 0, 0); });
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), place = new THREE.Object3D(), color = new THREE.Color(), meshes = [];
  const layer = (map, items, write) => { if (!items.length) return; const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: true }); const mesh = new THREE.InstancedMesh(flat, material, items.length); items.forEach((item, i) => { write(item, place); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix); mesh.setColorAt(i, color); }); mesh.name = 'GroundLight'; mesh.renderOrder = 1; mesh.computeBoundingSphere(); mesh.visible = false; scene.add(mesh); meshes.push(mesh); };
  layer(pool, lamps, (p, o) => { color.set('#ffb765').multiplyScalar(.36); o.position.set(p.x, .012, p.z); o.rotation.set(0, 0, 0); o.scale.set(11, 1, 11); });
  layer(pool, sconces, (p, o) => { color.set('#ffb468').multiplyScalar(.16); o.position.set(p.x, .014, p.z); o.scale.set(3.4, 1, 3.4); });
  layer(window, spill, (s, o) => { color.set(s.color).multiplyScalar(s.strength * .55); const depth = 4.6, dx = Math.sin(s.angle), dz = Math.cos(s.angle); o.position.set(s.at.x + dx * (depth / 2 - 1.6), .016, s.at.z + dz * (depth / 2 - 1.6)); o.rotation.set(0, s.angle, 0); o.scale.set(s.width, 1, depth); });

  const lights = Array.from({ length: low ? 1 : 3 }, () => { const light = new THREE.PointLight('#ffb668', 0, 17, 1.7); light.position.set(0, -50, 0); light.userData.at = null; scene.add(light); return light; });
  let night = 0;
  return {
    setNight(value) { night = value; for (const mesh of meshes) mesh.visible = value > .01; if (!value) for (const light of lights) light.intensity = 0; },
    update(visitor) {
      if (!night || !visitor) return;
      const near = lamps.map(p => [Math.hypot(p.x - visitor.x, p.z - visitor.z), p]).sort((a, b) => a[0] - b[0]).slice(0, lights.length).map(item => item[1]);
      for (const light of lights) if (!near.includes(light.userData.at)) { const free = near.find(p => !lights.some(other => other.userData.at === p)); if (free) { light.userData.at = free; light.position.set(free.x, free.y - .25, free.z); } }
      // A lamp joining or leaving the set does so dim, so nothing pops.
      for (const light of lights) { const p = light.userData.at; if (p) light.intensity = night * 52 * (1 - THREE.MathUtils.smoothstep(Math.hypot(p.x - visitor.x, p.z - visitor.z), 11, 24)); }
    },
  };
}
