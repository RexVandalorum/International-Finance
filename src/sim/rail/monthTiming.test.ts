import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from './railGame';
import { MONTH_STAGES, watchStages } from './month';
import { trunkLines1865 } from './scenarios/trunkLines1865';

// How long the month takes, stage by stage. The budget is loose, for slow
// test machines: it is here to catch a stage that suddenly costs ten times
// what it did, not to measure. Run it alone to see the table.
const MONTHS = 12;
const BUDGET_MS = 1500;

describe('the month', () => {
  it('names each stage once', () => {
    const names = MONTH_STAGES.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it(`runs ${MONTHS} months inside ${BUDGET_MS} ms each, and every stage runs every month`, () => {
    const spent = new Map<string, { ms: number; runs: number }>();
    let g = newRailGame(trunkLines1865.id, 7);
    // A warm-up month, so the world and its caches are built before the clock starts.
    g = railStep(g, { type: 'endTurn' });
    watchStages((name, ms) => {
      const s = spent.get(name) ?? { ms: 0, runs: 0 };
      s.ms += ms;
      s.runs += 1;
      spent.set(name, s);
    });
    const t = performance.now();
    try {
      for (let i = 0; i < MONTHS && !g.finished; i++) g = railStep(g, { type: 'endTurn' });
    } finally {
      watchStages(null);
    }
    const perMonth = (performance.now() - t) / MONTHS;
    const staged = [...spent.values()].reduce((a, s) => a + s.ms, 0) / MONTHS;
    const top = [...spent.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 10);
    console.log(`Month: ${perMonth.toFixed(1)} ms (${staged.toFixed(1)} in stages). Slowest stages, ms a month:\n${top.map(([n, s]) => `  ${n.padEnd(16)} ${(s.ms / MONTHS).toFixed(2)}`).join('\n')}`);
    for (const s of MONTH_STAGES) expect(spent.get(s.name)?.runs, s.name).toBe(MONTHS);
    expect(perMonth).toBeLessThan(BUDGET_MS);
  });
});
