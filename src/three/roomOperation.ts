export type AirShowerCommand = 'start' | 'stop' | 'emergency' | 'reset';
export function createRoomOperation() {
  return { status: 'idle' as 'idle' | 'running' | 'complete' | 'fault', remaining: 15, phase: 0, doorOpen: false, doorAngle: 0 };
}
export type RoomOperation = ReturnType<typeof createRoomOperation>;
export function commandAirShower(s: RoomOperation, command: AirShowerCommand): RoomOperation {
  if (command === 'emergency') return { ...s, status: 'fault' };
  if (command === 'reset') return s.status === 'fault' ? { ...s, status: 'idle', remaining: 15 } : s;
  if (command === 'start' && (s.status === 'idle' || s.status === 'complete')) return { ...s, status: 'running', remaining: 15 };
  if (command === 'stop' && s.status === 'running') return { ...s, status: 'idle', remaining: 15 };
  return s;
}
export function advanceRoomOperation(s: RoomOperation, seconds: number): RoomOperation {
  if (!Number.isFinite(seconds) || seconds <= 0) return s;
  const target = s.doorOpen ? Math.PI / 2 : 0;
  const doorAngle = s.doorAngle + Math.sign(target-s.doorAngle)*Math.min(Math.abs(target-s.doorAngle),seconds*Math.PI);
  const dt = s.status === 'running' ? Math.min(seconds,s.remaining) : 0;
  const remaining = Math.max(0,s.remaining-dt);
  return { ...s, doorAngle, remaining, phase: s.phase+dt, status: s.status==='running' && remaining<1e-8 ? 'complete' : s.status };
}
