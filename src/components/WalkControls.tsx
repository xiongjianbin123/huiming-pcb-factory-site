import { useWalkStore } from '@/store/walkStore';
import './WalkControls.css';

export function WalkControls() {
  const { active, message, enter, exit, setMovement, clearMovement } = useWalkStore();
  return <section className="walk-controls" aria-label="厂内漫游">
    <button className="walk-toggle" onClick={() => active ? exit() : enter()}>{active ? '退出漫游' : '进入厂内漫游'}</button>
    {active && <>
      <p>WASD / 方向键移动 · 拖动画面转向 · Shift 加速 · Esc 退出</p>
      <div className="walk-pad" aria-label="触屏行走控制">
        {([['forward','↑'],['left','←'],['back','↓'],['right','→']] as const).map(([key,label]) =>
          <button key={key} aria-label={{forward:'前进',back:'后退',left:'左移',right:'右移'}[key]}
            onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setMovement(key,true); }}
            onPointerUp={clearMovement} onPointerCancel={clearMovement} onLostPointerCapture={clearMovement}>{label}</button>)}
      </div>
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}
