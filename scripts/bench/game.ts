/** The balance bench: one whole game on one map, played by one stand-in
 * player, measured month by month and written out as JSON.
 *
 *   npx vite-node scripts/bench/game.ts MAP SEED STYLE OUT [YEARS]
 *
 * It changes no rules and adds nothing to the game's state. It only reads the
 * state the game keeps anyway, and gives orders the way a player would. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { performance } from 'node:perf_hooks';
import { newRailGame, getRailScenario, type RailGameState } from '../../src/sim/rail/railGame';
import { closesMonth, nextDay } from '../../src/sim/rail/scheduler';
import { stringifySave } from '../../src/sim/rail/saveGame';
import { baronWorth } from '../../src/sim/rail/ending';
import { baronActive } from '../../src/sim/rail/rivals';
import { GOODS, ordinaryPrice, PRICE_CEILING, PRICE_FLOOR } from '../../src/sim/rail/regionMarkets';
import { STYLES, type Style } from './players';
import { benchOptions } from './maps';
import { DIFFICULTIES, type Difficulty } from '../../src/sim/rail/difficulty';

const [map, seedText, styleText, out, yearsText] = process.argv.slice(2);
if (!map || !seedText || !styleText || !out) throw new Error('Usage: game.ts MAP SEED STYLE OUT [YEARS]');
const seed = Number(seedText);
// A style may name a difficulty after an @, as builder@baron; with none the game plays as Executive.
const [styleName, levelName] = styleText.split('@') as [string, string | undefined];
const style = styleName as Style;
if (!STYLES[style]) throw new Error(`Unknown style ${styleText}; one of ${Object.keys(STYLES).join(', ')}`);
if (levelName && !(levelName in DIFFICULTIES)) throw new Error(`Unknown difficulty ${levelName}; one of ${Object.keys(DIFFICULTIES).join(', ')}`);

const scenario = getRailScenario(map);
const options = { ...benchOptions(map), ...(levelName ? { difficulty: levelName as Difficulty } : {}) };
const t0 = performance.now();
let g: RailGameState = newRailGame(map, seed, options);
const startYear = g.year;
const lastYear = yearsText ? startYear + Number(yearsText) - 1 : (g.sandbox?.endYear ?? scenario.endYear ?? startYear + 39);
const player = STYLES[style](map);
const heirs: Record<string, string> = Object.fromEntries(scenario.barons.filter((b) => b.heir).map((b) => [b.id, b.heir!]));

type Year = Record<string, unknown>;
const years: Year[] = [];
const tally = { won: 0, heir: 0, lessee: 0, takeovers: 0, toPlayer: 0, fromPlayer: 0, toBoard: 0, leases: 0, receiverships: 0, bankShut: 0, baronsRuined: 0 };
const takeoversBy: Record<string, number> = {};
const news: Record<string, number> = {};
const pops: Record<string, number> = {};
const firstFailed: Record<string, string> = {};
const ruined: Record<string, string> = {};
let yearTally = { ...tally };
let yearNews: Record<string, number> = {};
let closeMs: number[] = [];
let dayMs = 0, days = 0;
const seenMonths = new Set<string>();

const controllers = (s: RailGameState) => Object.fromEntries(Object.entries(s.companies).map(([id, c]) => [id, c.controller]));
const isBaron = (who: string) => who !== 'player' && who !== 'board' && who !== 'crown' && !!who;
const when = (s: RailGameState) => `${s.year}-${String(s.month).padStart(2, '0')}`;

function compare(before: RailGameState, after: RailGameState) {
  const was = controllers(before);
  for (const [id, c] of Object.entries(after.companies)) {
    const from = was[id];
    if (from === undefined || from === c.controller) continue;
    if (c.controller === 'player') { tally.toPlayer++; yearTally.toPlayer++; }
    else if (from === 'player') { tally.fromPlayer++; yearTally.fromPlayer++; }
    if (isBaron(c.controller) || c.controller === 'player') {
      tally.takeovers++; yearTally.takeovers++;
      takeoversBy[c.controller] = (takeoversBy[c.controller] ?? 0) + 1;
      // How it changed hands: to the heir of the man who had it, with the road that leases it, or by a fight for it.
      const how = heirs[from] === c.controller ? 'heir' : c.lease && after.companies[c.lease.to]?.controller === c.controller ? 'lessee' : 'won';
      tally[how]++; yearTally[how]++;
    } else if (c.controller === 'board') { tally.toBoard++; yearTally.toBoard++; }
  }
  for (const [id, c] of Object.entries(after.companies)) {
    const b = before.companies[id];
    if (b && b.receivership === 0 && c.receivership > 0) { tally.receiverships++; yearTally.receiverships++; }
    if (b && !b.lease && c.lease) { tally.leases++; yearTally.leases++; }
  }
  const houses = after.bankBooks?.houses ?? {};
  for (const [id, h] of Object.entries(houses)) {
    if (h.shut && !before.bankBooks?.houses[id]?.shut) { tally.bankShut++; yearTally.bankShut++; firstFailed[id] ??= when(after); }
  }
  for (const [id, p] of Object.entries(after.baronPurse ?? {})) {
    if (p.ruined !== undefined && before.baronPurse?.[id]?.ruined === undefined) { tally.baronsRuined++; yearTally.baronsRuined++; ruined[id] = when(after); }
  }
}

/** The month just closed, read from the archive the game keeps for the Gazette. */
function countNews(s: RailGameState) {
  for (const a of s.archive) {
    const key = `${a.year}-${a.month}`;
    if (seenMonths.has(key)) continue;
    seenMonths.add(key);
    for (const n of a.items) {
      if (n.tip) continue;
      news[n.kind] = (news[n.kind] ?? 0) + 1;
      yearNews[n.kind] = (yearNews[n.kind] ?? 0) + 1;
      if (n.pop) pops[n.pop] = (pops[n.pop] ?? 0) + 1;
    }
  }
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const median = (xs: number[]) => { if (!xs.length) return 0; const o = [...xs].sort((a, b) => a - b); return o[Math.floor(o.length / 2)]!; };

function snapshot(s: RailGameState): Year {
  const roads = Object.values(s.companies).filter((c) => !c.crown);
  const open = roads.filter((c) => c.price > 0);
  const barons: Record<string, { cash: number; worth: number }> = {};
  // Only men at work: those still to arrive, and those gone, keep a purse in the books that nobody can spend.
  for (const b of [...scenario.barons, ...(s.sandbox?.newBarons ?? [])]) {
    const id = b.id;
    if (!(id in s.baronCash) || !baronActive(s, b)) continue;
    const worth = baronWorth(s, id);
    if (worth > 0) barons[id] = { cash: Math.round(s.baronCash[id] ?? 0), worth: Math.round(worth) };
  }
  const goods: Record<string, number> = {};
  for (const [good, book] of Object.entries(s.regionMarkets?.goods ?? {})) {
    const last = Object.values(book.history).map((h) => h.at(-1)).filter((x): x is number => typeof x === 'number');
    if (last.length) goods[good] = +mean(last).toFixed(3);
  }
  const heat = Object.values(s.backlash ?? {}).map((b) => b.heat);
  const encoded = stringifySave(s);
  const row: Year = {
    year: s.year - 1,
    playerWorth: Math.round(s.worthHistory.at(-1) ?? 0),
    playerCash: Math.round(s.cash),
    playerRoads: roads.filter((c) => c.controller === 'player').length,
    roads: roads.length,
    receivership: roads.filter((c) => c.receivership > 0).length,
    leased: roads.filter((c) => c.lease).length,
    boardRun: roads.filter((c) => c.controller === 'board').length,
    yield: +mean(open.filter((c) => c.dividend > 0).map((c) => c.dividend / c.price)).toFixed(4),
    paying: open.filter((c) => c.dividend > 0).length,
    rate: +mean(roads.map((c) => c.rateIndex)).toFixed(3),
    condition: +mean(roads.map((c) => c.condition)).toFixed(3),
    market: +s.market.toFixed(3),
    barons,
    baronCashMedian: Math.round(median(Object.values(barons).map((b) => b.cash))),
    baronCashMax: Math.round(Math.max(0, ...Object.values(barons).map((b) => b.cash))),
    goods,
    backlash: +mean(heat).toFixed(3),
    trustSuits: s.trustSuits?.length ?? 0,
    roadLaws: s.roadLaws?.length ?? 0,
    stateLaws: Object.values(s.stateLaws ?? {}).reduce((n, laws) => n + Object.values(laws).filter((v) => (v ?? 0) > 0).length, 0),
    banksOpen: Object.values(s.bankBooks?.houses ?? {}).filter((h) => !h.shut).length,
    banksShut: Object.values(s.bankBooks?.houses ?? {}).filter((h) => h.shut).length,
    events: yearTally,
    news: yearNews,
    closeMs: +mean(closeMs).toFixed(1),
    dayMs: +(dayMs / Math.max(1, days)).toFixed(2),
    saveKB: Math.round(Buffer.byteLength(encoded) / 1024),
    heapMB: Math.round(process.memoryUsage().heapUsed / 1048576),
  };
  yearTally = { ...tally, won: 0, heir: 0, lessee: 0, takeovers: 0, toPlayer: 0, fromPlayer: 0, toBoard: 0, leases: 0, receiverships: 0, bankShut: 0, baronsRuined: 0 };
  yearNews = {};
  closeMs = []; dayMs = 0; days = 0;
  return row;
}

const orders = { given: 0, taken: 0 };
/** Months each region's grain, coal and iron stood at the floor or the ceiling of its range, by good and region. */
const pinned: Record<string, Record<string, { floor: number; ceiling: number }>> = {};
function countPinned(s: RailGameState): void {
  const m = s.regionMarkets;
  if (!m) return;
  for (const good of GOODS) for (const [id, r] of Object.entries(m.goods[good]?.rows ?? {})) {
    const p = r.price / ordinaryPrice(s, good);
    const at = p < PRICE_FLOOR + 0.005 ? 'floor' : p > PRICE_CEILING - 0.05 ? 'ceiling' : undefined;
    if (!at) continue;
    const row = ((pinned[good] ??= {})[id] ??= { floor: 0, ceiling: 0 });
    row[at]++;
  }
}
/** The state at the last month's close: what each close is measured against, so the player's own orders in the month count too. */
let lastClose = g;
let failure: string | undefined;
try {
  while (!g.finished && g.year <= lastYear) {
    const order = player.orders(g);
    for (const a of order) {
      const next = player.apply(g, a);
      orders.given++;
      if (next !== g) { orders.taken++; g = next; }
    }
    const closing = closesMonth(g);
    const t = performance.now();
    g = nextDay(g);
    const ms = performance.now() - t;
    if (closing) {
      closeMs.push(ms);
      compare(lastClose, g);
      lastClose = g;
      countNews(g);
      countPinned(g);
      if (g.month === 1 || g.finished) years.push(snapshot(g));
    } else { dayMs += ms; days++; }
  }
} catch (e) {
  failure = `${when(g)} ${e instanceof Error ? e.stack ?? e.message : String(e)}`;
  console.error('FAILED', map, seed, style, failure);
  process.exitCode = 1;
}

const result = {
  map, title: scenario.name, seed, style: styleText, startYear, endYear: g.year, finished: g.finished,
  seconds: +((performance.now() - t0) / 1000).toFixed(1),
  totals: tally, takeoversBy, firstFailed, ruined, news, pops, orders, pinned, years,
  ...(failure ? { failure } : {}),
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result) + '\n');
console.log(failure ? 'FAIL' : 'DONE', map, seed, styleText, `${startYear}-${g.year}`, `${result.seconds}s`, `takeovers ${tally.takeovers}`, `player ${years.at(-1)?.playerWorth ?? 0}`);
