import * as THREE from 'three';
import {
  getCeilingTileTextures,
  getCleanroomWallTextures,
  getEpoxyFloorTextures,
  getExteriorWallTextures,
  getMicroSurfaceTextures,
} from './proceduralTextures.ts';

/**
 * 真实洁净厂房 PBR 材质库
 *
 * 100% 程序化 CanvasTexture / DataTexture，零外部网络资产，Node 测试环境自动安全降级。
 */

// 1. 防静电环氧地坪（建筑石板珍珠灰 + 高清漆镜面反射 + 1.2m 接缝微颗粒 + 使用磨痕）
export function createEpoxyFloorMaterial(width = 2.4, depth = 2.4): THREE.MeshPhysicalMaterial {
  const tex = getEpoxyFloorTextures(Math.max(0.5, width / 2.4), Math.max(0.5, depth / 2.4));
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tex ? '#ffffff' : '#9aa5aa'),
    map: tex?.map ?? null,
    roughnessMap: tex?.roughnessMap ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: tex ? 0.0055 : 0,
    metalness: 0.16,
    roughness: 0.19,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
    reflectivity: 0.96,
    envMapIntensity: 1.85,
  });
}

// 2. 洁净室彩钢夹芯隔墙（竖向模数拼缝 + 不锈钢踢脚线 + 顶底接触 AO 渐变）
export function createPartitionWallMaterial(length = 2.4): THREE.MeshStandardMaterial {
  const tex = getCleanroomWallTextures(Math.max(0.5, length / 2.4));
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(tex ? '#ffffff' : '#ebeeef'),
    map: tex?.map ?? null,
    roughnessMap: tex?.roughnessMap ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: tex ? 0.0035 : 0,
    metalness: 0.12,
    roughness: 0.56,
    envMapIntensity: 0.85,
  });
}

// 3. 厂房结构外墙（微肌理涂装墙面 + 踢脚护角 + 顶底 AO 渐变）
export function createExteriorWallMaterial(length = 3.2): THREE.MeshStandardMaterial {
  const tex = getExteriorWallTextures(Math.max(0.5, length / 3.2));
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(tex ? '#ffffff' : '#e0e2df'),
    map: tex?.map ?? null,
    roughnessMap: tex?.roughnessMap ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: tex ? 0.005 : 0,
    metalness: 0.06,
    roughness: 0.78,
    envMapIntensity: 0.68,
  });
}

// 3b. 洁净室 T 型龙骨吊顶板（600x1200mm 铝扣板格栅）
export function createCeilingTileMaterial(width = 1.2, depth = 1.2): THREE.MeshStandardMaterial {
  const tex = getCeilingTileTextures(Math.max(0.5, width / 1.2), Math.max(0.5, depth / 1.2));
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(tex ? '#ffffff' : '#eff1ee'),
    map: tex?.map ?? null,
    roughnessMap: tex?.roughnessMap ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: tex ? 0.004 : 0,
    metalness: 0.08,
    roughness: 0.82,
    envMapIntensity: 0.55,
  });
}

// 4. 建筑玻璃隔断（物理 Fresnel 高对比反射 + 零额外 transmission 渲染通道开销）
export function createGlassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b8d6dc'),
    metalness: 0.08,
    roughness: 0.04,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.95,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// 4b. 阳极氧化拉丝铝合金（深钛炭黑建筑玻璃立挺 / 嵌灯边框 / 设备铝型材）
export function createAnodizedAluminumMaterial(
  color = '#b0bac0',
  metalness = 0.82,
  roughness = 0.26,
): THREE.MeshPhysicalMaterial {
  const micro = getMicroSurfaceTextures('brushed-metal');
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness,
    roughness,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.00035,
    clearcoat: 0.28,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.38,
  });
}

// 4c. 拉丝不锈钢（柱脚防撞护套 / 风淋内壁 / 洁净室踢脚）
export function createBrushedStainlessMaterial(color = '#c7d0d5'): THREE.MeshPhysicalMaterial {
  const micro = getMicroSurfaceTextures('brushed-metal');
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: 0.88,
    roughness: 0.2,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.0003,
    clearcoat: 0.22,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.48,
  });
}

