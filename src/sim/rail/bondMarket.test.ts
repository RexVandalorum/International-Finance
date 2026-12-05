import { describe, expect, it } from 'vitest';
import { bondMarketMonth, closeSpecBond, moodTarget, SPEC_BOND_CAP, specBondMonth } from './bondMarket';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { specDoing, specEquity, type Speculator } from './speculators';
import { BOND_TOP, bondQuote, bondWorth, TONE_LIMIT } from './wrecking';

const SCENARIO = 'trunk-lines-1865';

function game(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 3));
  g.cash = 5_000_000;
  return g;
}

const bonded = (g: RailGameState) => Object.keys(g.companies).filter((id) => g.companies[id]!.bonds >= 250_000).sort();

const plunger = (g: RailGameState, style: Speculator['style'], extra: Partial<Speculator> = {}): Speculator => {
  const s: Speculator = { id: 950 + (g.speculators?.length ?? 0), name: `Test ${style}`, style, cash: 400_000, start: 400_000, positions: [], ...extra };
  (g.speculators ??= []).push(s);
  return s;
};

describe('the market in railroad bonds', () => {
  it('keeps every bonded road\'s bonds moving month to month, within bounds', () => {
    let g = game();
    const ids = bonded(g);
    expect(ids.length).toBeGreaterThan(0);
    const seen: Record<string, Set<number>> = {};
    for (let k = 0; k < 24; k++) {
      g = railStep(g, { type: 'endTurn' });
      g.cash = Math.max(g.cash, 5_000_000);
      for (const id of ids) {
        if (!g.companies[id] || g.companies[id]!.bonds <= 0) continue;
        const q = bondQuote(g, id);
        expect(q).toBeGreaterThanOrEqual(0.15);
        expect(q).toBeLessThanOrEqual(BOND_TOP);
        (seen[id] ??= new Set()).add(q);
      }
    }
    // A sound road's bonds used to sit at par for years; now they trade.
    for (const id of Object.keys(seen)) expect(seen[id]!.size).toBeGreaterThan(4);
    for (const t of Object.values(g.bondTone ?? {})) expect(Math.abs(t)).toBeLessThanOrEqual(TONE_LIMIT);
  });

  it('comes back toward the bonds\' worth when nobody is dealing', () => {
    const g = game();
    const id = bonded(g)[0]!;
    g.bondTone = { [id]: 0.12 };
    g.speculators = [];
    const start = bondQuote(g, id) - bondWorth(g, id);
    for (let k = 0; k < 18; k++) {
      bondMarketMonth(g, []);
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year += 1;
    }
    expect(Math.abs(g.bondTone![id] ?? 0)).toBeLessThan(0.06);
    expect(start).toBeGreaterThan(0);
  });

  it('the general temper follows the stock market', () => {
    expect(moodTarget({ market: 1.3 })).toBeGreaterThan(0);
    expect(moodTarget({ market: 0.7 })).toBeLessThan(0);
  });

  it('your own buying lifts the price after the deal, and your selling lowers it', () => {
    const g = game();
    const id = bonded(g)[0]!;
    const before = bondQuote(g, id);
    const face = Math.floor(g.companies[id]!.bonds * 0.2 / 10_000) * 10_000;
    const bought = railStep(g, { type: 'tradeBonds', railroad: id, face, side: 'buy' } as never);
    expect(bought.bondsHeld?.[id]?.face).toBe(face);
    expect(bondQuote(bought, id)).toBeGreaterThan(before);
    const sold = railStep(bought, { type: 'tradeBonds', railroad: id, face, side: 'sell' } as never);
    expect(bondQuote(sold, id)).toBeLessThan(bondQuote(bought, id));
  });
});

describe('the plungers in bonds', () => {
  it('a value man buys bonds below their worth, and the buying lifts them', () => {
    const g = game();
    g.speculators = [];
    const id = bonded(g)[0]!;
    g.bondTone = { [id]: -0.1 };
    const s = plunger(g, 'value');
    const before = bondQuote(g, id);
    for (let k = 0; k < 40 && !s.bond; k++) {
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year += 1;
      specBondMonth(g, s, []);
    }
    expect(s.bond?.road).toBe(id);
    expect(s.bond!.face).toBeGreaterThan(0);
    expect(s.bond!.face).toBeLessThanOrEqual(g.companies[id]!.bonds * SPEC_BOND_CAP);
    expect(g.bondTone![id]!).toBeGreaterThan(-0.1);
    expect(bondQuote(g, id)).toBeGreaterThanOrEqual(before);
    expect(specDoing(g, s)).toMatch(/long of the/);
  });

  it('a raider hammers a road\'s bonds for months, then buys in', () => {
    const g = game();
    g.speculators = [];
    const s = plunger(g, 'raider', { exposed: true });
    for (let k = 0; k < 60 && !s.bond; k++) {
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year += 1;
      specBondMonth(g, s, []);
    }
    expect(s.bond?.op?.kind).toBe('raid');
    expect(s.bond!.face).toBeLessThan(0);
    const id = s.bond!.road;
    const opened = bondQuote(g, id);
    specBondMonth(g, s, []);
    expect(bondQuote(g, id)).toBeLessThan(opened);
    expect(specDoing(g, s)).toMatch(/raiding the/);
    for (let k = 0; k < 4 && s.bond; k++) specBondMonth(g, s, []);
    expect(s.bond).toBeUndefined();
  });

  it('his bonds count in what he is worth, and closing them settles his cash', () => {
    const g = game();
    const id = bonded(g)[0]!;
    const s = plunger(g, 'value', { cash: 100_000, bond: { road: id, face: 100_000, cost: 0.9, months: 0 } });
    const eq = specEquity(g, s);
    expect(eq).toBeCloseTo(100_000 + 100_000 * bondQuote(g, id), 0);
    const q = bondQuote(g, id);
    closeSpecBond(g, s);
    expect(s.bond).toBeUndefined();
    expect(s.cash).toBeCloseTo(100_000 + 100_000 * q, 0);
  });
});
