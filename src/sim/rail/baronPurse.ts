import { notYetArrived } from './arrival';
import { bondQuote } from './wrecking';
import { DEFENSE_TRIGGER, outsideBlock, publicShares } from './control';
import { housesSaid, houseShut, onDates } from './bankBooks';
import { hash } from './executives';
import { hurt } from './grudges';
import { baronFirmsWorth } from './firmMarket';
import { MARGIN_DOWN, callRate, marginMaint, tightDown } from './margin';
import { coin } from './money';
import { priced } from './prices';
import { leavesAt, purseFor } from './purse';
import { TRUNK_LINES } from './towns';
import { buyCost, fairPrice, printTrade, sellProceeds, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { SHORT_FEE, SHORT_MAINTAIN, SHORT_MARGIN } from './street';
import type { Baron } from './types';

// The rivals' own money, on your terms. A baron keeps a house, borrows from
// his broker on his shares at the rate you pay, is called when you would be,
// and is sold out at the market if he cannot answer. One who has sold
// everything and still owes is ruined, whatever the calendar had in mind for
// him. One the calendar would have ruined goes on if his books are sound.

/** A house he is building: so much a month from the first month to the one it is done, counted from the year nought. */
interface Building { monthly: number; from?: number; until: number }
interface Habits {
  /** What his household costs a month beside its part of his dividends. */
  living?: number;
  /** The part of his shares' value he will borrow. */
  gear?: number;
  /** The loan he begins with, as a part of his shares' value, which he carries and does not pay down. */
  carries?: number;
  mansion?: Building;
  /** Sells short what he thinks too high. */
  bear?: boolean;
  /** Will sell short a road he runs himself. */
  ownRoad?: string;
}

const HABITS: Record<string, Habits> = {
  vanderbilt: { living: 3_000 },
  drew: { living: 1_000, bear: true, ownRoad: 'erie' },
  // Elm Park at Norwalk, begun in 1864 and four years building.
  lockwood: { living: 6_000, gear: 0.7, carries: 0.45, mansion: { monthly: 35_000, until: 1868 * 12 + 11 } },
  gould: { living: 1_000, bear: true },
  fisk: { living: 2_500 },
  'wh-vanderbilt': { living: 8_000 },
  // The palace at 70 Wilhelmstrasse, two years building. He pays for everything in shares, and borrows on what he keeps.
  strousberg: { living: 6_000, gear: 0.7, carries: 0.45, mansion: { monthly: 12_000, from: 1867 * 12, until: 1868 * 12 + 11 } },
};
const LIVING = 1_500;
/** The sums here were set for the men of the Trunk Line Wars, who are worth about so much. A smaller man counts in smaller sums, and a greater one in greater. */
const RICH = 6_000_000;
const SIZES = [0.015, 6] as const;
/** His house does not grow as fast as his fortune. */
const LIVING_GROWS = 0.6;
/** The most of his shares' value the boldest man borrows, well inside what a broker allows. */
const GEAR = 0.5;
/** The share a raider buys in a month, which he wants the money in hand for. */
const LOT = 0.02;
/** Ready money a man keeps by him before he pays down a loan. */
const KEEPS = 400_000;
/** His books are bad when he owes this part of his shares' value, has next to nothing in hand against what he owes, or has lost half of what he came with. */
const DEEP = 0.55;
/** Chance in a month that a bear with nothing open sells something short. */
const BEAR_CHANCE = 0.12;
const TOO_HIGH = 1.12;
const SHORT_MONTHS = 10;
/** Months before the papers say again that a man is selling to pay his bills. */
const PINCHED_AGAIN = 12;

const roadShort = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const monthOf = (state: RailGameState) => state.year * 12 + state.month - 1;
const habitsOf = (b: Baron): Habits => HABITS[b.id] ?? {};
const loanOf = (state: RailGameState, id: string) => state.baronPurse?.[id]?.loan ?? 0;

/** His railroad shares at the market, which are what his broker lends on. */
export function baronShares(state: RailGameState, id: string): number {
  return Object.values(state.companies).reduce((s, c) => s + (c.stakes[id] ?? 0) * c.price, 0);
}

/** How large a man's affairs are, against the men of the Trunk Line Wars. */
export function sizeOf(state: RailGameState, b: Baron): number {
  if (state.scenarioId === TRUNK_LINES) return 1;
  const own = (state.baronCash[b.id] ?? 0) + baronShares(state, b.id) + baronShortEquity(state, b.id) + baronFirmsWorth(state, b.id) - loanOf(state, b.id);
  return Math.max(SIZES[0], Math.min(SIZES[1], Math.max(own, b.cash ?? 0) / RICH));
}

/** How much of his shares' value he is ready to borrow: more for a bold man, less as brokers draw in. */
export function gearOf(state: RailGameState, b: Baron): number {
  const bold = Math.max(b.aims?.raiding ?? 0, b.aims?.aggression ?? 0);
  return Math.min(habitsOf(b).gear ?? (bold >= 0.5 ? bold * GEAR : 0), 1 - MARGIN_DOWN - tightDown(state));
}

/** What his house and his loan cost him a month. */
export function billsOf(state: RailGameState, b: Baron): number {
  const h = habitsOf(b);
  return priced(state, (h.living ?? LIVING) * sizeOf(state, b) ** LIVING_GROWS + (h.mansion && monthOf(state) >= (h.mansion.from ?? 0) && monthOf(state) <= h.mansion.until ? h.mansion.monthly : 0)) + (loanOf(state, b.id) * callRate(state)) / 12;
}

/** Ready money he does not touch: the usual float, or most of a year of his bills. */
export const keepsOf = (state: RailGameState, b: Baron): number => Math.max(KEEPS * sizeOf(state, b), billsOf(state, b) * 8);

function borrow(state: RailGameState, b: Baron, want: number): void {
  const sum = Math.min(want, baronShares(state, b.id) * gearOf(state, b) - loanOf(state, b.id));
  if (sum < 1_000 * sizeOf(state, b)) return;
  purseFor(state, b.id).loan = loanOf(state, b.id) + sum;
  state.baronCash[b.id] = (state.baronCash[b.id] ?? 0) + sum;
}

function repay(state: RailGameState, id: string, sum: number): void {
  const paid = Math.max(0, Math.min(sum, state.baronCash[id] ?? 0, loanOf(state, id)));
  if (!paid) return;
  state.baronCash[id] = state.baronCash[id]! - paid;
  purseFor(state, id).loan = loanOf(state, id) - paid;
}

/** Sell his shares at the market until the need is met: first what he does not run, then the biggest. The names of the roads sold. */
function sellOut(state: RailGameState, id: string, need: () => number): string[] {
  const sold: string[] = [];
  for (let guard = 0; guard < 400 && need() > 1; guard++) {
    const next = Object.entries(state.companies).filter(([, c]) => (c.stakes[id] ?? 0) > 0 && c.price > 0)
      .sort(([, x], [, y]) => Number(x.controller === id) - Number(y.controller === id) || y.stakes[id]! * y.price - x.stakes[id]! * x.price)[0];
    if (!next) break;
    const [road, c] = next;
    const lot = Math.min(c.stakes[id]!, Math.max(100, Math.ceil(need() / Math.max(1, c.price) / 50) * 10));
    const got = sellProceeds(c, lot);
    printTrade(c, lot, 'sell', true);
    c.stakes[id] = c.stakes[id]! - lot;
    if (!c.stakes[id]) delete c.stakes[id];
    state.baronCash[id] = (state.baronCash[id] ?? 0) + got;
    repay(state, id, got);
    if (!sold.includes(roadShort(state, road))) sold.push(roadShort(state, road));
  }
  return sold;
}

/** His railroad bonds go to the brokers at the quote. */
function sellBonds(state: RailGameState, id: string): void {
  for (const [road, h] of Object.entries(state.baronBonds?.[id] ?? {})) state.baronCash[id] = (state.baronCash[id] ?? 0) + h.face * bondQuote(state, road) * 0.98;
  if (state.baronBonds) delete state.baronBonds[id];
}

/** Close his short at the market. What it made or lost him. */
function cover(state: RailGameState, id: string): number {
  const p = state.baronPurse?.[id]?.short;
  if (!p) return 0;
  const c = state.companies[p.road];
  const cost = c ? buyCost(c, p.shares) : p.proceeds;
  if (c) printTrade(c, p.shares, 'buy', true);
  state.baronCash[id] = (state.baronCash[id] ?? 0) + p.deposit + p.proceeds - cost;
  delete state.baronPurse![id]!.short;
  return p.proceeds - cost;
}

/** The road a bear thinks too high, by what it earns against its price. */
function tooHigh(state: RailGameState, b: Baron): string | undefined {
  const { ownRoad } = habitsOf(b);
  const over = (c: CompanyState) => c.price / Math.max(1, fairPrice(c, state.market));
  return Object.entries(state.companies)
    .filter(([id, c]) => !c.founded && !c.receivership && !c.lease && c.price > 10 && over(c) > TOO_HIGH && (c.controller !== b.id || id === ownRoad) && state.raids[b.id]?.target !== id && (id === ownRoad || !c.stakes[b.id]))
    .sort(([a, x], [z, y]) => Number(z === ownRoad) - Number(a === ownRoad) || over(y) - over(x))[0]?.[0];
}

/** A bear's month: the broker's fee and patience, then whether to close, or to sell something new. */
function bearMonth(state: RailGameState, b: Baron, news: RailNews[]): void {
  const p = state.baronPurse?.[b.id]?.short;
  if (p) {
    const c = state.companies[p.road];
    const value = c ? c.price * p.shares : p.proceeds;
    state.baronCash[b.id] = (state.baronCash[b.id] ?? 0) - (value * SHORT_FEE + p.shares * (c?.dividend ?? 0)) / 12;
    const forced = p.deposit + p.proceeds - value < value * SHORT_MAINTAIN;
    if (c && !forced && value > p.proceeds * 0.82 && monthOf(state) - p.since < SHORT_MONTHS) return;
    const road = roadShort(state, p.road);
    const made = cover(state, b.id);
    if (Math.abs(made) < 10_000 * sizeOf(state, b)) return;
    if (c && made > 0) hurt(state, c.controller, b.id, 'bear', p.road);
    news.push({ kind: 'rivals', railroad: p.road, barons: [b.id], text: forced
      ? `${b.name} was short of the ${road} and it ran against him. His broker buys him in, at a loss of ${coin(-made)}.`
      : `${b.name} has bought back the ${road} shares he sold short, at ${made > 0 ? 'a profit' : 'a loss'} of ${coin(Math.abs(made))}. He had thought them too high for what the road earned.` });
    return;
  }
  const cash = state.baronCash[b.id] ?? 0;
  if (cash < 100_000 * sizeOf(state, b) || hash(`${state.seed}|bear|${b.id}|${monthOf(state)}`) >= BEAR_CHANCE) return;
  const road = tooHigh(state, b);
  if (!road) return;
  const c = state.companies[road]!;
  const n = Math.floor(Math.min(publicShares(state, road) * 0.1, (cash * 0.35) / (c.price * SHORT_MARGIN)));
  if (n < 100) return;
  // Nobody is told of it until he closes it.
  const proceeds = sellProceeds(c, n);
  printTrade(c, n, 'sell', true);
  state.baronCash[b.id] = cash - proceeds * SHORT_MARGIN;
  purseFor(state, b.id).short = { road, shares: n, proceeds, deposit: proceeds * SHORT_MARGIN, since: monthOf(state) };
}

/** What a baron's open short would leave him at the market. */
export function baronShortEquity(state: RailGameState, id: string): number {
  const p = state.baronPurse?.[id]?.short;
  return p ? p.deposit + p.proceeds - p.shares * (state.companies[p.road]?.price ?? 0) : 0;
}

/** Everything a man had is gone and he still owes. His roads fall to their boards. */
function ruin(state: RailGameState, b: Baron, news: RailNews[], part: (b: Baron) => void): void {
  const p = purseFor(state, b.id);
  const left = p.loan;
  part(b);
  p.loan = 0;
  if (left > 1) p.left = left;
  delete p.short;
  p.ruined = monthOf(state);
  state.baronCash[b.id] = 0;
  news.push({ kind: 'rivals', barons: [b.id], text: `${b.name} is ruined. His broker has sold every share he had, and there is still money owing. He is gone from the Street.` });
}

/** Whether a man's books would carry the ruin the calendar has down for him. */
export function booksBad(state: RailGameState, b: Baron): boolean {
  // A banker goes with his bank, and a contractor with the house that held his paper. Off history's calendar there is only his own account to go by.
  const house = b.broke?.house && onDates(state) ? houseShut(state, b.broke.house) : undefined;
  if (house !== undefined) return house !== null;
  const shares = baronShares(state, b.id);
  const own = (state.baronCash[b.id] ?? 0) + shares + baronShortEquity(state, b.id) - loanOf(state, b.id);
  const loan = loanOf(state, b.id);
  return loan > shares * DEEP || (loan > 0 && (state.baronCash[b.id] ?? 0) < loan * 0.08) || own < (b.cash ?? 0) / 2;
}

/** The barons' month at their brokers. `part` settles a ruined man's roads and works. Mutates the state. */
export function baronPursesMonth(state: RailGameState, news: RailNews[], part: (b: Baron) => void): void {
  for (const b of worldOf(state).scenario.barons) {
    if (b.firm || b.id === state.playingAs || notYetArrived(b, state.year, state.month) || state.baronPurse?.[b.id]?.ruined) continue;
    const gone = leavesAt(state, b);
    if (gone !== undefined && monthOf(state) > gone) continue;
    const id = b.id;
    const h = habitsOf(b);
    if (!state.baronPurse?.[id]) {
      purseFor(state, id).loan = Math.round(baronShares(state, id) * (h.carries ?? 0));
    }
    const p = purseFor(state, id);
    const cash = () => state.baronCash[id] ?? 0;
    state.baronCash[id] = cash() - billsOf(state, b);
    if (h.bear) bearMonth(state, b, news);

    // He borrows for a purchase he is in the middle of, and pays down what he has no use for.
    const raid = state.raids[id];
    const target = raid && state.companies[raid.target];
    const want = target ? target.shares * LOT * target.price * 1.1 : Object.entries(state.companies).some(([r, c]) => c.controller === id && outsideBlock(state, r).shares >= c.shares * DEFENSE_TRIGGER) ? 1_000_000 * sizeOf(state, b) : 0;
    const wants = want + keepsOf(state, b);
    if (want && cash() < wants) borrow(state, b, wants - cash());
    else if (!h.carries) repay(state, id, cash() - wants);
    if (cash() < 0) borrow(state, b, -cash());

    // The call, back to a fifth of the value in equity as yours is.
    const owed = () => p.loan - baronShares(state, id) * (1 - MARGIN_DOWN - tightDown(state));
    const shares = baronShares(state, id);
    // A new lender wants the full margin when the old one has shut.
    const pressed = p.pressed;
    delete p.pressed;
    const called = p.loan > 1 && (pressed !== undefined || shares - p.loan < shares * marginMaint(state));
    if (called) repay(state, id, Math.max(0, owed()));
    if ((called && owed() > 1) || cash() < -1) {
      const wasCalled = called && owed() > 1;
      if (cash() < 0) sellBonds(state, id);
      const sold = sellOut(state, id, () => Math.max(-cash(), wasCalled ? owed() : 0));
      const told = !wasCalled && p.pinched !== undefined && monthOf(state) - p.pinched < PINCHED_AGAIN;
      if (sold.length && !wasCalled && !told) p.pinched = monthOf(state);
      if (sold.length && wasCalled) p.called = monthOf(state);
      if (sold.length && !told) news.push({ kind: 'rivals', barons: [id], text: wasCalled
        ? `${pressed ? `${housesSaid([pressed])} had lent to ${b.name} on his shares, and the next lender wants a bigger margin than he has` : `${b.name} cannot meet a margin call`}. His broker sells him out of the ${sold.join(', the ')} at the market, and the selling knocks the price down.`
        : `${b.name} is short of ready money and has to sell ${sold.join(', ')} shares to meet his bills.` });
      if (cash() < -1 || (!baronShares(state, id) && p.loan > 1)) {
        sellBonds(state, id);
        cover(state, id);
        repay(state, id, p.loan);
        const debt = p.loan - Math.min(0, cash());
        // His creditors wait on a man with good works behind him.
        if (debt > 1 && baronFirmsWorth(state, id) < debt * 2) {
          ruin(state, b, news, part);
          continue;
        }
      }
    }
    // The month the calendar has down for his ruin: he goes on if his books are sound.
    if (b.broke && !p.stays && gone === monthOf(state) && !booksBad(state, b)) {
      p.stays = true;
      news.push({ kind: 'rivals', barons: [id], text: b.broke.spared });
    }
  }
}
