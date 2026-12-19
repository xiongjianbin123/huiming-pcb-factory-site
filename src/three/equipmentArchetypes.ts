import { instrumentDisplayMaterial, type DisplayKind } from './instrumentDisplay.ts';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Equipment } from '@/data/types';

export type EquipmentArchetype =
  | 'hero'
  | 'pick-place'
  | 'board-handler'
  | 'transfer-conveyor'
  | 'inline-inspection'
  | 'process-cabinet'
  | 'packing-machine'
  | 'feeder-cart'
  | 'esd-station'
  | 'functional-test-station'
  | 'bench-instrument'
  | 'emc-rack'
  | 'environment-chamber'
  | 'microscope'
  | 'gauge-tool';

const ARCHETYPE_BY_ID: Record<string, EquipmentArchetype> = {};

register('hero', [
  'SZ-PROD-002', 'SZ-PROD-004', 'SZ-PROD-007', 'SZ-PROD-009', 'SZ-PROD-012',
  'SZ-PROD-019', 'SZ-PROD-023', 'SZ-PROD-031', 'SZ-INSP-061', 'SZ-INSP-066',
]);
register('pick-place', ['SZ-PROD-005']);
register('board-handler', ['SZ-PROD-001', 'SZ-PROD-020', 'SZ-PROD-021']);
register('transfer-conveyor', [
  'SZ-PROD-003', 'SZ-PROD-006', 'SZ-PROD-008', 'SZ-PROD-010', 'SZ-PROD-011',
  'SZ-PROD-013', 'SZ-PROD-014', 'SZ-PROD-015', 'SZ-PROD-016', 'SZ-PROD-017',
  'SZ-PROD-018', 'SZ-PROD-038', 'SZ-PROD-039', 'SZ-PROD-040',
]);
register('inline-inspection', ['SZ-PROD-022']);
register('process-cabinet', [
  'SZ-PROD-024', 'SZ-PROD-025', 'SZ-PROD-026', 'SZ-PROD-028', 'SZ-PROD-029',
  'SZ-PROD-030', 'SZ-PROD-032', 'SZ-PROD-033', 'SZ-PROD-041',
]);
register('packing-machine', ['SZ-PROD-042']);
register('feeder-cart', ['SZ-PROD-034']);
register('esd-station', ['SZ-PROD-035']);
register('functional-test-station', ['SZ-PROD-036', 'SZ-PROD-037']);
register('bench-instrument', [
  'SZ-PROD-027', 'SZ-INSP-043', 'SZ-INSP-044', 'SZ-INSP-045', 'SZ-INSP-046',
  'SZ-INSP-047', 'SZ-INSP-049', 'SZ-INSP-052', 'SZ-INSP-053', 'SZ-INSP-054',
  'SZ-INSP-058', 'SZ-INSP-059', 'SZ-INSP-060', 'SZ-INSP-062', 'SZ-INSP-064',
  'SZ-INSP-068', 'SZ-INSP-069', 'SZ-INSP-070', 'SZ-INSP-072',
]);
register('emc-rack', [
  'SZ-INSP-048', 'SZ-INSP-050', 'SZ-INSP-055', 'SZ-INSP-056',
  'SZ-INSP-057', 'SZ-INSP-063', 'SZ-INSP-065', 'SZ-INSP-067',
]);
register('environment-chamber', ['SZ-INSP-051', 'SZ-INSP-076']);
register('microscope', ['SZ-INSP-071']);
register('gauge-tool', ['SZ-INSP-073', 'SZ-INSP-074', 'SZ-INSP-075']);

function register(archetype: EquipmentArchetype, ids: string[]) {
  for (const id of ids) ARCHETYPE_BY_ID[id] = archetype;
}

export function getEquipmentArchetype(equipment: Pick<Equipment, 'id' | 'visualModelId'>): EquipmentArchetype {
  const archetype = ARCHETYPE_BY_ID[equipment.visualModelId ?? equipment.id];
  if (!archetype) throw new Error(`No visual archetype registered for ${equipment.id}`);
  return archetype;
}

const OPEN_FRAME_ARCHETYPES = new Set<EquipmentArchetype>([
  'transfer-conveyor', 'feeder-cart', 'esd-station',
  'functional-test-station', 'packing-machine', 'microscope', 'gauge-tool',
]);

const TABLETOP_MOUNT_HEIGHT = 0.78;

export function equipmentArchetypeMountHeight(archetype: EquipmentArchetype): number {
  return archetype === 'bench-instrument' || archetype === 'microscope' || archetype === 'gauge-tool'
    ? TABLETOP_MOUNT_HEIGHT
    : 0;
}

