// 简易 FPS 计数器：每秒更新一次，存到 window 上便于调试与截图报告引用
export function startFpsMonitor() {
  if (typeof window === 'undefined') return;
  let last = performance.now();
  let frames = 0;
  let acc = 0;
  let count = 0;
  const samples: number[] = [];

  function tick(now: number) {
    const dt = now - last;
    last = now;
    frames += 1;
    if (dt > 0) acc += 1000 / dt;
    count += 1;
    const w = window as unknown as { __DSH_PERF_LAST__?: number };
    if (now - (w.__DSH_PERF_LAST__ ?? 0) >= 1000) {
      const avg = count > 0 ? acc / count : 0;
      samples.push(avg);
      if (samples.length > 60) samples.shift();
      (window as unknown as { __DSH_FPS__?: number }).__DSH_FPS__ = avg;
      (window as unknown as { __DSH_FPS_HISTORY__?: number[] }).__DSH_FPS_HISTORY__ = samples;
      w.__DSH_PERF_LAST__ = now;
      acc = 0;
      count = 0;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
