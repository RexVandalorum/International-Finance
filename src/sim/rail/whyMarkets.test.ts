import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { firstYearEstimate, newRailGame, type RailGameState } from './railGame';
import { earningsNews, priceNews } from './marketWord';
import { ordinaryPrice, readyMarkets, regionMarketsMonth, type Good } from './regionMarkets';
import { earningsWhy } from './whyEarnings';
import { ODD_PRICE, priceWhy } from './whyMarkets';

const fresh = (seed = 31): RailGameState => {
  const g = structuredClone(newRailGame('trunk-lines-1865', seed));
  readyMarkets(g);
  return g;
};

/** A game whose markets have run from one month to another, the rest of the country standing still. */
function run(from: [number, number], months: number, seed = 31): RailGameState {
  const g = fresh(seed);
  [g.year, g.month] = from;
  for (let k = 0; k < months; k++) {
    regionMarketsMonth(g);
    if (k < months - 1) { g.month = (g.month % 12) + 1; if (g.month === 1) g.year += 1; }
  }
  return g;
}

/** Set a region's price against its usual, with a quiet history behind it. */
function price(g: RailGameState, good: Good, region: string, against: number): void {
  const m = g.regionMarkets!;
  const book = m.goods[good];
  const ref = ordinaryPrice(g, good);
  const at = (back: number) => book.norm![region]![(((m.month - 1 - back) % 12) + 12) % 12]! * ref;
  book.rows[region]!.price = at(0) * against;
  book.history[region] = [...Array.from({ length: 12 }, (_, i) => at(12 - i)), at(0) * against];
}

describe('why a price stands where it does', () => {
  it('has nothing to say where there are no regional markets', () => {
    const g = newRailGame('ny-central-1853', 31);
    expect(priceWhy(g, 'grain', 'chicago')).toBeUndefined();
    expect(earningsWhy(g, Object.keys(g.companies)[0]!)).toBeNull();
    expect(priceNews(g)).toEqual([]);
    expect(earningsNews({ ...g, month: 1 })).toEqual([]);
  });

  it('lays costly coal to the miners who are out, and later to their yards still low', () => {
    // The Schuylkill, the Lehigh and the Wyoming Valley were out in the spring of 1869.
    const out = run([1869, 3], 4);
    const why = priceWhy(out, 'coal', 'philadelphia')!;
    expect(why.against).toBeGreaterThan(1 + ODD_PRICE);
    expect(why.causes[0]).toMatchObject({ key: 'strike' });
    expect(why.causes[0]!.text).toMatch(/Schuylkill.*are out/);
    const after = priceWhy(run([1869, 3], 7), 'coal', 'philadelphia')!;
    expect(after.against).toBeGreaterThan(1 + ODD_PRICE);
    expect(after.causes[0]!.text).toMatch(/^The yards are still low from the strike/);
  });

  it('gives only reasons that pull the way the price went, and leaves the game alone', () => {
    const g = run([1867, 8], 8);
    const before = JSON.stringify(g);
    for (const good of ['grain', 'coal', 'iron'] as const) for (const id of Object.keys(g.regionMarkets!.goods[good].rows)) {
      const why = priceWhy(g, good, id)!;
      if (Math.abs(why.against - 1) < ODD_PRICE) expect(why.causes).toEqual([]);
      else {
        expect(why.causes.length).toBeGreaterThan(0);
        for (const c of why.causes) expect(Math.sign(c.pull), `${good} at ${id}, ${c.text}`).toBe(Math.sign(why.against - 1));
      }
    }
    priceNews(g);
    expect(JSON.stringify(g)).toBe(before);
  });

  it('writes up a price once when it breaks away, and not again while it stays there', () => {
    const g = run([1869, 3], 4);
    for (const good of ['grain', 'coal', 'iron'] as const) for (const id of Object.keys(g.regionMarkets!.goods[good].rows)) price(g, good, id, 1);
    expect(priceNews(structuredClone(g))).toEqual([]);
    price(g, 'coal', 'philadelphia', 1.4);
    const said = priceNews(structuredClone(g));
    expect(said).toHaveLength(1);
    expect(said[0]!.text).toMatch(/^Coal is up to .* a ton at Philadelphia, 40 percent over the usual for the month\. The miners/);
    expect(said[0]!.text).not.toMatch(/[:;]/);
    const history = g.regionMarkets!.goods.coal.history.philadelphia!;
    history.splice(-2, 1, history.at(-1)!);
    expect(priceNews(structuredClone(g))).toEqual([]);
  });
});

describe('why earnings moved', () => {
  it('sets the last three months against the same three a year ago, and names what moved them', () => {
    const g = fresh();
    const c = g.companies.erie!;
    const month = c.results.at(-1)!;
    c.results = Array.from({ length: 15 }, (_, i) => {
      const at = g.year * 12 + g.month - 1 - (15 - i);
      return { ...month, year: Math.floor(at / 12), month: (at % 12) + 1, revenue: { ...month.revenue, grain: i >= 12 ? 0 : 50_000 }, gross: 200_000, expenses: 120_000, interest: 10_000, net: i >= 12 ? 20_000 : 70_000 };
    });
    const why = earningsWhy(g, 'erie')!;
    expect(why).toMatchObject({ now: 60_000, before: 210_000, change: -150_000 });
    expect(why.parts[0]).toMatchObject({ key: 'grain', change: -150_000 });
    c.controller = PLAYER;
    expect(why.parts).toHaveLength(1);
    const told = earningsNews({ ...g, month: 4 });
    expect(told.length).toBe(why.parts[0]!.why ? 1 : 0);
    expect(earningsNews({ ...g, month: 5 })).toEqual([]);
  });

  it('waits until a road has a year behind it', () => {
    const g = fresh();
    g.companies.erie!.results = g.companies.erie!.results.slice(-6);
    expect(earningsWhy(g, 'erie')).toBeNull();
  });
});

describe('the estimate of a new line', () => {
  it('goes by the usual markets, whatever this month brings', () => {
    const g = fresh();
    const usual = firstYearEstimate(g, 'erie')!;
    const odd = structuredClone(g);
    for (const row of Object.values(odd.regionMarkets!.goods.grain.rows)) { row.stock *= 0.3; row.price *= 2; }
    expect(firstYearEstimate(odd, 'erie')).toEqual(usual);
  });
});
