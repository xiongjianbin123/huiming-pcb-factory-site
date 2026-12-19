import { manufacturingUrl } from '@/config/platform';
import { MachineControls } from './ProductionControls';
import { useSimulationStore } from '@/store/simulationStore';
import { useAppStore } from '@/store/appStore';
import type { Equipment, ManualsIndex } from '@/data/types';
import { statusColor } from '@/three/materials';
import { useMemo } from 'react';
import { buildPublicEquipmentView } from '@/showroom/publicEquipment';
import { getTourStopForEquipment } from '@/showroom/content';
import { getEquipmentEvidence } from '@/showroom/equipmentEvidence';
import { getEquipmentReviewPose } from '@/showroom/equipmentCamera';

function findManuals(manualsIndex: ManualsIndex | null, eq: Equipment) {
  if (!manualsIndex) return [];
  const brand = eq.brand.toLowerCase();
  const model = eq.model.toLowerCase();
  const name = eq.name;
  const match = (s: string) => {
    const low = s.toLowerCase();
    return (brand !== '—' && low.includes(brand)) ||
           (model !== '—' && low.includes(model)) ||
           low.includes(name);
  };
  return [
    ...manualsIndex.production_manuals.filter((d) => match(d.name)).slice(0, 5),
    ...manualsIndex.inspection_manuals.filter((d) => match(d.name)).slice(0, 5),
  ];
}

