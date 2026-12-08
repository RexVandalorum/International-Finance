import { describe, expect, it } from 'vitest';
import { passConsents } from './stateBills';
import { BOARD_SEATS, boardOpen, inDisgrace, mergeTargets, motionProblem, yourSeats } from './board';
import { PLAYER } from './control';
import { safetyUpkeep, upkeepLevel, WAGE_SHARE, wageCostFactor, wageLevel, wagePressure, wreckFactor, type Executive } from './executives';
import { loanLimit, loanMonth, loanProblem, loanRoom } from './loans';
import { embezzleChance, officersMonth, RED_MONTHS, townAid } from './officers';
import { bankOffers, newRailGame, railNetWorth, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
const mine = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller === PLAYER)!;
const officer = (post: Executive['post'], temper: string, skill = 0.8): Executive => ({ name: 'Mr. Test', post, temper, skill, salary: 5000, patience: 3, hired: 0 });
/** The shareholders vote, so the board can take up business. */
const vote = (g: RailGameState, id: string) => railStep(g, { type: 'callVote', railroad: id });

function toMonth(g: RailGameState, month: number): RailGameState {
  let s = g;
  for (let i = 0; i < 12 && s.month !== month; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('officers', () => {
  it('lets a superintendent move the wage bill and the men\'s temper with it', () => {
    const g = start();
    const c = g.companies[mine(g)]!;
    expect(wageLevel(c)).toBe(0);
    c.execs = { superintendent: officer('superintendent', 'hard-driver') };
    c.wageLevel = -0.2;
    expect(wageCostFactor(c)).toBeCloseTo(1 - 0.2 * WAGE_SHARE);
    expect(wagePressure(c)).toBeGreaterThan(0.9);
    c.wageLevel = 0.2;
    expect(wageCostFactor(c)).toBeCloseTo(1 + 0.2 * WAGE_SHARE);
    expect(wagePressure(c)).toBe(0);
  });
  it('lets a chief engineer skimp on safety at the price of wrecks', () => {
    const g = start();
    const c = g.companies[mine(g)]!;
    c.execs = { engineer: officer('engineer', 'skimper') };
    c.safetyLevel = -0.2;
    c.upkeepLevel = -0.2;
    expect(upkeepLevel(c)).toBe(-0.2);
    expect(wreckFactor(c)).toBeCloseTo(1.5);
    expect(safetyUpkeep(c)).toBeLessThan(1);
  });
  it('keeps every officer level within a fifth of the usual over a year', () => {
    let g = start();
    const id = mine(g);
    // A dull hard-driver: an able one relents when the men are near striking.
    g.companies[id]!.execs = { superintendent: officer('superintendent', 'hard-driver', 0.55), engineer: officer('engineer', 'perfectionist') };
    for (let i = 0; i < 12; i++) {
      g = railStep(g, { type: 'endTurn' });
      const c = g.companies[id]!;
      for (const v of [c.wageLevel ?? 0, c.safetyLevel ?? 0]) expect(Math.abs(v)).toBeLessThanOrEqual(0.2);
      expect(Math.abs(c.upkeepLevel ?? 0)).toBeLessThanOrEqual(0.5);
    }
    expect(g.companies[id]!.wageLevel).toBeLessThan(0);
    expect(g.companies[id]!.upkeepLevel).toBeGreaterThan(0);
  });
  it('sends the treasurer to the bankers after more than three months in the red', () => {
    const g = start();
    const id = mine(g);
    const c = g.companies[id]!;
    c.execs = { treasurer: officer('treasurer', 'careful') };
    c.treasury = -200_000;
    c.redMonths = RED_MONTHS;
    expect(bankOffers(g, id, 300_000).some((o) => o.offer)).toBe(true);
    const news: RailNews[] = [];
    const bonds = c.bonds;
    officersMonth(g, news);
    expect(c.bonds).toBeGreaterThan(bonds);
    expect(c.treasury).toBeGreaterThan(0);
    expect(news.some((n) => n.kind === 'finance' && /goes to the bankers/.test(n.text))).toBe(true);
  });
  it('makes a sharp treasurer likelier to rob the safe than a careful one, and never you', () => {
    const g = start();
    const c = g.companies[mine(g)]!;
    c.treasury = 500_000;
    c.execs = { treasurer: officer('treasurer', 'sharp', 0.5) };
    const sharp = embezzleChance(c);
    c.execs = { treasurer: officer('treasurer', 'careful', 0.5) };
    expect(sharp).toBeGreaterThan(embezzleChance(c));
    c.execs = { treasurer: { ...officer('treasurer', 'sharp'), self: true } };
    expect(embezzleChance(c)).toBe(0);
  });
  it('scales town aid with the town', () => {
    expect(townAid(1_000)).toBe(20_000);
    expect(townAid(40_000)).toBe(80_000);
    expect(townAid(900_000)).toBe(250_000);
  });
});

describe('the board of directors', () => {
  it('gives you a majority where you hold the chair and opens only in the meeting month', () => {
    const g = start();
    const id = mine(g);
    expect(yourSeats(g, id)).toBeGreaterThanOrEqual(5);
    expect(yourSeats(g, id)).toBeLessThanOrEqual(BOARD_SEATS);
    const at = toMonth(g, g.companies[id]!.meetingMonth);
    expect(boardOpen(at, id)).toBe(true);
    const off = railStep(at, { type: 'endTurn' });
    expect(boardOpen(off, id)).toBe(false);
    expect(railStep(off, { type: 'boardMotion', railroad: id, motion: 'repudiate' })).toBe(off);
  });
  it('repudiates half the bonds once, shuts the bond market to the road and brings a suit', () => {
    const g0 = start();
    const id = mine(g0);
    const g = vote(toMonth(g0, g0.companies[id]!.meetingMonth), id);
    const c = g.companies[id]!;
    if (c.bonds < 10_000) { c.bonds = 1_000_000; c.bondInterest = 70_000; }
    const next = railStep(g, { type: 'boardMotion', railroad: id, motion: 'repudiate' });
    const n = next.companies[id]!;
    expect(n.bonds).toBeCloseTo(c.bonds / 2, -3);
    expect(n.bondInterest).toBeCloseTo(c.bondInterest / 2, -2);
    expect(inDisgrace(n, next.year)).toBe(true);
    expect(bankOffers(next, id, 100_000).every((o) => !o.offer)).toBe(true);
    expect(next.notoriety).toBeGreaterThan(g.notoriety);
    expect(next.legal?.suits.some((s) => s.railroad === id)).toBe(true);
    expect(motionProblem(next, id, 'repudiate')).toBeTruthy();
  });
  it('calls in bonds and pays a special dividend from spare cash', () => {
    const g0 = start();
    const id = mine(g0);
    const g = vote(toMonth(g0, g0.companies[id]!.meetingMonth), id);
    const c = g.companies[id]!;
    c.treasury = 2_000_000;
    c.bonds = Math.max(c.bonds, 1_000_000);
    c.bondInterest = Math.max(c.bondInterest, 70_000);
    const a = railStep(g, { type: 'boardMotion', railroad: id, motion: 'retireDebt' });
    expect(a.companies[id]!.bonds).toBeLessThan(c.bonds);
    expect(railStep(a, { type: 'boardMotion', railroad: id, motion: 'retireDebt' })).toBe(a);
    const b = railStep(a, { type: 'boardMotion', railroad: id, motion: 'dividend' });
    expect(b.cash).toBeGreaterThan(a.cash);
    expect(b.companies[id]!.treasury).toBeLessThan(a.companies[id]!.treasury);
  });
  it('seats a minority by cumulative voting and lets it move motions', () => {
    const g0 = start();
    const id = Object.keys(g0.companies).find((k) => g0.companies[k]!.controller !== PLAYER)!;
    const g = toMonth(g0, g0.companies[id]!.meetingMonth);
    const c = g.companies[id]!;
    g.holdings[id] = Math.round(c.shares * 0.3);
    g.cash += 100_000;
    expect(yourSeats(g, id)).toBe(0);
    expect(motionProblem(g, id, 'retireDebt')).toMatch(/vote/);
    const next = vote(railStep(g, { type: 'boardSlate', railroad: id }), id);
    expect(yourSeats(next, id)).toBeGreaterThanOrEqual(1);
    expect(yourSeats(next, id)).toBeLessThanOrEqual(4);
    expect(next.cash).toBeLessThan(g.cash);
    expect(railStep(next, { type: 'boardSlate', railroad: id })).toBe(next);
  });
  it('merges a connecting road you also run and plays on', () => {
    const g0 = start();
    const id = mine(g0);
    let g = vote(toMonth(g0, g0.companies[id]!.meetingMonth), id);
    const target = mergeTargets(g, id)[0]!;
    expect(target).toBeTruthy();
    g.companies[target]!.controller = PLAYER;
    const next = passConsents(railStep(g, { type: 'boardMotion', railroad: id, motion: 'merge', target }));
    expect(next.companies[target]).toBeUndefined();
    expect(next.merged?.[target]).toBe(id);
    // The meeting's minutes are the road's own news, so the takeover must be filed under the road.
    expect(next.news.slice(g.news.length).some((x) => x.railroad === id && x.text.includes('takes over'))).toBe(true);
    g = next;
    for (let i = 0; i < 14; i++) g = railStep(g, { type: 'endTurn' });
    expect(Number.isFinite(railNetWorth(g))).toBe(true);
  });
});

describe('personal loans', () => {
  it('lends against shares and possessions, and counts against your fortune', () => {
    const g = start();
    const room = loanRoom(g);
    expect(room).toBeGreaterThan(0);
    expect(loanProblem(g, room + 50_000)).toBeTruthy();
    const worth = railNetWorth(g);
    const next = railStep(g, { type: 'takeLoan', amount: room });
    expect(next.cash).toBe(g.cash + room);
    expect(railNetWorth(next)).toBeCloseTo(worth);
    expect(loanRoom(next)).toBe(0);
    const paid = railStep(next, { type: 'repayLoan', amount: room });
    expect(paid.personalLoan).toBeUndefined();
  });
  it('charges interest and sells you up when the security shrinks', () => {
    const g = railStep(start(), { type: 'takeLoan', amount: loanRoom(start()) });
    const cash = g.cash;
    const news: RailNews[] = [];
    loanMonth(g, news);
    expect(g.cash).toBeLessThan(cash);
    expect(news).toHaveLength(0);
    g.cash = 0;
    const before = g.personalLoan ?? 0;
    for (const c of Object.values(g.companies)) c.price *= 0.4;
    loanMonth(g, news);
    expect(news.some((n) => /calls your loan/.test(n.text))).toBe(true);
    // Either the loan now fits what is left, or everything has gone to pay it.
    const left = g.personalLoan ?? 0;
    expect(left).toBeLessThan(before);
    expect(left <= loanLimit(g) + 1 || Object.keys(g.holdings).length === 0).toBe(true);
  });
});

describe('a merger with a road you do not run', () => {
  it('folds a rival road in for shares and plays on for two years', async () => {
    const { absorb } = await import('./merger');
    let g = start();
    const id = mine(g);
    for (const target of mergeTargets(g, id).filter((t) => g.companies[t]!.controller !== PLAYER).slice(0, 2)) {
      const stake = Object.entries(g.companies[target]!.stakes)[0];
      absorb(g, id, target, 'shares', g.news);
      expect(g.companies[target]).toBeUndefined();
      if (stake) expect(g.companies[id]!.stakes[stake[0]]).toBeGreaterThan(0);
    }
    for (let i = 0; i < 24; i++) g = railStep(g, { type: 'endTurn' });
    expect(Number.isFinite(railNetWorth(g))).toBe(true);
    expect(g.companies[id]).toBeTruthy();
  });
});
