import { worldOf, type RailGameState, type RailNews } from './railGame';

// Each road's own log: every item in the news about it, kept with the road
// long after the Gazette's back numbers are gone.

export interface RoadLogEntry {
  year: number;
  month: number;
  day?: number;
  kind: RailNews['kind'];
  text: string;
}

/** Entries a road keeps, the oldest dropped first. */
export const ROAD_LOG_MAX = 120;

/** The roads an item is about: the one it names as its own, or any it mentions by name. */
export function roadsIn(state: RailGameState, n: RailNews): string[] {
  const out = new Set<string>();
  if (n.railroad) out.add(n.railroad);
  for (const rr of worldOf(state).network.railroads.values()) {
    if (out.has(rr.id)) continue;
    if (n.text.includes(rr.name) || (rr.short.length >= 3 && (n.text.includes(`the ${rr.short}`) || n.text.includes(`The ${rr.short}`)))) out.add(rr.id);
  }
  return [...out];
}

function add(log: Record<string, RoadLogEntry[]>, id: string, e: RoadLogEntry): void {
  const list = (log[id] ??= []);
  list.unshift(e);
  if (list.length > ROAD_LOG_MAX) list.length = ROAD_LOG_MAX;
}

/** A game saved before the logs were kept starts them from the Gazette's back numbers. */
function seed(state: RailGameState): Record<string, RoadLogEntry[]> {
  const log: Record<string, RoadLogEntry[]> = {};
  for (const m of [...state.archive].reverse()) {
    for (const n of m.items) for (const id of roadsIn(state, n)) add(log, id, { year: m.year, month: m.month, ...(n.day ? { day: n.day } : {}), kind: n.kind, text: n.text });
  }
  return log;
}

/** Enter a month's news in the logs of the roads it concerns. Mutates the state. */
export function logRoads(state: RailGameState, year: number, month: number, items: RailNews[]): void {
  const log = (state.roadLog ??= seed(state));
  // Within the month, the earliest day goes in first so the latest ends up on top.
  for (const n of [...items].sort((a, b) => (a.day ?? 0) - (b.day ?? 0))) {
    for (const id of roadsIn(state, n)) add(log, id, { year, month, ...(n.day ? { day: n.day } : {}), kind: n.kind, text: n.text });
  }
}

/** A road's log, newest first, with this month's news on top. */
export function roadLog(state: RailGameState, id: string): RoadLogEntry[] {
  const now = state.news.filter(n => state.finished || (n.day ?? 1) <= state.clock.day).sort((a, b) => (b.day ?? 0) - (a.day ?? 0)).filter((n) => roadsIn(state, n).includes(id))
    .map((n) => ({ year: state.year, month: state.month, ...(n.day ? { day: n.day } : {}), kind: n.kind, text: n.text }));
  return [...now, ...((state.roadLog ?? seed(state))[id] ?? [])];
}
