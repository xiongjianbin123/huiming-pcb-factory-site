import { useEffect, useRef, useState } from 'react';
import { TOUR_STOPS, getTourStop } from '@/showroom/content';
import { getZoneReviewPose } from '@/showroom/equipmentCamera';
import { getTourEquipmentPose } from '@/showroom/tourCamera';
import { tourAudio } from '@/showroom/tourAudio';
import {processMotionKind,processFrame,PROCESS_STAGES} from '@/three/processMotionTimeline';
import { useAppStore } from '@/store/appStore';
import { useSimulationStore } from '@/store/simulationStore';

export function GuidedTour() {
 const active=useAppStore(s=>s.tourActive), index=useAppStore(s=>s.tourIndex), paused=useAppStore(s=>s.tourPaused);
 const [elapsed,setElapsed]=useState(0),[voiceState,setVoiceState]=useState(tourAudio.state),[muted,setMuted]=useState(tourAudio.muted),[completed,setCompleted]=useState(false);
 const [retryKey,setRetryKey]=useState(0);
 const elapsedRef=useRef(0),stepRef=useRef(-1),track=useRef<HTMLDivElement>(null);
 const running=useSimulationStore(s=>Object.values(s.machines).filter(m=>m.status==='running').length);
 const stop=getTourStop(index), store=useAppStore();
 useEffect(()=>{
  if(!active){tourAudio.stop();stepRef.current=-1;return;}
  const state=useAppStore.getState();
  const eq=state.equipment.find(e=>e.id===stop.equipmentId&&e.factoryPlacement!=='pending');
  const zone=state.zones.find(z=>z.id===stop.zoneId);
  const camera=zone?.category==='support'?zone.cameraPreset:zone?.category==='lab'?getZoneReviewPose(zone,state.equipment):eq?getTourEquipmentPose(eq):zone?.cameraPreset??stop.camera;
  state.select(null); // Keep the whole line visible; no equipment-card obstruction during narration.
  state.setSopStep(null);
  state.flyTo({...camera,shellCutaway:true});
  if(stepRef.current!==index){stepRef.current=index;elapsedRef.current=0;setElapsed(0);setCompleted(false);tourAudio.select(index);}
  track.current?.querySelector<HTMLButtonElement>('[aria-current="step"]')?.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});
 },[active,index,stop]);
 useEffect(()=>{
  if(!active)return;
  if(paused)tourAudio.pause();else if(!document.hidden)tourAudio.play();
  let previous=performance.now(), advanced=false,loadingSeconds=0;
  const tick=()=>{
   const now=performance.now(),dt=(now-previous)/1000;previous=now;
   setVoiceState(tourAudio.state);
   if(paused||document.hidden||advanced)return;
   if(tourAudio.state==='playing'||tourAudio.state==='ended')elapsedRef.current=tourAudio.audio?.currentTime??elapsedRef.current;
   else if(tourAudio.state==='unavailable')elapsedRef.current+=Math.min(dt,.5);
   else {loadingSeconds+=Math.min(dt,.5);if(loadingSeconds>8)tourAudio.state='unavailable';}
   tourAudio.elapsedSeconds=elapsedRef.current;
   setElapsed(elapsedRef.current);
   const ended=tourAudio.state==='ended'||(tourAudio.state==='unavailable'&&elapsedRef.current>=stop.durationSeconds);
   if(ended){advanced=true;transition=window.setTimeout(()=>{
    if(document.hidden){advanced=false;return;}
    if(index<TOUR_STOPS.length-1)useAppStore.getState().goToTourStop(index+1);
    else {useAppStore.getState().pauseTour();setCompleted(true);}
   },1100);}
  };
  let transition:number|undefined;
  const timer=window.setInterval(tick,150);
  const visibility=()=>{previous=performance.now();if(document.hidden)tourAudio.pause();else if(!paused)tourAudio.play();};
  document.addEventListener('visibilitychange',visibility);
  return()=>{window.clearInterval(timer);window.clearTimeout(transition);document.removeEventListener('visibilitychange',visibility);};
 },[active,index,paused,stop.durationSeconds,retryKey]);
 useEffect(()=>()=>tourAudio.stop(),[]);
 if(!active)return null;
 const duration=tourAudio.audio?.duration;
 const total=Number.isFinite(duration)?duration!:stop.durationSeconds;
 const progress=Math.min(1,elapsed/Math.max(1,total));
 const motionEquipment=store.equipment.find(e=>e.id===stop.equipmentId&&e.factoryPlacement!=='pending');
 const motionKind=motionEquipment?processMotionKind(motionEquipment.visualModelId??motionEquipment.id):null;
 const motionFrame=motionKind?processFrame(motionKind,elapsed):null;
 const lesson=stop.sopOrder?store.sops.find(s=>s.order===stop.sopOrder):null;
 return <section className="guided-tour" aria-label="全区域语音导览">
 <div className="tour-status"><span>全区域导览 · {TOUR_STOPS.length} 站</span><span>{running} 台设备演示运行</span><span>空中引导线 · 工件流转示意</span><span>{completed?'全程导览完成':voiceState==='unavailable'?'旁白暂不可用 · 字幕导览':paused?'讲解已暂停':muted?'静音导览':'温柔女教师 · 语音讲解'}</span></div>
 <div className="tour-copy"><div className="tour-counter">{String(stop.order).padStart(2,'0')}<span> / {TOUR_STOPS.length}</span></div><div><div className="tour-kicker">{stop.kicker}</div><h2>{stop.name}</h2><p>{stop.narration}</p></div></div>
 {motionKind&&motionFrame&&<div className="tour-motion-cues" aria-label="设备原理演示阶段"><span className="tour-motion-label">上方原理示意 · 动作循环</span>{PROCESS_STAGES[motionKind].map((label,i)=><span key={label} className={i===motionFrame.stage?'is-active':''} aria-current={i===motionFrame.stage?'step':undefined}><b>{i+1}</b>{label}</span>)}<time>{elapsed.toFixed(1)} / {total.toFixed(1)} s</time></div>}
 <div className="tour-controls">
 <button onClick={()=>store.goToTourStop(index-1)} disabled={index===0}>← 上一站</button>
 <button className="tour-pause" onClick={completed?store.startTour:paused?store.resumeTour:store.pauseTour}>{completed?'↺ 重新导览':paused?'▶ 继续':'Ⅱ 暂停'}</button>
 <button onClick={()=>store.goToTourStop(index+1)} disabled={index===TOUR_STOPS.length-1}>下一站 →</button>
 <button onClick={()=>{tourAudio.mute();setMuted(tourAudio.muted);}} aria-pressed={muted}>{muted?'开启声音':'静音'}</button>
 {voiceState==='unavailable'&&<button onClick={()=>{elapsedRef.current=0;setElapsed(0);tourAudio.retry();setRetryKey(n=>n+1);}}>重试语音</button>}
 {lesson&&<button onClick={()=>{store.pauseTour();store.openProcessLesson(lesson.id);}}>工序动画</button>}
 <button className="tour-exit" onClick={store.endTour}>结束导览</button>
 </div>
 <div className="tour-progress" data-playing={!paused && !completed ? '1' : '0'} role="progressbar" aria-label="本站讲解进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}><span style={{width:`${progress*100}%`}}/></div>
 <div className="tour-track" ref={track}>{TOUR_STOPS.map((item,i)=><button key={item.id} className={i===index?'is-active':i<index?'is-done':''} onClick={()=>store.goToTourStop(i)} aria-current={i===index?'step':undefined} aria-label={`第 ${item.order} 站：${item.name}`}><span>{item.order}</span><small>{item.name}</small></button>)}</div>
 </section>;
}
