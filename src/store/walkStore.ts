import { create } from 'zustand';
import { useAppStore } from './appStore';
import { getFactoryOverviewPose } from '@/showroom/equipmentCamera';

interface WalkState {
  active: boolean;
  message: string;
  movement: { forward: boolean; back: boolean; left: boolean; right: boolean };
  entry: { x: number; z: number; targetX: number; targetZ: number } | null;
  enter: (entry?: { x: number; z: number; targetX: number; targetZ: number }) => void;
  exit: (message?: string) => void;
  setMovement: (key: keyof WalkState['movement'], pressed: boolean) => void;
  clearMovement: () => void;
}
const stopped = () => ({ forward: false, back: false, left: false, right: false });
export const useWalkStore = create<WalkState>((set) => ({
  active: false,
  message: '',
  entry: null,
  movement: stopped(),
  enter: (entry) => {
    useAppStore.getState().endTour();
    useAppStore.getState().clearSceneFilters();
    useAppStore.setState({ cameraPose: null, selectedId: null, focusIsolation: false, equipmentStudioOpen: false, entranceOpen: false, governmentOpen: false });
    set({ active: true, entry: entry ?? null, message: '', movement: stopped() });
  },
  exit: (message = '') => {
    set({ active: false, message, movement: stopped() });
    useAppStore.getState().flyTo(getFactoryOverviewPose());
  },
  setMovement: (key, pressed) => set(s => ({movement: {...s.movement, [key]: pressed}})),
  clearMovement: () => set({movement: stopped()}),
}));
