import assert from 'node:assert/strict';
import test from 'node:test';

test('closing the equipment studio preserves the selected factory equipment', async () => {
  const state = await import('../src/showroom/state.ts');
  assert.equal(typeof state.reduceEquipmentStudioState, 'function');

  const selected = { selectedId: 'SZ-PROD-002', equipmentStudioOpen: false };
  const opened = state.reduceEquipmentStudioState(selected, { type: 'open-equipment-studio' });
  assert.deepEqual(opened, { selectedId: 'SZ-PROD-002', equipmentStudioOpen: true });

  const closed = state.reduceEquipmentStudioState(opened, { type: 'close-equipment-studio' });
  assert.deepEqual(closed, { selectedId: 'SZ-PROD-002', equipmentStudioOpen: false });
});

test('equipment studio exposes four repeatable front-aware review angles', async () => {
  const studio = await import('../src/showroom/equipmentStudio.ts');

  assert.deepEqual(
    studio.EQUIPMENT_STUDIO_VIEWS.map(({ id }) => id),
    ['front', 'front-left', 'front-right', 'rear'],
  );

  const equipment = { sizeM: [1.14, 1.505, 1.36] };
  const front = studio.getEquipmentStudioCamera(equipment, 'front');
  const left = studio.getEquipmentStudioCamera(equipment, 'front-left');
  const right = studio.getEquipmentStudioCamera(equipment, 'front-right');
  const rear = studio.getEquipmentStudioCamera(equipment, 'rear');

  assert.ok(front.position[2] < 0, 'front view looks toward the modeled local -Z face');
  assert.ok(left.position[0] < 0 && left.position[2] < 0);
  assert.ok(right.position[0] > 0 && right.position[2] < 0);
  assert.ok(rear.position[2] > 0);
  assert.equal(front.target[0], 0);
  assert.ok(Math.abs(front.target[1] - 0.7224) < 1e-9);
  assert.equal(front.target[2], 0);
});

test('equipment studio camera distance grows with long production lines', async () => {
  const { getEquipmentStudioCamera } = await import('../src/showroom/equipmentStudio.ts');
  const compact = getEquipmentStudioCamera({ sizeM: [1, 1.5, 1] }, 'front');
  const line = getEquipmentStudioCamera({ sizeM: [8, 1.5, 1.2] }, 'front');

  assert.ok(Math.abs(line.position[2]) > Math.abs(compact.position[2]) * 2.5);
  assert.ok(Math.abs(line.position[2]) < 8 * 1.5,
    'wide production lines fill the horizontal product stage instead of being pushed too far away');
});

test('equipment studio keeps a framing margin for protruding operator attachments', async () => {
  const { getEquipmentStudioCamera } = await import('../src/showroom/equipmentStudio.ts');
  const ys12 = getEquipmentStudioCamera({ sizeM: [1.254, 1.445, 1.44] }, 'front');

  assert.ok(Math.abs(ys12.position[2]) > 3.5,
    'front feeder reels and monitor remain inside the product stage');
});

test('equipment studio public view explains identity, process and evidence boundary', async () => {
  const { buildEquipmentStudioView } = await import('../src/showroom/equipmentStudio.ts');
  const equipment = {
    id: 'SZ-PROD-002',
    name: '锡膏印刷机',
    brand: '德森',
    model: 'Classic1008',
    sizeM: [1.14, 1.505, 1.36],
    description: '完成 PCB 锡膏精密印刷。',
  };
  const zone = { name: 'SMT 印刷区' };
  const sop = { name: '印刷机操作' };
  const evidence = {
    publicLabel: '精确型号依据',
    modelingBasis: '依据目标型号整机照片与公开尺寸重建。',
    sourceName: '德森 Classic1008 产品资料',
    sourceUrl: 'https://example.com/classic1008',
  };

  assert.deepEqual(buildEquipmentStudioView(equipment, zone, sop, evidence), {
    id: 'SZ-PROD-002',
    name: '锡膏印刷机',
    brandModel: '德森 · Classic1008',
    dimensions: '1.140 × 1.360 × 1.505 m',
    zoneName: 'SMT 印刷区',
    processName: '印刷机操作',
    role: '完成 PCB 锡膏精密印刷。',
    evidenceLabel: '精确型号依据',
    modelingBasis: '依据目标型号整机照片与公开尺寸重建。',
    sourceName: '德森 Classic1008 产品资料',
    sourceUrl: 'https://example.com/classic1008',
  });
});

test('staging an equipment model does not mutate its factory placement', async () => {
  const { makeStudioEquipment } = await import('../src/showroom/equipmentStudio.ts');
  const equipment = {
    id: 'SZ-PROD-002',
    position: [4, 0, -2],
    rotationY: 180,
    sizeM: [1.14, 1.505, 1.36],
  };

  const staged = makeStudioEquipment(equipment);
  assert.deepEqual(staged.position, [0, 0, 0]);
  assert.equal(staged.rotationY, 0);
  assert.deepEqual(equipment.position, [4, 0, -2]);
  assert.equal(equipment.rotationY, 180);
});

test('equipment studio panel facts remain customer-readable and evidence-backed', async () => {
  const { buildEquipmentStudioPanelFacts } = await import('../src/showroom/equipmentStudio.ts');
  const view = {
    id: 'SZ-PROD-002',
    name: '锡膏印刷机',
    brandModel: '德森 · Classic1008',
    dimensions: '1.140 × 1.360 × 1.505 m',
    zoneName: 'SMT 印刷区',
    processName: '印刷机操作',
    role: '完成 PCB 锡膏精密印刷。',
    evidenceLabel: '精确型号依据',
    modelingBasis: '依据目标型号整机照片与公开尺寸重建。',
    sourceName: '德森 Classic1008 产品资料',
    sourceUrl: 'https://example.com/classic1008',
  };

  assert.deepEqual(buildEquipmentStudioPanelFacts(view), [
    ['品牌型号', '德森 · Classic1008'],
    ['外形尺寸 L×D×H', '1.140 × 1.360 × 1.505 m'],
    ['所在区域', 'SMT 印刷区'],
    ['对应工序', '印刷机操作'],
  ]);
});
