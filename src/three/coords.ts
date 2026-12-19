import * as THREE from 'three';

// 单位与坐标系工具。Three.js 默认右手坐标 Y-up，
// 我们约定：X 正方向 = 图纸右，Z 负方向 = 图纸上，Y 正方向 = 高度，单位 = 米。实际北向待核实。
// 见设计说明书 §2.2。
export function makeSceneRoot() {
  const root = new THREE.Group();
  root.name = 'site-root';
  return root;
}

// 把 vector3 转成 [x,y,z] 数组（方便存进 store）
export function v3ToArr(v: THREE.Vector3): [number, number, number] {
  return [v.x, v.y, v.z];
}

// 估算两点距离（米）
export function distanceMeters(a: [number, number, number], b: [number, number, number]): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// 在两点之间做线性插值（用于相机飞行的简易 tween）
export function lerpPose(
  a: { position: [number, number, number]; target: [number, number, number] },
  b: { position: [number, number, number]; target: [number, number, number] },
  t: number,
) {
  const k = THREE.MathUtils.clamp(t, 0, 1);
  return {
    position: [
      THREE.MathUtils.lerp(a.position[0], b.position[0], k),
      THREE.MathUtils.lerp(a.position[1], b.position[1], k),
      THREE.MathUtils.lerp(a.position[2], b.position[2], k),
    ] as [number, number, number],
    target: [
      THREE.MathUtils.lerp(a.target[0], b.target[0], k),
      THREE.MathUtils.lerp(a.target[1], b.target[1], k),
      THREE.MathUtils.lerp(a.target[2], b.target[2], k),
    ] as [number, number, number],
  };
}

// 设备状态色映射
export function statusColor(status?: string): string {
  switch (status) {
    case 'running':
      return '#5d9c6b';
    case 'idle':
      return '#8b939b';
    case 'fault':
      return '#c44c4c';
    case 'offline':
      return '#5b636c';
    default:
      return '#3f7d8c';
  }
}
