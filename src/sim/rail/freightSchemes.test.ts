import { describe, expect, it } from 'vitest';
import { hurt } from './grudges';
import {
  asksOf, askTerms, auction, bargainOut, bidOf, EVEN_CUT, evenOut, evenPlan, evenProblem, freightHere, freightMonth, LETTER_MONTHS, lookAt, MOST_BACK, mostFor, ownerOf, roadsFor, runnersFor, shortOfTraffic, STEP, TERM, worksBy, type Look,
} from './freightSchemes';
import { dealFor, evenerFor, evenTogether, type FreightAsk } from './freightTerms';
import type { RivalWorks } from './capitalists';
import { PLAYER } from './control';
import { Rng } from '../rng';
import { monthIndex, type WorksKind } from './industry';
import { grudge } from './grudges';
import { newRailGame, railStep, standardRate, worldOf, type RailGameState, type RailNews } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { validAction } from './actionValidation';
import { asWorks } from './worksCompany';

const OPENING = newRailGame('trunk-lines-1865', 1);
/** The opening, with nobody short of traffic to blur the answers. */
const game = (): RailGameState => structuredClone(OPENING);
const plant = (id: number, city: string, kind: WorksKind = 'flourmill', size = 2): RivalWorks => ({ id, kind, city, name: `${city} works ${id}`, owner: `${city} men ${id}`, size, building: 0, yield: 1, invested: 100_000, founded: [1865, 1], earn: 1000 });
const theirs = (g: RailGameState, id: number, city: string, kind?: WorksKind, size?: number) => { (g.rivalWorks ??= []).push(plant(id, city, kind, size)); return -id; };
const mine = (g: RailGameState, id: number, city: string, kind?: WorksKind) => { (g.industries ??= []).push({ ...asWorks(plant(id, city, kind)), id }); return id; };
const give = (g: RailGameState, road: string, to: string) => {
  const c = g.companies[road]!;
  delete c.stakes[c.controller];
  c.controller = to;
  if (to === PLAYER) g.holdings[road] = Math.round(c.shares * 0.6);
};
const look = (g: RailGameState, id: number): Look => lookAt(g, worksBy(g, id)!);
const man = (g: RailGameState, id: string) => worldOf(g).scenario.barons.find((b) => b.id === id)!;
const texts = (news: RailNews[]) => news.map((n) => n.text).join('\n');
const NYC = 'ny-central';
const ERIE = 'erie';

describe('how a road answers a works owner', () => {
  it('pays more for freight another road has than for freight it has already', () => {
    const g = game();
    const l = look(g, theirs(g, 50, 'buffalo'));
    const [has, other] = runnersFor(l);
    expect(has!.road).toBe(NYC);
    expect(other!.road).toBe(ERIE);
    const here = mostFor(l, NYC);
    const there = mostFor(l, ERIE);
    expect(there.cut).toBeGreaterThan(here.cut);
    expect(there.cut).toBeLessThanOrEqual(MOST_BACK);
    expect(there.why).not.toBe('');
  });

  it('gives in when it is short of traffic', () => {
    const g = game();
    const id = theirs(g, 50, 'buffalo');
    const before = mostFor(look(g, id), NYC).cut;
    expect(shortOfTraffic(g, NYC)).toBeUndefined();
    g.companies[NYC]!.warMonths = 4;
    expect(shortOfTraffic(g, NYC)).toMatch(/rate war/);
    const after = mostFor(look(g, id), NYC);
    expect(after.cut).toBeGreaterThan(before);
    expect(after.why).toMatch(/rate war/);
  });

  it('refuses for a pool, a receiver, a grudge and a broken bargain, and says so', () => {
    const g = game();
    const id = theirs(g, 50, 'albany');
    const road = 'hudson-river';
    expect(mostFor(look(g, id), road).cut).toBeGreaterThan(0);
    g.pools.push({ id: 900, members: [road, NYC], invited: [], formed: { year: 1865, month: 1 } } as never);
    expect(mostFor(look(g, id), road)).toMatchObject({ cut: 0, why: expect.stringMatching(/word to the pool/) });
    g.pools = [];
    g.companies[road]!.receivership = 6;
    expect(mostFor(look(g, id), road)).toMatchObject({ cut: 0, why: expect.stringMatching(/receiver/) });
    g.companies[road]!.receivership = 0;
    const own = mine(g, 60, 'albany');
    expect(mostFor(look(g, own), road).cut).toBeGreaterThan(0);
    for (const kind of ['raid', 'war', 'papers'] as const) hurt(g, 'vanderbilt', PLAYER, kind, road);
    expect(grudge(g, man(g, 'vanderbilt'), PLAYER)).toBeGreaterThan(0.45);
    expect(mostFor(look(g, own), road).cut).toBe(0);
    delete g.baronGrudges;
    g.freight = { next: 1, deals: [], offers: [], asks: [], eveners: [], seen: { [`broke:${own}|${road}`]: monthIndex(g.year, g.month) - 3 } };
    expect(mostFor(look(g, own), road)).toMatchObject({ cut: 0, why: expect.stringMatching(/broken/) });
  });

  it('holds something back until it sees another road\'s letter', () => {
    const g = game();
    const l = look(g, theirs(g, 50, 'buffalo'));
    const most = mostFor(l, ERIE).cut;
    expect(bidOf(l, ERIE).cut).toBeCloseTo(Math.max(STEP, most - STEP), 5);
    const against = bidOf(l, ERIE, { road: NYC, cut: STEP });
    expect(against.cut).toBeCloseTo(2 * STEP, 5);
    expect(bidOf(l, ERIE, { road: NYC, cut: MOST_BACK }).cut).toBe(0);
  });
});

