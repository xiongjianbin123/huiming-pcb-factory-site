import { RoomControls } from './RoomControls';
import { useRoomOperationStore } from '@/store/roomOperationStore';
import { useState } from 'react';
import { getSmtLines } from '@/data/secondSmtLine';
import { useWalkStore } from '@/store/walkStore';
import { useAppStore } from '@/store/appStore';
import { useSimulationStore } from '@/store/simulationStore';
import './production-controls.css';

export function ProductionControls() {
  const [line, setLine] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const walkActive = useWalkStore(s => s.active);
  const equipment = useAppStore(s => s.equipment);
  const command = useSimulationStore(s => s.command);
  const speed = useSimulationStore(s => s.speed);
  const setSpeed = useSimulationStore(s => s.setSpeed);
  const summary = useSimulationStore(s => {
    const values = Object.values(s.machines);
    return `${values.filter(m => m.status === 'running' && !m.blocked).length}|${values.filter(m => m.blocked).length}|${values.filter(m => m.status === 'fault').length}`;
  });
  if (walkActive) return null;
  const [running, blocked, faults] = summary.split('|');
  const lines = getSmtLines(equipment);
  const productionIds = line === 'all' ? equipment.filter(eq => eq.category === 'production').map(eq => eq.id) : lines[Number(line)];
  const allIds = equipment.map(eq => eq.id);
  if (!expanded) {
    return (
      <section className="production-controls is-collapsed" aria-label="生产仿真控制">
        <button
          type="button"
          className="production-collapse-pill"
          onClick={() => setExpanded(true)}
          aria-expanded={false}
        >
          <span className="production-live-dot" data-running={Number(running) > 0 ? '1' : '0'} />
          <strong>生产仿真</strong>
          <span className="production-pill-stat">运行 {running} · 等待 {blocked}</span>
          <span className="production-pill-chevron">▾</span>
        </button>
      </section>
    );
  }
  return <section className="production-controls" aria-label="生产仿真控制">
    <div className="production-control-heading">
      <strong>生产仿真</strong>
      <span role="status">运行 {running} · 等待 {blocked} · 急停 {faults}</span>
      <button type="button" className="production-minimize-btn" onClick={() => setExpanded(false)} aria-label="收起生产仿真面板">收起 ▴</button>
    </div>
    <div className="production-actions">
      <select aria-label="选择生产线" value={line} onChange={e => setLine(e.target.value)}>
        <option value="all">全部生产设备</option><option value="0">SMT 1</option><option value="1">SMT 2</option>
      </select>
      <button onClick={() => {
        useWalkStore.getState().exit();
        useAppStore.getState().clearSceneFilters();
        useAppStore.getState().flyTo({position:[35,11,12],target:[35,1,-4],shellCutaway:true});
      }}>查看双线</button>
      <button className="production-start" onClick={() => command(productionIds, 'start')}>启动生产线</button>
      <button onClick={() => command(productionIds, 'pause')}>暂停生产线</button>
      <button className="production-emergency" onClick={() => { command(allIds, 'emergency'); useRoomOperationStore.getState().command('emergency'); }}>全厂急停</button>
      <button onClick={() => { command(allIds, 'reset'); useRoomOperationStore.getState().command('reset'); }}>复位 / 上电</button>
      <label>演示速度 <select aria-label="演示速度" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        <option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
      </select></label>
    </div>
    <RoomControls />
    <small>点击设备可单独操作 · 动作与节拍为仿真演示</small>
  </section>;
}

export function MachineControls({ id }: { id: string }) {
  const command = useSimulationStore(s => s.command);
  const status = useSimulationStore(s => s.machines[id]?.status ?? 'idle');
  const blocked = useSimulationStore(s => s.machines[id]?.blocked ?? false);
  const label = blocked ? '等待下游' : { running: '运行中', idle: '待机', fault: '急停锁定', offline: '已断电' }[status];
  return <section className="card-section machine-controls" aria-label="设备仿真操作">
    <div className="production-control-heading"><h3>设备仿真操作</h3><span role="status">{label}</span></div>
    <div className="production-actions">
      <button onClick={() => command([id], 'start')} disabled={status !== 'idle'}>启动设备</button>
      <button onClick={() => command([id], 'pause')} disabled={status !== 'running'}>暂停设备</button>
      <button onClick={() => command([id], 'power-off')} disabled={status === 'offline'}>设备断电</button>
      <button onClick={() => command([id], 'reset')} disabled={status !== 'fault' && status !== 'offline'}>复位 / 上电</button>
      <button className="production-emergency" onClick={() => command([id], 'emergency')}>设备急停</button>
    </div>
    {status === 'fault' && <small>急停已锁定；复位后再手动启动。</small>}
    {blocked && <small>下游设备未运行，当前工件输送已暂停。</small>}
  </section>;
}
