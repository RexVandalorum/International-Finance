import { PLAYER } from './control';
import { baronWorth } from './ending';
import { isBeyond } from './edgeTowns';
import { fortuneScale, roundFortune } from './fortune';
import { coin } from './money';
import type { Network } from './network';
import { PAR, worldOf, type RailGameState } from './railGame';
import { WRITTEN, type Objective } from './objectivesBook';
import type { Baron } from './types';

// What each rival baron is after, and how near he is to it. The men of
// history have their objectives written down in objectivesBook.ts; anyone
// else has them read off his aims. This file only measures them. What a
// baron does about them is chosen in rivalMind.ts.

export type { Objective, ObjectiveKind } from './objectivesBook';

export interface Progress {
  objective: Objective;
  /** How far along, from 0 to 1. */
  value: number;
  /** One line on where it stands. */
  detail: string;
}

/** What a baron is after now: his objectives, with the next best thing in place of any he has had to give up (secondBest.ts). */
export function objectivesOf(state: RailGameState, b: Baron): Objective[] {
  const goals = state.baronGoals?.[b.id];
  const all = writtenFor(state, b);
  return goals ? all.map((o) => goals.find((g) => g.lost === o.label)?.now ?? o) : all;
}

/** What history has down for him, as far as this game's map has the roads for it. */
export function historysOwn(state: RailGameState, b: Baron): Objective[] {
  const all = WRITTEN[state.scenarioId]?.[b.id] ?? [];
  const world = state.sandbox;
  if (!world || !all.length) return all;
  // On roads of chance history's goals are nowhere to be found.
  if (world.madeRoads) return [];
  const { startYear } = worldOf(state).scenario;
  const scale = fortuneScale(startYear - (world.shift ?? 0), startYear);
  return all.filter((o) => !o.roads || o.roads.some((r) => !world.closed?.includes(r)))
    .map((o) => (o.kind === 'fortune' && scale !== 1 ? { ...o, target: roundFortune(o.target! * scale) } : o));
}

/** What he set out for: written down for a man of history, settled on by a man of none (madeAims.ts), or read off his aims. */
export function writtenFor(state: RailGameState, b: Baron): Objective[] {
  const written = historysOwn(state, b);
  if (written.length) return written;
  const made = state.baronAims?.[b.id];
  if (made?.length) return made;
  const a = b.aims;
  const out: Objective[] = [];
  if (a?.plans?.length) out.push({ kind: 'build', label: 'Build the lines on his plans' });
  if (a?.targets?.length) out.push({ kind: 'roads', label: 'Take the roads he wants', roads: a.targets.slice(0, 6) });
  if (out.length < 2) {
    if ((a?.pooling ?? 0) >= 0.6) out.push({ kind: 'dividends', label: 'Steady dividends', target: 0.07 });
    else out.push({ kind: 'fortune', label: 'Double his fortune', target: 2 * (b.cash || 500_000) });
  }
  return out.slice(0, 2);
}

/** The road a line of another day is part of now, where it has been taken into another. */
export function heirOf(state: Pick<RailGameState, 'companies' | 'merged'>, id: string): string {
  let at = id;
  for (let i = 0; i < 20 && !state.companies[at] && state.merged?.[at]; i++) at = state.merged[at]!;
  return at;
}

/** The road that runs a line: its lessee where it is leased, else itself. */
function runner(state: RailGameState, id: string): string {
  return state.companies[id]?.lease?.to ?? id;
}

/** Whether a baron runs a line, directly or through a road of his that leases it. */
export function runs(state: RailGameState, baronId: string, id: string): boolean {
  const c = state.companies[id];
  if (!c) return false;
  if (c.controller === baronId) return true;
  const by = runner(state, id);
  return by !== id && state.companies[by]?.controller === baronId;
}

export interface Leg { road: string; from: string; to: string; miles: number; mine: boolean }
interface Way { foreign: number; total: number; legs: Leg[] }

/** What a mile of a road he has set his heart on counts for against another man's, when he looks for his way through. */
const PREFERS = 0.8;

