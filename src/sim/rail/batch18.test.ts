import { describe, expect, it } from 'vitest';
import { closeMeetings, SLATE_COST, seatsFor, slateCost, slateProblem } from './board';
import { canCanvass, canvassCost, countVotes, PLAYER } from './control';
import { CONGRESS, LEGISLATURES } from './politics';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { partyControl, peopleIn, roadsIn, STATE_FACTS } from './states';

const SCENARIO = trunkLines1865.id;
const ROAD = 'virginia-central';

/** A game in which you hold a fifth of a road another man runs. */
function holder(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));
  const c = g.companies[ROAD]!;
  g.holdings[ROAD] = Math.round(c.shares * 0.2);
  g.cash = 500_000;
  c.meetingMonth = (g.month % 12) + 1;
  return g;
}

describe('the states', () => {
  it('has facts for every legislature', () => {
    for (const name of Object.keys(LEGISLATURES)) expect(STATE_FACTS[name], name).toBeDefined();
  });

  it('counts people between the censuses', () => {
    expect(peopleIn('Ohio', 1860)).toBe(2_340_000);
    expect(peopleIn('Ohio', 1870)).toBe(2_665_000);
    expect(peopleIn('Ohio', 1865)).toBeGreaterThan(2_340_000);
    expect(peopleIn('Ohio', 1865)).toBeLessThan(2_665_000);
    expect(peopleIn('Ohio', 1880)).toBe(3_198_000);
  });

  it('names a party in control of each, from the record of its seats', () => {
    const g = newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' });
    for (const name of Object.keys(LEGISLATURES)) {
      const now = partyControl(g, name)!;
      expect(now.party.length, name).toBeGreaterThan(0);
      expect(now.since).toBeLessThanOrEqual(g.year);
    }
    expect(partyControl(g, 'Vermont')!.party).toBe('Republican');
    expect(partyControl(g, 'Kentucky')!.party).toBe('Conservative');
    expect(partyControl({ ...g, year: 1868 }, 'Kentucky')!.party).toBe('Democratic');
    expect(partyControl(g, CONGRESS)!.party).toMatch(/Republican/);
    expect(partyControl({ ...g, year: 1876 }, CONGRESS)!.party).toBe('Democratic');
    expect(partyControl({ ...g, year: 1869 }, 'Ohio')!.party).toBe('Democratic');
  });

  it('lists the roads with track in a state', () => {
    const g = newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' });
    const roads = roadsIn(g, 'Virginia');
    expect(roads.some((r) => r.id === ROAD)).toBe(true);
    const all = [...worldOf(g).network.railroads.keys()];
    for (const r of roads) expect(all).toContain(r.id);
    expect(roads[0]!.miles).toBeGreaterThanOrEqual(roads[roads.length - 1]!.miles);
  });
});

describe('a slate put up before the meeting', () => {
  it('is remembered when the board sits, and is not charged for twice', () => {
    let g = holder();
    g = railStep(g, { type: 'stand', railroad: ROAD });
    expect(g.companies[ROAD]!.challenge).toBe(true);
    g = structuredClone(g);
    g.companies[ROAD]!.meetingMonth = g.month;
    expect(slateCost(g, ROAD)).toBe(0);
    g.cash = 100;
    expect(slateProblem(g, ROAD)).toMatch(/stands already/);
    const after = railStep(g, { type: 'callVote', railroad: ROAD });
    expect(after.cash).toBe(100);
    expect(after.news.some((n) => /Your slate/.test(n.text))).toBe(true);
  });

  it('costs the usual sum when none was put up', () => {
    const g = holder();
    g.companies[ROAD]!.meetingMonth = g.month;
    expect(slateCost(g, ROAD)).toBe(SLATE_COST);
  });
});

describe('canvassing at the meeting', () => {
  it('may be done while the board sits, without a slate, and wins seats', () => {
    const g = holder();
    expect(canCanvass(g, ROAD)).toBe(false);
    g.companies[ROAD]!.meetingMonth = g.month;
    expect(canCanvass(g, ROAD)).toBe(true);
    const seats = seatsFor(g, ROAD);
    const after = railStep(g, { type: 'canvass', railroad: ROAD });
    expect(after.companies[ROAD]!.canvassed).toBe(true);
    expect(after.cash).toBe(g.cash - canvassCost(g, ROAD));
    expect(seatsFor(after, ROAD)).toBeGreaterThanOrEqual(seats);
    expect(countVotes(after, ROAD).loyalty).toBeLessThan(countVotes(g, ROAD).loyalty);
  });

  it('holds the public to you when you are in the chair, and is spent once the meeting is over', () => {
    const g = holder();
    const c = g.companies[ROAD]!;
    c.controller = PLAYER;
    c.meetingMonth = g.month;
    const before = countVotes(g, ROAD).loyalty;
    expect(canCanvass(g, ROAD)).toBe(true);
    const after = structuredClone(railStep(g, { type: 'canvass', railroad: ROAD }));
    expect(countVotes(after, ROAD).loyalty).toBeGreaterThan(before);
    closeMeetings(after, []);
    expect(after.companies[ROAD]!.canvassed).toBe(false);
  });
});
