import { useEffect, useState } from 'react';
import { FactoryLogo } from './FactoryLogo';
import { manufacturingUrl } from '@/config/platform';
import { useAppStore } from '@/store/appStore';
import { useAtmosphereStore, type AtmosphereMode } from '@/store/atmosphereStore';

const MODES: { id: 'display' | 'government' | 'admin'; label: string; tip: string }[] = [
  { id: 'display', label: '虚拟验厂', tip: '客户在线参观与产线导览' },
  { id: 'government', label: '成果展示', tip: '政府来访与项目成果展示' },
  { id: 'admin', label: '内部管理', tip: '内部生产管理（需登录）' },
];

const ATMOSPHERES: { id: AtmosphereMode; label: string; tip: string }[] = [
  { id: 'exhibition', label: '展厅', tip: '旗舰展馆光影：雕塑感暖白聚光与柔雾氛围' },
  { id: 'cleanroom', label: '洁净', tip: 'ISO 洁净室白光：高清晰度标准工艺照明' },
  { id: 'twilight', label: '蓝调', tip: '蓝调夜展模式：暮色玻璃展馆与聚焦暖光' },
];

export function TopBar({ onProducts }: { onProducts: () => void }) {
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const openEntrance = useAppStore((s) => s.openEntrance);
  const openGovernment = useAppStore((s) => s.openGovernment);
  const enterShowroom = useAppStore((s) => s.enterShowroom);
  const ready = useAppStore((s) => s.ready);
  const equipment = useAppStore((s) => s.equipment);
  const atmosphere = useAtmosphereStore((s) => s.mode);
  const setAtmosphere = useAtmosphereStore((s) => s.setMode);
  const [fps, setFps] = useState<number | undefined>(
    () => (window as unknown as { __DSH_FPS__?: number }).__DSH_FPS__,
  );
  const [perfTip, setPerfTip] = useState<string>('当前渲染帧率');

  useEffect(() => {
    document.documentElement.dataset.atmosphere = atmosphere;
  }, [atmosphere]);

  useEffect(() => {
    const sync = () => {
      const w = window as unknown as {
        __DSH_FPS__?: number;
        __DSH_PERF__?: { drawCalls: number; triangles: number };
      };
      if (typeof w.__DSH_FPS__ === 'number' && Number.isFinite(w.__DSH_FPS__)) {
        setFps(w.__DSH_FPS__);
      }
      if (w.__DSH_PERF__) {
        setPerfTip(
          `当前渲染帧率 · Draw Calls: ${w.__DSH_PERF__.drawCalls} · Triangles: ${Math.round(w.__DSH_PERF__.triangles / 1000)}k`,
        );
      }
    };
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="topbar">
      <button className="topbar-left topbar-brand-button" onClick={openEntrance} aria-label="返回虚拟展厅首页">
        <FactoryLogo />
        <div>
          <div className="brand-title">汇 铭 · 生 产 基 地</div>
          <div className="brand-sub">小洲云艺术创意园 2F / SMT 三维可视化</div>
        </div>
      </button>

      <nav className="mode-switch" role="tablist" aria-label="模式切换">
        {MODES.map((m) => m.id === 'admin' ? manufacturingUrl ? <a key={m.id} className="mode-btn" href={manufacturingUrl} target="_blank" rel="noopener noreferrer">内部管理 ↗</a> : null : (
          <button
            key={m.id}
            role="tab"
            aria-selected={mode === m.id}
            className={`mode-btn ${mode === m.id ? 'is-active' : ''}`}
            onClick={() => {
              if (m.id === 'government') openGovernment();
              else {
                setMode(m.id);
                enterShowroom();
              }
            }}
            title={m.tip}
            aria-label={`${m.label}模式：${m.tip}`}
          >
            {m.label}
          </button>
        ))}
        <button className="mode-btn" onClick={onProducts}>产品展示 ↗</button>
      </nav>

      <div className="topbar-right">
        <div className="atmosphere-switch" role="group" aria-label="展厅氛围切换">
          {ATMOSPHERES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`atmosphere-btn ${atmosphere === item.id ? 'is-active' : ''}`}
              data-mood={item.id}
              aria-pressed={atmosphere === item.id}
              title={item.tip}
              onClick={() => setAtmosphere(item.id)}
            >
              <span className="atmosphere-dot" aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </div>
        {ready && (
          <span className="stat-pill" title="生产设备总数" role="status">
            ⚙ {equipment.filter(e => !e.drawingInstance).length} 台账设备 · {equipment.filter(e => e.drawingInstance).length} 图纸工位
          </span>
        )}
        <span className="status-pill" data-ready={ready ? '1' : '0'} role="status">
          {ready ? '✓ 场景就绪' : '⟳ 加载中'}
        </span>
        {typeof fps === 'number' && (
          <span className="fps-pill" title={perfTip} role="status">
            {fps.toFixed(0)} FPS
          </span>
        )}
      </div>
    </header>
  );
}
