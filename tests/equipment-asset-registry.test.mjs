import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const expectedHeroIds = [
  'SZ-PROD-002',
  'SZ-PROD-004',
  'SZ-PROD-007',
  'SZ-PROD-019',
  'SZ-PROD-009',
  'SZ-PROD-012',
  'SZ-PROD-023',
  'SZ-PROD-031',
  'SZ-INSP-061',
  'SZ-INSP-066',
];

test('hero asset registry covers the public showcase without claiming unavailable GLB files', async () => {
  const { HERO_ASSET_REGISTRY } = await import('../src/three/equipmentAssetRegistry.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));

  assert.deepEqual(HERO_ASSET_REGISTRY.map(({ equipmentId }) => equipmentId), expectedHeroIds);
  assert.equal(new Set(HERO_ASSET_REGISTRY.map(({ equipmentId }) => equipmentId)).size, 10);

  for (const asset of HERO_ASSET_REGISTRY) {
    const record = equipment.find(({ id }) => id === asset.equipmentId);
    assert.ok(record, `${asset.equipmentId} exists in the equipment ledger`);
    assert.equal(asset.frontAxis, '-z');
    assert.equal(asset.modelFormat, 'procedural');
    assert.equal(record.assetPath ?? null, null, `${asset.equipmentId} does not claim a missing GLB`);
    assert.ok(asset.triangleBudget > 0);
    assert.ok(asset.requiredFeatures.length >= 3);

    const expectedMm = record.sizeM.map((metres) => Math.round(metres * 1000));
    assert.deepEqual(asset.dimensionsMm, expectedMm, `${asset.equipmentId} dimensions match the renderer envelope`);
  }
});

test('asset registry records official envelopes and shared-model reuse for the two priority machines', async () => {
  const { getEquipmentAssetRecord } = await import('../src/three/equipmentAssetRegistry.ts');

  const ys12 = getEquipmentAssetRecord('SZ-PROD-004');
  assert.deepEqual(ys12?.dimensionsMm, [1254, 1445, 1440]);
  assert.deepEqual(ys12?.reusedBy, ['SZ-PROD-005']);
  assert.equal(ys12?.qualityStatus, 'verified-procedural');
  assert.ok(ys12?.requiredFeatures.includes('external-feeder-reels'));

  const heller = getEquipmentAssetRecord('SZ-PROD-007');
  assert.deepEqual(heller?.dimensionsMm, [4650, 1600, 1520]);
  assert.equal(heller?.qualityStatus, 'verified-procedural');
  assert.ok(heller?.requiredFeatures.includes('segmented-zone-covers'));
  assert.ok(heller?.requiredFeatures.includes('operator-console'));

  assert.equal(getEquipmentAssetRecord('SZ-PROD-001'), null);
});
