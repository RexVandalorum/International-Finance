// Plays the built game as a phone and as a tablet: starts a game, pinches the
// map, holds a finger on a button for its tip, and checks the home-screen app
// parts (manifest, icons, offline copy). Usage, after `npx vite build`:
//   node scripts/mobile/touch.cjs [dist] [screenshot folder]
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || 'dist');
const shots = process.argv[3] && path.resolve(process.argv[3]);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const viewBox = (p) => p.locator('svg.rail-map.fill').getAttribute('viewBox').then((v) => v.split(' ').map(Number));

async function startGame(p) {
  await p.locator('.title-screen button:visible', { hasText: 'Start a New Game' }).click();
  await p.getByRole('button', { name: 'Choose a Scenario' }).click();
  await p.locator('button:visible', { hasText: /^Play$/ }).first().click();
  await p.locator('button:visible', { hasText: /^Play as / }).first().click();
  await p.locator('.title-screen').waitFor({ state: 'detached' });
  await p.locator('svg.rail-map.fill').waitFor();
  // Close whatever greets a new game so the map is free.
  for (let i = 0; i < 6 && await p.locator('.modal-back:visible').count(); i++) {
    const b = p.locator('.modal-back:visible button').last();
    await b.click().catch(() => {});
    await p.waitForTimeout(300);
  }
  // A phone opens with the Desk over most of the map; shut it to reach the map.
  const shut = p.locator('.drawer button[aria-label^="Close"]:visible').first();
  if (await shut.count()) await shut.click();
  await p.waitForTimeout(300);
}

async function pinch(p, cdp, spreadFrom, spreadTo) {
  const box = await p.locator('svg.rail-map.fill').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const pts = (d) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(spreadFrom) });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(spreadFrom + (spreadTo - spreadFrom) * i / 8) });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(200);
}

async function hold(p, cdp, locator, ms) {
  const b = await locator.boundingBox();
  const pt = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 7 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await p.waitForTimeout(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(150);
}

async function run(browser, name, device) {
  const ctx = await browser.newContext({ ...device });
  const p = await ctx.newPage();
  const failed = [];
  p.on('requestfailed', (r) => failed.push(r.url()));
  p.on('pageerror', (e) => failed.push(String(e)));
  await p.goto(url);
  // Home-screen app parts.
  const manifest = await p.evaluate(async () => {
    const href = document.querySelector('link[rel=manifest]').href;
    const m = await (await fetch(href)).json();
    const icons = await Promise.all(m.icons.map(async (i) => (await fetch(new URL(i.src, href))).ok));
    const touch = (await fetch(document.querySelector('link[rel=apple-touch-icon]').href)).ok;
    return { name: m.name, display: m.display, icons, touch };
  });
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.every(Boolean) && manifest.touch, 'every home-screen icon loads');
  await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!r), null, { timeout: 15000 });

  await startGame(p);
  if (shots) await p.screenshot({ path: path.join(shots, `${name}-map.png`) });
  const cdp = await ctx.newCDPSession(p);
  const before = await viewBox(p);
  await pinch(p, cdp, 40, 140);
  const zoomedIn = await viewBox(p);
  assert.ok(zoomedIn[2] < before[2] * 0.6, `spreading two fingers zooms in (${before[2]} -> ${zoomedIn[2]})`);
  await pinch(p, cdp, 140, 50);
  const zoomedOut = await viewBox(p);
  assert.ok(zoomedOut[2] > zoomedIn[2] * 1.5, `pinching zooms back out (${zoomedIn[2]} -> ${zoomedOut[2]})`);

  // A finger held on a rail button shows its tip and does not open its drawer.
  const btn = p.locator('[data-tip]:visible').filter({ has: p.locator('svg') }).first();
  const pressedBefore = await btn.getAttribute('aria-pressed');
  await hold(p, cdp, btn, 700);
  await p.locator('.tooltip').waitFor({ timeout: 2000 });
  assert.equal(await btn.getAttribute('aria-pressed'), pressedBefore, 'holding for a tip is not a tap');
  if (shots) await p.screenshot({ path: path.join(shots, `${name}-tip.png`) });
  // A quick tap still works as a tap and shows no tip.
  await btn.tap();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.tooltip').count(), 0, 'a tap shows no tip');
  if (shots) await p.screenshot({ path: path.join(shots, `${name}-tapped.png`) });
  assert.deepEqual(failed.filter((u) => !u.includes('favicon')), [], 'no failed requests or page errors');
  await ctx.close();
  console.log(`${name}: ok`);
}

let url;
server.listen(0, async () => {
  url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    await run(browser, 'phone', devices['Pixel 7']);
    await run(browser, 'tablet', devices['iPad Pro 11 landscape']);
  } finally {
    await browser.close();
    server.close();
  }
});
