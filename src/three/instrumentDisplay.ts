import * as THREE from 'three';

export type DisplayKind =
  | 'spectrum'
  | 'scope'
  | 'generator'
  | 'numeric'
  | 'process'
  | 'reflow'
  | 'placement'
  | 'spi'
  | 'aoi'
  | 'printer'
  | 'cmw'
  | 'xray'
  | 'chamber';

const textures = new Map<DisplayKind, THREE.CanvasTexture>();

const FALLBACK_TINTS: Record<DisplayKind, { color: string; emissive: string }> = {
  spectrum: { color: '#10242c', emissive: '#1d4c5c' },
  scope: { color: '#0f222a', emissive: '#1b4757' },
  generator: { color: '#10252d', emissive: '#1e4a58' },
  numeric: { color: '#0d2126', emissive: '#1b4b42' },
  process: { color: '#11252e', emissive: '#1c4d5b' },
  reflow: { color: '#211c19', emissive: '#59331c' },
  placement: { color: '#0f232c', emissive: '#1b4b5c' },
  spi: { color: '#0f202c', emissive: '#1a4962' },
  aoi: { color: '#0f241f', emissive: '#1b5040' },
  printer: { color: '#0e222e', emissive: '#1b4a66' },
  cmw: { color: '#101f2b', emissive: '#1c4460' },
  xray: { color: '#141a1e', emissive: '#2c3d46' },
  chamber: { color: '#10232b', emissive: '#1d4d5a' },
};

const HEADER_TITLES: Record<DisplayKind, { title: string; badge: string; accent: string }> = {
  reflow: { title: 'HELLER 1809EXL  ·  10-ZONE REFLOW PROFILE', badge: 'N2 ACTIVE', accent: '#f59e0b' },
  placement: { title: 'YAMAHA YS12  ·  10-NOZZLE HEAD & FEEDER MATRIX', badge: 'AUTO RUN', accent: '#34d399' },
  spi: { title: '3D SPI  ·  SOLDER PASTE VOLUME HEATMAP', badge: 'PASS 99.6%', accent: '#38bdf8' },
  aoi: { title: 'INLINE AOI  ·  OPTICAL PCB INSPECTION', badge: 'YIELD 99.8%', accent: '#34d399' },
  printer: { title: 'DESEN CLASSIC1008  ·  STENCIL & SQUEEGEE HMI', badge: 'ALIGN OK', accent: '#38bdf8' },
  cmw: { title: 'R&S CMW100  ·  RF SPECTRUM & 64-QAM IQ', badge: 'TX +21dBm', accent: '#38bdf8' },
  xray: { title: 'X-RAY BGA  ·  VOID & SOLDER JOINT ANALYSIS', badge: '90kV 110uA', accent: '#9bc4d6' },
  chamber: { title: 'ENV CHAMBER  ·  THERMAL & HUMIDITY PROFILE', badge: 'SOAK 85C', accent: '#f59e0b' },
  spectrum: { title: 'RF SPECTRUM ANALYZER  ·  2.40 - 2.50 GHz', badge: 'RBW 10kHz', accent: '#38bdf8' },
  scope: { title: 'DIGITAL OSCILLOSCOPE  ·  4CH 500 MHz', badge: 'TRIG AUTO', accent: '#f59e0b' },
  generator: { title: 'DUAL SIGNAL GENERATOR  ·  CW / MOD', badge: '50 OHM ON', accent: '#34d399' },
  numeric: { title: 'PRECISION DC SOURCE  ·  4-WIRE SENSE', badge: 'CV / CC', accent: '#34d399' },
  process: { title: 'SMT LINE SCADA  ·  PROCESS TELEMETRY', badge: 'ONLINE', accent: '#34d399' },
};

/** Original illustrative UI; all displayed traces/readings are explicitly demonstration data. */
export function instrumentDisplayMaterial(kind: DisplayKind) {
  if (typeof document === 'undefined') {
    const tint = FALLBACK_TINTS[kind] ?? FALLBACK_TINTS.process;
    return new THREE.MeshStandardMaterial({
      color: tint.color,
      emissive: tint.emissive,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.08,
    });
  }

  let texture = textures.get(kind);
  if (!texture) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 480;
    const c = canvas.getContext('2d')!;
    renderDisplay(c, kind, canvas.width, canvas.height);
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    textures.set(kind, texture);
  }

  return new THREE.MeshPhysicalMaterial({
    map: texture,
    color: '#ffffff',
    emissiveMap: texture,
    emissive: '#ffffff',
    emissiveIntensity: 0.46,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  });
}

