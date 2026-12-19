import type { Equipment } from './types';

interface DrawingStation {
  id: string; name: string; lineId: string; position: number[]; sizeM: number[];
}
const MODELS = ['SZ-PROD-001', 'SZ-PROD-002', 'SZ-PROD-019', 'SZ-PROD-020', 'SZ-PROD-004', 'SZ-PROD-005', 'SZ-PROD-007', 'SZ-PROD-021', 'SZ-PROD-009'];

/** Drawing scene instances are not new entries in the asset ledger. */
export function buildSecondSmtLine(ledger: Equipment[], stations: DrawingStation[]): Equipment[] {
  if (ledger.length === 0) return [];
  const line = stations.filter(s => s.lineId === 'SMT-2');
  const result = line.map((station, index): Equipment => {
    const source = ledger.find(e => e.id === MODELS[index]);
    if (!source) throw new Error(`Missing SMT model ${MODELS[index]}`);
    return {
      ...source, id: station.id, name: `SMT 2 · ${station.name}`, zoneId: 'SMT-2',
      drawingInstance: true, visualModelId: source.id, factoryPlacement: undefined,
      brand: index === 6 ? 'HELLER' : index === 4 || index === 5 ? '雅马哈' : '待核实',
      model: index === 4 || index === 5 ? 'YS12（外形参考）' : '按图纸外形 / 实装型号待核实',
      position: [station.position[0], .21, station.position[2]],
      sizeM: [...station.sizeM] as [number, number, number], rotationY: 180,
      assetPath: undefined, assetMeta: undefined,
      positionEvidence: { status: 'drawing-instance', source: '施工图0528 · 第5页 PL-02 · 第二条 SMT', note: '按图纸工位与外形建模；PL02 为图纸实例编号，非现场资产编号。高度及内部结构参考同类设备，实装型号与编号待核实。' },
    };
  });
  // Two L500×695 transfer tables drawn at the inlet/outlet of the reflow oven.
  const oven = result[6], placement = result[5], unloader = result[7];
  const bridge = (id: string, a: Equipment, b: Equipment): Equipment => ({
    ...result[0], id, name: 'SMT 2 · 接驳台', visualModelId: 'SZ-PROD-006',
    brand: '待核实', model: '按图示接驳位置适配', sopId: oven.sopId,
    position: [(a.position[0] - a.sizeM[0]/2 + b.position[0] + b.sizeM[0]/2)/2, .21, oven.position[2]],
    sizeM: [Math.min(.5, a.position[0] - a.sizeM[0]/2 - b.position[0] - b.sizeM[0]/2 - .02),.85,.695],
    positionEvidence: { status: 'drawing-instance', source: '施工图0528 · 第5页 · 回流焊两端接驳', note: '接驳位置按图；标称L500，模型长度按已标定主机间净距适配，精确尺寸待CAD核实。' },
  });
  result.splice(6, 0, bridge('PL02-SMT2-BRIDGE-IN', placement, oven));
  result.splice(8, 0, bridge('PL02-SMT2-BRIDGE-OUT', oven, unloader));
  return result;
}

export function getSmtLines(equipment: Equipment[]): string[][] {
  const first = ['SZ-PROD-001','SZ-PROD-002','SZ-PROD-019','SZ-PROD-020','SZ-PROD-004','SZ-PROD-005','SZ-PROD-006','SZ-PROD-007','SZ-PROD-008','SZ-PROD-021','SZ-PROD-009'];
  return [first.filter(id => equipment.some(e => e.id === id)), equipment.filter(e => e.drawingInstance && e.zoneId === 'SMT-2').map(e => e.id)];
}
