import { describe, expect, it, vi } from 'vitest';
import { breathe } from './testYield';
import { DEFAULT_SPEC } from './building';
import { generalOffered } from './boom';
import { lineBill, lineOffers, linesInHand, PATIENCE, RETAINED } from './contractLines';
import { PLAYER } from './control';
import { calendarNow, monthAt } from './datedHistory';
import { exchangeOf, instrument } from './exchange';
import { ADVANCE_RATE, advanceOut, advanceRoom, callsToCome, FUNDED, housesOpen, lloydsOut, lloydsPrice, lloydsRoom, OVEREND } from './financeHouses';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { makeSave, readSave } from './saveGame';

// Each jump opens years of lines in one month.
vi.setConfig({ testTimeout: 120_000 });

const ID = 'railway-interest-1848';
const month = (g: RailGameState) => railStep(g, { type: 'endTurn' });
/** A game jumped to a date, with the years before it skipped and their lines opened together. */
const jumps = new Map<string, RailGameState>();
const at = async (year: number, mon: number): Promise<RailGameState> => {
  await breathe();
  const k = `${year}-${mon}`;
  if (!jumps.has(k)) {
    const g = newRailGame(ID, 5, { name: 'John Smith' });
    g.year = mon === 1 ? year - 1 : year;
    g.month = mon === 1 ? 12 : mon - 1;
    jumps.set(k, month(g));
  }
  return structuredClone(jumps.get(k)!);
};
const rich = (g: RailGameState, cash: number) => { g.cash = cash; return g; };
const chair = (g: RailGameState, id: string) => {
  const c = g.companies[id]!;
  c.controller = PLAYER;
  c.treasury = Math.max(c.treasury, 4_000_000);
  g.holdings[id] = Math.round(c.shares * 0.6);
};
/** What the last month's cash was booked under. */
const lines = (g: RailGameState) => g.cashBook!.at(-1)!.lines;
const plain = (g: RailGameState, from: number) => { for (const n of g.news.slice(from)) expect(n.text, n.text).not.toMatch(/[;:—–]/); };

describe('lines a contractor finds the money for', () => {
  const start = async () => railStep(rich(await at(1858, 3), 5_000_000), { type: 'organizeShell', name: 'Smith and Company' });

  it('are offered only to a man with a construction company, for new shares worth a little more than the work', async () => {
    const bare = await at(1858, 3);
    expect(lineOffers(bare)).toEqual([]);
    const g = await start();
    const offers = lineOffers(g);
    expect(offers.length).toBeGreaterThan(0);
    for (const o of offers) {
      expect(g.companies[o.railroad]!.controller).not.toBe(PLAYER);
      expect(o.months).toBeGreaterThan(0);
      expect(o.worth).toBeGreaterThan(o.cost * 0.4);
    }
  });

  it('are paid for in shares as the work goes on, and open when they are done', async () => {
    let g = await start();
    const o = lineOffers(g).sort((a, b) => a.cost - b.cost)[0]!;
    const shares = g.companies[o.railroad]!.shares;
    g = railStep(g, { type: 'takeLine', key: o.key });
    expect(linesInHand(g)).toHaveLength(1);
    expect(lineOffers(g).some((x) => x.key === o.key)).toBe(false);
    const cash = g.cash;
    const founded = lines(g)['Your construction company']!;
    const bill = lineBill(g, linesInHand(g)[0]!);
    g = month(g);
    expect(linesInHand(g)[0]!.spent).toBe(bill);
    expect(g.cash).toBeLessThan(cash);
    expect(g.shell!.stock![o.railroad]).toBeGreaterThan(0);
    // The men's pay is your construction company's business, and not a call on your shares.
    expect(lines(g)['Your construction company']).toBeCloseTo(founded - bill, 0);
    expect(lines(g)['Calls on shares']).toBeUndefined();
    for (let i = 0; i < 32 && linesInHand(g).length; i++) { g.cash = 5_000_000; g = month(g); }
    expect(linesInHand(g)).toHaveLength(0);
    expect(g.interest!.linesDone).toBe(1);
    expect(g.interest!.opened).toContain(o.key);
    expect(g.shell!.stock![o.railroad]).toBe(o.shares);
    expect(g.companies[o.railroad]!.shares).toBeGreaterThanOrEqual(shares + o.shares);
    plain(g, 0);
  });

  it('are lost when the men go without pay, with the tenth kept back', async () => {
    let g = await start();
    const o = lineOffers(g).sort((a, b) => a.cost - b.cost)[0]!;
    g = month(railStep(g, { type: 'takeLine', key: o.key }));
    for (let i = 0; i < PATIENCE; i++) { g.cash = 0; g.shell!.treasury = 0; g = month(g); }
    expect(linesInHand(g)).toHaveLength(0);
    expect(g.shell!.stock![o.railroad]).toBeLessThan(o.shares * (1 - RETAINED));
  });

  it('are saved and read back', async () => {
    let g = await start();
    g = month(railStep(g, { type: 'takeLine', key: lineOffers(g)[0]!.key }));
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toEqual(g);
  });
});

