import { describe, expect, it, vi } from 'vitest';
import { breathe } from './testYield';
import { PLAYER } from './control';
import { calendarNow } from './datedHistory';
import { exploits } from './ending';
import { CENTRAL_LINE, CENTRAL_MONTHS, greatPlans, greatWorksMonth } from './greatWorks';
import { interestGoals, stateRent, WILLS, willLine } from './lastYears';
import { terminiAt } from './london';
import { newRailGame, railStep, worldOf, type RailAction, type RailGameState, type RailNews } from './railGame';
import { answerMen, menFactor, menMonth, menOf, menProblem, nationalStrike, TAFF_DAMAGES, taffRuling } from './railwaymen';
import { makeSave, readSave } from './saveGame';
import { LONDON_STOPS, TUBES_FROM } from './scenarios/londonStops';
import { ACTS_PRICE, BUSES_PRICE, busDues, busesProblem, electricCost, electricGain, electricProblem, ELECTRIC_MONTHS, londonPower, londonShare, tubesMonth, tubesOf } from './tubes';
import { manchesterToParis, tunnelLift, tunnelMonth, tunnelOdds, tunnelOf, tunnelProblem, voteTunnel } from './tunnel';
import { londonCost, londonTraffic } from './underground';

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

describe('Tubes under London', () => {
  it('has stops that only a tube reaches, and one price for digging anywhere', () => {
    expect(TUBES_FROM).toBe(1884);
    expect(LONDON_STOPS.filter((s) => s.from).length).toBe(9);
    expect(londonCost('lon-oxford-circus', 'lon-charing-cross', 1, 1902)).toBe(londonCost('lon-camden-town', 'lon-highgate', 1, 1902));
    // Under the City a tube is cheaper than a trench, and under fields the trench is.
    expect(londonCost('lon-moorgate', 'lon-cannon-street', 1, 1902)).toBeLessThan(londonCost('lon-moorgate', 'lon-cannon-street', 1, 1870));
    expect(londonCost('lon-baker-street', 'lon-kings-cross', 1, 1902)).toBe(londonCost('lon-baker-street', 'lon-kings-cross', 1, 1870));
  });

  it('empties a steam line once there are electric ones, and electricity fills it again', async () => {
    let g = await at(1900, 10);
    chair(g, 'metropolitan');
    // The old lines were dug for steam, though a leap opens them all in one month.
    for (const b of g.built) if (['metropolitan', 'district'].includes(b.railroad)) b.opened = 1870;
    const { network } = worldOf(g);
    for (const id of ['metropolitan', 'district']) for (const s of network.railroads.get(id)!.segments) s.opened = 1870;
    const riders = (year: number, electric: string[] = []) => londonTraffic(network, year, terminiAt(g), { electric }).riders.metropolitan!;
    expect(riders(1908)).toBeLessThan(riders(1899) * 0.6);
    expect(riders(1908, ['metropolitan'])).toBeGreaterThan(riders(1908) * 1.4);
    // The Twopenny Tube carried about forty-five million a year.
    expect(londonTraffic(network, 1901, terminiAt(g)).riders['central-london']).toBeGreaterThan(20);
    expect(londonTraffic(network, 1901, terminiAt(g)).riders['central-london']).toBeLessThan(60);

    expect(electricProblem(g, 'metropolitan')).toBeNull();
    expect(electricGain(g, 'metropolitan')).toBeGreaterThan(0);
    const cost = electricCost(g, 'metropolitan');
    // Nobody lends to a company that owes twice its shares already.
    g.companies.metropolitan!.bonds = g.companies.metropolitan!.shares * 200;
    expect(electricProblem(g, 'metropolitan', true)).not.toBeNull();
    const bonds = 500_000;
    g.companies.metropolitan!.bonds = bonds;
    g = go(g, { type: 'electrifyLondon', railroad: 'metropolitan', borrow: true });
    expect(g.companies.metropolitan!.bonds - bonds).toBeCloseTo(cost * 0.7, -4);
    expect(electricProblem(g, 'metropolitan')).not.toBeNull();
    const news: RailNews[] = [];
    for (let i = 0; i < ELECTRIC_MONTHS; i++) { g.month += 1; if (g.month > 12) { g.month = 1; g.year += 1; } tubesMonth(g, news); }
    expect(tubesOf(g).works).toBeUndefined();
    expect(londonPower(g).electric).toContain('metropolitan');
    expect(electricCost(g, 'metropolitan')).toBe(0);
    news.forEach(plain);
  });

  it('sells you three Acts before Mr. Yerkes has them, and floats the company with you in the chair', async () => {
    let g = await at(1900, 10);
    g.cash = 3_000_000;
    const before = g.cash;
    g = go(g, { type: 'tubeActs' });
    expect(before - g.cash).toBe(ACTS_PRICE);
    expect(railStep(g, { type: 'tubeActs' })).toBe(g);
    to(g, 1902, 4);
    g = month(g);
    const c = g.companies['underground-electric']!;
    expect(c.controller).toBe(PLAYER);
    expect(g.holdings['underground-electric']).toBeGreaterThan(0);
    expect(g.news.some((n) => /Yerkes and Messrs/.test(n.text))).toBe(false);
    // Where to dig is up to you, so history digs nothing.
    expect(worldOf(g).network.railroads.get('underground-electric')!.segments).toHaveLength(0);
    expect(readSave(makeSave(g)).interest!.tubes!.acts).toBe('yours');
  });

  it('leaves the tubes to Mr. Yerkes otherwise, and the omnibuses to whoever has the riders', async () => {
    let g = await at(1911, 8);
    const c = g.companies['underground-electric']!;
    expect(c.controller).not.toBe(PLAYER);
    expect(londonShare(g, 'underground-electric')).toBeGreaterThan(0.2);
    expect(c.bonds).toBeGreaterThan(3_000_000);
    expect(busesProblem(g, 'metropolitan')).not.toBeNull();
    chair(g, 'metropolitan');
    g.interest!.tubes = { electric: ['metropolitan', 'district'] };
    expect(busesProblem(g, 'metropolitan')).toBeNull();
    const till = g.companies.metropolitan!.treasury;
    g = go(g, { type: 'buyBuses', railroad: 'metropolitan' });
    expect(till - g.companies.metropolitan!.treasury).toBe(BUSES_PRICE);
    expect(busDues(g).metropolitan).toBeGreaterThan(0);
    // Nobody else can have them after that.
    to(g, 1912, 3);
    tubesMonth(g, []);
    expect(tubesOf(g).buses).toBe('metropolitan');
  });
});

