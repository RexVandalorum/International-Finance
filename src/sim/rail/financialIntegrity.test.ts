import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, RAIL_SCENARIOS, type RailAction } from './railGame';
import { makeSave, parseSave, SAVE_FORMAT, stringifySave } from './saveGame';
import { buildNetwork } from './network';
import { operateMonth } from './operations';
import { gateway1847 } from './scenarios/gateway1847';
import type { Railroad, Route } from './types';
import { validAction } from './actionValidation';

const ROAD = 'hudson-river';
const game = () => newRailGame('trunk-lines-1865', 3);

describe('versioned game saves', () => {
  for (const scenario of RAIL_SCENARIOS) {
    it('round trips legacy and versioned state in ' + scenario.id, () => {
      const original = newRailGame(scenario.id, 3);
      const legacy = parseSave(JSON.stringify(original));
      expect(legacy).toEqual(original);
      const settled = railStep(legacy, { type: 'endTurn' });
      const reloaded = parseSave(stringifySave(settled));
      expect(reloaded).toEqual(JSON.parse(JSON.stringify(settled)));
      expect(railStep(reloaded, { type: 'endTurn' })).toEqual(railStep(settled, { type: 'endTurn' }));
    });
  }

  it('preserves a sandbox with an open-ended calendar and no initial roads', () => {
    const state = newRailGame('trunk-lines-1865', 7, { sandbox: { roads: 0, roadIds: [], endYear: null } });
    expect(parseSave(stringifySave(state))).toEqual(JSON.parse(JSON.stringify(state)));
  });

  it('rejects malformed JSON, newer versions, unknown scenarios and missing/invalid fields', () => {
    const g = game();
    expect(() => parseSave('{broken')).toThrow('valid JSON');
    expect(() => parseSave(JSON.stringify({ format: SAVE_FORMAT, version: 99, state: g }))).toThrow('unsupported version');
    expect(() => parseSave(JSON.stringify({ ...g, scenarioId: 'missing' }))).toThrow('unknown scenario');
    expect(() => parseSave(JSON.stringify({ ...g, month: 13 }))).toThrow('state.month');
    expect(() => parseSave(JSON.stringify({ ...g, cash: null }))).toThrow('state.cash');
    expect(() => parseSave(JSON.stringify({ ...g, rngState: -1 }))).toThrow('state.rngState');
    expect(() => parseSave(JSON.stringify({ ...g, projects: null }))).toThrow('state.projects');
    expect(() => parseSave(JSON.stringify({ ...g, companies: {} }))).toThrow('state.companies');
    expect(() => parseSave(JSON.stringify({ ...g, holdings: { [ROAD]: g.companies[ROAD]!.shares + 1 } }))).toThrow('state.holdings');
    expect(() => stringifySave({ ...g, cash: Infinity })).toThrow('state.cash');
    expect(() => stringifySave({ ...g, companies: { ...g.companies, [ROAD]: { ...g.companies[ROAD]!, price: NaN } } })).toThrow('price');
    expect(() => parseSave(JSON.stringify({ ...g, companies: { ...g.companies, [ROAD]: { ...g.companies[ROAD]!, results: [{}] } } }))).toThrow('results');
    expect(() => parseSave(JSON.stringify({ ...g, exchange: { prices: {} } }))).toThrow('state.exchange');
    expect(() => parseSave(JSON.stringify({ ...g, marginLoan: null }))).toThrow('state.marginLoan');
    expect(() => parseSave(JSON.stringify(makeSave(g)).replace('"holdings":{}', '"holdings":{"__proto__":{}}'))).toThrow('__proto__');
  });

  it('keeps versioned founder basis exact but repairs a missing legacy founder basis', () => {
    const g = game();
    g.cash = 10_000_000;
    const founded = railStep(g, { type: 'found', name: 'Test Railway', capital: 1_000_000 });
    expect(founded).not.toBe(g);
    const id = founded.founded.at(-1)!.id;
    delete founded.shareBasis![id];
    const decoded = parseSave(stringifySave(founded));
    expect(decoded.shareBasis?.[id]).toBeUndefined();
    const legacy = parseSave(JSON.stringify(founded));
    expect(legacy.shareBasis?.[id]?.shares).toBe(founded.holdings[id]);
    expect(founded.shareBasis?.[id]).toBeUndefined();
  });
});

