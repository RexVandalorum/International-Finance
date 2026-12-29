import { describe, expect, it } from 'vitest';
import { heatTarget } from './backlash';
import { feelCauses } from './blocTimes';
import { BOARD, canStand, canTakeControl, PLAYER } from './control';
import { marketPrice, planContext, type WorksKind } from './industry';
import { mergerProblem } from './merger';
import {
  chargeOf, combinationIn, holdersIn, joiningBarred, liftAt, MONOPOLY, monopoliesMonth, outcryAt, PARTED_MONTHS, poolAnswers, REST_MONTHS, roadAtStake, shermanReach, SUIT_MONTHS, suitOdds, tradeOf, tradesFor,
  trustIn, trustProblem, type TrustSuit,
} from './monopolies';
import { NAMED } from './outcry';
import { membersMonth } from './members';
import { partiesMonth } from './parties';
import { CONGRESS, roadStates } from './politics';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { competitors, poolOf } from './rivals';
import { parseSave, stringifySave } from './saveGame';
import { billApplies, billBefore, bringCombineBill, hasLaw, introduceProblem, introducible, milesInState, wantOf } from './stateBills';

const base = (() => {
  let g = newRailGame('trunk-lines-1865', 5);
  for (let i = 0; i < 6; i++) g = railStep(g, { type: 'endTurn' });
  partiesMonth(g, []);
  membersMonth(g);
  delete g.outcries;
  g.cash = 5_000_000;
  return g;
})();
const fresh = (): RailGameState => structuredClone(base);
const roadsIn = (g: RailGameState, st: string) => Object.keys(g.companies).filter((r) => roadStates(g, r).includes(st) && milesInState(g, r, st) > 0);
/** One man runs every road in a state. */
function corner(g: RailGameState, st: string, who: string): string[] {
  const ids = roadsIn(g, st);
  for (const id of ids) g.companies[id]!.controller = who;
  return ids;
}
/** Only the monopolies' month, so many times. */
function months(g: RailGameState, n: number, each?: (g: RailGameState) => void): RailNews[] {
  const news: RailNews[] = [];
  for (let i = 0; i < n; i++) {
    each?.(g);
    monopoliesMonth(g, news);
    if (++g.month > 12) { g.month = 1; g.year += 1; }
  }
  return news;
}
const suit = (g: RailGameState, s: Partial<TrustSuit>): TrustSuit => {
  const out: TrustSuit = { id: 9001, body: 'Pennsylvania', who: PLAYER, what: 'roads', left: 1, strength: 0, ...s };
  g.trustSuits = [out];
  return out;
};
const win = { strength: 1, evidence: true };

/** Three furnace companies, the first of them yours. */
function furnaces(g: RailGameState): void {
  const kind: WorksKind = 'furnace';
  const city = Object.keys(g.companies).length ? [...worldOf(g).network.cities.values()].find((c) => c.state === 'Pennsylvania')!.id : '';
  const co = (id: number, name: string, baron?: string) => ({ id, name, founded: [1865, 1] as [number, number], treasury: 0, capital: 100_000, shares: 1000, mine: 0, payout: 'half' as never, paid: 0, books: [], owner: 'its own men', ...(baron ? { baron } : {}) });
  g.industryCos = [{ ...co(8001, 'Your Iron Company'), mine: 1000 }] as never;
  g.otherCos = [co(8002, 'Lehigh Iron Company'), co(8003, 'Cambria Iron Company'), co(8004, 'Thomas Iron Company'), co(8005, 'Glendon Iron Company')] as never;
  const works = (id: number, c: number, size: number) => ({ id, kind, city, name: `Furnace ${id}`, owner: 'men', size, building: 0, yield: 1, invested: 100_000, founded: [1865, 1] as [number, number], earn: 0, co: c });
  g.rivalWorks = [works(8102, 8002, 1), works(8103, 8003, 1), works(8104, 8004, 0), works(8105, 8005, 0)] as never;
  g.industries = [{ id: 8101, kind, city, name: 'Your Furnace', size: 2, building: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: 300_000, founded: [1865, 1], books: [], paid: 0, co: 8001 }] as never;
}

