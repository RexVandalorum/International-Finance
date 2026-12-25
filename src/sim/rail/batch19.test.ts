import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { baronActive } from './rivals';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const run = (g: RailGameState, months: number) => {
  for (let i = 0; i < months; i++) g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('a sandbox of your own making', () => {
  it('opens on the calendar you choose, with history on its own dates and the barons moved to match', () => {
    const g = newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { calendar: 1900 } });
    expect(g.year).toBe(1900);
    expect(g.month).toBe(1);
    expect(g.sandbox!.shift).toBe(35);
    // The country's history runs on the calendar's own dates.
    expect(g.sandbox!.history).toBe(true);
    expect(g.sandbox!.endYear).toBe(trunkLines1865.endYear + 35);
    const { scenario } = worldOf(g);
    const late = trunkLines1865.barons.find((b) => b.arrives)!;
    expect(scenario.barons.find((b) => b.id === late.id)!.arrives).toBe(late.arrives! + 35);
    expect(baronActive(g, scenario.barons.find((b) => b.id === late.id)!)).toBe(false);
    const on = run(g, 14);
    expect(on.year).toBe(1901);
    expect(on.finished).toBe(false);
  });

  it('keeps the calendar within 1830 to 1940', () => {
    expect(newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { calendar: 1700 } }).year).toBe(1830);
    expect(newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { calendar: 2000 } }).year).toBe(1940);
  });

  it('leaves out the rivals and the roads you do not want', () => {
    const g = newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { rivals: 2, roads: 12 } });
    const { scenario, network } = worldOf(g);
    expect(Object.keys(g.companies).length).toBe(12);
    expect(network.railroads.size).toBe(12);
    expect(scenario.barons.filter((b) => !b.heirOf).length).toBe(2);
    const here = new Set(scenario.barons.map((b) => b.id));
    for (const c of Object.values(g.companies)) {
      expect(c.controller === 'board' || here.has(c.controller)).toBe(true);
      for (const who of Object.keys(c.stakes)) expect(who === 'board' || here.has(who)).toBe(true);
    }
    const on = run(g, 26);
    expect(on.finished).toBe(false);
    expect(Object.keys(on.companies).length).toBeLessThanOrEqual(12 + (on.founded?.length ?? 0));
  });

  it('keeps the roads of the baron you play, however few are left', () => {
    const g = newRailGame(SCENARIO, 7, { baron: 'garrett', sandbox: { roads: 3 } });
    expect(Object.values(g.companies).some((c) => c.controller === 'player')).toBe(true);
  });

  it('opens in the climate you choose, and throws prices about as hard as you ask', () => {
    const boom = newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { economy: 'boom' } });
    const slump = newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { economy: 'depression' } });
    expect(boom.economy).toBeGreaterThan(1);
    expect(slump.economy).toBeLessThan(0.9);
    const id = Object.keys(boom.companies)[0]!;
    expect(boom.companies[id]!.price).toBeGreaterThan(slump.companies[id]!.price);
    const swing = (v: number) => {
      const g = run(newRailGame(SCENARIO, 7, { name: 'A. Tester', sandbox: { volatility: v } }), 12);
      const h = g.companies[id]!.priceHistory;
      let sum = 0;
      for (let i = 1; i < h.length; i++) sum += Math.abs(h[i]! / h[i - 1]! - 1);
      return sum;
    };
    expect(swing(2.5)).toBeGreaterThan(swing(0.5));
  });
});
