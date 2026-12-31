import type { Rng } from '../rng';
import { noteIllicit } from './illicit';
import { noteLoot } from './control';
import { citiesServed } from './network';
import { haulTaper, shipperShares, STEADY_COST, type RebateDeal, type RebateMonth } from './operations';
import { BASE_COST, BASE_RATE, shareRoutes, WATER_SHARE, type Rates, type RouteOption } from './traffic';
import type { Freight } from './types';
import { isBritain, inNation, isGermany, isJapan } from './era';
import { legalChance } from './difficulty';
import { pressTerms } from './agents';
import { trafficGrowth } from './growth';
import { passed } from './federal';
import { LEGISLATURES, GRANGER_CAP } from './politics';
import { inquiryChance, offence, stakesWeight, statesOf } from './legal';
import { worksOf, worksFreight, worksLabel, WORKS_SPECS } from './industry';
import { canManage, worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { companyOf, yourPart } from './worksCompany';
import { cover } from './complicity';
import { ratesSeen } from './shippers';
import { dealFor, evenerFor } from './freightTerms';

// Secret rebates. A road agrees privately to hand a big shipper back part of
// what he pays, and in return he sends everything he ships over it, whatever
// the other roads charge. The tariff stays posted and the same for all; the
// rebate is paid in a back office, in cash. It wins the road a great shipper's
// freight from its rivals, at a price, and it is the thing the farmers hated
// most: the big man shipped for less than the small one. In 1872 the South
// Improvement Company went further, and had the roads pay it a drawback on
// every barrel its rivals shipped as well. When a deal comes out, the papers
// have it, the Grange has its proof, and after the Interstate Commerce Act it
// is a crime.

export interface Rebate {
  id: number;
  railroad: string;
  city: string;
  freight: Freight;
  /** Share of the shipper's charges paid back. */
  cut: number;
  /** The shipper is one of your works, by its id: the rebate comes back to you. */
  works?: number;
  /** Your works also takes a drawback on everyone else's freight of the kind from the town. */
  drawback?: boolean;
  /** Year and month it was agreed. */
  since: [number, number];
  /** Paid out under it, all told. */
  paid: number;
  /** Last month's figures. */
  last?: RebateMonth;
}

export interface RebatesState {
  deals: Rebate[];
  next: number;
}

/** The cuts a shipper can be offered. */
export const REBATE_CUTS = [0.1, 0.2, 0.3] as const;
/** Share of a town's freight of one kind that its great shipper controls. */
export const SHIPPER_SHARE = 0.4;
/** Share of everyone else's charges a drawback takes. */
export const DRAWBACK = 0.1;
/** A town must send this many thousand tons a year of a freight by rail for there to be a great shipper in it. */
export const MIN_SHIPPER_TONS = 20;
/** Monthly odds a deal comes out: a base, more for a deeper cut, more again for a drawback, and more for each year it runs. */
export const EXPOSE_BASE = 0.008;
export const EXPOSE_PER_CUT = 0.06;
export const EXPOSE_DRAWBACK = 0.02;
export const EXPOSE_PER_YEAR = 0.004;
/** After a federal law against them, an agent of the commission is reading the waybills. */
export const EXPOSE_UNDER_LAW = 1.5;
/** What exposure adds to your notoriety: a base and a share for the cut, with more for paying yourself out of the road. */
export const EXPOSED_NOTORIETY = 6;
export const EXPOSED_PER_CUT = 30;
export const EXPOSED_SELF_DEALING = 8;
export const EXPOSED_STANDING = 3;
/** What exposure takes off the mood of the shipper's legislature, and of the road's other states. */
export const EXPOSED_MOOD = 0.3;
export const EXPOSED_MOOD_ELSEWHERE = 0.1;
/** Each month a deal runs in a Granger state, the farmers grow a little surer of it. */
export const RUMOUR_MOOD = 0.01;

/** Who the great shipper in a town is, by what he ships. */
export function shipperName(state: Pick<RailGameState, 'scenarioId'>, cityName: string, freight: Freight): string {
  const who: Record<Freight, string> = isJapan(state.scenarioId)
    ? { grain: 'rice and silk dealers', livestock: 'horse dealers', coal: 'mine owners', iron: 'iron dealers', merchandise: 'forwarding houses', passengers: 'pilgrim guides' }
    : isGermany(state.scenarioId)
    ? { grain: 'grain dealers', livestock: 'cattle dealers', coal: 'mine owners', iron: 'ironmasters', merchandise: 'forwarding houses', passengers: 'excursion agents' }
    : isBritain(state.scenarioId)
    ? { grain: 'corn factors', livestock: 'cattle dealers', coal: 'colliery owners', iron: 'ironmasters', merchandise: 'warehousemen', passengers: 'excursion agents' }
    : { grain: 'elevator men', livestock: 'stockyard men', coal: 'coal operators', iron: 'ironmasters', merchandise: 'wholesale houses', passengers: 'excursion agents' };
  return `the ${cityName} ${who[freight]}`;
}

export function dealsOf(state: Pick<RailGameState, 'rebates'>): Rebate[] {
  return state.rebates?.deals ?? [];
}

/** The deal's shipper, for the papers. */
export function dealShipper(state: RailGameState, d: Pick<Rebate, 'city' | 'freight' | 'works'>): string {
  const w = d.works !== undefined ? worksOf(state).find((x) => x.id === d.works) : undefined;
  if (w) return w.name;
  return shipperName(state, worldOf(state).network.cities.get(d.city)?.name ?? d.city, d.freight);
}

/** Whether rebates are against the law now. */
export function rebatesUnlawful(state: RailGameState): boolean {
  return passed(state, 'interstate');
}

/** What a deal's freight goes as. An iron works that made its deal when iron went as merchandise keeps it. */
function dealFreight(state: RailGameState, d: Rebate): Freight {
  const w = d.works !== undefined ? worksOf(state).find((x) => x.id === d.works) : undefined;
  return w ? worksFreight(w.kind, state.scenarioId) : d.freight;
}

/** The deals as the traffic needs them. */
export function rebateDeals(state: RailGameState): RebateDeal[] {
  return dealsOf(state).map((d) => ({
    railroad: d.railroad, city: d.city, freight: dealFreight(state, d), cut: d.cut, share: d.works !== undefined ? 0 : SHIPPER_SHARE,
    ...(d.works !== undefined ? { works: true } : {}), ...(d.drawback ? { drawback: DRAWBACK } : {}),
  }));
}

/** Book the month's figures on each deal, and pay you what your own works were rebated. Mutates the state. */
export function recordRebates(state: RailGameState, months: RebateMonth[] | undefined): void {
  const deals = dealsOf(state);
  if (!months || !deals.length) return;
  deals.forEach((d, i) => {
    const m = months[i];
    if (!m) return;
    d.last = { paid: Math.round(m.paid), kept: Math.round(m.kept) };
    d.paid += d.last.paid;
    // The road's money, paid to a works you own: it comes to you, or to the works' company.
    if (d.works !== undefined) {
      const w = worksOf(state).find((x) => x.id === d.works);
      const co = companyOf(state, w);
      if (co) co.treasury += d.last.paid;
      else state.cash += d.last.paid;
      noteIllicit(state, 'rebates', co ? Math.round(d.last.paid * yourPart(co)) : d.last.paid);
      noteLoot(state, d.railroad, d.last.paid);
    }
  });
}

/** Thousands of tons a year of a freight the town sends by rail. */
export function townTons(state: RailGameState, city: string, freight: Freight): number {
  const { flows } = worldOf(state);
  const g = trafficGrowth(state);
  const water = inNation(state.scenarioId, 8, 12, 10, 10) / 12;
  return flows
    .filter((f) => f.from === city && f.freight === freight)
    .reduce((s, f) => s + f.volume * (state.eraScale ?? 1) * Math.sqrt((g?.[f.from] ?? 1) * (g?.[f.to] ?? 1)) * (f.water ? 1 - WATER_SHARE[freight] * water : 1), 0);
}

function ratesOf(state: RailGameState): Rates {
  const out: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) out[id] = c.rateIndex;
  return out;
}

