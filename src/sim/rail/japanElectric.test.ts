import { describe, expect, it } from 'vitest';
import { abroadHeld, allotmentProblem, stageOfIssue } from './abroad';
import { branchesNear, branchKey, branchProblem, sooner, SOONER } from './branchLines';
import { PLAYER } from './control';
import { foundCompanies, monthAt } from './datedHistory';
import {
  alongYourLines, electricBoost, electricFounding, electricMonth, electricOf, electricSaving, HOUSES_MONTHS, OPERA_FROM, operaProblem, siteProblem, sitesOf, siteYear, THROUGH_CARS, wiredPart, wiresCost, wiresProblem,
} from './electricRoads';
import { ALL_WIDE, gaugeMonth, gaugePlan, heldForGauge, LOCALS_WAIT, THREE_RAILS, wideWon } from './gaugeBill';
import { laterMonth } from './laterJapan';
import { LIGHT_LAW_JP, lightLines, lightMonth, lightProblem, lightQuote, MADE_GOOD_FROM } from './lightRailways';
import { CONGRESS } from './politics';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { riceCost, riceMonth, riceOpen, RIOTS } from './riceRiots';
import { makeSave, readSave } from './saveGame';
import { JAPANESE_CALENDAR } from './scenarios/japaneseCalendar';

const ROAD = 'jp-state';
const OPENINGS = JAPANESE_CALENDAR.openings;

/** A game set down in a month of a later year, with nothing in between having happened. */
function at(year: number, month: number): RailGameState {
  const g = newRailGame('japan-1881', 5, { name: 'Oda Nobuo' });
  g.year = year;
  g.month = month;
  g.cash = 5_000_000;
  // The Cabinet has long been a Diet.
  g.legislatures![CONGRESS] ??= structuredClone(g.legislatures!['the Cabinet']!);
  return g;
}
/** The same with the line between Kyoto, Osaka and Kobe in your hands. */
function mine(year: number, month: number, treasury = 50_000_000): RailGameState {
  const g = at(year, month);
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  delete c.crown;
  c.treasury = treasury;
  return g;
}
const month = (g: RailGameState, n: number, by: (s: RailGameState, news: RailNews[]) => void, news: RailNews[] = []) => {
  for (let i = 0; i < n; i++) {
    g.month += 1;
    if (g.month > 12) { g.month = 1; g.year += 1; }
    by(g, news);
  }
  return news;
};

describe('electric roads', () => {
  it('puts up wires from August 1904, a few miles a month, for more fares and less coal', () => {
    expect(wiresProblem(mine(1904, 7), ROAD)).toBeTruthy();
    expect(electricFounding(at(1904, 9), false)).toBeNull();
    expect(electricFounding(at(1904, 9), true)).toBeTruthy();
    expect(electricFounding(at(1905, 4), true)).toBeNull();
    let g = mine(1909, 1);
    expect(wiresProblem(at(1909, 1), ROAD)).toBeTruthy();
    const { network } = worldOf(g);
    const cost = wiresCost(g, network, ROAD);
    g = railStep(g, { type: 'electrify', railroad: ROAD });
    expect(wiresProblem(g, ROAD)).toBeTruthy();
    const before = g.companies[ROAD]!.treasury;
    month(g, 6, electricMonth);
    const part = wiredPart(g, network, ROAD);
    expect(part).toBeGreaterThan(0);
    expect(part).toBeLessThan(1);
    month(g, 40, electricMonth);
    expect(wiredPart(g, network, ROAD)).toBe(1);
    expect(before - g.companies[ROAD]!.treasury).toBeGreaterThan(cost * 0.9);
    const boost = electricBoost(g, network, ROAD)!;
    expect(boost.local!).toBeGreaterThan(1.2);
    expect(boost.coal!).toBeLessThan(1);
    expect(electricSaving(g, network, ROAD)).toBeLessThan(1);
  });

  it('leaves the linemen on their coils when the treasury is empty', () => {
    const g = railStep(mine(1909, 1, 0), { type: 'electrify', railroad: ROAD });
    const news = month(g, 5, electricMonth);
    expect(electricOf(g, ROAD)!.wired).toBe(0);
    expect(news.filter((n) => /coils/.test(n.text))).toHaveLength(1);
  });

  it('builds houses, a resort and a store beside the line, and books what they bring as local business', () => {
    let g = railStep(mine(1909, 1), { type: 'electrify', railroad: ROAD });
    expect(siteProblem(g, ROAD, 'houses', 'jp-kyoto')).toMatch(/electric/);
    month(g, 40, electricMonth);
    expect([g.year, g.month]).toEqual([1912, 5]);
    expect(siteProblem(g, ROAD, 'store', 'jp-osaka')).toBeTruthy();
    expect(operaProblem(g, ROAD)).toBeTruthy();
    g.companies[ROAD]!.results.push({ ...g.companies[ROAD]!.results.at(-1)!, revenue: { ...g.companies[ROAD]!.results.at(-1)!.revenue, local: 100_000 } });
    g = railStep(g, { type: 'lineSite', railroad: ROAD, kind: 'houses', city: 'jp-kyoto' });
    g = railStep(g, { type: 'lineSite', railroad: ROAD, kind: 'resort', city: 'jp-kyoto' });
    expect(sitesOf(g, ROAD).map((s) => s.kind)).toEqual(['houses', 'resort']);
    expect(siteProblem(g, ROAD, 'resort', 'jp-kobe')).toBeTruthy();
    const news = month(g, 12, electricMonth);
    expect(news.filter((n) => /houses at Kyoto|baths at Kyoto/.test(n.text))).toHaveLength(2);
    const [houses, resort] = sitesOf(g, ROAD);
    expect(houses!.last).toBeGreaterThan(0);
    expect(electricOf(g, ROAD)!.lift).toBeGreaterThan(0);
    expect(alongYourLines(g).sites).toBe(2);
    // The girls sing from 1913, and a resort with them brings in more.
    g.year = 1913; g.month = 8;
    expect(monthAt(1913, 8)).toBeGreaterThan(OPERA_FROM);
    const was = siteYear(resort!);
    g = railStep(g, { type: 'opera', railroad: ROAD });
    const now = siteYear(sitesOf(g, ROAD)[1]!);
    expect(now.earns + now.fares).toBeGreaterThan(was.earns + was.fares);
    expect(operaProblem(g, ROAD)).toBeTruthy();
    // The last of the installments is paid, and the people still ride.
    month(g, HOUSES_MONTHS, electricMonth);
    expect(sitesOf(g, ROAD)[0]!.left).toBeUndefined();
    expect(sitesOf(g, ROAD)[0]!.last).toBeGreaterThan(0);
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))));
    expect(sitesOf(back, ROAD)).toEqual(sitesOf(g, ROAD));
  });

  it('may be founded beside the state\'s own line, on the wide gauge, where a steam road may not', () => {
    const g = at(1907, 1);
    const found = (electric: boolean) => railStep(g, { type: 'found', name: 'Kyoto and Osaka Electric Railway', capital: 1_500_000, publicShares: 10_000, ...(electric ? { electric: true, wide: true } : {}), route: { from: 'jp-osaka', to: 'jp-kyoto' } });
    const id = (s: RailGameState) => Object.keys(s.companies).find((k) => s.companies[k]!.controller === PLAYER)!;
    const cars = found(true);
    expect(isWide(cars, id(cars))).toBe(true);
    expect(cars.projects.some((p) => p.railroad === id(cars))).toBe(true);
    expect(electricOf(cars, id(cars))).toBeDefined();
    const steam = found(false);
    expect(electricOf(steam, id(steam))).toBeUndefined();
  });
});
const isWide = (g: RailGameState, id: string) => worldOf(g).network.railroads.get(id)?.gauge === 'broad';