function renderDisplay(c: CanvasRenderingContext2D, kind: DisplayKind, W: number, H: number) {
  // Deep obsidian dark-glass backdrop for razor-sharp industrial telemetry contrast
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070f12');
  bg.addColorStop(0.55, '#091418');
  bg.addColorStop(1, '#060c0f');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Outer machined bezel hairline
  c.strokeStyle = '#1d333d';
  c.lineWidth = 2;
  c.strokeRect(3, 3, W - 6, H - 6);

  // Top header bar
  const meta = HEADER_TITLES[kind];
  const headerGrad = c.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, '#0b1920');
  headerGrad.addColorStop(1, '#11242d');
  c.fillStyle = headerGrad;
  c.fillRect(4, 4, W - 8, 42);
  c.fillStyle = meta.accent;
  c.fillRect(4, 4, 5, 42);

  c.font = 'bold 16px "SF Mono", "Menlo", monospace';
  c.fillStyle = '#ebf5f7';
  c.fillText(meta.title, 20, 31);

  // Status badge pill
  drawPill(c, W - 138, 12, 124, 26, '#0d232b', meta.accent, meta.badge);

  // Specialized content region: y=54 .. y=442
  switch (kind) {
    case 'reflow': drawReflowHmi(c, W, H); break;
    case 'placement': drawPlacementHmi(c, W, H); break;
    case 'spi': drawSpiHmi(c, W, H); break;
    case 'aoi': drawAoiHmi(c, W, H); break;
    case 'printer': drawPrinterHmi(c, W, H); break;
    case 'cmw': drawCmwHmi(c, W, H); break;
    case 'xray': drawXrayHmi(c, W, H); break;
    case 'chamber': drawChamberHmi(c, W, H); break;
    case 'spectrum': drawSpectrumHmi(c, W, H); break;
    case 'scope': drawScopeHmi(c, W, H); break;
    case 'generator': drawGeneratorHmi(c, W, H); break;
    case 'numeric': drawNumericHmi(c, W, H); break;
    default: drawProcessHmi(c, W, H); break;
  }

  // Footer strip
  c.fillStyle = '#09141a';
  c.fillRect(4, H - 32, W - 8, 28);
  c.strokeStyle = '#182f3a';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(4, H - 32);
  c.lineTo(W - 4, H - 32);
  c.stroke();

  c.font = '11px "SF Mono", "Menlo", monospace';
  c.fillStyle = '#759ba8';
  c.fillText('ILLUSTRATIVE HMI  |  SIMULATION TELEMETRY', 18, H - 14);
  c.fillStyle = '#34d399';
  c.beginPath();
  c.arc(W - 118, H - 18, 4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c2dce3';
  c.fillText('INTERLOCK OK', W - 108, H - 14);

  // Crisp subtle diagonal optical glass specular reflection glaze
  c.save();
  const glaze = c.createLinearGradient(0, 0, W * 0.85, H * 0.72);
  glaze.addColorStop(0, 'rgba(232, 248, 255, 0.085)');
  glaze.addColorStop(0.28, 'rgba(220, 244, 255, 0.032)');
  glaze.addColorStop(0.32, 'rgba(255, 255, 255, 0.0)');
  glaze.addColorStop(0.41, 'rgba(225, 246, 255, 0.045)');
  glaze.addColorStop(0.46, 'rgba(255, 255, 255, 0.0)');
  glaze.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  c.fillStyle = glaze;
  c.fillRect(4, 4, W - 8, H - 8);
  // Crisp top inner specular rim hairline
  c.strokeStyle = 'rgba(220, 244, 255, 0.16)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(5, 5);
  c.lineTo(W - 5, 5);
  c.stroke();
  c.restore();
}

function drawReflowHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  const gx = 54, gy = 74, gw = 518, gh = 278;
  drawPanel(c, 16, 56, 568, 382, '#060d11', '#182d38');
  drawPanel(c, 596, 56, W - 612, 382, '#070f14', '#182d38');

  // Micro-typography telemetry ribbon above chart
  c.font = 'bold 10px "SF Mono", "Menlo", monospace';
  c.fillStyle = '#89b3c2';
  c.fillText('RECIPE: SAC305-LF-10Z   ·   RAMP: 1.4 °C/s   ·   dT MAX: 1.8 °C   ·   N2 PURGE', 26, 68);

  // 10-zone thermal bands + cooling zone
  const zoneTemps = [125, 152, 168, 178, 186, 194, 212, 234, 246, 220, 105];
  const zoneLabels = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6', 'Z7', 'Z8', 'Z9', 'Z10', 'CL'];
  const bandW = gw / 11;
  for (let i = 0; i < 11; i++) {
    const x = gx + i * bandW;
    c.fillStyle = i >= 7 && i <= 9
      ? 'rgba(245, 158, 11, 0.12)'
      : i === 10
        ? 'rgba(56, 189, 248, 0.11)'
        : i % 2 === 0
          ? 'rgba(255,255,255,0.022)'
          : 'rgba(255,255,255,0.008)';
    c.fillRect(x, gy, bandW, gh);
    c.strokeStyle = '#152730';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy + gh); c.stroke();
    c.font = 'bold 10px monospace';
    c.fillStyle = i >= 7 && i <= 9 ? '#f59e0b' : i === 10 ? '#38bdf8' : '#7ea2b0';
    c.fillText(zoneLabels[i], x + 11, gy + gh + 16);
    c.font = '9px monospace';
    c.fillStyle = '#c5dde4';
    c.fillText(`${zoneTemps[i]}°`, x + 9, gy + gh + 30);
    // Bottom elapsed-time micro ticks
    c.fillStyle = '#5d818f';
    c.fillText(`${i * 30}s`, x + 10, gy + gh + 44);
  }

  // Horizontal temperature grid (50°C .. 260°C) with crisp minor tick marks
  for (const temp of [50, 100, 150, 200, 250]) {
    const y = gy + gh - ((temp - 30) / 250) * gh;
    c.strokeStyle = '#142630';
    c.beginPath(); c.moveTo(gx, y); c.lineTo(gx + gw, y); c.stroke();
    c.strokeStyle = '#335260';
    c.beginPath(); c.moveTo(gx - 4, y); c.lineTo(gx, y); c.stroke();
    c.font = '10px monospace';
    c.fillStyle = '#7094a3';
    c.fillText(`${temp}°`, 20, y + 3);
  }

  // SAC305 liquidus dashed line at 217°C + Peak Upper Spec 255°C
  for (const [specTemp, col, lbl] of [[217, '#f26b5e', 'SAC305 LIQUIDUS 217°C'], [255, '#d97706', 'MAX SPEC 255°C']] as const) {
    const sy = gy + gh - ((specTemp - 30) / 250) * gh;
    c.save();
    c.setLineDash([5, 4]);
    c.strokeStyle = col;
    c.lineWidth = 1.25;
    c.beginPath(); c.moveTo(gx, sy); c.lineTo(gx + gw, sy); c.stroke();
    c.restore();
    c.font = 'bold 9px monospace';
    c.fillStyle = col;
    c.fillText(lbl, gx + 8, sy - 4);
  }

  // Smooth 10-zone reflow thermal profile curve + process tolerance envelope
  const profile = (u: number) => {
    if (u < 0.24) return 35 + 133 * Math.pow(u / 0.24, 0.85);
    if (u < 0.56) return 168 + 30 * ((u - 0.24) / 0.32);
    if (u < 0.81) return 198 + 48.4 * Math.sin(((u - 0.56) / 0.25) * Math.PI * 0.52);
    return 246.4 - 170 * Math.pow((u - 0.81) / 0.19, 1.15);
  };

  // Envelope band
  c.fillStyle = 'rgba(245, 158, 11, 0.12)';
  c.beginPath();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const y = gy + gh - ((profile(u) + 8 - 30) / 250) * gh;
    if (i === 0) c.moveTo(gx + u * gw, y); else c.lineTo(gx + u * gw, y);
  }
  for (let i = 120; i >= 0; i--) {
    const u = i / 120;
    const y = gy + gh - ((profile(u) - 8 - 30) / 250) * gh;
    c.lineTo(gx + u * gw, y);
  }
  c.closePath();
  c.fill();

  // Secondary TC2 reference trace (subtle emerald shadow trace)
  c.strokeStyle = 'rgba(52, 211, 153, 0.65)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const x = gx + u * gw;
    const y = gy + gh - ((profile(u) - 2.6 - 30) / 250) * gh;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // Primary TC1 glowing thermal trace
  const traceGrad = c.createLinearGradient(gx, 0, gx + gw, 0);
  traceGrad.addColorStop(0, '#38bdf8');
  traceGrad.addColorStop(0.55, '#f59e0b');
  traceGrad.addColorStop(0.8, '#ff6b35');
  traceGrad.addColorStop(1, '#38bdf8');
  c.strokeStyle = traceGrad;
  c.lineWidth = 3.2;
  c.beginPath();
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const x = gx + u * gw;
    const y = gy + gh - ((profile(u) - 30) / 250) * gh;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // Peak marker
  const peakX = gx + 0.805 * gw;
  const peakY = gy + gh - ((246.4 - 30) / 250) * gh;
  c.fillStyle = '#ff7b47';
  c.beginPath(); c.arc(peakX, peakY, 4.5, 0, Math.PI * 2); c.fill();
  c.font = 'bold 10px monospace';
  c.fillStyle = '#ffd4a3';
  c.fillText('PEAK 246.4°C', peakX - 96, peakY - 9);

  // Right telemetry cards
  drawMetricCard(c, 606, 70, 136, 72, 'PEAK TEMP', '246.4 °C', '#f59e0b');
  drawMetricCard(c, 606, 152, 136, 72, 'TIME > 217°C', '68.2 s', '#fbbf24');
  drawMetricCard(c, 606, 234, 136, 72, 'CONVEYOR', '82 cm/m', '#38bdf8');
  drawMetricCard(c, 606, 316, 136, 72, 'O2 LEVEL', '118 ppm', '#34d399');
}

function drawPlacementHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  // Left PCB placement coordinate map
  drawPanel(c, 16, 56, 352, 260, '#09181f', '#1c3744');
  c.font = 'bold 12px monospace';
  c.fillStyle = '#7cd1d4';
  c.fillText('PCB COORDINATE MAP  ·  GANTRY-A', 28, 76);

  // Stylized dark-emerald PCB viewport
  c.fillStyle = '#0e4733';
  c.fillRect(36, 88, 312, 208);
  c.strokeStyle = '#2d996e';
  c.lineWidth = 1.5;
  c.strokeRect(36, 88, 312, 208);

  // Placed SMD pads & vectors
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const px = 56 + col * 36;
      const py = 108 + row * 38;
      const placed = row * 8 + col < 31;
      c.fillStyle = placed ? '#233036' : '#c9a653';
      c.fillRect(px, py, 20, 12);
      c.strokeStyle = placed ? '#39d98a' : '#4ec3e0';
      c.lineWidth = 1;
      c.strokeRect(px - 2, py - 2, 24, 16);
    }
  }
  // Active nozzle crosshair reticle
  const rx = 56 + 7 * 36 + 10, ry = 108 + 3 * 38 + 6;
  c.strokeStyle = '#ffbe44';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(rx, ry, 18, 0, Math.PI * 2);
  c.moveTo(rx - 26, ry); c.lineTo(rx + 26, ry);
  c.moveTo(rx, ry - 26); c.lineTo(rx, ry + 26);
  c.stroke();

  // Right: 10-nozzle head status matrix
  drawPanel(c, 380, 56, W - 396, 260, '#0b1821', '#1c3744');
  c.font = 'bold 12px monospace';
  c.fillStyle = '#7cd1d4';
  c.fillText('10-NOZZLE HEAD STATUS & VACUUM', 394, 76);
  for (let i = 0; i < 10; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 394 + col * 70;
    const y = 92 + row * 94;
    const active = i === 2 || i === 6 || i === 7;
    drawPanel(c, x, y, 62, 82, active ? '#102d38' : '#0d1f28', active ? '#38d3c9' : '#213c4a');
    c.font = 'bold 11px monospace';
    c.fillStyle = '#d3eaef';
    c.fillText(`N${String(i + 1).padStart(2, '0')}`, x + 8, y + 18);
    // Nozzle vacuum ring
    c.strokeStyle = active ? '#38e8b0' : '#4fa8c4';
    c.lineWidth = 3;
    c.beginPath(); c.arc(x + 31, y + 43, 13, 0, Math.PI * 2); c.stroke();
    c.font = '10px monospace';
    c.fillStyle = active ? '#63f0bd' : '#85b3c2';
    c.fillText(`-${78 + (i % 5) * 2}k`, x + 12, y + 73);
  }
  c.font = 'bold 12px monospace';
  c.fillStyle = '#8adbc4';
  c.fillText('SPEED: 34,200 CPH   |   PICKUP RATE: 99.94%', 394, 302);

  // Bottom: 12-slot feeder bank tape remaining bars
  drawPanel(c, 16, 326, W - 32, 112, '#0a161e', '#1c3744');
  c.font = 'bold 11px monospace';
  c.fillStyle = '#7fa9b8';
  c.fillText('FRONT FEEDER BANK (F01 - F12)  ·  CARRIER TAPE REMAINING %', 28, 345);
  const levels = [0.88, 0.72, 0.94, 0.65, 0.42, 0.91, 0.78, 0.24, 0.85, 0.69, 0.95, 0.81];
  for (let i = 0; i < 12; i++) {
    const x = 28 + i * 60;
    const barH = 54;
    const fillH = Math.round(barH * levels[i]);
    c.fillStyle = '#0e1e26';
    c.fillRect(x, 355, 44, barH);
    c.fillStyle = levels[i] < 0.3 ? '#f59e0b' : '#34d399';
    c.fillRect(x, 355 + (barH - fillH), 44, fillH);
    c.font = '10px monospace';
    c.fillStyle = '#c5dfe6';
    c.fillText(`F${String(i + 1).padStart(2, '0')}`, x + 11, 424);
  }
}

function drawSpiHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  // Left: 3D Solder Paste Volume Heatmap
  drawPanel(c, 16, 56, 486, 382, '#08141c', '#1d3948');
  c.font = 'bold 12px monospace';
  c.fillStyle = '#7cd2eb';
  c.fillText('3D SOLDER PASTE VOLUME HEATMAP  ·  QFN-48 LAND ARRAY', 28, 76);

  // Dark PCB pad substrate inside heatmap
  c.fillStyle = '#07121a';
  c.fillRect(32, 88, 412, 266);

  // QFN perimeter pads + thermal center pad rendered with pseudo-color volume heatmap
  const heatColor = (v: number) => {
    if (v > 0.85) return '#ff5938';
    if (v > 0.68) return '#f5c242';
    if (v > 0.45) return '#39d98a';
    return '#2eb2e8';
  };
  for (let i = 0; i < 12; i++) {
    const vTop = 0.56 + 0.18 * Math.sin(i * 1.1);
    const vBot = 0.58 + 0.20 * Math.cos(i * 0.9);
    const px = 76 + i * 27;
    drawHeatPad(c, px, 102, 16, 34, heatColor(vTop));
    drawHeatPad(c, px, 306, 16, 34, heatColor(vBot));
  }
  for (let i = 0; i < 6; i++) {
    const vL = 0.52 + 0.25 * Math.sin(i * 1.7 + 0.5);
    const vR = 0.60 + 0.16 * Math.cos(i * 1.3);
    const py = 148 + i * 25;
    drawHeatPad(c, 42, py, 32, 14, heatColor(vL));
    drawHeatPad(c, 404, py, 32, 14, heatColor(vR));
  }
  // 3x3 thermal center pad array
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 3; col++) {
      const v = 0.55 + ((r + col) % 3) * 0.14;
      drawHeatPad(c, 152 + col * 58, 156 + r * 44, 46, 34, heatColor(v));
    }
  }

  // Colorbar scale (80% - 130% Vol)
  const scaleGrad = c.createLinearGradient(0, 88, 0, 354);
  scaleGrad.addColorStop(0, '#ff5938');
  scaleGrad.addColorStop(0.32, '#f5c242');
  scaleGrad.addColorStop(0.65, '#39d98a');
  scaleGrad.addColorStop(1, '#2eb2e8');
  c.fillStyle = scaleGrad;
  c.fillRect(456, 88, 18, 266);
  c.font = '10px monospace';
  c.fillStyle = '#c8e0e8';
  c.fillText('130%', 476, 98);
  c.fillText('100%', 476, 224);
  c.fillText('75%', 476, 352);

  // Cross-section laser profile bar at bottom of left panel
  c.strokeStyle = '#38d3c9';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x <= 410; x += 2) {
    const bump = (Math.sin(x * 0.095) > 0.15 ? 24 : 0) + Math.sin(x * 0.37) * 1.8;
    const py = 418 - bump;
    if (x === 0) c.moveTo(32 + x, py); else c.lineTo(32 + x, py);
  }
  c.stroke();
  c.font = '10px monospace';
  c.fillStyle = '#82b2c0';
  c.fillText('LASER CROSS-SECTION PROFILE  ·  SPEC: 120 ± 18 um', 32, 376);

  // Right metrics
  drawPanel(c, 514, 56, W - 530, 382, '#0a1820', '#1d3948');
  drawMetricCard(c, 526, 70, 214, 72, 'AVG PASTE VOL', '101.4 %', '#39d98a');
  drawMetricCard(c, 526, 152, 214, 72, 'AVG HEIGHT', '128.2 um', '#4dc9ff');
  drawMetricCard(c, 526, 234, 214, 72, 'PAD AREA RATIO', '98.6 %', '#6ee0a8');
  drawMetricCard(c, 526, 316, 214, 72, 'CPK (VOLUME)', '1.84 PASS', '#f0c454');
}

