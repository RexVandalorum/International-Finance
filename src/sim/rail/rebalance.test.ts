import { describe, expect, it } from 'vitest';
import { breathe } from './testYield';
import { routeMiles } from './network';
import { NEW_LINE_LOCAL, NEW_LINE_YEARS, operateMonth, settled } from './operations';
import { networkFor, newRailGame, PAR, railStep, trailing, worldOf, YEARLY_COST_DRIFT, YEARLY_RATE_DRIFT } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const flat = { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 };

describe('the balance of earnings', () => {
  it('lets rates fall faster than costs', () => {
    expect(YEARLY_RATE_DRIFT).toBeLessThan(YEARLY_COST_DRIFT);
    expect(YEARLY_COST_DRIFT).toBeLessThan(1);
  });
  it('charges local business at the falling tariff but carries it at the going cost', () => {
    const { network } = networkFor(trunkLines1865.id);
    const base = { network, flows: [], rates: {}, year: 1875, month: 6, years: 0, economy: 1, noise: flat, costLevel: 1 };
    const full = operateMonth(base).results['harlem']!;
    const low = operateMonth({ ...base, rateLevel: 0.8 }).results['harlem']!;
    expect(low.revenue.local).toBeCloseTo(full.revenue.local * 0.8, 0);
    expect(low.runningCost).toBeCloseTo(full.runningCost, 0);
  });
  it('gives a new line its local business over six years', () => {
    const seg = { from: 'a', to: 'b', miles: 50, opened: 1870 };
    expect(settled({ from: 'a', to: 'b', miles: 50 }, 1870)).toBe(1);
    expect(settled(seg, 1870)).toBe(NEW_LINE_LOCAL);
    expect(settled(seg, 1873)).toBeCloseTo(NEW_LINE_LOCAL + (1 - NEW_LINE_LOCAL) / 2);
    expect(settled(seg, 1870 + NEW_LINE_YEARS + 2)).toBe(1);
  });
  it('keeps the roads\' return on capital near the historical 4 to 9% through 1880, with a slump after 1873', async () => {
    /** Each year's return on capital and gross a mile, over fifteen years from one seed. */
    const play = async (seed: number) => {
      let g = newRailGame(trunkLines1865.id, seed, { baron: 'vanderbilt' });
      const yearly: Record<number, { ret: number; gross: number }> = {};
      for (let m = 1; m <= 180; m++) {
        g = railStep(g, { type: 'endTurn' });
        if (m % 12) continue;
        await breathe();
        const { network } = worldOf(g);
        let net = 0, cap = 0, gross = 0, miles = 0;
        for (const [id, c] of Object.entries(g.companies)) {
          const rr = network.railroads.get(id);
          if (!rr) continue;
          const t = trailing(c.results);
          net += t.net; gross += t.gross; cap += c.shares * PAR + c.bonds; miles += routeMiles(rr);
        }
        yearly[g.year - 1] = { ret: net / cap, gross: gross / miles };
      }
      return yearly;
    };
    const games = [await play(3), await play(4), await play(5)];
    for (const yearly of games) {
      for (const y of Object.values(yearly)) {
        expect(y.ret).toBeGreaterThan(0.03);
        expect(y.ret).toBeLessThan(0.11);
      }
      expect(yearly[1879]!.gross).toBeLessThan(yearly[1865]!.gross * 1.4);
    }
    // One good harvest, or one game whose panic goes lightly, can lift a year, so the slump is judged over three years of three games.
    const mean = (...ys: number[]) => games.reduce((t, yearly) => t + ys.reduce((u, y) => u + yearly[y]!.gross, 0), 0) / (ys.length * games.length);
    expect(mean(1875, 1876, 1877)).toBeLessThan(mean(1870, 1871, 1872));
  }, 360_000);
});