describe('two roads for one freight', () => {
  it('go against each other, and the works takes the better letter', () => {
    const g = game();
    const id = theirs(g, 50, 'buffalo');
    const l = look(g, id);
    const news: RailNews[] = [];
    const d = auction(l, runnersFor(l), news)!;
    expect([NYC, ERIE]).toContain(d.railroad);
    expect(dealFor(g, id)).toBe(d);
    expect(d.until - d.since).toBe(TERM);
    expect(d.cut).toBeGreaterThanOrEqual(STEP - 1e-9);
    // Nobody tells you.
    expect(news).toEqual([]);
    expect(d.known).toBeUndefined();
    // The works is better off for it.
    expect(l.on(d.railroad, d.cut).net).toBeGreaterThan(l.plan.net);
  });

  it('pay in cash what the works saves, month by month', () => {
    const g = game();
    const id = theirs(g, 50, 'buffalo');
    const l = look(g, id);
    const d = auction(l, runnersFor(l), [])!;
    const owed = d.cut * l.on(d.railroad, d.cut).carriers[d.railroad]! / (1 - d.cut);
    const next = railStep(g, { type: 'endTurn' });
    const now = dealFor(next, id)!;
    expect(now.last!.paid).toBeGreaterThan(0.6 * owed);
    expect(now.last!.paid).toBeLessThan(1.4 * owed);
    expect(now.paid).toBe(now.last!.paid);
  }, 30_000);
});

