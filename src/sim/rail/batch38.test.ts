import { describe, expect, it } from 'vitest';
import { homeCost, homeOf, startingHome } from './personal';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { anyAssets, checkRuin, overdraftLoan, overdrawn } from './shortfall';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

describe('an overdrawn account', () => {
  it('is overdrawn below nothing, and the banker offers a note to cover it', () => {
    const g = fresh();
    g.holdings = { erie: 20_000 };
    g.cash = -25_000;
    expect(overdrawn(g)).toBe(true);
    const n = overdraftLoan(g);
    expect(n).toBeGreaterThanOrEqual(25_000);
    const after = railStep(g, { type: 'takeLoan', amount: n });
    expect(overdrawn(after)).toBe(false);
  });

  it('a sale squares the account', () => {
    const g = fresh();
    g.holdings = { erie: 20_000 };
    g.cash = -5_000;
    const after = railStep(g, { type: 'sell', railroad: 'erie', shares: 1_000 });
    expect(after.cash).toBeGreaterThan(0);
    expect(after.finished).toBe(false);
  });

  it('ends the game when there is nothing to sell and no loan', () => {
    const g = fresh();
    g.holdings = {};
    if (g.personal) g.personal.owned = {};
    g.cash = -5_000;
    expect(anyAssets(g)).toBe(false);
    const news: RailGameState['news'] = [];
    checkRuin(g, news);
    expect(g.ruined).toBe(true);
    expect(g.finished).toBe(true);
    expect(news.some((x) => /bankrupt/.test(x.text))).toBe(true);
  });

  it('leaves a man with something to sell in the game', () => {
    const g = fresh();
    g.holdings = { erie: 100 };
    g.cash = -5_000;
    checkRuin(g, []);
    expect(g.finished).toBe(false);
  });
});

describe('a home', () => {
  it('starts with one he can keep up, moves by selling the old, and falls back on rooms', () => {
    const g = fresh();
    expect(homeOf(g.personal!)).toBe(startingHome(g.cash));
    expect(startingHome(50_000)).toBe('rooms');
    expect(startingHome(10_000_000)).toBe('mansion');
    g.cash = 1_000_000;
    g.personal!.owned = { townhouse: true };
    const moved = railStep(g, { type: 'buyItem', item: 'mansion' });
    expect(homeOf(moved.personal!)).toBe('mansion');
    expect(moved.personal!.owned.townhouse).toBeUndefined();
    expect(moved.cash).toBe(g.cash - homeCost(g, 'mansion'));
    const sold = railStep(moved, { type: 'sellItem', item: 'mansion' });
    expect(homeOf(sold.personal!)).toBe('rooms');
    expect(sold.personal!.owned.rooms).toBe(true);
  });
});
