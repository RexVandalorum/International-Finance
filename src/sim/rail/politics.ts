import { JAPAN_NATIONAL, japanBody } from './japanesePolitics';
import { commissionCap } from './commission';
import { priced } from './prices';
import { federalRateCap } from './federal';
import { AID_BOOST, AID_FLOOR, hasGain } from './lobbying';
import { RAIL_SCENARIOS, standardRate, worldOf, type RailGameState, type RailNews } from './railGame';
import { isGateway, isIndiana, isBritain, isPacific, isSouth, onEra, refill, inNation, isGermany, stageOf, isJapan } from './era';
import { worldMap } from './worldMaps';
import { worldHouses } from './worldMaps/build';
import { GERMAN_LEGISLATURES, nationalBody, standing } from './germanPolitics';
import { governmentAt } from './scenarios/germanBorders';
import { SOUTH_LEGISLATURES } from './south';
import { WEST_LEGISLATURES } from './west';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { INCORPORATION_BONUS, roadRateLaw } from './stateBills';
import { OPINION_WEIGHT, opinionIn } from './opinion';
import { houseOf, PARTIES, partyTilt, ranked, REFORM_BLOC, REFORMERS, reformShare } from './parties';
import { noteHouseBought } from './politicians';
import { heatIn, HEAT_ON_MOOD, markup, noteSpend } from './backlash';
import { isBroke, strainOnMood } from './budgets';
import { feelOnMood } from './blocTimes';

// The state legislatures and Congress. Each has a price and a mood toward
// the railroads. Mood sets the odds of a charter, whether the towns vote aid
// bonds for new track, and in the Granger states whether the farmers get a
// law capping rates. You can keep lobbyists on retainer, or buy a
// legislature outright for a session. Congress sets the iron tariff.

export interface LegislatureInfo {
  name: string;
  /** What it costs to own the legislature for a session. */
  price: number;
  /** Where the mood settles when no one is pushing it, from -1 hostile to 1 friendly. */
  base: number;
  /** Aid bonds voted by the towns, dollars a mile of new track. */
  aid?: number;
  /** The year the Granger movement reaches the state. */
  granger?: number;
}

/** The national body: Congress, in Britain Parliament itself, and in Germany the Customs Union, and later the Reichstag. */
export let CONGRESS = 'Congress';

export const LEGISLATURES: Record<string, LegislatureInfo> = {
  'New York': { name: 'The Albany legislature', price: 120_000, base: 0.1 },
  Pennsylvania: { name: 'The Pennsylvania legislature', price: 90_000, base: 0.4 },
  Maryland: { name: 'The Maryland assembly', price: 50_000, base: 0.3 },
  'New Jersey': { name: 'The New Jersey legislature', price: 50_000, base: 0.3 },
  Delaware: { name: 'The Delaware general assembly', price: 15_000, base: 0.3 },
  'West Virginia': { name: 'The West Virginia legislature', price: 30_000, base: 0.2 },
  Ohio: { name: 'The Ohio general assembly', price: 60_000, base: 0.2, aid: 3000 },
  Indiana: { name: 'The Indiana general assembly', price: 40_000, base: 0.3, aid: 4000 },
  Michigan: { name: 'The Michigan legislature', price: 40_000, base: 0.2, aid: 3000 },
  Illinois: { name: 'The Illinois general assembly', price: 60_000, base: 0.2, aid: 4000, granger: 1871 },
  Missouri: { name: 'The Missouri general assembly', price: 40_000, base: 0.3, aid: 3000, granger: 1874 },
  Massachusetts: { name: 'The Massachusetts General Court', price: 80_000, base: 0, granger: 1869 },
  Connecticut: { name: 'The Connecticut general assembly', price: 50_000, base: 0.1 },
  'Rhode Island': { name: 'The Rhode Island general assembly', price: 30_000, base: 0.2 },
  'New Hampshire': { name: 'The New Hampshire general court', price: 25_000, base: 0.2 },
  Maine: { name: 'The Maine legislature', price: 25_000, base: 0.3, aid: 2000 },
  Vermont: { name: 'The Vermont general assembly', price: 20_000, base: 0.3, aid: 2000 },
  Virginia: { name: 'The Virginia general assembly', price: 40_000, base: 0.4, aid: 2000 },
  Kentucky: { name: 'The Kentucky general assembly', price: 40_000, base: 0.3, aid: 3000 },
  Wisconsin: { name: 'The Wisconsin legislature', price: 40_000, base: 0.3, aid: 4000, granger: 1874 },
  Canada: { name: 'The Parliament of Canada', price: 100_000, base: 0.4, aid: 3000 },
  [CONGRESS]: { name: 'Congress', price: 250_000, base: 0.3 },
};

