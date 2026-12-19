import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore, type AtmosphereMode } from '@/store/atmosphereStore';
import { isLowPowerDevice, isMobileUA } from '@/utils/device';

const CinemaFocusShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uFocusStrength: { value: 0.0 },
    uVignette: { value: 0.14 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uFocusStrength;
    uniform float uVignette;
    uniform float uTime;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered * vec2(1.18, 1.0));
      vec4 base = texture2D(tDiffuse, vUv);

      // Subtle optical edge-of-field bokeh falloff when focusing a selected machine
      if (uFocusStrength > 0.01) {
        float blurMask = smoothstep(0.24, 0.72, dist) * uFocusStrength;
        vec2 px = (1.0 / max(uResolution, vec2(1.0))) * (1.8 * blurMask);
        vec3 acc = base.rgb * 0.36;
        acc += texture2D(tDiffuse, vUv + vec2( px.x,  px.y)).rgb * 0.16;
        acc += texture2D(tDiffuse, vUv + vec2(-px.x,  px.y)).rgb * 0.16;
        acc += texture2D(tDiffuse, vUv + vec2( px.x, -px.y)).rgb * 0.16;
        acc += texture2D(tDiffuse, vUv + vec2(-px.x, -px.y)).rgb * 0.16;
        base.rgb = mix(base.rgb, acc, clamp(blurMask, 0.0, 0.78));
      }

      // Subtle cinema lens vignette
      float vig = 1.0 - smoothstep(0.36, 0.96, dist) * uVignette;
      base.rgb *= vig;

      // Ultra-subtle filmic dither to prevent smooth sky/fog banding
      float grain = (hash(vUv * uResolution + fract(uTime) * 19.3) - 0.5) * 0.0055;
      base.rgb += grain;

      gl_FragColor = base;
    }
  `,
};

function bloomConfigFor(mode: AtmosphereMode): {
  threshold: number;
  strength: number;
  radius: number;
  vignette: number;
} {
  if (mode === 'twilight') {
    return { threshold: 0.78, strength: 0.54, radius: 0.58, vignette: 0.24 };
  }
  if (mode === 'cleanroom') {
    return { threshold: 0.96, strength: 0.2, radius: 0.38, vignette: 0.08 };
  }
  return { threshold: 0.88, strength: 0.34, radius: 0.48, vignette: 0.14 };
}

/**
 * Lean Three.js EffectComposer:
 * - Selective HDR UnrealBloomPass (high threshold so only LEDs, beacons & specular glints bloom)
 * - Subtle click-focus optical peripheral DoF + cinema vignette + anti-banding dither
 * - OutputPass preserving AgXToneMapping
 * - Automatic FPS guard: bypasses composer if device is low-power/mobile or rolling FPS drops below 42.
 */
export function CinemaPostFX() {
  const { gl, scene, camera, size } = useThree();
  const atmosphereMode = useAtmosphereStore((s) => s.mode);
  const selectedId = useAppStore((s) => s.selectedId);
  const equipmentStudioOpen = useAppStore((s) => s.equipmentStudioOpen);
  const isMobile = isMobileUA();
  const isLowPower = isLowPowerDevice();
  const enabledByHardware = !isMobile && !isLowPower;

  const bypassedRef = useRef(false);
  const lowFpsSecondsRef = useRef(0);
  const focusSmoothRef = useRef(0);

  const pipeline = useMemo(() => {
    if (!enabledByHardware || typeof window === 'undefined') return null;
    try {
      const target = new THREE.WebGLRenderTarget(
        Math.max(1, size.width),
        Math.max(1, size.height),
        {
          type: THREE.HalfFloatType,
          samples: gl.capabilities.isWebGL2 ? 2 : 0,
        },
      );
      const composer = new EffectComposer(gl, target);
      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(size.width * 0.5)), Math.max(1, Math.floor(size.height * 0.5))),
        0.2,
        0.4,
        1.1,
      );
      const focusPass = new ShaderPass(CinemaFocusShader);
      const outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(focusPass);
      composer.addPass(outputPass);

      return { composer, target, renderPass, bloomPass, focusPass, outputPass };
    } catch {
      return null;
    }
  }, [enabledByHardware, gl, scene, camera]);

  useEffect(() => {
    if (!pipeline) return;
    const dpr = gl.getPixelRatio();
    pipeline.composer.setPixelRatio(dpr);
    pipeline.composer.setSize(size.width, size.height);
    pipeline.bloomPass.setSize(
      Math.max(1, Math.floor(size.width * 0.5)),
      Math.max(1, Math.floor(size.height * 0.5)),
    );
    pipeline.focusPass.uniforms.uResolution.value.set(size.width * dpr, size.height * dpr);
  }, [pipeline, gl, size.width, size.height]);

  useEffect(() => {
    if (!pipeline) return;
    const cfg = bloomConfigFor(atmosphereMode);
    pipeline.bloomPass.threshold = cfg.threshold;
    pipeline.bloomPass.strength = cfg.strength;
    pipeline.bloomPass.radius = cfg.radius;
    pipeline.focusPass.uniforms.uVignette.value = cfg.vignette;
  }, [pipeline, atmosphereMode]);

  useEffect(() => {
    return () => {
      if (!pipeline) return;
      pipeline.bloomPass.dispose();
      pipeline.focusPass.dispose();
      pipeline.outputPass.dispose();
      pipeline.composer.dispose();
      pipeline.target.dispose();
    };
  }, [pipeline]);

  // Priority 1 takes over R3F rendering cleanly when pipeline is active
  useFrame((state, delta) => {
    if (equipmentStudioOpen) return;

    if (!pipeline || bypassedRef.current) {
      gl.render(scene, camera);
      return;
    }

    // Monitor rolling FPS from perfMonitor; auto-bypass cleanly if sustained FPS < 30
    const currentFps = (window as unknown as { __DSH_FPS__?: number }).__DSH_FPS__;
    if (typeof currentFps === 'number' && currentFps > 0 && currentFps < 30) {
      lowFpsSecondsRef.current += Math.min(delta, 0.25);
      if (lowFpsSecondsRef.current > 3.0) {
        bypassedRef.current = true;
        gl.render(scene, camera);
        return;
      }
    } else {
      lowFpsSecondsRef.current = Math.max(0, lowFpsSecondsRef.current - delta * 0.5);
    }

    const targetFocus = selectedId ? 0.58 : 0.0;
    focusSmoothRef.current = THREE.MathUtils.lerp(
      focusSmoothRef.current,
      targetFocus,
      Math.min(1, delta * 4.5),
    );
    pipeline.focusPass.uniforms.uFocusStrength.value = focusSmoothRef.current;
    pipeline.focusPass.uniforms.uTime.value = state.clock.elapsedTime;

    pipeline.composer.render();
  }, 1);

  return null;
}