export function equipmentArchetypeUsesCabinetBody(archetype: EquipmentArchetype): boolean {
  return !OPEN_FRAME_ARCHETYPES.has(archetype);
}

export function buildEquipmentArchetypeUpgrade(
  equipment: Pick<Equipment, 'id' | 'name'>,
  width: number,
  height: number,
  depth: number,
): THREE.Group {
  const group = new THREE.Group();
  const archetype = getEquipmentArchetype(equipment);
  group.name = `archetype:${archetype}:${equipment.id}`;
  group.userData.archetype = archetype;

  switch (archetype) {
    case 'board-handler': addBoardHandler(group, width, height, depth); break;
    case 'transfer-conveyor': addTransferConveyor(group, equipment.name, width, height, depth); break;
    case 'inline-inspection': addInlineInspection(group, width, height, depth); break;
    case 'process-cabinet': addProcessCabinet(group, equipment, width, height, depth); break;
    case 'packing-machine': addPackingMachine(group, width, height, depth); break;
    case 'feeder-cart': addFeederCart(group, width, height, depth); break;
    case 'esd-station': addEsdStation(group, width, height, depth); break;
    case 'functional-test-station': addFunctionalTestStation(group, width, height, depth); break;
    case 'bench-instrument': {
      const device = addLabBench(group, width, depth);
      addBenchInstrument(device, equipment, width, height, depth);
      break;
    }
    case 'emc-rack': addEmcRack(group, width, height, depth); break;
    case 'environment-chamber': addEnvironmentChamber(group, equipment.id, width, height, depth); break;
    case 'microscope': {
      const device = addLabBench(group, width, depth);
      addMicroscope(device, width, height, depth);
      break;
    }
    case 'gauge-tool': {
      const device = addLabBench(group, width, depth);
      addGaugeTool(device, equipment.id, width, height, depth);
      break;
    }
  }
  return group;
}

export function addLabBench(group: THREE.Group, equipmentWidth: number, equipmentDepth: number): THREE.Group {
  const benchWidth = Math.max(0.78, equipmentWidth * 1.35);
  const benchDepth = Math.max(0.58, equipmentDepth * 1.15);
  const frame = standard('#8e999b', 0.64, 0.28);
  const top = bodyMaterial();

  addRoundedBox(group, [benchWidth, 0.055, benchDepth], [0, 0.73, 0], top, 'lab-bench-top', 0.012);
  addRoundedBox(
    group,
    [benchWidth * 0.82, 0.018, benchDepth * 0.76],
    [0, 0.768, 0],
    standard('#446c69', 0.18, 0.62),
    'lab-bench-esd-mat',
    0.005,
  );
  for (const x of [-benchWidth * 0.4, benchWidth * 0.4]) {
    for (const z of [-benchDepth * 0.37, benchDepth * 0.37]) {
      addRoundedBox(group, [0.045, 0.7, 0.045], [x, 0.36, z], frame, 'lab-bench-leg', 0.007);
      addCylinder(group, 0.03, 0.018, [x, 0.01, z], standard('#232b2e', 0.28, 0.68), 'lab-bench-foot', 'y');
    }
  }
  addRoundedBox(group, [benchWidth * 0.74, 0.035, 0.035], [0, 0.25, benchDepth * 0.37], frame, 'lab-bench-brace', 0.006);

  const device = new THREE.Group();
  device.name = 'lab-bench-mounted-device';
  device.position.y = TABLETOP_MOUNT_HEIGHT;
  group.add(device);
  return device;
}

function addBoardHandler(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const dark = standard('#26363a', 0.22, 0.42);
  addRoundedBox(group, [w * 0.56, h * 0.52, 0.035], [-w * 0.08, h * 0.61, frontZ - 0.045], dark, 'handler-magazine-bay', 0.012);
  const rail = standard('#aebabc', 0.66, 0.25);
  for (let index = 0; index < 6; index++) {
    addBox(group, [w * 0.45, 0.012, 0.018], [-w * 0.08, h * (0.43 + index * 0.07), frontZ - 0.07], rail, 'handler-magazine-bay');
  }
  for (const y of [h * 0.31, h * 0.37]) {
    addCylinder(group, 0.009, w * 0.72, [0, y, frontZ - 0.085], rail, 'handler-transfer-rail', 'x');
  }
  addRoundedBox(group, [w * 0.18, h * 0.22, 0.04], [w * 0.34, h * 0.68, frontZ - 0.055], standard('#172a31', 0.18, 0.28), 'handler-control-panel', 0.01);
  addBox(group, [w * 0.11, h * 0.04, 0.012], [w * 0.34, h * 0.72, frontZ - 0.08], emissive('#71bfd0'), 'handler-control-panel');
  addCylinder(group, 0.018, 0.012, [w * 0.34, h * 0.62, frontZ - 0.083], standard('#3bb076', 0.1, 0.32), 'handler-control-panel', 'z');
  addRoundedBox(group, [w * 0.74, h * 0.2, 0.025], [0, h * 0.14, frontZ - 0.04], bodyMaterial(), 'handler-service-door', 0.012);
}

