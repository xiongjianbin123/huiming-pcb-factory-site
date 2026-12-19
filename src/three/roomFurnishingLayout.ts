export type FurnishingKind = 'rack' | 'stool' | 'tool-bench' | 'cart' | 'lockers' | 'bench' | 'shoe-rack' | 'air-shower' | 'bin';
export interface RoomFurnishing {
  id: string;
  roomId: 'assembly' | 'material' | 'changing';
  kind: FurnishingKind;
  x: number;
  z: number;
  width: number;
  depth: number;
  rotation: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}
function item(id: string, roomId: RoomFurnishing['roomId'], kind: FurnishingKind, x: number, z: number, width: number, depth: number, rotation = 0): RoomFurnishing {
  const w = rotation === 0 ? width : depth, d = rotation === 0 ? depth : width;
  return { id, roomId, kind, x, z, width, depth, rotation, bounds: { minX: x-w/2, maxX: x+w/2, minZ: z-d/2, maxZ: z+d/2 } };
}
// Proposed supporting furniture, not surveyed asset locations. Preserve drawing rooms and doorways.
export const ROOM_FURNISHINGS: RoomFurnishing[] = [
  ...[-1.3, -2.7, -4.7, -6.1].flatMap((z, i) => [
    item(`assembly-stool-west-${i}`, 'assembly', 'stool', -7.12, z, .42, .42),
    item(`assembly-stool-east-${i}`, 'assembly', 'stool', -4.35, z, .42, .42),
  ]),
  item('assembly-tool-bench', 'assembly', 'tool-bench', -4.9, -7.26, 1.6, .48),
  item('assembly-parts-cart', 'assembly', 'cart', -7.13, -.42, .9, .5),
  item('material-west-rack', 'material', 'rack', -7.29, -10.6, 3.6, .68, Math.PI/2),
  item('material-north-rack', 'material', 'rack', -4.9, -12.87, 3.5, .68),
  item('material-south-rack', 'material', 'rack', -4.9, -8.19, 3.5, .68),
  item('material-transfer-cart', 'material', 'cart', -3.02, -9.65, .8, .6),
  item('changing-lockers', 'changing', 'lockers', 43.77, 4.85, 3.6, .7, -Math.PI/2),
  item('changing-shoe-bench', 'changing', 'bench', 42.15, 4.8, .5, 2.4),
  item('changing-shoe-rack', 'changing', 'shoe-rack', 41.7, 7.15, 2.8, .55),
  item('changing-laundry-bin', 'changing', 'bin', 40.3, 6.3, .48, .48),
  item('changing-air-shower', 'changing', 'air-shower', 40.7, 1.08, 1.65, 1.8),
];
