import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {buildEquipmentSurfaceDetails} from '../src/three/equipmentSurfaceDetails.ts';
import {getEquipmentArchetype} from '../src/three/equipmentArchetypes.ts';
const equipment=JSON.parse(readFileSync(new URL('../public/data/equipment.json',import.meta.url)));
test('all 76 devices receive finite batched surface details without extending into aisles',()=>{
 for(const eq of equipment){
  const model=buildEquipmentSurfaceDetails(eq,getEquipmentArchetype(eq));
  assert.ok(model.userData.detailRoles.length>0,eq.id);
  assert.ok(model.children.length<=6,`${eq.id}: detail draw-call budget`);
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  assert.ok(Number.isFinite(bounds.min.x)&&Number.isFinite(bounds.max.y),eq.id);
  assert.ok(bounds.min.x>=-eq.sizeM[0]/2-.06 && bounds.max.x<=eq.sizeM[0]/2+.06,`${eq.id}: width`);
  assert.ok(bounds.min.z>=-eq.sizeM[2]/2-.14 && bounds.max.z<=eq.sizeM[2]/2+.06,`${eq.id}: depth`);
 }
});
test('official instrument panel distinctions: four scope inputs and two spectrum ports',async()=>{
 const {buildEquipmentArchetypeUpgrade}=await import('../src/three/equipmentArchetypes.ts');
 for(const [id,count] of [['SZ-INSP-054',4],['SZ-INSP-053',2],['SZ-INSP-043',2]]){
  const eq=equipment.find(e=>e.id===id),model=buildEquipmentArchetypeUpgrade(eq,...eq.sizeM);
  const ports=[];model.traverse(o=>{if(o.userData.visualRole==='instrument-bnc-shell')ports.push(o)});
  assert.equal(ports.length,count,id);
 }
});
test('tabletop review cameras target the mounted device above the worktop',async()=>{
 const {getEquipmentStudioCamera}=await import('../src/showroom/equipmentStudio.ts');
 for(const id of ['SZ-INSP-043','SZ-INSP-053','SZ-INSP-054','SZ-INSP-071','SZ-INSP-075']) {
  const eq=equipment.find(e=>e.id===id);
  for(const view of ['front','front-left','front-right','rear']) {
   const pose=getEquipmentStudioCamera(eq,view);
   assert.ok(pose.target[1]>=.78&&pose.target[1]<=.78+eq.sizeM[1],id);
  }
 }
});
test('reel feed rotates around its mounted axle without changing the axle direction',async()=>{
 const {buildHeroEquipmentPrecisionUpgrade}=await import('../src/three/heroEquipmentPrecision.ts');
 const group=buildHeroEquipmentPrecisionUpgrade('SZ-PROD-004',1.254,1.445,1.44);
 const reels=[];group.traverse(o=>{if(o.userData.visualRole==='ys12-feeder-reel')reels.push(o)});
 for(const reel of reels){
  const axle=new THREE.Vector3(0,1,0).applyQuaternion(reel.quaternion);
  const rotation=reel.rotation.clone();
  for(const phase of [0,.4,1.2,3.14]){reel.rotation.copy(rotation);reel.rotateY(phase);assert.ok(axle.distanceTo(new THREE.Vector3(0,1,0).applyQuaternion(reel.quaternion))<1e-9)}
 }
});
test('CMW100 uses official compact envelope and eight hollow RF connectors',async()=>{
 const eq=equipment.find(e=>e.id==='SZ-INSP-061');assert.deepEqual(eq.sizeM,[.354,.112,.394]);
 const {buildHeroEquipmentPrecisionUpgrade}=await import('../src/three/heroEquipmentPrecision.ts');
 const model=buildHeroEquipmentPrecisionUpgrade(eq.id,...eq.sizeM),ports=[],fins=[];
 model.traverse(o=>{if(o.userData.visualRole==='cmw-rf-socket')ports.push(o);if(o.userData.visualRole==='cmw-heatsink-fin')fins.push(o)});
 assert.equal(ports.length,8);assert.ok(fins.length>8);
});
test('handheld meter and ultrasonic cleaner keep their distinct controls',async()=>{
 const {buildEquipmentArchetypeUpgrade}=await import('../src/three/equipmentArchetypes.ts');
 for(const [id,role] of [['SZ-INSP-070','meter-selector-pointer'],['SZ-PROD-041','cleaner-drain-valve']]){
  const eq=equipment.find(e=>e.id===id),model=buildEquipmentArchetypeUpgrade(eq,...eq.sizeM);let found=false;
  model.traverse(o=>{if(o.userData.visualRole===role)found=true});assert.ok(found,id);
 }
});
test('instrument screen is left of the keys when viewed from its operator front',async()=>{
 const {buildEquipmentArchetypeUpgrade}=await import('../src/three/equipmentArchetypes.ts');
 const eq=equipment.find(e=>e.id==='SZ-INSP-053'),model=buildEquipmentArchetypeUpgrade(eq,...eq.sizeM);
 model.updateMatrixWorld(true);
 let screen,key;model.traverse(o=>{if(o.geometry?.type==='PlaneGeometry'&&o.userData.visualRole==='instrument-display')screen=o;if(o.userData.visualRole==='instrument-function-key')key=o});
 const camera=new THREE.PerspectiveCamera(35,1,.05,10);camera.position.set(0,.9,-2);camera.lookAt(0,.9,0);camera.updateMatrixWorld();
 assert.ok(screen.getWorldPosition(new THREE.Vector3()).project(camera).x<key.getWorldPosition(new THREE.Vector3()).project(camera).x);
});