export interface RebateEstimate {
  /** What the road now earns a year on the shipper's freight. */
  before: number;
  /** What it would keep a year on his freight under the deal, after the rebate. */
  after: number;
  /** The rebate a year. */
  paid: number;
  /** The extra cost of hauling the freight won. */
  haulage: number;
  /** After the rebate and the haulage: what the road gains or loses a year. */
  gain: number;
  /** Share of his freight the road carries now, and would under the deal, by revenue. */
  shareBefore: number;
  shareAfter: number;
}

/** What a deal with a town's great shipper would do for a road in a year, at today's rates and trade. */
export function estimateRebate(state: RailGameState, railroad: string, city: string, freight: Freight, cut: number): RebateEstimate {
  const { network, flows } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const out: RebateEstimate = { before: 0, after: 0, paid: 0, haulage: 0, gain: 0, shareBefore: 0, shareAfter: 0 };
  if (!rr) return out;
  const rates = ratesOf(state);
  const seen = ratesSeen(state);
  const g = trafficGrowth(state);
  const water = inNation(state.scenarioId, 8, 12, 10, 10) / 12;
  const unit = state.costLevel * (rr.costFactor ?? 1);
  let tonMilesBefore = 0;
  let tonMilesAfter = 0;
  // His freight under contract comes in full trains, which cost less to work.
  let wholeBefore = 0;
  let wholeAfter = 0;
  for (const f of flows) {
    if (f.from !== city || f.freight !== freight) continue;
    const tons = f.volume * 1000 * SHIPPER_SHARE * state.economy * (state.eraScale ?? 1) * Math.sqrt((g?.[f.from] ?? 1) * (g?.[f.to] ?? 1)) * (f.water ? 1 - WATER_SHARE[freight] * water : 1);
    const tally = (options: RouteOption[]) => {
      let mine = 0;
      let all = 0;
      let miles = 0;
      for (const o of options) {
        const taper = haulTaper(o.route.miles);
        for (const leg of o.route.legs) {
          const r = (tons * o.share * leg.miles * BASE_RATE[freight] * (rates[leg.railroad] ?? 1) * taper) / 100;
          all += r;
          if (leg.railroad === railroad) { mine += r; miles += tons * o.share * leg.miles; }
        }
      }
      return { mine, all, miles };
    };
    const b = tally(shareRoutes(network, f.routes, freight, seen));
    const a = tally(shipperShares(network, f.routes, freight, seen, railroad, cut));
    out.before += b.mine;
    out.after += a.mine * (1 - cut);
    out.paid += a.mine * cut;
    tonMilesBefore += b.miles;
    tonMilesAfter += a.miles;
    wholeBefore += b.all;
    wholeAfter += a.all;
  }
  out.haulage = ((tonMilesAfter * STEADY_COST - tonMilesBefore) * BASE_COST[freight] * unit) / 100;
  out.gain = out.after - out.before - out.haulage;
  out.shareBefore = wholeBefore ? out.before / wholeBefore : 0;
  out.shareAfter = wholeAfter ? (out.after + out.paid) / wholeAfter : 0;
  for (const k of ['before', 'after', 'paid', 'haulage', 'gain'] as const) out[k] = Math.round(out[k]);
  return out;
}

