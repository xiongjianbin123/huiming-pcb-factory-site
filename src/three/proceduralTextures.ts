import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
  bumpMap: THREE.Texture;
}

export interface MicroSurfaceTextureSet {
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
}

const canvasTextureSetCache = new Map<string, PbrTextureSet>();
const clonedTextureCache = new Map<string, PbrTextureSet>();
const microTextureCache = new Map<string, MicroSurfaceTextureSet>();
const singleCanvasTextureCache = new Map<string, THREE.Texture>();

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvasPair(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function configureTexture(
  texture: THREE.Texture,
  options: {
    colorSpace?: THREE.ColorSpace;
    wrapS?: THREE.Wrapping;
    wrapT?: THREE.Wrapping;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
  } = {},
): THREE.Texture {
  texture.wrapS = options.wrapS ?? THREE.RepeatWrapping;
  texture.wrapT = options.wrapT ?? THREE.RepeatWrapping;
  if (options.colorSpace) texture.colorSpace = options.colorSpace;
  texture.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  texture.anisotropy = options.anisotropy ?? 8;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function cloneTextureSet(
  cacheKey: string,
  base: PbrTextureSet,
  repeatX: number,
  repeatY: number,
): PbrTextureSet {
  const qx = Math.max(0.25, Math.round(repeatX * 8) / 8);
  const qy = Math.max(0.25, Math.round(repeatY * 8) / 8);
  if (qx === 1 && qy === 1) return base;

  const key = `${cacheKey}:${qx}x${qy}`;
  const existing = clonedTextureCache.get(key);
  if (existing) return existing;

  const cloneOne = (src: THREE.Texture, isColor: boolean): THREE.Texture => {
    const tex = src.clone();
    tex.repeat.set(qx, qy);
    tex.wrapS = src.wrapS;
    tex.wrapT = src.wrapT;
    tex.anisotropy = src.anisotropy;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const cloned: PbrTextureSet = {
    map: cloneOne(base.map, true),
    roughnessMap: cloneOne(base.roughnessMap, false),
    bumpMap: cloneOne(base.bumpMap, false),
  };
  clonedTextureCache.set(key, cloned);
  return cloned;
}

/**
 * Tileable 2D value noise (periodic over `period`) for seamless procedural sheen/grain.
 */
function createPeriodicNoise(period: number, seed: number): (u: number, v: number) => number {
  const rand = mulberry32(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  const sample = (gx: number, gy: number) => {
    const x = ((gx % period) + period) % period;
    const y = ((gy % period) + period) % period;
    return grid[y * period + x];
  };

  return (u: number, v: number) => {
    const fx = u * period;
    const fy = v * period;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);

    const a = sample(x0, y0);
    const b = sample(x0 + 1, y0);
    const c = sample(x0, y0 + 1);
    const d = sample(x0 + 1, y0 + 1);

    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
}

/**
 * ESD cleanroom epoxy floor (2.4m x 2.4m tileable bay):
 * - Large-format 1.2m anti-static resin seams with delicate bevel shadow & specular lip
 * - Subtle multi-frequency resin buffing/gloss clouds
 * - Fine ESD quartz/conductive micro-speckle
 * Returns null in non-DOM (Node.js test) environments.
 */
export function getEpoxyFloorTextures(repeatX = 1, repeatY = 1): PbrTextureSet | null {
  let base = canvasTextureSetCache.get('epoxy-floor');
  if (!base) {
    const size = 512;
    const albedo = createCanvasPair(size, size);
    const rough = createCanvasPair(size, size);
    const bump = createCanvasPair(size, size);
    if (!albedo || !rough || !bump) return null;

    const aImg = albedo.ctx.createImageData(size, size);
    const rImg = rough.ctx.createImageData(size, size);
    const bImg = bump.ctx.createImageData(size, size);

    const nLow = createPeriodicNoise(4, 101);
    const nMid = createPeriodicNoise(12, 211);
    const nFine = createPeriodicNoise(32, 307);
    const nWear = createPeriodicNoise(6, 523);
    const nScuff = createPeriodicNoise(18, 739);
    const rand = mulberry32(419);

    // Architectural slate-pearl cleanroom epoxy (#94a0a6) with subtle real-world traffic patina
    const baseR = 148;
    const baseG = 160;
    const baseB = 166;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const tileY = Math.floor(v * 2);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const tileX = Math.floor(u * 2);

        const cloud = nLow(u, v) * 0.6 + nMid(u, v) * 0.4;
        const micro = nFine(u, v);
        const wearField = nWear(u, v);
        const scuff = nScuff(u, v);

        // Subtle longitudinal rolling-cart / AGV caster wear tracks + foot traffic dulling
        const casterBand = Math.exp(-Math.pow((v - 0.32) * 14, 2)) + Math.exp(-Math.pow((v - 0.68) * 14, 2));
        const wearMask = Math.max(0, (wearField - 0.42) * 1.4) + casterBand * 0.32;
        const microScratch = scuff > 0.84 ? (scuff - 0.84) * 3.8 : 0;

        // Subtle per-panel tonal variation + anti-tiling macro patina
        const panelShift = ((tileX * 3 + tileY * 5) % 4 - 1.5) * 2.4;
        const sheenDelta =
          (cloud - 0.5) * 14.0 +
          (micro - 0.5) * 4.5 +
          panelShift -
          wearMask * 6.5 -
          microScratch * 5.0;

        let r = baseR + sheenDelta;
        let g = baseG + sheenDelta * 1.01;
        let b = baseB + sheenDelta * 1.03;

        // Wide physical roughness spread (145..248): glossy unworn epoxy vs satin scuffed traffic tracks
        const panelRoughShift = (tileX + tileY) % 2 === 0 ? -9 : 9;
        let rv =
          184 +
          (0.5 - cloud) * 48 +
          (micro - 0.5) * 18 +
          panelRoughShift +
          wearMask * 44 +
          microScratch * 38;
        let bv = 132 + (micro - 0.5) * 16 + (cloud - 0.5) * 9 - microScratch * 14;

        // Subtle ESD conductive quartz/mineral micro-speckle
        const sp = rand();
        if (sp > 0.985) {
          r += 18; g += 19; b += 20;
          rv -= 18;
          bv += 9;
        } else if (sp < 0.015) {
          r -= 19; g -= 18; b -= 17;
          rv += 18;
          bv -= 7;
        }

        // Crisp 1.2m architectural expansion seams (2x2 per 512px tile => at 0 and 256)
        const dx = Math.min(x % 256, 256 - (x % 256));
        const dy = Math.min(y % 256, 256 - (y % 256));
        const dSeam = Math.min(dx, dy);

        if (dSeam <= 1) {
          // Recessed expansion joint groove with subtle trapped dust darkening
          r -= 34; g -= 33; b -= 31;
          rv = 252;
          bv = 38;
        } else if (dSeam === 2) {
          // Crisp satin bevel edge catching overhead cleanroom LED light
          r += 10; g += 10; b += 10;
          rv -= 18;
          bv = 176;
        } else if (dSeam <= 5) {
          // Subtle dust/cleaning patina feather beside expansion seam
          r -= 4; g -= 4; b -= 3;
          rv += 8;
        }

        const idx = (y * size + x) * 4;
        aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        aImg.data[idx + 3] = 255;

        const rc = Math.max(120, Math.min(255, Math.round(rv)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
        rImg.data[idx + 3] = 255;

        const bc = Math.max(0, Math.min(255, Math.round(bv)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bc;
        bImg.data[idx + 3] = 255;
      }
    }

    albedo.ctx.putImageData(aImg, 0, 0);
    rough.ctx.putImageData(rImg, 0, 0);
    bump.ctx.putImageData(bImg, 0, 0);

    base = {
      map: configureTexture(new THREE.CanvasTexture(albedo.canvas), { colorSpace: THREE.SRGBColorSpace }),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rough.canvas)),
      bumpMap: configureTexture(new THREE.CanvasTexture(bump.canvas)),
    };
    canvasTextureSetCache.set('epoxy-floor', base);
  }

  return cloneTextureSet('epoxy-floor', base, repeatX, repeatY);
}

/**
 * Cleanroom modular steel sandwich-panel partition wall (2.4m wide x full wall height):
 * - Vertical 1.2m modular sandwich-panel seams with hairline recess & bevel lip
 * - Brushed stainless steel baseboard/kickplate (bottom ~5.8% height) with dark cove seal
 * - Soft floor & ceiling architectural AO contact gradients so walls feel anchored
 * - Upper cove shadow reveal
 */
export function getCleanroomWallTextures(repeatX = 1): PbrTextureSet | null {
  let base = canvasTextureSetCache.get('cleanroom-wall');
  if (!base) {
    const size = 512;
    const albedo = createCanvasPair(size, size);
    const rough = createCanvasPair(size, size);
    const bump = createCanvasPair(size, size);
    if (!albedo || !rough || !bump) return null;

    const aImg = albedo.ctx.createImageData(size, size);
    const rImg = rough.ctx.createImageData(size, size);
    const bImg = bump.ctx.createImageData(size, size);

    const nCoat = createPeriodicNoise(24, 523);
    const nBrush = createPeriodicNoise(64, 617);

    // Canvas row y=0 is TOP of wall (v=1), row y=size-1 is BOTTOM of wall (v=0)
    const kickTopY = Math.round(size * 0.94); // bottom 6% is stainless baseboard
    const topTrimY = Math.round(size * 0.032); // top 3.2% ceiling cove channel

    for (let y = 0; y < size; y++) {
      const vFromBottom = 1 - y / (size - 1); // 0 at floor, 1 at ceiling
      const inKickplate = y >= kickTopY;
      const inTopTrim = y <= topTrimY;

      // Architectural contact AO gradient near floor & ceiling
      let ao = 1.0;
      if (vFromBottom < 0.18) {
        const t = Math.max(0, (vFromBottom - 0.06) / 0.12);
        ao *= 0.885 + 0.115 * Math.min(1, t * t * (3 - 2 * t));
      }
      if (vFromBottom > 0.87) {
        const t = (1 - vFromBottom) / 0.13;
        ao *= 0.905 + 0.095 * Math.min(1, t * t * (3 - 2 * t));
      }

      const brushRow = Math.sin(y * 1.9) * 3.5 + Math.cos(y * 4.3) * 1.8;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const coat = nCoat(u, y / size);

        let r: number;
        let g: number;
        let b: number;
        let rv: number;
        let bv: number;

        if (inKickplate) {
          // Brushed stainless steel cleanroom cove baseboard
          const streak = (nBrush(u * 0.25, y / size) - 0.5) * 10 + brushRow;
          const baseTint = y === kickTopY || y === kickTopY + 1 ? -34 : 0; // crisp shadow seal line
          const bottomAO = y > size - 6 ? -14 * ((y - (size - 6)) / 6) : 0;
          r = 182 + streak + baseTint + bottomAO;
          g = 190 + streak + baseTint + bottomAO;
          b = 194 + streak + baseTint + bottomAO;
          rv = y <= kickTopY + 1 ? 235 : 118 + streak * 1.8; // satin brushed metallic sheen
          bv = y <= kickTopY + 1 ? 45 : 158 + brushRow * 2.5;
        } else if (inTopTrim) {
          // Cleanroom top aluminum track / shadow reveal
          const isReveal = y >= topTrimY - 2;
          r = (isReveal ? 176 : 216) + (coat - 0.5) * 4;
          g = (isReveal ? 181 : 221) + (coat - 0.5) * 4;
          b = (isReveal ? 184 : 223) + (coat - 0.5) * 4;
          rv = isReveal ? 245 : 165;
          bv = isReveal ? 56 : 142;
        } else {
          // Cleanroom powder-coated steel sandwich panel (#ebeeef)
          const panelIndex = Math.floor(u * 2);
          const panelShift = panelIndex === 0 ? 1.2 : -1.2;
          const micro = (coat - 0.5) * 4.5;
          r = (235 + panelShift + micro) * ao;
          g = (238 + panelShift + micro) * ao;
          b = (239 + panelShift + micro) * ao;
          rv = 218 + (coat - 0.5) * 18;
          bv = 128 + (coat - 0.5) * 10;

          // Subtle horizontal chair-rail / wainscot seam at ~1.05m (~33% height)
          if (Math.abs(y - Math.round(size * 0.67)) <= 1) {
            r -= 7; g -= 7; b -= 6;
            rv += 12;
            bv -= 16;
          }
        }

        // Vertical modular sandwich-panel joints (2 panels per tile => x=0 and x=256)
        const dx = Math.min(x % 256, 256 - (x % 256));
        if (!inKickplate) {
          if (dx <= 1) {
            r -= 22; g -= 22; b -= 21;
            rv = 248;
            bv = 44;
          } else if (dx === 2) {
            r += 5; g += 5; b += 5;
            bv = 152;
          }
        } else if (dx === 0) {
          // Faint stainless baseboard butt joint
          r -= 14; g -= 14; b -= 14;
          bv = 78;
        }

        const idx = (y * size + x) * 4;
        aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        aImg.data[idx + 3] = 255;

        const rc = Math.max(95, Math.min(255, Math.round(rv)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
        rImg.data[idx + 3] = 255;

        const bc = Math.max(0, Math.min(255, Math.round(bv)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bc;
        bImg.data[idx + 3] = 255;
      }
    }

    albedo.ctx.putImageData(aImg, 0, 0);
    rough.ctx.putImageData(rImg, 0, 0);
    bump.ctx.putImageData(bImg, 0, 0);

    base = {
      map: configureTexture(new THREE.CanvasTexture(albedo.canvas), {
        colorSpace: THREE.SRGBColorSpace,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      }),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rough.canvas), {
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      }),
      bumpMap: configureTexture(new THREE.CanvasTexture(bump.canvas), {
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      }),
    };
    canvasTextureSetCache.set('cleanroom-wall', base);
  }

  return cloneTextureSet('cleanroom-wall', base, repeatX, 1);
}

/**
 * Exterior structural wall (painted architectural precast/coated industrial finish):
 * - Subtle aggregate plaster micro-variation
 * - Structural bay joint lines
 * - Architectural concrete/stainless plinth baseboard + floor/ceiling AO contact gradients
 */
export function getExteriorWallTextures(repeatX = 1): PbrTextureSet | null {
  let base = canvasTextureSetCache.get('exterior-wall');
  if (!base) {
    const size = 512;
    const albedo = createCanvasPair(size, size);
    const rough = createCanvasPair(size, size);
    const bump = createCanvasPair(size, size);
    if (!albedo || !rough || !bump) return null;

    const aImg = albedo.ctx.createImageData(size, size);
    const rImg = rough.ctx.createImageData(size, size);
    const bImg = bump.ctx.createImageData(size, size);

    const nMacro = createPeriodicNoise(6, 709);
    const nGrain = createPeriodicNoise(48, 811);

    const plinthTopY = Math.round(size * 0.935);

    for (let y = 0; y < size; y++) {
      const vFromBottom = 1 - y / (size - 1);
      const inPlinth = y >= plinthTopY;

      let ao = 1.0;
      if (vFromBottom < 0.16) {
        const t = Math.max(0, (vFromBottom - 0.065) / 0.095);
        ao *= 0.90 + 0.10 * Math.min(1, t * t * (3 - 2 * t));
      }
      if (vFromBottom > 0.87) {
        const t = (1 - vFromBottom) / 0.13;
        ao *= 0.91 + 0.09 * Math.min(1, t * t * (3 - 2 * t));
      }

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const macro = nMacro(u, y / size);
        const grain = nGrain(u, y / size);

        let r: number;
        let g: number;
        let b: number;
        let rv: number;
        let bv: number;

        if (inPlinth) {
          const edgeShadow = y <= plinthTopY + 2 ? -24 : 0;
          r = 166 + (grain - 0.5) * 10 + edgeShadow;
          g = 172 + (grain - 0.5) * 10 + edgeShadow;
          b = 174 + (grain - 0.5) * 10 + edgeShadow;
          rv = 178 + (grain - 0.5) * 24;
          bv = y <= plinthTopY + 1 ? 58 : 148 + (grain - 0.5) * 16;
        } else {
          const delta = (macro - 0.5) * 9 + (grain - 0.5) * 6;
          r = (224 + delta) * ao;
          g = (226 + delta) * ao;
          b = (223 + delta) * ao;
          rv = 224 + (grain - 0.5) * 22 + (0.5 - macro) * 14;
          bv = 128 + (grain - 0.5) * 24;
        }

        // Architectural precast bay seam at x=0
        const dx = Math.min(x, size - x);
        if (!inPlinth && dx <= 1) {
          r -= 16; g -= 16; b -= 15;
          rv = 248;
          bv = 55;
        }

        const idx = (y * size + x) * 4;
        aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        aImg.data[idx + 3] = 255;

        const rc = Math.max(130, Math.min(255, Math.round(rv)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
        rImg.data[idx + 3] = 255;

        const bc = Math.max(0, Math.min(255, Math.round(bv)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bc;
        bImg.data[idx + 3] = 255;
      }
    }

    albedo.ctx.putImageData(aImg, 0, 0);
    rough.ctx.putImageData(rImg, 0, 0);
    bump.ctx.putImageData(bImg, 0, 0);

    base = {
      map: configureTexture(new THREE.CanvasTexture(albedo.canvas), {
        colorSpace: THREE.SRGBColorSpace,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      }),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rough.canvas), {
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      }),
      bumpMap: configureTexture(new THREE.CanvasTexture(bump.canvas), {
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      }),
    };
    canvasTextureSetCache.set('exterior-wall', base);
  }

  return cloneTextureSet('exterior-wall', base, repeatX, 1);
}

/**
 * Cleanroom T-bar suspended ceiling grid (1.2m x 1.2m = two 1200x600mm acoustic/aluminum tiles):
 * - Crisp extruded anodized T-bar grid frame + soft coffer edge shading
 * - Matte white-grey cleanroom aluminum panel face with subtle micro-grain
 */
export function getCeilingTileTextures(repeatX = 1, repeatY = 1): PbrTextureSet | null {
  let base = canvasTextureSetCache.get('ceiling-tile');
  if (!base) {
    const size = 256;
    const albedo = createCanvasPair(size, size);
    const rough = createCanvasPair(size, size);
    const bump = createCanvasPair(size, size);
    if (!albedo || !rough || !bump) return null;

    const aImg = albedo.ctx.createImageData(size, size);
    const rImg = rough.ctx.createImageData(size, size);
    const bImg = bump.ctx.createImageData(size, size);
    const nFine = createPeriodicNoise(32, 919);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // 1.2m along X (1 tile), 0.6m along Y (2 tiles per 256px => 128px)
        const dx = Math.min(x, size - x);
        const dy = Math.min(y % 128, 128 - (y % 128));
        const dGrid = Math.min(dx, dy);
        const micro = (nFine(x / size, y / size) - 0.5) * 5;

        let r = 238 + micro;
        let g = 240 + micro;
        let b = 238 + micro;
        let rv = 230 + micro * 2;
        let bv = 132 + micro;

        // Subtle FFU acoustic cleanroom micro-perforation dots inside inner tile field
        if (dGrid > 10 && x % 8 === 0 && (y % 128) % 8 === 0) {
          r -= 9; g -= 9; b -= 8;
          rv = 246;
          bv = 104;
        }

        if (dGrid <= 3) {
          // Dark-anodized titanium FFU T-bar grid runner
          r = 148; g = 156; b = 160;
          rv = 134;
          bv = 204;
        } else if (dGrid <= 6) {
          // Recessed coffer shadow around T-bar lip
          const t = (dGrid - 3) / 3;
          r -= 28 * (1 - t);
          g -= 28 * (1 - t);
          b -= 27 * (1 - t);
          rv = 246;
          bv = 70 + 58 * t;
        }

        const idx = (y * size + x) * 4;
        aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        aImg.data[idx + 3] = 255;

        const rc = Math.max(120, Math.min(255, Math.round(rv)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
        rImg.data[idx + 3] = 255;

        const bc = Math.max(0, Math.min(255, Math.round(bv)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bc;
        bImg.data[idx + 3] = 255;
      }
    }

    albedo.ctx.putImageData(aImg, 0, 0);
    rough.ctx.putImageData(rImg, 0, 0);
    bump.ctx.putImageData(bImg, 0, 0);

    base = {
      map: configureTexture(new THREE.CanvasTexture(albedo.canvas), { colorSpace: THREE.SRGBColorSpace }),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rough.canvas)),
      bumpMap: configureTexture(new THREE.CanvasTexture(bump.canvas)),
    };
    canvasTextureSetCache.set('ceiling-tile', base);
  }

  return cloneTextureSet('ceiling-tile', base, repeatX, repeatY);
}

/**
 * ESD dissipative rubber workbench mat (anti-static emerald-teal mat with fine grid/rubber grain).
 */
export function getEsdMatTextures(repeatX = 2, repeatY = 1): PbrTextureSet | null {
  let base = canvasTextureSetCache.get('esd-mat');
  if (!base) {
    const size = 256;
    const albedo = createCanvasPair(size, size);
    const rough = createCanvasPair(size, size);
    const bump = createCanvasPair(size, size);
    if (!albedo || !rough || !bump) return null;

    const aImg = albedo.ctx.createImageData(size, size);
    const rImg = rough.ctx.createImageData(size, size);
    const bImg = bump.ctx.createImageData(size, size);
    const nGrain = createPeriodicNoise(48, 1031);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const gVal = (nGrain(x / size, y / size) - 0.5) * 14;
        const onGrid = (x % 32 === 0 || y % 32 === 0);
        const gridDelta = onGrid ? -9 : 0;

        const idx = (y * size + x) * 4;
        aImg.data[idx] = Math.max(0, Math.min(255, Math.round(58 + gVal * 0.65 + gridDelta)));
        aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(118 + gVal * 0.9 + gridDelta)));
        aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(104 + gVal * 0.75 + gridDelta)));
        aImg.data[idx + 3] = 255;

        const rc = Math.max(170, Math.min(255, Math.round(224 + gVal * 1.4 + (onGrid ? 12 : 0))));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
        rImg.data[idx + 3] = 255;

        const bc = Math.max(0, Math.min(255, Math.round(128 + gVal * 2.2 + (onGrid ? -18 : 0))));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bc;
        bImg.data[idx + 3] = 255;
      }
    }

    albedo.ctx.putImageData(aImg, 0, 0);
    rough.ctx.putImageData(rImg, 0, 0);
    bump.ctx.putImageData(bImg, 0, 0);

    base = {
      map: configureTexture(new THREE.CanvasTexture(albedo.canvas), { colorSpace: THREE.SRGBColorSpace }),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rough.canvas)),
      bumpMap: configureTexture(new THREE.CanvasTexture(bump.canvas)),
    };
    canvasTextureSetCache.set('esd-mat', base);
  }

  return cloneTextureSet('esd-mat', base, repeatX, repeatY);
}

