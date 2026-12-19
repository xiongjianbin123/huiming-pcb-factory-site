import {ProductionFlow} from './ProductionFlow';
import { RoomFurnishingMotion } from './RoomFurnishingMotion';
import { buildWaistBand } from './factoryBranding';
import { FACTORY_LAYOUT } from './factoryLayout';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useAppStore } from '@/store/appStore';
import {
  buildFactoryShell,
  buildZoneOverlay,
} from './factoryMeshes';
import { FactoryServices } from './FactoryServices';
import { ContactAoLayer } from './ContactAoLayer';
import { FactoryAgv } from './FactoryAgv';
import { SiteContext } from './SiteContext';
import { useWalkStore } from '@/store/walkStore';
import { EquipmentAssetMesh } from './EquipmentAssetMesh';
import {
  getEquipmentReviewPose,
  resolveFactoryShellVisibility,
} from '@/showroom/equipmentCamera';
import { sopHighlightColor } from './materials';

const SCRATCH_TARGET_COLOR = new THREE.Color();

export function SceneRoot() {
  const sceneConfig = useAppStore((s) => s.sceneConfig);
  const equipment = useAppStore((s) => s.equipment);
  const zones = useAppStore((s) => s.zones);
  const sops = useAppStore((s) => s.sops);
  const runtime = useAppStore((s) => s.runtime);
  const visibleLayers = useAppStore((s) => s.visibleLayers);
  const cameraPose = useAppStore((s) => s.cameraPose);
  const mode = useAppStore((s) => s.mode);
  const sopStep = useAppStore((s) => s.sopStep);
  const categoryFilter = useAppStore((s) => s.categoryFilter);
  const hoverId = useAppStore((s) => s.hoverId);
  const selectedId = useAppStore((s) => s.selectedId);
  const select = useAppStore((s) => s.select);
  const hover = useAppStore((s) => s.hover);
  const walkActive = useWalkStore((s) => s.active);
  const { gl } = useThree();

  // 1) 厂房外壳 + 楼板 + 灯
  const shell = useMemo(() => {
    if (!sceneConfig) return null;
    return buildFactoryShell();
  }, [sceneConfig]);

  useEffect(() => {
    if (!shell) return;
    const floor = shell.getObjectByName('factory:floor');
    const walls = shell.getObjectByName('factory:walls');
    const roof = shell.getObjectByName('factory:roof');
    const shellVisibility = resolveFactoryShellVisibility(visibleLayers, cameraPose);
    if (floor) floor.visible = shellVisibility.floor;
    if (walls) walls.visible = shellVisibility.wall;
    if (roof) roof.visible = shellVisibility.roof;
  }, [shell, visibleLayers, cameraPose]);

  useEffect(() => {
    if (!shell) return;
    let cancelled = false;
    const bands: THREE.Group[] = [];
    const source = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}branding/huiming-waist-tile.png`, texture => {
      if (cancelled) return;
      for (const wall of FACTORY_LAYOUT.walls.filter(w => w.material === 'glass')) {
        const parent = shell.getObjectByName(`wall:${wall.id}`);
        if (!parent) continue;
        const dx = wall.to[0] - wall.from[0], dz = wall.to[1] - wall.from[1];
        const band = buildWaistBand(Math.hypot(dx, dz), Math.abs(dx) > Math.abs(dz), wall.height, texture);
        parent.add(band);
        bands.push(band);
      }
    });
    return () => {
      cancelled = true;
      const materials = new Set<THREE.MeshBasicMaterial>();
      for (const band of bands) {
        band.removeFromParent();
        band.traverse(obj => { if (obj instanceof THREE.Mesh) { obj.geometry.dispose(); materials.add(obj.material as THREE.MeshBasicMaterial); } });
      }
      materials.forEach(mat => { mat.map?.dispose(); mat.dispose(); });
      source.dispose();
    };
  }, [shell]);

  // 2) 区域色块（zones）
  const zoneOverlays = useMemo(
    () => zones.map((z) => buildZoneOverlay(z)),
    [zones],
  );

  // 3) 设备体块 —— 通过 ref Map 收集（GLB 异步加载需要这种方式）
  const equipmentRefs = useRef<Map<string, THREE.Group>>(new Map());
  const equipmentById = useMemo(
    () => new Map(equipment.map((e) => [e.id, e])),
    [equipment],
  );
  const sopOrderToId = useMemo(
    () => new Map(sops.map((s) => [s.order, s.id])),
    [sops],
  );

  // 每帧更新材质颜色（hover / 选中 / 状态 / SOP 高亮）
  // 仅作用于程序化几何（userData.procedural === true）；GLB 设备用 BoxHelper 高亮
  useFrame(() => {
    const activeSopId = sopStep !== null ? sopOrderToId.get(sopStep) : undefined;
    for (const [id, g] of equipmentRefs.current.entries()) {
      const eq = equipmentById.get(id);
      if (!eq) continue;

      // 汇报模式按 sopStep 过滤可见性
      let visible = visibleLayers.equipment;
      if (sopStep !== null) {
        visible = visible && eq.sopId === activeSopId;
      }
      if (categoryFilter !== 'all') {
        visible = visible && eq.category === categoryFilter;
      }
      g.visible = visible;
      if (!visible) continue;

      // 程序化设备：逐帧改材质色（hover/选中/状态/SOP）
      if (g.userData.procedural === true) {
        const bodyMesh = g.children[0];
        if (bodyMesh instanceof THREE.Mesh) {
          const mat = bodyMesh.material as THREE.MeshStandardMaterial;
          const rt = runtime[id];
          const isHover = hoverId === id;
          const isSelected = selectedId === id;

          if (isSelected) {
            SCRATCH_TARGET_COLOR.set('#5ba9bf');
          } else if (isHover) {
            SCRATCH_TARGET_COLOR.set('#a0d8e8');
          } else if (rt) {
            SCRATCH_TARGET_COLOR.set(statusColor(rt.status));
          } else if (sopStep !== null && eq.sopId) {
            SCRATCH_TARGET_COLOR.set(sopHighlightColor(sopStep));
          } else if (eq.level === 'A') {
            SCRATCH_TARGET_COLOR.set('#cdd0d4');
          } else if (eq.level === 'B') {
            SCRATCH_TARGET_COLOR.set('#b8bcc2');
          } else {
            SCRATCH_TARGET_COLOR.set('#9da3a8');
          }

          mat.color.lerp(SCRATCH_TARGET_COLOR, 0.15);

          if ('emissive' in mat) {
            if (isSelected || isHover) {
              (mat as THREE.MeshStandardMaterial).emissive.set('#5ba9bf');
              (mat as THREE.MeshStandardMaterial).emissiveIntensity = THREE.MathUtils.lerp(
                (mat as THREE.MeshStandardMaterial).emissiveIntensity,
                0.5,
                0.1,
              );
            } else {
              (mat as THREE.MeshStandardMaterial).emissiveIntensity = THREE.MathUtils.lerp(
                (mat as THREE.MeshStandardMaterial).emissiveIntensity,
                0,
                0.1,
              );
            }
          }
        }
      }
    }
    (
      window as unknown as {
        __DSH_PERF__?: {
          drawCalls: number;
          triangles: number;
          geometries: number;
          textures: number;
        };
      }
    ).__DSH_PERF__ = {
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
    };
  });

  if (!sceneConfig) return null;

  return (
    <group>
      <ProductionFlow />
      {/* 厂房壳 + 地坪 + 灯 */}
      {shell && <><primitive object={shell} /><RoomFurnishingMotion shell={shell} /></>}
      <FactoryServices equipment={equipment} visible={visibleLayers.equipment && sopStep === null && categoryFilter !== 'inspection' && selectedId === null} />
      <ContactAoLayer equipment={equipment} visible={visibleLayers.equipment && visibleLayers.floor && sopStep === null && categoryFilter === 'all'} />
      <SiteContext />
      <FactoryAgv visible={visibleLayers.equipment && sopStep === null && categoryFilter === 'all'} />
      {/* 区域色块：仅在按工序/分类筛选时显示，默认漫游/探索保持照片级纯净地坪 */}
      <group visible={visibleLayers.zone && (sopStep !== null || categoryFilter !== 'all')}>
        {zoneOverlays.map((m, i) => (
          <primitive key={`zone-${zones[i].id}`} object={m} />
        ))}
      </group>
      {!walkActive && visibleLayers.equipment && sopStep === null && categoryFilter !== 'inspection' && [-5.6, -2.268].map((z, index) => (
        <Html zIndexRange={[10,0]} key={`smt-label-${index}`} position={[40.9, 1.9, z]} center style={{pointerEvents:'none'}}>
          <div style={{whiteSpace:'nowrap',background:'#f3f8f4ee',color:'#285d45',border:'1px solid #aacbb8',borderRadius:4,padding:'4px 8px',fontSize:12}}>SMT {index + 1}</div>
        </Html>
      ))}
      {/* 设备：GLB 优先 / 程序化兜底；通过 ref 暴露给每帧更新 */}
      <group>
        {equipment.filter(eq => eq.factoryPlacement !== 'pending').map((eq) => (
          <EquipmentAssetMesh
            key={eq.id}
            eq={eq}
            ref={(g: THREE.Group | null) => {
              if (g) equipmentRefs.current.set(eq.id, g);
              else equipmentRefs.current.delete(eq.id);
            }}
            onPointerOver={(e: { stopPropagation?: () => void }) => {
              e.stopPropagation?.();
              gl.domElement.style.cursor = 'pointer';
              hover(eq.id);
            }}
            onPointerOut={() => {
              gl.domElement.style.cursor = 'default';
              hover(null);
            }}
            onClick={(e: { stopPropagation?: () => void }) => {
              e.stopPropagation?.();
              select(eq.id);
              useAppStore.getState().flyTo(getEquipmentReviewPose(eq));
            }}
            onDoubleClick={(e: { stopPropagation?: () => void }) => {
              e.stopPropagation?.();
              // 双击：飞向设备并环绕
              useAppStore.getState().flyTo(getEquipmentReviewPose(eq));
            }}
          />
        ))}
      </group>
    </group>
  );
}

function statusColor(s: string): string {
  switch (s) {
    case 'running': return '#5d9c6b';
    case 'idle': return '#8b939b';
    case 'fault': return '#c44c4c';
    case 'offline': return '#5b636c';
    default: return '#b8bcc2';
  }
}
