import { useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import { hashToPose, poseToHash } from '@/utils/share';

// 截图 + 分享链接
// 见设计说明书 §4.4 F-09。
// 本组件渲染在 Canvas 外部，不使用 R3F hooks。
// 截图直接抓 R3F Canvas 的 DOM 元素（它本身就是一个 <canvas>）。
export function ShareControls() {
  const cameraPose = useAppStore((s) => s.cameraPose);
  const flyTo = useAppStore((s) => s.flyTo);

  // 还原 URL hash 中的视角
  useEffect(() => {
    if (cameraPose) return; // 用户已经在飞行，不响应 hash
    const hash = window.location.hash;
    const pose = hashToPose(hash);
    if (pose) {
      flyTo({ position: pose.pos, target: pose.tgt });
    }
  }, [cameraPose, flyTo]);

  const onScreenshot = () => {
    // R3F 把 <canvas> 放在 .viewer 下面
    const cv = document.querySelector<HTMLCanvasElement>('.viewer canvas');
    if (!cv) {
      flashToast('未找到画布');
      return;
    }
    try {
      const data = cv.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = data;
      a.download = `snapshot-${Date.now()}.png`;
      a.click();
    } catch (e) {
      flashToast('截图失败：' + (e instanceof Error ? e.message : String(e)));
    }
  };

  const onShare = async () => {
    const camPos = (window as unknown as {
      __DSH_CAM_POS__?: { x: number; y: number; z: number };
    }).__DSH_CAM_POS__;
    const camTgt = (window as unknown as {
      __DSH_CAM_TARGET__?: { x: number; y: number; z: number };
    }).__DSH_CAM_TARGET__;
    const pos = camPos
      ? [camPos.x, camPos.y, camPos.z] as [number, number, number]
      : [0, 60, 80] as [number, number, number];
    const tgt = camTgt
      ? [camTgt.x, camTgt.y, camTgt.z] as [number, number, number]
      : [0, 0, 0] as [number, number, number];
    const hash = poseToHash({ pos, tgt });
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      flashToast('视角链接已复制');
    } catch {
      window.prompt('复制该链接：', url);
    }
  };

  return (
    <div className="share-controls">
      <button onClick={onScreenshot} title="导出当前视角 PNG">
        📷 截图
      </button>
      <button onClick={onShare} title="复制含相机参数的分享链接">
        🔗 分享
      </button>
    </div>
  );
}

function flashToast(msg: string) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 400);
  }, 1600);
}
