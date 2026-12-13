import { debates } from './lobbyist';
import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { billMoveProblem, federalMonth, moveCost, MOVES, SUNSET_MONTHS } from './federal';
import { charterMoodBonus, relativeRateCap } from './politics';
import { worldOf, newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import {
  askConsent, billBefore, governorOf, hasLaw, roadLawsIn, vetoChance, introduceCost, introduceProblem, introducible, RAIL_TAX_PER_MILE, stateBillsMonth, stateLawCostFactor, stateMoveProblem, type StateBill,
} from './stateBills';
import { projectProblem } from './lobbyist';
import { officialsOf } from './charters';
import { mergerTerms } from './merger';

/** A game with you in charge of the Erie, which runs in New York, Pennsylvania and Ohio. */
function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.cash = 5_000_000;
  g.year = 1870;
  g.companies.erie!.controller = PLAYER;
  return g;
}

function put(g: RailGameState, b: Partial<StateBill> & Pick<StateBill, 'id' | 'body'>): StateBill {
  const bill: StateBill = { support: 0, monthsLeft: 6, ...b };
  (g.stateBills ??= { open: [], waiting: {} }).open.push(bill);
  return bill;
}

describe('state bills', () => {
  it('the house where your road runs takes up railroad bills', () => {
    const g = game();
    for (const k of Object.keys(g.baronCash)) g.baronCash[k] = 0;
    const rng = new Rng(3);
    const news: RailNews[] = [];
    for (let i = 0; i < 60 && !g.stateBills?.open.length; i++) stateBillsMonth(g, rng, news);
    const b = g.stateBills!.open[0]!;
    expect(b.body).toBe('New York');
    expect(news.some((n) => n.text.includes(`Before the ${b.body} legislature`))).toBe(true);
    // Never two in one house.
    for (let i = 0; i < 3; i++) stateBillsMonth(g, rng, news);
    expect(g.stateBills!.open.filter((x) => x.body === b.body).length).toBe(1);
  });

  it('you work a state bill with the same moves as Congress, at a state house price', () => {
    const g = game();
    put(g, { id: 'railTax', body: 'Ohio' });
    expect(moveCost(g, 'press', 'Ohio')).toBeLessThan(MOVES.press.cost);
    const n = railStep(g, { type: 'stateBill', body: 'Ohio', move: 'press', side: -1 });
    expect(billBefore(n, 'Ohio')!.support).toBeCloseTo(-MOVES.press.push);
    expect(n.cash).toBe(g.cash - moveCost(g, 'press', 'Ohio'));
    const t = railStep(n, { type: 'stateBill', body: 'Ohio', move: 'testify', side: -1 });
    expect(stateMoveProblem(t, 'Ohio', 'testify')).toMatch(/testified/);
  });

  it('agent moves need the agent', () => {
    const g = game();
    put(g, { id: 'stockLaw', body: 'Ohio' });
    expect(stateMoveProblem(g, 'Ohio', 'campaign')).toMatch(/newspaper/);
    expect(stateMoveProblem(g, 'Ohio', 'amend')).toMatch(/attorney/);
    expect(stateMoveProblem(g, 'Ohio', 'dirt')).toMatch(/detective/);
    expect(stateMoveProblem(g, 'Ohio', 'gallery')).toMatch(/guards/);
    g.agents = { attorney: 'firm', press: 'daily', detective: 'pinkerton' };
    g.legal = { suits: [], warrants: [], guards: true };
    for (const m of ['campaign', 'amend', 'dirt', 'gallery'] as const) expect(stateMoveProblem(g, 'Ohio', m)).toBeNull();
    const a = railStep(g, { type: 'stateBill', body: 'Ohio', move: 'amend', side: -1 });
    expect(billBefore(a, 'Ohio')!.amended).toBe(true);
    expect(stateMoveProblem(a, 'Ohio', 'amend')).toMatch(/once/);
  });

  it('a member on retainer restores the per-state retainer and leans bills your way', () => {
    const g = game();
    const b = put(g, { id: 'aidAct', body: 'Ohio', support: 0 });
    const n = railStep(g, { type: 'stateBill', body: 'Ohio', move: 'senator', side: 1 });
    expect(n.legislatures.Ohio!.lobbied).toBe(12);
    expect(stateMoveProblem(n, 'Ohio', 'senator')).toMatch(/retainer/);
    void b;
  });

  it('a bad law passed with amendments lapses; without, it stands and bites', () => {
    const g = game();
    put(g, { id: 'railTax', body: 'New York', support: 0.9, monthsLeft: 1 });
    put(g, { id: 'stockLaw', body: 'New York', support: 0.9, monthsLeft: 1, amended: true });
    const before = g.companies.erie!.treasury;
    stateBillsMonth(g, new Rng(1), []);
    expect(g.stateLaws?.['New York']?.railTax).toBe(-1);
    expect(g.stateLaws?.['New York']?.stockLaw).toBe(SUNSET_MONTHS);
    expect(stateLawCostFactor(g, 'erie')).toBeGreaterThan(1);
    stateBillsMonth(g, new Rng(2), []);
    expect(g.companies.erie!.treasury).toBeLessThan(before);
    expect(before - g.companies.erie!.treasury).toBeGreaterThanOrEqual(RAIL_TAX_PER_MILE);
    for (let i = 0; i < SUNSET_MONTHS; i++) stateBillsMonth(g, new Rng(10 + i), []);
    expect(hasLaw(g, 'New York', 'stockLaw')).toBe(false);
    expect(stateLawCostFactor(g, 'erie')).toBe(1);
    expect(hasLaw(g, 'New York', 'railTax')).toBe(true);
  });

  it('you can bring in a repeal through a friend, and it takes the law off the books', () => {
    const g = game();
    g.stateLaws = { Ohio: { railTax: -1 } };
    expect(introduceProblem(g, 'Ohio', 'railTax', 'railTax')).toMatch(/friend/);
    g.lobbyHire = 'hanley';
    const opt = introducible(g, 'Ohio').find((o) => o.repeal === 'railTax')!;
    expect(opt).toBeTruthy();
    const n = railStep(g, { type: 'introduceBill', body: 'Ohio', bill: opt.id, repeal: 'railTax' });
    expect(n.cash).toBe(g.cash - introduceCost(g, 'Ohio'));
    const b = billBefore(n, 'Ohio')!;
    expect(b.mine && b.repeal).toBe('railTax');
    b.support = 0.9;
    b.monthsLeft = 1;
    stateBillsMonth(n, new Rng(1), []);
    expect(hasLaw(n, 'Ohio', 'railTax')).toBe(false);
  });

  it('a general railroad law lifts charter odds in the state', () => {
    const g = game();
    const ohio = [...worldOf(g).network.cities.values()].find((c) => c.state === 'Ohio')!;
    const before = charterMoodBonus(g, ohio.id);
    g.stateLaws = { Ohio: { incorporation: -1 } };
    expect(charterMoodBonus(g, ohio.id)).toBeGreaterThan(before);
  });

  it('the lobbyist can buy votes on a state bill', () => {
    const g = game();
    g.lobbyHire = 'hanley';
    expect(projectProblem(g, { kind: 'buyVotes', state: 'Ohio', side: -1 })).toMatch(/No railroad bill/);
    put(g, { id: 'railTax', body: 'Ohio' });
    expect(projectProblem(g, { kind: 'buyVotes', state: 'Ohio', side: -1 })).toBeNull();
  });
});