const AMERICA = { ...LEGISLATURES };

/**
 * Britain has one Parliament, but its railway bills go before committees of
 * members for each country, and the Scottish members look after their own.
 * In 1845 a hundred and fifty members sit on railway boards: Parliament is
 * friendly to railways in general and murderous to any one of them.
 */
const BRITAIN: Record<string, LegislatureInfo> = {
  England: { name: 'The committees on English bills', price: 60_000, base: 0.3 },
  Wales: { name: 'The committees on Welsh bills', price: 15_000, base: 0.35 },
  Scotland: { name: 'The committees on Scottish bills', price: 30_000, base: 0.35 },
  Parliament: { name: 'Parliament', price: 150_000, base: 0.3 },
};

/** The West of the race for the Pacific: its states and territories, and Congress, which chartered the Pacific roads. */
const WEST: Record<string, LegislatureInfo> = { ...WEST_LEGISLATURES, Congress: AMERICA.Congress! };

/**
 * The West of the railroad fever. Indiana, Illinois and Michigan had all ruined
 * themselves on internal improvements by 1841, and Ohio repealed its loan law
 * in 1840: no state gives a railroad anything unless a bill is got through.
 */
const FEVER_WEST: Record<string, LegislatureInfo> = Object.fromEntries(Object.entries(AMERICA).map(([k, v]) => [k, { ...v, aid: 0 }]));
/** The Gateway to Chicago: the same, with the new state of Iowa. */
const GATEWAY_WEST: Record<string, LegislatureInfo> = { ...FEVER_WEST, Iowa: { ...WEST_LEGISLATURES.Iowa!, aid: 0 } };
/** The Reconstruction South: the legislatures of the rebuilt states, friendly to anything that promises to rebuild. */
const SOUTH: Record<string, LegislatureInfo> = { ...AMERICA, ...SOUTH_LEGISLATURES };

/**
 * The states a scenario's map holds: those of its towns, leaving out the
 * off-map termini at its edges. A state with no town on the map has no house
 * to lobby and charters no road, in the scenario or in a sandbox of its map.
 */
export function mapStates(scenarioId: string): Set<string> | null {
  const s = scenarioId === trunkLines1865.id ? trunkLines1865 : RAIL_SCENARIOS.find((x) => x.id === scenarioId);
  return s ? new Set(s.cities.filter((c) => !c.edge && c.state).map((c) => (isGermany(scenarioId) ? governmentAt(c, stageOf()) : c.state))) : null;
}

/** A country's houses cut to the states on the scenario's map, with Congress (or Parliament) always sitting. */
function onMap(houses: Record<string, LegislatureInfo>, scenarioId: string): Record<string, LegislatureInfo> {
  const states = mapStates(scenarioId);
  return states ? Object.fromEntries(Object.entries(houses).filter(([k]) => k === CONGRESS || states.has(k))) : houses;
}

// The trunk line wars are the scenario in hand before any other is set, so their houses are cut now.
refill(LEGISLATURES, onMap(AMERICA, trunkLines1865.id));

onEra((id) => {
  CONGRESS = inNation(id, 'Congress', 'Parliament', nationalBody(stageOf()), japanBody(stageOf()));
  refill(LEGISLATURES, onMap(isJapan(id) ? worldHouses(worldMap(id)!, { [CONGRESS]: JAPAN_NATIONAL[CONGRESS]! }) : worldMap(id) ? worldHouses(worldMap(id)!) : isBritain(id) ? BRITAIN : isGermany(id) ? standing(GERMAN_LEGISLATURES, stageOf()) : isPacific(id) ? WEST : isIndiana(id) ? FEVER_WEST : isGateway(id) ? GATEWAY_WEST : isSouth(id) ? SOUTH : AMERICA, id));
});

/** Months a railroad aid act stays in force. */
export const AID_ACT_MONTHS = 60;
/** What an aid act pays a mile of new line, against the usual cost of track (a scenario that builds cheaper pays less). */
export const AID_ACT_PER_MILE = 6_000;

/** Whether a state's aid act may still pay out: Indiana's constitution of 1851 forbids the state to lend its credit. */
export function aidActPays(state: RailGameState, st: string): boolean {
  if ((state.aidActs?.[st] ?? 0) <= 0 || isBroke(state, st)) return false;
  return !((isIndiana(state.scenarioId) || isGateway(state.scenarioId)) && st === 'Indiana' && state.year * 12 + state.month >= 1851 * 12 + 11);
}

/** What a state's aid act pays a mile of new line. */
export function aidActPerMile(state: RailGameState): number {
  return Math.round((AID_ACT_PER_MILE * (worldOf(state).scenario.buildCost ?? 1)) / 100) * 100;
}

