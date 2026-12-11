import { describe, expect, it } from 'vitest';
import { newRailGame, railNetWorth, railStep, type RailAction, type RailGameState } from './railGame';
import { instrumentsOf, listed } from './exchange';
import { shortable } from './street';
import { nextRandom } from '../rng';

// While the clock stands still nothing but your own dealing moves a price, so
// no way of cutting the lots may buy and sell back the same shares at a profit.

const ROAD = 'union-pacific';
const SCENARIO = 'pacific-race-1864';

function game(background?: 'speculator'): RailGameState {
  const g = newRailGame(SCENARIO, 3, background ? { background } : undefined);
  g.cash = 5_000_000;
  return g;
}

const rep = <T,>(k: number, f: (i: number) => T) => Array.from({ length: k }, (_, i) => f(i));
const buy = (n: number, margin = false): RailAction => ({ type: 'buy', railroad: ROAD, shares: n, ...(margin ? { margin } : {}) });
const sell = (n: number): RailAction => ({ type: 'sell', railroad: ROAD, shares: n });

/** Fixed patterns, and random walks of lots that end holding nothing. */
function patterns(): Record<string, RailAction[]> {
  const out: Record<string, RailAction[]> = {
    'one block each way': [buy(30_000), sell(30_000)],
    'big buys, small sales': [...rep(6, () => buy(5_000)), ...rep(150, () => sell(200))],
    'small buys, one sale': [...rep(60, () => buy(500)), sell(30_000)],
    'small both ways': [...rep(100, () => buy(100)), ...rep(100, () => sell(100))],
    'buy and sell by turns': rep(40, () => [buy(1_000), sell(1_000)]).flat(),
    'on margin': [buy(20_000, true), ...rep(100, () => sell(200))],
  };
  let seed = 7;
  const rng = () => { const [v, n] = nextRandom(seed); seed = n; return v; };
  for (let k = 0; k < 6; k++) {
    const acts: RailAction[] = [];
    let held = 0;
    for (let j = 0; j < 60; j++) {
      const n = 50 + Math.floor(rng() * 4_000);
      if (held === 0 || rng() < 0.55) { acts.push(buy(n)); held += n; } else { const m = Math.min(held, n); acts.push(sell(m)); held -= m; }
    }
    acts.push(sell(held));
    out[`random walk ${k + 1}`] = acts;
  }
  return out;
}

describe('flipping shares while paused', () => {
  for (const background of [undefined, 'speculator'] as const) {
    it(`never pays${background ? ' a speculator' : ''}`, () => {
      const g = game(background);
      for (const [name, acts] of Object.entries(patterns())) {
        const s = acts.reduce((x, a) => railStep(x, a), g);
        expect(s.holdings[ROAD] ?? 0, name).toBe(0);
        expect(s.marginLoan ?? 0, name).toBe(0);
        expect(s.cash, name).toBeLessThan(g.cash);
        // And the price is back where it began.
        expect(s.companies[ROAD]!.price, name).toBe(g.companies[ROAD]!.price);
      }
    });
  }

  it('selling short and buying back never pays either', () => {
    const g = game();
    const short = (n: number): RailAction => ({ type: 'shortRail', railroad: ROAD, shares: n });
    const cover = (n: number): RailAction => ({ type: 'coverRail', railroad: ROAD, shares: n });
    for (const acts of [[short(10_000), ...rep(50, () => cover(200))], [...rep(20, () => short(500)), cover(10_000)], rep(20, () => [short(500), cover(500)]).flat()]) {
      const s = acts.reduce((x, a) => railStep(x, a), g);
      expect(s.railShorts?.[ROAD]).toBeUndefined();
      expect(s.cash).toBeLessThan(g.cash);
    }
  });

  it('still moves the price, and time wears your mark off it', () => {
    const g = game();
    const bought = railStep(g, buy(20_000));
    expect(bought.companies[ROAD]!.price).toBeGreaterThan(g.companies[ROAD]!.price);
    expect(bought.companies[ROAD]!.tape).toBeDefined();
    // Your own buying is not counted in your fortune until the market has had its say.
    expect(railNetWorth(bought)).toBeLessThan(railNetWorth(g));
    const later = railStep(bought, { type: 'endTurn' });
    expect(later.companies[ROAD]!.tape).toBeUndefined();
  });
});

describe('flipping on the Exchange while paused', () => {
  it('never pays, whatever the lots', () => {
    const g = game();
    for (const i of instrumentsOf(g).filter((x) => listed(g, x))) {
      // Lots in whole numbers that add up: a twentieth of the market's depth, or one.
      const u = Math.max(1, Math.round(i.depth / 20));
      const trade = (lots: number): RailAction => ({ type: 'tradeAsset', id: i.id, lots });
      const runs: RailAction[][] = [
        [trade(u * 100), ...rep(100, () => trade(-u))],
        [...rep(10, () => trade(u * 20)), ...rep(200, () => trade(-u))],
        rep(20, () => [trade(u * 20), trade(-u * 20)]).flat(),
      ];
      if (shortable(i)) runs.push([{ type: 'sellShort', id: i.id, lots: u * 40 }, ...rep(40, () => ({ type: 'coverShort', id: i.id, lots: u }) as RailAction)]);
      for (const acts of runs) {
        const s = acts.reduce((x, a) => railStep(x, a), g);
        if (s === g) continue;
        expect(s.exchange?.held[i.id] ?? 0, i.id).toBe(0);
        expect(s.exchange?.short?.[i.id], i.id).toBeUndefined();
        expect(s.cash, i.id).toBeLessThan(g.cash);
      }
    }
  });
});
