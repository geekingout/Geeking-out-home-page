import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canStand, slideMove, findPath, destinations, zoneAt } from '../src/navigation.js';

test('all named destinations have walkable standing positions',()=>{
  for(const [name,p] of Object.entries(destinations))assert.ok(canStand(p.x,p.z,.34),name);
});

test('front windows and counter block walking but the front door stays open',()=>{
  assert.equal(canStand(3,0),false);assert.equal(canStand(0,-13),false);assert.equal(canStand(0,0),true);
});

test('movement cannot tunnel through a counter during a long frame',()=>{
  const p=slideMove({x:0,z:-11.5},0,-4);assert.ok(p.z>-12.55);assert.ok(canStand(p.x,p.z));
});

test('each destination can route to every other destination around furniture',()=>{
  for(const [from,a] of Object.entries(destinations))for(const [to,b] of Object.entries(destinations)){
    const path=findPath(a,b);assert.ok(path.length,`${from} → ${to}`);
    let p=a;
    for(const point of path){
      assert.ok(canStand(point.x,point.z,.30),`${from} → ${to}: blocked waypoint`);
      const steps=Math.max(1,Math.ceil(Math.hypot(point.x-p.x,point.z-p.z)/.05));
      for(let i=1;i<=steps;i++)assert.ok(canStand(p.x+(point.x-p.x)*i/steps,p.z+(point.z-p.z)*i/steps,.26),`${from} → ${to}: route crosses obstacle`);
      p=point;
    }
  }
});

test('routes are string-pulled: a few straight legs, not a 45° grid zigzag',()=>{
  // Front door to the studio crosses the whole store; on the raw 45 cm grid it was ~50 waypoints.
  const path=findPath({x:2.2,z:6.2},{x:-1.6,z:-16.9});
  assert.ok(path.length>0&&path.length<=8,`${path.length} waypoints`);
  // Open floor to open floor in plain sight is one straight leg.
  assert.equal(findPath({x:0,z:-1.2},{x:0,z:-9}).length,1);
});

test('unreachable destinations outside the map return no route',()=>{
  assert.deepEqual(findPath(destinations.outside,{x:500,z:500}),[]);assert.deepEqual(findPath(destinations.entrance,{x:0,z:-13}),[]);
});

test('a moving car stops the visitor, but never traps them',()=>{
  const car={minX:10,maxX:15,minZ:10,maxZ:12};
  const stopped=slideMove({x:12,z:8.4},0,3,[car]);assert.ok(stopped.z<=10,`walked to ${stopped.z}`);
  const freed=slideMove({x:12,z:11},0,-3,[car]);assert.ok(freed.z<9,`still at ${freed.z}`);
});

test('the shop next door is its own area, with an open door',()=>{
  assert.equal(zoneAt(12.3,-5),'schoolz');assert.equal(zoneAt(0,-5),'store');assert.equal(zoneAt(12.3,3),'sidewalk');
  assert.equal(canStand(12.3,0),true);assert.equal(canStand(9,0),false);
});

test('the shop on the other side is its own area, with an open door and no way through the wall',()=>{
  assert.equal(zoneAt(-12.4,-5),'staffy');assert.equal(zoneAt(-12.4,3),'sidewalk');assert.equal(zoneAt(-6,-5),'store');
  assert.equal(canStand(-12.4,0),true);assert.equal(canStand(-9.3,0),false);assert.equal(canStand(-7.2,-5),false);assert.equal(canStand(-12.4,-15.2),false);
  const inside=findPath({x:2.8,z:5.6},{x:-12.4,z:-9});assert.ok(inside.length>1);assert.ok(inside.every(p=>canStand(p.x,p.z)));
  for(const station of ['staffy','staffyDoor'])assert.ok(canStand(destinations[station].x,destinations[station].z),station);
});