describe('rival bills', () => {
  it('a rival baron beside you brings in a bill aimed at your road, and pays to push it', () => {
    const g = game();
    g.notoriety = 60;
    const rng = new Rng(7);
    const news: RailNews[] = [];
    for (let i = 0; i < 400 && !g.stateBills?.open.some((b) => b.aim); i++) {
      stateBillsMonth(g, rng, news);
      if (g.stateBills) g.stateBills.open = g.stateBills.open.filter((b) => b.aim);
    }
    const b = g.stateBills!.open.find((x) => x.aim)!;
    expect(b.aim!.railroad).toBe('erie');
    expect(b.body).toBe('New York');
    const by = b.aim!.by!;
    const cash = g.baronCash[by]!;
    stateBillsMonth(g, rng, []);
    expect(g.baronCash[by]!).toBeLessThan(cash);
  });

  it('a road rate law caps that road alone, and you can bring in its repeal', () => {
    const g = game();
    const cap = relativeRateCap(g, 'erie');
    put(g, { id: 'roadRates', body: 'New York', support: 0.9, monthsLeft: 1, aim: { railroad: 'erie', road: 'Erie', by: 'vanderbilt', byName: 'Vanderbilt' } });
    stateBillsMonth(g, new Rng(1), []);
    expect(roadLawsIn(g, 'New York')).toHaveLength(1);
    expect(relativeRateCap(g, 'erie')).toBeLessThan(cap);
    expect(relativeRateCap(g, 'hudson-river')).toBe(relativeRateCap(game(), 'hudson-river'));
    g.lobbyHire = 'weed';
    g.stateBills!.waiting = {};
    const n = railStep(g, { type: 'introduceBill', body: 'New York', bill: 'roadRates', repeal: 'roadRates' as never, railroad: 'erie' });
    const r = billBefore(n, 'New York')!;
    expect(r.repeal).toBe('roadRates');
    r.support = 0.9;
    r.monthsLeft = 1;
    stateBillsMonth(n, new Rng(2), []);
    expect(roadLawsIn(n, 'New York')).toHaveLength(0);
  });
});

