import { create } from 'zustand';

export type AtmosphereMode = 'exhibition' | 'cleanroom' | 'twilight';

export interface AtmosphereState {
  mode: AtmosphereMode;
  setMode: (mode: AtmosphereMode) => void;
  studioAutoRotate: boolean;
  setStudioAutoRotate: (value: boolean) => void;
  toggleStudioAutoRotate: () => void;
}

export const useAtmosphereStore = create<AtmosphereState>((set) => ({
  mode: 'exhibition',
  setMode: (mode) => set({ mode }),
  studioAutoRotate: true,
  setStudioAutoRotate: (value) => set({ studioAutoRotate: value }),
  toggleStudioAutoRotate: () =>
    set((state) => ({ studioAutoRotate: !state.studioAutoRotate })),
}));
