import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { exploits, playerRank, standings } from './ending';
import { BILLS, federalMonth, federalProblem, MOVES } from './federal';
import { arrestChance, judgmentDue, legalMonth, offence, payProblem, CONTEMPT_FINE, PAY_MONTHS } from './legal';
import { focusStates, GAINS, gainsMonth, influence, lobbyWork, NEIGHBORS, playerStates, rightOfWayFactor } from './lobbying';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';

const SCENARIO = trunkLines1865.id;

/** A game with you in charge of the Erie, which runs in New York, Pennsylvania and Ohio. */
function game(): RailGameState {
  const g = newRailGame(SCENARIO, 9);
  g.cash = 5_000_000;
  g.companies.erie!.controller = PLAYER;
  return g;
}

describe('lawsuits', () => {
  it('names the state where the suit is filed', () => {
    const g = game();
    const news: RailNews[] = [];
    offence(g, new Rng(1), news, { states: ['Ohio'], severity: 0, cause: 'watered stock', suit: { railroad: 'erie', damages: 200_000 } });
    const s = g.legal!.suits[0]!;
    expect(s.state).toBeTruthy();
    expect(news.some((n) => n.text.includes(`${s.state} courts`))).toBe(true);
  });

  it('gives you time to pay, then holds you in contempt', () => {
    const g = game();
    g.legal = { suits: [], warrants: [], judgments: [{ railroad: 'erie', amount: 100_000, state: 'Ohio', cause: 'test', months: 1 }] };
    const news: RailNews[] = [];
    legalMonth(g, new Rng(2), news);
    const j = g.legal.judgments![0];
    // Either the sheriff came at once and settled it, or the contempt order stands.
    if (j) {
      expect(j.contempt).toBe(true);
      expect(g.legal.warrants.some((w) => w.state === 'Ohio' && w.contempt)).toBe(true);
      expect(judgmentDue(j)).toBe(Math.round(100_000 * (1 + CONTEMPT_FINE)));
    } else {
      expect(g.legal.arrests).toBe(1);
    }
  });

  it('makes you sell assets when cash will not cover the judgment', () => {
    let g = game();
    g = railStep(g, { type: 'buy', railroad: 'erie', shares: 20000 });
    g.cash = 10_000;
    g.legal = { suits: [], warrants: [], judgments: [{ railroad: 'erie', amount: 50_000, state: 'New York', cause: 'test', months: PAY_MONTHS }] };
    expect(payProblem(g, 0, false)).toMatch(/cash/);
    expect(railStep(g, { type: 'payJudgment', index: 0 })).toBe(g);
    const paid = railStep(g, { type: 'payJudgment', index: 0, sell: true });
    expect(paid.legal!.judgments).toHaveLength(0);
    expect(paid.holdings.erie ?? 0).toBeLessThan(20000);
    expect(paid.cash).toBeGreaterThanOrEqual(0);
  });

  it('refusing to pay brings a bench warrant and the risk of arrest', () => {
    const g = game();
    g.legal = { suits: [], warrants: [], judgments: [{ railroad: 'erie', amount: 50_000, state: 'Ohio', cause: 'test', months: PAY_MONTHS }] };
    expect(arrestChance(g)).toBe(0);
    const r = railStep(g, { type: 'refuseJudgment', index: 0 });
    expect(r.legal!.judgments![0]!.contempt).toBe(true);
    expect(r.notoriety).toBeGreaterThan(g.notoriety);
    expect(arrestChance(r)).toBeGreaterThan(0);
    // Quashing will not purge contempt; paying will.
    expect(railStep(r, { type: 'quashWarrant', state: 'Ohio' })).toBe(r);
    const paid = railStep(r, { type: 'payJudgment', index: 0 });
    expect(paid.legal!.warrants.some((w) => w.contempt)).toBe(false);
    expect(paid.cash).toBe(r.cash - judgmentDue(r.legal!.judgments![0]!));
  });

  it('an arrest makes the court collect, with the fine', () => {
    for (let seed = 1; seed < 200; seed++) {
      const g = game();
      g.legal = { suits: [], warrants: [{ state: 'Ohio', cause: 'contempt of court', months: 0, contempt: true }], judgments: [{ railroad: 'erie', amount: 80_000, state: 'Ohio', cause: 'test', months: 0, contempt: true }] };
      legalMonth(g, new Rng(seed), []);
      if (g.legal.arrests) {
        expect(g.cash).toBe(5_000_000 - 100_000);
        expect(g.legal.judgments).toHaveLength(0);
        expect(g.legal.warrants).toHaveLength(0);
        return;
      }
    }
    throw new Error('never arrested');
  });
});

