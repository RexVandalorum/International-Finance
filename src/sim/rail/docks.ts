import { calendarNow, historyOn, monthAt } from './datedHistory';
import { PLAYER } from './control';
import { isInterest } from './era';
import { interestOf } from './interest';
import { coin } from './money';
import { buildPrice } from './prices';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { COAL_COASTS, DATED_DOCKS, type CoalCoast, type Figures } from './scenarios/britishDocks';
import { cutRates, slight } from './treaties';

// Docks and coal. A company that owns the quay is paid for every ton that goes
// over it, whoever brought it down. Each stretch of coast ships so much coal a
// year, and its docks have it in the measure of their room, so a new dock
// takes from the old ones. It also draws the coal itself: a port with a dock
// of yours pulls coal from the pits (worldOf in railGame.ts adds the pull), and
// the companies with a line to it carry it. That is how Barry broke Cardiff.

/** A dock that was not there in history, or that history would have built for a company of yours. */
export interface CoalDock { road: string; port: string; room: number; since: number }
export interface DockWork { road: string; port: string; room: number; cost: number; spent: number; due: number }
export interface DockBooks { built: CoalDock[]; works?: DockWork[] }

export interface DockView {
  key: string;
  name: string;
  port: string;
  /** The railway that has it, or who else. */
  road?: string;
  owner: string;
  room: number;
  /** Millions of tons a year over it now. */
  tons: number;
  /** What it leaves its owner in a year. */
  dues: number;
  yours: boolean;
}

/** What a ton leaves the owner of the dock when the men and the engines are paid, in pounds. */
export const DUES = 0.024;
export const DOCK_MONTHS = 48;
/** The sizes you can build, in millions of tons a year, and what each costs. */
export const DOCK_SIZES: readonly { room: number; cost: number }[] = [{ room: 2, cost: 550_000 }, { room: 4, cost: 950_000 }, { room: 7, cost: 1_500_000 }];
/** How much coal a dock draws to its town for each million tons of room (see `draws` in types.ts). */
export const DOCK_DRAW = 1;
/** How far the company worst hurt by a new dock cuts its rates, and for how long. */
const DOCK_CUT = 0.85;
const DOCK_WAR = 14;

/** Read a figure off a table, on a straight line between its years. */
export function figureAt(t: Figures, year: number): number {
  if (year <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (year <= t[i]![0]) {
    const [[a, x], [b, y]] = [t[i - 1]!, t[i]!];
    return x + ((y - x) * (year - a)) / (b - a);
  }
  return t.at(-1)![1];
}
/** A dock grows a basin at a time, and not by the year. */
const roomAt = (t: Figures, year: number) => t.reduce((r, [y, n]) => (y <= year ? n : r), 0);

const yearNow = (state: RailGameState) => calendarNow(state) / 12;
const heirOf = (state: RailGameState, id: string): string => {
  let road = id;
  for (let i = 0; i < 10 && state.merged?.[road]; i++) road = state.merged[road]!;
  return road;
};
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const townOf = (state: RailGameState, id: string) => worldOf(state).network.cities.get(id)?.name ?? id;
const serves = (state: RailGameState, road: string, town: string) => !!worldOf(state).network.railroads.get(road)?.segments.some((s) => s.from === town || s.to === town);

export const coastOf = (port: string): CoalCoast | undefined => COAL_COASTS.find((c) => c.ports.includes(port));

/** Whether a dock of history stands: it was there before the game, or its day has come and its company was not yours to spend for. */
const stands = (state: RailGameState, d: (typeof DATED_DOCKS)[number]): boolean =>
  monthAt(...d.at) <= monthAt(1848, 1) || (interestOf(state).done.includes(`dock-${d.id}`));

/** The docks of a coast, with the coal each has now. */
export function docksOn(state: RailGameState, coast: CoalCoast, extra?: { road: string; port: string; room: number }): DockView[] {
  const y = yearNow(state);
  const { network } = worldOf(state);
  const list: DockView[] = [];
  const add = (key: string, name: string, port: string, room: number, road?: string, owner?: string) => {
    const has = road !== undefined && state.companies[road] ? road : undefined;
    list.push({ key, name, port, ...(has ? { road: has } : {}), owner: has ? shortOf(state, has) : owner ?? 'The receivers', room, tons: 0, dues: 0, yours: !!has && state.companies[has]!.controller === PLAYER });
  };
  for (const d of DATED_DOCKS) if (coast.ports.includes(d.port) && stands(state, d)) add(d.id, d.name, d.port, roomAt(d.room, y), d.road && heirOf(state, d.road), d.owner);
  for (const b of state.interest?.docks?.built ?? []) if (coast.ports.includes(b.port)) add(`${b.road}-${b.port}-${b.since}`, `${townOf(state, b.port)} coal dock`, b.port, b.room, heirOf(state, b.road));
  if (extra) add('new', '', extra.port, extra.room, extra.road);
  // A dock that no train can reach ships nothing.
  const open = list.filter((d) => !d.road || network.edges.get(d.port)?.some((e) => !e.over));
  const all = open.reduce((n, d) => n + d.room, 0);
  const tons = figureAt(coast.tons, y) * Math.min(1.1, Math.max(0.8, state.economy));
  for (const d of open) {
    d.tons = Math.min(d.room, all > 0 ? (tons * d.room) / all : 0);
    d.dues = d.tons * 1e6 * DUES;
  }
  return list;
}

/** What each company's docks leave it in a year. */
export function dockDues(state: RailGameState): Record<string, number> {
  const out: Record<string, number> = {};
  if (!state.interest?.docks) return out;
  for (const c of COAL_COASTS) for (const d of docksOn(state, c)) if (d.road && d.dues > 0) out[d.road] = (out[d.road] ?? 0) + Math.round(d.dues);
  return out;
}

/** The pull of docks that were not in the towns' own figures, by town. */
export function dockDraws(books: DockBooks | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const b of books?.built ?? []) if (b.port !== 'barry') out[b.port] = (out[b.port] ?? 0) + b.room * DOCK_DRAW;
  return out;
}