function addTransferConveyor(group: THREE.Group, name: string, w: number, h: number, d: number) {
  const steel = standard('#9ea9aa', 0.58, 0.3);
  const beltMat = standard('#253238', 0.24, 0.58);
  addRoundedBox(group, [w * 0.92, 0.07, d * 0.42], [0, h * 0.58, 0], beltMat, 'conveyor-belt', 0.018);
  for (const z of [-d * 0.24, d * 0.24]) {
    addCylinder(group, 0.014, w * 0.94, [0, h * 0.64, z], steel, 'conveyor-side-rail', 'x');
  }
  for (const x of [-w * 0.4, w * 0.4]) {
    for (const z of [-d * 0.28, d * 0.28]) {
      addRoundedBox(group, [0.045, h * 0.55, 0.045], [x, h * 0.29, z], steel, 'conveyor-leg', 0.008);
      addCylinder(group, 0.035, 0.02, [x, 0.018, z], standard('#242b2e', 0.24, 0.7), 'conveyor-foot', 'y');
    }
  }
  if (/装配|插件|烧录|包装/.test(name)) {
    addRoundedBox(group, [w * 0.82, 0.035, d * 0.28], [0, h * 0.82, d * 0.34], bodyMaterial(), 'workstation-shelf', 0.012);
    for (const x of [-w * 0.42, w * 0.42]) {
      addRoundedBox(group, [0.035, h * 0.34, 0.035], [x, h * 0.72, d * 0.34], steel, 'workstation-upright', 0.008);
    }
  }
}

function addInlineInspection(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  addRoundedBox(group, [w * 0.68, h * 0.36, 0.035], [0, h * 0.68, frontZ - 0.05], standard('#172a30', 0.2, 0.26), 'inspection-window-back', 0.012);
  addRoundedBox(group, [w * 0.42, 0.025, 0.035], [0, h * 0.79, frontZ - 0.09], standard('#aab6b8', 0.66, 0.25), 'inspection-camera-head', 0.006);
  for (const x of [-w * 0.08, 0, w * 0.08]) {
    addCylinder(group, w * 0.025, 0.04, [x, h * 0.69, frontZ - 0.11], standard('#182125', 0.3, 0.18), 'inspection-camera-head', 'z');
  }
  addRoundedBox(group, [w * 0.38, h * 0.04, 0.03], [0, h * 0.53, frontZ - 0.092], standard('#3d845f', 0.12, 0.4), 'inspection-board-bed', 0.006);
  const glass = addBox(group, [w * 0.66, h * 0.34, 0.012], [0, h * 0.68, frontZ - 0.15], glassMaterial(), 'inspection-window-glass');
  glass.renderOrder = 4;
  addRoundedBox(group, [w * 0.18, h * 0.22, 0.04], [w * 0.36, h * 0.67, frontZ - 0.06], standard('#182b31', 0.18, 0.28), 'inspection-control-panel', 0.01);
}

