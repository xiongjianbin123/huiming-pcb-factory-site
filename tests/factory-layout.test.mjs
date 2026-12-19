import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url)));
test('calibrated production hall preserves PL-04 dimensions and excludes central unrenovated area', () => {
  const layout = read('factory-layout');
  const hall = layout.floorRects.find(r=>r.id==='production');
  assert.equal(hall.width,44.3); assert.equal(hall.depth,8.05);
  assert.equal(layout.floorRects.some(r=>20>r.x&&20<r.x+r.width&&-25>r.z&&-25<r.z+r.depth),false);
  assert.equal(layout.plannedStations.filter(s=>s.name==='回流焊').length,2);
});
test('all original assets have traceable placement and remain inside usable floor',()=>{
 const layout=read('factory-layout'), equipment=read('equipment');
 assert.equal(equipment.length,76); assert.equal(new Set(equipment.map(e=>e.id)).size,76);
 for(const e of equipment){
  assert.ok(e.positionEvidence?.status,e.id);
  assert.ok(layout.floorRects.some(r=>e.position[0]>=r.x&&e.position[0]<=r.x+r.width&&e.position[2]>=r.z&&e.position[2]<=r.z+r.depth),`${e.id} outside floor`);
 }
});
test('walls preserve access from south circulation into production and western corridor',()=>{
 const {walls}=read('factory-layout');
 for(const [x,z] of [[12,0],[-1.1,0]]) assert.equal(walls.some(w=>Math.abs(w.from[1]-z)<.01&&Math.abs(w.to[1]-z)<.01&&x>Math.min(w.from[0],w.to[0])&&x<Math.max(w.from[0],w.to[0])),false);
});

function footprint(e) {
 const angle=e.rotationY*Math.PI/180, c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 return {x:e.position[0],z:e.position[2],w:e.sizeM[0]*c+e.sizeM[2]*s,d:e.sizeM[0]*s+e.sizeM[2]*c};
}
test('rotated asset footprints stay on the L-shaped floor and do not intersect each other',()=>{
 const layout=read('factory-layout'),equipment=read('equipment');
 for(const e of equipment){
  const a=footprint(e);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const x=a.x+sx*a.w/2,z=a.z+sz*a.d/2;
   assert.ok(layout.floorRects.some(r=>x>=r.x&&x<=r.x+r.width&&z>=r.z&&z<=r.z+r.depth),`${e.id} footprint leaves floor`);
  }
 }
 for(let i=0;i<equipment.length;i++)for(let j=i+1;j<equipment.length;j++){
  const a=footprint(equipment[i]),b=footprint(equipment[j]);
  assert.ok((a.w+b.w)/2-Math.abs(a.x-b.x)<.01||(a.d+b.d)/2-Math.abs(a.z-b.z)<.01,`${equipment[i].id} overlaps ${equipment[j].id}`);
 }
});

test('asset footprints do not intersect segmented walls or door jambs',()=>{
 const {walls}=read('factory-layout');
 for(const e of read('equipment')){
  const a=footprint(e);
  for(const wall of walls){
   const x=(wall.from[0]+wall.to[0])/2,z=(wall.from[1]+wall.to[1])/2;
   const w=Math.abs(wall.to[0]-wall.from[0])+.1,d=Math.abs(wall.to[1]-wall.from[1])+.1;
   assert.ok((a.w+w)/2-Math.abs(a.x-x)<.01||(a.d+d)/2-Math.abs(a.z-z)<.01,`${e.id} intersects ${wall.id}`);
  }
 }
});
