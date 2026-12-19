import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const archetypeIds = {
  hero: [
    'SZ-PROD-002', 'SZ-PROD-004', 'SZ-PROD-007', 'SZ-PROD-009', 'SZ-PROD-012',
    'SZ-PROD-019', 'SZ-PROD-023', 'SZ-PROD-031', 'SZ-INSP-061', 'SZ-INSP-066',
  ],
  'pick-place': ['SZ-PROD-005'],
  'board-handler': ['SZ-PROD-001', 'SZ-PROD-020', 'SZ-PROD-021'],
  'transfer-conveyor': [
    'SZ-PROD-003', 'SZ-PROD-006', 'SZ-PROD-008', 'SZ-PROD-010', 'SZ-PROD-011',
    'SZ-PROD-013', 'SZ-PROD-014', 'SZ-PROD-015', 'SZ-PROD-016', 'SZ-PROD-017',
    'SZ-PROD-018', 'SZ-PROD-038', 'SZ-PROD-039', 'SZ-PROD-040',
  ],
  'inline-inspection': ['SZ-PROD-022'],
  'process-cabinet': [
    'SZ-PROD-024', 'SZ-PROD-025', 'SZ-PROD-026', 'SZ-PROD-028', 'SZ-PROD-029',
    'SZ-PROD-030', 'SZ-PROD-032', 'SZ-PROD-033', 'SZ-PROD-041',
  ],
  'packing-machine': ['SZ-PROD-042'],
  'feeder-cart': ['SZ-PROD-034'],
  'esd-station': ['SZ-PROD-035'],
  'functional-test-station': ['SZ-PROD-036', 'SZ-PROD-037'],
  'bench-instrument': [
    'SZ-PROD-027', 'SZ-INSP-043', 'SZ-INSP-044', 'SZ-INSP-045', 'SZ-INSP-046',
    'SZ-INSP-047', 'SZ-INSP-049', 'SZ-INSP-052', 'SZ-INSP-053', 'SZ-INSP-054',
    'SZ-INSP-058', 'SZ-INSP-059', 'SZ-INSP-060', 'SZ-INSP-062', 'SZ-INSP-064',
    'SZ-INSP-068', 'SZ-INSP-069', 'SZ-INSP-070', 'SZ-INSP-072',
  ],
  'emc-rack': [
    'SZ-INSP-048', 'SZ-INSP-050', 'SZ-INSP-055', 'SZ-INSP-056',
    'SZ-INSP-057', 'SZ-INSP-063', 'SZ-INSP-065', 'SZ-INSP-067',
  ],
  'environment-chamber': ['SZ-INSP-051', 'SZ-INSP-076'],
  microscope: ['SZ-INSP-071'],
  'gauge-tool': ['SZ-INSP-073', 'SZ-INSP-074', 'SZ-INSP-075'],
};

const requiredRoles = {
  'board-handler': ['handler-magazine-bay', 'handler-transfer-rail', 'handler-control-panel'],
  'transfer-conveyor': ['conveyor-belt', 'conveyor-side-rail', 'conveyor-leg'],
  'inline-inspection': ['inspection-window-glass', 'inspection-camera-head', 'inspection-board-bed'],
  'process-cabinet': ['process-access-door', 'process-control-panel', 'process-service-hardware'],
  'packing-machine': ['packing-arch', 'packing-roller-bed', 'packing-control-panel'],
  'feeder-cart': ['feeder-cart-shelf', 'feeder-cart-upright', 'feeder-cart-caster'],
  'esd-station': ['esd-base', 'esd-column', 'esd-touch-head'],
  'functional-test-station': ['test-bench', 'test-fixture', 'test-instrument-rack'],
  'bench-instrument': ['instrument-front-panel', 'instrument-display', 'instrument-control'],
  'emc-rack': ['emc-rack-bay', 'emc-controller-ui', 'emc-connector'],
  'environment-chamber': ['environment-door', 'environment-window-glass', 'environment-controller-ui'],
  microscope: ['microscope-base', 'microscope-column', 'microscope-optics'],
  'gauge-tool': ['gauge-body', 'gauge-scale', 'gauge-contact'],
};

