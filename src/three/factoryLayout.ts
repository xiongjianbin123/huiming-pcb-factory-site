import layout from '../../public/data/factory-layout.json';

/** Reviewed drawing coordinates. -Z is page-up; geographic north is unverified. */
export const FACTORY_LAYOUT = layout;
export const FACTORY_BOUNDS = layout.bounds;
export const FACTORY_FLOOR_RECTS = layout.floorRects;

export function isInsideFactoryFloor(x: number, z: number): boolean {
  return layout.floorRects.some(r => x >= r.x && x <= r.x + r.width && z >= r.z && z <= r.z + r.depth);
}
