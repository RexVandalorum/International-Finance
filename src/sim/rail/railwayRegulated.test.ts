import { describe, expect, it, vi } from 'vitest';
import { breathe } from './testYield';
import { ASKED_WORTH, pledgedToBank } from './barings';
import { brakeCost, brakeFactor, brakesMonth, fitted } from './brakes';
import { crossingsOf } from './bridges';
import { commissionCap, commissionMonth, FREEZE, orderedThrough, throughNeighbors, throughProblem } from './commission';
import { PLAYER } from './control';
import { calendarNow } from './datedHistory';
import { dockCost, dockDues, dockGain, dockPorts, dockProblem, docksOn } from './docks';
import { greatPlans, greatWorksMonth } from './greatWorks';
import { betPays, eastOdds, raceLift, raceOn } from './raceNorth';
import { newRailGame, railNetWorth, railStep, standardRate, worldOf, type RailAction, type RailGameState, type RailNews } from './railGame';
import { rateCap } from './politics';
import { makeSave, readSave } from './saveGame';
import { COAL_COASTS, DATED_DOCKS } from './scenarios/britishDocks';
import { BRITISH_FOUNDINGS } from './scenarios/britishCalendar';

// Each jump opens years of lines in one month.
vi.setConfig({ testTimeout: 120_000 });

const month = (g: RailGameState) => railStep(g, { type: 'endTurn' });
const jumps = new Map<string, RailGameState>();
/** A game carried to a month in one leap. */
const at = async (year: number, mon: number): Promise<RailGameState> => {
  await breathe();
  const k = `${year}-${mon}`;
  if (!jumps.has(k)) {
    const g = newRailGame('railway-interest-1848', 5, { name: 'John Smith' });
    g.year = mon === 1 ? year - 1 : year;
    g.month = mon === 1 ? 12 : mon - 1;
    const then = month(g);
    // Companies that history joined on the way had no time to open these.
    for (const [railroad, from, to, miles] of [['north-british', 'kirkcaldy', 'dundee', 34], ['great-western', 'newport-wales', 'cardiff', 12]] as const) then.built.push({ railroad, from, to, miles, opened: 1850 });
    // And a year of books, for whoever asks to see them.
    for (const c of Object.values(then.companies)) while (c.results.length && c.results.length < 12) c.results.push(c.results.at(-1)!);
    jumps.set(k, then);
  }
  return structuredClone(jumps.get(k)!);
};
const chair = (g: RailGameState, ...ids: string[]) => {
  for (const id of ids) {
    const c = g.companies[id]!;
    c.controller = PLAYER;
    c.treasury = Math.max(c.treasury, 8_000_000);
    g.holdings[id] = Math.round(c.shares * 0.6);
  }
};
const go = (g: RailGameState, a: RailAction) => {
  const next = railStep(g, a);
  expect(next, JSON.stringify(a)).not.toBe(g);
  return next;
};
const plain = (n: { text: string }) => expect(n.text, n.text).not.toMatch(/[;:—–]/);
const to = (g: RailGameState, year: number, mon: number) => { g.year = year; g.month = mon; };

describe('Docks and coal', () => {
  it('names real companies and ports', async () => {
    const { network } = worldOf(await at(1885, 9));
    const known = new Set([...network.railroads.keys(), ...BRITISH_FOUNDINGS.map((f) => f.id), 'edinburgh-northern', 'stockton-hartlepool']);
    for (const c of COAL_COASTS) for (const p of c.ports) expect(network.cities.has(p), p).toBe(true);
    for (const d of DATED_DOCKS) {
      if (d.road) expect(known.has(d.road), d.road).toBe(true);
      expect(COAL_COASTS.some((c) => c.ports.includes(d.port)), d.port).toBe(true);
      if (d.text) plain({ text: d.text });
    }
  });

  it('shares a coast\'s coal among its docks, and a dock of yours takes from the rest', async () => {
    let g = await at(1885, 9);
    const wales = COAL_COASTS[0]!;
    const before = docksOn(g, wales);
    expect(before.find((d) => d.key === 'penarth')!.road).toBe('taff-vale');
    expect(before.some((d) => d.key === 'barry')).toBe(false);
    for (const d of before) expect(d.tons).toBeLessThanOrEqual(d.room);
    chair(g, 'great-western');
    expect(dockPorts(g, 'great-western')).toContain('cardiff');
    expect(dockProblem(g, 'great-western', 'hull', 4)).toBeTruthy();
    expect(dockProblem(g, 'great-western', 'cardiff', 3)).toBeTruthy();
    expect(dockGain(g, 'great-western', 'cardiff', 7)).toBeGreaterThan(dockGain(g, 'great-western', 'cardiff', 2));
    g = go(g, { type: 'coalDock', railroad: 'great-western', port: 'cardiff', room: 7 });
    expect(railStep(g, { type: 'coalDock', railroad: 'great-western', port: 'swansea', room: 2 })).toBe(g);
    const w = g.interest!.docks!.works![0]!;
    expect(w.cost).toBe(dockCost(g, 7));
    // The last month's bill.
    w.spent = w.cost - 1000;
    w.due = calendarNow(g) + 1;
    const pull = worldOf(g).network.cities.get('cardiff')!.draws?.coal ?? 0;
    g = month(g);
    expect(g.interest!.docks!.built).toHaveLength(1);
    expect(worldOf(g).network.cities.get('cardiff')!.draws!.coal!).toBeGreaterThan(pull);
    const after = docksOn(g, wales);
    expect(after.find((d) => d.key === 'penarth')!.tons).toBeLessThan(before.find((d) => d.key === 'penarth')!.tons);
    expect(dockDues(g)['great-western']).toBeGreaterThan(50_000);
    // The company with the most to lose answers with its rates.
    expect(g.companies['taff-vale']!.warHold ?? 0).toBeGreaterThan(0);
    expect(readSave(makeSave(g))).toBeTruthy();
  });
});