describe('how much one man holds', () => {
  it('adds up to all of the freight, and one road alone is no combination', () => {
    const g = fresh();
    const men = holdersIn(g, 'Pennsylvania').filter((h) => !h.pool);
    expect(men.reduce((a, h) => a + h.share, 0)).toBeCloseTo(1, 6);
    for (const id of roadsIn(g, 'Pennsylvania')) g.companies[id]!.controller = BOARD;
    g.pools = [];
    expect(combinationIn(g, 'Pennsylvania')).toBeUndefined();
    corner(g, 'Pennsylvania', PLAYER);
    expect(combinationIn(g, 'Pennsylvania')).toMatchObject({ who: PLAYER });
    expect(combinationIn(g, 'Pennsylvania')!.share).toBeCloseTo(1, 6);
  });

  it('raises more outcry for a larger share and for higher rates', () => {
    expect(outcryAt(0.5, 1)).toBe(0);
    expect(outcryAt(MONOPOLY, 1)).toBeLessThan(NAMED);
    expect(outcryAt(0.8, 1)).toBeGreaterThan(NAMED);
    expect(outcryAt(0.8, 1.2)).toBeGreaterThan(outcryAt(0.8, 1));
    expect(outcryAt(0.8, 0.85)).toBeLessThan(NAMED);
  });

  it('is felt by the blocs, by the state, and in the papers', () => {
    const g = fresh();
    corner(g, 'Pennsylvania', PLAYER);
    const before = heatTarget(g, 'Pennsylvania').target;
    const news = months(g, 40);
    expect(g.outcries!.Pennsylvania!.heat).toBeGreaterThan(NAMED);
    expect(news.some((n) => n.text.startsWith('The Pennsylvania papers call it a monopoly. You carry'))).toBe(true);
    expect(heatTarget(g, 'Pennsylvania').target).toBeGreaterThan(before + 0.1);
    for (const b of ['farm', 'trade'] as const) expect(feelCauses(g, 'Pennsylvania')[b].some(([w, by]) => w === 'One hand carries the freight' && by < 0)).toBe(true);
  });

  it('does nothing on a map without blocs', () => {
    const g = newRailGame('ny-central-1853', 5);
    const was = JSON.stringify(g);
    monopoliesMonth(g, []);
    expect(JSON.stringify(g)).toBe(was);
    expect(tradesFor(g)).toEqual([]);
  });
});

describe('the laws', () => {
  it('come before a house where the outcry is loud, and not before their time', () => {
    const g = fresh();
    g.outcries = { Pennsylvania: { who: 'thomson', share: 0.8, heat: 0.6, named: true } };
    g.stateBills = { open: [], waiting: {} };
    expect(bringCombineBill(g, 'Pennsylvania', 'rivalRoads', [])).toBe(false);
    g.year = 1868;
    expect(billApplies(g, 'Pennsylvania', 'rivalRoads')).toBe(true);
    expect(billApplies(g, 'Pennsylvania', 'antiTrust')).toBe(false);
    expect(billApplies(g, 'Ohio', 'rivalRoads')).toBe(false);
    expect(bringCombineBill(g, 'Pennsylvania', 'rivalRoads', [])).toBe(true);
    expect(wantOf(billBefore(g, 'Pennsylvania')!)).toBe(-1);
  });

  it('can be yours to bring in against another man, and not against yourself', () => {
    const g = fresh();
    g.year = 1868;
    g.stateBills = { open: [], waiting: {} };
    g.outcries = { Pennsylvania: { who: 'thomson', share: 0.8, heat: 0.6, named: true } };
    g.legislatures.Pennsylvania!.mood = 0.6;
    expect(introduceProblem(g, 'Pennsylvania', 'rivalRoads')).toBeNull();
    const after = railStep(g, { type: 'introduceBill', body: 'Pennsylvania', bill: 'rivalRoads' });
    expect(wantOf(billBefore(after, 'Pennsylvania')!)).toBe(1);
    g.outcries.Pennsylvania!.who = PLAYER;
    expect(introducible(g, 'Pennsylvania').some((x) => x.id === 'rivalRoads')).toBe(false);
  });

  it('stop roads that compete from being joined', () => {
    const g = fresh();
    const pair = Object.keys(g.companies).flatMap((a) => competitors(g, a).map((k) => [a, k.id] as const)).find(([a, b]) => roadStates(g, a).some((s) => milesInState(g, a, s) > 0 && milesInState(g, b, s) > 0))!;
    const st = roadStates(g, pair[0]).find((s) => milesInState(g, pair[0], s) > 0 && milesInState(g, pair[1], s) > 0)!;
    for (const id of pair) g.companies[id]!.controller = PLAYER;
    expect(joiningBarred(g, ...pair)).toBeNull();
    g.stateLaws = { [st]: { rivalRoads: -1 } };
    expect(joiningBarred(g, ...pair)).toBe(`${st} forbids joining roads that compete.`);
    const { network } = worldOf(g);
    if (network.railroads.get(pair[0])!.gauge === network.railroads.get(pair[1])!.gauge) expect(mergerProblem(g, pair[0], pair[1], 'cash')).toContain('forbids');
  });

  it('bring suits where the outcry goes on, and none without a law', () => {
    let sued = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const g = fresh();
      g.seed = seed;
      corner(g, 'Pennsylvania', 'thomson');
      const hold = (s: RailGameState) => { (s.outcries ??= {}).Pennsylvania = { who: 'thomson', share: 1, heat: 0.8, named: true }; };
      months(g, 24, hold);
      expect(g.trustSuits).toBeUndefined();
      g.stateLaws = { Pennsylvania: { rivalRoads: -1 } };
      if (months(g, 60, hold).some((n) => n.text.startsWith('The attorney general of Pennsylvania sues'))) sued++;
    }
    expect(sued).toBeGreaterThanOrEqual(5);
  });
});

