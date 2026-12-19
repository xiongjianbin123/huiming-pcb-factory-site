import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Equipment } from '@/data/types';
import { getMicroSurfaceTextures } from './proceduralTextures.ts';

function mergeClean(parts: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (!parts.length) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  return merged ?? null;
}

/**
 * Overhead cleanroom MEP services (non-obstructive, y >= 3.55m):
 * - Machine-mounted flanged corrugated reflow exhaust ducts & oven header manifold
 * - Ceiling-hung brushed-aluminum ladder cable tray, CDA/N2 utility header & dark-anodized busway spine
 *   (visibility synced to `factory:roof` so overview / landing cutaway never leaves floating ceiling MEP).
 */
export function FactoryServices({ equipment, visible }: { equipment: Equipment[]; visible: boolean }) {
  const { scene } = useThree();
  const spineRef = useRef<THREE.Group | null>(null);
  const roofRef = useRef<THREE.Object3D | null>(null);

  const services = useMemo(() => {
    const ductParts: THREE.BufferGeometry[] = [];
    const pipeParts: THREE.BufferGeometry[] = [];
    const trayParts: THREE.BufferGeometry[] = [];
    const buswayParts: THREE.BufferGeometry[] = [];
    const pneumaticParts: THREE.BufferGeometry[] = [];

    // 1) Reflow oven corrugated exhaust risers + flanged bolted collars + oven manifold
    for (const eq of equipment) {
      if ((eq.visualModelId ?? eq.id) !== 'SZ-PROD-007') continue;
      const [w, h] = eq.sizeM;
      const yaw = eq.rotationY * Math.PI / 180;
      const risers: Array<{ x: number; z: number }> = [];

      for (const offset of [-w * 0.22, w * 0.18]) {
        const x = eq.position[0] + Math.cos(yaw) * offset;
        const z = eq.position[2] - Math.sin(yaw) * offset;
        risers.push({ x, z });
        // Seat riser flush on oven roof flange (no floating gap)
        const bottom = eq.position[1] + h - 0.02;
        const top = 4.08;

        const tube = new THREE.CylinderGeometry(0.105, 0.105, top - bottom, 20);
        tube.translate(x, (bottom + top) / 2, z);
        ductParts.push(tube);

        for (let y = bottom; y < top; y += 0.045) {
          const rib = new THREE.TorusGeometry(0.106, 0.009, 5, 20);
          rib.rotateX(Math.PI / 2);
          rib.translate(x, y, z);
          ductParts.push(rib);
        }

        // Flanged brushed-steel collars with subtle radial bolts (bottom, mid-union, ceiling entry)
        const flangeHeights = [bottom + 0.025, Math.min(top - 0.55, bottom + 0.72), top - 0.04];
        for (const fy of flangeHeights) {
          const clamp = new THREE.CylinderGeometry(0.132, 0.132, 0.028, 20);
          clamp.translate(x, fy, z);
          ductParts.push(clamp);
          for (let b = 0; b < 6; b++) {
            const ang = (b * Math.PI) / 3;
            const bolt = new THREE.CylinderGeometry(0.007, 0.007, 0.042, 6);
            bolt.translate(x + Math.cos(ang) * 0.122, fy, z + Math.sin(ang) * 0.122);
            ductParts.push(bolt);
          }
        }

        // Ceiling deck flashing collar
        const collar = new THREE.BoxGeometry(0.34, 0.026, 0.34);
        collar.translate(x, top, z);
        ductParts.push(collar);
      }

      // Horizontal overhead exhaust collector manifold bridging twin oven risers (y = 3.74m)
      if (risers.length === 2) {
        const dx = risers[1].x - risers[0].x;
        const dz = risers[1].z - risers[0].z;
        const span = Math.hypot(dx, dz);
        const mx = (risers[0].x + risers[1].x) / 2;
        const mz = (risers[0].z + risers[1].z) / 2;
        const manifold = new THREE.CylinderGeometry(0.088, 0.088, span + 0.24, 16);
        manifold.rotateZ(Math.PI / 2);
        manifold.rotateY(-Math.atan2(dz, dx));
        manifold.translate(mx, 3.74, mz);
        ductParts.push(manifold);

        // Central damper valve collar
        const damper = new THREE.CylinderGeometry(0.108, 0.108, 0.08, 16);
        damper.rotateZ(Math.PI / 2);
        damper.rotateY(-Math.atan2(dz, dx));
        damper.translate(mx, 3.74, mz);
        ductParts.push(damper);
      }
    }

    // 2) Ceiling-hung MEP spine (y >= 3.55m) — hides automatically whenever `factory:roof` is cut away.
    const startX = 1.6;
    const endX = 41.6;
    const spanX = endX - startX;
    const midX = (startX + endX) / 2;
    const lineZs = [-5.6, -2.35];
    const trayY = 3.63;
    const trayHalfW = 0.17;

    for (const lz of lineZs) {
      // Twin brushed-aluminum ladder tray side rails
      for (const side of [-1, 1]) {
        const rail = new THREE.BoxGeometry(spanX, 0.056, 0.02);
        rail.translate(midX, trayY, lz + side * trayHalfW);
        trayParts.push(rail);
      }

      // Transverse ladder rungs every 0.55m
      for (let x = startX + 0.3; x < endX - 0.15; x += 0.55) {
        const rung = new THREE.BoxGeometry(0.02, 0.016, trayHalfW * 2 - 0.02);
        rung.translate(x, trayY - 0.018, lz);
        trayParts.push(rung);
      }

      // Cleanroom stainless compressed-air / N2 utility header pipe flanking tray (y = 3.84m)
      const cdaPipe = new THREE.CylinderGeometry(0.022, 0.022, spanX, 10);
      cdaPipe.rotateZ(Math.PI / 2);
      cdaPipe.translate(midX, 3.84, lz - 0.27);
      pipeParts.push(cdaPipe);

      // Ceiling suspension trapeze hangers every 3.2m (threaded rods + U-strut crossbar + ceiling plate)
      for (let x = startX + 0.8; x <= endX - 0.4; x += 3.2) {
        const strut = new THREE.BoxGeometry(0.036, 0.026, 0.66);
        strut.translate(x, trayY - 0.042, lz - 0.05);
        trayParts.push(strut);

        for (const zOff of [-0.34, 0.24]) {
          const rod = new THREE.CylinderGeometry(0.008, 0.008, 4.08 - (trayY - 0.042), 6);
          rod.translate(x, (4.08 + trayY - 0.042) / 2, lz + zOff);
          trayParts.push(rod);

          const plate = new THREE.BoxGeometry(0.075, 0.012, 0.075);
          plate.translate(x, 4.08, lz + zOff);
          trayParts.push(plate);
        }

        // Pipe clamp collar along CDA/N2 header
        const pipeClamp = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 10);
        pipeClamp.rotateZ(Math.PI / 2);
        pipeClamp.translate(x, 3.84, lz - 0.27);
        pipeParts.push(pipeClamp);
      }

      // 3) Dark-anodized high-current industrial busway & neat bundled cable trunk inside tray
      const busway = new THREE.BoxGeometry(spanX, 0.068, 0.088);
      busway.translate(midX, 3.79, lz + 0.26);
      buswayParts.push(busway);

      // Bundled power/data conduits laid neatly along the ladder tray
      for (const cOff of [-0.07, 0.01, 0.08]) {
        const conduit = new THREE.CylinderGeometry(0.018, 0.018, spanX - 0.2, 8);
        conduit.rotateZ(Math.PI / 2);
        conduit.translate(midX, trayY + 0.004, lz + cOff);
        buswayParts.push(conduit);
      }

      // Station power tap-off junction boxes + curved armored power umbilicals & blue pneumatic CDA hoses dropping cleanly to SMT machines
      for (const tx of [8.1, 12.6, 19.6, 26.3, 30.9, 35.6, 38.4]) {
        const tapBox = new THREE.BoxGeometry(0.24, 0.125, 0.14);
        tapBox.translate(tx, 3.74, lz + 0.26);
        buswayParts.push(tapBox);

        // Curved black armored power umbilical drop from busway tap box down to machine top (~y=1.65)
        const powerCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tx, 3.68, lz + 0.26),
          new THREE.Vector3(tx + 0.06, 2.95, lz + 0.22),
          new THREE.Vector3(tx + 0.02, 2.15, lz + 0.12),
          new THREE.Vector3(tx, 1.56, lz + 0.06),
        ]);
        buswayParts.push(new THREE.TubeGeometry(powerCurve, 12, 0.014, 6, false));

        // Blue polyurethane compressed-air (CDA) pneumatic drop hose from overhead header
        const airCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tx - 0.14, 3.82, lz - 0.27),
          new THREE.Vector3(tx - 0.18, 3.05, lz - 0.24),
          new THREE.Vector3(tx - 0.12, 2.25, lz - 0.14),
          new THREE.Vector3(tx - 0.1, 1.58, lz - 0.08),
        ]);
        pneumaticParts.push(new THREE.TubeGeometry(airCurve, 12, 0.0085, 6, false));
      }
    }

    return {
      ducts: mergeClean(ductParts),
      pipes: mergeClean(pipeParts),
      trays: mergeClean(trayParts),
      busway: mergeClean(buswayParts),
      pneumatic: mergeClean(pneumaticParts),
    };
  }, [equipment]);

  const micro = useMemo(() => getMicroSurfaceTextures('brushed-metal'), []);

  useEffect(() => {
    return () => {
      services.ducts?.dispose();
      services.pipes?.dispose();
      services.trays?.dispose();
      services.busway?.dispose();
      services.pneumatic?.dispose();
    };
  }, [services]);

  useFrame(() => {
    const spine = spineRef.current;
    if (!spine) return;
    if (!roofRef.current || !roofRef.current.parent) {
      roofRef.current = scene.getObjectByName('factory:roof') ?? null;
    }
    spine.visible = Boolean(roofRef.current?.visible);
  });

  return (
    <group visible={visible} name="factory:mep-services">
      <group ref={spineRef} visible={false} name="factory:mep-overhead-spine">
        {services.ducts && (
          <mesh geometry={services.ducts} castShadow={false} receiveShadow name="factory:photo-exhaust-ducts">
            <meshStandardMaterial
              color="#c2cbcf"
              metalness={0.86}
              roughness={0.24}
              roughnessMap={micro.roughnessMap}
              bumpMap={micro.bumpMap}
              bumpScale={0.0003}
              envMapIntensity={1.4}
            />
          </mesh>
        )}
        {services.pipes && (
          <mesh geometry={services.pipes} castShadow={false} receiveShadow name="factory:mep-cda-header">
            <meshStandardMaterial
              color="#c2cbcf"
              metalness={0.86}
              roughness={0.24}
              roughnessMap={micro.roughnessMap}
              bumpMap={micro.bumpMap}
              bumpScale={0.0003}
              envMapIntensity={1.4}
            />
          </mesh>
        )}
        {services.trays && (
          <mesh geometry={services.trays} castShadow={false} receiveShadow name="factory:mep-cable-tray">
            <meshStandardMaterial
              color="#a9b4ba"
              metalness={0.8}
              roughness={0.28}
              roughnessMap={micro.roughnessMap}
              bumpMap={micro.bumpMap}
              bumpScale={0.00028}
              envMapIntensity={1.3}
            />
          </mesh>
        )}
        {services.busway && (
          <mesh geometry={services.busway} castShadow={false} receiveShadow name="factory:mep-busway-spine">
            <meshStandardMaterial
              color="#293439"
              metalness={0.62}
              roughness={0.32}
              roughnessMap={micro.roughnessMap}
              bumpMap={micro.bumpMap}
              bumpScale={0.00024}
              envMapIntensity={1.18}
            />
          </mesh>
        )}
        {services.pneumatic && (
          <mesh geometry={services.pneumatic} castShadow={false} receiveShadow name="factory:mep-pneumatic-hoses">
            <meshStandardMaterial
              color="#2a7ab0"
              metalness={0.14}
              roughness={0.34}
              envMapIntensity={1.05}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
