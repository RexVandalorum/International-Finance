import { describe, expect, it } from 'vitest';
import { breathe } from './testYield';
import { eraOf, GATEWAY } from './era';
import { surveyProblem } from './building';
import { BRIDGE_RULES, RIVERS } from './rivers';
import { sameSpot, TOWNS } from './towns';
import { getRailScenario, newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { INSTRUMENTS, listed } from './exchange';
import { GATEWAY_HISTORY } from './gateway';
import { GATEWAY_TRUNKS } from './trunks';
import { indianaMonth } from './indiana';
import { playableBarons } from './player';
import { LEGISLATURES } from './politics';
import { officialsOf } from './charters';
import { STATE_FACTS } from './states';

const ID = GATEWAY;

describe('Gateway to Chicago', () => {
  it('fills the tables for the Old Northwest and Iowa, and trades on Railroad Fever\'s market', () => {
    const g = newRailGame(ID, 3);
    expect(eraOf()).toBe(ID);
    expect(RIVERS.find((r) => r.name === 'Mississippi River')?.points.some(([, lat]) => lat > 43.5)).toBe(true);
    expect(BRIDGE_RULES['Mississippi River']?.opens).toBe(1856);
    expect(BRIDGE_RULES['Ohio River']?.bar).toBe(true);
    expect(LEGISLATURES.Iowa).toBeDefined();
    expect(STATE_FACTS.Iowa).toBeDefined();
    expect(officialsOf('Iowa').length).toBe(3);
    const cities = getRailScenario(ID).cities;
    expect(TOWNS.filter((t) => cities.some((c) => sameSpot(t, { name: c.name, at: [c.lon, c.lat] }, 0.1)))).toEqual([]);
    expect(INSTRUMENTS.filter((i) => listed(g, i)).every((i) => i.scenario === 'indiana-1840')).toBe(true);
    // The fever's own prices, from the first month.
    expect(g.costLevel).toBeLessThan(0.8);
  });

  it('every line, founding, revival, union and plan names towns and roads on the map', () => {
    const s = getRailScenario(ID);
    const ids = new Set(s.cities.map((c) => c.id));
    expect(ids.size).toBe(s.cities.length);
    const roads = new Set([...s.railroads.map((r) => r.id), ...GATEWAY_HISTORY.foundings.map((f) => f.id)]);
    for (const rr of s.railroads) for (const seg of rr.segments) expect(ids.has(seg.from) && ids.has(seg.to), `${rr.id} ${seg.from}-${seg.to}`).toBe(true);
    for (const f of GATEWAY_HISTORY.foundings) for (const c of [...f.route, ...(f.more ?? []).flat()]) expect(ids.has(c), `${f.id} ${c}`).toBe(true);
    for (const r of GATEWAY_HISTORY.revivals) {
      expect(roads.has(r.id), r.id).toBe(true);
      for (const c of [...r.route, ...(r.track ?? []).flatMap((t) => [t.from, t.to])]) expect(ids.has(c), `${r.id} ${c}`).toBe(true);
    }
    for (const u of GATEWAY_HISTORY.unions) for (const x of [u.buyer, u.target]) if (x) expect(roads.has(x), `${u.key} ${x}`).toBe(true);
    for (const b of s.barons) {
      for (const [road, from, to] of b.aims?.plans ?? []) expect(roads.has(road) && ids.has(from) && ids.has(to), `${b.id} ${road} ${from}-${to}`).toBe(true);
      for (const t of b.aims?.targets ?? []) expect(roads.has(t), `${b.id} target ${t}`).toBe(true);
    }
    // You may start as a local promoter or as a trunk line man.
    expect(playableBarons(s.barons).map((b) => b.id)).toEqual(expect.arrayContaining(['corning', 'thomson', 'forbes', 'ogden', 'lanier', 'litchfield']));
  });

  it('lets nobody build to the trunk lines\' far ends off the map', () => {
    const g = newRailGame(ID, 3);
    const { network } = worldOf(g);
    const rr = network.railroads.get('ny-central')!;
    expect(surveyProblem(network, rr, [], 'buffalo', 'east-erie', g.year)).toMatch(/off the map/);
    expect(surveyProblem(network, network.railroads.get('michigan-central')!, [], 'kalamazoo', 'niles', g.year)).toBeNull();
  });

  it('brings the trunk lines over the mountains on their dates', () => {
    const g = newRailGame(ID, 3);
    const has = (road: string, a: string, b: string) => worldOf(g).network.railroads.get(road)!.segments.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
    expect(has('erie', 'east-erie', 'dunkirk')).toBe(false);
    g.year = 1851;
    g.month = 5;
    indianaMonth(g, []);
    expect(has('erie', 'east-erie', 'dunkirk')).toBe(true);
    expect(has('pennsylvania', 'east-pennsylvania', 'pittsburgh')).toBe(false);
    g.year = 1853;
    g.month = 1;
    indianaMonth(g, []);
    expect(has('pennsylvania', 'east-pennsylvania', 'pittsburgh')).toBe(true);
    expect(has('baltimore-ohio', 'east-baltimore', 'wheeling')).toBe(true);
    // In May the Albany roads are made one company.
    g.month = 5;
    indianaMonth(g, []);
    expect(worldOf(g).network.railroads.get('ny-central')!.name).toBe('New York Central Railroad');
  });

  it('plays the first years: the local roads build and the roads of history are got up', async () => {
    let g: RailGameState = newRailGame(ID, 7);
    g.cash = 20_000_000;
    for (let i = 0; i < 12 * 5 && !g.finished; i++) {
      g = railStep(g, { type: 'endTurn' });
      for (const c of Object.values(g.companies)) expect(Number.isFinite(c.price), `${g.year}-${g.month}`).toBe(true);
      if (i % 12 === 11) await breathe();
    }
    expect(g.year).toBe(1852);
    for (const id of ['illinois-central', 'rock-island', 'ohio-pennsylvania', 'cbq', 'buffalo-state-line']) expect(g.companies[id], id).toBeDefined();
    const miles = [...worldOf(g).network.railroads.values()].reduce((s, r) => s + r.segments.reduce((m, x) => m + x.miles, 0), 0);
    expect(miles).toBeGreaterThan(2000);
  }, 120_000);
});

describe('Canada West on the Gateway map', () => {
  it('has the Grand Trunk among the trunk lines, coming in from Montreal', () => {
    expect(GATEWAY_TRUNKS).toContain('grand-trunk');
    const { network } = worldOf(newRailGame('gateway-1847', 3));
    for (const id of ['toronto', 'hamilton', 'london-on', 'sarnia', 'goderich']) expect(network.cities.get(id)?.state).toBe('Canada');
    expect(network.cities.get('east-montreal')?.edge).toBe(true);
    expect(network.railroads.has('grand-trunk')).toBe(true);
  });
});
