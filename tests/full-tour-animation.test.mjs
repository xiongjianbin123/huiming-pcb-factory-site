import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {PROCESS_LESSONS,lessonFrame} from '../src/showroom/processLearning.ts';
import {buildProcessMotion,updateProcessMotion,processMotionPose} from '../src/three/machineProcessMotion.ts';
import {createMachines,commandMachines,advanceMachines} from '../src/three/productionSimulation.ts';

test('every registered process has distinct three-stage educational content',async()=>{
 const sops=JSON.parse(await readFile(new URL('../public/data/sops.json',import.meta.url),'utf8'));
 assert.deepEqual(Object.keys(PROCESS_LESSONS).sort(),sops.map(s=>s.id).sort());
 for(const s of sops){const l=PROCESS_LESSONS[s.id];assert.equal(l.title,s.name);assert.equal(new Set(l.stages).size,3);assert.equal(l.points.length,3);assert.ok(l.summary.length>15);}
 assert.deepEqual([0,4,8,12,16].map(t=>lessonFrame(t).stage),[0,1,2,0,1]);assert.equal(lessonFrame(NaN).stage,0);
});
test('tour voice files are complete, match transcripts and preserve clipped speech boundaries',async()=>{
 const {TOUR_STOPS}=await import('../src/showroom/content.ts');
 const meta=JSON.parse(await readFile(new URL('../public/audio/tour/manifest.json',import.meta.url),'utf8'));
 assert.equal(meta.voiceId,'Chinese_patitent_teacher');assert.equal(meta.clips.length,TOUR_STOPS.length);
 for(const [i,s] of TOUR_STOPS.entries()){const clip=meta.clips[i];assert.equal(clip.id,s.id);assert.equal(clip.text,s.narration);assert.ok(Math.abs(clip.durationSeconds-s.durationSeconds)<.02);const bytes=await readFile(new URL('../public/audio/tour/'+clip.file,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),clip.sha256);assert.ok(bytes.length>10000);}
});
test('all production and drawing instances start together without clearing emergency locks',async()=>{
 const ledger=JSON.parse(await readFile(new URL('../public/data/equipment.json',import.meta.url),'utf8'));
 const ids=ledger.filter(e=>e.category==='production').map(e=>e.id),state=createMachines(ledger.map(e=>e.id));
 const started=commandMachines(state,ids,'start');assert.equal(ids.filter(id=>started[id].status==='running').length,42);assert.equal(started['SZ-INSP-048'].status,'idle');
 const locked=commandMachines(started,['SZ-PROD-012'],'emergency');assert.equal(commandMachines(locked,ids,'start')['SZ-PROD-012'].status,'fault');
 const advanced=advanceMachines(started,2,[]);assert.ok(advanced['SZ-PROD-001'].phase>0);assert.ok(advanced['SZ-PROD-012'].phase>0);
});
test('loader visibly lifts and transports boards; solder and reflow expose moving cutaway workpieces',()=>{
 for(const kind of ['loader','wave','reflow']){const size=[3,1.5,1.2],group=buildProcessMotion(kind,size);updateProcessMotion(group,kind,0,size);const before=group.getObjectByName('demo-board').position.clone();updateProcessMotion(group,kind,3,size);const after=group.getObjectByName('demo-board').position.clone();assert.ok(before.distanceTo(after)>.1,kind);updateProcessMotion(group,kind,3,size);assert.deepEqual(group.getObjectByName('demo-board').position.toArray(),after.toArray());if(kind==='wave')assert.ok(group.getObjectByName('demo-wave'));if(kind==='loader')assert.ok(group.getObjectByName('demo-magazine'));}
 assert.ok(processMotionPose('loader',2,[1,1,1]).boardY>processMotionPose('loader',0,[1,1,1]).boardY);
});

test('continuous guide follows connected points with deterministic wrap and frozen phase',async()=>{
 const {sampleFlowPath}=await import('../src/three/flowPath.ts');
 const points=[[40,2,-5],[35,2,-5],[25,2,-5]];
 assert.deepEqual(sampleFlowPath(points,0),[40,2,-5]);assert.deepEqual(sampleFlowPath(points,.5),[32.5,2,-5]);assert.deepEqual(sampleFlowPath(points,1),[40,2,-5]);assert.deepEqual(sampleFlowPath(points,1.5),sampleFlowPath(points,.5));assert.deepEqual(sampleFlowPath([],1),[0,0,0]);
});
test('solder surface has a crest and visibly changes over running time',async()=>{
 const {createWaveSurface,updateWaveSurface}=await import('../src/three/waveSurface.ts');const surface=createWaveSurface(.8,1);updateWaveSurface(surface,0);const positions=surface.geometry.getAttribute('position');const before=Array.from(positions.array);assert.ok(Math.max(...before.filter((_,i)=>i%3===1))>.08);updateWaveSurface(surface,1);assert.notDeepEqual(Array.from(positions.array),before);
});
