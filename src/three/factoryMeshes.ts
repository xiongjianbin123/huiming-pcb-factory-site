import { applyEquipmentFinish } from './equipmentFinish';
import { buildRoomFurnishings } from './roomFurnishings';
import { buildEquipmentSurfaceDetails } from './equipmentSurfaceDetails';
import * as THREE from 'three';
import { FACTORY_LAYOUT } from './factoryLayout';
import type { Equipment, Zone } from '@/data/types';
import type { EquipmentAnimator } from './EquipmentAnimator';
import { getEquipmentVisualProfile } from './equipmentVisualProfiles';
import {
  buildClassic1008DetailUpgrade,
  createClassic1008BodyGeometry,
  createClassic1008BodyMaterial,
} from './classic1008Details';
import {
  buildHeroEquipmentPrecisionUpgrade,
  buildHeroMonitorDisplay,
  createHeroEquipmentBodyGeometry,
  createHeroEquipmentBodyMaterial,
} from './heroEquipmentPrecision';
import {
  addLabBench,
  buildEquipmentArchetypeUpgrade,
  equipmentArchetypeMountHeight,
  equipmentArchetypeUsesCabinetBody,
  getEquipmentArchetype,
} from './equipmentArchetypes';
import {
  createAnodizedAluminumMaterial,
  createBrandLabelMaterial,
  createBrushedStainlessMaterial,
  createCeilingTileMaterial,
  createControlPanelMaterial,
  createCoveLightMaterial,
  createEpoxyFloorMaterial,
  createExteriorWallMaterial,
  createGlassMaterial,
  createHighBayLightMaterial,
  createLogoMaterial,
  createMachineBodyMaterial,
  createMetallicInlayMaterial,
  createPartitionWallMaterial,
  createSafetyStripeMaterial,
  createStatusLightMaterial,
  createWalkwayLaneMaterial,
  createWarningMaterial,
} from './materials';
import { getEsdMatTextures } from './proceduralTextures.ts';

// 楼层高度（厂房 2F 层高约 4.2m）
export const FLOOR_HEIGHT = 4.2;
export const FLOOR_TOP_Y = FLOOR_HEIGHT;

/**
 * 厂房整体外壳（楼板 + 外墙）
 */
