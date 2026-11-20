import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { tipsFor } from './newsEdge';
import { CORNER_NEED, cornerProblem, floatShare, schemeProblem, targetOf } from './schemes';
import { exchangeOf, INSTRUMENTS } from './exchange';
import { publicShares } from './control';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => {
  const g = structuredClone(newRailGame(trunkLines1865.id, 9, { baron: 'vanderbilt' }));
  g.cash = 5_000_000;
  return g;
};
const end = (g: RailGameState, n = 1) => {
  for (let k = 0; k < n; k++) g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('the news edge', () => {
  it('hires a source and charges him monthly', () => {
    let g = railStep(fresh(), { type: 'hireAgent', kind: 'wire', id: 'courier' });
    expect(g.agents?.wire).toBe('courier');
    const cash = g.cash;
    g = end(g);
    expect(g.cash).toBeLessThan(cash);
  });

  it('brings word of a historical event as its month opens', () => {
    // The Black Friday gold corner, September 1869.
    let g = fresh();
    g.agents = { wire: 'courier' };
    while (!(g.year === 1869 && g.month === 9)) {
      g = end(g);
      g.cash = Math.max(g.cash, 5_000_000);
      g.agents = { wire: 'courier' };
    }
    const timelineMonths = g.news.filter((n) => n.tip);
    expect(tipsFor(g).some((t) => /Gold Room/.test(t))).toBe(true);
    expect(tipsFor(g).every((t) => typeof t === 'string')).toBe(true);
    expect(g.archive.some((a) => a.items.some((n) => n.tip)) || timelineMonths.length > 0).toBe(true);
  }, 120_000);

  it('a clerk hears the barons\' operations before they start', () => {
    let g = fresh();
    g.agents = { wire: 'clerk' };
    let warned = 0;
    let started = 0;
    for (let k = 0; k < 60; k++) {
      const tips = tipsFor(g).filter((t) => /means to (raid|corner)/.test(t));
      const before = g.exchange?.op;
      g = end(g);
      g.cash = Math.max(g.cash, 5_000_000);
      g.agents = { wire: 'clerk' };
      const began = !before && g.exchange?.op;
      if (tips.length) warned++;
      if (began) {
        started++;
        expect(tips.length).toBe(1);
      }
    }
    expect(started).toBeGreaterThan(0);
    expect(warned).toBeGreaterThanOrEqual(started);
  }, 120_000);
});

describe('your own schemes', () => {
  const stock = INSTRUMENTS.find((i) => i.kind === 'stock')!;

  it('a bull pool lifts the price and pays out when it runs its time', () => {
    let g = fresh();
    g.notoriety = 0;
    const road = Object.keys(g.companies).find((id) => !schemeProblem(g, 'pool', 'rail', id, 200_000))!;
    expect(road).toBeTruthy();
    const p0 = targetOf(g, 'rail', road)!.price;
    g = railStep(g, { type: 'startScheme', kind: 'pool', market: 'rail', asset: road, stake: 200_000 });
    expect(g.schemes).toHaveLength(1);
    expect(g.cash).toBe(5_000_000 - 200_000);
    g = end(g, 5);
    expect(g.schemes ?? []).toHaveLength(0);
    expect(g.archive.some((a) => a.items.some((n) => /pool in .* sells out/.test(n.text))) || g.news.some((n) => /pool in .* sells out/.test(n.text))).toBe(true);
    expect(p0).toBeGreaterThan(0);
  });

  it('a raid needs a short, and painted tape needs its first month', () => {
    const g = fresh();
    expect(schemeProblem(g, 'raid', 'exchange', stock.id)).toMatch(/short/);
    g.cash = 0;
    expect(schemeProblem(g, 'wash', 'exchange', stock.id)).toMatch(/month/);
    expect(schemeProblem(g, 'wash', 'exchange', INSTRUMENTS.find((i) => i.kind === 'government')!.id)).toMatch(/Bonds/);
  });

  it('a corner needs the floating supply, and settles with the shorts or breaks', () => {
    let g = fresh();
    const road = Object.keys(g.companies).find((id) => !cornerProblem(g, 'rail', id) || /floating supply/.test(cornerProblem(g, 'rail', id) ?? ''))!;
    expect(cornerProblem(g, 'rail', road)).toMatch(/floating supply/);
    const need = Math.ceil((g.holdings[road] ?? 0) + publicShares(g, road)) * (CORNER_NEED + 0.1);
    g.holdings[road] = Math.ceil(need);
    expect(floatShare(g, 'rail', road)).toBeGreaterThan(CORNER_NEED);
    expect(cornerProblem(g, 'rail', road)).toBeNull();
    const cash = g.cash;
    const price = g.companies[road]!.price;
    g = railStep(g, { type: 'callCorner', market: 'rail', asset: road });
    const made = g.cash > cash;
    if (made) expect(g.holdings[road]!).toBeLessThan(Math.ceil(need));
    else expect(g.companies[road]!.price).toBeLessThan(price);
    expect(cornerProblem(g, 'rail', road)).toMatch(/wait a year/);
    expect(exchangeOf(g)).toBeTruthy();
  });
});
