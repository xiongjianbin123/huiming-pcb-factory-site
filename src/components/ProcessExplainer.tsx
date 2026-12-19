import {useMemo} from 'react';
import {buildProcessMotion,updateProcessMotion,disposeProcessMotion} from '@/three/machineProcessMotion';
import {lessonMotionTime} from '@/showroom/lessonMotionTime';
import {createWaveSurface,updateWaveSurface} from '@/three/waveSurface';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PROCESS_LESSONS, lessonFrame, type ProcessKind } from '@/showroom/processLearning';
import { useAppStore } from '@/store/appStore';
import './process-explainer.css';

function Board({kind}:{kind:ProcessKind}) {
 return <group><mesh><boxGeometry args={[2.5,.08,1.3]}/><meshStandardMaterial color="#236c5d" roughness={.45}/></mesh>
 {Array.from({length:8},(_,i)=><group key={i} position={[-1.02+(i%4)*.68,.06,-.36+Math.floor(i/4)*.68]}>
  <mesh><boxGeometry args={[.32,.018,.22]}/><meshStandardMaterial color="#d5bd78" metalness={.7} roughness={.25}/></mesh>
  {!['print','spi','load'].includes(kind)&&<mesh name={`lesson-component:${i}`} position={[0,.095,0]}><boxGeometry args={[.24,.17,.16]}/><meshStandardMaterial color="#293941"/></mesh>}
 </group>)}
 {kind==='wave'&&Array.from({length:8},(_,i)=><mesh key={`lead-${i}`} position={[-.9+(i%4)*.6,-.12,-.33+Math.floor(i/4)*.66]}><cylinderGeometry args={[.018,.018,.25,8]}/><meshStandardMaterial color="#b7c8ca" metalness={.75}/></mesh>)}
 {[-.46,-.14,.18,.5].map(z=><mesh key={z} position={[0,.053,z]}><boxGeometry args={[2.1,.007,.014]}/><meshStandardMaterial color="#beab6f" metalness={.65}/></mesh>)}
 </group>;
}
function Demonstration({kind,paused,reduced,onTick}:{kind:ProcessKind;paused:boolean;reduced:boolean;onTick:(time:number)=>void}) {
 const surface=useMemo(()=>createWaveSurface(.9,1.4),[]);
 useEffect(()=>()=>{surface.geometry.dispose();(surface.material as THREE.Material).dispose();},[surface]);
 const pcb=useRef<THREE.Group>(null), tool=useRef<THREE.Group>(null), wave=useRef<THREE.Group>(null);
 const signal=useRef<THREE.Mesh>(null), response=useRef<THREE.Mesh>(null);
 const elapsed=useRef(0), lastTick=useRef(-1);
 useFrame((_,dt)=>{
  if(!paused&&!reduced)elapsed.current+=Math.min(dt,.1);
  const f=lessonFrame(elapsed.current), t=f.elapsed;
  if(kind==='wave')updateWaveSurface(surface,t);
  if(pcb.current){pcb.current.position.set(0,.65,0);pcb.current.rotation.set(0,0,0);
   if(kind==='place')pcb.current.traverse(o=>{if(o.name.startsWith('lesson-component:'))o.visible=Number(o.name.split(':')[1])<=Math.floor(t/1.5);});
   if(kind==='load'){pcb.current.position.x=t<4?-1.6:t<8?-1.6+(t-4)*.4:(t-8)*.48;pcb.current.position.y=t<4?.35+t*.075:.65;}
   if(kind==='wave'||kind==='reflow')pcb.current.position.x=(f.progress-.5)*5;
  }
  if(tool.current){tool.current.position.set(0,1.65,0);
   if(kind==='print'){tool.current.position.x=Math.sin(f.progress*Math.PI*2)*1;tool.current.position.y=.82;}
   if(['spi','aoi'].includes(kind)){tool.current.position.x=Math.sin(t*1.1)*1;tool.current.position.y=1.2;}
   if(kind==='place'){tool.current.position.x=Math.sin(t)*.9;tool.current.position.y=1.15-Math.pow(Math.max(0,Math.cos(t*2)),8)*.3;}
   if(kind==='ict'){tool.current.position.y=t<4?1.6:t<8?.95:1.5;}
   if(kind==='dip'){tool.current.position.y=t<4?1.65:t<8?1.65-(t-4)*.2:.85;}
   if(kind==='solder'){tool.current.position.x=.65;tool.current.position.y=.93+Math.max(0,Math.sin(t*1.4))*.55;}
  }
  if(signal.current)signal.current.position.x=.8+(t%2)/2*1.2;
  if(response.current)response.current.scale.y=.45+.55*Math.abs(Math.sin(t*2));
  if(wave.current)wave.current.children.forEach((part,i)=>{part.scale.y=1+Math.sin(t*5+i)*.18;});
  const tick=Math.floor(t*8);if(tick!==lastTick.current){lastTick.current=tick;onTick(t);}
 });
 return <group>
 <mesh position={[0,.26,0]}><boxGeometry args={[6,.15,2.1]}/><meshStandardMaterial color="#cfddd9" metalness={.3}/></mesh>
 {[-.85,.85].map(z=><mesh key={z} position={[0,.53,z]}><boxGeometry args={[6,.1,.08]}/><meshStandardMaterial color="#6b8585" metalness={.6}/></mesh>)}
 <group ref={pcb} position={[0,.65,0]}><Board kind={kind}/></group>
 {kind==='load'&&<group position={[-2,.45,0]}>{Array.from({length:6},(_,i)=><mesh key={i} position={[0,i*.13,0]}><boxGeometry args={[1.2,.035,1.15]}/><meshStandardMaterial color={i%2?'#408477':'#2e655b'}/></mesh>)}</group>}
 <group ref={tool}>
 {kind==='print'&&<mesh><boxGeometry args={[.14,.18,1.45]}/><meshStandardMaterial color="#c57c40" metalness={.6}/></mesh>}
 {['spi','aoi','place'].includes(kind)&&<><mesh><boxGeometry args={[.45,.35,.45]}/><meshStandardMaterial color="#334e59" metalness={.4}/></mesh><mesh position={[0,-.24,0]}><cylinderGeometry args={[.08,.06,.14,16]}/><meshStandardMaterial color="#98c2c0" emissive="#339f91" emissiveIntensity={.4}/></mesh>{kind!=='place'&&<mesh position={[0,-.47,0]} rotation={[Math.PI/2,0,0]}><planeGeometry args={[.025,1.25]}/><meshBasicMaterial color="#4ddac4" transparent opacity={.7} side={THREE.DoubleSide}/></mesh>}</>}
 {kind==='ict'&&<><mesh><boxGeometry args={[2.3,.12,1.2]}/><meshStandardMaterial color="#476974"/></mesh>{Array.from({length:12},(_,i)=><mesh key={i} position={[-.9+(i%4)*.6,-.12,-.4+Math.floor(i/4)*.4]}><cylinderGeometry args={[.022,.014,.24,8]}/><meshStandardMaterial color="#dec18b" metalness={.8}/></mesh>)}</>}
 {kind==='dip'&&<><mesh><boxGeometry args={[.65,.35,.38]}/><meshStandardMaterial color="#ce8f52"/></mesh>{[-.2,.2].map(x=><mesh key={x} position={[x,-.28,0]}><cylinderGeometry args={[.025,.025,.35,8]}/><meshStandardMaterial color="#becbd0" metalness={.8}/></mesh>)}</>}
 {kind==='solder'&&<mesh rotation={[0,0,-.55]}><cylinderGeometry args={[.035,.11,.65,16]}/><meshStandardMaterial color="#aa7043" metalness={.7}/></mesh>}
 </group>
 {kind==='wave'&&<group ref={wave} position={[.35,.51,0]}><primitive object={surface}/></group>}
 {kind==='wave'&&<><mesh position={[-1.9,.4,0]}><boxGeometry args={[.7,.15,1.4]}/><meshStandardMaterial color="#6dab94"/></mesh><mesh position={[-.85,.4,0]}><boxGeometry args={[1,.15,1.4]}/><meshStandardMaterial color="#d5a570" emissive="#9b622d" emissiveIntensity={.25}/></mesh></>}
 {kind==='reflow'&&[-1.8,0,1.8].map((x,i)=><mesh key={x} position={[x,1.1,-.85]}><boxGeometry args={[1.65,1.5,.15]}/><meshStandardMaterial color={['#e1b774','#dd7652','#67abb3'][i]} transparent opacity={.5}/></mesh>)}
 {kind==='fct'&&<group position={[2,1.05,-.4]}><mesh><boxGeometry args={[1,.8,.1]}/><meshStandardMaterial color="#294b55"/></mesh><mesh position={[0,0,.065]}><planeGeometry args={[.8,.5]}/><meshBasicMaterial color="#264b45"/></mesh><mesh ref={response} position={[0,0,.075]}><planeGeometry args={[.7,.36]}/><meshBasicMaterial color="#4bc4a4"/></mesh></group>}
 {kind==='fct'&&<><mesh position={[1.5,.85,0]}><boxGeometry args={[1.5,.025,.025]}/><meshStandardMaterial color="#84b3a8"/></mesh><mesh ref={signal} position={[1,.85,0]}><sphereGeometry args={[.07,12,12]}/><meshBasicMaterial color="#d9aa6e"/></mesh></>}
 </group>;
}
/** The close-up and factory share mechanisms instead of presenting different motions. */
function LinkedDemonstration({kind,paused,onTick}:{kind:ProcessKind;paused:boolean;onTick:(time:number)=>void}) {
 const size=useMemo(()=>[1.7,.3,1.4] as const,[]),elapsed=useRef(0),last=useRef(-1);
 const mapping=lessonMotionTime(kind,0);
 const motionKind=mapping?.kind;
 const group=useMemo(()=>motionKind?buildProcessMotion(motionKind,size):null,[motionKind,size]);
 useEffect(()=>()=>{if(group)disposeProcessMotion(group);},[group]);
 useFrame((_,dt)=>{
  if(!group)return;
  if(!paused)elapsed.current+=Math.min(dt,.1);
  const mapping=lessonMotionTime(kind,elapsed.current);
  if(mapping)updateProcessMotion(group,mapping.kind,mapping.seconds,size);
  const tick=Math.floor(elapsed.current*8);if(tick!==last.current){last.current=tick;onTick(elapsed.current%12);}
 });
 if(!group)return <Demonstration kind={kind} paused={paused} reduced={false} onTick={onTick}/>;
 return <group position={[0,-.55,0]}><primitive object={group}/></group>;
}
export function ProcessExplainer() {
 const id=useAppStore(s=>s.processLessonId),close=useAppStore(s=>s.closeProcessLesson);
 const [paused,setPaused]=useState(false),[time,setTime]=useState(0),[replay,setReplay]=useState(0);
 const dialog=useRef<HTMLDivElement>(null);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lesson=id?PROCESS_LESSONS[id]:null,frame=lessonFrame(time);
 useEffect(()=>{
  if(!id)return;setTime(0);setPaused(reduced);setReplay(0);
  const previous=document.activeElement as HTMLElement|null;dialog.current?.focus();
  function keys(e:KeyboardEvent){if(e.key==='Escape')close();if(e.key==='Tab'&&dialog.current){const nodes=[...dialog.current.querySelectorAll<HTMLButtonElement>('button')];const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}
  window.addEventListener('keydown',keys);return()=>{window.removeEventListener('keydown',keys);previous?.focus();};
 },[id,close,reduced]);
 if(!lesson)return null;
 return <div className="process-scrim" onClick={e=>{if(e.target===e.currentTarget)close();}}>
 <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="process-lesson-title" className="process-dialog">
 <header><div><span className="process-eyebrow">PROCESS INSIGHT · 12 秒原理演示</span><h2 id="process-lesson-title">{lesson.title}</h2></div><button onClick={close} aria-label="关闭工序讲解">✕</button></header>
 <p className="process-summary">{lesson.summary}</p>
 <div className="process-canvas" aria-label={`${lesson.title}三维动作示意`}><Canvas camera={{position:lesson.kind==='wave'?[1.6,.8,1.6]:lessonMotionTime(lesson.kind,0)?[1.6,1.3,1.6]:[4,3,4],fov:window.innerWidth<600?48:38}} dpr={[1,1.5]}><color attach="background" args={['#eaf1ef']}/><ambientLight intensity={1.8}/><directionalLight position={[3,7,4]} intensity={2.6}/><Suspense fallback={null}><LinkedDemonstration key={`${id}-${replay}`} kind={lesson.kind} paused={paused} onTick={setTime}/></Suspense></Canvas><span className="process-visual-label">{lesson.stages[frame.stage]}</span></div>
 <div className="process-timeline" role="progressbar" aria-label="工序演示进度" aria-valuemin={0} aria-valuemax={12} aria-valuenow={Math.round(time*10)/10}><span style={{width:`${frame.progress*100}%`}}/></div>
 <ol className="process-stage-list">{lesson.stages.map((stage,i)=><li key={stage} className={i===frame.stage?'is-active':''}><b>{i+1}</b><strong>{stage}</strong><span>{lesson.points[i]}</span></li>)}</ol>
 <footer><span>原理动画 · 实际操作遵循确认的 SOP</span><div><button onClick={()=>setPaused(!paused)}>{paused?'▶ 播放':'Ⅱ 暂停'}</button><button onClick={()=>{setReplay(x=>x+1);setTime(0);setPaused(false);}}>↺ 重播</button></div></footer>
 </div></div>;
}
