import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { averageCost, earningsPerShare, recordDeal, fairPrice, newRailGame, NO_DIVIDEND_DISCOUNT, railNetWorth, railStep, trailing, type RailGameState } from './railGame';
import { DIVIDEND_CAP, SCRIP_EPS, scripHalf, scripRatio, splitWords, stockDividend } from './scrip';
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

  it('keeps what you paid over the larger number of shares, so the gain does not turn into a loss', () => {
    const g = fresh();
    const c = g.companies.erie!;
    c.price = 100;
    g.holdings.erie = 1000;
    recordDeal(g, { side: 'buy', id: 'erie', qty: 1000, amount: 100_000 });
    c.price = 160;
    stockDividend(g, 'erie', 1.6);
    expect(g.holdings.erie).toBe(1600);
    expect(averageCost(g, 'erie')).toBeCloseTo(62.5, 6);
    // Still a 60% gain on the price, as it was before the split.
    expect(c.price / averageCost(g, 'erie')! - 1).toBeCloseTo(0.6, 2);
  });

  it('follows a short and the orders on the book', () => {
    const g = fresh();
    g.railShorts = { erie: { shares: 500, proceeds: 50_000, deposit: 25_000 } };
    g.orders = [{ market: 'rail', asset: 'erie', qty: 100, limit: 80 } as NonNullable<RailGameState['orders']>[number]];
    stockDividend(g, 'erie', 1.6);
    expect(g.railShorts.erie!.shares).toBe(800);
    expect(g.orders[0]!.qty).toBe(160);
    expect(g.orders[0]!.limit).toBeCloseTo(50, 6);
  });

  it('names the split in plain numbers', () => {
    expect(splitWords(1.6)).toBe('eight for five');
    expect(splitWords(1.5)).toBe('three for two');
    expect(splitWords(2)).toBe('two for one');
    expect(splitWords(1.2)).toBe('six for five');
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
    expect(news.some((x) => x.railroad === 'erie' && /splits its stock/.test(x.text))).toBe(true);

    const m = mine.companies.erie!;
    m.controller = PLAYER;
    m.dividend = DIVIDEND_CAP + 4;
    mine.month = 12;
    const before = { shares: m.shares, notoriety: mine.notoriety };
    const said: RailGameState['news'] = [];
    scripHalf(mine, said);
    expect(m.shares).toBe(before.shares);
    expect(mine.notoriety).toBeGreaterThan(before.notoriety);
    expect(said.some((x) => /per cent on its stock/.test(x.text))).toBe(true);
  });
});

describe('weak roads', () => {
  it('a share that pays nothing is marked down against one that pays', () => {
    const g = fresh();
    const c = structuredClone(g.companies.pennsylvania!);
    const paying = fairPrice(c, 1);
    c.dividend = 0;
    expect(fairPrice(c, 1)).toBeCloseTo(paying * NO_DIVIDEND_DISCOUNT, 5);
  });

  it('boards whose bondholders take most of the earnings pass the dividend', () => {
    let g = fresh();
    for (let m = 0; m < 12; m++) g = railStep(g, { type: 'endTurn' });
    const boards = Object.values(g.companies).filter((c) => c.controller !== PLAYER && c.receivership === 0);
    const cover = (c: (typeof boards)[number]) => { const t = trailing(c.results, 6); return t.interest > 0 ? (t.net + t.interest) / t.interest : 99; };
    const thin = boards.filter((c) => cover(c) < 1.5);
    expect(thin.length).toBeGreaterThan(3);
    for (const c of thin) expect(c.dividend).toBe(0);
    const passing = boards.filter((c) => c.dividend === 0).length / boards.length;
    expect(passing).toBeGreaterThan(0.12);
    expect(passing).toBeLessThan(0.45);
  });
});