/** A great shipper a road could make a deal with. */
export interface ShipperOffer {
  city: string;
  freight: Freight;
  name: string;
  /** Thousands of tons a year he ships by rail. */
  tons: number;
  /** Other roads carry some of his freight now. */
  contested: boolean;
}

/** The great shippers in the towns a road serves, biggest first. */
export function shippersFor(state: RailGameState, railroad: string, limit = 6): ShipperOffer[] {
  const { network, flows } = worldOf(state);
  const rr = network.railroads.get(railroad);
  if (!rr) return [];
  const out: ShipperOffer[] = [];
  for (const city of citiesServed(rr)) {
    for (const freight of ['grain', 'livestock', 'coal', 'iron', 'merchandise'] as Freight[]) {
      const tons = townTons(state, city, freight) * SHIPPER_SHARE;
      if (tons < MIN_SHIPPER_TONS * SHIPPER_SHARE) continue;
      const contested = flows.some((f) => f.from === city && f.freight === freight && f.routes.some((r) => r.legs.every((l) => l.railroad !== railroad)));
      out.push({ city, freight, name: shipperName(state, network.cities.get(city)!.name, freight), tons: Math.round(tons), contested });
    }
  }
  return out.sort((a, b) => Number(b.contested) - Number(a.contested) || b.tons - a.tons).slice(0, limit);
}