function addProcessCabinet(group: THREE.Group, equipment: Pick<Equipment, 'id' | 'name'>, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  if (equipment.id === 'SZ-PROD-041') {
    const steel = standard('#bcc4c2', .7, .3);
    addRoundedBox(group,[w*.94,.035,d*.94],[0,h+.018,0],steel,'process-access-door',.01);
    for(const x of [-w*.23,w*.23]) addBox(group,[.025,.035,.035],[x,h+.048,0],steel,'process-service-hardware');
    addBox(group,[w*.49,.018,.025],[0,h+.074,0],standard('#2e3435',.15,.5),'process-service-hardware');
    addRoundedBox(group,[w*.5,h*.16,.022],[0,h*.77,frontZ-.025],standard('#243b44',.1,.4),'process-control-panel',.01);
    for(let i=0;i<4;i++) addCylinder(group,.012,.014,[-w*.15+i*w*.1,h*.7,frontZ-.045],standard('#babfba',.2,.45),'process-control-panel','z');
    addCylinder(group,.022,.04,[w*.3,h*.15,frontZ-.03],steel,'cleaner-drain-valve','z');
    return;
  }
  const panelMat = bodyMaterial();
  for (const x of [-w * 0.22, w * 0.22]) {
    addRoundedBox(group, [w * 0.4, h * 0.5, 0.028], [x, h * 0.46, frontZ - 0.045], panelMat, 'process-access-door', 0.014);
  }
  addRoundedBox(group, [w * 0.24, h * 0.2, 0.04], [w * 0.31, h * 0.78, frontZ - 0.06], standard('#182b31', 0.18, 0.28), 'process-control-panel', 0.01);
  addBox(group, [w * 0.16, h * 0.045, 0.012], [w * 0.31, h * 0.81, frontZ - 0.085], emissive('#74c2d1'), 'process-control-panel');
  for (const x of [-w * 0.2, w * 0.2]) {
    addRoundedBox(group, [0.025, h * 0.16, 0.025], [x, h * 0.45, frontZ - 0.07], standard('#38464a', 0.5, 0.32), 'process-service-hardware', 0.007);
  }
  for (let index = 0; index < 6; index++) {
    addRoundedBox(group, [w * 0.35, 0.012, 0.014], [0, h * (0.12 + index * 0.025), frontZ - 0.06], standard('#303b3f', 0.34, 0.62), 'process-service-hardware', 0.003);
  }

  if (/清洗|清洁|干燥柜/.test(equipment.name)) {
    addRoundedBox(group, [w * 0.42, h * 0.28, 0.03], [-w * 0.12, h * 0.63, frontZ - 0.08], standard('#18333a', 0.16, 0.22), 'process-window', 0.01);
    const glass = addBox(group, [w * 0.4, h * 0.26, 0.012], [-w * 0.12, h * 0.63, frontZ - 0.13], glassMaterial(), 'process-window-glass');
    glass.renderOrder = 4;
  }
  if (/搅拌|回温/.test(equipment.name)) {
    addCylinder(group, Math.min(w, h) * 0.18, 0.04, [-w * 0.12, h * 0.55, frontZ - 0.09], standard('#28363a', 0.42, 0.34), 'process-rotary-drum', 'z', 28);
  }
  if (/分板/.test(equipment.name)) {
    addRoundedBox(group, [w * 0.64, h * 0.36, 0.035], [-w * 0.08, h * 0.66, frontZ - 0.085], standard('#172b31', 0.18, 0.24), 'process-router-window-back', 0.012);
    addRoundedBox(group, [w * 0.48, 0.025, 0.035], [-w * 0.08, h * 0.74, frontZ - 0.11], standard('#aebabc', 0.66, 0.24), 'process-router-gantry', 0.006);
    addCylinder(group, 0.018, h * 0.18, [-w * 0.08, h * 0.64, frontZ - 0.12], standard('#314247', 0.58, 0.26), 'process-router-spindle', 'y');
    addRoundedBox(group, [w * 0.38, h * 0.035, 0.025], [-w * 0.08, h * 0.51, frontZ - 0.11], standard('#3e855f', 0.12, 0.4), 'process-router-board-bed', 0.006);
    const glass = addBox(group, [w * 0.62, h * 0.34, 0.012], [-w * 0.08, h * 0.66, frontZ - 0.16], glassMaterial(), 'process-router-window-glass');
    glass.renderOrder = 4;
  }
  if (/净化器|除湿机/.test(equipment.name)) {
    for (let index = 0; index < 8; index++) {
      addRoundedBox(group, [w * 0.56, 0.012, 0.016], [0, h * (0.34 + index * 0.035), frontZ - 0.07], standard('#263236', 0.28, 0.7), 'process-air-grille', 0.003);
    }
  }
}