describe('the suits', () => {
  it('take the second road, bar the chair for five years, and leave the shares', () => {
    const g = fresh();
    corner(g, 'Pennsylvania', PLAYER);
    const s = suit(g, win);
    const road = roadAtStake(g, s)!;
    g.holdings[road] = Math.ceil(g.companies[road]!.shares * 0.6);
    let news: RailNews[] = [];
    for (let seed = 1; g.companies[road]!.controller === PLAYER && seed < 40; seed++) {
      g.seed = seed;
      suit(g, win);
      news = months(g, 1);
    }
    expect(g.companies[road]!.controller).toBe(BOARD);
    expect(news.some((n) => n.pop === 'verdict')).toBe(true);
    expect(g.holdings[road]).toBeGreaterThan(0);
    expect(canTakeControl(g, road)).toBe(false);
    expect(canStand(g, road)).toBe(false);
    months(g, PARTED_MONTHS + 1);
    expect(g.parted).toBeUndefined();
    expect(canTakeControl(g, road)).toBe(true);
  });

  it('go better for you with counsel and a judge, and worse for a rival with your evidence', () => {
    const g = fresh();
    const s = suit(g, { strength: 0.4 });
    const bare = suitOdds(g, s);
    const after = railStep(g, { type: 'trustSuit', suit: s.id, move: 'counsel' });
    expect(after.cash).toBeLessThan(g.cash);
    expect(suitOdds(after, after.trustSuits![0]!)).toBeLessThan(bare - 0.08);
    after.judges = { Pennsylvania: 12 };
    expect(suitOdds(after, after.trustSuits![0]!)).toBeLessThan(bare - 0.25);
    expect(railStep(after, { type: 'trustSuit', suit: s.id, move: 'counsel' })).toBe(after);
    expect(railStep(after, { type: 'trustSuit', suit: s.id, move: 'evidence' })).toBe(after);
    const his = suit(g, { who: 'thomson', strength: 0.2 });
    const helped = railStep(g, { type: 'trustSuit', suit: his.id, move: 'evidence' });
    expect(suitOdds(helped, helped.trustSuits![0]!)).toBeGreaterThan(suitOdds(g, his));
  });

  it('can be settled for the smallest road, and then there is peace', () => {
    const g = fresh();
    const ids = corner(g, 'Pennsylvania', PLAYER);
    g.outcries = { Pennsylvania: { who: PLAYER, share: 1, heat: 0.8, named: true } };
    const s = suit(g, { left: SUIT_MONTHS });
    const road = roadAtStake(g, s, true)!;
    expect(road).not.toBe(roadAtStake(g, s));
    const after = railStep(g, { type: 'trustSuit', suit: s.id, move: 'settle' });
    expect(after.trustSuits).toBeUndefined();
    expect(ids.filter((id) => after.companies[id]!.controller === PLAYER)).toHaveLength(ids.length - 1);
    expect(after.companies[road]!.controller).toBe(BOARD);
    expect(after.outcries!.Pennsylvania!.rest).toBe(g.year * 12 + g.month - 1 + REST_MONTHS);
  });

  it('are harder to win against a holding company in a state court, until the federal ones find it', () => {
    const g = fresh();
    const s = suit(g, { strength: 0.3 });
    const bare = suitOdds(g, s);
    corner(g, 'Pennsylvania', PLAYER);
    g.year = 1890;
    const after = railStep(g, { type: 'holdingCharter' });
    expect(after.shields![PLAYER]).toBeDefined();
    expect(suitOdds(after, s)).toBeLessThan(bare - 0.1);
    after.year = 1904;
    expect(suitOdds(after, { ...s, body: CONGRESS })).toBeGreaterThan(bare);
  });

  it('under the federal act come slowly, and unevenly', () => {
    expect(shermanReach({ year: 1890, month: 6 }, 'roads').odds).toBe(0);
    for (const what of ['roads', 'pool', 'trade'] as const) expect(shermanReach({ year: 1905, month: 1 }, what).odds).toBeGreaterThan(shermanReach({ year: 1892, month: 1 }, what).odds * 3);
    expect(shermanReach({ year: 1898, month: 1 }, 'pool').bench).toBeGreaterThan(0);
    expect(shermanReach({ year: 1898, month: 1 }, 'trade').bench).toBeLessThan(0);
  });
});

