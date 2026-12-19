import { StudioOcclusion } from '@/three/StudioOcclusion';
import { IndustrialEnvironment } from '@/three/IndustrialEnvironment';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  AgXToneMapping,
  BackSide,
  CanvasTexture,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Equipment } from '@/data/types';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore } from '@/store/atmosphereStore';
import { isLowPowerDevice, isMobileUA } from '@/utils/device';
import { EquipmentAssetMesh } from '@/three/EquipmentAssetMesh';
import { getEquipmentEvidence } from '@/showroom/equipmentEvidence';
import {
  buildEquipmentStudioView,
  getEquipmentStudioCamera,
  makeStudioEquipment,
  type EquipmentStudioView,
} from '@/showroom/equipmentStudio';
import { EquipmentStudioPanel } from './EquipmentStudioPanel';

export function EquipmentStudio() {
  const open = useAppStore((state) => state.equipmentStudioOpen);
  const close = useAppStore((state) => state.closeEquipmentStudio);
  const selectedId = useAppStore((state) => state.selectedId);
  const equipment = useAppStore((state) => state.equipment);
  const zones = useAppStore((state) => state.zones);
  const sops = useAppStore((state) => state.sops);
  const [activeView, setActiveView] = useState<EquipmentStudioView>('front');

  const eq = useMemo(
    () => equipment.find((item) => item.id === selectedId) ?? null,
    [equipment, selectedId],
  );
  const zone = useMemo(
    () => (eq ? zones.find((item) => item.id === eq.zoneId) ?? null : null),
    [eq, zones],
  );
  const sop = useMemo(
    () => (eq?.sopId ? sops.find((item) => item.id === eq.sopId) ?? null : null),
    [eq, sops],
  );
  const evidence = useMemo(
    () => (eq ? getEquipmentEvidence(eq.id) : null),
    [eq],
  );

  useEffect(() => {
    if (!open) return;
    setActiveView('front');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close, eq?.id, open]);

  if (!open || !eq) return null;

  const publicView = buildEquipmentStudioView(eq, zone, sop, evidence);
  const stagedEquipment = makeStudioEquipment(eq);

  return (
    <EquipmentStudioPanel
      view={publicView}
      activeView={activeView}
      onViewChange={setActiveView}
      onClose={close}
    >
      <EquipmentStudioCanvas eq={stagedEquipment} view={activeView} />
    </EquipmentStudioPanel>
  );
}

let cachedStudioFloorAlphaMap: CanvasTexture | null | undefined;
let cachedStudioDomeMap: CanvasTexture | null | undefined;

function getStudioFloorAlphaMap(): CanvasTexture | null {
  if (cachedStudioFloorAlphaMap !== undefined) return cachedStudioFloorAlphaMap;
  if (typeof document === 'undefined') {
    cachedStudioFloorAlphaMap = null;
    return null;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cachedStudioFloorAlphaMap = null;
    return null;
  }
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.26, '#eaeaea');
  grad.addColorStop(0.48, '#888888');
  grad.addColorStop(0.72, '#262626');
  grad.addColorStop(0.92, '#000000');
  grad.addColorStop(1.0, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  cachedStudioFloorAlphaMap = texture;
  return texture;
}

