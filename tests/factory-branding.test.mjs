import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWaistBand, WAIST_BAND } from '../src/three/factoryBranding.ts';
test('PDF band height and elevation preserved on both wall orientations without mirroring', () => {
 for (const horizontal of [true, false]) {
  const wall = new THREE.Group(); wall.position.y = 1.4;
  const band = buildWaistBand(4.4, horizontal, 2.8, new THREE.Texture()); wall.add(band); wall.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(band);
  assert.ok(Math.abs(bounds.min.y - WAIST_BAND.bottom) < 1e-6);
  assert.ok(Math.abs(bounds.max.y - bounds.min.y - .12) < 1e-6);
  assert.ok(Math.abs((horizontal ? bounds.max.x-bounds.min.x : bounds.max.z-bounds.min.z)-4.4)<1e-6);
  assert.equal(band.children.length,2);
  assert.equal(band.children[0].material.map.repeat.x,4);
  const normals = band.children.map(m=>new THREE.Vector3(0,0,1).applyQuaternion(m.quaternion));
  assert.ok(normals[0].dot(normals[1]) < -.999);
 }
});
