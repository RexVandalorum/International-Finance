import { describe, expect, it } from 'vitest';
import { MARGIN_DOWN, marginEquity, marginLoan, marginMonth } from './margin';
import { buyCost, newRailGame, railNetWorth, railStep, type RailNews } from './railGame';
import { baronActive } from './rivals';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { playableBarons } from './player';
import { BARON_TRAITS, marginDownTrait, shotTrait } from './traits';
import { ITEMS, possessionsValue } from './personal';
import { Rng } from '../rng';
import { personalMonth } from './personal';

const SCENARIO = 'trunk-lines-1865';

describe('buying on margin', () => {
  it('puts up a fifth and borrows the rest, and sales repay the broker first', () => {
    const g = newRailGame(SCENARIO, 2);
    const cost = buyCost(g.companies['erie']!, 10_000);
    const next = railStep(g, { type: 'buy', railroad: 'erie', shares: 10_000, margin: true });
    expect(next.cash).toBeCloseTo(g.cash - cost * MARGIN_DOWN, 0);
    expect(marginLoan(next)).toBeCloseTo(cost * (1 - MARGIN_DOWN), 0);
    expect(railNetWorth(next)).toBeLessThan(railNetWorth(g));
    const sold = railStep(next, { type: 'sell', railroad: 'erie', shares: 5_000 });
    expect(marginLoan(sold)).toBeLessThan(marginLoan(next));
    expect(sold.cash).toBe(next.cash);
    const paid = railStep(next, { type: 'repayMargin', amount: 1e12 });
    expect(marginLoan(paid)).toBe(0);
  });

  it('refuses to lend past a fifth in equity', () => {
    const g = newRailGame(SCENARIO, 2);
    const huge = Math.floor(g.cash / MARGIN_DOWN / g.companies['erie']!.price);
    expect(railStep(g, { type: 'buy', railroad: 'erie', shares: huge * 3, margin: true })).toBe(g);
  });

  it('sells you out when prices fall and you have no cash', () => {
    let g = railStep(newRailGame(SCENARIO, 2), { type: 'buy', railroad: 'erie', shares: 20_000, margin: true });
    g = structuredClone(g);
    g.cash = 0;
    g.companies['erie']!.price *= 0.8;
    expect(marginEquity(g)).toBeLessThan(0.1);
    const news: RailNews[] = [];
    marginMonth(g, news);
    expect(news.some((n) => /sells you out/.test(n.text))).toBe(true);
    expect(g.holdings['erie'] ?? 0).toBeLessThan(20_000);
    expect(marginEquity(g)).toBeGreaterThanOrEqual(0.1);
  });
});

describe('who you play', () => {
  it('as a baron of history: his roads, shares and money, and he stops playing against you', () => {
    const base = newRailGame(SCENARIO, 5);
    const g = newRailGame(SCENARIO, 5, { baron: 'vanderbilt' });
    expect(g.playingAs).toBe('vanderbilt');
    expect(g.player!.traits).toEqual(BARON_TRAITS.vanderbilt);
    expect(Object.values(g.companies).some((c) => c.controller === 'player')).toBe(true);
    expect(Object.values(g.companies).some((c) => c.controller === 'vanderbilt')).toBe(false);
    expect(g.cash).toBeGreaterThan(base.cash);
    expect(baronActive(g, trunkLines1865.barons.find((b) => b.id === 'vanderbilt')!)).toBe(false);
    expect(shotTrait(g)).toBe(1.5);
    // A year on, nothing breaks.
    let s = g;
    for (let i = 0; i < 12; i++) s = railStep(s, { type: 'endTurn' });
    expect(s.year).toBe(1866);
  });

  it('every playable baron has traits, and a man of your own gets the ones he picks', () => {
    for (const b of playableBarons(trunkLines1865.barons)) expect(BARON_TRAITS[b.id]!.length).toBe(2);
    const g = newRailGame(SCENARIO, 5, { name: 'Josiah Harkness', traits: ['speculator', 'builder', 'showman'], home: 'philadelphia' });
    expect(g.player!.name).toBe('Josiah Harkness');
    expect(g.player!.traits).toEqual(['speculator', 'builder']);
    expect(marginDownTrait(g)).toBe(0.1);
    expect(g.personal!.home).toBe('philadelphia');
  });
});

describe('a private life', () => {
  it('buys a mansion, pays its upkeep and gains standing; marries and may have children', () => {
    let g = newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' });
    const cash = g.cash;
    g = railStep(g, { type: 'buyItem', item: 'mansion' });
    // The brownstone he started in is sold toward it.
    const paid = ITEMS.mansion.cost - ITEMS.townhouse.cost * ITEMS.townhouse.resale;
    expect(g.cash).toBe(cash - paid);
    expect(g.personal!.owned.townhouse).toBeUndefined();
    expect(possessionsValue(g)).toBe(ITEMS.mansion.cost * ITEMS.mansion.resale);
    expect(railStep(g, { type: 'buyItem', item: 'mansion' })).toBe(g);
    // A man received everywhere: her family does not refuse him.
    g = structuredClone(g);
    g.personal!.standing = 100;
    g = railStep(g, { type: 'marry', match: 'heiress' });
    expect(g.personal!.spouse).toBeDefined();
    expect(g.cash).toBe(cash - paid + 300_000);
    const s = structuredClone(g);
    const before = s.cash;
    let kids = 0;
    for (let m = 0; m < 120; m++) {
      personalMonth(s, new Rng(m + 1), []);
      kids = s.personal!.children.length;
    }
    expect(s.cash).toBeLessThan(before);
    expect(s.personal!.standing).toBeGreaterThan(10);
    expect(kids).toBeGreaterThan(0);
  });
});
