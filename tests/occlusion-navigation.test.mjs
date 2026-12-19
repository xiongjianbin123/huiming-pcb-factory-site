import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

import { SmartOcclusionManager } from '../src/three/SmartOcclusionManager.ts';

function wall(name, size, position, material = new THREE.MeshBasicMaterial()) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.userData.isWall = true;
  mesh.position.set(...position);
  return mesh;
}

test('near and far walls keep independent transparency state', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, 1);
  const sharedMaterial = new THREE.MeshBasicMaterial();
  const nearWall = wall('wall:south', [12, 4, 0.1], [0, 2, 0], sharedMaterial);
  const farWall = wall('wall:north', [12, 4, 0.1], [0, 2, -10], sharedMaterial);
  scene.add(nearWall, farWall);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('transparent');
  manager.update();

  assert.notEqual(nearWall.material, farWall.material);
  assert.equal(nearWall.material.opacity, 0.15);
  assert.equal(farWall.material.opacity, 1);
});

test('hide mode cuts only the wall between the camera and orbit target', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 2, 10);
  camera.lookAt(0, 1, 0);
  const blockingWall = wall('wall:south', [12, 4, 0.1], [0, 2, 5]);
  const sideWall = wall('wall:east', [0.1, 4, 12], [5, 2, 0]);
  scene.add(blockingWall, sideWall);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { enabled: true, ceilingCutaway: false });

  assert.equal(blockingWall.visible, false);
  assert.equal(sideWall.visible, true);
});

test('interior ceiling cutaway removes the roof even when the camera is not close to it', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 1.6, 0);
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.1, 20),
    new THREE.MeshBasicMaterial(),
  );
  ceiling.name = 'ceiling';
  ceiling.userData.isCeiling = true;
  ceiling.position.set(0, 4.15, 0);
  scene.add(ceiling);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, -5), { enabled: true, ceilingCutaway: true });

  assert.equal(ceiling.visible, false);
});

test('a cut wall waits briefly before returning to prevent edge flicker', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 2, 10);
  const blockingWall = wall('wall:south', [12, 4, 0.1], [0, 2, 5]);
  scene.add(blockingWall);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { nowMs: 0 });
  assert.equal(blockingWall.visible, false);

  manager.update(new THREE.Vector3(8, 1, 10), { nowMs: 100 });
  assert.equal(blockingWall.visible, false);

  manager.update(new THREE.Vector3(8, 1, 10), { nowMs: 181 });
  assert.equal(blockingWall.visible, true);
});

test('equipment blocking the selected machine is hidden and restored on deselect', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 1, 10);

  const equipment = (id, x, z) => {
    const group = new THREE.Group();
    group.name = `equipment:${id}`;
    group.userData.equipmentId = id;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
    body.position.y = 1;
    group.position.set(x, 0, z);
    group.add(body);
    return group;
  };
  const selected = equipment('selected', 0, 0);
  const blocker = equipment('blocker', 0, 5);
  const side = equipment('side', 4, 5);
  scene.add(selected, blocker, side);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { selectedEquipmentId: 'selected' });

  assert.equal(blocker.visible, false, 'line-of-sight equipment is removed from the review shot');
  assert.equal(blocker.children[0].visible, false,
    'equipment contents remain hidden even if the outer visibility is managed elsewhere');
  assert.equal(selected.visible, true, 'selected equipment remains visible');
  assert.equal(side.visible, true, 'equipment outside the review ray remains visible');

  manager.update(new THREE.Vector3(0, 1, 0), { selectedEquipmentId: null });
  assert.equal(blocker.visible, true, 'deselection restores the hidden neighbor');
});

test('a neighbor covering only the lower half of selected equipment is also hidden', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 2, 10);

  const selected = new THREE.Group();
  selected.userData.equipmentId = 'selected';
  const selectedBody = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  selectedBody.position.y = 1;
  selected.add(selectedBody);

  const lowBlocker = new THREE.Group();
  lowBlocker.userData.equipmentId = 'low-blocker';
  const lowBody = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 2), new THREE.MeshBasicMaterial());
  lowBody.position.set(0, 0.6, 5);
  lowBlocker.add(lowBody);
  scene.add(selected, lowBlocker);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { selectedEquipmentId: 'selected' });

  assert.equal(lowBlocker.visible, false, 'lower silhouette remains readable in the equipment review');
});

test('a glass partition between the camera and review target is cut away', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 1.6, 10);
  const partition = new THREE.Mesh(
    new THREE.BoxGeometry(6, 3, 0.08),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3 }),
  );
  partition.position.set(0, 1.5, 5);
  partition.userData.isHeightOccluder = true;
  scene.add(partition);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0));

  assert.equal(partition.visible, false);
});

test('an equipment neighbor covering only a selected-machine corner is hidden', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 2, 10);

  const selected = new THREE.Group();
  selected.userData.equipmentId = 'selected';
  const selectedBody = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  selectedBody.position.y = 1;
  selected.add(selectedBody);

  const cornerBlocker = new THREE.Group();
  cornerBlocker.userData.equipmentId = 'corner-blocker';
  const cornerBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1), new THREE.MeshBasicMaterial());
  cornerBody.position.set(-0.38, 1.12, 5);
  cornerBlocker.add(cornerBody);
  scene.add(selected, cornerBlocker);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { selectedEquipmentId: 'selected' });

  assert.equal(cornerBlocker.visible, false);
});

test('a foreground machine overlapping the selected silhouette is hidden between sample rays', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 2, 10);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const selected = new THREE.Group();
  selected.userData.equipmentId = 'selected';
  const selectedBody = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  selectedBody.position.y = 1;
  selected.add(selectedBody);

  const overlapBlocker = new THREE.Group();
  overlapBlocker.userData.equipmentId = 'overlap-blocker';
  const overlapBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.6), new THREE.MeshBasicMaterial());
  overlapBody.position.set(0.2, 1.3, 5);
  overlapBlocker.add(overlapBody);
  scene.add(selected, overlapBlocker);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { selectedEquipmentId: 'selected' });

  assert.equal(overlapBlocker.visible, false);
});

test('an adjacent rear machine is removed when it crowds the selected product silhouette', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  camera.position.set(0, 2, 10);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const equipment = (id, x, z) => {
    const group = new THREE.Group();
    group.userData.equipmentId = id;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
    body.position.y = 1;
    group.position.set(x, 0, z);
    group.add(body);
    return group;
  };
  const selected = equipment('selected', 0, 0);
  const crowdedRear = equipment('crowded-rear', 0.8, -1.5);
  const clearRear = equipment('clear-rear', 5, -1.5);
  scene.add(selected, crowdedRear, clearRear);
  scene.updateMatrixWorld(true);

  const manager = new SmartOcclusionManager(scene, camera);
  manager.setOcclusionMode('hide');
  manager.update(new THREE.Vector3(0, 1, 0), { selectedEquipmentId: 'selected' });

  assert.equal(crowdedRear.visible, false, 'product-review silhouette is isolated from rear clutter');
  assert.equal(clearRear.visible, true, 'distant side context remains visible');
});

test('free-explore pose allows factory overview but clamps extreme navigation', async () => {
  const { clampFreeExplorePose } = await import('../src/three/cameraBounds.ts');

  assert.deepEqual(
    clampFreeExplorePose(
      { x: 100, y: 100, z: -100 },
      { x: -20, y: -2, z: 80 },
    ),
    {
      position: { x: 74, y: 65, z: -70 },
      target: { x: -7.8, y: 0.45, z: 7.7 },
    },
  );
});
