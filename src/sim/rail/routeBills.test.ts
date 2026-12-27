import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { PLAYER } from './control';
import { baronActive } from './rivals';
import { routeMoveProblem, BARON_ASK_CHANCE, grantRouteAsks, installment, RIVAL_OPPOSITION, ROUTE_RETRY_MONTHS, ROUTE_VOTE_MONTHS, routeVoteOdds, joins, openRouteBills, PRESS_SHARE_MIN, pressProblem, received, ROUTE_BILLS, ROUTE_LENDER, routeBillById, routeBillsMonth, routeBonus, routeClaimProblem, stillOwed } from './routeBills';
import { INDIANA_TIMELINE } from './eventsIndiana';
import { DEFAULT_SPEC, survey } from './building';
import { trackPrice } from './railPrice';

const ID = 'indiana-1840';
const ROAD = 'madison-indianapolis';

function game(): RailGameState {
  const g = newRailGame(ID, 3);
  g.companies[ROAD]!.controller = PLAYER;
  return g;
}

describe('Railroad Fever route bonus bills', () => {
  it('has five bills between towns on the map, each worth 60% of a direct line', () => {
    const g = game();
    const { network } = worldOf(g);
    expect(ROUTE_BILLS).toHaveLength(5);
    for (const b of ROUTE_BILLS) {
      expect(network.cities.has(b.from) && network.cities.has(b.to), b.id).toBe(true);
      const s = survey(network, b.from, b.to, { ...DEFAULT_SPEC, stops: 'direct' }, g.year, trackPrice(g, 'line', [b.from, b.to]))!;
      expect(routeBonus(g, routeBillById(b.id)!)).toBe(Math.round((s.cost * 0.6) / 1000) * 1000);
      expect(b.months).toBe(b.id === 'new-albany-lafayette' ? 60 : 36);
    }
  });

  it('only exists in Railroad Fever, and only for roads you run', () => {
    expect(routeClaimProblem(newRailGame('trunk-lines-1865', 3), 'lafayette-michigan-city', 'pennsylvania')).not.toBeNull();
    const g = newRailGame(ID, 3);
    expect(routeClaimProblem(g, 'lafayette-michigan-city', ROAD)).toBe('Not a road you run.');
  });

  it('pays a third on the claim, a third on new track and a third on arrival, interest free for twenty years', () => {
    let g = game();
    const c0 = g.companies[ROAD]!;
    const cash = c0.treasury, bonds = c0.bonds, interest = c0.bondInterest;
    g = grantRouteAsks(railStep(g, { type: 'claimRouteBill', bill: 'jeffersonville-indianapolis', railroad: ROAD }));
    const claim = g.routeBills!['jeffersonville-indianapolis']!;
    expect(claim.paid).toBe(1);
    const c = g.companies[ROAD]!;
    const first = installment(claim.total, 1);
    expect(c.treasury).toBeCloseTo(cash + first);
    expect(c.bonds).toBeCloseTo(bonds + first);
    expect(c.bondInterest).toBe(interest);
    const issue = c.issues!.find((i) => i.bank === ROUTE_LENDER)!;
    expect(issue).toMatchObject({ rate: 0, year: 1840 + 20, amount: first });
    // Nobody else can have it now.
    expect(routeClaimProblem(g, 'jeffersonville-indianapolis', ROAD)).toBe('Already claimed.');

    g = structuredClone(g);
    routeBillsMonth(g, []);
    expect(g.routeBills!['jeffersonville-indianapolis']!.paid).toBe(1);
    g.built.push({ railroad: ROAD, from: 'jeffersonville', to: 'columbus', miles: 60 });
    routeBillsMonth(g, []);
    expect(g.routeBills!['jeffersonville-indianapolis']!.paid).toBe(2);
    g.built.push({ railroad: ROAD, from: 'columbus', to: 'indianapolis', miles: 50 });
    expect(joins(g, ROAD, 'jeffersonville', 'indianapolis')).toBe(true);
    routeBillsMonth(g, []);
    const done = g.routeBills!['jeffersonville-indianapolis']!;
    expect(done.status).toBe('done');
    expect(received(done)).toBe(done.total);
    expect(g.companies[ROAD]!.issues!.find((i) => i.bank === ROUTE_LENDER)!.amount).toBe(done.total);
  });

  it('calls in what was lent when the road misses its deadline', () => {
    let g = game();
    g = grantRouteAsks(railStep(g, { type: 'claimRouteBill', bill: 'lafayette-michigan-city', railroad: ROAD }));
    g = structuredClone(g);
    const after = g.companies[ROAD]!.treasury;
    const lent = installment(g.routeBills!['lafayette-michigan-city']!.total, 1);
    g.year += 3;
    const news: { text: string }[] = [];
    routeBillsMonth(g, news as never);
    expect(g.routeBills!['lafayette-michigan-city']!.status).toBe('forfeit');
    expect(g.companies[ROAD]!.treasury).toBeCloseTo(after - lent);
    expect(g.companies[ROAD]!.issues?.some((i) => i.bank === ROUTE_LENDER) ?? false).toBe(false);
    expect(news.some((n) => n.text.includes('calls in'))).toBe(true);
  });

  it('gives New Albany to Lafayette five years', () => {
    let g = game();
    g = grantRouteAsks(railStep(g, { type: 'claimRouteBill', bill: 'new-albany-lafayette', railroad: ROAD }));
    g = structuredClone(g);
    g.year += 3;
    routeBillsMonth(g, []);
    expect(g.routeBills!['new-albany-lafayette']!.status).toBe('building');
    g.year += 2;
    routeBillsMonth(g, []);
    expect(g.routeBills!['new-albany-lafayette']!.status).toBe('forfeit');
  });

  it('withdraws an unclaimed bill for good once any road joins its towns', () => {
    const g = structuredClone(game());
    expect(openRouteBills(g)).toHaveLength(5);
    g.built.push({ railroad: 'madison-indianapolis', from: 'terre-haute', to: 'indianapolis', miles: 90 });
    expect(routeClaimProblem(g, 'terre-haute-indianapolis', ROAD)).toMatch(/Withdrawn/);
    const news: { text: string }[] = [];
    routeBillsMonth(g, news as never);
    expect(g.routeBillsWithdrawn).toEqual(['terre-haute-indianapolis']);
    expect(news[0]!.text).toContain('repeals');
    // It stays gone even if that track is lost again.
    g.built.pop();
    expect(openRouteBills(g).map((b) => b.id)).not.toContain('terre-haute-indianapolis');
    expect(routeClaimProblem(g, 'terre-haute-indianapolis', ROAD)).toMatch(/Withdrawn/);
  });

  it('repeals every bill when Indiana defaults, and stops paying on claims', () => {
    let g = game();
    g = grantRouteAsks(railStep(g, { type: 'claimRouteBill', bill: 'jeffersonville-indianapolis', railroad: ROAD }));
    g = structuredClone(g);
    const lent = received(g.routeBills!['jeffersonville-indianapolis']!);
    INDIANA_TIMELINE.find((e) => e.id === 'in-default')!.run(g, []);
    expect(g.defaulted).toEqual(['Indiana']);
    const news: { text: string }[] = [];
    routeBillsMonth(g, news as never);
    expect(openRouteBills(g)).toEqual([]);
    expect(routeClaimProblem(g, 'lafayette-michigan-city', ROAD)).toMatch(/bankrupt/);
    const claim = g.routeBills!['jeffersonville-indianapolis']!;
    expect(claim.status).toBe('stopped');
    expect(news).toHaveLength(1);
    // New track and the deadline both pass without a dollar moving: the road keeps and owes what it had.
    g.built.push({ railroad: ROAD, from: 'jeffersonville', to: 'columbus', miles: 60 });
    g.year += 4;
    routeBillsMonth(g, news as never);
    expect(news).toHaveLength(1);
    expect(claim.paid).toBe(1);
    expect(g.companies[ROAD]!.issues!.find((i) => i.bank === ROUTE_LENDER)!.amount).toBe(lent);
  });

  it('lets a great lobbyist, a boss and friends in the house press once for part of what is owed', () => {
    let g = game();
    g = grantRouteAsks(railStep(g, { type: 'claimRouteBill', bill: 'jeffersonville-indianapolis', railroad: ROAD }));
    g = structuredClone(g);
    g.defaulted = ['Indiana'];
    routeBillsMonth(g, []);
    const id = 'jeffersonville-indianapolis';
    expect(pressProblem(g, id)).toMatch(/lobbyist.*boss.*influence/);
    g.lobbyHire = 'hanley';
    g.bosses = { mine: { bright: { since: 0 } }, sold: {}, fallen: {} };
    g.lobbyInfluence = { Indiana: 0.5 };
    expect(pressProblem(g, id)).toMatch(/influence/);
    g.lobbyInfluence = { Indiana: 1 };
    expect(pressProblem(g, id)).toBeNull();
    const owed = stillOwed(g.routeBills![id]!);
    const before = g.companies[ROAD]!.treasury;
    g = railStep(g, { type: 'pressRouteBill', bill: id });
    const claim = g.routeBills![id]!;
    expect(claim.pressed).toBeGreaterThanOrEqual(Math.round((owed * PRESS_SHARE_MIN) / 1000) * 1000);
    expect(claim.pressed).toBeLessThan(owed);
    expect(g.companies[ROAD]!.treasury).toBeCloseTo(before + claim.pressed!);
    expect(g.companies[ROAD]!.issues!.find((i) => i.bank === ROUTE_LENDER)!.amount).toBe(received(claim));
    expect(g.lobbyInfluence!.Indiana).toBe(0);
    expect(pressProblem(g, id)).toBe('Already pressed.');
  });

  it('defaults in the July 1841 history of the scenario', () => {
    let g = game();
    while (g.year < 1841 || g.month < 8) g = railStep(g, { type: 'endTurn' });
    expect(g.defaulted).toContain('Indiana');
    expect(openRouteBills(g)).toEqual([]);
  });

  it('puts a claim before the house, which decides it in two months', () => {
    let g = game();
    g = railStep(g, { type: 'claimRouteBill', bill: 'jeffersonville-indianapolis', railroad: ROAD });
    expect(g.routeBills?.['jeffersonville-indianapolis']).toBeUndefined();
    expect(g.routeAsks!['jeffersonville-indianapolis']).toMatchObject({ railroad: ROAD });
    expect(openRouteBills(g).map((b) => b.id)).not.toContain('jeffersonville-indianapolis');
    expect(routeClaimProblem(g, 'jeffersonville-indianapolis', ROAD)).toBe('Already before the house.');
    g = structuredClone(g);
    routeBillsMonth(g, []);
    expect(g.routeAsks?.['jeffersonville-indianapolis']).toBeDefined();
    g.month += ROUTE_VOTE_MONTHS;
    const news: { text: string }[] = [];
    routeBillsMonth(g, news as never);
    expect(g.routeAsks?.['jeffersonville-indianapolis']).toBeUndefined();
    const won = g.routeBills?.['jeffersonville-indianapolis'];
    if (won) {
      expect(won).toMatchObject({ railroad: ROAD, paid: 1 });
      expect(news.some((n) => n.text.includes('legislature votes the'))).toBe(true);
    } else {
      // Refused: the road waits half a year to ask again, and anyone else may.
      expect(news.some((n) => n.text.includes('refuses'))).toBe(true);
      expect(routeClaimProblem(g, 'jeffersonville-indianapolis', ROAD)).toMatch(/refused/);
      g.month += ROUTE_RETRY_MONTHS;
      expect(routeClaimProblem(g, 'jeffersonville-indianapolis', ROAD)).toBeNull();
    }
  });

  it('gives the house worse odds of granting you a bill a baron wants for himself', () => {
    const g = game();
    const wanted = routeVoteOdds(g, 'jeffersonville-indianapolis', ROAD);
    const free = routeVoteOdds(g, 'new-albany-lafayette', ROAD);
    expect(free - wanted).toBeCloseTo(RIVAL_OPPOSITION);
  });

  it('starts four more barons in 1840, each after a bill, who charter roads to ask for them', () => {
    let g = newRailGame(ID, 4);
    const { scenario } = worldOf(g);
    const hunters = scenario.barons.filter((b) => b.aims?.bill && baronActive(g, b));
    expect(hunters.map((b) => b.id).sort()).toEqual(['fletcher', 'fowler', 'guthrie', 'hartpence']);
    expect(BARON_ASK_CHANCE).toBeGreaterThan(0);
    while (g.year < 1841 || g.month < 6) g = railStep(g, { type: 'endTurn' });
    const theirs = [...Object.values(g.routeBills ?? {}).map((c) => c.railroad), ...Object.values(g.routeAsks ?? {}).map((a) => a.railroad)];
    expect(theirs.length).toBeGreaterThan(0);
    for (const id of theirs) expect(hunters.map((b) => b.id)).toContain(g.companies[id]!.controller);
    // Their roads mean to build the line the bill pays for.
    for (const [billId, claim] of Object.entries(g.routeBills ?? {})) {
      const bill = routeBillById(billId)!;
      const route = g.indiana!.schemes[claim.railroad]!.route;
      expect([route[0], route[route.length - 1]]).toEqual([bill.from, bill.to]);
    }
  });

  it('lets you work a claim before the house with the same moves as any bill, for it or against it', () => {
    let g = game();
    g.cash = 1_000_000;
    g = railStep(g, { type: 'claimRouteBill', bill: 'new-albany-lafayette', railroad: ROAD });
    const before = routeVoteOdds(g, 'new-albany-lafayette', ROAD);
    expect(routeMoveProblem(g, 'new-albany-lafayette', 'governor')).toMatch(/Not on a bonus claim/);
    expect(routeMoveProblem(g, 'new-albany-lafayette', 'press')).toBeNull();
    g = railStep(g, { type: 'routeBillMove', bill: 'new-albany-lafayette', move: 'testify', side: 1 });
    g = railStep(g, { type: 'routeBillMove', bill: 'new-albany-lafayette', move: 'press', side: 1 });
    const after = routeVoteOdds(g, 'new-albany-lafayette', ROAD);
    expect(after).toBeGreaterThan(before);
    expect(routeMoveProblem(g, 'new-albany-lafayette', 'testify')).toMatch(/testified/);
    // Enough work carries the vote.
    g.routeAsks!['new-albany-lafayette']!.support = 0.3;
    g = structuredClone(g);
    g.month += ROUTE_VOTE_MONTHS;
    routeBillsMonth(g, []);
    expect(g.routeBills!['new-albany-lafayette']!.railroad).toBe(ROAD);
  });

  it("lets you work against a baron's claim", () => {
    let g = newRailGame(ID, 4);
    g.cash = 1_000_000;
    while (!Object.keys(g.routeAsks ?? {}).length) g = railStep(g, { type: 'endTurn' });
    const [billId, ask] = Object.entries(g.routeAsks!)[0]!;
    const before = routeVoteOdds(g, billId, ask.railroad);
    g = railStep(g, { type: 'routeBillMove', bill: billId, move: 'dinners', side: -1 });
    expect(routeVoteOdds(g, billId, ask.railroad)).toBeLessThan(before);
  });
});
