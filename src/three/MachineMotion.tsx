import { useAppStore } from '@/store/appStore';
import { getTourStop } from '@/showroom/content';
import {tourAudio} from '@/showroom/tourAudio';
import {processMotionKind,processPlaybackPhase} from './processMotionTimeline';
import { Html } from '@react-three/drei';
import { buildProcessMotion, updateProcessMotion, disposeProcessMotion, type ProcessMotionKind } from './machineProcessMotion';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Equipment } from '@/data/types';
import { useSimulationStore } from '@/store/simulationStore';
import { getEquipmentArchetype } from './equipmentArchetypes';
import { buildMachineWorkpieces, workpiecePlacement } from './machineWorkpieces';
import { machineMotionPose } from './machineMotionPhase';

type MovingPart = { object: THREE.Object3D; role: string; position: THREE.Vector3; rotation: THREE.Euler };

/** Mount inside the equipment's positioned group, alongside its procedural primitive. */
export function MachineMotion({ eq }: { eq: Equipment }) {
  const guide = useAppStore(s => s.tourActive && getTourStop(s.tourIndex).equipmentId === eq.id);
  const archetype = getEquipmentArchetype(eq);
  const kind = archetype === 'transfer-conveyor' ? 'conveyor' : archetype === 'packing-machine' ? 'packing' : null;
  const modelId=eq.visualModelId??eq.id;
  const processKind:ProcessMotionKind|null=processMotionKind(modelId);
  const motionPhase=useRef(0);
  const process=useMemo(()=>processKind?buildProcessMotion(processKind,eq.sizeM):null,[processKind,eq]);
  const workpieces = useMemo(() => kind ? buildMachineWorkpieces(kind, eq.sizeM) : null, [kind, eq]);
  useLayoutEffect(() => () => {
    for(const resource of [workpieces,process])if(resource)disposeProcessMotion(resource);
  }, [workpieces,process]);
  const anchor = useRef<THREE.Group>(null);
  const parts = useRef<MovingPart[]>([]);
  const lights = useRef<THREE.Mesh[]>([]);
  const indicators = useRef<THREE.Mesh[]>([]);
  useLayoutEffect(() => {
    const root = anchor.current?.parent;
    if (!root) return;
    const moving: MovingPart[] = [];
    const foundLights = new Set<THREE.Mesh>();
    const foundIndicators = new Set<THREE.Mesh>();
    root.traverse(object => {
      if (Array.isArray(object.userData.statusLights)) {
        for (const light of object.userData.statusLights) foundLights.add(light);
      }
      if (object instanceof THREE.Mesh && object.userData.isScreenDisplay) foundIndicators.add(object);
      const role = object.userData.visualRole as string;
      if (['ys12-moving-head', 'ys12-feeder-reel', 'spi-camera-optics', 'aoi-camera-optics', 'process-moving-board', 'classic-squeegee-blade', 'classic-gantry-carriage'].includes(role)) {
        moving.push({ object, role, position: object.position.clone(), rotation: object.rotation.clone() });
      }
    });
    parts.current = moving;
    lights.current = [...foundLights];
    indicators.current = [...foundIndicators];
    return () => {
      for (const part of moving) { part.object.position.copy(part.position); part.object.rotation.copy(part.rotation); }
      parts.current = [];
      lights.current = [];
      indicators.current = [];
    };
  }, [eq]);

  useFrame(() => {
    const machine = useSimulationStore.getState().machines[eq.id];
    if (!machine) return;
    const tour=useAppStore.getState();
    const narrated=tour.tourActive&&getTourStop(tour.tourIndex).equipmentId===eq.id&&tourAudio.index===tour.tourIndex;
    motionPhase.current=processPlaybackPhase(motionPhase.current,machine.status==='running',machine.blocked,machine.phase,narrated?tourAudio.seconds:null);
    if(process&&processKind)updateProcessMotion(process,processKind,motionPhase.current,eq.sizeM);
    const pose = machineMotionPose(motionPhase.current);
    const [w, h] = eq.sizeM;
    for (const { object, role, position, rotation } of parts.current) {
      if (role === 'ys12-moving-head') {
        object.position.x = position.x + pose.headX * w * 0.16;
        object.position.y = position.y - pose.nozzleDrop * h * 0.025;
      } else if (role === 'ys12-feeder-reel') {
        // Cylinder local Y is the reel's axle; rotating Z would wobble the entire reel.
        object.rotation.copy(rotation);
        object.rotateY(pose.reelAngle);
      } else if (role === 'spi-camera-optics' || role === 'aoi-camera-optics') {
        object.position.x = position.x + pose.headX * w * 0.12;
      } else if (role === 'classic-squeegee-blade' || role === 'classic-gantry-carriage') {
        object.position.x = position.x + pose.headX * w * 0.075;
      } else if (role === 'process-moving-board') {
        object.position.x = pose.boardX * w;
        object.visible = pose.boardVisible;
      }
    }
    if (workpieces && kind) workpieces.children.forEach((item, index) => {
      const position = workpiecePlacement(kind, eq.sizeM, motionPhase.current, index);
      item.position.set(position.x, position.y, position.z);
    });
    const activeIndex = machine.status === 'fault' ? 0 : machine.status === 'idle' || machine.blocked ? 1 : machine.status === 'running' ? 2 : -1;
    lights.current.forEach((light, index) => {
      const material = light.material as THREE.MeshStandardMaterial;
      const active = index % 3 === activeIndex;
      material.emissiveIntensity = active ? 1.5 : 0.03;
    });
    for (const indicator of indicators.current) {
      const material = indicator.material as THREE.MeshStandardMaterial;
      const color = machine.blocked ? '#e4ac37' : machine.status === 'running' ? '#35b67b' : machine.status === 'fault' ? '#e04438' : machine.status === 'idle' ? '#e4ac37' : '#34434a';
      material.color.set(color);
      material.emissive.set(color);
      material.emissiveIntensity = machine.status === 'offline' ? 0 : 0.5;
    }
  });
  return <group ref={anchor} name={`machine-motion:${eq.id}`}>{workpieces && <primitive object={workpieces} />}{process&&<primitive object={process} visible={guide}/>}
    {processKind&&guide&&<Html zIndexRange={[10,0]} position={[0,eq.sizeM[1]+.72,0]} center style={{pointerEvents:'none',whiteSpace:'nowrap'}}><span style={{background:'#254b40e6',color:'#edf9f3',borderRadius:5,padding:'3px 7px',fontSize:10}}>设备上方 · 工艺原理示意</span></Html>}</group>;
}
