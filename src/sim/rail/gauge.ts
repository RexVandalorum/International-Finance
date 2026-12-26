import { contractorById, CONTRACTOR_CREDIT, SHELL_MARKUPS, termsFactor, type ContractTerms, type PayMix } from './building';
import { isBritain, isInterest, isJapan, isSouth, onEra, isGermany, stageOf } from './era';
import { worldMap } from './worldMaps';
import { gaugeDayAhead, southernPerMile } from './gaugeDay';
import { routeMiles } from './network';
import { billDue, billingOf, opensNow, type Billing } from './constructionAccrual';
import { canManage, cashDue, payContract, receivershipLimit, worldOf, type RailGameState, type RailNews } from './railGame';
import { shellActive } from './shell';
import type { Gauge } from './types';
import { coin } from './money';

// Changing gauge: new ties where the rail moves, every car and engine
// trucked or rebuilt, and on the day itself the whole road shifts one rail.
// After it, the road swaps cars with every line of the new gauge.

export const REGAUGE_PER_MILE = 3_000;
export const REGAUGE_MONTHS = 6;

// Britain's companies had a third way: lay another rail inside the broad pair,
// and take trains of both kinds. It is cheaper than changing over and does not
// need new engines, but there are three rails to keep up. After 1866 the broad
// gauge companies were alone with their wagons, and every year cost them more.

/** What a British company pays a mile to change over, stock and all. */
export const BRITISH_REGAUGE_PER_MILE = 1_500;
/** Laying a third rail, and taking one up again, against a whole change. */
export const THIRD_RAIL = 0.55;
export const LIFT_RAIL = 0.3;
/** What three rails add to the upkeep. */
export const MIXED_UPKEEP = 1.05;
/** What the broad gauge adds each year from this one on, and at the most. */
export const BROAD_COSTS_FROM = 1866;
export const BROAD_COSTS = 0.01;
export const BROAD_COSTS_MOST = 1.3;

/** What a company's gauge does to its upkeep. */
export function gaugeUpkeep(state: Pick<RailGameState, 'scenarioId' | 'year' | 'sandbox'>, gauge: Gauge | undefined): number {
  if (!isInterest(state.scenarioId) || !gauge || gauge === 'standard') return 1;
  if (gauge === 'mixed') return MIXED_UPKEEP;
  return Math.min(BROAD_COSTS_MOST, 1 + BROAD_COSTS * Math.max(0, state.year - (state.sandbox?.shift ?? 0) - BROAD_COSTS_FROM));
}

/** The gauges a road could run on: three rails only where the third was ever laid. */
export const gaugesFor = (scenarioId: string): Gauge[] => (isInterest(scenarioId) ? ['standard', 'mixed', 'broad'] : isJapan(scenarioId) ? ['standard', 'broad'] : ['standard', 'broad', 'provincial']);

export interface Regauge {
  id: string;
  railroad: string;
  gauge: Gauge;
  cost: number;
  spent: number;
  /** Your own construction company holds the contract, at this markup. */
  markup?: string;
  /** Who holds the contract: local men when missing, or your company when there is a markup. */
  contractor?: string;
  /** How it is paid; cash when missing. */
  mix?: PayMix;
  /** What a day's bill leaves over for the next, in dollars and in new stock. */
  workCarry?: number;
  stockCarry?: number;
  stalled?: boolean;
  /** Let for the day the whole South changes, at its price, and whether it is paid for and waiting. */
  shared?: boolean;
  ready?: boolean;
}

/** The terms a change of gauge runs on, reading older saves. */
export function regaugeTerms(r: Regauge): ContractTerms {
  return { contractor: r.contractor ?? (r.markup ? 'shell' : 'local'), ...(r.markup ? { markup: r.markup } : {}), ...(r.mix ? { mix: r.mix } : {}) };
}

/** Months the change takes with this contractor: a fast gang prepares the road sooner. */
export function regaugeMonths(contractor: string | undefined): number {
  return Math.max(3, Math.round(REGAUGE_MONTHS / contractorById(contractor).pace));
}

export const GAUGE_NAME: Record<Gauge, string> = { standard: 'standard gauge', broad: 'the six-foot gauge', provincial: 'the Canadian gauge', mixed: 'the mixed gauge' };
// In Britain the broad gauge is Mr. Brunel's seven feet, and the standard is the narrow gauge of the north.
onEra((id) => Object.assign(GAUGE_NAME, isJapan(id) && stageOf() >= 2 ? { standard: 'the three foot six gauge', broad: 'the wide gauge', provincial: 'the light gauge' } : worldMap(id) ? { standard: worldMap(id)!.gauge.standard, broad: worldMap(id)!.gauge.broad } : isBritain(id) ? { standard: 'the narrow gauge', broad: 'the broad gauge' } : isSouth(id) ? { standard: 'standard gauge', broad: 'the five-foot gauge' } : isGermany(id) ? { standard: 'standard gauge', broad: 'the Baden gauge' } : { standard: 'standard gauge', broad: 'the six-foot gauge' }));

/** A road's gauge now, after any change. */
export function gaugeOf(state: RailGameState, railroad: string): Gauge | undefined {
  return worldOf(state).network.railroads.get(railroad)?.gauge;
}