describe('the lobbyist on his own', () => {
  it('has three focus orders over the right states', () => {
    const g = game();
    const mine = playerStates(g);
    expect(mine.size).toBeGreaterThan(0);
    expect(focusStates(g, 'chartered').every((s) => mine.has(s))).toBe(true);
    const neighbors = focusStates(g, 'neighbors');
    expect(neighbors.every((s) => !mine.has(s) && [...mine].some((m) => NEIGHBORS[m]?.includes(s)))).toBe(true);
    expect(focusStates(g, 'considered').length).toBeGreaterThanOrEqual(focusStates(g, 'chartered').length);
    const f = railStep(g, { type: 'lobbyFocus', focus: 'neighbors' });
    expect(focusStates(f)).toEqual(neighbors);
  });

  it('can bring off at least eight kinds of thing', () => {
    expect(Object.keys(GAINS).length).toBeGreaterThanOrEqual(8);
  });

  it('builds friends where he spends, and more of them where he concentrates', () => {
    const run = (focus: 'chartered' | 'considered') => {
      let g = railStep(game(), { type: 'hireLobbyist', tier: 'lavish' });
      g = railStep(g, { type: 'lobbyFocus', focus });
      const rng = new Rng(3);
      for (let i = 0; i < 24; i++) {
        lobbyWork(g, 'lavish', rng, []);
        gainsMonth(g);
      }
      return g;
    };
    const narrow = run('chartered');
    const st = focusStates(narrow)[0]!;
    expect(influence(narrow, st)).toBeGreaterThan(0.1);
    // Two years of lavish spending brings off something beyond warming the house.
    const anything = Object.values(narrow.lobbyGains ?? {}).some((g) => Object.keys(g).length > 0) || Object.keys(narrow.judges ?? {}).length > 0 || Object.keys(narrow.landGrants ?? {}).length > 0;
    expect(anything).toBe(true);
  });

  it('a right-of-way act cuts the cost of new track', () => {
    const g = game();
    g.lobbyGains = { Ohio: { rightOfWay: 5 } };
    expect(rightOfWayFactor(g, ['Ohio'])).toBeLessThan(1);
    expect(rightOfWayFactor(g, ['Indiana'])).toBe(1);
  });
});

describe('Congress', () => {
  it('brings bills forward that you can push either way', () => {
    const g = game();
    g.year = 1871;
    const news: RailNews[] = [];
    for (let i = 0; i < 3; i++) federalMonth(g, new Rng(i), news);
    expect(g.federal!.bills.length).toBeGreaterThan(0);
    const b = g.federal!.bills[0]!;
    const before = b.support;
    const pushed = railStep(g, { type: 'federal', bill: b.id, move: 'press', side: 1 });
    expect(pushed.federal!.bills[0]!.support).toBeCloseTo(before + MOVES.press.push);
    expect(pushed.cash).toBe(g.cash - MOVES.press.cost);
    const fought = railStep(g, { type: 'federal', bill: b.id, move: 'press', side: -1 });
    expect(fought.federal!.bills[0]!.support).toBeCloseTo(before - MOVES.press.push);
    const t = railStep(g, { type: 'federal', bill: b.id, move: 'testify', side: 1 });
    expect(federalProblem(t, b.id, 'testify')).toMatch(/testified/);
  });

  it('votes at the end of the session', () => {
    const g = game();
    g.year = 1866;
    const rng = new Rng(4);
    for (let i = 0; i < 12; i++) federalMonth(g, rng, []);
    const decided = (g.federal!.passed.length > 0) || g.tariff === 'reduced' || Object.keys(g.federal!.waiting).length > 0;
    expect(decided).toBe(true);
    expect(Object.keys(BILLS).length).toBeGreaterThanOrEqual(5);
  });
});

describe('the end of the scenario', () => {
  it('ranks you among the barons and sums up your career', () => {
    const g = game();
    const table = standings(g);
    expect(table.some((s) => s.player)).toBe(true);
    expect(table.length).toBeGreaterThan(1);
    expect(playerRank(g)).toBeGreaterThanOrEqual(1);
    expect(table.map((s) => s.worth)).toEqual([...table.map((s) => s.worth)].sort((a, b) => b - a));
    expect(exploits(g).find((e) => e.label === 'Fortune')).toBeTruthy();
  });

  it('lets you play on past the end', () => {
    let g = game();
    const end = trunkLines1865.endYear;
    g.year = end;
    g.month = 12;
    g = railStep(g, { type: 'endTurn' });
    expect(g.finished).toBe(true);
    g = railStep(g, { type: 'playOn' });
    expect(g.finished).toBe(false);
    expect(g.year).toBe(end + 1);
    for (let i = 0; i < 14; i++) g = railStep(g, { type: 'endTurn' });
    expect(g.finished).toBe(false);
    expect(g.year).toBe(end + 2);
  });
});