describe('financial command boundary', () => {
  it('rejects bad amounts, share counts, prices, terms and dates without changing the state', () => {
    const g = game();
    g.companies[ROAD]!.controller = 'player';
    g.cash = 10_000_000;
    g.companies[ROAD]!.treasury = 10_000_000;
    const before = structuredClone(g);
    const invalid = [
      { type: 'issueStock', railroad: ROAD, shares: NaN },
      { type: 'issueStock', railroad: ROAD, shares: 1.5 },
      { type: 'issueBonds', railroad: ROAD, amount: Infinity },
      { type: 'issueBonds', railroad: ROAD, amount: '100000' },
      { type: 'retireBonds', railroad: ROAD, issue: -1, amount: NaN },
      { type: 'takeLoan', amount: Infinity },
      { type: 'repayLoan', amount: undefined },
      { type: 'brokerSet', risk: 3, monthly: Infinity },
      { type: 'linePayIn', id: 1, amount: null },
      { type: 'tradeBonds', railroad: ROAD, face: 10000, side: 'bad' },
      { type: 'found', name: 'test', capital: 100000, publicShares: NaN },
      { type: 'found', name: 'test', capital: 100000, bonds: { bank: 'test', amount: undefined } },
      { type: 'worksBonds', id: 1, amount: 50000, years: 1.5 },
      { type: 'worksContract', id: 1, railroad: ROAD, tons: 500, price: Infinity, years: 2 },
      { type: 'tradeAsset', id: 'gold', lots: Number.MAX_SAFE_INTEGER + 1 },
      { type: 'setRates', railroad: ROAD, index: NaN },
      { type: 'setPayout', railroad: ROAD, payout: NaN },
      { type: 'exchangeWeek', week: 3.5 },
      { type: 'placeOrder', order: { market: 'rail', asset: ROAD, side: 'buy', qty: 50, type: 'limit', good: 'gtc', limit: Infinity } },
      { type: 'placeOrder', order: { market: 'rail', asset: ROAD, side: 'buy', qty: 50, type: 'invalid', good: 'gtc' } },
      { type: 'buyIn', railroad: ROAD, shares: null },
      { type: 'absorb', buyer: ROAD, target: 'erie', payment: { cash: 0.5, bonds: NaN, stock: 0.5 } },
      { type: 'upgrade', railroad: ROAD, from: 'a', to: 'b', kind: 'double', mix: { cash: 0.5, bonds: 0.5 } },
      { type: 'coverShortfall', items: ['art:a', 'art:a'] },
      { type: 'coverShortfall', shares: { [ROAD]: NaN } },
      { type: 'buy', railroad: '__proto__', shares: 10 },
    ] as unknown as RailAction[];
    for (const a of invalid) {
      expect(validAction(a)).toBe(false);
      expect(railStep(g, a)).toBe(g);
    }
    expect(g).toEqual(before);
  });

  it('does not reject deliberate signed asset trades, zero bids, or the legacy bond index', () => {
    expect(validAction({ type: 'tradeAsset', id: 'gold', lots: -2 })).toBe(true);
    expect(validAction({ type: 'shellCapital', amount: -100 })).toBe(true);
    expect(validAction({ type: 'foreclosureBid', railroad: ROAD, amount: 0 })).toBe(true);
    expect(validAction({ type: 'retireBonds', railroad: ROAD, issue: -1, amount: 500 })).toBe(true);
    const g = game();
    g.companies[ROAD]!.controller = 'player';
    const issued = railStep(g, { type: 'issueStock', railroad: ROAD, shares: 100 });
    expect(issued.companies[ROAD]!.shares).toBe(g.companies[ROAD]!.shares + 100);
    const deposited = railStep({ ...g, personalLoan: 1000 }, { type: 'repayLoan', amount: 500 });
    expect(deposited.personalLoan).toBe(500);
    expect(deposited.cash).toBe(g.cash - 500);
  });
});

describe('connecting-road revenue reports', () => {
  it('reports the correct gross modifiers and counts a repeated feeder once', () => {
    const cities = gateway1847.cities.slice(0, 4).map((c, i) => ({ ...c, id: 'c' + i, edge: i === 3 }));
    const base = gateway1847.railroads[0]!;
    const feeder: Railroad = { ...base, id: 'feeder', segments: [{ from: 'c0', to: 'c1', miles: 10 }, { from: 'c1', to: 'c2', miles: 10 }] };
    const trunk: Railroad = { ...base, id: 'trunk', segments: [{ from: 'c2', to: 'c3', miles: 20 }] };
    const network = buildNetwork({ ...gateway1847, cities, railroads: [feeder, trunk] });
    const route: Route = { from: 'c0', to: 'c3', miles: 40, gaugeBreaks: [], interchanges: ['c2'],
      legs: [{ railroad: 'feeder', from: 'c0', to: 'c1', miles: 10, cities: ['c0', 'c1'] },
        { railroad: 'feeder', from: 'c1', to: 'c2', miles: 10, cities: ['c1', 'c2'] },
        { railroad: 'trunk', from: 'c2', to: 'c3', miles: 20, cities: ['c2', 'c3'] }] };
    const traffic = operateMonth({ network, flows: [], rates: {}, year: 1865, month: 1, years: 0, economy: 1, costLevel: 1,
      noise: { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 },
      shipments: [{ from: 'c0', to: 'c3', freight: 'coal', volume: 100, options: [{ route, share: 1 }] }],
      disruption: { feeder: 0.5, trunk: 0.4 }, service: { feeder: 0.9, trunk: 1.2 }, boost: { feeder: { coal: 1.3 }, trunk: { coal: 1.1 } } });
    expect(traffic.through!.feeder!.trunk).toBeCloseTo(traffic.results.feeder!.revenue.coal, 8);
    expect(traffic.handed!.feeder!.trunk).toBeCloseTo(traffic.results.trunk!.revenue.coal, 8);
    expect(traffic.topFlows.feeder![0]!.revenue).toBeCloseTo(traffic.results.feeder!.revenue.coal, 8);
    expect(traffic.topFlows.feeder![0]!.volume).toBe(50);
    expect(traffic.results.feeder!.tonMiles).toBe(1000);
    expect(traffic.results.trunk!.tonMiles).toBe(800);
  });
});