describe('The Railway Commission', () => {
  it('hears the traders, and holds the loser down', async () => {
    let g = await at(1885, 9);
    chair(g, 'midland');
    g.companies.midland!.rateIndex = standardRate(g, 'midland') * 1.4;
    const news: RailNews[] = [];
    for (let i = 0; i < 60 && !g.interest!.commission?.cases; i++) {
      commissionMonth(g, news);
      if (!g.interest!.commission?.cases) to(g, g.month === 12 ? g.year + 1 : g.year, (g.month % 12) + 1);
    }
    const x = g.interest!.commission!.cases![0]!;
    expect(news.find((n) => n.pop === 'rateCase')?.railroad).toBe('midland');
    news.forEach(plain);
    const settled = go(g, { type: 'rateCase', id: x.id, answer: 'settle' });
    expect(settled.interest!.commission!.cases).toBeUndefined();
    expect(settled.companies.midland!.rateIndex).toBeCloseTo(standardRate(settled, 'midland') * 0.95);
    expect(rateCap(settled, 'midland')).toBeCloseTo(standardRate(settled, 'midland') * 0.95);
    const tried = go(g, { type: 'setRates', railroad: 'midland', index: standardRate(g, 'midland') * 1.2 });
    expect(tried.companies.midland!.rateIndex).toBeCloseTo(standardRate(g, 'midland') * 1.2);
    // Nobody sent, and rates forty percent over: it is found against you.
    to(g, g.year, g.month);
    g.interest!.commission!.cases![0]!.until = calendarNow(g);
    commissionMonth(g, news);
    expect(g.interest!.commission!.orders!.midland!.cap).toBeLessThan(0.95);
    expect(commissionCap(g, 'midland')).toBeLessThan(0.95);
  });

  it('makes a neighbor take your traffic through', async () => {
    let g = await at(1885, 9);
    chair(g, 'midland');
    const other = throughNeighbors(g, 'midland')[0]!;
    expect(other).toBeTruthy();
    g = go(g, { type: 'throughRates', railroad: 'midland', other });
    expect(throughProblem(g, 'midland', other)).toBeTruthy();
    const news: RailNews[] = [];
    // Some month within the next few years they find for you.
    for (let i = 0; i < 24 && !orderedThrough(g, 'midland', other); i++) {
      g.interest!.commission!.pleas = [{ road: 'midland', other, until: calendarNow(g) }];
      commissionMonth(g, news);
      if (!orderedThrough(g, 'midland', other)) to(g, g.month === 12 ? g.year + 1 : g.year, (g.month % 12) + 1);
    }
    expect(orderedThrough(g, 'midland', other)).toBe(true);
    expect(Object.values(g.interest!.pairs!)).toContain(-8);
    news.forEach(plain);
  });

  it('puts every rate up in 1893, and back for good in 1894', async () => {
    let g = await at(1885, 9);
    chair(g, 'midland', 'great-northern');
    to(g, 1893, 1);
    const old = g.companies.midland!.rateIndex;
    const rival = g.companies['london-north-western']!.rateIndex;
    const news: RailNews[] = [];
    commissionMonth(g, news);
    expect(news.filter((n) => n.pop === 'rates').map((n) => n.railroad).sort()).toEqual(['great-northern', 'midland']);
    expect(g.companies['london-north-western']!.rateIndex).toBeCloseTo(rival * 1.05);
    g = go(g, { type: 'reviseRates', railroad: 'midland', raise: true });
    g = go(g, { type: 'reviseRates', railroad: 'great-northern', raise: false });
    expect(railStep(g, { type: 'reviseRates', railroad: 'midland', raise: true })).toBe(g);
    expect(g.companies.midland!.rateIndex).toBeCloseTo(old * 1.05, 3);
    to(g, 1894, 8);
    expect(calendarNow(g)).toBe(FREEZE);
    commissionMonth(g, news);
    expect(g.companies.midland!.rateIndex).toBeCloseTo(old, 5);
    expect(g.companies['london-north-western']!.rateIndex).toBeCloseTo(rival, 5);
    news.forEach(plain);
    g = go(g, { type: 'setRates', railroad: 'midland', index: old * 1.3 });
    expect(g.companies.midland!.rateIndex).toBeCloseTo(old, 5);
    g = go(g, { type: 'proveRates', railroad: 'midland' });
    expect(railStep(g, { type: 'proveRates', railroad: 'midland' })).toBe(g);
    expect(readSave(makeSave(g))).toBeTruthy();
  });
});

