#!/usr/bin/env node
// Plays the balance bench's games, several at a time, then writes the report.
//
//   node scripts/bench/run.mjs [quick|full] [--maps a,b] [--seeds 1-8] [--styles passive,raider]
//                              [--years N] [--jobs N] [--out DIR] [--no-report]
//
// quick: every map, seeds 1 and 2, the passive player, the first 20 years.
// full:  every map, seeds 1 to 8, all three players, the whole game.
// Each game is its own process, so one map's memory never carries into the next.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { cpus, totalmem } from 'node:os';
import { join } from 'node:path';

const MAPS = readFileSync(new URL('./maps.ts', import.meta.url), 'utf8').match(/BENCH_MAPS = \[([^\]]*)\]/)[1].match(/'[^']+'/g).map((s) => s.slice(1, -1));
const TIERS = {
  quick: { seeds: [1, 2], styles: ['passive'], years: 20 },
  full: { seeds: [1, 2, 3, 4, 5, 6, 7, 8], styles: ['passive', 'builder', 'raider'], years: 0 },
};

const args = process.argv.slice(2);
const tierName = args[0] && !args[0].startsWith('--') ? args.shift() : 'quick';
const tier = TIERS[tierName];
if (!tier) throw new Error(`Unknown tier ${tierName}; quick or full`);
const flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const seedsOf = (s) => list(s).flatMap((p) => { const [a, b] = p.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });

const maps = flag('maps') ? list(flag('maps')) : MAPS;
const seeds = flag('seeds') ? seedsOf(flag('seeds')) : tier.seeds;
const styles = flag('styles') ? list(flag('styles')) : tier.styles;
const years = flag('years') !== undefined ? Number(flag('years')) : tier.years;
const out = flag('out') ?? 'bench-results';
// About a gigabyte and a half a game on the largest maps.
const jobs = Number(flag('jobs') ?? Math.max(1, Math.min(cpus().length, Math.floor(totalmem() / 1.6e9))));
for (const m of maps) if (!MAPS.includes(m)) throw new Error(`Unknown map ${m}`);

const games = maps.flatMap((map) => styles.flatMap((style) => seeds.map((seed) => ({ map, style, seed }))));
mkdirSync(out, { recursive: true });
const viteNode = join('node_modules', 'vite-node', 'vite-node.mjs');
console.log(`Bench ${tierName}: ${games.length} games (${maps.length} maps, seeds ${seeds.join(',')}, ${styles.join('/')}${years ? `, ${years} years` : ''}), ${jobs} at a time.`);

const started = Date.now();
let next = 0, failed = 0, done = 0;
function play({ map, style, seed }) {
  const file = join(out, `${map}--${style}--${seed}.json`);
  if (existsSync(file) && !args.includes('--again')) { done++; return Promise.resolve(); }
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--max-old-space-size=3072', viteNode, 'scripts/bench/game.ts', map, String(seed), style, file, ...(years ? [String(years)] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    child.stdout.on('data', (d) => { log += d; });
    child.stderr.on('data', (d) => { log += d; });
    child.on('close', (code) => {
      done++;
      const line = log.split('\n').find((l) => /^(DONE|FAIL)/.test(l)) ?? `FAIL ${map} ${seed} ${style} exit ${code}\n${log.slice(-2000)}`;
      if (code !== 0) failed++;
      console.log(`[${done}/${games.length} ${Math.round((Date.now() - started) / 60000)}m] ${line}`);
      resolve();
    });
  });
}
async function worker() { while (next < games.length) await play(games[next++]); }
await Promise.all(Array.from({ length: Math.min(jobs, games.length) }, worker));
console.log(`Played ${games.length} games in ${Math.round((Date.now() - started) / 60000)} minutes, ${failed} failed.`);

if (!args.includes('--no-report')) {
  await new Promise((resolve) => spawn(process.execPath, [viteNode, 'scripts/bench/report.ts', out], { stdio: 'inherit' }).on('close', resolve));
}
process.exitCode = failed ? 1 : 0;
