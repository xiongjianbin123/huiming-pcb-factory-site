import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const expectedHeroIds = [
  'SZ-PROD-002',
  'SZ-PROD-004',
  'SZ-PROD-007',
  'SZ-PROD-019',
  'SZ-PROD-009',
  'SZ-PROD-012',
  'SZ-PROD-023',
  'SZ-PROD-031',
  'SZ-INSP-061',
  'SZ-INSP-066',
];

test('hero equipment register follows the approved ten-machine order', async () => {
  const { HERO_EQUIPMENT, getEquipmentEvidence } = await import('../src/showroom/equipmentEvidence.ts');

  assert.deepEqual(HERO_EQUIPMENT.map(({ equipmentId }) => equipmentId), expectedHeroIds);
  assert.equal(new Set(HERO_EQUIPMENT.map(({ equipmentId }) => equipmentId)).size, 10);
  assert.equal(getEquipmentEvidence('SZ-PROD-004')?.matchLevel, 'exact');
  assert.equal(getEquipmentEvidence('SZ-PROD-019')?.matchLevel, 'type');
  assert.equal(getEquipmentEvidence('SZ-PROD-001'), null);
});

test('hero equipment evidence is public, traceable and explicit about substitutes', async () => {
  const { HERO_EQUIPMENT } = await import('../src/showroom/equipmentEvidence.ts');

  for (const item of HERO_EQUIPMENT) {
    assert.match(item.sourceUrl, /^https:\/\//);
    assert.ok(item.sourceName.length >= 2);
    assert.ok(item.modelingBasis.length >= 8);
    assert.ok(['exact', 'series', 'type'].includes(item.matchLevel));
    assert.ok(['ready', 'review', 'needs-photos'].includes(item.status));
  }

  const substitutes = HERO_EQUIPMENT.filter(({ matchLevel }) => matchLevel === 'type');
  assert.ok(substitutes.length >= 4);
  assert.ok(substitutes.every(({ publicLabel }) => publicLabel.includes('示意')));

  const payload = JSON.stringify(HERO_EQUIPMENT);
  for (const restricted of ['/Users/', 'reference-pdfs', '采购', '合同', 'Bearer ']) {
    assert.equal(payload.includes(restricted), false, `public evidence contains ${restricted}`);
  }
});

test('core procedural machines declare recognizable visual profiles', async () => {
  const { getEquipmentVisualProfile } = await import('../src/three/equipmentVisualProfiles.ts');

  const expectedProfiles = {
    'SZ-PROD-002': ['front-observation-window', 'blue-lit-print-chamber', 'side-mounted-monitor', 'board-pass-through', 'lower-service-doors'],
    'SZ-PROD-004': ['dark-front-window', 'front-feeder-bank', 'side-mounted-monitor', 'feeder-reels'],
    'SZ-PROD-007': ['nine-zone-low-profile-body', 'end-control-console', 'board-pass-through'],
    'SZ-PROD-019': ['inline-inspection-window', 'side-mounted-monitor', 'board-pass-through'],
    'SZ-PROD-009': ['aoi-inspection-window', 'front-service-doors', 'side-mounted-monitor', 'board-pass-through'],
    'SZ-PROD-012': ['wave-process-sections', 'inspection-window', 'end-control-console', 'board-pass-through'],
    'SZ-PROD-023': ['loader-module', 'coating-module', 'curing-module', 'unloader-module'],
    'SZ-PROD-031': ['shielded-door', 'xray-warning', 'side-control-console'],
    'SZ-INSP-061': ['cmw-front-panel', 'rf-connectors', 'rack-handles'],
    'SZ-INSP-066': ['environment-window', 'door-latch', 'temperature-controller', 'lower-machine-bay'],
  };

  for (const [id, features] of Object.entries(expectedProfiles)) {
    assert.deepEqual(getEquipmentVisualProfile(id)?.features, features, id);
  }

  assert.equal(getEquipmentVisualProfile('SZ-PROD-007').heatedZones, 9);
  assert.equal(getEquipmentVisualProfile('SZ-PROD-007').axis, 'x');
  assert.equal(getEquipmentVisualProfile('SZ-PROD-001'), null);
});

test('every declared core SMT feature is tagged by the mesh builder', async () => {
  const { getEquipmentVisualProfile } = await import('../src/three/equipmentVisualProfiles.ts');
  const source = await Promise.all([
    readFile(new URL('../src/three/factoryMeshes.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/three/classic1008Details.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/three/heroEquipmentPrecision.ts', import.meta.url), 'utf8'),
  ]).then((parts) => parts.join('\n'));

  for (const id of [
    'SZ-PROD-002', 'SZ-PROD-004', 'SZ-PROD-007', 'SZ-PROD-019', 'SZ-PROD-009',
    'SZ-PROD-012', 'SZ-PROD-023', 'SZ-PROD-031', 'SZ-INSP-061', 'SZ-INSP-066',
  ]) {
    for (const feature of getEquipmentVisualProfile(id).features) {
      assert.ok(source.includes(`'${feature}'`), `${id} is missing ${feature}`);
    }
  }
});

test('Classic1008 builds a layered chamber and populated industrial display', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  const glass = objects.find(({ userData }) => userData.visualRole === 'classic-observation-glass');
  assert.ok(glass, 'observation glass is a distinct layer');
  assert.equal(glass.material.transparent, true);
  assert.ok(glass.material.opacity >= 0.35 && glass.material.opacity <= 0.75,
    'glass remains transparent enough to reveal the chamber');

  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-window-frame').length >= 4,
    'window has a complete raised frame');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-chamber-mechanism').length >= 4,
    'print chamber contains rails, conveyor and print-head details');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-screen-ui').length >= 6,
    'operator display contains a structured industrial interface');
});

