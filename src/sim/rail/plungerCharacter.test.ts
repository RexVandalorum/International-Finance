import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { BEAR_PAIN, bioOf, speculatorsMonth, squeezedByYou, temperOf, type Speculator } from './speculators';
import { NEW_YORK, TEMPER_LIST, TEMPERS } from './plungerCharacter';
import { setPrice, targetOf } from './schemes';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { pacificRace1864 } from './scenarios/pacificRace1864';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { railwayMania1844 } from './scenarios/railwayMania1844';

const fresh = (id = trunkLines1865.id): RailGameState => {
  const g = railStep(structuredClone(newRailGame(id, 9, { baron: 'vanderbilt' })), { type: 'endTurn' });
  g.cash = 5_000_000;
  g.speculators = [];
  g.specGone = [];
  return g;
};
const plunger = (g: RailGameState, extra: Partial<Speculator> = {}): Speculator => {
  const s: Speculator = { id: 900 + (g.speculators?.length ?? 0), name: `Test ${g.speculators?.length ?? 0}`, style: 'value', cash: 300_000, start: 300_000, positions: [], ...extra };
  (g.speculators ??= []).push(s);
  return s;
};
const anyRoad = (g: RailGameState) => Object.keys(g.companies).find((id) => targetOf(g, 'rail', id) && g.companies[id]!.shares > 0)!;
const nextMonth = (g: RailGameState) => {
  g.month += 1;
  if (g.month > 12) { g.month = 1; g.year += 1; }
};

