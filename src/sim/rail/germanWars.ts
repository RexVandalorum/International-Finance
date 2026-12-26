import { PLAYER } from './control';
import { crossingsOf } from './bridges';
import { calendarNow, historyOn, type DatedBooks } from './datedHistory';
import { inNation, isGermany, isJapan } from './era';
import { coin } from './money';
import { findRoute, type Network } from './network';
import { CONGRESS } from './politics';
import { upgradeQuote, worldOf, type RailGameState, type RailNews } from './railGame';

// War by timetable. Moltke's railroad section at Berlin draws up a table for
// each army corps, hour by hour, from its garrison to the frontier. When a war
// is looked for, the Staff finds the lines the corps will use and grades them.
// Second track toward the frontier earns a quarter of its cost from the state.
// On mobilization the army takes those lines, pays a fixed rate for them, and
// ordinary trains stop. A road that carries its corps on time is remembered,
// and so is one that jams.
//
// Japan learned it from him. Major Meckel of the Prussian staff taught at the
// war college in Tokyo from 1885, and the army fights two wars by the same
// book: against China in 1894, when everything went through Hiroshima on one
// track, and against Russia in 1904, when fourteen troop trains a day ran each
// way on the Tokaido for months and the companies ran them at half fare.

export type WarId = 'denmark' | 'austria' | 'france' | 'china' | 'russia';
export type WarOrder = 'army' | 'trade';

/** How a road did for the army: its divisions on time, late, or stuck. */
export type Service = 'time' | 'late' | 'jam';
const WORST: Record<Service, number> = { time: 0, late: 1, jam: 2 };

export interface GermanWar {
  id: WarId;
  /** The month the Staff began to grade the lines for it, on the scenario's calendar. */
  near: number;
  /** The month of mobilization. */
  began?: number;
  /** Each road's grade when it was called on, 0 to 1. */
  grades: Record<string, number>;
  /** Whose trains go first on a road of yours. The army's, unless you say otherwise. */
  firsts: Record<string, WarOrder>;
  /** What the state has paid each road toward second track. */
  paid: Record<string, number>;
  /** Single-track stretches the Staff wants doubled, as road|from|to. */
  wanted: string[];
}

export interface WarPlan {
  /** For the screens, after "war with". */
  foe: string;
  near: readonly [number, number];
  began: readonly [number, number];
  over: readonly [number, number];
  /** How much of ordinary traffic it stops, against 1870. */
  weight: number;
  /** Where each corps comes from, and where it leaves the train. */
  moves: readonly (readonly [string, string])[];
  /** Ordinary traffic lost month by month, where it is not the general table's, and the army's rate, where it pays less. */
  lost?: Record<WarOrder, readonly number[]>;
  rate?: number;
  /** What is left of the usual wear, in a war that goes on long after the first corps is through. */
  wear?: number;
  /** Roads that lose their trade while the armies are on them, by the state that owns them or by id, and to when. */
  overrun: { states: readonly string[]; roads: readonly string[]; until: readonly [number, number]; left: number };
}

