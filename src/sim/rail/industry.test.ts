import { describe, expect, it } from 'vitest';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState } from './railGame';
import { estimateYear, foundingCostAt, kindOpen, planContext, planWorks, siteProblemFor, SIZES, EXPAND_MONTHS, WORKS_SPECS, worksValue, SALE_DISCOUNT } from './industry';
import { operateMonth } from './operations';
import { FREIGHTS } from './traffic';

const TRUNK = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('industrial works', () => {
  it('opens kinds by country and year', () => {
    expect(kindOpen('oilwells', 'indiana-1840', 1840)).toBe(false);
    expect(kindOpen('oilwells', TRUNK, 1865)).toBe(true);
    expect(kindOpen('refinery', 'indiana-1840', 1861)).toBe(false);
    expect(kindOpen('ranch', 'railway-mania-1844', 1850)).toBe(false);
    expect(kindOpen('mine', 'pacific-race-1864', 1864)).toBe(true);
  });

  it('puts works only where they belong', () => {
    const g = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    expect(siteProblemFor(g, network, 'colliery', 'harrisburg')).toBeNull();
    expect(siteProblemFor(g, network, 'colliery', 'new-york')).toBe(WORKS_SPECS.colliery.siteWhy);
    expect(siteProblemFor(g, network, 'oilwells', 'titusville')).toBeNull();
    expect(siteProblemFor(g, network, 'wharves', 'harrisburg')).toBe(WORKS_SPECS.wharves.siteWhy);
  });

  it('is founded from your cash, builds, opens and pays you', () => {
    let g = newRailGame(TRUNK, 2);
    const cash = g.cash;
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    expect(g.industries).toHaveLength(1);
    const w = g.industries![0]!;
    expect(g.cash).toBe(cash - foundingCostAt(g, worldOf(g).network, 'colliery', 'harrisburg'));
    expect(w.building).toBe(WORKS_SPECS.colliery.months);
    // Founding the same kind in the same town again is refused.
    expect(railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' })).toBe(g);
    g = run(g, WORKS_SPECS.colliery.months + 6);
    const open = g.industries![0]!;
    expect(open.building).toBe(0);
    expect(open.books.length).toBeGreaterThanOrEqual(5);
    expect(open.paid).toBe(open.books.reduce((s, b) => s + b.net, 0));
    expect(open.books.some((b) => b.tons > 0 && b.freight > 0)).toBe(true);
  });

  it('sends its freight over the railroads, which earn it', () => {
    let g = newRailGame(TRUNK, 3);
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    g.industries![0]!.building = 0;
    const world = worldOf(g);
    const plan = planWorks(planContext(g, world), g.industries![0]!);
    expect(plan.shipments.length).toBeGreaterThan(0);
    expect(plan.byRail).toBeGreaterThan(0);
    const base = { network: world.network, flows: [], rates: {}, year: 1865, month: 3, years: 0, economy: 1, noise: Object.fromEntries(FREIGHTS.map((f) => [f, 1])) as never, costLevel: 1 };
    const without = operateMonth(base);
    const withWorks = operateMonth({ ...base, shipments: plan.shipments });
    const coal = (t: ReturnType<typeof operateMonth>) => Object.values(t.results).reduce((s, r) => s + r.revenue.coal, 0);
    expect(coal(without)).toBe(0);
    // What the roads take for its coal is what the works pays to send it, less the handling between roads.
    const carried = Object.values(plan.carriers).reduce((s, v) => s + v, 0);
    expect(coal(withWorks)).toBeCloseTo(carried, 0);
    expect(carried).toBeLessThanOrEqual(plan.freight + 1);
  });

  it('routes over your own roads first when told to', () => {
    let g = newRailGame(TRUNK, 4);
    const world = worldOf(g);
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const w = { ...g.industries![0]!, building: 0 };
    const cheap = planWorks(planContext(g, world), w);
    const roads = Object.keys(cheap.carriers);
    expect(roads.length).toBeGreaterThan(0);
    // Pretend a road that carries only a part of it is ours.
    const minor = roads.sort((a, b) => cheap.carriers[a]! - cheap.carriers[b]!)[0]!;
    g.companies[minor]!.controller = 'player';
    const ctx = planContext(g, world);
    const own = planWorks(ctx, { ...w, shipping: 'own' });
    const share = (p: typeof own) => (p.carriers[minor] ?? 0) / Object.values(p.carriers).reduce((s, v) => s + v, 0);
    expect(share(own)).toBeGreaterThanOrEqual(share(planWorks(ctx, w)));
    expect(own.freight).toBeGreaterThanOrEqual(planWorks(ctx, w).freight - 1);
  });

  it('sells little where no railroad comes', () => {
    const g = newRailGame(TRUNK, 5);
    const world = worldOf(g);
    // Scranton waits for a railroad in 1865.
    expect(world.network.edges.get('scranton')?.length ?? 0).toBe(0);
    const plan = planWorks(planContext(g, world), { kind: 'colliery', city: 'scranton', size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: 80_000, building: 0 });
    expect(plan.byRail).toBe(0);
    expect(plan.idle).toMatch(/No railroad/);
    expect(estimateYear(g, world, 'colliery', 'scranton').net).toBeLessThan(estimateYear(g, world, 'colliery', 'harrisburg').net);
  });

  it('drives a ranch\'s herds to the nearest railhead', () => {
    const g = newRailGame('pacific-race-1864', 1);
    const world = worldOf(g);
    const site = world.scenario.cities.find((c) => !siteProblemFor(g, world.network, 'ranch', c.id) && !world.network.edges.get(c.id)?.length && planWorks(planContext(g, world), { kind: 'ranch', city: c.id, size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: 40_000, building: 0 }).drive);
    expect(site).toBeDefined();
    const plan = planWorks(planContext(g, world), { kind: 'ranch', city: site!.id, size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: 40_000, building: 0 });
    expect(plan.byRail).toBeGreaterThan(0);
    expect(plan.shipments.every((s) => s.from === plan.drive!.to)).toBe(true);
  });

  it('runs to its levers', () => {
    let g = newRailGame(TRUNK, 6);
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const world = worldOf(g);
    const w = { ...g.industries![0]!, building: 0 };
    const ctx = planContext(g, world);
    const full = planWorks(ctx, w);
    const shut = planWorks(ctx, { ...w, output: 'shut' });
    const push = planWorks(ctx, { ...w, output: 'push' });
    expect(shut.tons).toBe(0);
    expect(shut.wages).toBeLessThan(full.wages * 0.2);
    expect(push.tons).toBeGreaterThan(full.tons);
    expect(planWorks(ctx, { ...w, wages: 'low' }).wages).toBeLessThan(full.wages);
    g = railStep(g, { type: 'worksLevers', id: w.id, output: 'half', wages: 'high', shipping: 'own' });
    expect(g.industries![0]).toMatchObject({ output: 'half', wages: 'high', shipping: 'own' });
  });

  it('is enlarged, counted in your worth and sold', () => {
    let g = newRailGame(TRUNK, 7);
    g = railStep(g, { type: 'foundWorks', kind: 'quarry', city: 'altoona' });
    // Held by you with no company between, as on the maps without them.
    g = { ...g, industries: g.industries!.map(({ co: _co, ...w }) => w), industryCos: undefined };
    const id = g.industries![0]!.id;
    expect(railStep(g, { type: 'expandWorks', id })).toBe(g);
    g = run(g, WORKS_SPECS.quarry.months);
    expect(g.industries![0]!.building).toBe(0);
    const before = g.cash;
    g = railStep(g, { type: 'expandWorks', id });
    expect(g.cash).toBeLessThan(before);
    g = run(g, EXPAND_MONTHS);
    expect(g.industries![0]!.size).toBe(1);
    expect(SIZES[1]!.scale).toBeGreaterThan(1);
    const value = worksValue(g.industries![0]!);
    const worth = railNetWorth(g);
    const cash = g.cash;
    g = railStep(g, { type: 'sellWorks', id });
    expect(g.industries).toHaveLength(0);
    expect(g.cash).toBe(cash + Math.round(value * SALE_DISCOUNT));
    expect(railNetWorth(g)).toBeCloseTo(worth - value + Math.round(value * SALE_DISCOUNT), -1);
  });
});
