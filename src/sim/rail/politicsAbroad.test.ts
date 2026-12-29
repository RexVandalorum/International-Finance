import { describe, expect, it } from 'vitest';
import { BLOCS, BLOC_ORDER, blocShares, blocTip, hasBlocs, houseHere } from './blocs';
import { backlashMonth, noteSpend } from './backlash';
import { budgetsMonth, openingDebt } from './budgets';
import { setEra } from './era';
import { membersMonth, membersOf, ROLE_TITLE } from './members';
import { combinationIn, hasTrustLaw, joiningBarred, monopoliesMonth, shieldState, trustWord, trustProblem } from './monopolies';
import { houseOf, PARTIES } from './parties';
import { payManProblem, reachable } from './politicalMemory';
import { politiciansIn } from './politicians';
import { CONGRESS, LEGISLATURES } from './politics';
import { endTurn } from './month';
import { newRailGame, RAIL_SCENARIOS, type RailGameState, type RailNews } from './railGame';

const open = (id: string, seed = 3) => endTurn(newRailGame(id, seed));
/** Seat a house by hand, as a later year would. */
function seat(g: RailGameState, body: string, seats: Record<string, number>) {
  g.houses![body] = { seats, since: g.year, at: g.year + 0.5 };
  membersMonth(g);
}

describe('the politics of other countries', () => {
  it('know the seven interests by their own names', () => {
    const names = (id: string) => { setEra(id); return BLOC_ORDER.map((b) => BLOCS[b].plural); };
    expect(names('railway-interest-1848')).toContain('Landed Interest');
    expect(names('germany-1844')).toContain('Industrialists');
    expect(names('japan-1881')).toContain('Great Houses');
    expect(names('trunk-lines-1865')).toContain('Farmers');
    for (const s of RAIL_SCENARIOS) {
      setEra(s.id);
      for (const b of BLOC_ORDER) expect(`${BLOCS[b].plural} ${BLOCS[b].one} ${blocTip({ scenarioId: s.id, year: s.startYear }, b)}`).not.toMatch(/[:;—]|dearer/);
    }
    setEra('trunk-lines-1865');
  });

  it('speak of the ten-hour day before the war', () => {
    expect(blocTip({ scenarioId: 'indiana-1840', year: 1840 }, 'labor')).toContain('ten-hour');
    expect(blocTip({ scenarioId: 'trunk-lines-1865', year: 1865 }, 'labor')).toContain('eight-hour');
  });

  it('put the railway directors in the Commons, and working men only once they vote', () => {
    const g = open('railway-interest-1848');
    expect(blocShares(g, CONGRESS).rail).toBeGreaterThan(0.08);
    expect(blocShares(g, CONGRESS).labor).toBeLessThan(0.02);
    expect(blocShares(g, CONGRESS).farm).toBeGreaterThan(0.4);
    g.year = 1906;
    seat(g, CONGRESS, { L: 397, T: 156, LB: 29, RP: 82 });
    expect(blocShares(g, CONGRESS).labor).toBeGreaterThan(0.06);
    expect(blocShares(g, CONGRESS).farm).toBeLessThan(0.4);
    expect(membersOf(g, CONGRESS).filter((m) => m.role === 'leader')).toHaveLength(1);
    expect(ROLE_TITLE.leader).toBe('Government whip');
  });

  it('seat nobody under a German prince, and deputies in the Prussian chamber', () => {
    const g = open('germany-1844');
    expect(Object.keys(LEGISLATURES).filter((b) => hasBlocs(g, b))).toEqual([]);
    expect(Object.keys(g.members ?? {})).toEqual([]);
    const men = politiciansIn(g, 'Baden');
    expect(men.map((p) => p.kind)).toEqual(['governor', 'official', 'official']);
    // They can be seen all the same, and it is noticed.
    const venal = Object.keys(LEGISLATURES).flatMap((b) => politiciansIn(g, b).filter((p) => p.kind === 'official' && p.temper === 'venal').map((p) => [b, p] as const))[0]!;
    g.cash = 1e8;
    expect(reachable(g, venal[0], venal[1].id)).toBeDefined();
    expect(payManProblem(g, venal[0], venal[1].id)).toBeNull();
    noteSpend(g, 'Baden', 1e6);
    expect(g.backlash!.Baden!.spent).toBeGreaterThan(1);
    expect(houseHere(g, 'Baden')).toBe('the Baden government');

    g.year = 1862;
    seat(g, 'Prussia', { dFP: 135, dLZ: 96, dAL: 47, dCA: 28, dKO: 14, dPO: 32 });
    expect(membersOf(g, 'Prussia')).toHaveLength(12);
    expect(membersOf(g, 'Prussia').every((m) => m.role !== 'speaker' && m.role !== 'chairman')).toBe(true);
    expect(politiciansIn(g, 'Prussia').filter((p) => p.kind === 'official')).toHaveLength(2);
    expect(houseHere(g, 'Prussia')).toBe('the Prussian chamber');
    // A chamber sent home leaves no members behind.
    seat(g, 'Prussia', { dGV: 352 });
    expect(g.members!.Prussia).toBeUndefined();
  });

  it('never call a reform drive where nobody votes', () => {
    const g = open('germany-1844');
    const news: RailNews[] = [];
    for (let i = 0; i < 240; i++) {
      g.backlash = { ...g.backlash, Baden: { heat: 1, spent: 1.5, ...(g.backlash?.Baden?.probe ? { probe: g.backlash.Baden.probe } : {}) } };
      g.month += 1;
      if (g.month > 12) { g.month = 1; g.year += 1; }
      backlashMonth(g, news);
    }
    expect(news.some((n) => /names a commission/.test(n.text))).toBe(true);
    expect(news.some((n) => /reform drive/i.test(n.text))).toBe(false);
  });

  it('give Japan its assemblies, its branch line men and in the end its workers', () => {
    const g = open('japan-1881');
    expect(hasBlocs(g, 'Osaka')).toBe(true);
    expect(hasBlocs(g, 'Hokkaido')).toBe(false);
    expect(membersOf(g, 'Osaka').filter((m) => m.role === 'speaker')).toHaveLength(1);
    expect(membersOf(g, 'Osaka').some((m) => m.role === 'chairman')).toBe(false);
    const early = blocShares(g, 'Osaka');
    g.year = 1930;
    g.houses!.Osaka = { seats: { jSE: 25, jMI: 15, jPR: 5 }, since: 1930, at: 1930 };
    expect(blocShares(g, 'Osaka').rail).toBeGreaterThan(early.rail * 1.5);
    expect(blocShares(g, 'Osaka').labor).toBeGreaterThan(early.labor + 0.05);
  });

  it('send a labor party\'s members to labor', () => {
    const g = open('japan-1881');
    g.year = 1937;
    seat(g, 'Osaka', { jPR: 45 });
    expect(membersOf(g, 'Osaka').filter((m) => m.role !== 'speaker' && m.bloc === 'labor').length).toBeGreaterThan(8);
    expect(PARTIES.jPR).toBeDefined();
  });
});