export const WARS: Readonly<Record<WarId, WarPlan>> = {
  denmark: {
    foe: 'Denmark', near: [1863, 6], began: [1864, 1], over: [1864, 10], weight: 0.35,
    moves: [['berlin', 'altona'], ['munster', 'altona'], ['magdeburg', 'altona'], ['altona', 'rendsburg']],
    overrun: { states: [], roads: ['altona-kiel'], until: [1864, 5], left: 0.7 },
  },
  austria: {
    foe: 'Austria', near: [1865, 3], began: [1866, 5], over: [1866, 8], weight: 0.8,
    moves: [['cologne', 'halle'], ['munster', 'halle'], ['magdeburg', 'halle'], ['berlin', 'gorlitz'], ['stettin', 'gorlitz'], ['konigsberg', 'gorlitz'], ['posen', 'neisse'], ['breslau', 'neisse'], ['berlin', 'neisse']],
    overrun: { states: ['Hanover', 'Hesse-Kassel', 'Saxony', 'Nassau'], roads: ['austrian-northern', 'austrian-state', 'taunus'], until: [1866, 8], left: 0.4 },
  },
  france: {
    foe: 'France', near: [1867, 4], began: [1870, 7], over: [1871, 2], weight: 1,
    moves: [['berlin', 'mainz'], ['hanover', 'saarbrucken'], ['munster', 'trier'], ['leipzig', 'mainz'], ['dresden', 'mainz'], ['posen', 'ludwigshafen'], ['breslau', 'ludwigshafen'], ['konigsberg', 'mainz'], ['munich', 'ludwigshafen'], ['stuttgart', 'karlsruhe'], ['augsburg', 'karlsruhe']],
    overrun: { states: [], roads: ['french-eastern', 'alsace'], until: [1871, 2], left: 0.25 },
  },
  china: {
    foe: 'China', near: [1893, 6], began: [1894, 8], over: [1895, 6], weight: 0.7,
    moves: [['jp-tokyo', 'jp-hiroshima'], ['jp-sendai', 'jp-hiroshima'], ['jp-nagoya', 'jp-hiroshima'], ['jp-osaka', 'jp-hiroshima'], ['jp-kumamoto', 'jp-moji']],
    overrun: { states: [], roads: [], until: [1894, 8], left: 1 },
    lost: { army: [0.5, 0.45, 0.35, 0.25, 0.25, 0.2], trade: [0.25, 0.2, 0.15, 0.1, 0.1, 0.1] }, rate: 0.5, wear: 0.6,
  },
  russia: {
    foe: 'Russia', near: [1902, 2], began: [1904, 2], over: [1905, 11], weight: 0.9,
    moves: [['jp-tokyo', 'jp-hiroshima'], ['jp-sendai', 'jp-hiroshima'], ['jp-hirosaki', 'jp-hiroshima'], ['jp-nagoya', 'jp-hiroshima'], ['jp-kanazawa', 'jp-hiroshima'], ['jp-osaka', 'jp-hiroshima'], ['jp-kumamoto', 'jp-moji'], ['jp-kumamoto', 'jp-nagasaki'], ['jp-asahikawa', 'jp-muroran']],
    overrun: { states: [], roads: [], until: [1904, 2], left: 1 },
    lost: { army: [0.55, 0.5, 0.4, 0.35, 0.3, 0.25, 0.2, 0.2, 0.15, 0.15, 0.1, 0.1], trade: [0.3, 0.25, 0.2, 0.15, 0.15, 0.1, 0.1, 0.1, 0.05, 0.05, 0.05, 0.05] }, rate: 0.5, wear: 0.4,
  },
};

export const WAR_IDS = Object.keys(WARS) as WarId[];
/** The wars Japan fights. The rest are Prussia's. */
const JAPANS: readonly WarId[] = ['china', 'russia'];

/** What the wars are written down in. */
const booksOf = (state: Pick<RailGameState, 'germany' | 'japan'>): (DatedBooks & { war?: GermanWar }) | undefined => state.germany ?? state.japan;
/** Who runs the war, and where the decision is made. */
const staff = (state: RailGameState) => inNation(state.scenarioId, 'the General Staff', 'the War Office', 'the General Staff', 'the General Staff in Tokyo');

/** The state's part of the cost of second track on a line the Staff wants. */
export const TRACK_SUBSIDY = 0.25;
/** A single line moves half what a double one does, or a little less. */
const SINGLE = 0.5;
/** What each river the cars must be ferried over takes off a road's grade. */
const FERRY_COST = 0.08;
/** What putting the army first does for a road on the day, and putting trade first. */
export const ORDER_SWAY: Record<WarOrder, number> = { army: 0.15, trade: -0.1 };
/** At or above this a corps arrives on time and Berlin remembers; below the other, the line jams. */
export const ON_TIME = 0.7;
export const JAMS = 0.42;
/** Ordinary traffic lost in each month from mobilization, on a road that is all military line. */
export const TRADE_LOST: Record<WarOrder, readonly number[]> = { army: [0.7, 0.45, 0.2], trade: [0.35, 0.2, 0.05] };
/** The army's fixed rate, against what the stopped trains would have earned. */
export const ARMY_RATE = 0.6;
/** Track and engines worn out by a month of troop trains. */
const WAR_WEAR: Record<WarOrder, number> = { army: 0.025, trade: 0.012 };