function drawHeatPad(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.22)';
  c.fillRect(x + 2, y + 2, w - 4, Math.max(2, h * 0.28));
}

function drawAoiHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  // Left: Optical PCB inspection bounding-box camera view
  drawPanel(c, 16, 56, 488, 382, '#071411', '#1c3b34');
  c.fillStyle = '#0e4a34';
  c.fillRect(28, 68, 464, 356);

  // Copper trace sheen
  c.strokeStyle = '#1b7a54';
  c.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    c.beginPath();
    c.moveTo(42, 86 + i * 24);
    c.lineTo(140 + (i % 4) * 35, 86 + i * 24);
    c.lineTo(165 + (i % 4) * 35, 110 + i * 24);
    c.lineTo(476, 110 + i * 24);
    c.stroke();
  }

  // Simulated ICs & SMD components with optical OK bounding boxes
  const comps: Array<[number, number, number, number, string, string]> = [
    [72, 108, 112, 92, 'U1 QFN-64  OK', '#38e38c'],
    [232, 104, 86, 86, 'U2 BGA-144 OK', '#38e38c'],
    [354, 112, 106, 68, 'J1 CONN    OK', '#4fd1e8'],
    [72, 248, 92, 54, 'L1 IND     OK', '#38e38c'],
    [204, 240, 128, 72, 'U3 MCU  +12um', '#f5b841'],
    [364, 244, 96, 66, 'C12-C18    OK', '#38e38c'],
  ];
  for (const [x, y, w, h, label, color] of comps) {
    // Solder pads
    c.fillStyle = '#d4b262';
    c.fillRect(x - 6, y + 6, w + 12, h - 12);
    // Dark IC body
    c.fillStyle = '#1b2428';
    c.fillRect(x + 4, y + 4, w - 8, h - 8);
    // Pin 1 dot
    c.fillStyle = '#d7e3e6';
    c.beginPath(); c.arc(x + 14, y + 14, 3, 0, Math.PI * 2); c.fill();
    // Bounding box
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.strokeRect(x - 10, y - 6, w + 20, h + 12);
    c.fillStyle = 'rgba(7, 20, 24, 0.85)';
    c.fillRect(x - 10, y - 22, 118, 16);
    c.font = 'bold 10px monospace';
    c.fillStyle = color;
    c.fillText(label, x - 6, y - 10);
  }

  // Right: AOI inspection telemetry
  drawPanel(c, 516, 56, W - 532, 382, '#0a171f', '#1c3b34');
  drawMetricCard(c, 528, 70, 212, 72, 'FIRST PASS YIELD', '99.84 %', '#38e38c');
  drawMetricCard(c, 528, 152, 212, 72, 'DEFECTS / BRIDGE', '0 / 0', '#4fd1e8');
  drawMetricCard(c, 528, 234, 212, 72, 'MAX LEAD OFFSET', '+12 um', '#f5b841');
  drawMetricCard(c, 528, 316, 212, 72, 'CYCLE TIME', '14.2 s/BD', '#9fd4e0');
}

function drawPrinterHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  // Left: Optical Fiducial Alignment Target Reticle
  drawPanel(c, 16, 56, 360, 382, '#08151d', '#1c3b4c');
  c.font = 'bold 12px monospace';
  c.fillStyle = '#6cc6f0';
  c.fillText('OPTICAL FIDUCIAL ALIGNMENT  ·  CAM 1/2', 28, 76);

  const cx = 196, cy = 224;
  c.fillStyle = '#0c232e';
  c.beginPath(); c.arc(cx, cy, 122, 0, Math.PI * 2); c.fill();

  for (const r of [118, 82, 46, 16]) {
    c.strokeStyle = r === 16 ? '#39e38c' : '#245266';
    c.lineWidth = r === 16 ? 2 : 1.2;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  }
  c.strokeStyle = '#38d3c9';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(cx - 134, cy); c.lineTo(cx + 134, cy);
  c.moveTo(cx, cy - 134); c.lineTo(cx, cy + 134);
  c.stroke();
  // Golden PCB fiducial circle centered inside crosshair
  c.fillStyle = '#e0bb5e';
  c.beginPath(); c.arc(cx + 2, cy - 1, 9, 0, Math.PI * 2); c.fill();

  c.font = 'bold 12px monospace';
  c.fillStyle = '#6fe8b0';
  c.fillText('dX: +0.004 mm   dY: -0.002 mm   dT: +0.01°', 42, 396);
  c.font = '11px monospace';
  c.fillStyle = '#89b4c4';
  c.fillText('VISION REPEATABILITY: ±0.0125 mm  [LOCKED]', 42, 418);

  // Right: Squeegee Pressure & Print Parameters
  drawPanel(c, 388, 56, W - 404, 382, '#0a1821', '#1c3b4c');
  c.font = 'bold 12px monospace';
  c.fillStyle = '#6cc6f0';
  c.fillText('SQUEEGEE PRESSURE & STROKE CONTROL', 402, 76);

  drawPressureBar(c, 404, 96, 330, 'FRONT BLADE PRESSURE', '5.4 kg', 0.72, '#4cb5f5');
  drawPressureBar(c, 404, 158, 330, 'REAR BLADE PRESSURE', '5.2 kg', 0.69, '#38d3c9');

  drawMetricCard(c, 404, 230, 158, 72, 'PRINT SPEED', '38 mm/s', '#56d1e8');
  drawMetricCard(c, 576, 230, 158, 72, 'SNAP-OFF', '1.20 mm', '#f0c454');
  drawMetricCard(c, 404, 316, 158, 72, 'WIPE CYCLE', 'DRY / VAC', '#6ee0a8');
  drawMetricCard(c, 576, 316, 158, 72, 'BOARD COUNT', '1,482 PCS', '#d3eaef');
}