describe('Congress sunset clause', () => {
  it('a bad federal law passed with amendments lapses after two years', () => {
    const g = game();
    g.year = 1875;
    g.federal = { bills: [{ id: 'safety', support: 0.9, monthsLeft: 1, amended: true }], passed: [], waiting: { tariff: 99, landGrants: 99, mail: 99, resumption: 99, interstate: 99 } };
    federalMonth(g, new Rng(1), []);
    expect(g.federal.passed).toContain('safety');
    for (let i = 0; i < SUNSET_MONTHS; i++) federalMonth(g, new Rng(2 + i), []);
    expect(g.federal.passed).not.toContain('safety');
    expect(billMoveProblem(g, 'Congress', undefined, 'press')).toMatch(/not before/);
  });
});

describe('governors and close races', () => {
  it('a venal governor you have seen vetoes a bill you want dead, unless the house overrides', () => {
    const g = game();
    const gov = governorOf(g, 'New York')!;
    g.officeholders = { ...(g.officeholders ?? {}), [officialsOf('New York').find((o) => o.office === 'governor')!.id]: { name: gov.name, temper: 'venal' } };
    const b = put(g, { id: 'railTax', body: 'New York', governor: -1 });
    expect(vetoChance(g, b)).toBeGreaterThan(0.5);
    let vetoed = 0;
    for (let i = 0; i < 20; i++) {
      const h = structuredClone(g);
      h.stateBills!.open[0]!.support = 0.2;
      h.stateBills!.open[0]!.monthsLeft = 1;
      stateBillsMonth(h, new Rng(100 + i), []);
      if (!hasLaw(h, 'New York', 'railTax')) vetoed += 1;
    }
    expect(vetoed).toBeGreaterThan(10);
    const o = structuredClone(g);
    o.stateBills!.open[0]!.support = 0.8;
    o.stateBills!.open[0]!.monthsLeft = 1;
    stateBillsMonth(o, new Rng(1), []);
    expect(hasLaw(o, 'New York', 'railTax')).toBe(true);
  });

  it('close races are drawn in the summer, and a backed winner owes you', () => {
    let g = game();
    g.year = 1870;
    g.month = 7;
    while (g.month !== 9) g = railStep(g, { type: 'endTurn' });
    const races = g.races!.filter((r) => r.body === 'New York');
    expect(races.length).toBeGreaterThan(0);
    for (let i = 0; i < g.races!.length; i++) g = railStep(g, { type: 'backRace', index: i });
    expect(g.races!.every((r) => r.backed)).toBe(true);
    while (g.month !== 12) g = railStep(g, { type: 'endTurn' });
    expect(g.races ?? []).toHaveLength(0);
    expect((g.favours?.ious ?? []).length).toBeGreaterThan(0);
  });
});

