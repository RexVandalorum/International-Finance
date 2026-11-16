import { describe, expect, it } from 'vitest';
import { adjourned, boardOpen, seatsAfterVote, voted, yourSeats } from './board';
import { PLAYER, publicShares } from './control';
import { closelyHeld, fairPrice, newRailGame, railStep } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });

describe('a road you hold outright', () => {
  it('is quoted at what it earns once the public float is gone, not at what your buying paid', () => {
    let g = start();
    g.cash = 50_000_000;
    const id = 'hudson-river';
    expect(closelyHeld(g, id)).toBe(false);
    g = railStep(g, { type: 'buy', railroad: id, shares: publicShares(g, id) });
    expect(closelyHeld(g, id)).toBe(true);
    const bought = g.companies[id]!.price;
    g = railStep(g, { type: 'endTurn' });
    const c = g.companies[id]!;
    expect(bought).toBeGreaterThan(fairPrice(c, g.market) * 1.3);
    expect(Math.abs(c.price / fairPrice(c, g.market) - 1)).toBeLessThan(0.03);
  });
});

describe('adjourning the annual meeting', () => {
  it('holds the vote, settles the seats and closes the board for the year', () => {
    const g = start();
    const id = Object.keys(g.companies).find((k) => g.companies[k]!.controller === PLAYER)!;
    g.companies[id]!.meetingMonth = g.month;
    expect(boardOpen(g, id)).toBe(true);
    const out = railStep(g, { type: 'adjournMeeting', railroad: id });
    expect(voted(out, id)).toBe(true);
    expect(adjourned(out, id)).toBe(true);
    expect(boardOpen(out, id)).toBe(false);
    expect(yourSeats(out, id)).toBeGreaterThanOrEqual(5);
    expect(railStep(out, { type: 'adjournMeeting', railroad: id })).toBe(out);
    expect(railStep(out, { type: 'callVote', railroad: id })).toBe(out);
  });

  it('tells you beforehand the seats a minority keeps without a slate', () => {
    const g = start();
    const id = 'pennsylvania';
    const c = g.companies[id]!;
    g.holdings[id] = Math.round(c.shares * 0.06);
    c.directors = 4;
    c.meetingMonth = g.month;
    const forecast = seatsAfterVote(g, id);
    expect(forecast).toBeLessThan(4);
    const out = railStep(g, { type: 'adjournMeeting', railroad: id });
    expect(yourSeats(out, id)).toBe(forecast);
  });
});
