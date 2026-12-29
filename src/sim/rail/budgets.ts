import { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';
import { hasBlocs } from './blocs';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isIndiana, isWorldMap, nationOf } from './era';
import { playerStates } from './lobbying';
import { coin } from './money';
import { aidActPays, aidActPerMile, CONGRESS, LEGISLATURES, stateOf } from './politics';
import { interestLevel } from './regionMarkets';
import { hasLaw, treasurersBill } from './stateBills';
import { peopleIn } from './states';

// The states' own money (roadmap step 7.5). Each state levies on its tax
// roll, keeps its schools, asylums and courts, pays the interest on its debt,
// and counts what the railroads bring it and what its aid acts cost. The
// books close each December. A state that runs short puts up its levy, looks
// to the railroads for the rest, and gives up helping them. One that goes on
// running short stops paying its bondholders, and a broke state pays no aid.
// Railroad Fever opens in the years when that happened: Indiana, Michigan and
// Illinois all stopped in 1841 and 1842.

export interface BudgetYear {
  year: number;
  /** From the levy on property, and from the railroad taxes. */
  taxes: number;
  rail: number;
  /** Schools, asylums, courts and the rest. */
  spend: number;
  interest: number;
  /** Paid toward new railroads under its aid act. */
  aid: number;
}

export interface StateBudget {
  debt: number;
  /** What it pays on the debt. */
  rate: number;
  /** Its levy on each dollar of property, and the one it thinks usual. */
  levy: number;
  usual: number;
  /** This year so far: railroad taxes taken, aid paid, and months of tight money. */
  rail: number;
  aid: number;
  crunch: number;
  /** Years it has run short, one after another. */
  short: number;
  last?: BudgetYear;
}

/** The years the states' debts are set down for below. */
const DEBT_YEARS = [1841, 1853, 1865] as const;
/**
 * What the states owed in those years, in thousands of dollars, and between
 * them as the years between. Most of 1841 follows the record, as do New York,
 * Massachusetts, New Jersey and Virginia in 1865. The rest are estimates, those
 * of 1865 set near what the census of 1870 found. A territory may not borrow,
 * and Canada's debts are the Crown's.
 */
const DEBTS: Record<string, readonly [number, number, number]> = {
  'New York': [21_800, 24_000, 51_000], Pennsylvania: [33_300, 41_000, 37_500], Maryland: [15_200, 15_000, 13_000], 'New Jersey': [0, 100, 3_000], Delaware: [0, 0, 1_000], 'West Virginia': [0, 0, 0],
  Ohio: [10_900, 17_000, 13_500], Indiana: [12_750, 7_000, 7_000], Michigan: [5_600, 2_500, 4_000], Illinois: [13_500, 17_000, 9_000], Missouri: [840, 3_000, 23_000], Massachusetts: [5_400, 6_500, 25_000], Connecticut: [0, 0, 9_000],
  'Rhode Island': [0, 400, 3_500], 'New Hampshire': [0, 100, 3_500], Maine: [1_730, 500, 6_000], Vermont: [0, 0, 1_500], Virginia: [4_040, 12_000, 42_000], Kentucky: [3_090, 5_500, 5_000], Wisconsin: [0, 100, 2_500],
  Iowa: [0, 80, 600], Minnesota: [0, 0, 400], Kansas: [0, 0, 600], Nebraska: [0, 0, 100], California: [0, 2_500, 5_000], Oregon: [0, 0, 200], Nevada: [0, 0, 400],
  Tennessee: [3_400, 5_000, 25_000], 'North Carolina': [0, 2_500, 16_000], 'South Carolina': [3_700, 2_000, 5_500], Georgia: [1_300, 2_600, 5_500], Florida: [4_000, 0, 600], Alabama: [15_400, 4_500, 6_300], Mississippi: [7_000, 0, 1_000],
  Louisiana: [24_000, 11_500, 11_000], Arkansas: [2_700, 1_500, 3_400], Texas: [0, 1_000, 300],
};
/** On the maps of the wider world, what each government owes against a year's spending: an estimate, more for a sovereign country than for a province. */
const WORLD_DEBTS: Record<string, number> = { 'world-europe': 4, 'world-south-america': 3 };