export function buildFactoryShell(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'factory:shell';
  const floorGroup = new THREE.Group();
  floorGroup.name = 'factory:floor';
  const wallGroup = new THREE.Group();
  wallGroup.name = 'factory:walls';
  const roofGroup = new THREE.Group();
  roofGroup.name = 'factory:roof';
  group.add(floorGroup, wallGroup, roofGroup);

  const glassMat = createGlassMaterial();
  const frameMat = createAnodizedAluminumMaterial('#a4aeb4', 0.8, 0.26);
  const mullionMat = createAnodizedAluminumMaterial('#273236', 0.72, 0.28);
  const stainlessMat = createBrushedStainlessMaterial('#c7d0d5');
  const darkTrimMat = createAnodizedAluminumMaterial('#273236', 0.72, 0.28);
  const lightMat = createHighBayLightMaterial();
  const cassetteMat = createPartitionWallMaterial(1.2);
  const ceilingPlenumMat = new THREE.MeshStandardMaterial({ color: '#2b3438', roughness: 0.72, metalness: 0.25 });
  const louverMat = new THREE.MeshStandardMaterial({ color: '#dde2e4', roughness: 0.42, metalness: 0.3 });

  const box = (parent: THREE.Group, name: string, size: number[], pos: number[], material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.name = name;
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addInstancedBoxes = (
    parent: THREE.Group,
    name: string,
    items: Array<{ size: [number, number, number]; pos: [number, number, number] }>,
    material: THREE.Material,
    options: { castShadow?: boolean; receiveShadow?: boolean } = {},
  ) => {
    if (items.length === 0) return null;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const inst = new THREE.InstancedMesh(geo, material, items.length);
    inst.name = name;
    inst.castShadow = options.castShadow ?? false;
    inst.receiveShadow = options.receiveShadow ?? true;
    const dummy = new THREE.Object3D();
    items.forEach((item, i) => {
      dummy.position.set(item.pos[0], item.pos[1], item.pos[2]);
      dummy.scale.set(item.size[0], item.size[1], item.size[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
    return inst;
  };

  const tbarRunners: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const titaniumDividers: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const luminaireBezels: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const luminaireReveals: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const luminaireLamps: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];

  // Separate slabs preserve the actual renovated L footprint for walking raycasts.
  for (const r of FACTORY_LAYOUT.floorRects) {
    const cx = r.x + r.width / 2;
    const cz = r.z + r.depth / 2;
    const floorMat = createEpoxyFloorMaterial(r.width, r.depth);
    const floor = box(floorGroup, `slab:${r.id}`, [r.width, 0.21, r.depth], [cx, 0.105, cz], floorMat);
    floor.castShadow = false;
    floor.userData.isFloor = true;

    const ceilingMat = createCeilingTileMaterial(r.width, r.depth);
    const ceiling = box(roofGroup, `ceiling:${r.id}`, [r.width, 0.1, r.depth], [cx, FLOOR_HEIGHT - 0.05, cz], ceilingMat);
    ceiling.userData.isCeiling = true;

    // Extruded cleanroom T-bar suspended grid rails + dark-anodized titanium FFU bay dividers (every 4.8m).
    let bayIdx = 0;
    for (let x = r.x + 1.2; x < r.x + r.width; x += 1.2) {
      bayIdx++;
      if (bayIdx % 4 === 0) {
        titaniumDividers.push({ size: [0.048, 0.032, r.depth], pos: [x, FLOOR_HEIGHT - 0.114, cz] });
      } else {
        tbarRunners.push({ size: [0.022, 0.012, r.depth], pos: [x, FLOOR_HEIGHT - 0.106, cz] });
      }
    }
    for (let z = r.z + 0.6; z < r.z + r.depth; z += 0.6) {
      tbarRunners.push({ size: [r.width, 0.012, 0.022], pos: [cx, FLOOR_HEIGHT - 0.106, z] });
    }

    // Recessed cleanroom LED panel luminaires with stepped aluminum bezels & opal diffusers.
    for (let x = r.x + 1.6; x < r.x + r.width - 0.5; x += 3.2) {
      for (let z = r.z + 1.3; z < r.z + r.depth - 0.5; z += 2.6) {
        luminaireBezels.push({ size: [1.24, 0.026, 0.64], pos: [x, FLOOR_HEIGHT - 0.118, z] });
        luminaireReveals.push({ size: [1.19, 0.018, 0.59], pos: [x, FLOOR_HEIGHT - 0.128, z] });
        luminaireLamps.push({ size: [1.15, 0.01, 0.55], pos: [x, FLOOR_HEIGHT - 0.135, z] });
      }
    }
  }

  // Continuous dark-anodized titanium architectural light-cove housings flanking the SMT & south visitor corridors.
  const coveY = FLOOR_HEIGHT - 0.122;
  const coveWarmStrips: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const coveEmeraldStrips: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  for (const [cx, len, z, inwardSign] of [
    [21.9, 41.2, -4.58, 1],
    [21.9, 41.2, -3.22, -1],
    [16.0, 44.6, 2.94, 1],
    [16.0, 44.6, 4.76, -1],
  ] as const) {
    titaniumDividers.push({ size: [len, 0.036, 0.068], pos: [cx, coveY, z] });
    coveWarmStrips.push({ size: [len - 0.08, 0.01, 0.024], pos: [cx, coveY - 0.016, z + inwardSign * 0.012] });
    coveEmeraldStrips.push({ size: [len - 0.08, 0.008, 0.011], pos: [cx, coveY - 0.017, z - inwardSign * 0.018] });
  }

  addInstancedBoxes(roofGroup, 'tbar-grid-runners', tbarRunners, frameMat, { castShadow: false, receiveShadow: false });
  addInstancedBoxes(roofGroup, 'tbar-titanium-dividers', titaniumDividers, darkTrimMat, { castShadow: false, receiveShadow: false });
  addInstancedBoxes(roofGroup, 'ceiling-cove-warm-led', coveWarmStrips, createCoveLightMaterial('warm'), { castShadow: false, receiveShadow: false });
  addInstancedBoxes(roofGroup, 'ceiling-cove-emerald-led', coveEmeraldStrips, createCoveLightMaterial('emerald'), { castShadow: false, receiveShadow: false });
  addInstancedBoxes(roofGroup, 'luminaire-outer-bezel', luminaireBezels, frameMat, { castShadow: false, receiveShadow: false });
  addInstancedBoxes(roofGroup, 'luminaire-inner-reveal', luminaireReveals, darkTrimMat, { castShadow: false, receiveShadow: false });
  addInstancedBoxes(roofGroup, 'luminaire-diffuser', luminaireLamps, lightMat, { castShadow: false, receiveShadow: false });

  // Cleanroom ESD walkway lanes & industrial safety yellow aisle borders (flush on epoxy slab, non-colliding).
  const laneY = 0.2116;
  const stripeY = 0.2124;
  const sw = 0.055; // 55mm crisp industrial epoxy safety tape
  const walkwayLanes: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [
    // Production hall central SMT/DIP operator aisle (z = -3.90)
    { size: [41.4, 0.002, 1.04], pos: [21.9, laneY, -3.9] },
    // South main doorway threshold spur into production aisle (x = 12.1)
    { size: [1.12, 0.002, 3.22], pos: [12.1, laneY, -1.77] },
    // Air-shower cleanroom exit landing pad into production aisle (x = 40.7)
    { size: [1.14, 0.002, 3.22], pos: [40.7, laneY, -1.77] },
    // West wing corridor walkway (x = -1.1)
    { size: [1.08, 0.002, 22.8], pos: [-1.1, laneY, -11.2] },
    // South circulation corridor main walkway (z = 3.85)
    { size: [45.2, 0.002, 1.62], pos: [16.0, laneY, 3.85] },
    // South corridor to production main entry connector
    { size: [1.12, 0.002, 2.88], pos: [12.1, laneY, 1.6] },
  ];

  const safetyStripes: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [
    // Central production aisle north & south yellow borders
    { size: [41.5, 0.002, sw], pos: [21.9, stripeY, -4.44] },
    { size: [10.35, 0.002, sw], pos: [6.33, stripeY, -3.36] },
    { size: [27.45, 0.002, sw], pos: [26.4, stripeY, -3.36] },
    { size: [1.34, 0.002, sw], pos: [41.96, stripeY, -3.36] },
    { size: [sw, 0.002, 1.14], pos: [1.18, stripeY, -3.9] },
    { size: [sw, 0.002, 1.14], pos: [42.62, stripeY, -3.9] },
    // Production north & south equipment-zone perimeter cues
    { size: [42.6, 0.002, 0.045], pos: [22.1, stripeY, -7.72] },
    { size: [10.3, 0.002, 0.045], pos: [5.95, stripeY, -0.3] },
    { size: [26.6, 0.002, 0.045], pos: [26.4, stripeY, -0.3] },
    { size: [1.7, 0.002, 0.045], pos: [42.55, stripeY, -0.3] },
    // Main doorway spur borders (x = 12.1 ± 0.59)
    { size: [sw, 0.002, 3.24], pos: [11.51, stripeY, -1.76] },
    { size: [sw, 0.002, 3.24], pos: [12.69, stripeY, -1.76] },
    // Air-shower entry borders (x = 40.7 ± 0.60)
    { size: [sw, 0.002, 3.24], pos: [40.1, stripeY, -1.76] },
    { size: [sw, 0.002, 3.24], pos: [41.3, stripeY, -1.76] },
    // West wing corridor borders
    { size: [0.05, 0.002, 22.8], pos: [-1.66, stripeY, -11.2] },
    { size: [0.05, 0.002, 22.8], pos: [-0.54, stripeY, -11.2] },
    // South circulation corridor borders
    { size: [18.1, 0.002, sw], pos: [2.45, stripeY, 3.02] },
    { size: [25.9, 0.002, sw], pos: [25.65, stripeY, 3.02] },
    { size: [45.25, 0.002, sw], pos: [16.0, stripeY, 4.68] },
    { size: [sw, 0.002, 2.88], pos: [11.51, stripeY, 1.58] },
    { size: [sw, 0.002, 2.88], pos: [12.69, stripeY, 1.58] },
  ];

  addInstancedBoxes(floorGroup, 'floor-walkway-lanes', walkwayLanes, createWalkwayLaneMaterial(), {
    castShadow: false,
    receiveShadow: true,
  });
  addInstancedBoxes(floorGroup, 'floor-safety-stripes', safetyStripes, createSafetyStripeMaterial('#c99c49'), {
    castShadow: false,
    receiveShadow: true,
  });

  // Ultra-clean brushed champagne-brass / stainless perimeter inlay trims flanking the jade ESD walkway.
  const inlayY = 0.2128;
  const iw = 0.018;
  const metallicInlays: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [
    // SMT central aisle outer hairline metallic reveal
    { size: [41.58, 0.002, iw], pos: [21.9, inlayY, -4.495] },
    { size: [10.32, 0.002, iw], pos: [6.32, inlayY, -3.305] },
    { size: [27.42, 0.002, iw], pos: [26.4, inlayY, -3.305] },
    { size: [1.34, 0.002, iw], pos: [41.97, inlayY, -3.305] },
    // West laboratory corridor outer hairline metallic reveal
    { size: [iw, 0.002, 22.8], pos: [-1.71, inlayY, -11.2] },
    { size: [iw, 0.002, 22.8], pos: [-0.49, inlayY, -11.2] },
    // South visitor gallery corridor outer hairline metallic reveal
    { size: [18.06, 0.002, iw], pos: [2.43, inlayY, 2.965] },
    { size: [25.86, 0.002, iw], pos: [25.67, inlayY, 2.965] },
    { size: [45.3, 0.002, iw], pos: [16.0, inlayY, 4.735] },
  ];

  // Discreet brushed stainless ESD floor grounding plates with champagne-brass grounding lugs.
  const groundPlates: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const groundLugs: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  for (let x = 3.5; x <= 40.5; x += 6.0) {
    groundPlates.push({ size: [0.15, 0.002, 0.15], pos: [x, inlayY, -4.62] });
    groundLugs.push({ size: [0.036, 0.003, 0.036], pos: [x, inlayY + 0.001, -4.62] });
  }
  for (let x = -3.0; x <= 36.0; x += 7.8) {
    groundPlates.push({ size: [0.15, 0.002, 0.15], pos: [x, inlayY, 2.82] });
    groundLugs.push({ size: [0.036, 0.003, 0.036], pos: [x, inlayY + 0.001, 2.82] });
  }

  const inlayMat = createMetallicInlayMaterial('#d4c198');
  const plateMat = createMetallicInlayMaterial('#bcc6cb');
  addInstancedBoxes(floorGroup, 'floor-metallic-inlays', metallicInlays, inlayMat, {
    castShadow: false,
    receiveShadow: true,
  });
  addInstancedBoxes(floorGroup, 'floor-esd-ground-plates', groundPlates, plateMat, {
    castShadow: false,
    receiveShadow: true,
  });
  addInstancedBoxes(floorGroup, 'floor-esd-ground-lugs', groundLugs, inlayMat, {
    castShadow: false,
    receiveShadow: true,
  });

  // Ceiling ventilation cassettes along the production aisle with anodized frames and return louvers.
  for (const x of [7, 18, 29, 40]) {
    box(roofGroup, 'ceiling-air-cassette', [0.88, 0.068, 0.88], [x, FLOOR_HEIGHT - 0.148, -3.8], cassetteMat);
    box(roofGroup, 'air-cassette-trim', [0.91, 0.016, 0.91], [x, FLOOR_HEIGHT - 0.18, -3.8], frameMat);
    box(roofGroup, 'air-cassette-plenum', [0.46, 0.014, 0.46], [x, FLOOR_HEIGHT - 0.184, -3.8], ceilingPlenumMat);
    box(roofGroup, 'ceiling-return-grille', [0.5, 0.01, 0.5], [x, FLOOR_HEIGHT - 0.19, -3.8], frameMat);
    for (let i = -5; i <= 5; i++) {
      box(roofGroup, 'vent-louver', [0.46, 0.006, 0.012], [x, FLOOR_HEIGHT - 0.196, -3.8 + i * 0.04], louverMat);
    }
  }

  for (const w of FACTORY_LAYOUT.walls) {
    const dx = w.to[0] - w.from[0];
    const dz = w.to[1] - w.from[1];
    const horizontal = Math.abs(dx) > Math.abs(dz);
    const length = Math.hypot(dx, dz);
    const cx = (w.from[0] + w.to[0]) / 2;
    const cz = (w.from[1] + w.to[1]) / 2;
    const material =
      w.material === 'glass'
        ? glassMat
        : w.material === 'exterior'
          ? createExteriorWallMaterial(length)
          : createPartitionWallMaterial(length);
    const height = w.material === 'exterior' ? FLOOR_HEIGHT : w.height;
    const mesh = box(
      wallGroup,
      `wall:${w.id}`,
      horizontal ? [length, height, 0.1] : [0.1, height, length],
      [cx, height / 2, cz],
      material,
    );
    mesh.userData.isWall = true;
    if (w.material === 'glass') {
      mesh.castShadow = false;
      // Sleek dark anodized titanium-charcoal tracks, transom bar, and mullions wrapping the glass.
      for (const [y, hBar] of [
        [0.24, 0.065],
        [height - 0.52, 0.042],
        [height, 0.065],
      ] as const) {
        const frame = box(
          wallGroup,
          `frame:${w.id}`,
          horizontal ? [length, hBar, 0.124] : [0.124, hBar, length],
          [cx, y, cz],
          mullionMat,
        );
        frame.userData.isWall = true;
      }
      for (let offset = -length / 2; offset <= length / 2; offset += 1.5) {
        const post = box(
          wallGroup,
          `mullion:${w.id}`,
          horizontal ? [0.052, height, 0.118] : [0.118, height, 0.052],
          [cx + (horizontal ? offset : 0), height / 2, cz + (horizontal ? 0 : offset)],
          mullionMat,
        );
        post.userData.isWall = true;
      }
    }
  }

  const columnMat = createExteriorWallMaterial(1.6);
  const columnGuards: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  const columnBands: Array<{ size: [number, number, number]; pos: [number, number, number] }> = [];
  for (const [x, z] of FACTORY_LAYOUT.columns) {
    const column = box(wallGroup, 'structural-column', [0.42, FLOOR_HEIGHT, 0.42], [x, FLOOR_HEIGHT / 2, z], columnMat);
    column.userData.isWall = true;
    // Brushed stainless corner-guard plinth & subtle top collar (visual only, flush on column).
    columnGuards.push({ size: [0.444, 0.42, 0.444], pos: [x, 0.42, z] });
    columnBands.push({ size: [0.45, 0.045, 0.45], pos: [x, 0.65, z] });
  }
  addInstancedBoxes(wallGroup, 'column-stainless-guards', columnGuards, stainlessMat, { castShadow: true, receiveShadow: true });
  addInstancedBoxes(wallGroup, 'column-safety-bands', columnBands, darkTrimMat, { castShadow: false, receiveShadow: true });

  // 526-3 U-shaped laboratory worktops with ESD dissipative mat surface and anodized aluminum edge trim.
  const esdTex = getEsdMatTextures(4, 1);
  const benchMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(esdTex ? '#b8cfc2' : '#94b8a5'),
    map: esdTex?.map ?? null,
    roughnessMap: esdTex?.roughnessMap ?? null,
    bumpMap: esdTex?.bumpMap ?? null,
    bumpScale: esdTex ? 0.002 : 0,
    roughness: 0.62,
    metalness: 0.05,
    envMapIntensity: 0.75,
  });
  for (const [x, z, width, depth] of [
    [-3.75, 36.8, 6.7, 0.8],
    [-0.65, 31.2, 0.9, 10.5],
    [-6.85, 29.6, 0.9, 12],
    [-4.2, 23.95, 3.5, 0.8],
  ]) {
    box(group, 'lab-worktop', [width, 0.07, depth], [x, 0.91, -z], benchMat);
    box(group, 'lab-worktop-trim', [width + 0.012, 0.022, depth + 0.012], [x, 0.885, -z], frameMat);
    for (const sign of [-1, 1]) {
      box(group, 'lab-bench-leg', [0.06, 0.7, 0.06], [x + sign * (width / 2 - 0.1), 0.56, -z], stainlessMat);
    }
  }
  group.add(buildRoomFurnishings());
  return group;
}

/**
 * 工段/房间 — 用半透明色块 + 边界
 */
export function buildZoneOverlay(zone: Zone, height = 0.05): THREE.Group {
  const group = new THREE.Group();
  group.name = `zone:${zone.id}`;
  group.userData.zoneId = zone.id;

  const pts = zone.boundary.map(([x, , z]) => new THREE.Vector2(x, -z));
  const shape = new THREE.Shape(pts);
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);

  const fill = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(zone.color),
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  fill.position.y = 0.3 + zone.order * 0.001;
  fill.userData.isZone = true;
  fill.userData.zoneId = zone.id;
  group.add(fill);

  // 边界线
  const edges = new THREE.EdgesGeometry(geo);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({
      color: new THREE.Color(zone.color),
      transparent: true,
      opacity: 0.85,
    }),
  );
  line.position.y = 0.32 + zone.order * 0.001;
  group.add(line);

  return group;
}