/** The way from one city to another with the fewest miles on other men's rails, sooner by the roads he has on his list than by others, and by none of those he cannot have. Null when no track joins them. */
export function throughWay(state: RailGameState, network: Network, b: Baron, from: string, to: string, without?: ReadonlySet<string>): Way | null {
  const listed = new Set([...objectivesOf(state, b).flatMap((o) => o.roads ?? []), ...(b.aims?.targets ?? [])].map((id) => heirOf(state, id)));
  const edges = new Map<string, Leg[]>();
  const add = (a: string, b: string, miles: number, mine: boolean, road: string) => {
    if (!edges.has(a)) edges.set(a, []);
    edges.get(a)!.push({ road, from: a, to: b, miles, mine });
  };
  for (const r of network.railroads.values()) {
    if (isBeyond(r.id) || without?.has(r.id)) continue;
    const mine = runs(state, b.id, r.id);
    for (const s of r.segments) {
      add(s.from, s.to, s.miles, mine, r.id);
      add(s.to, s.from, s.miles, mine, r.id);
    }
  }
  // Fewest foreign miles first, then the shortest way among those.
  interface At { foreign: number; total: number; toll: number; by?: Leg }
  const cost = (w: At) => w.toll * 1000 + w.total;
  const best = new Map<string, At>([[from, { foreign: 0, total: 0, toll: 0 }]]);
  const open = new Set([from]);
  while (open.size) {
    let here = '';
    for (const c of open) if (!here || cost(best.get(c)!) < cost(best.get(here)!)) here = c;
    open.delete(here);
    if (here === to) {
      const legs: Leg[] = [];
      for (let by = best.get(to)!.by; by; by = best.get(by.from)!.by) legs.unshift(by);
      const { foreign, total } = best.get(to)!;
      return { foreign, total, legs };
    }
    const w = best.get(here)!;
    for (const e of edges.get(here) ?? []) {
      const next = { foreign: w.foreign + (e.mine ? 0 : e.miles), total: w.total + e.miles, toll: w.toll + (e.mine ? 0 : e.miles * (listed.has(e.road) ? PREFERS : 1)), by: e };
      const had = best.get(e.to);
      if (!had || cost(next) < cost(had)) {
        best.set(e.to, next);
        open.add(e.to);
      }
    }
  }
  return null;
}

/** Whether a road's track joins two cities. */
function joins(network: Network, road: string, from: string, to: string): boolean {
  const r = network.railroads.get(road);
  if (!r) return false;
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const here = queue.shift()!;
    if (here === to) return true;
    for (const s of r.segments) {
      const next = s.from === here ? s.to : s.to === here ? s.from : null;
      if (next && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

const millions = (x: number) => `${coin(x / 1_000_000, 1)} million`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** How near a baron is to one objective. */
export function progressOn(state: RailGameState, b: Baron, o: Objective): Progress {
  const { network } = worldOf(state);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id);
  switch (o.kind) {
    case 'through': {
      const way = throughWay(state, network, b, o.from!, o.to!);
      if (!way) return { objective: o, value: 0, detail: `No track yet joins ${city(o.from!)} and ${city(o.to!)}` };
      const own = way.total - way.foreign;
      if (way.foreign === 0) return { objective: o, value: 1, detail: `His rails run all ${way.total.toLocaleString('en-US')} miles` };
      return { objective: o, value: clamp(own / Math.max(1, way.total)), detail: `His rails run ${own.toLocaleString('en-US')} of ${way.total.toLocaleString('en-US')} miles` };
    }
    case 'roads': {
      // A road taken into another counts with the one it is part of now.
      const roads = [...new Set((o.roads ?? []).map((id) => heirOf(state, id)))].filter((id) => state.companies[id]);
      const held = roads.filter((id) => runs(state, b.id, id));
      const left = roads.filter((id) => !held.includes(id));
      return {
        objective: o,
        value: roads.length ? held.length / roads.length : 0,
        detail: !roads.length ? 'None of them is built yet' : `Holds ${held.length} of ${roads.length}${left.length ? `, still wants the ${left.slice(0, 3).map(short).join(', the ')}` : ''}`,
      };
    }
    case 'build': {
      const plans = b.aims?.plans ?? [];
      const done = plans.filter(([road, from, to]) => joins(network, road, from, to));
      const next = plans.find((p) => !done.includes(p));
      return {
        objective: o,
        value: plans.length ? done.length / plans.length : 1,
        detail: next ? `${done.length} of ${plans.length} lines built, next ${city(next[1])} to ${city(next[2])}` : `All ${plans.length} lines built`,
      };
    }
    case 'dividends': {
      if (!mine.length) return { objective: o, value: 0, detail: 'Controls no road to pay them' };
      let shares = 0;
      let paid = 0;
      for (const id of mine) {
        const c = state.companies[id]!;
        shares += c.shares;
        paid += c.shares * c.dividend;
      }
      const rate = paid / Math.max(1, shares * PAR);
      return { objective: o, value: clamp(rate / (o.target ?? 0.07)), detail: `His roads pay ${pct(rate)} on par, he wants ${pct(o.target ?? 0.07)}` };
    }
    case 'fortune': {
      const worth = baronWorth(state, b.id);
      return { objective: o, value: clamp(worth / (o.target ?? 1)), detail: `Worth about ${millions(worth)} of the ${millions(o.target ?? 0)} he wants` };
    }
    case 'keep': {
      const road = heirOf(state, o.roads?.[0] ?? '');
      const c = state.companies[road];
      if (!c) return { objective: o, value: 0, detail: 'There is no such road now' };
      if (runs(state, b.id, road)) return { objective: o, value: 1, detail: `Holds the ${short(road)}, ${pct((c.stakes[b.id] ?? 0) / c.shares)} of its stock` };
      const who = c.controller === PLAYER ? 'you' : 'another';
      return { objective: o, value: clamp((c.stakes[b.id] ?? 0) / (c.shares * 0.5)), detail: `Lost the ${short(road)} to ${who}, holds ${pct((c.stakes[b.id] ?? 0) / c.shares)}` };
    }
  }
}

/** How near a baron is to each of his objectives. */
export function progressOf(state: RailGameState, b: Baron): Progress[] {
  return objectivesOf(state, b).map((o) => progressOn(state, b, o));
}
