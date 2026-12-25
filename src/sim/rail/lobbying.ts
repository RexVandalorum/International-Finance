import { neighborsAt } from './germanPolitics';
import { priced } from './prices';
import { charteredStates } from './charters';
import { lobbyistName } from './lobbyist';
import { PLAYER } from './control';
import { LEGISLATURES } from './politics';
import { isGateway, isBritain, isPacific, isSouth, onEra, refill, isGermany, stageOf } from './era';
import { worldWaters } from './worldMaps';
import { southNeighbors } from './south';
import { WEST_NEIGHBORS } from './west';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';

// The lobbyist works on his own. You tell him where to concentrate; he
// spreads your money across those states, and the more he spends in a state
// the more friends he has there. Friends get things done without your
// hearing about it until it is done: kinder laws, friendlier judges, a bond
// issue voted, a rival's charter lost in committee.

/** States that share a border, for expansion. */
export const NEIGHBORS: Record<string, string[]> = {
  'New York': ['Pennsylvania', 'New Jersey', 'Vermont', 'Massachusetts', 'Connecticut', 'Canada'],
  Pennsylvania: ['New York', 'New Jersey', 'Delaware', 'Maryland', 'West Virginia', 'Ohio'],
  'New Jersey': ['New York', 'Pennsylvania', 'Delaware'],
  Delaware: ['Pennsylvania', 'New Jersey', 'Maryland'],
  Maryland: ['Pennsylvania', 'Delaware', 'West Virginia', 'Virginia'],
  'West Virginia': ['Pennsylvania', 'Maryland', 'Ohio', 'Virginia', 'Kentucky'],
  Ohio: ['Pennsylvania', 'West Virginia', 'Indiana', 'Michigan', 'Kentucky'],
  Indiana: ['Ohio', 'Michigan', 'Illinois', 'Kentucky'],
  Michigan: ['Ohio', 'Indiana', 'Wisconsin', 'Canada'],
  Illinois: ['Indiana', 'Missouri', 'Wisconsin', 'Kentucky'],
  Missouri: ['Illinois', 'Kentucky'],
  Massachusetts: ['New York', 'Connecticut', 'Rhode Island', 'Vermont', 'New Hampshire'],
  Connecticut: ['New York', 'Massachusetts', 'Rhode Island'],
  'Rhode Island': ['Connecticut', 'Massachusetts'],
  'New Hampshire': ['Massachusetts', 'Vermont', 'Maine', 'Canada'],
  Maine: ['New Hampshire', 'Canada'],
  Vermont: ['New York', 'Massachusetts', 'New Hampshire', 'Canada'],
  Virginia: ['Maryland', 'West Virginia', 'Kentucky'],
  Kentucky: ['Ohio', 'Indiana', 'Illinois', 'Missouri', 'West Virginia', 'Virginia'],
  Wisconsin: ['Illinois', 'Michigan'],
  Canada: ['New York', 'Michigan', 'Vermont', 'New Hampshire', 'Maine'],
};

const AMERICAN_NEIGHBORS = { ...NEIGHBORS };
const BRITISH_NEIGHBORS: Record<string, string[]> = { England: ['Wales', 'Scotland'], Wales: ['England'], Scotland: ['England'] };
const GATEWAY_NEIGHBORS: Record<string, string[]> = {
  ...AMERICAN_NEIGHBORS,
  Illinois: [...(AMERICAN_NEIGHBORS.Illinois ?? []), 'Iowa'],
  Wisconsin: [...(AMERICAN_NEIGHBORS.Wisconsin ?? []), 'Iowa'],
  Missouri: [...(AMERICAN_NEIGHBORS.Missouri ?? []), 'Iowa'],
  Iowa: ['Illinois', 'Wisconsin', 'Missouri'],
};
const SOUTH_NEIGHBORS = southNeighbors(AMERICAN_NEIGHBORS);
onEra((id) => refill(NEIGHBORS, worldWaters(id)?.neighbors ?? (isBritain(id) ? BRITISH_NEIGHBORS : isGermany(id) ? neighborsAt(stageOf()) : isPacific(id) ? WEST_NEIGHBORS : isGateway(id) ? GATEWAY_NEIGHBORS : isSouth(id) ? SOUTH_NEIGHBORS : AMERICAN_NEIGHBORS)));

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
  press: { label: 'Friendly editors', effect: 'The state papers go easy on you. Notoriety fades faster.', needs: 0.3, months: 12 },
  aidBonds: { label: 'A favorable bond issue', get effect() { return `The towns vote half as much again in aid bonds for your new lines, and ${coin(2_000)} a mile where they voted none.`; }, needs: 0.4, months: 18 },
  taxRelief: { label: 'Tax relief', effect: 'The legislature abates the tax on your roads there, with a rebate every month for each mile of track.', needs: 0.5, months: 12 },
  rivalDelay: { label: 'Rival charters stuck in committee', effect: 'Rival charters before the legislature lose ground every month.', needs: 0.5, months: 12 },
  rightOfWay: { label: 'A right-of-way act', effect: 'Condemnation made easy, so new lines into or out of the state cost 8% less.', needs: 0.7, months: 24 },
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