describe('Lloyd\'s bonds', () => {
  const building = async () => {
    let g = await at(1864, 3);
    chair(g, 'south-western');
    g = railStep(g, { type: 'charter', railroad: 'south-western', from: 'salisbury', to: 'poole', spec: DEFAULT_SPEC });
    for (let i = 0; i < 12 && !g.projects.some((p) => p.railroad === 'south-western' && p.stage === 'building'); i++) g = month(g);
    return g;
  };

  it('sell at a discount against work in hand, can be funded, and come due with the crash', async () => {
    let g = await building();
    const room = lloydsRoom(g, 'south-western');
    expect(room).toBeGreaterThan(0);
    const c = g.companies['south-western']!;
    const before = { treasury: c.treasury, bonds: c.bonds };
    expect(railStep(g, { type: 'lloyds', railroad: 'south-western', move: 'sell', amount: room + 50_000 })).toBe(g);
    g = railStep(g, { type: 'lloyds', railroad: 'south-western', move: 'sell', amount: room });
    expect(lloydsOut(g, 'south-western')).toBe(room);
    expect(g.companies['south-western']!.treasury).toBeCloseTo(before.treasury + room * lloydsPrice(g), 0);
    expect(g.companies['south-western']!.bonds).toBe(before.bonds);
    const funded = railStep(g, { type: 'lloyds', railroad: 'south-western', move: 'fund' });
    expect(lloydsOut(funded, 'south-western')).toBe(0);
    expect(funded.companies['south-western']!.bonds).toBeGreaterThanOrEqual(before.bonds + room * FUNDED - 1000);
    // Left out until the finance companies fail.
    g.year = 1866;
    g.month = 4;
    for (let i = 0; i < 8; i++) { g.companies['south-western']!.treasury = 5_000_000; g = month(g); }
    expect(lloydsOut(g, 'south-western')).toBe(0);
  });

  it('are not to be had before Mr. Lloyd, or without a line building', async () => {
    const g = await at(1858, 3);
    chair(g, 'south-western');
    expect(railStep(g, { type: 'lloyds', railroad: 'south-western', move: 'sell', amount: 5_000 })).toBe(g);
    const later = await at(1864, 3);
    chair(later, 'south-western');
    expect(railStep(later, { type: 'lloyds', railroad: 'south-western', move: 'sell', amount: 5_000 })).toBe(later);
  });
});

describe('the finance companies', () => {
  it('lend three quarters on shares, count against you, and call it all in when they fail', async () => {
    let g = rich(await at(1866, 3), 200_000);
    g.holdings['midland'] = 5_000;
    const room = advanceRoom(g);
    expect(room).toBeGreaterThan(0);
    const worth = railNetWorth(g);
    g = railStep(g, { type: 'advance', move: 'take', amount: room });
    expect(advanceOut(g)).toBe(room);
    expect(g.cash).toBeCloseTo(200_000 + room, 0);
    expect(railNetWorth(g)).toBeCloseTo(worth, -1);
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toEqual(g);
    expect(lines(g)['An advance on your shares']).toBe(room);
    g = month(g);
    expect(lines(g)['Interest to your banker']).toBeCloseTo((-room * ADVANCE_RATE) / 12, 0);
    expect(lines(g)['Calls on shares']).toBeUndefined();
    const from = g.news.length;
    let warned = false;
    while (calendarNow(g) < OVEREND + 3) { g.cash = Math.min(g.cash, 20_000); g = month(g); warned ||= g.news.some((n) => n.pop === 'advance'); }
    expect(warned).toBe(true);
    expect(advanceOut(g)).toBe(0);
    expect(housesOpen(g)).toBe(false);
    // The shares went to pay it.
    expect(g.holdings['midland'] ?? 0).toBeLessThan(5_000);
    plain(g, Math.min(from, g.news.length));
  });

  it('call on their own shareholders for what was never paid up', async () => {
    let g = rich(await at(1866, 3), 1_000_000);
    exchangeOf(g).held['overend-gurney'] = 3;
    expect(callsToCome(g, 'overend-gurney')).toBe(25);
    const sum = 3 * instrument('overend-gurney')!.lot * 25;
    while (calendarNow(g) < monthAt(1867, 1)) g = month(g);
    expect(g.interest!.callsPaid).toBe(sum);
    expect(callsToCome(g, 'overend-gurney')).toBe(0);
  });

  it('take the Chatham down with them, and Peto\'s firm will build no more', async () => {
    let g = await at(1866, 3);
    expect(generalOffered(g)).toBe(true);
    while (calendarNow(g) < monthAt(1866, 8)) g = month(g);
    expect(generalOffered(g)).toBe(false);
    expect(g.interest!.done).toContain('chancery-london-chatham');
    expect(g.companies['london-chatham']!.receivership).toBeGreaterThan(0);
  });
});
