import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { coalReceipts, setCoalRate, COAL_CUT, COAL_TONNAGE } from './coalRate';
import { CROWN, countVotes, PLAYER, publicShares } from './control';
import { askCrown, crownAskProblem, crownShares, GUARANTEE_RATE, guaranteedHalf, makeGood, manage, PATIENCE_YEARS, railroadTax } from './crownStock';
import { stageOf } from './era';
import { germanyMonth, germanyOf } from './germany';
import { REICHSTAG } from './germanPolitics';
import { gradeOf, JAMS, tradeStopped, warScore, warSegments, WARS } from './germanWars';
import { CONGRESS, LEGISLATURES } from './politics';
import { closeHalf, newRailGame, PAR, railStep, worldOf, type RailGameState } from './railGame';
import { makeSave, readSave } from './saveGame';
import { hasLaw, introducible, lordsChance, STATE_BILLS, stateBills, stateBillsMonth, theHouse } from './stateBills';

const game = (pick: Parameters<typeof newRailGame>[2] = { name: 'Karl Weber' }) => newRailGame('germany-1844', 5, pick);
const at = (g: RailGameState, year: number, month: number) => Object.assign(g, { year, month });
const month = (g: RailGameState, year: number, m: number) => { at(g, year, m); const news: RailGameState['news'] = []; germanyMonth(g, news); return news; };
/** Every dated act up to a day, without the months between. */
const jump = (g: RailGameState, year: number, m: number) => { for (const y of [1850, 1855, 1860, 1863, 1865].filter((x) => x < year)) month(g, y, 6); return month(g, year, m); };

