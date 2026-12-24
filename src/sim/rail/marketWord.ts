import { PLAYER } from './control';
import { coin } from './money';
import type { MonthResult } from './operations';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { railIndex } from './railPrice';
import { furnacesNow, hasRegionMarkets, ordinaryPrice, regionOf, type Good } from './regionMarkets';
import { FREIGHT_LABEL } from './traffic';
import { earningsWhy } from './whyEarnings';
import { priceWhy, type PriceWhy } from './whyMarkets';

// What the papers make of the regional markets. When a price breaks away from
// its usual they say so once, with what did it and what follows from it, and
// each quarter they say why the earnings of a road you run are up or down.

/** How far a price must stand from its usual to be news, how many months it must have kept nearer before, and how many every other great market must have. */
const NEWS: Record<Good, number> = { grain: 0.15, coal: 0.18, iron: 0.2 };
const QUIET = 6;
const QUIET_ALL = 3;
/** The least of the country's trade in a good a market must do for its price to be news. */
const MARKET = 0.05;
/** How far a road's freight money must move on a year ago to be told of with a price. */
const FREIGHT = 0.1;
/** How far a road's net must move, as a share of its gross, to be news, and how many roads a quarter are written up. */
const EARNINGS = 0.08;
const ROADS = 2;

const LABEL: Record<Good, string> = { grain: 'Grain', coal: 'Coal', iron: 'Pig iron' };
const pct = (x: number) => `${Math.round(Math.abs(x) * 100)} percent`;

/** How many of a region's latest months, before the last, its price has kept nearer its usual than news is made of, on the side it now stands. */
function quietFor(state: RailGameState, good: Good, region: string, way: number): number {
  const m = state.regionMarkets!;
  const book = m.goods[good];
  const past = (book.history[region] ?? []).slice(0, -1).reverse();
  const ref = ordinaryPrice(state, good);
  const k = past.findIndex((p, i) => way * (p / (ref * book.norm![region]![(((m.month - 2 - i) % 12) + 12) % 12]!) - 1) >= NEWS[good]);
  return k < 0 ? past.length : k;
}

/** The road that lives most by a good in a region, one of yours if any does, and how its money from it stands against a year ago. */
function roadMoved(state: RailGameState, good: Good, region: string): { id: string; turn: number } | undefined {
  const { network } = worldOf(state);
  const rows = [...network.railroads.values()].flatMap((rr) => {
    const c = state.companies[rr.id];
    const now = c?.results.at(-1);
    const was = c?.results.at(-13);
    if (!c || !now || !was || !rr.segments.some((s) => regionOf(state, s.from, network) === region || regionOf(state, s.to, network) === region)) return [];
    const of = (r: MonthResult) => r.revenue[good] ?? 0;
    return of(was) > 0.05 * was.gross ? [{ id: rr.id, size: of(was) * (c.controller === PLAYER ? 100 : 1), turn: of(now) / of(was) - 1 }] : [];
  });
  return rows.sort((a, b) => b.size - a.size)[0];
}

/** Word of a price that broke away from its usual last month: what did it, and what follows. One a month at the most. */
export function priceNews(state: RailGameState): RailNews[] {
  const m = state.regionMarkets;
  if (!hasRegionMarkets(state) || !m) return [];
  const found: { why: PriceWhy; weight: number }[] = [];
  for (const good of Object.keys(m.goods) as Good[]) {
    const rows = Object.entries(m.goods[good].rows);
    const size = (r: (typeof rows)[number][1]) => r.made + r.used + r.exported;
    const all = rows.reduce((a, [, r]) => a + size(r), 0);
    const great = rows.filter(([, r]) => size(r) >= MARKET * all);
    for (const [region, row] of great) {
      const why = priceWhy(state, good, region);
      if (!why || Math.abs(why.against - 1) < NEWS[good] || !why.causes.length || why.causes[0]!.key === 'stores') continue;
      // One story to a crop or a strike: not again from the next market it reaches.
      const way = Math.sign(why.against - 1);
      if (quietFor(state, good, region, way) >= QUIET && great.every(([id]) => quietFor(state, good, id, way) >= QUIET_ALL)) found.push({ why, weight: Math.abs(why.against - 1) * Math.sqrt(size(row) / all) });
    }
  }
  const best = found.sort((a, b) => b.weight - a.weight)[0]?.why;
  if (!best) return [];
  const { network } = worldOf(state);
  const at = network.cities.get(best.region)?.name ?? best.region;
  const up = best.against > 1;
  const said = [`${LABEL[best.good]} ${up ? 'is up' : 'is down'} to ${coin(best.price, 2)} a ton at ${at}, ${pct(best.against - 1)} ${up ? 'over' : 'under'} the usual for the month`, ...best.causes.map((c) => c.text)];
  if (best.good === 'iron') {
    const rails = railIndex(state) - 1;
    if (Math.abs(rails) >= 0.04 && rails > 0 === up) said.push(`Rails go with it, and new track costs ${up ? 'more' : 'less'} to lay`);
  }
  if (best.good === 'coal') {
    const work = furnacesNow(state)[best.region] ?? 1;
    if (up && work < 0.96) said.push('The furnaces there are making less iron for the price of it');
    if (!up && work > 1.04) said.push('The furnaces there are making more iron for it');
  }
  const road = roadMoved(state, best.good, best.region);
  if (road && Math.abs(road.turn) >= FREIGHT) said.push(`The ${network.railroads.get(road.id)!.short} took in ${pct(road.turn)} ${road.turn > 0 ? 'more' : 'less'} on ${FREIGHT_LABEL[best.good].toLowerCase()} than a year ago`);
  return [{ kind: 'market', ...(road && state.companies[road.id]?.controller === PLAYER ? { railroad: road.id } : {}), text: `${said.join('. ')}.` }];
}

/** Word each quarter of why the earnings of the roads you run moved on a year ago. */
export function earningsNews(state: RailGameState): RailNews[] {
  if (state.month % 3 !== 1 || !hasRegionMarkets(state)) return [];
  const { network } = worldOf(state);
  return Object.entries(state.companies).flatMap(([id, c]) => {
    const why = c.controller === PLAYER ? earningsWhy(state, id) : null;
    const way = Math.sign(why?.change ?? 0);
    const part = why?.parts.find((p) => Math.sign(p.change) === way && p.why);
    if (!why || !part || Math.abs(why.change) < EARNINGS * why.gross) return [];
    const money = (x: number) => `${x < 0 ? 'a loss of ' : ''}${coin(Math.round(Math.abs(x) / 100) * 100)}`;
    const cost = part.key === 'running' || part.key === 'upkeep' || part.key === 'interest';
    const moved = `${part.label} ${cost ? `took ${coin(Math.round(Math.abs(part.change) / 100) * 100)} ${way > 0 ? 'less' : 'more'}` : `brought ${coin(Math.round(Math.abs(part.change) / 100) * 100)} ${way > 0 ? 'more' : 'less'}`}`;
    return [{ size: Math.abs(why.change), item: { kind: 'finance' as const, railroad: id, text: `The ${network.railroads.get(id)!.short} netted ${money(why.now)} in the last three months, against ${money(why.before)} a year before. ${moved}. ${part.why}.` } }];
  }).sort((a, b) => b.size - a.size).slice(0, ROADS).map((x) => x.item);
}
