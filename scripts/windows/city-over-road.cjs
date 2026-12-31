// Opens a railroad's window, then clicks a city, and checks the city window
// comes up on top rather than hidden under the road window. Then clicks the
// road window and checks it comes back in front without shutting the city.
// Usage, after `npx vite build`:  node scripts/windows/city-over-road.cjs [dist] [screenshot]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || 'dist');
const shot = process.argv[3] && path.resolve(process.argv[3]);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

/** Whether the window's middle is the window itself, not something over it. */
const onTop = (p, sel) => p.evaluate((sel) => {
  const el = document.querySelector(sel);
  if (!el || el.hidden) return false;
  const r = el.getBoundingClientRect();
  return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
}, sel);

(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`http://localhost:${server.address().port}/`);
  await p.locator('.title-screen button:visible', { hasText: 'Start a New Game' }).click();
  await p.getByRole('button', { name: 'Choose a Scenario' }).click();
  await p.locator('button:visible', { hasText: /^Play$/ }).first().click();
  await p.locator('button:visible', { hasText: /^Play as / }).first().click();
  await p.locator('.title-screen').waitFor({ state: 'detached' });
  await p.locator('svg.rail-map.fill').waitFor();
  for (let i = 0; i < 6 && await p.locator('.modal-back:visible').count(); i++) {
    await p.locator('.modal-back:visible button').last().click().catch(() => {});
    await p.waitForTimeout(300);
  }
  for (const b of await p.locator('.drawer button[aria-label^="Close"]:visible').all()) await b.click().catch(() => {});
  await p.waitForTimeout(300);

  // A road window first, by its track on the map.
  await p.locator('svg.rail-map.fill g.segment').first().dispatchEvent('click');
  const road = p.locator('[id^="road-win-"]').first();
  await road.waitFor();
  const roadSel = `#${await road.getAttribute('id')}`;

  // Then a city: its window must lie over the road window.
  await p.locator('svg.rail-map.fill g.city[role=button]').first().dispatchEvent('click');
  await p.locator('#detail-win').waitFor();
  assert.ok(await onTop(p, '#detail-win'), 'the city window lies over the road window');

  // Both open at the same place at first. Drag the city window aside to reach the road window.
  const bar = await p.locator('#detail-win .float-bar').boundingBox();
  await p.mouse.move(bar.x + 40, bar.y + bar.height / 2);
  await p.mouse.down();
  await p.mouse.move(bar.x - 300, bar.y + 200, { steps: 8 });
  await p.mouse.up();

  // A click in the road window brings it forward and leaves the city window open.
  await road.locator('.float-title').click();
  await p.waitForTimeout(200);
  assert.ok(await onTop(p, roadSel), 'the road window comes forward when clicked');
  assert.equal(await p.locator('#detail-win').count(), 1, 'the city window stays open');

  // And a click in the city window brings it forward again.
  await p.locator('#detail-win .float-title').click();
  await p.waitForTimeout(200);
  assert.ok(await onTop(p, '#detail-win'), 'the city window comes forward when clicked');

  // A second city, picked while the road is in front, comes up on top too.
  await road.locator('.float-title').click();
  await p.locator('svg.rail-map.fill g.city[role=button]').nth(3).dispatchEvent('click');
  await p.waitForTimeout(200);
  assert.ok(await onTop(p, '#detail-win'), 'a newly picked city comes up over the road window');

  // Escape shuts the window in front first.
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  assert.equal(await p.locator('#detail-win').count(), 0, 'Escape shuts the city window on top');
  assert.equal(await p.locator(roadSel).count(), 1, 'and leaves the road window');

  if (shot) await p.screenshot({ path: shot });
  assert.deepEqual(errors, []);
  await browser.close();
  server.close();
  console.log('city window over road window: ok');
})().catch((e) => { console.error(e); process.exit(1); });
