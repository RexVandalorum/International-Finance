import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { billCount, billStage, buriedInCommittee, chairmanCost, chairmanOf, DISCHARGE, tally } from './billCount';
import { setEra } from './era';
import { federalMove, SESSION_MONTHS } from './federal';
import { membersMonth } from './members';
import { endTurn } from './month';
import { partiesMonth } from './parties';
import { CONGRESS } from './politics';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { billBefore, stateBills, stateBillsMonth, stateChairmanProblem, STATE_SESSION_MONTHS, type StateBill } from './stateBills';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const TRUNK = trunkLines1865.id;

function seated(scenario = TRUNK): RailGameState {
  setEra(scenario);
  const g = newRailGame(scenario, 3);
  g.cash = 5_000_000;
  partiesMonth(g, []);
  membersMonth(g);
  return g;
}

function withBill(g: RailGameState, body: string, over: Partial<StateBill> = {}): StateBill {
  const b: StateBill = { id: 'railTax', body, support: 0, monthsLeft: STATE_SESSION_MONTHS, ...over };
  stateBills(g).open = [b];
  return b;
}

/** Give the committee chairman of a state a temper. */
function chair(g: RailGameState, body: string, temper: 'venal' | 'ambitious' | 'principled') {
  const c = chairmanOf(g, body)!;
  (g.officeholders ??= {})[c.id] = { name: c.name, temper };
}

describe('the count', () => {
  it('goes through committee, floor and vote', () => {
    expect([6, 5, 4, 3, 2, 1].map((m) => billStage(m, STATE_SESSION_MONTHS))).toEqual(['committee', 'committee', 'floor', 'floor', 'floor', 'vote']);
    expect(billStage(SESSION_MONTHS, SESSION_MONTHS)).toBe('committee');
  });

  it('adds up to the house, follows the support, and settles as the vote nears', () => {
    const g = seated();
    for (const support of [-0.5, 0, 0.5]) {
      const early = billCount(g, 'Ohio', withBill(g, 'Ohio', { support }), -1, STATE_SESSION_MONTHS)!;
      const late = billCount(g, 'Ohio', withBill(g, 'Ohio', { support, monthsLeft: 1 }), -1, STATE_SESSION_MONTHS)!;
      expect(early.yes + early.no + early.open).toBe(early.of);
      expect(late.open).toBeLessThan(early.open);
      if (support) expect(Math.sign(late.yes - late.no)).toBe(Math.sign(support));
      // The lead the count shows is the lead the support gives, near enough.
      expect(Math.abs((late.yes - late.no) / late.of - support)).toBeLessThan(0.08);
    }
  });

  it('gives a tally that agrees with the result', () => {
    for (const x of [-1, -0.3, -0.001, 0, 0.001, 0.3, 1]) for (const of of [35, 100]) {
      const [a, n] = tally(of, x);
      expect(a + n).toBe(of);
      expect(a > n).toBe(x > 0);
    }
  });

  it('is for any house with elected members, and no other', () => {
    const g = seated('indiana-1840');
    expect(billCount(g, 'Indiana', withBill(g, 'Indiana'), -1, STATE_SESSION_MONTHS)!.of).toBe(150);
    const d = seated('germany-1844');
    expect(billCount(d, 'Baden', withBill(d, 'Baden'), -1, STATE_SESSION_MONTHS)).toBeNull();
    expect(stateChairmanProblem(d, 'Baden')).not.toBeNull();
    setEra(TRUNK);
  });
});

describe('moves land on members', () => {
  it('bring over a named member, who is then counted with you', () => {
    const g = seated();
    g.federal = { bills: [{ id: 'tariff', support: 0, monthsLeft: 5 }], passed: [], waiting: {} };
    // Find a night the dinners stay out of the papers.
    for (let s = 1; s < 50; s++) {
      const n = structuredClone(g);
      n.news = [];
      federalMove(n, 'tariff', 'dinners', 1, new Rng(s), n.news);
      if (n.news.some((x) => x.kind === 'scandal')) continue;
      const b = n.federal!.bills[0]!;
      const ids = Object.keys(b.swayed ?? {});
      expect(ids).toHaveLength(1);
      const m = billCount(n, CONGRESS, b, 1, SESSION_MONTHS)!.members.find((x) => x.member.id === ids[0])!;
      expect(m.vote).toBe('yes');
      expect(n.news.some((x) => x.text.includes(m.member.name))).toBe(true);
      return;
    }
    throw new Error('every dinner was exposed');
  });
});

describe('the committee chairman', () => {
  it('keeps a bill in committee when paid to, unless the house has the votes', () => {
    const g = seated();
    expect(buriedInCommittee(g, 'Ohio', withBill(g, 'Ohio', { chair: -1 }), -1)).toBe(true);
    expect(buriedInCommittee(g, 'Ohio', withBill(g, 'Ohio', { chair: -1, support: DISCHARGE + 0.1 }), -1)).toBe(false);
    expect(buriedInCommittee(g, 'Ohio', withBill(g, 'Ohio', { chair: 1, support: -0.9 }), -1)).toBe(false);
  });

  it('can be seen through the action, for his price, once and only in committee', () => {
    const g = seated();
    chair(g, 'Ohio', 'venal');
    withBill(g, 'Ohio');
    const n = railStep(g, { type: 'seeChairman', body: 'Ohio', side: -1 });
    expect(billBefore(n, 'Ohio')!.chairAsked).toBe(true);
    expect(g.cash - n.cash).toBeGreaterThanOrEqual(chairmanCost(g, 'Ohio'));
    expect(stateChairmanProblem(n, 'Ohio')).toMatch(/seen him/);
    withBill(g, 'Ohio', { monthsLeft: 4 });
    expect(stateChairmanProblem(g, 'Ohio')).toMatch(/out of committee/);
    withBill(g, 'Ohio');
    chair(g, 'Ohio', 'principled');
    expect(stateChairmanProblem(g, 'Ohio')).toMatch(/will not be seen/);
    expect(railStep(g, { type: 'seeChairman', body: 'Ohio', side: -1 })).toBe(g);
  });

  it('kills the bill at the end of the committee stage, with no vote', () => {
    const g = seated();
    withBill(g, 'Ohio', { monthsLeft: 5, chair: -1 });
    const news: RailGameState['news'] = [];
    stateBillsMonth(g, new Rng(1), news);
    expect(g.stateBills!.open.some((b) => b.body === 'Ohio')).toBe(false);
    expect(news.some((n) => n.text.includes('dies in committee'))).toBe(true);
    expect(g.stateBills!.waiting['Ohio:railTax']).toBeGreaterThan(0);
  });

  it('survives a save with a bill half way through', () => {
    setEra(TRUNK);
    const g = endTurn(newRailGame(TRUNK, 5));
    withBill(g, 'Ohio', { chair: -1, chairAsked: true, swayed: { 'Ohio#1': -1 } });
    expect(parseSave(stringifySave(g)).stateBills).toEqual(g.stateBills);
  });
});
