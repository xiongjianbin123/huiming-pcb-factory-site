import { instrumentDisplayMaterial, type DisplayKind } from './instrumentDisplay.ts';
import { createPcbMaterial } from './machineWorkpieces.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const HERO_IDS = new Set([
  'SZ-PROD-004', 'SZ-PROD-005', 'SZ-PROD-007', 'SZ-PROD-019', 'SZ-PROD-009', 'SZ-PROD-012',
  'SZ-PROD-023', 'SZ-PROD-031', 'SZ-INSP-061', 'SZ-INSP-066',
]);

export function createHeroEquipmentBodyGeometry(
  equipmentId: string,
  width: number,
  height: number,
  depth: number,
): THREE.BufferGeometry {
  if (equipmentId === 'SZ-PROD-004' || equipmentId === 'SZ-PROD-005') {
    // Actual front aperture: no solid cabinet face behind the transparent guard.
    // Coordinates are centred on the body; factoryMeshes mounts this at height / 2.
    const panels: THREE.BufferGeometry[] = [];
    const panel = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
      const geometry = new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(0.018, Math.min(sx, sy, sz) * 0.12));
      geometry.translate(x, y - height / 2, z);
      panels.push(geometry);
    };
    panel(width, height * 0.52, depth, 0, height * 0.26, 0);
    // YS12 photo/brochure: the front of the top cover slopes into the observation opening.
    const cover = new THREE.Shape();
    cover.moveTo(-depth / 2, height * 0.84);
    cover.lineTo(depth / 2, height * 0.84);
    cover.lineTo(depth * 0.22, height);
    cover.lineTo(-depth / 2, height);
    cover.closePath();
    const coverGeometry = new THREE.ExtrudeGeometry(cover, { depth: width, bevelEnabled: false });
    coverGeometry.rotateY(Math.PI / 2);
    coverGeometry.translate(-width / 2, -height / 2, 0);
    panels.push(coverGeometry.toNonIndexed());
    panel(width * 0.09, height * 0.32, depth, width * 0.455, height * 0.68, 0);
    panel(width * 0.19, height * 0.32, depth, -width * 0.405, height * 0.68, 0);
    panel(width * 0.72, height * 0.32, depth * 0.12, width * 0.05, height * 0.68, depth * 0.44);
    const geometry = mergeGeometries(panels.map(part => (part.index ? part.toNonIndexed() : part)))!;
    panels.forEach(part => part.dispose());
    return geometry;
  }
  return new RoundedBoxGeometry(width, height, depth, 3, Math.min(width, height, depth) * 0.025);
}

export function createHeroEquipmentBodyMaterial(equipmentId: string): THREE.MeshPhysicalMaterial {
  const darkInstrument = equipmentId === 'SZ-INSP-061';
  return new THREE.MeshPhysicalMaterial({
    color: darkInstrument ? '#c8cdcb' : '#efeee9',
    metalness: darkInstrument ? 0.28 : 0.16,
    roughness: darkInstrument ? 0.36 : 0.33,
    clearcoat: darkInstrument ? 0.26 : 0.38,
    clearcoatRoughness: 0.34,
    envMapIntensity: 1.22,
  });
}

export function buildHeroEquipmentPrecisionUpgrade(
  equipmentId: string,
  width: number,
  height: number,
  depth: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `precision:${equipmentId}`;
  if (!HERO_IDS.has(equipmentId)) return group;

  switch (equipmentId) {
    case 'SZ-PROD-004':
    case 'SZ-PROD-005': addYs12Precision(group, width, height, depth); break;
    case 'SZ-PROD-007': addHellerPrecision(group, width, height, depth); break;
    case 'SZ-PROD-019': addSpiPrecision(group, width, height, depth); break;
    case 'SZ-PROD-009': addAoiPrecision(group, width, height, depth); break;
    case 'SZ-PROD-012': addWavePrecision(group, width, height, depth); break;
    case 'SZ-PROD-023': addCoatingPrecision(group, width, height, depth); break;
    case 'SZ-PROD-031': addXrayPrecision(group, width, height, depth); break;
    case 'SZ-INSP-061': addCmwPrecision(group, width, height, depth); break;
    case 'SZ-INSP-066': addChamberPrecision(group, width, height, depth); break;
  }
  if (height >= 1.4 && width >= 1.1 && equipmentId !== 'SZ-INSP-061') {
    addSignalTowerOpticalTrim(group, width, height, depth);
  }
  return group;
}

function inferHeroDisplayKind(position: [number, number, number], size: [number, number]): DisplayKind {
  const [x] = position;
  const [monitorW, monitorH] = size;
  if (x < 0) return 'placement';
  if (Math.abs(monitorH - 0.345) < 0.015) {
    return monitorW >= 0.355 ? 'spi' : 'aoi';
  }
  return 'process';
}

export function buildHeroMonitorDisplay(
  position: [number, number, number],
  size: [number, number],
  displayKind?: DisplayKind,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'precision:hero-monitor';
  const [x, y, z] = position;
  const [monitorW, monitorH] = size;
  const resolvedKind = displayKind ?? inferHeroDisplayKind(position, size);

  addRoundedBox(group, [monitorW, monitorH, 0.07], [x, y, z], material('#1d2528', 0.66, 0.24), 'hero-monitor-housing', 0.018);
  // Machined metallic rear VESA mounting boss
  addRoundedBox(group, [monitorW * 0.36, monitorH * 0.36, 0.016], [x, y, z + 0.036], material('#3c474c', 0.68, 0.24), 'hero-monitor-vesa', 0.004);
  // Slim anodized titanium inner bezel frame + brushed stainless specular top lip
  addFrame(group, [x, y, z - 0.043], [monitorW * 0.9, monitorH * 0.81], 0.008, material('#161d20', 0.72, 0.22), 'hero-monitor-bezel');
  addBox(group, [monitorW * 0.88, 0.003, 0.01], [x, y + monitorH * 0.425, z - 0.043], material('#cbd4d6', 0.86, 0.18), 'hero-monitor-trim');

  const screen = addBox(
    group,
    [monitorW * 0.86, monitorH * 0.77, 0.012],
    [x, y, z - 0.042],
    new THREE.MeshStandardMaterial({ color: '#0d2229', emissive: '#143c45', emissiveIntensity: 0.18, roughness: 0.18 }),
    'hero-screen-surface',
  );
  screen.userData.isScreenDisplay = false;

  const uiZ = z - 0.051;
  const interfacePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(monitorW * 0.86, monitorH * 0.77),
    instrumentDisplayMaterial(resolvedKind),
  );
  interfacePlane.rotation.y = Math.PI;
  interfacePlane.position.set(x, y, z - 0.056);
  interfacePlane.userData.visualRole = 'hero-screen-textured-ui';
  group.add(interfacePlane);

  const indicator = addBox(
    group,
    [monitorW * 0.045, monitorH * 0.045, 0.008],
    [x + monitorW * 0.34, y + monitorH * 0.31, uiZ - 0.002],
    new THREE.MeshStandardMaterial({ color: '#35b67b', emissive: '#22a868', emissiveIntensity: 0.45, roughness: 0.22 }),
    'hero-screen-status-indicator',
  );
  indicator.userData.isScreenDisplay = true;
  group.userData.screenDisplay = indicator;
  return group;
}

