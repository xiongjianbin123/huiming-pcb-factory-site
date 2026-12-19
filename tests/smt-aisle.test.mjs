import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collidesEquipment } from '../src/three/walkNavigation.ts';
import { buildSecondSmtLine } from '../src/data/secondSmtLine.ts';
const read = n => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
test('SMT aisle stays walkable end to end while unresolved SPI stays in ledger', () => {
  const ledger = read('equipment');
  assert.equal(ledger.length, 76);
  assert.equal(ledger.find(e => e.id === 'SZ-PROD-019').factoryPlacement, 'pending');
  const second = buildSecondSmtLine(ledger, read('factory-layout').plannedStations);
  assert.notEqual(second.find(e => e.visualModelId === 'SZ-PROD-019').factoryPlacement, 'pending');
  const placed = [...ledger, ...second].filter(e => e.factoryPlacement !== 'pending');
  for (let x = 26; x <= 40; x += .05)
    assert.equal(collidesEquipment({x, z:-3.85}, placed), false, `blocked at ${x}`);
});
