import { useEffect, useRef } from 'react';
import { SceneCanvas } from '@/three/SceneCanvas';
import { useAppStore } from '@/store/appStore';
import { useSimulationStore } from '@/store/simulationStore';

export function ViewerPage() {
  const select = useAppStore((s) => s.select);
  const ready = useAppStore((s) => s.ready);
  const equipment = useAppStore((s) => s.equipment);
  const machineCount = useSimulationStore((s) => Object.keys(s.machines).length);
  const autoStartedRef = useRef(false);

  // Auto-start lightweight live production demo once both scene and simulation machines are initialized
  useEffect(() => {
    if (!ready || autoStartedRef.current || equipment.length === 0 || machineCount === 0) return;
    autoStartedRef.current = true;
    const productionIds = equipment
      .filter((eq) => eq.category === 'production')
      .map((eq) => eq.id);
    if (productionIds.length > 0) {
      useSimulationStore.getState().command(productionIds, 'start');
    }
  }, [ready, equipment, machineCount]);

  // ESC 关闭信息卡
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [select]);

  return (
    <div className="viewer">
      <SceneCanvas />
    </div>
  );
}
