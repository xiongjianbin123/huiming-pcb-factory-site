import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore, type AtmosphereMode } from '@/store/atmosphereStore';
import { isLowPowerDevice, isMobileUA } from '@/utils/device';
import { FACTORY_BOUNDS } from './factoryLayout';
import { IndustrialEnvironment } from './IndustrialEnvironment';

const HAZE_CURTAIN_X = [9.5, 22.0, 34.5] as const;
const NOOP_RAYCAST = () => null;

interface AtmosphereLightingPreset {
  background: string;
  fogNear: number;
  fogFar: number;
  envIntensityDesktop: number;
  envIntensityMobile: number;
  ambientIntensity: number;
  ambientColor: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyMultiplier: number;
  rakeColor: string;
  rakeIntensity: number;
  fillColor: string;
  fillIntensity: number;
  poolColor: string;
  poolIntensityDesktop: number;
  poolIntensityMobile: number;
  poolDistanceDesktop: number;
  poolDistanceMobile: number;
  labPoolColor: string;
  labPoolIntensity: number;
  hazeVisible: boolean;
  hazeColor: string;
  hazeOpacity: number;
  hazeAdditive: boolean;
}

const ATMOSPHERE_PRESETS: Record<AtmosphereMode, AtmosphereLightingPreset> = {
  exhibition: {
    background: '#dce4e7',
    fogNear: 44,
    fogFar: 136,
    envIntensityDesktop: 1.06,
    envIntensityMobile: 0.84,
    ambientIntensity: 0.02,
    ambientColor: '#eef3f6',
    hemiSky: '#e8f1f7',
    hemiGround: '#4a5860',
    hemiIntensity: 0.22,
    keyColor: '#fff5e4',
    keyMultiplier: 1.72,
    rakeColor: '#ffefcf',
    rakeIntensity: 0.56,
    fillColor: '#9fbcd0',
    fillIntensity: 0.24,
    poolColor: '#fff8ee',
    poolIntensityDesktop: 4.0,
    poolIntensityMobile: 3.6,
    poolDistanceDesktop: 13.5,
    poolDistanceMobile: 19,
    labPoolColor: '#dff5ee',
    labPoolIntensity: 2.6,
    hazeVisible: true,
    hazeColor: '#fffaf0',
    hazeOpacity: 0.048,
    hazeAdditive: false,
  },
  cleanroom: {
    background: '#e6ecec',
    fogNear: 62,
    fogFar: 175,
    envIntensityDesktop: 0.88,
    envIntensityMobile: 0.75,
    ambientIntensity: 0.07,
    ambientColor: '#f8fbff',
    hemiSky: '#f5faff',
    hemiGround: '#849096',
    hemiIntensity: 0.42,
    keyColor: '#fcfeff',
    keyMultiplier: 1.28,
    rakeColor: '#f7fbff',
    rakeIntensity: 0.36,
    fillColor: '#d4e6f4',
    fillIntensity: 0.34,
    poolColor: '#f7fbff',
    poolIntensityDesktop: 4.5,
    poolIntensityMobile: 4.4,
    poolDistanceDesktop: 15.5,
    poolDistanceMobile: 20,
    labPoolColor: '#eef6fc',
    labPoolIntensity: 3.1,
    hazeVisible: false,
    hazeColor: '#ffffff',
    hazeOpacity: 0,
    hazeAdditive: false,
  },
  twilight: {
    background: '#111d26',
    fogNear: 34,
    fogFar: 124,
    envIntensityDesktop: 1.24,
    envIntensityMobile: 0.98,
    ambientIntensity: 0.04,
    ambientColor: '#1e394a',
    hemiSky: '#4682b0',
    hemiGround: '#1a2a34',
    hemiIntensity: 0.42,
    keyColor: '#7ebae6',
    keyMultiplier: 0.96,
    rakeColor: '#ffc882',
    rakeIntensity: 0.88,
    fillColor: '#4890bd',
    fillIntensity: 0.36,
    poolColor: '#ffd194',
    poolIntensityDesktop: 0,
    poolIntensityMobile: 0,
    poolDistanceDesktop: 22,
    poolDistanceMobile: 24,
    labPoolColor: '#ffd6a3',
    labPoolIntensity: 0,
    hazeVisible: true,
    hazeColor: '#ffd8a4',
    hazeOpacity: 0.056,
    hazeAdditive: true,
  },
};

let cachedLightCurtainTexture: THREE.CanvasTexture | null | undefined;

