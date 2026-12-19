import { OrbitControls } from '@react-three/drei';
import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useAppStore } from '@/store/appStore';
import { useWalkStore } from '@/store/walkStore';
import { lerpPose } from './coords';
import { tourViewHeight, tourTravelLift } from '@/showroom/tourCamera';
import { clampFreeExplorePose } from './cameraBounds';

interface LandingAnchor {
  offset: THREE.Vector3;
  target: THREE.Vector3;
  phase: number;
}

interface TourAnchor {
  position: THREE.Vector3;
  target: THREE.Vector3;
  right: THREE.Vector3;
  phase: number;
}

// 相机控制器：OrbitControls + 五次缓动轨道飞行 + 展厅微航拍与导览视差
// 见设计说明书 §4.4 F-01、F-04、F-05、F-09。
export function CameraRig() {
  const walkActive = useWalkStore(s => s.active);
  const sceneConfig = useAppStore((s) => s.sceneConfig);
  const cameraPose = useAppStore((s) => s.cameraPose);
  const entranceOpen = useAppStore((s) => s.entranceOpen);
  const governmentOpen = useAppStore((s) => s.governmentOpen);
  const tourActive = useAppStore((s) => s.tourActive);
  const tourPaused = useAppStore((s) => s.tourPaused);
  const releaseFocusIsolation = useAppStore((s) => s.releaseFocusIsolation);
  const controlsRef = useRef<any>(null);
  const { camera, size, gl } = useThree();

  const userDraggingRef = useRef(false);
  const tourManualOverrideRef = useRef(false);
  const landingAnchorRef = useRef<LandingAnchor | null>(null);
  const landingResumeDelayRef = useRef(0);
  const tourAnchorRef = useRef<TourAnchor | null>(null);
  const tempVecRef = useRef(new THREE.Vector3());

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const panel = document.querySelector('.guided-tour');
    const update = () => {
      if (tourActive && panel) {
        const top = panel.getBoundingClientRect().top - gl.domElement.getBoundingClientRect().top;
        perspective.setViewOffset(size.width, tourViewHeight(size.height, top), 0, 0, size.width, size.height);
      } else {
        perspective.clearViewOffset();
        perspective.aspect = size.width / size.height;
      }
      perspective.updateProjectionMatrix();
    };
    update();
    const observer = new ResizeObserver(update);
    if (tourActive && panel) observer.observe(panel);
    return () => {
      observer.disconnect();
      perspective.clearViewOffset();
      perspective.aspect = size.width / size.height;
      perspective.updateProjectionMatrix();
    };
  }, [camera, gl, tourActive, size.width, size.height]);

  // 飞行目标
  const tweenRef = useRef<{
    from: { position: [number, number, number]; target: [number, number, number] };
    to: { position: [number, number, number]; target: [number, number, number] };
    t: number;
    duration: number;
  } | null>(null);

  useEffect(() => {
    if (walkActive && (entranceOpen || governmentOpen || tourActive)) {
      // The destination mode owns the next camera pose; do not fly to overview here.
      useWalkStore.setState({ active: false, message: '' });
      useWalkStore.getState().clearMovement();
    }
  }, [walkActive, entranceOpen, governmentOpen, tourActive]);

  useEffect(() => {
    if (!entranceOpen) {
      landingAnchorRef.current = null;
      landingResumeDelayRef.current = 0;
    }
  }, [entranceOpen]);

  useEffect(() => {
    if (!tourActive) {
      tourAnchorRef.current = null;
      tourManualOverrideRef.current = false;
    }
  }, [tourActive]);

  useEffect(() => {
    if (walkActive) {
      tweenRef.current = null;
      return;
    }
    if (!cameraPose) return;
    const from = {
      position: [camera.position.x, camera.position.y, camera.position.z] as [number, number, number],
      target: (controlsRef.current?.target ?? new THREE.Vector3(0, 0, 0)).toArray() as [
        number,
        number,
        number,
      ],
    };
    const travelDistance = Math.hypot(
      cameraPose.position[0] - from.position[0],
      cameraPose.position[1] - from.position[1],
      cameraPose.position[2] - from.position[2],
    );
    const reducedMotion = prefersReducedMotion();
    const duration = reducedMotion
      ? 0.001
      : Math.min(2.35, Math.max(1.15, 1.05 + travelDistance * 0.045));
    tweenRef.current = { from, to: cameraPose, t: 0, duration };
    landingAnchorRef.current = null;
    tourAnchorRef.current = null;
    tourManualOverrideRef.current = false;
  }, [cameraPose, camera, walkActive]);

  const handleControlsStart = useCallback(() => {
    userDraggingRef.current = true;
    tweenRef.current = null;
    landingAnchorRef.current = null;
    if (tourActive) {
      tourManualOverrideRef.current = true;
      tourAnchorRef.current = null;
    }
    releaseFocusIsolation();
  }, [releaseFocusIsolation, tourActive]);

  const handleControlsEnd = useCallback(() => {
    userDraggingRef.current = false;
    if (entranceOpen) {
      landingAnchorRef.current = null;
      landingResumeDelayRef.current = 3.5;
    }
  }, [entranceOpen]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const reducedMotion = prefersReducedMotion();
    if (walkActive) {
      tweenRef.current = null;
      landingAnchorRef.current = null;
      tourAnchorRef.current = null;
    }

    const tw = tweenRef.current;
    if (tw && controlsRef.current) {
      tw.t += dt / tw.duration;
      const k = Math.min(tw.t, 1);
      const eased = easeInOutQuint(k);
      const pose = lerpPose(tw.from, tw.to, eased);
      const dx = tw.to.position[0] - tw.from.position[0];
      const dz = tw.to.position[2] - tw.from.position[2];
      const planarDistance = Math.hypot(dx, dz);

      if (tourActive) {
        pose.position[1] += tourTravelLift(planarDistance, eased);
      } else if (planarDistance > 4.5 && eased > 0 && eased < 1) {
        // Gentle crane arc + lateral sweep on longer exhibition transfers (exact at endpoints)
        const arcWeight = Math.sin(Math.PI * eased);
        pose.position[1] += arcWeight * arcWeight * Math.min(2.1, (planarDistance - 4.5) * 0.085);
        const lateralSweep = arcWeight * Math.min(1.25, (planarDistance - 4.5) * 0.055);
        pose.position[0] += (-dz / planarDistance) * lateralSweep;
        pose.position[2] += (dx / planarDistance) * lateralSweep;
      }

      camera.position.set(...pose.position);
      controlsRef.current.target.set(...pose.target);
      controlsRef.current.update();
      if (k >= 1) tweenRef.current = null;
    } else if (controlsRef.current && !walkActive && !userDraggingRef.current && !reducedMotion) {
      if (entranceOpen && !governmentOpen && !tourActive) {
        if (landingResumeDelayRef.current > 0) {
          landingResumeDelayRef.current = Math.max(0, landingResumeDelayRef.current - dt);
        } else {
          if (!landingAnchorRef.current) {
            const target = controlsRef.current.target.clone();
            landingAnchorRef.current = {
              offset: camera.position.clone().sub(target),
              target,
              phase: 0,
            };
          }
          const anchor = landingAnchorRef.current;
          anchor.phase += dt;
          const ramp = Math.min(1, anchor.phase / 1.8);
          const azimuth = Math.sin(anchor.phase * ((Math.PI * 2) / 32)) * 0.14 * ramp;
          const lift = Math.sin(anchor.phase * ((Math.PI * 2) / 22)) * 0.24 * ramp;
          const cosA = Math.cos(azimuth);
          const sinA = Math.sin(azimuth);
          const ox = anchor.offset.x * cosA - anchor.offset.z * sinA;
          const oz = anchor.offset.x * sinA + anchor.offset.z * cosA;
          camera.position.set(
            anchor.target.x + ox,
            anchor.target.y + anchor.offset.y + lift,
            anchor.target.z + oz,
          );
          controlsRef.current.target.copy(anchor.target);
          controlsRef.current.update();
        }
      } else if (tourActive && !tourPaused && !tourManualOverrideRef.current) {
        if (!tourAnchorRef.current) {
          const target = controlsRef.current.target.clone();
          const forward = tempVecRef.current.copy(target).sub(camera.position);
          forward.y = 0;
          if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
          else forward.normalize();
          const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
          tourAnchorRef.current = {
            position: camera.position.clone(),
            target,
            right,
            phase: 0,
          };
        }
        const anchor = tourAnchorRef.current;
        anchor.phase += dt;
        const ramp = Math.min(1, anchor.phase / 1.2);
        const sway = Math.sin(anchor.phase * ((Math.PI * 2) / 18)) * 0.45 * ramp;
        camera.position
          .copy(anchor.position)
          .addScaledVector(anchor.right, sway);
        controlsRef.current.target.copy(anchor.target);
        controlsRef.current.update();
      }
    }

    if (controlsRef.current) {
      if (!walkActive && !entranceOpen && !governmentOpen && !tourActive && !tweenRef.current) {
        const bounded = clampFreeExplorePose(camera.position, controlsRef.current.target);
        camera.position.set(bounded.position.x, bounded.position.y, bounded.position.z);
        controlsRef.current.target.set(bounded.target.x, bounded.target.y, bounded.target.z);
      }
      const w = window as unknown as {
        __DSH_CAM_POS__?: { x: number; y: number; z: number };
        __DSH_CAM_TARGET__?: { x: number; y: number; z: number };
      };
      w.__DSH_CAM_POS__ = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      };
      const t = controlsRef.current.target;
      w.__DSH_CAM_TARGET__ = { x: t.x, y: t.y, z: t.z };
    }
  });

  if (!sceneConfig) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={!walkActive}
      onStart={handleControlsStart}
      onEnd={handleControlsEnd}
      makeDefault
      target={[
        sceneConfig.camera.default.target.x,
        sceneConfig.camera.default.target.y,
        sceneConfig.camera.default.target.z,
      ]}
      enableDamping
      dampingFactor={0.068}
      minDistance={sceneConfig.camera.minDistance}
      maxDistance={sceneConfig.camera.maxDistance}
      // 限制俯仰：不能低于地面或超过天花板
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI / 2 - 0.05}
      enablePan
      enableRotate
      enableZoom
      // WASD 走：通过自定义 keydown 监听
      keys={{ LEFT: 'ArrowLeft', UP: 'ArrowUp', RIGHT: 'ArrowRight', BOTTOM: 'ArrowDown' }}
    />
  );
}

function easeInOutQuint(t: number): number {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