function addSignalTowerOpticalTrim(group: THREE.Group, w: number, h: number, d: number) {
  const towerX = w / 2 - 0.12;
  const towerZ = d / 2 - 0.1;
  const titanium = material('#1d2528', 0.72, 0.24);
  const chrome = material('#cfd8da', 0.88, 0.16);
  const jewelTints = ['#c82828', '#d49b1a', '#18a865'];

  // Dark anodized titanium spacer rings & machined pole base collar
  for (let i = 0; i <= 3; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0368, 0.0368, 0.008, 28), titanium);
    ring.position.set(towerX, h + 0.274 + i * 0.058, towerZ);
    ring.userData.visualRole = 'signal-tower-spacer';
    group.add(ring);
  }
  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.018, 22), titanium);
  baseCollar.position.set(towerX, h + 0.024, towerZ);
  baseCollar.userData.visualRole = 'signal-tower-base';
  group.add(baseCollar);

  // Luxury translucent fluted optical polycarbonate domes
  for (let i = 0; i < 3; i++) {
    const y = h + 0.3 + (2 - i) * 0.058;
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0355, 0.0355, 0.049, 28, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: jewelTints[i],
        emissive: jewelTints[i],
        emissiveIntensity: i === 2 ? 0.26 : 0.06,
        transparent: true,
        opacity: 0.62,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        depthWrite: false,
      }),
    );
    sleeve.position.set(towerX, y, towerZ);
    sleeve.userData.visualRole = 'signal-tower-lens';
    group.add(sleeve);

    // Subtle vertical optical polycarbonate fluting ribs catching specular highlights
    const ribMat = new THREE.MeshPhysicalMaterial({
      color: jewelTints[i],
      emissive: jewelTints[i],
      emissiveIntensity: i === 2 ? 0.18 : 0.04,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      clearcoat: 1.0,
      depthWrite: false,
    });
    for (let f = 0; f < 10; f++) {
      const a = (f / 10) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.046, 6), ribMat);
      rib.position.set(towerX + Math.cos(a) * 0.0358, y, towerZ + Math.sin(a) * 0.0358);
      rib.userData.visualRole = 'signal-tower-flute';
      group.add(rib);
    }
  }
  // Brushed chrome crown dome cap
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.0365, 0.008, 28), chrome);
  crownBase.position.set(towerX, h + 0.453, towerZ);
  crownBase.userData.visualRole = 'signal-tower-cap';
  group.add(crownBase);
  const crownDome = new THREE.Mesh(new THREE.SphereGeometry(0.0335, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), chrome);
  crownDome.position.set(towerX, h + 0.454, towerZ);
  crownDome.scale.y = 0.55;
  crownDome.userData.visualRole = 'signal-tower-cap';
  group.add(crownDome);
}

function addTactileEStop(
  group: THREE.Group,
  position: [number, number, number],
  role: string,
  baseRadius = 0.033,
) {
  const [x, y, z] = position;
  const yellowMat = material('#e2b337', 0.14, 0.32);
  addCylinder(group, baseRadius, 0.016, [x, y, z], yellowMat, role, 'z', 22);
  // Protective open-top yellow shroud collar
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.96, baseRadius * 0.96, 0.02, 22, 1, true, Math.PI * 0.18, Math.PI * 1.64),
    yellowMat,
  );
  shroud.rotation.x = Math.PI / 2;
  shroud.position.set(x, y, z - 0.015);
  shroud.userData.visualRole = `${role}-shroud`;
  group.add(shroud);
  addCylinder(group, baseRadius * 0.7, 0.025, [x, y, z - 0.018], material('#c63f36', 0.14, 0.26), role, 'z', 22);
}

function addChamberBoardDetails(group: THREE.Group, cx: number, y: number, z: number, bw: number, bd: number, role: string) {
  const gold = material('#d7b25a', 0.82, 0.24);
  const ic = material('#1a2226', 0.22, 0.34);
  const shield = material('#c4ced1', 0.86, 0.2);
  addBox(group, [bw * 0.24, 0.009, bd * 0.38], [cx - bw * 0.18, y + 0.008, z], ic, role);
  addBox(group, [bw * 0.18, 0.008, bd * 0.32], [cx + bw * 0.16, y + 0.007, z], shield, role);
  for (const side of [-1, 1]) {
    addBox(group, [bw * 0.04, 0.003, bd * 0.72], [cx + side * bw * 0.42, y + 0.005, z], gold, role);
  }
}