function addPackingMachine(group: THREE.Group, w: number, h: number, d: number) {
  const frame = standard('#9ca7a9', 0.62, 0.28);
  const dark = standard('#263338', 0.32, 0.48);
  const frontZ = -d * 0.38;

  addRoundedBox(group, [w * 0.82, h * 0.25, d * 0.72], [0, h * 0.14, 0], bodyMaterial(), 'packing-lower-cabinet', 0.018);
  addRoundedBox(group, [w * 0.92, 0.055, d * 0.78], [0, h * 0.31, 0], frame, 'packing-roller-bed', 0.012);
  for (let index = 0; index < 7; index++) {
    addCylinder(
      group,
      0.022,
      w * 0.78,
      [0, h * 0.35, -d * 0.29 + index * d * 0.095],
      standard('#c2c9c9', 0.7, 0.2),
      'packing-roller-bed',
      'x',
      18,
    );
  }
  for (const x of [-w * 0.36, w * 0.36]) {
    addRoundedBox(group, [0.065, h * 0.58, 0.065], [x, h * 0.62, 0], frame, 'packing-arch', 0.012);
  }
  addRoundedBox(group, [w * 0.78, 0.065, 0.065], [0, h * 0.91, 0], frame, 'packing-arch', 0.012);
  addRoundedBox(group, [w * 0.68, 0.022, 0.022], [0, h * 0.86, frontZ], standard('#d6a23a', 0.22, 0.42), 'packing-strap-guide', 0.005);

  addRoundedBox(group, [w * 0.2, h * 0.2, 0.05], [w * 0.38, h * 0.62, frontZ], dark, 'packing-control-panel', 0.01);
  addBox(group, [w * 0.13, h * 0.055, 0.012], [w * 0.38, h * 0.66, frontZ - 0.033], emissive('#72c0d1'), 'packing-control-panel');
  addCylinder(group, 0.018, 0.014, [w * 0.34, h * 0.56, frontZ - 0.035], standard('#4aad75', 0.12, 0.34), 'packing-control-panel', 'z');
  addCylinder(group, 0.022, 0.016, [w * 0.42, h * 0.56, frontZ - 0.035], standard('#d2a735', 0.12, 0.34), 'packing-control-panel', 'z');

  for (const x of [-w * 0.33, w * 0.33]) {
    for (const z of [-d * 0.25, d * 0.25]) {
      addCylinder(group, 0.035, 0.035, [x, 0.018, z], standard('#222a2d', 0.3, 0.68), 'packing-foot', 'y');
    }
  }
}

function addFeederCart(group: THREE.Group, w: number, h: number, d: number) {
  const steel = standard('#7e898b', 0.65, 0.3);
  for (const x of [-w * 0.42, w * 0.42]) {
    for (const z of [-d * 0.34, d * 0.34]) {
      addRoundedBox(group, [0.035, h * 0.86, 0.035], [x, h * 0.48, z], steel, 'feeder-cart-upright', 0.007);
      addCylinder(group, 0.045, 0.026, [x, 0.035, z], standard('#22292c', 0.34, 0.68), 'feeder-cart-caster', 'x');
    }
  }
  for (let index = 0; index < 6; index++) {
    addRoundedBox(group, [w * 0.85, 0.035, d * 0.7], [0, h * (0.16 + index * 0.13), 0], standard('#aab3b4', 0.56, 0.34), 'feeder-cart-shelf', 0.008);
  }
}

function addEsdStation(group: THREE.Group, w: number, h: number, d: number) {
  addCylinder(group, Math.min(w, d) * 0.42, 0.08, [0, 0.04, 0], standard('#293337', 0.42, 0.5), 'esd-base', 'y', 28);
  addCylinder(group, Math.min(w, d) * 0.11, h * 0.72, [0, h * 0.42, 0], standard('#aeb9ba', 0.68, 0.24), 'esd-column', 'y', 20);
  addSphere(group, Math.min(w, d) * 0.32, [0, h * 0.82, 0], standard('#4e9ca5', 0.18, 0.28), 'esd-touch-head');
  addCylinder(group, Math.min(w, d) * 0.18, h * 0.08, [0, h * 0.68, 0], standard('#314045', 0.44, 0.34), 'esd-status-ring', 'y', 20);
  addCylinder(group, Math.min(w, d) * 0.07, d * 0.26, [w * 0.18, h * 0.16, 0], standard('#d0aa5e', 0.72, 0.24), 'esd-ground-terminal', 'z', 16);
}

function addFunctionalTestStation(group: THREE.Group, w: number, h: number, d: number) {
  const steel = standard('#899597', 0.58, 0.31);
  addRoundedBox(group, [w * 0.88, h * 0.08, d * 0.72], [0, h * 0.48, 0], bodyMaterial(), 'test-bench', 0.018);
  for (const x of [-w * 0.38, w * 0.38]) {
    for (const z of [-d * 0.28, d * 0.28]) addRoundedBox(group, [0.055, h * 0.46, 0.055], [x, h * 0.24, z], steel, 'test-bench', 0.008);
  }
  addRoundedBox(group, [w * 0.38, h * 0.16, d * 0.34], [-w * 0.18, h * 0.61, -d * 0.04], standard('#29383c', 0.32, 0.38), 'test-fixture', 0.014);
  for (let index = 0; index < 12; index++) {
    addCylinder(group, 0.008, 0.035, [-w * 0.31 + (index % 6) * w * 0.052, h * (0.65 + Math.floor(index / 6) * 0.04), -d * 0.23], standard('#d7af64', 0.72, 0.23), 'test-fixture', 'z');
  }
  addRoundedBox(group, [w * 0.34, h * 0.46, d * 0.22], [w * 0.3, h * 0.72, d * 0.18], standard('#354044', 0.42, 0.38), 'test-instrument-rack', 0.014);
  for (let index = 0; index < 3; index++) {
    addBox(group, [w * 0.26, h * 0.09, 0.025], [w * 0.3, h * (0.6 + index * 0.13), d * 0.055], emissive(index === 1 ? '#67b8ca' : '#3f6870'), 'test-instrument-rack');
  }
}

