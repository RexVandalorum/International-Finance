import { describe, expect, it } from 'vitest';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { BEAR_PAIN, poolStakes, RAIL_CAP, specEquity, speculatorsMonth, specShorts, STYLES, styleLabel, type Speculator } from './speculators';
import { setPrice, shortInterest, targetOf } from './schemes';
import { tipsFor } from './newsEdge';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { nyCentral1853 } from './scenarios/nyCentral1853';

const fresh = (id = trunkLines1865.id): RailGameState => {
  const g = structuredClone(newRailGame(id, 9, { baron: 'vanderbilt' }));
  g.cash = 5_000_000;
  return g;
};
const end = (g: RailGameState, n = 1) => {
  for (let k = 0; k < n; k++) {
    g = railStep(g, { type: 'endTurn' });
    g.cash = Math.max(g.cash, 5_000_000);
  }
  return g;
};
const plunger = (g: RailGameState, style: Speculator['style'], extra: Partial<Speculator> = {}): Speculator => {
  const s: Speculator = { id: 900 + (g.speculators?.length ?? 0), name: `Test ${style}`, style, cash: 300_000, start: 300_000, positions: [], ...extra };
  (g.speculators ??= []).push(s);
  return s;
};
const anyRoad = (g: RailGameState) => Object.keys(g.companies).find((id) => targetOf(g, 'rail', id) && g.companies[id]!.shares > 0)!;