/**
 * Corrugated shipping carton texture (subtle kraft fibers + flute ribbing) for storage racks.
 */
export function getCartonTextures(): PbrTextureSet | null {
  let base = canvasTextureSetCache.get('carton');
  if (!base) {
    const size = 128;
    const albedo = createCanvasPair(size, size);
    const rough = createCanvasPair(size, size);
    const bump = createCanvasPair(size, size);
    if (!albedo || !rough || !bump) return null;

    const aImg = albedo.ctx.createImageData(size, size);
    const rImg = rough.ctx.createImageData(size, size);
    const bImg = bump.ctx.createImageData(size, size);
    const nFiber = createPeriodicNoise(32, 1151);

    for (let y = 0; y < size; y++) {
      const flute = Math.sin((y / size) * Math.PI * 32) * 3.5;
      for (let x = 0; x < size; x++) {
        const fiber = (nFiber(x / size, y / size) - 0.5) * 18;
        const idx = (y * size + x) * 4;
        aImg.data[idx] = Math.max(0, Math.min(255, Math.round(188 + fiber + flute)));
        aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(142 + fiber * 0.8 + flute)));
        aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(86 + fiber * 0.6 + flute * 0.7)));
        aImg.data[idx + 3] = 255;

        const rc = Math.max(200, Math.min(255, Math.round(238 + fiber * 0.9)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
        rImg.data[idx + 3] = 255;

        const bc = Math.max(0, Math.min(255, Math.round(128 + flute * 5 + fiber * 1.4)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bc;
        bImg.data[idx + 3] = 255;
      }
    }

    albedo.ctx.putImageData(aImg, 0, 0);
    rough.ctx.putImageData(rImg, 0, 0);
    bump.ctx.putImageData(bImg, 0, 0);

    base = {
      map: configureTexture(new THREE.CanvasTexture(albedo.canvas), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rough.canvas), { anisotropy: 4 }),
      bumpMap: configureTexture(new THREE.CanvasTexture(bump.canvas), { anisotropy: 4 }),
    };
    canvasTextureSetCache.set('carton', base);
  }
  return base;
}