function addYs12Precision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const titanium = material('#1d2528', 0.68, 0.26);
  const steel = material('#cbd4d6', 0.86, 0.18);
  addFrame(group, [w * 0.05, h * 0.68, frontZ - 0.012], [w * 0.72, h * 0.32], 0.013, titanium, 'ys12-window-gasket');
  // Hairline brushed stainless specular rim along top & bottom of YS12 dark titanium aperture
  for (const sign of [-1, 1]) {
    addBox(group, [w * 0.72, 0.004, 0.02], [w * 0.05, h * 0.68 + sign * (h * 0.16 + 0.007), frontZ - 0.012], steel, 'ys12-window-trim');
  }
  const head = new THREE.Group();
  head.userData.visualRole = 'ys12-moving-head';
  head.position.z = d * 0.23 + 0.108;
  group.add(head);

  addRoundedBox(head, [w * 0.28, h * 0.08, d * 0.14], [w * 0.05, h * 0.71, frontZ - 0.108], material('#4f6065', 0.56, 0.26), 'ys12-nozzle-bank', 0.008);
  // Top rotary servo actuator housing, anodized vacuum manifold rail & twin optical fly-vision lenses inside head
  addCylinder(head, 0.022, h * 0.045, [w * 0.05, h * 0.768, frontZ - 0.108], material('#2c393e', 0.58, 0.28), 'ys12-head-servo', 'y', 18);
  addRoundedBox(head, [w * 0.29, 0.014, 0.018], [w * 0.05, h * 0.692, frontZ - 0.132], titanium, 'ys12-vacuum-manifold', 0.003);
  for (const vx of [-w * 0.06, w * 0.16]) {
    addCylinder(head, 0.015, 0.024, [vx, h * 0.675, frontZ - 0.114], material('#1b262a', 0.52, 0.22), 'ys12-fly-vision', 'y', 18);
    const visionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.014, 0.0025, 8, 20),
      new THREE.MeshStandardMaterial({ color: '#69e2ff', emissive: '#35c5ed', emissiveIntensity: 0.7, roughness: 0.2 }),
    );
    visionRing.rotation.x = Math.PI / 2;
    visionRing.position.set(vx, h * 0.662, frontZ - 0.114);
    visionRing.userData.visualRole = 'ys12-fly-vision';
    head.add(visionRing);
  }

  // YS12 manufacturer's brochure specifies 10 in-line heads (YS12F/P: 5).
  const collarMat = material('#92a2a6', 0.78, 0.22);
  for (let index = 0; index < 10; index++) {
    const x = w * 0.17 - index * w * 0.027;
    addCylinder(head, 0.007, h * 0.065, [x, h * 0.66, frontZ - 0.114], steel, 'ys12-nozzle-bank', 'y');
    addCylinder(head, 0.0095, 0.008, [x, h * 0.642, frontZ - 0.114], collarMat, 'ys12-nozzle-collar', 'y', 14);
    addCylinder(head, 0.004, h * 0.016, [x, h * 0.62, frontZ - 0.114], material('#263438', 0.5, 0.3), 'ys12-nozzle-tip', 'y');
  }

  // Dual precision anodized/stainless XY linear guide rails with machined linear guide blocks
  addRoundedBox(group, [w * 0.64, 0.022, 0.034], [w * 0.05, h * 0.765, frontZ + d * 0.25], steel, 'ys12-head-guide', 0.004);
  addCylinder(group, 0.008, w * 0.64, [w * 0.05, h * 0.785, frontZ + d * 0.235], steel, 'ys12-linear-rail', 'x', 16);
  for (const bx of [-w * 0.14, w * 0.24]) {
    addRoundedBox(group, [0.042, 0.036, 0.044], [bx, h * 0.772, frontZ + d * 0.245], titanium, 'ys12-linear-guide-block', 0.004);
  }

  // Emerald PCB work bed with realistic texture + mounted ICs
  addRoundedBox(group, [w * 0.46, 0.008, d * 0.24], [w * 0.05, h * 0.575, frontZ + d * 0.24], createPcbMaterial(), 'ys12-board-bed', 0.006);
  addChamberBoardDetails(group, w * 0.05, h * 0.575, frontZ + d * 0.24, w * 0.46, d * 0.24, 'ys12-board-components');

  const chamberMat = material('#3b464b', 0.48, 0.38);
  addBox(group, [w * 0.7, h * 0.3, 0.025], [w * 0.05, h * 0.68, d * 0.24], chamberMat, 'ys12-chamber-back');
  addBox(group, [w * 0.7, 0.018, d * 0.69], [w * 0.05, h * 0.53, -d * 0.1], chamberMat, 'ys12-chamber-floor');
  for (const x of [w * 0.35, -w * 0.25]) {
    addBox(group, [0.025, 0.035, d * 0.52], [x, h * 0.77, -d * 0.13], steel, 'ys12-depth-guide');
    addRoundedBox(group, [0.038, 0.042, 0.068], [x, h * 0.77, -d * 0.23], titanium, 'ys12-y-guide-block', 0.004);
    addBox(group, [0.032, h * 0.2, 0.04], [x, h * 0.65, d * 0.08], steel, 'ys12-gantry-support');
  }
  for (const z of [-d * 0.39, -d * 0.15]) {
    addBox(group, [w * 0.66, 0.023, 0.025], [w * 0.05, h * 0.559, z], steel, 'ys12-pcb-support');
    for (let r = -2; r <= 2; r++) {
      addCylinder(group, 0.007, 0.014, [w * 0.05 + r * w * 0.11, h * 0.574, z], steel, 'ys12-pcb-guide-roller', 'y', 12);
    }
  }

  // Dual cleanroom LED chamber illumination strips + subtle emerald status accent strip inside chamber
  const illumination = new THREE.MeshStandardMaterial({ color: '#e6f7ff', emissive: '#b2e3f2', emissiveIntensity: 0.78, roughness: 0.18 });
  addBox(group, [w * 0.6, 0.012, 0.026], [w * 0.05, h * 0.822, -d * 0.32], illumination, 'ys12-chamber-light');
  addBox(group, [w * 0.58, 0.01, 0.022], [w * 0.05, h * 0.818, -d * 0.02], illumination, 'ys12-chamber-light');
  addBox(
    group,
    [w * 0.62, 0.007, 0.012],
    [w * 0.05, h * 0.548, d * 0.215],
    new THREE.MeshStandardMaterial({ color: '#34d399', emissive: '#10b981', emissiveIntensity: 0.52, roughness: 0.2 }),
    'ys12-chamber-status-accent',
  );

  const latchMat = material('#1d2528', 0.66, 0.28);
  const tapeMat = material('#192024', 0.22, 0.56);
  // Dark anodized feeder bay shadow shroud behind latches for strong contrast
  addBox(group, [w * 0.86, h * 0.042, 0.022], [0, h * 0.34, frontZ - 0.31], titanium, 'ys12-feeder-bay-bezel');
  for (let index = 0; index < 12; index++) {
    const fx = -w * 0.395 + index * w * 0.072;
    addRoundedBox(group, [w * 0.026, h * 0.035, 0.025], [fx, h * 0.32, frontZ - 0.34], latchMat, 'ys12-feeder-latch', 0.004);
    // Embossed carrier tape strip feeding into each feeder latch & metallic lane divider fin
    addBox(group, [w * 0.01, h * 0.075, 0.004], [fx, h * 0.26, frontZ - 0.35], tapeMat, 'ys12-carrier-tape');
    if (index < 11) {
      addBox(group, [0.004, h * 0.052, 0.055], [fx + w * 0.036, h * 0.295, frontZ - 0.32], steel, 'ys12-feeder-divider');
    }
  }
  const feederRailMat = material('#b4c0c2', 0.82, 0.2);
  for (const y of [h * 0.225, h * 0.285]) {
    addCylinder(group, 0.012, w * 0.84, [0, y, frontZ - 0.33], feederRailMat, 'ys12-feeder-rail', 'x', 18);
  }
  const reelMat = material('#bfc7cc', 0.74, 0.24);
  const reelHubMat = material('#1d2528', 0.68, 0.26);
  const reelTapeBandMat = material('#1a2125', 0.22, 0.56);
  const reelLabelMat = material('#d49b1a', 0.16, 0.42);
  for (let index = 0; index < 8; index++) {
    const x = -w * 0.37 + index * w * 0.105;
    const reel = addCylinder(group, w * 0.1, 0.018, [x, h * 0.145, frontZ - 0.43], reelMat, 'ys12-feeder-reel', 'x', 28);
    reel.userData.feature = 'feeder-reels';
    // 3 radial spoke cutout accents + component reel barcode label for crisp macro realism
    for (let s = 0; s < 3; s++) {
      const ang = (s * Math.PI * 2) / 3;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(w * 0.056, 0.02, 0.014), reelHubMat);
      spoke.position.set(Math.cos(ang) * w * 0.044, 0, Math.sin(ang) * w * 0.044);
      spoke.rotation.y = -ang;
      reel.add(spoke);
    }
    const label = new THREE.Mesh(new THREE.BoxGeometry(w * 0.036, 0.021, 0.016), reelLabelMat);
    label.position.set(w * 0.052, 0, w * 0.024);
    reel.add(label);
    const tapeBand = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.078, w * 0.078, 0.012, 24), reelTapeBandMat);
    reel.add(tapeBand);
    addCylinder(group, w * 0.018, 0.038, [x, h * 0.145, frontZ - 0.43], reelHubMat, 'ys12-reel-hub', 'x', 18);
    addCylinder(group, w * 0.011, 0.044, [x, h * 0.145, frontZ - 0.43], steel, 'ys12-reel-hub-cap', 'x', 14);
  }
  // Crisp industrial safety pinch-warning accent bar + brushed stainless model nameplate on YS12 front fascia
  addBox(group, [w * 0.22, 0.012, 0.008], [-w * 0.28, h * 0.365, frontZ - 0.312], material('#c99c49', 0.22, 0.36), 'ys12-safety-stripe');
  addRoundedBox(group, [w * 0.18, 0.034, 0.008], [-w * 0.28, h * 0.885, frontZ - 0.068], steel, 'ys12-model-nameplate', 0.003);
  addRoundedBox(group, [w * 0.74, h * 0.035, 0.022], [w * 0.05, h * 0.82, frontZ - 0.065], titanium, 'ys12-identity-fascia', 0.006);
  addTactileEStop(group, [-w * 0.43, h * 0.52, frontZ - 0.092], 'ys12-emergency-stop', 0.033);

  const glass = addBox(
    group,
    [w * 0.7, h * 0.3, 0.012],
    [w * 0.05, h * 0.68, frontZ - 0.022],
    new THREE.MeshPhysicalMaterial({
      color: '#5a8896', transparent: true, opacity: 0.34, roughness: 0.07,
      metalness: 0.04, clearcoat: 0.94, clearcoatRoughness: 0.08, depthWrite: false,
    }),
    'ys12-window-glass',
  );
  glass.userData.feature = 'dark-front-window';
  glass.renderOrder = 4;

  const panelMat = new THREE.MeshPhysicalMaterial({
    color: '#eae9e4', metalness: 0.16, roughness: 0.34,
    clearcoat: 0.36, clearcoatRoughness: 0.36,
  });
  const handleMat = material('#1d2528', 0.68, 0.26);
  // Dark anodized recessed toe-kick skirt framing the cabinet plinth
  addBox(group, [w * 0.94, 0.042, 0.024], [0, 0.044, frontZ - 0.022], titanium, 'ys12-base-plinth');
  for (const side of [-1, 1]) {
    addRoundedBox(group, [w * 0.36, h * 0.26, 0.026], [side * w * 0.205, h * 0.23, frontZ - 0.052], panelMat, 'ys12-service-panel', 0.016);
    addRoundedBox(group, [0.026, h * 0.1, 0.022], [side * w * 0.055, h * 0.23, frontZ - 0.078], handleMat, 'ys12-service-panel-handle', 0.007);
    addCylinder(group, 0.008, 0.008, [side * w * 0.055, h * 0.31, frontZ - 0.068], steel, 'ys12-panel-lock', 'z', 14);
  }
  // IMG_6496: a separate keyboard shelf, articulated screen support and hanging cable.
  const mx = -w / 2 - 0.16, mz = frontZ - 0.14;
  const shelf = material('#c7cbc5', 0.32, 0.38);
  addBox(group, [w * 0.32, 0.025, 0.22], [mx, h * 0.55, mz - 0.04], shelf, 'ys12-keyboard-shelf');
  addBox(group, [w * 0.27, 0.018, 0.13], [mx, h * 0.55 + 0.022, mz - 0.065], material('#5e6461', 0.12, 0.56), 'ys12-keyboard');
  const keys = material('#dedfd6', 0.03, 0.65);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      addBox(group, [w * 0.018, 0.008, 0.021], [mx + (col - 5.5) * w * 0.021, h * 0.55 + 0.035, mz - 0.11 + row * 0.028], keys, 'ys12-keycap');
    }
  }
  addCylinder(group, 0.018, h * 0.3, [mx, h * 0.66, mz + 0.06], shelf, 'ys12-monitor-post', 'y');
  addCylinder(group, 0.028, 0.045, [mx, h * 0.75, mz + 0.06], steel, 'ys12-monitor-pivot', 'x');
  const cablePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(mx, h * 0.72, mz + 0.09),
    new THREE.Vector3(mx + 0.035, h * 0.44, mz + 0.09),
    new THREE.Vector3(mx - 0.1, h * 0.36, mz + 0.1),
    new THREE.Vector3(-w * 0.45, h * 0.48, frontZ),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 20, 0.006, 6, false), material('#242b2b', 0, 0.8));
  cable.userData.visualRole = 'ys12-monitor-cable';
  group.add(cable);
}

