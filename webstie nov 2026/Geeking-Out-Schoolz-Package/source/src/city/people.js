import * as THREE from 'three';
import { character } from '../characters.js';

/** Passers-by on the four sidewalks, on long loops at a constant pace so a stride never slides. */
export function createPeople(scene, { low = false, shadowMaterial } = {}) {
  const loop = (x0, x1, z, radius) => distance => {
    const straight = x1 - x0, arc = Math.PI * radius, total = straight * 2 + arc * 2; let d = THREE.MathUtils.euclideanModulo(distance, total);
    if (d < straight) return { x: x0 + d, z, heading: Math.PI / 2 }; d -= straight;
    if (d < arc) { const a = -Math.PI / 2 + d / radius; return { x: x1 + Math.cos(a) * radius, z: z + radius + Math.sin(a) * radius, heading: Math.atan2(-Math.sin(a), Math.cos(a)) }; } d -= arc;
    if (d < straight) return { x: x1 - d, z: z + radius * 2, heading: -Math.PI / 2 }; d -= straight;
    const a = Math.PI / 2 + d / radius; return { x: x0 + Math.cos(a) * radius, z: z + radius + Math.sin(a) * radius, heading: Math.atan2(-Math.sin(a), Math.cos(a)) };
  };
  // [variant, height, loop, offset, pace]
  const north = loop(-27, 27, 3.55, .42), south = loop(-27, 20, 20.55, .4), northEast = loop(51, 97, 3.4, .5), southEast = loop(56, 78, 20.6, .36);
  const cast = [[0, 1.70, north, 34, .95], [1, 1.82, north, 78, 1.06], [2, 1.76, south, 30, 1.0], [0, 1.66, south, 74, .88], [1, 1.78, northEast, 22, 1.02], [2, 1.80, southEast, 12, .94]].slice(0, low ? 3 : 6);
  const people = cast.map(([variant, height, path, offset, pace]) => { const person = character({ role: 'pedestrian', variant, height }), at = path(offset); person.group.userData.street = true; person.group.position.set(at.x, 0, at.z); person.group.rotation.y = at.heading; scene.add(person.group); const foot = new THREE.Mesh(new THREE.PlaneGeometry(.9, .65).rotateX(-Math.PI / 2), shadowMaterial); foot.position.set(at.x, .013, at.z); foot.userData.street = true; scene.add(foot); return { person, path, offset, pace, foot, walked: 0 }; });
  let last = null;
  return {
    update(time, paused, visitor) {
      const dt = last === null ? 0 : Math.min(.1, Math.max(0, time - last)); last = time;
      for (const walker of people) {
        const { person } = walker, far = visitor && Math.hypot(person.group.position.x - visitor.x, person.group.position.z - visitor.z);
        // Someone about to walk into the visitor waits for them to move on.
        const blocked = far < 1.5 && Math.cos(Math.atan2(visitor.x - person.group.position.x, visitor.z - person.group.position.z) - person.group.rotation.y) > .5;
        if (!paused && !blocked) walker.walked += dt * walker.pace; const at = walker.path(walker.offset + walker.walked);
        person.group.position.set(at.x, 0, at.z); person.group.rotation.y = at.heading; walker.foot.position.set(at.x, .013, at.z);
        person.group.visible = walker.foot.visible = !(far > 62); if (person.group.visible) person.update(time, paused, paused || blocked ? 0 : walker.pace);
      }
    },
  };
}
