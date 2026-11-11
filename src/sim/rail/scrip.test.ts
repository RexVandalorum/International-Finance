import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { earningsPerShare, newRailGame, railNetWorth, type RailGameState } from './railGame';
import { DIVIDEND_CAP, SCRIP_EPS, scripHalf, scripRatio, stockDividend } from './scrip';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

describe('stock dividends', () => {
  it('opens the game with no road earning far over ten dollars a share, and none far over par', () => {
    const g = fresh();
    for (const c of Object.values(g.companies)) {
      expect(earningsPerShare(c)).toBeLessThan(SCRIP_EPS);
      expect(c.price).toBeLessThan(160);
    }
  });

  it('gives every holder more shares and leaves him no richer or poorer', () => {
    const g = fresh();
    const c = g.companies.erie!;
    g.holdings.erie = 1000;
    const worth = railNetWorth(g);
    const cap = c.shares * c.price;
    const stakes = { ...c.stakes };
    stockDividend(g, 'erie', 1.5);
    expect(g.holdings.erie).toBe(1500);
    for (const [who, n] of Object.entries(stakes)) expect(c.stakes[who]).toBe(Math.round(n * 1.5));
    expect(c.shares * c.price).toBeGreaterThan(cap * 0.98);
    expect(c.shares * c.price).toBeLessThan(cap * 1.02);
    expect(Math.abs(railNetWorth(g) - worth)).toBeLessThan(worth * 0.01);
  });

  it('sizes the dividend to the earnings', () => {
    expect(scripRatio(9)).toBe(1);
    expect(scripRatio(18)).toBe(2);
    expect(scripRatio(60)).toBe(3);
  });

  it('is declared by a board you do not run when earnings are fat, but not by yours, which is watched instead', () => {
    const g = fresh();
    const c = g.companies.erie!;
    const fatten = () => { c.shares = Math.round(c.shares / 4); c.results = c.results.map((r) => ({ ...r, net: Math.abs(r.net) + 100_000 })); };
    fatten();
    expect(earningsPerShare(c)).toBeGreaterThan(SCRIP_EPS);
    const mine = structuredClone(g);
    const shares = c.shares;
    const news: RailGameState['news'] = [];
    scripHalf(g, news);
    expect(c.shares).toBeGreaterThan(shares);
    expect(earningsPerShare(c)).toBeLessThan(SCRIP_EPS);
    expect(news.some((x) => x.railroad === 'erie' && /stock dividend/.test(x.text))).toBe(true);

    const m = mine.companies.erie!;
    m.controller = PLAYER;
    m.dividend = DIVIDEND_CAP + 4;
    mine.month = 12;
    const before = { shares: m.shares, notoriety: mine.notoriety };
    const said: RailGameState['news'] = [];
    scripHalf(mine, said);
    expect(m.shares).toBe(before.shares);
    expect(mine.notoriety).toBeGreaterThan(before.notoriety);
    expect(said.some((x) => /ten per cent/.test(x.text))).toBe(true);
  });
});
