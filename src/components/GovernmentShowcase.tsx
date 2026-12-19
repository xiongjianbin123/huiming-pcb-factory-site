import { GOVERNMENT_THEMES, PUBLIC_METRICS } from '@/showroom/content';
import { useAppStore } from '@/store/appStore';

export function GovernmentShowcase() {
  const governmentOpen = useAppStore((s) => s.governmentOpen);
  const closeGovernment = useAppStore((s) => s.closeGovernment);
  const startTour = useAppStore((s) => s.startTour);

  if (!governmentOpen) return null;

  return (
    <section className="government-showcase" aria-label="政府成果展示">
      <div className="government-head">
        <div>
          <div className="government-kicker">HAIZHU · DIGITAL MANUFACTURING</div>
          <h1>智能生产制造基地<br />建设成果展示</h1>
          <p>以可核验的基地数据和三维产线场景，集中呈现项目建设、生产工艺与数字化基础。</p>
        </div>
        <button className="panel-close" onClick={closeGovernment} aria-label="关闭成果展示">×</button>
      </div>

      <div className="government-metrics">
        {PUBLIC_METRICS.map((metric) => (
          <div key={metric.label}><strong>{metric.value}</strong><span>{metric.label}</span></div>
        ))}
      </div>

      <div className="government-themes">
        {GOVERNMENT_THEMES.map((theme) => (
          <article key={theme.title}>
            <span>{theme.eyebrow}</span>
            <h2>{theme.title}</h2>
            <p>{theme.description}</p>
          </article>
        ))}
      </div>

      <div className="government-foot">
        <div><span className="scene-live-dot" /> 数据口径：当前基地设备台账与三维场景</div>
        <button className="action-primary compact" onClick={startTour}>▶ 查看完整产线导览</button>
      </div>
    </section>
  );
}