const at = (d: readonly [number, number]) => d[0] * 12 + d[1] - 1;
const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export type Grade = 'A' | 'B' | 'C' | 'D';
export const gradeOf = (score: number): Grade => (score >= 0.8 ? 'A' : score >= 0.62 ? 'B' : score >= JAMS ? 'C' : 'D');
export const GRADE_WORDS: Record<Grade, string> = { A: 'Ready', B: 'Fair', C: 'Slow', D: 'Will jam' };

const lines = new WeakMap<Network, Map<WarId, Map<string, Set<string>>>>();

/** The stretches of each road that the army's timetables run over, as from|to with the ids in order. */
export function warLines(network: Network, id: WarId): Map<string, Set<string>> {
  let byWar = lines.get(network);
  if (!byWar) lines.set(network, (byWar = new Map()));
  let out = byWar.get(id);
  if (out) return out;
  out = new Map();
  for (const [from, to] of WARS[id].moves) {
    for (const leg of findRoute(network, from, to)?.legs ?? []) {
      if (!network.railroads.has(leg.railroad)) continue;
      const mine = out.get(leg.railroad) ?? new Set<string>();
      for (let i = 1; i < leg.cities.length; i++) mine.add(pair(leg.cities[i - 1]!, leg.cities[i]!));
      out.set(leg.railroad, mine);
    }
  }
  byWar.set(id, out);
  return out;
}

/** The war looked for or being fought, if there is one. */
export const warOf = (state: Pick<RailGameState, 'germany' | 'japan'>): GermanWar | undefined => booksOf(state)?.war;

/** A road's stretches on the army's timetables. */
export function warSegments(state: RailGameState, id: string) {
  const w = warOf(state);
  const { network } = worldOf(state);
  const on = w && warLines(network, w.id).get(id);
  return on ? network.railroads.get(id)!.segments.filter((s) => on.has(pair(s.from, s.to))) : [];
}

/** How well a road could carry its corps today, 0 to 1, or null when the army does not need it. */
export function warScore(state: RailGameState, id: string): number | null {
  const segs = warSegments(state, id);
  const miles = segs.reduce((n, s) => n + s.miles, 0);
  const c = state.companies[id];
  if (!miles || !c) return null;
  const track = segs.reduce((n, s) => n + s.miles * (s.double ? 1 : SINGLE), 0) / miles;
  const ferries = crossingsOf(state, id).filter((x) => x.type === 'ferry' && segs.some((s) => pair(s.from, s.to) === pair(x.from, x.to))).length;
  return Math.max(0, Math.min(1, track * (0.5 + 0.5 * c.condition) + 0.08 - ferries * FERRY_COST));
}

export const warOrder = (w: GermanWar, id: string): WarOrder => w.firsts[id] ?? 'army';

/** The part of a road's miles that the army runs on. */
function militaryShare(state: RailGameState, id: string): number {
  const all = worldOf(state).network.railroads.get(id)?.segments.reduce((n, s) => n + s.miles, 0) ?? 0;
  return all ? warSegments(state, id).reduce((n, s) => n + s.miles, 0) / all : 0;
}

/** The part of a road's ordinary traffic the war has stopped in the month now running. */
export function tradeStopped(state: RailGameState, id: string): number {
  const w = warOf(state);
  if (!w || w.began === undefined) return 0;
  const since = calendarNow(state) - w.began;
  if (since < 1) return 0;
  const plan = WARS[w.id];
  const c = state.companies[id];
  if (c && calendarNow(state) <= at(plan.overrun.until) && (plan.overrun.roads.includes(id) || (c.crown && plan.overrun.states.includes(c.crown)))) return 1 - plan.overrun.left;
  const lost = (plan.lost ?? TRADE_LOST)[warOrder(w, id)][since - 1];
  return lost ? lost * plan.weight * militaryShare(state, id) : 0;
}

/** Trains left to run on a road in wartime, 0 to 1. */
export const warService = (state: RailGameState, id: string): number => (warOf(state) ? 1 - tradeStopped(state, id) : 1);

