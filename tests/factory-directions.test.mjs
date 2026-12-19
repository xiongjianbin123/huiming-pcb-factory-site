import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {walkDirection} from '../src/three/walkNavigation.ts';
const read=n=>JSON.parse(readFileSync(new URL(`../public/data/${n}.json`,import.meta.url)));
test('page-up is negative Z: top view preserves drawing up and right without a mirror',()=>{
 const layout=read('factory-layout');
 const upper=layout.plannedStations.find(s=>s.id==='PL02-SMT1-01');
 const lower=layout.plannedStations.find(s=>s.id==='PL02-SMT2-01');
 const left=layout.plannedStations.find(s=>s.id==='PL02-SMT1-09');
 const camera=new THREE.PerspectiveCamera(50,1,.1,100);
 camera.position.set(33,30,0);camera.up.set(0,0,-1);camera.lookAt(33,0,0);camera.updateMatrixWorld();
 const project=p=>new THREE.Vector3(...p).project(camera);
 assert.ok(project(upper.position).y>project(lower.position).y,'SMT1 must appear above SMT2');
 assert.ok(project(upper.position).x>project(left.position).x,'loader must appear right of AOI');
 assert.ok(layout.rooms.find(r=>r.id==='laboratory').z<0,'lab is above production on plan');
});
test('W/S and A/D agree with camera axes at all four headings',()=>{
 for(const [fx,fz] of [[0,-1],[1,0],[0,1],[-1,0]]){
  const f=new THREE.Vector3(fx,0,fz),right=f.clone().cross(new THREE.Vector3(0,1,0));
  for(const [forward,side] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const actual=walkDirection({x:fx,z:fz},forward,side);
   const expected=f.clone().multiplyScalar(forward).addScaledVector(right,side);
   assert.ok(Math.abs(actual.x-expected.x)<1e-9&&Math.abs(actual.z-expected.z)<1e-9);
  }
 }
});
test('SMT operator faces and conveyor motion remain consistent after world conversion',()=>{
 const eq=read('equipment').find(e=>e.id==='SZ-PROD-004');
 const front=new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),eq.rotationY*Math.PI/180);
 assert.ok(front.z>.99,'operator front faces drawing-down');
 assert.equal(read('scene-config').units.zAxis,'page-down');
});
