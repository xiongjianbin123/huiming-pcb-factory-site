import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { SmartOcclusionManager } from '@/three/SmartOcclusionManager';
import { useAppStore } from '@/store/appStore';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

/**
 * 智能遮挡消除提供器
 * 在渲染循环中动态管理墙体和天花板的可见性/透明度
 */
export function SmartOcclusionProvider() {
  const { scene, camera, controls } = useThree();
  const entranceOpen = useAppStore((s) => s.entranceOpen);
  const governmentOpen = useAppStore((s) => s.governmentOpen);
  const selectedEquipmentId = useAppStore((s) => s.selectedId);
  const focusIsolation = useAppStore((s) => s.focusIsolation);
  const managerRef = useRef<SmartOcclusionManager | null>(null);

  // 初始化遮挡管理器
  useEffect(() => {
    try {
      managerRef.current = new SmartOcclusionManager(scene, camera);
      managerRef.current.setOcclusionMode('hide');
      managerRef.current.setDistanceThreshold(2.5);
    } catch (error) {
      console.error('Failed to initialize SmartOcclusionManager:', error);
    }
  }, [scene, camera]);

  const frameCountRef = useRef(0);
  const lastCamRef = useRef<[number, number, number]>([NaN, NaN, NaN]);
  const lastSelRef = useRef<string | null | undefined>(undefined);

  // 节流更新：相机位移 > 0.04m、选中切换或每 4 帧刷新一次，降低每帧射线开销
  useFrame(() => {
    frameCountRef.current += 1;
    const sel = focusIsolation ? selectedEquipmentId : null;
    const [lx, ly, lz] = lastCamRef.current;
    const moved =
      Math.abs(camera.position.x - lx) > 0.04 ||
      Math.abs(camera.position.y - ly) > 0.04 ||
      Math.abs(camera.position.z - lz) > 0.04;
    if (!moved && sel === lastSelRef.current && frameCountRef.current % 4 !== 0) {
      return;
    }
    lastCamRef.current = [camera.position.x, camera.position.y, camera.position.z];
    lastSelRef.current = sel;
    const orbitTarget = (controls as OrbitControlsImpl | null)?.target;
    managerRef.current?.update(orbitTarget, {
      enabled: !entranceOpen && !governmentOpen,
      ceilingCutaway: !entranceOpen && !governmentOpen,
      selectedEquipmentId: sel,
    });
  });

  // 清理
  useEffect(() => {
    return () => {
      managerRef.current?.dispose();
    };
  }, []);

  return null;
}
