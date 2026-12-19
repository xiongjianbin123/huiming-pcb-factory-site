import * as THREE from 'three';

let cachedPcbTexture: THREE.CanvasTexture | null = null;
let cachedCartonLabelTexture: THREE.CanvasTexture | null = null;

/** Procedural emerald solder-mask PCB surface texture with copper traces, ENIG pads and silkscreen (Node-safe). */
export function getPcbSurfaceTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedPcbTexture) return cachedPcbTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext('2d')!;

  // Deep glossy SMT emerald solder mask base
  const grad = c.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#0d5a3b');
  grad.addColorStop(0.5, '#126d48');
  grad.addColorStop(1, '#0b5135');
  c.fillStyle = grad;
  c.fillRect(0, 0, 512, 512);

  // Subtle FR-4 fiberglass weave grain
  c.strokeStyle = 'rgba(255,255,255,0.035)';
  c.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.stroke();
    c.beginPath(); c.moveTo(0, i); c.lineTo(512, i); c.stroke();
  }

  // Fine copper-under-solder-mask traces (45-degree bus routes & differential pairs)
  c.strokeStyle = '#1f9161';
  c.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const y = 52 + i * 36;
    c.beginPath();
    c.moveTo(26, y);
    c.lineTo(132 + (i % 3) * 28, y);
    c.lineTo(164 + (i % 3) * 28, y + (i % 2 === 0 ? 18 : -18));
    c.lineTo(486, y + (i % 2 === 0 ? 18 : -18));
    c.stroke();
  }
  c.strokeStyle = '#1b8257';
  c.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const x = 64 + i * 42;
    c.beginPath();
    c.moveTo(x, 24);
    c.lineTo(x, 180 + (i % 4) * 32);
    c.lineTo(x + 22, 202 + (i % 4) * 32);
    c.lineTo(x + 22, 488);
    c.stroke();
  }

  // Golden ENIG edge connector fingers with bright specular chamfer along left & right edges
  for (let i = 0; i < 16; i++) {
    const y = 44 + i * 27;
    c.fillStyle = '#e6c15c';
    c.fillRect(10, y, 22, 13);
    c.fillRect(480, y, 22, 13);
    c.fillStyle = '#f8e296';
    c.fillRect(12, y + 2, 18, 3);
    c.fillRect(482, y + 2, 18, 3);
  }

  // Golden ENIG QFN/BGA perimeter land pads & micro ball-grid via arrays
  for (const cy of [156, 356]) {
    for (let k = -4; k <= 4; k++) {
      c.fillStyle = '#ebc45b';
      c.fillRect(256 + k * 14 - 4, cy - 64, 8, 16);
      c.fillRect(256 + k * 14 - 4, cy + 48, 8, 16);
      c.fillRect(256 - 64, cy + k * 14 - 4, 16, 8);
      c.fillRect(256 + 48, cy + k * 14 - 4, 16, 8);
    }
    // Exposed ENIG thermal pad + 4x4 thermal via micro-grid
    c.fillStyle = '#d9b14e';
    c.fillRect(224, cy - 32, 64, 64);
    for (let vr = 0; vr < 4; vr++) {
      for (let vc = 0; vc < 4; vc++) {
        c.fillStyle = '#092418';
        c.beginPath();
        c.arc(234 + vc * 14.5, cy - 22 + vr * 14.5, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  // SMD passive pads + golden via rings with dark drill centers
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 6; col++) {
      const vx = 78 + col * 72 + (r % 2) * 14;
      const vy = 42 + r * 62;
      c.fillStyle = '#e0be64';
      c.beginPath(); c.arc(vx, vy, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#09271b';
      c.beginPath(); c.arc(vx, vy, 2.3, 0, Math.PI * 2); c.fill();
    }
  }

  // Crisp white silkscreen outline, fiducials & component designators
  c.strokeStyle = 'rgba(232, 245, 238, 0.72)';
  c.lineWidth = 2.5;
  c.strokeRect(18, 18, 476, 476);
  for (const [fx, fy] of [[42, 42], [470, 470], [470, 42]]) {
    c.fillStyle = '#e5c163';
    c.beginPath(); c.arc(fx, fy, 8, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(232, 245, 238, 0.85)';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(fx, fy, 13, 0, Math.PI * 2); c.stroke();
  }
  c.font = 'bold 14px monospace';
  c.fillStyle = 'rgba(238, 248, 242, 0.82)';
  c.fillText('U1  QFN64', 194, 86);
  c.fillText('U2  MCU', 194, 286);
  c.fillText('REV 4.2 · ENIG', 44, 488);

  cachedPcbTexture = new THREE.CanvasTexture(canvas);
  cachedPcbTexture.colorSpace = THREE.SRGBColorSpace;
  cachedPcbTexture.anisotropy = 4;
  cachedPcbTexture.needsUpdate = true;
  return cachedPcbTexture;
}

function getCartonLabelTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedCartonLabelTexture) return cachedCartonLabelTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f2ede1';
  c.fillRect(0, 0, 256, 160);
  c.strokeStyle = '#2d3336';
  c.lineWidth = 3;
  c.strokeRect(6, 6, 244, 148);
  c.fillStyle = '#1f2629';
  c.font = 'bold 18px monospace';
  c.fillText('SMT LOT · QC PASS', 18, 36);
  c.font = '13px monospace';
  c.fillText('QTY: 40 PCS  ESD SAFE', 18, 60);
  // Crisp barcode stripes
  for (let i = 0; i < 42; i++) {
    const bw = (i * 7) % 3 === 0 ? 4 : 2;
    c.fillRect(18 + i * 5.2, 76, bw, 54);
  }
  c.font = '11px monospace';
  c.fillText('SZ-2026-0048291-A', 54, 144);
  cachedCartonLabelTexture = new THREE.CanvasTexture(canvas);
  cachedCartonLabelTexture.colorSpace = THREE.SRGBColorSpace;
  cachedCartonLabelTexture.anisotropy = 2;
  cachedCartonLabelTexture.needsUpdate = true;
  return cachedCartonLabelTexture;
}

/** Shared photorealistic emerald solder-mask PCB material (Node-safe). */
export function createPcbMaterial(): THREE.MeshPhysicalMaterial {
  const map = getPcbSurfaceTexture();
  return new THREE.MeshPhysicalMaterial({
    color: map ? '#ffffff' : '#116342',
    map,
    roughness: 0.26,
    metalness: 0.16,
    clearcoat: 0.56,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.25,
  });
}

/** Travel remains entirely on the existing belt/roller bed, in equipment-local axes. */
export function workpiecePlacement(kind: 'conveyor' | 'packing', size: readonly number[], phase: number, index = 0) {
  const [w, h, d] = size;
  const cycle = ((phase / 10 + index / 3) % 1 + 1) % 1;
  return kind === 'packing'
    ? { x: 0, y: h * 0.35 + 0.022 + h * 0.09, z: (cycle - 0.5) * d * 0.36 }
    : { x: (cycle - 0.5) * w * 0.72, y: h * 0.58 + 0.035 + 0.004, z: 0 };
}

export function buildMachineWorkpieces(kind: 'conveyor' | 'packing', size: readonly number[]) {
  const [w, h, d] = size;
  const group = new THREE.Group();

  const pcbMat = createPcbMaterial();
  const icMat = new THREE.MeshStandardMaterial({ color: '#171f24', roughness: 0.3, metalness: 0.26 });
  const pin1Mat = new THREE.MeshStandardMaterial({ color: '#e0e8ea', roughness: 0.24, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e5be5a', roughness: 0.14, metalness: 0.92, envMapIntensity: 1.45 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: '#cbd5d8', roughness: 0.18, metalness: 0.9, envMapIntensity: 1.4 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#ba8f56', roughness: 0.32, metalness: 0.2 });
  const resMat = new THREE.MeshStandardMaterial({ color: '#1c2226', roughness: 0.36, metalness: 0.28 });

  const cartonMat = new THREE.MeshStandardMaterial({ color: '#b3895d', roughness: 0.78, metalness: 0.04 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#d8b689', roughness: 0.45, metalness: 0.05 });
  const strapMat = new THREE.MeshStandardMaterial({ color: '#e5e7e2', roughness: 0.36, metalness: 0.08 });
  const labelTex = getCartonLabelTexture();
  const labelMat = new THREE.MeshStandardMaterial({
    color: labelTex ? '#ffffff' : '#eee9db',
    map: labelTex,
    roughness: 0.52,
    metalness: 0.04,
  });

  const add = (parent: THREE.Group, dimensions: [number, number, number], position: [number, number, number], mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dimensions), mat);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  for (let index = 0; index < (kind === 'packing' ? 1 : 3); index++) {
    const item = new THREE.Group();
    const position = workpiecePlacement(kind, size, 0, index);
    item.position.set(position.x, position.y, position.z);
    group.add(item);

    if (kind === 'packing') {
      const cw = w * 0.36, ch = h * 0.18, cd = d * 0.22;
      add(item, [cw, ch, cd], [0, 0, 0], cartonMat);
      add(item, [cw * 1.008, 0.003, cd * 0.12], [0, ch * 0.504, 0], tapeMat);
      // Twin polypropylene strapping bands
      for (const sx of [-cw * 0.24, cw * 0.24]) {
        add(item, [0.012, ch * 1.015, cd * 1.015], [sx, 0, 0], strapMat);
      }
      add(item, [cw * 0.32, ch * 0.42, 0.003], [cw * 0.16, 0, -cd * 0.506], labelMat);
    } else {
      const bw = w * 0.12, bd = d * 0.24;
      // Emerald solder-mask PCB board with copper trace & ENIG texture
      add(item, [bw, 0.008, bd], [0, 0, 0], pcbMat);
      // Golden ENIG edge fingers on both long edges
      for (const side of [-1, 1]) {
        add(item, [bw * 0.07, 0.0025, bd * 0.78], [side * bw * 0.45, 0.0046, 0], goldMat);
      }
      // Two dark QFN/BGA ICs with laser-etched markings, pin-1 markers & high-sheen ENIG gull-wing pad rows
      for (const z of [-bd * 0.27, bd * 0.27]) {
        const icW = bw * 0.44, icD = bd * 0.23;
        add(item, [icW, 0.011, icD], [0, 0.0095, z], icMat);
        // Pin-1 corner dot + subtle laser-etched IC code line
        add(item, [icW * 0.14, 0.002, icD * 0.16], [-icW * 0.32, 0.0155, z - icD * 0.32], pin1Mat);
        add(item, [icW * 0.42, 0.0014, icD * 0.08], [icW * 0.05, 0.0154, z + icD * 0.06], pin1Mat);
        // Specular gold ENIG pads flanking all 4 IC sides
        for (const side of [-1, 1]) {
          add(item, [bw * 0.085, 0.0032, icD * 1.08], [side * bw * 0.28, 0.0052, z], goldMat);
          add(item, [icW * 0.88, 0.0032, bd * 0.024], [0, 0.0052, z + side * (icD * 0.54)], goldMat);
        }
      }
      // Brushed stainless EMI shield can + precision crystal oscillator in the center zone
      add(item, [bw * 0.24, 0.0095, bd * 0.12], [-bw * 0.15, 0.0086, 0], shieldMat);
      add(item, [bw * 0.09, 0.007, bd * 0.055], [-bw * 0.15, 0.0072, bd * 0.1], goldMat);
      // Dense micro-SMD passive clusters (0603 ceramic capacitors + precision chip resistors w/ metallic end caps)
      for (let k = 0; k < 4; k++) {
        const cz = -bd * 0.08 + k * bd * 0.053;
        add(item, [bw * 0.13, 0.006, bd * 0.028], [bw * 0.18, 0.007, cz], k % 2 === 0 ? capMat : resMat);
        for (const end of [-1, 1]) {
          add(item, [bw * 0.032, 0.0064, bd * 0.03], [bw * 0.18 + end * bw * 0.064, 0.007, cz], shieldMat);
        }
      }
      // Secondary micro-SMD capacitor bank along opposite board edge
      for (let k = 0; k < 3; k++) {
        const cx = -bw * 0.26 + k * bw * 0.11;
        add(item, [bw * 0.065, 0.0055, bd * 0.032], [cx, 0.0068, -bd * 0.1], capMat);
      }
    }
  }
  return group;
}
