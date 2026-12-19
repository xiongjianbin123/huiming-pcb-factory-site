// Public builds expose internal links only when a deployment explicitly configures one.
const configured = import.meta.env.VITE_PLATFORM_URL?.trim();
export const platformUrl = configured || (import.meta.env.DEV ? localPlatformUrl(window.location.origin) : '');
export const manufacturingUrl = platformUrl ? `${platformUrl.replace(/\/$/, '')}/manufacturing` : '';

// Keep navigation on the serving Mac when opened from another LAN computer.
export function localPlatformUrl(origin: string): string {
  const url = new URL(origin);
  url.port = '5173';
  return url.origin;
}
