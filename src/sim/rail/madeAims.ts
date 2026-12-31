import { BOARD } from './control';
import { isBeyond, onMapCities } from './edgeTowns';
import { baronWorth } from './ending';
import { hash } from './executives';
import { roundFortune } from './fortune';
import { routeMiles } from './network';
import { historysOwn, throughWay, type Objective } from './objectives';
import { PAR, worldOf, type RailGameState } from './railGame';
import { baronActive } from './rivals';
import { pointMiles } from './towns';
import type { Baron } from './types';

// What a man of no history is after. A sandbox makes up barons, and lays
// roads of chance under the feet of real ones. Such a man looks at the map
// the month he has his first road and settles on one or two things that are
// there to be had, by his temper. After that he sticks to them.

/** Months he waits for a road of his own before he settles on something without one. */
const WAITS = 12;
/** The largest towns he considers, and how far off they may be. */
const TOWNS = 12;
const NEAR = 50;
const FAR = 450;
/** The most roads on his list. */
const LISTED = 3;
/** The least a road is long to be worth a place on it. */
const LONG = 30;

const luck = (state: RailGameState, b: Baron, what: string) => hash(`${state.seed}|aims|${b.id}|${what}`);

/** A great town on the end of somebody's rails that his own could reach through others. */
function throughAim(state: RailGameState, b: Baron, mine: string[]): Objective | undefined {
  const { network } = worldOf(state);
  const own = new Set(mine.flatMap((id) => network.railroads.get(id)?.segments.flatMap((s) => [s.from, s.to]) ?? []));
  const cities = [...onMapCities(network.cities.values())];
  const home = cities.filter((c) => own.has(c.id)).sort((x, y) => y.population - x.population)[0];
  if (!home) return undefined;
  const best = cities.filter((c) => !own.has(c.id)).sort((x, y) => y.population - x.population).slice(0, TOWNS)
    .map((c) => ({ c, miles: pointMiles([home.lon, home.lat], [c.lon, c.lat]) })).filter((x) => x.miles > NEAR && x.miles < FAR)
    .map((x) => ({ ...x, score: (x.c.population / (x.miles + 100)) * (0.6 + 0.8 * luck(state, b, x.c.id)) })).sort((x, y) => y.score - x.score)
    .find((x) => (throughWay(state, network, b, home.id, x.c.id)?.foreign ?? 0) > 0);
  return best && { kind: 'through', label: `One road from ${home.name} to ${best.c.name}`, from: home.id, to: best.c.id };
}

/** The roads that meet his own and have no master. */
function roadsAim(state: RailGameState, mine: string[]): Objective | undefined {
  const { network } = worldOf(state);
  const own = new Set(mine.flatMap((id) => network.railroads.get(id)?.segments.flatMap((s) => [s.from, s.to]) ?? []));
  const roads = Object.entries(state.companies)
    .filter(([id, c]) => c.controller === BOARD && !c.lease && !c.receivership && !isBeyond(id))
    .map(([id]) => ({ id, miles: routeMiles(network.railroads.get(id)!), meets: network.railroads.get(id)!.segments.some((s) => own.has(s.from) || own.has(s.to)) }))
    .filter((r) => r.miles >= LONG && (r.meets || !own.size)).sort((x, y) => y.miles - x.miles).slice(0, LISTED).map((r) => r.id);
  const short = network.railroads.get(mine[0] ?? '')?.short;
  if (!roads.length) return undefined;
  return { kind: 'roads', label: short ? `The roads that meet the ${short}` : 'A road of his own', roads, why: short ? 'It meets a road of his, and has no master.' : 'He wants a road of his own, and it has no master.' };
}

/** What his roads pay on par now. */
function paysNow(state: RailGameState, mine: string[]): number {
  const all = mine.map((id) => state.companies[id]!);
  return all.reduce((s, c) => s + c.shares * c.dividend, 0) / Math.max(1, all.reduce((s, c) => s + c.shares * PAR, 0));
}

/** What he settles on: the two things nearest his temper that the map has for him. */
function settle(state: RailGameState, b: Baron): Objective[] {
  const a = b.aims!;
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id && !isBeyond(id));
  const options: [number, () => Objective | undefined][] = [
    [Math.max(a.building, a.raiding) * 0.9 + 0.2 * luck(state, b, 'through'), () => throughAim(state, b, mine)],
    [a.raiding + 0.1, () => roadsAim(state, mine)],
    [a.pooling + (mine.length ? 0 : -1), () => ({ kind: 'dividends', label: 'Steady dividends', target: Math.max(0.07, Math.ceil(paysNow(state, mine) * 125) / 100) })],
    [0.55 + 0.3 * luck(state, b, 'fortune'), () => ({ kind: 'fortune', label: 'Three times what he has today', target: roundFortune(3 * Math.max(baronWorth(state, b.id), b.cash ?? 0, 100_000)) })],
  ];
  const out: Objective[] = [];
  for (const [, make] of options.sort((x, y) => y[0] - x[0])) {
    const o = out.length < 2 ? make() : undefined;
    if (o) out.push(o);
  }
  return out;
}

/** The men of no history settle on what they are after. Mutates the state. */
export function madeAimsMonth(state: RailGameState): void {
  if (!state.sandbox) return;
  for (const b of worldOf(state).scenario.barons) {
    if (!b.aims || b.firm || state.baronAims?.[b.id] || !baronActive(state, b) || historysOwn(state, b).length) continue;
    const since = b.arrives ? (state.year - b.arrives) * 12 + state.month - (b.arrivesMonth ?? 1) : state.worthHistory.length;
    if (since < WAITS && !Object.values(state.companies).some((c) => c.controller === b.id)) continue;
    (state.baronAims ??= {})[b.id] = settle(state, b);
  }
}

