import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { setEra } from './era';
import { electionsMonth } from './elections';
import { CONGRESS, LEGISLATURES } from './politics';
import { agendaOn, control, hasPartyRecord, houseOf, partiesMonth, PARTIES, partyTilt, ranked, reformShare, registerPartyRecord, seatHouse, shiftSeats } from './parties';
import { PARTY_RECORD } from './partyRecord';
import { newRailGame, RAIL_SCENARIOS, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const TRUNK = trunkLines1865.id;

const at = (g: RailGameState, year: number, month = 6): RailGameState => ({ ...g, year, month, houses: undefined });
const leader = (g: RailGameState, body: string) => control(houseOf(g, body)!).party;

describe('the party record', () => {
  it('covers every house of every scenario, with known parties', () => {
    for (const s of [...RAIL_SCENARIOS, trunkLines1865]) {
      setEra(s.id);
      for (const body of Object.keys(LEGISLATURES)) expect(hasPartyRecord(s.id, body), `${s.id}: ${body}`).toBe(true);
    }
    setEra(TRUNK);
    for (const [body, text] of Object.entries(PARTY_RECORD)) {
      for (const m of text.matchAll(/([A-Za-z]+?)(\d+)/g)) if (m[1] !== 'b') expect(PARTIES[m[1]!], `${body}: ${m[0]}`).toBeDefined();
    }
  });

  it('follows the history', () => {
    const g = newRailGame(TRUNK, 4);
    expect(leader(at(g, 1856), 'Ohio')).toBe('R');
    expect(leader(at(g, 1855), 'Massachusetts')).toBe('KN');
    expect(leader(at(g, 1841), 'Kentucky')).toBe('W');
    expect(leader(at(g, 1880), 'Virginia')).toBe('RA');
    expect(leader(at(g, 1868), 'New York')).toBe('D');
    expect(leader(at(g, 1866), CONGRESS)).toBe('R');
    expect(leader(at(g, 1876), CONGRESS)).toBe('D');
    // Illinois, 1875: the Independents hold the balance.
    expect(control(houseOf(at(g, 1875), 'Illinois')!).plurality).toBe(true);
    expect(houseOf(at(g, 1870), 'Virginia')!.black).toBe(27);
  });

  it('seats Parliament from the general elections in the Mania', () => {
    const g = newRailGame('railway-mania-1844', 4);
    expect(leader(at(g, 1845), 'Parliament')).toBe('T');
    expect(ranked(houseOf(at(g, 1848), 'Parliament')!.seats).map(([k]) => k)).toContain('PL');
    setEra(TRUNK);
  });
});

describe('the parties in play', () => {
  it('seats every house in the first month, then holds it till the record or an election changes it', () => {
    const g = structuredClone(newRailGame(TRUNK, 4));
    partiesMonth(g, []);
    expect(Object.keys(g.houses!).sort()).toEqual(Object.keys(LEGISLATURES).sort());
    const ohio = structuredClone(g.houses!.Ohio);
    g.month = 6;
    partiesMonth(g, []);
    expect(g.houses!.Ohio).toEqual(ohio);
  });

  // Twenty games built and run through an election: near 30 s on CI, so it gets a longer limit.
  it('lets money and close races move seats, and a narrow house can change hands', () => {
    let flipped = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const g = structuredClone(newRailGame(TRUNK, seed));
      g.year = 1868;
      g.month = 11;
      partiesMonth(g, []);
      const a = structuredClone(g);
      a.campaigns = { Ohio: 1_000_000 };
      electionsMonth(a, new Rng(seed), []);
      electionsMonth(g, new Rng(seed), []);
      const friend = 'R';
      expect(a.houses!.Ohio!.seats[friend] ?? 0).toBeGreaterThanOrEqual(g.houses!.Ohio!.seats[friend] ?? 0);
      if (leader(a, 'Ohio') !== leader(g, 'Ohio')) flipped++;
    }
    expect(flipped).toBeGreaterThan(0);
  }, 90_000);

  it('drifts from the record in a sandbox of chance history', () => {
    let apart = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const g = structuredClone(newRailGame(TRUNK, seed));
      const h = structuredClone(g);
      h.sandbox = { ...(h.sandbox ?? { startYear: 1865, endYear: 1880 }), history: false } as RailGameState['sandbox'];
      for (const s of [g, h]) for (let y = 1866; y <= 1878; y += 2) { s.year = y; s.month = 11; electionsMonth(s, new Rng(seed), []); }
      for (const body of Object.keys(LEGISLATURES)) if (leader(g, body) !== leader(h, body)) apart++;
    }
    expect(apart).toBeGreaterThan(5);
  });

  it('turns the house toward the bills of its parties', () => {
    const g = newRailGame(TRUNK, 4);
    expect(agendaOn(at(g, 1841), 'Kentucky', 'aidAct')).toBeGreaterThan(0.2);
    expect(agendaOn(at(g, 1846), 'Illinois', 'aidAct')).toBeLessThan(-0.1);
    expect(agendaOn(at(g, 1846), 'Illinois', 'incorporation')).toBeGreaterThan(0.2);
    expect(agendaOn(at(g, 1875), 'Illinois', 'railTax')).toBeGreaterThan(agendaOn(at(g, 1868), 'Illinois', 'railTax'));
    expect(partyTilt(at(g, 1841), 'Kentucky')).toBeGreaterThan(partyTilt(at(g, 1875), 'Illinois'));
    expect(reformShare(at(g, 1883), 'Michigan')).toBeGreaterThan(0.1);
  });

  it('lets a scenario write its own record and seat a house outright', () => {
    const g = structuredClone(newRailGame(TRUNK, 4));
    g.year = 1870;
    registerPartyRecord(TRUNK, { Kentucky: '1830 W50 D50; 1869 R60 D40 b5' });
    expect(leader(at(g, 1870), 'Kentucky')).toBe('R');
    registerPartyRecord(TRUNK, { Kentucky: PARTY_RECORD.Kentucky! });
    partiesMonth(g, []);
    expect(seatHouse(g, 'Kentucky', { RD: 80, R: 20 }, { pin: 1872 })).toBe('RD');
    g.month = 11;
    electionsMonth(g, new Rng(1), []);
    expect(leader(g, 'Kentucky')).toBe('RD');
    shiftSeats(g, 'Kentucky', 'RD', 'R', 50);
    expect(leader(g, 'Kentucky')).toBe('R');
  });
});
