import type { BondIssue } from './banks';
import { DEFAULT_SPEC, survey } from './building';
import { isIndiana } from './era';
import { cur } from './money';
import { buildPrice } from './prices';
import { canManage, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// Railroad Fever's route bonus bills. The Indiana legislature has passed five
// acts that lend state credit to whichever company will build a particular
// line: the roads the capital and the lake shore have wanted since the
// Internal Improvement Act went broke. A road you run may claim one. The state
// lends it, free of interest, 60% of what a direct line between the two towns
// costs to build: a third when the claim is filed, a third when the road opens
// its next stretch of track, and the last third when it reaches the far end.
// The whole loan falls due twenty years after the claim. A road that has not
// reached the far end by the bill's deadline forfeits what it has not been
// paid and must give back at once what it has.

export interface RouteBill {
  id: string;
  /** The two towns, by id; the road must join them on its own track. */
  from: string;
  to: string;
  /** Months after the claim to reach the far end. */
  months: number;
}

export const ROUTE_BILLS: RouteBill[] = [
  { id: 'lawrenceburg-indianapolis', from: 'lawrenceburg', to: 'indianapolis', months: 36 },
  { id: 'jeffersonville-indianapolis', from: 'jeffersonville', to: 'indianapolis', months: 36 },
  { id: 'terre-haute-indianapolis', from: 'terre-haute', to: 'indianapolis', months: 36 },
  { id: 'lafayette-michigan-city', from: 'lafayette', to: 'michigan-city', months: 36 },
  { id: 'new-albany-lafayette', from: 'new-albany', to: 'lafayette', months: 60 },
];

/** The state's share of a direct line's cost. */
export const ROUTE_BONUS_SHARE = 0.6;
/** Paid in this many parts. */
export const ROUTE_INSTALLMENTS = 3;
/** Years until the state wants its money back. */
export const ROUTE_REPAY_YEARS = 20;
/** The lender's name and id in a road's bond ledger. */
export const ROUTE_LENDER = 'state-aid';
export const ROUTE_LENDER_NAME = 'State of Indiana';

/** A bill claimed by a road. */
export interface RouteClaim {
  railroad: string;
  /** Months since year 0 when it was claimed. */
  at: number;
  total: number;
  /** Installments paid so far, 1 to 3. */
  paid: number;
  /** New lines the road had opened when the claim was filed, to tell when it opens the next. */
  lines: number;
  /** 'building' until it reaches the far end; 'done' after, 'forfeit' when it missed the deadline. */
  status: 'building' | 'done' | 'forfeit';
}

const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const monthsOf = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;

export const routeBillById = (id: string) => ROUTE_BILLS.find((b) => b.id === id);

/** Whether the scenario has the bills at all. */
export const hasRouteBills = (state: Pick<RailGameState, 'scenarioId'>) => isIndiana(state.scenarioId);

/** The towns' names, "Lafayette to Michigan City". */
export function routeBillTitle(state: RailGameState, bill: RouteBill): string {
  const { network } = worldOf(state);
  return `${network.cities.get(bill.from)?.name ?? bill.from} to ${network.cities.get(bill.to)?.name ?? bill.to}`;
}

/** What the state would lend on this bill now: 60% of a direct line's cost, to the thousand. */
export function routeBonus(state: RailGameState, bill: RouteBill): number {
  const s = survey(worldOf(state).network, bill.from, bill.to, { ...DEFAULT_SPEC, stops: 'direct' }, state.year, buildPrice(state));
  return s ? Math.round((s.cost * ROUTE_BONUS_SHARE) / 1000) * 1000 : 0;
}

/** Whether a road's own track joins two towns. */
export function joins(state: RailGameState, railroad: string, from: string, to: string): boolean {
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr) return false;
  const next = new Map<string, string[]>();
  for (const s of rr.segments) {
    (next.get(s.from) ?? next.set(s.from, []).get(s.from)!).push(s.to);
    (next.get(s.to) ?? next.set(s.to, []).get(s.to)!).push(s.from);
  }
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const at = queue.shift()!;
    if (at === to) return true;
    for (const n of next.get(at) ?? []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  }
  return false;
}

/** The road whose own track already joins a bill's towns, if any: the state then has no reason to pay for the line. */
export function routeJoinedBy(state: RailGameState, bill: RouteBill): string | undefined {
  for (const id of worldOf(state).network.railroads.keys()) if (joins(state, id, bill.from, bill.to)) return id;
  return undefined;
}

/** The bills still open to a claim: not claimed, not withdrawn, and no road joining their towns yet. */
export function openRouteBills(state: RailGameState): RouteBill[] {
  if (!hasRouteBills(state)) return [];
  return ROUTE_BILLS.filter((b) => !state.routeBills?.[b.id] && !state.routeBillsWithdrawn?.includes(b.id) && !routeJoinedBy(state, b));
}

/** New lines a road has opened since the game began. */
const linesOpened = (state: RailGameState, railroad: string) => state.built.filter((b) => b.railroad === railroad).length;

/** Each installment, the last taking what rounding left. */
export function installment(total: number, k: number): number {
  const part = Math.round(total / ROUTE_INSTALLMENTS / 1000) * 1000;
  return k < ROUTE_INSTALLMENTS ? part : total - part * (ROUTE_INSTALLMENTS - 1);
}

/** Why this road can't claim this bill now, or null. */
export function routeClaimProblem(state: RailGameState, billId: string, railroad: string): string | null {
  if (!hasRouteBills(state)) return 'No such bill here.';
  const bill = routeBillById(billId);
  if (!bill) return 'No such bill.';
  if (state.routeBills?.[billId]) return 'Already claimed.';
  if (!canManage(state, railroad)) return 'Not a road you run.';
  if (state.routeBillsWithdrawn?.includes(billId) || routeJoinedBy(state, bill)) return 'Withdrawn: a road already joins them.';
  if (routeBonus(state, bill) <= 0) return 'No direct line can be surveyed.';
  return null;
}

