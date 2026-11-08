import type { Rng } from '../rng';
import { charteredStates, LOBBY_TIERS, LOBBYIST_NAME, type LobbyTier } from './charters';
import { PLAYER } from './control';
import { offence } from './legal';
import { CONGRESS, LEGISLATURES } from './politics';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { lobbyTrait } from './traits';

// The lobbyist works on his own. You tell him where to concentrate; he
// spreads your money across those states, and the more he spends in a state
// the more friends he has there. Friends get things done without your
// hearing about it until it is done: kinder laws, friendlier judges, a bond
// issue voted, a rival's charter lost in committee.

/** Where he concentrates. */
export type LobbyFocus = 'chartered' | 'considered' | 'neighbors';

export const FOCUS: Record<LobbyFocus, { label: string; blurb: string }> = {
  chartered: { label: 'Only where I hold charters', blurb: 'Every dollar goes to the states your roads already run in. The deepest friendships, in the fewest places.' },
  considered: { label: 'Charters held and charters pending', blurb: 'Your states, and every state with a charter before its legislature, yours or a rival\'s.' },
  neighbors: { label: 'Neighbors, to prepare for expansion', blurb: 'The states next door to yours, where you will want charters later. Friends made early come cheaper.' },
};

/** States that share a border, for expansion. */
export const NEIGHBORS: Record<string, string[]> = {
  'New York': ['Pennsylvania'],
  Pennsylvania: ['New York', 'Maryland', 'West Virginia', 'Ohio'],
  Maryland: ['Pennsylvania', 'West Virginia'],
  'West Virginia': ['Pennsylvania', 'Maryland', 'Ohio'],
  Ohio: ['Pennsylvania', 'West Virginia', 'Indiana', 'Michigan'],
  Indiana: ['Ohio', 'Michigan', 'Illinois'],
  Michigan: ['Ohio', 'Indiana'],
  Illinois: ['Indiana', 'Missouri'],
  Missouri: ['Illinois'],
};

/** What he can bring off in a state on his own. */
export type GainKind = 'mood' | 'charters' | 'press' | 'aidBonds' | 'taxRelief' | 'rivalDelay' | 'rightOfWay' | 'granger' | 'judges' | 'prosecutor' | 'landGrant';

export interface GainSpec {
  label: string;
  /** What it does, for the list. */
  effect: string;
  /** Influence he needs in the state before he can try. */
  needs: number;
  /** Months it lasts, or 0 for something done once. */
  months: number;
}

export const GAINS: Record<GainKind, GainSpec> = {
  mood: { label: 'Warming the legislature', effect: 'The members think better of your roads every month he spends there.', needs: 0, months: 0 },
  charters: { label: 'Votes for your charters', effect: 'He counts heads for every charter you have before the legislature.', needs: 0, months: 0 },
  press: { label: 'Friendly editors', effect: 'The state papers go easy on you: notoriety fades faster.', needs: 0.3, months: 12 },
  aidBonds: { label: 'A favorable bond issue', effect: 'The towns vote half as much again in aid bonds for your new lines, and $2,000 a mile where they voted none.', needs: 0.4, months: 18 },
  taxRelief: { label: 'Tax relief', effect: 'The legislature abates the tax on your roads there: a rebate every month for each mile of track.', needs: 0.5, months: 12 },
  rivalDelay: { label: 'Rival charters stuck in committee', effect: 'Rival charters before the legislature lose ground every month.', needs: 0.5, months: 12 },
  rightOfWay: { label: 'A right-of-way act', effect: 'Condemnation made easy: new lines into or out of the state cost 8% less.', needs: 0.7, months: 24 },
  granger: { label: 'The Granger bill buried', effect: 'The rate bill stays in committee, however the farmers feel.', needs: 0.8, months: 12 },
  judges: { label: 'Friendly judges', effect: 'Warrants are hard to swear out there, and suits there go your way.', needs: 1, months: 12 },
  prosecutor: { label: 'A prosecutor who looks away', effect: 'Any warrant against you there is quietly dropped. Contempt of court is beyond him.', needs: 1.2, months: 0 },
  landGrant: { label: 'A state land grant', effect: 'The state grants land along your road, which the company sells to settlers.', needs: 1.5, months: 0 },
};

export const GAIN_ORDER = Object.keys(GAINS) as GainKind[];

