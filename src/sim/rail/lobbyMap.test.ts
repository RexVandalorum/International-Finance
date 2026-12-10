import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { newRailGame, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import { BOSSES, bossesMonth, bossesNow, bossPrice, retainProblem, rivalsRetain } from './bosses';
import { debates, passOdds } from './lobbyist';

function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.year = 1868;
  g.month = 3;
  g.companies.erie!.controller = PLAYER;
  return g;
}

describe('rival barons retain bosses', () => {
  it('a rich rival with track in a free boss\'s state takes him on, and pays him by the month', () => {
    const g = game();
    for (const b of worldOf(g).scenario.barons) g.baronCash[b.id] = 50_000_000;
    const rng = new Rng(3);
    const news: { text: string }[] = [];
    for (let i = 0; i < 400 && !Object.keys(g.bosses?.sold ?? {}).length; i++) rivalsRetain(g, rng, news as never);
    const [id, sold] = Object.entries(g.bosses!.sold)[0]!;
    expect(sold.retained).toBe(true);
    expect(bossesNow(g)).toContain(id);
    expect(retainProblem(g, id)).toMatch(/rival's retainer/);
    expect(news.some((n) => n.text.includes(BOSSES[id]!.name))).toBe(true);
    const cash = g.baronCash[sold.baron]!;
    const months = sold.months;
    bossesMonth(g, new Rng(1), []);
    expect(g.baronCash[sold.baron]).toBe(cash - bossPrice(g, id));
    expect(g.bosses!.sold[id]?.months).toBe(months - 1);
  });

  it('a rival who cannot pay loses his boss', () => {
    const g = game();
    const baron = worldOf(g).scenario.barons[0]!.id;
    g.bosses = { mine: {}, sold: { tweed: { baron, months: 10, retained: true } }, fallen: {} };
    g.baronCash[baron] = 0;
    bossesMonth(g, new Rng(1), []);
    expect(g.bosses.sold.tweed).toBeUndefined();
  });

  it('poor rivals take on nobody', () => {
    const g = game();
    for (const b of worldOf(g).scenario.barons) g.baronCash[b.id] = 0;
    const rng = new Rng(5);
    for (let i = 0; i < 300; i++) rivalsRetain(g, rng, []);
    expect(Object.keys(g.bosses?.sold ?? {})).toHaveLength(0);
  });
});

describe('the odds a bill passes', () => {
  it('rise with its votes and are surer near the vote', () => {
    expect(passOdds(0, 3)).toBeCloseTo(0.5);
    expect(passOdds(0.3, 3)).toBeGreaterThan(0.7);
    expect(passOdds(-0.3, 3)).toBeLessThan(0.3);
    expect(passOdds(0.2, 1)).toBeGreaterThan(passOdds(0.2, 12));
  });

  it('come with each bill before the houses', () => {
    const g = game();
    g.stateBills = { open: [{ id: 'railTax', body: 'New York', support: 0.4, monthsLeft: 2 }], waiting: {} } as never;
    const d = debates(g).find((x) => x.body === 'New York' && x.kind === 'bill')!;
    expect(d.odds).toBeGreaterThan(0.8);
  });
});
