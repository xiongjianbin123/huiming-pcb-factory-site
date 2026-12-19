/** Accumulated running seconds only: the simulation store freezes phase on stop. */
export function machineMotionPose(phase: number) {
  const cycle = (phase % 4) / 4;
  const boardX = ((phase % 12) / 12 - 0.5) * 1.34;
  return {
    headX: Math.sin(cycle * Math.PI * 2),
    nozzleDrop: Math.pow(Math.max(0, Math.cos(cycle * Math.PI * 4)), 8),
    reelAngle: phase * 0.35,
    boardX,
    boardVisible: Math.abs(boardX) >= 0.53,
  };
}
