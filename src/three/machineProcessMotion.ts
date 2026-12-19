import {createWaveSurface,updateWaveSurface} from './waveSurface.ts';
import {processMotionPose,type ProcessMotionKind} from './processMotionTimeline.ts';
import * as THREE from 'three';
export {processMotionPose,type ProcessMotionKind} from './processMotionTimeline.ts';

/** Exploded principle diagram mounted above the unchanged equipment casing. */
export function buildProcessMotion(kind:ProcessMotionKind,size:readonly number[]) {
 const [w,h,d]=size,g=new THREE.Group();g.name=`process-demonstration:${kind}`;
 const p=processMotionPose(kind,0,size),deck=kind==='loader'||kind==='unloader'?h+.55:h+.28;
 const bw=Math.min(w*.44,.58),bd=p.boardDepth;
 const box=(parent:THREE.Object3D,scale:number[],pos:number[],color:string,role:string)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(scale[0],scale[1],scale[2]),new THREE.MeshStandardMaterial({color,metalness:color==='#b8d0d3'?.65:.15,roughness:.35}));m.position.set(pos[0],pos[1],pos[2]);m.userData.visualRole=role;parent.add(m);return m;
 };
 const board=new THREE.Group();board.name='demo-board';g.add(board);
 box(board,[bw,.02,bd],[0,0,0],'#237851','demo-board');
 for(let i=0;i<6;i++){
  const x=((i%3)-1)*bw*.28,z=(i<3?-1:1)*bd*.24;
  box(board,[bw*.18,.009,bd*.13],[x,.015,z],'#cfaf68','demo-pad');
  const paste=box(board,[bw*.15,.012,bd*.10],[x,.023,z],'#c4d6d4','demo-paste');paste.name=`demo-paste:${i}`;
  if(!['loader','buffer','print'].includes(kind)&&(kind!=='ict'||i<3)){
   const chip=box(board,[bw*.14,.045,bd*.09],[x,.045,kind==='ict'?0:z],'#293c43','demo-board-component');chip.name=`demo-chip:${i}`;
  }
  if(kind==='wave'){
   box(board,[.014,.10,.014],[x,-.055,z],'#b8d0d3','through-hole-lead');
   const joint=box(board,[.035,.016,.035],[x,-.016,z],'#b8d0d3','wave-solder-joint');joint.name=`demo-joint:${i}`;
  }
 }
 box(g,[w*1.1,.025,bd*1.35],[0,deck-(kind==='wave'?.18:.06),0],'#d4e2dc','process-cutaway-base');
 for(const z of [-bd*.62,bd*.62])box(g,[w*1.12,.025,.025],[0,deck-.025,z],'#b8d0d3','process-cutaway-rail');
 // Repeated arrows communicate the same local +X transport direction on both rotated SMT lines.
 for(const x of [-.4,0,.4]){const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(w*x,deck-.025,-bd*.9),w*.13,0x629c83,.07,.06);arrow.line.geometry=arrow.line.geometry.clone();arrow.cone.geometry=arrow.cone.geometry.clone();g.add(arrow);}
 if(kind==='loader'||kind==='unloader'){
  const magazine=new THREE.Group();magazine.name='demo-magazine';g.add(magazine);
  for(let i=1;i<5;i++)box(magazine,[bw,.014,bd],[-w*.22,deck-(kind==='loader'?.22:0)-i*.045,0],'#30816b','loader-board-stack');
  for(const z of [-bd*.57,bd*.57])box(g,[.025,.47,.025],[-w*.41,deck-.12,z],'#b8d0d3','magazine-upright');
  const pusher=box(g,[.035,.04,bd*.65],[-w*.48,deck+.025,0],'#cf8b50','loader-pusher');pusher.name='demo-pusher';
 } else if(kind==='print'){
  const stencil=new THREE.Group();stencil.name='demo-stencil';g.add(stencil);
  for(const z of [-bd*.62,bd*.62])box(stencil,[bw*1.3,.025,.035],[0,0,z],'#b8d0d3','stencil-frame');
  for(const x of [-bw*.65,bw*.65])box(stencil,[.025,.025,bd*1.25],[x,0,0],'#b8d0d3','stencil-frame');
  const foil=box(stencil,[bw*1.2,.006,bd*1.16],[0,0,0],'#a4c2c0','stencil-foil');
  (foil.material as THREE.MeshStandardMaterial).transparent=true;(foil.material as THREE.MeshStandardMaterial).opacity=.28;(foil.material as THREE.MeshStandardMaterial).depthWrite=false;
  for(let i=0;i<6;i++)box(stencil,[bw*.18,.004,bd*.13],[((i%3)-1)*bw*.28,.006,(i<3?-1:1)*bd*.24],'#3a7d6b','stencil-aperture');
  const blade=box(g,[.055,.10,bd*1.1],[0,deck+.08,0],'#cf8b50','squeegee');blade.name='demo-blade';
 } else if(kind==='place'){
  box(g,[w*.18,.06,bd*.9],[-w*.32,deck,0],'#8ea7a2','feeder-tray');
  for(let i=0;i<3;i++){const feed=box(g,[.04,.035,.045],[-w*.32,deck+.045,(i-1)*bd*.28],'#cfaf68','feeder-component');if(i===1)feed.name='demo-feed-component';}
  const head=new THREE.Group();head.name='demo-head';g.add(head);
  box(head,[.15,.12,.15],[0,.09,0],'#315765','placement-head');
  box(head,[.025,.08,.025],[0,-.01,0],'#b8d0d3','placement-nozzle');
  const held=box(head,[.06,.035,.05],[0,-.065,0],'#cf8b50','held-component');held.name='demo-held-component';
  box(g,[w*.18,.015,bd*.9],[0,deck-.015,0],'#74bcac','recognition-zone');
 } else if(kind==='wave'||kind==='reflow'){
  const colors=kind==='wave'?['#76b69f','#c99a59','#95bdc5','#85b9c1']:['#b7ab69','#cc975a','#c97a58','#80b8bf'];
  for(let i=0;i<4;i++){const zone=box(g,[w*.23,.018,bd*1.1],[(i-1.5)*w*.25,deck-(kind==='wave'?.155:.042),0],colors[i],'process-zone');zone.name=`demo-zone:${i}`;}
  if(kind==='wave'){
   for(const x of [w*.035,w*.19]){const crest=createWaveSurface(w*.16,bd*1.5);crest.position.set(x,deck-.115,0);crest.name='demo-wave';g.add(crest);}
   const spray=new THREE.Group();spray.name='demo-flux';g.add(spray);
   for(let i=0;i<7;i++)box(spray,[.014,.09,.014],[-w*.37,deck-.04,(i-3)*bd*.13],'#96d8c0','flux-spray');
  }
 } else if(kind==='inspection'){
  const scanner=box(g,[.08,.014,bd*.95],[0,deck+.04,0],'#4cb8aa','optical-scan');scanner.name='demo-scanner';
  const suspect=box(board,[bw*.22,.008,bd*.18],[0,.08,0],'#d39c4b','inspection-review-marker');suspect.name='demo-review';
 } else if(kind==='ict'){
  const probes=new THREE.Group();probes.name='demo-probes';g.add(probes);
  for(const z of [-bd*.58,bd*.58])box(probes,[bw*1.2,.035,.035],[0,.09,z],'#456b76','probe-fixture');
  for(const x of [-bw*.58,bw*.58])box(probes,[.035,.035,bd*1.2],[x,.09,0],'#456b76','probe-fixture');
  for(let i=0;i<6;i++)box(probes,[.012,.08,.012],[((i%3)-1)*bw*.28,.035,(i<3?-1:1)*bd*.24],'#d1b276','test-probe');
 }
 return g;
}
export function updateProcessMotion(group:THREE.Group,kind:ProcessMotionKind,seconds:number,size:readonly number[]) {
 const p=processMotionPose(kind,seconds,size),[w,h]=size,board=group.getObjectByName('demo-board');
 board?.position.set(p.boardX,p.boardY,p.boardZ);
 const alpha=Math.min(1,p.cycle/.04,(1-p.cycle)/.04);
 board?.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material as THREE.MeshStandardMaterial;m.transparent=true;m.opacity=alpha;}});
 const magazine=group.getObjectByName('demo-magazine');if(magazine)magazine.position.y=p.magazineY;
 const pusher=group.getObjectByName('demo-pusher');if(pusher)pusher.position.x=kind==='unloader'?p.boardX-w*.32:p.boardX-w*.31;
 const stencil=group.getObjectByName('demo-stencil');if(stencil)stencil.position.y=h+.31+p.stencilLift;
 const blade=group.getObjectByName('demo-blade');if(blade){blade.position.x=p.bladeX;blade.position.y=h+.37+p.stencilLift;}
 const head=group.getObjectByName('demo-head');head?.position.set(p.headX,p.headY,-p.boardDepth*.24*(p.cycle<.33?0:p.cycle<.56?(p.cycle-.33)/.23:p.cycle<.86?1:1-(p.cycle-.86)/.14));
 const held=group.getObjectByName('demo-held-component');if(held)held.visible=p.held;
 const feed=group.getObjectByName('demo-feed-component');if(feed)feed.visible=p.cycle<.12||p.cycle>.87;
 const scanner=group.getObjectByName('demo-scanner');if(scanner)scanner.position.x=p.stage===1?-w*.26+Math.sin(p.local*Math.PI)*w*.52:-w*.26;
 const review=group.getObjectByName('demo-review');if(review)review.visible=p.stage===2;
 const probes=group.getObjectByName('demo-probes');if(probes)probes.position.y=p.probeY;
 const flux=group.getObjectByName('demo-flux');if(flux)flux.scale.y=.8+.2*Math.sin(seconds*9);
 for(let i=0;i<6;i++){
  const paste=group.getObjectByName(`demo-paste:${i}`);if(paste)paste.visible=kind!=='loader'&&(kind!=='print'||p.cycle>1/3&&p.bladeX>((i%3)-1)*Math.min(w*.44,.58)*.28);
  const chip=group.getObjectByName(`demo-chip:${i}`);if(chip)chip.visible=kind!=='place'||i!==1||p.placed;
  const joint=group.getObjectByName(`demo-joint:${i}`);if(joint)joint.visible=p.boardX>w*.04;
 }
 for(let i=0;i<4;i++){const zone=group.getObjectByName(`demo-zone:${i}`) as THREE.Mesh|undefined;if(zone){const mat=zone.material as THREE.MeshStandardMaterial;mat.emissive.copy(mat.color);mat.emissiveIntensity=p.stage===i?.45:.03;}}
 group.children.filter(x=>x.name==='demo-wave').forEach(x=>updateWaveSurface(x as THREE.Mesh,seconds));
 return p;
}

/** Include ArrowHelper lines as well as meshes; each mounted diagram owns these resources. */
export function disposeProcessMotion(group:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
 group.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