export function EquipmentCard() {
  const selectedId = useAppStore((s) => s.selectedId);
  const equipment = useAppStore((s) => s.equipment);
  const zones = useAppStore((s) => s.zones);
  const sops = useAppStore((s) => s.sops);
  const manualsIndex = useAppStore((s) => s.manualsIndex);
  const simulationStatus = useSimulationStore(s => selectedId ? s.machines[selectedId]?.status : undefined);
  const select = useAppStore((s) => s.select);
  const flyTo = useAppStore((s) => s.flyTo);
  const openEquipmentStudio = useAppStore((s) => s.openEquipmentStudio);

  const eq = useMemo(() => equipment.find((e) => e.id === selectedId), [equipment, selectedId]);
  const zone = useMemo(() => eq ? zones.find((z) => z.id === eq.zoneId) : null, [eq, zones]);
  const sop = useMemo(() => eq?.sopId ? sops.find((s) => s.id === eq.sopId) : null, [eq, sops]);
  const tourStop = useMemo(() => eq ? getTourStopForEquipment(eq.id) : null, [eq]);
  const publicSop = useMemo(() => sop ?? (tourStop ? {
    id: `工序-${String(tourStop.order).padStart(2, '0')}`,
    name: tourStop.name,
    station: eq?.name ?? tourStop.name,
    note: tourStop.description,
  } : null), [eq, sop, tourStop]);
  const rt = simulationStatus ? { status: simulationStatus } : null;
  const refs = useMemo(() => eq ? findManuals(manualsIndex, eq) : null, [manualsIndex, eq]);
  const publicView = useMemo(
    () => eq && refs ? buildPublicEquipmentView(eq, zone ?? null, publicSop, refs) : null,
    [eq, refs, zone, publicSop],
  );
  const evidence = useMemo(() => eq ? getEquipmentEvidence(eq.id) : null, [eq]);

  if (!eq) return null;
  if (!refs || !publicView) return null;

  return (
    <aside className="equipment-card" role="dialog" aria-label={`设备详情：${eq.name}`}>
      <header className="card-head">
        <div>
          <div className="card-eyebrow">{publicView.zoneName}</div>
          <h2 className="card-title">{publicView.name}</h2>
          <div className="card-sub">
            <span className="badge badge-level" data-level={eq.level}>{eq.level} 级</span>
            <span className="brand-text">{publicView.brand}</span>
            <span className="mono">{publicView.model}</span>
          </div>
        </div>
        <button className="card-close" aria-label="关闭信息卡" onClick={() => select(null)}>×</button>
      </header>

      {eq.factoryPlacement === 'pending' && <p className="card-desc">工位待核实：已暂停厂内落位，避免占用 SMT 通道；仍可查看单机三维细节。</p>}
      <section className="card-runtime">
        <span className="runtime-dot" style={{ background: statusColor(rt?.status) }} aria-hidden />
        <span>{rt ? `演示状态：${statusLabel(rt.status)}` : '现场状态未接入'}</span>
        {publicSop && <span className="mono sop-tag">{publicSop.id}</span>}
        {zone && <span className="mono zone-tag">区域 {zone.id}</span>}
      </section>

      <MachineControls id={eq.id} />
      {eq.positionEvidence && <section className="card-section">
        <h3>布局依据</h3>
        <p>{eq.positionEvidence.source}</p>
        <small>{eq.positionEvidence.note}</small>
      </section>}

      {evidence && (
        <section className="card-section evidence-section" data-match={evidence.matchLevel}>
          <div className="evidence-heading">
            <h3>设备外观依据</h3>
            <span>{evidence.publicLabel}</span>
          </div>
          <p>{evidence.modelingBasis}</p>
          <div className="evidence-foot">
            <span data-status={evidence.status}>{evidenceStatusLabel(evidence.status)}</span>
            <a href={evidence.sourceUrl} target="_blank" rel="noreferrer">查看来源 · {evidence.sourceName}</a>
          </div>
        </section>
      )}

      <section className="card-section">
        <h3>规格参数</h3>
        <table className="specs">
          <tbody>
            <tr><td>设备编号</td><td className="mono">{publicView.id}</td></tr>
            <tr><td>品牌</td><td>{publicView.brand}</td></tr>
            <tr><td>型号</td><td className="mono">{publicView.model}</td></tr>
            <tr><td>所在区域</td><td>{publicView.zoneName}</td></tr>
            <tr><td>外形尺寸 (L×W×H)</td><td className="mono">{publicView.dimensions}</td></tr>
            {eq.inspectionType && <tr><td>检验类型</td><td>{eq.inspectionType}</td></tr>}
          </tbody>
        </table>
      </section>

      {publicSop && (
        <section className="card-section sop-section">
          <h3>工艺工序 <span className="mono sop-tag-inline">{publicSop.id}</span></h3>
          <p className="sop-name">{publicSop.name}</p>
          <p className="sop-detail">
            <strong>工位：</strong>{publicSop.station}
          </p>
        </section>
      )}

      <section className="card-section">
        <h3>公开资料</h3>
        {publicView.manualNames.length === 0 ? (
          <p className="empty-line">暂无可公开的设备手册</p>
        ) : (
          <ul className="doc-list">
            {publicView.manualNames.map((name, i) => (
              <li key={`man-${i}`}>
                <span className="doc-icon">📘</span>
                <span className="doc-name">{name}</span>
                <span className="doc-cat">手册</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card-section">
        <h3>设备作用</h3>
        <p className="card-desc">{publicView.role}</p>
      </section>

      <footer className="card-foot">
        <button className="primary equipment-studio-entry" onClick={openEquipmentStudio}>
          查看三维细节
        </button>
        <button
          disabled={eq.factoryPlacement === 'pending'}
          onClick={() => {
            flyTo(getEquipmentReviewPose(eq));
          }}
        >
          📍 定位
        </button>
        {zone && (
          <button
            onClick={() => {
              flyTo({
                position: zone.cameraPreset.position,
                target: zone.cameraPreset.target,
              });
            }}
          >
            🏭 工段
          </button>
        )}
        {manufacturingUrl && <a href={`${manufacturingUrl}?section=equipment&equipment=${encodeURIComponent(eq.id)}`} target="_blank" rel="noopener noreferrer">内部设备档案</a>}
        <span className="mono card-id">{eq.id}</span>
      </footer>
    </aside>
  );
}

function evidenceStatusLabel(status: 'ready' | 'review' | 'needs-photos'): string {
  switch (status) {
    case 'ready': return '官方资料建模';
    case 'review': return '同系列资料校准';
    case 'needs-photos': return '当前外观示意';
  }
}

function statusLabel(s: string | undefined): string {
  switch (s) {
    case 'running': return '运行中';
    case 'idle': return '待机';
    case 'fault': return '故障';
    case 'offline': return '离线';
    default: return '未连接';
  }
}
