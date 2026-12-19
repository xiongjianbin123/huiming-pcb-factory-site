import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { instrumentDisplayMaterial } from './instrumentDisplay.ts';
import { createPcbMaterial } from './machineWorkpieces.ts';

export function createClassic1008BodyGeometry(
  width: number,
  height: number,
  depth: number,
): RoundedBoxGeometry {
  return new RoundedBoxGeometry(width, height, depth, 4, Math.min(width, height, depth) * 0.035);
}

export function createClassic1008BodyMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#efeee9',
    metalness: 0.16,
    roughness: 0.32,
    clearcoat: 0.42,
    clearcoatRoughness: 0.32,
    envMapIntensity: 1.25,
  });
}

export function buildClassic1008DetailUpgrade(
  width: number,
  height: number,
  depth: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'classic1008:detail-upgrade';

  const frontZ = -depth / 2;
  const windowX = -width * 0.04;
  const windowY = height * 0.68;
  const windowW = width * 0.7;
  const windowH = height * 0.34;

  addFrontFascia(group, width, height, frontZ);
  addServiceDoors(group, width, height, frontZ);
  addLevelingFeet(group, width, height, depth);
  addSignalTowerTrim(group, width, height, depth);

  const chamberBack = addBox(
    group,
    [windowW * 0.94, windowH * 0.9, 0.025],
    [windowX, windowY, frontZ - 0.024],
    new THREE.MeshStandardMaterial({
      color: '#071820', emissive: '#0b2938', emissiveIntensity: 0.18, metalness: 0.2, roughness: 0.28,
    }),
  );
  chamberBack.name = 'classic1008:chamber-back';
  chamberBack.userData.visualRole = 'classic-chamber-back';

  const mechanismMat = new THREE.MeshStandardMaterial({
    color: '#b7c3c6', metalness: 0.76, roughness: 0.2,
  });
  const darkMechanismMat = new THREE.MeshStandardMaterial({
    color: '#2f4147', metalness: 0.52, roughness: 0.28,
  });
  const pcbBed = addBox(
    group,
    [windowW * 0.5, windowH * 0.11, 0.032],
    [windowX, windowY - windowH * 0.08, frontZ - 0.064],
    createPcbMaterial(),
  );
  const mechanismParts: THREE.Mesh[] = [
    addBox(group, [windowW * 0.77, 0.026, 0.035], [windowX, windowY + windowH * 0.22, frontZ - 0.052], mechanismMat),
    addBox(group, [windowW * 0.82, 0.022, 0.04], [windowX, windowY - windowH * 0.22, frontZ - 0.054], mechanismMat),
    addBox(group, [windowW * 0.2, windowH * 0.2, 0.055], [windowX, windowY + windowH * 0.06, frontZ - 0.06], darkMechanismMat),
    addBox(group, [0.035, windowH * 0.52, 0.04], [windowX - windowW * 0.34, windowY, frontZ - 0.05], mechanismMat),
    addBox(group, [0.035, windowH * 0.52, 0.04], [windowX + windowW * 0.34, windowY, frontZ - 0.05], mechanismMat),
    pcbBed,
  ];
  for (const part of mechanismParts) part.userData.visualRole = 'classic-chamber-mechanism';
  mechanismParts[0].userData.feature = 'blue-lit-print-chamber';

  // Stainless steel stencil clamp bars + precision PCB conveyor edge guide rollers + gold alignment strip
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e2bc5c', metalness: 0.9, roughness: 0.16 });
  for (const side of [-1, 1]) {
    const clamp = addBox(
      group,
      [windowW * 0.54, 0.011, 0.026],
      [windowX, windowY - windowH * 0.08 + side * windowH * 0.065, frontZ - 0.068],
      mechanismMat,
    );
    clamp.userData.visualRole = 'classic-stencil-clamp';
    for (let r = -2; r <= 2; r++) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 12), mechanismMat);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(windowX + r * windowW * 0.11, windowY - windowH * 0.08 + side * windowH * 0.072, frontZ - 0.076);
      roller.userData.visualRole = 'classic-pcb-guide-roller';
      group.add(roller);
    }
  }
  const padStrip = addBox(
    group,
    [windowW * 0.38, 0.004, 0.008],
    [windowX, windowY - windowH * 0.08, frontZ - 0.082],
    goldMat,
  );
  padStrip.userData.visualRole = 'classic-stencil-clamp';

  for (const y of [windowY - windowH * 0.19, windowY + windowH * 0.19]) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, windowW * 0.76, 18),
      mechanismMat,
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(windowX, y, frontZ - 0.07);
    rail.userData.visualRole = 'classic-cylindrical-rail';
    rail.castShadow = true;
    group.add(rail);
  }

  addGantryAssembly(group, windowX, windowY, windowW, windowH, frontZ);

  // Upper cool cleanroom LED chamber illumination bar + diffuser
  const topLed = addBox(
    group,
    [windowW * 0.82, 0.014, 0.02],
    [windowX, windowY + windowH * 0.37, frontZ - 0.072],
    new THREE.MeshStandardMaterial({
      color: '#dff6ff', emissive: '#6ad2f5', emissiveIntensity: 0.72, roughness: 0.2,
    }),
  );
  topLed.userData.visualRole = 'classic-chamber-led';

  const glass = addBox(
    group,
    [windowW * 0.98, windowH * 0.94, 0.016],
    [windowX, windowY, frontZ - 0.09],
    new THREE.MeshPhysicalMaterial({
      color: '#78b7cf', transparent: true, opacity: 0.46, roughness: 0.1,
      metalness: 0.04, clearcoat: 0.85, clearcoatRoughness: 0.1, depthWrite: false,
    }),
  );
  glass.name = 'classic1008:observation-glass';
  glass.userData.visualRole = 'classic-observation-glass';
  glass.userData.feature = 'front-observation-window';
  glass.renderOrder = 3;

  const reflectionMat = new THREE.MeshPhysicalMaterial({
    color: '#d9f4fb', transparent: true, opacity: 0.28, roughness: 0.08,
    metalness: 0, clearcoat: 1, depthWrite: false,
  });
  for (const [x, scale] of [[windowX - windowW * 0.23, 1], [windowX + windowW * 0.18, 0.7]] as const) {
    const reflection = addBox(
      group,
      [windowW * 0.025 * scale, windowH * 0.72, 0.006],
      [x, windowY, frontZ - 0.122],
      reflectionMat,
    );
    reflection.rotation.z = -0.12;
    reflection.userData.visualRole = 'classic-glass-reflection';
    reflection.renderOrder = 4;
  }

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#1d2528', metalness: 0.68, roughness: 0.26,
  });
  const frameZ = frontZ - 0.105;
  const frameThickness = 0.024;
  const gasketThickness = 0.008;
  const gasketMat = new THREE.MeshStandardMaterial({
    color: '#161c1f', metalness: 0.08, roughness: 0.78,
  });
  const gaskets = [
    addBox(group, [windowW + gasketThickness, gasketThickness, 0.018], [windowX, windowY + windowH * 0.465, frameZ - 0.018], gasketMat),
    addBox(group, [windowW + gasketThickness, gasketThickness, 0.018], [windowX, windowY - windowH * 0.465, frameZ - 0.018], gasketMat),
    addBox(group, [gasketThickness, windowH * 0.92, 0.018], [windowX - windowW * 0.485, windowY, frameZ - 0.018], gasketMat),
    addBox(group, [gasketThickness, windowH * 0.92, 0.018], [windowX + windowW * 0.485, windowY, frameZ - 0.018], gasketMat),
  ];
  for (const gasket of gaskets) gasket.userData.visualRole = 'classic-window-gasket';

  const frames = [
    addBox(group, [windowW + frameThickness, frameThickness, 0.04], [windowX, windowY + windowH / 2, frameZ], frameMat),
    addBox(group, [windowW + frameThickness, frameThickness, 0.04], [windowX, windowY - windowH / 2, frameZ], frameMat),
    addBox(group, [frameThickness, windowH, 0.04], [windowX - windowW / 2, windowY, frameZ], frameMat),
    addBox(group, [frameThickness, windowH, 0.04], [windowX + windowW / 2, windowY, frameZ], frameMat),
  ];
  for (const frame of frames) frame.userData.visualRole = 'classic-window-frame';

  // Hairline brushed-stainless outer accent strips along top & bottom of dark titanium window bezel
  const trimMat = new THREE.MeshStandardMaterial({ color: '#cbd4d6', metalness: 0.86, roughness: 0.18 });
  for (const sign of [-1, 1]) {
    const accent = addBox(group, [windowW + frameThickness, 0.004, 0.044], [windowX, windowY + sign * (windowH / 2 + 0.014), frameZ], trimMat);
    accent.userData.visualRole = 'classic-window-trim';
  }

  const glowStrip = addBox(
    group,
    [windowW * 0.78, 0.016, 0.022],
    [windowX, windowY - windowH * 0.36, frontZ - 0.115],
    new THREE.MeshStandardMaterial({
      color: '#6ec7eb', emissive: '#38a1cc', emissiveIntensity: 0.68, roughness: 0.2,
    }),
  );
  glowStrip.userData.visualRole = 'classic-chamber-mechanism';

  addDetailedMonitor(group, width, height, depth);
  return group;
}

