import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Equipment } from '@/data/types';

let cachedContactAoTexture: THREE.CanvasTexture | null | undefined;

function getContactAoTexture(): THREE.CanvasTexture | null {
  if (cachedContactAoTexture !== undefined) return cachedContactAoTexture;
  if (typeof document === 'undefined') {
    cachedContactAoTexture = null;
    return null;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cachedContactAoTexture = null;
    return null;
  }

  ctx.clearRect(0, 0, size, size);

  // Build a soft photographic rounded-rectangle contact AO field:
  // darkest directly under the chassis edge, feathering smoothly outward.
  const img = ctx.createImageData(size, size);
  const innerHalf = 0.34; // core footprint half-extent in normalized [-0.5, 0.5]
  const cornerRadius = 0.08;

  for (let y = 0; y < size; y++) {
    const ny = (y + 0.5) / size - 0.5;
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5) / size - 0.5;
      const qx = Math.abs(nx) - (innerHalf - cornerRadius);
      const qy = Math.abs(ny) - (innerHalf - cornerRadius);
      const outX = Math.max(qx, 0);
      const outY = Math.max(qy, 0);
      const sdf = Math.hypot(outX, outY) + Math.min(Math.max(qx, qy), 0) - cornerRadius;

      let alpha = 0;
      if (sdf <= 0) {
        // Dense under-chassis ambient occlusion core
        alpha = 0.84;
      } else {
        // Smooth physical falloff over outer 0.16 margin
        const t = Math.min(1, sdf / 0.16);
        const smooth = 1 - t * t * (3 - 2 * t);
        alpha = 0.84 * smooth * smooth;
      }

      const idx = (y * size + x) * 4;
      // Cool architectural charcoal tint (#111920)
      img.data[idx] = 17;
      img.data[idx + 1] = 25;
      img.data[idx + 2] = 32;
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedContactAoTexture = tex;
  return tex;
}

const NOOP_RAYCAST = () => null;

interface AoInstance {
  x: number;
  z: number;
  w: number;
  d: number;
  yaw: number;
}

/**
 * Single-draw-call InstancedMesh rendering soft photographic Contact AO
 * grounding pads beneath every placed machine, column base, and corridor totem.
 */
export function ContactAoLayer({
  equipment,
  visible,
}: {
  equipment: Equipment[];
  visible: boolean;
}) {
  const aoMap = useMemo(() => getContactAoTexture(), []);

  const instances = useMemo<AoInstance[]>(() => {
    const list: AoInstance[] = [];

    for (const eq of equipment) {
      if (eq.factoryPlacement === 'pending') continue;
      // Only floor-resting equipment gets floor contact AO (skip tabletop instruments above floor)
      if (eq.position[1] > 0.35) continue;
      const [w, , d] = eq.sizeM;
      if (w <= 0.05 || d <= 0.05) continue;
      // Pad slightly beyond footprint to create realistic soft skirt penumbra
      const margin = Math.min(0.24, Math.max(0.12, Math.min(w, d) * 0.16));
      list.push({
        x: eq.position[0],
        z: eq.position[2],
        w: w + margin * 2,
        d: d + margin * 2,
        yaw: (eq.rotationY * Math.PI) / 180,
      });
    }

    // Exhibition gallery totems along south visitor corridor (z = 0.42)
    for (const tx of [2.4, 15.6, 28.4]) {
      list.push({ x: tx, z: 0.42, w: 0.92, d: 0.62, yaw: 0 });
    }

    return list;
  }, [equipment]);

  const mesh = useMemo(() => {
    if (!aoMap || instances.length === 0) return null;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: aoMap,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const inst = new THREE.InstancedMesh(geo, mat, instances.length);
    inst.name = 'factory:contact-ao';
    inst.raycast = NOOP_RAYCAST;
    inst.renderOrder = 2;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      dummy.position.set(it.x, 0.2145, it.z);
      dummy.rotation.set(0, it.yaw, 0);
      dummy.scale.set(it.w, 1, it.d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  }, [aoMap, instances]);

  useEffect(() => {
    return () => {
      if (!mesh) return;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    };
  }, [mesh]);

  if (!mesh) return null;
  return <primitive object={mesh} visible={visible} />;
}