/**
 * 设备精细体块（按 level 与 category 区分）
 *
 * A 级：完整几何（主机壳 + 控制面板 + 警示条 + logo 牌）
 * B 级：简化（主机壳 + 顶部标识）
 * C 级：单 box
 */
export function buildEquipmentMesh(eq: Equipment): THREE.Group {
  const instanceId = eq.id;
  if (eq.visualModelId) eq = { ...eq, id: eq.visualModelId };
  const group = new THREE.Group();
  const visualProfile = getEquipmentVisualProfile(eq.id);
  const archetype = getEquipmentArchetype(eq);
  group.name = `equipment:${eq.id}`;
  group.userData.equipmentId = eq.id;
  group.userData.level = eq.level;
  group.userData.category = eq.category;
  group.userData.procedural = true; // 与 GLB 路径区分；SceneRoot 据此决定是否逐帧改材质色
  group.userData.statusLights = []; // 存储状态灯 mesh
  group.userData.screenDisplay = null; // 存储屏幕 mesh
  group.userData.visualProfile = visualProfile;
  group.userData.archetype = archetype;

  const [w, h, d] = eq.sizeM;
  const cx = w / 2;
  const cz = d / 2;

  if (equipmentArchetypeUsesCabinetBody(archetype) && eq.id !== 'SZ-INSP-070') {
    const bodyMat = pickBodyMaterial(eq, archetype);
    const bodyGeo = eq.id === 'SZ-PROD-002'
      ? createClassic1008BodyGeometry(w, h, d)
      : createHeroEquipmentBodyGeometry(eq.id, w, h, d);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = equipmentArchetypeMountHeight(archetype) + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.equipmentId = eq.id;
    body.userData.isEquipment = true;
    body.userData.level = eq.level;
    body.userData.category = eq.category;
    group.add(body);
  }

  if (archetype === 'hero' || archetype === 'pick-place') {
    addEquipmentDetails(group, eq, w, h, d);
    const precisionUpgrade = buildHeroEquipmentPrecisionUpgrade(eq.id, w, h, d);
    if (precisionUpgrade.children.length > 0) group.add(precisionUpgrade);
  } else {
    group.add(buildEquipmentArchetypeUpgrade(eq, w, h, d));
  }

  group.add(buildEquipmentSurfaceDetails(eq, archetype));
  if (eq.id === 'SZ-INSP-061') {
    const deviceParts = [...group.children];
    const mounted = addLabBench(group, w, d);
    for (const part of deviceParts) mounted.add(part);
  }
  applyEquipmentFinish(group);
  group.name = `equipment:${instanceId}`;
  group.traverse(object => {
    if (object.userData.equipmentId) object.userData.equipmentId = instanceId;
  });
  return group;
}