test('Classic1008 front fascia reads as assembled sheet metal instead of a plain box', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  const fascia = objects.find(({ userData }) => userData.visualRole === 'classic-rounded-fascia');
  assert.ok(fascia, 'front shell has a rounded raised fascia');
  assert.ok(fascia.geometry.attributes.position.count > 24,
    'fascia silhouette contains rounded geometry instead of a six-face box');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'classic-service-door').length, 2,
    'lower cabinet has two inset service doors');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-door-hinge').length >= 4,
    'service doors have visible hinge hardware');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'classic-door-handle').length, 2,
    'service doors have separate recessed handles');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-glass-reflection').length >= 2,
    'observation glass has restrained reflection strips');
});

test('Classic1008 status animation targets a small indicator instead of tinting the whole HMI', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  const screen = objects.find(({ userData }) => userData.visualRole === 'classic-screen-surface');
  const indicator = objects.find(({ userData }) => userData.visualRole === 'classic-screen-status-indicator');
  assert.ok(screen && indicator, 'HMI has separate screen and status indicator meshes');
  assert.equal(model.userData.screenDisplay, indicator,
    'runtime status animation is registered on the indicator only');
  assert.notEqual(screen, model.userData.screenDisplay,
    'runtime animation cannot recolor the full interface surface');

  screen.geometry.computeBoundingBox();
  indicator.geometry.computeBoundingBox();
  const screenArea = (screen.geometry.boundingBox.max.x - screen.geometry.boundingBox.min.x)
    * (screen.geometry.boundingBox.max.y - screen.geometry.boundingBox.min.y);
  const indicatorArea = (indicator.geometry.boundingBox.max.x - indicator.geometry.boundingBox.min.x)
    * (indicator.geometry.boundingBox.max.y - indicator.geometry.boundingBox.min.y);
  assert.ok(indicatorArea < screenArea * 0.03,
    'animated status area stays below three percent of the screen surface');
});

test('Classic1008 operator station includes recognizable physical controls', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  assert.ok(objects.some(({ userData }) => userData.visualRole === 'classic-emergency-stop'),
    'operator station has a separate red emergency-stop control');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-keyboard-key').length >= 10,
    'keyboard tray contains individual key groups');
});

