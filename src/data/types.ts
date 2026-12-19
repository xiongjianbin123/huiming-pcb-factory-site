// 真实工厂数据契约

export type EquipmentLevel = 'A' | 'B' | 'C';
export type EquipmentCategory = 'production' | 'inspection';

export interface EquipmentAssetMeta {
  source: string;              // 生成管线标识，如 'smoothrecon-pipeline-triposr@2026-08-23'
  triangles: number;           // 重建后的三角面数
  generatedAt: string;         // ISO 日期
  backend: 'triposr' | 'sam3d-mlx' | 'cloud-sam3d';
  level: EquipmentLevel;
}

export interface Equipment {
  id: string;                  // SZ-PROD-001 / SZ-INSP-001
  name: string;                // 设备名称（中文）
  brand: string;               // 品牌
  model: string;               // 型号
  vendor: string;              // 供应商
  purchaseTime: string;        // 购买时间
  location: string;            // 使用地点
  ownership: string;           // 拥有方式
  quantity: number;            // 数量
  batch: string;               // 采购批次
  note: string;                // 备注
  sopId: string | null;        // 关联 SOP 编号（生产设备）
  zoneId: string;              // 所属区域编号
  level: EquipmentLevel;       // A/B/C 分级
  category: EquipmentCategory; // 生产 / 检验
  inspectionType?: string;     // 检验设备类型
  position: [number, number, number];   // 米
  sizeM: [number, number, number];      // 渲染坐标：长度 × 高度 × 深度（米）
  factoryPlacement?: 'pending'; // 保留台账；未核实工位不在厂内渲染或参与碰撞
  drawingInstance?: boolean;
  visualModelId?: string;
  positionEvidence?: { status: string; source: string; note: string };
  rotationY: number;           // 旋转角度（度）
  description: string;         // 描述
  /** 可选：指向 public/models/equipment/ 下的 GLB 路径；缺失则使用程序化几何 */
  assetPath?: string;
  /** GLB 资产的元数据（生成来源、精度等） */
  assetMeta?: EquipmentAssetMeta;
}

export interface Zone {
  id: string;
  name: string;
  color: string;
  order: number;
  category: 'production' | 'lab' | 'support';
  boundary: [number, number, number][];
  description: string;
  sopId: string | null;
  cameraPreset: {
    position: [number, number, number];
    target: [number, number, number];
  };
}

export interface SOP {
  id: string;                  // H-SOP-01
  order: number;
  name: string;
  station: string;
  category: string;
  duration: number;            // 秒
  note: string;
}

export interface ManualIndexEntry {
  name: string;
  path: string;
  size: number;
  category: string;
}

export interface ManualsIndex {
  production_manuals: ManualIndexEntry[];
  inspection_manuals: ManualIndexEntry[];
  calibration_certs: ManualIndexEntry[];
  contracts: ManualIndexEntry[];
  incoming_inspection: ManualIndexEntry[];
  sop_documents: ManualIndexEntry[];
  other: ManualIndexEntry[];
}

export interface SceneConfig {
  siteId: string;
  siteName: string;
  company: string;
  version: string;
  units: { unit: 'meter'; yAxis: 'up'; zAxis: 'page-down' };
  origin: { cad: { x: number; y: number; z: number }; description: string };
  bounds: {
    min: { x: number; y: number; z: number };
    max: { x: number; y: number; z: number };
  };
  camera: {
    default: {
      position: { x: number; y: number; z: number };
      target: { x: number; y: number; z: number };
      fov: number;
    };
    near: number;
    far: number;
    minDistance: number;
    maxDistance: number;
  };
  lighting: {
    directional: {
      position: { x: number; y: number; z: number };
      intensity: number;
      shadowMapSize: number;
    };
    ambient: { intensity: number };
    environmentHdr: string;
  };
  renderer: {
    antialias: boolean;
    toneMapping: string;
    toneMappingExposure: number;
    outputColorSpace: string;
    shadowMap: { enabled: boolean; type: string };
  };
}

export type EquipmentRuntimeStatus = 'running' | 'idle' | 'fault' | 'offline';

export interface EquipmentRuntime {
  id: string;
  status: EquipmentRuntimeStatus;
  oee?: number;
  output?: number;
  battery?: number;
  timestamp?: string;
}
