import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Equipment } from '@/data/types';
import type { EquipmentArchetype } from './equipmentArchetypes';

/** Static hardware is batched by material; moving assemblies stay in their existing models. */
export function buildEquipmentSurfaceDetails(eq: Equipment, archetype: EquipmentArchetype) {
  const root = new THREE.Group();
  root.name = 'detail:equipment-hardware';
  const [w, h, d] = eq.sizeM;
  const mounted = ['bench-instrument', 'microscope', 'gauge-tool'].includes(archetype) ? 0.78 : 0;
  root.position.y = mounted;
  const groups = new Map<string, THREE.BufferGeometry[]>();
  const roles = new Set<string>();
  const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, color: string, role: string) => {
    geo.translate(x, y, z);
    const list = groups.get(color) ?? [];
    list.push(geo);
    groups.set(color, list);
    roles.add(role);
  };
  const box = (size: [number, number, number], p: [number, number, number], color: string, role: string) =>
    add(new THREE.BoxGeometry(...size), p[0], p[1], p[2], color, role);
  const cylinder = (radius: number, length: number, p: [number, number, number], color: string, role: string, axis = 'z') => {
    const geo = new THREE.CylinderGeometry(radius, radius, length, 14);
    if (axis === 'z') geo.rotateX(Math.PI / 2);
    if (axis === 'x') geo.rotateZ(Math.PI / 2);
    add(geo, p[0], p[1], p[2], color, role);
  };

  const steel = '#c6cfd1';
  const dark = '#1d2528';
  const rubber = '#1c2123';
  const ivory = '#e2e4de';
  const screw = Math.min(0.008, w * 0.016, h * 0.022);
  const cabinet = ![
    'transfer-conveyor', 'feeder-cart', 'esd-station', 'functional-test-station',
    'packing-machine', 'microscope', 'gauge-tool',
  ].includes(archetype);

  if (cabinet) {
    // Recessed side machined ventilation louvers, stainless surround bezels, fastener heads and access-panel seams.
    for (const side of [-1, 1]) {
      for (const y of [h * 0.12, h * 0.88]) {
        for (const z of [-d * 0.37, d * 0.37]) {
          cylinder(screw, 0.006, [side * (w / 2 + 0.004), y, z], steel, 'panel-fasteners', 'x');
          box([0.002, screw * 0.28, screw * 1.1], [side * (w / 2 + 0.008), y, z], dark, 'screw-slots');
        }
      }
      box([0.003, h * 0.76, 0.004], [side * (w / 2 + 0.002), h * 0.5, d * 0.32], dark, 'service-panel-seam');
      if (eq.id !== 'SZ-INSP-061') {
        const louverW = d * 0.23;
        const louverCenterY = h * (0.18 + 3.5 * 0.027);
        const louverH = h * (7 * 0.027) + Math.min(0.024, h * 0.036);
        // Machined stainless ventilation bezel trim
        box([0.003, 0.006, louverW + 0.016], [side * (w / 2 + 0.0025), louverCenterY + louverH / 2, d * 0.03], steel, 'side-vent-bezel');
        box([0.003, 0.006, louverW + 0.016], [side * (w / 2 + 0.0025), louverCenterY - louverH / 2, d * 0.03], steel, 'side-vent-bezel');
        for (let row = 0; row < 8; row++) {
          const slatGeo = new THREE.BoxGeometry(0.005, Math.min(0.008, h * 0.015), d * 0.22);
          slatGeo.rotateZ(side * 0.22);
          add(slatGeo, side * (w / 2 + 0.0035), h * (0.18 + row * 0.027), d * 0.03, dark, 'side-ventilation');
        }
        // Brushed aluminum model nameplate with 4 corner micro-rivets on cabinet side fascia
        if (h >= 0.65 && d >= 0.45) {
          const plateZ = -d * 0.24;
          const plateY = h * 0.78;
          const plateH = Math.min(0.055, h * 0.055);
          const plateW = Math.min(0.11, d * 0.16);
          box([0.003, plateH, plateW], [side * (w / 2 + 0.0025), plateY, plateZ], steel, 'model-nameplate');
          for (const dy of [-plateH * 0.36, plateH * 0.36]) {
            for (const dz of [-plateW * 0.38, plateW * 0.38]) {
              cylinder(0.0022, 0.004, [side * (w / 2 + 0.0045), plateY + dy, plateZ + dz], dark, 'nameplate-rivet', 'x');
            }
          }
        }
        // CNC recessed handle pocket, stainless interlock latch & dark titanium toe-kick plinth on tall cabinets
        if (h >= 1.1 && w >= 0.7) {
          // CNC recessed side handle pocket with inner stainless pull bar
          box([0.006, 0.088, 0.036], [side * (w / 2 + 0.0035), h * 0.46, d * 0.18], dark, 'cnc-handle-pocket');
          cylinder(0.0045, 0.068, [side * (w / 2 + 0.0075), h * 0.46, d * 0.18], steel, 'cnc-handle-bar', 'y');
          // Stainless interlock latch + striker plate along access seam
          box([0.005, 0.036, 0.016], [side * (w / 2 + 0.0035), h * 0.66, d * 0.31], steel, 'interlock-latch');
          cylinder(0.009, 0.008, [side * (w / 2 + 0.005), h * 0.52, d * 0.25], steel, 'side-panel-latch', 'x');
          box([0.004, 0.012, 0.003], [side * (w / 2 + 0.009), h * 0.52, d * 0.25], dark, 'side-panel-latch');
          box([0.006, 0.044, d * 0.86], [side * (w / 2 + 0.003), 0.046, 0], dark, 'side-base-plinth');
        }
      }
    }
    // Rear service recess & pneumatic FRL filter-regulator utility bulkhead (strictly within +0.06 envelope)
    for (const x of [-w * 0.3, w * 0.3]) {
      box([w * 0.18, 0.012, 0.005], [x, h * 0.09, d / 2 + 0.004], dark, 'rear-service-recess');
    }
    if (h >= 0.8 && w >= 0.5 && eq.id !== 'SZ-INSP-061') {
      box([Math.min(0.24, w * 0.26), Math.min(0.15, h * 0.15), 0.006], [0, h * 0.18, d / 2 + 0.004], dark, 'rear-utility-bulkhead');
      // Pneumatic FRL filter bowl & pressure regulator trim
      cylinder(0.014, 0.065, [-Math.min(0.055, w * 0.08), h * 0.19, d / 2 + 0.02], steel, 'pneumatic-filter-trim', 'y');
      cylinder(0.012, 0.055, [Math.min(0.055, w * 0.08), h * 0.19, d / 2 + 0.02], dark, 'pneumatic-regulator-trim', 'y');
      box([Math.min(0.14, w * 0.2), 0.014, 0.014], [0, h * 0.215, d / 2 + 0.018], steel, 'pneumatic-manifold-bar');
      for (const offset of [-0.045, 0.045]) {
        if (Math.abs(offset) < w * 0.35) {
          cylinder(0.011, 0.018, [offset, h * 0.14, d / 2 + 0.014], steel, 'rear-utility-coupler', 'z');
        }
      }
    }
  }

  if (['hero', 'pick-place', 'process-cabinet', 'inline-inspection', 'board-handler', 'environment-chamber', 'emc-rack'].includes(archetype)) {
    for (const x of [-w * 0.38, w * 0.38]) {
      for (const z of [-d * 0.34, d * 0.34]) {
        cylinder(Math.min(0.055, w * 0.055), 0.026, [x, 0.025, z], rubber, 'leveling-pad', 'y');
        cylinder(0.012, 0.07, [x, 0.065, z], steel, 'leveling-thread', 'y');
        cylinder(0.022, 0.012, [x, 0.052, z], steel, 'leveling-locknut', 'y');
      }
    }
  }

  if (archetype === 'board-handler') {
    for (let n = 0; n < 12; n++) {
      box([w * 0.4, 0.004, 0.009], [-w * 0.08, h * (0.4 + n * 0.024), -d / 2 - 0.082], ivory, 'magazine-pcb-slots');
    }
    for (const x of [-w * 0.36, w * 0.22]) {
      cylinder(0.011, h * 0.56, [x, h * 0.6, -d / 2 - 0.08], steel, 'magazine-lift-guide', 'y');
    }
    cylinder(0.035, 0.065, [w * 0.32, h * 0.29, -d / 2 - 0.065], rubber, 'magazine-adjuster');
  }

  if (archetype === 'transfer-conveyor') {
    for (const x of [-w * 0.42, w * 0.42]) {
      cylinder(0.035, d * 0.42, [x, h * 0.58, 0], steel, 'conveyor-end-roller');
      box([0.065, 0.055, 0.05], [x, h * 0.6, -d * 0.26], dark, 'belt-bearing-block');
      // Machined stainless bearing end cap & guide rail clamp bracket
      cylinder(0.016, 0.012, [x, h * 0.6, -d * 0.285], steel, 'roller-bearing-cap', 'z');
      box([0.028, 0.044, 0.02], [x * 0.65, h * 0.63, -d * 0.24], steel, 'rail-clamp-bracket');
    }
    // Precision stainless edge guide rollers along both conveyor rails
    for (let r = -2; r <= 2; r++) {
      for (const z of [-d * 0.21, d * 0.21]) {
        cylinder(0.009, 0.014, [r * w * 0.15, h * 0.625, z], steel, 'conveyor-guide-roller', 'y');
      }
    }
    cylinder(0.045, 0.13, [w * 0.33, h * 0.45, d * 0.12], dark, 'conveyor-drive-motor', 'x');
    cylinder(0.008, d * 0.52, [0, h * 0.54, 0], steel, 'rail-width-leadscrew');
    cylinder(0.035, 0.018, [0, h * 0.54, -d * 0.31], dark, 'rail-adjustment-wheel');
    for (const x of [-w * 0.32, w * 0.32]) {
      box([0.025, 0.035, 0.018], [x, h * 0.65, -d * 0.24], dark, 'photoelectric-sensor');
      cylinder(0.005, 0.004, [x, h * 0.65, -d * 0.252], '#ad6137', 'sensor-lens');
    }
    if (/装配|烧录|包装|插件/.test(eq.name)) {
      box([w * 0.72, 0.015, d * 0.22], [0, h * 0.842, d * 0.34], '#426d63', 'workbench-esd-surface');
      box([w * 0.6, 0.04, 0.035], [0, h * 0.9, d * 0.42], ivory, 'workbench-power-strip');
      for (let n = 0; n < 6; n++) {
        box([0.018, 0.017, 0.003], [-w * 0.25 + n * w * 0.1, h * 0.9, d * 0.4], dark, 'workbench-sockets');
      }
    }
  }

  if (archetype === 'functional-test-station') {
    box([w * 0.28, 0.022, d * 0.22], [-w * 0.18, h * 0.71, -d * 0.04], '#42775c', 'test-pcb-fixture');
    for (const x of [-w * 0.32, -w * 0.04]) {
      cylinder(0.012, h * 0.18, [x, h * 0.75, -d * 0.03], steel, 'fixture-guide-post', 'y');
      box([0.04, 0.03, 0.08], [x, h * 0.72, -d * 0.03], dark, 'fixture-clamp');
    }
    box([w * 0.21, h * 0.24, d * 0.14], [w * 0.1, h * 0.2, d * 0.15], dark, 'workstation-pc');
  }

  if (archetype === 'feeder-cart') {
    for (let tier = 0; tier < 4; tier++) {
      for (let n = 0; n < 10; n++) {
        box([w * 0.025, 0.026, d * 0.56], [-w * 0.34 + n * w * 0.076, h * (0.19 + tier * 0.13), 0], dark, 'feeder-storage-slots');
      }
    }
  }

  if (archetype === 'packing-machine') {
    box([0.014, h * 0.7, 0.01], [w * 0.37, h * 0.62, 0], dark, 'strap-guide');
    box([w * 0.66, 0.014, 0.01], [0, h * 0.96, 0], dark, 'strap-guide');
    cylinder(w * 0.17, 0.035, [0, h * 0.24, d * 0.28], ivory, 'strap-reel');
    cylinder(w * 0.04, 0.045, [0, h * 0.24, d * 0.3], dark, 'strap-reel-hub');
  }

  if (archetype === 'bench-instrument' && eq.id !== 'SZ-INSP-070') {
    // Carrying handle and rear terminals, scaled to the real ledger envelope.
    for (const x of [-w * 0.28, w * 0.28]) {
      box([w * 0.035, h * 0.1, 0.025], [x, h * 1.02, d * 0.05], dark, 'instrument-handle-mount');
    }
    box([w * 0.59, h * 0.035, 0.025], [0, h * 1.07, d * 0.05], dark, 'instrument-carry-handle');
    box([w * 0.12, h * 0.18, 0.009], [-w * 0.28, h * 0.25, d / 2 + 0.008], dark, 'instrument-power-inlet');
    for (let n = 0; n < 3; n++) {
      cylinder(Math.min(0.009, h * 0.04), 0.012, [w * (0.05 + n * 0.13), h * 0.3, d / 2 + 0.012], steel, 'rear-test-terminals');
    }
  }

  if (archetype === 'microscope') {
    for (const x of [-w * 0.3, w * 0.04]) {
      cylinder(w * 0.06, w * 0.08, [x, h * 0.6, 0.01], dark, 'microscope-focus-knob', 'x');
      cylinder(w * 0.03, w * 0.09, [x, h * 0.6, 0.01], steel, 'microscope-focus-hub', 'x');
    }
    const ring = new THREE.TorusGeometry(w * 0.14, w * 0.018, 8, 24);
    ring.rotateX(Math.PI / 2);
    add(ring, -w * 0.16, h * 0.48, 0, ivory, 'microscope-ring-light');
  }

  if (archetype === 'gauge-tool') {
    for (let n = 0; n < 30; n++) {
      box([w * 0.003, 0.002, d * (n % 5 ? 0.04 : 0.08)], [-w * 0.4 + n * w * 0.027, h * 0.72, -d * 0.12], dark, 'precision-scale-engraving');
    }
  }

  if (archetype === 'esd-station') {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(w * 0.18, h * 0.16, 0),
      new THREE.Vector3(w * 0.32, h * 0.05, d * 0.2),
      new THREE.Vector3(0, 0.015, d * 0.35),
    ]);
    add(new THREE.TubeGeometry(path, 12, 0.005, 5, false), 0, 0, 0, '#537b4c', 'esd-ground-wire');
  }

  for (const [color, geometries] of groups) {
    const geometry = mergeGeometries(geometries)!;
    geometries.forEach(g => g.dispose());
    const isSteel = color === steel;
    const isDark = color === dark;
    const isRubber = color === rubber;
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color,
        metalness: isSteel ? 0.84 : isDark ? 0.64 : isRubber ? 0.06 : 0.16,
        roughness: isSteel ? 0.2 : isDark ? 0.28 : isRubber ? 0.76 : 0.42,
      }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  root.userData.detailRoles = [...roles];
  return root;
}
