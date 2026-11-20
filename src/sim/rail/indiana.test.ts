import { describe, expect, it } from 'vitest';
import { eraOf } from './era';
import { cur } from './money';
import { RIVERS } from './rivers';
import { TOWNS } from './towns';
import { getRailScenario, newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { INSTRUMENTS, listed } from './exchange';
import { bankOffers } from './railGame';
import { BROKER_ORDER, BROKERS, houseOpen } from './broker';
import { FOUNDINGS, fever } from './indiana';
import { playableBarons } from './player';

const ID = 'indiana-1840';

describe('Railroad Fever', () => {
  it('fills the tables for Indiana and puts the trunk lines back after', () => {
    const g = newRailGame(ID, 3);
    expect(eraOf()).toBe(ID);
    expect(cur()).toBe('$');
    expect(RIVERS.some((r) => r.name === 'Wabash River')).toBe(true);
    expect(TOWNS.some((t) => t.name === 'Dillsboro')).toBe(true);
    // No village shares a name with a town of the game.
    const names = new Set(getRailScenario(ID).cities.map((c) => c.name));
    expect(TOWNS.filter((t) => names.has(t.name))).toEqual([]);
    const listedHere = INSTRUMENTS.filter((i) => listed(g, i));
    expect(listedHere.length).toBeGreaterThan(10);
    expect(listedHere.every((i) => i.scenario === ID)).toBe(true);
    expect(bankOffers(g, 'madison-indianapolis', 100_000).every((o) => o.bank.scenario === ID)).toBe(true);
    expect(BROKER_ORDER.filter((b) => houseOpen(g, BROKERS[b])).every((b) => BROKERS[b].scenario === ID)).toBe(true);
    getRailScenario('trunk-lines-1865');
    expect(RIVERS.some((r) => r.name === 'Wabash River')).toBe(false);
    expect(TOWNS.some((t) => t.name === 'Dillsboro')).toBe(false);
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

  it('the fever rises to the early fifties and breaks after the panic', () => {
    expect(fever(1841)).toBeLessThan(fever(1849));
    expect(fever(1853)).toBeGreaterThan(fever(1858));
  });

  it('plays from 1840 to 1869 with schemes, swindles, failures and consolidations', () => {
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
    }
    expect(g.year).toBeGreaterThanOrEqual(1869);
    expect(worldOf(g).scenario.id).toBe(ID);
    expect(panic).toBe(true);
    expect(receivers).toBeGreaterThan(10);
    const t = g.indiana?.tally;
    expect(t?.robbed ?? 0).toBeGreaterThan(2);
    expect(t?.abandoned ?? 0).toBeGreaterThan(2);
    expect(t?.consolidated ?? 0).toBeGreaterThan(2);
    // The trunk lines have come: the Pennsylvania holds the Fort Wayne road.
    const network = worldOf(g).network;
    const miles = [...network.railroads.values()].reduce((s, r) => s + r.segments.reduce((m, x) => m + x.miles, 0), 0);
    expect(miles).toBeGreaterThan(1500);
  }, 120_000);
});
