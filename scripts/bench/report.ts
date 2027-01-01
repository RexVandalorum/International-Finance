/** Gathers the bench's game files into one report.
 *
 *   npx vite-node scripts/bench/report.ts RESULTS_DIR [REPORT.md]
 *
 * Reads every *.json game file under the folder, writes a Markdown report
 * (to the given file, or RESULTS_DIR/report.md) and summary.json beside it. */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BENCH_MAPS } from './maps';
import { BARON_NAMES, HOUSE_NAMES } from './names';

type Year = {
  year: number; playerWorth: number; playerCash: number; playerRoads: number; roads: number; receivership: number; leased: number; boardRun: number;
  yield: number; paying: number; rate: number; condition: number; market: number; barons: Record<string, { cash: number; worth: number }>;
  baronCashMedian: number; baronCashMax: number; goods: Record<string, number>; backlash: number; trustSuits: number; roadLaws: number; stateLaws?: number;
  banksOpen: number; banksShut: number; events: Record<string, number>; news: Record<string, number>; closeMs: number; dayMs: number; saveKB: number; heapMB: number;
};
type Game = {
  map: string; title: string; seed: number; style: string; startYear: number; endYear: number; finished: boolean; seconds: number;
  totals: Record<string, number>; takeoversBy: Record<string, number>; firstFailed: Record<string, string>; ruined: Record<string, string>;
  news: Record<string, number>; pops: Record<string, number>; orders: { given: number; taken: number }; years: Year[]; failure?: string;
  pinned?: Record<string, Record<string, { floor: number; ceiling: number }>>;
};

