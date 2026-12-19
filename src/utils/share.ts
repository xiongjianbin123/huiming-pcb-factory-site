// 分享链接：把当前视角写进 URL hash，刷新后还原
import * as THREE from 'three';

export interface ShareablePose {
  pos: [number, number, number];
  tgt: [number, number, number];
}

export function poseToHash(pose: ShareablePose): string {
  const obj = {
    p: pose.pos.map((n) => Number(n.toFixed(2))),
    t: pose.tgt.map((n) => Number(n.toFixed(2))),
  };
  return '#v=' + btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
}

export function hashToPose(hash: string): ShareablePose | null {
  if (!hash.startsWith('#v=')) return null;
  try {
    const raw = decodeURIComponent(escape(atob(hash.slice(3))));
    const obj = JSON.parse(raw) as { p: number[]; t: number[] };
    if (!obj.p || !obj.t || obj.p.length !== 3 || obj.t.length !== 3) return null;
    return {
      pos: [obj.p[0], obj.p[1], obj.p[2]],
      tgt: [obj.t[0], obj.t[1], obj.t[2]],
    };
  } catch {
    return null;
  }
}

export function cameraToPose(camera: THREE.PerspectiveCamera, target: THREE.Vector3): ShareablePose {
  return {
    pos: [camera.position.x, camera.position.y, camera.position.z],
    tgt: [target.x, target.y, target.z],
  };
}