function addBenchInstrument(group: THREE.Group, equipment: Pick<Equipment, 'id' | 'name'>, w: number, h: number, d: number) {
  if (equipment.id === 'SZ-INSP-070') {
    addRoundedBox(group,[w,h,d],[0,h/2,0],standard('#cf8f29',.05,.72),'instrument-front-panel',.012);
    addRoundedBox(group,[w*.88,.008,d*.83],[0,h+.002,0],standard('#303839',.05,.6),'instrument-front-panel',.009);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w*.3,d*.58),instrumentDisplayMaterial('numeric'));
    screen.rotation.x=-Math.PI/2;screen.position.set(-w*.24,h+.008,0);screen.userData.visualRole='instrument-display';group.add(screen);
    addCylinder(group,d*.24,.016,[w*.13,h+.016,0],standard('#1c2426',.1,.5),'instrument-control','y',24);
    addBox(group,[w*.035,.003,d*.3],[w*.13,h+.025,0],standard('#b8bbb4',.1,.5),'meter-selector-pointer');
    for(const z of [-d*.28,0,d*.28]) addCylinder(group,.007,.006,[w*.37,h+.009,z],standard(z===0?'#1b2425':'#c64736',.1,.5),'meter-probe-socket','y',16);
    return;
  }

  const frontZ = -d / 2;
  addRoundedBox(group, [w * 0.9, h * 0.74, 0.035], [0, h * 0.53, frontZ - 0.035], standard('#d4d9d6', 0.16, 0.44), 'instrument-front-panel', 0.012);
  const displayW = /示波器|频谱|流量|记录/.test(equipment.name) ? w * 0.52 : w * 0.38;
  addRoundedBox(group, [displayW, h * 0.36, 0.026], [w * 0.12, h * 0.6, frontZ - 0.065], standard('#10272e', 0.16, 0.22), 'instrument-display', 0.008);
  const kind: DisplayKind = /频谱/.test(equipment.name) ? 'spectrum' : /示波器/.test(equipment.name) ? 'scope' : /波形/.test(equipment.name) ? 'generator' : 'numeric';
  const display = new THREE.Mesh(new THREE.PlaneGeometry(displayW * .94, h * .32), instrumentDisplayMaterial(kind));
  display.rotation.y = Math.PI; display.position.set(w * .12, h * .6, frontZ - .083);
  display.userData.visualRole = 'instrument-display'; group.add(display);
  const keyMat = standard('#c2cac8', .08, .56);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    addRoundedBox(group, [w * .044, h * .052, .008], [-w * (.18 + col * .073), h * (.28 + row * .11), frontZ - .075], keyMat, 'instrument-function-key', .002);
  }
  const ports = kind === 'scope' ? 4 : kind === 'spectrum' || kind === 'generator' ? 2 : 0;
  for (let i = 0; i < ports; i++) {
    const x = ports === 4 ? -w * .3 + i * w * .16 : -w * (.16 + i * .22);
    addCylinder(group, Math.min(w,h) * .045, .022, [x,h*.15,frontZ-.08], standard('#b6bdba',.72,.25), 'instrument-bnc-shell','z');
    addCylinder(group, Math.min(w,h) * .022, .024, [x,h*.15,frontZ-.084], standard('#252d2e',.1,.6), 'instrument-bnc-core','z');
  }
  const controlX = -w * 0.4;
  for (let index = 0; index < 2; index++) {
    addCylinder(group, Math.min(w, h) * 0.045, 0.014, [controlX, h * (0.68 + index * 0.15), frontZ - 0.075], standard(index === 3 ? '#4aa976' : '#9aa5a7', 0.45, 0.34), 'instrument-control', 'z');
  }
  for (const x of [-w * 0.32, w * 0.32]) addRoundedBox(group, [w * 0.12, h * 0.09, d * 0.12], [x, h * 0.04, frontZ + d * 0.07], standard('#22292c', 0.28, 0.68), 'instrument-foot', 0.008);
  if (/电源|发生器|衰减器|功率/.test(equipment.name)) {
    for (const x of [-w * 0.18, 0, w * 0.18]) addCylinder(group, Math.min(w, h) * 0.055, 0.018, [x, h * 0.24, frontZ - 0.075], standard('#d3aa66', 0.7, 0.24), 'instrument-port', 'z');
  }
  // Bench instruments have shallow bezel/connector relief, unlike full-size machine HMIs.
  const relief = Math.min(1, h / .5);
  const face = new THREE.Group();
  face.position.z = frontZ * (1 - relief); face.scale.z = relief;
  for (const child of [...group.children]) face.add(child);
  group.add(face);

}

