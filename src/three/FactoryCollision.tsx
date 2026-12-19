import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '@/store/appStore';
import { useWalkStore } from '@/store/walkStore';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { collidesEquipment, collidesWalls, findWalkStart, isTypingTarget, moveWalker, walkDirection, WALK_RADIUS, type WalkPoint } from './walkNavigation';

export function FactoryCollision() {
  const { camera, controls, scene, gl } = useThree();
  const active = useWalkStore(s => s.active);
  const equipment = useAppStore(s => s.equipment);
  const keys = useRef(new Set<string>());
  const initialized = useRef(false);
  const geometry = useRef<{ floors: THREE.Mesh[]; walls: THREE.Box3[] }>({ floors: [], walls: [] });
  const dynamicObstacles = useRef<THREE.Object3D[]>([]);
  const dynamicBoxes = useRef<THREE.Box3[]>([]);
  const refreshAt = useRef(0);
  const ray = useRef(new THREE.Raycaster());
  const direction = useRef(new THREE.Vector3());

  useEffect(() => {
    initialized.current = false;
    keys.current.clear();
    if (!active) return;
    let drag: {id:number; x:number; y:number} | null = null;
    const canvas = gl.domElement;
    const oldTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const clear = () => { keys.current.clear(); drag = null; useWalkStore.getState().clearMovement(); };
    const down = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === 'Escape') { useWalkStore.getState().exit(); return; }
      if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) {
        e.preventDefault(); keys.current.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => { keys.current.delete(e.code); };
    const pointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || drag) return;
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY};
      canvas.setPointerCapture(e.pointerId);
    };
    const pointerMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      euler.y -= (e.clientX-drag.x) * 0.003;
      euler.x = THREE.MathUtils.clamp(euler.x - (e.clientY-drag.y) * 0.003, -1.2, 1.2);
      camera.quaternion.setFromEuler(euler);
      drag.x=e.clientX; drag.y=e.clientY;
    };
    const pointerUp = () => { drag = null; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    document.addEventListener('focusin', clear);
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('pointercancel', pointerUp);
    canvas.addEventListener('lostpointercapture', pointerUp);
    return () => {
      clear(); canvas.style.touchAction = oldTouchAction;
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      document.removeEventListener('focusin', clear);
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerUp);
      canvas.removeEventListener('pointercancel', pointerUp);
      canvas.removeEventListener('lostpointercapture', pointerUp);
    };
  }, [active, camera, gl]);

  useFrame(({ clock }, delta) => {
    if (!active) return;
    // Scene geometry also covers hidden/cut-away walls; door openings have no wall box.
    if (!initialized.current || clock.elapsedTime >= refreshAt.current) {
      scene.updateMatrixWorld(true);
      const floors: THREE.Mesh[] = [], walls: THREE.Box3[] = [];
      dynamicObstacles.current = [];
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh && obj.userData.isFloor) floors.push(obj);
        if (obj.userData.isWalkObstacle && obj.userData.dynamicFurnishing) {
          dynamicObstacles.current.push(obj);
          return;
        }
        if (obj.userData.isWall || obj.userData.isWalkObstacle) {
          const box = new THREE.Box3().setFromObject(obj);
          if (box.min.y < 1.7 && box.max.y > 0.3) walls.push(box);
        }
      });
      geometry.current = {floors,walls};
      dynamicBoxes.current = dynamicObstacles.current.map(() => new THREE.Box3());
      refreshAt.current = clock.elapsedTime + 0.5;
    }
    // Moving doors need current transforms, independently of the static half-second cache.
    dynamicObstacles.current.forEach((obj,index) => {
      obj.updateWorldMatrix(true,true);
      dynamicBoxes.current[index].setFromObject(obj);
    });
    const floorAt = (p: WalkPoint) => {
      ray.current.set(new THREE.Vector3(p.x, 1, p.z), new THREE.Vector3(0,-1,0));
      return ray.current.intersectObjects(geometry.current.floors, false).length > 0;
    };
    const canWalk = (p: WalkPoint) => {
      if (collidesEquipment(p,equipment.filter(eq => eq.factoryPlacement !== 'pending'))) return false;
      if (collidesWalls(p, geometry.current.walls) || collidesWalls(p, dynamicBoxes.current)) return false;
      return floorAt(p) && floorAt({x:p.x-WALK_RADIUS,z:p.z}) && floorAt({x:p.x+WALK_RADIUS,z:p.z}) && floorAt({x:p.x,z:p.z-WALK_RADIUS}) && floorAt({x:p.x,z:p.z+WALK_RADIUS});
    };
    if (!initialized.current) {
      const entry = useWalkStore.getState().entry;
      const start = findWalkStart(entry ?? {x:24,z:-3.5},canWalk);
      if (!start) { useWalkStore.getState().exit('未找到安全的地面入口，请等待厂房加载完成。'); return; }
      camera.position.set(start.x,1.7,start.z);
      camera.lookAt(entry?.targetX ?? 35,1.7,entry?.targetZ ?? -5.6);
      initialized.current = true;
    }
    const touch = useWalkStore.getState().movement;
    const pressed = (...codes: string[]) => codes.some(code => keys.current.has(code));
    const forward = Number(pressed('KeyW','ArrowUp') || touch.forward) - Number(pressed('KeyS','ArrowDown') || touch.back);
    const right = Number(pressed('KeyD','ArrowRight') || touch.right) - Number(pressed('KeyA','ArrowLeft') || touch.left);
    camera.getWorldDirection(direction.current);
    direction.current.y = 0;
    direction.current.normalize();
    const p = moveWalker(camera.position, walkDirection(direction.current, forward, right), pressed('ShiftLeft','ShiftRight') ? 4.5 : 2, delta, canWalk);
    camera.position.set(p.x,1.7,p.z);
    camera.getWorldDirection(direction.current);
    const orbit = controls as OrbitControlsImpl | null;
    if (orbit) orbit.target.copy(camera.position).addScaledVector(direction.current,3);
  });
  return null;
}
