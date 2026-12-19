import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PerspectiveCamera,Vector3,Box3,Ray} from 'three';
import {TOUR_STOPS} from '../src/showroom/content.ts';
import {getEquipmentReviewPose} from '../src/showroom/equipmentCamera.ts';
import {getTourEquipmentPose,tourViewHeight,tourTravelLift} from '../src/showroom/tourCamera.ts';
const equipment=JSON.parse(await readFile(new URL('../public/data/equipment.json',import.meta.url),'utf8'));

function corners(e){
 const result=[],yaw=e.rotationY*Math.PI/180;
 for(const dx of [-.5,.5])for(const dy of [0,1])for(const dz of [-.5,.5]){
  const x=e.sizeM[0]*dx,z=e.sizeM[2]*dz;
  result.push(new Vector3(e.position[0]+x*Math.cos(yaw)+z*Math.sin(yaw),e.position[1]+e.sizeM[1]*dy,e.position[2]-x*Math.sin(yaw)+z*Math.cos(yaw)));
 }
 return result;
}
function project(e,pose,width=1280,height=652,panelTop=360){
 const c=new PerspectiveCamera(47,width/height,.1,500);c.position.set(...pose.position);c.lookAt(...pose.target);c.setViewOffset(width,tourViewHeight(height,panelTop),0,0,width,height);c.updateMatrixWorld();
 return corners(e).map(p=>p.project(c)).map(p=>({x:(p.x+1)*width/2,y:(1-p.y)*height/2}));
}
test('production tour equipment fits above the actual subtitle at desktop and phone aspect ratios',()=>{
 for(const viewport of [[1280,652,360],[390,776,388]])for(const e of equipment.filter(e=>e.factoryPlacement!=='pending'&&TOUR_STOPS.some(s=>s.order>=5&&s.order<=23&&s.equipmentId===e.id))){
  const points=project(e,getTourEquipmentPose(e),...viewport);
  for(const p of points){assert.ok(p.y>=0&&p.y<viewport[2],`${e.id} extends into the subtitle or above the canvas at ${viewport[0]}px: ${p.y}`);assert.ok(p.x>=0&&p.x<=viewport[0],`${e.id} exceeds screen sides at ${viewport[0]}px`)}
 }
});
test('close-up lifts clear the neighboring SMT casing that blocked the original print/placement views',()=>{
 for(const id of ['SZ-PROD-002','SZ-PROD-004']){
  const e=equipment.find(e=>e.id===id),old=getEquipmentReviewPose(e,'line'),pose=getTourEquipmentPose(e);
  assert.ok(pose.position[1]>old.position[1]+1);
  const casing=new Box3(new Vector3(e.position[0]-2,.21,-3.2),new Vector3(e.position[0]+2,1.8,-1.5));
  const blocked=p=>{const eye=new Vector3(...p.position),target=new Vector3(...p.target),hit=new Ray(eye,target.clone().sub(eye).normalize()).intersectBox(casing,new Vector3());return !!hit&&eye.distanceTo(hit)<eye.distanceTo(target)};
  assert.ok(blocked(old),'old camera reproduces the foreground casing obstruction');assert.equal(blocked(pose),false,'new view clears foreground casing');
 }
});
test('subtitle projection responds to panel growth and clamps unusable sizes',()=>{
 assert.equal(tourViewHeight(652,360),348);assert.equal(tourViewHeight(652,310),298);assert.equal(tourViewHeight(652,800),652);assert.equal(tourViewHeight(652,0),1);
});
test('long transfers lift smoothly without changing landings or short adjacent transitions',()=>{
 for(const distance of [0,5,12,50]){assert.equal(tourTravelLift(distance,0),0);assert.equal(tourTravelLift(distance,1),0)}
 assert.equal(tourTravelLift(5,.5),0);assert.ok(tourTravelLift(20,.5)>=3);assert.ok(Math.abs(tourTravelLift(20,.25)-tourTravelLift(20,.75))<1e-12);assert.ok(tourTravelLift(20,.001)<.001);
});

test('wave oven lower front stays visible over the taller foreground X-ray casing',()=>{
 const eq=equipment.find(e=>e.id==='SZ-PROD-012'),pose=getTourEquipmentPose(eq);
 const casing=new Box3(new Vector3(11.25,.21,-3.15),new Vector3(12.75,1.91,-1.65));
 const eye=new Vector3(...pose.position),point=new Vector3(eq.position[0],eq.position[1],eq.position[2]+eq.sizeM[2]/2);
 const hit=new Ray(eye,point.clone().sub(eye).normalize()).intersectBox(casing,new Vector3());
 assert.ok(!hit||eye.distanceTo(hit)>eye.distanceTo(point));
});

test('overhead mechanism labels clear both navigation and the expanded caption rail',async()=>{
 const {processMotionKind}=await import('../src/three/processMotionTimeline.ts');
 for(const [width,height,panelTop]of[[1280,652,334],[390,776,388]])for(const e of equipment.filter(e=>processMotionKind(e.id)&&e.factoryPlacement!=='pending')){
  const pose=getTourEquipmentPose(e),c=new PerspectiveCamera(47,width/height,.1,500);c.position.set(...pose.position);c.lookAt(...pose.target);c.setViewOffset(width,tourViewHeight(height,panelTop),0,0,width,height);c.updateMatrixWorld();
  const p=new Vector3(e.position[0],e.position[1]+e.sizeM[1]+.72,e.position[2]).project(c),x=(p.x+1)*width/2,y=(1-p.y)*height/2;
  assert.ok(y>14&&y<panelTop-14,e.id+' label clears top and captions');assert.ok(x>80&&x<width-80,e.id+' label fits horizontally');
 }
});