describe('treasuries on every American map', () => {
  it('open with the debts of their year', () => {
    const at = (id: string, st: string) => { const g = open(id); expect(houseOf(g, st)).toBeTruthy(); return g.budgets?.[st]?.debt; };
    expect(at('indiana-1840', 'Indiana')).toBe(12_750_000);
    expect(at('ny-central-1853', 'New York')).toBe(24_000_000);
    expect(at('south-1865', 'Tennessee')).toBe(25_000_000);
    expect(at('pacific-race-1864', 'Dakota')).toBeUndefined();
    expect(at('world-europe', 'France')).toBeGreaterThan(0);
    expect(at('railway-interest-1848', 'England')).toBeUndefined();
    expect(at('germany-1844', 'Prussia')).toBeUndefined();
    const g = newRailGame('gateway-1847', 3);
    expect(openingDebt(g, 'Ohio')).toBeGreaterThan(10_900_000);
    expect(openingDebt(g, 'Ohio')).toBeLessThan(17_000_000);
    expect(openingDebt(g, 'Canada')).toBeUndefined();
    // Virginia paid her debts until the war.
    budgetsMonth(g, []);
    expect(g.broke?.Virginia).toBeUndefined();
  });
});

describe('monopolies in other countries', () => {
  it('have their own names, and go to court only where there is a law', () => {
    expect(['trunk-lines-1865', 'railway-interest-1848', 'germany-1844', 'japan-1881'].map((scenarioId) => trustWord({ scenarioId }))).toEqual(['Trust', 'Combine', 'Cartel', 'Cartel']);
    expect(['world-india', 'japan-1881'].map((scenarioId) => hasTrustLaw({ scenarioId }))).toEqual([true, false]);
    expect(shieldState({ scenarioId: 'world-europe', year: 1895 })).toBeUndefined();
    expect(shieldState({ scenarioId: 'south-1865', year: 1890 })).toBe('New Jersey');
    const g = open('germany-1844');
    expect(trustProblem(g, 'colliery', 'form')).toBe('Not here.');
  });

  it('are never the state\'s own railroads', () => {
    const g = open('germany-1844');
    const news: RailNews[] = [];
    for (let i = 0; i < 40; i++) { g.year = 1844 + Math.floor(i / 12); g.month = (i % 12) + 1; monopoliesMonth(g, news); }
    expect(Object.values(g.outcries ?? {}).some((o) => o.who === 'crown')).toBe(false);
    for (const b of Object.keys(LEGISLATURES)) expect(combinationIn(g, b)?.who).not.toBe('crown');
  });

  it('keep Parliament from joining lines that compete, from 1853', () => {
    const g = open('railway-interest-1848');
    const [a, b] = Object.keys(g.companies).flatMap((x) => Object.keys(g.companies).map((y) => [x, y] as const)).find(([x, y]) => {
      if (x === y) return false;
      g.year = 1860;
      g.outcries = Object.fromEntries(['England', 'Wales', 'Scotland'].map((s) => [s, { who: 'huish', share: 0.8, heat: 0.6 }]));
      return !!joiningBarred(g, x, y);
    })!;
    expect(joiningBarred(g, a, b)).toMatch(/^Parliament will not join/);
    g.year = 1850;
    expect(joiningBarred(g, a, b)).toBeNull();
    g.year = 1860;
    g.outcries = {};
    expect(joiningBarred(g, a, b)).toBeNull();
  });
});
