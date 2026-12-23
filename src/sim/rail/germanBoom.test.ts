import { describe, expect, it } from 'vitest';
import { answerInquiry, ANSWER_MONTHS, COURT_TIMES, founders, generalOffered, generalProblem, generalRefuses, inquiryProblem, settleSum, WATER } from './boom';
import { DEFAULT_SPEC, GENERAL, GENERAL_CONTRACTOR, payMix, termsFactor } from './building';
import { coalReceipts, COAL_SURCHARGE, setCoalRate } from './coalRate';
import { PLAYER } from './control';
import { GERMAN_TIMELINE } from './eventsGermany';
import { germanyMonth, germanyOf } from './germany';
import { prospectValue } from './prospects';
import { buildingLeft, contractTermsOf, newRailGame, PAR, payContract, railStep, worldOf, type RailGameState } from './railGame';
import { makeSave, readSave } from './saveGame';
import { GERMAN_OPENINGS } from './scenarios/germanCalendar';

const game = () => newRailGame('germany-1844', 5, { name: 'Karl Weber' });
const month = (g: RailGameState, year: number, m: number) => { Object.assign(g, { year, month: m }); const news: RailGameState['news'] = []; germanyMonth(g, news); return news; };
const ID = 'berlin-potsdam';
const mine = (g: RailGameState) => { const c = g.companies[ID]!; c.controller = PLAYER; c.price = PAR; return c; };
const GENERAL_SPEC = { ...DEFAULT_SPEC, contractor: GENERAL };

describe('the founders\' years', () => {
  it('rise from 1871, stand highest late in 1872, and turn after the crash', () => {
    const g = game();
    const f = (year: number, m: number) => founders(Object.assign(g, { year, month: m }));
    expect(f(1869, 1)).toBe(0);
    expect(f(1872, 11)).toBeGreaterThan(0.95);
    expect(f(1871, 6)).toBeLessThan(f(1872, 6));
    expect(f(1874, 6)).toBeLessThan(0);
    expect(founders(newRailGame('trunk-lines-1865', 5, {}))).toBe(0);
  });

  it('lift the price of a road that has not opened, and sink it after', () => {
    const g = game();
    month(g, 1872, 11);
    const c = g.companies['berlin-dresden']!;
    expect(c.fever).toBeGreaterThan(0.9);
    const high = prospectValue(c, 1);
    month(g, 1874, 6);
    expect(c.fever).toBeLessThan(0);
    expect(prospectValue(c, 1)).toBeLessThan(high * 0.7);
  });

  it('keep their dates for the lines, with every town on the map', () => {
    const { network } = worldOf(game());
    expect(GERMAN_OPENINGS.filter((o) => o[4] >= 1872).length).toBeGreaterThan(30);
    for (const o of GERMAN_OPENINGS) expect([network.cities.has(o[1]), network.cities.has(o[2])], o.join(' ')).toEqual([true, true]);
    const g = game();
    month(g, 1878, 1);
    expect(network && worldOf(g).network.railroads.get('berlin-northern')!.segments).toHaveLength(1);
    expect([g.companies['berlin-northern']!.crown, g.companies['bavarian-eastern']!.crown, g.companies['leipzig-dresden']!.crown]).toEqual(['Prussia', 'Bavaria', 'Saxony']);
    expect(g.companies['halle-sorau']!.managed).toBe('Prussia');
  });
});

