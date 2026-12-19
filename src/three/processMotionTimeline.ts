/** Educational cycles in seconds, never a measured machine recipe or throughput. */
export type ProcessMotionKind = 'loader'|'unloader'|'buffer'|'print'|'place'|'wave'|'reflow'|'inspection'|'ict';
export const PROCESS_STAGES:Record<ProcessMotionKind,readonly string[]> = {
 loader:['板架升降','单片推送','接驳输送'], unloader:['接收板件','收进板架','换层收板'], buffer:['接收缓存','等待接驳','继续输送'],
 print:['钢网对位','刮刀印刷','脱模出板'], place:['供料与吸取','识别与移动','落点与释放'],
 wave:['助焊喷雾','预热输送','板底接触波峰','出板冷却'], reflow:['预热','升温','回流','冷却'],
 inspection:['板件定位','光学扫描','疑点待复核'], ict:['夹具定位','探针接触','电气检查'],
};
export function processMotionKind(modelId:string):ProcessMotionKind|null {
 const kinds:Record<string,ProcessMotionKind>={'SZ-PROD-001':'loader','SZ-PROD-020':'buffer','SZ-PROD-021':'unloader','SZ-PROD-002':'print','SZ-PROD-004':'place','SZ-PROD-005':'place','SZ-PROD-007':'reflow','SZ-PROD-012':'wave','SZ-PROD-009':'inspection','SZ-PROD-019':'inspection','SZ-PROD-022':'inspection','SZ-PROD-036':'ict'};
 return kinds[modelId]??null;
}
const ease=(t:number)=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};
export function processFrame(kind:ProcessMotionKind,seconds:number) {
 const cycleSeconds=kind==='place'?6:kind==='print'?10:8;
 const cycle=((Math.max(0,Number.isFinite(seconds)?seconds:0)%cycleSeconds)/cycleSeconds);
 const count=PROCESS_STAGES[kind].length,stage=Math.min(count-1,Math.floor(cycle*count));
 return {cycle,stage,local:cycle*count-stage,label:PROCESS_STAGES[kind][stage],cycleSeconds};
}
export function processMotionPose(kind:ProcessMotionKind,seconds:number,size:readonly number[]) {
 const [w,h,d]=size,f=processFrame(kind,seconds),c=f.cycle;
 const elevated=h+(['loader','unloader'].includes(kind)?.55:.28);
 let x=(c-.5)*w*.96,y=elevated,z=0;
 // A PCB leaves its shelf only after the lift has reached the fixed conveyor height.
 const lift=ease(c/.33),push=ease((c-.33)/.55);
 if(kind==='loader'){x=-w*.22+push*w*.91;y=elevated-.22*(1-lift);}
 if(kind==='unloader'){x=w*(-.58+.36*ease(c/.38));y=elevated-.2*ease((c-.72)/.28);}
 if(kind==='buffer')x=w*(-.48+.36*ease(c/.28)+.6*ease((c-.68)/.32));
 if(['print','place','inspection','ict'].includes(kind))x=c<.12?w*(-.48+.48*ease(c/.12)):c>.9?w*.52*ease((c-.9)/.1):0;
 const bladeX=w*(-.26+.52*ease((c-1/3)*3));
 const stencilLift=.18*(1-ease(c*3))+.2*ease((c-2/3)*3);
 // Pick at feeder, raise, travel, lower, release and return; all segments meet exactly.
 const points=[[0,-.32,.29],[.12,-.32,.10],[.24,-.32,.29],[.33,-.32,.29],[.56,0,.29],[.67,0,.29],[.79,0,.08],[.86,0,.29],[1,-.32,.29]];
 let headX=-.32,headY=.29;
 for(let i=1;i<points.length;i++)if(c<=points[i][0]){const a=points[i-1],b=points[i],t=ease((c-a[0])/(b[0]-a[0]));headX=a[1]+(b[1]-a[1])*t;headY=a[2]+(b[2]-a[2])*t;break;}
 return {...f,boardX:x,boardY:y,boardZ:z,magazineY:kind==='unloader'?-.2*ease((c-.72)/.28):.22*lift,
  bladeX,stencilLift,headX:headX*w,headY:elevated+headY,held:c>=.12&&c<.79,placed:c>=.79,
  probeY:elevated+.22-.20*ease((c-.23)/.17)+.20*ease((c-.83)/.13),
  waveHeight:1+Math.sin(seconds*5)*.13,boardDepth:Math.min(d*.42,.65)};
}
/** Narrated mechanisms share the voice playhead; stopped or blocked hardware stays still. */
export function processPlaybackPhase(previous:number,running:boolean,blocked:boolean,machinePhase:number,narratedSeconds:number|null){
 return running&&!blocked?(narratedSeconds??machinePhase):previous;
}
