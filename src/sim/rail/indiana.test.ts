import { describe, expect, it } from 'vitest';
import { breathe } from './testYield';
import { eraOf } from './era';
import { cur } from './money';
import { RIVERS } from './rivers';
import { sameSpot, TOWNS } from './towns';
import { getRailScenario, newRailGame, RAIL_SCENARIOS, railStep, worldOf, type RailGameState } from './railGame';
import { INSTRUMENTS, listed } from './exchange';
import { bankOffers } from './railGame';
import { BROKER_ORDER, BROKERS, houseOpen } from './broker';
import { FOUNDINGS, fever } from './indiana';
import { playableBarons } from './player';
import { AID_ACT_MONTHS, aidActPerMile, aidFor } from './politics';
import { aidFactor } from './indiana';
import { pledge, pledgesMonth } from './pledges';
import { projectProblem } from './lobbyist';

const ID = 'indiana-1840';

describe('Railroad Fever', () => {
  it('fills the tables for Indiana and puts the trunk lines back after', () => {
    const g = newRailGame(ID, 3);
    expect(eraOf()).toBe(ID);
    expect(cur()).toBe('$');
    expect(RIVERS.some((r) => r.name === 'Wabash River')).toBe(true);
    // No village is also a town of the game: the Indiana villages are all towns to build to now.
    // A namesake far off (Rome, New York beside Rome, Indiana) is a village of its own.
    const cities = getRailScenario(ID).cities;
    expect(cities.some((c) => c.name === 'Paoli')).toBe(true);
    expect(TOWNS.filter((t) => cities.some((c) => sameSpot(t, { name: c.name, at: [c.lon, c.lat] }, 0.5)))).toEqual([]);
    const listedHere = INSTRUMENTS.filter((i) => listed(g, i));
    expect(listedHere.length).toBeGreaterThan(10);
    expect(listedHere.every((i) => i.scenario === ID)).toBe(true);
    expect(bankOffers(g, 'madison-indianapolis', 100_000).every((o) => o.bank.scenario === ID)).toBe(true);
    expect(BROKER_ORDER.filter((b) => houseOpen(g, BROKERS[b])).every((b) => BROKERS[b].scenario === ID)).toBe(true);
    getRailScenario('trunk-lines-1865');
    expect(RIVERS.some((r) => r.name === 'Wabash River')).toBe(false);
    expect(TOWNS.some((t) => t.name === 'Paoli')).toBe(false);
  });

  it('every line, founding and plan runs between towns on the map', () => {
    const s = getRailScenario(ID);
    const ids = new Set(s.cities.map((c) => c.id));
    const roads = new Set([...s.railroads.map((r) => r.id), ...FOUNDINGS.map((f) => f.id)]);
    expect(new Set(s.cities.map((c) => c.id)).size).toBe(s.cities.length);
    for (const rr of s.railroads) for (const seg of rr.segments) {
      expect(ids.has(seg.from), `${rr.id} ${seg.from}`).toBe(true);
      expect(ids.has(seg.to), `${rr.id} ${seg.to}`).toBe(true);
    }
    for (const f of FOUNDINGS) for (const c of f.route) expect(ids.has(c), `${f.id} ${c}`).toBe(true);
    for (const b of s.barons) {
      for (const [road, from, to] of b.aims?.plans ?? []) {
        expect(roads.has(road), road).toBe(true);
        expect(ids.has(from) && ids.has(to), `${from} ${to}`).toBe(true);
      }
      for (const t of b.aims?.targets ?? []) expect(roads.has(t), `${b.id} target ${t}`).toBe(true);
    }
    expect(playableBarons(s.barons).map((b) => b.id)).toContain('lanier');
  });

  it('starts each historic baron with the fortune his profile shows, not that plus a newcomer\'s purse', () => {
    expect(newRailGame(ID, 1, { baron: 'lanier' }).cash).toBe(350_000);
    // Elsewhere he may have made or spent a little setting up the board; he still has only his own.
    for (const sc of RAIL_SCENARIOS) {
      const plain = newRailGame(sc.id, 1);
      for (const b of playableBarons(sc.barons)) expect(newRailGame(sc.id, 1, { baron: b.id }).cash, `${sc.id} ${b.id}`).toBe(plain.baronCash[b.id]);
    }
    // Every baron of every scenario opens a game of his own, which takes a while.
  }, 120_000);

  it('the fever rises to the early fifties and breaks after the panic', () => {
    expect(fever(1841)).toBeLessThan(fever(1849));
    expect(fever(1853)).toBeGreaterThan(fever(1858));
  });

  it('plays from 1840 to 1869 with schemes, swindles, failures and consolidations', async () => {
    let g: RailGameState = newRailGame(ID, 7);
    g.cash = 50_000_000;
    let receivers = 0;
    let panic = false;
    for (let i = 0; i < 400 && !g.finished; i++) {
      g = railStep(g, { type: 'endTurn' });
      for (const n of g.news) {
        if (/receiver takes over/.test(n.text)) receivers++;
        if (/Ohio Life Insurance and Trust Company of Cincinnati has closed/.test(n.text)) panic = true;
      }
      for (const c of Object.values(g.companies)) expect(Number.isFinite(c.price), `${g.year}-${g.month}`).toBe(true);
      if (i % 12 === 11) await breathe();
    }
    expect(g.year).toBeGreaterThanOrEqual(1869);
    expect(worldOf(g).scenario.id).toBe(ID);
    expect(panic).toBe(true);
    expect(receivers).toBeGreaterThan(10);
    const t = g.indiana?.tally;
    expect(t?.robbed ?? 0).toBeGreaterThan(2);
    expect(t?.abandoned ?? 0).toBeGreaterThan(2);
    expect(t?.consolidated ?? 0).toBeGreaterThan(2);
    // The towns voted aid freely, paid much of it, and refused a good deal.
    expect(g.aidTally?.voted ?? 0).toBeGreaterThan(2_000_000);
    expect(g.aidTally?.paid ?? 0).toBeGreaterThan((g.aidTally?.voted ?? 0) * 0.3);
    expect(g.aidTally?.refused ?? 0).toBeGreaterThan((g.aidTally?.voted ?? 0) * 0.1);
    // The trunk lines have come: the Pennsylvania holds the Fort Wayne road.
    const network = worldOf(g).network;
    const miles = [...network.railroads.values()].reduce((s, r) => s + r.segments.reduce((m, x) => m + x.miles, 0), 0);
    expect(miles).toBeGreaterThan(1500);
  }, 120_000);

  it('gives no state aid in the fever years unless an aid act is got through, and the 1851 constitution ends the state\'s part', () => {
    const g = newRailGame(ID, 3);
    expect(aidFor(g, 'indianapolis', 'lafayette', 60)).toBe(0);
    g.aidActs = { Indiana: AID_ACT_MONTHS };
    expect(aidFor(g, 'indianapolis', 'lafayette', 60)).toBe(60 * aidActPerMile(g));
    expect(aidFactor(g, 'Indiana')).toBe(1.5);
    g.year = 1852;
    expect(aidFor(g, 'indianapolis', 'lafayette', 60)).toBe(0);
    expect(aidFactor(g, 'Indiana')).toBeCloseTo(0.9);
    expect(projectProblem(g, { kind: 'aidAct', state: 'Indiana' })).not.toBeNull();
  });

  it('settles each pledge as paid, paid in part or repudiated, and pays it in by the month', () => {
    const g = newRailGame(ID, 3);
    const fates = new Set<string>();
    for (let i = 0; i < 40; i++) {
      g.month = 1 + (i % 12);
      g.year = 1845 + Math.floor(i / 12);
      fates.add(pledge(g, 'madison-indianapolis', `Town ${i}`, 12_000)!.fate);
    }
    expect([...fates].sort()).toEqual(['full', 'part', 'repudiate']);
    const before = g.companies['madison-indianapolis']!.treasury;
    for (let m = 0; m < 14; m++) pledgesMonth(g, []);
    expect(g.pledges).toEqual([]);
    const got = g.companies['madison-indianapolis']!.treasury - before;
    expect(got).toBe(g.aidTally!.paid);
    expect(got).toBeGreaterThan(0);
    expect(got).toBeLessThan(40 * 12_000);
    expect(g.aidTally!.paid + g.aidTally!.refused).toBeCloseTo(g.aidTally!.voted, -2);
  });
});
