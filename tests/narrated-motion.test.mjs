import test from 'node:test';
import assert from 'node:assert/strict';
import {processMotionKind,processMotionPose,processFrame,processPlaybackPhase} from '../src/three/processMotionTimeline.ts';
import {buildProcessMotion,updateProcessMotion} from '../src/three/machineProcessMotion.ts';

test('loader, buffer and collector have different material handling directions and stages',()=>{
 assert.equal(processMotionKind('SZ-PROD-001'),'loader');assert.equal(processMotionKind('SZ-PROD-020'),'buffer');assert.equal(processMotionKind('SZ-PROD-021'),'unloader');
 const size=[1,1.3,.8],a=processMotionPose('loader',0,size),b=processMotionPose('loader',2.64,size),c=processMotionPose('loader',6.8,size);
 assert.equal(a.boardX,b.boardX,'lift must finish before pushing');assert.ok(b.boardY>a.boardY+.2);assert.equal(b.boardY,c.boardY,'conveyor receiving height is constant');assert.ok(c.boardX>b.boardX+.6);
 const receive=processMotionPose('unloader',0,size),collected=processMotionPose('unloader',4,size);assert.ok(collected.boardX>receive.boardX);assert.ok(collected.boardX<0,'board ends in magazine instead of being ejected');assert.ok(processMotionPose('unloader',7.9,size).boardY<collected.boardY);
 const waitA=processMotionPose('buffer',3,size),waitB=processMotionPose('buffer',5,size);assert.equal(waitA.boardX,waitB.boardX,'cache holds the PCB before forwarding');
});
test('printing lowers stencil, sweeps blade over pads, then separates stencil before outfeed',()=>{
 const size=[1.14,1.505,1.36],g=buildProcessMotion('print',size);
 const at=t=>{updateProcessMotion(g,'print',t,size);return {stencil:g.getObjectByName('demo-stencil').position.y,blade:g.getObjectByName('demo-blade').position.x,paste:[0,1,2,3,4,5].filter(i=>g.getObjectByName('demo-paste:'+i).visible).length};};
 const start=at(0),aligned=at(3.33),mid=at(5),end=at(9);assert.ok(start.stencil>aligned.stencil+.17);assert.ok(mid.blade>aligned.blade);assert.ok(mid.paste>0);assert.equal(end.paste,6);assert.ok(end.stencil>aligned.stencil+.14);
});
test('placement transfers one component from feeder to nozzle to the actual target pad',()=>{
 const size=[1.254,1.445,1.44],g=buildProcessMotion('place',size);
 const at=t=>{updateProcessMotion(g,'place',t,size);return {head:g.getObjectByName('demo-head').position.clone(),feed:g.getObjectByName('demo-feed-component').visible,held:g.getObjectByName('demo-held-component').visible,placed:g.getObjectByName('demo-chip:1').visible};};
 const initial=at(0),picked=at(1),travel=at(3.5),placed=at(5.1);assert.ok(initial.feed&&!initial.held&&!initial.placed);assert.ok(!picked.feed&&picked.held&&!picked.placed);assert.ok(travel.head.x>picked.head.x+.25);assert.ok(placed.placed&&!placed.held);assert.equal(processMotionPose('place',4.74,size).stage,2,'release occurs in the placement chapter');assert.equal(processMotionPose('place',3.5,size).placed,false);
 const target=g.getObjectByName('demo-chip:1').position,head=processMotionPose('place',4.74,size);assert.ok(Math.abs(head.headX-target.x)<.001);assert.ok(Math.abs(placed.head.z-target.z)<.001);
 for(const t of [.72,1.44,1.98,3.36,4.02,4.74,5.16]){const left=processMotionPose('place',t-.00001,size),right=processMotionPose('place',t+.00001,size);assert.ok(Math.abs(left.headX-right.headX)<.001);assert.ok(Math.abs(left.headY-right.headY)<.001);}
});
test('solder demonstrator has through-hole pins, dynamic crest and downstream solder joints',()=>{
 const size=[3.5,1.5,1.2],g=buildProcessMotion('wave',size);updateProcessMotion(g,'wave',0,size);assert.equal(g.getObjectByName('demo-joint:0').visible,false);
 updateProcessMotion(g,'wave',5,size);assert.equal(g.getObjectByName('demo-joint:0').visible,true);assert.ok(g.getObjectByName('demo-flux'));assert.equal(g.children.filter(o=>o.name==='demo-wave').length,2);
 let pins=0;g.traverse(o=>{if(o.userData.visualRole==='through-hole-lead')pins++;});assert.equal(pins,6);const crest=g.getObjectByName('demo-wave'),pcb=g.getObjectByName('demo-board').children[0];crest.geometry.computeBoundingBox();pcb.geometry.computeBoundingBox();assert.ok(crest.geometry.boundingBox.max.z-crest.geometry.boundingBox.min.z>pcb.geometry.boundingBox.max.z-pcb.geometry.boundingBox.min.z,'flowing solder remains visible beside PCB');const base=g.children.find(o=>o.userData.visualRole==='process-cutaway-base');assert.ok(base.position.y<1.5+.28-.12,'cutaway base stays below pins and wave surface');
 assert.deepEqual([0,2,4,6].map(t=>processFrame('wave',t).label),['助焊喷雾','预热输送','板底接触波峰','出板冷却']);
});
test('ICT probes visibly contact test pads; optics flag review instead of invented pass',()=>{
 const size=[1.5,1.5,1.2],ict=buildProcessMotion('ict',size);updateProcessMotion(ict,'ict',0,size);const before=ict.getObjectByName('demo-probes').position.y;updateProcessMotion(ict,'ict',4,size);assert.ok(before-ict.getObjectByName('demo-probes').position.y>.19);
 const fixture=ict.getObjectByName('demo-probes');let frameBars=0;fixture.traverse(o=>{if(o.userData.visualRole==='probe-fixture')frameBars++;});assert.equal(frameBars,4,'open frame leaves test points visible');
 const contact=fixture.position.y+.035-.04;assert.ok(Math.abs(contact-(1.5+.28+.015))<.002);
 const optics=buildProcessMotion('inspection',size);updateProcessMotion(optics,'inspection',0,size);assert.equal(optics.getObjectByName('demo-review').visible,false);updateProcessMotion(optics,'inspection',6,size);assert.equal(optics.getObjectByName('demo-review').visible,true);
});
test('same voice playhead freezes/replays target mechanism and machine locks take precedence',()=>{
 assert.equal(processPlaybackPhase(3,true,false,100,2),2);assert.equal(processPlaybackPhase(2,true,false,101,2),2,'paused voice does not drift with plant clock');assert.equal(processPlaybackPhase(2,true,false,101,0),0,'new stop replays from start');
 assert.equal(processPlaybackPhase(3,false,false,100,6),3);assert.equal(processPlaybackPhase(3,true,true,100,6),3);assert.equal(processPlaybackPhase(3,true,false,100,null),100,'free exploration returns to machine clock');
});
test('all process cycles and animation buffers remain finite and deterministic',()=>{
 for(const kind of ['loader','unloader','buffer','print','place','wave','reflow','inspection','ict']){const size=[1.2,1.5,1.2],g=buildProcessMotion(kind,size);for(const t of [0,.01,2,4,6,7.999,8,10,1000]){const pose=processMotionPose(kind,t,size);for(const value of Object.values(pose))if(typeof value==='number')assert.ok(Number.isFinite(value));updateProcessMotion(g,kind,t,size);const first=g.getObjectByName('demo-board').position.toArray();updateProcessMotion(g,kind,t,size);assert.deepEqual(g.getObjectByName('demo-board').position.toArray(),first);}}
});
