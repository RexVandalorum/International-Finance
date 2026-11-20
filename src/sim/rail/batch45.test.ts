import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from './railGame';
import { buildReport } from './report';
import { upkeep } from './personal';
import { instrumentsOf } from './exchange';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('a year at present rates', () => {
  it('says what the household costs a month, and counts what your shorts cost', () => {
    let g = structuredClone(newRailGame(trunkLines1865.id, 9, { baron: 'vanderbilt' }));
    g.cash = 5_000_000;
    g = railStep(g, { type: 'endTurn' });
    g = railStep(g, { type: 'endTurn' });
    const gold = instrumentsOf(g).find((i) => i.kind === 'commodity')!;
    g = railStep(g, { type: 'sellShort', id: gold.id, lots: 10 });
    const r = buildReport(g, 3);
    const house = r.yearly.find((y) => y.label.startsWith('The household'));
    if (upkeep(g) > 0) {
      expect(house!.label).toMatch(/a month/);
      expect(house!.amount).toBeCloseTo(-upkeep(g) * 12);
    }
    expect(g.exchange?.short?.[gold.id]).toBeTruthy();
    expect(r.yearly.some((y) => /loan of what you have sold short/.test(y.label) && y.amount < 0)).toBe(true);
  });
});