export function warOrderProblem(state: RailGameState, id: string): string | null {
  const w = warOf(state);
  if (!(isGermany(state.scenarioId) || isJapan(state.scenarioId)) || !w) return 'No war is looked for.';
  if (state.companies[id]?.controller !== PLAYER) return 'You do not run this road.';
  if (warScore(state, id) === null) return 'The army has no use for this road.';
  if (w.began !== undefined && calendarNow(state) > w.began) return 'The trains are running already.';
  return null;
}

/** Say whose trains go first on a road of yours. Mutates the state. */
export function setWarOrder(state: RailGameState, id: string, order: WarOrder): void {
  warOf(state)!.firsts[id] = order;
}

/** Second track finished on a line the Staff wanted: the state pays its part. Mutates the state. */
function subsidies(state: RailGameState, w: GermanWar, news: RailNews[]): void {
  const { network } = worldOf(state);
  const left: string[] = [];
  for (const k of w.wanted) {
    const [id, from, to] = k.split('|') as [string, string, string];
    const seg = network.railroads.get(id)?.segments.find((s) => pair(s.from, s.to) === pair(from, to));
    if (!seg) continue;
    if (!seg.double) {
      left.push(k);
      continue;
    }
    const c = state.companies[id]!;
    const pay = Math.round((upgradeQuote(state, id, from, to, 'double') * TRACK_SUBSIDY) / 1000) * 1000;
    if (pay <= 0 || c.crown) continue;
    c.treasury += pay;
    w.paid[id] = (w.paid[id] ?? 0) + pay;
    if (c.controller === PLAYER) news.push({ kind: 'politics', railroad: id, text: `The second track from ${network.cities.get(from)!.name} to ${network.cities.get(to)!.name} is on the General Staff's timetable, and the state pays the ${network.railroads.get(id)!.short} ${coin(pay)} toward it.` });
  }
  w.wanted = left;
}

/** The day the trains stop: what each road can do is written down. Mutates the state. */
function mobilize(state: RailGameState, w: GermanWar, news: RailNews[]): void {
  w.began = calendarNow(state);
  const { network } = worldOf(state);
  for (const id of warLines(network, w.id).keys()) {
    const s = warScore(state, id);
    if (s !== null && state.companies[id]) w.grades[id] = Math.round(s * 100) / 100;
  }
  const mine = Object.keys(w.grades).filter((id) => state.companies[id]!.controller === PLAYER);
  if (!mine.length) return;
  const names = mine.map((id) => `the ${network.railroads.get(id)!.short}`);
  const said = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
  news.push({ kind: 'control', pop: 'mobilized', railroad: mine[0]!, text: isJapan(state.scenarioId)
    ? `Japan is at war with ${WARS[w.id].foe}. The army's own timetable is in force on ${said} from tonight. The divisions go down to the harbors by it, ordinary trains run when there is room, and the army pays half fare.`
    : `Prussia mobilizes against ${WARS[w.id].foe}. The General Staff takes over the timetable on ${said}. Ordinary trains stop while the corps go through, and the army pays its fixed rate.` });
}