/** The state's loan on the road's bond ledger, if it has one. */
function stateIssue(c: CompanyState, billId: string): BondIssue | undefined {
  return c.issues?.find((i) => i.bank === ROUTE_LENDER && i.lender === `${ROUTE_LENDER_NAME} (${billId})`);
}

/** Lend the road one installment, as interest-free bonds due twenty years from the claim. */
function lend(state: RailGameState, claim: RouteClaim, billId: string, amount: number): void {
  const c = state.companies[claim.railroad];
  if (!c || amount <= 0) return;
  c.treasury += amount;
  c.bonds += amount;
  const issue = stateIssue(c, billId);
  if (issue) issue.amount += amount;
  else (c.issues ??= []).push({ bank: ROUTE_LENDER, lender: `${ROUTE_LENDER_NAME} (${billId})`, amount, rate: 0, year: Math.floor(claim.at / 12) + ROUTE_REPAY_YEARS, month: (claim.at % 12) + 1, sinking: 0 });
  claim.paid += 1;
}

/** File the claim and pay the first third. Mutates the state; the caller checks routeClaimProblem first. */
export function claimRouteBill(state: RailGameState, billId: string, railroad: string, news: RailNews[]): void {
  const bill = routeBillById(billId)!;
  const total = routeBonus(state, bill);
  const claim: RouteClaim = { railroad, at: monthsOf(state), total, paid: 0, lines: linesOpened(state, railroad), status: 'building' };
  (state.routeBills ??= {})[billId] = claim;
  lend(state, claim, billId, installment(total, 1));
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({ kind: 'politics', railroad, text: `The ${short} claims the state's bonus for a line from ${routeBillTitle(state, bill)}: ${money(total)} lent free of interest, ${money(installment(total, 1))} now. It must reach ${worldOf(state).network.cities.get(bill.to)?.name} within ${bill.months / 12} years.` });
}

/** The months a claim has left before its deadline. */
export function monthsLeft(state: RailGameState, billId: string): number {
  const claim = state.routeBills?.[billId];
  const bill = routeBillById(billId);
  return claim && bill ? claim.at + bill.months - monthsOf(state) : 0;
}

/** What the road has had of the bill so far. */
export function received(claim: RouteClaim): number {
  let s = 0;
  for (let k = 1; k <= claim.paid; k++) s += installment(claim.total, k);
  return s;
}

/** A month of the route bills: installments for track opened and ends reached, forfeits for deadlines missed. Mutates the state. */
export function routeBillsMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasRouteBills(state)) return;
  const { network } = worldOf(state);
  // A bill nobody has claimed is withdrawn for good once any road joins its towns.
  for (const bill of ROUTE_BILLS) {
    if (state.routeBills?.[bill.id] || state.routeBillsWithdrawn?.includes(bill.id)) continue;
    const by = routeJoinedBy(state, bill);
    if (!by) continue;
    (state.routeBillsWithdrawn ??= []).push(bill.id);
    news.push({ kind: 'politics', text: `The ${network.railroads.get(by)?.short ?? by} now joins ${routeBillTitle(state, bill)}, and the legislature repeals the bonus for that line.` });
  }
  if (!state.routeBills) return;
  for (const [billId, claim] of Object.entries(state.routeBills)) {
    if (claim.status !== 'building') continue;
    const bill = routeBillById(billId);
    if (!bill) continue;
    // A road folded into another carries its bill with it.
    let id = claim.railroad;
    for (let k = 0; k < 10 && state.merged?.[id]; k++) id = state.merged[id]!;
    if (id !== claim.railroad) Object.assign(claim, { railroad: id, lines: linesOpened(state, id) });
    const c = state.companies[id];
    if (!c) continue;
    const short = network.railroads.get(id)?.short ?? id;
    const title = routeBillTitle(state, bill);
    const reached = joins(state, id, bill.from, bill.to);
    if (claim.paid < 2 && (reached || linesOpened(state, id) > claim.lines)) {
      lend(state, claim, billId, installment(claim.total, 2));
      news.push({ kind: 'politics', railroad: id, text: `The ${short} opens new track, and the state pays the second third of its ${title} bonus, ${money(installment(claim.total, 2))}.` });
    }
    if (reached) {
      lend(state, claim, billId, installment(claim.total, 3));
      claim.status = 'done';
      news.push({ kind: 'politics', railroad: id, text: `The ${short} joins ${title}. The state pays the last of its bonus, ${money(installment(claim.total, 3))}; the ${money(claim.total)} falls due in ${Math.floor(claim.at / 12) + ROUTE_REPAY_YEARS}.` });
      continue;
    }
    if (monthsOf(state) >= claim.at + bill.months) {
      // The terms are broken: nothing more is paid, and what was paid is called in at once.
      claim.status = 'forfeit';
      const issue = stateIssue(c, billId);
      const owed = issue?.amount ?? 0;
      if (issue && owed > 0) {
        c.treasury -= owed;
        c.bonds = Math.max(0, c.bonds - owed);
        c.constructionBonds = Math.min(c.constructionBonds, c.bonds);
        issue.amount = 0;
        c.issues = c.issues!.filter((i) => i.amount > 0);
      }
      news.push({ kind: 'politics', railroad: id, text: `The ${short} has not reached ${network.cities.get(bill.to)?.name} in time. The state cancels its ${title} bonus and calls in the ${money(owed)} already lent, out of the road's treasury.` });
    }
  }
}
