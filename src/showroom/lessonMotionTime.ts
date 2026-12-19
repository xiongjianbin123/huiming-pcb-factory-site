import type {ProcessKind} from './processLearning.ts';
import {lessonFrame} from './processLearning.ts';
import {processFrame,type ProcessMotionKind} from '../three/processMotionTimeline.ts';
/** Fit the same mechanism to the existing 3 x 4-second learning chapters. */
export function lessonMotionTime(kind:ProcessKind,seconds:number){
 const map:Partial<Record<ProcessKind,ProcessMotionKind>>={load:'loader',print:'print',place:'place',wave:'wave',reflow:'reflow',aoi:'inspection',spi:'inspection',ict:'ict'};
 const motion=map[kind];if(!motion)return null;
 const frame=lessonFrame(seconds),boundaries=kind==='wave'||kind==='reflow'?[0,.5,.75,1]:[0,1/3,2/3,1];
 const cycle=boundaries[frame.stage]+(boundaries[frame.stage+1]-boundaries[frame.stage])*frame.local;
 return {kind:motion,seconds:cycle*processFrame(motion,0).cycleSeconds};
}