function addFrontFascia(group: THREE.Group, width: number, height: number, frontZ: number) {
  const fasciaMat = createClassic1008BodyMaterial();
  const shadowMat = new THREE.MeshStandardMaterial({
    color: '#4e5c61', metalness: 0.4, roughness: 0.36,
  });

  const topCap = addRoundedBox(
    group,
    [width * 0.96, height * 0.115, 0.052],
    [0, height * 0.93, frontZ - 0.035],
    fasciaMat,
    0.035,
  );
  topCap.userData.visualRole = 'classic-rounded-fascia';

  for (const x of [-width * 0.445, width * 0.445]) {
    addRoundedBox(
      group,
      [width * 0.075, height * 0.78, 0.048],
      [x, height * 0.51, frontZ - 0.032],
      fasciaMat,
      0.025,
    );
  }

  addBox(
    group,
    [width * 0.82, 0.016, 0.026],
    [0, height * 0.455, frontZ - 0.067],
    shadowMat,
  );
}

function addServiceDoors(group: THREE.Group, width: number, height: number, frontZ: number) {
  const doorMat = createClassic1008BodyMaterial();
  const hardwareMat = new THREE.MeshStandardMaterial({
    color: '#1d2528', metalness: 0.66, roughness: 0.26,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd4d6', metalness: 0.86, roughness: 0.18,
  });
  const doorY = height * 0.245;
  const doorW = width * 0.39;
  const doorH = height * 0.33;

  // Dark anodized recessed toe-kick skirt framing the base
  const plinth = addBox(
    group,
    [width * 0.94, 0.042, 0.022],
    [0, 0.046, frontZ - 0.024],
    hardwareMat,
  );
  plinth.userData.visualRole = 'classic-base-plinth';

  for (const side of [-1, 1]) {
    const door = addRoundedBox(
      group,
      [doorW, doorH, 0.032],
      [side * width * 0.205, doorY, frontZ - 0.052],
      doorMat,
      0.018,
    );
    door.userData.visualRole = 'classic-service-door';
    door.userData.feature = 'lower-service-doors';

    const handle = addRoundedBox(
      group,
      [0.03, doorH * 0.34, 0.026],
      [side * width * 0.055, doorY, frontZ - 0.084],
      hardwareMat,
      0.009,
    );
    handle.userData.visualRole = 'classic-door-handle';

    // Quarter-turn machined chrome key-lock cylinder above each handle
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.01, 16), chromeMat);
    lock.rotation.x = Math.PI / 2;
    lock.position.set(side * width * 0.055, doorY + doorH * 0.26, frontZ - 0.074);
    lock.userData.visualRole = 'classic-door-lock';
    group.add(lock);

    for (const y of [doorY - doorH * 0.3, doorY + doorH * 0.3]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 14), hardwareMat);
      hinge.position.set(side * width * 0.385, y, frontZ - 0.075);
      hinge.userData.visualRole = 'classic-door-hinge';
      hinge.castShadow = true;
      group.add(hinge);
    }

    for (const xOffset of [-doorW * 0.4, doorW * 0.4]) {
      for (const yOffset of [-doorH * 0.41, doorH * 0.41]) {
        const fastener = new THREE.Mesh(
          new THREE.CylinderGeometry(0.007, 0.007, 0.008, 12),
          chromeMat,
        );
        fastener.rotation.x = Math.PI / 2;
        fastener.position.set(side * width * 0.205 + xOffset, doorY + yOffset, frontZ - 0.074);
        fastener.userData.visualRole = 'classic-panel-fastener';
        group.add(fastener);
      }
    }
  }

  // Recessed louver plenum backing behind the ventilation slots
  const ventBacking = addBox(
    group,
    [width * 0.13, doorH * 0.56, 0.008],
    [-width * 0.265, doorY - doorH * 0.01, frontZ - 0.072],
    new THREE.MeshStandardMaterial({ color: '#1c2326', metalness: 0.2, roughness: 0.72 }),
  );
  ventBacking.userData.visualRole = 'classic-vent-plenum';

  for (let index = 0; index < 7; index++) {
    const vent = addRoundedBox(
      group,
      [width * 0.115, 0.009, 0.016],
      [-width * 0.265, doorY - doorH * 0.22 + index * 0.024, frontZ - 0.078],
      hardwareMat,
      0.004,
    );
    vent.userData.visualRole = 'classic-vent-slot';
  }
}

