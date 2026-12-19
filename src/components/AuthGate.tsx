import { manufacturingUrl } from '@/config/platform';
import { useAppStore } from '@/store/appStore';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const mode = useAppStore((s) => s.mode);
  if (mode !== 'admin') return <>{children}</>;
  return <div className="auth-overlay"><section className="auth-card"><h2>制造运营中心</h2><p>使用平台账号进入设备档案、产品追溯与质量工作台。</p>{manufacturingUrl ? <a href={manufacturingUrl}>进入内部工作台</a> : <p>请通过企业内部平台进入制造工作台。</p>}</section></div>;
}
