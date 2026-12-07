import { describe, expect, it } from 'vitest';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState } from './railGame';
import { monthIndex } from './industry';
import {
  callable, creditLimit, estimateLineYear, ferryTrips, fleetValue, homePorts, issueLineBonds, lanesOf, lineBondRoom, lineWorth, planLine, retireLineBonds, seasonOf,
  shippingWorth, VESSELS, vesselCost, vesselValue, type LineShape,
} from './shipping';

const TRUNK = 'trunk-lines-1865';
const NYC = 'ny-central-1853';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

const shape = (g: RailGameState, over: Partial<LineShape>): LineShape => ({
  kind: 'lake', home: 'buffalo', calls: ['chicago'], rates: 'usual', pace: 'usual', pay: 'fair', care: 'ordinary', insured: true, treasury: 0,
  fleet: [{ id: 1, cls: 'propeller', name: 'A', built: monthIndex(g.year, g.month) - 12, cost: vesselCost(g, 'propeller') }],
  ...over,
});

describe('shipping lines', () => {
  it('bases each kind of line only on its own waters', () => {
    const g = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    const ids = (k: Parameters<typeof homePorts>[2]) => homePorts(g, network, k).map((c) => c.id);
    expect(ids('lake')).toContain('buffalo');
    expect(ids('lake')).not.toContain('new-york');
    expect(ids('ocean')).toContain('new-york');
    expect(ids('river')).toContain('cincinnati');
    expect(ids('ferry')).toContain('new-york');
    // The western rivers are one system with New Orleans at the end; the Hudson is another.
    expect(callable(g, network, 'river', 'cincinnati')).toEqual(expect.arrayContaining(['st-louis', 'abroad:new-orleans']));
    expect(callable(g, network, 'river', 'cincinnati')).not.toContain('albany');
    expect(callable(g, network, 'ocean', 'new-york')).toContain('abroad:liverpool');
    const mania = newRailGame('railway-mania-1844', 1);
    expect(homePorts(mania, worldOf(mania).network, 'lake')).toHaveLength(0);
  });

  it('lets the railroads take most of the travellers between ports they join', () => {
    const g = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    const [railed] = lanesOf(g, network, 'lake', 'buffalo', ['cleveland']);
    expect(railed!.rail).toBe(true);
    const [lake] = lanesOf(g, network, 'lake', 'buffalo', ['milwaukee']);
    expect(lake!.tons).toBeGreaterThan(0);
  });

  it('lies up on frozen waters and runs all winter at sea', () => {
    expect(seasonOf('lake', 'lakes', 1)).toBe(0);
    expect(seasonOf('lake', 'lakes', 7)).toBe(1);
    expect(seasonOf('ocean', 'sea', 1)).toBe(1);
    const g = { ...newRailGame(TRUNK, 1), month: 1 };
    const p = planLine(g, worldOf(g).network, shape(g, {}));
    expect(p.revenue).toBe(0);
    expect(p.crew).toBeGreaterThan(0);
  });

  it('fills fewer of its boats the more it sends on the same run', () => {
    const g = { ...newRailGame(TRUNK, 1), month: 7 };
    const { network } = worldOf(g);
    const one = shape(g, { kind: 'river', home: 'cincinnati', calls: ['st-louis', 'pittsburgh', 'abroad:new-orleans'], fleet: [{ id: 1, cls: 'packet', name: 'A', built: 0, cost: 1 }] });
    const many = shape(g, { ...one, fleet: Array.from({ length: 8 }, (_, i) => ({ ...one.fleet[0]!, id: i + 1 })) });
    const a = planLine(g, network, one);
    const b = planLine(g, network, many);
    expect(b.load).toBeLessThan(a.load);
    expect(b.revenue).toBeGreaterThan(a.revenue);
  });

  it('cuts rates to win trade at a lower price', () => {
    const g = { ...newRailGame(TRUNK, 1), month: 7 };
    const { network } = worldOf(g);
    const fleet = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, cls: 'propeller' as const, name: '', built: monthIndex(g.year, g.month), cost: 1 }));
    const usual = planLine(g, network, shape(g, { fleet }));
    const cut = planLine(g, network, shape(g, { fleet, rates: 'cut' }));
    expect(cut.tons).toBeGreaterThan(usual.tons);
  });

  it('pays a good line well and a poor one badly', () => {
    const g = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    const good = estimateLineYear(g, network, shape(g, { kind: 'river', home: 'cincinnati', calls: ['st-louis', 'pittsburgh'], fleet: [{ id: 1, cls: 'packet', name: '', built: monthIndex(g.year, g.month), cost: vesselCost(g, 'packet') }] }));
    expect(good.net / vesselCost(g, 'packet')).toBeGreaterThan(0.1);
    expect(good.net / vesselCost(g, 'packet')).toBeLessThan(0.6);
    const ferry = (home: string) => estimateLineYear(g, network, shape(g, { kind: 'ferry', home, calls: [], fleet: [{ id: 1, cls: 'ferryboat', name: '', built: monthIndex(g.year, g.month), cost: vesselCost(g, 'ferryboat') }] }));
    expect(ferry('new-york').net).toBeGreaterThan(0);
    expect(ferry('madison-in').net).toBeLessThan(0);
    expect(ferryTrips(g, network, 'new-york').trips).toBeGreaterThan(ferryTrips(g, network, 'albany').trips);
  });

  it('is founded from your cash, builds its boat, runs and pays dividends', () => {
    let g = { ...newRailGame(NYC, 3), cash: 1_000_000 };
    const cash = g.cash;
    const cost = vesselCost(g, 'screwLiner');
    g = railStep(g, { type: 'foundLine', kind: 'ocean', home: 'new-york', calls: ['abroad:liverpool'], cls: 'screwLiner', capital: cost + 100_000 });
    expect(g.shippingLines).toHaveLength(1);
    const l = g.shippingLines![0]!;
    expect(g.cash).toBe(cash - cost - 100_000);
    expect(l.treasury).toBe(100_000);
    expect(l.fleet[0]!.building).toBe(VESSELS.screwLiner.months);
    expect(railNetWorth(g)).toBeCloseTo(railNetWorth({ ...g, shippingLines: [] }) + shippingWorth(g), 0);
    g = run(g, VESSELS.screwLiner.months + 1);
    const after = g.shippingLines?.[0];
    if (after) {
      expect(after.fleet.some((v) => !v.building) || after.lost).toBeTruthy();
      expect(after.books.length).toBeGreaterThan(0);
      g = run(g, 12);
      const later = g.shippingLines?.[0];
      if (later && later.books.some((b) => b.net > 0)) expect(later.paid).toBeGreaterThanOrEqual(0);
    }
  });

  it('sells bonds on the fleet up to half its worth, and calls them in', () => {
    let g = newRailGame(NYC, 4);
    g = railStep(g, { type: 'foundLine', kind: 'lake', home: 'buffalo', calls: ['cleveland'], cls: 'schooner', capital: 50_000 });
    g = run(g, VESSELS.schooner.months + 1);
    const l = g.shippingLines![0]!;
    const room = lineBondRoom(g, l);
    expect(room).toBeLessThanOrEqual(fleetValue(l, monthIndex(g.year, g.month)) * 0.5);
    const before = l.treasury;
    expect(issueLineBonds(g, l.id, room + 1000, 5)).toBe(false);
    expect(issueLineBonds(g, l.id, 5000, 5)).toBe(true);
    expect(l.treasury).toBe(before + 5000);
    expect(lineWorth(l, monthIndex(g.year, g.month))).toBeLessThan(lineWorth({ ...l, bonds: [] }, monthIndex(g.year, g.month)));
    expect(retireLineBonds(g, l.id, l.bonds![0]!.id)).toBe(true);
    expect(l.bonds).toHaveLength(0);
  });

  it('loses its fleet to the creditors when it runs too deep into debt', () => {
    let g = newRailGame(NYC, 5);
    g = railStep(g, { type: 'foundLine', kind: 'ocean', home: 'new-york', calls: ['boston'], cls: 'coaster', capital: vesselCost(g, 'coaster') });
    g = run(g, VESSELS.coaster.months + 1);
    const l = g.shippingLines![0]!;
    l.treasury = -creditLimit(l, monthIndex(g.year, g.month)) - 50_000;
    g = run(g, 1);
    expect(g.shippingLines ?? []).toHaveLength(0);
  });

  it('writes its boats down with age', () => {
    const v = { id: 1, cls: 'packet' as const, name: '', built: 0, cost: 40_000 };
    expect(vesselValue(v, 0)).toBe(40_000);
    expect(vesselValue(v, 36)).toBeLessThan(30_000);
    expect(vesselValue(v, 12 * 20)).toBeGreaterThan(0);
  });
});