/** What it costs to change the whole road over, before any markup. */
export function regaugeQuote(state: RailGameState, railroad: string, to?: Gauge): number {
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr) return 0;
  if (isInterest(state.scenarioId)) return Math.round((routeMiles(rr) * BRITISH_REGAUGE_PER_MILE * (to === 'mixed' ? THIRD_RAIL : rr.gauge === 'mixed' ? LIFT_RAIL : 1) * state.costLevel) / 1000) * 1000;
  return Math.round((routeMiles(rr) * (rr.gauge === 'broad' ? southernPerMile(state, railroad) ?? REGAUGE_PER_MILE : REGAUGE_PER_MILE) * state.costLevel) / 1000) * 1000;
}

export function regaugeProblem(state: RailGameState, railroad: string, gauge: Gauge, markup?: string): string | null {
  if (!canManage(state, railroad)) return 'You do not run this road.';
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr || !gaugesFor(state.scenarioId).includes(gauge)) return 'No such gauge.';
  if (rr.gauge === gauge) return `Already ${GAUGE_NAME[gauge]}.`;
  if (!rr.segments.length) return 'There is no track to change.';
  if (state.regauges?.some((r) => r.railroad === railroad)) return 'The change is already under way.';
  if (markup !== undefined && (!shellActive(state) || !(markup in SHELL_MARKUPS))) return 'Your construction company cannot take the contract.';
  return null;
}

/** Let the contract. Mutates the state; the caller checks regaugeProblem first. Older callers pass only your company's markup. */
export function orderRegauge(state: RailGameState, railroad: string, gauge: Gauge, terms: ContractTerms | string | undefined, news: RailNews[]): void {
  const t: ContractTerms = typeof terms === 'object' ? terms : terms ? { contractor: 'shell', markup: terms } : { contractor: 'local' };
  const cost = Math.round((regaugeQuote(state, railroad, gauge) * termsFactor(t)) / 1000) * 1000;
  (state.regauges ??= []).push({
    id: `g${state.nextId++}`, railroad, gauge, cost, spent: 0,
    ...(t.contractor === 'shell' ? { markup: t.markup } : t.contractor !== 'local' ? { contractor: t.contractor } : {}),
    ...(t.mix ? { mix: t.mix } : {}),
    ...(gaugeDayAhead(state) && gauge === 'standard' ? { shared: true } : {}),
  });
  const rr = worldOf(state).network.railroads.get(railroad)!;
  if (gauge === 'mixed') {
    news.push({ kind: 'building', railroad, text: `The ${rr.short} lets contracts to lay a third rail for ${coin(cost)}. It will take trains of both gauges in ${regaugeMonths(t.contractor)} months.` });
    return;
  }
  news.push({ kind: 'building', text: `The ${rr.short} lets contracts to change over to ${GAUGE_NAME[gauge]} for ${coin(cost)}, with ${regaugeMonths(t.contractor)} months of preparation before the day the rails are moved.` });
}

/** Preparation for the change, billed by the month or by the day. When it is paid for, the road changes over at the month's end. Mutates the state. */
export function regaugeMonth(state: RailGameState, news: RailNews[], billing: Billing = billingOf(state)): void {
  if (!state.regauges?.length) return;
  const { network } = worldOf(state);
  const keep: Regauge[] = [];
  for (const r of state.regauges) {
    const c = state.companies[r.railroad];
    const rr = network.railroads.get(r.railroad);
    if (!c || !rr) continue;
    // Under a receiver the work stands as it is until the road is reorganised.
    if (c.receivership > 0) {
      keep.push(r);
      continue;
    }
    if (c.controller !== 'player') {
      news.push({ kind: 'building', text: `The ${rr.short} gives up its change of gauge. The new management has no use for it.` });
      continue;
    }
    const terms = regaugeTerms(r);
    const { spend, carry } = billDue(r, Math.ceil(r.cost / regaugeMonths(terms.contractor)), billing);
    const cash = cashDue(terms, spend, state, r.railroad);
    if (cash > 0 && cash - c.treasury > receivershipLimit(c) * CONTRACTOR_CREDIT) {
      if (!r.stalled) news.push({ kind: 'building', text: `Work stops on the ${rr.short}'s change of gauge. The contractors want paying.` });
      r.stalled = true;
      keep.push(r);
      continue;
    }
    if (billing !== 'close') {
      r.stalled = false;
      r.spent += spend;
      r.workCarry = carry;
      payContract(state, r.railroad, terms, spend, true, billing === 'month' ? undefined : r);
      c.invested += spend;
    }
    if (r.spent >= r.cost && opensNow(billing)) {
      // A contract let for the common day waits for it, paid and ready (gaugeDay.ts).
      if (r.shared && gaugeDayAhead(state)) {
        if (!r.ready) news.push({ kind: 'building', railroad: r.railroad, text: `Every spike on the ${rr.short} is ready to draw, and its cars and engines are fitted. It waits for the day the South changes together.` });
        r.ready = true;
        keep.push(r);
        continue;
      }
      const lifted = rr.gauge === 'mixed';
      state.gauges = { ...state.gauges, [r.railroad]: r.gauge };
      if (r.gauge === 'mixed') news.push({ kind: 'building', railroad: r.railroad, text: `The third rail is down all along the ${rr.short}, and trains of either gauge can use it. The points are a puzzle, and the platelayers want more money.` });
      else if (lifted) news.push({ kind: 'building', railroad: r.railroad, text: `The third rail is taken up on the ${rr.short}. The road runs on ${GAUGE_NAME[r.gauge]} and nothing else.` });
      else news.push({ kind: 'building', text: `Gangs all along the ${rr.short} move one rail in a single day. The road now runs on ${GAUGE_NAME[r.gauge]}, and its cars go through to every line of that gauge.` });
    } else keep.push(r);
  }
  state.regauges = keep;
}
