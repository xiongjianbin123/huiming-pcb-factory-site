import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
const layout = JSON.parse(readFileSync(new URL('../public/data/factory-layout.json', import.meta.url)));
const assets = JSON.parse(readFileSync(new URL('../public/data/equipment.json', import.meta.url)));
const moduleUrl = new URL('../src/three/roomFurnishings.ts', import.meta.url);
test('planned room furnishings fit rooms and preserve asset footprints and door approaches', async () => {
 assert.ok(existsSync(moduleUrl), 'room furnishing model must exist');
 const { ROOM_FURNISHINGS } = await import('../src/three/roomFurnishingLayout.ts');
 for (const item of ROOM_FURNISHINGS) {
  const room=layout.rooms.find(r=>r.id===item.roomId), b=item.bounds;
  assert.ok(b.minX>=room.x+.05 && b.maxX<=room.x+room.width-.05 && b.minZ>=room.z+.05 && b.maxZ<=room.z+room.depth-.05,item.id);
  for(const a of assets){
   const t=a.rotationY*Math.PI/180,w=Math.abs(Math.cos(t))*a.sizeM[0]+Math.abs(Math.sin(t))*a.sizeM[2],d=Math.abs(Math.sin(t))*a.sizeM[0]+Math.abs(Math.cos(t))*a.sizeM[2];
   assert.ok(b.maxX<=a.position[0]-w/2||b.minX>=a.position[0]+w/2||b.maxZ<=a.position[2]-d/2||b.minZ>=a.position[2]+d/2,`${item.id} overlaps ${a.id}`);
  }
  if(item.roomId==='material') assert.ok(b.maxX<-3.4||b.maxZ<-12.5||b.minZ>-11.3,`${item.id} blocks material door`);
 }
});
test('air shower leaves a walkable center and furnishings have material detail',async()=>{
 assert.ok(existsSync(moduleUrl), 'room furnishing model must exist');
 const {buildRoomFurnishings}=await import(moduleUrl);
 const group=buildRoomFurnishings();group.updateMatrixWorld(true);
 const roles=new Set();let obstacles=0;
 group.traverse(o=>{if(o.userData.visualRole)roles.add(o.userData.visualRole);if(o.userData.isWalkObstacle){obstacles++;const b=new THREE.Box3().setFromObject(o);assert.ok(!(b.min.x<40.7&&b.max.x>40.7&&b.min.z<2&&b.max.z>.2),'air shower center blocked')}});
 for(const role of ['component-reel','esd-bin','cart-wheel','locker-handle','hanging-coat','air-nozzle','task-light','work-stool']) assert.ok(roles.has(role),role);
 assert.ok(obstacles>15);
 assert.equal(group.userData.placementStatus,'planned-furnishing');
});
test('rendered furniture stays within declared collision footprints and does not overlap other furniture',async()=>{
 const {ROOM_FURNISHINGS}=await import('../src/three/roomFurnishingLayout.ts');
 const {buildRoomFurnishings}=await import(moduleUrl);
 const group=buildRoomFurnishings();group.updateMatrixWorld(true);
 for(const f of ROOM_FURNISHINGS){
  const b=new THREE.Box3().setFromObject(group.getObjectByName(f.id)),e=f.bounds;
  assert.ok(b.min.x>=e.minX-.001&&b.max.x<=e.maxX+.001&&b.min.z>=e.minZ-.001&&b.max.z<=e.maxZ+.001,`${f.id} geometry exceeds footprint`);
  for(const other of ROOM_FURNISHINGS.filter(o=>o.id>f.id)){
   const a=other.bounds;assert.ok(e.maxX<=a.minX||e.minX>=a.maxX||e.maxZ<=a.minZ||e.minZ>=a.maxZ,`${f.id} overlaps ${other.id}`);
  }
 }
});
test('supporting room furniture shares rendering batches for repeated stock details',async()=>{
 const {buildRoomFurnishings}=await import(moduleUrl);const group=buildRoomFurnishings();let draws=0;
 group.traverse(o=>{if(o.isMesh)draws++});assert.ok(draws<200,`furniture adds ${draws} draw calls`);
});