test('all 76 equipment records resolve to a deliberate visual archetype', async () => {
  const { getEquipmentArchetype } = await import('../src/three/equipmentArchetypes.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const expectedById = new Map();

  for (const [archetype, ids] of Object.entries(archetypeIds)) {
    for (const id of ids) expectedById.set(id, archetype);
  }

  assert.equal(expectedById.size, 76, 'literal acceptance list covers every equipment record once');
  for (const item of equipment) {
    assert.equal(getEquipmentArchetype(item), expectedById.get(item.id), item.id);
  }
});

test('every non-hero archetype builds the real distinguishing structures', async () => {
  const { buildEquipmentArchetypeUpgrade, getEquipmentArchetype } = await import('../src/three/equipmentArchetypes.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));

  for (const item of equipment) {
    const archetype = getEquipmentArchetype(item);
    if (archetype === 'hero' || archetype === 'pick-place') continue;
    const model = buildEquipmentArchetypeUpgrade(item, ...item.sizeM);
    const meshes = [];
    model.traverse((object) => {
      if (object.isMesh) meshes.push(object);
    });
    const roles = new Set(meshes.map(({ userData }) => userData.visualRole).filter(Boolean));

    assert.ok(meshes.length >= 5, `${item.id} is still a monolithic placeholder`);
    for (const role of requiredRoles[archetype]) {
      assert.ok(roles.has(role), `${item.id} is missing ${role}`);
    }
  }
});

test('C-level production equipment receives archetype detail instead of a bare body box', async () => {
  const { buildEquipmentArchetypeUpgrade } = await import('../src/three/equipmentArchetypes.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));

  for (const item of equipment.filter(({ level }) => level === 'C')) {
    const model = buildEquipmentArchetypeUpgrade(item, ...item.sizeM);
    const meshes = [];
    model.traverse((object) => {
      if (object.isMesh) meshes.push(object);
    });
    assert.ok(meshes.length >= 5, `${item.id} C-level model is still an undecorated box`);
  }
});

test('open-frame archetypes do not sit inside a full cabinet body', async () => {
  const { equipmentArchetypeUsesCabinetBody } = await import('../src/three/equipmentArchetypes.ts');
  const openFrames = [
    'transfer-conveyor', 'feeder-cart', 'esd-station',
    'functional-test-station', 'packing-machine', 'microscope', 'gauge-tool',
  ];
  const cabinets = [
    'board-handler', 'inline-inspection', 'process-cabinet',
    'bench-instrument', 'emc-rack', 'environment-chamber',
  ];

  for (const archetype of openFrames) assert.equal(equipmentArchetypeUsesCabinetBody(archetype), false, archetype);
  for (const archetype of cabinets) assert.equal(equipmentArchetypeUsesCabinetBody(archetype), true, archetype);
});

test('the second YS12 instance shares the approved precision geometry', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-005', 1.254, 1.445, 1.44);
  const roles = [];
  model.traverse(({ userData }) => {
    if (userData.visualRole) roles.push(userData.visualRole);
  });

  assert.ok(roles.includes('ys12-window-glass'));
  assert.ok(roles.includes('ys12-nozzle-bank'));
  assert.ok(roles.includes('ys12-service-panel'));
});

test('PCB router exposes its enclosed gantry and board fixture behind glass', async () => {
  const { buildEquipmentArchetypeUpgrade } = await import('../src/three/equipmentArchetypes.ts');
  const model = buildEquipmentArchetypeUpgrade(
    { id: 'SZ-PROD-028', name: 'PCB 分板机' },
    0.9,
    1.3,
    0.7,
  );
  const objects = [];
  model.traverse((object) => objects.push(object));
  const glass = objects.find(({ userData }) => userData.visualRole === 'process-router-window-glass');

  assert.ok(glass);
  assert.equal(glass.material.transparent, true);
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'process-router-board-bed'));
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'process-router-gantry'));
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'process-router-spindle'));
});

test('process auxiliaries expose equipment-specific working structures', async () => {
  const { buildEquipmentArchetypeUpgrade } = await import('../src/three/equipmentArchetypes.ts');
  const cases = [
    [{ id: 'SZ-PROD-024', name: 'PCBA 清洁机' }, [1.1, 1.3, 0.8], 'process-window-glass'],
    [{ id: 'SZ-PROD-026', name: '锡膏搅拌机' }, [0.5, 0.8, 0.5], 'process-rotary-drum'],
    [{ id: 'SZ-PROD-032', name: '除湿机' }, [0.5, 0.8, 0.4], 'process-air-grille'],
    [{ id: 'SZ-PROD-042', name: '全自动打包机' }, [1.2, 1.5, 0.8], 'packing-arch'],
  ];

  for (const [equipment, size, requiredRole] of cases) {
    const model = buildEquipmentArchetypeUpgrade(equipment, ...size);
    const roles = [];
    model.traverse(({ userData }) => {
      if (userData.visualRole) roles.push(userData.visualRole);
    });
    assert.ok(roles.includes(requiredRole), `${equipment.id} is missing ${requiredRole}`);
  }
});

