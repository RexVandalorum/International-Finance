import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { legalMonth, offence, pullIn, quashCost, shotChance, warrantChance, warrantIn } from './legal';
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

  it('files a suit and may issue warrants for an offence', () => {
    const g = structuredClone(newRailGame(SCENARIO, 3));
    const news: { kind: 'scandal'; text: string }[] = [];
    let warrants = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = structuredClone(g);
      offence(s, new Rng(seed), news, { states: ['New York', 'Ohio'], severity: 0.9, cause: 'cooking the books', suit: { railroad: 'erie', damages: 500_000 } });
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
    expect(g.cash).toBe(1_000_000 - quashCost('Ohio'));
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