const [dir, outArg] = process.argv.slice(2);
if (!dir) throw new Error('Usage: report.ts RESULTS_DIR [REPORT.md]');
const files: string[] = [];
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.json') && f !== 'summary.json') files.push(p); } };
walk(dir);
const games: Game[] = files.map((f) => JSON.parse(readFileSync(f, 'utf8'))).filter((g) => g && g.map && g.years);

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);
const median = (xs: number[]) => { if (!xs.length) return 0; const o = [...xs].sort((a, b) => a - b); const m = Math.floor(o.length / 2); return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2; };
const range = (xs: number[]) => (xs.length ? `${Math.min(...xs)}–${Math.max(...xs)}` : '');
const money = (n: number) => { const a = Math.abs(n); const s = a >= 1e9 ? `${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1e3 ? `${Math.round(a / 1e3)}k` : `${Math.round(a)}`; return (n < 0 ? '-$' : '$') + s; };
const one = (n: number) => (Math.round(n * 10) / 10).toString();
const pct = (n: number) => `${Math.round(n * 100)}%`;
const table = (head: string[], rows: (string | number)[][]) => rows.length
  ? [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n')
  : '_No games._';
const order = (m: string) => { const i = BENCH_MAPS.indexOf(m); return i < 0 ? 99 : i; };
const maps = [...new Set(games.map((g) => g.map))].sort((a, b) => order(a) - order(b));
const titleOf = (m: string) => games.find((g) => g.map === m)?.title ?? m;
const of = (m: string, style?: string) => games.filter((g) => g.map === m && (!style || g.style === style) && !g.failure);
/** Rival measures come from every style's games, since the rivals play the same rules whoever the player is; the passive games alone, where there are some, keep the player's own moves out of them. */
const rivalGames = (m: string) => { const p = of(m, 'passive'); return p.length ? p : of(m); };
const styles = [...new Set(games.map((g) => g.style))].sort((a, b) => ['passive', 'builder', 'raider'].indexOf(a) - ['passive', 'builder', 'raider'].indexOf(b));
const decade = (y: number) => Math.floor(y / 10) * 10;

const out: string[] = [];
const summary: Record<string, unknown> = {};
const seeds = [...new Set(games.map((g) => g.seed))].sort((a, b) => a - b);
out.push('# Balance bench report', '');
out.push(`${games.length} games on ${maps.length} maps, seeds ${seeds.join(', ')}, styles ${styles.join(', ')}. ${games.filter((g) => g.failure).length} games stopped on an error.`, '');
out.push('Rival, bank, economy and politics figures come from the passive games, where the player does nothing. Each figure is the median of the games unless it says otherwise, and a range shows the least and most.', '');

// ── At a glance ────────────────────────────────────────────────
out.push('## At a glance', '');
out.push('A takeover is a road\'s chair passing to a baron or the player. Won counts only those taken by buying votes or by a meeting, leaving out roads that pass to an heir and leased lines that follow the road that rents them.', '');
out.push(table(['Map', 'Games', 'Years', 'Takeovers a game', 'Won', 'Leases', 'Receiverships', 'Banks shut', 'Barons ruined', 'Idle cash, richest baron at end', 'Minutes a game'],
  maps.map((m) => {
    const gs = rivalGames(m);
    const t = (k: string) => gs.map((g) => g.totals[k] ?? 0);
    return [titleOf(m), gs.length, gs.length ? `${gs[0]!.startYear}–${Math.max(...gs.map((g) => g.endYear))}` : '',
      `${median(t('takeovers'))} (${range(t('takeovers'))})`, `${median(t('won'))} (${range(t('won'))})`, median(t('leases')), median(t('receiverships')), median(t('bankShut')), median(t('baronsRuined')),
      money(median(gs.map((g) => g.years.at(-1)?.baronCashMax ?? 0))), one(median(of(m).map((g) => g.seconds / 60)))];
  })));
out.push('');
summary.glance = Object.fromEntries(maps.map((m) => { const gs = rivalGames(m); return [m, Object.fromEntries(['takeovers', 'leases', 'receiverships', 'bankShut', 'baronsRuined'].map((k) => [k, median(gs.map((g) => g.totals[k] ?? 0))]))]; }));

// ── Rivals ─────────────────────────────────────────────────────
out.push('## Rivals', '');
out.push('### Takeovers by decade', '');
const decades = (m: string) => [...new Set(rivalGames(m).flatMap((g) => g.years.map((y) => decade(y.year))))].sort();
for (const m of maps) {
  const gs = rivalGames(m);
  const ds = decades(m);
  out.push(`**${titleOf(m)}**: ` + ds.map((d) => `${d}s ${one(mean(gs.map((g) => sum(g.years.filter((y) => decade(y.year) === d).map((y) => y.events.takeovers ?? 0)))))}`).join(', ') + '.');
  const by: Record<string, number[]> = {};
  for (const g of gs) for (const [who, n] of Object.entries(g.takeoversBy)) (by[who] ??= []).push(n);
  const top = Object.entries(by).map(([who, ns]) => [who, sum(ns) / gs.length] as const).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) out.push(`Most takeovers a game: ${top.map(([who, n]) => `${BARON_NAMES[who] ?? who} ${one(n)}`).join(', ')}.`);
  out.push('');
}
out.push('### Barons\' idle cash', '');
out.push('The cash the richest baron holds and the median baron holds, at the end of each decade, against what the richest is worth in all.', '');
const cashRows: (string | number)[][] = [];
for (const m of maps) {
  const gs = rivalGames(m);
  for (const d of decades(m)) {
    const last = gs.map((g) => g.years.filter((y) => decade(y.year) === d).at(-1)).filter((y): y is Year => !!y);
    if (!last.length) continue;
    const richest = last.map((y) => Object.values(y.barons).sort((a, b) => b.worth - a.worth)[0]).filter((b): b is { cash: number; worth: number } => !!b);
    cashRows.push([titleOf(m), `${d}s`, money(median(last.map((y) => y.baronCashMax))), money(median(last.map((y) => y.baronCashMedian))),
      richest.length ? pct(median(richest.map((b) => (b.worth > 0 ? b.cash / b.worth : 0)))) : '']);
  }
}
out.push(table(['Map', 'Decade', 'Most idle cash', 'Median baron', 'Richest baron\'s worth in cash'], cashRows), '');

// ── Banks ──────────────────────────────────────────────────────
out.push('## Banks and panics', '');
out.push('Every banking house that shut in at least one game, how often, and the median year.', '');
const bankRows: (string | number)[][] = [];
for (const m of maps) {
  const gs = rivalGames(m);
  const fails: Record<string, number[]> = {};
  for (const g of gs) for (const [h, when] of Object.entries(g.firstFailed)) (fails[h] ??= []).push(Number(when.slice(0, 4)));
  for (const [h, ys] of Object.entries(fails).sort((a, b) => median(a[1]) - median(b[1]))) bankRows.push([titleOf(m), HOUSE_NAMES[h] ?? h, `${ys.length} of ${gs.length}`, median(ys)]);
}
out.push(table(['Map', 'House', 'Games it shut', 'Year'], bankRows), '');
out.push('### Barons ruined', '');
const ruinRows: (string | number)[][] = [];
for (const m of maps) {
  const gs = rivalGames(m);
  const r: Record<string, number[]> = {};
  for (const g of gs) for (const [b, when] of Object.entries(g.ruined ?? {})) (r[b] ??= []).push(Number(when.slice(0, 4)));
  for (const [b, ys] of Object.entries(r).sort((a, c) => median(a[1]) - median(c[1]))) ruinRows.push([titleOf(m), BARON_NAMES[b] ?? b, `${ys.length} of ${gs.length}`, median(ys)]);
}
out.push(table(['Map', 'Baron', 'Games ruined', 'Year'], ruinRows), '');

// ── The player ─────────────────────────────────────────────────
out.push('## The stand-in players', '');
out.push('Net worth after 10, 20 and 30 years and at the end, for each way of playing. Passive holds cash, builder founds and extends one road, raider buys control of the biggest road he can afford.', '');
const at = (g: Game, n: number) => g.years.find((y) => y.year === g.startYear + n - 1)?.playerWorth;
const playerRows: (string | number)[][] = [];
for (const m of maps) for (const s of styles) {
  const gs = of(m, s);
  if (!gs.length) continue;
  const col = (n: number) => { const v = gs.map((g) => at(g, n)).filter((x): x is number => x !== undefined); return v.length ? money(median(v)) : ''; };
  playerRows.push([titleOf(m), s, gs.length, money(median(gs.map((g) => g.years[0]?.playerWorth ?? 0))), col(10), col(20), col(30), money(median(gs.map((g) => g.years.at(-1)?.playerWorth ?? 0))),
    median(gs.map((g) => g.years.at(-1)?.playerRoads ?? 0)), one(median(gs.map((g) => g.totals.fromPlayer ?? 0)))]);
}
out.push(table(['Map', 'Style', 'Games', 'First year', '10 years', '20 years', '30 years', 'End', 'Roads held at end', 'Roads lost'], playerRows), '');

// ── Roads and the economy ──────────────────────────────────────
out.push('## Roads and the economy', '');
out.push('Roads in receivership, roads paying a dividend, the average dividend yield and rate level against the standard tariff, and the average regional price of grain, coal and iron as the game quotes them, at the end of each decade.', '');
const econRows: (string | number)[][] = [];
for (const m of maps) {
  const gs = rivalGames(m);
  for (const d of decades(m)) {
    const last = gs.map((g) => g.years.filter((y) => decade(y.year) === d).at(-1)).filter((y): y is Year => !!y);
    if (!last.length) continue;
    const good = (k: string) => { const v = last.map((y) => y.goods[k]).filter((x): x is number => x !== undefined); return v.length ? median(v).toFixed(2) : ''; };
    econRows.push([titleOf(m), `${d}s`, median(last.map((y) => y.roads)), median(last.map((y) => y.receivership)), median(last.map((y) => y.paying)),
      pct(median(last.map((y) => y.yield))), median(last.map((y) => y.rate)).toFixed(2), good('grain'), good('coal'), good('iron')]);
  }
}
out.push(table(['Map', 'Decade', 'Roads', 'In receivership', 'Paying', 'Yield', 'Rates', 'Grain', 'Coal', 'Iron'], econRows), '');

out.push('### Prices stuck at the end of their range', '');
out.push('Regions whose grain, coal or iron sat at the floor (a glut) or the ceiling (a famine) of the price range for more than a year of the game, as the median months a game.', '');
const pinRows: (string | number)[][] = [];
for (const m of maps) {
  const gs = rivalGames(m).filter((g) => g.pinned);
  const keys = new Set(gs.flatMap((g) => Object.entries(g.pinned!).flatMap(([good, rows]) => Object.keys(rows).map((r) => `${good}|${r}`))));
  for (const k of [...keys].sort()) {
    const [good, region] = k.split('|') as [string, string];
    for (const end of ['floor', 'ceiling'] as const) {
      const months = median(gs.map((g) => g.pinned![good]?.[region]?.[end] ?? 0));
      if (months > 12) pinRows.push([titleOf(m), good, region, end, months]);
    }
  }
}
out.push(pinRows.length ? table(['Map', 'Good', 'Region', 'At the', 'Months a game'], pinRows) : 'None.', '');

// ── Politics ───────────────────────────────────────────────────
out.push('## Politics', '');
out.push('Political news a year, state railroad laws in force, laws aimed at one road, antitrust suits, and the average backlash against the player, at the end of each decade. Most bills come up only where the player runs track, so the passive games show the floor.', '');
const polRows: (string | number)[][] = [];
for (const m of maps) {
  const gs = rivalGames(m);
  for (const d of decades(m)) {
    const ys = gs.map((g) => g.years.filter((y) => decade(y.year) === d));
    const last = ys.map((y) => y.at(-1)).filter((y): y is Year => !!y);
    if (!last.length) continue;
    polRows.push([titleOf(m), `${d}s`, one(median(ys.map((y) => mean(y.map((r) => r.news.politics ?? 0))))), median(last.map((y) => y.stateLaws ?? 0)), median(last.map((y) => y.roadLaws)), median(last.map((y) => y.trustSuits)), median(last.map((y) => y.backlash)).toFixed(2)]);
  }
}
out.push(table(['Map', 'Decade', 'Political news a year', 'State laws', 'Road laws', 'Trust suits', 'Backlash'], polRows), '');

// ── Speed ──────────────────────────────────────────────────────
out.push('## Speed and size', '');
out.push('The slowest year of each map: average month close, average ordinary day, and the save and memory at the end. Step 4 limits are 1,200 ms a close, 150 ms a day and a 4 MB save.', '');
out.push(table(['Map', 'Slowest close (ms)', 'Slowest day (ms)', 'Save at end (KB)', 'Memory at end (MB)', 'Minutes a game'],
  maps.map((m) => { const gs = of(m); return [titleOf(m), Math.round(Math.max(0, ...gs.flatMap((g) => g.years.map((y) => y.closeMs)))), one(Math.max(0, ...gs.flatMap((g) => g.years.map((y) => y.dayMs)))),
    Math.max(0, ...gs.map((g) => g.years.at(-1)?.saveKB ?? 0)), Math.max(0, ...gs.map((g) => g.years.at(-1)?.heapMB ?? 0)), one(Math.max(0, ...gs.map((g) => g.seconds / 60)))]; })));
out.push('');

const failed = games.filter((g) => g.failure);
if (failed.length) {
  out.push('## Games that stopped on an error', '');
  for (const g of failed) out.push(`- ${g.title}, seed ${g.seed}, ${g.style}: ${g.failure!.split('\n')[0]}`);
  out.push('');
}

const report = out.join('\n');
const file = outArg ?? join(dir, 'report.md');
writeFileSync(file, report + '\n');
writeFileSync(join(dir, 'summary.json'), JSON.stringify({ games: games.length, maps, seeds, styles, ...summary }, null, 2) + '\n');
console.log(`Wrote ${file} from ${games.length} games.`);