function pickBodyMaterial(eq: Equipment, archetype: ReturnType<typeof getEquipmentArchetype>): THREE.MeshStandardMaterial {
  if (eq.id === 'SZ-PROD-041') return new THREE.MeshStandardMaterial({color:'#b7c0be', metalness:.65, roughness:.34});
  if (eq.id === 'SZ-PROD-002') return createClassic1008BodyMaterial();
  if (getEquipmentVisualProfile(eq.id) || archetype !== 'hero') return createHeroEquipmentBodyMaterial(eq.id);

  // 基于实物照片：所有设备主体都是米白色（#ebe9e6），控制面板是深灰（#505050）
  // 这与现场照片一致：FCT、TRI、YS12 等都使用相同的米白色外壳
  return createMachineBodyMaterial('light');
}

function addEquipmentDetails(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  // 品牌特定细节
  if (eq.id === 'SZ-PROD-019') {
    addInlineInspectionDetails(group, eq, w, h, d, 'spi');
  } else if (eq.id === 'SZ-PROD-009') {
    addInlineInspectionDetails(group, eq, w, h, d, 'aoi');
  } else if (eq.id === 'SZ-PROD-012') {
    addWaveSolderDetails(group, w, h, d);
  } else if (eq.id === 'SZ-PROD-023') {
    addCoatingLineDetails(group, w, h, d);
  } else if (eq.id === 'SZ-PROD-031') {
    addXrayDetails(group, w, h, d);
  } else if (eq.id === 'SZ-INSP-066') {
    addEnvironmentalChamberDetails(group, w, h, d);
  } else if (eq.id === 'SZ-PROD-002' || (eq.brand === '德森' && eq.model.includes('1008'))) {
    addSolderPrinterDetails(group, eq, w, h, d);
  } else if (eq.id === 'SZ-PROD-004' || eq.id === 'SZ-PROD-005' || (eq.brand === '雅马哈' && eq.model.includes('YS'))) {
    addPickPlaceDetails(group, eq, w, h, d);
  } else if (eq.id === 'SZ-PROD-007' || eq.brand === 'HELLER') {
    addReflowOvenDetails(group, eq, w, h, d);
  } else if (eq.brand === 'R&S' || eq.brand.includes('R&S')) {
    addTestInstrumentDetails(group, eq, w, h, d);
  } else {
    addGenericDetails(group, eq, w, h, d);
  }
}

function addFrontMountedMonitor(
  group: THREE.Group,
  position: [number, number, number],
  size: [number, number],
) {
  const monitor = buildHeroMonitorDisplay(position, size);
  monitor.userData.feature = 'side-mounted-monitor';
  group.add(monitor);
  group.userData.screenDisplay = monitor.userData.screenDisplay;
}

