import { getEquipmentArchetype, equipmentArchetypeMountHeight } from '../three/equipmentArchetypes.ts';
import type { Equipment } from '@/data/types';

export type EquipmentStudioView = 'front' | 'front-left' | 'front-right' | 'rear';

export const EQUIPMENT_STUDIO_VIEWS: ReadonlyArray<{
  id: EquipmentStudioView;
  label: string;
}> = [
  { id: 'front', label: '正面' },
  { id: 'front-left', label: '左前 45°' },
  { id: 'front-right', label: '右前 45°' },
  { id: 'rear', label: '背面' },
];

type StudioEquipment = Pick<Equipment, 'sizeM'> & Partial<Pick<Equipment, 'id' | 'visualModelId'>>;

type StudioPublicEquipment = Pick<
  Equipment,
  'id' | 'name' | 'brand' | 'model' | 'sizeM' | 'description'
>;

interface StudioEvidence {
  publicLabel: string;
  modelingBasis: string;
  sourceName: string;
  sourceUrl: string;
}

export interface EquipmentStudioPublicView {
  id: string;
  name: string;
  brandModel: string;
  dimensions: string;
  zoneName: string;
  processName: string;
  role: string;
  evidenceLabel: string;
  modelingBasis: string;
  sourceName: string;
  sourceUrl: string;
}

const VIEW_DIRECTIONS: Record<EquipmentStudioView, [number, number]> = {
  front: [0, -1],
  'front-left': [-Math.SQRT1_2, -Math.SQRT1_2],
  'front-right': [Math.SQRT1_2, -Math.SQRT1_2],
  rear: [0, 1],
};

export function getEquipmentStudioCamera(
  eq: StudioEquipment,
  view: EquipmentStudioView,
): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const [width, height, depth] = eq.sizeM;
  const mount = eq.id === 'SZ-INSP-061' ? .78 : eq.id ? equipmentArchetypeMountHeight(getEquipmentArchetype({id:eq.id, visualModelId:eq.visualModelId})) : 0;
  let distance = mount ? Math.max(width * 2.6, height * 3, depth * 2.5, .85) : Math.max(
    width * 1.35,
    height * 2.3,
    depth * 2.3,
    (width + depth) * 0.95,
    1.8,
  ) * 1.1;
  if (['SZ-PROD-004', 'SZ-PROD-005'].includes(eq.visualModelId ?? eq.id ?? '')) distance *= 1.18;
  const [directionX, directionZ] = VIEW_DIRECTIONS[view];

  return {
    position: [
      directionX * distance,
      mount + Math.max(mount ? .45 : 1.25, height * 0.78),
      directionZ * distance,
    ],
    target: [0, mount + height * 0.48, 0],
  };
}

export function makeStudioEquipment<T extends Pick<Equipment, 'position' | 'rotationY'>>(eq: T): T {
  return {
    ...eq,
    position: [0, 0, 0],
    rotationY: 0,
  };
}

export function buildEquipmentStudioView(
  eq: StudioPublicEquipment,
  zone: { name: string } | null,
  sop: { name: string } | null,
  evidence: StudioEvidence | null,
): EquipmentStudioPublicView {
  const [length, height, depth] = eq.sizeM;
  return {
    id: eq.id,
    name: eq.name,
    brandModel: [eq.brand, eq.model].filter((value) => value && value !== '—').join(' · ') || '型号待核实',
    dimensions: `${length.toFixed(3)} × ${depth.toFixed(3)} × ${height.toFixed(3)} m`,
    zoneName: zone?.name ?? '基地设备区',
    processName: sop?.name ?? '配套工序',
    role: eq.description,
    evidenceLabel: evidence?.publicLabel ?? '设备台账示意',
    modelingBasis: evidence?.modelingBasis ?? '根据设备台账尺寸与同类型结构建立公开示意模型。',
    sourceName: evidence?.sourceName ?? '',
    sourceUrl: evidence?.sourceUrl ?? '',
  };
}

export function buildEquipmentStudioPanelFacts(
  view: EquipmentStudioPublicView,
): Array<[label: string, value: string]> {
  return [
    ['品牌型号', view.brandModel],
    ['外形尺寸 L×D×H', view.dimensions],
    ['所在区域', view.zoneName],
    ['对应工序', view.processName],
  ];
}