/** Monthly share of a state's influence that lasts to the next. */
export const INFLUENCE_KEEP = 0.9;
/** Monthly chance, at the influence it needs, that he brings off something new. */
export const GAIN_ODDS = 0.15;
/** Rebate a mile a month under tax relief. */
export const TAX_REBATE = 15;
export const RIGHT_OF_WAY_SAVING = 0.08;
export const AID_BOOST = 1.5;
export const AID_FLOOR = 2_000;
/** A land grant, as a share of what the legislature costs to buy. */
export const LAND_GRANT_SHARE = 1.5;
/** Months before a state will grant land to you again. */
export const LAND_GRANT_WAIT = 36;

/** States your roads run in or hold charters in. */
export function playerStates(state: RailGameState): Set<string> {
  const out = new Set<string>();
  for (const [id, c] of Object.entries(state.companies)) if (c.controller === PLAYER) for (const s of charteredStates(state, id)) out.add(s);
  return out;
}

export function lobbyFocus(state: RailGameState): LobbyFocus {
  return state.lobbyFocus ?? 'considered';
}

/** The states he works under a focus. */
export function focusStates(state: RailGameState, focus: LobbyFocus = lobbyFocus(state)): string[] {
  const mine = playerStates(state);
  let out: Set<string>;
  if (focus === 'chartered') out = mine;
  else if (focus === 'considered') out = new Set([...mine, ...state.projects.filter((p) => p.stage === 'charter').flatMap((p) => p.states ?? [])]);
  else out = new Set([...mine].flatMap((s) => NEIGHBORS[s] ?? []).filter((s) => !mine.has(s)));
  return [...out].filter((s) => LEGISLATURES[s] && s !== CONGRESS).sort();
}

/** Each state's share of his budget: bigger legislatures take more money to move. */
export function lobbyShares(state: RailGameState): Map<string, number> {
  const states = focusStates(state);
  const total = states.reduce((s, st) => s + LEGISLATURES[st]!.price, 0);
  return new Map(states.map((st) => [st, total ? LEGISLATURES[st]!.price / total : 0]));
}

/** Dollars a month he spends in a state. */
export function lobbySpend(state: RailGameState, stateName: string): number {
  return state.lobbyist ? Math.round(LOBBY_TIERS[state.lobbyist].monthly * (lobbyShares(state).get(stateName) ?? 0)) : 0;
}

/** His friends in a state: 0 is none, 1 is a good many, 2 and up is the state house. */
export function influence(state: RailGameState, stateName: string): number {
  return state.lobbyInfluence?.[stateName] ?? 0;
}

/** Where influence settles at the present spending. */
export function steadyInfluence(state: RailGameState, stateName: string): number {
  return ((lobbySpend(state, stateName) / (LEGISLATURES[stateName]?.price ?? 60_000)) * lobbyTrait(state)) / (1 - INFLUENCE_KEEP);
}

/** Months left on a gain in a state, or 0. */
export function gainLeft(state: RailGameState, stateName: string, kind: GainKind): number {
  return state.lobbyGains?.[stateName]?.[kind] ?? 0;
}

export function hasGain(state: RailGameState, stateName: string, kind: GainKind): boolean {
  return gainLeft(state, stateName, kind) > 0;
}

/** New track into or out of a state with a right-of-way act costs less. */
export function rightOfWayFactor(state: RailGameState, states: string[]): number {
  return states.some((s) => hasGain(state, s, 'rightOfWay')) ? 1 - RIGHT_OF_WAY_SAVING : 1;
}

/** Your miles of track in a state. */
function milesIn(state: RailGameState, stateName: string): number {
  const { network } = worldOf(state);
  let miles = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    for (const s of network.railroads.get(id)?.segments ?? []) {
      const n = [s.from, s.to].filter((x) => network.cities.get(x)?.state === stateName).length;
      miles += (s.miles * n) / 2;
    }
  }
  return Math.round(miles);
}

/** Your road with the most track in a state. */
function roadIn(state: RailGameState, stateName: string): string | undefined {
  const { network } = worldOf(state);
  let best: string | undefined;
  let most = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    const m = (network.railroads.get(id)?.segments ?? []).filter((s) => [s.from, s.to].some((x) => network.cities.get(x)?.state === stateName)).reduce((a, s) => a + s.miles, 0);
    if (m > most) [best, most] = [id, m];
  }
  return best;
}

