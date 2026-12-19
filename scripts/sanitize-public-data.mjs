import { readFile, writeFile } from 'node:fs/promises';

const equipmentPath = new URL('../public/data/equipment.json', import.meta.url);
const manualsPath = new URL('../public/manuals-index.json', import.meta.url);
const sopsPath = new URL('../public/data/sops.json', import.meta.url);

const equipment = JSON.parse(await readFile(equipmentPath, 'utf8'));
const publicEquipment = equipment.map((item) => ({
  ...item,
  vendor: '',
  purchaseTime: '',
  location: '',
  ownership: '',
  quantity: 1,
  batch: '',
  note: '',
  description: [item.brand === '—' ? '' : item.brand, item.model === '—' ? '' : item.model, item.name]
    .filter(Boolean)
    .join(' · '),
}));

const manuals = JSON.parse(await readFile(manualsPath, 'utf8'));
const publicManual = (item) => ({ name: item.name, path: '', size: 0, category: 'public_manual' });
const publicManuals = {
  production_manuals: manuals.production_manuals.filter((item) => item.name !== '.DS_Store').map(publicManual),
  inspection_manuals: manuals.inspection_manuals.filter((item) => item.name !== '.DS_Store').map(publicManual),
  calibration_certs: [],
  contracts: [],
  incoming_inspection: [],
  sop_documents: [],
  other: [],
};

const sops = JSON.parse(await readFile(sopsPath, 'utf8'));
const publicSops = sops.map((sop) => ({
  ...sop,
  duration: 0,
  note: `${sop.station}对应的生产工艺节点。`,
}));

await Promise.all([
  writeFile(equipmentPath, `${JSON.stringify(publicEquipment, null, 2)}\n`),
  writeFile(manualsPath, `${JSON.stringify(publicManuals, null, 2)}\n`),
  writeFile(sopsPath, `${JSON.stringify(publicSops, null, 2)}\n`),
]);