function addSolderPrinterDetails(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  // 德森 Classic1008：蓝色印刷腔、右侧悬臂显示器、下部双开检修门。
  const detailUpgrade = buildClassic1008DetailUpgrade(w, h, d);
  group.add(detailUpgrade);
  group.userData.screenDisplay = detailUpgrade.userData.screenDisplay;

  const brandStrip = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.7, h * 0.075, 0.028),
    createBrandLabelMaterial('DESEN', '#1e6fb8'),
  );
  brandStrip.position.set(-w * 0.04, h * 0.475, -d / 2 - 0.08);
  group.add(brandStrip);

  for (const side of [-1, 1]) {
    const opening = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, h * 0.13, d * 0.48),
      new THREE.MeshStandardMaterial({ color: '#26363b', roughness: 0.35 }),
    );
    opening.userData.feature = 'board-pass-through';
    opening.position.set(side * (w / 2 + 0.02), h * 0.52, 0);
    group.add(opening);
  }

  addCommonDetails(group, w, h, d);
}

function addPickPlaceDetails(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  // 雅马哈 YS12：上部深色工作窗、右侧显示器、前置飞达与料盘。
  // The YS12 precision model supplies an open chamber and transparent guard.
  const feederMat = new THREE.MeshStandardMaterial({ color: '#697578', metalness: 0.46, roughness: 0.42 });
  for (const side of [-1, 1]) {
    const feederDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, h * 0.025, 0.46), feederMat);
    feederDeck.userData.feature = 'front-feeder-bank';
    feederDeck.position.set(side * w * 0.22, h * 0.19, -d / 2 - 0.2);
    feederDeck.rotation.x = -0.08;
    group.add(feederDeck);
  }

  for (let i = 0; i < 12; i++) {
    const feeder = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.035, h * 0.12, 0.42),
      new THREE.MeshStandardMaterial({ color: i % 2 ? '#38484d' : '#4e6065', roughness: 0.5 }),
    );
    feeder.position.set(-w * 0.4 + i * (w * 0.8 / 11), h * 0.24, -d / 2 - 0.22);
    feeder.rotation.x = -0.08;
    group.add(feeder);
  }

  const monitorX = -w / 2 - 0.16;
  addFrontMountedMonitor(group, [monitorX, h * 0.78, -d / 2 - 0.14], [w * 0.3, h * 0.24]);
  const support = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.22, 0.035, 0.035),
    new THREE.MeshStandardMaterial({ color: '#8c9698', metalness: 0.5, roughness: 0.35 }),
  );
  support.position.set(-w / 2 - 0.06, h * 0.62, -d / 2 - 0.07);
  group.add(support);

  addCommonDetails(group, w, h, d);
}

function addInlineInspectionDetails(
  group: THREE.Group,
  eq: Equipment,
  w: number,
  h: number,
  d: number,
  variant: 'spi' | 'aoi',
) {
  const isAoi = variant === 'aoi';
  const inspectionWindow = new THREE.Mesh(
    new THREE.BoxGeometry(w * (isAoi ? 0.58 : 0.78), h * (isAoi ? 0.4 : 0.3), 0.04),
    new THREE.MeshStandardMaterial({
      color: '#17272d', emissive: '#143942', emissiveIntensity: 0.1, metalness: 0.1, roughness: 0.2,
    }),
  );
  inspectionWindow.userData.feature = isAoi ? 'aoi-inspection-window' : 'inline-inspection-window';
  inspectionWindow.position.set(-w * 0.05, h * 0.68, -d / 2 - 0.04);
  group.add(inspectionWindow);

  const monitorX = w / 2 + 0.15;
  addFrontMountedMonitor(group, [monitorX, h * 0.7, -d / 2 - 0.13], [w * 0.3, h * 0.23]);

  const support = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.2, 0.035, 0.035),
    new THREE.MeshStandardMaterial({ color: '#899496', metalness: 0.48, roughness: 0.36 }),
  );
  support.position.set(w / 2 + 0.05, h * 0.55, -d / 2 - 0.06);
  group.add(support);

  for (const side of [-1, 1]) {
    const opening = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, h * 0.13, d * 0.5),
      new THREE.MeshStandardMaterial({ color: '#26363b', roughness: 0.35 }),
    );
    opening.userData.feature = 'board-pass-through';
    opening.position.set(side * (w / 2 + 0.02), h * 0.48, 0);
    group.add(opening);
  }

  if (isAoi) {
    for (const x of [-w * 0.22, w * 0.22]) {
      const serviceDoor = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.4, h * 0.3, 0.018),
        new THREE.MeshStandardMaterial({ color: '#d4d7d5', metalness: 0.12, roughness: 0.48 }),
      );
      serviceDoor.userData.feature = 'front-service-doors';
      serviceDoor.position.set(x, h * 0.22, -d / 2 - 0.018);
      group.add(serviceDoor);
    }
  }

  addCommonDetails(group, w, h, d);
}

function addWaveSolderDetails(group: THREE.Group, w: number, h: number, d: number) {
  const processGroup = new THREE.Group();
  processGroup.userData.feature = 'wave-process-sections';
  const sectionWidth = w / 4;
  const sectionMat = new THREE.MeshStandardMaterial({ color: '#d8dad8', metalness: 0.16, roughness: 0.44 });
  for (let i = 0; i < 4; i++) {
    const section = new THREE.Mesh(
      new THREE.BoxGeometry(sectionWidth - 0.035, h * 0.48, 0.035),
      sectionMat,
    );
    section.position.set(-w / 2 + sectionWidth * (i + 0.5), h * 0.43, -d / 2 - 0.025);
    processGroup.add(section);
  }
  group.add(processGroup);

  const inspectionWindow = new THREE.Mesh(
    new THREE.BoxGeometry(sectionWidth * 0.72, h * 0.22, 0.025),
    new THREE.MeshStandardMaterial({ color: '#183139', emissive: '#123a45', emissiveIntensity: 0.08, roughness: 0.2 }),
  );
  inspectionWindow.userData.feature = 'inspection-window';
  inspectionWindow.position.set(sectionWidth * 0.5, h * 0.66, -d / 2 - 0.05);
  group.add(inspectionWindow);

  const controlConsole = new THREE.Mesh(
    new THREE.BoxGeometry(sectionWidth * 0.48, h * 0.5, 0.22),
    createControlPanelMaterial(),
  );
  controlConsole.userData.feature = 'end-control-console';
  controlConsole.position.set(w / 2 + sectionWidth * 0.18, h * 0.48, -d * 0.22);
  group.add(controlConsole);

  for (const side of [-1, 1]) {
    const boardOpening = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, h * 0.16, d * 0.5),
      new THREE.MeshStandardMaterial({ color: '#26363b', roughness: 0.35 }),
    );
    boardOpening.userData.feature = 'board-pass-through';
    boardOpening.position.set(side * (w / 2 + 0.02), h * 0.48, 0);
    group.add(boardOpening);
  }

  const exhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.38, 16),
    new THREE.MeshStandardMaterial({ color: '#aeb8ba', metalness: 0.5, roughness: 0.35 }),
  );
  exhaust.position.set(w * 0.18, h + 0.2, 0);
  group.add(exhaust);
  addCommonDetails(group, w, h, d);
}

