import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailGameState } from '../../sim/rail/railGame';
import { coin } from '../../sim/rail/money';
import { GOODS, hasRegionMarkets, regionOf, type Good } from '../../sim/rail/regionMarkets';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { turnedWord } from '../../sim/rail/turnedWord';
import { priceWhy, type PriceWhy } from '../../sim/rail/whyMarkets';
import type { DeskNotice } from './deskModel';
import { goodWord } from './whyView';

// Matters for the Desk from the regional markets: a price that has shot up or
// a good run short where your railroads trade in it, and freight your roads
// were offered and had no room for.

/** How far over its usual a price must stand, and what share of a region's wants must go unmet, to be put on the Desk. */
const SPIKE = 0.2;
const SHORT = 0.08;
/** Share of what a road was offered that it turned away, and the least tons of it. */
const TURNED = 0.15;
const TONS = 500;
/** The most matters of each kind. */
const PRICES = 2;
const ROADS = 2;

export function marketNotices(game: RailGameState, network: Network, roads: { id: string; name: string }[]): DeskNotice[] {
  const m = game.regionMarkets;
  if (!m || !hasRegionMarkets(game) || !roads.length) return [];
  const spikes: { why: PriceWhy; short: number; roads: string[]; weight: number }[] = [];
  for (const good of GOODS) for (const [region, row] of Object.entries(m.goods[good].rows)) {
    const short = row.short / Math.max(0.001, row.used + row.short);
    const near = roads.filter((r) => (game.companies[r.id]?.bulk?.[good]?.[0] ?? 0) > 0 && network.railroads.get(r.id)!.segments.some((s) => regionOf(game, s.from, network) === region || regionOf(game, s.to, network) === region));
    if (!near.length) continue;
    const why = priceWhy(game, good, region);
    if (!why || (why.against < 1 + SPIKE && short < SHORT)) continue;
    spikes.push({ why, short, roads: near.map((r) => r.name), weight: Math.max(why.against - 1, short) });
  }
  const out: DeskNotice[] = spikes.sort((a, b) => b.weight - a.weight).slice(0, PRICES).map(({ why, short, roads: near }) => {
    const at = network.cities.get(why.region)?.name ?? why.region;
    const off = Math.round((why.against - 1) * 100);
    return {
      id: `price:${why.good}:${why.region}`, priority: 2, context: near.length === 1 ? near[0]! : 'Your railroads',
      title: `${goodWord(why.good)} is ${short >= SHORT ? 'short' : 'costly'} at ${at}`,
      detail: [
        `${coin(why.price, 2)} a ton, ${Math.abs(off)}% ${off >= 0 ? 'over' : 'under'} the usual for ${MONTH_NAMES[m.month - 1]}`,
        ...(short >= SHORT ? [`${Math.round(short * 100)}% of what was wanted could not be had`] : []),
        ...why.causes.map((c) => c.text),
      ].join('. ') + '.',
      action: 'Review the markets', target: { drawer: 'markets', good: why.good },
    };
  });
  const turned = roads.flatMap((r) => {
    const best = GOODS.map((g) => ({ g, t: game.companies[r.id]?.bulk?.[g] ?? [0, 0, 0] as const })).filter(({ t }) => t[2] >= TONS && t[2] / t[0] >= TURNED).sort((a, b) => b.t[2] - a.t[2])[0];
    return best ? [{ r, good: best.g as Good, tons: best.t[2], share: best.t[2] / best.t[0] }] : [];
  }).sort((a, b) => b.tons - a.tons).slice(0, ROADS);
  for (const { r, good, tons, share } of turned) {
    // The superintendent's first word on it, when the road is yours and has one.
    const word = game.companies[r.id]?.controller === 'player' ? turnedWord(game, network, r.id, good) : undefined;
    const said = word?.by && word.main ? ` ${word.self ? 'By your reckoning' : `${word.by} says`} ${word.main}` : '';
    out.push({
    id: `cars:${r.id}`, priority: 2, context: r.name, title: 'Freight turned away',
    detail: `Last month it could not take ${Math.round(tons).toLocaleString('en-US')} tons of ${FREIGHT_LABEL[good].toLowerCase()}, ${Math.round(share * 100)}% of what it was offered.${said}`,
    action: 'Review the traffic', target: { road: r.id, tab: 'traffic' },
  });
  }
  return out;
}
