import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoomOperation, commandAirShower, advanceRoomOperation } from '../src/three/roomOperation.ts';
test('air shower completes one timed cycle, stop freezes motion, emergency locks restart',()=>{
 let s=createRoomOperation();s=commandAirShower(s,'start');s=advanceRoomOperation(s,3);
 assert.equal(s.status,'running');assert.equal(s.remaining,12);
 const phase=s.phase;s=commandAirShower(s,'stop');s=advanceRoomOperation(s,2);assert.equal(s.phase,phase);
 s=commandAirShower(s,'start');s=advanceRoomOperation(s,15);assert.equal(s.status,'complete');assert.equal(s.remaining,0);
 s=commandAirShower(s,'emergency');assert.equal(commandAirShower(s,'start').status,'fault');
 s=commandAirShower(s,'reset');assert.equal(s.status,'idle');assert.equal(s.remaining,15);
 assert.equal(commandAirShower(s,'start').status,'running');
});
test('door motion is bounded and independent of frame rate; invalid delta is ignored',()=>{
 let a={...createRoomOperation(),doorOpen:true},b={...a};
 for(let i=0;i<15;i++)a=advanceRoomOperation(a,1/30);
 for(let i=0;i<30;i++)b=advanceRoomOperation(b,1/60);
 assert.ok(Math.abs(a.doorAngle-b.doorAngle)<1e-9);
 a=advanceRoomOperation(a,3);assert.equal(a.doorAngle,Math.PI/2);
 a=advanceRoomOperation({...a,doorOpen:false},3);assert.equal(a.doorAngle,0);
 assert.deepEqual(advanceRoomOperation(a,NaN),a);
});

test('animated locker door remains separate from static furniture batches and clears the shoe bench',async()=>{
 const THREE=await import('three');
 const {buildRoomFurnishings}=await import('../src/three/roomFurnishings.ts');
 const root=buildRoomFurnishings(),door=root.getObjectByName('changing-locker-door');
 assert.ok(door?.userData.isWalkObstacle);assert.ok(door.children.length>1);
 for(const angle of [0,.3,.8,Math.PI/2]) {
  door.rotation.y=-angle;root.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(door),bench=new THREE.Box3().setFromObject(root.getObjectByName('changing-shoe-bench'));
  assert.equal(box.intersectsBox(bench),false);
  assert.ok(box.min.x>39.75&&box.max.x<44.3&&box.min.z>0&&box.max.z<7.7);
 }
 let fans=0;root.traverse(o=>{if(o.userData.visualRole==='air-fan'){fans++;assert.ok(o.children.length===3);assert.equal(o.userData.dynamicFurnishing,true)}});
 assert.equal(fans,2);
});