/** Your works whose freight a road carries out of its town, with what it ships. */
export function worksFor(state: RailGameState, railroad: string): { id: number; city: string; freight: Freight; name: string }[] {
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr) return [];
  const served = new Set(citiesServed(rr));
  return worksOf(state)
    .filter((w) => served.has(w.city) && !WORKS_SPECS[w.kind].trade)
    .map((w) => ({ id: w.id, city: w.city, freight: worksFreight(w.kind, state.scenarioId), name: w.name }));
}

export type RebateOffer = { railroad: string; city: string; freight: Freight; cut: number; works?: number; drawback?: boolean };

/** Why a deal can't be made, or null if it can. */
export function rebateProblem(state: RailGameState, o: RebateOffer): string | null {
  if (state.finished) return 'The game is over.';
  if (!canManage(state, o.railroad)) return 'You must run the road.';
  if (!(REBATE_CUTS as readonly number[]).includes(o.cut)) return 'No such rebate.';
  if (o.freight === 'passengers') return 'There is no great shipper of passengers.';
  const rr = worldOf(state).network.railroads.get(o.railroad)!;
  if (!citiesServed(rr).includes(o.city)) return 'The road does not reach the town.';
  if (o.works !== undefined) {
    const w = worksFor(state, o.railroad).find((x) => x.id === o.works);
    if (!w || w.city !== o.city || w.freight !== o.freight) return 'The road does not carry for that works.';
    if (dealsOf(state).some((d) => d.works === o.works)) return 'The works has a deal already.';
    if (dealFor(state, o.works) || evenerFor(state, o.works)) return 'Its freight is promised to another road.';
  } else {
    if (o.drawback) return 'Only your own works can be paid a drawback.';
    if (!shippersFor(state, o.railroad, 99).some((s) => s.city === o.city && s.freight === o.freight)) return 'There is no great shipper of that freight in the town.';
    const other = dealsOf(state).find((d) => d.works === undefined && d.city === o.city && d.freight === o.freight);
    if (other) return other.railroad === o.railroad ? 'The road has a deal with him already.' : 'He has a deal with another of your roads.';
  }
  return null;
}

/** Make a deal. Mutates the state; the caller checks rebateProblem first. */
export function makeRebate(state: RailGameState, o: RebateOffer, news: RailNews[]): void {
  const r = (state.rebates ??= { deals: [], next: 1 });
  const d: Rebate = {
    id: r.next++, railroad: o.railroad, city: o.city, freight: o.freight, cut: o.cut, since: [state.year, state.month], paid: 0,
    ...(o.works !== undefined ? { works: o.works } : {}), ...(o.drawback ? { drawback: true } : {}),
  };
  r.deals.push(d);
  const short = worldOf(state).network.railroads.get(o.railroad)!.short;
  const who = dealShipper(state, d);
  news.push({
    kind: 'personal', railroad: o.railroad,
    text: o.works !== undefined
      ? `In a private letter the ${short} agrees to pay ${who} back ${Math.round(o.cut * 100)}% of its freight charges${o.drawback ? `, and ${Math.round(DRAWBACK * 100)}% of what every other shipper of its kind pays from the town` : ''}. The money comes to you.`
      : `The ${short}'s freight agent agrees with ${who} to pay ${Math.round(o.cut * 100)}% of their charges back in cash each month, and in return they ship by the ${short}. The posted tariff does not change.`,
  });
}

