import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { budgetsMonth, gapOf, goBroke, isBroke, noteStateAid, OLD_DEFAULTS, strainIn, treasuryWord } from './budgets';
import { blocRail, blocsVote, blocTimesMonth, feelCauses, feelOnMood } from './blocTimes';
import { blocShares } from './blocs';
import { lend, lendingMonth } from './lending';
import { membersMonth, memberLean, membersOf } from './members';
import { partiesMonth } from './parties';
import { AID_ACT_MONTHS, aidActPerMile, aidActPays, aidFor, roadStates } from './politics';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { billApplies, billBefore } from './stateBills';
import { taxRollsMonth } from './taxRolls';

const base = (() => {
  let g = newRailGame('trunk-lines-1865', 5);
  g = railStep(g, { type: 'endTurn' });
  partiesMonth(g, []);
  membersMonth(g);
  return g;
})();
const fresh = (): RailGameState => structuredClone(base);
/** Runs the books to the end of so many Decembers. */
function years(g: RailGameState, n: number, each?: (g: RailGameState) => void): RailNews[] {
  const news: RailNews[] = [];
  for (let i = 0; i < n * 12; i++) {
    each?.(g);
    if (g.month === 12) taxRollsMonth(g);
    budgetsMonth(g, news);
    if (++g.month > 12) { g.month = 1; g.year += 1; }
  }
  return news;
}
/** Give the player a road through Ohio. */
function owner(g: RailGameState): RailGameState {
  const id = Object.keys(g.companies).find((r) => roadStates(g, r).includes('Ohio'))!;
  g.companies[id]!.controller = 'player';
  return g;
}

describe('the state books', () => {
  it('open in balance, with the debts of the war and Virginia not paying', () => {
    const g = fresh();
    expect(g.budgets!['New York']!.debt).toBe(51_000_000);
    for (const [st, b] of Object.entries(g.budgets!)) {
      expect(gapOf(b.last!), st).toBeGreaterThanOrEqual(-1);
      expect(b.levy, st).toBeLessThan(0.012);
    }
    expect(isBroke(g, 'Virginia')).toBe(true);
    expect(g.budgets!.Congress).toBeUndefined();
    expect(newRailGame('ny-central-1853', 5).budgets).toBeUndefined();
  });

  it('pay the debt down in good years, and run short when money is tight', () => {
    const g = fresh();
    const debt = g.budgets!.Ohio!.debt;
    years(g, 2);
    expect(g.budgets!.Ohio!.debt).toBeLessThan(debt);
    const levy = g.budgets!.Ohio!.levy;
    const was = g.budgets!.Ohio!.debt;
    years(g, 1, (s) => { s.creditCrunch = 5; });
    expect(g.budgets!.Ohio!.short).toBe(1);
    expect(g.budgets!.Ohio!.debt).toBeGreaterThan(was);
    expect(g.budgets!.Ohio!.levy).toBeGreaterThan(levy);
  });

  it('take in the railroad tax and pay out the aid act', () => {
    const g = fresh();
    g.stateLaws = { Ohio: { railTax: -1 } };
    const after = railStep(g, { type: 'endTurn' });
    expect(after.budgets!.Ohio!.rail).toBeGreaterThan(5_000);
    g.aidActs = { Ohio: AID_ACT_MONTHS };
    noteStateAid(g, 'columbus', 'cincinnati', 100);
    expect(g.budgets!.Ohio!.aid).toBe(aidActPerMile(g) * 100);
  });

  it('bring a treasurer\'s tax bill after a short year where you run, unless the state owes you the money', () => {
    const asked = (loan: number) => {
      let n = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const g = owner(fresh());
        g.seed = seed;
        if (loan) g.loansOut = [{ id: 1, kind: 'government', borrower: 'Ohio', principal: loan, rate: 0.06, months: 60, made: { year: 1865, month: 1 }, earned: 0 }];
        const news = years(g, 1, (s) => { s.creditCrunch = 5; });
        if (billBefore(g, 'Ohio')?.id === 'railTax' && news.some((x) => x.text.includes('The treasurer says'))) n++;
      }
      return n;
    };
    expect(asked(0)).toBeGreaterThan(5);
    expect(asked(5_000_000)).toBe(0);
  });

  it('end an aid act after two short years, and at last stop paying', () => {
    const g = fresh();
    g.aidActs = { Indiana: AID_ACT_MONTHS };
    const spend = (s: RailGameState) => { s.budgets!.Indiana!.aid = 1_500_000; };
    const news = years(g, 2, spend);
    expect(g.aidActs!.Indiana).toBeUndefined();
    expect(news.some((n) => n.text.startsWith('Indiana has run short two years'))).toBe(true);
    expect(treasuryWord(g, 'Indiana')).not.toBe('sound');
    // A light debt can be carried through bad years, and a heavy one cannot.
    const light = years(JSON.parse(JSON.stringify(g)) as RailGameState, 12, (s) => { if (!isBroke(s, 'Indiana')) spend(s); });
    expect(light.some((n) => n.text.startsWith('Indiana cannot pay the interest'))).toBe(false);
    g.budgets!.Indiana!.debt = 40_000_000;
    const more = years(g, 20, (s) => { if (!isBroke(s, 'Indiana')) spend(s); });
    expect(more.some((n) => n.text.startsWith('Indiana cannot pay the interest'))).toBe(true);
    expect(more.some((n) => n.text.startsWith('Indiana settles'))).toBe(true);
  });

  it('a broke state pays no aid, hears no aid bill and fails its lenders until it settles', () => {
    const g = fresh();
    g.legislatures.Ohio!.mood = 0.5;
    g.aidActs = { Ohio: AID_ACT_MONTHS };
    const aid = aidFor(g, 'columbus', 'cleveland', 100);
    expect(aid).toBeGreaterThan(0);
    g.cash = 1_000_000;
    g.loanRequests = [{ id: 1, kind: 'government', borrower: 'Ohio', amount: 100_000, rate: 0.06, years: 5, months: 3, why: 'x' }];
    lend(g, 1, 100_000, []);
    goBroke(g, 'Ohio', 12);
    expect(strainIn(g, 'Ohio')).toBe(1);
    expect(aidActPays(g, 'Ohio')).toBe(false);
    expect(aidFor(g, 'columbus', 'cleveland', 100)).toBe(0);
    expect(billApplies(g, 'Ohio', 'aidAct')).toBe(false);
    lendingMonth(g, new Rng(1), []);
    expect(g.loansOut).toEqual([]);
    const debt = g.budgets!.Ohio!.debt;
    years(g, 1);
    budgetsMonth(g, []);
    expect(isBroke(g, 'Ohio')).toBe(false);
    expect(g.budgets!.Ohio!.debt).toBeLessThan(debt * 0.7);
  });

  it('are kept in a save, and an old save opens them', () => {
    const g = fresh();
    blocTimesMonth(g);
    g.blocSeats = { Ohio: { farm: 1.2 } };
    const h = parseSave(stringifySave(g));
    expect(h.budgets).toEqual(g.budgets);
    expect([h.broke, h.blocFeel, h.blocSeats]).toEqual([g.broke, g.blocFeel, g.blocSeats]);
    delete g.budgets;
    const old = parseSave(stringifySave(g));
    budgetsMonth(old, []);
    expect(old.budgets!.Ohio!.debt).toBeGreaterThan(0);
  });
});

