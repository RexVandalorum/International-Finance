import { BOARD, CROWN, PLAYER } from './control';
import { baronWorth } from './ending';
import { routeMiles } from './network';
import { heirOf, objectivesOf, progressOn, runs, throughWay, writtenFor, type Objective } from './objectives';
import { trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { minded } from './rivalMind';
import { baronActive } from './rivals';
import type { Baron } from './types';
import { whoName } from './grudges';

// When what a man is after is out of his reach for good, he settles for the
// next best thing. A road is out of reach while the man in its chair holds
// more than half of it, or while it is leased to him. If the way opens again
// he goes back to what he wanted first.

/** An objective given up, and what he is after in its place. */
export interface Goal {
  /** The label of the one given up. */
  lost: string;
  now?: Objective;
  /** The month the way to it was shut, or was opened again. */
  since: number;
}

/** Months the way must be shut before he gives it up, and open before he takes it up again. */
export const SHUT_MONTHS = 24;
export const OPEN_MONTHS = 12;

/** What the men of history would have settled for, the best first. */
const NEXT: Record<string, Objective[]> = {
  vanderbilt: [
    { kind: 'through', label: 'One road New York to Buffalo', from: 'new-york', to: 'buffalo' },
    { kind: 'dividends', label: 'Eight percent on his roads', target: 0.08 },
  ],
  thomson: [{ kind: 'dividends', label: 'Ten percent for Philadelphia', target: 0.1 }],
  scott: [{ kind: 'dividends', label: 'Ten percent for Philadelphia', target: 0.1 }],
  garrett: [{ kind: 'dividends', label: 'Ten percent for Baltimore', target: 0.1 }],
};

const monthOf = (state: RailGameState) => state.year * 12 + state.month - 1;

/** Whether a road is out of a man's reach while things stand as they do. */
export function outOfReach(state: RailGameState, b: Baron, road: string): boolean {
  const id = heirOf(state, road);
  const c = state.companies[id];
  if (!c) return true;
  if (runs(state, b.id, id)) return false;
  if (c.lease) return outOfReach(state, b, c.lease.to);
  if (c.controller === BOARD) return false;
  if (c.controller === CROWN) return true;
  return (c.controller === PLAYER ? state.holdings[id] ?? 0 : c.stakes[c.controller] ?? 0) > c.shares / 2;
}

/** The road that shuts him out of an objective, when he cannot get there by any other. */
export function shutBy(state: RailGameState, b: Baron, o: Objective): string | undefined {
  const { network } = worldOf(state);
  if (o.kind === 'through') {
    const shut = new Set(Object.keys(state.companies).filter((id) => outOfReach(state, b, id)));
    if (!shut.size || throughWay(state, network, b, o.from!, o.to!, shut)) return undefined;
    return throughWay(state, network, b, o.from!, o.to!)?.legs.find((l) => shut.has(l.road))?.road;
  }
  if (o.kind === 'roads' || o.kind === 'keep') {
    // A sandbox may be without the road he is known for.
    const left = [...new Set((o.roads ?? []).map((id) => heirOf(state, id)))].filter((id) => state.companies[id] && !runs(state, b.id, id));
    return left.length && left.every((id) => outOfReach(state, b, id)) ? left[0] : undefined;
  }
  return undefined;
}

/** The best road he might still get: one that meets his own and has no master, by what it earns. */
function bestLeft(state: RailGameState, b: Baron): Objective | undefined {
  const { network } = worldOf(state);
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id);
  const reach = new Set(mine.flatMap((id) => network.railroads.get(id)?.segments.flatMap((s) => [s.from, s.to]) ?? []));
  const best = Object.entries(state.companies)
    .filter(([id, c]) => c.controller === BOARD && !c.lease && !c.receivership && routeMiles(network.railroads.get(id)!) > 40 && (!mine.length || network.railroads.get(id)!.segments.some((s) => reach.has(s.from) || reach.has(s.to))))
    .sort(([, x], [, y]) => trailing(y.results).net - trailing(x.results).net)[0];
  const r = best && network.railroads.get(best[0]);
  return r ? { kind: 'roads', label: `Control of the ${r.short}`, roads: [r.id], why: 'It is the best road he can still get.' } : undefined;
}

/** What he settles for. */
export function secondBest(state: RailGameState, b: Baron): Objective | undefined {
  const had = objectivesOf(state, b);
  const road = (b.aims?.raiding ?? 0) >= 0.6 ? bestLeft(state, b) : undefined;
  // A man with no road to run has only his money to look after.
  const last: Objective = Object.values(state.companies).some((c) => c.controller === b.id) ? { kind: 'dividends', label: 'Steady dividends', target: 0.07 } : { kind: 'fortune', label: 'Double what he has left', target: Math.max(1_000_000, Math.round(2 * baronWorth(state, b.id))) };
  const all: Objective[] = [...(NEXT[b.id] ?? []), ...(road ? [road] : []), last];
  return all.find((o) => !had.some((h) => h.label === o.label || (h.kind === o.kind && (o.kind === 'dividends' || o.kind === 'fortune'))) && progressOn(state, b, o).value < 1 && !shutBy(state, b, o));
}

/** The barons look again at what they are after. Mutates the state. */
export function goalsMonth(state: RailGameState, news: RailNews[]): void {
  if (!minded(state)) return;
  const short = (id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
  const lower = (s: string) => s.replace(/^./, (m) => m.toLowerCase());
  for (const b of worldOf(state).scenario.barons) {
    if (!b.aims || b.firm || !baronActive(state, b)) { if (state.baronGoals?.[b.id]) delete state.baronGoals[b.id]; continue; }
    const goals = state.baronGoals?.[b.id] ?? [];
    for (const o of writtenFor(state, b)) {
      const by = shutBy(state, b, o);
      const g = goals.find((x) => x.lost === o.label);
      const given = !!g?.now;
      if (!g) {
        if (by) ((state.baronGoals ??= {})[b.id] ??= []).push({ lost: o.label, since: monthOf(state) });
      } else if (!given) {
        // Thinking it over.
        if (!by) state.baronGoals![b.id] = state.baronGoals![b.id]!.filter((x) => x !== g);
        else if (monthOf(state) - g.since >= SHUT_MONTHS) {
          const now = secondBest(state, b);
          if (!now) continue;
          g.now = now;
          g.since = monthOf(state);
          const c = state.companies[by]!;
          news.push({ kind: 'rivals', railroad: by, barons: [b.id], text: `${b.name} gives up on "${o.label}". ${c.controller === PLAYER ? 'You hold' : `${whoName(state, c.controller)} holds`} the ${short(by)} too firmly. He turns to the next best thing, ${lower(now.label)}.` });
        }
      } else if (by) {
        g.since = monthOf(state);
      } else if (monthOf(state) - g.since >= OPEN_MONTHS) {
        state.baronGoals![b.id] = state.baronGoals![b.id]!.filter((x) => x !== g);
        news.push({ kind: 'rivals', barons: [b.id], text: `The way is open again, and ${b.name} goes back to what he wanted first, "${o.label}".` });
      }
    }
    if (state.baronGoals?.[b.id] && !state.baronGoals[b.id]!.length) delete state.baronGoals[b.id];
  }
}
