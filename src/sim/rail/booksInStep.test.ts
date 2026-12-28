import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { booksDrift, booksInStep, keepRailed, type BooksStep, type GoodsBook } from './regionMarkets';
import { SEASON } from './traffic';
import { setEra } from './era';
import { breathe } from './testYield';

/** Play three years and keep each month's tons on both books. */
async function threeYears(id: string): Promise<{ g: RailGameState; months: BooksStep[][] }> {
  let g = newRailGame(id, 7);
  const months: BooksStep[][] = [];
  for (let k = 0; k < 36; k++) {
    g = railStep(g, { type: 'endTurn' });
    months.push(booksInStep(g.regionMarkets!));
    if (k % 12 === 11) await breathe();
  }
  return { g, months };
}

describe('the freight books and the price books', () => {
  it('count only the tons carried between regions', () => {
    const book = {} as GoodsBook;
    keepRailed(book, { 'a>b': [3000, 1000], 'b>a': [500, 0], 'a>a': [9000, 0] });
    expect(book.railed).toBe(2.5);
  });

  it('judge drift by whole years, and only where both books carry enough', () => {
    const month = (rail: number): BooksStep[] => [{ good: 'coal', ledger: 10, rail }, { good: 'iron', ledger: 1, rail: 1 }];
    const drift = booksDrift([...Array(12).fill(month(20)), ...Array(12).fill(month(40))]);
    expect(drift).toEqual([{ good: 'coal', ratios: [2, 4], drift: 2 }]);
  });

  // Three years on maps whose railroads are running from the start. The two
  // books are kept apart on purpose, and their levels differ, but the share
  // of the merchants' rail freight the roads carry should hold. Measured
  // December 2026: drift at most 1.44 on any of these maps.
  it.each(['trunk-lines-1865', 'world-europe', 'world-russia', 'world-south-america'])('stay in step for three years in %s', async (id) => {
    const { months } = await threeYears(id);
    const drift = booksDrift(months);
    expect(drift.length).toBeGreaterThan(0);
    for (const d of drift) expect(d.drift, `${d.good} ${d.ratios.map((r) => r.toFixed(2)).join(' ')}`).toBeLessThan(1.75);
  }, 180_000);
});

describe('coal by the seasons', () => {
  it('burns most in each map\'s own winter, and averages one over the year', () => {
    const peak = (id: string) => {
      setEra(id);
      const year = [...SEASON.coal];
      expect(year.reduce((a, b) => a + b, 0) / 12).toBeCloseTo(1, 1);
      return year.indexOf(Math.max(...year)) + 1;
    };
    expect([1, 12]).toContain(peak('trunk-lines-1865'));
    expect([6, 7, 8]).toContain(peak('world-south-america'));
    expect([1, 12]).toContain(peak('world-russia'));
    setEra('south-1865');
    const south = Math.max(...SEASON.coal) - Math.min(...SEASON.coal);
    setEra('trunk-lines-1865');
    expect(south).toBeLessThan(Math.max(...SEASON.coal) - Math.min(...SEASON.coal));
  });

  it('learns its usual year again in a save made before the map had its own', async () => {
    let g = newRailGame('world-south-america', 3);
    g = railStep(g, { type: 'endTurn' });
    const coal = g.regionMarkets!.goods.coal;
    expect(coal.season).toEqual(SEASON.coal);
    // As an old save stood: learned on the northern winter, with no mark of it.
    delete coal.season;
    for (const year of Object.values(coal.norm!)) year.fill(9);
    g = railStep(g, { type: 'endTurn' });
    const again = g.regionMarkets!.goods.coal;
    expect(again.season).toEqual(SEASON.coal);
    for (const year of Object.values(again.norm!)) expect(Math.max(...year)).toBeLessThan(9);
  });
});
