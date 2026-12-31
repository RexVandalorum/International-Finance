import { DEFAULT_SPEC } from './building';
import { controllerName, PLAYER } from './control';
import { citiesServed, findRoute } from './network';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { beginLine } from './rivalMind';
import { baronActive } from './rivals';
import type { RaceRules } from './types';

// A race across the map (see RaceRules). The western roads build toward the
// East with government bonds for every mile; the eastern lines race to meet
// them, or to reach a port on the far coast by their own track. The first to
// arrive wins the race, and the market marks its shares up for the through
// trade it will carry. When one unbroken road of rails joins the two coasts,
// the papers say so, and the government stops paying by the mile.

export interface RaceState {
  /** Miles each road has been paid government bonds for. */
  aided?: Record<string, number>;
  /** The government bonds each road owes the Treasury, principal and interest, due in thirty years. */
  owed?: Record<string, number>;
  /** Lines under way that are paid as they are laid, by project: the miles laid so far and what they have brought in. */
  laying?: Record<string, { railroad: string; from: string; to: string; miles: number; bonds: number; land: number }>;
  /** Track laid when the race was last checked, by count. */
  checked?: number;
  winner?: { railroad: string; name: string; controller: string; at: string; year: number; month: number };
  spanned?: { year: number; month: number; from: string; to: string };
}

/** What the market adds to the winner's shares. */
export const WINNER_PREMIUM = 0.15;
/** And to every share on the list, the month the continent is spanned. */
export const SPAN_MARKET = 1.04;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The bonds a mile of a road's track is paid, by how many of its ends lie in the hills. */
export function aidPerMile(rules: RaceRules, hillEnds: number): number {
  return rules.aid?.perMile[Math.max(0, Math.min(2, hillEnds))] ?? 0;
}

/** A month of the race: the western roads' crews and bonds, then whether anyone has won. Mutates the state. */
export function raceMonth(state: RailGameState, news: RailNews[]): void {
  const { scenario } = worldOf(state);
  const rules = scenario.race;
  if (!rules) return;
  const r = (state.race ??= {});
  // The roads' own builders hire their own crews: the Casements on the plains, Crocker's Chinese gangs in the Sierra.
  for (const p of state.projects) {
    const crew = rules.crews?.[p.railroad];
    // A rival's spec names only the route it chose, on the usual contractor: the crew takes the work on the same route.
    if (crew && p.owner && p.owner !== PLAYER && (p.spec?.contractor ?? DEFAULT_SPEC.contractor) === DEFAULT_SPEC.contractor && p.spec?.contractor !== crew) p.spec = { ...DEFAULT_SPEC, ...p.spec, contractor: crew };
  }
  // The racing barons begin their next line as soon as the last is done.
  for (const id of rules.hurry ?? []) {
    const b = scenario.barons.find((x) => x.id === id);
    if (b && baronActive(state, b)) beginLine(state, b, news);
  }
  payAid(state, rules, r, news);
  const built = state.built?.length ?? 0;
  if (r.checked === built) return;
  r.checked = built;
  if (!r.winner) checkWinner(state, rules, r, news);
  if (!r.spanned) checkSpan(state, rules, r, news);
}

/**
 * Government bonds and land for the track each road lays, paid section by
 * section as the work goes on, as the commissioners passed each stretch.
 * Bonds stop once the continent is spanned; the land goes on.
 */
