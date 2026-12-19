import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSecondSmtLine } from '../src/data/secondSmtLine.ts';
import { createMachines, commandMachines, advanceMachines } from '../src/three/productionSimulation.ts';
const read=n=>JSON.parse(readFileSync(new URL(`../public/data/${n}.json`,import.meta.url)));
const ledger=read('equipment'), layout=read('factory-layout');
test('second SMT has full machines and transfer tables with independent drawing identities',()=>{
 const second=buildSecondSmtLine(ledger,layout.plannedStations);
 assert.equal(second.length,11);
 assert.equal(second.filter(e=>['SZ-PROD-004','SZ-PROD-005'].includes(e.visualModelId)).length,2);
 assert.equal(second.filter(e=>e.visualModelId==='SZ-PROD-007').length,1);
 for(const e of second){assert.ok(e.drawingInstance);assert.ok(!ledger.some(a=>a.id===e.id));assert.equal(e.zoneId,'SMT-2');}
 for(const station of layout.plannedStations.filter(s=>s.lineId==='SMT-2')){
  const e=second.find(e=>e.id===station.id);
  assert.deepEqual(e.position,[station.position[0],.21,station.position[2]]);
  assert.deepEqual(e.sizeM,station.sizeM);
 }
 assert.equal(new Set([...ledger,...second].map(e=>e.id)).size,87);
});
test('stopping the second line never stops the first line simulation clock',()=>{
 const second=buildSecondSmtLine(ledger,layout.plannedStations).map(e=>e.id);
 const first=['SZ-PROD-001','SZ-PROD-002','SZ-PROD-004','SZ-PROD-005','SZ-PROD-007'];
 let state=commandMachines(createMachines([...first,...second]),[...first,...second],'start');
 state=commandMachines(state,second,'pause');
 state=advanceMachines(state,1,[first,second]);
 assert.equal(state[first[0]].phase,1);
 for(const id of second)assert.equal(state[id].phase,0);
});
test('second-line machine and transfer-table footprints do not overlap',()=>{
 const items=buildSecondSmtLine(ledger,layout.plannedStations);
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=items[i],b=items[j];
  assert.ok(Math.abs(a.position[0]-b.position[0]) >= (a.sizeM[0]+b.sizeM[0])/2-.001 || Math.abs(a.position[2]-b.position[2]) >= (a.sizeM[2]+b.sizeM[2])/2-.001,`${a.id} overlaps ${b.id}`);
 }
});
test('all drawing instances resolve their reusable model for animation and rendering',async()=>{
 const {getEquipmentArchetype}=await import('../src/three/equipmentArchetypes.ts');
 for(const eq of buildSecondSmtLine(ledger,layout.plannedStations)) {
  assert.equal(getEquipmentArchetype(eq),getEquipmentArchetype({id:eq.visualModelId}));
 }
});
