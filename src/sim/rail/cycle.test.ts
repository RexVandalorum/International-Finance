import { describe, expect, it, vi } from 'vitest';
import { abroadOf, cropOf, cycleMonth, cycleOf, grainTrade, moneyWord, PANIC_STRAIN, strain, strainPremium } from './cycle';
import { loanRate } from './loans';
import { CALL_RATE, callRate, CRUNCH_RATE } from './margin';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const fresh = (seed = 1) => structuredClone(newRailGame(trunkLines1865.id, seed)) as RailGameState;

describe('the harvest', () => {
  it('is the same crop for the same seed and year, and varies between years', () => {
    expect(cropOf(7, 1868)).toBe(cropOf(7, 1868));
    const crops = Array.from({ length: 40 }, (_, i) => cropOf(7, 1865 + i));
    expect(Math.min(...crops)).toBeLessThan(0.92);
    expect(Math.max(...crops)).toBeGreaterThan(1.08);
    for (const c of crops) {
      expect(c).toBeGreaterThanOrEqual(0.7);
      expect(c).toBeLessThanOrEqual(1.3);
    }
  });

  it('is reported twice before it comes in, and then sets the grain trade', () => {
    const g = fresh(3);
    const said: Record<number, RailNews[]> = {};
    for (const month of [5, 6, 7, 8]) {
      g.month = month;
      cycleMonth(g, (said[month] = []));
    }
    expect(said[5]!.some((n) => /report/i.test(n.text))).toBe(true);
    expect(said[6]!.length).toBe(0);
    expect(said[7]!.some((n) => /Threshing/.test(n.text))).toBe(true);
    expect(said[8]!.some((n) => /harvest is in/.test(n.text))).toBe(true);
    expect(grainTrade(g)).toBeCloseTo(Math.min(1.4, Math.max(0.65, cropOf(3, g.year) * abroadOf(3, g.year))), 6);
  });

  // Where there are regional markets the crop comes to the roads through them: see bulkFreight.test.ts.
  it('moves the grain the roads carry on a map without regional markets', () => {
    const run = (grain: number) => {
      let g = newRailGame(PLAIN, 2);
      g.cycle = { strain: 0, warned: -1, grain };
      g = railStep(g, { type: 'endTurn' });
      return Object.values(g.companies).reduce((s, c) => s + c.results[c.results.length - 1]!.revenue.grain, 0);
    };
    expect(run(1.3)).toBeGreaterThan(run(0.8) * 1.3);
  });
});

describe('the money market', () => {
  it('tightens in a boom and slackens in a slump', () => {
    const g = fresh();
    g.month = 1;
    g.economy = 1.08;
    g.market = 1.15;
    for (let i = 0; i < 6; i++) cycleMonth(g, []);
    const high = strain(g);
    expect(high).toBeGreaterThan(0.2);
    g.economy = 0.85;
    g.market = 0.85;
    for (let i = 0; i < 6; i++) cycleMonth(g, []);
    expect(strain(g)).toBeLessThan(high);
  });

  it('makes borrowed money dearer as it tightens', () => {
    const g = fresh();
    expect(callRate(g)).toBe(CALL_RATE);
    const easy = loanRate(g);
    g.cycle = { strain: 0.8, warned: -1, grain: 1 };
    expect(strainPremium(g)).toBeGreaterThan(0.04);
    expect(callRate(g)).toBeGreaterThan(CALL_RATE + 0.04);
    expect(loanRate(g)).toBeGreaterThan(easy);
    expect(moneyWord(g)).toBe('Stringent');
    g.creditCrunch = 6;
    expect(callRate(g)).toBe(CRUNCH_RATE);
    expect(moneyWord(g)).toBe('Not to be had');
  });

  it('prints its warnings in order as the strain rises, each once', () => {
    const g = fresh();
    g.month = 1;
    g.economy = 1.1;
    g.market = 1.25;
    const news: RailNews[] = [];
    for (let i = 0; i < 40 && g.creditCrunch === 0; i++) cycleMonth(g, news);
    const signs = news.filter((n) => n.kind === 'finance').map((n) => n.text);
    expect(signs.length).toBeGreaterThanOrEqual(3);
    expect(new Set(signs).size).toBe(signs.length);
    expect(signs[0]).toMatch(/Money is in good demand/);
    expect(signs[1]).toMatch(/Gold is going out/);
  });

  it('breaks in a panic if the boom runs on, and the panic clears the strain', () => {
    const g = fresh();
    g.month = 1;
    const news: RailNews[] = [];
    let months = 0;
    while (g.creditCrunch === 0 && months < 400) {
      g.economy = 1.1;
      g.market = 1.25;
      g.trend = null;
      cycleMonth(g, news);
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year += 1;
      months++;
    }
    expect(news.some((n) => /Panic in Wall Street/.test(n.text))).toBe(true);
    expect(g.creditCrunch).toBeGreaterThan(5);
    expect(g.market).toBeLessThan(1.1);
    expect(g.trend!.economy).toBeLessThan(0.95);
    expect(strain(g)).toBeLessThan(PANIC_STRAIN);
    expect(cycleOf(g).warned).toBe(-1);
  });

  it('never panics while money is easy', () => {
    const g = fresh(9);
    const news: RailNews[] = [];
    for (let i = 0; i < 120; i++) {
      g.economy = 1;
      g.market = 1;
      g.cycle = { ...cycleOf(g), strain: 0.3 };
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year += 1;
      cycleMonth(g, news);
    }
    expect(news.some((n) => /Panic in Wall Street/.test(n.text))).toBe(false);
  });
});

describe('hard times', () => {
  it('sells a road that cannot earn its interest under foreclosure', () => {
    let g = fresh(4);
    const id = 'central-ohio';
    const c = g.companies[id]!;
    const shares = c.shares;
    c.bonds = 9_000_000;
    c.bondInterest = 630_000;
    c.receivership = 1;
    c.controller = 'board';
    g = railStep(g, { type: 'endTurn' });
    const after = g.companies[id]!;
    expect(g.news.concat(g.archive[0]?.items ?? []).some((n) => /sold under foreclosure/.test(n.text))).toBe(true);
    expect(after.receivership).toBe(0);
    expect(after.shares).toBeGreaterThan(shares * 1.3);
    expect(after.bonds).toBeLessThan(9_000_000 * 0.8);
    expect(after.bondInterest).toBeLessThan(630_000 * 0.8);
  });
});
