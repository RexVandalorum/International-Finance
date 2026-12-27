import type { RailGameState, RailNews } from './railGame';
import type { Executive } from './executives';
import type { Network } from './network';
import { monthIndex } from './industry';
import {
  callable, classesFor, estimateLineYear, fleetValue, KIND_SPECS, LINE_BOND_SHARE, lineBondRate, lineDebt, linesOf, orderVessel, planLine,
  sellVessel, vesselCost, vesselValue, VESSELS, type ShippingLine, type Vessel, type VesselClass,
} from './shipping';
import { coin } from './money';

// A shipping line's officers run it as a going concern, unless you keep the
// running in your own hands. Twice a year, each line at its own months:
//
// - The president looks over the ports. He puts in at a better port, drops a
//   port that does not pay its way, or (an able man) trades one for another,
//   when the change is worth enough to bother the agents with.
// - The treasurer, with the marine superintendent's word that the boats run
//   full, orders another boat when it would earn its keep, paid from the
//   treasury and, if that is short, from fleet bonds while there is room on
//   the fleet. With boats running light, he sells the oldest.
//
// An empty office makes none of these calls. Everything is reckoned on a
// single open-water month, so a review costs a few dozen plans a line.

/** Months between a line's reviews. */
export const REVIEW_MONTHS = 6;
/** A plan month with every water open. */
const OPEN_MONTH = 6;
/** A route change must add this share of the line's monthly takings, and this much at the least (before the price level). */
const ROUTE_GAIN = 0.04;
const ROUTE_FLOOR = 150;
/** The president trades ports one for another only when this able. */
const SWAP_SKILL = 0.55;
/** Recent load above which the boats are full enough to want another, and under which they run light. */
const FULL_LOAD = 0.75;
const LIGHT_LOAD = 0.35;
/** Months of working costs the treasurer keeps in hand before buying. */
const RESERVE_MONTHS = 3;
/** Bond terms the officers sell. */
const BOND_YEARS = 10;

const money = (n: number) => `${coin(Math.abs(n))}`;

/** Whether this line's officers make its calls: yours alone if you keep the running. */
export const officersRun = (l: Pick<ShippingLine, 'keepHand'>) => !l.keepHand;

/** Whether this is the line's month for its review. */
export const reviewDue = (l: Pick<ShippingLine, 'id' | 'founded'>, year: number, month: number) =>
  (month + l.id) % REVIEW_MONTHS === 0 && monthIndex(year, month) - monthIndex(l.founded[0], l.founded[1]) >= REVIEW_MONTHS;

function note(state: RailGameState, l: ShippingLine, news: RailNews[], text: string): void {
  (l.log ??= []).push({ year: state.year, month: state.month, text });
  if (l.log.length > 30) l.log.splice(0, l.log.length - 30);
  news.push({ kind: 'personal', tab: 'industry', text: `${l.name} — ${text}` });
}

/** The route the president would choose: the best single change to the ports, or null to keep them. */
export function routeChange(state: RailGameState, network: Network, l: ShippingLine): string[] | null {
  const e = l.officers?.president;
  if (!e || l.kind === 'ferry') return null;
  const max = KIND_SPECS[l.kind].maxCalls;
  const net = (calls: string[]) => planLine(state, network, { ...l, calls }, OPEN_MONTH).net;
  const base = planLine(state, network, l, OPEN_MONTH);
  const options = callable(state, network, l.kind, l.home).filter((c) => !l.calls.includes(c));
  const tries: string[][] = [];
  if (l.calls.length < max) for (const c of options) tries.push([...l.calls, c]);
  if (l.calls.length > 1) for (const c of l.calls) tries.push(l.calls.filter((x) => x !== c));
  if (e.skill >= SWAP_SKILL) for (const out of l.calls) for (const c of options) tries.push(l.calls.map((x) => (x === out ? c : x)));
  let best: string[] | null = null;
  let bestNet = base.net + Math.max(ROUTE_FLOOR * state.costLevel, Math.abs(base.revenue) * ROUTE_GAIN);
  for (const t of tries) {
    const n = net(t);
    if (n > bestNet) { bestNet = n; best = t; }
  }
  return best;
}