export interface Legislature {
  mood: number;
  /** Months left on the member you keep on retainer there: he leans the house's bills your way. */
  lobbied: number;
  /** Months left of a session you have bought. */
  bought: number;
  /** A Granger law caps railroad rates in the state. */
  granger?: boolean;
  /** Months your lobbyist keeps a Granger bill buried in committee. */
  stalled?: number;
}

export const SESSION_MONTHS = 12;
export const BUY_NOTORIETY = 8;
/** A Granger law holds rates to this share of the tariff. */
export const GRANGER_CAP = 0.9;
/** The war tariff on iron, against a reduced one, in what track costs. */
export const TARIFF_FACTOR = { war: 1, reduced: 0.93 } as const;
export type Tariff = keyof typeof TARIFF_FACTOR;

export function newLegislatures(): Record<string, Legislature> {
  return Object.fromEntries(Object.entries(LEGISLATURES).map(([k, v]) => [k, { mood: v.base, lobbied: 0, bought: 0 }]));
}

/** Mood after your lobbyists and purchases. */
export function effectiveMood(state: RailGameState, name: string): number {
  const l = state.legislatures?.[name];
  if (!l) return 0;
  if (l.bought > 0) return 1;
  return Math.max(-1, Math.min(1, l.mood));
}

export function moodWord(m: number): string {
  if (m >= 0.9) return 'in your pocket';
  if (m >= 0.4) return 'friendly';
  if (m >= 0.1) return 'open to persuasion';
  if (m >= -0.2) return 'suspicious';
  return 'hostile';
}

export function stateOf(state: RailGameState, cityId: string): string {
  return worldOf(state).network.cities.get(cityId)?.state ?? '';
}

/** How the legislature where a line starts shifts its charter odds. */
export function charterMoodBonus(state: RailGameState, cityId: string): number {
  const st = stateOf(state, cityId);
  // A general railroad law: any company may file articles and build.
  return effectiveMood(state, st) * 0.25 + (state.stateLaws?.[st]?.incorporation ? INCORPORATION_BONUS : 0);
}

/** You own this legislature for the session. */
export function owned(state: RailGameState, cityId: string): boolean {
  return (state.legislatures?.[stateOf(state, cityId)]?.bought ?? 0) > 0;
}

/** The states a railroad's track runs through. */
export function roadStates(state: RailGameState, railroad: string): string[] {
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr) return [];
  return [...new Set(rr.segments.flatMap((s) => [stateOf(state, s.from), stateOf(state, s.to)]))];
}

/** States whose Granger law covers a railroad's track. */
export function grangerStates(state: RailGameState, railroad: string): string[] {
  return roadStates(state, railroad).filter((s) => state.legislatures?.[s]?.granger);
}

/** Highest share of the standard tariff a railroad may charge under the laws where it runs. */
export function relativeRateCap(state: RailGameState, railroad: string): number {
  return Math.min(grangerStates(state, railroad).length || roadRateLaw(state, railroad) ? GRANGER_CAP : Infinity, federalRateCap(state), commissionCap(state, railroad));
}

/** Highest rate index a railroad may charge under the laws where it runs: the law's share of this year's standard tariff. */
export function rateCap(state: RailGameState, railroad: string): number {
  return relativeRateCap(state, railroad) * standardRate(state, railroad);
}

/** Aid bonds the towns vote for a new line, in dollars, or 0. */
export function aidFor(state: RailGameState, from: string, to: string, miles: number, mine = false): number {
  if (state.creditCrunch > 0) return 0;
  const best = [stateOf(state, from), stateOf(state, to)]
    .map((s) => {
      const base = LEGISLATURES[s]?.aid && effectiveMood(state, s) >= 0 && !isBroke(state, s) ? LEGISLATURES[s]!.aid! : 0;
      // Your lobbyist's bond issue: more where the towns vote aid, some where they did not.
      const towns = mine && hasGain(state, s, 'aidBonds') && !isBroke(state, s) ? Math.max(base * AID_BOOST, AID_FLOOR) : base;
      // An aid act pays every road, yours and your rivals', on top of what the towns give.
      return towns + (aidActPays(state, s) ? aidActPerMile(state) : 0);
    })
    .reduce((a, b) => Math.max(a, b), 0);
  return Math.round((best * miles) / 1000) * 1000;
}

/** What it costs to own a house for the session, just now. */
export function sessionPrice(state: RailGameState, name: string): number {
  const price = LEGISLATURES[name]?.price ?? 0;
  const k = markup(state, name);
  return priced(state, k > 1 ? Math.round((price * k) / 500) * 500 : price);
}