describe('building one', () => {
  it('gathers a trade into a trust that holds up the price', () => {
    let g = fresh();
    furnaces(g);
    expect(tradesFor(g)).toContain('furnace');
    for (let seed = 1; trustProblem(g, 'furnace', 'form') && seed < 30; seed++) g.seed = seed;
    expect(trustProblem(g, 'furnace', 'form')).toBeNull();
    const city = g.industries![0]!.city;
    const was = marketPrice(planContext(g, worldOf(g)), 'furnace', 0, city);
    g = railStep(g, { type: 'worksTrust', kind: 'furnace', move: 'form' });
    const t = trustIn(g, 'furnace')!;
    expect(t.by).toBe(PLAYER);
    expect(t.cos.length).toBeGreaterThan(1);
    expect(t.lift).toBeCloseTo(liftAt(t.share));
    expect(marketPrice(planContext(g, worldOf(g)), 'furnace', 0, city) / was).toBeCloseTo(1 + t.lift, 5);
    const back = parseSave(stringifySave(g));
    expect(back.trusts).toEqual(g.trusts);
    g = railStep(g, { type: 'worksTrust', kind: 'furnace', move: 'leave' });
    expect(trustIn(g, 'furnace')?.cos.includes(8001) ?? false).toBe(false);
  });

  it('needs a third of the trade and three works', () => {
    const g = fresh();
    furnaces(g);
    g.industries![0]!.size = 0;
    expect(tradeOf(g, 'furnace').cos.find((x) => x.who === PLAYER)!.share).toBeLessThan(0.3);
    expect(trustProblem(g, 'furnace', 'form')).toContain('30%');
    g.rivalWorks = g.rivalWorks!.slice(0, 1);
    expect(trustProblem(g, 'furnace', 'form')).toContain('too few');
    expect(trustProblem(g, 'farm', 'form')).toBe('Not here.');
  });

  it('asks the roads that compete with yours into a pool, once a year', () => {
    const g = fresh();
    g.pools = [];
    const road = Object.keys(g.companies).find((id) => { const c = structuredClone(g); c.companies[id]!.controller = PLAYER; return poolAnswers(c, id).yes.length > 0; })!;
    g.companies[road]!.controller = PLAYER;
    g.companies[road]!.rateIndex = 0.8;
    const yes = poolAnswers(g, road).yes;
    const after = railStep(g, { type: 'proposePool', railroad: road });
    expect(poolOf(after, road)!.members).toEqual([road, ...yes]);
    expect(chargeOf(after, { roads: [road] })).toBeCloseTo(1, 1);
    after.pools = [];
    expect(railStep(after, { type: 'proposePool', railroad: road })).toBe(after);
    (after.federal ??= { bills: [], passed: [] } as never).passed.push('interstate');
    after.poolAsked = {};
    expect(railStep(after, { type: 'proposePool', railroad: road })).toBe(after);
  });

  it('is kept in a saved game', () => {
    const g = fresh();
    corner(g, 'Pennsylvania', PLAYER);
    g.outcries = { Pennsylvania: { who: PLAYER, share: 1, heat: 0.8, named: true, rest: 22500 } };
    suit(g, { left: 5, counsel: true });
    g.parted = { erie: { who: PLAYER, until: 22600 } };
    g.shields = { [PLAYER]: 22400 };
    g.poolAsked = { erie: 22400 };
    const back = parseSave(stringifySave(g));
    for (const k of ['outcries', 'trustSuits', 'parted', 'shields', 'poolAsked'] as const) expect(back[k]).toEqual(g[k]);
    expect(hasLaw(back, 'Pennsylvania', 'rivalRoads')).toBe(false);
  });
});
