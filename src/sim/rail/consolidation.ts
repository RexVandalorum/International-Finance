import { PLAYER } from './control';
import { ALL_STOCK, absorb } from './merger';
import { cur } from './money';
import type { MonthResult } from './operations';
import { canManage, getRailScenario, parOf, rescaleHolding, worldOf, type RailGameState, type RailNews } from './railGame';
import type { Consolidation } from './types';

// Consolidations on the calendar of history. In 1853 the legislature let the
// roads from Albany to Buffalo join into the New York Central. Each share of
// each company came in at par for a share of the Central, and on top of it
// the holders were paid a premium in Central bonds: fifty-five dollars on
// every hundred for the rich Utica and Schenectady, nothing for the city of
// Troy's road that never paid. Nobody put a dollar in for those bonds, and
// the Central paid interest on them for thirty years. In 1869 Vanderbilt
// joined the Central to his Hudson River road the same way, with the premium
// paid in new stock.
//
// A road you run does not have to come in. Every other member does.

/** The consolidations this game's scenario has, with their dates moved to the game's calendar. */
export function consolidationsOf(state: Pick<RailGameState, 'scenarioId' | 'sandbox'>): Consolidation[] {
  const shift = state.sandbox?.shift ?? 0;
  return (getRailScenario(state.scenarioId).consolidations ?? []).map((c) => (shift ? {
    ...c, year: c.year + shift, ...(c.announce ? { announce: { ...c.announce, year: c.announce.year + shift } } : {}),
  } : c));
}

/** Whether the joining is still to come: it has not happened or failed, and its day is not past. */
export function pending(state: RailGameState, c: Consolidation): boolean {
  return !state.events.includes(eventId(c)) && state.year * 12 + state.month <= c.year * 12 + c.month;
}

const eventId = (c: Consolidation) => `consolidation:${c.id}`;

/** Whether you have kept this road of yours out of the joining. */
export function staysOut(state: RailGameState, c: Consolidation, railroad: string): boolean {
  return !!state.stayOut?.[c.id]?.includes(railroad);
}

/** The joining a road is down for, still to come, if any. */
export function comingFor(state: RailGameState, railroad: string): { consolidation: Consolidation; premium: number } | null {
  for (const c of consolidationsOf(state)) {
    if (!pending(state, c)) continue;
    const m = c.members.find((x) => x.railroad === railroad);
    if (m) return { consolidation: c, premium: m.premium };
  }
  return null;
}

