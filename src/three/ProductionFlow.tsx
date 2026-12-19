import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore } from '@/store/atmosphereStore';
import { useSimulationStore } from '@/store/simulationStore';
import { sampleFlowPath } from './flowPath';
import { getPcbSurfaceTexture } from './machineWorkpieces';

const PULSE_COUNT = 6;
const NOOP_RAYCAST = () => null;
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/** Overhead fiber-optic guide explicitly shows flow principles without inventing physical conveyor links. */
export function ProductionFlow() {
  const equipment = useAppStore((s) => s.equipment);
  const active = useAppStore((s) => s.tourActive);
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const pcbRefs = useRef<(THREE.Group | null)[]>([]);
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const tangentVec = useMemo(() => new THREE.Vector3(), []);
  const pulseQuat = useMemo(() => new THREE.Quaternion(), []);
  const pcbMap = useMemo(() => getPcbSurfaceTexture(), []);
  const isTwilight = atmosphereMode === 'twilight';

  const paths = useMemo(
    () =>
      [
        equipment.filter(
          (e) =>
            ['Z1-LOAD', 'Z2-PRINT', 'Z3-PLACE', 'Z4-REFLOW', 'Z5-AOI'].includes(e.zoneId) &&
            e.factoryPlacement !== 'pending',
        ),
        equipment.filter((e) => e.zoneId === 'SMT-2'),
      ].map((line) => {
        const sorted = line.slice().sort((a, b) => b.position[0] - a.position[0]);
        const points = sorted.map(
          (e) => [e.position[0], 2.18, e.position[2]] as [number, number, number],
        );
        const champagnePoints = points.map(
          ([x, y, z]) => [x, y + 0.032, z] as [number, number, number],
        );
        return {
          first: sorted[0]?.id,
          points,
          champagnePoints,
        };
      }),
    [equipment],
  );

  useFrame(({ clock }) => {
    const idlePulsePhase = clock.getElapsedTime() * 0.065;
    paths.forEach((path, i) => {
      if (path.points.length < 2) return;
      const m = useSimulationStore.getState().machines[path.first ?? ''];
      const running = m?.status === 'running';
      const basePhase = running ? m.phase / 24 : 0;

      // Update moving emerald PCB assemblies when line is running
      for (let j = 0; j < 3; j++) {
        const item = pcbRefs.current[i * 3 + j];
        if (item) {
          item.position.set(...sampleFlowPath(path.points, basePhase + j / 3));
          item.visible = Boolean(running);
        }
      }

      // Update sleek fiber-optic emerald/champagne light pulses gliding along the optical thread
      const pulseBase = running ? m.phase / 12 : idlePulsePhase;
      for (let k = 0; k < PULSE_COUNT; k++) {
        const pulse = pulseRefs.current[i * PULSE_COUNT + k];
        if (!pulse) continue;
        const t = pulseBase + k / PULSE_COUNT;
        const p0 = sampleFlowPath(path.points, t);
        const p1 = sampleFlowPath(path.points, t + 0.015);
        const isChampagne = k % 2 === 1;
        pulse.position.set(p0[0], p0[1] + (isChampagne ? 0.032 : 0), p0[2]);
        tangentVec.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
        if (tangentVec.lengthSq() > 1e-8) {
          tangentVec.normalize();
          pulseQuat.setFromUnitVectors(UP_AXIS, tangentVec);
          pulse.quaternion.copy(pulseQuat);
        }
        pulse.visible = true;
      }
    });
  });

  if (!active) return null;

  return (
    <group>
      {paths.map(
        (p, i) =>
          p.points.length > 1 && (
            <group key={i}>
              {/* Primary sleek emerald fiber-optic thread */}
              <Line
                points={p.points}
                color={isTwilight ? '#62f5cd' : '#34c893'}
                lineWidth={1.35}
                transparent
                opacity={isTwilight ? 0.85 : 0.62}
                raycast={NOOP_RAYCAST}
              />
              {/* Understated companion champagne-gold optical hairline */}
              <Line
                points={p.champagnePoints}
                color={isTwilight ? '#f0ca82' : '#d6b268'}
                lineWidth={0.85}
                transparent
                opacity={isTwilight ? 0.56 : 0.36}
                raycast={NOOP_RAYCAST}
              />

              {/* Precision station waypoint micro-beads along fiber thread */}
              {p.points.map((pt, idx) => (
                <mesh
                  key={`node-${idx}`}
                  position={[pt[0], pt[1], pt[2]]}
                  rotation={[Math.PI / 2, 0, 0]}
                  raycast={NOOP_RAYCAST}
                >
                  <torusGeometry args={[0.022, 0.0045, 8, 18]} />
                  <meshStandardMaterial
                    color="#dfbe7a"
                    emissive="#4fd9a8"
                    emissiveIntensity={isTwilight ? 0.85 : 0.35}
                    metalness={0.85}
                    roughness={0.22}
                  />
                </mesh>
              ))}

              {/* Travelling specular fiber-optic light pulses (emerald core & champagne companion) */}
              {Array.from({ length: PULSE_COUNT }, (_, k) => {
                const isChampagne = k % 2 === 1;
                return (
                  <mesh
                    key={`pulse-${k}`}
                    ref={(mesh) => {
                      pulseRefs.current[i * PULSE_COUNT + k] = mesh;
                    }}
                    raycast={NOOP_RAYCAST}
                  >
                    <cylinderGeometry args={[0.0075, 0.0075, isChampagne ? 0.26 : 0.36, 10]} />
                    <meshPhysicalMaterial
                      color={isChampagne ? '#f7dfa6' : '#8ef7d8'}
                      emissive={isChampagne ? '#e8bd68' : '#34d89e'}
                      emissiveIntensity={isTwilight ? 1.85 : 1.05}
                      roughness={0.12}
                      metalness={0.15}
                      clearcoat={1.0}
                      transparent
                      opacity={isChampagne ? 0.72 : 0.84}
                      depthWrite={false}
                    />
                  </mesh>
                );
              })}

              {/* Moving engineered emerald PCB assemblies */}
              {[0, 1, 2].map((j) => (
                <group
                  ref={(g) => {
                    pcbRefs.current[i * 3 + j] = g;
                  }}
                  key={j}
                >
                  {/* Emerald solder-mask PCB token with copper traces & golden ENIG edges */}
                  <mesh castShadow>
                    <boxGeometry args={[0.32, 0.016, 0.24]} />
                    <meshPhysicalMaterial
                      color={pcbMap ? '#ffffff' : '#16704c'}
                      map={pcbMap}
                      emissive="#1a5c42"
                      emissiveIntensity={isTwilight ? 0.38 : 0.22}
                      roughness={0.28}
                      metalness={0.14}
                      clearcoat={0.5}
                    />
                  </mesh>
                  {/* Golden ENIG connector fingers */}
                  <mesh position={[-0.145, 0.009, 0]}>
                    <boxGeometry args={[0.022, 0.004, 0.19]} />
                    <meshStandardMaterial color="#dfb85b" metalness={0.84} roughness={0.22} />
                  </mesh>
                  <mesh position={[0.145, 0.009, 0]}>
                    <boxGeometry args={[0.022, 0.004, 0.19]} />
                    <meshStandardMaterial color="#dfb85b" metalness={0.84} roughness={0.22} />
                  </mesh>
                  {/* Main QFN/BGA IC package + pin-1 marker */}
                  <mesh position={[-0.03, 0.02, -0.02]}>
                    <boxGeometry args={[0.095, 0.022, 0.095]} />
                    <meshStandardMaterial color="#1a2227" metalness={0.24} roughness={0.32} />
                  </mesh>
                  <mesh position={[-0.062, 0.032, -0.052]}>
                    <boxGeometry args={[0.014, 0.003, 0.014]} />
                    <meshStandardMaterial color="#dde6e8" roughness={0.28} />
                  </mesh>
                  {/* Metallic EMI shield can */}
                  <mesh position={[0.072, 0.018, 0.035]}>
                    <boxGeometry args={[0.065, 0.018, 0.072]} />
                    <meshStandardMaterial color="#c4ced1" metalness={0.88} roughness={0.2} />
                  </mesh>
                  {/* SMD passive ceramic capacitor array */}
                  {[-0.055, 0, 0.055].map((z) => (
                    <mesh key={z} position={[0.072, 0.013, z - 0.045]}>
                      <boxGeometry args={[0.032, 0.01, 0.016]} />
                      <meshStandardMaterial color="#b68b52" metalness={0.3} roughness={0.36} />
                    </mesh>
                  ))}
                </group>
              ))}
            </group>
          ),
      )}
    </group>
  );
}