function addHellerPrecision(group: THREE.Group, w: number, h: number, d: number) {
  addProcessTransport(group, w, h, d);
  const frontZ = -d / 2;
  const hardware = material('#1d2528', 0.68, 0.26);
  const chrome = material('#cbd4d6', 0.86, 0.18);
  const doorMat = new THREE.MeshPhysicalMaterial({
    color: '#e5e6e2', metalness: 0.18, roughness: 0.33,
    clearcoat: 0.34, clearcoatRoughness: 0.36,
  });
  const badgeMat = material('#225c70', 0.36, 0.28);
  const zoneWidth = w / 9;
  // Dark anodized recessed base plinth skirt along the 9-zone front
  addBox(group, [w * 0.98, 0.048, 0.024], [0, 0.048, frontZ - 0.022], hardware, 'heller-base-plinth');
  const thermalChamberMat = new THREE.MeshStandardMaterial({
    color: '#111619', emissive: '#29170d', emissiveIntensity: 0.14, metalness: 0.28, roughness: 0.72,
  });
  const thermalBaffleMat = material('#222a2e', 0.64, 0.34);
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#b8682c', emissive: '#c45d1e', emissiveIntensity: 0.3, roughness: 0.28,
  });
  const viewportGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#182024', transparent: true, opacity: 0.58, roughness: 0.07,
    metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.08, depthWrite: false,
  });

  for (let index = 0; index < 9; index++) {
    const x = -w / 2 + zoneWidth * (index + 0.5);
    addRoundedBox(group, [zoneWidth * 0.88, h * 0.48, 0.028], [x, h * 0.46, frontZ - 0.045], doorMat, 'heller-zone-door', 0.012);
    addRoundedBox(group, [zoneWidth * 0.2, h * 0.052, 0.018], [x, h * 0.79, frontZ - 0.069], badgeMat, 'heller-zone-badge', 0.005);
    addRoundedBox(group, [zoneWidth * 0.34, 0.025, 0.028], [x, h * 0.69, frontZ - 0.073], hardware, 'heller-zone-handle', 0.007);
    addCylinder(group, 0.009, 0.012, [x, h * 0.39, frontZ - 0.074], chrome, 'heller-service-latch', 'z');
    // Machined stainless hinge pins on each zone door
    for (const hy of [h * 0.3, h * 0.62]) {
      addCylinder(group, 0.007, 0.036, [x - zoneWidth * 0.42, hy, frontZ - 0.062], chrome, 'heller-zone-hinge', 'y', 12);
    }
    // Peak reflow zones (Z6-Z8): deep dark-charcoal recessed thermal sight glass with subtle thin amber glow accent
    if (index >= 5 && index <= 7) {
      addBox(group, [zoneWidth * 0.45, h * 0.086, 0.009], [x, h * 0.56, frontZ - 0.061], thermalChamberMat, 'heller-thermal-chamber');
      addBox(group, [zoneWidth * 0.39, 0.009, 0.005], [x, h * 0.578, frontZ - 0.065], thermalBaffleMat, 'heller-thermal-baffle');
      addBox(group, [zoneWidth * 0.36, 0.007, 0.004], [x, h * 0.546, frontZ - 0.066], warmGlowMat, 'heller-thermal-glow');
      addFrame(group, [x, h * 0.56, frontZ - 0.067], [zoneWidth * 0.46, h * 0.09], 0.009, material('#262e32', 0.32, 0.62), 'heller-thermal-viewport-frame');
      const vGlass = addBox(group, [zoneWidth * 0.44, h * 0.078, 0.006], [x, h * 0.56, frontZ - 0.072], viewportGlassMat, 'heller-thermal-viewport');
      vGlass.renderOrder = 4;
    }
    // Brushed stainless thermocouple probe collar above each heating zone along roof ridge
    addCylinder(group, 0.016, 0.032, [x, h + 0.088, -d * 0.28], chrome, 'heller-thermocouple-collar', 'y', 16);
    addCylinder(group, 0.009, 0.022, [x, h + 0.112, -d * 0.28], hardware, 'heller-thermocouple-cap', 'y', 12);
    // Clamshell hood stainless hinge knuckles on alternating zone seams
    if (index % 2 === 0) {
      addRoundedBox(group, [0.048, 0.026, 0.026], [x, h * 0.895, frontZ - 0.058], chrome, 'heller-hood-hinge', 0.004);
      addCylinder(group, 0.007, 0.056, [x, h * 0.895, frontZ - 0.068], hardware, 'heller-hood-hinge-pin', 'x', 12);
    }
  }
  // Twin vertical hydraulic gas struts recessed cleanly along the outer left & right clamshell hood ends
  for (const sx of [-(w / 2 - 0.018), w / 2 - 0.018]) {
    addRoundedBox(group, [0.024, 0.018, 0.024], [sx, h * 0.565, frontZ - 0.044], chrome, 'heller-gas-strut-mount', 0.003);
    addCylinder(group, 0.012, h * 0.19, [sx, h * 0.67, frontZ - 0.044], hardware, 'heller-gas-strut', 'y', 14);
    addCylinder(group, 0.006, h * 0.14, [sx, h * 0.82, frontZ - 0.044], chrome, 'heller-gas-strut-rod', 'y', 14);
    addRoundedBox(group, [0.024, 0.018, 0.024], [sx, h * 0.895, frontZ - 0.044], chrome, 'heller-gas-strut-mount', 0.003);
  }
  const conveyorMat = material('#8f9ca0', 0.76, 0.22);
  for (const y of [h * 0.31, h * 0.36]) {
    addCylinder(group, 0.012, w * 0.92, [0, y, frontZ - 0.09], conveyorMat, 'heller-conveyor-rail', 'x', 18);
  }
  const flangeMat = material('#b4bfc1', 0.68, 0.24);
  for (const x of [-w * 0.22, w * 0.18]) {
    addCylinder(group, 0.18, 0.025, [x, h + 0.045, 0], flangeMat, 'heller-exhaust-flange', 'y', 28);
    // Flange perimeter bolts
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      addCylinder(group, 0.008, 0.012, [x + Math.cos(a) * 0.155, h + 0.061, Math.sin(a) * 0.155], hardware, 'heller-exhaust-bolt', 'y', 10);
    }
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.42, 28), flangeMat);
    stack.position.set(x, h + 0.25, 0);
    stack.userData.visualRole = 'heller-exhaust-stack';
    stack.castShadow = true;
    stack.receiveShadow = true;
    group.add(stack);
  }
  // Horizontal brushed-stainless top exhaust collector manifold bridging the two roof stacks
  addCylinder(group, 0.062, w * 0.4, [-w * 0.02, h + 0.34, 0], chrome, 'heller-exhaust-manifold', 'x', 20);
  for (const cx of [-w * 0.11, w * 0.07]) {
    addCylinder(group, 0.072, 0.018, [cx, h + 0.34, 0], hardware, 'heller-exhaust-manifold-collar', 'x', 20);
  }
  const coolingMat = material('#4b585c', 0.42, 0.36);
  const coolingSlatMat = material('#1d2528', 0.62, 0.32);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 + 0.075);
    addRoundedBox(group, [0.14, h * 0.62, d * 0.82], [x, h * 0.34, 0], coolingMat, 'heller-cooling-cabinet', 0.018);
    for (let index = 0; index < 7; index++) {
      addRoundedBox(group, [0.012, h * 0.032, d * 0.68], [x - side * 0.076, h * (0.16 + index * 0.065), 0], coolingSlatMat, 'heller-cooling-slat', 0.004);
    }
  }
  const consoleX = w / 2 + 0.16;
  const consoleMesh = addRoundedBox(group, [0.34, h * 0.72, 0.24], [consoleX, h * 0.42, frontZ - 0.02], material('#273236', 0.56, 0.28), 'heller-operator-console', 0.025);
  consoleMesh.userData.feature = 'end-control-console';
  const monitor = buildHeroMonitorDisplay([consoleX, h * 0.67, frontZ - 0.17], [0.27, 0.21], 'reflow');
  group.add(monitor);
  addTactileEStop(group, [consoleX + 0.1, h * 0.5, frontZ - 0.16], 'heller-console-control', 0.032);
}