describe('the plungers\' tempers', () => {
  it('every man has a temper and an account of himself, even from an older game', () => {
    const g = fresh();
    const old = plunger(g);
    expect(TEMPER_LIST).toContain(temperOf(old));
    expect(bioOf(g, old).length).toBeGreaterThan(10);
    for (let k = 0; k < 40; k++) {
      speculatorsMonth(g, g.news);
      nextMonth(g);
    }
    for (const s of g.speculators!.filter((x) => x !== old)) {
      expect(s.temper).toBeDefined();
      expect(s.note ?? s.bio).toBeTruthy();
    }
  });

  it('the history men have the tempers the Street knew them by', () => {
    expect(NEW_YORK.find((f) => f.name === 'Henry Keep')!.temper).toBe('silent');
    expect(NEW_YORK.find((f) => f.name === 'Leonard Jerome')!.temper).toBe('flash');
    for (const f of NEW_YORK) {
      expect(f.sayings.length).toBeGreaterThan(0);
      expect(TEMPERS[f.temper]).toBeDefined();
      expect(f.from).toBeLessThan(f.to);
    }
  });

  it('a flash man spends his stake on living', () => {
    const g = fresh();
    const flash = plunger(g, { style: 'floor', temper: 'flash' });
    const g2 = fresh();
    const plain = plunger(g2, { style: 'floor', temper: 'cautious' });
    for (let k = 0; k < 12; k++) {
      speculatorsMonth(g, g.news);
      speculatorsMonth(g2, g2.news);
      nextMonth(g);
      nextMonth(g2);
    }
    expect(flash.cash).toBeLessThan(plain.cash * 0.96);
  });

  it('a bold man stakes more than a cautious one', () => {
    const run = (temper: 'bold' | 'cautious') => {
      const g = fresh();
      const road = anyRoad(g);
      for (const id of Object.keys(g.companies)) if (id !== road) g.companies[id]!.price = 1e6; // nothing else is cheap
      setPrice(g, 'rail', road, g.companies[road]!.price * 0.6); // well under its worth: a value man buys
      const s = plunger(g, { temper });
      speculatorsMonth(g, g.news);
      return s.positions.reduce((a, p) => a + Math.abs(p.qty) * p.cost, 0);
    };
    expect(run('bold')).toBeGreaterThan(run('cautious'));
  });

  it('Jacob Little escapes one squeeze by converting bonds, and not a second', () => {
    const g = fresh(nyCentral1853.id);
    const road = anyRoad(g);
    const price = g.companies[road]!.price;
    const little = plunger(g, { name: 'Jacob Little', style: 'bear', note: 'The Great Bear', positions: [{ market: 'rail', asset: road, qty: -1000, cost: price }] });
    setPrice(g, 'rail', road, price * (1 + BEAR_PAIN + 0.05));
    const high = g.companies[road]!.price;
    const news: { kind: string; text: string }[] = [];
    speculatorsMonth(g, news as never);
    expect(news.some((n) => /convertible bonds/.test(n.text))).toBe(true);
    expect(g.companies[road]!.price).toBeLessThan(high);
    expect(little.dodged).toBe(true);
    little.positions = [{ market: 'rail', asset: road, qty: -1000, cost: price }];
    setPrice(g, 'rail', road, price * (1 + BEAR_PAIN + 0.1));
    const news2: { kind: string; text: string }[] = [];
    speculatorsMonth(g, news2 as never);
    expect(news2.some((n) => /caught short/.test(n.text))).toBe(true);
  });

  it('a man of history carried out before his time comes back, his debts paid', () => {
    const g = fresh(nyCentral1853.id);
    g.year = 1854;
    const little = plunger(g, { name: 'Jacob Little', style: 'bear', temper: 'stubborn', note: 'The Great Bear', cash: 1_000 });
    speculatorsMonth(g, g.news);
    expect(g.speculators!.includes(little)).toBe(false);
    expect(g.specGone).not.toContain('Jacob Little');
    expect(g.specAway?.['Jacob Little']).toBeGreaterThan(g.year * 12 + g.month);
  });

  it('Henry Keep turns on Addison Jerome\'s pool', () => {
    const g = fresh(nyCentral1853.id);
    g.year = 1856;
    const road = anyRoad(g);
    const price = g.companies[road]!.price;
    const keep = plunger(g, { name: 'Henry Keep', style: 'pool', note: 'x' });
    plunger(g, { name: 'Addison Jerome', style: 'pool', note: 'x', op: { kind: 'pool', market: 'rail', asset: road, left: 4, push: 0.03, started: price } });
    const news: { kind: string; text: string }[] = [];
    for (let k = 0; k < 60 && !keep.op; k++) {
      speculatorsMonth(g, news as never);
      const jerome = g.speculators!.find((s) => s.name === 'Addison Jerome');
      if (jerome) jerome.op ??= { kind: 'pool', market: 'rail', asset: road, left: 4, push: 0.03, started: price };
      nextMonth(g);
      if (g.year >= 1857) g.year = 1856;
    }
    expect(keep.op?.kind).toBe('raid');
    expect(keep.op?.asset).toBe(road);
    expect(news.some((n) => /turns on Addison Jerome's pool/.test(n.text))).toBe(true);
  });

  it('a vengeful man you corner bears a grudge and asks you into no pool', () => {
    const g = fresh();
    const road = anyRoad(g);
    const s = plunger(g, { style: 'pool', temper: 'vengeful', positions: [{ market: 'rail', asset: road, qty: -10, cost: 1 }] });
    const news: { kind: string; text: string }[] = [];
    squeezedByYou(g, 'rail', road, 1, news as never);
    expect(s.grudge).toBe(true);
    expect(news.some((n) => /paid back/.test(n.text))).toBe(true);
    for (let k = 0; k < 60 && !s.op; k++) {
      s.rest = 0;
      speculatorsMonth(g, g.news);
      nextMonth(g);
    }
    expect(s.op?.invite).toBeFalsy();
  });

  it('the papers carry the plungers\' talk', () => {
    const g = fresh(pacificRace1864.id);
    for (let k = 0; k < 4; k++) plunger(g, { temper: 'braggart', style: 'floor' });
    const news: { kind: string; text: string }[] = [];
    for (let k = 0; k < 40; k++) {
      speculatorsMonth(g, news as never);
      nextMonth(g);
    }
    expect(news.some((n) => /Delmonico|reporter|says/.test(n.text))).toBe(true);
  });

  it('the British Street has its own men and its own coffee-houses', () => {
    const g = fresh(railwayMania1844.id);
    for (let k = 0; k < 30; k++) {
      speculatorsMonth(g, g.news);
      nextMonth(g);
    }
    for (const s of g.speculators!) {
      expect(s.note).toBeUndefined();
      expect(bioOf(g, s)).not.toMatch(/Vermont|Nantucket|Kentucky|Pearl Street/);
    }
  });
});
