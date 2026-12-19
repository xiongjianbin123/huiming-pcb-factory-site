import {processMotionKind} from '../three/processMotionTimeline.ts';
import type { Equipment } from '@/data/types';
import { getEquipmentReviewPose } from './equipmentCamera.ts';

/** Tour close-ups look over the adjacent SMT casing instead of through it. */
export function getTourEquipmentPose(eq: Equipment) {
 const pose=getEquipmentReviewPose(eq,'line');
 if(eq.factoryPlacement==='pending')return pose;
 const [width,height]=eq.sizeM;
 if(width>.8||height>.45){
  pose.position[1]=eq.position[1]+Math.max(width>3&&height>=1?4.2:3.2,height+1.5);
  pose.target[1]=eq.position[1]+Math.max(.4,height*.4)+(processMotionKind(eq.visualModelId??eq.id)?.3:0);
 }
 return pose;
}

/** Project the subject into the unobstructed canvas above the actual subtitle. */
export function tourViewHeight(canvasHeight:number,panelTop:number){
 return Math.max(1,Math.min(canvasHeight,panelTop-12));
}

/** Lift long transfers smoothly, retaining exact station poses at both ends. */
export function tourTravelLift(distance:number,progress:number){
 if(distance<=6||progress<=0||progress>=1)return 0;
 return Math.sin(Math.PI*progress)**2*Math.min(5,distance*.15);
}
