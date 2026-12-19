import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getMicroSurfaceTextures } from './proceduralTextures';

const NOOP_RAYCAST = () => null;

let cachedLidarTexture: THREE.CanvasTexture | null | undefined;
let cachedAgvShadowTexture: THREE.CanvasTexture | null | undefined;

function getLidarFanTexture(): THREE.CanvasTexture | null {
  if (cachedLidarTexture !== undefined) return cachedLidarTexture;
  if (typeof document === 'undefined') {
    cachedLidarTexture = null;
    return null;
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cachedLidarTexture = null;
    return null;
  }
  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.92;
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.88);
  grad.addColorStop(0.0, 'rgba(52, 211, 153, 0.75)');
  grad.addColorStop(0.35, 'rgba(16, 185, 129, 0.32)');
  grad.addColorStop(0.75, 'rgba(16, 185, 129, 0.08)');
  grad.addColorStop(1.0, 'rgba(16, 185, 129, 0)');

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, size * 0.88, -Math.PI * 0.82, -Math.PI * 0.18);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle perimeter laser arc line
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.82, -Math.PI * 0.8, -Math.PI * 0.2);
  ctx.strokeStyle = 'rgba(110, 245, 195, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedLidarTexture = tex;
  return tex;
}

function getAgvShadowTexture(): THREE.CanvasTexture | null {
  if (cachedAgvShadowTexture !== undefined) return cachedAgvShadowTexture;
  if (typeof document === 'undefined') {
    cachedAgvShadowTexture = null;
    return null;
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cachedAgvShadowTexture = null;
    return null;
  }
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, half * 0.2, half, half, half);
  grad.addColorStop(0.0, 'rgba(8, 14, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 14, 18, 0.42)');
  grad.addColorStop(1.0, 'rgba(8, 14, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedAgvShadowTexture = tex;
  return tex;
}

interface AgvTrack {
  id: string;
  z: number;
  minX: number;
  maxX: number;
  speed: number;
  phaseOffset: number;
}

const AGV_TRACKS: AgvTrack[] = [
  // AGV #1: South visitor / delivery corridor (visible in wide overview)
  { id: 'agv-corridor', z: 1.68, minX: 4.5, maxX: 35.5, speed: 1.15, phaseOffset: 0.22 },
  // AGV #2: Central SMT aisle between SMT 1 (-5.6) & SMT 2 (-2.268) (visible in aisle roaming)
  { id: 'agv-smt-aisle', z: -3.93, minX: 19.5, maxX: 34.5, speed: 0.72, phaseOffset: 0.52 },
];

function buildAgvGeometries() {
  const bodyParts: THREE.BufferGeometry[] = [];
  const darkParts: THREE.BufferGeometry[] = [];
  const rackParts: THREE.BufferGeometry[] = [];
  const pcbParts: THREE.BufferGeometry[] = [];

  // Main low-profile pearl-white AMR deck (0.94m L x 0.26m H x 0.60m W)
  const deck = new THREE.BoxGeometry(0.92, 0.22, 0.58);
  deck.translate(0, 0.19, 0);
  bodyParts.push(deck);
  const topCap = new THREE.BoxGeometry(0.84, 0.04, 0.52);
  topCap.translate(0, 0.315, 0);
  bodyParts.push(topCap);

  // Dark anodized titanium bumper skirt, lidar bay recess & corner chamfers
  const skirt = new THREE.BoxGeometry(0.96, 0.09, 0.62);
  skirt.translate(0, 0.085, 0);
  darkParts.push(skirt);
  const lidarTurret = new THREE.CylinderGeometry(0.055, 0.06, 0.065, 16);
  lidarTurret.translate(0.42, 0.18, 0);
  darkParts.push(lidarTurret);

  // Brushed stainless ESD PCB magazine rack on top (4 uprights + 2 shelves)
  for (const sx of [-0.28, 0.28]) {
    for (const sz of [-0.19, 0.19]) {
      const post = new THREE.BoxGeometry(0.022, 0.28, 0.022);
      post.translate(sx, 0.46, sz);
      rackParts.push(post);
    }
  }
  for (const sy of [0.35, 0.49, 0.60]) {
    const shelf = new THREE.BoxGeometry(0.60, 0.014, 0.41);
    shelf.translate(0, sy, 0);
    rackParts.push(shelf);
  }

  // Stacked green PCB boards inside the ESD magazine rack
  for (let i = 0; i < 4; i++) {
    const pcb = new THREE.BoxGeometry(0.46, 0.008, 0.32);
    pcb.translate(0, 0.372 + i * 0.032, 0);
    pcbParts.push(pcb);
  }
  for (let i = 0; i < 3; i++) {
    const pcb = new THREE.BoxGeometry(0.46, 0.008, 0.32);
    pcb.translate(0, 0.512 + i * 0.028, 0);
    pcbParts.push(pcb);
  }

  const merge = (arr: THREE.BufferGeometry[]) => {
    const g = mergeGeometries(arr, false)!;
    arr.forEach((p) => p.dispose());
    return g;
  };

  return {
    body: merge(bodyParts),
    dark: merge(darkParts),
    rack: merge(rackParts),
    pcbs: merge(pcbParts),
  };
}

