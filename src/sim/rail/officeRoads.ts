import { BOARD, controlledBy, controllerName, PLAYER } from './control';
import { isBritain } from './era';
import { coin, eighths } from './money';
import { routeMiles, type Network } from './network';
import type { Fact, OfficePage, OfficeView, Part, Step } from './officeBooks';
import type { MonthResult } from './operations';
import { cookFactor, trailing, type RailGameState } from './railGame';

// Whose the roads in the Statistician's Office are, what the others print of
// themselves, and how any two of them stand side by side. statistician.ts makes
// the pages.

export const isYours = (game: RailGameState, road: string): boolean => game.companies[road]?.controller === PLAYER;
/** The roads whose own books are open to you: those you run. */
export const officeRoads = (game: RailGameState): string[] => controlledBy(game, PLAYER).filter((id) => game.companies[id]?.results.length);
/** The roads of which you have the printed accounts: everybody else's. */
export const otherRoads = (game: RailGameState): string[] => Object.keys(game.companies).filter((id) => !isYours(game, id) && game.companies[id]!.results.length);
/** Whose hands a road is in. */
export const runBy = (game: RailGameState, road: string): string => game.companies[road]?.controller || BOARD;
/** Their name as the head of a page. */
export function runName(network: Network, who: string): string {
  return who === PLAYER ? 'You' : who === BOARD ? 'Their own boards' : controllerName(network.scenario, who).replace(/^./, (x) => x.toUpperCase());
}

/**
 * A road's months as its accounts have them. Your own you know as they are. Of
 * any other you have what it prints, and one with cooked books prints that it
 * spent less than it did over the last year, by enough to make its earnings
 * what the Exchange is told they are.
 */
export function printedResults(game: RailGameState, road: string): MonthResult[] {
  const c = game.companies[road];
  if (!c) return [];
  const last = trailing(c.results);
  const hidden = last.gross > 0 ? (last.net * (cookFactor(c) - 1)) / last.gross : 0;
  if (hidden <= 0 || isYours(game, road)) return c.results;
  return c.results.map((m, i) => {
    if (i < c.results.length - 12 || m.expenses <= 0) return m;
    const expenses = Math.max(0, m.expenses - m.gross * hidden);
    const told = expenses / m.expenses;
    return { ...m, expenses, net: m.net + m.expenses - expenses, runningCost: m.runningCost * told, upkeep: m.upkeep * told, ...(m.renewal !== undefined ? { renewal: m.renewal * told } : {}), ...(m.renewalWorks !== undefined ? { renewalWorks: m.renewalWorks * told } : {}) };
  });
}

// ---- Side by side ----

/** What a road took in, spent and kept over a period. */
interface Totals { gross: number; expenses: number; net: number }

const milesOf = (network: Network, road: string): number => { const r = network.railroads.get(road); return r ? routeMiles(r) : 0; };
const perMile = (net: number, miles: number): Record<string, number> => (miles > 0 ? { mile: net / miles } : {});

/** Each road by itself, with whose it is where the page has more than one's. */
export function roadParts(game: RailGameState, network: Network, ids: string[], sums: Totals[], oneHand: boolean): Part[] {
  return ids.map((id, i) => {
    const miles = milesOf(network, id);
    const who = runBy(game, id);
    const note = (game.companies[id]?.receivership ?? 0) > 0 ? 'with a receiver' : oneHand || who === BOARD ? undefined : runName(network, who);
    return { key: id, label: network.railroads.get(id)?.short ?? id, step: { k: 'road', id }, main: sums[i]!.net, more: { miles, ...perMile(sums[i]!.net, miles) }, ...(note ? { note } : {}) };
  });
}

/** The roads by whoever is in the chair of them now. */
export function runParts(game: RailGameState, network: Network, ids: string[], sums: Totals[]): Part[] {
  const hands = new Map<string, { net: number; roads: number; miles: number }>();
  ids.forEach((id, i) => {
    const h = hands.get(runBy(game, id)) ?? { net: 0, roads: 0, miles: 0 };
    hands.set(runBy(game, id), { net: h.net + sums[i]!.net, roads: h.roads + 1, miles: h.miles + milesOf(network, id) });
  });
  return [...hands].map(([who, h]) => ({ key: who, label: runName(network, who), step: { k: 'run', id: who }, main: h.net, more: { roads: h.roads, miles: h.miles, ...perMile(h.net, h.miles) } }));
}

export function shelfFacts(network: Network, ids: string[], s: Totals): Fact[] {
  const miles = ids.reduce((a, id) => a + milesOf(network, id), 0);
  if (!ids.length) return [];
  return [
    { label: 'Railroads', value: ids.length, as: 'count' }, { label: 'Miles', value: miles, as: 'count' },
    ...(miles ? [{ label: 'Net a mile', value: s.net / miles, as: 'money' as const, ...(s.net < 0 ? { tone: 'down' as const } : {}), tip: 'Net earnings over the period for each mile of line' }] : []),
    ...(s.gross > 0 ? [workedAt(s)] : []),
  ];
}
const workedAt = (s: Totals, sub?: string): Fact => ({ label: 'Working expenses', value: s.expenses / s.gross, as: 'share', sub: sub ?? 'of gross earnings', tip: 'What it spends to earn a dollar. The lower the better' });