describe('the Crown as a shareholder', () => {
  it('opens with a seventh of the Cologne-Minden and a promise on the rest', () => {
    const g = game();
    const c = g.companies['cologne-minden']!;
    expect(crownShares(g, 'cologne-minden') / c.shares).toBeCloseTo(1 / 7, 2);
    expect(c.guaranteed).toBe(GUARANTEE_RATE);
    expect(publicShares(g, 'cologne-minden')).toBeLessThan(c.shares);
    expect(crownShares(g, 'bavaria-state')).toBe(0);
  });

  it('makes a poor dividend up to three and a half percent, once trains run', () => {
    const g = game();
    expect(guaranteedHalf(g, 'cologne-minden')).toBe(0);
    month(g, 1847, 12);
    const c = g.companies['cologne-minden']!;
    const till = c.treasury;
    expect(makeGood(g, 'cologne-minden', 0)).toBeCloseTo((PAR * GUARANTEE_RATE) / 2);
    expect(c.treasury - till).toBe(Math.round(c.shares * PAR * GUARANTEE_RATE / 2));
    expect(makeGood(g, 'cologne-minden', 4)).toBe(4);
  });

  it('votes with you when Berlin likes you and against you when it does not', () => {
    const g = game();
    const c = g.companies['cologne-minden']!;
    c.controller = PLAYER;
    g.legislatures.Prussia!.mood = 0.5;
    const friend = countVotes(g, 'cologne-minden').management;
    g.legislatures.Prussia!.mood = -0.5;
    expect(friend - countVotes(g, 'cologne-minden').management).toBe(crownShares(g, 'cologne-minden'));
  });

  it('puts its own men in after three years of calls, and gives the road back for its money', () => {
    const g = game();
    month(g, 1847, 12);
    const c = g.companies['cologne-minden']!;
    c.controller = PLAYER;
    g.holdings['cologne-minden'] = Math.round(c.shares * 0.6);
    const x = germanyOf(g).guarantees['cologne-minden']!;
    for (let y = 1848; y < 1848 + PATIENCE_YEARS; y++) { x.year = 50_000; x.advanced += 50_000; month(g, y, 1); }
    expect(c.managed).toBe('Prussia');
    expect(c.controller).toBe(CROWN);
    // The shares still pay.
    c.treasury = 5_000_000;
    c.results = Array.from({ length: 12 }, (_, i) => ({ ...c.results[0], year: 1850, month: i + 1, net: 60_000, gross: 200_000, expenses: 140_000, interest: 0 }) as never);
    at(g, 1850, 6);
    closeHalf(g, []);
    expect(c.dividend).toBeGreaterThan(0);
    g.legislatures.Prussia!.mood = 0.6;
    g.cash = 10_000_000;
    expect(crownAskProblem(g, 'cologne-minden', 'management')).toBeNull();
    askCrown(g, 'cologne-minden', 'management', []);
    expect(c.controller).toBe(PLAYER);
    expect(c.managed).toBeUndefined();
  });

  it('carries a road its own men run, and wants the money back with the road', () => {
    const g = game();
    month(g, 1847, 12);
    const c = g.companies['berlin-anhalt']!;
    manage(g, 'berlin-anhalt', []);
    c.treasury = -400_000;
    month(g, 1848, 5);
    expect(c.treasury).toBe(0);
    c.treasury = -100_000;
    month(g, 1848, 6);
    g.holdings['berlin-anhalt'] = 1_000;
    g.legislatures.Prussia!.mood = 0.6;
    g.cash = 499_999;
    expect(crownAskProblem(g, 'berlin-anhalt', 'management')).not.toBeNull();
    g.cash = 500_000;
    askCrown(g, 'berlin-anhalt', 'management', []);
    expect(g.cash).toBe(0);
    expect(c.controller).toBe(PLAYER);
  });

  it('gives a new guarantee for new stock at par, and sells out when the King needs money', () => {
    let g = game();
    const c0 = g.companies['berlin-anhalt']!;
    c0.controller = PLAYER;
    g.legislatures.Prussia!.mood = 0.4;
    const shares = c0.shares, till = c0.treasury;
    g = railStep(g, { type: 'askCrown', railroad: 'berlin-anhalt', ask: 'guarantee' });
    const c = g.companies['berlin-anhalt']!;
    expect(c.guaranteed).toBe(GUARANTEE_RATE);
    expect(c.stakes[CROWN]! / c.shares).toBeCloseTo(1 / 7, 2);
    expect(c.treasury - till).toBe((c.shares - shares) * PAR);
    g.cash = 100_000_000;
    expect(crownAskProblem(g, 'berlin-anhalt', 'shares')).not.toBeNull();
    at(g, 1865, 9);
    g = railStep(g, { type: 'askCrown', railroad: 'berlin-anhalt', ask: 'shares' });
    expect(crownShares(g, 'berlin-anhalt')).toBe(0);
    expect(g.companies['berlin-anhalt']!.guaranteed).toBeUndefined();
  });

  it('taxes profit in steps and buys shares with it', () => {
    expect(railroadTax(40_000, 1_000_000)).toBe(1_000);
    expect(railroadTax(60_000, 1_000_000)).toBe(1_000 + 500 + 1_000);
    expect(railroadTax(100_000, 1_000_000)).toBe(2_500 + 8_000);
    expect(railroadTax(-5, 100)).toBe(0);
    const g = game();
    at(g, 1854, 1);
    g.stateLaws = { Prussia: { railTax: -1 } };
    const c = g.companies['berlin-anhalt']!;
    c.results = Array.from({ length: 12 }, () => ({ net: (c.shares * PAR * 0.1) / 12 }) as never);
    const before = c.treasury;
    month(g, 1854, 1);
    expect(before - c.treasury).toBeGreaterThan(0);
    expect(c.stakes[CROWN]).toBeGreaterThan(0);
  });
});