describe('the defaults of 1841 and 1842', () => {
  const run = (seed: number, history: boolean) => {
    const g = newRailGame('indiana-1840', seed, history ? undefined : { sandbox: { startYear: 1840, endYear: null, history: false } } as never);
    const news: RailNews[] = [];
    const broke: Record<string, string> = {};
    const paid: Record<string, string> = {};
    for (let i = 0; i < 12 * 9; i++) {
      budgetsMonth(g, news);
      for (const { st } of OLD_DEFAULTS) {
        if (isBroke(g, st)) broke[st] ??= `${g.year}-${g.month}`;
        else if (broke[st]) paid[st] ??= `${g.year}-${g.month}`;
      }
      if (++g.month > 12) { g.month = 1; g.year += 1; }
    }
    return { broke, paid, news };
  };

  it('come on their dates where history runs', () => {
    const { broke, paid } = run(3, true);
    expect(broke).toEqual({ Indiana: '1841-7', Michigan: '1841-7', Illinois: '1842-1' });
    expect(paid).toEqual({ Michigan: '1846-1', Illinois: '1846-7', Indiana: '1847-1' });
  });

  it('come by chance where it does not', () => {
    const all = Array.from({ length: 30 }, (_, i) => run(i + 1, false).broke);
    const n = all.reduce((a, b) => a + Object.keys(b).length, 0);
    expect(n).toBeGreaterThan(30);
    expect(n).toBeLessThan(75);
    expect(new Set(all.map((b) => b.Illinois)).size).toBeGreaterThan(5);
  });
});

describe('blocs and the times', () => {
  it('feel their own trade, lean by it and move the house', () => {
    const g = fresh();
    g.blocFeel = {};
    g.economy = 0.75;
    g.creditCrunch = 6;
    for (const h of Object.values(g.regionMarkets!.goods.grain.history)) for (let i = 0; i < h.length; i++) h[i] = h[i]! * 0.6;
    for (const c of Object.values(g.companies)) c.rateIndex *= 1.3;
    const why = feelCauses(g, 'Ohio');
    expect(why.farm.map(([t]) => t)).toEqual(expect.arrayContaining(['Grain is low', 'Freights are high']));
    expect(why.money.map(([t]) => t)).toContain('Money is tight');
    const farmer = membersOf(g, 'Ohio').find((m) => m.bloc === 'farm')!;
    const lean = memberLean(g, 'Ohio', farmer);
    for (let i = 0; i < 18; i++) blocTimesMonth(g);
    expect(blocRail(g, 'Ohio', 'farm')).toBeLessThan(-0.45);
    expect(memberLean(g, 'Ohio', farmer)).toBeLessThan(lean);
    expect(feelOnMood(g, 'Ohio')).toBeLessThan(-0.1);
    const share = blocShares(g, 'Ohio').reform;
    blocsVote(g, 'Ohio');
    expect(g.blocSeats!.Ohio!.farm).toBeGreaterThan(1.2);
    expect(blocShares(g, 'Ohio').reform).toBeLessThan(share);
  });

  it('are content enough in an ordinary year', () => {
    const g = fresh();
    for (let i = 0; i < 12; i++) blocTimesMonth(g);
    for (const f of Object.values(g.blocFeel!)) for (const x of Object.values(f)) expect(Math.abs(x!)).toBeLessThan(0.45);
  });
});