describe('The block, the lock and the brake', () => {
  it('cuts wrecks as it is fitted, and is the law after Armagh', async () => {
    let g = await at(1885, 9);
    chair(g, 'midland');
    brakesMonth(g, []);
    const [was, cost] = [fitted(g, 'midland'), brakeCost(g, 'midland')];
    expect(was).toBeGreaterThan(0.3);
    expect(railStep(g, { type: 'fitBrakes', railroad: 'midland', debentures: true })).toBe(g);
    g = structuredClone(g);
    (g.federal ??= { bills: [], passed: [], waiting: {} }).passed.push('safety');
    const news: RailNews[] = [];
    brakesMonth(g, news);
    expect(news.map((n) => n.pop)).toEqual(['brakes']);
    expect(brakeCost(g, 'midland')).toBeGreaterThan(cost * 1.2);
    expect(fitted(g, 'london-north-western')).toBe(1);
    const late = structuredClone(g);
    to(late, late.year + 3, late.month);
    const purse = late.companies.midland!.treasury;
    brakesMonth(late, news);
    expect(late.companies.midland!.treasury).toBeLessThan(purse);
    g.companies.midland!.treasury = 0;
    const bonds = g.companies.midland!.bonds;
    g = go(g, { type: 'fitBrakes', railroad: 'midland', debentures: true });
    for (let i = 0; i < 25; i++) {
      to(g, g.month === 12 ? g.year + 1 : g.year, (g.month % 12) + 1);
      brakesMonth(g, news);
    }
    expect(fitted(g, 'midland')).toBe(1);
    expect(g.companies.midland!.bonds).toBeGreaterThan(bonds);
    expect(brakeFactor(g, 'midland', 'collision')).toBeLessThan(0.4);
    news.forEach(plain);
  });
});

