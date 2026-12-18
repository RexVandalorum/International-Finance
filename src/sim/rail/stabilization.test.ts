import { describe, expect, it } from 'vitest';
import { buildNetwork } from './network';
import { operateMonth } from './operations';
import { buyShares, cachedFlowKeys, exportFlows, newRailGame, railStep, sellShares, worldOf } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { buildFlows } from './traffic';

const SCENARIO = 'trunk-lines-1865';
const ROAD = 'hudson-river';

describe('financial action validation', () => {
  it('refuses malformed cash and margin trades without altering the game', () => {
    const game = newRailGame(SCENARIO, 3);
    const bought = railStep(game, { type: 'buy', railroad: ROAD, shares: 100 });
    expect(bought.holdings[ROAD]).toBe(100);
    const before = structuredClone(bought);
    for (const shares of [NaN, Infinity, -Infinity, undefined as unknown as number, null as unknown as number, 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(railStep(bought, { type: 'buy', railroad: ROAD, shares })).toBe(bought);
      expect(railStep(bought, { type: 'buy', railroad: ROAD, shares, margin: true })).toBe(bought);
      expect(railStep(bought, { type: 'sell', railroad: ROAD, shares })).toBe(bought);
      expect(buyShares(bought, ROAD, shares)).toBe(false);
      expect(sellShares(bought, ROAD, shares)).toBe(0);
    }
    expect(bought).toEqual(before);
    const sold = railStep(bought, { type: 'sell', railroad: ROAD, shares: 100 });
    expect(sold.holdings[ROAD]).toBeUndefined();
    expect(Number.isFinite(sold.cash)).toBe(true);
    expect(Number.isFinite(sold.companies[ROAD]!.price)).toBe(true);
  });

  it('rejects nonfinite margin repayments', () => {
    const game = { ...newRailGame(SCENARIO, 3), marginLoan: 1000 };
    const before = structuredClone(game);
    for (const amount of [NaN, Infinity, -Infinity, undefined as unknown as number, 0, -1]) {
      expect(railStep(game, { type: 'repayMargin', amount })).toBe(game);
    }
    expect(game).toEqual(before);
    const repaid = railStep(game, { type: 'repayMargin', amount: 500 });
    expect(repaid.marginLoan).toBe(500);
    expect(repaid.cash).toBe(game.cash - 500);
  });
});

describe('actual traffic accounting', () => {
  const network = buildNetwork(trunkLines1865);
  const flows = buildFlows(network);
  const base = { network, flows, rates: {}, year: 1865, month: 1, years: 0, economy: 1, costLevel: 1,
    noise: { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 } };

  it('reports disruption in physical traffic, gross revenue and flow details', () => {
    const normal = operateMonth(base);
    const disrupted = operateMonth({ ...base, disruption: { [ROAD]: 0.5 } });
    const a = normal.results[ROAD]!;
    const b = disrupted.results[ROAD]!;
    expect(a.tonMiles).toBeGreaterThan(0);
    expect(a.passengerMiles).toBeGreaterThan(0);
    expect(b.gross / a.gross).toBeCloseTo(0.5, 8);
    expect(b.tonMiles / a.tonMiles).toBeCloseTo(0.5, 8);
    expect(b.passengerMiles / a.passengerMiles).toBeCloseTo(0.5, 8);
    const roadKeys = Object.keys(normal.density).filter((key) => key.startsWith(ROAD + '|'));
    expect(roadKeys.length).toBeGreaterThan(0);
    for (const key of roadKeys) expect(disrupted.density[key]! / normal.density[key]!).toBeCloseTo(0.5, 8);
    for (const [i, flow] of normal.topFlows[ROAD]!.entries()) {
      const actual = disrupted.topFlows[ROAD]![i]!;
      expect(actual.volume / flow.volume).toBeCloseTo(0.5, 8);
      expect(actual.revenue / flow.revenue).toBeCloseTo(0.5, 8);
    }
    expect(disrupted.results['erie']).toEqual(normal.results['erie']);
    const stopped = operateMonth({ ...base, disruption: { [ROAD]: 0 } });
    expect(stopped.results[ROAD]!.tonMiles).toBe(0);
    expect(stopped.results[ROAD]!.passengerMiles).toBe(0);
    expect(stopped.topFlows[ROAD]).toEqual([]);
  });

  it('applies service modifiers to receipts without claiming additional physical traffic', () => {
    const normal = operateMonth(base);
    const improved = operateMonth({ ...base, service: { [ROAD]: 1.1 } });
    expect(improved.results[ROAD]!.tonMiles).toBe(normal.results[ROAD]!.tonMiles);
    expect(improved.results[ROAD]!.passengerMiles).toBe(normal.results[ROAD]!.passengerMiles);
    expect(improved.density).toEqual(normal.density);
    for (const [i, flow] of normal.topFlows[ROAD]!.entries()) {
      const actual = improved.topFlows[ROAD]![i]!;
      expect(actual.volume).toBe(flow.volume);
      expect(actual.revenue / flow.revenue).toBeCloseTo(1.1, 8);
    }
  });
});

describe('worker flow-plan exchange', () => {
  it('sends new plans but omits plans the receiving thread has cached', () => {
    const game = newRailGame(SCENARIO, 3);
    const plan = exportFlows(game)!;
    expect(plan.key).toBeDefined();
    expect(cachedFlowKeys().includes(plan.key)).toBe(true);
    expect(exportFlows(game, [])).toBe(plan);
    expect(exportFlows(game, [plan.key])).toBeUndefined();
    const next = railStep(game, { type: 'endTurn' });
    if (exportFlows(next)?.key === plan.key) expect(exportFlows(next, [plan.key])).toBeUndefined();
    const road = worldOf(game).network.railroads.get(ROAD)!;
    const segment = road.segments[0]!;
    const changed = { ...game, built: [...game.built, { railroad: ROAD, from: segment.from, to: segment.to, miles: segment.miles + 1, opened: game.year }] };
    const newPlan = exportFlows(changed, [plan.key]);
    expect(newPlan?.key === plan.key).toBe(false);
    expect(newPlan?.key).toBeDefined();
  });
});
