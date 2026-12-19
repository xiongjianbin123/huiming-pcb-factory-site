import { useEffect, useMemo, useRef, useState } from 'react';
import { useWalkStore } from '@/store/walkStore';
import { useAppStore } from '@/store/appStore';

// 小地图：在右下角展示当前位置 / 朝向，点击跳转
// 见设计说明书 §4.4 F-10。
// 注意：本组件渲染在 Canvas 外部，因此不使用 R3F 的 useThree/useFrame。
// 相机位置与 target 由 CameraRig 每帧写到 window.__DSH_CAM_*__。
export function MiniMap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const equipment = useAppStore((s) => s.equipment);
  const zones = useAppStore((s) => s.zones);
  const selectedId = useAppStore((s) => s.selectedId);
  const flyTo = useAppStore((s) => s.flyTo);

  const bounds = useMemo(() => {
    const points = zones.flatMap(zone => zone.boundary);
    return { minX: Math.min(-7.8, ...points.map(p => p[0])) - 2,
      maxX: Math.max(44.3, ...points.map(p => p[0])) + 2,
      minZ: Math.min(-39.05, ...points.map(p => p[2])) - 2,
      maxZ: Math.max(7.7, ...points.map(p => p[2])) + 2 };
  }, [zones]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTick(t => t + 1), 350);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(17, 42, 35, 0.92)';
    ctx.fillRect(0, 0, w, h);

    const world2px = (x: number, z: number) => {
      const sx = ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * w;
      const sy = ((z - bounds.minZ) / (bounds.maxZ - bounds.minZ)) * h;
      return [sx, sy] as const;
    };

    for (const z of zones) {
      ctx.beginPath();
      z.boundary.forEach(([x, , dz], i) => {
        const [sx, sy] = world2px(x, dz);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = `${z.color}33`;
      ctx.fill();
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (const e of equipment) {
      if (e.factoryPlacement === 'pending') continue;
      const [sx, sy] = world2px(e.position[0], e.position[2]);
      ctx.fillStyle = e.level === 'A' ? '#52d2ad' : e.level === 'B' ? '#a4bbb0' : '#6e877c';
      ctx.beginPath();
      ctx.arc(sx, sy, e.level === 'A' ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    const camPos = (window as unknown as { __DSH_CAM_POS__?: { x: number; y: number; z: number } }).__DSH_CAM_POS__;
    const camTgt = (window as unknown as { __DSH_CAM_TARGET__?: { x: number; y: number; z: number } }).__DSH_CAM_TARGET__;
    if (camPos && camTgt) {
      const [cx, cy] = world2px(camPos.x, camPos.z);
      const [tx, ty] = world2px(camTgt.x, camTgt.z);
      ctx.strokeStyle = '#4ec4a3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = '#4ec4a3';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [tick, equipment, zones, bounds]);

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cv = ref.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * cv.width;
    const y = ((e.clientY - rect.top) / rect.height) * cv.height;
    const wx = bounds.minX + (x / cv.width) * (bounds.maxX - bounds.minX);
    const wz = bounds.minZ + (y / cv.height) * (bounds.maxZ - bounds.minZ);
    useWalkStore.getState().exit();
    flyTo({
      position: [wx, 14, wz + 6],
      target: [wx, 0, wz],
      shellCutaway: true,
    });
  };

  if (selectedId) return null;

  return (
    <div className="minimap" aria-label="小地图">
      <canvas ref={ref} width={172} height={144} onClick={onClick} />
      <div className="minimap-legend">图纸上方 ↑</div>
    </div>
  );
}