/** End a deal quietly. */
export function endRebate(state: RailGameState, id: number): boolean {
  const r = state.rebates;
  if (!r || !r.deals.some((d) => d.id === id)) return false;
  r.deals = r.deals.filter((d) => d.id !== id);
  return true;
}

/** What makes a secret bargain with a shipper easy or hard to keep. */
export type Secret = Pick<Rebate, 'railroad' | 'cut' | 'drawback' | 'since'>;

/** Monthly odds that a deal comes out. */
export function exposureOdds(state: RailGameState, d: Secret): number {
  const years = Math.max(0, state.year - d.since[0] + (state.month - d.since[1]) / 12);
  let p = EXPOSE_BASE + EXPOSE_PER_CUT * d.cut + (d.drawback ? EXPOSE_DRAWBACK : 0) + EXPOSE_PER_YEAR * Math.min(5, years);
  if (rebatesUnlawful(state)) p *= EXPOSE_UNDER_LAW;
  // A newspaper man of your own can keep a story out of at least one paper.
  if (pressTerms(state)) p *= 0.8;
  // The road's officers, and your works', cover for it or make it harder to hide.
  p *= cover(state, d.railroad, 'rebates');
  return legalChance(state, p);
}

/** Deals lapse with the road, the farmers grow suspicious, and the papers find some of them out. Mutates the state. */
export function rebatesMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const r = state.rebates;
  if (!r?.deals.length) return;
  const { network } = worldOf(state);
  const stateOf = (city: string) => network.cities.get(city)?.state ?? '';
  for (const d of [...r.deals]) {
    const short = network.railroads.get(d.railroad)?.short ?? d.railroad;
    const works = d.works !== undefined ? worksOf(state).find((w) => w.id === d.works) : undefined;
    if (!canManage(state, d.railroad) || (d.works !== undefined && !works)) {
      endRebate(state, d.id);
      news.push({ kind: 'personal', railroad: d.railroad, text: `The ${short}'s private arrangement with ${works?.name ?? (d.works !== undefined ? 'your old works' : dealShipper(state, d))} lapses. The new management finds the letters and burns them.` });
      continue;
    }
    const home = stateOf(d.city);
    const l = state.legislatures?.[home];
    const info = LEGISLATURES[home];
    if (l && info?.granger && state.year >= info.granger - 1) l.mood = Math.max(-1, l.mood - RUMOUR_MOOD);
    if (!rng.chance(exposureOdds(state, d))) continue;
    expose(state, d, rng, news);
  }
}

/** A deal comes out. Mutates the state. */
export function expose(state: RailGameState, d: Rebate, rng: Rng, news: RailNews[]): void {
  const who = dealShipper(state, d);
  endRebate(state, d.id);
  outOnYou(state, d, who, d.works !== undefined, rng, news);
}

