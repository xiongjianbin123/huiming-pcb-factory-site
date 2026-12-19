import type { ReactNode } from 'react';
import {
  buildEquipmentStudioPanelFacts,
  EQUIPMENT_STUDIO_VIEWS,
  type EquipmentStudioPublicView,
  type EquipmentStudioView,
} from '../showroom/equipmentStudio';
import { useAtmosphereStore } from '@/store/atmosphereStore';

interface EquipmentStudioPanelProps {
  view: EquipmentStudioPublicView;
  activeView: EquipmentStudioView;
  onViewChange: (view: EquipmentStudioView) => void;
  onClose: () => void;
  children: ReactNode;
}

export function EquipmentStudioPanel({
  view,
  activeView,
  onViewChange,
  onClose,
  children,
}: EquipmentStudioPanelProps) {
  const facts = buildEquipmentStudioPanelFacts(view);
  const studioAutoRotate = useAtmosphereStore((s) => s.studioAutoRotate);
  const toggleStudioAutoRotate = useAtmosphereStore((s) => s.toggleStudioAutoRotate);

  return (
    <section
      className="equipment-studio"
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipment-studio-title"
    >
      <header className="equipment-studio-head">
        <div>
          <span className="equipment-studio-kicker">EQUIPMENT / 三维细节视图</span>
          <h2 id="equipment-studio-title">{view.name}</h2>
          <p><span className="mono">{view.id}</span><span>{view.brandModel}</span></p>
        </div>
        <button className="equipment-studio-close" type="button" onClick={onClose} aria-label="关闭三维细节视图">×</button>
      </header>

      <div className="equipment-studio-body">
        <div className="equipment-studio-stage">
          <div className="equipment-studio-evidence-rail">
            <span>建模依据</span>
            <strong>{view.evidenceLabel}</strong>
          </div>
          <div className="equipment-studio-canvas">{children}</div>
          <div className="equipment-studio-viewbar" role="group" aria-label="设备视角">
            {EQUIPMENT_STUDIO_VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === activeView ? 'is-active' : ''}
                aria-pressed={item.id === activeView}
                onClick={() => onViewChange(item.id)}
              >
                {item.label}
              </button>
            ))}
            <span className="equipment-studio-viewbar-sep" aria-hidden="true" />
            <button
              type="button"
              className={`equipment-studio-rotate-btn ${studioAutoRotate ? 'is-rotating' : ''}`}
              aria-pressed={studioAutoRotate}
              onClick={toggleStudioAutoRotate}
              title={studioAutoRotate ? '暂停展台自动旋转' : '开启展台自动旋转'}
            >
              <span className="rotate-glyph" aria-hidden="true">↻</span>
              自动旋转
            </button>
          </div>
          <p className="equipment-studio-hint">拖拽旋转 · 滚轮缩放 · 机位可重现</p>
        </div>

        <aside className="equipment-studio-facts" aria-label="设备信息与建模依据">
          <section>
            <span className="equipment-studio-section-label">IDENTITY / 设备身份</span>
            <dl className="equipment-studio-specs">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className={label.startsWith('外形尺寸') ? 'mono' : undefined}>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <span className="equipment-studio-section-label">ROLE / 工艺作用</span>
            <p>{view.role}</p>
          </section>

          <section className="equipment-studio-evidence-card">
            <span className="equipment-studio-section-label">EVIDENCE / 公开依据</span>
            <strong>{view.evidenceLabel}</strong>
            <p>{view.modelingBasis}</p>
            {view.sourceUrl && (
              <a href={view.sourceUrl} target="_blank" rel="noreferrer">
                查看来源 · {view.sourceName}
              </a>
            )}
          </section>
        </aside>
      </div>
    </section>
  );
}
