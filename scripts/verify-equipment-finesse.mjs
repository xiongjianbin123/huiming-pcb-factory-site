import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const dir=process.env.VISUAL_OUTPUT || 'docs/visual-acceptance/2026-09-05-equipment-finesse';await mkdir(dir,{recursive:true});
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
 await page.setViewport({width:1280,height:900});await page.goto('http://127.0.0.1:5181/',{waitUntil:'load'});
 await page.waitForSelector('.status-pill[data-ready="1"]');
 await page.$$eval('button',bs=>bs.find(b=>b.textContent.includes('自由探索'))?.click());await page.waitForSelector('.production-controls');
 const ids=await page.evaluate(async()=>{
  const {useAppStore}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/store/appStore.ts')).name);
  window.finesseStore=useAppStore;return useAppStore.getState().equipment.filter(e=>!e.drawingInstance).map(e=>e.id);
 });
 const results=[];
 for(const id of ids){
  await page.evaluate(id=>{const s=window.finesseStore.getState();s.select(id);s.openEquipmentStudio()},id);
  await page.waitForSelector('.equipment-studio canvas');await wait(160);
  const result=await page.evaluate(async()=>{
   const {_roots}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('@react-three_fiber')).name);
   const {scene,camera,gl}=_roots.get(document.querySelector('.equipment-studio canvas')).store.getState();
   const models=[];scene.traverse(o=>{if(o.name==='detail:equipment-hardware')models.push(o)});
   let finished=0;scene.traverse(o=>{if(o.userData.surfaceFinish)finished++});
   return {environment:!!scene.environment,finished,detailGroups:models.length,roles:models.flatMap(m=>m.userData.detailRoles),calls:gl.info.render.calls,triangles:gl.info.render.triangles,camera:[camera.position.x,camera.position.y,camera.position.z]};
  });
  assert.equal(result.detailGroups,1,id);assert.ok(result.environment,id+' environment');assert.equal(result.finished,1,id+' finish');assert.ok(result.roles.length,id);
  assert.ok(result.camera.every(Number.isFinite),id);
  await page.$eval('.equipment-studio-viewbar',el=>{const b=[...el.querySelectorAll('button')].find(b=>b.textContent.includes('右前'));b?.click()});await wait(160);
  await (await page.$('.equipment-studio canvas')).screenshot({path:`${dir}/${id}.png`});
  results.push({id,...result});await page.click('.equipment-studio-close');
  if(results.length%10===0)console.log(`Inspected ${results.length}/76`);
 }
 assert.equal(results.length,76);assert.deepEqual(errors,[]);
 await writeFile(`${dir}/results.json`,JSON.stringify({results,errors},null,2));
 for(let sheet=0;sheet<4;sheet++) {
   const items=results.slice(sheet*20,(sheet+1)*20);
   const html='<html><body style="margin:0;background:#dce3e1;font:14px sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'+items.map(r=>`<div style="background:white;text-align:center"><img style="width:100%;display:block" src="${r.id}.png"><b>${r.id}</b></div>`).join('')+'</body></html>';
   await writeFile(`${dir}/sheet-${sheet+1}.html`,html);
   await page.setViewport({width:1440,height:1200});await page.goto(`file://${resolve(dir)}/sheet-${sheet+1}.html`);await wait(100);
   await page.screenshot({path:`${dir}/sheet-${sheet+1}.png`,fullPage:true});
 }
 if(process.env.VISUAL_OUTPUT) {
  const ids=['SZ-PROD-004','SZ-PROD-007','SZ-INSP-061'];
  const html='<html><body style="margin:0;padding:20px;background:#e5eae8;font:18px sans-serif"><h2>设备近景对比 · 左：原版本 / 右：材质、倒角与光影优化</h2>'+ids.map(id=>`<h3>${id}</h3><div style="display:flex;gap:12px"><img style="width:49%" src="../2026-09-05-equipment-finesse/${id}.png"><img style="width:49%" src="${id}.png"></div>`).join('')+'</body></html>';
  await writeFile(`${dir}/comparison.html`,html);await page.setViewport({width:1440,height:1000});
  await page.goto(`file://${resolve(dir)}/comparison.html`,{waitUntil:'load'});
  await page.screenshot({path:`${dir}/comparison.png`,fullPage:true});
 }
 console.log(JSON.stringify({passed:results.length,maxCalls:Math.max(...results.map(r=>r.calls)),maxTriangles:Math.max(...results.map(r=>r.triangles))}));
}finally{await browser.close()}
