import { buildingMood, creditFollowsEarnings, rivalTerms, tightness, tooDear } from './credit';
import { firstLineToCome, willOpen } from './datedHistory';
import { keptForState } from './wantedLines';
import { germanNow } from './germany';
import { peaceWith } from './greatBanks';
import { GENERAL_TO, generalRefuses } from './boom';
import { reviewChance, strategicBuy, type StrategicReview } from './strategicTrades';
import { trackPrice } from './railPrice';
import { notYetArrived } from './arrival';
import type { Rng } from '../rng';
import { baronRescue } from './lenders';
import { foundRoad } from './promoters';
import type { AssocBooks } from './association';
import { hash } from './executives';
import { isBritain, inNation, isGermany } from './era';
import { revisedLift } from './commission';
import { rateCap } from './politics';
import { promised } from './endorsements';
import { BOARD_SEATS } from './board';
import { CHARTER_COST, CHARTER_MONTHS, GENERAL, rivalRoute, surveyProblem } from './building';
import { rivalTerminal } from './terminals';
import { BOARD, blockHeld, controllerName, CROWN, inTrust, partedFrom, PLAYER, poorResults, PUBLIC_TURNOUT, MANAGEMENT_LOYALTY, POOR_RESULTS_PENALTY, publicShares } from './control';
import type { Network } from './network';
import { BOND_COMMISSION, bondOffer, CONSTRUCTION_BOND_SHARE } from './building';
import { chartersNeeded } from './charters';
import { shareRoutes, type Flow } from './traffic';
import type { Baron, BaronAims, RailScenario } from './types';
import { takeOvers } from './types';
import { bondRoom, buildingLeft, RATE_RANGE, standardRate, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { isBeyond } from './edgeTowns';
import { passBlocks } from './worksCompany';
import { baronPursesMonth, baronShortEquity, keepsOf } from './baronPurse';
import { departed, leavesAt, purseFor } from './purse';
import { evenTogether } from './freightTerms';
import { comesOut, minded, mindsMonth, peaceMind, tookBonds, watched, whyBuy, whyPeace } from './rivalMind';
import { allied } from './treaties';
import { grudgesMonth, hurt, poolBroken, revengeWhy, settled, unforgiven } from './grudges';
import { friendsVotes, leagueMonth } from './league';
import { goalsMonth } from './secondBest';

// The rival barons. Each month every baron still in the game looks after
// their lines: answering rate cuts, starting rate wars, buying into other
// roads, building track, and agreeing to pools that hold rates up. Their
// temperaments come from the scenario, so Vanderbilt fights and buys while
// Forbes would rather pool.

/** A pool: lines that agree to hold rates at the standard tariff instead of fighting. */
export interface Pool {
  id: string;
  members: string[];
  /** The books of a pool that covers a whole region, with a commissioner over it (association.ts). */
  assoc?: AssocBooks;
  /** Your lines asked to join. */
  invited: string[];
  formed: { year: number; month: number };
}

/** A baron buying into a line to take it over. */
export interface Raid {
  target: string;
  /** Months since the raid began. */
  months: number;
  /** The last tenth of the stock reported in the news, for lines you care about. */
  reported: number;
  /** The Street knows of it. Where the rivals choose their moves (rivalMind.ts), a purchase is a secret until it comes out. */
  out?: true;
}

/** A rival's stance when they have no aims written down: an independent board. */
const BOARD_AIMS: BaronAims = { aggression: 0.25, raiding: 0, building: 0, pooling: 0.6, summary: '' };

/** Lines whose rates sit below this share of their standard are fighting. */
export const WAR_LEVEL = 0.9;
/** A line this far over its standard brings its rates down. */
const OVER = 1.07;
/** A line counts as undercut when a competitor charges this much less, against each one's standard. */
const UNDERCUT = 0.93;
/** Competition worth noticing: the share of a line's traffic another line could take. */
const COMPETES = 0.25;

export { standardRate };

/** The standard tariff, or less where a Granger law or the Interstate Commerce Act holds rates down. */
export function lawfulStandard(state: RailGameState, id: string): number {
  return Math.min(standardRate(state, id) * revisedLift(state, id), rateCap(state, id));
}

/** A line's rates against its standard: 0.85 means 15% under. */
export function relativeRate(state: RailGameState, id: string): number {
  return state.companies[id]!.rateIndex / standardRate(state, id);
}

const competitionCache = new WeakMap<Flow[], Map<string, Map<string, number>>>();

/**
 * How much of each railroad's traffic another railroad could take from it.
 * For every flow, the routes are shared out at standard rates; a line on one
 * route is contested by each line on another route that carries a real share
 * of the same flow. The weight is the share of the first line's own
 * ton-miles at stake.
 */
export function competition(network: Network, flows: Flow[]): Map<string, Map<string, number>> {
  let out = competitionCache.get(flows);
  if (out) return out;
  out = new Map();
  const contested = new Map<string, Map<string, number>>();
  const total = new Map<string, number>();
  for (const f of flows) {
    const options = shareRoutes(network, f.routes, f.freight, {});
    // The connecting lines beyond the map compete with no one on it.
    const sets = options.map((o) => new Set(o.route.legs.map((l) => l.railroad).filter((id) => !isBeyond(id))));
    options.forEach((o, i) => {
      const w = f.volume * o.route.miles * o.share;
      for (const a of sets[i]!) total.set(a, (total.get(a) ?? 0) + w);
      options.forEach((o2, j) => {
        if (i === j || o2.share < 0.1) return;
        for (const a of sets[i]!) {
          for (const b of sets[j]!) {
            if (sets[i]!.has(b) || sets[j]!.has(a)) continue;
            if (!contested.has(a)) contested.set(a, new Map());
            contested.get(a)!.set(b, (contested.get(a)!.get(b) ?? 0) + w);
          }
        }
      });
    });
  }
  for (const [a, m] of contested) {
    const row = new Map<string, number>();
    for (const [b, w] of m) row.set(b, w / Math.max(1, total.get(a) ?? 1));
    out.set(a, row);
  }
  competitionCache.set(flows, out);
  return out;
}

const stopsCache = new WeakMap<Network, Map<string, Set<string>>>();

/** The cities each line serves. */
function stopsOf(network: Network): Map<string, Set<string>> {
  let out = stopsCache.get(network);
  if (out) return out;
  out = new Map();
  for (const r of network.railroads.values()) out.set(r.id, new Set(r.segments.flatMap((s) => [s.from, s.to])));
  stopsCache.set(network, out);
  return out;
}

/** Whether two lines meet in a city, which is where they can fight over rates. */
export function shareACity(network: Network, a: string, b: string): boolean {
  const stops = stopsOf(network);
  const sa = stops.get(a);
  const sb = stops.get(b);
  if (!sa || !sb) return false;
  for (const c of sa) if (sb.has(c)) return true;
  return false;
}

/** Lines that compete with this one, strongest first. Only lines that meet it in a city count: a road elsewhere on a rival through route does not cut rates against it. */
export function competitors(state: RailGameState, id: string): { id: string; weight: number }[] {
  const { network, flows } = worldOf(state);
  const m = competition(network, flows).get(id);
  if (!m) return [];
  return [...m.entries()]
    .filter(([cid, w]) => w >= COMPETES && shareACity(network, id, cid))
    .map(([cid, weight]) => ({ id: cid, weight }))
    .sort((a, b) => b.weight - a.weight);
}

export function baronActive(state: RailGameState, b: Baron): boolean {
  if (state.playingAs === b.id) return false;
  if (b.firm && state.holdingCos?.[b.id]?.ended) return false;
  if (notYetArrived(b, state.year, state.month)) return false;
  return !departed(state, b);
}

/** Scheduled stock decisions cannot precede a historical arrival or succession. */
export function strategicActorActive(state: RailGameState, b: Baron): boolean {
  return baronActive(state, b) &&
    !(b.arrives === state.year && (b.arrivesMonth ?? 1) === state.month);
}

function aimsOf(scenario: RailScenario, controller: string): BaronAims {
  return scenario.barons.find((b) => b.id === controller)?.aims ?? BOARD_AIMS;
}

export function poolOf(state: RailGameState, id: string): Pool | undefined {
  return state.pools.find((p) => p.members.includes(id));
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** A month of the rivals' moves. Mutates the state. */
export function rivalsMonth(state: RailGameState, rng: Rng, news: RailNews[], buy: (id: string, shares: number) => number): void {
  const { scenario } = worldOf(state);
  baronPursesMonth(state, news, (b) => depart(state, scenario, b, true));
  comingsAndGoings(state, scenario, news);
  grudgesMonth(state, news);
  goalsMonth(state, news);
  leagueMonth(state, news);
  mindsMonth(state, news);
  setRates(state, scenario, rng, news);
  managePools(state, scenario, rng, news);
  if (!state.strategicLedger) raid(state, scenario, rng, news, buy);
  if (!minded(state)) build(state, scenario, rng, news);
  finance(state, news);
}

/** A man leaves the game: his lines, stakes, money and debts pass to his heir, or to the sitting boards. Mutates the state. */
export function depart(state: RailGameState, scenario: RailScenario, b: Baron, ruined = false): void {
  const heir = ruined ? undefined : scenario.barons.find((x) => x.id === b.heir && !state.baronPurse?.[x.id]?.ruined);
  const to = heir?.id ?? BOARD;
  for (const c of Object.values(state.companies)) {
    if (c.controller === b.id) c.controller = to;
    const held = c.stakes[b.id];
    if (held) {
      delete c.stakes[b.id];
      c.stakes[to] = (c.stakes[to] ?? 0) + held;
    }
  }
  const purse = state.baronPurse?.[b.id];
  const owes = purse?.loan ?? 0;
  if (heir) {
    // His executors close his short, and his broker keeps the loan on the shares for the heir.
    state.baronCash[heir.id] = (state.baronCash[heir.id] ?? 0) + (state.baronCash[b.id] ?? 0) + baronShortEquity(state, b.id);
    if (owes) purseFor(state, heir.id).loan += owes;
  }
  state.baronCash[b.id] = 0;
  if (purse) {
    // A bankrupt's lenders get about half.
    if (owes && !heir && !ruined && b.broke && !purse.stays) purse.left = owes / 2;
    purse.loan = 0;
    delete purse.short;
  }
  passBlocks(state, b, heir && heir.id !== state.playingAs ? heir : undefined);
  for (const p of state.projects) if (p.owner === b.id) p.owner = to;
  delete state.raids[b.id];
}

/** Barons who arrive, leave, or take over a line on the historical calendar. */
function comingsAndGoings(state: RailGameState, scenario: RailScenario, news: RailNews[]): void {
  for (const b of scenario.barons) {
    if (state.playingAs === b.id) continue;
    // A game begun before he was thought of has put no money by for him.
    if (b.cash && baronActive(state, b)) state.baronCash[b.id] ??= b.cash;
    if (b.arrives === state.year && state.month === (b.arrivesMonth ?? 1) && !b.heirOf) {
      const took = b.debut ? debut(state, b, news) : null;
      if (took !== false) news.push({ kind: 'rivals', text: b.arrivesText ? `${b.arrivesText} ${aimsSaid(state, b)}`.trim() : `${b.name} arrives ${inNation(state.scenarioId, 'on Wall Street', 'in Capel Court', 'on the Exchange', 'in Kabutocho')}${took ? ` and buys control of the ${took}` : ''}. ${aimsSaid(state, b)}`.trim() });
    }
    if (!state.baronPurse?.[b.id]?.ruined && leavesAt(state, b) === state.year * 12 + state.month - 1) {
      depart(state, scenario, b);
      news.push({ kind: 'rivals', text: (state.baronPurse?.[b.id]?.stays && b.broke?.text) || (b.leavesText ?? `${b.name} leaves the game.`) });
    }
    for (const t of takeOvers(b)) {
      if (t.year !== state.year || t.month !== state.month || state.baronPurse?.[b.id]?.ruined) continue;
      const c = state.companies[t.railroad];
      if (c && c.controller === t.from) {
        c.controller = b.id;
        const held = c.stakes[t.from] ?? 0;
        delete c.stakes[t.from];
        c.stakes[b.id] = (c.stakes[b.id] ?? 0) + held;
        news.push({ kind: 'rivals', text: t.text });
      }
    }
  }
}

/** Share of a road a baron new to the sandbox buys to take control of it. */
export const DEBUT_STAKE = 0.25;

/**
 * A baron new to a sandbox makes his entrance: buys control of an independent
 * road (his own of history first), or charters one. The road he took, false
 * when he chartered one (its news says so), null when he did neither.
 * Mutates the state.
 */
function debut(state: RailGameState, b: Baron, news: RailNews[]): string | false | null {
  const { network } = worldOf(state);
  const open = Object.entries(state.companies).filter(([id, c]) => c.controller === BOARD && c.receivership === 0 && (network.railroads.get(id)?.segments.length ?? 0) > 0);
  if (b.debut === 'takeover' && open.length) {
    const own = open.filter(([id]) => network.railroads.get(id)?.baron === b.id);
    const cash = state.baronCash[b.id] ?? 0;
    // A man of history buys the road he came for, where he can pay for it.
    const aim = state.sandbox ? undefined : b.aims?.targets?.map((t) => open.find(([id, c]) => id === t && c.shares * DEBUT_STAKE * c.price <= cash * 0.8)).find((x) => x);
    const pool = aim ? [aim] : own.length ? own : open;
    const [id, c] = pool[Math.floor(hash(`${state.seed}|debut|${b.id}`) * pool.length)]!;
    const want = Math.round(c.shares * DEBUT_STAKE);
    const n = Math.max(0, Math.min(want, Math.floor((cash * 0.8) / Math.max(1, c.price))));
    c.stakes[b.id] = (c.stakes[b.id] ?? 0) + n;
    state.baronCash[b.id] = cash - n * c.price;
    c.controller = b.id;
    return network.railroads.get(id)!.short;
  }
  const charter: RailNews[] = [];
  if (foundRoad(state, charter, [b], true)) {
    news.push({ kind: 'rivals', text: `${b.name} arrives ${inNation(state.scenarioId, 'on Wall Street', 'in Capel Court', 'on the Exchange', 'in Kabutocho')} with a road of his own in mind. ${aimsSaid(state, b)}`.trim() }, ...charter);
    return false;
  }
  return null;
}

/** What the papers say a baron is after: a man of history's aims name his roads of history, which a map of chance roads does not have. */
function aimsSaid(state: RailGameState, b: Baron): string {
  return state.sandbox?.madeRoads && !b.id.startsWith('rival-') ? '' : b.aims?.summary ?? '';
}

/** Business below this is a slump. */
export const SLUMP = 0.9;
/** How much readier the barons are to open a rate war in a slump. */
export const SLUMP_WARS = 2.4;

/** Answer rate cuts, start rate wars, and drift back to the standard tariff in peacetime. */
function setRates(state: RailGameState, scenario: RailScenario, rng: Rng, news: RailNews[]): void {
  const name = (id: string) => worldOf(state).network.railroads.get(id)!.short;
  // Rate wars begin with a baron's choice, and sooner when there is not freight enough to go round.
  const hunger = state.economy < SLUMP ? SLUMP_WARS : state.economy < 0.96 ? (1 + SLUMP_WARS) / 2 : 1;
  if (!minded(state)) for (const b of scenario.barons) {
    if (!b.aims || !baronActive(state, b) || !rng.chance(b.aims.aggression * 0.025 * hunger)) continue;
    const lines = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id && !poolOf(state, id));
    const fights = lines.flatMap((id) => competitors(state, id).filter((k) => state.companies[k.id]!.controller !== b.id && !allied(state, id, k.id)).map((k) => ({ id, foe: k.id, w: k.weight })));
    const pick = fights.sort((x, y) => y.w - x.w)[0];
    if (!pick) continue;
    const c = state.companies[pick.id]!;
    const rel = relativeRate(state, pick.id);
    if (rel < 0.95) continue;
    c.rateIndex = Math.max(RATE_RANGE.min, standardRate(state, pick.id) * 0.82);
    // The aggressor holds the cut for months, whatever the others do.
    c.warHold = 6 + Math.round(b.aims.aggression * 8);
    news.push({ kind: 'rivals', barons: [b.id], text: `${b.name} opens a rate war. The ${name(pick.id)} cuts its rates 18% to take traffic from the ${name(pick.foe)}.` });
  }

  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === PLAYER || c.receivership > 0) continue;
    const rel = relativeRate(state, id);
    c.warMonths = rel < WAR_LEVEL ? (c.warMonths ?? 0) + 1 : 0;
    const pool = poolOf(state, id);
    if (pool) {
      // A member of a regional pool sent against a road put out of it keeps its cut while that lasts.
      if (pool.assoc && (c.warHold ?? 0) > 0) {
        c.warHold! -= 1;
        continue;
      }
      // Pooled lines hold the standard tariff, or what the law allows.
      c.rateIndex = lawfulStandard(state, id);
      c.warHold = 0;
      continue;
    }
    const aims = aimsOf(scenario, c.controller);
    const holding = (c.warHold ?? 0) > 0;
    if (holding) c.warHold! -= 1;
    const under = competitors(state, id)
      .filter((k) => state.companies[k.id]!.controller !== c.controller && !allied(state, id, k.id) && !evenTogether(state, id, k.id))
      .map((k) => ({ id: k.id, rel: relativeRate(state, k.id) }))
      .filter((k) => k.rel < rel * UNDERCUT)
      .sort((a, b) => a.rel - b.rel)[0];
    if (under) {
      if (!rng.chance(0.1 + aims.aggression * 0.4)) continue;
      const floor = Math.max(RATE_RANGE.min, standardRate(state, id) * 0.6);
      // Most lines meet a cut part way; a fighter goes below it.
      const answer = aims.aggression >= 0.7 ? under.rel - 0.03 : under.rel + 0.04;
      const match = Math.max(floor, standardRate(state, id) * answer);
      if (match >= c.rateIndex) continue;
      c.rateIndex = match;
      const who = state.companies[under.id]!.controller === PLAYER ? 'your' : 'the';
      // Report a line joining a war, and every answer to your own cuts.
      if (who === 'your' || (c.controller !== BOARD && (c.warMonths ?? 0) <= 1)) {
        news.push({ kind: 'rivals', barons: [c.controller], text: `The ${name(id)} answers ${who} ${name(under.id)}'s rates, cutting to ${pct(relativeRate(state, id))} of its standard tariff.` });
      }
    } else if (rel < 1 && !holding) {
      c.rateIndex = Math.min(lawfulStandard(state, id), c.rateIndex * 1.03);
    } else if (rel > OVER) {
      // A board that finds itself far over the standard tariff comes down before its shippers leave it.
      c.rateIndex = Math.max(lawfulStandard(state, id), c.rateIndex * 0.98);
    } else if ((c.warMonths ?? 0) > 12) {
      // A long war wears everyone out.
      c.rateIndex = Math.min(lawfulStandard(state, id), c.rateIndex * 1.01);
    }
  }
}

