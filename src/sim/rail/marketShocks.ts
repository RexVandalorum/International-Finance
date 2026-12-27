import { bell } from './cycle';
import { cropYear } from './economy';
import { hash } from './executives';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { marketMapOf, type CoalField, type FloodRiver } from './scenarios/marketRegions';
import { onRecord } from './winter';

// What upsets the regional markets: harvests that turn out better in one
// region than in another, miners who go out, and rivers that come over the
// tracks. The game follows the record where there is one. Elsewhere, and in a
// sandbox off the record, they come by the seed and the date. All of it can be
// told from the date alone, so nothing here is kept in the save, and it draws
// on no random stream.

type Game = Pick<RailGameState, 'seed' | 'scenarioId' | 'year' | 'month' | 'sandbox'>;

/** How far one region's harvest strays from the country's, as a share of it, and the least and most it can bring. */
const CROP_SPREAD = 0.1;
const CROP_RANGE: [number, number] = [0.55, 1.45];
/** Share of a field's coal a strike keeps in the ground. Some pits work on, and some coal is stacked at the heads. */
const STRUCK = 0.65;
/** Chance in a month that the miners of a field with no record go out, and the longest they stay. */
const STRIKE_CHANCE = 0.006;
const LONGEST = 4;
/** Chance of a flood on a river with no record, by the month. */
const FLOOD_CHANCE = [0.012, 0.025, 0.04, 0.035, 0.015, 0.01, 0, 0, 0.004, 0.006, 0.004, 0.006];
/** Share of the month's grain and coal that gets along the track beside a river in flood. */
export const FLOOD_PASS = 0.5;

/**
 * Each region's harvest this crop year against an ordinary one. They stray
 * about the country's, which they add up to: `shares` says how much of the
 * grain each grows.
 */
export function regionCrops(state: Game, ids: string[], shares: number[], country: number): number[] {
  const year = cropYear(state.year, state.month);
  const luck = ids.map((id) => CROP_SPREAD * Math.max(-2.5, Math.min(2.5, bell(`${state.seed}|crop|${id}|${year}`))));
  const mean = luck.reduce((s, l, i) => s + l * shares[i]!, 0);
  return luck.map((l) => Math.min(CROP_RANGE[1], Math.max(CROP_RANGE[0], country * (1 + l - mean))));
}

export interface CoalStrike {
  field: CoalField;
  /** The month the men went out, counted from the year nought. */
  since: number;
}

const monthOf = (year: number, month: number) => year * 12 + month - 1;

/** The coal fields whose miners are out in a month, this one when none is given. */
export function coalStrikes(state: Game, at = monthOf(state.year, state.month)): CoalStrike[] {
  const out: CoalStrike[] = [];
  for (const field of marketMapOf(state.scenarioId)?.fields ?? []) {
    let since: number | undefined;
    if (field.strikes && onRecord(state)) since = field.strikes.map(([a, b]) => [monthOf(...a), monthOf(...b)] as const).find(([a, b]) => at >= a && at <= b)?.[0];
    else for (let k = 0; k < LONGEST; k++) {
      const key = `${state.seed}|coal strike|${field.id}|${at - k}`;
      if (hash(key) < STRIKE_CHANCE && k < 1 + Math.floor(hash(`${key}|months`) * LONGEST)) since = at - k;
    }
    if (since !== undefined) out.push({ field, since });
  }
  return out;
}

/** Share of each town's coal a strike keeps in the ground this month. */
export function cutAt(state: Game): Record<string, number> {
  return Object.fromEntries(coalStrikes(state).flatMap((s) => s.field.towns.map((t) => [t, STRUCK])));
}

/** The rivers in flood this month. */
export function floodsNow(state: Game): FloodRiver[] {
  const map = marketMapOf(state.scenarioId);
  return (map?.rivers ?? []).filter((r) => (r.floods && onRecord(state)
    ? r.floods.some(([y, m]) => y === state.year && m === state.month)
    : hash(`${state.seed}|flood|${r.name}|${state.year}|${state.month}`) < (map?.floodMonths ?? FLOOD_CHANCE)[state.month - 1]!));
}

/** Names in a sentence. */
export const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!);
const fields = (s: CoalStrike[]) => `the ${listed(s.map((x) => x.field.name))} ${s.length > 1 ? 'fields' : 'field'}`;

/** Word of the month's strikes and floods, as it opens. */
export function shockNews(state: RailGameState): RailNews[] {
  const news: RailNews[] = [];
  if (!marketMapOf(state.scenarioId)) return news;
  const now = monthOf(state.year, state.month);
  const out = coalStrikes(state);
  const before = coalStrikes(state, now - 1);
  const began = out.filter((s) => s.since === now);
  const ended = before.filter((s) => !out.some((o) => o.field === s.field));
  if (began.length) news.push({ kind: 'market', text: `The miners of ${fields(began)} go out over wages. Little coal comes up, the coal cars stand idle, and the towns that burn it draw down their yards.` });
  if (ended.length) news.push({ kind: 'market', text: `The miners of ${fields(ended)} go back to work. The mines are raising coal again, and there are empty yards to fill.` });
  const { cities, edges } = worldOf(state).network;
  for (const r of floodsNow(state)) {
    const railed = r.towns.filter((t) => (edges.get(t)?.length ?? 0) > 0);
    const around = listed((railed.length ? railed : r.towns).slice(0, 2).map((t) => cities.get(t)?.name ?? t));
    news.push({ kind: 'event', text: railed.length
      ? `The ${r.name} is over its banks. Track is under water around ${around}, and grain and coal go round or wait for it to fall.`
      : `The ${r.name} is over its banks around ${around}, and the country roads are under water.` });
  }
  return news;
}