/**
 * Pure DataTexture micro-surface PBR maps (100% Node-safe, zero DOM dependency):
 * - 'powder-coat': fine multi-octave industrial enamel orange-peel stipple
 * - 'brushed-metal': anisotropic horizontal hairline brushing for anodized aluminum / stainless steel
 */
export function getMicroSurfaceTextures(kind: 'powder-coat' | 'brushed-metal'): MicroSurfaceTextureSet {
  const cached = microTextureCache.get(kind);
  if (cached) return cached;

  const size = 128;
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  if (kind === 'brushed-metal') {
    const nStreak = createPeriodicNoise(64, 1301);
    const nFine = createPeriodicNoise(16, 1423);
    const rand = mulberry32(1531);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      // Directional horizontal brushing frequency blend
      const rowWave =
        Math.sin(y * 1.7) * 9 +
        Math.sin(y * 3.9 + 0.8) * 6 +
        Math.cos(y * 7.3) * 4;
      const rowScratch = rand() > 0.9 ? (rand() - 0.5) * 26 : 0;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Stretched horizontally (low U frequency, high V frequency) for anisotropic look
        const streak = (nStreak(u * 0.125, v) - 0.5) * 24 + (nFine(u * 0.25, v) - 0.5) * 14;
        const fine = (rand() - 0.5) * 6;

        const rv = Math.max(155, Math.min(255, Math.round(218 + rowWave * 1.2 + streak * 0.9 + rowScratch * 0.7)));
        const bv = Math.max(40, Math.min(230, Math.round(128 + rowWave * 2.2 + streak * 1.4 + rowScratch + fine)));

        const i = (y * size + x) * 4;
        roughData[i] = roughData[i + 1] = roughData[i + 2] = rv;
        roughData[i + 3] = 255;
        bumpData[i] = bumpData[i + 1] = bumpData[i + 2] = bv;
        bumpData[i + 3] = 255;
      }
    }
  } else {
    // Industrial powder-coated enamel: isotropic fine stipple + subtle satin undulation
    const nMacro = createPeriodicNoise(16, 1607);
    const nStipple = createPeriodicNoise(64, 1721);
    const rand = mulberry32(1847);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const undulation = (nMacro(u, v) - 0.5) * 18;
        const stipple = (nStipple(u, v) - 0.5) * 28 + (rand() - 0.5) * 12;

        const rv = Math.max(180, Math.min(255, Math.round(228 + undulation * 0.7 + stipple * 0.55)));
        const bv = Math.max(50, Math.min(220, Math.round(128 + undulation * 1.1 + stipple * 1.6)));

        const i = (y * size + x) * 4;
        roughData[i] = roughData[i + 1] = roughData[i + 2] = rv;
        roughData[i + 3] = 255;
        bumpData[i] = bumpData[i + 1] = bumpData[i + 2] = bv;
        bumpData[i + 3] = 255;
      }
    }
  }

  const repeatX = kind === 'brushed-metal' ? 4 : 18;
  const repeatY = kind === 'brushed-metal' ? 14 : 18;

  const makeDataTex = (data: Uint8Array<ArrayBuffer>): THREE.DataTexture => {
    const tex = new THREE.DataTexture(data, size, size);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  const result: MicroSurfaceTextureSet = {
    roughnessMap: makeDataTex(roughData),
    bumpMap: makeDataTex(bumpData),
  };
  microTextureCache.set(kind, result);
  return result;
}