function getStudioDomeTexture(): CanvasTexture | null {
  if (cachedStudioDomeMap !== undefined) return cachedStudioDomeMap;
  if (typeof document === 'undefined') {
    cachedStudioDomeMap = null;
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cachedStudioDomeMap = null;
    return null;
  }
  // Luxury architectural charcoal-slate studio cyclorama so pearl-white equipment silhouettes pop dramatically
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#182126');
  grad.addColorStop(0.38, '#212d34');
  grad.addColorStop(0.62, '#2a373f');
  grad.addColorStop(0.84, '#232e35');
  grad.addColorStop(1.0, '#1a2328');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  cachedStudioDomeMap = texture;
  return texture;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function easeInOutQuint(t: number): number {
  return t < 0.5
    ? 16 * t * t * t * t * t
    : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

function EquipmentStudioCanvas({
  eq,
  view,
}: {
  eq: Equipment;
  view: EquipmentStudioView;
}) {
  const pose = useMemo(() => getEquipmentStudioCamera(eq, view), [eq, view]);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const studioAutoRotate = useAtmosphereStore((s) => s.studioAutoRotate);
  const [userInteracting, setUserInteracting] = useState(false);
  const [cameraFlying, setCameraFlying] = useState(false);
  const resumeTimerRef = useRef<number | null>(null);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  const footprint = Math.max(eq.sizeM[0], eq.sizeM[2]);
  const isMobile = isMobileUA();
  const isLowPower = isLowPowerDevice();
  const shadowExtent = Math.max(footprint * 1.15, 2.8);
  const shadowMapSize = 1024;
  const dpr: [number, number] = isMobile || isLowPower ? [1, 1.25] : [1, 1.5];
  const floorRadius = Math.max(footprint * 2.5, 4.6);
  const domeRadius = Math.min(82, Math.max(footprint * 7, 34));
  const fogNear = Math.max(footprint * 5.5, 13);
  const fogFar = Math.max(footprint * 11, 28);
  const floorAlphaMap = useMemo(() => getStudioFloorAlphaMap(), []);
  const domeMap = useMemo(() => getStudioDomeTexture(), []);
  const penumbraShiftX = -Math.min(0.22, footprint * 0.09);
  const penumbraShiftZ = Math.min(0.2, footprint * 0.08);

  const handleControlStart = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setUserInteracting(true);
  };

  const handleControlEnd = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setUserInteracting(false);
      resumeTimerRef.current = null;
    }, 2400);
  };

  return (
    <Canvas
      shadows="soft"
      dpr={dpr}
      camera={{ position: pose.position, fov: 35, near: 0.05, far: 120 }}
      gl={{
        antialias: !isMobile,
        toneMapping: AgXToneMapping,
        toneMappingExposure: 1.02,
        outputColorSpace: SRGBColorSpace,
        powerPreference: 'high-performance',
      }}
    >
      <color attach="background" args={['#212c33']} />
      <fog attach="fog" args={['#212c33', fogNear, fogFar]} />
      {/* Luminous alabaster-pearl studio cyclorama dome (transparent + depthWrite:false skips SSAOPass cleanly) */}
      {domeMap && (
        <mesh renderOrder={-1}>
          <sphereGeometry args={[domeRadius, 32, 24]} />
          <meshBasicMaterial
            map={domeMap}
            side={BackSide}
            depthWrite={false}
            fog={false}
            toneMapped={false}
            transparent
            opacity={1}
          />
        </mesh>
      )}
      <IndustrialEnvironment mode="studio" intensity={isMobile ? 0.78 : 0.92} />
      <hemisphereLight args={['#f3f8fb', '#7a858a', 0.24]} />
      {/* Sculptural 3:1 warm-white key softbox (front-left 3/4 toward modeled -Z operator face; self-shadows machine only) */}
      <directionalLight
        castShadow
        color="#fff9f0"
        intensity={2.25}
        position={[
          shadowExtent * 1.65,
          shadowExtent * 1.65,
          -shadowExtent * 1.05,
        ]}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={0.4}
        shadow-camera-far={shadowExtent * 7}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-normalBias={0.018}
        shadow-bias={-0.00012}
      />
      {/* Crisp cool metrology rim light (carves luminous silhouette edge against dark-slate backdrop) */}
      <directionalLight
        color="#c2e2ff"
        intensity={1.68}
        position={[
          -shadowExtent * 1.55,
          shadowExtent * 1.3,
          shadowExtent * 1.45,
        ]}
      />
      {/* Restrained cool-slate fill to preserve sculptural 3:1 tonal modeling */}
      <directionalLight
        color="#d4e2ec"
        intensity={0.28}
        position={[
          -shadowExtent * 1.35,
          shadowExtent * 0.45,
          -shadowExtent * 0.95,
        ]}
      />
      <EquipmentAssetMesh eq={eq} studio />
      {/* Seamless radially-feathered illuminated studio cyclorama floor catcher (anchors contact shadows) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[floorRadius, 64]} />
        <meshStandardMaterial
          color="#647885"
          roughness={0.42}
          metalness={0.08}
          envMapIntensity={0.95}
          transparent
          opacity={0.94}
          alphaMap={floorAlphaMap}
          depthWrite={false}
        />
      </mesh>
      {/* Broad feathered softbox penumbra shifted gently away from key light (zero hard edges) */}
      <ContactShadows
        key={`${eq.id}-penumbra`}
        position={[penumbraShiftX, 0.002, penumbraShiftZ]}
        opacity={0.52}
        scale={Math.max(footprint * 2.9, 4.2)}
        blur={2.8}
        far={Math.max(eq.sizeM[1] * 1.45, 2.2)}
        resolution={256}
        frames={1}
        color="#050a0d"
      />
      {/* Tight velvety under-chassis contact shadow for authoritative metrology grounding */}
      <ContactShadows
        key={`${eq.id}-core`}
        position={[0, 0.004, 0]}
        opacity={0.88}
        scale={Math.max(footprint * 2.0, 2.9)}
        blur={1.55}
        far={Math.max(eq.sizeM[1] * 0.85, 1.3)}
        resolution={isMobile ? 256 : 512}
        frames={1}
        color="#020508"
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.075}
        autoRotate={
          studioAutoRotate && !userInteracting && !cameraFlying && !reducedMotion
        }
        autoRotateSpeed={0.42}
        onStart={handleControlStart}
        onEnd={handleControlEnd}
        minDistance={Math.max(0.45, footprint * 0.55)}
        maxDistance={Math.max(8, footprint * 4.5)}
        minPolarAngle={Math.PI * 0.16}
        maxPolarAngle={Math.PI * 0.49}
      />
      <StudioOcclusion footprint={footprint} />
      <ApplyStudioCamera
        eqId={eq.id}
        pose={pose}
        controlsRef={controlsRef}
        userInteracting={userInteracting}
        reducedMotion={reducedMotion}
        onFlyingChange={setCameraFlying}
      />
    </Canvas>
  );
}

