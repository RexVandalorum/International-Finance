import { PLAYER } from './control';
import { isSouth } from './era';
import { hash } from './executives';
import { cur } from './money';
import { routeMiles } from './network';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import type { Gauge } from './types';

// The day the South changed its gauge. Its roads were laid five feet wide and
// the rest of the country's at four feet eight and a half inches, so every car
// from Atlanta to New York was unloaded or jacked onto other wheels on the
// way. The Illinois Central's line to New Orleans went over in 1881 and the
// Mobile and Ohio in the summer of 1885, and that settled it. The managers met
// at Atlanta in February 1886 and named a day. On the 31st of May and the 1st
// of June every gang in the South drew the spikes and moved one rail three
// inches, more than thirteen thousand miles of it.
//
// A road that has paid for its change goes over on the day with the rest, and
// pays far less than it would alone. One that has not is an island: no car of
// its neighbors will run on its rails until it changes too.

/** The change, by the scenario's own calendar: word of it, the meeting that names the day, and the day. */
export const NOTICE: readonly [number, number] = [1885, 7];
export const CONVENTION: readonly [number, number] = [1886, 2];
export const GAUGE_DAY: readonly [number, number] = [1886, 5];

/** What a Southern road's change costs a mile: by itself, and along with every other road. */
export const ALONE_PER_MILE = 1_000;
export const TOGETHER_PER_MILE = 300;
/** Months other roads pay toward the day, from December to May. */
const SAVING_MONTHS = 6;

/** The roads that went over before the rest, with the lines north. */
const EARLY: { at: readonly [number, number]; roads: string[]; text: string }[] = [
  { at: [1881, 7], roads: ['new-orleans-jackson', 'mississippi-central'], text: 'In one day the Illinois Central\'s men move a rail the whole way from the Ohio to New Orleans, and the line south of the river takes Northern cars.' },
  { at: [1885, 7], roads: ['mobile-ohio'], text: 'The Mobile and Ohio changes to the standard gauge in a day, five hundred miles of it. It can now send a car from the Gulf to Chicago, and its rivals cannot.' },
];

export interface GaugeDay {
  /** The day is past: roads of different gauges in the South no longer trade cars. */
  done?: boolean;
  /** Months of saving other managements have put into a road's change. */
  saved: Record<string, number>;
  /** Roads that missed the day, and the month they will be ready, counted from year 0. */
  late: Record<string, number>;
}

const no = (at: readonly [number, number]) => at[0] * 12 + at[1] - 1;
/** Months since year 0 by the scenario's own calendar, whatever a sandbox has moved it to. */
const clock = (s: Pick<RailGameState, 'year' | 'month' | 'sandbox'>) => (s.year - (s.sandbox?.shift ?? 0)) * 12 + s.month - 1;

type Dated = Pick<RailGameState, 'scenarioId' | 'year' | 'month' | 'sandbox' | 'gaugeDay'>;

/** The day has been talked of and is still to come. */
export function gaugeDayAhead(state: Dated): boolean {
  return isSouth(state.scenarioId) && !state.gaugeDay?.done && clock(state) > no(NOTICE) && clock(state) <= no(GAUGE_DAY);
}

/** The gauge a company chartered now would lay. */
export function newRoadGauge(state: Dated): Gauge {
  return isSouth(state.scenarioId) && clock(state) <= no(GAUGE_DAY) ? 'broad' : 'standard';
}

/** What a mile of the change costs a Southern road now, before the costs of the day; undefined elsewhere. */
export function southernPerMile(state: Dated, railroad: string): number | undefined {
  if (!isSouth(state.scenarioId)) return undefined;
  if (!gaugeDayAhead(state)) return ALONE_PER_MILE;
  // What another management has laid by for the day is there for whoever takes the road.
  return TOGETHER_PER_MILE * (1 - Math.min(1, (state.gaugeDay?.saved[railroad] ?? 0) / SAVING_MONTHS));
}