test('Classic1008 chamber uses slim framing and cylindrical machine rails', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  const sideFrames = objects.filter(({ userData, geometry }) => {
    if (userData.visualRole !== 'classic-window-frame') return false;
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    return box.max.y - box.min.y > box.max.x - box.min.x;
  });
  assert.ok(sideFrames.every(({ geometry }) => geometry.boundingBox.max.x - geometry.boundingBox.min.x < 0.03),
    'vertical window framing remains below 30 mm on the 1.14 m machine');

  const chamberBack = objects.find(({ userData }) => userData.visualRole === 'classic-chamber-back');
  assert.ok(chamberBack, 'deep chamber backing is a distinct visual layer');
  const { r, g, b } = chamberBack.material.color;
  assert.ok(0.2126 * r + 0.7152 * g + 0.0722 * b < 0.16,
    'chamber backing stays dark enough to preserve depth');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-cylindrical-rail').length >= 2,
    'print mechanism includes round linear rails instead of only rectangular bars');
});

test('Classic1008 body uses a clear-coated sheet-metal material', async () => {
  const { createClassic1008BodyMaterial } = await import('../src/three/classic1008Details.ts');
  const material = createClassic1008BodyMaterial();

  assert.equal(material.isMeshPhysicalMaterial, true,
    'body material supports a physical clear-coat layer');
  assert.ok(material.clearcoat >= 0.3,
    'painted sheet metal keeps a restrained clear-coat highlight');
  assert.ok(material.roughness >= 0.28 && material.roughness <= 0.42,
    'body remains satin rather than plastic-glossy or chalk-flat');
  assert.ok(material.envMapIntensity >= 1,
    'body receives enough environment response to reveal curved edges');
});

test('Classic1008 exterior includes production-machine micro hardware', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-window-gasket').length >= 4,
    'observation window has a continuous dark rubber gasket');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-panel-fastener').length >= 8,
    'front panels expose restrained screw and fastener details');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-vent-slot').length >= 6,
    'cabinet includes a regular ventilation louver bank');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'classic-leveling-foot').length, 4,
    'machine stands on four distinct adjustable feet');
});

test('Classic1008 print chamber contains a recognizable gantry and squeegee head', async () => {
  const { buildClassic1008DetailUpgrade } = await import('../src/three/classic1008Details.ts');
  const model = buildClassic1008DetailUpgrade(1.14, 1.505, 1.36);
  const objects = [];
  model.traverse((object) => objects.push(object));

  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'classic-gantry-carriage').length >= 3,
    'gantry has a beam, carriage and vertical tool mount');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'classic-squeegee-blade').length, 2,
    'print head exposes the paired squeegee blade assembly');
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'classic-cable-chain'),
    'moving print head includes its cable carrier');
});

test('remaining hero machines use restrained clear-coated body materials', async () => {
  const { createHeroEquipmentBodyMaterial } = await import('../src/three/heroEquipmentPrecision.ts');
  const ids = [
    'SZ-PROD-004', 'SZ-PROD-007', 'SZ-PROD-019', 'SZ-PROD-009', 'SZ-PROD-012',
    'SZ-PROD-023', 'SZ-PROD-031', 'SZ-INSP-061', 'SZ-INSP-066',
  ];

  for (const id of ids) {
    const material = createHeroEquipmentBodyMaterial(id);
    assert.equal(material.isMeshPhysicalMaterial, true, `${id} uses a physical painted-metal material`);
    assert.ok(material.clearcoat >= 0.22 && material.clearcoat <= 0.5,
      `${id} keeps a restrained painted-metal clear coat`);
    assert.ok(material.roughness >= 0.3 && material.roughness <= 0.5,
      `${id} avoids toy-like gloss and flat chalk shading`);
  }
});

test('remaining hero machines use rounded equipment enclosures', async () => {
  const { createHeroEquipmentBodyGeometry } = await import('../src/three/heroEquipmentPrecision.ts');
  for (const id of [
    'SZ-PROD-004', 'SZ-PROD-007', 'SZ-PROD-019', 'SZ-PROD-009', 'SZ-PROD-012',
    'SZ-PROD-023', 'SZ-PROD-031', 'SZ-INSP-061', 'SZ-INSP-066',
  ]) {
    const geometry = createHeroEquipmentBodyGeometry(id, 1.2, 1.5, 1.4);
    assert.ok(geometry.attributes.position.count > 24,
      `${id} enclosure has beveled geometry instead of six flat faces`);
  }
});