function addLevelingFeet(group: THREE.Group, width: number, height: number, depth: number) {
  const footMat = new THREE.MeshStandardMaterial({
    color: '#202628', metalness: 0.46, roughness: 0.42,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: '#b6c0c2', metalness: 0.75, roughness: 0.24,
  });
  for (const x of [-width * 0.39, width * 0.39]) {
    for (const z of [-depth * 0.47, depth * 0.47]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, height * 0.035, 14), collarMat);
      stem.position.set(x, height * 0.018, z);
      stem.userData.visualRole = 'classic-leveling-foot';
      stem.castShadow = true;
      group.add(stem);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.012, 18), footMat);
      pad.position.set(x, 0.006, z);
      pad.castShadow = true;
      group.add(pad);
    }
  }
}

function addSignalTowerTrim(group: THREE.Group, width: number, height: number, depth: number) {
  if (height < 1.4 || width < 1.1) return;
  const towerX = width / 2 - 0.12;
  const towerZ = depth / 2 - 0.1;
  const titanium = new THREE.MeshStandardMaterial({ color: '#1d2528', metalness: 0.72, roughness: 0.24 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cfd8da', metalness: 0.88, roughness: 0.16 });
  const jewelTints = ['#c82828', '#d49b1a', '#18a865'];

  // Dark anodized titanium spacer rings replacing pale stock collars
  for (let i = 0; i <= 3; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0368, 0.0368, 0.008, 28), titanium);
    ring.position.set(towerX, height + 0.274 + i * 0.058, towerZ);
    ring.userData.visualRole = 'signal-tower-spacer';
    group.add(ring);
  }
  // Machined pole base bezel collar
  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.018, 22), titanium);
  baseCollar.position.set(towerX, height + 0.024, towerZ);
  baseCollar.userData.visualRole = 'signal-tower-base';
  group.add(baseCollar);

  // Luxury translucent fluted optical polycarbonate domes
  for (let i = 0; i < 3; i++) {
    const y = height + 0.3 + (2 - i) * 0.058;
    const domeMat = new THREE.MeshPhysicalMaterial({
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
    });
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0355, 0.0355, 0.049, 28, 1, true), domeMat);
    shell.position.set(towerX, y, towerZ);
    shell.userData.visualRole = 'signal-tower-lens';
    group.add(shell);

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
  crownBase.position.set(towerX, height + 0.453, towerZ);
  crownBase.userData.visualRole = 'signal-tower-cap';
  group.add(crownBase);
  const crownDome = new THREE.Mesh(new THREE.SphereGeometry(0.0335, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), chrome);
  crownDome.position.set(towerX, height + 0.454, towerZ);
  crownDome.scale.y = 0.55;
  crownDome.userData.visualRole = 'signal-tower-cap';
  group.add(crownDome);
}

