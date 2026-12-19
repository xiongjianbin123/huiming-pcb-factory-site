#!/usr/bin/env node
/**
 * perf-check.js
 *
 * 简易性能自检：拉起 headless Chrome（puppeteer 需自行安装），
 * 加载本地 dev server，采样 30 秒帧率，输出报告。
 *
 * 用法：
 *   npm i -D puppeteer
 *   node scripts/perf-check.js [--url=http://127.0.0.1:5173] [--duration=30]
 *
 * 输出：
 *   控制台表格 + reports/perf-<timestamp>.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const args = Object.fromEntries(
  process.argv.slice(2).map((s) => {
    const [k, v] = s.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);

const URL = args.url ?? 'http://127.0.0.1:5173';
const DURATION = Number(args.duration ?? 30);

async function main() {
  let puppeteer;
  try {
    puppeteer = (await import('puppeteer')).default;
  } catch {
    console.error('未安装 puppeteer。请执行：npm i -D puppeteer');
    process.exit(2);
  }
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(URL, { waitUntil: 'networkidle0' });
  // 等待 ready
  await page.waitForFunction(() => (window).__DSH_FPS_HISTORY__?.length > 0, { timeout: 60_000 });
  console.log(`采样 ${DURATION}s…`);
  await new Promise((r) => setTimeout(r, DURATION * 1000));
  const data = await page.evaluate(() => ({
    fps: (window).__DSH_FPS_HISTORY__ ?? [],
    perf: (window).__DSH_PERF__ ?? null,
  }));
  await browser.close();

  const fps = data.fps;
  const mean = fps.reduce((a, b) => a + b, 0) / fps.length;
  const sorted = [...fps].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 0;

  const report = {
    url: URL,
    duration: DURATION,
    samples: fps.length,
    fps: { mean: round(mean), p95: round(p95), min: round(min), max: round(max) },
    drawCalls: data.perf?.drawCalls ?? null,
    triangles: data.perf?.triangles ?? null,
    capturedAt: new Date().toISOString(),
  };
  console.table(report.fps);
  console.log('drawCalls =', report.drawCalls, ', triangles =', report.triangles);

  const out = path.resolve(__dirname, '../reports');
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, `perf-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(report, null, 2));
  console.log(`报告已写入 ${file}`);
}

function round(n) {
  return Math.round(n * 100) / 100;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