function getLightCurtainTexture(): THREE.CanvasTexture | null {
  if (cachedLightCurtainTexture !== undefined) return cachedLightCurtainTexture;
  if (typeof document === 'undefined') {
    cachedLightCurtainTexture = null;
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cachedLightCurtainTexture = null;
    return null;
  }
  ctx.clearRect(0, 0, 128, 256);

  // Soft vertical beam falloff from ceiling skylight down into the visitor corridor
  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  vGrad.addColorStop(0.14, 'rgba(255,255,255,0.88)');
  vGrad.addColorStop(0.45, 'rgba(255,255,255,0.52)');
  vGrad.addColorStop(0.78, 'rgba(255,255,255,0.14)');
  vGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 256);

  // Feathered horizontal mask so edges dissolve seamlessly with zero card outline
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.24, 'rgba(255,255,255,0.68)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
  hGrad.addColorStop(0.76, 'rgba(255,255,255,0.68)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = 'source-over';

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  cachedLightCurtainTexture = texture;
  return texture;
}

export function SceneLighting() {
  const sceneConfig = useAppStore((s) => s.sceneConfig);
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const { scene, gl } = useThree();
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  const isMobile = isMobileUA();
  const isLowPower = isLowPowerDevice();
  const preset = ATMOSPHERE_PRESETS[atmosphereMode];
  const hazeMap = useMemo(() => getLightCurtainTexture(), []);

  // Center the directional key shadow frustum on the actual renovated factory footprint
  const factoryCenter = useMemo<[number, number, number]>(
    () => [
      (FACTORY_BOUNDS.min.x + FACTORY_BOUNDS.max.x) * 0.5,
      0.4,
      (FACTORY_BOUNDS.min.z + FACTORY_BOUNDS.max.z) * 0.5,
    ],
    [],
  );

  const keyTarget = useMemo(() => {
    const target = new THREE.Object3D();
    target.position.set(factoryCenter[0], factoryCenter[1], factoryCenter[2]);
    return target;
  }, [factoryCenter]);

  useEffect(() => {
    if (!sceneConfig) return;
    const prevBackground = scene.background;
    const prevFog = scene.fog;
    scene.background = new THREE.Color(preset.background);
    scene.fog = new THREE.Fog(preset.background, preset.fogNear, preset.fogFar);
    return () => {
      scene.background = prevBackground;
      scene.fog = prevFog;
    };
  }, [scene, sceneConfig, preset.background, preset.fogNear, preset.fogFar]);

  useEffect(() => {
    const light = keyLightRef.current;
    if (!light) return;
    light.target = keyTarget;
    light.target.updateMatrixWorld();
  }, [keyTarget, sceneConfig]);

  if (!sceneConfig) return null;

  const l = sceneConfig.lighting;
  const maxTex = gl.capabilities.maxTextureSize || 2048;
  const targetShadowSize = isMobile || isLowPower ? 1024 : 2048;
  const shadowMapSize = Math.min(targetShadowSize, maxTex);

  // Sculptural 3/4 architectural raking angle from front-left (+Z, -X, +Y)
  const keyPosition: [number, number, number] = [
    factoryCenter[0] - 20,
    31.5,
    factoryCenter[2] + 22,
  ];

  return (
    <>
      <IndustrialEnvironment
        mode={atmosphereMode}
        intensity={isMobile ? preset.envIntensityMobile : preset.envIntensityDesktop}
      />

      {/* Minimal ambient + directional hemisphere preserves deep architectural chiaroscuro */}
      <ambientLight intensity={preset.ambientIntensity} color={preset.ambientColor} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />

      {/* Primary sculptural key light with tight factory-centered PCFSoftShadowMap frustum */}
      <primitive object={keyTarget} />
      <directionalLight
        ref={keyLightRef}
        position={keyPosition}
        intensity={l.directional.intensity * preset.keyMultiplier}
        color={preset.keyColor}
        castShadow={sceneConfig.renderer.shadowMap.enabled}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={6}
        shadow-camera-far={84}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0005}
        shadow-normalBias={0.038}
        shadow-radius={3.4}
      />

      {/* Interior-aligned raking light sculpts bevels, louvers & ducts even under full ceiling */}
      {!isMobile && (
        <directionalLight
          position={[factoryCenter[0] - 14, 18, factoryCenter[2] + 24]}
          intensity={preset.rakeIntensity}
          color={preset.rakeColor}
        />
      )}

      {/* Restrained cool architectural fill opposite key for sculptural warm/cool depth */}
      <directionalLight
        position={[factoryCenter[0] + 22, 11, factoryCenter[2] - 20]}
        intensity={preset.fillIntensity}
        color={preset.fillColor}
      />

      {/* Subtle volumetric skylight/corridor light-curtain haze planes (non-pickable, zero shadows) */}
      {preset.hazeVisible && hazeMap && !isMobile && (
        <group name="atmosphere:light-curtains">
          {HAZE_CURTAIN_X.map((x) => (
            <mesh
              key={`haze-${x}`}
              position={[x, 2.55, -3.85]}
              rotation={[0.16, 0, -0.14]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[4.4, 3.05]} />
              <meshBasicMaterial
                map={hazeMap}
                color={preset.hazeColor}
                transparent
                opacity={preset.hazeOpacity}
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={
                  preset.hazeAdditive
                    ? THREE.AdditiveBlending
                    : THREE.NormalBlending
                }
              />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}
