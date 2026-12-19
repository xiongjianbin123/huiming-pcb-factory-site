import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage(), errors=[];
page.on('pageerror',e=>errors.push(String(e)));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const click=async label=>assert.ok(await page.$$eval('button',(bs,label)=>{const b=bs.find(b=>b.textContent.trim()===label);b?.click();return !!b},label),label);
try {
 await page.setViewport({width:1440,height:900});
 await page.goto(process.env.FACTORY_URL || 'http://127.0.0.1:5181/',{waitUntil:'load'});
 await page.waitForSelector('.status-pill[data-ready="1"]');
 await page.$$eval('button',bs=>bs.find(b=>b.textContent.includes('自由探索'))?.click());
 await page.waitForSelector('.production-controls');await wait(1600);
 await page.evaluate(async()=>{
  const url=performance.getEntriesByType('resource').find(e=>e.name.includes('@react-three_fiber')).name;
  const {_roots}=await import(url);
  window.directionTestState=_roots.get(document.querySelector('canvas')).store.getState();
 });
 await click('进入厂内漫游');await wait(400);
 await page.evaluate(()=>{const {camera,controls}=window.directionTestState;camera.position.set(36.8,1.7,-3.7);camera.lookAt(27,1.7,-3.7);controls.target.set(27,1.7,-3.7)});
 await wait(700);
 await page.screenshot({path:'docs/visual-acceptance/2026-09-05-photo-detail-aisle.png'});
 // Cross the former inferred SPI footprint with real keyboard movement.
 await page.evaluate(()=>{const {camera,controls}=window.directionTestState;camera.position.set(39,1.7,-3.85);camera.lookAt(30,1.7,-3.85);controls.target.set(30,1.7,-3.85)});
 await wait(100);
 await page.keyboard.down('KeyW');await wait(2000);await page.keyboard.up('KeyW');await wait(100);
 const aisle = await page.evaluate(()=>({...window.__DSH_CAM_POS__}));
 assert.ok(aisle.x < 36.5, `former SPI passage blocked at ${aisle.x}`);
 assert.ok(Math.abs(aisle.z + 3.85) < .03);
 const pending = await page.evaluate(async()=>{
   const {useAppStore}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/store/appStore.ts')).name);
   const state=useAppStore.getState();state.select('SZ-PROD-019');
   return {ledger:state.equipment.some(e=>e.id==='SZ-PROD-019'), rendered:!!window.directionTestState.scene.getObjectByName('equipment:SZ-PROD-019')};
 });
 assert.equal(pending.ledger,true);assert.equal(pending.rendered,false);
 await page.waitForSelector('.equipment-card');
 assert.match(await page.$eval('.equipment-card',e=>e.textContent),/工位待核实/);
 await click('查看三维细节');await page.waitForSelector('.equipment-studio-close');
 await page.click('.equipment-studio-close');await page.click('.card-close');
 await page.screenshot({path:'docs/visual-acceptance/2026-09-05-smt-aisle-clear.png'});
 const checks=[];
 for(const [fx,fz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
  for(const [key,forward,right] of [['KeyW',1,0],['KeyS',-1,0],['KeyA',0,-1],['KeyD',0,1]]) {
   await page.evaluate(([fx,fz])=>{const {camera,controls}=window.directionTestState;camera.position.set(24,1.7,-3.5);camera.lookAt(24+fx,1.7,-3.5+fz);controls.target.set(24+fx*3,1.7,-3.5+fz*3)},[fx,fz]);
   await wait(100);
   const before=await page.evaluate(()=>({...window.__DSH_CAM_POS__}));
   await page.keyboard.down(key);await wait(220);await page.keyboard.up(key);await wait(60);
   const after=await page.evaluate(()=>({...window.__DSH_CAM_POS__}));
   const dx=after.x-before.x,dz=after.z-before.z,ex=fx*forward-fz*right,ez=fz*forward+fx*right;
   assert.ok(dx*ex+dz*ez>.04,`${key} facing ${fx},${fz}: signed travel ${dx},${dz}`);
   assert.ok(Math.abs(dx*ez-dz*ex)<.03,'no sideways drift');checks.push({facing:[fx,fz],key,distance:Math.hypot(dx,dz)});
  }
 }
 // A rightward pointer drag turns the view right in walk mode.
 await page.evaluate(()=>{const {camera}=window.directionTestState;camera.position.set(24,1.7,-3.5);camera.lookAt(24,1.7,-4.5)});
 const canvas=await page.$('canvas'),box=await canvas.boundingBox();
 await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down();
 await page.mouse.move(box.x+box.width*.5+80,box.y+box.height*.5,{steps:8});await page.mouse.up();await wait(100);
 const facing=await page.evaluate(()=>{const {camera}=window.directionTestState;const v=camera.position.clone();camera.getWorldDirection(v);return {x:v.x,z:v.z}});
 assert.ok(facing.x>.1&&facing.z<0,'drag right turns camera right');
 await page.keyboard.press('Escape');await click('查看双线');await wait(1800);
 await page.screenshot({path:'docs/visual-acceptance/2026-09-05-photo-detail-double-smt.png'});
 // Mini-map click must map its top to drawing-up (negative Z).
 await page.$eval('.minimap canvas',el=>{const r=el.getBoundingClientRect();el.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width*.5,clientY:r.top+r.height*.2}))});
 await wait(1800);
 assert.ok((await page.evaluate(()=>window.__DSH_CAM_TARGET__.z)) < -20,'minimap top points to drawing-up');
 await click('启动生产线');await wait(300);
 assert.match(await page.$eval('.production-control-heading',e=>e.textContent),/运行 [1-9]/);
 await click('全厂急停');
 assert.match(await page.$eval('.production-control-heading',e=>e.textContent),/急停 87/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:checks.length,checks,dragRight:true,minimapTop:true,emergencyEquipment:87},null,2));
} finally {await browser.close()}
