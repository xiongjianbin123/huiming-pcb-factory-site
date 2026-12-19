type Point3 = { x: number; y: number; z: number };

const POSITION_BOUNDS = {
  minX: -32, maxX: 74,
  minY: 0.8, maxY: 65,
  minZ: -70, maxZ: 40,
};

const TARGET_BOUNDS = {
  minX: -7.8, maxX: 44.3,
  minY: 0.45, maxY: 2.4,
  minZ: -39.05, maxZ: 7.7,
};

export function clampFreeExplorePose(position: Point3, target: Point3): {
  position: Point3;
  target: Point3;
} {
  return {
    position: clampPoint(position, POSITION_BOUNDS),
    target: clampPoint(target, TARGET_BOUNDS),
  };
}

function clampPoint(point: Point3, bounds: typeof POSITION_BOUNDS): Point3 {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, point.x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, point.y)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, point.z)),
  };
}