function addGantryAssembly(
  group: THREE.Group,
  windowX: number,
  windowY: number,
  windowW: number,
  windowH: number,
  frontZ: number,
) {
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#c2cccd', metalness: 0.8, roughness: 0.18,
  });
  const toolMat = new THREE.MeshStandardMaterial({
    color: '#46565b', metalness: 0.52, roughness: 0.28,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#dce3e1', metalness: 0.86, roughness: 0.14,
  });
  const lensRingMat = new THREE.MeshStandardMaterial({
    color: '#1b272c', metalness: 0.55, roughness: 0.22,
  });
  const visionLedMat = new THREE.MeshStandardMaterial({
    color: '#67e0ff', emissive: '#3ac8f0', emissiveIntensity: 0.65, roughness: 0.2,
  });

  const beamY = windowY + windowH * 0.15;
  const carriageX = windowX + windowW * 0.08;
  const gantryParts = [
    addRoundedBox(group, [windowW * 0.68, 0.034, 0.046], [windowX, beamY, frontZ - 0.082], steelMat, 0.008),
    addRoundedBox(group, [windowW * 0.14, windowH * 0.13, 0.056], [carriageX, beamY - windowH * 0.04, frontZ - 0.094], toolMat, 0.009),
    addRoundedBox(group, [windowW * 0.05, windowH * 0.18, 0.05], [carriageX, beamY - windowH * 0.14, frontZ - 0.096], toolMat, 0.007),
  ];
  for (const part of gantryParts) part.userData.visualRole = 'classic-gantry-carriage';

  // Twin pneumatic squeegee pressure cylinders with micrometer adjustment knobs + linear guide blocks + coaxial optical ring-light
  const titaniumMat = new THREE.MeshStandardMaterial({ color: '#1d2528', metalness: 0.7, roughness: 0.24 });
  for (const dx of [-windowW * 0.045, windowW * 0.045]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, windowH * 0.11, 16), steelMat);
    cyl.position.set(carriageX + dx, beamY + windowH * 0.05, frontZ - 0.096);
    cyl.userData.visualRole = 'classic-pneumatic-cylinder';
    group.add(cyl);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16), titaniumMat);
    knob.position.set(carriageX + dx, beamY + windowH * 0.112, frontZ - 0.096);
    knob.userData.visualRole = 'classic-squeegee-micrometer';
    group.add(knob);
  }
  for (const bx of [-windowW * 0.22, windowW * 0.22]) {
    const block = addRoundedBox(group, [0.036, 0.028, 0.034], [windowX + bx, windowY + windowH * 0.19, frontZ - 0.07], titaniumMat, 0.004);
    block.userData.visualRole = 'classic-rail-guide-block';
  }
  const camRing = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 18), lensRingMat);
  camRing.rotation.x = Math.PI / 2;
  camRing.position.set(carriageX - windowW * 0.1, beamY - windowH * 0.08, frontZ - 0.098);
  camRing.userData.visualRole = 'classic-vision-camera';
  group.add(camRing);
  const camGlow = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 8, 22), visionLedMat);
  camGlow.position.set(carriageX - windowW * 0.1, beamY - windowH * 0.08, frontZ - 0.108);
  camGlow.userData.visualRole = 'classic-vision-camera';
  group.add(camGlow);
  const camOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.02, 0.0024, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#34d399', emissive: '#10b981', emissiveIntensity: 0.55, roughness: 0.2 }),
  );
  camOuterRing.position.set(carriageX - windowW * 0.1, beamY - windowH * 0.08, frontZ - 0.106);
  camOuterRing.userData.visualRole = 'classic-metrology-ring-light';
  group.add(camOuterRing);

  for (const offset of [-0.04, 0.04]) {
    const blade = addBox(
      group,
      [windowW * 0.31, 0.012, 0.024],
      [carriageX, windowY - windowH * 0.12 + offset, frontZ - 0.108],
      bladeMat,
    );
    blade.rotation.z = offset > 0 ? -0.08 : 0.08;
    blade.userData.visualRole = 'classic-squeegee-blade';
  }

  for (let index = 0; index < 8; index++) {
    const link = addRoundedBox(
      group,
      [windowW * 0.045, 0.018, 0.02],
      [windowX - windowW * 0.29 + index * windowW * 0.052, beamY + windowH * 0.08, frontZ - 0.096],
      toolMat,
      0.004,
    );
    link.userData.visualRole = 'classic-cable-chain';
  }
}

