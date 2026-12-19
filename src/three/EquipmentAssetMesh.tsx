import { useGLTF } from '@react-three/drei';
import { Component, Suspense, forwardRef, useEffect, useMemo, type ReactNode } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { MachineMotion } from './MachineMotion';
import { buildEquipmentMesh } from './factoryMeshes';
import type { Equipment } from '@/data/types';

// R3F 事件类型：<group> 上的事件参数是 ThreeEvent 包装器，不是原生 PointerEvent
type EquipmentHandlers = {
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  onDoubleClick?: (e: ThreeEvent<MouseEvent>) => void;
};

/**
 * 设备资产包装组件：GLB 优先 / 程序化兜底
 *
 * - eq.assetPath 不存在 → 直接渲染程序化几何（buildEquipmentMesh），标记 procedural=true
 * - eq.assetPath 存在 → Suspense 异步加载 GLB，失败时 ErrorBoundary 降级到程序化
 *
 * 关键 userData（SceneRoot.tsx 的每帧更新逻辑依赖）：
 *   - equipmentId / level / category
 *   - procedural: boolean —— true=程序化（可改材质色），false=GLB（不改材质色，仅用 BoxHelper 高亮）
 *   - statusLights / screenDisplay —— 程序化设备独有，动画系统用
 *
 * 通过 forwardRef 把外层 group 暴露给 SceneRoot，便于每帧更新（可见性、位置、朝向）
 *
 * position / rotation 直接由 SceneRoot 通过 JSX 传入；事件透传到外层 group
 */
export const EquipmentAssetMesh = forwardRef<
  THREE.Group,
  { eq: Equipment; studio?: boolean } & EquipmentHandlers
>(function EquipmentAssetMesh({ eq, studio = false, onPointerOver, onPointerOut, onClick, onDoubleClick }, ref) {
  const procedural = useMemo(() => buildEquipmentMesh(eq), [eq]);
  const isGLB = !!eq.assetPath;

  // Disable shadow casting on tiny micro-hardware (< 0.28m) to keep shadow passes ultra-lean
  useEffect(() => {
    if (!procedural) return;
    procedural.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.castShadow) {
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        const r = obj.geometry.boundingSphere?.radius ?? 1;
        if (r < 0.16) obj.castShadow = false;
      }
    });
  }, [procedural]);

  return (
    <group
      ref={ref}
      name={`equipment:${eq.id}`}
      position={eq.position}
      rotation={[0, (eq.rotationY * Math.PI) / 180, 0]}
      userData={{
        equipmentId: eq.id,
        level: eq.level,
        category: eq.category,
        procedural: !isGLB,
        statusLights: [],
        screenDisplay: null,
      }}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {!studio && <MachineMotion eq={eq} />}
      {!isGLB ? (
        <primitive object={procedural} />
      ) : (
        <Suspense fallback={<primitive object={procedural} />}>
          <GltfErrorBoundary eqId={eq.id} fallback={<primitive object={procedural} />}>
            <GltfEquipmentBody eq={eq} />
          </GltfErrorBoundary>
        </Suspense>
      )}
    </group>
  );
});

class GltfErrorBoundary extends Component<
  { eqId: string; fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    console.warn(
      `[EquipmentAssetMesh] GLB load failed for ${this.props.eqId}, falling back to procedural:`,
      error,
    );
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function GltfEquipmentBody({ eq }: { eq: Equipment }) {
  // useGLTF 触发 Suspense；模型未下载完时挂起
  const gltf = useGLTF(eq.assetPath as string);
  const wrap = useMemo(() => normalizeGltf(gltf.scene, eq), [gltf.scene, eq]);
  return <primitive object={wrap} />;
}

/**
 * 把 AI 输出的 GLB scene 摆到图纸坐标系：
 * 1. 包一层 Group，加 userData 标记 procedural=false
 * 2. 按 eq.sizeM 反算缩放（取最长轴）
 * 3. 旋转（绕 Y）
 * 4. 重新计算 bounds 后平移使 y_min=0
 * 5. 透传 userData 到所有子 mesh（hover/click 命中）
 */
function normalizeGltf(scene: THREE.Group, eq: Equipment): THREE.Group {
  const wrap = new THREE.Group();
  wrap.name = `equipment:${eq.id}:glb`;
  wrap.userData.equipmentId = eq.id;
  wrap.userData.level = eq.level;
  wrap.userData.category = eq.category;
  wrap.userData.procedural = false;

  // 计算 scale：取 sizeM 与 GLB bounds 最长轴之比
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const target = new THREE.Vector3(...eq.sizeM);
  const rawMax = Math.max(size.x, size.y, size.z);
  const targetMax = Math.max(target.x, target.y, target.z);
  const scale = rawMax > 0 ? targetMax / rawMax : 1;
  scene.scale.setScalar(scale);

  // 旋转（绕 Y）
  scene.rotation.y = (eq.rotationY * Math.PI) / 180;

  // 重新计算（缩放后）并平移使底面 y=0
  const box2 = new THREE.Box3().setFromObject(scene);
  const yMin = box2.min.y;
  scene.position.y = -yMin;

  // 透传 userData 到所有 mesh（hover/click 命中）
  scene.traverse((obj) => {
    obj.userData.equipmentId = eq.id;
    obj.userData.isEquipment = true;
    obj.userData.level = eq.level;
    obj.userData.category = eq.category;
    obj.userData.procedural = false;
  });

  wrap.add(scene);
  return wrap;
}

/**
 * 预加载：在 App 启动时调用，对高优先级设备提前 cache GLB
 * 失败静默（被 ErrorBoundary 接住）
 */
export function preloadEquipmentAssets(equipmentList: Equipment[]) {
  for (const eq of equipmentList) {
    if (eq.assetPath) {
      try {
        useGLTF.preload(eq.assetPath);
      } catch {
        // ignore
      }
    }
  }
}
