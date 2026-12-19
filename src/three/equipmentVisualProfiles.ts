export interface EquipmentVisualProfile {
  features: string[];
  heatedZones?: number;
  axis?: 'x' | 'z';
}

const PROFILES: Record<string, EquipmentVisualProfile> = {
  'SZ-PROD-002': {
    features: [
      'front-observation-window',
      'blue-lit-print-chamber',
      'side-mounted-monitor',
      'board-pass-through',
      'lower-service-doors',
    ],
  },
  'SZ-PROD-004': {
    features: ['dark-front-window', 'front-feeder-bank', 'side-mounted-monitor', 'feeder-reels'],
  },
  'SZ-PROD-005': {
    features: ['dark-front-window', 'front-feeder-bank', 'side-mounted-monitor', 'feeder-reels'],
  },
  'SZ-PROD-007': {
    features: ['nine-zone-low-profile-body', 'end-control-console', 'board-pass-through'],
    heatedZones: 9,
    axis: 'x',
  },
  'SZ-PROD-019': {
    features: ['inline-inspection-window', 'side-mounted-monitor', 'board-pass-through'],
  },
  'SZ-PROD-009': {
    features: ['aoi-inspection-window', 'front-service-doors', 'side-mounted-monitor', 'board-pass-through'],
  },
  'SZ-PROD-012': {
    features: ['wave-process-sections', 'inspection-window', 'end-control-console', 'board-pass-through'],
  },
  'SZ-PROD-023': {
    features: ['loader-module', 'coating-module', 'curing-module', 'unloader-module'],
  },
  'SZ-PROD-031': {
    features: ['shielded-door', 'xray-warning', 'side-control-console'],
  },
  'SZ-INSP-061': {
    features: ['cmw-front-panel', 'rf-connectors', 'rack-handles'],
  },
  'SZ-INSP-066': {
    features: ['environment-window', 'door-latch', 'temperature-controller', 'lower-machine-bay'],
  },
};

export function getEquipmentVisualProfile(equipmentId: string): EquipmentVisualProfile | null {
  return PROFILES[equipmentId] ?? null;
}
