export interface WalkPoint { x: number; z: number }
interface Footprint { position: number[]; sizeM: number[]; rotationY: number }
export const WALK_RADIUS = 0.22;

export function walkDirection(facing: WalkPoint, forward: number, right: number): WalkPoint {
  return { x: facing.x * forward - facing.z * right, z: facing.z * forward + facing.x * right };
}

export function collidesEquipment(p: WalkPoint, equipment: Footprint[], radius = WALK_RADIUS): boolean {
  return equipment.some(eq => {
    const angle = eq.rotationY * Math.PI / 180;
    const dx = p.x - eq.position[0], dz = p.z - eq.position[2];
    const x = Math.cos(angle) * dx - Math.sin(angle) * dz;
    const z = Math.sin(angle) * dx + Math.cos(angle) * dz;
    return Math.abs(x) < eq.sizeM[0] / 2 + radius && Math.abs(z) < eq.sizeM[2] / 2 + radius;
  });
}

export function moveWalker(start: WalkPoint, direction: WalkPoint, speed: number, delta: number, canWalk: (p: WalkPoint) => boolean): WalkPoint {
  const length = Math.hypot(direction.x, direction.z);
  if (!length) return start;
  const distance = speed * Math.min(Math.max(delta, 0), 0.05);
  const steps = Math.max(1, Math.ceil(distance / 0.04));
  const dx = direction.x / length * distance / steps, dz = direction.z / length * distance / steps;
  const p = { ...start };
  for (let i = 0; i < steps; i++) {
    if (canWalk({x:p.x+dx,z:p.z})) p.x += dx;
    if (canWalk({x:p.x,z:p.z+dz})) p.z += dz;
  }
  return p;
}

export function findWalkStart(preferred: WalkPoint, canWalk: (p: WalkPoint) => boolean): WalkPoint | null {
  if (canWalk(preferred)) return preferred;
  for (let radius = 0.5; radius <= 60; radius += 0.5) {
    const samples = Math.ceil(2 * Math.PI * radius / 0.5);
    for (let i = 0; i < samples; i++) {
      const angle = i / samples * Math.PI * 2;
      const p = { x: preferred.x + Math.cos(angle) * radius, z: preferred.z + Math.sin(angle) * radius };
      if (canWalk(p)) return p;
    }
  }
  return null;
}

export function isTypingTarget(target: unknown): boolean {
  const el = target as {tagName?: string; isContentEditable?: boolean} | null;
  return !!el && (!!el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? ''));
}

interface WallBox { min: {x:number; y:number; z:number}; max: {x:number; y:number; z:number} }
export function collidesWalls(p: WalkPoint, walls: WallBox[], radius = WALK_RADIUS): boolean {
  return walls.some(b => b.min.y < 1.7 && b.max.y > 0.3 && p.x > b.min.x-radius && p.x < b.max.x+radius && p.z > b.min.z-radius && p.z < b.max.z+radius);
}
