import assert from 'node:assert/strict';
import test from 'node:test';

test('complete tour covers every canonical zone, all SOPs, and the second drawing line', async () => {
 const {TOUR_STOPS}=await import('../src/showroom/content.ts');
 const {readFile}=await import('node:fs/promises');
 const zones=JSON.parse(await readFile(new URL('../public/data/zones.json',import.meta.url),'utf8'));
 const sops=JSON.parse(await readFile(new URL('../public/data/sops.json',import.meta.url),'utf8'));
 const equipment=JSON.parse(await readFile(new URL('../public/data/equipment.json',import.meta.url),'utf8'));
 assert.equal(TOUR_STOPS[0].zoneId,'Z9-CHANGE');assert.equal(TOUR_STOPS.at(-1).zoneId,'LAB-EMC');
 assert.equal(TOUR_STOPS.length,28);
 assert.deepEqual(TOUR_STOPS.map(s=>s.order),Array.from({length:28},(_,i)=>i+1));
 for(const zone of zones)assert.ok(TOUR_STOPS.some(s=>s.zoneId===zone.id),zone.id);
 for(const sop of sops)assert.ok(TOUR_STOPS.some(s=>s.sopOrder===sop.order),sop.id);
 for(const stop of TOUR_STOPS){assert.ok(stop.narration.length>40);if(stop.equipmentId)assert.ok(equipment.some(e=>e.id===stop.equipmentId));assert.ok(stop.durationSeconds>10);}
 assert.ok(TOUR_STOPS.some(s=>s.zoneId==='SMT-2'));
 assert.ok(TOUR_STOPS.findIndex(s=>s.name==='SPI 锡膏检测')<TOUR_STOPS.findIndex(s=>s.name==='元器件贴装'));
 assert.ok(TOUR_STOPS.findIndex(s=>s.name==='DIP 插件')<TOUR_STOPS.findIndex(s=>s.name==='波峰焊'));
});

test('tour index access clamps to a valid stop', async () => {
  const { getTourStop, getTourStopForEquipment, TOUR_STOPS } = await import('../src/showroom/content.ts');

  assert.equal(getTourStop(-2), TOUR_STOPS[0]);
  assert.equal(getTourStop(999), TOUR_STOPS.at(-1));
  assert.equal(getTourStop(4), TOUR_STOPS[4]);
  assert.equal(getTourStopForEquipment('SZ-PROD-042')?.name, '包装与打包');
  assert.equal(getTourStopForEquipment('SZ-INSP-043'), null);
});

test('public achievements expose only the four verified figures', async () => {
  const { PUBLIC_METRICS, GOVERNMENT_THEMES, TOUR_STOPS } = await import('../src/showroom/content.ts');

  assert.deepEqual(PUBLIC_METRICS.map(({ value }) => value), ['44.3m', '76台', '11道', '0528']);
  assert.deepEqual(
    GOVERNMENT_THEMES.map(({ title }) => title),
    ['基地建设', '产线能力', '质量工艺', '数字化基础'],
  );

  const publicPayload = JSON.stringify({ PUBLIC_METRICS, GOVERNMENT_THEMES, TOUR_STOPS });
  for (const restricted of ['/Users/', '合同', '发票', '校准证书', 'Bearer ', 'MOM']) {
    assert.equal(publicPayload.includes(restricted), false, `public payload contains ${restricted}`);
  }
});

test('showroom state enters, advances, pauses and exits deterministically', async () => {
  const { initialShowroomState, reduceShowroomState } = await import('../src/showroom/state.ts');

  const started = reduceShowroomState(initialShowroomState, { type: 'start-tour' });
  assert.deepEqual(started, {
    entranceOpen: false,
    governmentOpen: false,
    tourActive: true,
    tourIndex: 0,
    tourPaused: false,
  });

  const atLast = reduceShowroomState(started, { type: 'go-to-stop', index: 999 });
  assert.equal(atLast.tourIndex, 27);
  assert.equal(reduceShowroomState(atLast, { type: 'pause-tour' }).tourPaused, true);

  const ended = reduceShowroomState(atLast, { type: 'end-tour' });
  assert.equal(ended.tourActive, false);
  assert.equal(ended.tourIndex, 0);
});