function addCoatingLineDetails(group: THREE.Group, w: number, h: number, d: number) {
  const moduleFeatures = ['loader-module', 'coating-module', 'curing-module', 'unloader-module'] as const;
  const moduleFractions = [0.18, 0.27, 0.37, 0.18];
  const moduleMat = new THREE.MeshStandardMaterial({ color: '#d9dcda', metalness: 0.14, roughness: 0.46 });
  let cursor = -w / 2;

  moduleFeatures.forEach((feature, index) => {
    const moduleWidth = w * moduleFractions[index];
    const module = new THREE.Mesh(
      new THREE.BoxGeometry(moduleWidth - 0.035, h * (index === 2 ? 0.72 : 0.5), 0.04),
      moduleMat,
    );
    module.userData.feature = feature;
    module.position.set(cursor + moduleWidth / 2, h * (index === 2 ? 0.55 : 0.4), -d / 2 - 0.025);
    group.add(module);
    cursor += moduleWidth;
  });

  const coatingWindow = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.2, h * 0.24, 0.025),
    new THREE.MeshStandardMaterial({ color: '#17333a', emissive: '#16404a', emissiveIntensity: 0.08, roughness: 0.18 }),
  );
  coatingWindow.position.set(-w * 0.275, h * 0.56, -d / 2 - 0.055);
  group.add(coatingWindow);

  const curingExhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.13, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: '#aeb8ba', metalness: 0.5, roughness: 0.35 }),
  );
  curingExhaust.position.set(w * 0.12, h + 0.17, 0);
  group.add(curingExhaust);
  addCommonDetails(group, w, h, d);
}

function addXrayDetails(group: THREE.Group, w: number, h: number, d: number) {
  const shieldedDoor = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.7, h * 0.72, 0.055),
    new THREE.MeshStandardMaterial({ color: '#cfd3d1', metalness: 0.22, roughness: 0.42 }),
  );
  shieldedDoor.userData.feature = 'shielded-door';
  shieldedDoor.position.set(-w * 0.08, h * 0.56, -d / 2 - 0.035);
  group.add(shieldedDoor);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, h * 0.32, 0.045),
    new THREE.MeshStandardMaterial({ color: '#343b3d', metalness: 0.4, roughness: 0.36 }),
  );
  handle.position.set(w * 0.2, h * 0.56, -d / 2 - 0.085);
  group.add(handle);

  const warningPlate = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.18, h * 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: '#e0b93f', roughness: 0.48 }),
  );
  warningPlate.userData.feature = 'xray-warning';
  warningPlate.position.set(-w * 0.22, h * 0.82, -d / 2 - 0.075);
  group.add(warningPlate);

  const controlConsole = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.28, h * 0.48, 0.2),
    createControlPanelMaterial(),
  );
  controlConsole.userData.feature = 'side-control-console';
  controlConsole.position.set(w / 2 + w * 0.1, h * 0.55, -d * 0.28);
  group.add(controlConsole);
  addCommonDetails(group, w, h, d);
}

function addEnvironmentalChamberDetails(group: THREE.Group, w: number, h: number, d: number) {
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.68, h * 0.62, 0.05),
    new THREE.MeshStandardMaterial({ color: '#d8dcda', metalness: 0.18, roughness: 0.44 }),
  );
  door.position.set(-w * 0.08, h * 0.6, -d / 2 - 0.035);
  group.add(door);

  const window = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.35, h * 0.28, 0.025),
    new THREE.MeshStandardMaterial({ color: '#18333a', emissive: '#153d46', emissiveIntensity: 0.07, roughness: 0.18 }),
  );
  window.userData.feature = 'environment-window';
  window.position.set(-w * 0.08, h * 0.63, -d / 2 - 0.075);
  group.add(window);

  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, h * 0.25, 0.04),
    new THREE.MeshStandardMaterial({ color: '#333b3d', metalness: 0.42, roughness: 0.36 }),
  );
  latch.userData.feature = 'door-latch';
  latch.position.set(w * 0.31, h * 0.58, -d / 2 - 0.085);
  group.add(latch);

  const controller = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.2, h * 0.2, 0.05),
    createControlPanelMaterial(),
  );
  controller.userData.feature = 'temperature-controller';
  controller.position.set(w * 0.34, h * 0.76, -d / 2 - 0.055);
  group.add(controller);

  const machineBay = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.84, h * 0.2, 0.035),
    new THREE.MeshStandardMaterial({ color: '#667174', metalness: 0.25, roughness: 0.52 }),
  );
  machineBay.userData.feature = 'lower-machine-bay';
  machineBay.position.set(0, h * 0.14, -d / 2 - 0.035);
  group.add(machineBay);
  addCommonDetails(group, w, h, d);
}

function addReflowOvenDetails(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  // 回流焊特定细节（HELLER 1809EXL）
  // 实物辨识特征：沿产线方向延伸的九段炉体、顶部排风口和端部控制台。
  group.userData.feature = 'nine-zone-low-profile-body';
  const lidMat = new THREE.MeshStandardMaterial({ color: '#d5d8d6', metalness: 0.32, roughness: 0.38 });
  const seamMat = new THREE.MeshStandardMaterial({ color: '#8d989a', metalness: 0.42, roughness: 0.36 });
  const zoneWidth = w / 9;
  for (let i = 0; i < 9; i++) {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(zoneWidth - 0.035, 0.08, d * 0.88), lidMat);
    lid.userData.feature = 'heated-zone-lid';
    lid.position.set(-w / 2 + zoneWidth * (i + 0.5), h + 0.035, 0);
    group.add(lid);

    if (i < 8) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, h * 0.62, d + 0.018), seamMat);
      seam.position.set(-w / 2 + zoneWidth * (i + 1), h * 0.58, 0);
      group.add(seam);
    }
  }

  for (const x of [-w / 2 - 0.02, w / 2 + 0.02]) {
    const opening = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, h * 0.22, d * 0.52),
      new THREE.MeshStandardMaterial({ color: '#263337', roughness: 0.4 }),
    );
    opening.userData.feature = 'board-pass-through';
    opening.position.set(x, h * 0.4, 0);
    group.add(opening);
  }

  // 1. 九温区沿产线 X 轴排列；只表达外部检修分段，避免把不可见的炉内灯管画在机壳外。
  for (let i = 1; i < 9; i++) {
    const accessSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, h * 0.42, d * 0.76),
      new THREE.MeshStandardMaterial({ color: '#aeb7b8', roughness: 0.5, metalness: 0.28 }),
    );
    accessSeam.position.set(-w / 2 + zoneWidth * i, h * 0.52, 0);
    accessSeam.userData.feature = 'heated-zone-seam';
    group.add(accessSeam);
  }

  // 2. 传送带机制（下方驱动）
  const beltPulley = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, w * 0.85, 32),
    new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.5, metalness: 0.3 }),
  );
  beltPulley.rotation.z = Math.PI / 2;
  beltPulley.position.set(0, 0.08, d * 0.45);
  group.add(beltPulley);

  addCommonDetails(group, w, h, d);
}