/** What a state owes when its books are opened, in dollars. Undefined where it keeps none. */
export function openingDebt(state: RailGameState, st: string): number | undefined {
  if (st === CONGRESS || !LEGISLATURES[st]) return undefined;
  if (isWorldMap(state.scenarioId)) return Math.round(spendingIn(state, st) * (WORLD_DEBTS[state.scenarioId] ?? 1));
  const d = DEBTS[st];
  if (!d) return undefined;
  const y = state.year;
  const k = y >= DEBT_YEARS[1] ? 1 : 0;
  const t = clamp((y - DEBT_YEARS[k]!) / (DEBT_YEARS[k + 1]! - DEBT_YEARS[k]!));
  return Math.round((d[k]! + (d[k + 1]! - d[k]!) * t) * 1000);
}
/** What a state spends on each of its people in a year, at ordinary prices. */
export const SPEND_HEAD = 1.2;
/** Share of its debt a state means to pay off each year. */
export const SINKING = 0.02;
export const DEBT_RATE = 0.06;
/** What it puts on the levy after a short year, and the most it will ask against the usual. */
export const LEVY_STEP = 1.08;
export const LEVY_MAX = 1.5;
/** What a bad year takes from the taxes and adds to the poor rolls, for each month of tight money. */
const CRUNCH_TAXES = 0.02;
const CRUNCH_SPEND = 0.01;
/** Strain at which a state is pinched, and hard up. */
export const PINCHED = 0.35;
export const HARD_UP = 0.65;
/** How a state's want of money weighs on its house's feeling for the railroads. */
export const STRAIN_ON_MOOD = 0.25;
/** What a settlement leaves of a debt, as Virginia's did in 1871, and what it pays after. */
export const SETTLES = 2 / 3;
export const SETTLED_RATE = 0.04;

const monthNo = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Whether a state has stopped paying its bondholders. */
export const isBroke = (state: Pick<RailGameState, 'broke'>, st: string): boolean => (state.broke?.[st] ?? 0) > 0;
export const budgetOf = (state: Pick<RailGameState, 'budgets'>, st: string): StateBudget | undefined => state.budgets?.[st];

/** What it lacked last year, below 0, or had over. */
export const gapOf = (y: BudgetYear): number => y.taxes + y.rail - y.spend - y.interest - y.aid;

/** How hard up a state is, 0 to 1: by what its debt takes of its income, and the years it has run short. */
export function strainIn(state: Pick<RailGameState, 'budgets' | 'broke'>, st: string): number {
  if (isBroke(state, st)) return 1;
  const b = state.budgets?.[st];
  if (!b?.last) return 0;
  return clamp(clamp((b.last.interest / Math.max(1, b.last.taxes + b.last.rail) - 0.2) / 0.4) * 0.6 + Math.min(4, b.short) * 0.18);
}

/** How far its want of money turns a house against the railroads: nothing until it is pinched. */
export const strainOnMood = (state: Pick<RailGameState, 'budgets' | 'broke'>, st: string): number => Math.max(0, strainIn(state, st) - PINCHED) * STRAIN_ON_MOOD;

export function treasuryWord(state: Pick<RailGameState, 'budgets' | 'broke'>, st: string): string {
  if (isBroke(state, st)) return 'broke';
  const s = strainIn(state, st);
  return s >= HARD_UP ? 'hard up' : s >= PINCHED ? 'pinched' : 'sound';
}

/** Railroad taxes a state has taken. Mutates the state. */
export function noteRailTax(state: RailGameState, st: string, dollars: number): void {
  const b = state.budgets?.[st];
  if (b) b.rail += dollars;
}

/** The part of a new line's aid that comes out of a state's own treasury under its aid act. Mutates the state. */
export function noteStateAid(state: RailGameState, from: string, to: string, miles: number): void {
  const st = [stateOf(state, from), stateOf(state, to)].find((s) => aidActPays(state, s));
  const b = st && state.budgets?.[st];
  if (b) b.aid += Math.round(aidActPerMile(state) * miles);
}

const spendingIn = (state: RailGameState, st: string) => peopleIn(st, state.year) * SPEND_HEAD * state.costLevel;