function payAid(state: RailGameState, rules: RaceRules, r: RaceState, news: RailNews[]): void {
  const { network } = worldOf(state);
  const laying = (r.laying ??= {});
  for (const p of state.projects) {
    if (p.stage !== 'building' || p.upgrade || p.held) continue;
    const cap = rules.aid?.roads[p.railroad];
    const aided = cap !== undefined && !r.spanned;
    const grant = rules.grants?.[p.railroad] ?? 0;
    if (!aided && !grant) continue;
    const c = state.companies[p.railroad];
    if (!c) continue;
    const laid = Math.floor(p.miles * Math.min(1, p.spent / Math.max(1, p.cost)));
    const was = (laying[p.id] ??= { railroad: p.railroad, from: p.from, to: p.to, miles: 0, bonds: 0, land: 0 });
    const miles = laid - was.miles;
    if (miles <= 0) continue;
    was.miles = laid;
    let bonds = 0;
    if (aided) {
      const done = r.aided?.[p.railroad] ?? 0;
      const paid = cap === null ? miles : Math.max(0, Math.min(miles, cap - done));
      const a = network.cities.get(p.from);
      const z = network.cities.get(p.to);
      const between = rules.aid?.between ?? [];
      const hills = (a?.hilly ? 1 : 0) + (z?.hilly ? 1 : 0);
      bonds = paid * aidPerMile(rules, hills || (between.includes(a?.state ?? '') && between.includes(z?.state ?? '') ? 1 : 0));
      if (paid > 0) (r.aided ??= {})[p.railroad] = done + paid;
    }
    // A second mortgage, behind the company's own bonds and outside the limit of its charter. The Treasury pays the
    // interest and looks to be repaid in thirty years, so the debt is kept apart from the bonds the road services.
    if (bonds > 0) (r.owed ??= {})[p.railroad] = (r.owed?.[p.railroad] ?? 0) + bonds;
    was.bonds += bonds;
    // The land along the track, sold to settlers or pledged for loans.
    const land = miles * grant;
    was.land += land;
    c.treasury += bonds + land;
  }
  // Each line finished, a word on what the government gave for it.
  for (const [id, w] of Object.entries(laying)) {
    if (state.projects.some((p) => p.id === id)) continue;
    delete laying[id];
    const done = state.built?.some((b) => b.railroad === w.railroad && ((b.from === w.from && b.to === w.to) || (b.from === w.to && b.to === w.from)));
    const rr = network.railroads.get(w.railroad);
    if (!done || !rr || w.bonds + w.land <= 0) continue;
    const a = network.cities.get(w.from)?.name ?? w.from;
    const z = network.cities.get(w.to)?.name ?? w.to;
    const money = (n: number) => `${coin(n)}`;
    const parts = [w.bonds > 0 ? `${money(w.bonds)} in thirty-year government bonds` : '', w.land > 0 ? `${money(w.land)} from its land grant` : ''].filter(Boolean).join(' and ');
    const cap = rules.aid?.roads[w.railroad];
    const last = typeof cap === 'number' && w.bonds > 0 && (r.aided?.[w.railroad] ?? 0) >= cap ? ' That is the last mile the Act pays bonds for.' : '';
    news.push({ kind: 'finance', railroad: w.railroad, text: `The government commissioners pass the ${rr.short}'s line from ${a} to ${z}. It has drawn ${parts} for the work.${last}` });
  }
}

/** The cities where an eastern line meets a western road: the roads' own stations, and the far side of each ferry. */
function meetingPlaces(state: RailGameState, rules: RaceRules): Set<string> {
  const { network } = worldOf(state);
  const meet = new Set<string>();
  for (const id of rules.westernRoads) {
    const rr = network.railroads.get(id);
    if (rr) for (const c of citiesServed(rr)) meet.add(c);
  }
  for (const [x, y] of rules.ferries ?? []) {
    if (meet.has(x)) meet.add(y);
    else if (meet.has(y)) meet.add(x);
  }
  return meet;
}

/** The lines from the East, with where each has met the western roads or reached the far coast, if it has. */
export function raceEntrants(state: RailGameState): { railroad: string; at?: string }[] {
  const { network, scenario } = worldOf(state);
  const rules = scenario.race;
  if (!rules) return [];
  const meet = meetingPlaces(state, rules);
  const ports = new Set(rules.ports);
  const east = new Set(rules.eastStates);
  const out: { railroad: string; at?: string }[] = [];
  for (const rr of network.railroads.values()) {
    if (rules.westernRoads.includes(rr.id) || !rr.segments.length) continue;
    const served = citiesServed(rr);
    if (!served.some((id) => east.has(network.cities.get(id)?.state ?? ''))) continue;
    const at = served.find((id) => meet.has(id)) ?? served.find((id) => ports.has(id));
    out.push({ railroad: rr.id, ...(at ? { at } : {}) });
  }
  return out;
}