describe('The railwaymen', () => {
  it('puts the Taff Vale to you, and the Lords pay you for having sued', async () => {
    const g = await at(1900, 10);
    chair(g, 'taff-vale');
    to(g, 1900, 8);
    menOf(g);
    const news: RailNews[] = [];
    g.interest!.men = {};
    g.interest!.done = g.interest!.done.filter((k) => !/taff/.test(k));
    menMonth(g, news);
    expect(news.find((n) => n.pop === 'men')).toBeDefined();
    expect(menProblem(g, 'hold')).not.toBeNull();
    const kind = structuredClone(g);
    answerMen(g, 'sue', news);
    expect(g.companies['taff-vale']!.strike).toBeGreaterThan(0);
    const till = g.companies['taff-vale']!.treasury;
    to(g, 1901, 7);
    taffRuling(g, news);
    expect(g.companies['taff-vale']!.treasury - till).toBe(TAFF_DAMAGES);
    to(g, 1903, 1);
    expect(menFactor(g)).toBeLessThan(1);

    answerMen(kind, 'settle', news);
    expect(kind.companies['taff-vale']!.wageLevel).toBeCloseTo(0.05);
    to(kind, 1903, 1);
    expect(menFactor(kind)).toBe(1);
    news.forEach(plain);
  });

  it('asks again in 1907 and 1911, and hears of it when you say nothing', async () => {
    const start = await at(1911, 8);
    chair(start, 'great-western', 'metropolitan');
    for (const answer of ['recognize', 'boards', 'refuse'] as const) {
      const g = structuredClone(start);
      g.interest!.men = { ask: { kind: 'grades', until: calendarNow(g) + 1 } };
      const news: RailNews[] = [];
      answerMen(g, answer, news);
      expect(g.companies['great-western']!.unions === 'recognize').toBe(answer === 'recognize');
      expect(menFactor(g) > 1).toBe(answer === 'refuse');
      news.forEach(plain);
    }
    const g = structuredClone(start);
    const news: RailNews[] = [];
    nationalStrike(g, news);
    expect(news.at(-1)!.pop).toBe('men');
    expect(menProblem(g, 'settle')).toBeNull();
    const till = g.companies['great-western']!.treasury;
    let held = go(structuredClone(g), { type: 'railwaymen', answer: 'hold' });
    expect(held.companies['great-western']!.strike).toBeGreaterThanOrEqual(2);
    held = go(structuredClone(g), { type: 'railwaymen', answer: 'settle' });
    expect(held.companies['great-western']!.treasury).toBeLessThan(till);
    // Said nothing, and Mr. Lloyd George signs for you.
    to(g, 1911, 11);
    menMonth(g, news);
    expect(menOf(g).ask).toBeUndefined();
    expect(menOf(g).strike).toBe('settle');
    news.forEach(plain);
  });
});