function addEmcRack(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  addRoundedBox(group, [w * 0.84, h * 0.78, 0.035], [0, h * 0.53, frontZ - 0.045], standard('#30393c', 0.34, 0.42), 'emc-rack-bay', 0.014);
  for (let index = 0; index < 4; index++) {
    addRoundedBox(group, [w * 0.72, h * 0.14, 0.025], [0, h * (0.27 + index * 0.18), frontZ - 0.07], standard(index === 3 ? '#1a2d33' : '#657174', 0.4, 0.36), 'emc-rack-bay', 0.008);
  }
  for (let index = 0; index < 5; index++) {
    addBox(group, [w * (index === 0 ? 0.38 : 0.08), h * 0.018, 0.008], [-w * 0.12 + (index ? w * 0.28 : 0), h * (0.81 - index * 0.025), frontZ - 0.088], emissive('#6cbccd'), 'emc-controller-ui');
  }
  for (const x of [-w * 0.22, 0, w * 0.22]) {
    addCylinder(group, Math.min(w, h) * 0.035, 0.018, [x, h * 0.38, frontZ - 0.09], standard('#d4aa65', 0.72, 0.23), 'emc-connector', 'z');
  }
  for (let index = 0; index < 8; index++) addRoundedBox(group, [w * 0.42, 0.012, 0.014], [0, h * (0.1 + index * 0.02), frontZ - 0.065], standard('#20292c', 0.3, 0.7), 'emc-vent', 0.003);
}

function addEnvironmentChamber(group: THREE.Group, id: string, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  addRoundedBox(group, [w * 0.7, h * 0.65, 0.035], [-w * 0.06, h * 0.59, frontZ - 0.045], bodyMaterial(), 'environment-door', 0.018);
  addRoundedBox(group, [w * 0.38, h * 0.34, 0.025], [-w * 0.08, h * 0.64, frontZ - 0.08], standard('#173038', 0.16, 0.22), 'environment-window-back', 0.012);
  const glass = addBox(group, [w * 0.36, h * 0.32, 0.012], [-w * 0.08, h * 0.64, frontZ - 0.13], glassMaterial(), 'environment-window-glass');
  glass.renderOrder = 4;
  if (id === 'SZ-INSP-076') {
    for (const x of [-w * 0.16, 0, w * 0.16]) addCylinder(group, 0.012, h * 0.23, [x, h * 0.64, frontZ - 0.105], standard('#9fb0b2', 0.6, 0.26), 'environment-spray-rail', 'y');
  } else {
    for (const y of [h * 0.54, h * 0.64, h * 0.74]) addRoundedBox(group, [w * 0.3, 0.012, 0.02], [-w * 0.08, y, frontZ - 0.105], standard('#aab6b8', 0.62, 0.28), 'environment-rack-shelf', 0.003);
  }
  addRoundedBox(group, [w * 0.2, h * 0.2, 0.035], [w * 0.34, h * 0.78, frontZ - 0.06], standard('#182b31', 0.18, 0.26), 'environment-controller-ui', 0.009);
  for (let index = 0; index < 4; index++) addBox(group, [w * 0.12, h * 0.014, 0.008], [w * 0.34, h * (0.82 - index * 0.03), frontZ - 0.083], emissive('#72c0d1'), 'environment-controller-ui');
  addRoundedBox(group, [0.035, h * 0.26, 0.035], [w * 0.32, h * 0.58, frontZ - 0.075], standard('#354246', 0.52, 0.32), 'environment-door-handle', 0.008);
}

function addMicroscope(group: THREE.Group, w: number, h: number, d: number) {
  const dark = standard('#303b3f', 0.42, 0.36);
  addRoundedBox(group, [w * 0.9, h * 0.08, d * 0.78], [0, h * 0.04, 0], dark, 'microscope-base', 0.018);
  addCylinder(group, w * 0.07, h * 0.64, [w * 0.22, h * 0.38, d * 0.12], standard('#aeb8ba', 0.62, 0.28), 'microscope-column', 'y', 20);
  addRoundedBox(group, [w * 0.44, h * 0.07, d * 0.1], [0, h * 0.68, d * 0.1], standard('#909b9d', 0.54, 0.3), 'microscope-boom', 0.01);
  addCylinder(group, w * 0.13, h * 0.22, [-w * 0.16, h * 0.58, 0], dark, 'microscope-optics', 'y', 24);
  for (const x of [-w * 0.2, -w * 0.1]) addCylinder(group, w * 0.045, h * 0.18, [x, h * 0.76, 0], dark, 'microscope-optics', 'y', 18);
  addRoundedBox(group, [w * 0.48, h * 0.035, d * 0.42], [-w * 0.12, h * 0.32, 0], standard('#435156', 0.5, 0.34), 'microscope-stage', 0.008);
}

