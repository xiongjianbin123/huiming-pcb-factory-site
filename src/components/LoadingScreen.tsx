import { FactoryLogo } from './FactoryLogo';
import { useAppStore } from '@/store/appStore';

export function LoadingScreen() {
  const loading = useAppStore((s) => s.loading);
  const error = useAppStore((s) => s.error);
  const ready = useAppStore((s) => s.ready);
  const init = useAppStore((s) => s.init);

  if (ready) return null;

  return (
    <div className="loading" role="status">
      <div className="loading-card">
        <FactoryLogo variant="wordmark" />
        <h1>小洲云汇铭 · 智能生产基地三维可视化平台</h1>
        {loading && <p>正在加载场景数据…</p>}
        {error && (
          <>
            <p className="loading-error">加载失败：{error}</p>
            <button onClick={() => init()}>重试</button>
          </>
        )}
      </div>
    </div>
  );
}