describe('your own works', () => {
  it('can take one road\'s letter to another, and sign the better one', () => {
    let g = game();
    const id = mine(g, 60, 'buffalo');
    expect(roadsFor(g, id)!.rows.map((r) => r.road)).toEqual(expect.arrayContaining([NYC, ERIE]));
    g = railStep(g, { type: 'freightAsk', works: id, railroad: ERIE });
    const first = g.freight!.offers.find((o) => o.railroad === ERIE)!.cut;
    expect(first).toBeGreaterThan(0);
    // It has given its answer, and will not hear the same thing again.
    expect(railStep(g, { type: 'freightAsk', works: id, railroad: ERIE })).toBe(g);
    g = railStep(g, { type: 'freightAsk', works: id, railroad: NYC });
    const back = g.freight!.offers.find((o) => o.railroad === NYC)?.cut;
    if (back !== undefined) {
      expect(back).toBeGreaterThanOrEqual(first - 1e-9);
      if (back > first) {
        g = railStep(g, { type: 'freightAsk', works: id, railroad: ERIE });
        expect(g.freight!.offers.find((o) => o.railroad === ERIE)?.cut ?? first).toBeGreaterThanOrEqual(first);
      }
    } else expect(texts(g.news)).toMatch(/NY Central will pay .* nothing back/);
    const signed = railStep(g, { type: 'freightSign', works: id, railroad: ERIE });
    expect(dealFor(signed, id)).toMatchObject({ railroad: ERIE, works: id });
    expect(signed.freight!.offers).toEqual([]);
    expect(roadsFor(signed, id)!.rows.every((r) => r.problem)).toBe(true);
    const ended = railStep(signed, { type: 'freightEnd', id: dealFor(signed, id)!.id });
    expect(dealFor(ended, id)).toBeUndefined();
    expect(mostFor(look(ended, id), ERIE).cut).toBe(0);
  });

  it('cannot sign what nobody has offered, or go to a road of your own', () => {
    const g = game();
    const id = mine(g, 60, 'buffalo');
    expect(railStep(g, { type: 'freightSign', works: id, railroad: ERIE })).toBe(g);
    give(g, ERIE, PLAYER);
    expect(railStep(g, { type: 'freightAsk', works: id, railroad: ERIE })).toBe(g);
    expect(validAction({ type: 'freightAsk', works: -3, railroad: ERIE })).toBe(false);
    expect(validAction({ type: 'freightAnswer', id: 1, cut: 2 })).toBe(false);
    expect(validAction({ type: 'freightAnswer', id: 1, cut: 0.1 })).toBe(true);
  });

  it('lets a letter lapse after two months', () => {
    let g = game();
    const id = mine(g, 60, 'buffalo');
    g = railStep(g, { type: 'freightAsk', works: id, railroad: ERIE });
    g.freight!.offers[0]!.at -= LETTER_MONTHS;
    freightMonth(g, []);
    expect(g.freight!.offers).toEqual([]);
  });
});