function checkWinner(state: RailGameState, rules: RaceRules, r: RaceState, news: RailNews[]): void {
  const { network, scenario } = worldOf(state);
  const done = raceEntrants(state).find((e) => e.at);
  if (!done) return;
  const rr = network.railroads.get(done.railroad)!;
  const c = state.companies[done.railroad]!;
  const at = network.cities.get(done.at!)!.name;
  r.winner = { railroad: rr.id, name: rr.name, controller: c.controller, at: done.at!, year: state.year, month: state.month };
  c.price = Math.round(c.price * (1 + WINNER_PREMIUM) * 8) / 8;
  const mine = c.controller === PLAYER;
  const port = rules.ports.includes(done.at!);
  const who = mine ? 'your road' : controllerName(scenario, c.controller);
  news.push({
    ...(mine ? { pop: 'opened' as const } : {}), kind: 'building', railroad: rr.id,
    text: port
      ? `${rules.title} is won. The ${rr.name}, ${who}, runs its own cars into ${at}, on the Pacific. Its shares jump ${Math.round(WINNER_PREMIUM * 100)} percent on the news.`
      : `${rules.title} is won. The ${rr.name}, ${who}, is the first road from the East to meet the Pacific road, at ${at}. Its shares jump ${Math.round(WINNER_PREMIUM * 100)} percent, and its rivals will have to take what traffic it leaves them.`,
  });
}

function checkSpan(state: RailGameState, rules: RaceRules, r: RaceState, news: RailNews[]): void {
  const { network } = worldOf(state);
  // A ferry over a river joins two roads as well as a bridge does, if more slowly.
  const ferries = rules.ferries ?? [];
  const through = (from: string, to: string) => {
    const direct = findRoute(network, from, to);
    if (direct) return { miles: direct.miles, legs: direct.legs, ferry: undefined as string | undefined };
    for (const [x, y] of [...ferries, ...ferries.map(([p, q]) => [q, p] as [string, string])]) {
      const a = findRoute(network, from, x);
      const b = a && findRoute(network, y, to);
      if (a && b) return { miles: a.miles + b.miles, legs: [...a.legs, ...b.legs], ferry: network.cities.get(x)?.name };
    }
    return null;
  };
  for (const from of rules.span.east) {
    if (!network.cities.has(from)) continue;
    for (const to of rules.span.west) {
      if (!network.cities.has(to)) continue;
      const route = through(from, to);
      if (!route) continue;
      r.spanned = { year: state.year, month: state.month, from, to };
      state.market *= SPAN_MARKET;
      const roads = [...new Set(route.legs.map((l) => network.railroads.get(l.railroad)?.short ?? l.railroad))];
      const a = network.cities.get(from)!.name;
      const z = network.cities.get(to)!.name;
      news.push({ kind: 'event', text: `The continent is spanned. The last rail is laid, and a passenger can ride the cars from ${a} to ${z}, ${route.miles.toLocaleString('en-US')} miles by the ${roads.join(', the ')}${route.ferry ? `, with the ferry over the river at ${route.ferry}` : ''}, in under a week. The telegraph sends one word East, "Done." The government will pay no more bonds by the mile.` });
      return;
    }
  }
}

/** The race in a line, for the summing up. */
export function raceSummary(state: RailGameState): { label: string; value: string } | null {
  const { scenario } = worldOf(state);
  const rules = scenario.race;
  if (!rules) return null;
  const w = state.race?.winner;
  const s = state.race?.spanned;
  const city = (id: string) => worldOf(state).network.cities.get(id)?.name ?? id;
  const won = w ? `Won by the ${w.name}${w.controller === PLAYER ? ', your road,' : ''} at ${city(w.at)} in ${MONTHS[w.month - 1]} ${w.year}` : 'No road from the East reached the Pacific road';
  return { label: rules.title.replace(/^./, (m) => m.toUpperCase()), value: `${won}${s ? `, and the continent spanned in ${MONTHS[s.month - 1]} ${s.year}` : ', and the continent never spanned'}` };
}