/** What a dock costs this year. */
export function dockCost(state: RailGameState, room: number): number {
  const s = DOCK_SIZES.find((x) => x.room === room);
  return s ? Math.round((s.cost * buildPrice(state)) / 10_000) * 10_000 : 0;
}

/** What a new dock would leave you in a year at today's trade, less what it takes from docks of your own. */
export function dockGain(state: RailGameState, road: string, port: string, room: number): number {
  const coast = coastOf(port);
  if (!coast) return 0;
  const yours = (l: DockView[]) => l.filter((d) => d.yours).reduce((n, d) => n + d.dues, 0);
  return yours(docksOn(state, coast, { road, port, room })) - yours(docksOn(state, coast));
}

/** Ports where a road of yours could build. */
export function dockPorts(state: RailGameState, road: string): string[] {
  if (!isInterest(state.scenarioId) || !state.interest?.docks || state.companies[road]?.controller !== PLAYER) return [];
  return COAL_COASTS.flatMap((c) => c.ports).filter((p) => serves(state, road, p));
}

export function dockProblem(state: RailGameState, road: string, port: string, room: number): string | null {
  const c = state.companies[road];
  if (!state.interest?.docks || state.finished || c?.controller !== PLAYER) return 'You do not run this company.';
  if (!coastOf(port) || !DOCK_SIZES.some((s) => s.room === room)) return 'No dock can stand there.';
  if (!serves(state, road, port)) return 'The road does not go there.';
  if (state.interest.docks.works?.some((w) => w.road === road)) return 'The road has a dock building already.';
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  const first = Math.ceil(dockCost(state, room) / DOCK_MONTHS) * 6;
  return c.treasury < first ? `Parliament wants to see ${coin(first)} in the treasury first, six months' work.` : null;
}

/** Order a dock. The caller checks dockProblem. Mutates the state. */
export function orderDock(state: RailGameState, road: string, port: string, room: number, news: RailNews[]): void {
  const g = interestOf(state).docks!;
  (g.works ??= []).push({ road, port, room, cost: dockCost(state, room), spent: 0, due: calendarNow(state) + DOCK_MONTHS });
  news.push({ kind: 'building', railroad: road, text: `The ${shortOf(state, road)} has its Act for a coal dock at ${townOf(state, port)}, to ship ${room} million tons a year. Every other dock on the coast sent counsel against it, which the board takes as the best opinion it could have had.` });
}