test('equipment ledger stores renderer dimensions as length, height, depth', async () => {
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const expected = {
    'SZ-PROD-003': [0.5, 0.85, 0.695],
    'SZ-PROD-009': [1.1, 1.5, 1.3],
    'SZ-PROD-012': [3.5, 1.5, 1.2],
    'SZ-PROD-023': [4.5, 1.5, 0.8],
    'SZ-PROD-035': [0.3, 1.5, 0.2],
    'SZ-INSP-043': [0.3, 0.15, 0.2],
    'SZ-INSP-048': [0.6, 1.7, 0.8],
    'SZ-INSP-061': [0.354, 0.112, 0.394],
    'SZ-INSP-071': [0.3, 0.4, 0.25],
    'SZ-INSP-076': [1.5, 1.7, 1.2],
  };

  for (const [id, sizeM] of Object.entries(expected)) {
    assert.deepEqual(equipment.find((item) => item.id === id)?.sizeM, sizeM, id);
  }
});

test('tabletop instruments are presented on an ESD lab bench instead of the floor', async () => {
  const {
    buildEquipmentArchetypeUpgrade,
    equipmentArchetypeMountHeight,
  } = await import('../src/three/equipmentArchetypes.ts');
  const { Vector3 } = await import('three');
  const representatives = [
    [{ id: 'SZ-INSP-053', name: '频谱分析仪' }, [0.5, 0.2, 0.6], 'instrument-front-panel'],
    [{ id: 'SZ-INSP-071', name: '显微镜' }, [0.3, 0.4, 0.25], 'microscope-base'],
    [{ id: 'SZ-INSP-075', name: '游标卡尺' }, [0.25, 0.03, 0.05], 'gauge-body'],
  ];

  for (const [equipment, size, deviceRole] of representatives) {
    const model = buildEquipmentArchetypeUpgrade(equipment, ...size);
    const meshes = [];
    model.traverse((object) => {
      if (object.isMesh) meshes.push(object);
    });
    const roles = new Set(meshes.map(({ userData }) => userData.visualRole));
    const device = meshes.find(({ userData }) => userData.visualRole === deviceRole);
    model.updateMatrixWorld(true);
    const worldPosition = device.getWorldPosition(new Vector3());

    assert.ok(roles.has('lab-bench-top'), equipment.id);
    assert.ok(roles.has('lab-bench-leg'), equipment.id);
    assert.ok(roles.has('lab-bench-esd-mat'), equipment.id);
    assert.ok(worldPosition.y > 0.72, `${equipment.id} device is raised to bench height`);
  }

  assert.equal(equipmentArchetypeMountHeight('bench-instrument'), 0.78);
  assert.equal(equipmentArchetypeMountHeight('microscope'), 0.78);
  assert.equal(equipmentArchetypeMountHeight('gauge-tool'), 0.78);
  assert.equal(equipmentArchetypeMountHeight('emc-rack'), 0);
});

test('west-wing environmental chambers face their controls into the actual room', async () => {
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const layout = JSON.parse(await readFile(new URL('../public/data/factory-layout.json', import.meta.url), 'utf8'));
  for (const id of ['SZ-INSP-051', 'SZ-INSP-066', 'SZ-INSP-076']) {
    const item = equipment.find((entry) => entry.id === id);
    const room = layout.rooms.find(r => r.id === (id === 'SZ-INSP-076' ? 'water' : 'aging'));
    const yaw = item.rotationY * Math.PI / 180;
    const toRoom = [room.x + room.width / 2 - item.position[0], room.z + room.depth / 2 - item.position[2]];
    assert.ok(-Math.sin(yaw) * toRoom[0] - Math.cos(yaw) * toRoom[1] > 0, `${id} controls face the room interior`);
  }
});