function openBudgets(state: RailGameState): void {
  const roll = state.taxRolls!.at(-1)!.states;
  state.budgets = {};
  // Virginia had paid next to nothing on her debt since 1861, and did not settle it until 1871.
  const now = calendarNow(state);
  if (LEGISLATURES.Virginia && now >= monthAt(1861, 7) && now < monthAt(1871, 7)) (state.broke ??= {}).Virginia = monthNo(state) + monthAt(1871, 7) - now;
  for (const st of Object.keys(LEGISLATURES)) {
    const debt = openingDebt(state, st);
    if (debt === undefined || !roll[st]) continue;
    const spend = spendingIn(state, st);
    const interest = isBroke(state, st) ? 0 : debt * DEBT_RATE;
    const taxes = spend + interest + (interest ? debt * SINKING : 0);
    const levy = taxes / roll[st]!;
    state.budgets[st] = {
      debt, rate: DEBT_RATE, levy, usual: levy, rail: 0, aid: 0, crunch: 0, short: 0,
      last: { year: state.year - 1, taxes: Math.round(taxes), rail: 0, spend: Math.round(spend), interest: Math.round(interest), aid: 0 },
    };
  }
}

/** You have lent the state enough to see it through. */
const lentBy = (state: RailGameState, st: string) => (state.loansOut ?? []).filter((l) => l.kind === 'government' && l.borrower === st).reduce((a, l) => a + l.principal, 0);

/** A state stops paying its bondholders. Mutates the state. */
export function goBroke(state: RailGameState, st: string, months: number): void {
  (state.broke ??= {})[st] = monthNo(state) + months;
  if (state.aidActs?.[st]) delete state.aidActs[st];
}

/** A state's December. Mutates the state. */
function closeYear(state: RailGameState, st: string, b: StateBudget, rng: Rng, news: RailNews[], yours: boolean): void {
  const roll = state.taxRolls!.at(-1)!.states[st] ?? 0;
  const broke = isBroke(state, st);
  if (!broke) b.rate += (DEBT_RATE * interestLevel(state) - b.rate) * 0.1;
  const last: BudgetYear = {
    year: state.year,
    taxes: Math.round(roll * b.levy * (1 - CRUNCH_TAXES * b.crunch)), rail: Math.round(b.rail),
    spend: Math.round(spendingIn(state, st) * (1 + CRUNCH_SPEND * b.crunch)),
    interest: broke ? 0 : Math.round(b.debt * b.rate), aid: Math.round(b.aid),
  };
  const tight = b.crunch > 0;
  const gap = gapOf(last);
  const income = last.taxes + last.rail;
  Object.assign(b, { last, rail: 0, aid: 0, crunch: 0 });
  b.debt = Math.max(0, Math.round(b.debt - gap));
  if (gap >= -0.01 * income) {
    b.short = 0;
    // Money over what it means to pay off comes back to the taxpayers.
    if (gap > b.debt * SINKING + 0.03 * income) b.levy = Math.max(b.usual * 0.5, b.levy * 0.96);
    return;
  }
  b.short += 1;
  b.levy = Math.min(b.usual * LEVY_MAX, b.levy * LEVY_STEP);
  const strain = strainIn(state, st);
  if (!broke && strain >= 0.85 && b.short >= 3 && rng.chance(tight ? 0.5 : 0.2)) {
    goBroke(state, st, 48 + Math.floor(rng.next() * 48));
    news.push({ pop: 'panic', kind: 'event', text: `${st} cannot pay the interest on ${coin(Math.round(b.debt / 1e5) * 1e5)} of debt, and stops. The bondholders name a committee. New railroads there get no aid until the state has settled.` });
    return;
  }
  if (b.short >= 2 && state.aidActs?.[st]) {
    delete state.aidActs[st];
    news.push({ kind: 'politics', text: `${st} has run short two years together, and its legislature repeals the railroad aid act. New lines there will have to find their money without the state.` });
  }
  if (!yours) return;
  const short = coin(Math.round(-gap / 1e4) * 1e4);
  // A man the state already owes is not the one to tax.
  const asks = lentBy(state, st) < -gap && !hasLaw(state, st, 'railTax') && rng.chance(0.5 + 0.4 * strain) && treasurersBill(state, st, 0.1 + strain * 0.25);
  if (asks) news.push({ kind: 'politics', text: `${st} spent ${short} more than it took in. The treasurer says the railroads can spare it, and a tax on their earnings goes before the legislature. It comes to a vote in 6 months.` });
  else if (b.short === 1) news.push({ kind: 'politics', text: `${st} spent ${short} more than it took in this year. The levy goes up, and the taxpayers ask what the railroads pay.` });
}

