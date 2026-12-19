import { useFrame } from '@react-three/fiber';
import { useSimulationStore } from '@/store/simulationStore';

/** One render clock and one explicit simulation state for all equipment. */
export function SceneAnimationProvider() {
  useFrame((_, delta) => useSimulationStore.getState().advance(delta), -1);
  return null;
}
