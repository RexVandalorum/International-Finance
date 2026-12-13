import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { GUARD_TIERS, guardsMonthly, guardTier, inquiryChance, inquiryThreshold, legalMonth, offence, paidInCapital, pullIn, quashCost, shotChance, suitChance, suitThreshold, warrantChance, warrantIn } from './legal';
import { newRailGame, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('the law', () => {
  it('swears out fewer warrants where you have pull', () => {
    const g = newRailGame(SCENARIO, 3);
    const before = warrantChance(g, 'Ohio', 0.5);
    g.legislatures['Ohio']!.bought = 6;
    expect(pullIn(g, 'Ohio')).toBe(1);
    expect(warrantChance(g, 'Ohio', 0.5)).toBe(0);
    expect(before).toBeGreaterThan(0);
  });

  it('scales what is worth a suit or a hearing to the road', () => {
    const g = structuredClone(newRailGame(SCENARIO, 3));
    g.notoriety = 0;
    const bar = suitThreshold(g, 'erie');
    expect(bar).toBeGreaterThanOrEqual(10_000);
    expect(bar).toBeGreaterThanOrEqual(Math.round(paidInCapital(g, 'erie') * 0.005) - 1);
    expect(suitChance(g, 'erie', 1_000)).toBe(0);
    expect(suitChance(g, 'erie', bar)).toBeCloseTo(0.5);
    expect(suitChance(g, 'erie', bar * 4)).toBeGreaterThan(0.9);
    const hearing = inquiryThreshold(g, ['erie']);
    expect(hearing).toBeGreaterThan(bar);
    expect(inquiryChance(g, ['erie'], 479)).toBe(0);
    expect(inquiryChance(g, ['erie'], hearing * 3)).toBe(1);
    // A notorious man is sued and summoned for less.
    g.notoriety = 100;
    expect(suitThreshold(g, 'erie')).toBeLessThan(bar);
    expect(inquiryThreshold(g, ['erie'])).toBeLessThan(hearing);
  });

  it('does not sue over a trifle', () => {
    const g = structuredClone(newRailGame(SCENARIO, 3));
    const news: { kind: 'scandal'; text: string }[] = [];
    offence(g, new Rng(1), news, { states: [], severity: 0, cause: 'secret rebates', suit: { railroad: 'erie', damages: 1_000 } });
    expect(g.legal!.suits).toHaveLength(0);
    expect(news.some((n) => /Nobody sues/.test(n.text))).toBe(true);
  });

  it('files a suit and may issue warrants for an offence', () => {
    const g = structuredClone(newRailGame(SCENARIO, 3));
    const news: { kind: 'scandal'; text: string }[] = [];
    let warrants = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = structuredClone(g);
      offence(s, new Rng(seed), news, { states: ['New York', 'Ohio'], severity: 0.9, cause: 'cooking the books', suit: { railroad: 'erie', damages: 50_000_000 } });
      expect(s.legal!.suits).toHaveLength(1);
      warrants += s.legal!.warrants.length;
    }
    expect(warrants).toBeGreaterThan(0);
  });

  it('keeps you out of a state with a warrant until it is quashed', () => {
    let g = newRailGame(SCENARIO, 3);
    g.legal = { suits: [], warrants: [{ state: 'Ohio', cause: 'test', months: 24 }] };
    expect(railStep(g, { type: 'buyLegislature', legislature: 'Ohio' })).toBe(g);
    g.cash = 1_000_000;
    g = railStep(g, { type: 'quashWarrant', state: 'Ohio' });
    expect(warrantIn(g, 'Ohio')).toBeUndefined();
    expect(g.cash).toBe(1_000_000 - quashCost(g, 'Ohio'));
  });

  it('brings suits to trial', () => {
    const g = newRailGame(SCENARIO, 3);
    g.legal = { suits: [{ railroad: 'erie', damages: 100_000, months: 1, cause: 'test', state: 'New York' }], warrants: [] };
    const after = run(g, 1);
    expect(after.legal!.suits).toHaveLength(0);
    expect(after.news.concat(after.archive[0]?.items ?? []).some((n) => /suit|jury/.test(n.text))).toBe(true);
  });

  it('puts a price on infamy, and guards cut it', () => {
    const g = newRailGame(SCENARIO, 3);
    expect(shotChance(g)).toBe(0);
    g.notoriety = 100;
    const bare = shotChance(g);
    expect(bare).toBeGreaterThan(0);
    const guarded = railStep(g, { type: 'hireGuards', on: true });
    expect(shotChance(guarded)).toBeLessThan(bare);
  });

  it('offers three kinds of guard, the Pinkerton men best and dearest', () => {
    const g = newRailGame(SCENARIO, 3);
    g.notoriety = 100;
    const pick = (tier: 'watchmen' | 'agency' | 'pinkerton') => railStep(g, { type: 'hireGuards', on: true, tier });
    const [w, a, p] = [pick('watchmen'), pick('agency'), pick('pinkerton')];
    expect(guardTier(w)).toBe('watchmen');
    expect(shotChance(p)).toBeLessThan(shotChance(a));
    expect(shotChance(a)).toBeLessThan(shotChance(w));
    expect(guardsMonthly(p)).toBeGreaterThan(guardsMonthly(a));
    expect(guardsMonthly(a)).toBeGreaterThan(guardsMonthly(w));
    expect(guardsMonthly(p)).toBe(GUARD_TIERS.pinkerton.monthly);
    // Changing to another kind keeps them on; letting them go clears them.
    expect(guardTier(railStep(w, { type: 'hireGuards', on: true, tier: 'pinkerton' }))).toBe('pinkerton');
    expect(guardsMonthly(railStep(w, { type: 'hireGuards', on: false }))).toBe(0);
  });

  it('ends the game if you are shot', () => {
    const g = newRailGame(SCENARIO, 3);
    g.notoriety = 100;
    g.legal = { suits: [], warrants: [] };
    let shot = false;
    for (let seed = 1; seed <= 3000 && !shot; seed++) {
      const s = structuredClone(g);
      legalMonth(s, new Rng(seed * 7919), []);
      shot = !!s.shot && s.finished;
    }
    expect(shot).toBe(true);
  });
});
