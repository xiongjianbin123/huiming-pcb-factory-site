import { memo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import type { AtmosphereMode } from '@/store/atmosphereStore';
import { isLowPowerDevice, isMobileUA } from '@/utils/device';

export type IndustrialEnvironmentMode = AtmosphereMode | 'studio';

interface IndustrialEnvironmentProps {
  intensity?: number;
  mode?: IndustrialEnvironmentMode;
}

const CLEANROOM_BAY_X_DESKTOP = [-8, -4, 0, 4, 8] as const;
const CLEANROOM_BAY_X_MOBILE = [-6, 0, 6] as const;

/**
 * 100% procedural high-contrast architectural IBL (zero external HDR fetches).
 * Keyed by mode + resolution so switching showroom atmospheres cleanly disposes
 * and bakes the new Lightformer rig once (frames={2}, zero per-frame GPU cost).
 */
export const IndustrialEnvironment = memo(function IndustrialEnvironment({
  intensity = 0.92,
  mode = 'exhibition',
}: IndustrialEnvironmentProps) {
  const isLightweight = isMobileUA() || isLowPowerDevice();
  const resolution = isLightweight ? 128 : 256;
  const envKey = `${mode}-${resolution}`;

  if (mode === 'studio') {
    return (
      <Environment
        key={envKey}
        frames={2}
        resolution={resolution}
        environmentIntensity={intensity}
      >
        {/* Deep cool-slate studio surround for crisp luxury reflection dynamic range */}
        <color attach="background" args={['#3f4b52']} />

        {/* Dark negative-fill studio flags (classic product photography contrast sculpting) */}
        {!isLightweight && (
          <>
            <Lightformer
              form="rect"
              intensity={0.12}
              color="#182024"
              position={[8.5, 2.2, 0.5]}
              target={[0, 1.0, 0]}
              scale={[5.5, 6.0, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.14}
              color="#1b2429"
              position={[-8.5, 1.8, 0.8]}
              target={[0, 0.9, 0]}
              scale={[5.0, 5.5, 1]}
            />
          </>
        )}

        {/* Hero overhead key softbox (warm-white 5400K front-left 3/4 toward local -Z operator face) */}
        <Lightformer
          form="rect"
          intensity={6.2}
          color="#fffaf2"
          position={[3.0, 6.2, -3.4]}
          target={[0, 0.8, 0]}
          scale={[7.2, 3.8, 1]}
        />

        {/* Razor-sharp overhead specular hairline strip for stainless rails & beveled hoods */}
        <Lightformer
          form="rect"
          intensity={4.8}
          color="#f7fbff"
          position={[0, 7.2, 1.6]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10.5, 0.45, 1]}
        />

        {/* Restrained cool-slate fill silk (supports 3:1 key-to-fill sculptural modeling) */}
        <Lightformer
          form="rect"
          intensity={1.45}
          color="#cfe2f2"
          position={[-7.8, 2.8, -5.2]}
          target={[0, 0.8, 0]}
          scale={[6.2, 5.0, 1]}
        />

        {/* High-energy cool metrology rim blade (separates dark & pearl contours from backdrop) */}
        <Lightformer
          form="rect"
          intensity={7.4}
          color="#cce8ff"
          position={[-6.4, 3.2, 6.5]}
          target={[0, 0.9, 0]}
          scale={[1.25, 6.8, 1]}
        />

        {/* Secondary rear specular edge kicker */}
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#e8f4ff"
          position={[6.8, 2.5, 5.8]}
          target={[0, 0.8, 0]}
          scale={[1.05, 5.4, 1]}
        />

        {/* Subtle low-horizon glass glaze ribbon for dark HMI screens & viewports */}
        {!isLightweight && (
          <Lightformer
            form="rect"
            intensity={1.55}
            color="#f0f5f8"
            position={[0.6, 1.4, -9.5]}
            target={[0, 0.75, 0]}
            scale={[10, 0.8, 1]}
          />
        )}

        {/* Luminous alabaster-pearl cyclorama floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.92}
          color="#dfe4e1"
          position={[0, -4.6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[18, 18, 1]}
        />
      </Environment>
    );
  }

  const bayPositions = isLightweight
    ? CLEANROOM_BAY_X_MOBILE
    : CLEANROOM_BAY_X_DESKTOP;

  if (mode === 'twilight') {
    return (
      <Environment
        key={envKey}
        frames={2}
        resolution={resolution}
        environmentIntensity={intensity}
      >
        {/* Deep blue-hour architectural petrol sky */}
        <color attach="background" args={['#101b21']} />

        {/* Subtle dusk sky dome wash */}
        <Lightformer
          form="rect"
          intensity={0.82}
          color="#1e3947"
          position={[0, 8.2, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[22, 14, 1]}
        />

        {/* Glowing warm 3400K VIP gallery ceiling light ribbons */}
        {bayPositions.map((x) => (
          <Lightformer
            key={`tw-n-${x}`}
            form="rect"
            intensity={5.4}
            color="#ffd9a6"
            position={[x, 5.8, -3.5]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[2.45, 0.42, 1]}
          />
        ))}
        {bayPositions.map((x) => (
          <Lightformer
            key={`tw-s-${x}`}
            form="rect"
            intensity={3.0}
            color="#66e8cc"
            position={[x, 5.9, 3.6]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[2.2, 0.36, 1]}
          />
        ))}

        {/* Dusk cobalt clerestory skylight */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#4c84b0"
          position={[-11, 3.2, -6]}
          target={[0, 0.5, 0]}
          scale={[12, 3.6, 1]}
        />

        {/* Heightened emerald-cyan & warm champagne rim reflection blades for glass showcase gleam */}
        <Lightformer
          form="rect"
          intensity={6.6}
          color="#4be0c2"
          position={[-10, 2.5, 6.8]}
          target={[0, 0.8, 0]}
          scale={[0.85, 5.6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={6.2}
          color="#ffcf8c"
          position={[10.5, 2.2, 6.2]}
          target={[0, 0.8, 0]}
          scale={[0.8, 5.2, 1]}
        />

        {/* Illuminated dusk corridor horizon strip */}
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#7ae0ce"
          position={[0, 1.5, 11.5]}
          target={[0, 0.6, 0]}
          scale={[15, 0.68, 1]}
        />

        {/* Deep jade-slate reflected floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.72}
          color="#1f3b3c"
          position={[0, -5.2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[24, 24, 1]}
        />
      </Environment>
    );
  }

  if (mode === 'cleanroom') {
    return (
      <Environment
        key={envKey}
        frames={2}
        resolution={resolution}
        environmentIntensity={intensity}
      >
        {/* ISO-class clinical daylight neutral-cool envelope */}
        <color attach="background" args={['#4c5961']} />

        {/* Soft overhead cleanroom plenum diffuser */}
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#e8f3fa"
          position={[0, 7.8, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[18, 9, 1]}
        />

        {/* High-clarity 5600K ISO cleanroom LED troffer rows */}
        {bayPositions.map((x) => (
          <Lightformer
            key={`iso-n-${x}`}
            form="rect"
            intensity={4.4}
            color="#f8fbff"
            position={[x, 5.9, -3.5]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[2.8, 0.56, 1]}
          />
        ))}
        {bayPositions.map((x) => (
          <Lightformer
            key={`iso-s-${x}`}
            form="rect"
            intensity={4.0}
            color="#f0f7ff"
            position={[x, 5.9, 3.5]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[2.8, 0.56, 1]}
          />
        ))}

        {/* Bright neutral daylight clerestory fill */}
        <Lightformer
          form="rect"
          intensity={2.65}
          color="#d8ecfb"
          position={[-11, 2.8, -6]}
          target={[0, 0.5, 0]}
          scale={[12, 3.6, 1]}
        />
        {!isLightweight && (
          <Lightformer
            form="rect"
            intensity={1.75}
            color="#e2f0fa"
            position={[8, 2.6, -10]}
            target={[0, 0.5, 0]}
            scale={[9, 2.8, 1]}
          />
        )}

        {/* Crisp silver-white metallic specular rim blades */}
        <Lightformer
          form="rect"
          intensity={3.5}
          color="#f2f7fc"
          position={[10.5, 2.1, 6.5]}
          target={[0, 0.8, 0]}
          scale={[0.75, 5.0, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3.1}
          color="#dceeff"
          position={[-9.5, 2.5, 7.5]}
          target={[0, 0.8, 0]}
          scale={[0.78, 5.2, 1]}
        />

        {/* Clean horizon reflection ribbon */}
        <Lightformer
          form="rect"
          intensity={1.75}
          color="#f4f8fb"
          position={[0, 1.45, 11.5]}
          target={[0, 0.6, 0]}
          scale={[15, 0.8, 1]}
        />

        {/* Clean neutral epoxy floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.78}
          color="#cbd3d6"
          position={[0, -5.2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[24, 24, 1]}
        />
      </Environment>
    );
  }

  // Default: 'exhibition' — luxury architectural pavilion with sculptural contrast & subtle emerald/champagne rims
  return (
    <Environment
      key={envKey}
      frames={2}
      resolution={resolution}
      environmentIntensity={intensity}
    >
      {/* Deeper architectural slate-petrol surround for luxury reflection contrast */}
      <color attach="background" args={['#38444a']} />

      {/* Subtle architectural negative-fill ceiling/perimeter baffles */}
      {!isLightweight && (
        <>
          <Lightformer
            form="rect"
            intensity={0.12}
            color="#182024"
            position={[0, 6.4, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[20, 2.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.15}
            color="#1b2429"
            position={[0, 0.4, -10.5]}
            target={[0, 0.6, 0]}
            scale={[18, 2.2, 1]}
          />
        </>
      )}

      {/* Soft overhead gallery plenum gradient */}
      <Lightformer
        form="rect"
        intensity={0.64}
        color="#dbe8f2"
        position={[0, 7.8, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[18, 9, 1]}
      />

      {/* Crisp rhythmic overhead LED troffer strips (warm gallery white + cool balance) */}
      {bayPositions.map((x) => (
        <Lightformer
          key={`exh-n-${x}`}
          form="rect"
          intensity={4.8}
          color="#fffcf6"
          position={[x, 5.9, -3.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[2.7, 0.45, 1]}
        />
      ))}
      {bayPositions.map((x) => (
        <Lightformer
          key={`exh-s-${x}`}
          form="rect"
          intensity={4.1}
          color="#f2f7fb"
          position={[x, 5.9, 3.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[2.7, 0.45, 1]}
        />
      ))}

      {/* Cool diffused north-window architectural clerestory skylight */}
      <Lightformer
        form="rect"
        intensity={2.3}
        color="#c6dff2"
        position={[-11, 2.8, -6]}
        target={[0, 0.5, 0]}
        scale={[12, 3.4, 1]}
      />
      {!isLightweight && (
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#d2e6f5"
          position={[8, 2.6, -10]}
          target={[0, 0.5, 0]}
          scale={[9, 2.6, 1]}
        />
      )}

      {/* Flagship champagne-gold & subtle architectural emerald rim accents */}
      <Lightformer
        form="rect"
        intensity={4.4}
        color="#ffe5be"
        position={[10.5, 2.2, 6.5]}
        target={[0, 0.8, 0]}
        scale={[0.7, 5.2, 1]}
      />
      <Lightformer
        form="rect"
        intensity={2.35}
        color="#7ae3c4"
        position={[-10, 2.3, 7.2]}
        target={[0, 0.8, 0]}
        scale={[0.65, 4.6, 1]}
      />
      <Lightformer
        form="rect"
        intensity={3.0}
        color="#d8eeff"
        position={[-8.8, 3.0, 8.2]}
        target={[0, 0.9, 0]}
        scale={[0.62, 4.4, 1]}
      />

      {/* Crisp corridor horizon reflection strip for operator-side inspection glass & mullions */}
      <Lightformer
        form="rect"
        intensity={1.9}
        color="#f4f7f9"
        position={[0, 1.45, 11.5]}
        target={[0, 0.6, 0]}
        scale={[15, 0.7, 1]}
      />

      {/* Cleanroom wall mid-tone cards with restrained contrast */}
      {!isLightweight && (
        <>
          <Lightformer
            form="rect"
            intensity={0.44}
            color="#aebcc4"
            position={[12, 0.9, -1]}
            target={[0, 0.8, 0]}
            scale={[14, 4.2, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.4}
            color="#a7b6bf"
            position={[-12, 0.9, 2]}
            target={[0, 0.8, 0]}
            scale={[14, 4.2, 1]}
          />
        </>
      )}

      {/* Subtle warm-slate epoxy floor bounce */}
      <Lightformer
        form="rect"
        intensity={0.65}
        color="#babfb9"
        position={[0, -5.2, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[24, 24, 1]}
      />
    </Environment>
  );
});