test('shared hero HMI keeps runtime status on a small indicator', async () => {
  const { buildHeroMonitorDisplay } = await import('../src/three/heroEquipmentPrecision.ts');
  const monitor = buildHeroMonitorDisplay([0.7, 1.1, -0.9], [0.34, 0.28]);
  const objects = [];
  monitor.traverse((object) => objects.push(object));
  const screen = objects.find(({ userData }) => userData.visualRole === 'hero-screen-surface');
  const indicator = objects.find(({ userData }) => userData.visualRole === 'hero-screen-status-indicator');

  assert.ok(screen && indicator, 'HMI separates its interface surface from runtime status');
  assert.equal(monitor.userData.screenDisplay, indicator,
    'runtime animation is registered on the small indicator only');
  assert.notEqual(monitor.userData.screenDisplay, screen,
    'runtime animation cannot tint the whole operator interface');
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'hero-screen-textured-ui'),
    'HMI contains the detailed demonstration interface independent of its status lamp');
});

test('YS12 precision layer exposes transparent glass over its internal head', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-004', 1.254, 1.445, 1.44);
  const objects = [];
  model.traverse((object) => objects.push(object));
  const glass = objects.find(({ userData }) => userData.visualRole === 'ys12-window-glass');

  assert.ok(glass, 'YS12 has a separate observation-glass layer');
  assert.equal(glass.material.transparent, true);
  assert.ok(glass.material.opacity >= 0.25 && glass.material.opacity <= 0.55,
    'glass reveals the placement head while retaining a tinted surface');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'ys12-service-panel').length, 2,
    'YS12 lower body has two distinct service panels');
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'ys12-board-bed'),
    'placement head is visually grounded over a PCB work bed');
});

test('YS12 precision layer exposes the operator-side feeder workflow', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-004', 1.254, 1.445, 1.44);
  const objects = [];
  model.traverse((object) => objects.push(object));

  const reels = objects.filter(({ userData }) => userData.visualRole === 'ys12-feeder-reel');
  assert.ok(reels.length >= 6, 'YS12 has a populated bank of external component reels');
  assert.ok(reels.every(({ geometry }) => geometry.type === 'CylinderGeometry'));
  assert.ok(reels.every(({ position }) => position.z < -0.72), 'reels sit in front of the machine body');
  assert.ok(reels.every(({ position }) => position.z > -1.2),
    'reels stay close enough to the cabinet for the complete machine to remain in frame');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'ys12-feeder-rail').length >= 2,
    'feeders are visually supported by separate rails');
  assert.ok(objects.some(({ userData }) => userData.visualRole === 'ys12-emergency-stop'),
    'operator side includes a recognizable emergency stop');
});

test('HELLER end cooling cabinets remain readable instead of becoming black voids', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-007', 4.65, 1.6, 1.52);
  const cabinets = [];
  model.traverse((object) => {
    if (object.userData.visualRole === 'heller-cooling-cabinet') cabinets.push(object);
  });

  assert.equal(cabinets.length, 2);
  assert.ok(cabinets.every(({ material }) => material.color.r + material.color.g + material.color.b > 0.25),
    'cooling cabinets use visible industrial graphite rather than near-black material');
});

test('HELLER precision layer reads as a nine-zone reflow oven from the front', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-007', 4.65, 1.6, 1.52);
  const objects = [];
  model.traverse((object) => objects.push(object));

  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'heller-zone-door').length, 9,
    'each heating zone has a separate front service door');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'heller-zone-badge').length, 9,
    'the front fascia keeps the nine-zone rhythm readable');
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'heller-conveyor-rail').length >= 2,
    'the long furnace is grounded by visible conveyor rails');
  const console = objects.find(({ userData }) => userData.visualRole === 'heller-operator-console');
  assert.ok(console, 'the line has a distinct end operator console');
  assert.equal(console.userData.feature, 'end-control-console');
  assert.equal(objects.filter(({ userData }) => userData.visualRole === 'heller-exhaust-stack').length, 2,
    'two full exhaust stacks rise above their roof flanges');
});

