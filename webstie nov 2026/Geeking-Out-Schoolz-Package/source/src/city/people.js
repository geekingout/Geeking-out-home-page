import * as THREE from 'three';
import { character } from '../characters.js';
import { ROUTINES, personRect } from '../navigation.js';

/** Passers-by on the four sidewalks, on long loops at a constant pace so a stride never slides. */
export function createPeople(scene, { low = false, shadowMaterial } = {}) {
  const loop = (x0, x1, z, radius) => distance => {
    const straight = x1 - x0, arc = Math.PI * radius, total = straight * 2 + arc * 2; let d = THREE.MathUtils.euclideanModulo(distance, total);
    if (d < straight) return { x: x0 + d, z, heading: Math.PI / 2 }; d -= straight;
    if (d < arc) { const a = -Math.PI / 2 + d / radius; return { x: x1 + Math.cos(a) * radius, z: z + radius + Math.sin(a) * radius, heading: Math.atan2(-Math.sin(a), Math.cos(a)) }; } d -= arc;
    if (d < straight) return { x: x1 - d, z: z + radius * 2, heading: -Math.PI / 2 }; d -= straight;
    const a = Math.PI / 2 + d / radius; return { x: x0 + Math.cos(a) * radius, z: z + radius + Math.sin(a) * radius, heading: Math.atan2(-Math.sin(a), Math.cos(a)) };
  };
  // Two people on one loop keep the same pace, or the faster one would one day walk through the slower.
  // [who, habit, loop, offset, pace]
  const north = loop(-27, 27, 3.55, .42), south = loop(-27, 20, 20.55, .4), northEast = loop(51, 97, 3.4, .5), southEast = loop(56, 78, 20.6, .36);
  const cast = [['walkerA', 'stride', north, 13, 1.08], ['walkerD', 'walk', south, 30, 1.04], ['walkerE', 'walk', south, 74, 1.04], ['courier', 'walk', northEast, 22, 1.02]].slice(0, low ? 2 : 4);
  const shade = (x, z) => { const foot = new THREE.Mesh(new THREE.PlaneGeometry(.9, .65).rotateX(-Math.PI / 2), shadowMaterial); foot.position.set(x, .013, z); foot.userData.street = true; scene.add(foot); return foot; };
  const place = (person, { x, z, heading }) => { person.group.userData.street = true; person.group.position.set(x, 0, z); person.group.rotation.y = heading; scene.add(person.group); return person; };
  const walkers = cast.map(([who, habit, path, offset, pace], i) => { const at = path(offset), person = place(character({ who, habit, low, seed: i * 3 + 1 }), at); return { person, path, offset, pace, foot: shade(at.x, at.z), walked: 0 }; });
  // Two more with somewhere to be: one on a long call, one out shopping. world.js walks them round.
  const errands = [['walkerC', 'call', ROUTINES.caller[0], 'phone'], ['walkerB', 'stand', ROUTINES.shopper[0], null]].map(([who, habit, at, holds]) => place(character({ who, habit, low, holds, roams: true }), { x: at.x, z: at.z, heading: at.face || 0 }));
  let last = null;
  return {
    list: [...walkers.map(w => w.person), ...errands],
    /** The room each walker takes up right now. */
    get rects() { return walkers.filter(w => w.person.bones && w.near !== false).map(w => personRect(w.person.group.position, .26)); },
    update(time, paused, visitor) {
      const dt = last === null ? 0 : Math.min(.1, Math.max(0, time - last)); last = time;
      for (const walker of walkers) {
        const { person } = walker, dx = visitor ? visitor.x - person.group.position.x : 0, dz = visitor ? visitor.z - person.group.position.z : 0, far = visitor && Math.hypot(dx, dz), h = person.group.rotation.y;
        // Someone about to walk into the visitor stops for them; someone who will pass beside them carries on. Anyone waving stands still to do it.
        const ahead = dx * Math.sin(h) + dz * Math.cos(h), beside = Math.abs(dx * Math.cos(h) - dz * Math.sin(h)), blocked = person.waving || (visitor && ahead > 0 && ahead < 1.5 && beside < .58);
        if (!paused && !blocked) walker.walked += dt * walker.pace; const at = walker.path(walker.offset + walker.walked);
        person.group.position.set(at.x, 0, at.z); person.group.rotation.y = at.heading; walker.foot.position.set(at.x, .013, at.z);
        person.group.visible = walker.foot.visible = walker.near = !(far > 62); if (person.group.visible) person.update(time, paused, paused || blocked ? 0 : walker.pace, visitor);
      }
      for (const person of errands) { person.group.visible = !visitor || Math.hypot(visitor.x - person.group.position.x, visitor.z - person.group.position.z) < 62; if (person.group.visible) person.update(time, paused, person.pace || 0, visitor); }
    },
  };
}