function addDetailedMonitor(group: THREE.Group, width: number, height: number, depth: number) {
  const monitorW = width * 0.34;
  const monitorH = height * 0.25;
  const x = width / 2 + 0.18;
  const y = height * 0.72;
  const z = -depth / 2 - 0.18;

  const housing = addBox(
    group,
    [monitorW, monitorH, 0.075],
    [x, y, z],
    new THREE.MeshStandardMaterial({ color: '#1d2528', metalness: 0.62, roughness: 0.26 }),
  );
  housing.userData.feature = 'side-mounted-monitor';

  const screen = addBox(
    group,
    [monitorW * 0.86, monitorH * 0.78, 0.014],
    [x, y, z - 0.045],
    new THREE.MeshStandardMaterial({
      color: '#0e252e', emissive: '#164250', emissiveIntensity: 0.2, roughness: 0.16,
    }),
  );
  screen.userData.isScreenDisplay = false;
  screen.userData.visualRole = 'classic-screen-surface';

  // High-resolution procedural Classic1008 HMI (fiducial reticle & squeegee pressure readout)
  const hmiPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(monitorW * 0.86, monitorH * 0.78),
    instrumentDisplayMaterial('printer'),
  );
  hmiPlane.rotation.y = Math.PI;
  hmiPlane.position.set(x, y, z - 0.053);
  hmiPlane.userData.visualRole = 'classic-screen-textured-ui';
  group.add(hmiPlane);

  // Subtle tactile softkey indicator bars along lower bezel (keeps classic-screen-ui >= 6 without blocking HMI)
  const uiBlue = new THREE.MeshStandardMaterial({
    color: '#6ec4e0', emissive: '#3896b5', emissiveIntensity: 0.36, roughness: 0.22,
  });
  const uiPale = new THREE.MeshStandardMaterial({
    color: '#a8ccd4', emissive: '#5d919e', emissiveIntensity: 0.18, roughness: 0.28,
  });
  const bezelZ = z - 0.054;
  const softkeyY = y - monitorH * 0.43;
  const uiParts = [
    addBox(group, [monitorW * 0.11, monitorH * 0.022, 0.005], [x - monitorW * 0.33, softkeyY, bezelZ], uiBlue),
    addBox(group, [monitorW * 0.11, monitorH * 0.022, 0.005], [x - monitorW * 0.20, softkeyY, bezelZ], uiPale),
    addBox(group, [monitorW * 0.11, monitorH * 0.022, 0.005], [x - monitorW * 0.07, softkeyY, bezelZ], uiPale),
    addBox(group, [monitorW * 0.11, monitorH * 0.022, 0.005], [x + monitorW * 0.06, softkeyY, bezelZ], uiPale),
    addBox(group, [monitorW * 0.11, monitorH * 0.022, 0.005], [x + monitorW * 0.19, softkeyY, bezelZ], uiBlue),
    addBox(group, [monitorW * 0.11, monitorH * 0.022, 0.005], [x + monitorW * 0.32, softkeyY, bezelZ], uiPale),
  ];
  for (const part of uiParts) part.userData.visualRole = 'classic-screen-ui';

  const statusIndicator = addBox(
    group,
    [monitorW * 0.045, monitorH * 0.045, 0.009],
    [x + monitorW * 0.36, y + monitorH * 0.33, bezelZ - 0.002],
    new THREE.MeshStandardMaterial({
      color: '#35b67b', emissive: '#22a868', emissiveIntensity: 0.5, roughness: 0.2,
    }),
  );
  statusIndicator.userData.isScreenDisplay = true;
  statusIndicator.userData.visualRole = 'classic-screen-status-indicator';
  group.userData.screenDisplay = statusIndicator;

  const keyboard = addBox(
    group,
    [monitorW * 0.92, 0.025, 0.17],
    [x, y - monitorH * 0.68, z + 0.025],
    new THREE.MeshStandardMaterial({ color: '#616b6e', metalness: 0.42, roughness: 0.38 }),
  );
  keyboard.rotation.x = -0.12;

  const keyMat = new THREE.MeshStandardMaterial({ color: '#2b3436', metalness: 0.22, roughness: 0.48 });
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 5; column++) {
      const key = addRoundedBox(
        group,
        [monitorW * 0.115, 0.012, 0.022],
        [x + (column - 2) * monitorW * 0.145, y - monitorH * 0.635, z - 0.025 + row * 0.04],
        keyMat,
        0.004,
      );
      key.userData.visualRole = 'classic-keyboard-key';
      key.rotation.x = -0.12;
    }
  }

  // Tactile yellow E-stop shroud + protective ring + red mushroom actuator
  const eStopX = x + monitorW * 0.38;
  const eStopY = y - monitorH * 0.5;
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#e5b82e', metalness: 0.14, roughness: 0.32 });
  const emergencyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 22), yellowMat);
  emergencyBase.rotation.x = Math.PI / 2;
  emergencyBase.position.set(eStopX, eStopY, z - 0.055);
  emergencyBase.castShadow = true;
  group.add(emergencyBase);

  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 0.022, 22, 1, true, Math.PI * 0.18, Math.PI * 1.64),
    yellowMat,
  );
  shroud.rotation.x = Math.PI / 2;
  shroud.position.set(eStopX, eStopY, z - 0.072);
  shroud.userData.visualRole = 'classic-estop-shroud';
  group.add(shroud);

  const emergencyStop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.029, 0.026, 22),
    new THREE.MeshStandardMaterial({ color: '#c9362d', metalness: 0.12, roughness: 0.26 }),
  );
  emergencyStop.rotation.x = Math.PI / 2;
  emergencyStop.position.set(eStopX, eStopY, z - 0.076);
  emergencyStop.userData.visualRole = 'classic-emergency-stop';
  emergencyStop.castShadow = true;
  group.add(emergencyStop);

  const armMat = new THREE.MeshStandardMaterial({ color: '#94a0a3', metalness: 0.62, roughness: 0.28 });
  addBox(group, [width * 0.22, 0.035, 0.035], [width / 2 + 0.06, y - height * 0.2, -depth / 2 - 0.08], armMat);
  const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.045, 20), armMat);
  joint.rotation.x = Math.PI / 2;
  joint.position.set(width / 2 + 0.12, y - height * 0.2, -depth / 2 - 0.08);
  group.add(joint);
}

function addRoundedBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
  radius: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 3, radius), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
