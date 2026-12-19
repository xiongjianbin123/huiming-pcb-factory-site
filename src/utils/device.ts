// 简易设备探测工具
export function isMobileUA(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function isLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const hc = (navigator as Navigator & { hardwareConcurrency?: number }).hardwareConcurrency ?? 4;
  return hc <= 4;
}
