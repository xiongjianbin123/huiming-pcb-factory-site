import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonMotionTime} from '../src/showroom/lessonMotionTime.ts';
import {processFrame} from '../src/three/processMotionTimeline.ts';
import {buildProcessMotion,disposeProcessMotion} from '../src/three/machineProcessMotion.ts';
test('learning close-ups reuse production mechanisms at the matching chapter boundaries',()=>{
 for(const kind of ['load','print','place','ict','spi','aoi'])for(const t of [1,5,9]){const motion=lessonMotionTime(kind,t);assert.equal(processFrame(motion.kind,motion.seconds).stage,Math.floor(t/4));}
 for(const kind of ['wave','reflow'])assert.deepEqual([1,3,5,9].map(t=>{const m=lessonMotionTime(kind,t);return processFrame(m.kind,m.seconds).stage;}),[0,1,2,3]);
 assert.equal(lessonMotionTime('fct',3),null);assert.deepEqual(lessonMotionTime('place',12),lessonMotionTime('place',0));
});
test('diagrams release every owned line/mesh resource once, without shared arrow geometry',()=>{
 const a=buildProcessMotion('wave',[3,1.5,1.2]),b=buildProcessMotion('print',[1,1.5,1]);
 const count=new Map(),resources=new Set();a.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])resources.add(m);});
 b.traverse(o=>{if(o.geometry)assert.ok(!resources.has(o.geometry));});
 for(const r of resources){count.set(r,0);r.addEventListener('dispose',()=>count.set(r,count.get(r)+1));}disposeProcessMotion(a);assert.ok(resources.size>30);assert.ok([...count.values()].every(c=>c===1));disposeProcessMotion(b);
});
test('voice clock keeps actual playhead, fallback, paused position and stale clip events isolated',async()=>{
 const previous=globalThis.Audio;
 class FakeAudio {currentTime=0;muted=false;preload='';paused=true;onended=null;onerror=null;play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}constructor(src){this.src=src;}}
 globalThis.Audio=FakeAudio;
 try{const {tourAudio}=await import('../src/showroom/tourAudio.ts');tourAudio.select(5);const first=tourAudio.audio;await tourAudio.play();await Promise.resolve();first.currentTime=4.3;assert.equal(tourAudio.seconds,4.3);tourAudio.pause();assert.ok(first.paused);assert.equal(tourAudio.seconds,4.3);tourAudio.select(7);first.onended();assert.equal(tourAudio.state,'loading');assert.equal(tourAudio.seconds,0);tourAudio.state='unavailable';tourAudio.elapsedSeconds=3.2;assert.equal(tourAudio.seconds,3.2);tourAudio.retry();await Promise.resolve();assert.equal(tourAudio.seconds,0);tourAudio.stop();assert.equal(tourAudio.index,-1);assert.equal(tourAudio.seconds,0);}finally{globalThis.Audio=previous;}
});