test('government results are public and independent from the entrance', async () => {
  const { initialShowroomState, reduceShowroomState } = await import('../src/showroom/state.ts');

  const government = reduceShowroomState(initialShowroomState, { type: 'open-government' });
  assert.equal(government.governmentOpen, true);
  assert.equal(government.entranceOpen, false);
  assert.equal(government.tourActive, false);

  const entrance = reduceShowroomState(government, { type: 'open-entrance' });
  assert.equal(entrance.entranceOpen, true);
  assert.equal(entrance.governmentOpen, false);
});

test('equipment ledger keeps 76 instances and real hero-machine envelopes', async () => {
  const { readFile } = await import('node:fs/promises');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));

  assert.equal(equipment.length, 76);
  assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-002').sizeM, [1.14, 1.505, 1.36]);
  assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-004').sizeM, [1.254, 1.445, 1.44]);
  assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-005').sizeM, [1.254, 1.445, 1.44]);
  assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-007').sizeM, [4.65, 1.6, 1.52]);
});

test('public equipment view omits commercial and local-file details', async () => {
  const { buildPublicEquipmentView } = await import('../src/showroom/publicEquipment.ts');
  const view = buildPublicEquipmentView(
    {
      id: 'SZ-PROD-004', name: '高速贴片机', brand: '雅马哈', model: 'YS12',
      vendor: '不公开供应商', purchaseTime: '内部采购时间', ownership: '内部资产信息', batch: '内部批次',
      quantity: 2, note: '', sopId: 'H-SOP-03', zoneId: 'Z3-PLACE', level: 'A', category: 'production',
      position: [0, 0, 0], sizeM: [1.254, 1.445, 1.44], rotationY: 0,
      location: '工厂生产车间', description: '包含内部采购内容',
    },
    { id: 'Z3-PLACE', name: '贴片区' },
    { id: 'H-SOP-03', name: '贴片机操作', station: '贴片机', note: '贴装工艺节点' },
    [{ name: 'YS12 中文操作手册.pdf', path: '/Users/internal/manual.pdf' }],
  );

  assert.deepEqual(view, {
    id: 'SZ-PROD-004', name: '高速贴片机', brand: '雅马哈', model: 'YS12',
    zoneName: '贴片区', sopId: 'H-SOP-03', sopName: '贴片机操作', station: '贴片机',
    role: '承担贴片机操作环节，位于贴片机工位。',
    dimensions: '1.254m × 1.44m × 1.445m',
    manualNames: ['YS12 中文操作手册.pdf'],
  });
  assert.equal(JSON.stringify(view).includes('/Users/'), false);
  assert.equal(JSON.stringify(view).includes('不公开供应商'), false);
  assert.equal(JSON.stringify(view).includes('贴装工艺节点'), false);
});

test('deployable public JSON contains no internal commercial or document index', async () => {
  const { readFile } = await import('node:fs/promises');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const manuals = JSON.parse(await readFile(new URL('../public/manuals-index.json', import.meta.url), 'utf8'));

  for (const item of equipment) {
    assert.equal(item.vendor, '');
    assert.equal(item.purchaseTime, '');
    assert.equal(item.ownership, '');
    assert.equal(item.batch, '');
    assert.equal(item.note, '');
    assert.doesNotMatch(item.description, /合同|采购|购买|供应商|发票/);
  }
  assert.equal(manuals.calibration_certs.length, 0);
  assert.equal(manuals.contracts.length, 0);
  assert.equal(manuals.incoming_inspection.length, 0);
  for (const item of [...manuals.production_manuals, ...manuals.inspection_manuals]) {
    assert.equal(item.path, '');
    assert.equal(item.size, 0);
  }
});