function addGaugeTool(group: THREE.Group, id: string, w: number, h: number, d: number) {
  const steel = standard('#b8c1c2', 0.76, 0.2);
  if (id === 'SZ-INSP-075') {
    addRoundedBox(group, [w * 0.92, h * 0.16, d * 0.34], [0, h * 0.5, 0], steel, 'gauge-body', 0.004);
    for (const x of [-w * 0.36, w * 0.08]) addRoundedBox(group, [w * 0.04, h * 0.72, d * 0.22], [x, h * 0.58, 0], steel, 'gauge-contact', 0.004);
    addRoundedBox(group, [w * 0.22, h * 0.42, d * 0.5], [w * 0.08, h * 0.5, 0], standard('#344146', 0.44, 0.34), 'gauge-slider', 0.006);
    for (let index = 0; index < 12; index++) addBox(group, [0.004, h * (index % 2 ? 0.12 : 0.2), d * 0.08], [-w * 0.38 + index * w * 0.055, h * 0.66, -d * 0.2], standard('#2d383c', 0.5, 0.3), 'gauge-scale');
    return;
  }
  if (id === 'SZ-INSP-074') {
    addCylinder(group, Math.min(w, d) * 0.22, h * 0.45, [-w * 0.38, h * 0.5, 0], standard('#354145', 0.52, 0.32), 'gauge-body', 'y', 20);
    for (let index = 0; index < 10; index++) {
      const blade = addRoundedBox(group, [w * 0.76, h * 0.12, d * 0.18], [w * 0.04, h * 0.5, 0], steel, 'gauge-contact', 0.004);
      blade.rotation.y = (index - 4.5) * 0.045;
    }
    addBox(group, [w * 0.44, h * 0.08, d * 0.2], [w * 0.12, h * 0.62, 0], standard('#2f3a3e', 0.45, 0.32), 'gauge-scale');
    return;
  }
  addRoundedBox(group, [w * 0.92, h * 0.28, d * 0.9], [0, h * 0.2, 0], standard('#39464a', 0.4, 0.42), 'gauge-body', 0.012);
  for (let index = 0; index < 12; index++) {
    addCylinder(group, d * 0.055, h * 0.6, [-w * 0.38 + index * w * 0.07, h * 0.62, 0], steel, 'gauge-contact', 'y', 16);
  }
  addBox(group, [w * 0.72, h * 0.08, d * 0.12], [0, h * 0.42, -d * 0.36], standard('#d7ddd9', 0.18, 0.4), 'gauge-scale');
}

function bodyMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#e2e3de', metalness: 0.18, roughness: 0.38,
    clearcoat: 0.28, clearcoatRoughness: 0.5,
  });
}

function standard(color: string, metalness: number, roughness: number) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function emissive(color: string) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28, roughness: 0.24 });
}

function glassMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#638c98', transparent: true, opacity: 0.29, roughness: 0.1,
    metalness: 0.02, clearcoat: 0.8, clearcoatRoughness: 0.14, depthWrite: false,
  });
}

function addBox(group: THREE.Group, size: [number, number, number], position: [number, number, number], material: THREE.Material, role: string) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  return addMesh(group, mesh, position, role);
}

function addRoundedBox(group: THREE.Group, size: [number, number, number], position: [number, number, number], material: THREE.Material, role: string, radius: number) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 2, radius), material);
  return addMesh(group, mesh, position, role);
}

function addCylinder(group: THREE.Group, radius: number, length: number, position: [number, number, number], material: THREE.Material, role: string, axis: 'x' | 'y' | 'z', segments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, segments), material);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  return addMesh(group, mesh, position, role);
}

function addSphere(group: THREE.Group, radius: number, position: [number, number, number], material: THREE.Material, role: string) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 16), material);
  return addMesh(group, mesh, position, role);
}

function addMesh<T extends THREE.Mesh>(group: THREE.Group, mesh: T, position: [number, number, number], role: string): T {
  mesh.position.set(...position);
  mesh.userData.visualRole = role;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