describe('the Prussian chamber', () => {
  it('takes bills from 1849 and from no other German government', () => {
    const g = game();
    worldOf(g);
    expect(introducible(at(g, 1846, 1), 'Prussia')).toEqual([]);
    expect(introducible(at(g, 1851, 1), 'Prussia').map((x) => x.id)).toEqual(['aidAct', 'rightOfWay', 'incorporation']);
    expect(introducible(g, 'Saxony')).toEqual([]);
    expect(STATE_BILLS.railTax.title).toBe('The railroad tax');
    expect(theHouse('Prussia')).toBe('the Prussian chamber');
    worldOf(newRailGame('trunk-lines-1865', 1));
    expect(STATE_BILLS.railTax.title).toBe('A tax on railroad earnings');
    expect(theHouse('Ohio')).toBe('the Ohio legislature');
  });

  it('has the railroad tax laid before it in January 1853, to vote in May', () => {
    const g = game();
    worldOf(g);
    const news: RailGameState['news'] = [];
    for (let m = 1; m <= 5; m++) {
      at(g, 1853, m);
      if (m > 1) expect(stateBills(g).open.map((b) => b.id)).toEqual(['railTax']);
      for (const b of stateBills(g).open) b.support = 0.8;
      stateBillsMonth(g, new Rng(3), news);
    }
    expect(hasLaw(g, 'Prussia', 'railTax')).toBe(true);
    expect(introducible(at(g, 1857, 1), 'Prussia').map((x) => x.repeal ?? x.id)).toContain('taxToBudget');
  });

  it('has a house of lords above it from the autumn of 1854, where a Junker has cousins', () => {
    const g = game();
    const b = { id: 'incorporation' as const };
    expect(lordsChance(at(g, 1854, 9), b)).toBe(0);
    const p = lordsChance(at(g, 1854, 10), b);
    expect(p).toBeGreaterThan(0);
    const j = game({ name: 'Otto von Rabe', background: 'junker' });
    expect(lordsChance(at(j, 1855, 1), b)).toBeLessThan(p);
    expect(lordsChance(j, { id: 'railTax' })).toBeGreaterThan(lordsChance(at(g, 1855, 1), { id: 'railTax' }));
  });
});

describe('the one-pfennig rate', () => {
  it('costs a road at once and pays it back over three years', () => {
    const g = at(game(), 1855, 1);
    setCoalRate(g, 'cologne-minden', true, []);
    expect(coalReceipts(g, 'cologne-minden')).toBeCloseTo(COAL_CUT);
    at(g, 1858, 1);
    expect(coalReceipts(g, 'cologne-minden')).toBeCloseTo(COAL_CUT * COAL_TONNAGE);
    expect(coalReceipts(g, 'cologne-minden')).toBeGreaterThan(1);
    setCoalRate(g, 'cologne-minden', false, []);
    expect(coalReceipts(g, 'cologne-minden')).toBe(1);
  });
});

describe('war by timetable', () => {
  const ready = () => {
    const g = game();
    jump(g, 1865, 3);
    return g;
  };

  it('grades the roads to the frontier, and better with second track', () => {
    const g = ready();
    expect(g.germany!.war).toMatchObject({ id: 'austria' });
    const id = 'lower-silesian';
    const single = warScore(g, id)!;
    expect(single).toBeGreaterThan(0);
    for (const s of warSegments(g, id)) (g.upgrades ??= []).push({ railroad: id, from: s.from, to: s.to, double: true } as never);
    expect(warScore(g, id)!).toBeGreaterThan(single + 0.25);
    expect(warScore(g, 'baden-state')).toBeNull();
    expect([gradeOf(0.9), gradeOf(0.7), gradeOf(0.5), gradeOf(JAMS - 0.01)]).toEqual(['A', 'B', 'C', 'D']);
  });

  it('pays a quarter of second track on its lines when the work is done', () => {
    const g = ready();
    const w = g.germany!.war!;
    const k = w.wanted.find((x) => !g.companies[x.split('|')[0]!]!.crown)!;
    const [id, from, to] = k.split('|') as [string, string, string];
    g.companies[id]!.controller = PLAYER;
    (g.upgrades ??= []).push({ railroad: id, from, to, double: true } as never);
    const news = month(g, 1865, 4);
    expect(g.germany!.war!.paid[id]).toBeGreaterThan(0);
    expect(g.germany!.war!.wanted).not.toContain(k);
    expect(news.some((n) => n.railroad === id && /state pays/.test(n.text))).toBe(true);
  });

  it('stops trade, pays its rate, and remembers who jammed', () => {
    const run = (order: 'army' | 'trade', condition: number, double: boolean) => {
      const g = ready();
      const w = g.germany!.war!;
      const id = w.wanted.map((x) => x.split('|')[0]!).find((r) => !g.companies[r]!.crown)!;
      const c = g.companies[id]!;
      Object.assign(c, { controller: PLAYER, condition, results: Array.from({ length: 13 }, () => ({ gross: 50_000, net: 10_000 })) });
      if (double) for (const s of warSegments(g, id)) (g.upgrades ??= []).push({ railroad: id, from: s.from, to: s.to, double: true } as never);
      g.legislatures.Prussia!.mood = 0;
      const called = month(g, ...WARS.austria.began);
      expect(called.some((n) => n.pop === 'mobilized')).toBe(true);
      w.firsts[id] = order;
      expect(tradeStopped(g, id)).toBe(0);
      const till = c.treasury;
      month(g, 1866, 6);
      expect(tradeStopped(g, id)).toBeGreaterThan(0);
      expect(c.treasury).toBeGreaterThan(till);
      return g.legislatures.Prussia!.mood;
    };
    expect(run('army', 0.95, true)).toBeGreaterThan(0);
    expect(run('trade', 0.4, false)).toBeLessThan(0);
  });
});

