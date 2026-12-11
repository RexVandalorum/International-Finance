import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import { BID_KEEP, bidCost, bidOdds, bidProblem, BOSS_PUSH, BOSSES, bossesMonth, bossesNow, bossPrice, retainProblem } from './bosses';
import { raceOdds } from './elections';
import type { StateBill } from './stateBills';

function game(year = 1870): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.cash = 5_000_000;
  g.year = year;
  g.month = 3;
  g.companies.erie!.controller = PLAYER;
  for (const b of worldOf(g).scenario.barons) g.baronCash[b.id] = 0;
  return g;
}

const taxBill = (): StateBill => ({ id: 'railTax', body: 'New York', support: 0, monthsLeft: 6 });

describe('city bosses', () => {
  it('a retained boss costs his price, warms his house and pushes its bills', () => {
    const g = game();
    expect(bossesNow(g)).toContain('tweed');
    expect(bossesNow(g)).not.toContain('kelly');
    const n = railStep(g, { type: 'boss', id: 'tweed', retain: true });
    expect(n.bosses?.mine.tweed).toBeTruthy();
    expect(retainProblem(n, 'tweed')).toMatch(/yours already/);
    (n.stateBills ??= { open: [], waiting: {} }).open.push(taxBill());
    const mood = n.legislatures['New York']!.mood;
    const cash = n.cash;
    n.year = 1869; // before his fall year
    bossesMonth(n, new Rng(1), []);
    expect(n.cash).toBe(cash - bossPrice(n, 'tweed'));
    expect(n.legislatures['New York']!.mood).toBeGreaterThan(mood);
    expect(n.stateBills!.open[0]!.support).toBeCloseTo(-BOSS_PUSH * BOSSES.tweed!.reach * 1);
    const d = railStep(n, { type: 'boss', id: 'tweed', retain: false });
    expect(d.bosses?.mine.tweed).toBeUndefined();
  });

  it('Tweed falls in 1871, and your name is in his books', () => {
    const g = game(1871);
    g.bosses = { mine: { tweed: { since: 1869 } }, sold: {}, fallen: {} };
    const rng = new Rng(3);
    const news: RailGameState['news'] = [];
    for (let i = 0; i < 40 && !g.bosses.fallen.tweed; i++) bossesMonth(g, rng, news);
    expect(g.bosses.fallen.tweed).toBe(1871);
    expect(g.bosses.mine.tweed).toBeUndefined();
    expect(g.notoriety).toBeGreaterThanOrEqual(8);
    expect(news.some((x) => x.kind === 'scandal' && /Your name/.test(x.text))).toBe(true);
    expect(bossesNow(g)).not.toContain('tweed');
  });

  it('a fickle boss may sell you to a richer rival, and then works against you', () => {
    const g = game();
    g.legislatures.Ohio ??= structuredClone(g.legislatures['New York']!);
    const rival = worldOf(g).scenario.barons[0]!;
    let sold: RailGameState | undefined;
    for (let seed = 0; seed < 400 && !sold; seed++) {
      const h = structuredClone(g);
      h.bosses = { mine: { mclean: { since: 1868 } }, sold: {}, fallen: {} };
      h.baronCash[rival.id] = 50_000_000;
      bossesMonth(h, new Rng(seed), []);
      if (h.bosses!.sold.mclean) sold = h;
    }
    expect(sold).toBeTruthy();
    expect(sold!.bosses!.sold.mclean!.baron).toBe(rival.id);
    expect(retainProblem(sold!, 'mclean')).toMatch(/sold himself/);
    sold!.stateBills = { open: [{ ...taxBill(), body: 'Ohio' }], waiting: {} };
    bossesMonth(sold!, new Rng(1), []);
    expect(sold!.stateBills.open[0]!.support).toBeGreaterThan(0);
  });

  it('your boss helps the men you back in his state', () => {
    const g = game();
    const race = { body: 'New York', seat: 'First', friend: 'A', foe: 'B', backed: true };
    const before = raceOdds(g, race);
    g.bosses = { mine: { conkling: { since: 1869 } }, sold: {}, fallen: {} };
    expect(raceOdds(g, race)).toBeGreaterThan(before);
  });

  it('a boss who sells you out comes as a defection you may bid against, once', () => {
    const g = game();
    const rival = worldOf(g).scenario.barons[0]!;
    let sold: RailGameState | undefined;
    let news: RailGameState['news'] = [];
    for (let seed = 0; seed < 400 && !sold; seed++) {
      const h = structuredClone(g);
      h.bosses = { mine: { mclean: { since: 1868 } }, sold: {}, fallen: {} };
      h.baronCash[rival.id] = 50_000_000;
      news = [];
      bossesMonth(h, new Rng(seed), news);
      if (h.bosses!.sold.mclean) sold = h;
    }
    const item = news.find((x) => x.boss === 'mclean')!;
    expect(item.pop).toBe('defected');
    expect(sold!.bosses!.sold.mclean!.defected).toBe(true);
    expect(bidOdds(sold!, 'mclean', 'handsome')).toBeGreaterThan(bidOdds(sold!, 'mclean', 'match'));
    expect(bidCost(sold!, 'mclean', 'better')).toBe(bossPrice(sold!, 'mclean') * 12);
    let won = 0;
    let lost = 0;
    for (let seed = 0; seed < 60; seed++) {
      const h = structuredClone(sold!);
      h.rngState = seed + 1;
      const cash = h.cash;
      const n = railStep(h, { type: 'bossBid', id: 'mclean', tier: 'better' });
      if (n.bosses!.mine.mclean) {
        won++;
        expect(n.bosses!.sold.mclean).toBeUndefined();
        expect(n.cash).toBe(cash - bidCost(h, 'mclean', 'better'));
      } else {
        lost++;
        expect(n.cash).toBe(cash - Math.round(bidCost(h, 'mclean', 'better') * BID_KEEP));
        expect(bidProblem(n, 'mclean', 'handsome')).toMatch(/turned you down/);
        expect(railStep(n, { type: 'bossBid', id: 'mclean', tier: 'handsome' })).toBe(n);
      }
    }
    expect(won).toBeGreaterThan(0);
    expect(lost).toBeGreaterThan(0);
  });

  it('a boss a rival took on while free cannot be bid for', () => {
    const g = game();
    const rival = worldOf(g).scenario.barons[0]!;
    g.bosses = { mine: {}, sold: { mclean: { baron: rival.id, months: 12, retained: true } }, fallen: {} };
    expect(bidProblem(g, 'mclean', 'match')).toMatch(/not to be bought/);
  });
});
