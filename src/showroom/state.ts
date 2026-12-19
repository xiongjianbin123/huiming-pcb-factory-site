import { TOUR_STOPS } from './content.ts';
export interface ShowroomUiState {
  entranceOpen: boolean;
  governmentOpen: boolean;
  tourActive: boolean;
  tourIndex: number;
  tourPaused: boolean;
}

export interface SceneInteractionState {
  selectedId: string | null;
  focusIsolation: boolean;
  sopStep: number | null;
  categoryFilter: 'all' | 'production' | 'inspection';
}

export interface EquipmentStudioState {
  selectedId: string | null;
  equipmentStudioOpen: boolean;
}

export type EquipmentStudioAction =
  | { type: 'open-equipment-studio' }
  | { type: 'close-equipment-studio' };

export function reduceEquipmentStudioState(
  state: EquipmentStudioState,
  action: EquipmentStudioAction,
): EquipmentStudioState {
  return {
    ...state,
    equipmentStudioOpen: action.type === 'open-equipment-studio',
  };
}

export type SceneInteractionAction =
  | { type: 'manual-camera' }
  | { type: 'clear-scene-filters' };

export function reduceSceneInteractionState(
  state: SceneInteractionState,
  action: SceneInteractionAction,
): SceneInteractionState {
  switch (action.type) {
    case 'manual-camera':
      return { ...state, focusIsolation: false };
    case 'clear-scene-filters':
      return { ...state, focusIsolation: false, sopStep: null, categoryFilter: 'all' };
  }
}

export type ShowroomUiAction =
  | { type: 'start-tour' }
  | { type: 'go-to-stop'; index: number }
  | { type: 'pause-tour' }
  | { type: 'resume-tour' }
  | { type: 'end-tour' }
  | { type: 'enter-showroom' }
  | { type: 'open-entrance' }
  | { type: 'open-government' }
  | { type: 'close-government' };

export const initialShowroomState: ShowroomUiState = {
  entranceOpen: true,
  governmentOpen: false,
  tourActive: false,
  tourIndex: 0,
  tourPaused: false,
};

export function reduceShowroomState(
  state: ShowroomUiState,
  action: ShowroomUiAction,
): ShowroomUiState {
  switch (action.type) {
    case 'start-tour':
      return { entranceOpen: false, governmentOpen: false, tourActive: true, tourIndex: 0, tourPaused: false };
    case 'go-to-stop':
      return { ...state, tourIndex: Math.max(0, Math.min(Number.isFinite(action.index) ? Math.trunc(action.index) : 0, TOUR_STOPS.length - 1)) };
    case 'pause-tour':
      return { ...state, tourPaused: true };
    case 'resume-tour':
      return { ...state, tourPaused: false };
    case 'end-tour':
      return { ...state, tourActive: false, tourIndex: 0, tourPaused: false };
    case 'enter-showroom':
      return { ...state, entranceOpen: false, governmentOpen: false };
    case 'open-entrance':
      return { ...state, entranceOpen: true, governmentOpen: false, tourActive: false, tourPaused: false };
    case 'open-government':
      return { ...state, entranceOpen: false, governmentOpen: true, tourActive: false, tourPaused: false };
    case 'close-government':
      return { ...state, governmentOpen: false };
  }
}
