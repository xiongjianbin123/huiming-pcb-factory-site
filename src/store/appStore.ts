import { tourAudio } from '@/showroom/tourAudio';
import { useSimulationStore } from './simulationStore';
import { useRoomOperationStore } from './roomOperationStore';
import { useWalkStore } from './walkStore';
import { create } from 'zustand';
import type {
  Equipment,
  EquipmentRuntime,
  ManualsIndex,
  SceneConfig,
  SOP,
  Zone,
} from '@/data/types';
import { buildSecondSmtLine } from '@/data/secondSmtLine';
import { FACTORY_LAYOUT } from '@/three/factoryLayout';
import { loadAll } from '@/data/loader';
import {
  initialShowroomState,
  reduceEquipmentStudioState,
  reduceSceneInteractionState,
  reduceShowroomState,
  type ShowroomUiState,
} from '@/showroom/state';

export type AppMode = 'display' | 'government' | 'admin';

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  shellCutaway?: boolean;
}

interface AppState extends ShowroomUiState {
  ready: boolean;
  loading: boolean;
  error: string | null;

  sceneConfig: SceneConfig | null;
  equipment: Equipment[];
  zones: Zone[];
  sops: SOP[];
  manualsIndex: ManualsIndex | null;

  // UI / 模式
  mode: AppMode;
  setMode: (m: AppMode) => void;
  enterShowroom: () => void;
  openEntrance: () => void;
  openGovernment: () => void;
  closeGovernment: () => void;
  startTour: () => void;
  pauseTour: () => void;
  resumeTour: () => void;
  goToTourStop: (index: number) => void;
  endTour: () => void;

  processLessonId: string | null;
  openProcessLesson: (id: string) => void;
  closeProcessLesson: () => void;

  // 选中
  selectedId: string | null;
  hoverId: string | null;
  focusIsolation: boolean;
  equipmentStudioOpen: boolean;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  openEquipmentStudio: () => void;
  closeEquipmentStudio: () => void;
  releaseFocusIsolation: () => void;
  clearSceneFilters: () => void;

  // 相机
  cameraPose: CameraPose | null;
  flyTo: (pose: CameraPose) => void;

  // 实时数据
  runtime: Record<string, EquipmentRuntime>;
  applyRealtime: (batch: EquipmentRuntime[]) => void;

  // 可见层
  visibleLayers: {
    roof: boolean;
    wall: boolean;
    floor: boolean;
    equipment: boolean;
    zone: boolean;
    label: boolean;
  };
  toggleLayer: (k: keyof AppState['visibleLayers']) => void;

  // 搜索
  searchKeyword: string;
  setSearchKeyword: (s: string) => void;

  // 工序高亮（汇报模式）
  sopStep: number | null;     // 当前高亮的 SOP order，null = 全部
  setSopStep: (n: number | null) => void;

  // 类别筛选
  categoryFilter: 'all' | 'production' | 'inspection';
  setCategoryFilter: (c: AppState['categoryFilter']) => void;

  // 加载
  init: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  loading: false,
  error: null,
  sceneConfig: null,
  equipment: [],
  zones: [],
  sops: [],
  manualsIndex: null,