function AgvUnit({
  track,
  geometries,
  materials,
  lidarMap,
  shadowMap,
}: {
  track: AgvTrack;
  geometries: ReturnType<typeof buildAgvGeometries>;
  materials: {
    body: THREE.MeshPhysicalMaterial;
    dark: THREE.MeshPhysicalMaterial;
    rack: THREE.MeshPhysicalMaterial;
    pcb: THREE.MeshStandardMaterial;
    wheel: THREE.MeshStandardMaterial;
    led: THREE.MeshStandardMaterial;
  };
  lidarMap: THREE.CanvasTexture | null;
  shadowMap: THREE.CanvasTexture | null;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<THREE.Group>(null);
  const lidarRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += Math.min(delta, 0.1);

    const span = track.maxX - track.minX;
    const cycleDuration = (span * 2) / track.speed + 4.0; // includes smooth docking pauses
    const rawT = ((elapsedRef.current / cycleDuration + track.phaseOffset) % 1 + 1) % 1;

    // 4-phase smooth cycle: forward -> pause -> return -> pause
    let u = 0;
    let dir = 1;
    let moving = false;
    if (rawT < 0.44) {
      const k = rawT / 0.44;
      u = k * k * (3 - 2 * k);
      dir = 1;
      moving = true;
    } else if (rawT < 0.5) {
      u = 1;
      dir = 1;
    } else if (rawT < 0.94) {
      const k = (rawT - 0.5) / 0.44;
      u = 1 - k * k * (3 - 2 * k);
      dir = -1;
      moving = true;
    } else {
      u = 0;
      dir = -1;
    }

    const x = track.minX + u * span;
    g.position.set(x, 0.215, track.z);
    // Smooth yaw turn during pause transitions
    const targetYaw = dir === 1 ? 0 : Math.PI;
    const curYaw = g.rotation.y;
    const diff = Math.atan2(Math.sin(targetYaw - curYaw), Math.cos(targetYaw - curYaw));
    g.rotation.y = curYaw + diff * Math.min(1, delta * 5.0);

    if (wheelsRef.current && moving) {
      for (const child of wheelsRef.current.children) {
        child.rotation.z -= delta * track.speed * 11.5;
      }
    }
    if (lidarRef.current) {
      const mat = lidarRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.42 + Math.sin(state.clock.elapsedTime * 5.2) * 0.12;
    }
  });

  return (
    <group ref={groupRef} name={`factory:${track.id}`} position={[track.minX + (track.maxX - track.minX) * track.phaseOffset, 0.215, track.z]}>
      <mesh geometry={geometries.body} material={materials.body} castShadow receiveShadow />
      <mesh geometry={geometries.dark} material={materials.dark} castShadow receiveShadow />
      <mesh geometry={geometries.rack} material={materials.rack} receiveShadow />
      <mesh geometry={geometries.pcbs} material={materials.pcb} />

      {/* Front & rear HDR emerald directional LED bars (triggers subtle Bloom) */}
      <mesh position={[0.478, 0.145, 0]} material={materials.led}>
        <boxGeometry args={[0.014, 0.022, 0.42]} />
      </mesh>
      <mesh position={[-0.478, 0.145, 0]} material={materials.led}>
        <boxGeometry args={[0.014, 0.022, 0.36]} />
      </mesh>

      {/* 4 rotating urethane drive wheels */}
      <group ref={wheelsRef}>
        {[
          [-0.28, 0.048, 0.26],
          [0.28, 0.048, 0.26],
          [-0.28, 0.048, -0.26],
          [0.28, 0.048, -0.26],
        ].map(([wx, wy, wz], idx) => (
          <mesh key={idx} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]} material={materials.wheel}>
            <cylinderGeometry args={[0.048, 0.048, 0.036, 14]} />
          </mesh>
        ))}
      </group>

      {/* Soft under-chassis contact shadow */}
      {shadowMap && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} raycast={NOOP_RAYCAST}>
          <planeGeometry args={[1.38, 1.02]} />
          <meshBasicMaterial map={shadowMap} transparent opacity={0.62} depthWrite={false} />
        </mesh>
      )}

      {/* Front low-level safety lidar scan fan projected on floor */}
      {lidarMap && (
        <mesh ref={lidarRef} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} position={[0.92, 0.005, 0]} raycast={NOOP_RAYCAST}>
          <planeGeometry args={[0.92, 0.92]} />
          <meshBasicMaterial
            map={lidarMap}
            transparent
            opacity={0.48}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Autonomous CAD-scaled industrial AMR/AGV fleet patrolling the south delivery
 * corridor and central SMT aisle with rotating wheels, ESD PCB racks & floor lidar.
 */
export function FactoryAgv({ visible }: { visible: boolean }) {
  const geometries = useMemo(() => buildAgvGeometries(), []);
  const lidarMap = useMemo(() => getLidarFanTexture(), []);
  const shadowMap = useMemo(() => getAgvShadowTexture(), []);
  const micro = useMemo(() => getMicroSurfaceTextures('powder-coat'), []);
  const brushed = useMemo(() => getMicroSurfaceTextures('brushed-metal'), []);

  const materials = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({
        color: '#efeee9',
        metalness: 0.14,
        roughness: 0.28,
        roughnessMap: micro.roughnessMap,
        clearcoat: 0.52,
        clearcoatRoughness: 0.16,
        envMapIntensity: 1.35,
      }),
      dark: new THREE.MeshPhysicalMaterial({
        color: '#20282c',
        metalness: 0.62,
        roughness: 0.3,
        roughnessMap: brushed.roughnessMap,
        clearcoat: 0.28,
        envMapIntensity: 1.3,
      }),
      rack: new THREE.MeshPhysicalMaterial({
        color: '#c2ccd1',
        metalness: 0.86,
        roughness: 0.22,
        roughnessMap: brushed.roughnessMap,
        envMapIntensity: 1.45,
      }),
      pcb: new THREE.MeshStandardMaterial({
        color: '#1b6e49',
        metalness: 0.28,
        roughness: 0.32,
      }),
      wheel: new THREE.MeshStandardMaterial({
        color: '#1a2024',
        metalness: 0.1,
        roughness: 0.72,
      }),
      led: new THREE.MeshStandardMaterial({
        color: '#88ffd2',
        emissive: '#10e898',
        emissiveIntensity: 2.4,
        roughness: 0.12,
        toneMapped: false,
      }),
    }),
    [micro, brushed],
  );

  useEffect(() => {
    return () => {
      geometries.body.dispose();
      geometries.dark.dispose();
      geometries.rack.dispose();
      geometries.pcbs.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  if (!visible) return null;

  return (
    <group name="factory:agv-fleet">
      {AGV_TRACKS.map((track) => (
        <AgvUnit
          key={track.id}
          track={track}
          geometries={geometries}
          materials={materials}
          lidarMap={lidarMap}
          shadowMap={shadowMap}
        />
      ))}
    </group>
  );
}