function addTestInstrumentDetails(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  if (eq.id === 'SZ-INSP-061') {
    addCmw100Details(group, w, h, d);
    return;
  }

  // 测试仪特定细节（R&S CMW100）
  // 1. 屏幕（大面积，更紧凑的设计）
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.85, h * 0.55, 0.025),
    new THREE.MeshStandardMaterial({
      color: '#050505',
      emissive: '#00aa00',
      emissiveIntensity: 0.15,
      roughness: 0.1,
      metalness: 0.1,
    }),
  );
  screen.position.set(0, h * 0.65, -d / 2 - 0.015);
  group.add(screen);

  // 2. 屏幕边框（金属框架）
  const screenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.88, h * 0.58, 0.028),
    new THREE.MeshStandardMaterial({ color: '#404040', roughness: 0.3, metalness: 0.5 }),
  );
  screenFrame.position.set(0, h * 0.65, -d / 2 - 0.01);
  group.add(screenFrame);

  // 3. 按钮/旋钮区（屏幕下方，更密集）
  const controlAreaY = h * 0.25;
  for (let i = 0; i < 8; i++) {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.018, 16),
      new THREE.MeshStandardMaterial({ color: '#555555', roughness: 0.5, metalness: 0.4 }),
    );
    knob.position.set(
      -w * 0.35 + i * 0.1,
      controlAreaY,
      -d / 2 - 0.035,
    );
    group.add(knob);
  }

  // 4. 指示灯排列（旋钮上方）
  for (let i = 0; i < 8; i++) {
    const indicator = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 8, 8),
      new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? '#ff3333' : '#33ff33',
        emissive: i % 3 === 0 ? '#ff3333' : '#33ff33',
        emissiveIntensity: 0.8,
      }),
    );
    indicator.position.set(
      -w * 0.35 + i * 0.1,
      controlAreaY + 0.035,
      -d / 2 - 0.04,
    );
    group.add(indicator);
  }

  // 5. RF 连接器口（背面，SMA 连接器风格）
  const connectorPositions = [
    [-w * 0.3, h * 0.4, d / 2],
    [-w * 0.1, h * 0.4, d / 2],
    [w * 0.1, h * 0.4, d / 2],
    [w * 0.3, h * 0.4, d / 2],
  ];

  for (const pos of connectorPositions) {
    // 连接器主体
    const connector = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: '#ffcc99', roughness: 0.4, metalness: 0.7 }),
    );
    connector.position.set(pos[0], pos[1], pos[2]);
    group.add(connector);

    // 中心针
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.035, 8),
      new THREE.MeshStandardMaterial({ color: '#ccaa88', roughness: 0.3, metalness: 0.8 }),
    );
    pin.position.set(pos[0], pos[1], pos[2] + 0.015);
    group.add(pin);
  }

  // 6. 侧面透气孔（散热）
  for (let side = -1; side <= 1; side += 2) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const hole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.015, 8),
          new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.8 }),
        );
        hole.rotation.z = Math.PI / 2;
        hole.position.set(
          side * (w / 2 + 0.008),
          h * 0.3 + row * 0.12,
          -d * 0.3 + col * 0.15,
        );
        group.add(hole);
      }
    }
  }

  // 7. 手柄（顶部两侧）
  for (let side = -1; side <= 1; side += 2) {
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.08, d * 0.6),
      new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.5 }),
    );
    handle.position.set(side * (w / 2 - 0.05), h - 0.04, 0);
    group.add(handle);
  }

  addCommonDetails(group, w, h, d);
}

function addCmw100Details(group: THREE.Group, w: number, h: number, d: number) {
  const frontPanel = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.88, h * 0.68, 0.04),
    new THREE.MeshStandardMaterial({ color: '#e3e5df', metalness: 0.28, roughness: 0.4 }),
  );
  frontPanel.userData.feature = 'cmw-front-panel';
  frontPanel.position.set(0, h * 0.54, -d / 2 - 0.03);
  group.add(frontPanel);

  const connectorGroup = new THREE.Group();
  connectorGroup.userData.feature = 'rf-connectors';
  for (let i = 0; i < 8; i++) {
    const connector = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.015, 16),
      new THREE.MeshStandardMaterial({ color: '#d6ad70', metalness: 0.7, roughness: 0.3 }),
    );
    connector.rotation.x = Math.PI / 2;
    connector.position.set(-w * 0.37 + i * w * 0.1057, h * 0.42, -d / 2 - 0.065);
    connectorGroup.add(connector);
  }
  group.add(connectorGroup);

  const handleGroup = new THREE.Group();
  handleGroup.userData.feature = 'rack-handles';
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, h * 1.06, 0.04),
      new THREE.MeshStandardMaterial({ color: '#151a1c', metalness: 0.35, roughness: 0.42 }),
    );
    handle.position.set(side * w * 0.43, h * 0.54, -d / 2 - 0.07);
    handleGroup.add(handle);
  }
  group.add(handleGroup);
  addCommonDetails(group, w, h, d);
}

