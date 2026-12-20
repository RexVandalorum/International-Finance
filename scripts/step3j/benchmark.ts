/**
 * Reproducible opt-in release benchmark. All dates are advanced by nextDay.
 * Timings are observations, not flaky CI assertions about a shared runner.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { financialStateValid } from '../../src/sim/rail/actionValidation';
import { daysIn } from '../../src/sim/rail/calendar';
import { newRailGame, RAIL_SCENARIOS, worldOf, type RailGameState } from '../../src/sim/rail/railGame';
import { closesMonth, command, nextDay } from '../../src/sim/rail/scheduler';
import { parseSave, stringifySave } from '../../src/sim/rail/saveGame';

const output = process.argv[2] ?? 'playtest/engine-metrics.json';
const stats = (samples: number[]) => {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (p: number) => sorted.length ? +sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)]!.toFixed(3) : null;
  return { count: sorted.length, p50: at(0.5), p95: at(0.95), max: at(1) };
};
function requireCheck(condition: boolean, explanation: string) {
  if (!condition) throw new Error(explanation);
}

function run(label: string, initial: RailGameState, months: number) {
  let g = initial;
  const tick: number[] = [], close: number[] = [];
  const eventsBefore = new Set(g.events);
  const openingRoads = Object.keys(g.companies).length;
  let peakRoads = openingRoads, peakSave = 0, maxUnitemized = 0, closures = 0, lateTicks = 0;
  const initialHeap = process.memoryUsage().heapUsed;
  const start = performance.now();
  while (closures < months && !g.finished) {
    const before = g;
    const finalDay = closesMonth(before);
    const t = performance.now();
    g = nextDay(before);
    const elapsed = performance.now() - t;
    (finalDay ? close : tick).push(elapsed);
    if (!finalDay && elapsed > 187.5) lateTicks++;
    requireCheck(g !== before && g.clock.sequence > before.clock.sequence, label + ': stalled day');
    if (!finalDay) {
      requireCheck(g.clock.day === before.clock.day + 1 && g.month === before.month && g.year === before.year, label + ': skipped date');
      continue;
    }
    closures++;
    const book = g.monthClose;
    requireCheck(!!book && book.days === daysIn(before.year, before.month) && book.year === before.year && book.month === before.month, label + ': missing close');
    requireCheck(g.worthHistory.length === before.worthHistory.length + 1 && financialStateValid(g), label + ': financial invariant');
    for (const row of Object.values(book!.roads)) requireCheck(Math.abs(row.operatingNet - row.localPosted - row.settlement) < 0.005, label + ': operating close');
    if (book!.cash.unitemized !== null) {
      maxUnitemized = Math.max(maxUnitemized, Math.abs(book!.cash.unitemized));
      requireCheck(Math.abs(book!.cash.unitemized) < 0.01, label + ' cash reconciliation');
    }
    const bytes = stringifySave(g); // full schema validation, including dated identity and strategic bounds
    peakSave = Math.max(peakSave, Buffer.byteLength(bytes));
    g = parseSave(bytes);
    peakRoads = Math.max(peakRoads, Object.keys(g.companies).length);
  }
  const result = {
    label, scenario: g.scenarioId, seed: g.seed, requestedMonths: months, completedMonths: closures,
    finished: g.finished, end: { year: g.year, month: g.month, day: g.clock.day }, openingRoads, peakRoads,
    cities: worldOf(g).network.scenario.cities.length, tickMs: stats(tick), monthCloseMs: stats(close),
    dailyTicksOverBudget: lateTicks, dailyTargetMs: 187.5, peakSaveBytes: peakSave,
    initialHeapBytes: initialHeap, endHeapBytes: process.memoryUsage().heapUsed,
    maxAbsoluteCashResidual: maxUnitemized,
    distinctNewEventIds: new Set(g.events.filter(e => !eventsBefore.has(e))).size,
    finalCash: g.cash, finalWorth: g.worthHistory.at(-1), elapsedMs: +((performance.now() - start).toFixed(1)),
  };
  requireCheck(closures === months, label + ': incomplete run');
  console.log(JSON.stringify(result));
  return result;
}

const results = [];
for (const s of RAIL_SCENARIOS) results.push(run(s.id + ' / opening month', newRailGame(s.id, 271), 1));
for (const seed of [271, 3]) {
  results.push(run('historical / 24-month soak / ' + seed, newRailGame('trunk-lines-1865', seed), 24));
  let small = newRailGame('trunk-lines-1865', seed, { sandbox: { roads: 0, roadIds: [], history: 'random', endYear: null, cash: 5_000_000 } });
  small = command(small, { type: 'found', name: 'Soak Railway', capital: 800000, publicShares: 8000 });
  results.push(run('random sandbox / 24-month soak / ' + seed, small, 24));
}
mkdirSync(output.slice(0, output.lastIndexOf('/')) || '.', { recursive: true });
writeFileSync(output, JSON.stringify({ node: process.version, platform: process.platform, arch: process.arch, results }, null, 2));
