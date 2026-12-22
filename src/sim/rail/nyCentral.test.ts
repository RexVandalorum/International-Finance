import { describe, expect, it } from 'vitest';
import { eraOf } from './era';
import { cur } from './money';
import { bankOffers, getRailScenario, newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { INSTRUMENTS, listed } from './exchange';
import { BROKERS, houseOpen } from './broker';
import { comingFor, consolidationsOf } from './consolidation';
import { CENSUS } from './growthData';
import { playableBarons } from './player';
import { PLAYER } from './control';

const ID = 'ny-central-1853';
const fresh = (): RailGameState => structuredClone(newRailGame(ID, 3));
const until = (g: RailGameState, year: number, month: number) => {
  while (!g.finished && g.year * 12 + g.month < year * 12 + month) g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('the New York Central scenario', () => {
  it('every line, plan, target and member names a real place and road', () => {
    const s = getRailScenario(ID);
    const cities = new Set(s.cities.map((c) => c.id));
    const roads = new Set(s.railroads.map((r) => r.id));
    expect(roads.size).toBe(s.railroads.length);
    for (const rr of s.railroads) for (const seg of rr.segments) {
      expect(cities.has(seg.from), `${rr.id} ${seg.from}`).toBe(true);
      expect(cities.has(seg.to), `${rr.id} ${seg.to}`).toBe(true);
    }
    for (const b of s.barons) {
      for (const t of b.aims?.targets ?? []) expect(roads.has(t), t).toBe(true);
      for (const [road, from, to] of b.aims?.plans ?? []) expect(roads.has(road) && cities.has(from) && cities.has(to), `${road} ${from} ${to}`).toBe(true);
    }
    for (const c of s.consolidations ?? []) for (const m of c.members) expect(roads.has(m.railroad), m.railroad).toBe(true);
    const served = new Set(s.railroads.flatMap((r) => r.segments.flatMap((x) => [x.from, x.to])));
    for (const c of s.cities) expect(served.has(c.id) || c.town || c.edge, c.id).toBe(true);
    for (const c of s.cities) expect(CENSUS[ID]![c.id], c.id).toHaveLength(4);
  });

  it('is an American game of 1853, with its own market', () => {
    const g = fresh();
    expect(eraOf()).toBe(ID);
    expect(cur()).toBe('$');
    expect(g.year).toBe(1853);
    const mine = INSTRUMENTS.filter((i) => listed(g, i));
    expect(mine.length).toBeGreaterThan(20);
    expect(mine.every((i) => i.scenario === ID)).toBe(true);
    expect(mine.some((i) => i.id === 'ny53-gold')).toBe(false);
    expect(Object.values(BROKERS).filter((h) => houseOpen(g, h)).length).toBeGreaterThanOrEqual(4);
    expect(bankOffers(g, 'utica-schenectady', 500_000).filter((o) => o.offer).length).toBeGreaterThan(0);
    expect(playableBarons(getRailScenario(ID).barons).map((b) => b.id).sort()).toEqual(['corning', 'drew', 'ramsdell', 'richmond', 'sage', 'schuyler']);
  });

  it('joins the roads from Albany to Buffalo into the Central and pays the premiums', () => {
    let g = fresh();
    g = railStep(g, { type: 'buy', railroad: 'syracuse-utica', shares: 200 });
    const held = g.holdings['syracuse-utica']!;
    expect(held).toBeGreaterThan(0);
    expect(comingFor(g, 'syracuse-utica')?.premium).toBe(0.5);
    g = until(g, 1853, 7);
    g = railStep(g, { type: 'endTurn' });
    const members = consolidationsOf(g)[0]!.members.map((m) => m.railroad);
    for (const m of members.filter((x) => x !== 'utica-schenectady')) expect(g.companies[m], m).toBeUndefined();
    const nyc = worldOf(g).network.railroads.get('utica-schenectady')!;
    expect(nyc.name).toBe('New York Central Railroad');
    expect(nyc.segments.some((s) => s.to === 'buffalo' || s.from === 'buffalo')).toBe(true);
    // A share at par for every share, and fifty dollars on each hundred in bonds, sold for cash.
    expect(g.holdings['utica-schenectady']).toBe(held);
    expect(g.news.some((n) => n.text.includes(`Your share of the premium bonds sells for ${cur()}${(held * 50).toLocaleString('en-US')}`))).toBe(true);
    expect(g.companies['utica-schenectady']!.bonds).toBeGreaterThan(9_000_000);
    expect(g.news.some((n) => n.text.includes('New York Central Railroad is organized'))).toBe(true);
  });

  it('lets a road you run stay out', () => {
    let g = fresh();
    g.companies['albany-schenectady']!.controller = PLAYER;
    // A president with no stock of his own would be voted out before the consolidation.
    g.holdings['albany-schenectady'] = Math.round(g.companies['albany-schenectady']!.shares * 0.3);
    g = railStep(g, { type: 'stayOut', consolidation: 'ny-central', railroad: 'albany-schenectady', out: true });
    expect(g.stayOut?.['ny-central']).toEqual(['albany-schenectady']);
    // A road you do not run cannot be kept out.
    expect(railStep(g, { type: 'stayOut', consolidation: 'ny-central', railroad: 'syracuse-utica', out: true })).toBe(g);
    g = until(g, 1853, 8);
    expect(g.companies['albany-schenectady']).toBeDefined();
    expect(g.companies['syracuse-utica']).toBeUndefined();
  });

  it('plays to the end of 1869 without breaking', () => {
    let g = fresh();
    g = until(g, 1869, 12);
    g = railStep(g, { type: 'endTurn' });
    expect(g.finished).toBe(true);
    for (const c of Object.values(g.companies)) {
      expect(Number.isFinite(c.price)).toBe(true);
      expect(Number.isFinite(c.bonds)).toBe(true);
    }
    expect(g.events).toContain('consolidation:ny-central');
    expect(g.events).toContain('ohio-life');
    expect(g.events).toContain('black-friday');
    const paying = Object.values(g.companies).filter((c) => c.dividend > 0).length;
    expect(paying).toBeGreaterThan(Object.keys(g.companies).length / 2);
  });
});