export interface ExhibitionTotemSpec {
  key: string;
  eyebrow: string;
  titleLines: string[];
  subtitle: string;
  code: string;
}

/**
 * Museum-grade obsidian glass architectural gallery display totem texture (Node-safe).
 * Uses only authentic brand/zone copy (zero fabricated telemetry or claims).
 */
export function getExhibitionTotemTexture(spec: ExhibitionTotemSpec): THREE.Texture | null {
  const cacheKey = `totem:${spec.key}`;
  const cached = singleCanvasTextureCache.get(cacheKey);
  if (cached) return cached;

  const pair = createCanvasPair(512, 1024);
  if (!pair) return null;
  const { canvas, ctx } = pair;

  // Deep obsidian architectural glass background with subtle top-to-bottom sheen
  const bg = ctx.createLinearGradient(0, 0, 512, 1024);
  bg.addColorStop(0, '#0c161a');
  bg.addColorStop(0.45, '#091115');
  bg.addColorStop(1, '#060c0f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle architectural grid lines in background
  ctx.strokeStyle = 'rgba(180, 210, 206, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < 512; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 32);
    ctx.lineTo(gx, 992);
    ctx.stroke();
  }
  for (let gy = 48; gy < 1024; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(32, gy);
    ctx.lineTo(480, gy);
    ctx.stroke();
  }

  // Soft diagonal optical glass sheen
  const glaze = ctx.createLinearGradient(0, 0, 512, 720);
  glaze.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
  glaze.addColorStop(0.32, 'rgba(255, 255, 255, 0.015)');
  glaze.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glaze;
  ctx.fillRect(0, 0, 512, 1024);

  // Champagne-brass architectural perimeter hairline
  ctx.strokeStyle = 'rgba(201, 156, 73, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 976);

  // Top emerald architectural status light bar & station code
  ctx.fillStyle = '#34d399';
  ctx.fillRect(48, 74, 54, 4);
  ctx.fillStyle = '#c99c49';
  ctx.fillRect(110, 74, 22, 4);

  ctx.fillStyle = 'rgba(201, 156, 73, 0.88)';
  ctx.font = '600 18px "SF Mono", Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(spec.code, 48, 96);

  // Eyebrow English architectural label
  ctx.fillStyle = 'rgba(182, 206, 202, 0.72)';
  ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
  ctx.fillText(spec.eyebrow, 48, 178);

  // Thin horizontal hairline divider
  ctx.fillStyle = 'rgba(201, 156, 73, 0.35)';
  ctx.fillRect(48, 214, 416, 1);

  // Main Chinese architectural headline
  ctx.fillStyle = '#eef4f2';
  ctx.font = '600 44px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  spec.titleLines.forEach((line, idx) => {
    ctx.fillText(line, 48, 256 + idx * 64);
  });

  // Subtitle process cue
  const subY = 266 + spec.titleLines.length * 64 + 26;
  ctx.fillStyle = 'rgba(164, 212, 194, 0.88)';
  ctx.font = '400 22px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  ctx.fillText(spec.subtitle, 48, subY);

  // Minimal architectural precision reticle emblem at lower third
  const cx = 256;
  const cy = 690;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(201, 156, 73, 0.32)';
  ctx.beginPath();
  ctx.arc(cx, cy, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(238, 244, 242, 0.18)';
  ctx.beginPath();
  ctx.moveTo(cx - 110, cy);
  ctx.lineTo(cx + 110, cy);
  ctx.moveTo(cx, cy - 110);
  ctx.lineTo(cx, cy + 110);
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Bottom cleanroom gallery footer hairline
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(48, 902, 416, 1);
  ctx.fillStyle = 'rgba(182, 206, 202, 0.56)';
  ctx.font = '500 15px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
  ctx.fillText('HUIMING SMART FACTORY · EXHIBITION GALLERY', 48, 926);

  const tex = configureTexture(new THREE.CanvasTexture(canvas), {
    colorSpace: THREE.SRGBColorSpace,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    anisotropy: 4,
  });
  singleCanvasTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Dispose all cached procedural textures (safe cleanup helper for tests / unmount).
 */
export function disposeProceduralTextures(): void {
  for (const set of clonedTextureCache.values()) {
    set.map.dispose();
    set.roughnessMap.dispose();
    set.bumpMap.dispose();
  }
  clonedTextureCache.clear();

  for (const set of canvasTextureSetCache.values()) {
    set.map.dispose();
    set.roughnessMap.dispose();
    set.bumpMap.dispose();
  }
  canvasTextureSetCache.clear();

  for (const set of microTextureCache.values()) {
    set.roughnessMap.dispose();
    set.bumpMap.dispose();
  }
  microTextureCache.clear();

  for (const tex of singleCanvasTextureCache.values()) {
    tex.dispose();
  }
  singleCanvasTextureCache.clear();
}