/** A chance a month that a man with a score to settle leaves a pool with the man it is against. */
const SORE_LEAVES = 0.03;

/** Fighting lines agree to pool; pools break when someone cheats or tires of them. */
function managePools(state: RailGameState, scenario: RailScenario, rng: Rng, news: RailNews[]): void {
  const name = (id: string) => worldOf(state).network.railroads.get(id)!.short;
  const list = (ids: string[]) => ids.map((id) => `the ${name(id)}`).join(ids.length > 2 ? ', ' : ' and ').replace(/, (the [^,]+)$/, ' and $1');

  // Breaking.
  for (const pool of [...state.pools]) {
    // A regional pool keeps its own discipline.
    if (pool.assoc) continue;
    let breaker: string | null = null;
    /** The member the others hold it against. */
    let blame: string | undefined;
    let why = '';
    for (const id of pool.members) {
      // Rates the law holds down are nobody's cheating.
      if (state.companies[id]!.rateIndex < lawfulStandard(state, id) * 0.97) {
        breaker = blame = id;
        why = `The ${name(id)} cuts its rates behind the others' backs`;
        break;
      }
    }
    if (!breaker) {
      const outsider = pool.members
        .flatMap((id) => competitors(state, id).filter((k) => !pool.members.includes(k.id) && relativeRate(state, k.id) < 0.92 && k.weight > 0.15))
        .sort((a, b) => b.weight - a.weight)[0];
      if (outsider && rng.chance(0.2)) {
        breaker = outsider.id;
        why = `The ${name(outsider.id)}, outside the pool, takes so much traffic at its low rates that the pool can't hold`;
      }
    }
    if (!breaker) {
      const restless = Math.max(...pool.members.map((id) => aimsOf(scenario, state.companies[id]!.controller).aggression));
      const sore = minded(state) ? unforgiven(state, pool.members.map((id) => state.companies[id]!.controller)) : undefined;
      if (rng.chance(0.01 + restless * 0.025 + (sore ? SORE_LEAVES : 0))) {
        breaker = pool.members[0]!;
        why = 'The members quarrel over the division of traffic';
        const angry = sore && pool.members.find((id) => state.companies[id]!.controller === sore.b.id);
        const out = minded(state) ? pool.members.find((id) => state.companies[id]!.controller !== PLAYER && aimsOf(scenario, state.companies[id]!.controller).aggression === restless) : undefined;
        const man = out && restless >= 0.5 ? scenario.barons.find((b) => b.id === state.companies[out]!.controller) : undefined;
        if (sore && angry) {
          why = `${sore.b.name} takes the ${name(angry)} out of it. ${revengeWhy(state, sore.b, sore.who)}`.replace(/\.$/, '');
          blame = angry;
        } else if (man) {
          why = `${man.name} takes the ${name(out!)} out of it. He thinks it would carry more on its own terms`;
          blame = out;
        }
      }
    }
    if (breaker) {
      if (blame) poolBroken(state, pool.members, blame);
      state.pools = state.pools.filter((p) => p !== pool);
      for (const id of pool.members) state.companies[id]!.warMonths = 0;
      news.push({ kind: 'pool', barons: [...new Set(pool.members.map((m) => state.companies[m]!.controller))], text: `The pool between ${list(pool.members)} breaks up. ${why}.` });
    }
  }

  // Forming.
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === PLAYER || poolOf(state, id) || (c.warMonths ?? 0) < 4) continue;
    const foe = competitors(state, id).find((k) => {
      const kc = state.companies[k.id]!;
      return kc.controller !== PLAYER && kc.controller !== c.controller && !poolOf(state, k.id) && (kc.warMonths ?? 0) >= 3;
    });
    if (!foe) continue;
    const wills = [[id, foe.id], [foe.id, id]].map(([a, z]) => { const p = aimsOf(scenario, state.companies[a!]!.controller).pooling; return minded(state) ? peaceMind(state, a!, z!, p) : p; });
    const willing = (wills[0]! + wills[1]!) / 2;
    if (!rng.chance(willing * 0.35)) continue;
    const members = [id, foe.id];
    // A pool takes in at most two more of the lines fighting over the same traffic.
    for (const k of [...competitors(state, id), ...competitors(state, foe.id)].sort((x, y) => y.weight - x.weight)) {
      const kc = state.companies[k.id]!;
      if (members.length >= 4) break;
      if (members.includes(k.id) || poolOf(state, k.id) || kc.controller === PLAYER) continue;
      if ((kc.warMonths ?? 0) >= 2 && k.weight > 0.2) members.push(k.id);
    }
    const invited = [...new Set([...competitors(state, id), ...competitors(state, foe.id)].map((k) => k.id))]
      .filter((k) => state.companies[k]!.controller === PLAYER && !poolOf(state, k));
    const why = minded(state) ? ` ${whyPeace(state, members)}` : '';
    for (const m of members) state.companies[m]!.rateIndex = lawfulStandard(state, m);
    settled(state, members);
    state.pools.push({ id: `pool${state.nextId++}`, members, invited, formed: { year: state.year, month: state.month } });
    news.push({ kind: 'pool', barons: [...new Set(members.map((m) => state.companies[m]!.controller))], text: `${list(members).replace(/^t/, 'T')} form a pool and put their rates back to the standard tariff.${why}${invited.length ? ` They invite your ${invited.map(name).join(' and ')} to join.` : ''}` });
  }
}

