import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useAtmosphereStore } from '@/store/atmosphereStore';
import { FACTORY_FLOOR_RECTS } from './factoryLayout';

const NOOP_RAYCAST = () => null;

/**
 * Architectural site context plinth & campus ground plane so wide cutaway views
 * read as an intentional museum-grade architectural model seated on a real site
 * rather than a thin floating floor slab in empty void.
 */
export function SiteContext() {
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const isTwilight = atmosphereMode === 'twilight';
  const isCleanroom = atmosphereMode === 'cleanroom';

  const plinthGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const r of FACTORY_FLOOR_RECTS) {
      // Top sits cleanly at y = 0.19 (2cm below finished floor y = 0.21) to guarantee zero coplanar Z-fighting
      const slab = new THREE.BoxGeometry(r.width + 0.18, 0.22, r.depth + 0.18);
      slab.translate(r.x + r.width / 2, 0.08, r.z + r.depth / 2);
      parts.push(slab);
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  }, []);

  const groundColor = isTwilight ? '#111b22' : isCleanroom ? '#d4dcdf' : '#c6cfd3';
  const plinthColor = isTwilight ? '#1d2a33' : '#4a575e';

  return (
    <group name="factory:site-context">
      {/* Subtle expansive campus ground plane dissolving seamlessly into fog */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[18, -0.04, -14]}
        receiveShadow
        raycast={NOOP_RAYCAST}
      >
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial
          color={groundColor}
          roughness={0.92}
          metalness={0.04}
          envMapIntensity={0.45}
        />
      </mesh>
      {/* Clean dark-anodized architectural plinth edge beneath the renovated 2F floor slabs */}
      {plinthGeo && (
        <mesh geometry={plinthGeo} receiveShadow raycast={NOOP_RAYCAST}>
          <meshStandardMaterial
            color={plinthColor}
            roughness={0.58}
            metalness={0.28}
            envMapIntensity={0.7}
          />
        </mesh>
      )}
    </group>
  );
}
