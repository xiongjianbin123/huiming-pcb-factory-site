import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { HERO_EQUIPMENT } from '@/showroom/equipmentEvidence';
import {
  getEquipmentReviewPose,
  getFactoryOverviewPose,
  getZoneReviewPose,
} from '@/showroom/equipmentCamera';
import {
  buildPublicEquipmentList,
  type PublicEquipmentListItem,
} from '@/showroom/publicEquipment';

type Tab = 'focus' | 'zone' | 'search' | 'layer' | 'sop' | 'cat';

export function SidePanel() {
  const [tab, setTab] = useState<Tab>('focus');
  const [open, setOpen] = useState(false);
  const mode = useAppStore((s) => s.mode);
  const selectedId = useAppStore((s) => s.selectedId);
  const clearSceneFilters = useAppStore((s) => s.clearSceneFilters);
  const setSopStep = useAppStore((s) => s.setSopStep);
  const setCategoryFilter = useAppStore((s) => s.setCategoryFilter);

  // Auto-collapse left drawer when a machine card opens on the right so 3D viewport stays unobstructed
  useEffect(() => {
    if (selectedId) setOpen(false);
  }, [selectedId]);

  const changeTab = (next: Tab) => {
    if (next === 'sop') setCategoryFilter('all');
    else if (next === 'cat') setSopStep(null);
    else clearSceneFilters();
    setTab(next);
  };

  if (!open) {
    return (
      <button
        type="button"
        className="side-panel-toggle"
        onClick={() => setOpen(true)}
        aria-label="展开设备档案侧栏"
      >
        <span>设备档案</span>
        <span aria-hidden="true">▸</span>
      </button>
    );
  }

  return (
    <aside className="side-panel" aria-label="侧栏">
      <div className="side-tabs" role="tablist">
        <TabBtn id="focus" current={tab} onClick={changeTab}>重点</TabBtn>
        <TabBtn id="zone" current={tab} onClick={changeTab}>区域</TabBtn>
        <TabBtn id="search" current={tab} onClick={changeTab}>搜索</TabBtn>
        <TabBtn id="sop" current={tab} onClick={changeTab}>工序</TabBtn>
        <TabBtn id="cat" current={tab} onClick={changeTab}>分类</TabBtn>
        {mode === 'admin' && (
          <TabBtn id="layer" current={tab} onClick={changeTab}>图层</TabBtn>
        )}
        <button
          type="button"
          className="side-close-btn"
          onClick={() => setOpen(false)}
          aria-label="收起侧栏"
          title="收起侧栏"
        >
          ×
        </button>
      </div>
      <div className="side-body">
        {tab === 'focus' && <HeroEquipmentTab />}
        {tab === 'zone' && <ZoneTab />}
        {tab === 'search' && <SearchTab />}
        {tab === 'sop' && <SOPTab />}
        {tab === 'cat' && <CategoryTab />}
        {tab === 'layer' && <LayerTab />}
      </div>
    </aside>
  );
}

