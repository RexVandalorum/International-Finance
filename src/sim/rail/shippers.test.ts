import { beforeAll, describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { operateMonth, type MonthTraffic } from './operations';
import { monthBudgets, monthInput, newRailGame, openingRate, plantOf, railStep, standardRate, worldOf, type RailGameState, type RailNews } from './railGame';
import { rateOutlook } from './rateOutlook';
import { competition, lawfulStandard } from './rivals';
import { makeSave, parseSave } from './saveGame';
import { costLeft, effortFor, LOCAL_ANSWER, nameFor, nameWord, settled, SHIPPERS, standingAfter, tradeLeft, type Shippers } from './shipperRules';
import { chargeOf, shippersMonth, shippersOf, shipperTerms } from './shippers';

/** The road under test on each map, one with a rival beside it and one with none. */
const RIVALED = 'hudson-river';
const BESIDE = 'harlem';
const ALONE = 'rhenish';

function start(id: string): RailGameState {
  return railStep(newRailGame(id, 11, {} as never), { type: 'endTurn' });
}
function monthAt(state: RailGameState, road: string, charge: number, standing: Shippers): MonthTraffic {
  const world = worldOf(state);
  const plants = Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world)]));
  const calm = { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 };
  const input = monthInput(state, world, plants, monthBudgets(state, world), calm, true);
  return operateMonth({ ...input, rates: { ...input.rates, [road]: charge * lawfulStandard(state, road) }, shippers: shipperTerms(state, { [road]: { ...standing, charge } }) });
}