describe('light railways in Japan', () => {
  it('come with the law of August 1910, and the state makes the profit good from 1912', () => {
    expect(monthAt(1910, 8)).toBe(LIGHT_LAW_JP);
    expect(lightProblem(at(1910, 7), 'jp-yokohama', 8, 'narrow')).toBeTruthy();
    const g = at(1912, 3);
    const city = ['jp-yokohama', 'jp-otsu', 'jp-kobe'].find((c) => !lightProblem(g, c, 8, 'narrow'))!;
    expect(city).toBeDefined();
    expect(monthAt(g.year, g.month)).toBeGreaterThan(MADE_GOOD_FROM);
    const q = lightQuote(g, city, 8, 'narrow');
    expect(q.aid).toBeGreaterThan(0);
    expect(q.yours + q.aid).toBe(q.cost);
    const next = railStep(g, { type: 'buildLight', city, miles: 8, gauge: 'narrow' });
    expect(g.cash - next.cash).toBe(q.yours);
    month(next, q.months + 1, lightMonth);
    expect(lightLines(next)[0]!.building).toBe(0);
  });
});

describe('the South Manchuria\'s shares', () => {
  it('are asked for once, by name or through a friend, and not after the drawing', () => {
    const g = at(1906, 9);
    expect(stageOfIssue(g, 'mantetsu')).toBe('issue');
    expect(allotmentProblem(g, 'name')).toBeNull();
    const next = railStep(g, { type: 'allotment', how: 'name' });
    expect(abroadHeld(next, 'mantetsu')).toBeGreaterThan(0);
    expect(next.cash).toBeLessThan(g.cash);
    expect(allotmentProblem(next, 'friend')).toBeTruthy();
    expect(allotmentProblem(at(1909, 1), 'name')).toBeTruthy();
  });
});