describe('an owner who comes to your road', () => {
  const asked = (over: Partial<FreightAsk> = {}) => {
    const g = game();
    give(g, NYC, PLAYER);
    const id = theirs(g, 50, 'buffalo');
    g.freight = { next: 8, deals: [], offers: [], asks: [{ id: 7, made: monthIndex(g.year, g.month), works: id, railroad: NYC, cut: 0.2, rival: ERIE, bid: 0.15, ...over }], eveners: [], seen: {} };
    return { g, id };
  };

  it('shows what each answer is worth to it', () => {
    const { g } = asked();
    const t = askTerms(g, g.freight!.asks[0]!)!;
    expect(t.cuts.map((c) => c.cut)).toEqual([0.05, 0.1, 0.15, 0.2, 0.25, 0.3]);
    for (let i = 1; i < t.cuts.length; i++) expect(t.cuts[i]!.gain).toBeLessThan(t.cuts[i - 1]!.gain);
  });

  it('takes the other road\'s letter if you refuse him', () => {
    const { g, id } = asked();
    const next = railStep(g, { type: 'freightAnswer', id: 7, cut: 0 });
    expect(asksOf(next)).toEqual([]);
    expect(dealFor(next, id)).toMatchObject({ railroad: ERIE, cut: 0.15, from: NYC, known: true });
    expect(texts(next.news)).toMatch(/takes the Erie's offer/);
  });

  it('sends you his freight at a price nobody will better', () => {
    const { g, id } = asked();
    const next = railStep(g, { type: 'freightAnswer', id: 7, cut: MOST_BACK });
    expect(dealFor(next, id)).toMatchObject({ railroad: NYC, cut: MOST_BACK });
  });

  it('is refused by silence after two months, and has nowhere to go without a letter', () => {
    const { g, id } = asked();
    delete g.freight!.asks[0]!.rival;
    delete g.freight!.asks[0]!.bid;
    g.freight!.asks[0]!.made -= LETTER_MONTHS;
    const news: RailNews[] = [];
    freightMonth(g, news);
    expect(asksOf(g).some((a) => a.id === 7)).toBe(false);
    expect(dealFor(g, id)).toBeUndefined();
    expect(texts(news)).toMatch(/nobody else to go to/);
  });
});

describe('an agreement of a trade', () => {
  const trade = () => {
    const g = game();
    g.year = 1871;
    theirs(g, 50, 'buffalo');
    theirs(g, 51, 'dunkirk');
    return g;
  };

  it('needs two owners, two roads that compete and the year for it', () => {
    const g = trade();
    const plan = evenPlan(g, 'flour')!;
    expect(plan.works).toEqual([-50, -51]);
    expect(plan.roads.map((r) => r.road)).toEqual(expect.arrayContaining([NYC, ERIE]));
    expect(plan.roads.reduce((s, r) => s + r.part, 0)).toBeCloseTo(1, 1);
    expect(plan.roads.every((r) => r.yes !== undefined && r.why)).toBe(true);
    g.year = 1866;
    expect(evenPlan(g, 'flour')).toBeNull();
    g.year = 1871;
    g.rivalWorks = g.rivalWorks!.filter((r) => r.id !== 51);
    expect(evenPlan(g, 'flour')).toBeNull();
  });

  /** One your road is asked into, and joins. */
  const joined = (drawback?: number) => {
    const g = trade();
    // One mill is left out of it.
    theirs(g, 52, 'rochester');
    give(g, NYC, PLAYER);
    g.companies[NYC]!.rateIndex = 0.7;
    g.freight = { next: 8, deals: [], offers: [], asks: [{ id: 7, made: monthIndex(g.year, g.month), works: -50, railroad: NYC, cut: EVEN_CUT, even: { trade: 'flour', works: [-50, -51], roads: [ERIE], ...(drawback ? { drawback } : {}) } }], eveners: [], seen: {} };
    return railStep(g, { type: 'evenAnswer', id: 7, yes: true });
  };

  it('shares the freight out, puts the rates back up, and keeps the peace', () => {
    const g = joined();
    const e = evenerFor(g, -50)!;
    expect(Object.keys(e.roads).sort()).toEqual([ERIE, NYC]);
    expect(e.roads[NYC]! + e.roads[ERIE]!).toBeCloseTo(1, 2);
    expect(g.companies[NYC]!.rateIndex).toBeGreaterThanOrEqual(standardRate(g, NYC) * 0.95);
    expect(evenTogether(g, NYC, ERIE)).toBe(true);
    expect(e.known).toBe(true);
    const left = railStep(g, { type: 'evenLeave', id: e.id });
    expect(left.freight!.eveners).toEqual([]);
  });

  it('comes to nothing if you say no and it needs you', () => {
    const g = trade();
    give(g, NYC, PLAYER);
    g.freight = { next: 8, deals: [], offers: [], asks: [{ id: 7, made: 0, works: -50, railroad: NYC, cut: EVEN_CUT, even: { trade: 'flour', works: [-50, -51], roads: [ERIE] } }], eveners: [], seen: {} };
    const next = railStep(g, { type: 'evenAnswer', id: 7, yes: false });
    expect(next.freight!.eveners).toEqual([]);
    expect(texts(next.news)).toMatch(/could not be done without you/);
  });

  it('pays the works back, and more with a drawback', () => {
    const plain = railStep(joined(), { type: 'endTurn' });
    const greedy = railStep(joined(0.05), { type: 'endTurn' });
    const a = evenerFor(plain, -50);
    const z = evenerFor(greedy, -50);
    expect(a?.last).toBeGreaterThan(0);
    if (z) expect(z.last!).toBeGreaterThan(a!.last!);
  }, 60_000);

  it('ends when a road in it cuts its rates', () => {
    const g = joined();
    g.companies[ERIE]!.rateIndex = 0.5 * standardRate(g, ERIE);
    const news: RailNews[] = [];
    freightMonth(g, news);
    expect(g.freight!.eveners).toEqual([]);
    expect(texts(news)).toMatch(/cuts its rates, and the agreement/);
  });

  it('costs you your name when it comes out, twice over with a drawback', () => {
    const plain = joined();
    const greedy = joined(0.05);
    const news: RailNews[] = [];
    const at = [plain.notoriety, greedy.notoriety];
    evenOut(plain, plain.freight!.eveners[0]!, news);
    evenOut(greedy, greedy.freight!.eveners[0]!, news);
    expect(plain.freight!.eveners).toEqual([]);
    expect(greedy.notoriety - at[1]!).toBe(2 * (plain.notoriety - at[0]!));
    expect(news.every((n) => n.pop === 'exposed')).toBe(true);
  });

  it('can be got up from your own works, once a year', () => {
    const g = trade();
    const id = mine(g, 60, 'buffalo');
    expect(evenProblem(g, id)).toBeNull();
    const next = railStep(g, { type: 'evenAsk', works: id });
    expect(next).not.toBe(g);
    expect(evenProblem(next, id)).not.toBeNull();
    expect(texts(next.news)).toMatch(/agreement|share out the freight/);
  });
});

describe('when a bargain comes out', () => {
  it('is off, breaks the road\'s pool, and the road that lost the freight remembers', () => {
    const g = game();
    const id = theirs(g, 50, 'albany');
    const now = monthIndex(g.year, g.month);
    g.pools.push({ id: 900, members: ['hudson-river', NYC], invited: [], formed: { year: 1865, month: 1 } } as never);
    g.freight = { next: 2, deals: [{ id: 1, works: id, railroad: 'hudson-river', cut: 0.2, since: now - 5, until: now + 19, paid: 9000, from: ERIE }], offers: [], asks: [], eveners: [], seen: {} };
    const news: RailNews[] = [];
    bargainOut(g, g.freight.deals[0]!, new Rng(1), news);
    expect(g.freight.deals).toEqual([]);
    expect(g.pools).toEqual([]);
    expect(texts(news)).toMatch(/secret bargain with/);
    expect(grudge(g, man(g, 'drew'), 'vanderbilt')).toBeGreaterThan(0);
  });

  it('follows a works that is sold, and lapses when it is shut', () => {
    const g = game();
    const id = theirs(g, 50, 'albany');
    const now = monthIndex(g.year, g.month);
    g.freight = { next: 2, deals: [{ id: 1, works: id, railroad: 'hudson-river', cut: 0.2, since: now, until: now + 24, paid: 0 }], offers: [], asks: [], eveners: [], seen: {} };
    freightMonth(g, []);
    expect(dealFor(g, id)).toBeDefined();
    expect(ownerOf(g, worksBy(g, id)!)).toBe('');
    g.rivalWorks = g.rivalWorks!.filter((r) => r.id !== 50);
    freightMonth(g, []);
    expect(dealFor(g, id)).toBeUndefined();
  });
});

describe('the books', () => {
  it('are kept in a save, and a bad one is refused', () => {
    const g = game();
    const id = theirs(g, 50, 'buffalo');
    const now = monthIndex(g.year, g.month);
    g.freight = {
      next: 9, deals: [{ id: 1, works: id, railroad: ERIE, cut: 0.1, since: now, until: now + 24, paid: 10, last: { paid: 10, kept: 90 }, part: 0.1, from: NYC, known: true }],
      offers: [{ works: 60, railroad: ERIE, cut: 0.1, at: now }], asks: [{ id: 3, made: now, works: id, railroad: NYC, cut: 0.2, rival: ERIE, bid: 0.15 }],
      eveners: [{ id: 4, trade: 'flour', lead: id, works: [id], roads: { [NYC]: 0.6, [ERIE]: 0.4 }, cut: 0.1, drawback: 0.05, since: now, until: now + 36, paid: 0, last: 5 }], seen: { [`go:${id}`]: now },
    };
    const back = parseSave(stringifySave(g));
    expect(back.freight).toEqual(g.freight);
    const bad = structuredClone(g);
    (bad.freight!.deals[0] as { cut: unknown }).cut = 'much';
    expect(() => parseSave(stringifySave(bad))).toThrow();
  });

  it('open by themselves in an old save, and are not kept on another map', () => {
    const g = game();
    delete g.freight;
    freightMonth(g, []);
    expect(g.freight).toBeDefined();
    expect(freightHere(g)).toBe(true);
    const other = { ...g, scenarioId: 'japan-1881' };
    freightMonth(other, []);
    expect(other.freight).toBeUndefined();
    expect(freightHere(other)).toBe(false);
  });
});