/** The states' months: the old defaults on the Railroad Fever map, settlements, and the books each December. Rolls its own dice. Mutates the state. */
export function budgetsMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.legislatures) return;
  const now = monthNo(state);
  if (isIndiana(state.scenarioId)) oldDefaults(state, news);
  for (const [st, until] of Object.entries(state.broke ?? {})) {
    if (now < until) continue;
    delete state.broke![st];
    const b = state.budgets?.[st];
    if (b) {
      b.debt = Math.round(b.debt * SETTLES);
      b.rate = SETTLED_RATE;
      b.short = 0;
      // The bondholders are to be paid again, and the taxpayers find the money.
      b.levy = Math.min(b.usual * LEVY_MAX * 1.2, b.levy + (b.debt * b.rate) / Math.max(1, state.taxRolls?.at(-1)?.states[st] ?? 1));
      b.usual = Math.max(b.usual, b.levy);
    }
    news.push({ kind: 'politics', text: `${st} settles with its bondholders and pays interest again. ${b ? `They give up a third of what they were owed and take ${SETTLED_RATE * 100}%.` : 'Its credit is poor, but it has some.'}` });
  }
  if (state.broke && !Object.keys(state.broke).length) delete state.broke;
  // The crowns of Europe and Japan sent their provinces no such bills, and paid what they owed.
  if (!hasBlocs(state) || nationOf(state.scenarioId) !== 'us' || !state.taxRolls?.length) return;
  if (!state.budgets) openBudgets(state);
  const mine = state.month === 12 ? playerStates(state) : new Set<string>();
  const rng = new Rng(((state.seed ?? 0) ^ Math.imul(now, 2246822519)) >>> 0);
  for (const [st, b] of Object.entries(state.budgets!)) {
    if (state.creditCrunch > 0) b.crunch += 1;
    if (state.month === 12) closeYear(state, st, b, rng, news, mine.has(st));
  }
}

/** The defaults of 1841 and 1842 on this map, and when each state paid again. Pennsylvania's, of August 1842, is off it. */
export const OLD_DEFAULTS: { st: string; at: [number, number]; until: [number, number]; text?: string }[] = [
  // Its own news comes with the event (eventsIndiana.ts).
  { st: 'Indiana', at: [1841, 7], until: [1847, 1] },
  { st: 'Michigan', at: [1841, 7], until: [1846, 1], text: 'Michigan stops paying. The state sold five millions of bonds for its railroads and canals to a bank that failed before it had paid for them, and says it will not answer for the ones it never had the money for.' },
  { st: 'Illinois', at: [1842, 1], until: [1846, 7], text: 'Illinois stops paying. The state owes for a canal that is half dug and for railroads that begin and end in the prairie, and its bonds go at eighteen cents on the dollar.' },
];
/** Odds each state stops paying in a game where history is left to chance. */
export const OLD_DEFAULT_ODDS = 0.6;

function hash(...parts: (string | number)[]): number {
  let x = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

function oldDefaults(state: RailGameState, news: RailNews[]): void {
  const at = calendarNow(state);
  if (at > monthAt(1843, 12)) return;
  const history = historyOn(state);
  for (const d of OLD_DEFAULTS) {
    if (!LEGISLATURES[d.st] || d.st === CONGRESS) continue;
    const due = monthAt(...d.at);
    if (history) {
      if (at !== due) continue;
      goBroke(state, d.st, monthAt(...d.until) - due);
      if (d.text) news.push({ kind: 'event', text: d.text });
      continue;
    }
    // Left to chance, it may come any month from 1841 to 1843, or never.
    if (hash(state.seed, d.st, 'default') >= OLD_DEFAULT_ODDS || at !== monthAt(1841, 1) + Math.floor(hash(state.seed, d.st, 'when') * 36)) continue;
    goBroke(state, d.st, 36 + Math.floor(hash(state.seed, d.st, 'until') * 48));
    if (d.st === 'Indiana' && !state.defaulted?.includes(d.st)) (state.defaulted ??= []).push(d.st);
    news.push({ pop: 'panic', kind: 'event', text: `${d.st} cannot pay the interest on the bonds it sold for canals and railroads, and stops. No one will lend to the state, and it will help no road until it has settled.` });
  }
}
