import type { Equipment, Zone } from '@/data/types';

type ReviewableEquipment = Pick<Equipment, 'position' | 'sizeM' | 'rotationY' | 'factoryPlacement'>;

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  shellCutaway?: boolean;
}

interface FactoryShellVisibility {
  floor: boolean;
  wall: boolean;
  roof: boolean;
}

export type EquipmentReviewView = 'front' | 'left-front' | 'right-front' | 'line';

export function getEquipmentReviewPose(
  eq: ReviewableEquipment,
  view: EquipmentReviewView = 'left-front',
): {
  position: [number, number, number];
  target: [number, number, number];
} {
  if (eq.factoryPlacement === 'pending') return getFactoryOverviewPose();
  const [x, y, z] = eq.position;
  const [width, height, depth] = eq.sizeM;
  const yaw = (eq.rotationY * Math.PI) / 180;
  const isTabletop = width <= 0.8 && height <= 0.45;
  const isPrecisionTool = isTabletop && width <= 0.35 && height <= 0.08;
  const isWideChamber = width >= 1.4 && width <= 2.2 && height >= 1.6 && depth >= 1;
  // 侧挂操作屏和飞达架会超出设备台账包围盒，验收镜头需给完整轮廓留边。
  const distance = isPrecisionTool
    ? 0.72
    : isTabletop
    ? Math.max(width * 2.1, depth * 1.25, 0.78) + 0.55
    : isWideChamber
    ? Math.max(width * 1.8, depth * 1.4) + 1.7
    : width > 3
    ? Math.max(width * 1.05, depth * 0.9) + 0.95
    : Math.max(width * 1.65, depth * 0.9) + 1.15;

  // 程序化设备的操作面位于本地 -Z；旋转后沿对应世界方向观察。
  const frontX = -Math.sin(yaw);
  const frontZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const viewOffsetRatio: Record<EquipmentReviewView, number> = {
    front: 0,
    'left-front': 0.18,
    'right-front': -0.18,
    line: 0.3,
  };
  const threeQuarterOffset = distance * viewOffsetRatio[view];
  const targetY = y + (isTabletop ? 0.78 + height * 0.52 : Math.max(0.55, height * 0.54));
  const minimumEyeHeight = width < 0.8 && height < 0.8 ? 1.15 : 1.55;
  const cameraY = y + (isPrecisionTool ? 1.04 : isTabletop ? 1.2 + height * 0.5 : Math.max(
    minimumEyeHeight,
    height * 0.85 + 0.25,
    width > 3 && height < 1 ? 2.25 : 0,
    width > 3 && height >= 1 ? 2.6 : 0,
  ));

  return {
    position: [
      x + frontX * distance + rightX * threeQuarterOffset,
      cameraY,
      z + frontZ * distance + rightZ * threeQuarterOffset,
    ],
    target: [x, targetY, z],
  };
}

export function getZoneReviewPose(
  zone: Pick<Zone, 'id' | 'cameraPreset'>,
  equipment: Equipment[],
): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const zoneEquipment = equipment.filter(({ zoneId, factoryPlacement }) => zoneId === zone.id && factoryPlacement !== 'pending');
  if (zoneEquipment.length === 0) return zone.cameraPreset;

  const representative = zoneEquipment
    .slice()
    .sort((a, b) => {
      const levelRank = { A: 0, B: 1, C: 2 } as const;
      return levelRank[a.level] - levelRank[b.level]
        || b.sizeM[0] * b.sizeM[2] - a.sizeM[0] * a.sizeM[2];
    })[0];
  const yaw = (representative.rotationY * Math.PI) / 180;
  const frontX = -Math.sin(yaw);
  const frontZ = -Math.cos(yaw);

  const minX = Math.min(...zoneEquipment.map(({ position, sizeM }) => position[0] - sizeM[0] / 2));
  const maxX = Math.max(...zoneEquipment.map(({ position, sizeM }) => position[0] + sizeM[0] / 2));
  const minZ = Math.min(...zoneEquipment.map(({ position, sizeM }) => position[2] - sizeM[2] / 2));
  const maxZ = Math.max(...zoneEquipment.map(({ position, sizeM }) => position[2] + sizeM[2] / 2));
  const maxHeight = Math.max(...zoneEquipment.map(({ position, sizeM }) => position[1] + sizeM[1]));
  const target: [number, number, number] = [
    (minX + maxX) / 2,
    Math.max(0.75, maxHeight * 0.42),
    (minZ + maxZ) / 2,
  ];
  const distance = Math.max(4, (maxX - minX) * 0.72 + 2, (maxZ - minZ) * 0.9 + 2);

  return {
    position: [
      target[0] + frontX * distance,
      Math.max(3, maxHeight + 1.35),
      target[2] + frontZ * distance,
    ],
    target,
  };
}

export function getFactoryOverviewPose(): CameraPose {
  return {
    position: [50, 49, 37],
    target: [16, 0.8, -13],
    shellCutaway: true,
  };
}

export function resolveFactoryShellVisibility(
  layers: FactoryShellVisibility,
  pose: CameraPose | null,
): FactoryShellVisibility {
  if (!pose?.shellCutaway) return layers;
  return { ...layers, wall: false, roof: false };
}