/** Where a road stands as the Exchange and its accounts have it, each with the same of the road beside it. */
export function roadFacts(game: RailGameState, network: Network, view: OfficeView, sums: Totals, beside?: { road: string; sums: Totals }): Fact[] {
  const read = (road: string, s: Totals) => {
    const c = game.companies[road]!;
    const year = printedResults(game, road).slice(-12).reduce((a, m) => a + m.net, 0);
    const miles = milesOf(network, road);
    return { c, s, miles, mile: miles ? s.net / miles : 0, dividends: c.dividend * c.shares, year };
  };
  const road = view.path.find((s) => s.k === 'road')!.id;
  const a = read(road, sums);
  const b = beside && read(beside.road, beside.sums);
  const name = beside && (network.railroads.get(beside.road)?.short ?? beside.road);
  const or = (theirs: string | undefined, sub: string | undefined) => { const x = b ? `${name} ${theirs}` : sub; return x ? { sub: x } : {}; };
  const usd = (x: number) => `${x < 0 ? '−' : ''}${coin(Math.abs(Math.round(x)))}`;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const who = runBy(game, road);
  const traded = !a.c.crown;
  return [
    ...(who !== PLAYER ? [{ label: 'Run by', value: who === BOARD ? 'Its own board' : runName(network, who), ...(a.c.receivership > 0 ? { sub: 'With a receiver', tone: 'down' as const } : {}), to: { path: [{ k: 'rivals' as const }, { k: 'run' as const, id: who }], period: view.period, beside: typeof view.beside === 'object' ? 'before' as const : view.beside } }] : []),
    ...(sums.gross > 0 ? [workedAt(sums, b && b.s.gross > 0 ? `${name} ${pct(b.s.expenses / b.s.gross)}` : undefined)] : []),
    ...(a.miles ? [{ label: 'Net a mile', value: a.mile, as: 'money' as const, ...(a.mile < 0 ? { tone: 'down' as const } : {}), ...or(b && usd(b.mile), `${a.miles.toLocaleString('en-US')} miles`), tip: 'Net earnings over the period for each mile of line' }] : []),
    ...(traded ? [{ label: 'A share', value: a.c.price, as: 'price' as const, ...or(b && (b.c.crown ? 'has none' : eighths(b.c.price)), a.c.dividend > 0 ? `pays ${coin(a.c.dividend, 2)} a year` : 'pays nothing'), tip: 'On the Exchange today' }] : []),
    ...(traded && a.dividends > 0 ? [{ label: 'Dividends', value: a.dividends, as: 'money' as const, ...(a.dividends > Math.max(0, a.year) ? { tone: 'down' as const } : {}), ...or(b && usd(b.dividends), a.year > 0 ? `${pct(a.dividends / a.year)} of a year’s net` : 'on no earnings'), tip: 'What a year of them comes to at today’s rate. A road that pays more than it nets is paying it out of its capital' }] : []),
    ...(a.c.bonds > 0 || (b?.c.bonds ?? 0) > 0 ? [{ label: 'Bonds', value: a.c.bonds, as: 'money' as const, ...or(b && usd(b.c.bonds), a.miles ? `${usd(a.c.bonds / a.miles)} a mile` : undefined), tip: 'What it owes on its bonds today' }] : []),
  ];
}

/** Other books that belong to a page of roads: your shares in the one, or what the baron who runs them is worth. */
export function doorsOf(game: RailGameState, network: Network, view: OfficeView, path: Step[], run: string | undefined): OfficePage['doors'] {
  const road = path.length === 1 && path[0]!.k === 'road' ? path[0]!.id : undefined;
  const back = view.beside === 'none' ? 'none' as const : 'before' as const;
  if (road && game.holdings[road]) return [{ label: 'Your shares in it', to: { path: [{ k: 'worth' }, { k: 'part', id: 'shares' }, { k: 'item', id: road }], period: view.period, beside: back } }];
  if (!path.length && run && network.scenario.barons.some((b) => b.id === run && !b.firm)) return [{ label: `What ${runName(network, run)} is worth`, to: { path: [{ k: 'barons' }, { k: 'baron', id: run }], period: view.period, beside: back } }];
  return [];
}

/** The roads a road can be set beside, or the hands that roads can. */
export function besidesOf(game: RailGameState, network: Network, road: string | undefined, run: string | undefined): NonNullable<OfficePage['besides']> {
  const word = isBritain(game.scenarioId) ? 'railways' : 'roads';
  const [own, others] = [officeRoads(game), otherRoads(game)];
  if (road) {
    const list = (group: string, ids: string[]) => ids.filter((id) => id !== road).map((id) => ({ group, label: network.railroads.get(id)?.short ?? id, to: { road: id } })).sort((a, b) => a.label.localeCompare(b.label));
    return [...list(`Your ${word}`, own), ...list(`Other ${word}`, others)];
  }
  const hands = [...(own.length ? [PLAYER] : []), ...new Set(others.map((id) => runBy(game, id)))].filter((id) => id !== run);
  return hands.map((id) => ({ group: `The ${word} of`, label: runName(network, id), to: { run: id } })).sort((a, b) => Number(b.to.run === PLAYER) - Number(a.to.run === PLAYER) || a.label.localeCompare(b.label));
}
