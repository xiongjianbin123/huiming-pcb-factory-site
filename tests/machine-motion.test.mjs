import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(new URL('../src/three/machineMotionPhase.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { machineMotionPose } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

test('frozen accumulated machine phase yields identical pose regardless of render frequency', () => {
  const stopped = machineMotionPose(13.2);
  for (let frame = 0; frame < 600; frame++) assert.deepEqual(machineMotionPose(13.2), stopped);
  assert.notDeepEqual(machineMotionPose(13.3), stopped);
});
test('heads stay inside normalized travel and PCB disappears inside the oven', () => {
  for (let phase = 0; phase < 60; phase += 0.03) {
    const pose = machineMotionPose(phase);
    assert.ok(Math.abs(pose.headX) <= 1);
    assert.ok(pose.nozzleDrop >= 0 && pose.nozzleDrop <= 1);
    assert.ok(pose.boardX >= -0.67 && pose.boardX <= 0.67);
    if (Math.abs(pose.boardX) < 0.53) assert.equal(pose.boardVisible, false);
  }
});

test('YS12 has the ten documented nozzles carried by one moving head', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-004', 1.254, 1.445, 1.44);
  const heads = [], tips = [];
  model.traverse(object => {
    if (object.userData.visualRole === 'ys12-moving-head') heads.push(object);
    if (object.userData.visualRole === 'ys12-nozzle-tip') tips.push(object);
  });
  assert.equal(heads.length, 1);
  assert.equal(tips.length, 10);
  assert.ok(tips.every(tip => tip.parent === heads[0]));
});

test('oven PCB sits on supported transport and has visible components', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  for (const id of ['SZ-PROD-007', 'SZ-PROD-012']) {
    const model = buildHeroEquipmentPrecisionUpgrade(id, 4, 1.6, 1.4);
    const boards = [], rails = [];
    model.traverse(object => {
      if (object.userData.visualRole === 'process-moving-board') boards.push(object);
      if (object.userData.visualRole === 'process-transfer-rail') rails.push(object);
    });
    assert.equal(boards.length, 1);
    assert.equal(rails.length, 4);
    assert.ok(boards[0].position.y > rails[0].position.y);
    assert.ok(boards[0].position.y - rails[0].position.y < 0.03);
    assert.equal(boards[0].children.filter(object => object.userData.visualRole === 'process-pcb-component').length, 3);
  }
});

test('conveyor PCBs and packing cartons remain supported within their actual beds', async () => {
  const { workpiecePlacement, buildMachineWorkpieces } = await import('../src/three/machineWorkpieces.ts');
  const size = [2, 1.4, 0.8];
  for (let phase = 0; phase < 30; phase += 0.07) {
    const pcb = workpiecePlacement('conveyor', size, phase);
    assert.ok(Math.abs(pcb.x) + size[0] * 0.06 <= size[0] * 0.46);
    assert.equal(pcb.y - 0.004, size[1] * 0.58 + 0.035);
    const carton = workpiecePlacement('packing', size, phase);
    assert.ok(Math.abs(carton.z) + size[2] * 0.11 <= size[2] * 0.39);
    assert.ok(Math.abs(carton.y - size[1] * 0.09 - (size[1] * 0.35 + 0.022)) < 1e-10);
  }
  assert.equal(buildMachineWorkpieces('conveyor', size).children.length, 3);
  assert.equal(buildMachineWorkpieces('packing', size).children.length, 1);
  assert.deepEqual(workpiecePlacement('conveyor', size, 4.1), workpiecePlacement('conveyor', size, 4.1));
});

test('YS12 guard opens into real cabinet depth, with head inside the enclosure', async () => {
  const THREE = await import('three');
  const { createHeroEquipmentBodyGeometry, buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const [w, h, d] = [1.254, 1.445, 1.44];
  const body = new THREE.Mesh(createHeroEquipmentBodyGeometry('SZ-PROD-004', w, h, d), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  body.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(-w * 0.05, h * 0.18, -2 * d), new THREE.Vector3(0, 0, 1));
  const hit = ray.intersectObject(body)[0];
  assert.ok(hit && hit.point.z > d * 0.3, 'front observation aperture reaches the rear panel, not an opaque front box');
  const precision = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-004', w, h, d);
  precision.updateMatrixWorld(true);
  const head = precision.children.find(object => object.userData.visualRole === 'ys12-moving-head');
  const bounds = new THREE.Box3().setFromObject(head);
  assert.ok(bounds.min.z > -d / 2, 'nozzles and carriage are behind the front guard');
  assert.ok(bounds.max.z < d / 2, 'the moving assembly stays inside cabinet depth');
  const guards = [];
  precision.traverse(object => { if (object.userData.feature === 'dark-front-window') guards.push(object); });
  assert.equal(guards.length, 1);
  assert.equal(guards[0].material.transparent, true);
});

test('PL-02 production transport advances from drawing right to left', async () => {
  const { workpiecePlacement } = await import('../src/three/machineWorkpieces.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const yaw = equipment.find(e => e.id === 'SZ-PROD-007').rotationY * Math.PI / 180;
  const worldX = localX => Math.cos(yaw) * localX;
  assert.ok(worldX(machineMotionPose(1).boardX) > worldX(machineMotionPose(2).boardX));
  assert.ok(worldX(workpiecePlacement('conveyor', [3,.85,.7], 1).x) > worldX(workpiecePlacement('conveyor', [3,.85,.7], 2).x));
});