describe('The last great works', () => {
  it('takes your Sheffield company to London', async () => {
    let g = await at(1893, 4);
    chair(g, 'manchester-sheffield');
    g.companies['manchester-sheffield']!.treasury = 30_000_000;
    const plans = greatPlans(g, 'central', 'manchester-sheffield');
    expect(plans.map((p) => p.plan)).toEqual(['build', 'borrow']);
    g = go(g, { type: 'greatWork', railroad: 'manchester-sheffield', work: 'central', plan: 'build' });
    const news: RailNews[] = [];
    for (let i = 0; i < CENTRAL_MONTHS + 24; i++) { g.month += 1; if (g.month > 12) { g.month = 1; g.year += 1; } greatWorksMonth(g, news); }
    expect(news.some((n) => n.pop === 'opened')).toBe(true);
    const line = worldOf(g).network.railroads.get('manchester-sheffield')!.segments;
    for (const [a, b] of CENTRAL_LINE) expect(line.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a)), `${a} to ${b}`).toBe(true);
    news.forEach(plain);

    // And on to Paris, if the tunnel is yours too.
    expect(manchesterToParis(g)).toBe(false);
    chair(g, 'south-eastern');
    g.interest!.tunnel = { act: calendarNow(g), open: calendarNow(g) };
    expect(manchesterToParis(g)).toBe(true);
    expect(tunnelLift(g, 'south-eastern')!.passengers).toBeGreaterThan(tunnelLift(g, 'manchester-sheffield')!.passengers);
    expect(interestGoals(g).find((x) => x.label === 'Manchester to Paris')!.value).toMatch(/Yes/);
  });

  it('puts the tunnel to the House when the South Eastern is yours', async () => {
    const g = await at(1893, 4);
    to(g, 1888, 5);
    const news: RailNews[] = [];
    tunnelMonth(structuredClone(g), news);
    expect(news.at(-1)!.pop).toBeUndefined();
    chair(g, 'south-eastern');
    g.interest!.done = g.interest!.done.filter((k) => !k.startsWith('tunnel-'));
    tunnelMonth(g, news);
    expect(news.at(-1)!.pop).toBe('tunnel');
    expect(tunnelProblem(g, 40_001)).not.toBeNull();
    expect(tunnelOdds(g, 120_000)).toBeGreaterThan(tunnelOdds(g, 0));
    let passed = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const h = { ...structuredClone({ ...g, companies: { 'south-eastern': g.companies['south-eastern'] } }), seed, built: g.built } as RailGameState;
      h.companies = { ...g.companies, 'south-eastern': h.companies['south-eastern']! };
      voteTunnel(h, 120_000, news);
      if (tunnelOf(h).act !== undefined) passed += 1;
      expect(tunnelOf(h).bill).toBeUndefined();
    }
    expect(Math.abs(passed / 200 - tunnelOdds(g, 120_000))).toBeLessThan(0.13);
    news.forEach(plain);
  });
});

describe('The end of it, August 1914', () => {
  it('sets what you made against what the great chairmen wanted', async () => {
    const g = await at(1911, 8);
    expect(WILLS.map(([, x]) => x)).toEqual([...WILLS.map(([, x]) => x)].sort((a, b) => b - a));
    expect(interestGoals(g).find((x) => x.label === 'From the State')).toBeUndefined();
    chair(g, 'great-western');
    to(g, 1914, 8);
    const goals = interestGoals(g);
    expect(goals.map((x) => x.label)).toEqual(['Of the railways of the kingdom', 'Manchester to Paris', 'Of the Underground', 'The railwaymen', 'From the State']);
    expect(stateRent(g)).toBeGreaterThan(0);
    expect(exploits(g).some((x) => x.label.startsWith('Your will'))).toBe(true);
    g.cash = 5e9;
    expect(willLine(g)).toMatch(/largest/);
    for (const x of goals) for (const t of [x.label, x.value, x.tip]) plain({ text: t });
  });
});