test('SPI and AOI observation windows reveal a grounded inspection stage', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const equipment = [
    ['SZ-PROD-019', [1.25, 1.5, 1.25], 'spi'],
    ['SZ-PROD-009', [1.1, 1.5, 1.3], 'aoi'],
  ];

  for (const [id, size, prefix] of equipment) {
    const model = buildHeroEquipmentPrecisionUpgrade(id, ...size);
    const objects = [];
    model.traverse((object) => objects.push(object));
    const glass = objects.find(({ userData }) => userData.visualRole === `${prefix}-window-glass`);

    assert.ok(glass, `${prefix.toUpperCase()} has a separate observation-glass layer`);
    assert.equal(glass.material.transparent, true);
    assert.ok(glass.material.opacity >= 0.2 && glass.material.opacity <= 0.45,
      `${prefix.toUpperCase()} glass remains translucent enough to reveal inspection hardware`);
    assert.ok(objects.some(({ userData }) => userData.visualRole === `${prefix}-scan-rail`),
      `${prefix.toUpperCase()} inspection head is visually attached to a scan rail`);
    assert.ok(objects.some(({ userData }) => userData.visualRole === `${prefix}-board-bed`),
      `${prefix.toUpperCase()} inspection head is grounded over a PCB work bed`);
  }
});

test('wave and coating lines expose process hardware instead of flat cabinet faces', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const wave = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-012', 3.5, 1.5, 1.2);
  const coating = buildHeroEquipmentPrecisionUpgrade('SZ-PROD-023', 4.5, 0.8, 1.5);
  const roles = (model) => {
    const values = [];
    model.traverse(({ userData }) => {
      if (userData.visualRole) values.push(userData.visualRole);
    });
    return values;
  };

  const waveObjects = [];
  wave.traverse((object) => waveObjects.push(object));
  const waveRoles = roles(wave);
  assert.ok(waveRoles.includes('wave-top-lid'));
  assert.ok(waveRoles.includes('wave-lid-handle'));
  assert.ok(waveObjects
    .filter(({ userData }) => userData.visualRole === 'wave-top-lid')
    .every(({ position }) => position.y > 1.5),
  'wave process lids sit on the roof instead of being buried inside the enclosure');

  const coatingObjects = [];
  coating.traverse((object) => coatingObjects.push(object));
  const glass = coatingObjects.find(({ userData }) => userData.visualRole === 'coating-window-glass');
  assert.ok(glass, 'coating module has a separate observation-glass layer');
  assert.equal(glass.material.transparent, true);
  assert.ok(coatingObjects.some(({ userData }) => userData.visualRole === 'coating-board-bed'),
    'coating nozzles are grounded over a board work bed');
});

test('CMW100 front panel includes instrument identity and service interfaces', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-INSP-061', 0.5, 0.6, 1.7);
  const roles = [];
  model.traverse(({ userData }) => {
    if (userData.visualRole) roles.push(userData.visualRole);
  });

  assert.ok(roles.includes('cmw-identity-strip'));
  assert.ok(roles.filter((role) => role === 'cmw-service-port').length >= 2);
  assert.ok(roles.filter((role) => role === 'cmw-foot').length >= 2);
});

test('environment chamber exposes a controller and racked space behind glass', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const model = buildHeroEquipmentPrecisionUpgrade('SZ-INSP-066', 1.2, 1.7, 0.8);
  const objects = [];
  model.traverse((object) => objects.push(object));
  const glass = objects.find(({ userData }) => userData.visualRole === 'chamber-window-glass');

  assert.ok(glass, 'environment chamber has a separate observation-glass layer');
  assert.equal(glass.material.transparent, true);
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'chamber-rack-shelf').length >= 3);
  assert.ok(objects.filter(({ userData }) => userData.visualRole === 'chamber-controller-ui').length >= 4);
});

