import { describe, expect, it } from 'vitest';
import { survey, type BuildSpec } from './building';
import { PLAYER } from './control';
import { GATEWAY, INDIANA } from './era';
import { riotNews, riotOn, riotRoads } from './gaugeRiot';
import { newRailGame, railStep, worldOf } from './railGame';
import { buyOwnTerminal, hostWithRoom, openTenancy, ownTerminalProblem, terminalsMonth, withTerminal } from './terminals';
import { waterOpen } from './traffic';
import { gatewayGoals, ownWay } from './trunks';
import { iceDates, iceNews, openShare } from './winter';

// Gateway to Chicago, part three: the winters on the lakes, the Chicago
// terminal, the gauge riot at Erie and the two goals.
describe('the winters on the lakes', () => {
  const g = newRailGame(GATEWAY, 7);

  it('vary from winter to winter around the old season', () => {
    const dates = Array.from({ length: 40 }, (_, k) => iceDates(g, 1880 + k));
    expect(Math.min(...dates.map((d) => d.close))).toBeLessThan(11.8);
    expect(Math.max(...dates.map((d) => d.close))).toBeGreaterThan(12.2);
    expect(Math.max(...dates.map((d) => d.open))).toBeGreaterThan(4.3);
    for (const d of dates) {
      expect(d.close).toBeGreaterThan(11);
      expect(d.open).toBeLessThan(5);
    }
    // Summer is always open, midwinter always shut.
    for (let y = 1848; y < 1874; y++) {
      expect(openShare(g, y, 7)).toBe(1);
      expect(openShare(g, y, 1)).toBe(0);
    }
  });

  it('remember the hard winters of the fifties', () => {
    expect(iceDates(g, 1855).close).toBeLessThan(11.5);
    expect(openShare(g, 1855, 11)).toBeLessThan(0.5);
    expect(iceNews({ ...g, year: 1855, month: 11 })).toMatch(/hard winter/);
  });

  it('keep the fixed season on a map without regional markets', () => {
    // Every map has markets now, so this is one that is not in the game.
    const f = { ...g, scenarioId: 'nowhere' };
    for (let m = 1; m <= 12; m++) expect(openShare(f, 1850, m)).toBe(waterOpen(m) ? 1 : 0);
  });
});

describe('the Chicago terminal', () => {
  it('costs a new road its own way in, unless it rents a place or is there already', () => {
    const g = newRailGame(GATEWAY, 7);
    const { network } = worldOf(g);
    const own = survey(network, 'joliet', 'chicago', undefined, 1852)!;
    const shared = survey(network, 'joliet', 'chicago', { ...withTerminal(network, 'x', ['joliet', 'chicago'], { contractor: 'local', payment: 'cash', double: false, rail: 'iron', quality: 'standard', towns: false }), terminal: 'share' }, 1852)!;
    expect(own.terminal?.city).toBe('chicago');
    expect(own.parts?.terminal).toBeGreaterThan(200_000);
    expect(own.cost - shared.cost).toBeGreaterThan(200_000);
    // A road already in Chicago pays nothing more for another line out of it.
    expect(withTerminal(network, 'galena-chicago', ['chicago', 'joliet'], {} as Partial<BuildSpec>).terminal).toBe(network.railroads.get('galena-chicago')!.segments.some((s) => s.from === 'chicago' || s.to === 'chicago') ? 'have' : undefined);
  });

  it('charges a tenant rent, paid to its host, until it builds its own', () => {
    let g = newRailGame(GATEWAY, 7);
    while (g.year < 1853) g = railStep(g, { type: 'endTurn' });
    // Only the tenancy under test.
    delete g.terminals;
    const { network } = worldOf(g);
    const host = hostWithRoom(g, network, 'chicago');
    expect(host).toBeDefined();
    // A road of yours that has just opened its line in on rented terms.
    const road = Object.keys(g.companies).find((id) => id !== host && !network.railroads.get(id)!.segments.some((s) => s.from === 'chicago' || s.to === 'chicago') && network.railroads.get(id)!.segments.length > 0)!;
    g.companies[road]!.controller = PLAYER;
    g.built.push({ railroad: road, from: network.railroads.get(road)!.segments[0]!.from, to: 'chicago', miles: 40 });
    openTenancy(g, worldOf(g).network, { id: 'p1', railroad: road, from: network.railroads.get(road)!.segments[0]!.from, to: 'chicago', miles: 40, cost: 1, spent: 1, stage: 'building', monthsLeft: 0, spec: { contractor: 'local', payment: 'cash', double: false, rail: 'iron', quality: 'standard', towns: false, terminal: 'share' } }, g.news);
    expect(g.terminals?.[0]).toMatchObject({ road, city: 'chicago', host });
    const before = [g.companies[road]!.treasury, g.companies[host!]!.treasury];
    terminalsMonth(g, g.news);
    const rent = Math.round(g.terminals![0]!.rent / 12);
    expect(g.companies[road]!.treasury).toBe(before[0]! - rent);
    expect(g.companies[host!]!.treasury).toBe(before[1]! + rent);
    g.companies[road]!.treasury = 5_000_000;
    expect(ownTerminalProblem(g, road, 'chicago')).toBeNull();
    buyOwnTerminal(g, road, 'chicago', g.news);
    expect(g.terminals).toBeUndefined();
  }, 120_000);
});

describe('the Erie gauge war', () => {
  it('tears up the track at Erie in the winter of 1853–54 only', () => {
    const g = newRailGame(GATEWAY, 7);
    expect(riotOn({ ...g, year: 1853, month: 11 })).toBe(false);
    expect(riotOn({ ...g, year: 1853, month: 12 })).toBe(true);
    expect(riotOn({ ...g, year: 1854, month: 2 })).toBe(true);
    expect(riotOn({ ...g, year: 1854, month: 3 })).toBe(false);
    expect(riotOn({ ...newRailGame(INDIANA, 7), year: 1853, month: 12 })).toBe(false);
    // With a road at Erie, it is hit and the papers have the story.
    const { network } = worldOf(g);
    const at = { ...g, year: 1853, month: 12 };
    const net = { ...network, railroads: new Map([...network.railroads, ['lake-shore-test', { id: 'lake-shore-test', name: 'Test', short: 'Test', segments: [{ from: 'buffalo', to: 'erie', miles: 88 }] } as never]]) };
    expect(riotRoads(at, net)).toContain('lake-shore-test');
    expect(riotNews(at, net)).toMatch(/Gauge War/);
  });
});

describe('the goals of the Gateway', () => {
  it('see your own way to Chicago from a railhead in the East', () => {
    const g = newRailGame(GATEWAY, 7);
    expect(ownWay(g)).toBeNull();
    const road = Object.keys(g.companies).find((id) => worldOf(g).network.railroads.get(id)!.segments.length > 0 && !['ny-central', 'erie', 'pennsylvania', 'baltimore-ohio'].includes(id))!;
    g.companies[road]!.controller = PLAYER;
    g.built.push({ railroad: road, from: 'pittsburgh', to: 'fort-wayne', miles: 320 }, { railroad: road, from: 'fort-wayne', to: 'chicago', miles: 148 });
    const way = ownWay(g);
    expect(way?.from).toBe('pittsburgh');
    expect(way?.roads).toEqual([road]);
    expect(gatewayGoals(g)[0]!.value).toMatch(/^Yes, from Pittsburgh/);
    expect(gatewayGoals(g)[1]!.value).toBe('Not yet');
  });
});
