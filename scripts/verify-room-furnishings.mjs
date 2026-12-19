import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try {
 await page.setViewport({width:1440,height:900});
 await page.goto(process.env.FACTORY_URL||'http://127.0.0.1:5181/',{waitUntil:'load'});
 await page.waitForSelector('.status-pill[data-ready="1"]');
 await page.$$eval('button',bs=>bs.find(b=>b.textContent.includes('自由探索'))?.click());
 await page.waitForSelector('.production-controls');await wait(1200);
 await page.evaluate(async()=>{
 const {_roots}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('@react-three_fiber')).name);
 window.qa=_roots.get(document.querySelector('canvas')).store.getState();
 });
 await page.$$eval('button',bs=>bs.find(b=>b.textContent.trim()==='进入厂内漫游')?.click());await wait(400);
 const inventory=await page.evaluate(()=>{let bands=0,props=0;qa.scene.traverse(o=>{if(o.name==='huiming-waist-band')bands++;if(o.userData.isWalkObstacle)props++});return {bands,props}});
 assert.ok(inventory.bands>5);assert.ok(inventory.props>15);
 for(const [name,pos,target] of [
 ['assembly',[-2.9,2.7,-.9],[-5.3,.9,-4.3]],
 ['material',[-2.9,2.3,-11.65],[-6,.9,-10.4]],
 ['changing',[42.4,2.3,2.3],[42.3,1,5.6]],
 ['air-shower',[42.9,2.2,3.7],[40.7,1.4,1.1]],
 ['waist',[37.8,1.7,2.3],[36.5,1.57,0]]]) {
 await page.evaluate(({pos,target})=>{qa.camera.position.set(...pos);qa.camera.lookAt(...target);qa.controls.target.set(...target)}, {pos,target});await wait(450);
 await page.screenshot({path:`docs/visual-acceptance/2026-09-05-room-${name}.png`});
 }
 // Traverse the entire air shower central passage from the changing room.
 await page.evaluate(()=>{qa.camera.position.set(40.7,1.7,2.4);qa.camera.lookAt(40.7,1.7,-1);qa.controls.target.set(40.7,1.7,-1)});await wait(100);
 await page.keyboard.down('KeyW');await wait(1700);await page.keyboard.up('KeyW');
 const passage=await page.evaluate(()=>({x:qa.camera.position.x,z:qa.camera.position.z}));
 assert.ok(passage.z<.2,`air-shower passage blocked ${JSON.stringify(passage)}`);
 await page.keyboard.press('Escape');await wait(300);
 const click=async label=>assert.ok(await page.$$eval('button',(bs,label)=>{const b=bs.find(b=>b.textContent.trim()===label);if(!b||b.disabled)return false;b.click();return true},label),label);
 await page.click('.room-controls summary');
 for(const room of ['装配间','电子物料室','更衣 / 风淋区']) {
   await click(room);await wait(1500);
   await click('进入此房间漫游');await wait(400);
   const entry=await page.evaluate(()=>({x:qa.camera.position.x,z:qa.camera.position.z}));
   assert.ok(room==='更衣 / 风淋区' ? entry.x>39.75&&entry.z>0 : entry.x<-2.2&&entry.z<0,'room entry lands in selected room');
   await page.keyboard.press('Escape');await click(room);await wait(1500);
   await page.screenshot({path:`docs/visual-acceptance/2026-09-05-room-review-${room==='装配间'?'assembly':room==='电子物料室'?'material':'changing'}.png`});
 }
 await click('打开示范衣柜');await wait(700);
 const door=await page.evaluate(()=>{const d=qa.scene.getObjectByName('changing-locker-door');return {angle:d.rotation.y,collision:d.userData.isWalkObstacle}});
 assert.ok(Math.abs(door.angle+Math.PI/2)<.01);assert.equal(door.collision,true);
 await click('启动风淋');await wait(500);
 const before=await page.evaluate(()=>{let angle;qa.scene.traverse(o=>{if(o.userData.visualRole==='air-fan')angle=o.rotation.y});return {angle,air:qa.scene.getObjectByName('air-shower-flow').visible}});
 assert.equal(before.air,true);assert.ok(before.angle>0);
 await page.screenshot({path:'docs/visual-acceptance/2026-09-05-room-active.png'});
 await click('全厂急停');await wait(150);
 assert.match(await page.$eval('.room-operation-status',e=>e.textContent),/急停锁定/);
 assert.equal(await page.$$eval('button',bs=>bs.find(b=>b.textContent.trim()==='启动风淋').disabled),true);
 const frozen=await page.evaluate(()=>{let angle;qa.scene.traverse(o=>{if(o.userData.visualRole==='air-fan')angle=o.rotation.y});return angle});await wait(250);
 assert.equal(await page.evaluate(()=>{let angle;qa.scene.traverse(o=>{if(o.userData.visualRole==='air-fan')angle=o.rotation.y});return angle}),frozen);
 assert.equal(await page.evaluate(()=>qa.scene.getObjectByName('air-shower-flow').visible),false);
 await click('风淋复位');await click('启动风淋');await wait(16000);
 assert.match(await page.$eval('.room-operation-status',e=>e.textContent),/本次吹淋完成/);
 await click('关闭示范衣柜');await wait(700);
 assert.ok(Math.abs(await page.evaluate(()=>qa.scene.getObjectByName('changing-locker-door').rotation.y))<.01);
 await page.setViewport({width:390,height:844});await wait(300);
 await page.screenshot({path:'docs/visual-acceptance/2026-09-05-room-mobile.png'});
 const bounds=await page.$$eval('.room-operation-panel button',bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}));
 assert.ok(bounds.every(b=>b.x>=0&&b.right<=390&&b.y>=0&&b.bottom<=844),'mobile buttons fit viewport');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({inventory,passage,errors}));
}finally{await browser.close()}