function HeroEquipmentTab() {
  const equipment = useAppStore((s) => s.equipment);
  const select = useAppStore((s) => s.select);
  const flyTo = useAppStore((s) => s.flyTo);

  return (
    <div className="hero-equipment-tab">
      <header className="hero-equipment-head">
        <span>MODEL EVIDENCE / 10</span>
        <h2>重点设备档案</h2>
        <p>查看关键设备外观、型号依据及其在完整产线中的工艺位置。</p>
      </header>
      <ol className="hero-equipment-list">
        {HERO_EQUIPMENT.map((evidence, index) => {
          const item = equipment.find(({ id }) => id === evidence.equipmentId);
          if (!item) return null;
          return (
            <li key={item.id}>
              <button
                className="hero-equipment-item"
                data-match={evidence.matchLevel}
                onClick={() => {
                  select(item.id);
                  flyTo(getEquipmentReviewPose(item));
                }}
              >
                <span className="hero-equipment-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="hero-equipment-copy">
                  <strong>{item.name}</strong>
                  <small>{item.brand} · {item.model}</small>
                </span>
                <span className="hero-evidence-chip">{evidence.publicLabel}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function TabBtn(props: {
  id: Tab;
  current: Tab;
  onClick: (t: Tab) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      role="tab"
      aria-selected={props.current === props.id}
      className={`side-tab ${props.current === props.id ? 'is-active' : ''}`}
      onClick={() => props.onClick(props.id)}
    >
      {props.children}
    </button>
  );
}

function ZoneTab() {
  const zones = useAppStore((s) => s.zones);
  const flyTo = useAppStore((s) => s.flyTo);
  const equipment = useAppStore((s) => s.equipment);
  const select = useAppStore((s) => s.select);
  const clearSceneFilters = useAppStore((s) => s.clearSceneFilters);
  return (
    <ul className="zone-list">
      <li>
        <button
          className="zone-item zone-overview-item"
          onClick={() => {
            clearSceneFilters();
            select(null);
            flyTo(getFactoryOverviewPose());
          }}
        >
          <span className="zone-dot zone-overview-dot" aria-hidden />
          <div className="zone-meta">
            <div className="zone-name">全厂总览 <span className="zone-count mono">{equipment.filter(e => e.factoryPlacement !== 'pending').length}个场景对象</span></div>
            <div className="zone-summary">恢复完整基地布局，查看生产区与实验室总体关系。</div>
          </div>
        </button>
      </li>
      {zones
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((z) => {
          const count = equipment.filter((e) => e.zoneId === z.id).length;
          return (
            <li key={z.id}>
              <button
                className="zone-item"
                onClick={() => {
                  clearSceneFilters();
                  select(null);
                  flyTo(getZoneReviewPose(z, equipment));
                }}
              >
                <span className="zone-dot" style={{ background: z.color }} aria-hidden />
                <div className="zone-meta">
                  <div className="zone-name">
                    {z.name}
                    <span className="zone-count mono">{count}台</span>
                  </div>
                  <div className="zone-summary">{z.description}</div>
                </div>
              </button>
            </li>
          );
        })}
    </ul>
  );
}

function SearchTab() {
  const equipment = useAppStore((s) => s.equipment);
  const keyword = useAppStore((s) => s.searchKeyword);
  const setKeyword = useAppStore((s) => s.setSearchKeyword);
  const select = useAppStore((s) => s.select);
  const flyTo = useAppStore((s) => s.flyTo);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return equipment;
    return equipment.filter(
      (e) =>
        e.name.toLowerCase().includes(kw) ||
        e.model.toLowerCase().includes(kw) ||
        e.id.toLowerCase().includes(kw) ||
        e.brand.toLowerCase().includes(kw) ||
        (e.sopId || '').toLowerCase().includes(kw),
    );
  }, [equipment, keyword]);

  return (
    <div className="search-tab">
      <input
        autoFocus
        type="search"
        placeholder="搜索 设备名 / 型号 / 品牌 / SOP 编号"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
      />
      <div className="search-summary">{filtered.length} / {equipment.length} 台</div>
      <ul className="search-list">
        {filtered.slice(0, 100).map((e) => (
          <li key={e.id}>
            <button
              className="search-item"
              onClick={() => {
                select(e.id);
                flyTo(getEquipmentReviewPose(e));
              }}
            >
              <div className="search-name">{e.name}</div>
              <div className="search-meta">
                <span className="mono search-model">{e.brand} {e.model}</span>
                <span className="search-badges">
                  {e.sopId && <span className="mono sop-tag">{e.sopId}</span>}
                  <span className="badge badge-level" data-level={e.level}>{e.level}</span>
                </span>
              </div>
            </button>
          </li>
        ))}
        {filtered.length === 0 && <li className="empty">未找到匹配的设备</li>}
      </ul>
    </div>
  );
}

function SOPTab() {
  const sops = useAppStore((s) => s.sops);
  const zones = useAppStore((s) => s.zones);
  const equipment = useAppStore((s) => s.equipment);
  const setSopStep = useAppStore((s) => s.setSopStep);
  const sopStep = useAppStore((s) => s.sopStep);
  const setCategoryFilter = useAppStore((s) => s.setCategoryFilter);
  const select = useAppStore((s) => s.select);
  const flyTo = useAppStore((s) => s.flyTo);

  return (
    <ul className="sop-list">
      {sops.map((sop) => {
        const eq = equipment.find((e) => e.sopId === sop.id);
        const items = buildPublicEquipmentList(equipment, zones, sops, { sopId: sop.id });
        const active = sopStep === sop.order;
        return (
          <li key={sop.id}>
            <button
              className={`sop-item ${active ? 'is-active' : ''}`}
              onClick={() => {
                useAppStore.getState().openProcessLesson(sop.id);
                setSopStep(sop.order);
                setCategoryFilter('all');
                select(null);
                if (eq) {
                  flyTo(getEquipmentReviewPose(eq, 'line'));
                }
              }}
            >
              <span className="sop-step">{sop.order}</span>
              <div className="sop-meta">
                <div className="sop-title">{sop.id} {sop.name}</div>
                <div className="sop-station">{sop.station} · {items.length}台</div>
                <div className="sop-note">{sop.note}</div>
              </div>
            </button>
            {active && (
              <section className="selection-detail" aria-label={`${sop.name}设备清单`}>
                <div className="selection-detail-head">
                  <strong>{sop.name}对应设备</strong>
                  <span>{items.length}台</span>
                </div>
                <button className="process-sop-preview" onClick={() => useAppStore.getState().openProcessLesson(sop.id)}>▶ 观看 12 秒工序原理</button>
                <p>{sop.note}</p>
                <EquipmentList items={items} />
              </section>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CategoryTab() {
  const equipment = useAppStore((s) => s.equipment);
  const categoryFilter = useAppStore((s) => s.categoryFilter);
  const setCategoryFilter = useAppStore((s) => s.setCategoryFilter);
  const setSopStep = useAppStore((s) => s.setSopStep);
  const select = useAppStore((s) => s.select);
  const flyTo = useAppStore((s) => s.flyTo);
  const zones = useAppStore((s) => s.zones);
  const sops = useAppStore((s) => s.sops);

  const production = equipment.filter((e) => e.category === 'production');
  const inspection = equipment.filter((e) => e.category === 'inspection');
  const items = buildPublicEquipmentList(equipment, zones, sops, { category: categoryFilter });
  const categoryDescription = categoryFilter === 'production'
    ? '覆盖锡膏印刷、贴片、回流焊、AOI、分板与包装等完整 SMT 生产环节。'
    : categoryFilter === 'inspection'
    ? '覆盖环境可靠性、尺寸、电性能与材料分析等实验室检验能力。'
    : '台账设备与图纸设备实例，可逐台打开三维视图；图纸实例的资产编号待核实。';
  const chooseCategory = (category: typeof categoryFilter) => {
    setSopStep(null);
    setCategoryFilter(category);
    select(null);
    if (category === 'all') {
      flyTo(getFactoryOverviewPose());
      return;
    }
    const counts = equipment
      .filter((item) => item.category === category)
      .reduce((totals, item) => totals.set(item.zoneId, (totals.get(item.zoneId) ?? 0) + 1), new Map<string, number>());
    const representativeZoneId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const representativeZone = zones.find(({ id }) => id === representativeZoneId);
    if (representativeZone) flyTo(getZoneReviewPose(representativeZone, equipment));
  };

  return (
    <div className="cat-tab">
      <button
        className={`cat-card ${categoryFilter === 'all' ? 'is-active' : ''}`}
        onClick={() => chooseCategory('all')}
      >
        <div className="cat-num">{equipment.length}</div>
        <div className="cat-label">全部设备</div>
      </button>
      <button
        className={`cat-card ${categoryFilter === 'production' ? 'is-active' : ''}`}
        onClick={() => chooseCategory('production')}
      >
        <div className="cat-num">{production.length}</div>
        <div className="cat-label">生产设备（SMT 产线）</div>
      </button>
      <button
        className={`cat-card ${categoryFilter === 'inspection' ? 'is-active' : ''}`}
        onClick={() => chooseCategory('inspection')}
      >
        <div className="cat-num">{inspection.length}</div>
        <div className="cat-label">检验设备（实验室）</div>
      </button>
      <section className="selection-detail category-detail" aria-label="分类设备清单">
        <div className="selection-detail-head">
          <strong>{categoryFilter === 'all' ? '全部设备' : categoryFilter === 'production' ? '生产设备' : '检验设备'}</strong>
          <span>{items.length}台</span>
        </div>
        <p>{categoryDescription}</p>
        <EquipmentList items={items} />
      </section>
    </div>
  );
}

function EquipmentList({ items }: { items: PublicEquipmentListItem[] }) {
  const equipment = useAppStore((s) => s.equipment);
  const select = useAppStore((s) => s.select);
  const flyTo = useAppStore((s) => s.flyTo);

  if (items.length === 0) return <div className="empty">暂无已登记设备</div>;
  return (
    <ul className="public-equipment-list">
      {items.map((item) => (
        <li key={item.id}>
          <button
            className="public-equipment-item"
            onClick={() => {
              const source = equipment.find(({ id }) => id === item.id);
              if (!source) return;
              select(source.id);
              flyTo(getEquipmentReviewPose(source));
            }}
          >
            <span className="public-equipment-title">
              <strong>{item.name}</strong>
              <small>{item.brandModel}</small>
            </span>
            <span className="public-equipment-location">{item.zoneName} · {item.sopName}</span>
            <span className="public-equipment-role">{item.role}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function LayerTab() {
  const visibleLayers = useAppStore((s) => s.visibleLayers);
  const toggleLayer = useAppStore((s) => s.toggleLayer);
  return (
    <ul className="layer-list">
      {(['roof', 'wall', 'floor', 'zone', 'equipment', 'label'] as const).map((k) => (
        <li key={k}>
          <label>
            <input
              type="checkbox"
              checked={visibleLayers[k]}
              onChange={() => toggleLayer(k)}
            />
            {labelOf(k)}
          </label>
        </li>
      ))}
    </ul>
  );
}

function labelOf(k: 'roof' | 'wall' | 'floor' | 'zone' | 'equipment' | 'label'): string {
  switch (k) {
    case 'roof': return '天花板 / 灯';
    case 'wall': return '外墙';
    case 'floor': return '楼板 / 地坪';
    case 'zone': return '区域色块';
    case 'equipment': return '设备';
    case 'label': return '标签牌';
  }
}
