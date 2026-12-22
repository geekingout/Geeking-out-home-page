import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walkingIntentForKey, canClaimSceneKeys, readWalkAxes, walkStep, joystickAxes, mouseLook, LOOK_DOWN, LOOK_UP, WALK_SPEED, FOLLOW_SPEED } from '../src/walk-controls.js';

test('W and S walk, A and D go left and right in the picture, and the arrows turn the camera', () => {
  for (const key of ['ArrowUp','w','W','KeyW']) assert.equal(walkingIntentForKey(key),'forward');
  for (const key of ['ArrowDown','s','KeyS']) assert.equal(walkingIntentForKey(key),'backward');
  for (const key of ['a','A','KeyA']) assert.equal(walkingIntentForKey(key),'sideLeft');
  for (const key of ['d','KeyD']) assert.equal(walkingIntentForKey(key),'sideRight');
  assert.equal(walkingIntentForKey('ArrowLeft'),'left');assert.equal(walkingIntentForKey('ArrowRight'),'right');
  assert.equal(walkingIntentForKey('q'),null); assert.equal(walkingIntentForKey('r'),null);
  const turned=walkStep({forward:0,turn:1},0,.05);
  assert.ok(turned.yaw>0); assert.equal(turned.dx,0); assert.equal(turned.dz,0);
});

test('visible hero takes body keys without a click, while widgets and release keep page keys', () => {
  assert.equal(canClaimSceneKeys({visible:true,released:false,focus:'body'}),true);
  assert.equal(canClaimSceneKeys({visible:true,released:false,focus:'canvas'}),true);
  for (const focus of ['form','link','button','widget']) assert.equal(canClaimSceneKeys({visible:true,released:false,focus}),false);
  assert.equal(canClaimSceneKeys({visible:true,released:true,focus:'body'}),false);
  assert.equal(canClaimSceneKeys({visible:false,released:false,focus:'canvas'}),false);
  assert.equal(canClaimSceneKeys({visible:true,released:false,focus:'canvas',modified:true}),false);
});

test('held forward and turn combine in one controlled arc; touch uses identical mapping', () => {
  const keys=new Set(['forward','left']);
  const axes=readWalkAxes(keys);assert.deepEqual(axes,{forward:1,turn:1,side:0});
  assert.deepEqual(readWalkAxes(new Set(),keys),axes);
  const step=walkStep(axes,0,.05);assert.ok(step.dx<0);assert.ok(step.dz<0);
  assert.ok(Math.abs(Math.hypot(step.dx,step.dz)-WALK_SPEED*.05)<1e-10);
});

test('opposites cancel and clearing keys/touches stops immediately with no residual impulse', () => {
  assert.deepEqual(readWalkAxes(new Set(['forward','backward','left','right'])),{forward:0,turn:0,side:0});
  const keys=new Set(['forward']),touches=new Set(['left']);keys.clear();touches.clear();
  assert.deepEqual(walkStep(readWalkAxes(keys,touches),.5,.05),{yaw:.5,dx:0,dz:0});
});

test('one second of walking covers the same WALK_SPEED meters at 10 fps and 60 fps', () => {
  const distanceAtFps = fps => {
    let z=0;
    for(let frame=0;frame<fps;frame++)z+=walkStep({forward:1,turn:0},0,1/fps).dz;
    return -z;
  };
  assert.ok(Math.abs(distanceAtFps(10)-WALK_SPEED)<1e-10);
  assert.ok(Math.abs(distanceAtFps(60)-WALK_SPEED)<1e-10);
  assert.ok(Math.abs(distanceAtFps(10)-distanceAtFps(60))<1e-10);
  assert.deepEqual(walkStep({forward:0,turn:0},.5,.1),{yaw:.5,dx:0,dz:0});
});

test('the phone joystick sends the robot where the knob points, scales with the push and rests at zero', () => {
  assert.deepEqual(joystickAxes(0,0,40),{forward:0,side:0});
  assert.deepEqual(joystickAxes(3,-3,40),{forward:0,side:0});
  const up=joystickAxes(0,-40,40);assert.equal(up.forward,1);assert.equal(up.side,0);
  assert.equal(joystickAxes(0,40,40).forward,-1);
  assert.equal(joystickAxes(-40,0,40).side,-1);assert.equal(joystickAxes(40,0,40).side,1);
  const half=joystickAxes(0,-20,40);assert.ok(half.forward>0&&half.forward<1);
  const mostlyUp=joystickAxes(4,-39,40);assert.ok(mostlyUp.forward>.9);assert.equal(mostlyUp.side,0,'nearly straight up is straight up');
  assert.deepEqual(readWalkAxes(new Set(['forward']),new Set(),up),{forward:1,turn:0,side:0});
  assert.deepEqual(readWalkAxes(new Set(),new Set(),{forward:.5,side:-.25}),{forward:.5,turn:0,side:-.25});
});

test('steps are taken in the camera\'s frame, and the camera comes round behind only when asked to', () => {
  const right=walkStep(readWalkAxes(new Set(['sideRight'])),0,.1);
  assert.equal(right.yaw,0);assert.ok(Math.abs(right.dx-WALK_SPEED*.1)<1e-10);assert.ok(Math.abs(right.dz)<1e-10);
  assert.ok(walkStep(readWalkAxes(new Set(['sideRight'])),0,.1,WALK_SPEED,FOLLOW_SPEED).yaw<0,'walking right turns the camera right');
  assert.equal(walkStep(readWalkAxes(new Set(['backward'])),1,.1,WALK_SPEED,FOLLOW_SPEED).yaw,1,'walking toward the camera leaves it be');
  const diagonal=walkStep(readWalkAxes(new Set(['forward','sideLeft'])),.7,.1);
  assert.ok(Math.abs(Math.hypot(diagonal.dx,diagonal.dz)-WALK_SPEED*.1)<1e-10,'a diagonal is no faster');
});

test('the mouse turns the head and never past straight up or down, whatever one event reports', () => {
  const right=mouseLook(0,0,50,0);assert.ok(right.yaw<0);assert.equal(right.pitch,0);
  assert.ok(mouseLook(0,0,0,-50).pitch>0);
  let look={yaw:0,pitch:0};for(let i=0;i<99;i++)look=mouseLook(look.yaw,look.pitch,0,400);assert.equal(look.pitch,LOOK_DOWN);
  for(let i=0;i<199;i++)look=mouseLook(look.yaw,look.pitch,0,-400);assert.equal(look.pitch,LOOK_UP);
  assert.ok(Math.abs(mouseLook(0,0,90000,0).yaw)<.5);
});
