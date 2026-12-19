import * as THREE from 'three';
import { getMicroSurfaceTextures } from './proceduralTextures.ts';

// PDF: band bottom 1300 mm above finished floor, band height 120 mm.
export const WAIST_BAND = { bottom: 0.21 + 1.3, height: 0.12, repeatWidth: 1.1 };

export function buildWaistBand(
  length: number,
  horizontal: boolean,
  wallHeight: number,
  texture: THREE.Texture,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'huiming-waist-band';
  const map = texture.clone();
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(length / WAIST_BAND.repeatWidth, 1);
  map.anisotropy = 4;
  map.needsUpdate = true;

  // Satin acid-etched frosted glass architectural film (preserves legibility across exhibition/twilight lighting).
  const micro = getMicroSurfaceTextures('powder-coat');
  const material = new THREE.MeshStandardMaterial({
    map,
    emissive: new THREE.Color('#eef6f4'),
    emissiveMap: map,
    emissiveIntensity: 0.16,
    roughness: 0.44,
    roughnessMap: micro.roughnessMap,
    metalness: 0.1,
    envMapIntensity: 0.95,
    transparent: true,
    opacity: 0.93,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Separate outward-facing planes keep the lettering readable from either room.
  for (const side of [-1, 1]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length, WAIST_BAND.height), material);
    mesh.position.set(
      horizontal ? 0 : side * 0.056,
      WAIST_BAND.bottom + WAIST_BAND.height / 2 - wallHeight / 2,
      horizontal ? side * 0.056 : 0,
    );
    mesh.rotation.y = horizontal ? (side === 1 ? 0 : Math.PI) : (side * Math.PI) / 2;
    mesh.name = `waist-band:${side}`;
    group.add(mesh);
  }
  return group;
}
