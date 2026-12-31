import { describe, expect, it } from 'vitest';
import { booksOf } from './bankBooks';
import { baronPursesMonth, baronShares, baronShortEquity, billsOf } from './baronPurse';
import { baronWorth } from './ending';
import { baronDividend } from './baronInterests';
import { purseFor } from './purse';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { baronActive, depart } from './rivals';
import { parseSave, stringifySave } from './saveGame';

const TRUNK = 'trunk-lines-1865';
const man = (g: RailGameState, id: string) => worldOf(g).scenario.barons.find((b) => b.id === id)!;
const month = (g: RailGameState): RailNews[] => {
  const news: RailNews[] = [];
  baronPursesMonth(g, news, (b) => depart(g, worldOf(g).scenario, b, true));
  return news;
};
const game = () => structuredClone(newRailGame(TRUNK, 1));

describe('the rivals at their brokers', () => {
  it('counts a loan against a man\'s worth, and charges him interest and a house', () => {
    const g = game();
    const before = baronWorth(g, 'vanderbilt');
    purseFor(g, 'vanderbilt').loan = 1_000_000;
    expect(baronWorth(g, 'vanderbilt')).toBe(before - 1_000_000);
    g.baronCash.vanderbilt = 0;
    delete g.baronPurse;
    g.baronCash.forbes = 1_000_000;
    month(g);
    expect(g.baronCash.forbes).toBeLessThan(1_000_000);
  });

  it('opens Lockwood\'s account in debt', () => {
    const g = game();
    month(g);
    expect(g.baronPurse!.lockwood!.loan).toBeGreaterThan(500_000);
    expect(g.baronPurse!.forbes!.loan).toBe(0);
  });

  it('calls a man whose shares have fallen, and sells him out at the market', () => {
    const g = game();
    month(g);
    g.baronCash.thomson = 0;
    const held = baronShares(g, 'thomson');
    g.baronPurse!.thomson!.loan = held * 0.95;
    const price = g.companies.pennsylvania!.price;
    const news = month(g);
    expect(news.some((n) => n.barons?.includes('thomson') && /margin call/.test(n.text))).toBe(true);
    expect(g.companies.pennsylvania!.price).toBeLessThan(price);
    expect(baronShares(g, 'thomson')).toBeLessThan(held);
    expect(g.baronPurse!.thomson!.loan).toBeLessThanOrEqual(baronShares(g, 'thomson') * 0.81);
  });

  it('ruins a man who owes more than everything he has', () => {
    const g = game();
    month(g);
    g.baronCash.garrett = 0;
    g.baronPurse!.garrett!.loan = baronShares(g, 'garrett') * 3;
    const news = month(g);
    expect(news.some((n) => /John W. Garrett is ruined/.test(n.text))).toBe(true);
    expect(baronActive(g, man(g, 'garrett'))).toBe(false);
    expect(Object.values(g.companies).some((c) => c.controller === 'garrett' || c.stakes.garrett)).toBe(false);
  });

  it('ruins Lockwood in 1869 only if his books are bad', () => {
    for (const bad of [true, false]) {
      const g = game();
      month(g);
      Object.assign(g, { year: 1869, month: 10 });
      g.baronCash.lockwood = bad ? 10_000 : 3_000_000;
      const news = month(g);
      expect(!!g.baronPurse!.lockwood!.stays).toBe(!bad);
      expect(news.some((n) => /doors open/.test(n.text))).toBe(!bad);
      g.month = 11;
      expect(baronActive(g, man(g, 'lockwood'))).toBe(!bad);
      Object.assign(g, { year: 1872, month: 3 });
      expect(baronActive(g, man(g, 'lockwood'))).toBe(false);
    }
  });

  it('closes a short that has run against a bear', () => {
    const g = game();
    month(g);
    const price = g.companies.erie!.price;
    purseFor(g, 'drew').short = { road: 'erie', shares: 10_000, proceeds: price * 5_000, deposit: price * 2_500, since: g.year * 12 };
    expect(baronShortEquity(g, 'drew')).toBeLessThan(0);
    const news = month(g);
    expect(news.some((n) => /buys him in/.test(n.text))).toBe(true);
    expect(g.baronPurse!.drew!.short).toBeUndefined();
  });

  it('ruins a banker with his bank, on whatever map he is', () => {
    const men: [scenario: string, who: string, year: number, month: number, house: string | null][] = [
      ['pacific-race-1864', 'cooke', 1873, 9, 'cooke'], ['railway-interest-1848', 'peto', 1866, 5, 'overend'], ['japan-1881', 'matsumoto', 1904, 6, 'jp-130'], ['indiana-1840', 'hartpence', 1857, 11, 'ohio-life'], ['germany-1844', 'strousberg', 1875, 10, null],
    ];
    for (const [scenario, who, year, m, house] of men) {
      const start = newRailGame(scenario, 1);
      for (const bad of [true, false]) {
        const g = structuredClone(start);
        Object.assign(g, { year, month: m - 1 });
        g.bankBooks = structuredClone(booksOf(g));
        month(g);
        g.month = m;
        // The man himself could pay everybody, and it does not help him if his bank cannot.
        g.baronCash[who] = house || !bad ? 3_000_000 : 100;
        const b = house && g.bankBooks.houses[house]!;
        if (b) delete b.shut;
        if (b && bad) b.shut = { at: year * 12 + m - 1, pays: 0.5 };
        const news = month(g);
        expect(!!g.baronPurse![who]!.stays, `${who} ${bad}`).toBe(!bad);
        expect(news.some((n) => n.text === man(g, who).broke!.spared), who).toBe(!bad);
        g.month = m + 1;
        expect(baronActive(g, man(g, who)), who).toBe(!bad);
      }
    }
  }, 60_000);

  it('lets each man live in his own style, and no grander than his fortune', () => {
    const g = game();
    g.baronCash.fisk = g.baronCash.forbes = 0;
    baronDividend(g, 'fisk', 100);
    baronDividend(g, 'forbes', 100);
    expect(g.baronCash.fisk).toBeLessThan(g.baronCash.forbes!);
    // A Hoosier with a hundred thousand dollars does not keep house like the Commodore.
    const west = structuredClone(newRailGame('indiana-1840', 1));
    const poor = worldOf(west).scenario.barons.find((b) => b.aims && baronActive(west, b))!;
    expect(billsOf(west, poor)).toBeLessThan(billsOf(g, man(g, 'forbes')) / 4);
  });

  it('keeps the accounts through a save', () => {
    const g = railStep(newRailGame(TRUNK, 1), { type: 'endTurn' });
    expect(g.baronPurse?.lockwood?.loan).toBeGreaterThan(0);
    expect(parseSave(stringifySave(g)).baronPurse).toEqual(g.baronPurse);
  });
});