/** Whether a gain could do anything in a state just now. */
export function gainApplies(state: RailGameState, stateName: string, kind: GainKind): boolean {
  const info = LEGISLATURES[stateName];
  switch (kind) {
    case 'charters':
      return state.projects.some((p) => (p.owner ?? PLAYER) === PLAYER && p.stage === 'charter' && (p.states ?? []).includes(stateName));
    case 'taxRelief':
      return milesIn(state, stateName) > 0;
    case 'granger':
      return !!info?.granger && state.year >= info.granger - 1 && !state.legislatures?.[stateName]?.granger;
    case 'judges':
      return !(state.judges?.[stateName] ?? 0);
    case 'prosecutor':
      return !!state.legal?.warrants.some((w) => w.state === stateName && !w.contempt);
    case 'landGrant':
      return !!roadIn(state, stateName) && !((state.landGrants?.[stateName] ?? 0) > 0);
    default:
      return true;
  }
}

/** What a gain is doing now, for the list, or null. */
export function gainNow(state: RailGameState, stateName: string, kind: GainKind): string | null {
  if (kind === 'mood') return influence(state, stateName) > 0.02 ? 'The legislature warms to you.' : null;
  if (kind === 'charters') return gainApplies(state, stateName, 'charters') && influence(state, stateName) > 0.02 ? 'Working the votes for your charter.' : null;
  if (kind === 'judges') return (state.judges?.[stateName] ?? 0) > 0 ? `${state.judges![stateName]} more months` : null;
  if (kind === 'granger') return (state.legislatures?.[stateName]?.stalled ?? 0) > 0 ? `${state.legislatures![stateName]!.stalled} more months` : null;
  if (kind === 'taxRelief' && hasGain(state, stateName, kind)) return `$${(milesIn(state, stateName) * TAX_REBATE).toLocaleString('en-US')} a month, ${gainLeft(state, stateName, kind)} more months`;
  if (kind === 'landGrant') return (state.landGrants?.[stateName] ?? 0) > 0 ? `Granted; no more for ${state.landGrants![stateName]} months` : null;
  const left = gainLeft(state, stateName, kind);
  return left > 0 ? `${left} more months` : null;
}

function bringOff(state: RailGameState, st: string, kind: GainKind, news: RailNews[]): void {
  const spec = GAINS[kind];
  const gains = ((state.lobbyGains ??= {})[st] ??= {});
  const { network } = worldOf(state);
  switch (kind) {
    case 'press':
      news.push({ kind: 'politics', text: `${LOBBYIST_NAME} has been dining with the ${st} editors. Their papers have found other things to write about than you.` });
      break;
    case 'aidBonds':
      news.push({ kind: 'politics', text: `On ${LOBBYIST_NAME}'s advice the ${st} legislature lets the towns vote bigger bonds for new railroads. Your next lines there will be well paid for.` });
      break;
    case 'taxRelief':
      news.push({ kind: 'politics', text: `The ${st} legislature abates the tax on railroad property for a year. ${LOBBYIST_NAME} sends you the bill for the oysters.` });
      break;
    case 'rivalDelay':
      news.push({ kind: 'politics', text: `${LOBBYIST_NAME} has friends on the ${st} railroad committee now. Your rivals' charters there will find it slow going.` });
      break;
    case 'rightOfWay':
      news.push({ kind: 'politics', text: `${st} passes a right-of-way act ${LOBBYIST_NAME} had a hand in drafting. Farmers who will not sell can be made to, and new track there comes cheaper.` });
      break;
    case 'granger': {
      const l = state.legislatures?.[st];
      if (l) l.stalled = spec.months;
      news.push({ kind: 'politics', text: `The Granger bill in ${st} goes to a committee ${LOBBYIST_NAME} has seen to. It will not come out this year.` });
      return;
    }
    case 'judges':
      (state.judges ??= {})[st] = spec.months;
      news.push({ kind: 'politics', text: `Two ${st} judges ${LOBBYIST_NAME} helped onto the bench owe you their places. The courts there are friendlier.` });
      return;
    case 'prosecutor': {
      const w = state.legal!.warrants.find((x) => x.state === st && !x.contempt);
      state.legal!.warrants = state.legal!.warrants.filter((x) => x !== w);
      news.push({ kind: 'politics', text: `The ${st} prosecutor lets your warrant${w ? ` for ${w.cause}` : ''} drop. ${LOBBYIST_NAME} says only that the man has ambitions.` });
      return;
    }
    case 'landGrant': {
      const id = roadIn(state, st)!;
      const amount = Math.round(((LEGISLATURES[st]?.price ?? 50_000) * LAND_GRANT_SHARE) / 1000) * 1000;
      state.companies[id]!.treasury += amount;
      (state.landGrants ??= {})[st] = LAND_GRANT_WAIT;
      news.push({ kind: 'politics', text: `${st} grants the ${network.railroads.get(id)?.short ?? id} public land along its line. The company sells it to settlers for $${amount.toLocaleString('en-US')}.` });
      return;
    }
    default:
      return;
  }
  gains[kind] = spec.months;
}

