import { BOARD, PLAYER } from './control';
import { isGateway } from './era';
import { riotNews } from './gaugeRiot';
import { leaseAsk, leasedBy, leaseRental, signLease } from './leases';
import { cur } from './money';
import { INTERCHANGE_PENALTY, roadPair, type Network } from './network';
import { canManage, parOf, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { pointMiles } from './towns';

// The trunk lines in the West. Once a road from the seaboard has reached the
// edge of the map it wants a line of its own to Chicago, and the cheapest way
// to one is to rent the local roads in between. Where two trunks want the
// same link they bid its rental up against each other, and a local road's
// owners can sit back and take the best of them: the Fort Wayne holders' 12
// per cent in 1869. A trunk also signs up the roads that meet it to send it
// all their through freight, for a share of the through rates, and does not
// forgive a road that breaks its word.

/** The trunk lines from the seaboard, by road: their railheads lie at the map's eastern edge. */
export const GATEWAY_TRUNKS = ['ny-central', 'erie', 'pennsylvania', 'baltimore-ohio'];
/** The city every trunk is making for. */
export const PRIZE = 'chicago';

/** A trunk's bid for the lease of a local road, dollars a share a year. */
export interface LeaseContest {
  road: string;
  bids: Record<string, number>;
  /** Months since the bidding opened, and since the last raise. */
  age: number;
  quiet: number;
}

/** A local road bound to send all its through freight to one trunk, for a share of what the trunk earns on it. */
export interface Contract {
  road: string;
  trunk: string;
  /** What the trunk pays the road each month: a share of what the trunk earned on the through freight the road handed it (of the road's whole gross, in contracts signed before through freight was counted). */
  share: number;
  /** The month it runs out, year * 12 + month. */
  until: number;
  /** 'through' when the share is of the trunk's earnings on the road's through freight; older contracts pay on the road's gross. */
  on?: 'through';
  /** What the trunk paid last month. */
  paid?: number;
}

/** A trunk's offer of a contract, waiting on your word; it lapses at `until`. */
export type ContractOffer = Contract;

/** A trunk that has cut a road off: it takes none of its cars until `until`. */
export interface Embargo {
  road: string;
  trunk: string;
  until: number;
}

export interface TrunkState {
  contests: LeaseContest[];
  contracts: Contract[];
  offers: ContractOffer[];
  embargoes: Embargo[];
  /** When each trunk next looks for a road to lease, year * 12 + month. */
  next: Record<string, number>;
  /** What handing freight between two roads costs over the usual, as the network takes it (see Network.interchange). */
  pairs: Record<string, number>;
  /** The best price you got for a road of yours from a trunk: its rental against what it earned. */
  bestExit?: { road: string; trunk: string; ratio: number; year: number; rental?: number; name?: string };
  /** The year your roads first ran unbroken from a railhead in the East into Chicago. */
  ownWay?: number;
}

/** A raise in the bidding, a share of par. */
export const BID_STEP = 0.005;
/** The most a trunk will pay for any road, a share of par a year. */
export const BID_CEILING = 0.18;
/** Months a bid for a road of yours stands before the trunks give it up. */
export const BID_LAPSE = 12;
/** A contract's share of what the trunk earns on the through freight the road hands it, and the extra when two trunks meet it. */
export const CONTRACT_SHARE = 0.1;
export const CONTRACT_RIVALRY = 0.06;
/** The most roads one trunk keeps under contract. */
export const CONTRACT_LIMIT = 6;
/** A contract runs ten years; an offer stands six months. */
export const CONTRACT_MONTHS = 120;
export const OFFER_MONTHS = 6;
/** How long a trunk refuses a road that broke its contract. */
export const EMBARGO_MONTHS = 36;
/** The extra cost, in equivalent miles, of a contract road handing cars to another trunk, and of any road handing them to a trunk that has cut it off. */
export const CONTRACT_BAR = 80;
export const EMBARGO_BAR = 400;

const ym = (s: Pick<RailGameState, 'year' | 'month'>) => s.year * 12 + s.month;

export function trunksOf(state: RailGameState): TrunkState {
  return (state.trunks ??= { contests: [], contracts: [], offers: [], embargoes: [], next: {}, pairs: {} });
}

/** A trunk whose line has reached the map: it has track on it. */
export function arrived(network: Network, trunk: string): boolean {
  return (network.railroads.get(trunk)?.segments.length ?? 0) > 0;
}

/** The roads that make up a trunk's line: its own, those it leases, and those its master controls. */
export function systemOf(state: RailGameState, trunk: string, network = worldOf(state).network): Set<string> {
  const out = new Set<string>([trunk]);
  for (const id of leasedBy(state, trunk)) out.add(id);
  const boss = state.companies[trunk]?.controller;
  if (boss && boss !== BOARD) {
    for (const [id, c] of Object.entries(state.companies)) if (c.controller === boss && network.railroads.has(id)) out.add(id);
  }
  return out;
}

/** The trunk whose line a road is part of, if any. */
export function trunkOwning(state: RailGameState, road: string, network = worldOf(state).network): string | undefined {
  return GATEWAY_TRUNKS.find((t) => state.companies[t] && systemOf(state, t, network).has(road));
}

const citiesOf = (network: Network, id: string) => new Set((network.railroads.get(id)?.segments ?? []).flatMap((s) => [s.from, s.to]));

/** How far a set of cities comes to Chicago, in miles as the crow flies. */
function nearest(network: Network, cities: Iterable<string>): number {
  const chi = network.cities.get(PRIZE);
  if (!chi) return Infinity;
  let best = Infinity;
  for (const id of cities) {
    const c = network.cities.get(id);
    if (c) best = Math.min(best, pointMiles([c.lon, c.lat], [chi.lon, chi.lat]));
  }
  return best;
}

/** Whether two sets of roads meet at a city. */
function meets(network: Network, a: Iterable<string>, road: string): boolean {
  const there = citiesOf(network, road);
  for (const id of a) for (const c of citiesOf(network, id)) if (there.has(c)) return true;
  return false;
}

/** Whether a road could be leased by a trunk at all: running, free of leases, and no part of a trunk's line. */
function leasable(state: RailGameState, network: Network, road: string): boolean {
  const c = state.companies[road];
  if (!c || GATEWAY_TRUNKS.includes(road) || !network.railroads.get(road)?.segments.length) return false;
  if (c.lease || c.receivership > 0 || leasedBy(state, road).length) return false;
  return !trunkOwning(state, road, network);
}

/**
 * The most a trunk would pay a year for a road's lease, dollars a share, or
 * 0 when it has no use for it: the road must carry its line toward Chicago,
 * and the trunk must be able to pay. Its board's asking rental is the floor.
 */
export function trunkValue(state: RailGameState, trunk: string, road: string, network = worldOf(state).network): number {
  const t = state.companies[trunk];
  const l = state.companies[road];
  if (!t || !l || !arrived(network, trunk) || !leasable(state, network, road)) return 0;
  const sys = systemOf(state, trunk, network);
  if (!meets(network, sys, road)) return 0;
  const sysCities = [...sys].flatMap((id) => [...citiesOf(network, id)]);
  const there = nearest(network, sysCities);
  // A trunk in Chicago already wants feeders by contract, not by lease.
  if (there < 10) return 0;
  const reaches = citiesOf(network, road).has(PRIZE);
  const gain = Math.max(0, (there - nearest(network, citiesOf(network, road))) / there);
  if (!reaches && gain < 0.08) return 0;
  const par = parOf(l);
  const same = network.railroads.get(road)?.gauge === network.railroads.get(trunk)?.gauge;
  const worth = leaseAsk(state, road) + par * (0.01 + 0.07 * gain + (reaches ? 0.03 : 0) + (same ? 0.01 : -0.01));
  // What it can carry: a share of its treasury and of what it earns.
  const can = (Math.max(0, t.treasury) * 0.3 + Math.max(0, trailing(t.results, 12).net) * 0.6) / Math.max(1, l.shares);
  const most = Math.min(worth, par * BID_CEILING, can);
  return most >= leaseAsk(state, road) ? Math.floor(most * 4) / 4 : 0;
}

/** The trunks that may bid of themselves: on the map, and not run by you. */
function aiTrunks(state: RailGameState, network: Network): string[] {
  return GATEWAY_TRUNKS.filter((t) => state.companies[t] && arrived(network, t) && state.companies[t]!.controller !== PLAYER);
}

/** The highest bid in a contest and who made it. */
export function topBid(c: LeaseContest): { trunk: string; bid: number } | undefined {
  let top: { trunk: string; bid: number } | undefined;
  for (const [trunk, bid] of Object.entries(c.bids)) if (!top || bid > top.bid) top = { trunk, bid };
  return top;
}

const step = (state: RailGameState, road: string) => Math.max(0.25, Math.round(parOf(state.companies[road]!) * BID_STEP * 4) / 4);

/** Sign a lease at the winning bid, and keep the best price you got for a road of yours. Mutates the state. */
function award(state: RailGameState, road: string, trunk: string, perShare: number, news: RailNews[]): void {
  const l = state.companies[road]!;
  const yours = l.controller === PLAYER;
  const earned = trailing(l.results, 12).net;
  signLease(state, trunk, road, news, perShare);
  // A leased line is the trunk's own: its contracts and offers end.
  const ts0 = trunksOf(state);
  ts0.contracts = ts0.contracts.filter((k) => k.road !== road);
  ts0.offers = ts0.offers.filter((o) => o.road !== road);
  if (yours) {
    const ts = trunksOf(state);
    const rental = l.lease!.rental;
    // Against what the road earned, and no more than twenty times over for a road that earned next to nothing.
    const ratio = rental / Math.max(earned, rental / 20);
    if (!ts.bestExit || ratio > ts.bestExit.ratio) ts.bestExit = { road, trunk, ratio, year: state.year, rental, name: worldOf(state).network.railroads.get(road)?.name };
  }
}

/** The bidding for leases, a round a month. Mutates the state. */
function contestsMonth(state: RailGameState, network: Network, news: RailNews[]): void {
  const ts = trunksOf(state);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const keep: LeaseContest[] = [];
  for (const c of ts.contests) {
    if (!leasable(state, network, c.road)) continue;
    c.age += 1;
    // Bids from trunks that can no longer pay them are withdrawn.
    for (const t of Object.keys(c.bids)) if (state.companies[t]?.controller !== PLAYER && trunkValue(state, t, c.road, network) < c.bids[t]!) delete c.bids[t];
    let top = topBid(c);
    if (!top) continue;
    const raises: string[] = [];
    for (const t of aiTrunks(state, network)) {
      if (t === top.trunk) continue;
      const bid: number = top.bid + step(state, c.road);
      if (trunkValue(state, t, c.road, network) < bid) continue;
      c.bids[t] = bid;
      top = { trunk: t, bid };
      raises.push(`the ${short(t)} ${raises.length ? 'answers with' : 'bids'} ${cur()}${bid.toFixed(2)}`);
    }
    const l = state.companies[c.road]!;
    const par = parOf(l);
    if (raises.length) {
      c.quiet = 0;
      const said = raises.join(', ');
      news.push({ kind: 'rivals', railroad: c.road, text: `The bidding for the lease of the ${network.railroads.get(c.road)?.name} reaches ${said} a share a year. The best bid is ${Math.round((top.bid / par) * 1000) / 10}% on its stock.${l.controller === PLAYER ? ' It is your road, and the board waits on your word.' : ''}` });
    } else c.quiet += 1;
    if (l.controller === PLAYER) {
      // Your road: the bids stand until you take one, or the trunks tire of waiting.
      if (c.age >= BID_LAPSE) {
        news.push({ kind: 'rivals', railroad: c.road, text: `The trunk lines give up waiting on the ${network.railroads.get(c.road)?.name}, and withdraw their bids.` });
        continue;
      }
      keep.push(c);
      continue;
    }
    if (c.quiet >= 1 || c.age >= 6) {
      // A trunk of yours that cannot meet the rental loses the road.
      if (state.companies[top.trunk]?.controller === PLAYER && state.companies[top.trunk]!.treasury < leaseRental(state, c.road, top.bid) / 4) continue;
      award(state, c.road, top.trunk, top.bid, news);
      continue;
    }
    keep.push(c);
  }
  ts.contests = keep;
}

/** Each trunk, when it is time, opens the bidding for the road that best carries it toward Chicago. Mutates the state. */
function seekChicago(state: RailGameState, network: Network, news: RailNews[]): void {
  const ts = trunksOf(state);
  const now = ym(state);
  for (const t of aiTrunks(state, network)) {
    if ((ts.next[t] ?? 0) > now) continue;
    if (ts.contests.some((c) => c.bids[t] !== undefined)) continue;
    let best: { road: string; worth: number; ask: number } | undefined;
    for (const road of Object.keys(state.companies)) {
      if (ts.contests.some((c) => c.road === road)) continue;
      const worth = trunkValue(state, t, road, network);
      if (!worth) continue;
      const ask = leaseAsk(state, road);
      const margin = (worth - ask) / Math.max(1, parOf(state.companies[road]!));
      if (!best || margin > (best.worth - best.ask) / Math.max(1, parOf(state.companies[best.road]!))) best = { road, worth, ask };
    }
    ts.next[t] = now + 12;
    if (!best) continue;
    ts.contests.push({ road: best.road, bids: { [t]: best.ask }, age: 0, quiet: 0 });
    const l = state.companies[best.road]!;
    const name = network.railroads.get(best.road)?.name;
    news.push(l.controller === PLAYER
      ? { kind: 'advice', tab: 'railroads', railroad: best.road, text: `The ${network.railroads.get(t)?.name} offers to lease your ${name} for 999 years at ${cur()}${best.ask.toFixed(2)} a share a year, guaranteed, as part of its line to Chicago. Other trunks may bid against it. Take the best bid from the road's window when you like it.` }
      : { kind: 'rivals', railroad: best.road, text: `The ${network.railroads.get(t)?.name} offers to lease the ${name}, at ${cur()}${best.ask.toFixed(2)} a share a year, for its line to Chicago.` });
  }
}

/** The roads a trunk would sign to a contract: those that meet its line and belong to no trunk. */
function contractable(state: RailGameState, network: Network, trunk: string, road: string): boolean {
  const ts = trunksOf(state);
  const c = state.companies[road];
  if (!c || c.lease || GATEWAY_TRUNKS.includes(road) || !network.railroads.get(road)?.segments.length) return false;
  if (trunkOwning(state, road, network)) return false;
  if (ts.contracts.some((k) => k.road === road) || ts.embargoes.some((e) => e.road === road && e.trunk === trunk)) return false;
  return meets(network, systemOf(state, trunk, network), road);
}

/** Twice a year the trunks offer contracts to the roads that meet them. Mutates the state. */
function offerContracts(state: RailGameState, network: Network, news: RailNews[]): void {
  if (state.month !== 4 && state.month !== 10) return;
  const ts = trunksOf(state);
  const now = ym(state);
  const offers: Contract[] = [];
  for (const t of aiTrunks(state, network)) {
    const room = CONTRACT_LIMIT - ts.contracts.filter((k) => k.trunk === t).length;
    if (room <= 0) continue;
    const roads = Object.keys(state.companies)
      .filter((r) => contractable(state, network, t, r) && !ts.offers.some((o) => o.road === r && o.trunk === t))
      .sort((a, b) => throughTotal(state.companies[b]!) - throughTotal(state.companies[a]!) || trailing(state.companies[b]!.results, 12).gross - trailing(state.companies[a]!.results, 12).gross)
      .slice(0, Math.min(2, room));
    for (const road of roads) {
      const rivals = aiTrunks(state, network).filter((x) => x !== t && meets(network, systemOf(state, x, network), road)).length;
      offers.push({ road, trunk: t, share: CONTRACT_SHARE + (rivals ? CONTRACT_RIVALRY : 0), until: now + CONTRACT_MONTHS, on: 'through' });
    }
  }
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  for (const road of [...new Set(offers.map((o) => o.road))]) {
    const mine = offers.filter((o) => o.road === road).sort((a, b) => b.share - a.share);
    const best = mine[0]!;
    const name = network.railroads.get(road)?.name;
    if (state.companies[road]!.controller === PLAYER) {
      for (const o of mine) ts.offers.push({ ...o, until: now + OFFER_MONTHS });
      news.push({ kind: 'advice', tab: 'railroads', railroad: road, text: `${mine.map((o) => `The ${short(o.trunk)}`).join(' and ')} ${mine.length > 1 ? 'offer' : 'offers'} your ${name} a traffic contract, ${Math.round(best.share * 100)}% of what they earn on every through car it sends their way, for ten years. Answer from the road's window.` });
      continue;
    }
    ts.contracts.push(best);
    news.push({ kind: 'rivals', railroad: road, text: `The ${name} signs a traffic contract with the ${network.railroads.get(best.trunk)?.name}, and all its through freight goes by the ${short(best.trunk)} for ten years.` });
  }
}

/** What a road earned over the last twelve months on freight handed over the map's edge, by any trunk. */
export function throughTotal(c: CompanyState): number {
  return Object.values(c.through ?? {}).reduce((s, row) => s + row.reduce((t, x) => t + x, 0), 0);
}

/** What a trunk's line earned last month on the through freight a road handed it. */
export function handedTo(state: RailGameState, network: Network, c: CompanyState, trunk: string): number {
  const sys = systemOf(state, trunk, network);
  return Object.entries(c.handed ?? {}).reduce((s, [over, v]) => s + (sys.has(over) ? v : 0), 0);
}

/** The contracts paid and run out, the lapsed offers and the old quarrels forgotten. Mutates the state. */
function contractsMonth(state: RailGameState, network: Network, news: RailNews[]): void {
  const ts = trunksOf(state);
  const now = ym(state);
  ts.offers = ts.offers.filter((o) => o.until > now && state.companies[o.road]?.controller === PLAYER && contractable(state, network, o.trunk, o.road));
  ts.embargoes = ts.embargoes.filter((e) => e.until > now && state.companies[e.road] && state.companies[e.trunk]);
  ts.contracts = ts.contracts.filter((k) => {
    const road = state.companies[k.road];
    const trunk = state.companies[k.trunk];
    // A contract ends with either road, when the road is leased, or at its term.
    if (!road || !trunk || !network.railroads.has(k.road) || road.lease) return false;
    if (k.until <= now) {
      news.push({ kind: 'rivals', railroad: k.road, text: `The ${network.railroads.get(k.road)?.name}'s traffic contract with the ${network.railroads.get(k.trunk)?.short} runs out.` });
      return false;
    }
    const pay = Math.round(k.share * (k.on === 'through' ? handedTo(state, network, road, k.trunk) : road.results[road.results.length - 1]?.gross ?? 0));
    trunk.treasury -= pay;
    road.treasury += pay;
    k.paid = pay;
    return true;
  });
}

/** What handing freight between roads costs over the usual, from the contracts and the quarrels. */
function interchangeCosts(state: RailGameState, network: Network): Record<string, number> {
  const ts = trunksOf(state);
  const out: Record<string, number> = {};
  const systems = new Map(GATEWAY_TRUNKS.filter((t) => state.companies[t]).map((t) => [t, systemOf(state, t, network)]));
  for (const k of ts.contracts) {
    for (const [t, sys] of systems) {
      for (const r of sys) if (r !== k.road && network.railroads.has(r)) out[roadPair(k.road, r)] = t === k.trunk ? -INTERCHANGE_PENALTY : CONTRACT_BAR;
    }
  }
  for (const e of ts.embargoes) {
    for (const r of systems.get(e.trunk) ?? []) if (r !== e.road && network.railroads.has(r)) out[roadPair(e.road, r)] = EMBARGO_BAR;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Set the network's interchange costs from the contracts as they stand, keeping the same object when nothing changed. */
export function refreshPairs(state: RailGameState): void {
  const ts = trunksOf(state);
  const pairs = interchangeCosts(state, worldOf(state).network);
  if (JSON.stringify(pairs) !== JSON.stringify(ts.pairs)) ts.pairs = pairs;
}

/** A month of the trunk lines in the West. Mutates the state. */
export function trunksMonth(state: RailGameState, news: RailNews[]): void {
  if (!isGateway(state.scenarioId)) return;
  const { network } = worldOf(state);
  const riot = riotNews(state, network);
  if (riot) news.push({ kind: 'event', text: riot });
  contestsMonth(state, network, news);
  seekChicago(state, network, news);
  offerContracts(state, network, news);
  contractsMonth(state, network, news);
  refreshPairs(state);
  const ts = trunksOf(state);
  if (!ts.ownWay) {
    const way = ownWay(state, network);
    if (way) {
      ts.ownWay = state.year;
      news.push({ kind: 'personal', text: `Your roads now run unbroken from ${network.cities.get(way.from)?.name} into Chicago, by ${way.roads.map((r) => `the ${network.railroads.get(r)?.short}`).join(', ')}. You are a trunk line of your own, and the others must reckon with you.` });
    }
  }
}

// The goals of the Gateway: your own way to Chicago, or the best price for a road the trunks needed.

/** The railheads in the East where the trunk lines' track comes onto the map. */
export const RAILHEADS = ['buffalo', 'dunkirk', 'pittsburgh', 'wheeling', 'meadville'];

/** Your roads and the roads they lease. */
export function yourLines(state: RailGameState, network: Network): Set<string> {
  const out = new Set<string>();
  for (const [id, c] of Object.entries(state.companies)) if (c.controller === PLAYER && network.railroads.has(id)) out.add(id);
  for (const id of [...out]) for (const l of leasedBy(state, id)) if (network.railroads.has(l)) out.add(l);
  return out;
}

/** An unbroken line of your own from a railhead in the East into Chicago: the railhead and the roads on the way, or null. */
export function ownWay(state: RailGameState, network = worldOf(state).network): { from: string; roads: string[] } | null {
  const mine = yourLines(state, network);
  if (!mine.size) return null;
  // Out from Chicago over your own track, remembering how each town was reached.
  const came = new Map<string, { at: string; road: string } | null>([[PRIZE, null]]);
  const queue = [PRIZE];
  while (queue.length) {
    const here = queue.shift()!;
    if (RAILHEADS.includes(here)) {
      const roads: string[] = [];
      for (let step = came.get(here); step; step = came.get(step.at)) if (!roads.includes(step.road)) roads.push(step.road);
      return { from: here, roads: roads.reverse() };
    }
    for (const e of network.edges.get(here) ?? []) {
      if (!mine.has(e.railroad.id) || came.has(e.to)) continue;
      came.set(e.to, { at: here, road: e.railroad.id });
      queue.push(e.to);
    }
  }
  return null;
}

/** The Gateway's two goals as they stand, for the Barons page and the summing up. */
export function gatewayGoals(state: RailGameState): { label: string; value: string; tip: string }[] {
  if (!isGateway(state.scenarioId)) return [];
  const { network } = worldOf(state);
  const way = ownWay(state, network);
  const ts = state.trunks;
  const exit = ts?.bestExit;
  return [
    {
      label: 'Your own way to Chicago',
      value: way
        ? `Yes, from ${network.cities.get(way.from)?.name} by ${way.roads.map((r) => `the ${network.railroads.get(r)?.short}`).join(', ')}${ts?.ownWay ? `, since ${ts.ownWay}` : ''}`
        : ts?.ownWay ? `Held in ${ts.ownWay}, but lost since` : 'Not yet',
      tip: 'Control an unbroken line of your own roads, and the roads they lease, from a railhead in the East (Buffalo, Dunkirk, Pittsburgh, Wheeling or Meadville) into Chicago.',
    },
    {
      label: 'Kingmaker',
      value: exit
        ? `The ${exit.name ?? network.railroads.get(exit.road)?.name ?? exit.road}, leased to the ${network.railroads.get(exit.trunk)?.short ?? exit.trunk} in ${exit.year}${exit.rental ? ` for ${cur()}${Math.round(exit.rental).toLocaleString('en-US')} a year` : ''}, ${exit.ratio.toFixed(1)} times what it earned`
        : 'Not yet',
      tip: 'Let the trunk lines bid against each other for the lease of a road of yours, and take the best rental. The best price against what the road earned counts, even after the road is gone.',
    },
  ];
}

// What you can do about it, as a road's owner or a trunk's master.

/** Why you cannot take a trunk's bid for a road of yours, or null. */
export function takeBidProblem(state: RailGameState, road: string, trunk: string): string | null {
  const c = state.trunks?.contests.find((x) => x.road === road);
  if (!c || c.bids[trunk] === undefined) return 'There is no such bid.';
  if (!canManage(state, road)) return 'You do not run the road.';
  if (state.companies[road]?.lease) return 'The road is already leased.';
  const t = state.companies[trunk];
  if (!t || t.treasury < leaseRental(state, road, c.bids[trunk]!) / 4) return 'That trunk can no longer pay it.';
  return null;
}

/** Lease a road of yours to the trunk whose bid you take. Mutates the state; the caller checks takeBidProblem. */
export function takeBid(state: RailGameState, road: string, trunk: string, news: RailNews[]): void {
  const ts = trunksOf(state);
  const c = ts.contests.find((x) => x.road === road)!;
  award(state, road, trunk, c.bids[trunk]!, news);
  ts.contests = ts.contests.filter((x) => x !== c);
  refreshPairs(state);
}

/** Why a trunk of yours cannot raise the bidding for a road, or null. */
export function bidProblem(state: RailGameState, road: string, trunk: string): string | null {
  const c = state.trunks?.contests.find((x) => x.road === road);
  if (!c) return 'Nobody is bidding for that road.';
  if (!GATEWAY_TRUNKS.includes(trunk) || !canManage(state, trunk)) return 'You do not run a trunk line to bid with.';
  const { network } = worldOf(state);
  if (!meets(network, systemOf(state, trunk, network), road)) return 'Your line does not meet it.';
  const top = topBid(c)!;
  if (top.trunk === trunk) return 'Yours is the best bid.';
  const bid = top.bid + step(state, road);
  if (state.companies[trunk]!.treasury < leaseRental(state, road, bid) / 4) return `Your treasury should hold a quarter's rental, ${cur()}${Math.round(leaseRental(state, road, bid) / 4).toLocaleString('en-US')}.`;
  return null;
}

/** The next raise a bid would make, dollars a share a year. */
export function nextBid(state: RailGameState, road: string): number {
  const c = state.trunks?.contests.find((x) => x.road === road);
  const top = c ? topBid(c) : undefined;
  return (top?.bid ?? leaseAsk(state, road)) + step(state, road);
}

/** Raise the bidding with a trunk of yours. Mutates the state; the caller checks bidProblem. */
export function raiseBid(state: RailGameState, road: string, trunk: string, news: RailNews[]): void {
  const c = trunksOf(state).contests.find((x) => x.road === road)!;
  const bid = nextBid(state, road);
  c.bids[trunk] = bid;
  c.quiet = 0;
  const { network } = worldOf(state);
  news.push({ kind: 'rivals', railroad: road, text: `The ${network.railroads.get(trunk)?.short} bids ${cur()}${bid.toFixed(2)} a share a year for the lease of the ${network.railroads.get(road)?.name}.` });
}

/** Why you cannot answer a trunk's contract offer, or null. */
export function contractProblem(state: RailGameState, road: string, trunk: string): string | null {
  if (!state.trunks?.offers.some((o) => o.road === road && o.trunk === trunk)) return 'There is no such offer.';
  if (!canManage(state, road)) return 'You do not run the road.';
  if (state.trunks.contracts.some((k) => k.road === road)) return 'The road is already under contract.';
  return null;
}

/** Sign a trunk's contract, or turn it down. Mutates the state; the caller checks contractProblem. */
export function answerContract(state: RailGameState, road: string, trunk: string, sign: boolean, news: RailNews[]): void {
  const ts = trunksOf(state);
  const offer = ts.offers.find((o) => o.road === road && o.trunk === trunk)!;
  const { network } = worldOf(state);
  if (sign) {
    ts.contracts.push({ ...offer, until: ym(state) + CONTRACT_MONTHS });
    ts.offers = ts.offers.filter((o) => o.road !== road);
    news.push({ kind: 'control', railroad: road, text: `The ${network.railroads.get(road)?.name} signs with the ${network.railroads.get(trunk)?.name} for ${Math.round(offer.share * 100)}% of what the ${network.railroads.get(trunk)?.short} earns on every through car, for ten years.` });
  } else {
    ts.offers = ts.offers.filter((o) => o !== offer);
  }
  refreshPairs(state);
}

/** Why you cannot break a road's contract, or null. */
export function breakProblem(state: RailGameState, road: string): string | null {
  if (!state.trunks?.contracts.some((k) => k.road === road)) return 'The road has no contract.';
  if (!canManage(state, road)) return 'You do not run the road.';
  return null;
}

/** Break a road's contract: its freight goes where it likes, and the trunk takes none of it for three years. Mutates the state. */
export function breakContract(state: RailGameState, road: string, news: RailNews[]): void {
  const ts = trunksOf(state);
  const k = ts.contracts.find((x) => x.road === road)!;
  ts.contracts = ts.contracts.filter((x) => x !== k);
  ts.embargoes.push({ road, trunk: k.trunk, until: ym(state) + EMBARGO_MONTHS });
  const { network } = worldOf(state);
  news.push({ kind: 'control', railroad: road, text: `The ${network.railroads.get(road)?.name} breaks its contract with the ${network.railroads.get(k.trunk)?.name}. The ${network.railroads.get(k.trunk)?.short} will take none of its cars for three years.` });
  refreshPairs(state);
}