function addSpiPrecision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const titanium = material('#1d2528', 0.68, 0.26);
  const steel = material('#cbd4d6', 0.86, 0.18);
  addFrame(group, [-w * 0.05, h * 0.68, frontZ - 0.073], [w * 0.78, h * 0.3], 0.012, titanium, 'spi-window-gasket');
  addBox(group, [w * 0.92, 0.042, 0.022], [0, 0.044, frontZ - 0.022], titanium, 'spi-base-plinth');
  // Dual precision stainless scan guide rails
  addRoundedBox(group, [w * 0.58, h * 0.026, 0.032], [-w * 0.05, h * 0.76, frontZ - 0.09], steel, 'spi-scan-rail', 0.005);
  addCylinder(group, 0.008, w * 0.58, [-w * 0.05, h * 0.735, frontZ - 0.094], steel, 'spi-linear-rail', 'x', 16);
  // Emerald PCB stage bed with stainless PCB conveyor edge rails & guide rollers
  addRoundedBox(group, [w * 0.36, h * 0.04, 0.03], [-w * 0.05, h * 0.59, frontZ - 0.092], createPcbMaterial(), 'spi-board-bed', 0.006);
  addChamberBoardDetails(group, -w * 0.05, h * 0.61, frontZ - 0.092, w * 0.34, 0.026, 'spi-board-components');
  addBox(group, [w * 0.56, 0.01, 0.018], [-w * 0.05, h * 0.578, frontZ - 0.105], steel, 'spi-conveyor-edge-rail');
  for (let r = -2; r <= 2; r++) {
    addCylinder(group, 0.006, 0.014, [-w * 0.05 + r * w * 0.11, h * 0.586, frontZ - 0.108], steel, 'spi-conveyor-guide-roller', 'z', 12);
  }

  // Cool cleanroom interior LED illumination bar + coaxial metrology LED ring-light hood
  addBox(
    group,
    [w * 0.64, 0.012, 0.02],
    [-w * 0.05, h * 0.805, frontZ - 0.096],
    new THREE.MeshStandardMaterial({ color: '#e2f7ff', emissive: '#8de0f5', emissiveIntensity: 0.68, roughness: 0.18 }),
    'spi-chamber-light',
  );
  // Recessed machined coaxial optical collar (subdued industrial lens shroud, zero cartoon neon ring)
  const spiHoodRing = new THREE.Mesh(
    new THREE.TorusGeometry(w * 0.056, 0.004, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#2b373d', metalness: 0.78, roughness: 0.24 }),
  );
  spiHoodRing.rotation.x = Math.PI / 2;
  spiHoodRing.position.set(-w * 0.05, h * 0.678, frontZ - 0.108);
  spiHoodRing.userData.visualRole = 'spi-metrology-ring-light';
  group.add(spiHoodRing);

  // Optical 3D structured-light camera head with stepped lens ring
  const opticMat = material('#111a1d', 0.36, 0.2);
  addCylinder(group, w * 0.055, 0.045, [-w * 0.05, h * 0.7, frontZ - 0.108], opticMat, 'spi-camera-optics', 'z', 24);
  addCylinder(group, w * 0.044, 0.014, [-w * 0.05, h * 0.7, frontZ - 0.132], steel, 'spi-camera-optics', 'z', 24);
  addCylinder(group, w * 0.026, 0.05, [-w * 0.05, h * 0.7, frontZ - 0.136], new THREE.MeshPhysicalMaterial({ color: '#456a78', metalness: 0.16, roughness: 0.08, clearcoat: 1.0 }), 'spi-camera-optics', 'z', 24);
  const spiRing = new THREE.Mesh(
    new THREE.TorusGeometry(w * 0.036, 0.0032, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#7ea6b5', metalness: 0.72, roughness: 0.22, emissive: '#3b8da8', emissiveIntensity: 0.22 }),
  );
  spiRing.position.set(-w * 0.05, h * 0.7, frontZ - 0.14);
  spiRing.userData.visualRole = 'spi-camera-optics';
  group.add(spiRing);
  addRoundedBox(group, [w * 0.18, h * 0.09, 0.045], [-w * 0.05, h * 0.79, frontZ - 0.097], material('#526267', 0.54, 0.28), 'spi-camera-optics', 0.01);

  const glass = addBox(
    group,
    [w * 0.76, h * 0.28, 0.012],
    [-w * 0.05, h * 0.68, frontZ - 0.16],
    new THREE.MeshPhysicalMaterial({
      color: '#668f9b', transparent: true, opacity: 0.28, roughness: 0.08,
      metalness: 0.02, clearcoat: 0.86, clearcoatRoughness: 0.1, depthWrite: false,
    }),
    'spi-window-glass',
  );
  glass.renderOrder = 4;
  addTactileEStop(group, [w * 0.34, h * 0.44, frontZ - 0.062], 'spi-emergency-stop', 0.028);
  addPanelFasteners(group, w, h, frontZ, 'spi-panel-fastener');
}

function addAoiPrecision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const titanium = material('#1d2528', 0.68, 0.26);
  const steel = material('#cbd4d6', 0.86, 0.18);
  addFrame(group, [-w * 0.05, h * 0.68, frontZ - 0.073], [w * 0.58, h * 0.4], 0.013, titanium, 'aoi-window-gasket');
  addBox(group, [w * 0.92, 0.042, 0.022], [0, 0.044, frontZ - 0.022], titanium, 'aoi-base-plinth');
  addRoundedBox(group, [w * 0.42, h * 0.025, 0.032], [-w * 0.05, h * 0.79, frontZ - 0.09], steel, 'aoi-scan-rail', 0.005);
  addCylinder(group, 0.008, w * 0.42, [-w * 0.05, h * 0.765, frontZ - 0.094], steel, 'aoi-linear-rail', 'x', 16);
  addRoundedBox(group, [w * 0.32, h * 0.042, 0.03], [-w * 0.05, h * 0.54, frontZ - 0.092], createPcbMaterial(), 'aoi-board-bed', 0.006);
  addChamberBoardDetails(group, -w * 0.05, h * 0.561, frontZ - 0.092, w * 0.3, 0.026, 'aoi-board-components');
  addBox(group, [w * 0.44, 0.01, 0.018], [-w * 0.05, h * 0.525, frontZ - 0.105], steel, 'aoi-conveyor-edge-rail');
  for (let r = -2; r <= 2; r++) {
    addCylinder(group, 0.006, 0.014, [-w * 0.05 + r * w * 0.085, h * 0.533, frontZ - 0.108], steel, 'aoi-conveyor-guide-roller', 'z', 12);
  }

  // Cool cleanroom interior LED illumination bar + coaxial metrology ring-light diffuser hood
  addBox(
    group,
    [w * 0.48, 0.012, 0.02],
    [-w * 0.05, h * 0.855, frontZ - 0.096],
    new THREE.MeshStandardMaterial({ color: '#e2f7ff', emissive: '#8de0f5', emissiveIntensity: 0.68, roughness: 0.18 }),
    'aoi-chamber-light',
  );
  // Recessed machined coaxial optical collar (subdued industrial lens shroud, zero cartoon neon rings)
  const aoiHoodRing = new THREE.Mesh(
    new THREE.TorusGeometry(w * 0.068, 0.004, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#2b373d', metalness: 0.78, roughness: 0.24 }),
  );
  aoiHoodRing.rotation.x = Math.PI / 2;
  aoiHoodRing.position.set(-w * 0.05, h * 0.672, frontZ - 0.108);
  aoiHoodRing.userData.visualRole = 'aoi-metrology-ring-light';
  group.add(aoiHoodRing);

  // Triple optical vision cameras with machined aluminum lens rings
  const opticMat = material('#151e21', 0.36, 0.18);
  [-w * 0.12, -w * 0.05, w * 0.02].forEach((x) => {
    addCylinder(group, w * 0.027, 0.046, [x, h * 0.7, frontZ - 0.11], opticMat, 'aoi-camera-optics', 'z', 24);
    addCylinder(group, w * 0.022, 0.01, [x, h * 0.7, frontZ - 0.134], steel, 'aoi-camera-optics', 'z', 20);
    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(w * 0.02, 0.0025, 8, 20),
      new THREE.MeshStandardMaterial({ color: '#647982', metalness: 0.72, roughness: 0.24 }),
    );
    ledRing.position.set(x, h * 0.7, frontZ - 0.138);
    ledRing.userData.visualRole = 'aoi-camera-optics';
    group.add(ledRing);
  });

  const glass = addBox(
    group,
    [w * 0.56, h * 0.38, 0.012],
    [-w * 0.05, h * 0.68, frontZ - 0.15],
    new THREE.MeshPhysicalMaterial({
      color: '#668f9b', transparent: true, opacity: 0.28, roughness: 0.08,
      metalness: 0.02, clearcoat: 0.86, clearcoatRoughness: 0.1, depthWrite: false,
    }),
    'aoi-window-glass',
  );
  glass.renderOrder = 4;

  const hardware = material('#1d2528', 0.68, 0.26);
  for (const x of [-w * 0.42, w * 0.42]) {
    for (const y of [h * 0.13, h * 0.31]) {
      addCylinder(group, 0.012, 0.06, [x, y, frontZ - 0.047], hardware, 'aoi-door-hardware', 'y');
    }
  }
  for (const x of [-w * 0.08, w * 0.08]) {
    addRoundedBox(group, [0.03, h * 0.12, 0.026], [x, h * 0.22, frontZ - 0.06], hardware, 'aoi-door-hardware', 0.008);
    addCylinder(group, 0.008, 0.008, [x, h * 0.3, frontZ - 0.055], steel, 'aoi-door-lock', 'z', 14);
  }
  addTactileEStop(group, [w * 0.35, h * 0.42, frontZ - 0.062], 'aoi-emergency-stop', 0.028);
}