describe('borders that move', () => {
  it('gives Hanover, its railroad and its files to Prussia in October 1866', () => {
    const g = game();
    g.lobbyInfluence = { Hanover: 1.5, Bavaria: 0.5, 'the Customs Union': 0.7 };
    g.legal = { ...g.legal!, warrants: [{ state: 'Nassau', cause: 'debt', months: 9 }] };
    jump(g, 1866, 9);
    expect(LEGISLATURES.Hanover).toBeDefined();
    const news = month(g, 1866, 10);
    worldOf(g);
    expect(stageOf()).toBe(1);
    expect(LEGISLATURES.Hanover).toBeUndefined();
    expect(CONGRESS).toBe(REICHSTAG);
    expect(g.legislatures[REICHSTAG]).toBeDefined();
    expect(g.legislatures['the Customs Union']).toBeUndefined();
    expect(g.lobbyInfluence).toEqual({ Bavaria: 0.5, [REICHSTAG]: 0.7 });
    expect(g.legal!.warrants).toEqual([]);
    expect(g.companies['hanover-state']!.crown).toBe('Prussia');
    expect(worldOf(g).network.cities.get('hanover')!.state).toBe('Prussia');
    expect(worldOf(g).network.cities.get('hanover')!.population).toBeGreaterThan(0);
    expect(news.some((n) => /Hanover.*out of office/.test(n.text))).toBe(true);
    // Another game in hand puts the old map back.
    worldOf(game());
    expect(LEGISLATURES.Hanover).toBeDefined();
  });

  it('takes Alsace and its railroads for the Empire in 1871', () => {
    const g = game();
    jump(g, 1866, 10);
    month(g, 1871, 5);
    const { network } = worldOf(g);
    expect(stageOf()).toBe(2);
    expect(network.cities.get('metz')!.state).toBe('Alsace-Lorraine');
    expect(g.companies.alsace!.crown).toBe('Alsace-Lorraine');
    expect(network.railroads.get('alsace')!.short).toBe('Imperial Railways');
    expect(network.railroads.get('alsace')!.segments.some((s) => [s.from, s.to].includes('metz'))).toBe(true);
    expect(network.railroads.get('french-eastern')!.segments.some((s) => [s.from, s.to].includes('saarbrucken'))).toBe(false);
  });

  it('keeps it all in a saved game', () => {
    const g = game();
    jump(g, 1866, 10);
    month(g, 1867, 6);
    setCoalRate(g, 'rhenish', true, []);
    expect(g.germany!.war).toMatchObject({ id: 'france' });
    const c = g.companies.rhenish!;
    if (c.controller !== CROWN) manage(g, 'rhenish', []);
    const back = readSave(makeSave(g));
    expect(back).not.toBeNull();
    const s = back as RailGameState;
    expect(s.germany).toEqual(g.germany);
    expect(s.companies.rhenish!.managed).toBe('Prussia');
  });
});
