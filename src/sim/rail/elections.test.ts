import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { officialsOf } from './charters';
import { campaignLift, electionsMonth, governorYear, nextElection, presidentYear } from './elections';
import { newRailGame, railStep } from './railGame';

const SCENARIO = 'trunk-lines-1865';

describe('elections', () => {
  it('keeps the calendar', () => {
    const g = newRailGame(SCENARIO, 2);
    expect(nextElection(g)).toEqual({ year: 1866, governor: true, president: false });
    expect(governorYear(1870)).toBe(true);
    expect(presidentYear(1868)).toBe(true);
    expect(presidentYear(1870)).toBe(false);
  });

  it('turns campaign money into a friendlier legislature', () => {
    let g = newRailGame(SCENARIO, 2);
    g.cash = 1_000_000;
    g = railStep(g, { type: 'campaign', legislature: 'Ohio', share: 0.5 });
    expect(campaignLift(g, 'Ohio')).toBeGreaterThan(0.3);
    let backed = 0;
    let unbacked = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const a = structuredClone(g);
      const b = structuredClone(g);
      b.campaigns = {};
      for (const s of [a, b]) {
        s.year = 1866;
        s.month = 11;
        electionsMonth(s, new Rng(seed), []);
      }
      backed += a.legislatures['Ohio']!.mood;
      unbacked += b.legislatures['Ohio']!.mood;
    }
    expect(backed).toBeGreaterThan(unbacked);
  });

  it('sends bought members home and seats new governors', () => {
    const g = newRailGame(SCENARIO, 2);
    g.legislatures['Ohio']!.bought = 8;
    g.year = 1866;
    g.month = 11;
    const before = officialsOf('Ohio', g)[0]!.name;
    electionsMonth(g, new Rng(3), g.news);
    expect(g.legislatures['Ohio']!.bought).toBe(0);
    expect(officialsOf('Ohio', g)[0]!.name).not.toBe(before);
    expect(g.news.some((n) => /Election day/.test(n.text))).toBe(true);
  });

  it('holds no election in an odd year', () => {
    const g = newRailGame(SCENARIO, 2);
    g.year = 1867;
    g.month = 11;
    const mood = g.legislatures['Ohio']!.mood;
    electionsMonth(g, new Rng(3), []);
    expect(g.legislatures['Ohio']!.mood).toBe(mood);
  });
});