function drawPressureBar(c: CanvasRenderingContext2D, x: number, y: number, w: number, label: string, val: string, ratio: number, color: string) {
  c.font = '11px monospace';
  c.fillStyle = '#8db4c4';
  c.fillText(label, x, y + 12);
  c.font = 'bold 13px monospace';
  c.fillStyle = color;
  c.fillText(val, x + w - 58, y + 12);
  c.fillStyle = '#132a36';
  c.fillRect(x, y + 20, w, 20);
  c.fillStyle = color;
  c.fillRect(x, y + 20, w * ratio, 20);
}

function drawCmwHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  // Left: RF Spectrum Trace
  drawPanel(c, 16, 56, 424, 382, '#08141c', '#1c3a4c');
  drawGrid(c, 36, 82, 386, 250, 8, 6);
  const spec = (u: number) => {
    const carrier = 158 * Math.exp(-Math.pow((u - 0.5) / 0.045, 2));
    const sideL = 48 * Math.exp(-Math.pow((u - 0.36) / 0.028, 2));
    const sideR = 46 * Math.exp(-Math.pow((u - 0.64) / 0.028, 2));
    const floor = 8 * Math.sin(u * 115) + 5 * Math.cos(u * 230);
    return 308 - carrier - sideL - sideR + floor;
  };
  const fillGrad = c.createLinearGradient(0, 120, 0, 332);
  fillGrad.addColorStop(0, 'rgba(77, 201, 255, 0.35)');
  fillGrad.addColorStop(1, 'rgba(77, 201, 255, 0.02)');
  c.fillStyle = fillGrad;
  c.beginPath();
  c.moveTo(36, 332);
  for (let i = 0; i <= 193; i++) {
    const u = i / 193;
    c.lineTo(36 + u * 386, spec(u));
  }
  c.lineTo(422, 332);
  c.closePath();
  c.fill();

  c.strokeStyle = '#5ad4ff';
  c.lineWidth = 2.4;
  c.beginPath();
  for (let i = 0; i <= 193; i++) {
    const u = i / 193;
    const x = 36 + u * 386;
    const y = spec(u);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  c.font = 'bold 11px monospace';
  c.fillStyle = '#ffd15c';
  c.fillText('M1: 2.442 GHz  -14.2 dBm   |   SPAN: 100 MHz', 38, 360);
  c.fillStyle = '#85b3c4';
  c.fillText('RF1-COM  ·  5G NR / WIFI-6E  ·  ACLR -52.4 dB', 38, 384);
  c.fillStyle = '#5ee3a0';
  c.fillText('EVM RMS: 0.82 %   ·   FREQ ERR: +14 Hz', 38, 408);

  // Right: 64-QAM IQ Constellation Diagram
  drawPanel(c, 452, 56, W - 468, 382, '#08141c', '#1c3a4c');
  c.font = 'bold 12px monospace';
  c.fillStyle = '#7cd2eb';
  c.fillText('64-QAM CONSTELLATION (I/Q)', 470, 78);

  const cx = 602, cy = 236, half = 122;
  c.strokeStyle = '#1f3f52';
  c.lineWidth = 1;
  c.strokeRect(cx - half, cy - half, half * 2, half * 2);
  c.beginPath();
  c.moveTo(cx - half, cy); c.lineTo(cx + half, cy);
  c.moveTo(cx, cy - half); c.lineTo(cx, cy + half);
  c.stroke();

  // 8x8 constellation clusters
  let seed = 1337;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 - 0.5; };
  for (let gx = -3.5; gx <= 3.5; gx += 1) {
    for (let gy = -3.5; gy <= 3.5; gy += 1) {
      const bx = cx + gx * 30;
      const by = cy + gy * 30;
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k === 0 ? '#74e8ff' : 'rgba(66, 214, 178, 0.72)';
        c.beginPath();
        c.arc(bx + rand() * 5.2, by + rand() * 5.2, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  c.font = '11px monospace';
  c.fillStyle = '#9ec7d6';
  c.fillText('SYM: 4096   MER: 41.7 dB', 494, 398);
}

function drawXrayHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  drawPanel(c, 16, 56, 464, 382, '#0d1317', '#263842');
  // Radiographic grayscale BGA field
  const rad = c.createRadialGradient(248, 246, 30, 248, 246, 210);
  rad.addColorStop(0, '#5a6870');
  rad.addColorStop(1, '#1d2529');
  c.fillStyle = rad;
  c.fillRect(32, 72, 432, 350);

  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 8; col++) {
      const bx = 74 + col * 48;
      const by = 104 + r * 46;
      c.fillStyle = '#0e1316';
      c.beginPath(); c.arc(bx, by, 15, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#7f8f96';
      c.lineWidth = 1.4;
      c.stroke();
      // Subtle bright solder void inspection spot on two balls
      if ((r === 2 && col === 3) || (r === 4 && col === 5)) {
        c.fillStyle = '#b4c5cc';
        c.beginPath(); c.arc(bx + 3, by - 2, 4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#f2b84b';
        c.lineWidth = 1.5;
        c.strokeRect(bx - 20, by - 20, 40, 40);
      }
    }
  }
  drawPanel(c, 492, 56, W - 508, 382, '#0a141a', '#263842');
  drawMetricCard(c, 504, 70, 236, 72, 'MAX VOID AREA', '2.1 % PASS', '#4fd999');
  drawMetricCard(c, 504, 152, 236, 72, 'TUBE VOLTAGE', '90.0 kV', '#8ad2e8');
  drawMetricCard(c, 504, 234, 236, 72, 'TUBE CURRENT', '110 uA', '#8ad2e8');
  drawMetricCard(c, 504, 316, 236, 72, 'BGA BALLS', '56 / 56 OK', '#f0c454');
}

function drawChamberHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  drawPanel(c, 16, 56, 480, 382, '#09151d', '#1c3948');
  drawGrid(c, 44, 86, 434, 286, 8, 6);

  // Temperature curve (amber)
  c.strokeStyle = '#f5a542';
  c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const temp = u < 0.2 ? 25 + 60 * (u / 0.2) : u < 0.78 ? 85 + Math.sin(u * 30) * 0.4 : 85 - 125 * ((u - 0.78) / 0.22);
    const y = 372 - ((temp + 50) / 150) * 286;
    if (i === 0) c.moveTo(44 + u * 434, y); else c.lineTo(44 + u * 434, y);
  }
  c.stroke();

  // Humidity curve (cyan)
  c.strokeStyle = '#4dc9ff';
  c.lineWidth = 2.6;
  c.beginPath();
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const rh = u < 0.25 ? 45 + 40 * (u / 0.25) : u < 0.78 ? 85 + Math.cos(u * 24) * 0.7 : 85 - 50 * ((u - 0.78) / 0.22);
    const y = 372 - (rh / 100) * 286;
    if (i === 0) c.moveTo(44 + u * 434, y); else c.lineTo(44 + u * 434, y);
  }
  c.stroke();

  c.font = '11px monospace';
  c.fillStyle = '#f5a542';
  c.fillText('— TEMP PV (-40..+100°C)', 48, 404);
  c.fillStyle = '#4dc9ff';
  c.fillText('— HUMIDITY PV (0..100% RH)', 260, 404);

  drawPanel(c, 508, 56, W - 524, 382, '#0a1720', '#1c3948');
  drawMetricCard(c, 520, 70, 220, 82, 'CHAMBER TEMP', '+85.0 °C', '#f5a542');
  drawMetricCard(c, 520, 164, 220, 82, 'REL HUMIDITY', '85.0 %RH', '#4dc9ff');
  drawMetricCard(c, 520, 258, 220, 72, 'SOAK STEP', '14h 22m / 24h', '#5be09d');
  drawMetricCard(c, 520, 342, 220, 72, 'PROGRAM', 'THB-85/85', '#c8e0e8');
}