/** His friends in a state: 0 is none, 1 is a good many, 2 and up is the state house. */
export function influence(state: RailGameState, stateName: string): number {
  return state.lobbyInfluence?.[stateName] ?? 0;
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
  if (kind === 'taxRelief' && hasGain(state, stateName, kind)) return `${coin(milesIn(state, stateName) * TAX_REBATE)} a month, ${gainLeft(state, stateName, kind)} more months`;
  if (kind === 'landGrant') return (state.landGrants?.[stateName] ?? 0) > 0 ? `Granted, with no more for ${state.landGrants![stateName]} months` : null;
  const left = gainLeft(state, stateName, kind);
  return left > 0 ? `${left} more months` : null;
}

export function bringOff(state: RailGameState, st: string, kind: GainKind, news: RailNews[]): void {
  const spec = GAINS[kind];
  const gains = ((state.lobbyGains ??= {})[st] ??= {});
  const { network } = worldOf(state);
  switch (kind) {
    case 'press':
      news.push({ kind: 'politics', text: `${lobbyistName(state)} has been dining with the ${st} editors. Their papers have found other things to write about than you.` });
      break;
    case 'aidBonds':
      news.push({ kind: 'politics', text: `On ${lobbyistName(state)}'s advice the ${st} legislature lets the towns vote bigger bonds for new railroads. Your next lines there will be well paid for.` });
      break;
    case 'taxRelief':
      news.push({ kind: 'politics', text: `The ${st} legislature abates the tax on railroad property for a year. ${lobbyistName(state)} sends you the bill for the oysters.` });
      break;
    case 'rivalDelay':
      news.push({ kind: 'politics', text: `${lobbyistName(state)} has friends on the ${st} railroad committee now. Your rivals' charters there will find it slow going.` });
      break;
    case 'rightOfWay':
      news.push({ kind: 'politics', text: `${st} passes a right-of-way act ${lobbyistName(state)} had a hand in drafting. Farmers who will not sell can be made to, and new track there comes cheaper.` });
      break;
    case 'granger': {
      const l = state.legislatures?.[st];
      if (l) l.stalled = spec.months;
      news.push({ kind: 'politics', text: `The Granger bill in ${st} goes to a committee ${lobbyistName(state)} has seen to. It will not come out this year.` });
      return;
    }
    case 'judges':
      (state.judges ??= {})[st] = spec.months;
      news.push({ kind: 'politics', text: `Two ${st} judges ${lobbyistName(state)} helped onto the bench owe you their places. The courts there are friendlier.` });
      return;
    case 'prosecutor': {
      const w = state.legal!.warrants.find((x) => x.state === st && !x.contempt);
      state.legal!.warrants = state.legal!.warrants.filter((x) => x !== w);
      news.push({ kind: 'politics', text: `The ${st} prosecutor lets your warrant${w ? ` for ${w.cause}` : ''} drop. ${lobbyistName(state)} says only that the man has ambitions.` });
      return;
    }
    case 'landGrant': {
      const id = roadIn(state, st)!;
      const amount = priced(state, Math.round(((LEGISLATURES[st]?.price ?? 50_000) * LAND_GRANT_SHARE) / 1000) * 1000);
      state.companies[id]!.treasury += amount;
      (state.landGrants ??= {})[st] = LAND_GRANT_WAIT;
      news.push({ kind: 'politics', text: `${st} grants the ${network.railroads.get(id)?.short ?? id} public land along its line. The company sells it to settlers for ${coin(amount)}.` });
      return;
    }
    default:
      return;
  }
  gains[kind] = spec.months;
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