function addWavePrecision(group: THREE.Group, w: number, h: number, d: number) {
  addProcessTransport(group, w, h, d);
  const frontZ = -d / 2;
  const steel = material('#c0caca', 0.78, 0.2);
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: '#d9dcda', metalness: 0.22, roughness: 0.36,
    clearcoat: 0.28, clearcoatRoughness: 0.48,
  });
  for (let section = 0; section < 4; section++) {
    const x = -w * 0.375 + section * w * 0.25;
    addRoundedBox(group, [w * 0.235, 0.035, d * 0.76], [x, h + 0.018, 0], lidMat, 'wave-top-lid', 0.012);
    addRoundedBox(group, [w * 0.07, 0.025, 0.025], [x, h + 0.052, frontZ + d * 0.12], material('#475458', 0.56, 0.3), 'wave-lid-handle', 0.006);
    addRoundedBox(group, [0.042, 0.02, 0.022], [x, h - 0.015, frontZ - 0.045], steel, 'wave-hood-hinge', 0.004);
  }
  for (const sx of [-(w / 2 - 0.022), w / 2 - 0.022]) {
    addCylinder(group, 0.01, h * 0.17, [sx, h * 0.74, frontZ - 0.046], material('#1d2528', 0.68, 0.26), 'wave-gas-strut', 'y', 14);
    addCylinder(group, 0.0055, h * 0.13, [sx, h * 0.86, frontZ - 0.046], steel, 'wave-gas-strut-rod', 'y', 14);
  }
  for (const y of [h * 0.43, h * 0.5]) {
    addCylinder(group, 0.011, w * 0.78, [0, y, frontZ - 0.066], steel, 'wave-conveyor-rail', 'x', 18);
  }
  const latchMat = material('#3f4a4e', 0.5, 0.32);
  for (let section = 0; section < 4; section++) {
    const x = -w * 0.375 + section * w * 0.25;
    for (const y of [h * 0.28, h * 0.55]) {
      addRoundedBox(group, [0.025, h * 0.055, 0.018], [x, y, frontZ - 0.06], latchMat, 'wave-section-latch', 0.006);
    }
  }
  // Subtle thin warm amber solder-pot glow inside dark smoked wave observation viewport
  const sectionWidth = w / 4;
  addFrame(group, [sectionWidth * 0.5, h * 0.66, frontZ - 0.065], [sectionWidth * 0.72, h * 0.22], 0.01, material('#262e32', 0.24, 0.68), 'wave-window-gasket');
  addBox(
    group,
    [sectionWidth * 0.58, 0.008, 0.006],
    [sectionWidth * 0.5, h * 0.59, frontZ - 0.063],
    new THREE.MeshStandardMaterial({ color: '#b8682c', emissive: '#c45d1e', emissiveIntensity: 0.28, roughness: 0.26 }),
    'wave-thermal-glow',
  );
  const waveGlass = addBox(
    group,
    [sectionWidth * 0.7, h * 0.2, 0.006],
    [sectionWidth * 0.5, h * 0.66, frontZ - 0.07],
    new THREE.MeshPhysicalMaterial({
      color: '#182125', transparent: true, opacity: 0.44, roughness: 0.08,
      metalness: 0.08, clearcoat: 0.92, clearcoatRoughness: 0.1, depthWrite: false,
    }),
    'wave-window-glass',
  );
  waveGlass.renderOrder = 4;
  addCylinder(group, 0.145, 0.025, [w * 0.18, h + 0.025, 0], steel, 'wave-exhaust-flange', 'y', 28);
}