describe('the wide gauge bill', () => {
  it('is lost twice if nobody moves it', () => {
    const g = at(1910, 12);
    const news = month(g, 100, gaugeMonth);
    expect(gaugePlan(g)).toMatchObject({ went: { first: 'lost', second: 'lost' } });
    expect(wideWon(g)).toBe(false);
    expect(news.map((n) => n.text).join(' ')).toMatch(/committee.*Mr\. Hara/s);
    expect(heldForGauge(g, OPENINGS.find((o) => o[0] === ROAD && o[4] === 1922)!)).toBe(false);
  });

  it('takes a move at half its weight, and relays the trunk lines if it is carried', () => {
    let g = at(1910, 12);
    month(g, 1, gaugeMonth);
    const before = gaugePlan(g)!.bill!.support;
    g = railStep(g, { type: 'gaugeBill', move: 'testify', side: 1 });
    const after = gaugePlan(g)!.bill!.support;
    expect(after).not.toBe(before);
    expect(Math.abs(after - before)).toBeLessThan(0.12);
    expect(railStep(g, { type: 'gaugeBill', move: 'amend', side: 1 })).toBe(g);
    gaugePlan(g)!.bill!.support = 0.2;
    month(g, 2, gaugeMonth);
    expect(wideWon(g)).toBe(true);
    const branch = OPENINGS.find((o) => o[0] === ROAD && o[4] === 1912)!;
    expect(heldForGauge(g, branch)).toBe(true);
    month(g, THREE_RAILS, gaugeMonth);
    expect(g.gauges![ROAD]).toBe('mixed');
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g)))).japan!.gauge).toEqual(g.japan!.gauge);
    month(g, ALL_WIDE - THREE_RAILS, gaugeMonth);
    expect(g.gauges![ROAD]).toBe('broad');
    g.year = 1912 + LOCALS_WAIT / 12 + 1;
    expect(heldForGauge(g, branch)).toBe(false);
  });

  it('lets the cars of a wide electric road run through', () => {
    const g = mine(1912, 1);
    g.japan!.electric = { [ROAD]: { wired: 10_000, spent: 0 } };
    g.gauges = { ...g.gauges, [ROAD]: 'broad' };
    const { network } = worldOf(g);
    const alone = electricBoost(g, network, ROAD)!.local!;
    g.japan!.gauge = { went: { first: 'won' }, won: monthAt(1911, 3), stage: 'three' };
    expect(electricBoost(g, network, ROAD)!.local! / alone).toBeCloseTo(1 + THROUGH_CARS, 5);
  });
});

describe('the state\'s branch lines', () => {
  it('may be had sooner, for a gift, once a year', () => {
    const g = at(1909, 1);
    const line = OPENINGS.find((o) => o[1] === 'jp-chiba' && o[2] === 'jp-tateyama')!;
    expect(branchesNear(g)).toEqual([]);
    // A road of yours that reaches one end of it.
    g.companies['jp-nippon']!.controller = PLAYER;
    g.built.push({ railroad: 'jp-nippon', from: 'jp-tokyo', to: 'jp-chiba', miles: 25, opened: 1909 });
    const near = branchesNear(g);
    expect(near.map(branchKey)).toContain(branchKey(line));
    const key = branchKey(line);
    expect(branchProblem(g, key)).toBeNull();
    g.legislatures![CONGRESS]!.mood = 1;
    const next = railStep(g, { type: 'askBranch', line: key });
    expect(next.cash).toBeLessThan(g.cash);
    expect([0, SOONER]).toContain(sooner(next, line));
    expect(branchProblem(next, key)).toBeTruthy();
  });
});

describe('the rice riots', () => {
  const riot = () => {
    const g = mine(1918, 7);
    g.companies[ROAD]!.results.push({ gross: 200_000, runningCost: 100_000, revenue: { local: 200_000 } } as never);
    month(g, 1, riceMonth);
    return g;
  };
  it('ask a man with a railroad what he will do, and nobody else', () => {
    expect(monthAt(1918, 8)).toBe(RIOTS);
    expect(riceOpen(riot())).toBe(true);
    const idle = at(1918, 7);
    month(idle, 1, riceMonth);
    expect(riceOpen(idle)).toBe(false);
  });
  it('are met with rice, with a gift or with soldiers', () => {
    const g = riot();
    const fed = railStep(g, { type: 'riceRiot', answer: 'rice' });
    expect(fed.companies[ROAD]!.treasury).toBe(g.companies[ROAD]!.treasury - riceCost(g, 'rice'));
    expect(fed.companies[ROAD]!.strike ?? 0).toBe(0);
    expect(fed.companies[ROAD]!.morale!).toBeGreaterThan(g.companies[ROAD]!.morale ?? 0.5);
    const gave = railStep(g, { type: 'riceRiot', answer: 'gift' });
    expect(gave.cash).toBe(g.cash - riceCost(g, 'gift'));
    const guarded = railStep(g, { type: 'riceRiot', answer: 'guard' });
    expect(guarded.notoriety).toBeGreaterThan(g.notoriety);
    for (const s of [fed, gave, guarded]) expect(riceOpen(s)).toBe(false);
    month(g, 2, riceMonth);
    expect(riceOpen(g)).toBe(false);
  });
});

describe('later names', () => {
  it('come to a rival on their date, and not to a road of yours', () => {
    const after = (yours: boolean) => {
      const g = at(1918, 1);
      foundCompanies(g, []);
      if (yours) g.companies['jp-minoo']!.controller = PLAYER;
      month(g, 3, laterMonth);
      return worldOf(g).network.railroads.get('jp-minoo')!.short;
    };
    expect(after(false)).toBe('Hankyu');
    expect(after(true)).not.toBe('Hankyu');
  });
});
