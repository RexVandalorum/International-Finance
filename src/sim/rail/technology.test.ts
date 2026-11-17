import { describe, expect, it } from 'vitest';
import { operateMonth, segmentLoad, SINGLE_CAPACITY } from './operations';
import { networkFor, newRailGame, plantOf, railStep, worldOf } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { railwayMania1844 } from './scenarios/railwayMania1844';
import { setEra } from './era';
import {
  appealFactor, budgetCost, capacityFactor, effectiveEngines, engineRange, frontier, plantMorale, RAIL_RATING, startingTech, stepPart,
} from './technology';
import { moraleTarget } from './executives';

const flat = { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 };

describe('railroad technology', () => {
  it('sets the plant of 1865 as the standard the track capacity was built for', () => {
    setEra(trunkLines1865.id);
    expect(frontier('engines', 1865)).toBe(3);
    expect(capacityFactor({ engines: 2.85, cars: 2.85, shops: 2.85 }, RAIL_RATING.iron)).toBe(1);
    // The builders bring out Consolidations the next year.
    expect(frontier('engines', 1866)).toBe(4);
  });

  it('gives the early English lines a fraction of what an 1865 road carries, and short engine runs', () => {
    setEra(railwayMania1844.id);
    const t = startingTech(1844, 1833);
    expect(capacityFactor(t, RAIL_RATING.iron)).toBeLessThan(0.4);
    expect(engineRange(t, RAIL_RATING.iron)).toBeLessThan(60);
    setEra(trunkLines1865.id);
    expect(engineRange({ engines: 3, cars: 3, shops: 3 }, RAIL_RATING.iron)).toBeGreaterThan(150);
  });

  it('starts older roads further behind', () => {
    setEra(trunkLines1865.id);
    expect(startingTech(1865, 1831).engines).toBeLessThan(startingTech(1865, 1853).engines);
    expect(startingTech(1865, 1864).engines).toBeLessThanOrEqual(frontier('engines', 1865));
  });

  it('holds heavy engines back on iron rails', () => {
    setEra(trunkLines1865.id);
    const t = { engines: 4.5, cars: 4, shops: 4 };
    expect(effectiveEngines(t, RAIL_RATING.iron)).toBe(RAIL_RATING.iron + 1);
    expect(capacityFactor(t, RAIL_RATING.steel)).toBeGreaterThan(capacityFactor(t, RAIL_RATING.iron));
  });

  it('moves the plant with the budget: patched up it runs down, bought new it catches up, and never past the best', () => {
    setEra(trunkLines1865.id);
    expect(stepPart(3, 'engines', 0, 1870, 0.5)).toBeLessThan(3);
    expect(stepPart(3, 'engines', 1, 1870, 0.5)).toBeGreaterThan(3);
    expect(stepPart(3, 'engines', 3, 1870, 0.5) - 3).toBeGreaterThan(stepPart(3, 'engines', 2, 1870, 0.5) - 3);
    expect(stepPart(3.99, 'engines', 3, 1870, 0.9)).toBe(4);
    expect(stepPart(4, 'engines', 3, 1870, 0.9)).toBe(4);
  });

  it('charges nothing extra for ordinary renewals, saves for making do, and stops charging when there is nothing better to buy', () => {
    expect(budgetCost('equipment', 1, 300, 1, true)).toBe(0);
    expect(budgetCost('equipment', 0, 300, 1, true)).toBeLessThan(0);
    expect(budgetCost('equipment', 3, 300, 1, true)).toBeGreaterThan(budgetCost('equipment', 2, 300, 1, true));
    expect(budgetCost('equipment', 3, 300, 1, false)).toBe(0);
  });

  it('turns shippers toward the better-equipped road on a shared route', () => {
    setEra(trunkLines1865.id);
    const old = { engines: 2.3, cars: 2.3, shops: 2.3 };
    const modern = { engines: 4, cars: 4, shops: 4 };
    expect(appealFactor(old, RAIL_RATING.iron, 1870)).toBeGreaterThan(appealFactor(modern, RAIL_RATING.iron, 1870));
    const { network, flows } = networkFor(trunkLines1865.id);
    const base = { network, flows, rates: {}, year: 1870, month: 6, years: 5, economy: 1, noise: flat, costLevel: 1 };
    const even = operateMonth(base).results['erie']!.gross;
    const shunned = operateMonth({ ...base, appeal: { erie: 1.1 } }).results['erie']!.gross;
    expect(shunned).toBeLessThan(even);
  });

  it('charges more to work a haul past the engines\' range', () => {
    const { network, flows } = networkFor(trunkLines1865.id);
    const base = { network, flows, rates: {}, year: 1870, month: 6, years: 5, economy: 1, noise: flat, costLevel: 1 };
    const far = operateMonth({ ...base, range: { 'ny-central': 1000 } }).results['ny-central']!.runningCost;
    const near = operateMonth({ ...base, range: { 'ny-central': 50 } }).results['ny-central']!.runningCost;
    expect(near).toBeGreaterThan(far);
  });

  it('sours the men on old plant and a road falling to pieces', () => {
    setEra(trunkLines1865.id);
    expect(plantMorale({ engines: 4.5, cars: 4.5, shops: 4.5 }, 1876, 0.8)).toBeCloseTo(0);
    expect(plantMorale({ engines: 2.5, cars: 2.5, shops: 2.5 }, 1876, 0.8)).toBeLessThan(0);
    expect(plantMorale({ engines: 2.5, cars: 2.5, shops: 2.5 }, 1876, 0.3)).toBeLessThan(plantMorale({ engines: 2.5, cars: 2.5, shops: 2.5 }, 1876, 0.8));
  });

  it('fills in every road\'s plant, lets you set the budgets, and buys new when told to', () => {
    let g = newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt' });
    for (const c of Object.values(g.companies)) expect(c.tech).toBeDefined();
    const id = Object.entries(g.companies).find(([, c]) => c.controller === 'player')![0];
    const before = g.companies[id]!.tech!.engines;
    g = railStep(g, { type: 'setLever', railroad: id, lever: 'equipment', value: 3 });
    expect(g.companies[id]!.equipment).toBe(3);
    // Nothing better is built until the Consolidations of 1866; then the road buys them as fast as the budget allows.
    for (let m = 0; m < 24; m++) g = railStep(g, { type: 'endTurn' });
    expect(g.companies[id]!.tech!.engines).toBeGreaterThan(Math.max(before, 3) + 0.3);
    // An 1865 road's plant carries something near the old standard.
    const p = plantOf(g, id);
    expect(p.capacity).toBeGreaterThan(0.9);
    expect(moraleTarget(g.companies[id]!, g.year)).toBeLessThanOrEqual(1);
  }, 60_000);

  it('measures a division\'s load against what the road\'s plant carries', () => {
    const { network } = worldOf(newRailGame(trunkLines1865.id, 1));
    const rr = network.railroads.get('erie')!;
    const s = rr.segments[0]!;
    const density = { [`erie|${s.from < s.to ? `${s.from}~${s.to}` : `${s.to}~${s.from}`}`]: SINGLE_CAPACITY };
    expect(segmentLoad(density, 'erie', { ...s, double: false }, 0.5)).toBeCloseTo(2 * segmentLoad(density, 'erie', { ...s, double: false }, 1));
  });
});