  mode: 'display',
  setMode: (m) => set({ mode: m }),
  ...initialShowroomState,
  enterShowroom: () => set((s) => reduceShowroomState(s, { type: 'enter-showroom' })),
  openEntrance: () => set((s) => ({ ...reduceShowroomState(s, { type: 'open-entrance' }), mode: 'display' })),
  openGovernment: () => set((s) => ({ ...reduceShowroomState(s, { type: 'open-government' }), mode: 'government' })),
  closeGovernment: () => set((s) => ({ ...reduceShowroomState(s, { type: 'close-government' }), mode: 'display' })),
  startTour: () => {
    useWalkStore.getState().exit();
    const ids = get().equipment.filter(eq => eq.category === 'production').map(eq => eq.id);
    useSimulationStore.getState().command(ids, 'start');
    useRoomOperationStore.getState().command('start');
    tourAudio.start(); // Called in the user's click gesture to authorize audio playback.
    set(s => ({ mode: 'display', categoryFilter:'all', searchKeyword:'', focusIsolation:false, processLessonId:null, sopStep:null, ...reduceShowroomState(s, {type:'start-tour'}) }));
  },
  pauseTour: () => set((s) => reduceShowroomState(s, { type: 'pause-tour' })),
  resumeTour: () => set((s) => reduceShowroomState(s, { type: 'resume-tour' })),
  goToTourStop: (index) => set((s) => reduceShowroomState(s, { type: 'go-to-stop', index })),
  endTour: () => { tourAudio.stop(); set(s => ({ ...reduceShowroomState(s, {type:'end-tour'}), sopStep:null, selectedId:null, focusIsolation:false, processLessonId:null })); },

  processLessonId: null,
  openProcessLesson: id => set({processLessonId:id}),
  closeProcessLesson: () => set({processLessonId:null}),

  selectedId: null,
  hoverId: null,
  focusIsolation: false,
  equipmentStudioOpen: false,
  select: (id) => set({ selectedId: id, focusIsolation: id !== null, equipmentStudioOpen: false }),
  hover: (id) => set({ hoverId: id }),
  openEquipmentStudio: () => set((s) => reduceEquipmentStudioState(s, { type: 'open-equipment-studio' })),
  closeEquipmentStudio: () => set((s) => reduceEquipmentStudioState(s, { type: 'close-equipment-studio' })),
  releaseFocusIsolation: () => set((s) => reduceSceneInteractionState(s, { type: 'manual-camera' })),
  clearSceneFilters: () => set((s) => reduceSceneInteractionState(s, { type: 'clear-scene-filters' })),

  cameraPose: null,
  flyTo: (pose) => set({ cameraPose: pose }),

  runtime: {},
  applyRealtime: (batch) =>
    set((s) => {
      const next = { ...s.runtime };
      for (const r of batch) next[r.id] = r;
      return { runtime: next };
    }),

  visibleLayers: { roof: true, wall: true, floor: true, equipment: true, zone: true, label: true },
  toggleLayer: (k) =>
    set((s) => ({ visibleLayers: { ...s.visibleLayers, [k]: !s.visibleLayers[k] } })),

  searchKeyword: '',
  setSearchKeyword: (kw) => set({ searchKeyword: kw }),

  sopStep: null,
  setSopStep: (n) => set({ sopStep: n }),

  categoryFilter: 'all',
  setCategoryFilter: (c) => set({ categoryFilter: c }),

  init: async () => {
    if (get().loading || get().ready) return;
    set({ loading: true, error: null });
    try {
      const data = await loadAll();
      set({
        loading: false,
        ready: true,
        sceneConfig: data.sceneConfig,
        cameraPose: {
          position: [data.sceneConfig.camera.default.position.x, data.sceneConfig.camera.default.position.y, data.sceneConfig.camera.default.position.z],
          target: [data.sceneConfig.camera.default.target.x, data.sceneConfig.camera.default.target.y, data.sceneConfig.camera.default.target.z],
          shellCutaway: true,
        },
        equipment: [...data.equipment, ...buildSecondSmtLine(data.equipment, FACTORY_LAYOUT.plannedStations)],
        zones: [...data.zones, { id: 'SMT-2', name: '第二条 SMT 产线', color: '#4e9da2', order: 19, category: 'production', boundary: [[25.5,0,-1.2],[40.5,0,-1.2],[40.5,0,-3.2],[25.5,0,-3.2]], description: '第5页第二条完整 SMT，图纸设备实例，资产编号待核实。', sopId: null, cameraPreset: { position: [36,6,5], target: [33,1,-2.268] } }],
        sops: data.sops,
        manualsIndex: data.manualsIndex,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      set({ loading: false, error: msg });
    }
  },
}));