/** Keep a road you run out of a joining to come, or put it back in. Mutates the state. */
export function setStayOut(state: RailGameState, id: string, railroad: string, out: boolean): boolean {
  const c = consolidationsOf(state).find((x) => x.id === id);
  if (!c || !pending(state, c) || !c.members.some((m) => m.railroad === railroad) || !canManage(state, railroad)) return false;
  const now = (state.stayOut?.[id] ?? []).filter((r) => r !== railroad);
  state.stayOut = { ...state.stayOut, [id]: out ? [...now, railroad] : now };
  return true;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const money = (n: number) => `${cur()}${Math.round(n).toLocaleString('en-US')}`;

/** The month's consolidations: the terms when they are published, and the joining on its day. Mutates the state. */
export function consolidationsMonth(state: RailGameState, news: RailNews[]): void {
  for (const c of consolidationsOf(state)) {
    if (c.announce && c.announce.year === state.year && c.announce.month === state.month) announce(state, c, news);
    if (c.year === state.year && c.month === state.month && !state.events.includes(eventId(c))) {
      state.events.push(eventId(c));
      consolidate(state, c, news);
    }
  }
}

function announce(state: RailGameState, c: Consolidation, news: RailNews[]): void {
  const { network } = worldOf(state);
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const terms = c.members.filter((m) => state.companies[m.railroad]).map((m) => `the ${name(m.railroad)} ${m.premium ? `${pct(m.premium)}` : 'nothing'}`);
  const mine = c.members.filter((m) => state.companies[m.railroad]?.controller === PLAYER).map((m) => name(m.railroad));
  const held = c.members.filter((m) => (state.holdings[m.railroad] ?? 0) > 0).map((m) => name(m.railroad));
  news.push({
    kind: 'politics',
    text: `${c.announce!.text} The premiums are ${terms.join(', ')}. The roads join in ${monthName(c.month)}.${mine.length ? ` You run the ${mine.join(' and the ')}, and it comes in unless you keep it out.` : ''}${held.length && !mine.length ? ` You hold shares in the ${held.join(' and the ')}.` : ''}`,
  });
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (m: number) => MONTHS[m - 1]!;

/** Add one road's monthly results into another's, month by month, so the joined road has a year's record to be judged on. */
function addResults(into: MonthResult[], from: MonthResult[]): void {
  for (const r of from) {
    const same = into.find((x) => x.year === r.year && x.month === r.month);
    if (!same) continue;
    for (const k of Object.keys(r.revenue) as (keyof MonthResult['revenue'])[]) same.revenue[k] = (same.revenue[k] ?? 0) + (r.revenue[k] ?? 0);
    same.gross += r.gross;
    same.runningCost += r.runningCost;
    same.upkeep += r.upkeep;
    same.expenses += r.expenses;
    same.interest += r.interest;
    same.net += r.net;
    same.tonMiles += r.tonMiles;
    same.passengerMiles += r.passengerMiles;
  }
}

/** Join the members into the survivor. Mutates the state. */
export function consolidate(state: RailGameState, c: Consolidation, news: RailNews[]): void {
  const { network } = worldOf(state);
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const here = c.members.filter((m) => state.companies[m.railroad]);
  const out = here.filter((m) => staysOut(state, c, m.railroad) && state.companies[m.railroad]!.controller === PLAYER);
  let joining = here.filter((m) => !out.includes(m));
  const core0 = joining.find((m) => m.railroad === c.into) ?? joining[0];
  if (core0) joining = joining.filter((m) => network.railroads.get(m.railroad)?.gauge === network.railroads.get(core0.railroad)?.gauge);
  if (c.sameController) {
    const who = new Set(joining.map((m) => state.companies[m.railroad]!.controller));
    if (who.size > 1 || who.has('board')) {
      news.push({ kind: 'control', text: `There is talk of joining the ${here.map((m) => name(m.railroad)).join(' and the ')} into one company, the ${c.name}. It comes to nothing, since no one man holds them all.` });
      return;
    }
  }
  if (!core0 || joining.length < 2) {
    news.push({ kind: 'control', text: `The ${c.name} is never formed, as ${out.length ? `with your ${out.map((m) => name(m.railroad)).join(' and ')} kept out, ` : ''}too few of the roads will come in.` });
    return;
  }
  const coreId = core0.railroad;
  const core = state.companies[coreId]!;
  const corePar = parOf(core);
  const isBaron = (who: string) => state.baronCash[who] !== undefined;
  let premiumTotal = 0;
  let toYou = 0;

  // The premium first, on each member's own shares.
  for (const m of joining) {
    const co = state.companies[m.railroad]!;
    if (m.premium <= 0) continue;
    if (c.premiumIn === 'bonds') {
      const each = parOf(co) * m.premium;
      premiumTotal += co.shares * each;
      const mine = (state.holdings[m.railroad] ?? 0) * each;
      state.cash += mine;
      toYou += mine;
      for (const [who, n] of Object.entries(co.stakes)) if (isBaron(who)) state.baronCash[who] = (state.baronCash[who] ?? 0) + n * each;
    } else {
      // Scrip: more shares for every share, and the price per share falls to match.
      const k = 1 + m.premium;
      premiumTotal += co.shares * parOf(co) * m.premium;
      co.shares = Math.round(co.shares * k);
      if (state.holdings[m.railroad]) state.holdings[m.railroad] = Math.round(state.holdings[m.railroad]! * k);
      for (const who of Object.keys(co.stakes)) co.stakes[who] = Math.round(co.stakes[who]! * k);
      const sh = state.shell;
      if (sh?.stock?.[m.railroad]) sh.stock[m.railroad] = Math.round(sh.stock[m.railroad]! * k);
      rescaleHolding(state, m.railroad, k);
      co.price = Math.round((co.price / k) * 8) / 8;
      co.priceHistory = co.priceHistory.map((p) => Math.round((p / k) * 8) / 8);
      co.dividend /= k;
    }
  }
  if (c.premiumIn === 'bonds' && premiumTotal > 0) {
    core.bonds += Math.round(premiumTotal);
    core.bondInterest += premiumTotal * (c.bondRate ?? 0.06);
  }

  // Then the roads themselves, a share of the survivor for every share at par.
  for (const m of joining) {
    if (m.railroad === coreId) continue;
    const co = state.companies[m.railroad]!;
    addResults(core.results, co.results);
    absorb(state, coreId, m.railroad, ALL_STOCK, [], undefined, parOf(co) / corePar);
  }
  state.renamed = { ...state.renamed, [coreId]: { name: c.name, short: c.short } };

  const others = joining.filter((m) => m.railroad !== coreId).map((m) => name(m.railroad));
  news.push({
    kind: 'control',
    railroad: coreId,
    text: `${c.text} The ${name(coreId)} carries on under the new name, with the ${others.join(', the ')}.${c.paper ? ` ${c.paper}` : ''} ${c.premiumIn === 'bonds' ? `Premiums of ${money(premiumTotal)} are paid in its ${pct(c.bondRate ?? 0.06)} bonds` : premiumTotal > 0 ? `Scrip of ${money(premiumTotal)} is handed out` : 'Old shares are changed for new'}.${toYou > 0 ? ` Your share of the premium bonds sells for ${money(toYou)}.` : ''}${out.length ? ` Your ${out.map((m) => name(m.railroad)).join(' and ')} stays out.` : ''}`,
  });
}