describe('consolidation needs the state', () => {
  it('joining two of your roads goes before the legislature, and happens only if it passes', () => {
    const g = newRailGame(trunkLines1865.id, 9);
    g.cash = 5_000_000;
    g.companies['ny-central']!.controller = PLAYER;
    g.companies['hudson-river']!.controller = PLAYER;
    const n = railStep(g, { type: 'absorb', buyer: 'ny-central', target: 'hudson-river', payment: 'shares' });
    expect(n.companies['hudson-river']).toBeTruthy();
    const b = n.stateBills!.open.find((x) => x.merger)!;
    expect(b.body).toBe('New York');
    expect(b.against).toContain('vanderbilt');
    expect(railStep(n, { type: 'absorb', buyer: 'ny-central', target: 'hudson-river', payment: 'shares' })).toBe(n);
    const yes = structuredClone(n);
    yes.stateBills!.open.find((x) => x.merger)!.support = 0.9;
    yes.stateBills!.open.find((x) => x.merger)!.monthsLeft = 1;
    stateBillsMonth(yes, new Rng(1), []);
    expect(yes.companies['hudson-river']).toBeUndefined();
    const no = structuredClone(n);
    no.stateBills!.open.find((x) => x.merger)!.support = -0.9;
    no.stateBills!.open.find((x) => x.merger)!.monthsLeft = 1;
    stateBillsMonth(no, new Rng(1), []);
    expect(no.companies['hudson-river']).toBeTruthy();
  });

  it('your act goes ahead of a public bill in a busy house, which waits and comes back as it was', () => {
    const g = newRailGame(trunkLines1865.id, 9);
    g.cash = 5_000_000;
    g.companies['ny-central']!.controller = PLAYER;
    g.companies['hudson-river']!.controller = PLAYER;
    g.stateBills = { open: [{ id: 'railTax', body: 'New York', support: 0.2, monthsLeft: 3 }], waiting: {} };
    const n = railStep(g, { type: 'absorb', buyer: 'ny-central', target: 'hudson-river', payment: 'shares' });
    expect(n.stateBills!.open.filter((x) => x.body === 'New York')).toHaveLength(1);
    expect(n.stateBills!.open[0]!.merger).toBeTruthy();
    expect(n.stateBills!.queue).toEqual([{ id: 'railTax', body: 'New York', support: 0.2, monthsLeft: 3 }]);
    expect(debates(n).some((d) => d.waiting && d.body === 'New York')).toBe(true);
    const done = structuredClone(n);
    done.stateBills!.open[0]!.support = 0.9;
    done.stateBills!.open[0]!.monthsLeft = 1;
    stateBillsMonth(done, new Rng(1), []);
    stateBillsMonth(done, new Rng(2), []);
    expect(done.stateBills!.open.find((x) => x.body === 'New York')?.id).toBe('railTax');
  });

  it('a consolidation stuck behind a public bill in an older save goes ahead next month', () => {
    const g = newRailGame(trunkLines1865.id, 9);
    g.companies['ny-central']!.controller = PLAYER;
    g.companies['hudson-river']!.controller = PLAYER;
    const n = railStep({ ...g, cash: 5_000_000 }, { type: 'absorb', buyer: 'ny-central', target: 'hudson-river', payment: 'shares' });
    const act = n.stateBills!.open.find((x) => x.merger)!;
    n.stateBills = { open: [{ id: 'railTax', body: 'New York', support: 0, monthsLeft: 5 }], queue: [act], waiting: {} };
    for (const b of worldOf(n).scenario.barons) n.baronCash[b.id] = 0;
    stateBillsMonth(n, new Rng(1), []);
    expect(n.stateBills!.open.find((x) => x.body === 'New York')?.merger).toBeTruthy();
    expect(n.stateBills!.queue?.[0]?.id).toBe('railTax');
  });
});

describe('consolidation escrow', () => {
  /** You run the Central; the Hudson River is someone else's. The Central has cash for the deal. */
  function deal(): { g: RailGameState; cash: number; before: number } {
    const g = newRailGame(trunkLines1865.id, 9);
    g.cash = 5_000_000;
    g.companies['ny-central']!.controller = PLAYER;
    g.companies['hudson-river']!.controller = 'board';
    const cash = mergerTerms(g, 'ny-central', 'hudson-river', { cash: 0.5, bonds: 0, stock: 0.5 })!.cash;
    g.companies['ny-central']!.treasury = cash + 1_000_000;
    const before = g.companies['ny-central']!.treasury;
    expect(askConsent(g, 'ny-central', 'hudson-river', { cash: 0.5, bonds: 0, stock: 0.5 }, undefined, g.news)).toBe(true);
    return { g, cash, before };
  }
  const decide = (g: RailGameState, support: number) => {
    const b = g.stateBills!.open.find((x) => x.merger)!;
    b.support = support;
    b.monthsLeft = 1;
    const news: RailNews[] = [];
    stateBillsMonth(g, new Rng(1), news);
    return news;
  };

  it('the cash part of the price leaves the treasury for escrow while the house sits', () => {
    const { g, cash, before } = deal();
    const b = g.stateBills!.open.find((x) => x.merger)!;
    expect(b.merger!.escrow).toBe(cash);
    expect(g.companies['ny-central']!.treasury).toBe(before - cash);
  });

  it('on passing, the escrow pays the agreed price, even for a road you do not run, and a picture comes', () => {
    const { g, cash, before } = deal();
    // The market moves while the house sits; the price agreed holds.
    g.companies['hudson-river']!.price *= 1.5;
    const news = decide(g, 0.9);
    expect(g.companies['hudson-river']).toBeUndefined();
    expect(news.some((n) => n.pop === 'consolidated')).toBe(true);
    // Paid once: the escrow, and nothing more, plus the Hudson River's own treasury coming over.
    const hr = newRailGame(trunkLines1865.id, 9).companies['hudson-river']!.treasury;
    expect(g.companies['ny-central']!.treasury).toBeCloseTo(before - cash + hr, -1);
  });

  it('on refusal, the escrow goes back and a picture comes', () => {
    const { g, before } = deal();
    const news = decide(g, -0.9);
    expect(g.companies['hudson-river']).toBeTruthy();
    expect(g.companies['ny-central']!.treasury).toBe(before);
    expect(news.some((n) => n.pop === 'unconsolidated' && /escrow/.test(n.text))).toBe(true);
  });
});