function addCoatingPrecision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const steel = material('#b6c2c4', 0.74, 0.22);
  const brass = material('#cfa656', 0.78, 0.24);
  const gantryY = h * 0.58;
  for (const x of [-w * 0.34, -w * 0.2]) {
    addRoundedBox(group, [0.026, h * 0.28, 0.04], [x, gantryY, frontZ - 0.07], steel, 'coating-gantry', 0.006);
  }
  addRoundedBox(group, [w * 0.2, 0.03, 0.045], [-w * 0.27, gantryY + h * 0.11, frontZ - 0.072], steel, 'coating-gantry', 0.007);
  const nozzleMat = material('#304247', 0.58, 0.26);
  for (const x of [-w * 0.3, -w * 0.27, -w * 0.24]) {
    addCylinder(group, 0.008, h * 0.12, [x, gantryY - h * 0.05, frontZ - 0.096], nozzleMat, 'coating-nozzle', 'y', 14);
    addCylinder(group, 0.011, 0.014, [x, gantryY - h * 0.095, frontZ - 0.096], brass, 'coating-nozzle-collar', 'y', 14);
  }
  // Cool UV/cleanroom inspection lightbar inside conformal coating bay
  addBox(
    group,
    [w * 0.17, 0.01, 0.018],
    [-w * 0.275, h * 0.655, frontZ - 0.092],
    new THREE.MeshStandardMaterial({ color: '#d8eaff', emissive: '#6ca8f5', emissiveIntensity: 0.62, roughness: 0.2 }),
    'coating-chamber-light',
  );
  addRoundedBox(group, [w * 0.14, h * 0.035, 0.028], [-w * 0.27, h * 0.45, frontZ - 0.092], createPcbMaterial(), 'coating-board-bed', 0.006);
  const glass = addBox(
    group,
    [w * 0.19, h * 0.22, 0.012],
    [-w * 0.275, h * 0.56, frontZ - 0.14],
    new THREE.MeshPhysicalMaterial({
      color: '#638c98', transparent: true, opacity: 0.28, roughness: 0.08,
      metalness: 0.02, clearcoat: 0.86, clearcoatRoughness: 0.1, depthWrite: false,
    }),
    'coating-window-glass',
  );
  glass.renderOrder = 4;
  const handleMat = material('#3c494d', 0.54, 0.32);
  for (const x of [-w * 0.42, -w * 0.18, w * 0.08, w * 0.34]) {
    for (const y of [h * 0.28, h * 0.54]) {
      addRoundedBox(group, [w * 0.055, 0.018, 0.024], [x, y, frontZ - 0.061], handleMat, 'coating-module-handle', 0.005);
    }
  }
}

function addXrayPrecision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const hingeMat = material('#354044', 0.6, 0.28);
  for (const y of [h * 0.3, h * 0.5, h * 0.7, h * 0.86]) {
    addCylinder(group, 0.015, h * 0.09, [-w * 0.42, y, frontZ - 0.07], hingeMat, 'xray-door-hinge', 'y', 16);
  }
  addTactileEStop(group, [w * 0.43, h * 0.42, frontZ - 0.13], 'xray-emergency-stop', 0.036);

  // High-resolution X-Ray BGA void inspection HMI + subtle metrology LED status hood strip & interlock latch
  const xrayScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.24, h * 0.22),
    instrumentDisplayMaterial('xray'),
  );
  xrayScreen.rotation.y = Math.PI;
  xrayScreen.position.set(w * 0.58, h * 0.64, frontZ - 0.145);
  xrayScreen.userData.visualRole = 'xray-console-screen';
  group.add(xrayScreen);
  addBox(
    group,
    [w * 0.22, 0.008, 0.01],
    [w * 0.58, h * 0.768, frontZ - 0.145],
    new THREE.MeshStandardMaterial({ color: '#45e0c8', emissive: '#1cc7ab', emissiveIntensity: 0.58, roughness: 0.2 }),
    'xray-metrology-status-bar',
  );
  addRoundedBox(group, [0.036, 0.056, 0.024], [w * 0.26, h * 0.72, frontZ - 0.072], material('#cbd4d6', 0.86, 0.18), 'xray-interlock-latch', 0.005);

  const screenMat = new THREE.MeshStandardMaterial({ color: '#75bfd4', emissive: '#318ca5', emissiveIntensity: 0.28, roughness: 0.22 });
  for (let index = 0; index < 6; index++) {
    addRoundedBox(group, [w * (index === 0 ? 0.18 : 0.045), h * 0.016, 0.01], [w * 0.52, h * (0.49 - index * 0.022), frontZ - 0.145], screenMat, 'xray-console-ui', 0.004);
  }
}

function addCmwPrecision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  const steel = material('#bcc5c4', 0.8, 0.22);
  const gold = material('#d8b25a', 0.84, 0.22);
  const dark = material('#283032', 0.14, 0.62);
  for (let index = 0; index < 8; index++) {
    const x = -w * 0.37 + index * w * 0.1057;
    addCylinder(group, 0.01, 0.012, [x, h * 0.42, frontZ - 0.062], steel, 'cmw-rf-bezel', 'z', 18);
    addCylinder(group, 0.0062, 0.004, [x, h * 0.42, frontZ - 0.072], gold, 'cmw-rf-collar', 'z', 16);
    addCylinder(group, 0.003, 0.002, [x, h * 0.42, frontZ - 0.077], dark, 'cmw-rf-socket', 'z', 12);
  }
  // Compact RF constellation & spectrum micro-OLED status screen flush on upper front panel
  const oled = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.56, h * 0.24),
    instrumentDisplayMaterial('cmw'),
  );
  oled.rotation.y = Math.PI;
  oled.position.set(0, h * 0.72, frontZ - 0.053);
  oled.userData.visualRole = 'cmw-rf-display';
  group.add(oled);
  // Subtle status LEDs (Power green + RF TX cyan)
  for (const [lx, col] of [[-w * 0.35, '#39d98a'], [-w * 0.31, '#4dc9ff']] as const) {
    addCylinder(
      group,
      0.004,
      0.004,
      [lx, h * 0.72, frontZ - 0.053],
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, roughness: 0.2 }),
      'cmw-status-led',
      'z',
      12,
    );
  }
  for (let i = 0; i < 16; i++) {
    addBox(group, [w * 0.025, 0.008, d * 0.74], [-w * 0.4 + i * w * 0.053, h + 0.004, 0], steel, 'cmw-heatsink-fin');
  }
  addBox(group, [w * 0.5, h * 0.055, 0.002], [0, h * 0.19, frontZ - 0.052], material('#438b9c', 0.12, 0.46), 'cmw-identity-strip');
  for (const x of [-w * 0.2, w * 0.2]) {
    addBox(group, [w * 0.09, h * 0.13, 0.008], [x, h * 0.3, d / 2 + 0.007], dark, 'cmw-service-port');
  }
  for (const x of [-w * 0.38, w * 0.38]) {
    for (const z of [-d * 0.35, d * 0.35]) {
      addBox(group, [0.026, 0.022, 0.035], [x, 0.011, z], dark, 'cmw-foot');
    }
  }
  addPanelFasteners(group, w, h, frontZ, 'cmw-panel-screw', 0.003);
}

