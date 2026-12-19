export type EvidenceMatchLevel = 'exact' | 'series' | 'type';
export type EvidenceStatus = 'ready' | 'review' | 'needs-photos';

export interface EquipmentEvidence {
  equipmentId: string;
  publicLabel: string;
  matchLevel: EvidenceMatchLevel;
  status: EvidenceStatus;
  sourceName: string;
  sourceUrl: string;
  modelingBasis: string;
}

export const HERO_EQUIPMENT: EquipmentEvidence[] = [
  {
    equipmentId: 'SZ-PROD-002', publicLabel: '精确型号依据', matchLevel: 'exact', status: 'ready',
    sourceName: '德森 Classic1008 产品资料',
    sourceUrl: 'https://www.desen-sz.com/yinshuaxilie/19-51.html',
    modelingBasis: '依据目标型号整机照片、操作面和公开外形尺寸重建。',
  },
  {
    equipmentId: 'SZ-PROD-004', publicLabel: '精确型号依据', matchLevel: 'exact', status: 'ready',
    sourceName: 'Yamaha YS12 官方资料',
    sourceUrl: 'https://global.yamaha-motor.com/jp/news/2008/0115/ys12_yg12.html',
    modelingBasis: '依据官方整机照片及 1254×1440×1450 mm 外形数据重建。',
  },
  {
    equipmentId: 'SZ-PROD-007', publicLabel: '精确型号依据', matchLevel: 'exact', status: 'ready',
    sourceName: 'HELLER 1809 MK7 官方资料',
    sourceUrl: 'https://hellerindustries.com/reflow-oven/',
    modelingBasis: '依据 9 个加热区、炉体长度、传送口和官方系列样本重建。',
  },
  {
    equipmentId: 'SZ-PROD-019', publicLabel: '同类型外观示意', matchLevel: 'type', status: 'review',
    sourceName: 'Koh Young KY8030-3 产品资料',
    sourceUrl: 'https://kohyoung.duckdns.org/en/ky8030-3/',
    modelingBasis: '现场品牌未登记，按同类型 SPI 的机箱、观察窗和操作面建立示意。',
  },
  {
    equipmentId: 'SZ-PROD-009', publicLabel: '精确型号依据', matchLevel: 'exact', status: 'needs-photos',
    sourceName: 'EKT-VT-680 产品目录资料',
    sourceUrl: 'https://www.pcbdirectory.com/equipment/products/automated-optical-inspection-equipment/ektion-shenzhen-technology-co-ltd/10-128-ekt-vt-680',
    modelingBasis: '已匹配目标型号系列，仍缺稳定的厂家尺寸图和背面资料。',
  },
  {
    equipmentId: 'SZ-PROD-012', publicLabel: '同类型外观示意', matchLevel: 'type', status: 'review',
    sourceName: 'SEHO 波峰焊设备资料',
    sourceUrl: 'https://www.seho.de/en/wave-soldering-machines/',
    modelingBasis: '现场品牌未登记，按同类型波峰焊的分段机箱与传送结构建立示意。',
  },
  {
    equipmentId: 'SZ-PROD-023', publicLabel: '同类型外观示意', matchLevel: 'type', status: 'review',
    sourceName: 'Nordson ASYMTEK SL-940 产品资料',
    sourceUrl: 'https://www.nordson.com/en/products/electronics-solutions-products/asymtek-select-coat-sl-940-conformal-coating-system',
    modelingBasis: '按上板、选择性涂覆、固化和下板的完整线体关系建立示意。',
  },
  {
    equipmentId: 'SZ-PROD-031', publicLabel: '同类型外观示意', matchLevel: 'type', status: 'review',
    sourceName: 'Comet Yxlon Cougar EVO 产品资料',
    sourceUrl: 'https://yxlon.comet.tech/en/products/cougar-evo',
    modelingBasis: '现场为国产离线设备，使用同类型 X-RAY 的防护机箱和操作台作为参照。',
  },
  {
    equipmentId: 'SZ-INSP-061', publicLabel: '精确型号依据', matchLevel: 'exact', status: 'ready',
    sourceName: 'R&S CMW100 官方资料',
    sourceUrl: 'https://www.rohde-schwarz.com/de/broschuere-datenblatt/cmw100/',
    modelingBasis: '依据目标型号机箱比例、前后接口和公开外形数据建立仪器模型。',
  },
  {
    equipmentId: 'SZ-INSP-066', publicLabel: '同类型外观示意', matchLevel: 'type', status: 'needs-photos',
    sourceName: '408B 恒温恒湿试验箱资料',
    sourceUrl: 'https://artisansh.com/h-pd-48.html',
    modelingBasis: '目标品牌资料不足，先按 408B 同规格箱体重建，等待现场铭牌和六视图校正。',
  },
];

export function getEquipmentEvidence(equipmentId: string): EquipmentEvidence | null {
  return HERO_EQUIPMENT.find((item) => item.equipmentId === equipmentId) ?? null;
}