/** What it does to you when a road of yours is found paying a shipper back in secret, `self` where the shipper is your own works. The deal is ended already. Mutates the state. */
export function outOnYou(state: RailGameState, d: Pick<Rebate, 'railroad' | 'city' | 'cut' | 'paid' | 'drawback'>, who: string, self: boolean, rng: Rng, news: RailNews[]): void {
  const { network } = worldOf(state);
  const short = network.railroads.get(d.railroad)?.short ?? d.railroad;
  const town = network.cities.get(d.city)?.name ?? d.city;
  // A trifle makes a paragraph; a fortune makes a hearing.
  const weight = stakesWeight(state, [d.railroad], d.paid);
  const hearing = rng.chance(inquiryChance(state, [d.railroad], d.paid));
  state.notoriety = Math.min(100, state.notoriety + Math.round((EXPOSED_NOTORIETY + EXPOSED_PER_CUT * d.cut + (self || d.drawback ? EXPOSED_SELF_DEALING : 0)) * weight));
  if (state.personal) state.personal.standing = Math.max(0, state.personal.standing - Math.round(EXPOSED_STANDING * weight));
  const summons = hearing ? ` The legislature's railroad committee calls you to explain the ${short}'s tariffs under oath.` : '';
  news.push({
    ...(hearing ? { pop: 'inquiry' as const, reasons: [
      `${self ? 'Rebates to your own works' : `Secret rebate to ${who}`} on the ${short}, ${coin(d.paid)}`,
      ...(d.drawback ? ['Drawbacks on other shippers'] : []),
      ...(self ? ['Self-dealing against shareholders'] : []),
    ] } : { pop: 'exposed' as const }), kind: 'scandal', railroad: d.railroad,
    text: (self
      ? `A clerk sells the Herald the ${short}'s private letters. The road has been paying ${who}, which is yours, ${Math.round(d.cut * 100)}% of its own freight bills${d.drawback ? ' and a cut of every other shipper\'s besides' : ''}, ${coin(d.paid)} in all. The road's shareholders ask who has been robbing them.`
      : `The Herald prints the ${short}'s secret contract with ${who}, paying ${Math.round(d.cut * 100)}% of their charges back in cash while every other shipper in ${town} pays the full tariff. ${coin(d.paid)} has been paid out. The deal is off, and the small shippers are holding meetings.`) + summons,
  });
  // The Grange has its proof.
  const home = network.cities.get(d.city)?.state ?? '';
  const others = new Set(statesOf(state, d.railroad));
  others.delete(home);
  const l = state.legislatures?.[home];
  const info = LEGISLATURES[home];
  if (l) {
    l.mood = Math.max(-1, l.mood - EXPOSED_MOOD * Math.min(1, weight));
    if (hearing && info?.granger && state.year >= info.granger && !l.granger && !(l.stalled ?? 0) && !(l.bought > 0)) {
      l.granger = true;
      news.push({ kind: 'politics', text: `The rebate scandal carries the Granger bill through ${info.name}. Rates in ${home} are fixed by a commission from now on, and no road may charge more than ${Math.round(GRANGER_CAP * 100)}% of the tariff.` });
    } else if (info?.granger && (l.stalled ?? 0) > 0) {
      news.push({ kind: 'politics', text: `The Grange demands its rate bill in ${home}, but the committee your lobbyist has seen to sits on it still.` });
    }
  }
  for (const st of others) {
    const o = state.legislatures?.[st];
    if (o) o.mood = Math.max(-1, o.mood - EXPOSED_MOOD_ELSEWHERE * Math.min(1, weight));
  }
  const unlawful = rebatesUnlawful(state);
  if (unlawful || self) {
    offence(state, rng, news, {
      states: unlawful ? statesOf(state, d.railroad) : [],
      severity: (unlawful ? 0.35 : 0.15) * Math.min(1, weight),
      cause: 'secret rebates',
      ...(self && d.paid > 0 ? { suit: { railroad: d.railroad, damages: d.paid * 1.5 } } : {}),
    });
  }
}

/** A deal's paperwork, for the back room. */
export function rebateLine(state: RailGameState, d: Rebate): string {
  const label = d.works !== undefined ? (() => {
    const w = worksOf(state).find((x) => x.id === d.works);
    return w ? worksLabel(w.kind, state.year, state.scenarioId, w.plant).toLowerCase() : 'works';
  })() : '';
  return `${dealShipper(state, d).replace(/^./, (m) => m.toUpperCase())}${label ? ` (your ${label})` : ''}, ${Math.round(d.cut * 100)}% back${d.drawback ? `, and a ${Math.round(DRAWBACK * 100)}% drawback on the rest` : ''}`;
}

/** One of the road's deals comes out because a man who knew of it talked. Mutates the state. */
export function rebateOut(state: RailGameState, railroad: string, rng: Rng, news: RailNews[]): void {
  const d = dealsOf(state).find((x) => x.railroad === railroad);
  if (d) expose(state, d, rng, news);
}
