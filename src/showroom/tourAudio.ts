import { getTourStop } from './content.ts';
/** One reusable player keeps autoplay authorization and exact playhead across React renders. */
class TourAudio {
 audio: HTMLAudioElement | null = null;
 index = -1;
 state: 'idle'|'loading'|'playing'|'ended'|'unavailable' = 'idle';
 muted = false;
 elapsedSeconds = 0;
 get seconds(){return this.state==='playing'||this.state==='ended'?this.audio?.currentTime??this.elapsedSeconds:this.elapsedSeconds;}
 select(index:number) {
  if(this.index===index&&this.audio)return;
  this.audio?.pause();this.index=index;this.elapsedSeconds=0;
  const stop=getTourStop(index);
  this.audio=new Audio(`${(import.meta.env?.BASE_URL??'/')}audio/tour/${stop.id}.mp3`);
  this.audio.preload='auto';this.audio.muted=this.muted;this.state='loading';
  const current=this.audio;
  current.onended=()=>{if(this.audio===current)this.state='ended';};
  current.onerror=()=>{if(this.audio===current)this.state='unavailable';};
 }
 play() {
  if(!this.audio||this.state==='ended'||this.state==='unavailable')return;
  const current=this.audio;
  void current.play().then(()=>{if(this.audio===current)this.state='playing';}).catch(()=>{if(this.audio===current)this.state='unavailable';});
 }
 start(index=0){this.stop();this.select(index);this.play();}
 pause(){this.audio?.pause();}
 mute(){this.muted=!this.muted;if(this.audio)this.audio.muted=this.muted;}
 retry(){const index=this.index;this.stop();this.select(index);this.play();}
 stop(){this.audio?.pause();if(this.audio){this.audio.onended=null;this.audio.onerror=null;}this.audio=null;this.index=-1;this.state='idle';this.elapsedSeconds=0;}
}
export const tourAudio = new TourAudio();
