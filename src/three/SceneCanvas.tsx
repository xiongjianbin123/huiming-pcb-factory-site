import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AgXToneMapping, SRGBColorSpace, PCFSoftShadowMap } from 'three';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore, type AtmosphereMode } from '@/store/atmosphereStore';
import { SceneLighting } from './SceneLighting';
import { SceneRoot } from './SceneRoot';
import { CameraRig } from './CameraRig';
import { FactoryCollision } from './FactoryCollision';
import { CinemaPostFX } from './CinemaPostFX';
import { SceneAnimationProvider } from '@/components/SceneAnimationProvider';
import { SmartOcclusionProvider } from '@/components/SmartOcclusionProvider';
import { isLowPowerDevice, isMobileUA } from '@/utils/device';

function calibrateExposure(
  mode: AtmosphereMode,
  configExposure?: number,
): number {
  const base = configExposure ?? 1.05;
  if (mode === 'twilight') {
    return Math.min(1.16, Math.max(1.02, base * 1.06));
  }
  if (mode === 'cleanroom') {
    return Math.min(1.08, Math.max(0.96, base * 1.0));
  }
  // Exhibition pavilion: photographic AgX roll-off without clipping pearl-white enclosures
  return Math.min(1.04, Math.max(0.92, base * 0.96));
}

function RendererOpticsSync({
  exposure,
  shadowsEnabled,
}: {
  exposure: number;
  shadowsEnabled: boolean;
}) {
  const { gl } = useThree();
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const visibleLayers = useAppStore((s) => s.visibleLayers);
  const ready = useAppStore((s) => s.ready);

  useEffect(() => {
    gl.toneMapping = AgXToneMapping;
    gl.toneMappingExposure = exposure;
    gl.outputColorSpace = SRGBColorSpace;
    gl.shadowMap.enabled = shadowsEnabled;
    gl.shadowMap.type = PCFSoftShadowMap;
    // Static architecture + machines do not need a full 2048x2048 shadow map re-render every frame
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const timer = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
    }, 650);
    return () => window.clearTimeout(timer);
  }, [gl, exposure, shadowsEnabled, atmosphereMode, visibleLayers, ready]);

  return null;
}

export function SceneCanvas() {
  const sceneConfig = useAppStore((s) => s.sceneConfig);
  const equipmentStudioOpen = useAppStore((s) => s.equipmentStudioOpen);
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const isMobile = isMobileUA();
  const isLowPower = isLowPowerDevice();

  const shadowsEnabled = sceneConfig?.renderer.shadowMap.enabled ?? true;
  const exposure = calibrateExposure(
    atmosphereMode,
    sceneConfig?.renderer.toneMappingExposure,
  );

  const glProps = {
    antialias: !isMobile,
    toneMapping: AgXToneMapping,
    toneMappingExposure: exposure,
    outputColorSpace: SRGBColorSpace,
    powerPreference: 'high-performance' as const,
    stencil: false,
    depth: true,
  };

  const dpr: [number, number] = isMobile || isLowPower ? [1, 1.25] : [1, 1.5];

  return (
    <Canvas
      frameloop={equipmentStudioOpen ? 'never' : 'always'}
      shadows={shadowsEnabled ? 'soft' : false}
      dpr={dpr}
      gl={glProps}
      camera={{
        position: [
          sceneConfig?.camera.default.position.x ?? 0,
          sceneConfig?.camera.default.position.y ?? 12,
          sceneConfig?.camera.default.position.z ?? 14,
        ],
        fov: sceneConfig?.camera.default.fov ?? 50,
        near: sceneConfig?.camera.near ?? 0.1,
        far: sceneConfig?.camera.far ?? 500,
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <RendererOpticsSync exposure={exposure} shadowsEnabled={shadowsEnabled} />
      <SceneLighting />
      <SceneRoot />
      <CameraRig />
      <FactoryCollision />
      <SceneAnimationProvider />
      <SmartOcclusionProvider />
      <CinemaPostFX />
    </Canvas>
  );
}