function ApplyStudioCamera({
  eqId,
  pose,
  controlsRef,
  userInteracting,
  reducedMotion,
  onFlyingChange,
}: {
  eqId: string;
  pose: ReturnType<typeof getEquipmentStudioCamera>;
  controlsRef: RefObject<OrbitControlsImpl>;
  userInteracting: boolean;
  reducedMotion: boolean;
  onFlyingChange: (flying: boolean) => void;
}) {
  const { camera } = useThree();
  const lastEqIdRef = useRef<string | null>(null);
  const flyRef = useRef<{
    active: boolean;
    elapsed: number;
    duration: number;
    fromPos: Vector3;
    toPos: Vector3;
    fromTarget: Vector3;
    toTarget: Vector3;
    fromRadius: number;
    toRadius: number;
    fromAzimuth: number;
    toAzimuth: number;
  }>({
    active: false,
    elapsed: 0,
    duration: 0.85,
    fromPos: new Vector3(),
    toPos: new Vector3(),
    fromTarget: new Vector3(),
    toTarget: new Vector3(),
    fromRadius: 1,
    toRadius: 1,
    fromAzimuth: 0,
    toAzimuth: 0,
  });

  // Cancel fly-to cleanly if the user starts dragging OrbitControls
  useEffect(() => {
    if (userInteracting && flyRef.current.active) {
      flyRef.current.active = false;
      onFlyingChange(false);
    }
  }, [userInteracting, onFlyingChange]);

  useEffect(() => {
    const isNewMachine = lastEqIdRef.current !== eqId;
    lastEqIdRef.current = eqId;

    if (isNewMachine || reducedMotion) {
      flyRef.current.active = false;
      onFlyingChange(false);
      camera.position.set(...pose.position);
      camera.lookAt(...pose.target);
      camera.updateProjectionMatrix();
      if (controlsRef.current) {
        controlsRef.current.target.set(...pose.target);
        controlsRef.current.update();
      }
      return;
    }

    const fromPos = camera.position.clone();
    const toPos = new Vector3(...pose.position);
    const fromTarget = controlsRef.current
      ? controlsRef.current.target.clone()
      : new Vector3(...pose.target);
    const toTarget = new Vector3(...pose.target);

    const fromOffset = fromPos.clone().sub(fromTarget);
    const toOffset = toPos.clone().sub(toTarget);
    const fromRadius = Math.hypot(fromOffset.x, fromOffset.z);
    const toRadius = Math.hypot(toOffset.x, toOffset.z);
    const fromAzimuth = Math.atan2(fromOffset.x, fromOffset.z);
    let toAzimuth = Math.atan2(toOffset.x, toOffset.z);
    // Take shortest orbital arc around the machine instead of passing through it
    let deltaAzimuth = toAzimuth - fromAzimuth;
    while (deltaAzimuth > Math.PI) deltaAzimuth -= Math.PI * 2;
    while (deltaAzimuth < -Math.PI) deltaAzimuth += Math.PI * 2;
    toAzimuth = fromAzimuth + deltaAzimuth;

    const angularScale = Math.abs(deltaAzimuth) / Math.PI;
    flyRef.current = {
      active: true,
      elapsed: 0,
      duration: 0.72 + angularScale * 0.42,
      fromPos,
      toPos,
      fromTarget,
      toTarget,
      fromRadius,
      toRadius,
      fromAzimuth,
      toAzimuth,
    };
    onFlyingChange(true);
  }, [camera, controlsRef, eqId, onFlyingChange, pose, reducedMotion]);

  useFrame((_, delta) => {
    const fly = flyRef.current;
    if (!fly.active) return;

    fly.elapsed += Math.min(delta, 0.05);
    const raw = Math.min(1, fly.elapsed / fly.duration);
    const k = easeInOutQuint(raw);

    const targetX = fly.fromTarget.x + (fly.toTarget.x - fly.fromTarget.x) * k;
    const targetY = fly.fromTarget.y + (fly.toTarget.y - fly.fromTarget.y) * k;
    const targetZ = fly.fromTarget.z + (fly.toTarget.z - fly.fromTarget.z) * k;

    const radius = fly.fromRadius + (fly.toRadius - fly.fromRadius) * k;
    const azimuth = fly.fromAzimuth + (fly.toAzimuth - fly.fromAzimuth) * k;
    const posY = fly.fromPos.y + (fly.toPos.y - fly.fromPos.y) * k;

    camera.position.set(
      targetX + Math.sin(azimuth) * radius,
      posY,
      targetZ + Math.cos(azimuth) * radius,
    );

    if (controlsRef.current) {
      controlsRef.current.target.set(targetX, targetY, targetZ);
      controlsRef.current.update();
    } else {
      camera.lookAt(targetX, targetY, targetZ);
    }

    if (raw >= 1) {
      fly.active = false;
      onFlyingChange(false);
    }
  });

  return null;
}
