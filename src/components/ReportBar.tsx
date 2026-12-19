import { useAppStore } from '@/store/appStore';
import { TOUR_STOPS } from '@/showroom/content';

// 自由探索模式下的工艺快捷导航。
export function ReportBar() {
  const mode = useAppStore((s) => s.mode);
  const entranceOpen = useAppStore((s) => s.entranceOpen);
  const governmentOpen = useAppStore((s) => s.governmentOpen);
  const tourActive = useAppStore((s) => s.tourActive);
  const startTour = useAppStore((s) => s.startTour);
  const goToTourStop = useAppStore((s) => s.goToTourStop);

  if (mode !== 'display' || entranceOpen || governmentOpen || tourActive) return null;

  return (
    <div className="report-bar" role="region" aria-label="工艺流程">
      <span className="report-label">完整工艺</span>
      {TOUR_STOPS.map((stop, index) => (
        <button
          key={stop.id}
          className="step-btn"
          onClick={() => {
            startTour();
            goToTourStop(index);
          }}
        >
          <span className="step-idx">{stop.order}</span>
          <span>{stop.name}</span>
        </button>
      ))}
    </div>
  );
}
