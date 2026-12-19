import * as THREE from 'three';
/** Stylized flowing solder surface; dimensions represent a principle diagram, not machine CAD. */
export function createWaveSurface(width:number,depth:number) {
 const geometry=new THREE.PlaneGeometry(width,depth,16,12);geometry.rotateX(-Math.PI/2);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#b9d9df',metalness:.8,roughness:.17,side:THREE.DoubleSide}));
 mesh.userData.waveWidth=width;mesh.name='flowing-solder-surface';return mesh;
}
export function updateWaveSurface(mesh:THREE.Mesh,phase:number) {
 const attribute=mesh.geometry.getAttribute('position'),width=mesh.userData.waveWidth as number;
 for(let i=0;i<attribute.count;i++){const x=attribute.getX(i),z=attribute.getZ(i);attribute.setY(i,.085*Math.exp(-Math.pow(x/width*3,2))+.012*Math.sin(phase*5+z*9));}
 attribute.needsUpdate=true;mesh.geometry.computeVertexNormals();
}