export function politicsProblem(state: RailGameState, kind: 'buy', name: string): string | null {
  const info = LEGISLATURES[name];
  const l = state.legislatures?.[name];
  if (!info || !l || kind !== 'buy') return 'Unknown legislature.';
  if (l.bought > 0) return 'You already own this session.';
  if (state.legal?.warrants.some((w) => w.state === name)) return `There is a warrant for your arrest in ${name}.`;
  if (state.cash < sessionPrice(state, name)) return 'You do not have the cash.';
  return null;
}

/** Moods drift, retainers and sessions run out, and the Granger states pass or repeal rate laws. Mutates the state. */
export function politicsMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.legislatures) return;
  // A game saved before the houses were cut to the map's states drops the ones off it.
  for (const name of Object.keys(state.legislatures)) if (!LEGISLATURES[name]) delete state.legislatures[name];
  for (const [name, l] of Object.entries(state.legislatures)) {
    const info = LEGISLATURES[name]!;
    let target = info.base;
    if (info.granger && state.year >= info.granger) target -= 0.5;
    if (state.creditCrunch > 0) target -= 0.15;
    // The members read their mail.
    target += opinionIn(state, name) * OPINION_WEIGHT;
    // The parties in the house: Whigs and Republicans lean the roads' way, Grangers and Populists against.
    target += partyTilt(state, name);
    // And they can hear the crowd outside.
    target -= heatIn(state, name) * HEAT_ON_MOOD;
    // The blocs feel the times, and a treasury in want makes the house ask what the railroads pay.
    target += feelOnMood(state, name) - strainOnMood(state, name);
    // A legislature is kinder to a magnate who lives in the state.
    if (state.personal && worldOf(state).network.cities.get(state.personal.home)?.state === name) target += 0.1;
    l.mood += (target - l.mood) * 0.05;
    if (l.lobbied > 0) l.lobbied -= 1;
    if (l.bought > 0) {
      l.bought -= 1;
      if (l.bought === 0) news.push({ kind: 'politics', text: `${info.name} adjourns. The members you bought go home, and the next session will want paying again.` });
    }
    // A reform bloc a third of the house strong brings in a rate law wherever it sits, Granger state or not.
    const bloc = name !== CONGRESS && reformShare(state, name) >= REFORM_BLOC;
    if (state.month === 1 && ((info.granger && state.year >= info.granger) || bloc)) {
      const m = effectiveMood(state, name);
      if (!l.granger && (m < 0 || (bloc && m < 0.3)) && !(l.stalled ?? 0)) {
        l.granger = true;
        news.push({ kind: 'politics', text: `${info.name} passes a ${bloc && !(info.granger && state.year >= info.granger) ? 'rate law' : 'Granger law'}. ${bloc ? `The ${reformers(state, name)} have their way` : 'The farmers\' Grange has its way'}. Railroad rates in ${name} are fixed by a commission, and no road may charge more than ${Math.round(GRANGER_CAP * 100)}% of the tariff.` });
      } else if (l.granger && m > 0.3 && !bloc) {
        l.granger = false;
        news.push({ kind: 'politics', text: `${info.name} repeals its Granger law. The railroads may set their own rates in ${name} again.` });
      }
    }
  }
  // Aid acts run out, and the legislature does not always renew them.
  for (const [st, months] of Object.entries(state.aidActs ?? {})) {
    if (months <= 1) {
      delete state.aidActs![st];
      news.push({ kind: 'politics', text: `The ${st} railroad aid act runs out. New lines there will have to find their money without the state.` });
    } else state.aidActs![st] = months - 1;
  }
  // The law binds every road with track in the state.
  for (const [id, c] of Object.entries(state.companies)) {
    const cap = rateCap(state, id);
    if (c.rateIndex > cap) c.rateIndex = cap;
  }
}

/** Buy a session. Mutates the state; returns false if refused. */
export function applyPolitics(next: RailGameState, kind: 'buy', name: string): boolean {
  if (politicsProblem(next, kind, name)) return false;
  const info = LEGISLATURES[name]!;
  const l = next.legislatures[name]!;
  {
    const paid = sessionPrice(next, name);
    next.cash -= paid;
    noteSpend(next, name, paid);
    l.bought = SESSION_MONTHS;
    noteHouseBought(next, name, 'With the rest of the session');
    next.notoriety = Math.min(100, next.notoriety + BUY_NOTORIETY);
    if (l.granger) {
      l.granger = false;
      next.news.push({ kind: 'politics', text: `${info.name} repeals its Granger law. It was not cheap.` });
    }
  }
  return true;
}

/** The reform party strongest in a house, as "Greenbackers". */
function reformers(state: RailGameState, name: string): string {
  const h = houseOf(state, name);
  const k = h ? ranked(h.seats).find(([p]) => REFORMERS.has(p))?.[0] : undefined;
  return k ? PARTIES[k]!.plural : 'reformers';
}
