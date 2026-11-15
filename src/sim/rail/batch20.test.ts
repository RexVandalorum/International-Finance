import { describe, expect, it } from 'vitest';
import { countVotes, PLAYER } from './control';
import { exchangeMonth, exchangeOf, exchangeWeek, INSTRUMENTS, weekly, weekOf } from './exchange';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { buildReport } from './report';
import { competitors, shareACity } from './rivals';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const ROAD = 'virginia-central';
const fresh = () => structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));

describe('rate wars', () => {
  it('are fought only between roads that meet in a city', () => {
    const g = fresh();
    const { network } = worldOf(g);
    let pairs = 0;
    for (const id of Object.keys(g.companies)) {
      for (const k of competitors(g, id)) {
        expect(shareACity(network, id, k.id), `${id} and ${k.id}`).toBe(true);
        pairs++;
      }
    }
    expect(pairs).toBeGreaterThan(0);
  });
});

describe('the commodity pits', () => {
  it('trade every week, and leave the rest of the list alone until the month ends', () => {
    const g = fresh();
    g.exchange = structuredClone(exchangeOf(g));
    const before = { ...g.exchange.prices };
    exchangeWeek(g, 2);
    expect(g.exchange!.week).toBe(2);
    const moved = INSTRUMENTS.filter((i) => g.exchange!.prices[i.id] !== before[i.id]);
    expect(moved.length).toBeGreaterThan(0);
    expect(moved.every(weekly)).toBe(true);
    // Asking again for a week already traded does nothing.
    const at = { ...g.exchange!.prices };
    exchangeWeek(g, 1);
    expect(g.exchange!.prices).toEqual(at);
    exchangeMonth(g, []);
    expect(g.exchange!.week).toBe(0);
  });

  it('come out the same whether the weeks are played or the month is settled at once', () => {
    const a = fresh();
    const b = structuredClone(a);
    exchangeWeek(a, 1);
    exchangeWeek(a, 2);
    exchangeWeek(a, 3);
    exchangeMonth(a, []);
    exchangeMonth(b, []);
    expect(a.exchange!.prices).toEqual(b.exchange!.prices);
  });

  it('counts the days into weeks', () => {
    expect([1, 7, 8, 14, 15, 22, 31].map(weekOf)).toEqual([0, 0, 1, 1, 2, 3, 3]);
  });

  it('moves through the action the clock sends', () => {
    const g = fresh();
    const next = railStep(g, { type: 'exchangeWeek', week: 1 });
    expect(next.exchange!.week).toBe(1);
    expect(railStep(next, { type: 'exchangeWeek', week: 1 })).toBe(next);
  });
});

describe('your ledger and the report', () => {
  it('records your trades in shares and on the Exchange, and the report lists them', () => {
    let g = fresh();
    g.cash = 2_000_000;
    const road = Object.keys(g.companies).find((id) => g.companies[id]!.controller !== PLAYER)!;
    g = railStep(g, { type: 'buy', railroad: road, shares: 100 });
    g = railStep(g, { type: 'tradeAsset', id: 'gold', lots: 2 });
    g = railStep(g, { type: 'sell', railroad: road, shares: 40 });
    expect(g.ledger!.map((d) => `${d.side} ${d.id} ${d.qty}`)).toEqual([`buy ${road} 100`, 'buy gold 2', `sell ${road} 40`]);
    g = railStep(g, { type: 'endTurn' });
    const r = buildReport(g, 3);
    expect(r.dealings.length).toBe(3);
    expect(r.dealings[1]!.name).toBe('Gold');
    expect(r.exchange).toBeGreaterThan(0);
    expect(r.positions.some((p) => p.name === 'Gold' && p.cost! > 0)).toBe(true);
    expect(r.yearly.map((y) => y.label)).toContain('Dividends on railroad shares');
  });
});

describe('a slate that carries the meeting', () => {
  it('puts you in the chair at once', () => {
    const g: RailGameState = fresh();
    const c = g.companies[ROAD]!;
    g.holdings[ROAD] = Math.round(c.shares * 0.6);
    g.cash = 500_000;
    c.meetingMonth = g.month;
    const after = railStep(railStep(g, { type: 'boardSlate', railroad: ROAD }), { type: 'callVote', railroad: ROAD });
    expect(after.companies[ROAD]!.controller).toBe(PLAYER);
    expect(after.companies[ROAD]!.challenge).toBe(false);
    expect(after.news.some((n) => /president's chair/.test(n.text))).toBe(true);
  });

  it('leaves the chair with the management when it falls short', () => {
    const g: RailGameState = fresh();
    const c = g.companies[ROAD]!;
    g.holdings[ROAD] = Math.round(c.shares * 0.1);
    g.cash = 500_000;
    c.meetingMonth = g.month;
    const after = railStep(railStep(g, { type: 'boardSlate', railroad: ROAD }), { type: 'callVote', railroad: ROAD });
    expect(countVotes(after, ROAD).winner).toBe('management');
    expect(after.companies[ROAD]!.controller).not.toBe(PLAYER);
  });
});
