import { create } from 'zustand';
import type { EquipmentRuntime, EquipmentRuntimeStatus } from '@/data/types';

// 实时数据通道（WS / SSE）。一期默认关闭，二期按需启用。
// 见设计说明书 §3.5。

interface RealtimeConfig {
  enabled: boolean;
  url: string | null;
  reconnectInterval: number;
}

interface RealtimeState {
  config: RealtimeConfig;
  connected: boolean;
  lastUpdate: number;
  connect: (cfg: Partial<RealtimeConfig>) => () => void;
}

const STATUS_BY_ID: Record<string, EquipmentRuntimeStatus> = {
  'SZ-ZP-CNC-001': 'running',
  'SZ-CJ-PRE-002': 'running',
  'SZ-HJ-ROB-003': 'idle',
  'SZ-TZ-SPR-004': 'running',
  'SZ-CK-AGV-005': 'running',
  'SZ-ZP-CONV-006': 'fault',
};

function makeMockBatch(): EquipmentRuntime[] {
  return Object.entries(STATUS_BY_ID).map(([id, status]) => ({
    id,
    status,
    oee: 0.6 + Math.random() * 0.35,
    output: Math.floor(Math.random() * 200),
    timestamp: new Date().toISOString(),
  }));
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  config: { enabled: false, url: null, reconnectInterval: 5000 },
  connected: false,
  lastUpdate: 0,
  connect: (cfg) => {
    const config = {
      enabled: cfg.enabled ?? false,
      url: cfg.url ?? null,
      reconnectInterval: cfg.reconnectInterval ?? 5000,
    };
    if (!config.enabled) {
      // 一期默认关闭：直接挂一个本地 mock timer，用于 §3.5 联调
      const interval = setInterval(() => {
        const batch = makeMockBatch();
        // 暴露给 appStore.applyRealtime
        // 这里通过自定义事件解耦，避免循环依赖
        window.dispatchEvent(new CustomEvent('realtime:batch', { detail: batch }));
      }, 3000);
      set({ config, connected: true });
      return () => clearInterval(interval);
    }

    // 二期实际接入预留
    const ws = new WebSocket(config.url ?? '');
    ws.onopen = () => set({ connected: true });
    ws.onclose = () => set({ connected: false });
    ws.onerror = () => set({ connected: false });
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg?.type === 'equipment.status' && Array.isArray(msg.payload)) {
          window.dispatchEvent(new CustomEvent('realtime:batch', { detail: msg.payload }));
        }
      } catch {
        // 忽略非 JSON 帧
      }
    };
    return () => ws.close();
  },
}));
