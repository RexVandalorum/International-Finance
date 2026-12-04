import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf } from './railGame';
import { estimateYear, foundingCost, foundingCostAt, siteCostOf } from './industry';
import { plantHaul } from './worksSite';

describe('works priced by their site', () => {
  it('makes a works far from the railroad dearer than one in a well-served town', () => {
    const g = newRailGame('pacific-race-1864', 1);
    const { network } = worldOf(g);
    const served = siteCostOf(g, network, 'sawmill', 'la-crosse');
    const remote = siteCostOf(g, network, 'sawmill', 'prescott');
    expect(plantHaul(g, network, 'prescott').how).not.toBe('rail');
    expect(remote.total).toBeGreaterThan(served.total * 1.5);
    expect(remote.lines.find((l) => l.key === 'plant')!.factor).toBeGreaterThan(2);
    expect(remote.lines.find((l) => l.key === 'plant')!.why.join(' ')).toMatch(/wagon/);
  });

  it('charges more for the ground in a big city, less in a small town', () => {
    const g = newRailGame('trunk-lines-1865', 1);
    const { network } = worldOf(g);
    const city = siteCostOf(g, network, 'rollingmill', 'cincinnati').lines.find((l) => l.key === 'land')!;
    const town = siteCostOf(g, network, 'rollingmill', 'altoona').lines.find((l) => l.key === 'land')!;
    expect(city.factor).toBeGreaterThan(town.factor * 2);
  });

  it('adds up its lines and charges the founder the site price', () => {
    let g = newRailGame('trunk-lines-1865', 2);
    const { network } = worldOf(g);
    const site = siteCostOf(g, network, 'colliery', 'charleston-wv');
    expect(Math.abs(site.lines.reduce((s, l) => s + l.amount, 0) - site.total)).toBeLessThan(1000);
    expect(site.usual).toBe(foundingCost(g, 'colliery'));
    const cash = g.cash;
    const cost = foundingCostAt(g, network, 'colliery', 'harrisburg');
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    expect(g.cash).toBe(cash - cost);
    expect(g.industries![0]!.invested).toBe(cost);
  });

  it('explains the estimate line by line', () => {
    const g = newRailGame('trunk-lines-1865', 1);
    const world = worldOf(g);
    const e = estimateYear(g, world, 'colliery', 'harrisburg');
    expect(e.cost).toBe(e.site.total);
    expect(Math.abs(e.revenue - e.freight - e.inputs - e.wages - e.upkeep - e.net)).toBeLessThan(e.revenue * 0.02 + 50);
    expect(e.markets.length).toBeGreaterThan(0);
  });
});