// 4d. 洁净室通道建筑香槟黄铜 / 工业赭金警示标线
export function createSafetyStripeMaterial(color = '#c99c49'): THREE.MeshPhysicalMaterial {
  const micro = getMicroSurfaceTextures('powder-coat');
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: 0.14,
    roughness: 0.28,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.00022,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.15,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

// 4e. 洁净室缎面矿石翡翠灰 ESD 安全人行通道（高光清漆映出顶灯长条倒影）
export function createWalkwayLaneMaterial(): THREE.MeshPhysicalMaterial {
  const micro = getMicroSurfaceTextures('powder-coat');
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#74948a'),
    metalness: 0.14,
    roughness: 0.18,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.00024,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
    reflectivity: 0.96,
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

// 4f. 洁净室通道金属嵌条（拉丝香槟黄铜 / 不锈钢地坪嵌边）
export function createMetallicInlayMaterial(color = '#d4c198'): THREE.MeshPhysicalMaterial {
  const micro = getMicroSurfaceTextures('brushed-metal');
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: 0.88,
    roughness: 0.22,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.00025,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.45,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

// 4g. 展厅吊顶嵌入式连续光带（HDR 自发光配合 Selective Bloom）
export function createCoveLightMaterial(tone: 'warm' | 'emerald' = 'warm'): THREE.MeshStandardMaterial {
  if (tone === 'emerald') {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d2ffee'),
      emissive: new THREE.Color('#34d399'),
      emissiveIntensity: 1.85,
      metalness: 0.04,
      roughness: 0.16,
      toneMapped: false,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fffaf2'),
    emissive: new THREE.Color('#ffefd8'),
    emissiveIntensity: 2.1,
    metalness: 0.04,
    roughness: 0.14,
    toneMapped: false,
  });
}

// 5. 设备珍珠雪花白烤漆与深钛炭黑金属外壳（工业微橘纹 + 细腻清漆高光）
export function createMachineBodyMaterial(tone: 'light' | 'mid' | 'dark' = 'mid'): THREE.MeshPhysicalMaterial {
  const colors = {
    light: '#efeee9',   // 珍珠雪花白主体（高端德日设备主色）
    mid: '#e6e5e0',     // 暖珍珠灰白
    dark: '#2a3236',    // 深钛炭黑阳极氧化饰件/底架
  };
  const micro = getMicroSurfaceTextures('powder-coat');
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colors[tone]),
    metalness: tone === 'dark' ? 0.52 : 0.14,
    roughness: tone === 'dark' ? 0.32 : 0.32,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.00028,
    clearcoat: tone === 'dark' ? 0.3 : 0.44,
    clearcoatRoughness: tone === 'dark' ? 0.22 : 0.18,
    envMapIntensity: 1.28,
  });
}

// 6. 控制台外壳（深钛炭灰；屏幕发光由独立屏幕网格负责，emissive 严格保持 0）
export function createControlPanelMaterial(): THREE.MeshStandardMaterial {
  const micro = getMicroSurfaceTextures('powder-coat');
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#232b2f'),
    metalness: 0.44,
    roughness: 0.36,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.00022,
    envMapIntensity: 1.1,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });
}

// 7. 警示色（暖黄/红 + HDR 光学发光）
export function createWarningMaterial(color: '#ffb800' | '#ff6b6b' = '#ffb800'): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(color),
    emissiveIntensity: 2.0,
    metalness: 0.2,
    roughness: 0.14,
    toneMapped: false,
  });
}

// 8. 品牌 logo 标识牌（彩色）
export function createLogoMaterial(brandColor: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(brandColor),
    metalness: 0.25,
    roughness: 0.45,
    emissive: new THREE.Color(brandColor),
    emissiveIntensity: 0.14,
  });
}

// 9. 洁净车间嵌入式 LED 面板灯（HDR 扩散发光罩配合 Selective Bloom）
export function createHighBayLightMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#f4faff'),
    emissiveIntensity: 2.2,
    metalness: 0.04,
    roughness: 0.16,
    toneMapped: false,
  });
}

// 10. 货架 / 治具架（拉丝工业钢架）
export function createRackMaterial(): THREE.MeshStandardMaterial {
  const micro = getMicroSurfaceTextures('brushed-metal');
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#808a92'),
    metalness: 0.72,
    roughness: 0.34,
    roughnessMap: micro.roughnessMap,
    bumpMap: micro.bumpMap,
    bumpScale: 0.0003,
    envMapIntensity: 1.15,
  });
}

// 11. 选中高亮（青色发光描边）
export function createHighlightMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5ba9bf'),
    emissive: new THREE.Color('#5ba9bf'),
    emissiveIntensity: 0.8,
    metalness: 0,
    roughness: 0.4,
    transparent: true,
    opacity: 0.95,
  });
}

// 12. SOP 工序高亮色（按工序给不同色相）
export function sopHighlightColor(order: number): string {
  const palette = [
    '#5ba9bf', '#7dbfa3', '#e89b5a', '#c4645c',
    '#9c7bc5', '#5c8cc4', '#c49c5c', '#c58c7b',
    '#7ba3c5', '#b5d67a', '#d6b27a',
  ];
  return palette[(order - 1) % palette.length];
}

// 13. 信号塔灯（宝石色半透光学聚碳酸酯穹罩质感 + HDR 发光）
export function createStatusLightMaterial(color: 'red' | 'yellow' | 'green'): THREE.MeshPhysicalMaterial {
  const colors = {
    red: '#e03535',
    yellow: '#eba920',
    green: '#1cc475',
  };
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colors[color]),
    emissive: new THREE.Color(colors[color]),
    emissiveIntensity: 2.1,
    metalness: 0.06,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
    toneMapped: false,
  });
}

// 14. 品牌标识文本材质（Canvas-based，Node 环境安全降级）
export function createBrandLabelMaterial(text: string, textColor = '#0052a3'): THREE.MeshStandardMaterial {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: '#e8e6e2', roughness: 0.4, metalness: 0.1 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.MeshStandardMaterial({ color: '#e8e6e2' });

  // 背景（微暖磨砂金属铭牌底色）
  ctx.fillStyle = '#f5f2ec';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 顶部微高光与底部压线
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(6, 6, canvas.width - 12, 16);

  // 文字
  ctx.fillStyle = textColor;
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  // 边框
  ctx.strokeStyle = textColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: texture,
    color: '#ffffff',
    roughness: 0.36,
    metalness: 0.14,
  });
}

// 设备状态色（运行 / 待机 / 故障 / 离线）
export function statusColor(s: string | undefined): string {
  switch (s) {
    case 'running': return '#5d9c6b';
    case 'idle': return '#8b939b';
    case 'fault': return '#c44c4c';
    case 'offline': return '#5b636c';
    default: return '#3f7d8c';
  }
}