/** Roads of yours on the five-foot gauge with nothing paid toward the day. */
export function unready(state: RailGameState): string[] {
  return [...worldOf(state).network.railroads.values()]
    .filter((r) => r.gauge === 'broad' && r.segments.length && state.companies[r.id]?.controller === PLAYER && !state.regauges?.some((x) => x.railroad === r.id && x.gauge === 'standard'))
    .map((r) => r.id);
}

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and the ${names.at(-1)}`);

/** The month's part in the change of gauge. Runs after the contracts have been billed. Mutates the state. */
export function gaugeDayMonth(state: RailGameState, news: RailNews[]): void {
  if (!isSouth(state.scenarioId)) return;
  const now = clock(state);
  const { network } = worldOf(state);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const broad = (id: string) => network.railroads.get(id)?.gauge === 'broad';
  const switched: string[] = [];

  for (const e of EARLY) {
    if (no(e.at) !== now) continue;
    const over = e.roads.filter((id) => state.companies[id] && state.companies[id]!.controller !== PLAYER && broad(id));
    if (!over.length) continue;
    switched.push(...over);
    news.push({ kind: 'building', railroad: over[0], text: e.text });
  }
  if (now === no(NOTICE)) {
    news.push({ kind: 'building', text: 'The Mobile and Ohio has forced the question. The managers of the five-foot roads agree that the South must change its gauge together, on one day next year. A road that pays for its change beforehand will move its rail with the rest, at a third of what it costs alone.' });
  }
  if (now === no(CONVENTION)) {
    const mine = unready(state);
    news.push({ kind: 'building', text: `The managers meet at Atlanta and name the day. From the 31st of May to the 1st of June, 1886, every five-foot road in the South will move its west rail in three inches. After it no road will take a car of the old gauge.${mine.length ? ` Your ${list(mine.map(short))} ${mine.length > 1 ? 'have' : 'has'} let no contract.` : ''}`.replace('1886', String(1886 + (state.sandbox?.shift ?? 0))) });
  }
  if (now > no(NOTICE) && now <= no(GAUGE_DAY) && no(GAUGE_DAY) - now < SAVING_MONTHS) {
    // The other managements lay by a sixth of the cost each month, those that can.
    const day = (state.gaugeDay ??= { saved: {}, late: {} });
    for (const rr of network.railroads.values()) {
      const c = state.companies[rr.id];
      if (!c || rr.gauge !== 'broad' || !rr.segments.length || c.controller === PLAYER || c.receivership > 0) continue;
      const cost = (routeMiles(rr) * TOGETHER_PER_MILE * state.costLevel) / SAVING_MONTHS;
      if (c.distress && c.treasury < 0) continue;
      c.treasury -= Math.round(cost);
      c.invested += Math.round(cost);
      day.saved[rr.id] = (day.saved[rr.id] ?? 0) + 1;
    }
  }
  if (now === no(GAUGE_DAY)) switched.push(...theDay(state, news));
  // Those who missed it come over as they find the money. A road of yours pays its own way.
  if (state.gaugeDay?.done) {
    for (const [id, due] of Object.entries(state.gaugeDay.late)) {
      const c = state.companies[id];
      if (!c || !broad(id) || c.controller === PLAYER) { delete state.gaugeDay.late[id]; continue; }
      if (now < due) continue;
      delete state.gaugeDay.late[id];
      switched.push(id);
      news.push({ kind: 'building', railroad: id, text: `The ${short(id)}, left behind when the South changed its gauge, moves its rail at last, and its neighbors take its cars again.` });
    }
    // A road you have lost, or one founded since on the old plan, is not left on an island for good.
    for (const rr of network.railroads.values()) {
      const c = state.companies[rr.id];
      if (rr.gauge === 'broad' && rr.segments.length && c && c.controller !== PLAYER && !switched.includes(rr.id)) state.gaugeDay.late[rr.id] ??= now + 6;
    }
  }
  if (switched.length) state.gauges = { ...state.gauges, ...Object.fromEntries(switched.map((id) => [id, 'standard' as const])) };
}

/** The 31st of May. Returns the roads that go over. */
function theDay(state: RailGameState, news: RailNews[]): string[] {
  const { network } = worldOf(state);
  const day = (state.gaugeDay ??= { saved: {}, late: {} });
  const over: string[] = [], yours: string[] = [], left: string[] = [];
  let miles = 0;
  for (const rr of network.railroads.values()) {
    const c = state.companies[rr.id];
    if (!c || rr.gauge !== 'broad') continue;
    const mine = c.controller === PLAYER;
    const contract = state.regauges?.find((r) => r.railroad === rr.id && r.gauge === 'standard');
    // A paper road has no rail to move: it will simply lay the new gauge.
    const ready = !rr.segments.length || (contract ? contract.spent >= contract.cost : false) || (day.saved[rr.id] ?? 0) >= (mine ? SAVING_MONTHS : SAVING_MONTHS - 1);
    if (!ready) {
      if (mine) left.push(rr.id);
      else day.late[rr.id] = no(GAUGE_DAY) + 2 + Math.floor(hash(`${state.seed}|late-gauge|${rr.id}`) * 8);
      continue;
    }
    over.push(rr.id);
    if (!rr.segments.length) continue;
    miles += routeMiles(rr);
    if (mine) yours.push(rr.id);
  }
  const short = (id: string) => network.railroads.get(id)!.short;
  const slow = Object.keys(day.late).length;
  state.regauges = (state.regauges ?? []).filter((r) => !over.includes(r.railroad));
  day.done = true;
  day.saved = {};
  news.push({
    kind: 'building', ...(yours.length || left.length ? { pop: 'gaugeDay' as const } : {}),
    text: `In a day and a half the South changes its gauge. Gangs all along the line draw the inside spikes and move one rail three inches, and ${(Math.round(miles / 100) * 100).toLocaleString('en-US')} miles of road on this map go over.${yours.length ? ` Your ${list(yours.map(short))} ${yours.length > 1 ? 'are' : 'is'} among them.` : ''}${left.length ? ` Your ${list(left.map(short))} ${left.length > 1 ? 'were' : 'was'} not ready. No neighbor will take ${left.length > 1 ? 'their' : 'its'} cars until ${left.length > 1 ? 'they change' : 'it changes'} too.` : ''}${slow ? ` ${slow === 1 ? 'One poor road is' : `${slow} poor roads are`} left behind.` : ''} A car can now run from New York to New Orleans.`,
  });
  return over;
}

/** What the change would mean for a road now, in a line for its tile, or null where there is nothing to say. */
export function gaugeDayWord(state: RailGameState, railroad: string): string | null {
  if (!isSouth(state.scenarioId) || worldOf(state).network.railroads.get(railroad)?.gauge !== 'broad') return null;
  const year = GAUGE_DAY[0] + (state.sandbox?.shift ?? 0);
  if (state.gaugeDay?.done) return 'The South has changed its gauge. No neighbor on the standard gauge takes this road\'s cars.';
  if (gaugeDayAhead(state)) return `If it is paid for by the end of May ${year}, the rail moves with every other road\'s. The work is shared, so it costs about ${cur()}${TOGETHER_PER_MILE} a mile and not ${cur()}${ALONE_PER_MILE.toLocaleString('en-US')}.`;
  return null;
}