describe('a general contractor', () => {
  it('is to be had from June 1870 until the crash, for a whole new line only', () => {
    const g = game();
    const on = (year: number, m: number) => generalOffered(Object.assign(g, { year, month: m }));
    expect([on(1870, 5), on(1870, 6), on(1873, 9), on(1873, 10)]).toEqual([false, true, true, false]);
    expect(contractTermsOf(g, { contractor: GENERAL })).toBeNull();
    expect(generalProblem(g, ID, GENERAL_SPEC)).toMatch(/No contractor/);
  });

  it('takes a round sum in shares at par, and no cash', () => {
    const g = game();
    Object.assign(g, { year: 1871, month: 6 });
    const c = mine(g);
    expect(termsFactor(GENERAL_SPEC)).toBe(GENERAL_CONTRACTOR.price);
    expect(payMix({ ...GENERAL_SPEC, mix: { cash: 1, bonds: 0, stock: 0 } })).toEqual({ cash: 0, bonds: 0, stock: 1 });
    const [till, shares, debt] = [c.treasury, c.shares, c.bonds];
    c.price = PAR * 0.7;
    payContract(g, ID, GENERAL_SPEC, 400 * PAR);
    expect([c.treasury, c.shares - shares, c.bonds]).toEqual([till, 400, debt]);
    expect(germanyOf(g).paper![ID]).toEqual({ face: 400 * PAR, fresh: 400 * PAR, mine: 400 * PAR });
    month(g, 1871, 7);
    expect(c.price).toBeLessThan(PAR * 0.7);
    expect(germanyOf(g).paper![ID]!.fresh).toBe(0);
  });

  it('lets a line by the ordinary action, and leaves nothing to borrow against', () => {
    const g = game();
    month(g, 1871, 6);
    mine(g);
    const after = railStep(g, { type: 'charter', railroad: ID, from: 'magdeburg', to: 'dessau', spec: GENERAL_SPEC });
    expect(after).not.toBe(g);
    expect(buildingLeft(after, ID)).toBe(0);
    expect(after.projects.at(-1)!.spec!.contractor).toBe(GENERAL);
    g.companies[ID]!.price = PAR * 0.3;
    expect(generalRefuses(g, ID)).toMatch(/below 40%/);
    expect(railStep(g, { type: 'charter', railroad: ID, from: 'magdeburg', to: 'dessau', spec: GENERAL_SPEC })).toBe(g);
  });

  it('fails in October 1873, and what is left goes to local men for cash', () => {
    const g = game();
    month(g, 1873, 9);
    mine(g);
    g.projects.push({ id: 'p', railroad: ID, from: 'magdeburg', to: 'dessau', miles: 40, cost: 1_600_000, spent: 800_000, stage: 'building', monthsLeft: 0, spec: { ...GENERAL_SPEC } });
    const news = month(g, 1873, 10);
    const p = g.projects.find((x) => x.id === 'p')!;
    expect(p.spec!.contractor).toBe('local');
    expect(payMix(p.spec).cash).toBe(1);
    expect(p.cost - p.spent).toBe(500_000);
    expect(news.some((n) => /has gone/.test(n.text))).toBe(true);
  });
});

describe('Lasker\'s inquiry', () => {
  const called = () => {
    const g = game();
    month(g, 1872, 6);
    mine(g);
    payContract(g, ID, GENERAL_SPEC, 1_000_000);
    const news = month(g, 1873, 3);
    return { g, news };
  };

  it('sends for the contracts you signed, and for nobody else\'s', () => {
    const { g, news } = called();
    expect(news.find((n) => n.pop === 'inquiry')!.reasons).toHaveLength(1);
    expect(settleSum(g.germany!.inquiry!)).toBeCloseTo(1_000_000 * WATER * 0.25, -4);
    const clean = game();
    expect(month(clean, 1873, 3).some((n) => n.pop === 'inquiry')).toBe(false);
    expect(clean.germany!.inquiry).toBeUndefined();
  });

  it('is settled by paying your own road', () => {
    const { g } = called();
    const sum = settleSum(g.germany!.inquiry!);
    g.cash = sum - 1;
    expect(inquiryProblem(g, 'settle')).toMatch(/cash/);
    expect(railStep(g, { type: 'lasker', answer: 'settle' })).toBe(g);
    g.cash = sum;
    const after = railStep(g, { type: 'lasker', answer: 'settle' });
    expect(after.cash).toBe(0);
    expect(after.companies[ID]!.treasury - g.companies[ID]!.treasury).toBe(sum);
    expect(after.germany!.inquiry).toBeUndefined();
  });

  it('takes silence for an answer, and leaves the rest to a court', () => {
    const { g } = called();
    const sum = settleSum(g.germany!.inquiry!);
    const before = g.notoriety;
    month(g, 1873, 3 + ANSWER_MONTHS + 1);
    expect(g.germany!.inquiry!.stood).toBe(true);
    expect(g.notoriety).toBeGreaterThan(before);
    const cash = g.cash;
    const news = month(g, 1873, 3 + ANSWER_MONTHS + 3);
    expect(news.find((n) => n.pop === 'verdict')).toBeDefined();
    expect([0, Math.round(sum * COURT_TIMES)]).toContain(cash - g.cash);
    expect(g.germany!.inquiry).toBeUndefined();
  });

  it('is kept by a saved game', () => {
    const { g } = called();
    answerInquiry(g, 'stand', []);
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))));
    expect(back.germany!.inquiry).toEqual(g.germany!.inquiry);
    expect(back.germany!.paper).toEqual(g.germany!.paper);
  });
});

describe('the slump', () => {
  it('lets coal at a pfennig pay a tenth more from July 1874', () => {
    const g = game();
    mine(g);
    Object.assign(g, { year: 1874, month: 6 });
    setCoalRate(g, ID, true, []);
    const before = coalReceipts(g, ID);
    g.month = 7;
    g.germany!.coal[ID] = 1874 * 12 + 6;
    expect(coalReceipts(g, ID) / before).toBeCloseTo(COAL_SURCHARGE);
  });

  it('comes in October 1873 and lasts to the end', () => {
    const g = game();
    Object.assign(g, { year: 1873, month: 10 });
    GERMAN_TIMELINE.find((e) => e.id === 'de-krach')!.run(g, []);
    expect(g.trend!.economy).toBeLessThan(0.9);
    expect(1873 * 12 + 10 + g.trend!.months).toBeGreaterThanOrEqual(1878 * 12 + 12);
  });
});
