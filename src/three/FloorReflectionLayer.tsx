import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import type * as THREE from 'three';
import { useAtmosphereStore } from '@/store/atmosphereStore';
import { isLowPowerDevice, isMobileUA } from '@/utils/device';
import { getEpoxyFloorTextures } from './proceduralTextures';

const NOOP_RAYCAST = () => null;

/**
 * Real-time planar reflections across the main SMT production hall & visitor corridor,
 * modulated by the scuffed epoxy wear roughnessMap so traffic tracks break up reflections
 * like real industrial resin flooring. Automatically hides in high bird's-eye overview
 * (camera.y > 7.5) so wide views stay locked at >= 60 FPS while indoor aisle & focus
 * shots get crisp real-time reflections at 60 FPS.
 */
export function FloorReflectionLayer({ visible }: { visible: boolean }) {
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const isLightweight = isMobileUA() || isLowPowerDevice();
  const epoxyTex = useMemo(() => getEpoxyFloorTextures(18, 5.5), []);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ camera }) => {
    const m = meshRef.current;
    if (!m) return;
    m.visible = visible && camera.position.y < 7.5;
  });

  if (!visible || isLightweight) return null;

  const isTwilight = atmosphereMode === 'twilight';
  const isCleanroom = atmosphereMode === 'cleanroom';

  return (
    <mesh
      ref={meshRef}
      name="factory:floor-reflection"
      rotation={[-Math.PI / 2, 0, 0]}
      position={[22.15, 0.2158, -1.65]}
      raycast={NOOP_RAYCAST}
      renderOrder={1}
    >
      <planeGeometry args={[44.0, 12.6]} />
      <MeshReflectorMaterial
        resolution={192}
        blur={[240, 72]}
        mixBlur={1.6}
        mixStrength={isTwilight ? 1.95 : isCleanroom ? 0.78 : 1.15}
        mixContrast={1.08}
        mirror={isTwilight ? 0.58 : 0.45}
        depthScale={0.4}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color={isTwilight ? '#32464f' : '#8d9ca2'}
        metalness={0.18}
        roughness={0.82}
        roughnessMap={epoxyTex?.roughnessMap ?? undefined}
        transparent
        opacity={isTwilight ? 0.62 : 0.46}
        depthWrite={false}
      />
    </mesh>
  );
}
