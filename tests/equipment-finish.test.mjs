import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { applyEquipmentFinish } from '../src/three/equipmentFinish.ts';
test('finishing bevels centered solids without changing bounds or baked panel placement',()=>{
 const root=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(1,2,.6),new THREE.MeshStandardMaterial({color:'#dddddd',metalness:.3}));
 const translated=new THREE.Mesh(new THREE.BoxGeometry(.3,.4,.2).translate(2,1,0),new THREE.MeshStandardMaterial());
 root.add(body,translated);root.updateMatrixWorld(true);
 const before=new THREE.Box3().setFromObject(root),original=translated.geometry;
 applyEquipmentFinish(root);root.updateMatrixWorld(true);
 const after=new THREE.Box3().setFromObject(root);
 assert.ok(before.min.distanceTo(after.min)<1e-6&&before.max.distanceTo(after.max)<1e-6);
 assert.ok(body.geometry.attributes.position.count>24);
 assert.equal(translated.geometry,original);
 assert.ok(body.material.roughnessMap);assert.ok(body.material.bumpMap);
});
test('finishing preserves screens, labels, glass, motion groups and authored colors',()=>{
 const root=new THREE.Group();
 const materials=[new THREE.MeshStandardMaterial({map:new THREE.Texture()}),new THREE.MeshPhysicalMaterial({transmission:.8,transparent:true}),new THREE.MeshStandardMaterial({emissive:'#44ff99',emissiveIntensity:1})];
 for(const m of materials)root.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m));
 const motion=new THREE.Group();motion.name='motion';motion.position.set(3,2,1);root.add(motion);
 const snapshots=materials.map(m=>m.color.getHex());applyEquipmentFinish(root);
 materials.forEach((m,i)=>{assert.equal(m.color.getHex(),snapshots[i]);assert.equal(m.roughnessMap,null)});
 assert.equal(root.getObjectByName('motion'),motion);assert.deepEqual(motion.position.toArray(),[3,2,1]);
});
test('round parts gain smooth silhouettes while retaining their axle and envelope',()=>{
 const root=new THREE.Group(),reel=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.05,12),new THREE.MeshStandardMaterial({metalness:.7}));
 reel.rotation.z=Math.PI/2;root.add(reel);root.updateMatrixWorld(true);
 const before=new THREE.Box3().setFromObject(root);applyEquipmentFinish(root);root.updateMatrixWorld(true);
 assert.equal(reel.geometry.parameters.radialSegments,24);
 assert.ok(before.min.distanceTo(new THREE.Box3().setFromObject(root).min)<1e-6);
 assert.equal(reel.rotation.z,Math.PI/2);
});
