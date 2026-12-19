export type MachineCommand = 'start' | 'pause' | 'emergency' | 'reset' | 'power-off';
export interface MachineState {
  status: 'running' | 'idle' | 'fault' | 'offline';
  phase: number;
  output: number;
  blocked: boolean;
}
export type Machines = Record<string, MachineState>;

export function createMachines(ids: string[]): Machines {
  return Object.fromEntries(ids.map(id => [id, { status: 'idle', phase: 0, output: 0, blocked: false }]));
}

export function commandMachines(machines: Machines, ids: string[], command: MachineCommand): Machines {
  const next = { ...machines };
  for (const id of ids) {
    const machine = machines[id];
    if (!machine) continue;
    let status = machine.status;
    if (command === 'emergency') status = 'fault';
    else if (command === 'power-off') status = 'offline';
    else if (command === 'reset' && (status === 'fault' || status === 'offline')) status = 'idle';
    else if (command === 'start' && status === 'idle') status = 'running';
    else if (command === 'pause' && status === 'running') status = 'idle';
    next[id] = { ...machine, status, blocked: false };
  }
  return next;
}

// Connected segments pause upstream when any downstream station is stopped.
// This is a demonstration interlock, not a measured industrial cycle model.
export function advanceMachines(machines: Machines, seconds: number, lines: string[][]): Machines {
  if (!Number.isFinite(seconds) || seconds <= 0) return machines;
  const blocked = new Set<string>();
  for (const line of lines) {
    let downstreamStopped = false;
    for (const id of [...line].reverse()) {
      if (downstreamStopped) blocked.add(id);
      if (machines[id]?.status !== 'running') downstreamStopped = true;
    }
  }
  return Object.fromEntries(Object.entries(machines).map(([id, machine]) => {
    const isBlocked = machine.status === 'running' && blocked.has(id);
    const phase = machine.phase + (machine.status === 'running' && !isBlocked ? seconds : 0);
    return [id, { ...machine, phase, blocked: isBlocked, output: Math.floor((phase + 1e-8) / 8) }];
  }));
}
