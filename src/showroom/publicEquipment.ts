import type { Equipment } from '../data/types.ts';

interface PublicZone {
  id: string;
  name: string;
}

interface PublicSop {
  id: string;
  name: string;
  station: string;
  note: string;
}

interface NamedDocument {
  name: string;
}

export interface PublicEquipmentView {
  id: string;
  name: string;
  brand: string;
  model: string;
  zoneName: string;
  sopId: string | null;
  sopName: string | null;
  station: string | null;
  role: string;
  dimensions: string;
  manualNames: string[];
}

export interface PublicEquipmentListItem {
  id: string;
  name: string;
  brandModel: string;
  zoneName: string;
  sopName: string;
  role: string;
}

export function buildPublicEquipmentList(
  equipment: Equipment[],
  zones: PublicZone[],
  sops: PublicSop[],
  filter: { category?: 'all' | Equipment['category']; sopId?: string },
): PublicEquipmentListItem[] {
  const zoneById = new Map(zones.map((zone) => [zone.id, zone]));
  const sopById = new Map(sops.map((sop) => [sop.id, sop]));

  return equipment
    .filter((item) => !filter.category || filter.category === 'all' || item.category === filter.category)
    .filter((item) => !filter.sopId || item.sopId === filter.sopId)
    .map((item) => {
      const zone = zoneById.get(item.zoneId) ?? null;
      const sop = item.sopId ? sopById.get(item.sopId) ?? null : null;
      const view = buildPublicEquipmentView(item, zone, sop, []);
      return {
        id: item.id,
        name: item.name,
        brandModel: [item.brand, item.model].filter((value) => value && value !== '—').join(' · ') || '型号待补充',
        zoneName: view.zoneName,
        sopName: view.sopName ?? '质量检验',
        role: view.role,
      };
    });
}

export function buildPublicEquipmentView(
  equipment: Equipment,
  zone: PublicZone | null,
  sop: PublicSop | null,
  manuals: NamedDocument[],
): PublicEquipmentView {
  const role = sop
    ? `承担${sop.name}环节，位于${sop.station}工位。`
    : `用于${equipment.inspectionType ?? '检验测试'}，支撑基地质量检测。`;

  return {
    id: equipment.id,
    name: equipment.name,
    brand: equipment.brand,
    model: equipment.model,
    zoneName: zone?.name ?? equipment.zoneId,
    sopId: sop?.id ?? null,
    sopName: sop?.name ?? null,
    station: sop?.station ?? null,
    role,
    dimensions: `${equipment.sizeM[0]}m × ${equipment.sizeM[2]}m × ${equipment.sizeM[1]}m`,
    manualNames: manuals.map(({ name }) => name),
  };
}