describe('the plungers', () => {
  it('come on to the Street, trade, and never hold a tenth of any road', () => {
    let g = fresh();
    g = end(g, 36);
    const seen = new Set<string>();
    for (const s of g.speculators ?? []) seen.add(s.name);
    for (const n of g.specGone ?? []) seen.add(n);
    expect(seen.size).toBeGreaterThanOrEqual(3);
    for (const s of g.speculators ?? []) {
      for (const p of s.positions) if (p.market === 'rail') expect(Math.abs(p.qty)).toBeLessThanOrEqual(Math.ceil(g.companies[p.asset]!.shares * RAIL_CAP));
      expect(Number.isFinite(specEquity(g, s))).toBe(true);
    }
    expect(g.archive.some((a) => a.items.some((n) => /Street|plunger|pool|short|corner|tape|prospectus/i.test(n.text)))).toBe(true);
  });

  it('brings in the men of the New York Street in their years, and Jacob Little fails in 1857', () => {
    let g = fresh(nyCentral1853.id);
    g = end(g, 1);
    g.speculators = [];
    g.specGone = [];
    const real = [];
    for (let k = 0; k < 40 && real.length === 0; k++) {
      speculatorsMonth(g, g.news);
      real.push(...(g.speculators ?? []).filter((s) => s.note));
      g.month = (g.month % 12) + 1;
    }
    expect(real.length).toBeGreaterThan(0);
    for (const s of real) expect(['Jacob Little', 'Addison Jerome', 'Leonard Jerome', 'Henry Keep', 'William R. Travers']).toContain(s.name);
    const little = plunger(g, 'bear', { name: 'Jacob Little', fails: [1857, 10] });
    g.year = 1857;
    g.month = 10;
    speculatorsMonth(g, g.news);
    expect(g.speculators!.some((s) => s.id === little.id)).toBe(false);
    expect(g.specGone).toContain('Jacob Little');
  });

  it('squeezes a bear who is caught short in a rising market', () => {
    const g = end(fresh());
    g.speculators = [];
    const road = anyRoad(g);
    const price = g.companies[road]!.price;
    const bear = plunger(g, 'bear', { positions: [{ market: 'rail', asset: road, qty: -2000, cost: price }] });
    bear.cash += 2000 * price;
    setPrice(g, 'rail', road, price * (1 + BEAR_PAIN + 0.05));
    const before = g.companies[road]!.price;
    const news: { kind: string; text: string }[] = [];
    speculatorsMonth(g, news as never);
    expect(news.some((n) => /caught short/.test(n.text))).toBe(true);
    expect(g.companies[road]!.price).toBeGreaterThan(before);
  });

  it('counts the plungers\' shorts in a corner and makes them settle with you', () => {
    const g = end(fresh());
    g.speculators = [];
    const road = anyRoad(g);
    const base = shortInterest(g, 'rail', road);
    plunger(g, 'bear', { positions: [{ market: 'rail', asset: road, qty: -500, cost: g.companies[road]!.price }] });
    expect(specShorts(g, 'rail', road)).toBe(500);
    expect(shortInterest(g, 'rail', road)).toBe(base + 500);
  });

  it('asks you into a pool and pays you out when it ends', () => {
    let g = end(fresh());
    g.speculators = [];
    const road = anyRoad(g);
    const s = plunger(g, 'pool');
    s.op = { kind: 'pool', market: 'rail', asset: road, left: 2, push: 0.04, started: g.companies[road]!.price, invite: true };
    g = railStep(g, { type: 'joinSpecPool', spec: s.id, stake: 50_000 });
    expect(g.speculators!.find((x) => x.id === s.id)!.op!.yourStake).toBe(50_000);
    const cash = g.cash;
    g = railStep(g, { type: 'joinSpecPool', spec: s.id, stake: 50_000 });
    expect(g.cash).toBe(cash);
    for (let k = 0; k < 4 && g.speculators!.find((x) => x.id === s.id)?.op; k++) speculatorsMonth(g, g.news);
    expect(g.news.some((n) => /Your share of|pool breaks up|his assignees/.test(n.text))).toBe(true);
  });

  it('puts the stake and the payout in your cash, your worth and your record of dealings', () => {
    let g = end(fresh());
    g.speculators = [];
    const road = anyRoad(g);
    const s = plunger(g, 'pool');
    s.op = { kind: 'pool', market: 'rail', asset: road, left: 1, push: 0.04, started: g.companies[road]!.price, invite: true };
    const worth = railNetWorth(g);
    const cash = g.cash;
    g = railStep(g, { type: 'joinSpecPool', spec: s.id, stake: 50_000 });
    // In the pool the stake is out of your cash but still counts as yours.
    expect(g.cash).toBe(cash - 50_000);
    expect(poolStakes(g)).toBe(50_000);
    expect(railNetWorth(g)).toBeCloseTo(worth, 0);
    expect(g.ledger!.at(-1)).toMatchObject({ side: 'buy', amount: 50_000, pool: expect.stringContaining('Test pool') });
    const before = g.cash;
    speculatorsMonth(g, g.news);
    const paid = g.ledger!.at(-1)!;
    expect(paid).toMatchObject({ side: 'sell', pool: expect.stringContaining('Test pool') });
    expect(g.cash).toBe(before + paid.amount);
    expect(poolStakes(g)).toBe(0);
    expect(g.news.some((n) => n.text.includes(`comes to $${paid.amount.toLocaleString('en-US')}`))).toBe(true);
  });

  it('hands back your stake if what the pool was running leaves the board', () => {
    const g = end(fresh());
    g.speculators = [];
    const s = plunger(g, 'pool');
    s.op = { kind: 'pool', market: 'rail', asset: 'no-such-road', left: 2, push: 0.04, started: 50, invite: true, yourStake: 50_000 };
    const cash = g.cash;
    speculatorsMonth(g, g.news);
    expect(g.cash).toBe(cash + 50_000);
    expect(g.speculators!.find((x) => x.id === s.id)?.op).toBeUndefined();
  });

  it('breaks a corner when you sell enough into it', () => {
    const g = end(fresh());
    g.speculators = [];
    const road = anyRoad(g);
    g.holdings[road] = 20_000;
    const s = plunger(g, 'cornerer', { cash: 50_000, start: 50_000 });
    s.op = { kind: 'corner', market: 'rail', asset: road, left: 3, push: 0.05, started: g.companies[road]!.price, snap: 20_000 };
    g.holdings[road] = 0;
    const before = g.companies[road]!.price;
    speculatorsMonth(g, g.news);
    expect(g.news.some((n) => /corner breaks/.test(n.text))).toBe(true);
    expect(g.companies[road]!.price).toBeLessThan(before);
  });

  it('floats a sham company you may buy and sell until it is found out', () => {
    let g = end(fresh());
    g.speculators = [];
    const s = plunger(g, 'promoter', { rest: 0 });
    for (let k = 0; k < 60 && !g.bogus?.length; k++) {
      speculatorsMonth(g, g.news);
      g.month = (g.month % 12) + 1;
    }
    expect(g.bogus?.length).toBe(1);
    const b = g.bogus![0]!;
    expect(b.promoter).toBe(s.name);
    g = railStep(g, { type: 'tradeBogus', id: b.id, shares: 100, side: 'buy' });
    expect(g.bogus![0]!.held).toBe(100);
    g = railStep(g, { type: 'tradeBogus', id: b.id, shares: 40, side: 'sell' });
    expect(g.bogus![0]!.held).toBe(60);
    g.agents = { wire: 'clerk' };
    expect(tipsFor(g).some((t) => /sham/.test(t))).toBe(true);
    for (let k = 0; k < 12 && g.bogus?.length; k++) speculatorsMonth(g, g.news);
    expect(g.bogus?.length ?? 0).toBe(0);
    expect(g.news.some((n) => /is a sham/.test(n.text))).toBe(true);
  });

  it('keeps a crook\'s game hidden until he is found out or your clerk knows', () => {
    const g = end(fresh());
    expect(STYLES.raider.honest).toBe(false);
    const crook = plunger(g, 'raider');
    const square = plunger(g, 'value');
    delete g.agents;
    expect(styleLabel(g, crook)).toBe('A plunger');
    expect(styleLabel(g, square)).toBe('Value buyer');
    g.agents = { wire: 'clerk' };
    expect(styleLabel(g, crook)).toBe('Bear raider');
    delete g.agents;
    crook.exposed = true;
    expect(styleLabel(g, crook)).toBe('Bear raider');
  });
});
