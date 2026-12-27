import { possessionsValue } from './personal';
import { describe, expect, it } from 'vitest';
import {
  BACKGROUND_IDS, BACKGROUNDS, backersDue, backgroundMonth, buyOutProblem, CLERK_CREDIT, CLERK_DEBT, MISSED_LIMIT, PROFITEER_FLOOR, PROFITEER_START, RECALL, SCANDAL, TRUST_INCOME,
  type BackgroundId,
} from './backgrounds';
import { loanLimit, loanMonth, loanProblem, loanRate } from './loans';
import { upkeep } from './personal';
import { newRailGame, railNetWorth, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { bondTrait, lobbyTrait, runningTrait } from './traits';

const start = (background?: BackgroundId, seed = 1) => structuredClone(newRailGame(trunkLines1865.id, seed, { name: 'Josiah Harkness', background })) as RailGameState;

describe('backgrounds', () => {
  it('start each man with his own money, and count backers\' capital against his fortune', () => {
    for (const id of BACKGROUND_IDS) {
      const g = start(id);
      const b = BACKGROUNDS[id];
      expect(g.player!.background).toBe(id);
      expect(g.cash).toBe(b.cash);
      expect(railNetWorth(g)).toBeCloseTo(b.cash + possessionsValue(g) - (b.backed ?? 0) - (id === 'clerk' ? CLERK_DEBT : 0), 6);
      expect(g.worthHistory[0]).toBeCloseTo(railNetWorth(g), 6);
      expect(g.news[0]!.text).toContain(b.label.toLowerCase());
    }
    // No background, as in older saves, is the plain start.
    const plain = start();
    expect(plain.player!.background).toBeUndefined();
    expect(plain.cash).toBe(trunkLines1865.startingCash);
    expect(plain.backers).toBeUndefined();
  }, 60_000);

  it('do not apply to a baron of history', () => {
    const g = newRailGame(trunkLines1865.id, 1, { baron: 'vanderbilt', background: 'clerk' });
    expect(g.player!.background).toBeUndefined();
  });

  it('give each his edge', () => {
    const plain = start();
    expect(runningTrait(start('clerk'))).toBeLessThan(runningTrait(plain));
    expect(bondTrait(start('foreign'))).toBeLessThan(bondTrait(plain));
    expect(lobbyTrait(start('profiteer'))).toBeGreaterThan(lobbyTrait(plain));
    expect(lobbyTrait(start('foreign'))).toBeLessThan(lobbyTrait(plain));
    expect(loanRate(start('heir'))).toBeLessThan(loanRate(plain));
    expect(loanRate(start('speculator'))).toBeGreaterThan(loanRate(plain));
    expect(start('heir').personal!.standing).toBe(30);
    expect(start('profiteer').notoriety).toBe(PROFITEER_START);

    // The speculator buys and sells half a point better.
    const buy = (g: RailGameState) => g.cash - railStep(g, { type: 'buy', railroad: 'erie', shares: 1000 }).cash;
    const spec = start('speculator');
    const other = start('profiteer');
    expect(buy(spec)).toBeLessThan(buy(other) * 0.996);

    // The clerk's household costs half.
    const clerk = start('clerk');
    clerk.personal!.owned.mansion = true;
    plain.personal!.owned.mansion = true;
    expect(upkeep(clerk)).toBeCloseTo(upkeep(plain) / 2, 6);
  });

  it('lends more to the heir, less to the speculator, and nothing to the clerk until he is known', () => {
    const with500 = (id?: BackgroundId) => {
      const g = start(id);
      g.holdings['ny-central'] = 5000;
      return g;
    };
    expect(loanLimit(with500('heir'))).toBeGreaterThan(loanLimit(with500()));
    expect(loanLimit(with500('speculator'))).toBeLessThan(loanLimit(with500()));
    const clerk = with500('clerk');
    expect(railNetWorth(clerk)).toBeGreaterThan(CLERK_CREDIT);
    expect(loanProblem(clerk, 10_000)).toBeNull();
    const poor = start('clerk');
    expect(loanProblem(poor, 10_000)).toMatch(/No banker knows your name/);
    // His old employer does not call what he lent.
    const news: RailNews[] = [];
    loanMonth(poor, news);
    expect(poor.personalLoan).toBe(CLERK_DEBT);
    expect(news.length).toBe(0);
  });

  it('pays the heir his trust until his name is in the papers', () => {
    const g = start('heir');
    const news: RailNews[] = [];
    const cash = g.cash;
    backgroundMonth(g, news);
    expect(g.cash).toBe(cash + TRUST_INCOME);
    g.notoriety = SCANDAL + 5;
    backgroundMonth(g, news);
    backgroundMonth(g, news);
    expect(g.cash).toBe(cash + TRUST_INCOME);
    expect(news.filter((n) => /Your mother has read the papers/.test(n.text)).length).toBe(1);
    g.notoriety = 0;
    backgroundMonth(g, news);
    expect(g.cash).toBe(cash + 2 * TRUST_INCOME);
    g.notoriety = 65;
    backgroundMonth(g, news);
    expect(g.personal!.base).toBe(0);
  });

  it('takes the backers\' return each quarter, and calls the capital after two missed', () => {
    const g = start('consortium');
    const news: RailNews[] = [];
    const due = backersDue(g);
    expect(due).toBeCloseTo((3_600_000 * 0.07) / 4, 6);
    g.month = 2;
    backgroundMonth(g, news);
    expect(g.cash).toBe(4_000_000);
    g.month = 3;
    backgroundMonth(g, news);
    expect(g.cash).toBeCloseTo(4_000_000 - due, 6);

    // Everything is in shares when the quarter comes round.
    g.holdings['ny-central'] = 30_000;
    g.cash = 100;
    backgroundMonth(g, news);
    expect(g.backers!.missed).toBe(1);
    expect(news.some((n) => /one more missed payment/.test(n.text))).toBe(true);
    for (let i = 1; i < MISSED_LIMIT; i++) backgroundMonth(g, news);
    expect(g.backers).toBeUndefined();
    expect(news.some((n) => /calls in the capital/.test(n.text))).toBe(true);
    expect(g.holdings['ny-central'] ?? 0).toBeLessThan(30_000);
    expect(g.cash).toBeGreaterThanOrEqual(0);
  });

  it('lets you pay the backers off and be your own man', () => {
    const g = start('consortium');
    expect(buyOutProblem(g)).toBeNull();
    const worth = railNetWorth(g);
    const free = railStep(g, { type: 'buyOutBackers' });
    expect(free.backers).toBeUndefined();
    expect(free.cash).toBe(400_000);
    expect(railNetWorth(free)).toBeCloseTo(worth, 6);
    expect(railStep(free, { type: 'buyOutBackers' })).toBe(free);
    const short = start('foreign');
    short.cash = 1000;
    expect(buyOutProblem(short)).toMatch(/You need/);
  });

  it('has the London house call its money home over a scandal', () => {
    const g = start('foreign');
    const news: RailNews[] = [];
    g.month = 1;
    g.notoriety = SCANDAL + 2;
    backgroundMonth(g, news);
    expect(news.some((n) => /uneasy/.test(n.text))).toBe(true);
    expect(g.backers).toBeDefined();
    g.notoriety = RECALL + 1;
    backgroundMonth(g, news);
    expect(g.backers).toBeUndefined();
    expect(g.cash).toBeCloseTo(300_000, 6);
  });

  it('never lets the profiteer\'s name come quite clean', () => {
    let g = start('profiteer');
    for (let i = 0; i < 36; i++) g = railStep(g, { type: 'endTurn' });
    expect(g.notoriety).toBeGreaterThanOrEqual(PROFITEER_FLOOR);
    expect(g.notoriety).toBeLessThan(PROFITEER_START);
  }, 120000);

  it('plays a consortium agent through three years without trouble if he pays', () => {
    let g = start('consortium', 3);
    for (let i = 0; i < 36; i++) g = railStep(g, { type: 'endTurn' });
    expect(g.backers).toBeDefined();
    expect(g.backers!.missed).toBe(0);
    expect(g.cash).toBeLessThan(4_000_000 - 11 * backersDue(g));
  }, 120000);
});
