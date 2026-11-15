import { describe, expect, it } from 'vitest';
import { closeMeetings, electBoard, motionProblem, OUST_CHANCE, voted, votedUnopposed } from './board';
import { BOARD, PLAYER } from './control';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { contiguous, pairKey, spinOffProblem, spinOffTerms } from './spinoff';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
const mine = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller === PLAYER)!;
function toMonth(g: RailGameState, month: number): RailGameState {
  let s = g;
  for (let i = 0; i < 12 && s.month !== month; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}
/** A road of your own, wholly yours, at its annual meeting. */
function founded(): { g: RailGameState; id: string } {
  let g = newRailGame(trunkLines1865.id, 3);
  g.cash = 5_000_000;
  g = railStep(g, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 2_500_000 });
  const id = g.founded[0]!.id;
  return { g: toMonth(railStep(g, { type: 'endTurn' }), g.companies[id]!.meetingMonth), id };
}

describe('the vote comes first at the annual meeting', () => {
  it('holds no business until the vote is called', () => {
    const g0 = start();
    const id = mine(g0);
    const g = toMonth(g0, g0.companies[id]!.meetingMonth);
    if (!voted(g, id)) {
      expect(motionProblem(g, id, 'dividend')).toMatch(/Call the vote/);
      const after = railStep(g, { type: 'callVote', railroad: id });
      expect(voted(after, id)).toBe(true);
      expect(railStep(after, { type: 'callVote', railroad: id })).toBe(after);
    }
  });

  it('goes through on its own on a road wholly yours, with nobody to stand against you', () => {
    const { g, id } = founded();
    expect(voted(g, id)).toBe(true);
    expect(votedUnopposed(g, id)).toBe(true);
  });

  it('is held when the meeting closes if nobody called it', () => {
    const g0 = start();
    const id = mine(g0);
    const g = structuredClone(toMonth(g0, g0.companies[id]!.meetingMonth));
    closeMeetings(g, []);
    expect(voted(g, id)).toBe(true);
  });

  it('turns out the sitting board of a road earning nothing, often enough', () => {
    const g = start();
    let ousted = 0;
    let tries = 0;
    for (const [id, c] of Object.entries(g.companies)) {
      if (c.controller === PLAYER || c.controller === BOARD) continue;
      const s = structuredClone(g);
      const k = s.companies[id]!;
      k.meetingMonth = s.month;
      k.results = Array.from({ length: 12 }, () => ({ ...(k.results[0] ?? {}), net: -10_000, gross: 1000 }) as never);
      s.holdings[id] = Math.ceil(k.shares * 0.06);
      electBoard(s, id, []);
      tries += 1;
      if (s.companies[id]!.controller !== c.controller) ousted += 1;
    }
    expect(tries).toBeGreaterThan(3);
    expect(ousted).toBeGreaterThan(0);
    expect(ousted / tries).toBeLessThan(OUST_CHANCE + 0.4);
  });
});

describe('spinning off part of a line', () => {
  it('needs joined stretches', () => {
    expect(contiguous([{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }])).toBe(true);
    expect(contiguous([{ from: 'a', to: 'b' }, { from: 'c', to: 'd' }])).toBe(false);
  });

  it('makes a new company of the chosen track, held as the old road was', () => {
    const g0 = start();
    const id = mine(g0);
    let g = toMonth(g0, g0.companies[id]!.meetingMonth);
    if (!voted(g, id)) g = railStep(g, { type: 'callVote', railroad: id });
    expect(g.companies[id]!.controller).toBe(PLAYER);
    const rr = worldOf(g).network.railroads.get(id)!;
    expect(rr.segments.length).toBeGreaterThan(1);
    // A stretch at the end of the line, so what is left still joins up.
    const ends = rr.segments.filter((s) => rr.segments.filter((t) => t !== s && (t.from === s.from || t.to === s.from || t.from === s.to || t.to === s.to)).length === 1);
    const pick = [pairKey(ends[0] ?? rr.segments[0]!)];
    expect(spinOffProblem(g, id, pick, 50_000, 'Hudson Valley Line')).toBeNull();
    expect(spinOffProblem(g, id, rr.segments.map(pairKey), 50_000, 'Hudson Valley Line')).toMatch(/Leave/);
    const terms = spinOffTerms(g, id, pick, 50_000);
    const before = railNetWorth(g);
    const held = (g.holdings[id] ?? 0) / g.companies[id]!.shares;
    const next = railStep(g, { type: 'spinOff', railroad: id, pairs: pick, shares: 50_000, name: 'Hudson Valley Line' });
    expect(next).not.toBe(g);
    const child = next.founded.at(-1)!.id;
    const net = worldOf(next).network;
    expect(net.railroads.get(child)!.segments.map(pairKey)).toEqual(pick);
    expect(net.railroads.get(id)!.segments.map(pairKey)).not.toContain(pick[0]);
    expect(next.holdings[child]).toBe(Math.round(held * 50_000));
    expect(next.companies[child]!.controller).toBe(PLAYER);
    expect(next.companies[child]!.price).toBe(terms.price);
    // Your fortune is about what it was: the same property, in two pieces.
    expect(Math.abs(railNetWorth(next) - before) / before).toBeLessThan(0.05);
    let s = next;
    for (let i = 0; i < 3; i++) s = railStep(s, { type: 'endTurn' });
    expect(Number.isFinite(railNetWorth(s))).toBe(true);
    expect(worldOf(s).network.railroads.get(child)!.segments.length).toBe(1);
  });
});

describe('fleeing the country', () => {
  it('ends the game out of the courts\' reach, without your houses', () => {
    let g = newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' });
    g.cash = 2_000_000;
    g = railStep(g, { type: 'buyItem', item: 'mansion' });
    const cash = g.cash;
    const after = railStep(g, { type: 'flee' });
    expect(after.finished).toBe(true);
    expect(after.fled).toBe(true);
    expect(after.cash).toBeLessThan(cash);
    expect(Object.keys(after.personal!.owned)).toHaveLength(0);
    expect(railStep(after, { type: 'playOn' })).toBe(after);
    expect(railStep(after, { type: 'flee' })).toBe(after);
  });
});

describe('the report in brief', () => {
  it('leads with the big events of the period', async () => {
    const { buildReport } = await import('./report');
    let g = start();
    g = railStep(g, { type: 'endTurn' });
    g.archive[0]!.items.push({ kind: 'event', pop: 'panic', text: 'Panic in Wall Street.' });
    const r = buildReport(g, 1);
    expect(r.headlines.some((h) => h.big && /Panic/.test(h.text))).toBe(true);
    expect(r.headlines.length).toBeLessThanOrEqual(10);
  });
});