describe('what shippers make of the rates', () => {
  let lines: RailGameState;
  let germany: RailGameState;
  beforeAll(() => {
    lines = start('trunk-lines-1865');
    germany = start('germany-1844');
  });

  it('leaves a road at the standard tariff as it was, with nothing to remember', () => {
    expect(shipperTerms(lines)).toBeUndefined();
    const s = structuredClone(lines);
    shippersMonth(s);
    expect(s).toEqual(lines);
    expect(tradeLeft(1, LOCAL_ANSWER)).toBe(1);
    expect(costLeft(1)).toBe(1);
    expect(effortFor(1)).toBe(1);
  });

  it('loses trade faster than it wins it, and a name faster still', () => {
    const fair = { used: 1, name: 0 };
    const dear = standingAfter(fair, 1.3, SHIPPERS.goes);
    expect(dear.used).toBeCloseTo(1.15, 3);
    const cheap = standingAfter(fair, 0.8, SHIPPERS.comes);
    expect(cheap.used).toBeCloseTo(0.9, 3);
    const hated = settled(1.5);
    expect(hated).toEqual({ used: 1.5, name: -1 });
    // Two years of fair rates undo half of it, long after the trade itself could have come back.
    const after = standingAfter(hated, 1, SHIPPERS.mended);
    expect(after.name).toBeCloseTo(-0.5, 3);
    expect(after.used).toBeLessThan(1.13);
    expect(nameFor(0.8)).toBeLessThan(-nameFor(1.2));
    expect([nameWord(-1), nameWord(0), nameWord(0.4)]).toEqual(['Hated', 'Fair', 'Well liked']);
  });

  it('pays at first and not in the end, and never by raising rates for a season', () => {
    const outlook = rateOutlook(germany, ALONE);
    const standard = standardRate(germany, ALONE);
    const gross = germany.companies[ALONE]!.results.slice(-12).reduce((s, r) => s + r.gross, 0);
    const at130 = outlook(1.3 * standard);
    expect(at130.first).toBeGreaterThan(0.05 * gross);
    expect(at130.settled).toBeLessThan(0.02 * gross);
    expect(outlook(1.5 * standard).settled).toBeLessThan(at130.settled);
    // Rates back at the standard with the trade still thin.
    const back = monthAt(germany, ALONE, 1, standingAfter({ used: 1, name: 0 }, 1.3, 6)).results[ALONE]!;
    const never = monthAt(germany, ALONE, 1, { used: 1, name: 0 }).results[ALONE]!;
    expect(back.gross - back.expenses).toBeLessThan(never.gross - never.expenses);
  });

  it('costs a road with no rival nothing for its bad name, and a road with one its freight', () => {
    const name = { used: 1, name: -0.8 };
    const well = { used: 1, name: 0 };
    const rivals = (state: RailGameState, id: string) => Math.max(0, ...(competition(worldOf(state).network, worldOf(state).flows).get(id)?.values() ?? []));
    expect(rivals(germany, ALONE)).toBeLessThan(0.05);
    expect(rivals(lines, RIVALED)).toBeGreaterThan(0.5);
    const kept = (state: RailGameState, road: string) => monthAt(state, road, 1, name).results[road]!.gross / monthAt(state, road, 1, well).results[road]!.gross;
    expect(kept(germany, ALONE)).toBeGreaterThan(0.93);
    expect(kept(lines, RIVALED)).toBeLessThan(0.85);
    // And its rivals carry what it lost.
    const [hated, fair] = [monthAt(lines, RIVALED, 1, name), monthAt(lines, RIVALED, 1, well)];
    expect(hated.results[BESIDE]!.gross).toBeGreaterThan(fair.results[BESIDE]!.gross * 1.1);
  });

  it('takes the whole profit of a dear road beside a fair one', () => {
    const year = lines.companies[RIVALED]!.results.slice(-12);
    const clears = year.reduce((s, r) => s + r.gross - r.expenses, 0);
    const alone = germany.companies[ALONE]!.results.slice(-12).reduce((s, r) => s + r.gross - r.expenses, 0);
    const lost = -rateOutlook(lines, RIVALED)(1.4 * standardRate(lines, RIVALED)).settled / clears;
    const little = -rateOutlook(germany, ALONE)(1.4 * standardRate(germany, ALONE)).settled / alone;
    expect(lost).toBeGreaterThan(0.5);
    expect(little).toBeLessThan(0.15);
  });

  it('keeps half the work of a lane when its trade goes, in the road’s books and on its lanes', () => {
    const [fair, dear] = [monthAt(germany, ALONE, 1, { used: 1, name: 0 }), monthAt(germany, ALONE, 1.4, settled(1.4))].map((m) => m.results[ALONE]!);
    const tons = dear!.tonMiles / fair!.tonMiles;
    // Some of what this road carries is coal and grain, whose shippers have the least choice.
    expect(tons).toBeLessThan(0.7);
    // Expenses hold up better than the traffic does.
    expect(dear!.expenses / fair!.expenses).toBeGreaterThan(0.5 + tons / 2 - 0.05);
  });

  it('turns the shippers month by month in play, tells the papers as they sour, and keeps it in the save', () => {
    let s = structuredClone(germany);
    s.companies[ALONE]!.controller = PLAYER;
    s.companies[ALONE]!.rateIndex = 1.4 * standardRate(s, ALONE);
    const news: RailNews[] = [];
    for (let i = 0; i < 12; i++) shippersMonth(s, news);
    expect(shippersOf(s, ALONE).used).toBeGreaterThan(1.3);
    expect(shippersOf(s, ALONE).name).toBeLessThan(-0.5);
    expect(news.filter((n) => n.railroad === ALONE)).toHaveLength(2);
    for (const n of news) expect(n.text).not.toMatch(/undefined|[:;—]/);
    s = parseSave(JSON.stringify(makeSave(s)));
    expect(s.companies[ALONE]!.shippers).toBeDefined();
    // Fair again, it is forgiven in the end and the book is closed.
    s.companies[ALONE]!.rateIndex = standardRate(s, ALONE);
    for (let i = 0; i < 180; i++) shippersMonth(s, news);
    expect(s.companies[ALONE]!.shippers).toBeUndefined();
  });

  it('opens new roads at the standard tariff of the year', () => {
    let s = start('gateway-1847');
    const had = new Set(Object.keys(s.companies));
    for (let i = 0; i < 40; i++) s = railStep(s, { type: 'endTurn' });
    const later = Object.keys(s.companies).filter((id) => !had.has(id));
    expect(later.length).toBeGreaterThan(3);
    expect(openingRate(s)).toBeLessThan(1);
    for (const id of later) expect(chargeOf(s, id), id).toBe(1);
  });
});
