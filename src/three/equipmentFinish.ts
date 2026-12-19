import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getMicroSurfaceTextures } from './proceduralTextures.ts';

const bevels = new Map<string, THREE.BufferGeometry>();

/** Preserve authored geometry and moving pivots; only centered, unmodified boxes get edge radii. */
export function applyEquipmentFinish(root: THREE.Group) {
  const powderCoat = getMicroSurfaceTextures('powder-coat');
  const brushedMetal = getMicroSurfaceTextures('brushed-metal');
  const finished = new Set<THREE.MeshStandardMaterial>();
  let beveled = 0;
  let rounded = 0;

  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const geometry = object.geometry;

    if (geometry instanceof THREE.BoxGeometry) {
      const { width: w, height: h, depth: d } = geometry.parameters;
      geometry.computeBoundingBox();
      const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
      const size = geometry.boundingBox!.getSize(new THREE.Vector3());
      // Baked transforms on rails, cavities and merged panels must remain intact.
      if (
        Math.min(w, h, d) >= 0.018 &&
        Math.max(w, h, d) >= 0.08 &&
        center.length() < 1e-7 &&
        size.distanceTo(new THREE.Vector3(w, h, d)) < 1e-6
      ) {
        const radius = Math.min(0.012, Math.min(w, h, d) * 0.12);
        const key = `${w}:${h}:${d}:${radius}`;
        if (!bevels.has(key)) bevels.set(key, new RoundedBoxGeometry(w, h, d, 2, radius));
        object.geometry = bevels.get(key)!;
        beveled++;
      }
    }

    if (geometry instanceof THREE.CylinderGeometry) {
      const p = geometry.parameters;
      geometry.computeBoundingBox();
      const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
      const size = geometry.boundingBox!.getSize(new THREE.Vector3());
      if (
        p.radiusTop === p.radiusBottom &&
        p.radialSegments < 24 &&
        p.radialSegments % 4 === 0 &&
        p.thetaLength === Math.PI * 2 &&
        center.length() < 1e-7 &&
        size.distanceTo(new THREE.Vector3(p.radiusTop * 2, p.height, p.radiusTop * 2)) < 1e-6
      ) {
        const key = `cylinder:${p.radiusTop}:${p.height}:${p.heightSegments}:${p.openEnded}:${p.thetaStart}`;
        if (!bevels.has(key)) {
          bevels.set(
            key,
            new THREE.CylinderGeometry(
              p.radiusTop,
              p.radiusBottom,
              p.height,
              24,
              p.heightSegments,
              p.openEnded,
              p.thetaStart,
              p.thetaLength,
            ),
          );
        }
        object.geometry = bevels.get(key)!;
        rounded++;
      }
    }

    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (
        !(material instanceof THREE.MeshStandardMaterial) ||
        finished.has(material) ||
        material.map ||
        material.transparent ||
        material.emissive.getHex() !== 0 ||
        material.vertexColors
      ) {
        continue;
      }
      finished.add(material);

      const metal = material.metalness >= 0.55;
      const anodizedDark = !metal && material.metalness >= 0.3 && material.roughness < 0.65;
      const light = Math.max(material.color.r, material.color.g, material.color.b) > 0.42;
      if (!metal && !light && !anodizedDark) continue;

      const micro = metal || anodizedDark ? brushedMetal : powderCoat;
      if (!material.roughnessMap) material.roughnessMap = micro.roughnessMap;
      if (!material.bumpMap) material.bumpMap = micro.bumpMap;
      material.bumpScale = metal ? 0.00026 : anodizedDark ? 0.00022 : 0.00028;

      if (metal) {
        material.roughness = Math.max(0.18, Math.min(0.34, material.roughness));
        material.envMapIntensity = Math.max(material.envMapIntensity, 1.48);
      } else if (anodizedDark) {
        material.roughness = Math.max(0.24, Math.min(0.38, material.roughness));
        material.envMapIntensity = Math.max(material.envMapIntensity, 1.24);
      } else {
        material.roughness = Math.max(0.3, Math.min(0.46, material.roughness));
        material.metalness = Math.min(material.metalness, 0.16);
        material.envMapIntensity = Math.max(material.envMapIntensity, 1.08);
      }

      if (material instanceof THREE.MeshPhysicalMaterial && material.clearcoat > 0) {
        material.clearcoatRoughness = Math.max(0.15, Math.min(0.26, material.clearcoatRoughness || 0.2));
        material.envMapIntensity = Math.max(material.envMapIntensity, 1.28);
      }

      material.needsUpdate = true;
    }
  });

  root.userData.surfaceFinish = { beveled, rounded, materials: finished.size };
}
