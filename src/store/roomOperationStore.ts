import { create } from 'zustand';
import { createRoomOperation, advanceRoomOperation, commandAirShower, type AirShowerCommand, type RoomOperation } from '@/three/roomOperation';
interface RoomOperationStore {
  operation: RoomOperation;
  command: (command: AirShowerCommand) => void;
  toggleDoor: () => void;
  advance: (seconds: number) => void;
}
export const useRoomOperationStore = create<RoomOperationStore>(set => ({
  operation: createRoomOperation(),
  command: command => set(s => ({ operation: commandAirShower(s.operation,command) })),
  toggleDoor: () => set(s => ({ operation: { ...s.operation,doorOpen: !s.operation.doorOpen } })),
  advance: seconds => set(s => ({ operation: advanceRoomOperation(s.operation,Math.min(seconds,.1)) })),
}));
