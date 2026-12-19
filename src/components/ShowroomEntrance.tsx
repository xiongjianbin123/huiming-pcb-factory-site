import { FactoryLogo } from './FactoryLogo';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore, type AtmosphereMode } from '@/store/atmosphereStore';
import { PUBLIC_METRICS } from '@/showroom/content';

const ATMOSPHERE_LABELS: Record<AtmosphereMode, string> = {
  exhibition: '展厅光影 · LIVE 3D',
  cleanroom: '洁净白光 · LIVE 3D',
  twilight: '蓝调夜展 · LIVE 3D',
};

export function ShowroomEntrance({ onProducts }: { onProducts: () => void }) {
  const entranceOpen = useAppStore((s) => s.entranceOpen);
  const startTour = useAppStore((s) => s.startTour);
  const enterShowroom = useAppStore((s) => s.enterShowroom);
  const openGovernment = useAppStore((s) => s.openGovernment);
  const atmosphere = useAtmosphereStore((s) => s.mode);

  if (!entranceOpen) return null;

  return (
    <section className="showroom-entrance" aria-label="汇铭智能生产制造基地虚拟展厅">
      <div className="entrance-copy">
        <FactoryLogo variant="wordmark" />
        <div className="entrance-kicker"><span /> HUIMING INTELLIGENT MANUFACTURING</div>
        <h1>在线走进 PCB<br />全套生产制造基地</h1>
        <p className="entrance-lead">
          无需到场，沿完整工艺路线了解产线布局、设备三维视图与基地数字化成果。
        </p>

        <div className="entrance-actions">
          <button className="action-primary" onClick={startTour}>
            <span className="action-icon">▶</span>
            <span><strong>开始全区域语音导览</strong><small>更衣风淋 → 完整产线 → 实验室 · 启动演示设备</small></span>
          </button>
          <button className="action-secondary" onClick={enterShowroom}>
            <span><strong>自由探索</strong><small>双 SMT 实体产线与设备操作</small></span>
          </button>
        </div>

        <button className="government-entry" onClick={openGovernment}>
          <span className="government-mark">穗</span>
          <span><strong>政府成果展示</strong><small>面向海珠区来访与项目汇报</small></span>
          <span aria-hidden>→</span>
        </button>

        <button className="government-entry" onClick={onProducts}><span className="government-mark">玄</span><span><strong>探索产品系列</strong><small>电力通信 · 负荷管理 · 智能感知</small></span><span aria-hidden>→</span></button>

        <div className="entrance-metrics" aria-label="基地数据">
          {PUBLIC_METRICS.map((metric) => (
            <div key={metric.label}>
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="entrance-scene-label" aria-hidden>
        <span className="scene-live-dot" />
        <span>{ATMOSPHERE_LABELS[atmosphere]}</span>
        <span>拖拽场景即可环视</span>
      </div>
    </section>
  );
}