function drawSpectrumHmi(c: CanvasRenderingContext2D, W: number, H: number) {
  drawCmwHmi(c, W, H);
}

function drawScopeHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  drawPanel(c, 16, 56, W - 32, 316, '#071218', '#1b3544');
  drawGrid(c, 32, 72, W - 64, 284, 10, 8);

  const colors = ['#f2d152', '#4fd4e8', '#c68cf2', '#52db94'];
  for (let ch = 0; ch < 4; ch++) {
    c.strokeStyle = colors[ch];
    c.lineWidth = 2.2;
    c.beginPath();
    const baseY = 114 + ch * 64;
    for (let i = 0; i <= 352; i++) {
      const u = i / 352;
      let dy = 0;
      if (ch === 0) dy = Math.sin(u * Math.PI * 10) >= 0 ? -20 : 20;
      else if (ch === 1) dy = Math.sin(u * Math.PI * 14 + 0.5) * 24 * Math.exp(-Math.abs(u - 0.5) * 2.2);
      else if (ch === 2) dy = Math.sin(u * Math.PI * 22) * (u > 0.25 && u < 0.72 ? 18 : 2);
      else dy = (Math.sin(u * Math.PI * 6) > 0.2 ? -16 : 16);
      const x = 32 + u * (W - 64);
      const y = baseY + dy;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }

  // Bottom measurement cards
  drawMetricCard(c, 16, 382, 174, 56, 'CH1 CLK', '3.32 Vpp · 10M', '#f2d152');
  drawMetricCard(c, 202, 382, 174, 56, 'CH2 RING', '1.84 Vpp · 42M', '#4fd4e8');
  drawMetricCard(c, 388, 382, 174, 56, 'CH3 SPI', 'BURST OK', '#c68cf2');
  drawMetricCard(c, 574, 382, 178, 56, 'CH4 SYNC', 'DUTY 49.8 %', '#52db94');
}

function drawGeneratorHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  drawPanel(c, 16, 56, W - 32, 180, '#0a1821', '#1c3c4c');
  c.font = 'bold 13px monospace';
  c.fillStyle = '#f2d152';
  c.fillText('CH1  ·  SINE  ·  50 OHM  ·  OUTPUT ON', 32, 82);
  c.font = 'bold 52px monospace';
  c.fillStyle = '#fff1a8';
  c.fillText('10.000 000 MHz', 32, 148);
  c.font = 'bold 24px monospace';
  c.fillStyle = '#7adbf0';
  c.fillText('AMPL: 3.300 Vpp    OFFSET: +0.000 V    PHASE: 0.0°', 32, 196);

  drawPanel(c, 16, 248, W - 32, 186, '#09151d', '#1c3c4c');
  drawGrid(c, 32, 264, W - 64, 152, 10, 4);
  for (let ch = 0; ch < 2; ch++) {
    c.strokeStyle = ch === 0 ? '#f2d152' : '#4fd4e8';
    c.lineWidth = 2.6;
    c.beginPath();
    for (let i = 0; i <= 240; i++) {
      const u = i / 240;
      const y = 340 + Math.sin(u * Math.PI * (ch === 0 ? 6 : 3) + ch * 0.9) * (ch === 0 ? 52 : 34);
      if (i === 0) c.moveTo(32 + u * (W - 64), y); else c.lineTo(32 + u * (W - 64), y);
    }
    c.stroke();
  }
}

function drawNumericHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  drawPanel(c, 16, 56, W - 32, 250, '#08171c', '#1c3e45');
  c.font = 'bold 14px monospace';
  c.fillStyle = '#6ec9a8';
  c.fillText('CH1 VOLTAGE (4-WIRE SENSE)', 34, 86);
  c.font = 'bold 76px monospace';
  c.fillStyle = '#62f0a8';
  c.fillText('12.0004 V', 34, 168);

  c.font = 'bold 14px monospace';
  c.fillStyle = '#d4c377';
  c.fillText('CH1 CURRENT (LIMIT 1.500 A)', 34, 212);
  c.font = 'bold 64px monospace';
  c.fillStyle = '#f2d56e';
  c.fillText('0.2485 A', 34, 282);

  drawMetricCard(c, 16, 322, 236, 110, 'OUTPUT POWER', '2.982 W', '#52d6e8');
  drawMetricCard(c, 266, 322, 236, 110, 'LOAD IMPEDANCE', '48.29 OHM', '#8adbc4');
  drawMetricCard(c, 516, 322, 236, 110, 'RIPPLE RMS', '0.42 mV', '#c6d8de');
}

function drawProcessHmi(c: CanvasRenderingContext2D, W: number, _H: number) {
  drawPanel(c, 16, 56, 486, 382, '#09161e', '#1d3847');
  drawGrid(c, 36, 86, 446, 266, 9, 6);

  // Process trend curve with gradient fill
  const trend = (u: number) => 270 - 135 * Math.sin(u * Math.PI) * Math.sin(u * Math.PI) - 18 * Math.sin(u * 15);
  const g = c.createLinearGradient(0, 110, 0, 352);
  g.addColorStop(0, 'rgba(60, 214, 192, 0.32)');
  g.addColorStop(1, 'rgba(60, 214, 192, 0.02)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(36, 352);
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    c.lineTo(36 + u * 446, trend(u));
  }
  c.lineTo(482, 352);
  c.closePath();
  c.fill();

  c.strokeStyle = '#4adbc9';
  c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const x = 36 + u * 446;
    const y = trend(u);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  c.font = '11px monospace';
  c.fillStyle = '#8cc0ce';
  c.fillText('LINE TAKT: 16.5 s   ·   WIP: 18 BOARDS   ·   FPY: 99.6%', 36, 388);
  c.fillStyle = '#5ee0a4';
  c.fillText('SPC CONTROL LIMITS: WITHIN ±1.5 SIGMA', 36, 412);

  drawPanel(c, 514, 56, W - 530, 382, '#0a1720', '#1d3847');
  drawMetricCard(c, 526, 70, 214, 72, 'LINE OEE', '91.4 %', '#4adbc9');
  drawMetricCard(c, 526, 152, 214, 72, 'SHIFT OUTPUT', '1,640 PCS', '#5ee0a4');
  drawMetricCard(c, 526, 234, 214, 72, 'CONVEYOR', 'ACTIVE', '#4dc9ff');
  drawMetricCard(c, 526, 316, 214, 72, 'ALARMS', '0 ACTIVE', '#f0c454');
}

function drawPanel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, stroke: string) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = stroke;
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
}

function drawPill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string, border: string, text: string) {
  c.fillStyle = bg;
  c.fillRect(x, y, w, h);
  c.strokeStyle = border;
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
  c.font = 'bold 12px monospace';
  c.fillStyle = border;
  c.fillText(text, x + 12, y + 17);
}

function drawMetricCard(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, value: string, color: string) {
  drawPanel(c, x, y, w, h, '#0b171e', '#1c3542');
  c.fillStyle = color;
  c.fillRect(x, y, 4, h);
  c.font = '10px monospace';
  c.fillStyle = '#7ea4b3';
  c.fillText(label, x + 12, y + 20);
  c.font = 'bold 20px monospace';
  c.fillStyle = color;
  c.fillText(value, x + 12, y + (h > 64 ? 50 : 44));
}

function drawGrid(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cols: number, rows: number) {
  c.strokeStyle = '#172e3a';
  c.lineWidth = 1;
  for (let i = 0; i <= cols; i++) {
    const gx = x + (i / cols) * w;
    c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const gy = y + (j / rows) * h;
    c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke();
  }
}
