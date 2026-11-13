import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canStand, slideMove, findPath, destinations } from '../src/navigation.js';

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

test('unreachable destinations outside the map return no route',()=>{
  assert.deepEqual(findPath(destinations.outside,{x:500,z:500}),[]);assert.deepEqual(findPath(destinations.entrance,{x:0,z:-13}),[]);
});
