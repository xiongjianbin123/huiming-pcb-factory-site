import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachines, commandMachines, advanceMachines } from '../src/three/productionSimulation.ts';
const ids = ['a', 'b', 'c'];
test('equipment starts idle and requires reset after emergency stop', () => {
 let m = createMachines(ids);
 assert.equal(m.a.status, 'idle');
 m = commandMachines(m, ids, 'start');
 assert.equal(m.b.status, 'running');
 m = commandMachines(m, ids, 'emergency');
 m = commandMachines(m, ids, 'start');
 assert.equal(m.b.status, 'fault');
 m = commandMachines(m, ids, 'reset');
 assert.equal(m.b.status, 'idle');
 assert.equal(commandMachines(m, ids, 'start').b.status, 'running');
});
test('pause and power off freeze the same phase, resume does not reset it', () => {
 let m = advanceMachines(commandMachines(createMachines(ids), ids, 'start'), 1, []);
 const phase = m.a.phase;
 m = commandMachines(m, ['a'], 'pause');
 m = advanceMachines(m, 1, []);
 assert.equal(m.a.phase, phase);
 assert.equal(m.b.phase, 2);
 m = commandMachines(m, ['a'], 'power-off');
 assert.equal(commandMachines(m, ['a'], 'start').a.status, 'offline');
 m = commandMachines(m, ['a'], 'reset');
 m = advanceMachines(commandMachines(m, ['a'], 'start'), .5, []);
 assert.equal(m.a.phase, phase + .5);
});
test('a stopped station blocks its connected upstream transport, not independent machines', () => {
 let m = commandMachines(createMachines(ids), ids, 'start');
 m = commandMachines(m, ['b'], 'pause');
 m = advanceMachines(m, .5, [['a','b']]);
 assert.equal(m.a.phase, 0);
 assert.equal(m.a.blocked, true);
 assert.equal(m.c.phase, .5);
});
test('time integration is frame-rate independent and cannot reduce output', () => {
 const start = commandMachines(createMachines(ids), ids, 'start');
 let slow = start, fast = start;
 for(let i=0;i<120;i++) slow=advanceMachines(slow, 1/30, []);
 for(let i=0;i<240;i++) fast=advanceMachines(fast, 1/60, []);
 assert.ok(Math.abs(slow.a.phase-fast.a.phase)<1e-10);
 assert.equal(slow.a.output, fast.a.output);
 assert.equal(advanceMachines(slow,-1,[]),slow);
});