/** The boat the treasurer would order, and what of its cost he would borrow, or null. A line other men run has a man of its own for it. */
export function fleetOrder(state: RailGameState, network: Network, l: ShippingLine, e: Pick<Executive, 'skill'> | undefined = l.officers?.treasurer): { cls: VesselClass; cost: number; borrow: number; gain: number } | null {
  if (!e || l.fleet.some((v) => v.building)) return null;
  const open = l.books.slice(-REVIEW_MONTHS).filter((b) => b.revenue > 0);
  if (!open.length || open.reduce((s, b) => s + b.load, 0) / open.length < FULL_LOAD) return null;
  const now = monthIndex(state.year, state.month);
  const base = estimateLineYear(state, network, l).net;
  const monthly = open.reduce((s, b) => s + b.revenue - b.net, 0) / open.length;
  const spare = Math.max(0, l.treasury - RESERVE_MONTHS * Math.max(0, monthly));
  // A cautious treasurer asks more of a boat; an able one sees a good one sooner.
  const hurdle = 0.2 - 0.1 * e.skill;
  let best: { cls: VesselClass; cost: number; borrow: number; gain: number } | null = null;
  let bestReturn = hurdle;
  for (const cls of classesFor(l.kind, state.year)) {
    const cost = vesselCost(state, cls);
    const borrow = Math.max(0, Math.ceil((cost - spare) / 1000) * 1000);
    if (borrow > 0) {
      const room = Math.floor(((fleetValue(l, now) + cost) * LINE_BOND_SHARE - lineDebt(l)) / 1000) * 1000;
      if (borrow > room) continue;
    }
    const boat: Vessel = { id: -1, cls, name: '', built: now, cost };
    const gain = estimateLineYear(state, network, { ...l, fleet: [...l.fleet, boat] }).net - base - borrow * lineBondRate(state, l);
    const r = gain / cost;
    if (r > bestReturn) { bestReturn = r; best = { cls, cost, borrow, gain }; }
  }
  return best;
}

/** The boat the treasurer would sell from a fleet running light, or null. */
export function fleetSale(state: RailGameState, network: Network, l: ShippingLine): Vessel | null {
  if (!l.officers?.treasurer) return null;
  const boats = l.fleet.filter((v) => !v.building);
  if (boats.length < 2) return null;
  const open = l.books.slice(-REVIEW_MONTHS).filter((b) => b.revenue > 0);
  if (!open.length || open.reduce((s, b) => s + b.load, 0) / open.length > LIGHT_LOAD) return null;
  const oldest = [...boats].sort((a, b) => a.built - b.built)[0]!;
  const now = monthIndex(state.year, state.month);
  const without = estimateLineYear(state, network, { ...l, fleet: l.fleet.filter((v) => v !== oldest) }).net;
  // Sold, the boat's money earns nothing on the treasury, but its upkeep and crew are saved.
  return without > estimateLineYear(state, network, l).net + vesselValue(oldest, now) * 0.02 ? oldest : null;
}

/** Sell fleet bonds for a boat. Mutates the line. */
export function borrowOnFleet(state: RailGameState, l: ShippingLine, amount: number, rate: number): void {
  const bonds = (l.bonds ??= []);
  bonds.push({ id: bonds.reduce((m, b) => Math.max(m, b.id), 0) + 1, amount, rate, due: monthIndex(state.year, state.month) + BOND_YEARS * 12, issued: [state.year, state.month] });
  l.treasury += amount;
}

/** The officers' half-yearly review of each line they run. */
export function lineOfficersMonth(state: RailGameState, network: Network, news: RailNews[]): void {
  for (const l of linesOf(state)) {
    if (!officersRun(l) || !reviewDue(l, state.year, state.month)) continue;
    const name = (id: string) => network.cities.get(id)?.name ?? id.replace(/^abroad:/, '').replace(/-/g, ' ');
    const route = routeChange(state, network, l);
    if (route) {
      const added = route.filter((c) => !l.calls.includes(c)).map(name);
      const dropped = l.calls.filter((c) => !route.includes(c)).map(name);
      l.calls = route;
      note(state, l, news, `The president ${[added.length ? `puts in at ${added.join(' and ')}` : '', dropped.length ? `drops ${dropped.join(' and ')}` : ''].filter(Boolean).join(' and ')}.`);
    }
    const order = fleetOrder(state, network, l);
    if (order) {
      const rate = lineBondRate(state, l);
      if (order.borrow > 0) borrowOnFleet(state, l, order.borrow, rate);
      if (orderVessel(state, l.id, order.cls, network)) {
        note(state, l, news, `The treasurer orders a ${VESSELS[order.cls].label.toLowerCase()} for ${money(order.cost)}${order.borrow > 0 ? `, selling ${money(order.borrow)} of fleet bonds at ${(rate * 100).toFixed(1)}%` : ''}, as the boats run full.`);
      }
      continue;
    }
    const sale = fleetSale(state, network, l);
    if (sale && sellVessel(state, l.id, sale.id)) note(state, l, news, `The treasurer sells the ${sale.name}, as the boats run light.`);
  }
}
