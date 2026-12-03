import { describe, expect, it } from 'vitest';
import { adjourned, boardOpen, seatsAfterVote, SPLIT_BUZZ, splitShares, voted, yourSeats } from './board';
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

describe('seats won with a slate and a canvass', () => {
  it('are kept for the year, not cut back when the meeting closes', () => {
    let g = start();
    const id = 'pennsylvania';
    const c = g.companies[id]!;
    g.holdings[id] = Math.round(c.shares * 0.08);
    g.cash = 5_000_000;
    c.meetingMonth = g.month;
    g = railStep(g, { type: 'boardSlate', railroad: id });
    g = railStep(g, { type: 'canvass', railroad: id });
    const forecast = seatsAfterVote(g, id);
    g = railStep(g, { type: 'callVote', railroad: id });
    const won = yourSeats(g, id);
    expect(won).toBe(forecast);
    g = railStep(g, { type: 'endTurn' });
    expect(yourSeats(g, id)).toBe(won);
  });
});

describe('a stock split', () => {
  it('halves the value of a share, and the new buyers it draws come in over months', () => {
    const g = start();
    const id = 'hudson-river';
    const c = g.companies[id]!;
    const fair0 = fairPrice(c, g.market);
    const worth0 = c.price * c.shares;
    splitShares(g, id);
    expect(Math.abs(c.price * c.shares / worth0 - 1)).toBeLessThan(0.005);
    expect(fairPrice(c, g.market)).toBeGreaterThan(fair0 / 2);
    expect(fairPrice(c, g.market)).toBeLessThan((fair0 / 2) * (1 + SPLIT_BUZZ) + 0.01);
    // A road you own outright draws no new buyers, and its premium splits with it.
    const own = start();
    own.holdings[id] = own.companies[id]!.shares;
    for (const k of Object.keys(own.companies[id]!.stakes)) delete own.companies[id]!.stakes[k];
    const before = fairPrice(own.companies[id]!, own.market);
    splitShares(own, id);
    expect(fairPrice(own.companies[id]!, own.market)).toBeCloseTo(before / 2, 1);
  });
});

describe('a dividend set as a rate on par', () => {
  it('pays half the yearly rate each half-year, on the $100 face even after splits', () => {
    const g = start();
    const id = 'hudson-river';
    const c = g.companies[id]!;
    c.parRate = 0.03;
    c.treasury = 10_000_000;
    g.month = 6;
    const half = railStep(g, { type: 'endTurn' });
    expect(half.companies[id]!.accounts.at(-1)!.dividend).toBeCloseTo(1.5, 2);
    expect(half.companies[id]!.dividend).toBeCloseTo(3, 2);
    splitShares(g, id);
    splitShares(g, id);
    const split = railStep(g, { type: 'endTurn' });
    // A split is a stock dividend: the certificates still say $100, so the rate pays on four times the shares.
    expect(split.companies[id]!.dividend).toBeCloseTo(3, 1);
    expect(split.companies[id]!.shares).toBe(half.companies[id]!.shares * 4);
  });
});
