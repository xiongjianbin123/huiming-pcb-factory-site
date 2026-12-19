import { create } from 'zustand';
import { createMachines, commandMachines, advanceMachines, type Machines, type MachineCommand } from '@/three/productionSimulation';

interface SimulationState {
  machines: Machines;
  lines: string[][];
  speed: number;
  initialize: (ids: string[], lines: string[][]) => void;
  command: (ids: string[], command: MachineCommand) => void;
  setSpeed: (speed: number) => void;
  advance: (seconds: number) => void;
}
export const useSimulationStore = create<SimulationState>((set) => ({
  machines: {}, lines: [], speed: 1,
  initialize: (ids, lines) => set({ machines: createMachines(ids), lines }),
  command: (ids, command) => set(s => ({ machines: commandMachines(s.machines, ids, command) })),
  setSpeed: speed => set({ speed: Math.max(.25, Math.min(2, speed)) }),
  advance: seconds => set(s => ({ machines: advanceMachines(s.machines, Math.min(seconds, .1) * s.speed, s.lines) })),
}));