/** Barons buy into lines they want, and take the chair when they have the votes. */
export function raid(state: RailGameState, scenario: RailScenario, rng: Rng, news: RailNews[], buy?: (id: string, shares: number) => number, review?: StrategicReview): void {
  const { network } = worldOf(state);
  const name = (id: string) => network.railroads.get(id)!.short;
  for (const b of scenario.barons) {
    if (!b.aims || !baronActive(state, b) || b.aims.raiding <= 0) continue;
    const account = review?.ledger.accounts[b.id];
    if (review && (!review.active.has(b.id) || !account)) continue;
    let r = state.raids[b.id];
    const cash = state.baronCash[b.id] ?? 0;
    if (!r) {
      // Where the rivals choose their moves, he begins one when it is the best thing he can do (rivalMind.ts).
      if (minded(state)) continue;
      // A raid that ended or was absorbed this month cannot restart at
      // the next weekly review. Unsuccessful initiation rolls can retry.
      if (account?.aged || cash < 500_000 || !rng.chance(review ? reviewChance(b.aims.raiding * 0.08) : b.aims.raiding * 0.08)) continue;
      const target = chooseTarget(state, b, network);
      if (!target) continue;
      r = state.raids[b.id] = { target, months: 0, reported: 0 };
    }
    const c = state.companies[r.target]!;
    if (!account || !account.aged) {
      r.months += 1;
      if (account) account.aged = true;
    }
    if (!c || c.controller === b.id || c.receivership > 0 || r.months > 48 || peaceWith(state, b.id, r.target) || partedFrom(state, r.target, b.id)) {
      delete state.raids[b.id];
      continue;
    }
    if (c.injunction && c.injunction.months > 0 && c.injunction.against === b.id) continue;
    const held = c.stakes[b.id] ?? 0;
    const firstWeeklyFill = account?.raid === 0;
    // He does not spend what his house and his broker will want of him.
    const ready = minded(state) ? Math.max(0, cash - keepsOf(state, b) / 2) : cash;
    const desired = Math.floor(Math.min(c.shares * 0.02, publicShares(state, r.target) * 0.4, ready / (c.price * 1.05)));
    // Keep the old minimum for the monthly decision; smaller whole lots
    // can divide an eligible order among four reviews.
    const n = review && desired >= 10 ? strategicBuy(state, review, b.id, r.target, 'raid', desired) : desired;
    if (review ? desired < 10 || n === 0 : n < 10) {
      if (cash < c.price * 500 && !minded(state)) delete state.raids[b.id];
      continue;
    }
    if (!review) {
      const cost = buy!(r.target, n);
      state.baronCash[b.id] = cash - cost;
      c.stakes[b.id] = held + n;
    }
    const share = (held + n) / c.shares;
    const yours = c.controller === PLAYER || (state.holdings[r.target] ?? 0) > 0;
    const tenth = Math.floor(share * 10);
    if (minded(state)) {
      if (yours ? tenth > r.reported : !r.out && comesOut(r, share)) {
        const why = r.out ? '' : ` ${whyBuy(state, b, r.target)}`;
        news.push({ kind: 'rivals', railroad: r.target, barons: [b.id], text: yours
          ? `${b.name} now holds ${pct(share)} of the ${name(r.target)}${c.controller === PLAYER ? ' and is gathering votes against you' : ''}.${why}`
          : `It comes out that ${b.name} has been buying ${name(r.target)} shares, and holds ${pct(share)} of the road.${why}` });
        if (!r.out) hurt(state, c.controller, b.id, 'raid', r.target);
        r.out = true;
      }
    } else if (r.months === 1 && !yours && (!review || firstWeeklyFill)) {
      news.push({ kind: 'rivals', text: `${b.name} is buying ${name(r.target)} shares.` });
    } else if (yours && tenth > r.reported) {
      news.push({ kind: 'rivals', text: `${b.name} now holds ${pct(share)} of the ${name(r.target)}${c.controller === PLAYER ? ' and is gathering votes against you' : ''}.` });
    }
    r.reported = Math.max(r.reported, tenth);
    if (inTrust(state, c)) {
      // Shares in a voting trust carry no chair, however many he has.
    } else if (held + n > c.shares / 2 && c.controller !== PLAYER) {
      news.push({ kind: 'rivals', text: `${b.name} has a majority of the ${name(r.target)} and takes the chair from ${controllerName(scenario, c.controller)}.` });
      c.controller = b.id;
      c.challenge = false;
      c.canvassed = false;
      delete state.raids[b.id];
    } else if (held + n > c.shares / 2) {
      news.push({ pop: 'lost', kind: 'control', text: `${b.name} has a majority of your ${name(r.target)}, calls a special meeting and takes the chair.` });
      c.controller = b.id;
      // Your men keep only the seats your own stock elects: no more than a minority holds.
      if (c.directors) c.directors = Math.min(4, Math.max(1, Math.round((BOARD_SEATS * (state.holdings[r.target] ?? 0)) / c.shares)));
      c.payout = 0.75;
      c.maintenance = 'normal';
      delete state.raids[b.id];
    }
  }
}

