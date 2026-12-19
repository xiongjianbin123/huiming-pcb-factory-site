import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:5179/';
const outputDir = fileURLToPath(new URL('../docs/visual-acceptance/', import.meta.url));
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const page = await browser.newPage();
const browserErrors = [];
const resourceErrors = [];
page.on('pageerror', (error) => browserErrors.push(String(error)));
page.on('response', (response) => {
  if (response.status() >= 400) resourceErrors.push(`${response.status()} ${response.url()}`);
});
page.on('console', (message) => {
  if (message.type() === 'error') browserErrors.push(message.text());
});

async function clickButton(text) {
  const clicked = await page.$$eval('button', (buttons, label) => {
    const button = buttons.find((item) => item.textContent?.includes(label));
    button?.click();
    return Boolean(button);
  }, text);
  assert.equal(clicked, true, `button not found: ${text}`);
}

async function enterStudio(heroIndex) {
  await page.waitForSelector('.side-panel');
  await clickButton('重点');
  await page.waitForSelector('.hero-equipment-item');
  await page.$$eval('.hero-equipment-item', (buttons, index) => buttons[index]?.click(), heroIndex);
  await page.waitForSelector('.equipment-card');
  await clickButton('查看三维细节');
  await page.waitForSelector('.equipment-studio canvas');
  await delay(900);
}

try {
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto(baseUrl, { waitUntil: 'networkidle0' });
  await clickButton('自由探索');
  await enterStudio(0);

  const desktop = await page.evaluate(() => {
    const studio = document.querySelector('.equipment-studio');
    const stage = document.querySelector('.equipment-studio-stage');
    const rail = document.querySelector('.equipment-studio-evidence-rail strong');
    const activeViews = document.querySelectorAll('.equipment-studio-viewbar button[aria-pressed="true"]');
    const stageColor = stage ? getComputedStyle(stage).backgroundColor : '';
    return {
      studioRect: studio?.getBoundingClientRect().toJSON(),
      stageRect: stage?.getBoundingClientRect().toJSON(),
      railText: rail?.textContent?.trim(),
      activeViews: activeViews.length,
      stageColor,
      horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  assert.equal(desktop.railText, '精确型号依据');
  assert.equal(desktop.activeViews, 1);
  assert.equal(desktop.horizontalOverflow, 0);
  assert.notEqual(desktop.stageColor, 'rgb(0, 0, 0)');
  assert.ok(desktop.stageRect.width > 700 && desktop.stageRect.height > 600);
  await page.screenshot({ path: join(outputDir, 'equipment-studio-classic1008.png') });

  await clickButton('右前 45°');
  await delay(450);
  await page.screenshot({ path: join(outputDir, 'equipment-studio-classic1008-right45.png') });

  await page.click('.equipment-studio-close');
  assert.equal(await page.$('.equipment-card') !== null, true, 'closing studio keeps selected equipment card');
  await enterStudio(2);
  await page.screenshot({ path: join(outputDir, 'equipment-studio-heller1809.png') });

  await page.click('.equipment-studio-close');
  await enterStudio(1);
  await page.screenshot({ path: join(outputDir, 'equipment-studio-ys12.png') });

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await delay(500);
  const mobile = await page.evaluate(() => {
    const stage = document.querySelector('.equipment-studio-stage');
    const close = document.querySelector('.equipment-studio-close');
    return {
      stageHeight: stage?.getBoundingClientRect().height ?? 0,
      closeVisible: close ? getComputedStyle(close).visibility !== 'hidden' : false,
      horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  assert.ok(mobile.stageHeight >= 300);
  assert.equal(mobile.closeVisible, true);
  assert.equal(mobile.horizontalOverflow, 0);
  await page.screenshot({ path: join(outputDir, 'equipment-studio-mobile.png') });

  const unexpectedBrowserErrors = browserErrors.filter(
    (message) => !message.includes('Failed to load resource') || resourceErrors.some((item) => !item.endsWith('/favicon.ico')),
  );
  assert.deepEqual(resourceErrors.filter((item) => !item.endsWith('/favicon.ico')), []);
  assert.deepEqual(unexpectedBrowserErrors, []);
  console.log(JSON.stringify({ desktop, mobile, browserErrors, resourceErrors }, null, 2));
} finally {
  await browser.close();
}