function addCommonDetails(group: THREE.Group, w: number, h: number, d: number) {
  // 通用细节只保留真实设备普遍存在的信号灯与支腿。

  // 仅为大型核心设备保留信号塔，避免 76 组彩灯造成玩具化视觉。
  if (h >= 1.4 && w >= 1.1) {
    const towerX = w / 2 - 0.12;
    const towerZ = d / 2 - 0.1;
    const lightRadius = 0.032;
    const lightSpacing = 0.058;

    const towerColors: ('red' | 'yellow' | 'green')[] = ['red', 'yellow', 'green'];
    const statusLights: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const light = new THREE.Mesh(
        new THREE.CylinderGeometry(lightRadius, lightRadius, 0.052, 20),
        createStatusLightMaterial(towerColors[i]),
      );
      light.position.set(towerX, h + 0.3 + (2 - i) * lightSpacing, towerZ);
      light.userData.isStatusLight = true;
      light.userData.lightType = towerColors[i];
      group.add(light);
      statusLights.push(light);
    }
    const collarMat = new THREE.MeshStandardMaterial({color: '#b8beb6', metalness: .4, roughness: .4});
    for (let i = 0; i <= 3; i++) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .006, 20), collarMat);
      collar.position.set(towerX, h + .274 + i * lightSpacing, towerZ);
      group.add(collar);
    }
    group.userData.statusLights = statusLights;

    const towerPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: '#566166', roughness: 0.4, metalness: 0.6 }),
    );
    towerPole.position.set(towerX, h + 0.14, towerZ);
    group.add(towerPole);

    const towerBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.018, 0.065),
      new THREE.MeshStandardMaterial({ color: '#667174', roughness: 0.35, metalness: 0.7 }),
    );
    towerBase.position.set(towerX, h + 0.01, towerZ);
    group.add(towerBase);
  }

  // 支腿（A 级大型设备）
  if (h > 1.0) {
    const legGeo = new THREE.BoxGeometry(0.1, 0.18, 0.1);
    const legMat = createMachineBodyMaterial('dark');
    const corners: [number, number][] = [
      [-w / 2 + 0.15, -d / 2 + 0.15],
      [w / 2 - 0.15, -d / 2 + 0.15],
      [-w / 2 + 0.15, d / 2 - 0.15],
      [w / 2 - 0.15, d / 2 - 0.15],
    ];
    for (const [x, z] of corners) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(x, 0.09, z);
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);

      // 支腿垫脚（防滑）
      const footPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8),
        new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.8 }),
      );
      footPad.position.set(x, 0.01, z);
      group.add(footPad);
    }
  }
}

function addGenericDetails(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  // 通用设备细节（后备方案）
  const panelW = Math.min(w * 0.7, 0.8);
  const panelH = Math.min(h * 0.5, 0.6);
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(panelW, panelH, 0.05),
    createControlPanelMaterial(),
  );
  panel.position.set(0, h * 0.7, -d / 2 - 0.025);
  group.add(panel);

  addCommonDetails(group, w, h, d);
}

function addTopSign(group: THREE.Group, eq: Equipment, w: number, h: number, d: number) {
  // 顶部品牌标识牌（基于实物照片改进 - 显示品牌英文名）
  const brandName = extractBrandEnglishName(eq.brand);
  const logoColor = brandColor(eq.brand);

  // 品牌标识牌（更大，显示文字）
  const signMat = createBrandLabelMaterial(brandName, logoColor);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.75, 0.12, d * 0.35),
    signMat,
  );
  sign.position.set(0, h + 0.14, d * 0.15);
  sign.castShadow = true;
  group.add(sign);

  // 编号牌（小牌，机器右侧 +x 方向）
  const idPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.35, 0.12),
    new THREE.MeshStandardMaterial({
      color: '#fff5dc',
      emissive: '#fff5dc',
      emissiveIntensity: 0.3,
      roughness: 0.5,
    }),
  );
  idPlate.position.set(w / 2 + 0.015, h * 0.5, 0);
  idPlate.rotation.y = Math.PI / 2;
  group.add(idPlate);
}

function brandColor(brand: string): string {
  if (brand.includes('雅马哈') || brand.includes('YAMAHA')) return '#d11a1a';
  if (brand === 'HELLER') return '#1a3540';
  if (brand.includes('德森')) return '#1e6fb8';
  if (brand.includes('R&S')) return '#0a3d62';
  if (brand.includes('索莘')) return '#5d9c6b';
  if (brand.includes('普源')) return '#c4645c';
  if (brand.includes('信而泰')) return '#9c7bc5';
  if (brand.includes('启亚')) return '#c49c5c';
  if (brand.includes('优利德') || brand.includes('优利得')) return '#3f7d8c';
  if (brand.includes('美瑞克')) return '#5c8cc4';
  if (brand.includes('诺克')) return '#8b939b';
  if (brand.includes('上海索莘')) return '#5d9c6b';
  if (brand.includes('拓普瑞')) return '#5ba9bf';
  if (brand.includes('仪迪')) return '#b5d67a';
  if (brand.includes('艾维泰科')) return '#d6b27a';
  if (brand.includes('舒美')) return '#7ba3c5';
  if (brand.includes('青岛一卓')) return '#7dbfa3';
  if (brand.includes('青岛诺克')) return '#8b939b';
  if (brand.includes('开腾')) return '#c58c7b';
  if (brand.includes('三番')) return '#5c8cc4';
  if (brand.includes('胜利')) return '#c44c4c';
  if (brand.includes('广陆')) return '#3f7d8c';
  if (brand.includes('易科讯')) return '#9c7bc5';
  if (brand.includes('鼎佳')) return '#7a8088';
  return '#5ba9bf';
}

function extractBrandEnglishName(brand: string): string {
  // 从中文品牌名中提取或映射到英文
  if (brand.includes('雅马哈') || brand.includes('YAMAHA')) return 'YAMAHA';
  if (brand === 'HELLER') return 'HELLER';
  if (brand.includes('德森')) return 'DESEN';
  if (brand.includes('R&S')) return 'R&S';
  if (brand.includes('索莘')) return 'SUOSHEN';
  if (brand.includes('普源')) return 'RIGOL';
  if (brand.includes('信而泰')) return 'XINJE';
  if (brand.includes('启亚')) return 'QIYA';
  if (brand.includes('优利德') || brand.includes('优利得')) return 'UNI-T';
  if (brand.includes('美瑞克')) return 'METRIX';
  if (brand.includes('诺克')) return 'NOKIA';
  if (brand.includes('拓普瑞')) return 'TOPRI';
  if (brand.includes('仪迪')) return 'YIDI';
  if (brand.includes('艾维泰科')) return 'AVTCO';
  if (brand.includes('舒美')) return 'SHUMAI';
  if (brand.includes('艾维泰科')) return 'AVTCO';
  if (brand.includes('开腾')) return 'KAITEN';
  if (brand.includes('三番')) return 'SANFAN';
  if (brand.includes('胜利')) return 'VICTORY';
  if (brand.includes('广陆')) return 'GUANGLU';
  if (brand.includes('易科讯')) return 'ECOWIN';
  if (brand.includes('鼎佳')) return 'DINGJIA';
  return 'EQUIP';
}

/**
 * 产线传输带（C 级设备专用，但为了视觉丰富也给 B 级加）
 */
export function addConveyorBelt(group: THREE.Group, w: number, h: number, d: number) {
  // 皮带（薄板）
  const beltMat = new THREE.MeshStandardMaterial({
    color: '#2a2f35',
    roughness: 0.8,
  });
  const belt = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d * 0.9), beltMat);
  belt.position.y = h + 0.01;
  group.add(belt);
  // 支架
  const supportGeo = new THREE.BoxGeometry(0.04, h * 0.6, 0.04);
  const supportMat = new THREE.MeshStandardMaterial({ color: '#7a8088', metalness: 0.5 });
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
    const s = new THREE.Mesh(supportGeo, supportMat);
    s.position.set(x, h * 0.3, 0);
    s.castShadow = true;
    group.add(s);
  }
}
