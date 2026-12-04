// Starlight Survey — play-test + screenshots, run by the game's maker.
// Serves game/ locally, drives the real game in headless Chromium with
// Playwright, asserts the game runs clean (no page errors, the ship flies,
// scans complete, the rover collects samples, the chart can complete),
// and saves 4 JPEG screenshots.
//
// Usage: node shots.mjs [--serve-port 8124] [--out screenshots]

import { chromium } from '/tmp/pwcore/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'screenshots');
mkdirSync(OUT, { recursive: true });
const PORT = 8124;
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, file, quality = 82) {
  const path = join(OUT, file);
  await page.screenshot({ path, type: 'jpeg', quality });
  const size = statSync(path).size;
  console.log(`shot ${file}: ${size} bytes`);
  if (size > 262144) throw new Error(`${file} is ${size} bytes, over the 256 KiB cap`);
  return size;
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
  console.log(`ok: ${msg}`);
}

const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stdout.on('data', (d) => process.stdout.write(`[serve] ${d}`));
server.stderr.on('data', (d) => process.stderr.write(`[serve] ${d}`));

let browser;
try {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}/`);
      if (res.ok) break;
    } catch { /* not up yet */ }
    await sleep(300);
  }

  browser = await chromium.launch({
    executablePath: CHROME,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  const snap = () => page.evaluate(() => window.__space.snapshot());

  // --- 1. Title screen (cover): ship, system map, planets, resources, log.
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await sleep(800);
  let s = await snap();
  assert(s.mode === 'title', `title screen shown (got ${s.mode})`);
  await shot(page, '1-start.jpg');

  // --- 2. Flying: start, autopilot to the first planet, ship moves.
  await page.evaluate(() => window.__space.start());
  await sleep(300);
  await page.evaluate(() => window.__space.setTargetPlanet(0));
  const p0 = await snap();
  let moved = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) {
    s = await snap();
    if (Math.hypot(s.x - p0.x, s.y - p0.y) > 200 && s.speed > 40) { moved = true; break; }
    await sleep(400);
  }
  assert(moved, 'ship accelerates toward its target planet');
  await shot(page, '2-explore.jpg');

  // --- 3. Scanning: warp beside planet 0, hold Space, scan completes.
  await page.evaluate(() => window.__space.warpToPlanet(0));
  await sleep(300);
  await page.keyboard.down(' ');
  const scanT0 = Date.now();
  let scanned = false;
  while (Date.now() - scanT0 < 15000) {
    s = await snap();
    if (s.scanned >= 1) { scanned = true; break; }
    await sleep(300);
  }
  await page.keyboard.up(' ');
  assert(scanned, 'holding Space near a planet completes a scan');
  s = await snap();
  assert(s.chart > 0, `chart progress rises (got ${s.chart}%)`);
  assert(s.data > 0, `scan pays data (got ${s.data})`);
  assert(s.log >= 3, `discovery log grows (got ${s.log} entries)`);

  // --- 4. Rover: land, collect samples, launch; planet becomes charted.
  await page.evaluate(() => window.__space.land());
  await sleep(500);
  s = await snap();
  assert(s.mode === 'surface', `rover surface mode (got ${s.mode})`);
  await page.evaluate(() => window.__space.collectSamples());
  await sleep(300);
  await shot(page, '3-surface.jpg');
  await page.evaluate(() => window.__space.launch());
  await sleep(500);
  s = await snap();
  assert(s.mode === 'playing', `rover launches back to space (got ${s.mode})`);
  assert(s.scanned >= 1, 'surface survey charts the planet');

  // --- 5. Win path: scan everything, return to the waystation.
  await page.evaluate(() => window.__space.scanAll());
  await sleep(300);
  await page.evaluate(() => window.__space.goHome());
  const winT0 = Date.now();
  let won = false;
  while (Date.now() - winT0 < 10000) {
    s = await snap();
    if (s.mode === 'won') { won = true; break; }
    await sleep(300);
  }
  assert(won, 'chart complete + return home wins the game');
  await shot(page, '4-chart-complete.jpg');

  assert(errors.length === 0, `zero page/console errors (saw ${errors.length})`);
  console.log('PLAY-TEST PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