test('each remaining hero machine has its own precision-detail signature', async () => {
  const { buildHeroEquipmentPrecisionUpgrade } = await import('../src/three/heroEquipmentPrecision.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const requiredRoles = {
    'SZ-PROD-004': ['ys12-window-gasket', 'ys12-nozzle-bank', 'ys12-feeder-latch'],
    'SZ-PROD-007': ['heller-zone-handle', 'heller-exhaust-flange', 'heller-service-latch'],
    'SZ-PROD-019': ['spi-window-gasket', 'spi-camera-optics', 'spi-panel-fastener'],
    'SZ-PROD-009': ['aoi-window-gasket', 'aoi-camera-optics', 'aoi-door-hardware'],
    'SZ-PROD-012': ['wave-conveyor-rail', 'wave-section-latch', 'wave-exhaust-flange'],
    'SZ-PROD-023': ['coating-gantry', 'coating-nozzle', 'coating-module-handle'],
    'SZ-PROD-031': ['xray-door-hinge', 'xray-emergency-stop', 'xray-console-ui'],
    'SZ-INSP-061': ['cmw-rf-bezel', 'cmw-heatsink-fin', 'cmw-panel-screw'],
    'SZ-INSP-066': ['chamber-window-gasket', 'chamber-door-hinge', 'chamber-vent'],
  };

  for (const [id, roles] of Object.entries(requiredRoles)) {
    const record = equipment.find((item) => item.id === id);
    const model = buildHeroEquipmentPrecisionUpgrade(id, ...record.sizeM);
    const meshes = [];
    model.traverse((object) => {
      if (object.isMesh) meshes.push(object);
    });

    assert.ok(meshes.length >= 9, `${id} has enough separate parts to avoid a monolithic box`);
    assert.ok(new Set(meshes.map(({ geometry }) => geometry.type)).size >= 2,
      `${id} combines more than one geometric primitive`);
    for (const role of roles) {
      assert.ok(meshes.some(({ userData }) => userData.visualRole === role), `${id} is missing ${role}`);
    }
  }
});

test('equipment review camera faces the modeled front at operator eye level', async () => {
  const { getEquipmentReviewPose } = await import('../src/showroom/equipmentCamera.ts');
  const base = {
    position: [10, 0, 4], sizeM: [1.2, 1.5, 1.4], rotationY: 0,
  };

  for (const view of ['front', 'left-front', 'right-front', 'line']) {
    const pose = getEquipmentReviewPose(base, view);
    assert.ok(pose.target[1] > 0.7, `${view} targets the operator area`);
    assert.ok(Math.hypot(pose.position[0] - 10, pose.position[2] - 4) > 3.1,
      `${view} frames the complete machine`);
  }

  const front = getEquipmentReviewPose(base, 'front');
  assert.ok(Math.abs(front.position[0] - 10) < 0.01);
  assert.ok(front.position[2] < 4, 'zero-degree model front is local -Z');

  const left = getEquipmentReviewPose(base, 'left-front');
  const right = getEquipmentReviewPose(base, 'right-front');
  assert.ok(left.position[0] > 10);
  assert.ok(right.position[0] < 10);

  const rotated = getEquipmentReviewPose({ ...base, rotationY: 90 }, 'front');
  assert.ok(rotated.position[0] < 10, '90-degree model front rotates toward world -X');
  assert.ok(rotated.target[1] > 0.7);
});

test('hero review poses stay readable for boundary, long and compact machines', async () => {
  const { getEquipmentReviewPose } = await import('../src/showroom/equipmentCamera.ts');
  const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url), 'utf8'));
  const find = (id) => equipment.find((item) => item.id === id);

  const chamber = find('SZ-INSP-066');
  assert.ok(chamber.sizeM[1] > chamber.sizeM[2], 'environment chamber keeps an upright cabinet envelope');
  const chamberPose = getEquipmentReviewPose(chamber);
  const yaw = chamber.rotationY * Math.PI / 180;
  const frontDistance = (chamberPose.position[0] - chamber.position[0]) * -Math.sin(yaw)
    + (chamberPose.position[2] - chamber.position[2]) * -Math.cos(yaw);
  assert.ok(frontDistance > 0, 'chamber view approaches its inward-facing controls');
  assert.ok(frontDistance > chamber.sizeM[2] / 2 + 0.8,
    'chamber camera stays clear of its enclosure');

  const waterChamber = find('SZ-INSP-076');
  const waterChamberPose = getEquipmentReviewPose(waterChamber);
  assert.ok(
    Math.hypot(
      waterChamberPose.position[0] - waterChamber.position[0],
      waterChamberPose.position[2] - waterChamber.position[2],
    ) > 4.3,
    'wide waterproof chamber keeps its full door and control console inside the shot',
  );

  const cmw = find('SZ-INSP-061');
  const cmwPose = getEquipmentReviewPose(cmw);
  assert.ok(Math.hypot(cmwPose.position[0] - cmw.position[0], cmwPose.position[2] - cmw.position[2]) < 3,
    'communications rack stays readable instead of shrinking into the lab');
  assert.ok(cmwPose.position[1] - cmw.position[1] >= 1.2 && cmwPose.position[1] - cmw.position[1] <= 1.4,
    'compact CMW100 is reviewed at its workbench height');

  const coating = find('SZ-PROD-023');
  const coatingPose = getEquipmentReviewPose(coating);
  const coatingYaw = coating.rotationY * Math.PI / 180;
  assert.ok((coatingPose.position[0] - coating.position[0]) * -Math.sin(coatingYaw)
    + (coatingPose.position[2] - coating.position[2]) * -Math.cos(coatingYaw) > 0,
    'coating line review approaches the modeled operating face in its new room');
  assert.ok(coatingPose.position[1] - coating.position[1] >= 2.1 && coatingPose.position[1] - coating.position[1] <= 2.6,
    'long low coating line stays elevated without turning into a top-down plan view');

  const heller = find('SZ-PROD-007');
  const hellerPose = getEquipmentReviewPose(heller);
  assert.ok(Math.hypot(hellerPose.position[0] - heller.position[0], hellerPose.position[2] - heller.position[2]) < 7,
    'long upright reflow oven stays close enough for panel hardware to remain visible');
  assert.ok(hellerPose.position[1] >= 2.5,
    'long upright reflow oven camera rises above foreground SMT machines');
});

