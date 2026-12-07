import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { exchangeOf, exchangeWeek } from './exchange';
import { businessCost, legalCost, leverValueOk, MORALE_START, moraleTarget, workforceMonth, type Executive } from './executives';
import { newRailGame, PAR, railStep, type RailGameState, type RailNews } from './railGame';
import { relativeRate, standardRate } from './rivals';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const ROAD = 'virginia-central';
const fresh = (): RailGameState => structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));
const mine = (): RailGameState => {
  const g = fresh();
  g.companies[ROAD]!.controller = PLAYER;
  g.companies[ROAD]!.execs = {};
  return g;
};
const hired = (trait: Executive['trait']): Executive => ({ name: 'Amos Pell', post: 'president', skill: 0.6, salary: 8_000, temper: 'steady', patience: 3, hired: 1865, trait });

describe('officer choices', () => {
  it('take only the values on the menu', () => {
    expect(leverValueOk('rates', 1.3)).toBe(true);
    expect(leverValueOk('rates', 0.75)).toBe(true);
    expect(leverValueOk('rates', 0.72)).toBe(false);
    expect(leverValueOk('rates', 1.6)).toBe(false);
    expect(leverValueOk('wages', -0.15)).toBe(true);
    expect(leverValueOk('wages', -0.3)).toBe(false);
    expect(leverValueOk('maintenance', 0.5)).toBe(true);
    expect(leverValueOk('conditions', 3)).toBe(false);
    const g = mine();
    const next = railStep(g, { type: 'setLever', railroad: ROAD, lever: 'rates', value: 1.2 });
    expect(relativeRate(next, ROAD)).toBeCloseTo(1.2);
    expect(railStep(g, { type: 'setLever', railroad: ROAD, lever: 'rates', value: 1.7 })).toBe(g);
  });

  it('set rates against the standard tariff of the year, as the Overview reports them', () => {
    const g = mine();
    g.year += 12;
    const next = railStep(g, { type: 'setLever', railroad: ROAD, lever: 'rates', value: 0.7 });
    expect(relativeRate(next, ROAD)).toBeCloseTo(0.7);
    expect(next.companies[ROAD]!.rateIndex).toBeCloseTo(0.7 * standardRate(next, ROAD));
  });

  it('leave a hired president his own spending on business, however he is told', () => {
    const g = mine();
    g.companies[ROAD]!.execs!.president = hired('showman');
    expect(railStep(g, { type: 'setLever', railroad: ROAD, lever: 'business', value: 0 })).toBe(g);
    const showman = businessCost(g.companies[ROAD]!);
    g.companies[ROAD]!.execs!.president = hired('builder');
    const builder = businessCost(g.companies[ROAD]!);
    g.companies[ROAD]!.execs!.president = hired('pennyPincher');
    expect(businessCost(g.companies[ROAD]!)).toBe(0);
    expect(showman).toBeGreaterThan(builder);
    expect(builder).toBeGreaterThan(0);
    // Without a hired president, you set it yourself.
    delete g.companies[ROAD]!.execs!.president;
    const set = railStep(g, { type: 'setLever', railroad: ROAD, lever: 'business', value: 2 });
    expect(set.companies[ROAD]!.business).toBe(2);
  });

  it('pay the dividend as a rate on par', () => {
    const g = newRailGame(SCENARIO, 3, { baron: 'vanderbilt' });
    const id = `own-${g.nextId}`;
    let s = railStep(g, { type: 'found', name: 'Par Line Railroad', capital: 500_000, home: 'Ohio' , publicShares: 5_000});
    s = railStep(s, { type: 'setLever', railroad: id, lever: 'payout', value: 0.06 });
    expect(s.companies[id]!.parRate).toBe(0.06);
    for (let i = 0; i < 12 && !s.companies[id]!.accounts.length; i++) s = railStep(s, { type: 'endTurn' });
    expect(s.companies[id]!.accounts.at(-1)!.dividend).toBeCloseTo(PAR * 0.03, 2);
  });

  it('cost more in counsel for an ample legal budget, and nothing for a lean one', () => {
    const c = mine().companies[ROAD]!;
    c.legal = -1;
    expect(legalCost(c, 200)).toBe(0);
    c.legal = 0;
    const normal = legalCost(c, 200);
    c.legal = 1;
    expect(legalCost(c, 200)).toBeGreaterThan(normal);
  });
});

describe('the men', () => {
  it('lose heart quickly under hard driving and low pay, and win it back slowly', () => {
    const g = mine();
    const c = g.companies[ROAD]!;
    const names = { [ROAD]: 'VC' };
    const news: RailNews[] = [];
    c.wageLevel = -0.2;
    c.conditions = -2;
    expect(moraleTarget(c)).toBeLessThan(MORALE_START);
    workforceMonth(g, names, news);
    const fell = MORALE_START - c.morale!;
    c.wageLevel = 0.2;
    c.conditions = 2;
    const low = c.morale!;
    workforceMonth(g, names, news);
    const rose = c.morale! - low;
    expect(fell).toBeGreaterThan(0);
    expect(rose).toBeGreaterThan(0);
    expect(fell).toBeGreaterThan(rose);
  });
});

describe('a charter on paper', () => {
  it('holds the line without building until you let the contracts', () => {
    const g = newRailGame(SCENARIO, 3, { baron: 'vanderbilt' });
    const id = `own-${g.nextId}`;
    let s = railStep(g, { type: 'found', name: 'Paper Line Railroad', capital: 500_000, home: 'Ohio', publicShares: 5_000, route: { from: 'toledo', to: 'cleveland', hold: true } });
    const p = s.projects.find((q) => q.railroad === id)!;
    expect(p.held).toBe(true);
    s = railStep(railStep(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(s.projects.find((q) => q.id === p.id)!.spent).toBe(0);
    s = railStep(s, { type: 'startProject', project: p.id });
    expect(s.projects.find((q) => q.id === p.id)!.held).toBeUndefined();
    s = railStep(s, { type: 'endTurn' });
    expect(s.projects.find((q) => q.id === p.id)?.spent ?? 1).toBeGreaterThan(0);
  });
});

describe('railroad shares', () => {
  it('trade weekly alongside the pits', () => {
    const g = fresh();
    g.exchange = structuredClone(exchangeOf(g));
    const before = Object.fromEntries(Object.entries(g.companies).map(([id, c]) => [id, c.price]));
    exchangeWeek(g, 2);
    const moved = Object.entries(g.companies).filter(([id, c]) => c.price !== before[id]);
    expect(moved.length).toBeGreaterThan(0);
    // The chart is still kept month by month.
    expect(g.companies[ROAD]!.priceHistory.length).toBe(fresh().companies[ROAD]!.priceHistory.length);
  });
});
