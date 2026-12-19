import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const loadJson = async (path) => JSON.parse(
  await readFile(new URL(path, import.meta.url), 'utf8'),
);

test('zone review camera approaches production equipment from its modeled front', async () => {
  const camera = await import('../src/showroom/equipmentCamera.ts');
  assert.equal(typeof camera.getZoneReviewPose, 'function', 'zone navigation needs a front-aware camera');

  const equipment = await loadJson('../public/data/equipment.json');
  const zones = await loadJson('../public/data/zones.json');
  const printZone = zones.find(({ id }) => id === 'Z2-PRINT');
  const agingZone = zones.find(({ id }) => id === 'LAB-AGING');

  const printPose = camera.getZoneReviewPose(printZone, equipment);
  const printYaw = equipment.find(e => e.id === 'SZ-PROD-002').rotationY * Math.PI / 180;
  assert.ok((printPose.position[0] - printPose.target[0]) * -Math.sin(printYaw)
    + (printPose.position[2] - printPose.target[2]) * -Math.cos(printYaw) > 0,
    'production zone view approaches the modeled operator front');
  assert.ok(Math.hypot(
    printPose.position[0] - printPose.target[0],
    printPose.position[2] - printPose.target[2],
  ) >= 4, 'zone view leaves enough room for the complete work area');

  const agingPose = camera.getZoneReviewPose(agingZone, equipment);
  const chamber = equipment.find(({ id }) => id === 'SZ-INSP-066');
  const yaw = chamber.rotationY * Math.PI / 180;
  assert.ok((agingPose.position[0] - agingPose.target[0]) * -Math.sin(yaw)
    + (agingPose.position[2] - agingPose.target[2]) * -Math.cos(yaw) > 0,
    'west-wing chamber view approaches its inward-facing controls');
});

test('factory overview remains a valid orbit pose instead of being clamped inside the room', async () => {
  const camera = await import('../src/showroom/equipmentCamera.ts');
  assert.equal(typeof camera.getFactoryOverviewPose, 'function', 'overview navigation needs a stable public pose');
  const { clampFreeExplorePose } = await import('../src/three/cameraBounds.ts');
  const overview = camera.getFactoryOverviewPose();
  const bounded = clampFreeExplorePose(
    { x: overview.position[0], y: overview.position[1], z: overview.position[2] },
    { x: overview.target[0], y: overview.target[1], z: overview.target[2] },
  );

  assert.ok(overview.position[1] >= 8, 'overview is high enough to show the complete layout');
  assert.equal(overview.shellCutaway, true,
    'overview keeps the factory shell cut away while the user orbits');
  assert.deepEqual(
    [bounded.position.x, bounded.position.y, bounded.position.z],
    overview.position,
    'free exploration keeps the approved overview pose unchanged',
  );
});

test('factory overview cutaway hides the complete shell without overriding layer preferences', async () => {
  const camera = await import('../src/showroom/equipmentCamera.ts');
  const overview = camera.getFactoryOverviewPose();

  assert.deepEqual(
    camera.resolveFactoryShellVisibility(
      { floor: true, wall: true, roof: true },
      overview,
    ),
    { floor: true, wall: false, roof: false },
    'overview retains the floor but removes every wall and the complete roof group',
  );
  assert.deepEqual(
    camera.resolveFactoryShellVisibility(
      { floor: true, wall: true, roof: false },
      { position: [0, 3, 5], target: [0, 1, 0] },
    ),
    { floor: true, wall: true, roof: false },
    'ordinary views preserve the user layer preferences',
  );
});

test('manual orbit releases temporary equipment isolation while keeping selection', async () => {
  const interaction = await import('../src/showroom/state.ts');
  assert.equal(typeof interaction.reduceSceneInteractionState, 'function',
    'camera interaction needs an explicit state transition');
  const focused = {
    selectedId: 'SZ-PROD-002',
    focusIsolation: true,
    sopStep: null,
    categoryFilter: 'all',
  };
  const released = interaction.reduceSceneInteractionState(focused, { type: 'manual-camera' });

  assert.equal(released.selectedId, 'SZ-PROD-002',
    'manual orbit keeps the information card open');
  assert.equal(released.focusIsolation, false,
    'manual orbit restores all neighboring equipment');
});

test('leaving process or category views clears hidden-equipment filters', async () => {
  const interaction = await import('../src/showroom/state.ts');
  assert.equal(typeof interaction.reduceSceneInteractionState, 'function',
    'sidebar navigation needs a shared filter-reset transition');
  const filtered = {
    selectedId: null,
    focusIsolation: false,
    sopStep: 4,
    categoryFilter: 'inspection',
  };
  const cleared = interaction.reduceSceneInteractionState(filtered, { type: 'clear-scene-filters' });
  assert.equal(cleared.sopStep, null);
  assert.equal(cleared.categoryFilter, 'all');
});

test('category and process selections produce customer-readable equipment lists', async () => {
  const publicEquipment = await import('../src/showroom/publicEquipment.ts');
  assert.equal(typeof publicEquipment.buildPublicEquipmentList, 'function',
    'classification and process views need product-list data');

  const equipment = await loadJson('../public/data/equipment.json');
  const zones = await loadJson('../public/data/zones.json');
  const sops = await loadJson('../public/data/sops.json');

  const production = publicEquipment.buildPublicEquipmentList(
    equipment,
    zones,
    sops,
    { category: 'production' },
  );
  assert.equal(production.length, 42);
  assert.deepEqual(
    Object.keys(production[0]).sort(),
    ['brandModel', 'id', 'name', 'role', 'sopName', 'zoneName'].sort(),
  );
  assert.ok(production.every(({ role, zoneName }) => role.length > 8 && zoneName.length > 0));

  const printing = publicEquipment.buildPublicEquipmentList(
    equipment,
    zones,
    sops,
    { sopId: 'H-SOP-02' },
  );
  assert.equal(printing.length, 5);
  assert.ok(printing.every(({ sopName }) => sopName === '印刷机操作'));
});