function chooseTarget(state: RailGameState, b: Baron, network: Network): string | null {
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id);
  const reach = new Set(mine.flatMap((id) => network.railroads.get(id)!.segments.flatMap((s) => [s.from, s.to])));
  const busy = new Set(Object.entries(state.raids).filter(([k]) => k !== b.id).map(([, r]) => r.target));
  const cash = state.baronCash[b.id] ?? 0;
  let best: { id: string; score: number } | null = null;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === b.id || c.receivership > 0 || busy.has(id)) continue;
    const rr = network.railroads.get(id)!;
    const preferred = b.aims!.targets?.indexOf(id) ?? -1;
    const connects = rr.segments.some((s) => reach.has(s.from) || reach.has(s.to));
    if (preferred < 0 && !connects) continue;
    if (peaceWith(state, b.id, id)) continue;
    const need = Math.max(0, c.shares * 0.4 - (c.stakes[b.id] ?? 0)) * c.price;
    if (need > cash * 1.5 || need <= 0) continue;
    const net = trailing(c.results).net;
    let score = Math.max(0, net) / Math.max(need, 1);
    if (preferred >= 0) score += 1 - preferred * 0.1;
    // Your lines tempt a raider when you hold little of them.
    if (c.controller === PLAYER) score += 0.3 * (1 - Math.min(1, (state.holdings[id] ?? 0) / (c.shares * 0.5)));
    // The big barons leave each other alone unless the line is on their list.
    if (c.controller !== BOARD && c.controller !== PLAYER && preferred < 0) score *= 0.3;
    if (!best || score > best.score) best = { id, score };
  }
  return best && best.score > 0.02 ? best.id : null;
}

