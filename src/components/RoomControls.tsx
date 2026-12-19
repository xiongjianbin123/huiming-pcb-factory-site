import { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { useWalkStore } from '@/store/walkStore';
import { useRoomOperationStore } from '@/store/roomOperationStore';

const rooms = [
  { name: '装配间', entry: { x: -5.15, z: -3.9, targetX: -5.15, targetZ: -7 }, position: [-1,6,1], target: [-5,.8,-3.85] },
  { name: '电子物料室', entry: { x: -4.7, z: -10.5, targetX: -7, targetZ: -11 }, position: [-.8,5,-6.5], target: [-5,1,-10.5] },
  { name: '更衣 / 风淋区', entry: { x: 41.6, z: 3.1, targetX: 43.4, targetZ: 4.6 }, position: [38,5,8.2], target: [42,1,4.5] },
] as const;
export function RoomControls() {
  const [room,setRoom]=useState('');
  const walking=useWalkStore(s=>s.active);
  const selectedRoom=rooms.find(r=>r.name===room);
  const status=useRoomOperationStore(s=>s.operation.status);
  const remaining=useRoomOperationStore(s=>Math.ceil(s.operation.remaining));
  const doorOpen=useRoomOperationStore(s=>s.operation.doorOpen);
  const command=useRoomOperationStore(s=>s.command);
  const toggleDoor=useRoomOperationStore(s=>s.toggleDoor);
  return <details className="room-controls">
    <summary>房间查看与操作</summary>
    <div className="production-actions room-shortcuts">
      {rooms.map(r=><button key={r.name} aria-pressed={room===r.name} onClick={()=>{
        setRoom(r.name);useWalkStore.getState().exit();
        const app=useAppStore.getState();app.clearSceneFilters();
        app.flyTo({position:[...r.position],target:[...r.target],shellCutaway:true});
      }}>{r.name}</button>)}
      {selectedRoom && !walking && <button onClick={()=>useWalkStore.getState().enter(selectedRoom.entry)}>进入此房间漫游</button>}
    </div>
    {room==='更衣 / 风淋区' && <div className="room-operation-panel">
      <div role="status" className="room-operation-status">风淋：{status==='running'?`吹淋中 · 剩余 ${remaining} 秒`:status==='fault'?'急停锁定':status==='complete'?'本次吹淋完成':'待机'} · 演示周期 15 秒</div>
      <div className="production-actions">
        <button onClick={toggleDoor} aria-pressed={doorOpen}>{doorOpen?'关闭示范衣柜':'打开示范衣柜'}</button>
        <button onClick={()=>command('start')} disabled={status==='running'||status==='fault'}>启动风淋</button>
        <button onClick={()=>command('stop')} disabled={status!=='running'}>停止风淋</button>
        <button className="production-emergency" onClick={()=>command('emergency')}>风淋急停</button>
        <button onClick={()=>command('reset')} disabled={status!=='fault'}>风淋复位</button>
      </div>
    </div>}
  </details>;
}