/**
 * A month of the lobbyist's own work: his money builds friends in the states
 * of his focus, friends lift the legislature and your charters, and enough of
 * them bring off something bigger. Mutates the state.
 */
export function lobbyWork(state: RailGameState, tier: LobbyTier, rng: Rng, news: RailNews[]): void {
  const t = LOBBY_TIERS[tier];
  const shares = lobbyShares(state);
  const inf = (state.lobbyInfluence ??= {});
  // Friends drift away where the money stops.
  for (const st of Object.keys(inf)) {
    inf[st] = inf[st]! * INFLUENCE_KEEP;
    if (inf[st]! < 0.005) delete inf[st];
  }
  const pending = state.projects.filter((p) => (p.owner ?? PLAYER) === PLAYER && p.stage === 'charter');
  for (const [st, w] of shares) {
    const price = LEGISLATURES[st]!.price;
    inf[st] = (inf[st] ?? 0) + ((t.monthly * w) / price) * lobbyTrait(state);
    const l = state.legislatures?.[st];
    if (l) l.mood = Math.min(1, l.mood + Math.min(0.06, inf[st]! * 0.02 * (60_000 / price)));
    for (const p of pending) if ((p.states ?? []).includes(st)) p.support = (p.support ?? 0) + (t.lift * Math.min(1, inf[st]!)) / Math.max(1, (p.states ?? []).length);
    // Something bigger: the cheapest thing he has the friends for and has not yet done.
    const open = GAIN_ORDER.filter((k) => GAINS[k].needs > 0 && GAINS[k].needs <= inf[st]! && !hasGain(state, st, k) && gainApplies(state, st, k));
    if (open.length && rng.chance(GAIN_ODDS * Math.min(2, inf[st]! / GAINS[open[0]!].needs))) bringOff(state, st, open[0]!, news);
  }
  // The money also has to go somewhere a clerk can see it.
  if (shares.size && t.risk > 0 && rng.chance(t.risk)) {
    let r = rng.next();
    let caught = [...shares.keys()][0]!;
    for (const [st, w] of shares) {
      caught = st;
      if ((r -= w) <= 0) break;
    }
    state.notoriety = Math.min(100, state.notoriety + (tier === 'lavish' ? 10 : 5));
    const l = state.legislatures?.[caught];
    if (l) l.mood = Math.max(-1, l.mood - 0.15);
    if (inf[caught]) inf[caught] = inf[caught]! * 0.5;
    for (const p of pending) if ((p.states ?? []).includes(caught)) p.support = (p.support ?? 0) - 0.2;
    news.push({ kind: 'scandal', text: `A committee clerk in ${caught} talks: ${LOBBYIST_NAME} has been paying legislators' hotel bills on your account. The opposition makes a speech of it, and some of his friends there go quiet.` });
    offence(state, rng, news, { states: [caught], severity: 0.2, cause: 'corrupting the legislature' });
  }
}

/** Standing gains do their work and run down. Runs whether or not he is still paid. Mutates the state. */
export function gainsMonth(state: RailGameState): void {
  const { network } = worldOf(state);
  for (const [st, gains] of Object.entries(state.lobbyGains ?? {})) {
    if ((gains.press ?? 0) > 0) state.notoriety = Math.max(0, state.notoriety - 0.3);
    if ((gains.taxRelief ?? 0) > 0) {
      for (const [id, c] of Object.entries(state.companies)) {
        if (c.controller !== PLAYER) continue;
        const miles = (network.railroads.get(id)?.segments ?? []).reduce((a, s) => a + (s.miles * [s.from, s.to].filter((x) => network.cities.get(x)?.state === st).length) / 2, 0);
        c.treasury += Math.round(miles * TAX_REBATE);
      }
    }
    if ((gains.rivalDelay ?? 0) > 0) {
      for (const p of state.projects) if (p.stage === 'charter' && (p.owner ?? PLAYER) !== PLAYER && (p.states ?? []).includes(st)) p.opposition = (p.opposition ?? 0) + 0.04;
    }
    for (const k of Object.keys(gains) as GainKind[]) {
      gains[k] = (gains[k] ?? 0) - 1;
      if (gains[k]! <= 0) delete gains[k];
    }
    if (!Object.keys(gains).length) delete state.lobbyGains![st];
  }
  for (const [st, m] of Object.entries(state.landGrants ?? {})) {
    if (m <= 1) delete state.landGrants![st];
    else state.landGrants![st] = m - 1;
  }
}