/** Builder barons start the lines on their plans, one at a time. */
function build(state: RailGameState, scenario: RailScenario, rng: Rng, news: RailNews[]): void {
  if (state.month !== 3) return;
  for (const b of scenario.barons) {
    if (!b.aims?.plans || !baronActive(state, b) || !rng.chance(b.aims.building)) continue;
    startPlan(state, b, news);
  }
}

/** A baron with no line under way starts the next one on his plans that he can. Whether he did. Mutates the state. */
export function startPlan(state: RailGameState, b: Baron, news: RailNews[], mind?: { why: (road: string, from: string, to: string) => string; idle: number }): boolean {
  if (!b.aims?.plans || state.projects.some((p) => p.owner === b.id)) return false;
  const { network } = worldOf(state);
  let putOff = false;
  for (const [rid, from, to] of b.aims.plans) {
    const c = state.companies[rid];
    const rr = network.railroads.get(rid);
    if (!c || !rr || c.controller !== b.id || c.receivership > 0) continue;
    if (surveyProblem(network, rr, state.projects, from, to, state.year)) continue;
    // A line its subscribers are already building is not begun twice.
    if (willOpen(state, rid, from, to) || keptForState(state, rid, from, to)) continue;
    // A road that has its first line still to open does not go looking for another.
    if (firstLineToCome(state, rid)) continue;
    // Dr. Strousberg pays his builders in the road's own shares, and needs no banker.
    const inShares = b.id === 'strousberg' && isGermany(state.scenarioId) && germanNow(state) < GENERAL_TO && !generalRefuses(state, rid);
    const terminal = rivalTerminal(state, network, rid, from, to);
    // He weighs the Air Line, the villages and every hamlet, and takes whichever pays best.
    const route = rivalRoute(network, from, to, inShares ? { ...terminal, contractor: GENERAL } : terminal, state.year, trackPrice(state, 'line', [from, to]));
    if (!route) continue;
    const { spec, survey: s } = route;
    // No baron tries a river no one has bridged, where the map says none will.
    if (s.barred) continue;
    // Only when the bankers would carry most of it.
    const t = trailing(c.results);
    const offer = bondOffer({ operatingIncome: t.gross - t.expenses, bondInterest: c.bondInterest, amount: s.cost * CONSTRUCTION_BOND_SHARE, market: state.market, buildingLeft: s.cost, constructionBonds: 0, crunch: state.creditCrunch > 0, ...rivalTerms(state, rid) });
    // In tight money he needs more of it in the till, and he does not borrow at ten percent to begin a line.
    const lends = offer && !(creditFollowsEarnings(state) && tooDear(state, offer.rate));
    const inHand = 1 - 0.5 * buildingMood(state);
    // The bankers, the road's own till, or a state that has endorsed its bonds by the mile.
    const wanting = !inShares && !lends && c.treasury < s.cost * inHand && promised(state, rid, from, to, s.miles) < s.cost * 0.1;
    let took = 0;
    if (wanting) {
      // A man with money lying idle takes the bonds himself, at what the houses would have given for them.
      const lacks = Math.ceil((s.cost * inHand - Math.max(0, c.treasury)) / 0.9 / 50_000) * 50_000;
      if (mind && lacks * 0.9 <= mind.idle * 0.6 && lacks <= bondRoom(c)) took = lacks;
    }
    if (took) {
      const paid = took * 0.9;
      state.baronCash[b.id] = (state.baronCash[b.id] ?? 0) - paid;
      c.treasury += paid;
      c.bonds += took;
      c.constructionBonds += took;
      c.bondInterest += took * 0.07;
      const held = ((state.baronBonds ??= {})[b.id] ??= {});
      const was = held[rid] ?? { face: 0, cost: 0 };
      held[rid] = { face: was.face + took, cost: was.cost + paid, of: c.bonds };
    } else if (wanting) {
      // Where credit follows earnings, the Street hears of a line put off for want of money.
      if (creditFollowsEarnings(state) && !putOff) news.push({ kind: 'building', railroad: rid, text: `The ${rr.short} puts off its line from ${network.cities.get(from)!.name} to ${network.cities.get(to)!.name}. The bankers will not take its bonds ${tightness(state) >= 0.3 ? 'while money is so tight' : 'on its present earnings'}.` });
      putOff = true;
      continue;
    }
    c.treasury -= CHARTER_COST;
    const states = chartersNeeded(state, rid, from, to);
    state.projects.push({ id: `p${state.nextId++}`, railroad: rid, owner: b.id, from, to, miles: s.miles, cost: s.cost, spent: 0, stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, ...(states.length ? { states } : {}), spec });
    news.push({ kind: 'building', ...(mind ? { railroad: rid, barons: [b.id] } : {}), text: (isBritain(state.scenarioId) ? `${b.name}'s ${rr.short} deposits a bill in Parliament for a line from ${network.cities.get(from)!.name} to ${network.cities.get(to)!.name}, ${s.miles} miles.` : `${b.name}'s ${rr.short} applies for a ${isGermany(state.scenarioId) ? 'concession' : 'charter'} to build from ${network.cities.get(from)!.name} to ${network.cities.get(to)!.name}, ${s.miles} miles.`) + (mind ? ` ${mind.why(rid, from, to)}${took ? ` ${tookBonds(took)}` : ''}` : '') });
    return true;
  }
  return false;
}