test('tabletop equipment review camera frames the instrument on its lab bench', async () => {
  const { getEquipmentReviewPose } = await import('../src/showroom/equipmentCamera.ts');
  const analyzer = {
    position: [8, 0, 0.5], sizeM: [0.5, 0.2, 0.6], rotationY: 0,
  };
  const pose = getEquipmentReviewPose(analyzer);
  const distance = Math.hypot(
    pose.position[0] - analyzer.position[0],
    pose.position[2] - analyzer.position[2],
  );

  assert.ok(distance < 1.75, 'small instrument is not lost in a wide factory shot');
  assert.ok(pose.target[1] >= 0.82 && pose.target[1] <= 0.95,
    'camera targets the instrument above the worktop');
  assert.ok(pose.position[1] >= 1.2 && pose.position[1] <= 1.4,
    'camera stays near seated operator eye height');

  const microscope = getEquipmentReviewPose({
    position: [2, 0, -1.5], sizeM: [0.3, 0.4, 0.25], rotationY: 0,
  });
  assert.ok(Math.hypot(microscope.position[0] - 2, microscope.position[2] + 1.5) > 1.25,
    'worktop and microscope base remain inside the frame');

  const caliper = getEquipmentReviewPose({
    position: [8, 0, -1.5], sizeM: [0.25, 0.03, 0.05], rotationY: 0,
  });
  assert.ok(Math.hypot(caliper.position[0] - 8, caliper.position[2] + 1.5) < 0.9,
    'precision hand tool receives a close inspection shot');
});

test('public equipment entry points share the fixed review camera', async () => {
  for (const path of ['SidePanel.tsx', 'EquipmentCard.tsx']) {
    const source = await readFile(new URL(`../src/components/${path}`, import.meta.url), 'utf8');
    assert.match(source, /getEquipmentReviewPose/);
    assert.doesNotMatch(source, /position:\s*\[x\s*\+\s*2\.5/);
  }
});

test('control console stays neutral while only its screen emits light', async () => {
  const { createControlPanelMaterial } = await import('../src/three/materials.ts');
  const panel = createControlPanelMaterial();

  assert.equal(panel.emissiveIntensity, 0);
  assert.equal(panel.emissive.getHexString(), '000000');
});

test('public showcase copy reads as a customer-facing equipment archive', async () => {
  const source = await Promise.all([
    readFile(new URL('../src/components/SidePanel.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/EquipmentCard.tsx', import.meta.url), 'utf8'),
  ]).then((parts) => parts.join('\n'));

  assert.match(source, /重点设备档案/);
  assert.match(source, /设备外观依据/);
  for (const internalPhrase of ['标杆设备验收', '再决定是否进入正式展示', '待视觉验收', '资料可建模']) {
    assert.equal(source.includes(internalPhrase), false, `public copy contains ${internalPhrase}`);
  }
});