describe('The great works', () => {
  const tayOf = (g: RailGameState, road: string) => crossingsOf(g, road).find((x) => x.river === 'Tay' && x.from === 'kirkcaldy');

  it('has history\'s bridge fall, and stand again', async () => {
    const g = await at(1872, 9);
    expect(tayOf(g, 'north-british')?.type).toBe('ferry');
    const news: RailNews[] = [];
    to(g, 1878, 6);
    greatWorksMonth(g, news);
    expect(tayOf(g, 'north-british')?.type).toBe('iron');
    to(g, 1879, 12);
    greatWorksMonth(g, news);
    expect(tayOf(g, 'north-british')?.out?.cause).toBe('gale');
    expect(news.at(-1)?.pop).toBe('disaster');
    to(g, 1887, 6);
    greatWorksMonth(g, news);
    expect(tayOf(g, 'north-british')?.type).toBe('steel');
    expect(tayOf(g, 'north-british')?.out).toBeUndefined();
    news.forEach(plain);
  });

  it('lets you pay for a bridge that stands', async () => {
    let g = await at(1872, 9);
    chair(g, 'north-british');
    const news: RailNews[] = [];
    greatWorksMonth(g, news);
    expect(news.find((n) => n.pop === 'greatWork')?.railroad).toBe('north-british');
    const plans = greatPlans(g, 'tay', 'north-british');
    expect(plans.map((p) => p.plan)).toEqual(['light', 'stout']);
    expect(plans[0]!.cost).toBeLessThan(plans[1]!.cost);
    g = go(g, { type: 'greatWork', railroad: 'north-british', work: 'tay', plan: 'stout' });
    const w = g.interest!.great!.works![0]!;
    w.spent = w.cost - 1;
    w.due = calendarNow(g) + 1;
    greatWorksMonth(g, news);
    expect(tayOf(g, 'north-british')?.type).toBe('steel');
    to(g, 1879, 12);
    greatWorksMonth(g, news);
    expect(tayOf(g, 'north-british')?.out).toBeUndefined();
    news.forEach(plain);
  });

  it('digs under the Severn, and finds water', async () => {
    let g = await at(1872, 9);
    chair(g, 'great-western');
    expect(greatPlans(g, 'severn', 'midland')).toEqual([]);
    g = go(g, { type: 'greatWork', railroad: 'great-western', work: 'severn', plan: 'build' });
    const w = g.interest!.great!.works![0]!;
    const said = w.cost;
    w.spent = Math.round(w.cost * 0.5);
    const news: RailNews[] = [];
    greatWorksMonth(g, news);
    expect(g.interest!.great!.works![0]!.cost).toBeGreaterThan(said * 1.3);
    expect(news.some((n) => n.pop === 'greatWork')).toBe(true);
    expect(readSave(makeSave(g))).toBeTruthy();
    const last = g.interest!.great!.works![0]!;
    last.spent = last.cost - 1;
    greatWorksMonth(g, news);
    expect(worldOf(g).network.railroads.get('great-western')!.segments.some((s) => s.from === 'bristol' && s.to === 'newport-wales')).toBe(true);
    // A tunnel is not a bridge to be washed away.
    expect(crossingsOf(g, 'great-western').some((x) => x.river === 'Severn Estuary')).toBe(false);
    news.forEach(plain);
  });

  it('brings the Midland drawings for a line of its own to Carlisle', async () => {
    let g = await at(1872, 9);
    chair(g, 'midland');
    expect(greatPlans(g, 'settle', 'midland').map((p) => p.plan)).toContain('build');
    g = go(g, { type: 'greatWork', railroad: 'midland', work: 'settle', plan: 'build' });
    expect(railStep(g, { type: 'greatWork', railroad: 'midland', work: 'settle', plan: 'build' })).toBe(g);
    g = go(g, { type: 'greatWork', railroad: 'midland', work: 'settle', plan: 'stop' });
    expect(g.interest!.great!.works).toBeUndefined();
  });
});

describe('The races to the North', () => {
  it('is run in 1888, and the winner fills its trains', async () => {
    let g = await at(1885, 9);
    to(g, 1888, 7);
    g.cash = 50_000;
    g = month(g);
    expect(raceOn(g)?.year).toBe(1888);
    const bet = go(g, { type: 'raceBet', side: 'east', sum: 1_000 });
    expect(bet.cash).toBeCloseTo(g.cash - 1_000);
    expect(betPays(g, 'west', 1_000)).toBeGreaterThan(betPays(g, 'east', 1_000));
    chair(g, 'caledonian');
    expect(railStep(g, { type: 'raceBet', side: 'east', sum: 1_000 })).toBe(g);
    const odds = eastOdds(g);
    g = go(g, { type: 'raceMove', railroad: 'caledonian', move: 'race' });
    expect(eastOdds(g)).toBeLessThan(odds);
    for (let i = 0; i < 2; i++) g = month(g);
    expect(raceOn(g)).toBeUndefined();
    const side = g.interest!.race!.fame!.side;
    expect(raceLift(g, side === 'east' ? 'great-northern' : 'caledonian')).toBeGreaterThan(1);
    expect(raceLift(g, side === 'east' ? 'caledonian' : 'great-northern')).toBeLessThan(1);
    expect(raceLift(g, 'midland')).toBe(1);
  });
});

describe('Barings', () => {
  it('asks a rich man for his name, and never for his money', async () => {
    let g = await at(1885, 9);
    to(g, 1890, 11);
    g.cash = ASKED_WORTH * 4;
    g = month(g);
    expect(g.news.some((n) => n.pop === 'guarantee')).toBe(true);
    const cash = g.cash;
    g = go(g, { type: 'guarantee', sum: 200_000 });
    expect(pledgedToBank(g)).toBe(200_000);
    expect(g.cash).toBe(cash);
    expect(railNetWorth(g)).toBeGreaterThan(ASKED_WORTH);
    expect(readSave(makeSave(g))).toBeTruthy();
    to(g, 1894, 11);
    g = month(g);
    expect(pledgedToBank(g)).toBe(0);
    expect(g.interest!.guarantee!.released).toBe(true);
  });
});