/** The railway company with the most to lose by a new dock: the one with the most room on that coast, or failing that the one with a line to it. */
function worstHurt(state: RailGameState, coast: CoalCoast, by: string): string | undefined {
  const room: Record<string, number> = {};
  for (const d of docksOn(state, coast)) if (d.road && d.road !== by) room[d.road] = (room[d.road] ?? 0) + d.room;
  const most = Object.entries(room).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (most) return most;
  const rows = Object.entries(state.companies).filter(([id]) => id !== by && coast.ports.some((p) => serves(state, id, p)));
  return rows.sort((a, b) => (b[1].results.at(-1)?.revenue.coal ?? 0) - (a[1].results.at(-1)?.revenue.coal ?? 0))[0]?.[0];
}

/** A dock opens: whoever has most to lose cuts its rates, and you hear of it if that is you. */
function opened(state: RailGameState, road: string, port: string, text: string, news: RailNews[]): void {
  const coast = coastOf(port)!;
  const mine = state.companies[road]?.controller === PLAYER;
  const hurt = worstHurt(state, coast, road);
  if (hurt && state.companies[hurt]!.controller !== state.companies[road]?.controller) {
    if (state.companies[hurt]!.controller === PLAYER) {
      const lost = docksOn(state, coast).filter((d) => d.yours).reduce((n, d) => n + d.dues, 0);
      news.push({ pop: 'dock', kind: 'rivals', railroad: hurt, text: `${text} ${lost > 0 ? `The coal is being shared out afresh, and your own docks are down to ${coin(lost)} a year.` : `Your ${shortOf(state, hurt)} has the most to lose by it.`}` });
      return;
    }
    cutRates(state, hurt, DOCK_CUT, DOCK_WAR);
    if (mine) slight(state, road, hurt);
  }
  news.push({ kind: 'building', railroad: road, ...(mine ? { pop: 'dock' as const } : {}), text: mine && hurt ? `${text} The ${shortOf(state, hurt)} has cut its rates to hold what it can.` : text });
}

/** Set the docks out as they stand: at the start, and in a game saved before it had any. Mutates the state. */
export function seedDocks(state: RailGameState): void {
  const g = interestOf(state);
  if (g.docks || !isInterest(state.scenarioId)) return;
  g.docks = { built: [] };
  if (historyOn(state)) for (const d of DATED_DOCKS) if (monthAt(...d.at) <= calendarNow(state) && !g.done.includes(`dock-${d.id}`)) g.done.push(`dock-${d.id}`);
}

/** The month at the docks. Mutates the state. */
export function docksMonth(state: RailGameState, news: RailNews[]): void {
  seedDocks(state);
  const all = interestOf(state);
  const g = all.docks!;
  const now = calendarNow(state);
  if (historyOn(state)) for (const d of DATED_DOCKS) {
    const k = `dock-${d.id}`;
    if (all.done.includes(k) || monthAt(...d.at) > now) continue;
    const road = d.road && heirOf(state, d.road);
    const c = road ? state.companies[road] : undefined;
    // Yours to build or not. One whose company never came to anything is never built.
    if (road && (!c || c.controller === PLAYER)) continue;
    // It waits for its railway.
    if (road && !serves(state, road, d.port)) continue;
    all.done.push(k);
    if (d.text && road) opened(state, road, d.port, d.text, news);
  }
  for (const b of g.built) b.road = heirOf(state, b.road);
  for (const w of [...(g.works ?? [])]) {
    w.road = heirOf(state, w.road);
    const c = state.companies[w.road];
    if (!c) { g.works = g.works!.filter((x) => x !== w); continue; }
    if (c.receivership > 0) { w.due += 1; continue; }
    const left = w.cost - w.spent;
    const bill = Math.min(left, Math.ceil(left / Math.max(1, w.due - now)));
    if (c.treasury < bill) {
      w.due += 1;
      if (c.controller === PLAYER) news.push({ kind: 'building', railroad: w.road, text: `The ${shortOf(state, w.road)}'s dock at ${townOf(state, w.port)} is a hole with water in it, and will stay one until there is ${coin(bill)} to go on with.` });
      continue;
    }
    c.treasury -= bill;
    c.invested += bill;
    w.spent += bill;
    if (w.spent < w.cost) continue;
    g.works = g.works!.filter((x) => x !== w);
    g.built.push({ road: w.road, port: w.port, room: w.room, since: now });
    opened(state, w.road, w.port, `The ${shortOf(state, w.road)} lets the water into its coal dock at ${townOf(state, w.port)}. The first collier is alongside before the band has finished.`, news);
  }
  if (g.works && !g.works.length) delete g.works;
}