/** Rival lines building track sell bonds to keep out of floating debt. */
function finance(state: RailGameState, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    // In floating debt, or with the contractors stopped for want of money.
    if (c.controller === PLAYER || c.receivership > 0 || (c.treasury >= 0 && !state.projects.some((p) => p.railroad === id && p.stalled))) continue;
    const left = buildingLeft(state, id);
    if (left <= 0) continue;
    const t = trailing(c.results);
    let amount = Math.ceil((-c.treasury + Math.min(left, 1_000_000)) / 100_000) * 100_000;
    while (amount >= 100_000) {
      const offer = bondOffer({ operatingIncome: t.gross - t.expenses, bondInterest: c.bondInterest, amount, market: state.market, buildingLeft: left, constructionBonds: c.constructionBonds, crunch: state.creditCrunch > 0, room: bondRoom(c), ...rivalTerms(state, id) });
      if (offer) {
        c.treasury += amount * (1 - BOND_COMMISSION);
        c.bonds += amount;
        c.bondInterest += amount * offer.rate;
        if (offer.security === 'construction') c.constructionBonds += amount;
        break;
      }
      amount = Math.floor(amount / 200_000) * 100_000;
    }
    // Turned away by every house, a road in floating debt may find a baron who deals in money.
    if (amount < 100_000 && c.treasury < 0) {
      const need = Math.ceil(-c.treasury / 100_000) * 100_000;
      baronRescue(state, id, need, news);
    }
  }
}

