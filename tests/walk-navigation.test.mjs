import assert from 'node:assert/strict';
import test from 'node:test';
import { collidesEquipment, moveWalker, findWalkStart, isTypingTarget } from '../src/three/walkNavigation.ts';
const machine = { position: [0,0,0], sizeM: [4,2,1], rotationY: 90 };
test('rotated equipment footprint blocks long axis and frees old unrotated footprint', () => {
 assert.equal(collidesEquipment({x:0,z:1.5}, [machine]), true);
 assert.equal(collidesEquipment({x:1.5,z:0}, [machine]), false);
});
test('motion clamps long frames, normalizes diagonal and sweeps thin obstacles', () => {
 const start = {x:0,z:0};
 const straight = moveWalker(start, {x:1,z:0}, 6, 5, () => true);
 const diagonal = moveWalker(start, {x:1,z:1}, 6, 5, () => true);
 assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.z)-straight.x)<1e-9);
 assert.ok(straight.x<=0.3+1e-9);
 const stopped = moveWalker(start, {x:1,z:0}, 6, 0.05, p => p.x < 0.1 || p.x > 0.15);
 assert.ok(stopped.x < 0.1);
});
test('safe entry searches nearby clear floor and rejects missing floor', () => {
 assert.ok(findWalkStart({x:0,z:0}, p => p.x>0.9).x>0.9);
 assert.equal(findWalkStart({x:0,z:0}, () => false), null);
});
test('typing and editable descendants do not consume navigation keys', () => {
 assert.equal(isTypingTarget({tagName:'INPUT'}),true);
 assert.equal(isTypingTarget({tagName:'SPAN',isContentEditable:true}),true);
 assert.equal(isTypingTarget({tagName:'CANVAS'}),false);
});

test('split walls preserve a doorway and overhead lintels do not block walking', async () => {
 const { collidesWalls } = await import('../src/three/walkNavigation.ts');
 const box = (x1,x2,y1=0,y2=4) => ({ min:{x:x1,y:y1,z:-0.1},max:{x:x2,y:y2,z:0.1} });
 const walls = [box(-5,-0.8),box(0.8,5),box(-0.8,0.8,2.2,4)];
 assert.equal(collidesWalls({x:0,z:0},walls),false);
 assert.equal(collidesWalls({x:2,z:0},walls),true);
 assert.equal(collidesWalls({x:0.7,z:0},walls),true);
});