function addChamberPrecision(group: THREE.Group, w: number, h: number, d: number) {
  const frontZ = -d / 2;
  addFrame(group, [-w * 0.08, h * 0.63, frontZ - 0.095], [w * 0.35, h * 0.28], 0.012, material('#354145', 0.05, 0.82), 'chamber-window-gasket');
  const shelfMat = material('#b6c2c4', 0.72, 0.22);
  const pcbMat = createPcbMaterial();
  for (const y of [h * 0.55, h * 0.63, h * 0.71]) {
    addRoundedBox(group, [w * 0.28, 0.012, 0.022], [-w * 0.08, y, frontZ - 0.108], shelfMat, 'chamber-rack-shelf', 0.004);
    // Emerald PCB test coupon resting on each environmental chamber shelf
    addBox(group, [w * 0.16, 0.007, 0.014], [-w * 0.08, y + 0.01, frontZ - 0.109], pcbMat, 'chamber-test-pcb');
  }
  // Cool cleanroom interior LED strip illuminating shelves behind glass
  addBox(
    group,
    [w * 0.28, 0.01, 0.016],
    [-w * 0.08, h * 0.752, frontZ - 0.112],
    new THREE.MeshStandardMaterial({ color: '#e2f7ff', emissive: '#93dff5', emissiveIntensity: 0.65, roughness: 0.18 }),
    'chamber-interior-light',
  );
  const glass = addBox(
    group,
    [w * 0.33, h * 0.26, 0.012],
    [-w * 0.08, h * 0.63, frontZ - 0.145],
    new THREE.MeshPhysicalMaterial({
      color: '#668f9b', transparent: true, opacity: 0.3, roughness: 0.08,
      metalness: 0.02, clearcoat: 0.88, clearcoatRoughness: 0.1, depthWrite: false,
    }),
    'chamber-window-glass',
  );
  glass.renderOrder = 4;

  // Environmental chamber digital profile controller HMI
  const uiX = w * 0.34;
  const chamberScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.17, h * 0.12),
    instrumentDisplayMaterial('chamber'),
  );
  chamberScreen.rotation.y = Math.PI;
  chamberScreen.position.set(uiX, h * 0.775, frontZ - 0.088);
  chamberScreen.userData.visualRole = 'chamber-controller-screen';
  group.add(chamberScreen);

  const uiMat = new THREE.MeshStandardMaterial({ color: '#77c5d2', emissive: '#358fa0', emissiveIntensity: 0.3, roughness: 0.24 });
  for (let index = 0; index < 3; index++) {
    addRoundedBox(group, [w * 0.042, h * 0.01, 0.008], [uiX + (index - 1) * w * 0.052, h * 0.706, frontZ - 0.089], uiMat, 'chamber-controller-ui', 0.003);
  }
  addCylinder(group, 0.018, 0.012, [uiX - w * 0.04, h * 0.68, frontZ - 0.092], material('#45a972', 0.12, 0.34), 'chamber-controller-ui', 'z', 18);
  addCylinder(group, 0.018, 0.012, [uiX + w * 0.04, h * 0.68, frontZ - 0.092], material('#d9a936', 0.12, 0.34), 'chamber-controller-ui', 'z', 18);
  const hardware = material('#3a464a', 0.6, 0.28);
  for (const y of [h * 0.38, h * 0.53, h * 0.69, h * 0.82]) {
    addCylinder(group, 0.013, h * 0.08, [-w * 0.43, y, frontZ - 0.069], hardware, 'chamber-door-hinge', 'y', 16);
  }
  for (let index = 0; index < 8; index++) {
    addRoundedBox(group, [w * 0.32, 0.01, 0.014], [0, h * 0.075 + index * h * 0.016, frontZ - 0.059], hardware, 'chamber-vent', 0.004);
  }
}

/** Supported PCB transport at oven entrances. Hidden inside the closed heating chamber. */
function addProcessTransport(group: THREE.Group, w: number, h: number, d: number) {
  const conveyorY = h * 0.57;
  const boardD = Math.min(d * 0.28, 0.32);
  const steel = material('#a8b5b8', 0.78, 0.24);
  for (const side of [-1, 1]) {
    const x = side * w * 0.6;
    for (const z of [-boardD / 2, boardD / 2]) {
      addBox(group, [w * 0.22, 0.025, 0.028], [x, conveyorY, z], steel, 'process-transfer-rail');
      // Precision stainless edge guide rollers along transfer conveyor rails
      for (let g = 0; g < 3; g++) {
        addCylinder(group, 0.008, 0.014, [side * w * (0.52 + g * 0.08), conveyorY + 0.018, z], steel, 'process-transfer-guide-roller', 'y', 12);
      }
    }
    for (let index = 0; index < 6; index++) {
      addCylinder(group, 0.014, boardD, [side * w * (0.51 + index * 0.036), conveyorY - 0.005, 0], steel, 'process-transfer-roller', 'z');
    }
    addBox(group, [0.04, conveyorY - 0.1, 0.04], [side * w * 0.68, conveyorY / 2 - 0.05, boardD / 2], steel, 'process-transfer-leg');
  }
  const board = new THREE.Group();
  board.position.set(-w * 0.6, conveyorY + 0.018, 0);
  board.userData.visualRole = 'process-moving-board';
  group.add(board);
  const boardW = w * 0.035;
  addBox(board, [boardW, 0.008, boardD * 0.94], [0, 0, 0], createPcbMaterial(), 'process-pcb');
  const chipMat = material('#1c2327', 0.22, 0.34);
  const pin1Mat = material('#dce4e6', 0.2, 0.3);
  const contactMat = material('#d7b25a', 0.82, 0.24);
  const smdCapMat = material('#b48a54', 0.2, 0.38);
  const shieldMat = material('#c4cdd0', 0.86, 0.22);

  // Keep exactly 3 process-pcb-component meshes (tested invariant) + pin-1 & SMD micro-details
  for (const z of [-boardD * 0.28, 0, boardD * 0.28]) {
    addBox(board, [boardW * 0.48, 0.012, boardD * 0.16], [0, 0.009, z], chipMat, 'process-pcb-component');
    addBox(board, [boardW * 0.09, 0.002, boardD * 0.03], [-boardW * 0.16, 0.016, z - boardD * 0.05], pin1Mat, 'process-pcb-pin1');
    for (const x of [-boardW * 0.34, boardW * 0.34]) {
      addBox(board, [boardW * 0.09, 0.003, boardD * 0.2], [x, 0.0055, z], contactMat, 'process-pcb-contact');
    }
  }
  // Micro SMD capacitors & silver oscillator between the main ICs
  for (const z of [-boardD * 0.14, boardD * 0.14]) {
    addBox(board, [boardW * 0.24, 0.006, boardD * 0.05], [-boardW * 0.12, 0.0065, z], smdCapMat, 'process-pcb-smd');
    addBox(board, [boardW * 0.18, 0.007, boardD * 0.055], [boardW * 0.18, 0.007, z], shieldMat, 'process-pcb-smd');
  }
}

function addPanelFasteners(group: THREE.Group, w: number, h: number, frontZ: number, role: string, radius = 0.007) {
  const fastenerMat = material('#9faab0', 0.72, 0.24);
  for (const x of [-w * 0.41, w * 0.41]) {
    for (const y of [h * 0.12, h * 0.34, h * 0.58, h * 0.87]) {
      addCylinder(group, radius, 0.009, [x, y, frontZ - 0.055], fastenerMat, role, 'z', 12);
    }
  }
}

function addFrame(group: THREE.Group, position: [number, number, number], size: [number, number], thickness: number, frameMaterial: THREE.Material, role: string) {
  const [x, y, z] = position;
  const [width, height] = size;
  addBox(group, [width, thickness, 0.018], [x, y + height / 2, z], frameMaterial, role);
  addBox(group, [width, thickness, 0.018], [x, y - height / 2, z], frameMaterial, role);
  addBox(group, [thickness, height, 0.018], [x - width / 2, y, z], frameMaterial, role);
  addBox(group, [thickness, height, 0.018], [x + width / 2, y, z], frameMaterial, role);
}

function material(color: string, metalness: number, roughness: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function addBox(group: THREE.Group, size: [number, number, number], position: [number, number, number], boxMaterial: THREE.Material, role: string): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), boxMaterial);
  mesh.position.set(...position);
  mesh.userData.visualRole = role;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addRoundedBox(group: THREE.Group, size: [number, number, number], position: [number, number, number], boxMaterial: THREE.Material, role: string, radius: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 2, radius), boxMaterial);
  mesh.position.set(...position);
  mesh.userData.visualRole = role;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCylinder(
  group: THREE.Group,
  radius: number,
  length: number,
  position: [number, number, number],
  cylinderMaterial: THREE.Material,
  role: string,
  axis: 'x' | 'y' | 'z',
  segments = 16,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, segments), cylinderMaterial);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...position);
  mesh.userData.visualRole = role;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