/**
 * At a line's annual meeting, a baron with a big enough block can vote out
 * the management. You are handled in control.ts; this is baron against
 * board or baron against baron. Mutates the state.
 */
export function rivalMeetings(state: RailGameState, scenario: RailScenario, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.meetingMonth !== state.month || c.controller === PLAYER || c.challenge || c.receivership > 0 || c.lease || inTrust(state, c)) continue;
    const enjoined = c.injunction && c.injunction.months > 0 ? c.injunction.against : null;
    const [raider, stake] = Object.entries(c.stakes).filter(([k]) => k !== c.controller && k !== BOARD && k !== CROWN && k !== enjoined && !partedFrom(state, id, k)).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (!raider || !stake || stake < c.shares * 0.1) continue;
    // Men sworn against the man in the chair vote their shares as one.
    const friends = friendsVotes(state, id, raider, enjoined);
    const loyalty = MANAGEMENT_LOYALTY - (poorResults(c) ? POOR_RESULTS_PENALTY : 0);
    const pub = publicShares(state, id) * PUBLIC_TURNOUT;
    const management = blockHeld(c) - stake - friends + pub * loyalty;
    const challenger = stake + friends + pub * (1 - loyalty);
    if (challenger <= management) continue;
    const rr = worldOf(state).network.railroads.get(id)!;
    news.push({ kind: 'rivals', text: `${controllerName(scenario, raider).replace(/^./, (m) => m.toUpperCase())} wins the ${rr.name} annual meeting and takes the chair from ${controllerName(scenario, c.controller)}.${friends > 0 ? ' The men who act with him voted their shares for him.' : ''}` });
    c.controller = raider;
  }
}

/** What a baron is up to, for the barons panel. */
export function baronActivity(state: RailGameState, baronId: string): string[] {
  const { network } = worldOf(state);
  const name = (id: string) => network.railroads.get(id)!.short;
  const out: string[] = [];
  const r = state.raids[baronId];
  if (r && (!minded(state) || r.out || watched(state, baronId))) {
    const c = state.companies[r.target]!;
    out.push(`Buying ${name(r.target)} shares, holding ${pct((c.stakes[baronId] ?? 0) / c.shares)}`);
  }
  for (const p of state.projects.filter((x) => x.owner === baronId)) {
    out.push(`${p.stage === 'charter' ? 'Seeking a charter' : 'Building'} from ${network.cities.get(p.from)!.name} to ${network.cities.get(p.to)!.name}`);
  }
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== baronId) continue;
    const pool = poolOf(state, id);
    if (pool) out.push(`${name(id)} in a pool`);
    else if (relativeRate(state, id) < WAR_LEVEL) out.push(`${name(id)} cutting rates, ${pct(relativeRate(state, id))} of standard`);
  }
  return out;
}

export type { CompanyState };
