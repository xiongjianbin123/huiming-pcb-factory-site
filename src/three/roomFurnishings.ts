import * as THREE from 'three';
import { ROOM_FURNISHINGS } from './roomFurnishingLayout.ts';
import {
  getCartonTextures,
  getEsdMatTextures,
  getExhibitionTotemTexture,
  getMicroSurfaceTextures,
} from './proceduralTextures.ts';

export function buildRoomFurnishings(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'planned-room-furnishings';
  root.userData.placementStatus = 'planned-furnishing';

  const brushed = getMicroSurfaceTextures('brushed-metal');
  const powder = getMicroSurfaceTextures('powder-coat');
  const esdTex = getEsdMatTextures(2, 1);
  const cartonTex = getCartonTextures();

  const steel = new THREE.MeshPhysicalMaterial({
    color: '#b4c1c8',
    metalness: 0.82,
    roughness: 0.26,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.0003,
    clearcoat: 0.24,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.4,
  });
  const chrome = new THREE.MeshPhysicalMaterial({
    color: '#d6dfe3',
    metalness: 0.92,
    roughness: 0.16,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.00024,
    clearcoat: 0.28,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.55,
  });
  const blue = new THREE.MeshPhysicalMaterial({
    color: '#215d75',
    metalness: 0.26,
    roughness: 0.34,
    roughnessMap: powder.roughnessMap,
    bumpMap: powder.bumpMap,
    bumpScale: 0.00025,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
  });
  const dark = new THREE.MeshPhysicalMaterial({
    color: '#242e33',
    metalness: 0.42,
    roughness: 0.38,
    roughnessMap: powder.roughnessMap,
    bumpMap: powder.bumpMap,
    bumpScale: 0.00022,
    clearcoat: 0.26,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.05,
  });
  const white = new THREE.MeshPhysicalMaterial({
    color: '#edede8',
    metalness: 0.14,
    roughness: 0.32,
    roughnessMap: powder.roughnessMap,
    bumpMap: powder.bumpMap,
    bumpScale: 0.00024,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.2,
  });
  const carton = new THREE.MeshStandardMaterial({
    color: cartonTex ? '#ffffff' : '#bd8f55',
    map: cartonTex?.map ?? null,
    roughnessMap: cartonTex?.roughnessMap ?? null,
    bumpMap: cartonTex?.bumpMap ?? null,
    bumpScale: cartonTex ? 0.003 : 0,
    roughness: 0.88,
    metalness: 0.02,
  });
  const tape = new THREE.MeshStandardMaterial({ color: '#e2cba2', roughness: 0.52, metalness: 0.04 });
  const green = new THREE.MeshStandardMaterial({
    color: esdTex ? '#ffffff' : '#328a77',
    map: esdTex?.map ?? null,
    roughnessMap: esdTex?.roughnessMap ?? null,
    bumpMap: esdTex?.bumpMap ?? null,
    bumpScale: esdTex ? 0.0022 : 0,
    roughness: 0.64,
    metalness: 0.04,
    envMapIntensity: 0.72,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#bfe3ec',
    metalness: 0.04,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.52,
    reflectivity: 0.95,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const light = new THREE.MeshStandardMaterial({
    color: '#f5ffff',
    emissive: '#d6f2ff',
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16);

  function box(
    g: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    role = '',
  ) {
    const m = new THREE.Mesh(cube, material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.visualRole = role;
    g.add(m);
    return m;
  }

  function round(
    g: THREE.Object3D,
    r: number,
    h: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    role = '',
  ) {
    const m = new THREE.Mesh(cylinder, material);
    m.scale.set(r, h, r);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.userData.visualRole = role;
    g.add(m);
    return m;
  }

  function bin(g: THREE.Object3D, x: number, y: number, z: number, w = 0.36) {
    box(g, w, 0.025, 0.3, x, y, z, dark, 'esd-bin');
    for (const side of [-1, 1]) box(g, 0.022, 0.2, 0.3, x + side * (w / 2 - 0.011), y + 0.1, z, dark);
    box(g, w, 0.2, 0.022, x, y + 0.1, z - 0.14, dark);
    box(g, w, 0.11, 0.022, x, y + 0.055, z + 0.14, blue);
    box(g, 0.1, 0.045, 0.006, x, y + 0.065, z + 0.155, white);
    for (let i = 0; i < 3; i++) box(g, 0.045, 0.065, 0.13, x + (i - 1) * 0.07, y + 0.047, z, green);
  }

  function packageBox(g: THREE.Object3D, x: number, y: number, z: number) {
    box(g, 0.43, 0.28, 0.4, x, y + 0.14, z, carton, 'material-carton');
    box(g, 0.06, 0.005, 0.4, x, y + 0.282, z, tape);
    box(g, 0.15, 0.08, 0.004, x + 0.06, y + 0.15, z + 0.202, white);
    for (let i = 0; i < 5; i++) box(g, 0.008, 0.042, 0.006, x + 0.02 + i * 0.018, y + 0.15, z + 0.206, dark);
  }

  function reel(g: THREE.Object3D, x: number, y: number, z: number) {
    for (const offset of [-0.035, 0.035]) {
      const m = round(g, 0.13, 0.015, x + offset, y + 0.13, z, white, 'component-reel');
      m.rotation.z = Math.PI / 2;
    }
    const spool = round(g, 0.095, 0.065, x, y + 0.13, z, dark);
    spool.rotation.z = Math.PI / 2;
    const hub = round(g, 0.032, 0.086, x, y + 0.13, z, blue);
    hub.rotation.z = Math.PI / 2;
  }

  for (const f of ROOM_FURNISHINGS) {
    const g = new THREE.Group();
    g.name = f.id;
    g.position.set(f.x, 0.21, f.z);
    g.rotation.y = f.rotation;
    g.userData.placementStatus = 'planned-furnishing';
    g.userData.roomId = f.roomId;
    // Air shower collision is attached only to its side panels, never its overhead opening.
    if (f.kind !== 'air-shower' && f.kind !== 'lockers') g.userData.isWalkObstacle = true;
    root.add(g);
    const w = f.width;
    const d = f.depth;

    if (f.kind === 'rack' || f.kind === 'shoe-rack') {
      const height = f.kind === 'rack' ? 2.25 : 0.88;
      const levels = f.kind === 'rack' ? 4 : 3;
      for (const x of [-w / 2 + 0.025, w / 2 - 0.025]) {
        for (const z of [-d / 2 + 0.025, d / 2 - 0.025]) {
          box(g, 0.05, height, 0.05, x, height / 2, z, blue);
        }
        // Horizontal end-frame stabilizer tie bars (strictly inside bounds).
        if (f.kind === 'rack') {
          for (const ty of [0.55, 1.35, 2.05]) {
            box(g, 0.022, 0.026, d - 0.08, x, ty, 0, steel);
          }
        }
      }
      for (let level = 0; level < levels; level++) {
        const y = 0.13 + level * (height - 0.25) / levels;
        box(g, w, 0.04, d, 0, y, 0, steel);
        // Brushed front beam lip & inventory label rail (flush inside d/2).
        if (f.kind === 'rack') {
          box(g, w - 0.08, 0.028, 0.008, 0, y, d / 2 - 0.004, chrome);
          box(g, 0.28, 0.022, 0.004, 0, y, d / 2 - 0.002, white);
        }
        const count = Math.floor(w / 0.55);
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * 0.53;
          if (f.kind === 'shoe-rack') {
            for (const offset of [-0.11, 0.11]) {
              box(g, 0.14, 0.09, 0.28, x + offset, y + 0.075, 0, white, 'cleanroom-shoe');
            }
          } else if (level === 0 || level === 3) {
            packageBox(g, x, y + 0.023, 0);
          } else if (level === 1) {
            bin(g, x, y + 0.04, 0);
          } else {
            for (let r = 0; r < 3; r++) reel(g, x + (r - 1) * 0.12, y + 0.025, 0);
          }
        }
      }
      box(g, w, 0.035, 0.035, 0, height - 0.04, -d / 2 + 0.025, steel);
    } else if (f.kind === 'stool') {
      round(g, 0.2, 0.065, 0, 0.51, 0, dark, 'work-stool');
      round(g, 0.025, 0.44, 0, 0.26, 0, chrome);
      for (let i = 0; i < 4; i++) {
        const leg = box(g, 0.36, 0.035, 0.035, 0, 0.06, 0, steel);
        leg.rotation.y = i * Math.PI / 4;
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 8, 20), chrome);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.21;
      g.add(ring);
    } else if (f.kind === 'tool-bench' || f.kind === 'bench') {
      const h = f.kind === 'bench' ? 0.45 : 0.86;
      box(g, w, 0.065, d, 0, h, 0, f.kind === 'bench' ? blue : green);
      for (const x of [-w / 2 + 0.055, w / 2 - 0.055]) {
        for (const z of [-d / 2 + 0.055, d / 2 - 0.055]) {
          box(g, 0.04, h, 0.04, x, h / 2, z, steel);
        }
      }
      if (f.kind === 'tool-bench') {
        // Anodized front edge trim, lower footrest crossbar & overhead tool-hanger rail.
        box(g, w - 0.004, 0.024, 0.012, 0, h - 0.02, d / 2 - 0.006, chrome);
        box(g, w - 0.14, 0.028, 0.028, 0, 0.22, -d / 2 + 0.06, steel);
        for (const x of [-w / 2 + 0.035, w / 2 - 0.035]) {
          box(g, 0.035, 1.65, 0.035, x, 0.825, -d / 2 + 0.03, steel);
        }
        box(g, w - 0.08, 0.022, 0.022, 0, 1.36, -d / 2 + 0.045, chrome);
        box(g, w, 0.045, 0.16, 0, 1.63, -d / 2 + 0.085, steel);
        box(g, w - 0.08, 0.012, 0.1, 0, 1.601, -d / 2 + 0.085, light, 'task-light');
        bin(g, -0.5, 0.9, 0);
        bin(g, 0.02, 0.9, 0);
        box(g, 0.18, 0.12, 0.17, 0.52, 0.96, 0, dark, 'solder-station');
        box(g, 0.075, 0.038, 0.005, 0.52, 0.975, 0.086, light);
        const iron = round(g, 0.018, 0.22, 0.61, 1.02, 0.09, blue);
        iron.rotation.z = 0.7;
      }
    } else if (f.kind === 'cart') {
      for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) {
        for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) {
          const wheel = round(g, 0.07, 0.045, x, 0.07, z, dark, 'cart-wheel');
          wheel.rotation.x = Math.PI / 2;
          box(g, 0.025, 0.85, 0.025, x, 0.5, z, chrome);
        }
      }
      for (const y of [0.2, 0.66]) {
        box(g, w, 0.035, d, 0, y, 0, steel);
        // Subtle perimeter containment rim on ESD cart trays (strictly inside w x d).
        for (const sz of [-1, 1]) box(g, w, 0.022, 0.014, 0, y + 0.024, sz * (d / 2 - 0.007), chrome);
        for (const sx of [-1, 1]) box(g, 0.014, 0.022, d - 0.028, sx * (w / 2 - 0.007), y + 0.024, 0, chrome);
        bin(g, -0.18, y + 0.03, 0);
        bin(g, 0.19, y + 0.03, 0);
      }
      box(g, w - 0.12, 0.025, 0.025, 0, 0.94, -d / 2 + 0.08, chrome);
    } else if (f.kind === 'lockers') {
      const n = 6;
      const cw = w / n;
      const collider = box(g, w, 1.95, d, 0, 0.975, 0, white);
      collider.visible = false;
      collider.userData.isWalkObstacle = true;

      box(g, w, 1.9, 0.035, 0, 0.99, -d / 2 + 0.02, white);
      box(g, w, 0.05, d, 0, 0.065, 0, chrome);
      box(g, w, 0.05, d, 0, 1.95, 0, white);
      for (let i = 0; i <= n; i++) {
        box(g, 0.025, 1.86, d, -w / 2 + 0.0125 + i * (w - 0.025) / n, 1.01, 0, white);
      }
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * cw;
        if (i === 2) {
          const hinge = new THREE.Group();
          hinge.name = 'changing-locker-door';
          hinge.position.set(x - cw / 2 + 0.02, 0, d / 2 - 0.04);
          hinge.userData.dynamicFurnishing = true;
          hinge.userData.isWalkObstacle = true;
          g.add(hinge);
          box(hinge, cw - 0.04, 1.82, 0.025, (cw - 0.04) / 2, 1.01, 0, white);
          box(hinge, 0.024, 0.16, 0.025, cw - 0.12, 1.05, 0.025, chrome, 'locker-handle');
          for (let vent = 0; vent < 4; vent++) {
            box(hinge, 0.24, 0.012, 0.005, (cw - 0.04) / 2, 0.35 + vent * 0.04, 0.015, dark);
          }

          box(g, cw - 0.04, 0.035, d, x, 1.7, 0, steel);
          box(g, 0.035, 0.04, 0.52, x, 1.58, 0, chrome);
          box(g, 0.3, 0.72, 0.055, x, 1.12, 0.02, blue, 'hanging-coat');
          for (const side of [-1, 1]) {
            const sleeve = box(g, 0.11, 0.43, 0.055, x + side * 0.17, 1.25, 0.02, blue);
            sleeve.rotation.z = side * 0.3;
          }
          box(g, 0.12, 0.12, 0.06, x, 1.53, 0.02, white);
        } else {
          box(g, cw - 0.04, 1.82, 0.025, x, 1.01, d / 2 - 0.02, white);
          box(g, 0.024, 0.16, 0.04, x + cw * 0.29, 1.05, d / 2 - 0.035, chrome, 'locker-handle');
          for (let vent = 0; vent < 4; vent++) {
            box(g, 0.24, 0.012, 0.005, x, 0.35 + vent * 0.04, d / 2 - 0.004, dark);
          }
          box(g, 0.1, 0.04, 0.005, x, 1.75, d / 2 - 0.004, blue);
        }
      }
    } else if (f.kind === 'bin') {
      box(g, w, 0.62, d, 0, 0.31, 0, blue);
      box(g, w, 0.06, d, 0, 0.65, 0, dark);
      box(g, 0.18, 0.035, 0.15, 0, 0.689, 0, chrome);
    } else if (f.kind === 'air-shower') {
      for (const side of [-1, 1]) {
        const panel = box(g, 0.16, 2.2, d, side * (w / 2 - 0.08), 1.1, 0, white);
        panel.userData.isWalkObstacle = true;
        // Brushed stainless HEPA plenum wall liner & lower stainless kickplate.
        box(g, 0.012, 1.28, d - 0.28, side * (w / 2 - 0.166), 1.18, 0, chrome);
        box(g, 0.012, 0.18, d - 0.12, side * (w / 2 - 0.166), 0.09, 0, steel);
        for (const y of [0.6, 1.1, 1.6]) {
          for (const z of [-0.48, 0.48]) {
            const nozzle = round(g, 0.055, 0.03, side * (w / 2 - 0.185), y, z, dark, 'air-nozzle');
            nozzle.rotation.z = Math.PI / 2;
            const rim = round(g, 0.032, 0.038, side * (w / 2 - 0.2), y, z, chrome);
            rim.rotation.z = Math.PI / 2;
          }
        }
        // Architectural glass observation sidelight with anodized trim stiles.
        box(g, 0.025, 1.72, 0.25, side * (w / 2 - 0.21), 1.12, d / 2 - 0.14, glass);
        box(g, 0.03, 0.03, 0.27, side * (w / 2 - 0.21), 1.98, d / 2 - 0.14, chrome);
        box(g, 0.03, 0.03, 0.27, side * (w / 2 - 0.21), 0.26, d / 2 - 0.14, chrome);
      }
      box(g, w, 0.17, d, 0, 2.23, 0, white);
      // Recessed stainless canopy luminaire bezel & control keypad housing.
      box(g, 0.84, 0.02, 0.18, 0, 2.14, 0, chrome);
      box(g, 0.16, 0.14, 0.012, w / 2 - 0.08, 1.63, d / 2 - 0.008, dark);
      const indicator = box(
        g,
        0.16,
        0.07,
        0.015,
        w / 2 - 0.08,
        1.8,
        d / 2 - 0.01,
        new THREE.MeshStandardMaterial({ color: '#dba744', emissive: '#dba744', emissiveIntensity: 0.9 }),
      );
      indicator.name = 'air-shower-indicator';
      indicator.userData.dynamicFurnishing = true;
      const airGeometry = new THREE.BufferGeometry();
      airGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36 * 3), 3));
      const air = new THREE.Points(
        airGeometry,
        new THREE.PointsMaterial({ color: '#a7efff', size: 0.025, transparent: true, opacity: 0.65, depthWrite: false }),
      );
      air.name = 'air-shower-flow';
      air.visible = false;
      air.frustumCulled = false;
      g.add(air);
      box(g, 0.75, 0.018, 0.12, 0, 2.135, 0, light);
      for (const x of [-0.32, 0.32]) {
        const fan = round(g, 0.17, 0.02, x, 2.325, 0, dark, 'air-fan');
        fan.userData.dynamicFurnishing = true;
        for (let i = 0; i < 3; i++) {
          const blade = box(fan, 0.65, 0.35, 0.12, 0, 0, 0, chrome);
          blade.rotation.y = i * Math.PI / 3;
        }
      }
    }
  }

  // Flagship museum gallery exhibition totems along the main south visitor observation corridor.
  // Batched under a single group so repeated titanium/brass/plinth parts collapse to ~4 InstancedMesh draw calls.
  const totemGroup = new THREE.Group();
  totemGroup.name = 'gallery-exhibition-totems';
  totemGroup.position.set(0, 0.21, 0);
  totemGroup.userData.placementStatus = 'planned-furnishing';
  totemGroup.userData.roomId = 'south-circulation';
  root.add(totemGroup);

  const brassTrim = new THREE.MeshPhysicalMaterial({
    color: '#c99c49',
    metalness: 0.86,
    roughness: 0.24,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.00024,
    clearcoat: 0.38,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.45,
  });
  const emeraldAccent = new THREE.MeshStandardMaterial({
    color: '#9cf6d2',
    emissive: '#34d399',
    emissiveIntensity: 1.15,
    roughness: 0.18,
  });
  const totemScreenGeo = new THREE.PlaneGeometry(0.64, 1.56);

  const totems = [
    {
      id: 'exhibition-totem-entrance',
      x: 13.7,
      z: 0.42,
      spec: {
        key: 'entrance',
        code: 'GALLERY · 01',
        eyebrow: 'HUIMING · SMART MANUFACTURING',
        titleLines: ['小洲云汇铭', '智能生产基地'],
        subtitle: 'SMT · DIP · 精密测试示范展厅',
      },
    },
    {
      id: 'exhibition-totem-smt',
      x: 25.4,
      z: 0.42,
      spec: {
        key: 'smt',
        code: 'ZONE · SMT 1 & 2',
        eyebrow: 'PRECISION SURFACE MOUNT',
        titleLines: ['SMT 精密贴装', '自动化示范区'],
        subtitle: '印刷 · 贴片 · 回流焊 · 光学检测',
      },
    },
    {
      id: 'exhibition-totem-lab',
      x: 38.2,
      z: 0.42,
      spec: {
        key: 'lab',
        code: 'CLEANROOM · QA',
        eyebrow: 'METROLOGY & RELIABILITY',
        titleLines: ['精密检测与', '洁净智造长廊'],
        subtitle: '全流程工艺可视化展示区',
      },
    },
  ];

  for (const t of totems) {
    // Grounded brushed stainless plinth + recessed emerald floating shadow-gap halo
    box(totemGroup, 0.78, 0.055, 0.24, t.x, 0.0275, t.z, chrome, 'exhibition-totem');
    box(totemGroup, 0.72, 0.014, 0.16, t.x, 0.062, t.z, emeraldAccent);
    // Monolithic dark-anodized titanium body
    box(totemGroup, 0.72, 1.88, 0.12, t.x, 1.01, t.z, dark, 'exhibition-totem');
    // Champagne-brass architectural side reveal inlays & top cap trim
    for (const sx of [-1, 1]) {
      box(totemGroup, 0.014, 1.88, 0.126, t.x + sx * 0.362, 1.01, t.z, brassTrim);
    }
    box(totemGroup, 0.735, 0.016, 0.128, t.x, 1.958, t.z, brassTrim);
    // Subtle rear vertical emerald hairline visible through the glass partition from inside the SMT aisle
    box(totemGroup, 0.014, 1.48, 0.008, t.x, 1.08, t.z - 0.062, emeraldAccent);

    // Backlit obsidian glass gallery display face (front +Z facing visitor corridor)
    const tex = getExhibitionTotemTexture(t.spec);
    const faceMat = new THREE.MeshPhysicalMaterial({
      color: tex ? '#ffffff' : '#0b1418',
      map: tex,
      emissive: new THREE.Color(tex ? '#ffffff' : '#102422'),
      emissiveMap: tex,
      emissiveIntensity: tex ? 0.36 : 0.15,
      metalness: 0.08,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.4,
    });
    const screen = new THREE.Mesh(totemScreenGeo, faceMat);
    screen.name = t.id;
    screen.position.set(t.x, 1.08, t.z + 0.062);
    screen.userData.visualRole = 'exhibition-totem-display';
    totemGroup.add(screen);
  }

  // Repeat stock geometry per furniture item while retaining distinct collision panels.
  root.updateMatrixWorld(true);
  for (const furniture of root.children) {
    const batches = new Map<string, THREE.Mesh[]>();
    furniture.traverse(object => {
      if (!(object instanceof THREE.Mesh) || object.userData.isWalkObstacle || Array.isArray(object.material) || object.material.transparent) return;
      let ancestor: THREE.Object3D | null = object;
      while (ancestor && ancestor !== furniture) {
        if (ancestor.userData.dynamicFurnishing) return;
        ancestor = ancestor.parent;
      }
      const key = `${object.geometry.uuid}:${object.material.uuid}:${object.userData.visualRole ?? ''}`;
      const batch = batches.get(key) ?? [];
      batch.push(object);
      batches.set(key, batch);
    });
    const inverse = furniture.matrixWorld.clone().invert();
    for (const meshes of batches.values()) {
      if (meshes.length < 2) continue;
      const instance = new THREE.InstancedMesh(meshes[0].geometry, meshes[0].material, meshes.length);
      instance.userData.visualRole = meshes[0].userData.visualRole;
      instance.castShadow = true;
      instance.receiveShadow = true;
      meshes.forEach((mesh, i) => instance.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)));
      // Move any child before removing its original parent (the fan blades have a hub parent).
      for (const mesh of meshes) {
        for (const child of [...mesh.children]) furniture.attach(child);
        mesh.removeFromParent();
      }
      furniture.add(instance);
    }
  }
  return root;
}
