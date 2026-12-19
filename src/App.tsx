import { ProcessExplainer } from '@/components/ProcessExplainer';
import { useEffect, useState } from 'react';
import { getSmtLines } from '@/data/secondSmtLine';
import { useWalkStore } from '@/store/walkStore';
import { useSimulationStore } from '@/store/simulationStore';
import { useAppStore } from '@/store/appStore';
import { startFpsMonitor } from '@/utils/perfMonitor';
import { TopBar } from '@/components/TopBar';
import { SidePanel } from '@/components/SidePanel';
import { EquipmentCard } from '@/components/EquipmentCard';
import { ReportBar } from '@/components/ReportBar';
import { MiniMap } from '@/components/MiniMap';
import { ShareControls } from '@/components/ShareControls';
import { AuthGate } from '@/components/AuthGate';
import { LoadingScreen } from '@/components/LoadingScreen';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ViewerPage } from '@/pages/ViewerPage';
import { ShowroomEntrance } from '@/components/ShowroomEntrance';
import { GovernmentShowcase } from '@/components/GovernmentShowcase';
import { GuidedTour } from '@/components/GuidedTour';
import { WalkControls } from '@/components/WalkControls';
import { ProductionControls } from '@/components/ProductionControls';
import { EquipmentStudio } from '@/components/EquipmentStudio';

import { getEquipmentReviewPose, getFactoryOverviewPose } from '@/showroom/equipmentCamera';
import { ProductShowcase } from '@/components/ProductShowcase';
import { useAtmosphereStore, type AtmosphereMode } from '@/store/atmosphereStore';

export default function App() {
  const embedTour = new URLSearchParams(window.location.search).get('embedTour') === '1';
  const [productsOpen, setProductsOpen] = useState(new URLSearchParams(window.location.search).get('view') === 'products');
  const walking = useWalkStore(s => s.active);
  const init = useAppStore((s) => s.init);
  const ready = useAppStore((s) => s.ready);
  const equipment = useAppStore(s => s.equipment);
  const entranceOpen = useAppStore((s) => s.entranceOpen);
  const governmentOpen = useAppStore((s) => s.governmentOpen);
  const tourActive = useAppStore((s) => s.tourActive);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const ids = equipment.map(eq => eq.id);
    useSimulationStore.getState().initialize(ids, getSmtLines(equipment));
  }, [equipment]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('equipment');
    const eq = equipment.find(item => item.id === id);
    if (!eq) return;
    const store = useAppStore.getState();
    store.enterShowroom();
    store.select(eq.id);
    if (eq.factoryPlacement !== 'pending') store.flyTo(getEquipmentReviewPose(eq));
  }, [equipment]);

  // FPS 监控
  useEffect(() => {
    startFpsMonitor();
  }, []);

  // Embedded Global Tour bridge (?embedTour=1)
  useEffect(() => {
    if (!embedTour || !ready) return;
    useAppStore.getState().enterShowroom();
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'HM_FACTORY_READY' }, '*');
    }
  }, [embedTour, ready]);

  useEffect(() => {
    if (!embedTour) return;
    const onMessage = (event: MessageEvent) => {
      const msg = event.data as {
        type?: string;
        action?: 'overview' | 'fly' | 'zone' | 'equipment' | 'studio' | 'atmosphere';
        atmosphere?: AtmosphereMode;
        position?: [number, number, number];
        target?: [number, number, number];
        shellCutaway?: boolean;
        equipmentId?: string;
      } | null;
      if (!msg || msg.type !== 'HM_GLOBAL_TOUR_CMD') return;
      const store = useAppStore.getState();
      const ack = (extra?: Record<string, unknown>) => {
        if (window.parent !== window) {
          window.parent.postMessage({ type: 'HM_FACTORY_ACK', action: msg.action, equipmentId: msg.equipmentId, ...extra }, '*');
        }
      };
      if (msg.atmosphere) {
        useAtmosphereStore.getState().setMode(msg.atmosphere);
        document.documentElement.dataset.atmosphere = msg.atmosphere;
      }
      if (msg.action === 'atmosphere') {
        ack({ atmosphere: msg.atmosphere });
        return;
      }
      useWalkStore.getState().exit();
      if (msg.action === 'overview') {
        store.closeEquipmentStudio();
        store.select(null);
        store.flyTo(getFactoryOverviewPose());
        ack();
      } else if ((msg.action === 'fly' || msg.action === 'zone') && msg.position && msg.target) {
        store.closeEquipmentStudio();
        store.select(null);
        store.flyTo({
          position: msg.position,
          target: msg.target,
          shellCutaway: msg.shellCutaway,
        });
        ack();
      } else if (msg.action === 'equipment' && msg.equipmentId) {
        const eq = store.equipment.find((e) => e.id === msg.equipmentId);
        if (eq) {
          store.select(eq.id);
          if (eq.factoryPlacement !== 'pending') {
            store.closeEquipmentStudio();
            store.flyTo(getEquipmentReviewPose(eq));
            ack({ mode: 'placed', zoneId: eq.zoneId });
          } else {
            // Pending-placement assets (e.g. SZ-PROD-019 SPI) open 360° Studio instead of a no-op
            store.openEquipmentStudio();
            ack({ mode: 'studio-fallback', zoneId: eq.zoneId });
          }
        }
      } else if (msg.action === 'studio' && msg.equipmentId) {
        const eq = store.equipment.find((e) => e.id === msg.equipmentId);
        if (eq) {
          store.select(eq.id);
          store.openEquipmentStudio();
          ack({ mode: 'studio', zoneId: eq.zoneId });
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [embedTour]);

  return (
    <ErrorBoundary>
      <div className={`app-shell ${walking ? 'is-walking' : ''} ${embedTour ? 'is-embed-tour' : ''}`}>
        <LoadingScreen />
        {!embedTour && <TopBar onProducts={() => setProductsOpen(true)} />}
        {!embedTour && productsOpen && <ProductShowcase onClose={() => setProductsOpen(false)} />}
        <AuthGate>
          <ErrorBoundary>
            <main className="stage">
              <ViewerPage />
              {!embedTour && !entranceOpen && !governmentOpen && !tourActive && !walking && <SidePanel />}
              {!embedTour && <EquipmentCard />}
              {!embedTour && !walking && <ReportBar />}
              {!embedTour && !entranceOpen && !governmentOpen && !tourActive && <MiniMap />}
              {!embedTour && !entranceOpen && !governmentOpen && !tourActive && <ShareControls />}
              {!embedTour && !entranceOpen && !governmentOpen && !tourActive && <ProductionControls />}
              {!embedTour && !entranceOpen && !governmentOpen && !tourActive && <WalkControls />}
              {!embedTour && <ShowroomEntrance onProducts={() => setProductsOpen(true)} />}
              {!embedTour && <GovernmentShowcase />}
              {!embedTour && <GuidedTour />}
              <ProcessExplainer />
              <EquipmentStudio />
              {!embedTour && !entranceOpen && !governmentOpen && !tourActive && !walking && <div className="hint-bar">
                <span>🖱 拖拽旋转 / 滚轮缩放 / 右键平移</span>
                <span>ESC 关闭设备资料</span>
              </div>}
            </main>
          </ErrorBoundary>
        </AuthGate>
      </div>
    </ErrorBoundary>
  );
}
