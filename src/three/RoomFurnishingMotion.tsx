import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRoomOperationStore } from '@/store/roomOperationStore';

export function RoomFurnishingMotion({ shell }: { shell: THREE.Group }) {
  const parts = useMemo(() => {
    const fans: THREE.Object3D[] = [];
    shell.traverse(o => { if (o.userData.visualRole === 'air-fan') fans.push(o); });
    return { fans, door: shell.getObjectByName('changing-locker-door'), indicator: shell.getObjectByName('air-shower-indicator') as THREE.Mesh, air: shell.getObjectByName('air-shower-flow') as THREE.Points };
  },[shell]);
  useFrame((_,delta) => {
    const store=useRoomOperationStore.getState();store.advance(delta);
    const s=useRoomOperationStore.getState().operation;
    if(parts.door) parts.door.rotation.y=-s.doorAngle;
    parts.fans.forEach(fan=>{ fan.rotation.y=s.phase*12; });
    if(parts.indicator) {
      const m=parts.indicator.material as THREE.MeshStandardMaterial;
      const color=s.status==='running'?'#39cb84':s.status==='fault'?'#e34235':s.status==='complete'?'#4ab8dc':'#dba744';
      m.color.set(color);m.emissive.set(color);
    }
    if(parts.air) {
      parts.air.visible=s.status==='running';
      const pos=parts.air.geometry.getAttribute('position');
      for(let i=0;i<pos.count;i++) {
        const side=i%2===0?-1:1,travel=(s.phase*1.8+Math.floor(i/12)/3)%1;
        pos.setXYZ(i,side*(.62-travel*.5),.6+(Math.floor(i/2)%3)*.5,(Math.floor(i/6)%2===0?-.48:.48)+Math.sin(s.phase*4+i)*.015);
      }
      pos.needsUpdate=true;
    }
  });
  return null;
}