/** A month of troop trains: the army's pay, the wear, and at the end of the first month what Berlin thinks of it. Mutates the state. */
function troopTrains(state: RailGameState, w: GermanWar, news: RailNews[]): void {
  const since = calendarNow(state) - w.began!;
  const plan = WARS[w.id];
  if (since < 1 || since > (plan.lost ?? TRADE_LOST).army.length) return;
  const { network } = worldOf(state);
  const japan = isJapan(state.scenarioId);
  for (const [id, grade] of Object.entries(w.grades)) {
    const c = state.companies[id];
    if (!c) continue;
    const order = warOrder(w, id);
    const carried = grade + ORDER_SWAY[order];
    const jam = carried < JAMS;
    const usual = c.results.slice(-13, -1).reduce((n, r) => n + r.gross, 0) / Math.max(1, Math.min(12, c.results.length - 1));
    const pay = Math.round(usual * tradeStopped(state, id) * (plan.rate ?? ARMY_RATE) * (jam ? 0.5 : 1));
    if (!c.crown) c.treasury += pay;
    c.condition = Math.max(0.2, c.condition - WAR_WEAR[order] * plan.weight * (plan.wear ?? 1));
    if (c.controller !== PLAYER || since !== 1) continue;
    const short = network.railroads.get(id)!.short;
    const l = state.legislatures[japan ? CONGRESS : 'Prussia'];
    const p = state.personal;
    if (japan) {
      // Two roads of yours are remembered by the worse of them.
      const did: Service = jam ? 'jam' : carried >= ON_TIME ? 'time' : 'late';
      const was = (state.japan!.served ??= {})[w.id];
      if (!was || WORST[did] > WORST[was]) state.japan!.served[w.id] = did;
    }
    if (jam) {
      if (l) l.mood = Math.max(-1, l.mood - 0.3 * plan.weight);
      if (p) p.base = Math.max(0, (p.base ?? 0) - 4);
      news.push({ kind: 'politics', railroad: id, text: japan ? `The ${short} jams. Reservists sleep in the cars outside every station, horses go two days without water, and ${staff(state)} asks for the name of the president. The army pays ${coin(pay)}, half of what it might have, and will remember it when the companies come up for discussion.` : `The ${short} jams. Troop trains stand nose to tail outside every station, bread for a corps goes moldy in the cars, and ${w.id === 'denmark' ? 'the General Staff' : 'Moltke'} asks for the name of the president. The army pays ${coin(pay)}, half of what it might have, and Berlin will not soon forget it.` });
    } else if (carried >= ON_TIME) {
      if (l) l.mood = Math.min(1, l.mood + 0.25 * plan.weight);
      if (p) p.base = Math.min(100, (p.base ?? 0) + 4);
      news.push({ kind: 'politics', railroad: id, text: japan ? `The ${short} carries its division down to the ships to the minute. Women with rice balls and flags are on every platform. The army pays ${coin(pay)} for the month, the Emperor sends you a silver cup, and the ministries are pleased to see you.` : `The ${short} carries its corps to the minute. The army pays ${coin(pay)} for the month, the King gives you an order to wear, and the ministries are pleased to see you.` });
    } else news.push({ kind: 'politics', railroad: id, text: japan ? `The ${short} gets its division through, some hours late. The army pays ${coin(pay)} for the month.` : `The ${short} gets its corps through, some hours late. The army pays ${coin(pay)} for the month.` });
  }
}

/** The month of a war, or of the wait for one. Mutates the state. */
export function warsMonth(state: RailGameState, news: RailNews[]): void {
  if (!historyOn(state)) return;
  const g = booksOf(state);
  if (!g) return;
  const now = calendarNow(state);
  if (g.war && now >= at(WARS[g.war.id].over)) {
    g.done.push(`war-${g.war.id}`);
    delete g.war;
  }
  if (!g.war) {
    const id = WAR_IDS.find((x) => JAPANS.includes(x) === isJapan(state.scenarioId) && now >= at(WARS[x].near) && now < at(WARS[x].over) && !g.done.includes(`war-${x}`));
    if (!id) return;
    g.war = { id, near: now, grades: {}, firsts: {}, paid: {}, wanted: [] };
    const { network } = worldOf(state);
    for (const [road, on] of warLines(network, id)) {
      for (const s of network.railroads.get(road)!.segments) if (!s.double && on.has(pair(s.from, s.to))) g.war.wanted.push(`${road}|${s.from}|${s.to}`);
    }
    const mine = [...warLines(network, id).keys()].filter((r) => state.companies[r]?.controller === PLAYER);
    if (mine.length) news.push({ kind: 'politics', railroad: mine[0]!, tab: 'railroads', text: `The General Staff is drawing up timetables against ${WARS[id].foe}, and officers ride the ${mine.map((r) => network.railroads.get(r)!.short).join(' and the ')} with watches in their hands. The state will pay a quarter of the cost of second track on the lines it needs.` });
  }
  const w = g.war;
  subsidies(state, w, news);
  if (w.began === undefined && now >= at(WARS[w.id].began)) mobilize(state, w, news);
  else if (w.began !== undefined) troopTrains(state, w, news);
}
