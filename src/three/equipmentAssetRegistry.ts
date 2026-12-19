export type EquipmentAssetQuality = 'verified-procedural' | 'needs-photos';

export interface EquipmentAssetRecord {
  equipmentId: string;
  reusedBy: string[];
  dimensionsMm: [number, number, number];
  frontAxis: '-z';
  modelFormat: 'procedural';
  qualityStatus: EquipmentAssetQuality;
  triangleBudget: number;
  requiredFeatures: string[];
}

export const HERO_ASSET_REGISTRY: EquipmentAssetRecord[] = [
  {
    equipmentId: 'SZ-PROD-002', reusedBy: [], dimensionsMm: [1140, 1505, 1360],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'verified-procedural', triangleBudget: 8_000,
    requiredFeatures: ['print-chamber', 'operator-console', 'service-doors'],
  },
  {
    equipmentId: 'SZ-PROD-004', reusedBy: ['SZ-PROD-005'], dimensionsMm: [1254, 1445, 1440],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'verified-procedural', triangleBudget: 30_000,
    requiredFeatures: ['placement-window', 'external-feeder-reels', 'side-monitor'],
  },
  {
    equipmentId: 'SZ-PROD-007', reusedBy: [], dimensionsMm: [4650, 1600, 1520],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'verified-procedural', triangleBudget: 30_000,
    requiredFeatures: ['segmented-zone-covers', 'board-pass-through', 'operator-console'],
  },
  {
    equipmentId: 'SZ-PROD-019', reusedBy: [], dimensionsMm: [1100, 1500, 1400],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'needs-photos', triangleBudget: 8_000,
    requiredFeatures: ['inspection-window', 'scan-head', 'board-bed'],
  },
  {
    equipmentId: 'SZ-PROD-009', reusedBy: [], dimensionsMm: [1100, 1500, 1300],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'needs-photos', triangleBudget: 8_000,
    requiredFeatures: ['inspection-window', 'camera-array', 'service-doors'],
  },
  {
    equipmentId: 'SZ-PROD-012', reusedBy: [], dimensionsMm: [3500, 1500, 1200],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'needs-photos', triangleBudget: 30_000,
    requiredFeatures: ['process-lids', 'conveyor-rails', 'exhaust-flange'],
  },
  {
    equipmentId: 'SZ-PROD-023', reusedBy: [], dimensionsMm: [4500, 1500, 800],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'needs-photos', triangleBudget: 8_000,
    requiredFeatures: ['coating-gantry', 'spray-nozzles', 'curing-module'],
  },
  {
    equipmentId: 'SZ-PROD-031', reusedBy: [], dimensionsMm: [1500, 1700, 1500],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'needs-photos', triangleBudget: 8_000,
    requiredFeatures: ['shielded-door', 'warning-beacon', 'control-console'],
  },
  {
    equipmentId: 'SZ-INSP-061', reusedBy: [], dimensionsMm: [354, 112, 394],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'verified-procedural', triangleBudget: 30_000,
    requiredFeatures: ['instrument-panel', 'rf-connectors', 'rack-handles'],
  },
  {
    equipmentId: 'SZ-INSP-066', reusedBy: [], dimensionsMm: [1200, 1700, 800],
    frontAxis: '-z', modelFormat: 'procedural', qualityStatus: 'needs-photos', triangleBudget: 30_000,
    requiredFeatures: ['environment-window', 'controller', 'chamber-racks'],
  },
];

export function getEquipmentAssetRecord(equipmentId: string): EquipmentAssetRecord | null {
  return HERO_ASSET_REGISTRY.find((asset) =>
    asset.equipmentId === equipmentId || asset.reusedBy.includes(equipmentId)) ?? null;
}
