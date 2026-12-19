import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/** Local crevice shading for desktop single-machine inspection, bounded to 1x resolution. */
export function StudioOcclusion({ footprint }: { footprint: number }) {
  const {gl,scene,camera,size}=useThree();
  const pipeline=useRef<EffectComposer | null>(null);
  useEffect(()=>{
    if(size.width<600)return;
    const composer=new EffectComposer(gl);
    composer.renderTarget1.samples=4;composer.renderTarget2.samples=4;
    composer.setPixelRatio(1);composer.setSize(size.width,size.height);
    const render=new RenderPass(scene,camera),ao=new SSAOPass(scene,camera,size.width,size.height,16),output=new OutputPass();
    ao.kernelRadius=Math.max(.015,Math.min(.16,footprint*.045));
    ao.minDistance=.0001;ao.maxDistance=.015;
    const original=ao.render.bind(ao);
    ao.render=(renderer,write,read,delta,mask)=>{
      const glass: THREE.Object3D[]=[];
      scene.traverse(o=>{if(o instanceof THREE.Mesh&&o.visible){const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.some(m=>m.transparent)){glass.push(o);o.visible=false}}});
      try {original(renderer,write,read,delta,mask);} finally {glass.forEach(o=>{o.visible=true})}
    };
    composer.addPass(render);composer.addPass(ao);composer.addPass(output);
    pipeline.current=composer;
    return ()=>{pipeline.current=null;render.dispose();ao.dispose();output.dispose();composer.dispose()};
  },[gl,scene,camera,size.width,size.height,footprint]);
  useFrame((_,delta)=>{
    const autoReset=gl.info.autoReset;gl.info.autoReset=false;gl.info.reset();
    try { if(pipeline.current)pipeline.current.render(delta);else gl.render(scene,camera); }
    finally {gl.info.autoReset=autoReset;}
  },1);
  return null;
}
