import { DIET, DIET_ELECTIONS } from './japanesePolitics';
import { noChamber, PRUSSIAN_ELECTIONS, REICHSTAG, REICHSTAG_ELECTIONS } from './germanPolitics';
import { priced } from './prices';
import { bossRaceLift } from './bossData';
import type { Rng } from '../rng';
import { OFFICIALS, type Temper } from './charters';
import { CONGRESS, LEGISLATURES } from './politics';
import { isBritain, isGermany, isInterest, isJapan, isWorldMap } from './era';
import { ELECTION_NOTES, MEMBER_NAMES } from './scenarios/britishParliament';
import { officialName } from './worldMaps/officials';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { playerStates } from './lobbying';
import { opinionIn } from './opinion';
import { favours, IOU_MONTHS } from './favours';
import { coin } from './money';
import { flipWords, governorParty, nowOf, partyTilt, racePartiesOf, seatFromRecord, shiftSeats, type SeatResult } from './parties';
import { onMapCities } from './edgeTowns';
import { memberForGovernor } from './politicalMemory';
import { heatIn, noteSpend } from './backlash';

// Elections every November. State legislatures and Congress every two years,
// governors and the President every four. A new legislature starts from the
// state's own leanings and whatever money you put behind the right men; a
// notorious name brings out the reformers. Members bought in the old session
// go home, and a new governor takes office.

export const ELECTION_MONTH = 11;

export const PRESIDENTS: Record<number, { name: string; note: string }> = {
  1868: { name: 'Ulysses S. Grant', note: 'The general promises to let the country have peace. Wall Street expects to be left alone.' },
  1872: { name: 'Ulysses S. Grant', note: 'Grant is re-elected over Horace Greeley, though the Crédit Mobilier talk follows his party.' },
  1876: { name: 'Rutherford B. Hayes', note: 'After a disputed count, Hayes takes office pledged to reform. Congress grows warier of railroad money.' },
  1880: { name: 'James A. Garfield', note: 'Garfield wins narrowly. The new Congress talks of regulating the railroads.' },
};

/** A national mood swing toward or against the railroads in each presidential year. */
const PRESIDENT_SWING: Record<number, number> = { 1868: 0.15, 1872: 0, 1876: -0.25, 1880: -0.15 };

export function legislatureYear(year: number): boolean {
  return year % 2 === 0;
}

export function governorYear(year: number): boolean {
  return year % 4 === 2;
}

export function presidentYear(year: number): boolean {
  return year % 4 === 0;
}

/** Britain's general elections, year and month, from the Mania on. */
export const GENERAL_ELECTIONS: [number, number][] = [[1847, 8], [1852, 7], [1857, 4], [1859, 5], [1865, 7], [1868, 11], [1874, 2], [1880, 4], [1885, 12], [1886, 7], [1892, 7], [1895, 8], [1900, 10], [1906, 2], [1910, 2], [1910, 12]];

const generalElectionNow = (state: RailGameState) => (isGermany(state.scenarioId)
  ? PRUSSIAN_ELECTIONS.some((e) => e.year === state.year && e.month === state.month)
  : GENERAL_ELECTIONS.some(([y, m]) => y === state.year && m === state.month));

/** Prussia votes; the other governments' ministers sit until their sovereigns tire of them. Mutates the state. */
function prussiaVotes(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const l = state.legislatures?.Prussia;
  if (!l) return;
  const backed = (state.campaigns?.Prussia ?? 0) > 0;
  const before = l.mood;
  const res = seatFromRecord(state, 'Prussia', nowOf(state) + 0.05, true);
  const reform = state.notoriety >= 50 ? (state.notoriety - 50) / 100 : 0;
  const mood = LEGISLATURES.Prussia!.base * 0.5 + l.mood * 0.3 + (rng.next() - 0.5) * 0.4 + campaignLift(state, 'Prussia') - reform + partyTilt(state, 'Prussia') * 0.8;
  l.mood = Math.max(-1, Math.min(1, mood));
  l.bought = 0;
  delete state.campaigns?.Prussia;
  const note = state.sandbox?.history === false ? '' : ` ${PRUSSIAN_ELECTIONS.find((e) => e.year === state.year && e.month === state.month)?.note ?? ''}`;
  news.push({
    ...(backed ? { pop: 'election' as const } : {}),
    kind: 'politics',
    text: `Prussia chooses a new chamber.${note}${res?.from && !note ? ` ${flipWords([res])}` : ''}${l.mood > before + 0.1 ? ' Berlin turns friendlier to the railroads.' : l.mood < before - 0.1 ? ' Berlin turns cooler to the railroads.' : ''} Any officials you had bought must be bought again.`,
  });
}

/** How many of the governors the Home Minister moves about when an assembly has been chosen. */
const GOVERNORS_MOVED = 0.2;

/** Japan's landowners choose half of each assembly in March of every other year, the Home Minister moves his governors about, and the Diet is chosen on its own days. Mutates the state. */
function japanVotes(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const houses = state.legislatures;
  if (!houses) return;
  const vote = DIET_ELECTIONS.find((e) => e.year === state.year && e.month === state.month);
  if (vote && houses[DIET]) {
    const l = houses[DIET]!;
    const res = seatFromRecord(state, DIET, nowOf(state) + 0.05, true);
    l.mood = Math.max(-1, Math.min(1, l.mood * 0.5 + LEGISLATURES[DIET]!.base * 0.3 + (rng.next() - 0.5) * 0.4 + campaignLift(state, DIET)));
    l.bought = 0;
    delete state.campaigns?.[DIET];
    news.push({ kind: 'politics', text: `${vote.note}${res?.from ? ` ${flipWords([res])}` : ''}` });
  }
  if (state.month !== ASSEMBLY_MONTH || state.year % 2) return;
  const backed = Object.keys(state.campaigns ?? {}).some((k) => k !== CONGRESS);
  const reform = state.notoriety >= 50 ? (state.notoriety - 50) / 100 : 0;
  const warmer: string[] = [];
  const cooler: string[] = [];
  const moved: string[] = [];
  const flips: SeatResult[] = [];
  for (const [name, l] of Object.entries(houses)) {
    const info = LEGISLATURES[name];
    if (!info || name === CONGRESS) continue;
    const res = seatFromRecord(state, name, nowOf(state) + 0.05, true);
    if (res?.from) flips.push(res);
    const before = l.mood;
    // Half the seats are up, so half the feeling carries over.
    l.mood = Math.max(-1, Math.min(1, info.base * 0.35 + l.mood * 0.55 + (rng.next() - 0.5) * 0.35 + campaignLift(state, name) - reform + partyTilt(state, name) * 0.5));
    l.bought = 0;
    if (l.mood > before + 0.1) warmer.push(name);
    else if (l.mood < before - 0.1) cooler.push(name);
    const o = OFFICIALS.find((x) => x.state === name && x.office === 'governor');
    if (o && rng.chance(GOVERNORS_MOVED)) {
      const roll = rng.next();
      (state.officeholders ??= {})[o.id] = { name: newName(state, name, rng), temper: roll < 0.4 ? 'principled' : roll < 0.75 ? 'ambitious' : 'venal' };
      moved.push(name);
    }
  }
  const diet = state.campaigns?.[CONGRESS];
  state.campaigns = diet ? { [CONGRESS]: diet } : {};
  const some = (xs: string[]) => (xs.length > 4 ? `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more` : xs.join(', '));
  news.push({
    ...(backed ? { pop: 'election' as const } : {}),
    kind: 'politics',
    text: `The landowners of each prefecture choose half their assembly.${flips.length ? ` ${flipWords(flips.slice(0, 3))}` : ''}${warmer.length ? ` ${some(warmer)} turn friendlier to the railroads.` : ''}${cooler.length ? ` ${some(cooler)} turn cooler.` : ''}${moved.length ? ` The Home Minister sends new governors to ${some(moved)}.` : ''}${reform > 0.1 ? ' Your name is used against every man who took your money.' : ''}`,
  });
}

/** The year the Reichstag is next chosen, once there is one. */
export function nextReichstag(state: RailGameState): number | undefined {
  return state.legislatures?.[REICHSTAG] ? REICHSTAG_ELECTIONS.find(([y, m]) => y * 12 + m >= state.year * 12 + state.month)?.[0] : undefined;
}

/** The month half the members of a Japanese prefecture's assembly are chosen, every other year. */
const ASSEMBLY_MONTH = 3;

/** Year and month of the next November election. */
export function nextElection(state: RailGameState): { year: number; governor: boolean; president: boolean } {
  if (isGermany(state.scenarioId)) {
    const next = PRUSSIAN_ELECTIONS.find((e) => e.year * 12 + e.month >= state.year * 12 + state.month);
    return { year: next?.year ?? state.year + 3, governor: false, president: false };
  }
  if (isJapan(state.scenarioId)) {
    const y = state.year + (state.month > ASSEMBLY_MONTH ? 1 : 0);
    return { year: y + (y % 2), governor: false, president: false };
  }
  if (isBritain(state.scenarioId)) {
    const next = GENERAL_ELECTIONS.find(([y, m]) => y * 12 + m >= state.year * 12 + state.month);
    return { year: next?.[0] ?? state.year + 5, governor: false, president: false };
  }
  let y = state.year;
  if (!legislatureYear(y) || state.month > ELECTION_MONTH) y = legislatureYear(y + 1) ? y + 1 : y + 2;
  return { year: y, governor: governorYear(y), president: presidentYear(y) };
}

/** Campaign gifts, as shares of the legislature's price. */
export const CAMPAIGN_TIERS = [0.1, 0.25, 0.5] as const;
/** Gifts at or above this share of the price get noticed. */
const CAMPAIGN_NOTICED = 0.5;

export function campaignCost(state: Pick<RailGameState, 'priceDrift'>, name: string, share: number): number {
  return priced(state, Math.round(((LEGISLATURES[name]?.price ?? 0) * share) / 1000) * 1000);
}

export function campaignProblem(state: RailGameState, name: string, share: number): string | null {
  if (!LEGISLATURES[name]) return 'Unknown legislature.';
  if (isGermany(state.scenarioId) && noChamber(name, state.year)) return 'No one is elected there.';
  if (state.legal?.warrants.some((w) => w.state === name)) return `There is a warrant for your arrest in ${name}.`;
  if (state.cash < campaignCost(state, name, share)) return 'You do not have the cash.';
  return null;
}

/** Give to friendly candidates before the next election. Mutates the state. */
export function campaign(state: RailGameState, name: string, share: number, news: RailNews[]): void {
  const cost = campaignCost(state, name, share);
  state.cash -= cost;
  noteSpend(state, name, cost, 0.5);
  (state.campaigns ??= {})[name] = (state.campaigns[name] ?? 0) + cost;
  if (share >= CAMPAIGN_NOTICED) state.notoriety = Math.min(100, state.notoriety + 3);
  news.push({ kind: 'politics', text: `You put ${coin(cost)} behind friendly candidates in ${name === CONGRESS ? `the races for ${CONGRESS}` : name}.` });
}

/** How far your campaign money will lift the next legislature's mood. */
export function campaignLift(state: RailGameState, name: string): number {
  const price = priced(state, LEGISLATURES[name]?.price ?? 1);
  return Math.min(0.6, ((state.campaigns?.[name] ?? 0) / price) * 0.8);
}

const NEW_NAMES = [
  'Lucius Fairchild', 'Marcus Pell', 'Jonas Whitfield', 'Anson Grier', 'Simeon Laud', 'Barnabas Toll', 'Isaac Venn',
  'Reuben Stroud', 'Gideon Marsh', 'Asa Lockridge', 'Ephraim Dole', 'Nathan Cobb', 'Hiram Teague', 'Ira Blanchard',
  'Elias Wendt', 'Caleb Ormsby', 'Moses Tarbell', 'Jared Pike', 'Levi Hatch', 'Obadiah Crane',
];

/** Officials who have replaced the ones the game began with, by office id. */
export type Officeholders = Record<string, { name: string; temper: Temper; party?: string }>;

// Close races. In the summer before a legislature is chosen, a few seats in
// each state where your roads run are too close to call. Back a candidate
// and he is likelier to win; a man you put in owes you, and the house is
// a little kinder.

export interface Race {
  body: string;
  /** The district. */
  seat: string;
  /** The candidate friendly to the railroads, and his opponent. */
  friend: string;
  foe: string;
  backed?: boolean;
  /** The parties they run for: the friendlier of the house's two leading parties, and the other. */
  friendParty?: string;
  foeParty?: string;
}

export const RACES_PER_STATE = 3;
/** When the races are known: the month before, from August. */
export const RACE_MONTH = 8;
/** What backing a candidate costs, as a share of the house's price. */
export const RACE_SHARE = 0.04;
/** Odds the friendly man wins, unbacked, and what your money adds. */
export const RACE_ODDS = 0.45;
export const RACE_BACKING = 0.25;
/** What each friend you seat adds to the new house's mood. */
export const SEAT_MOOD = 0.04;

export const raceCost = (state: Pick<RailGameState, 'priceDrift'>, body: string) => priced(state, Math.round(((LEGISLATURES[body]?.price ?? 50_000) * RACE_SHARE) / 500) * 500);

export function raceOdds(state: RailGameState, r: Race): number {
  const reform = state.notoriety >= 50 ? (state.notoriety - 50) / 200 : 0;
  return Math.max(0.05, Math.min(0.95, RACE_ODDS + (r.backed ? RACE_BACKING + bossRaceLift(state, r.body) : 0) + opinionIn(state, r.body) * 0.2 - reform - heatIn(state, r.body) * 0.2));
}

export function raceProblem(state: RailGameState, i: number): string | null {
  const r = state.races?.[i];
  if (!r) return 'No such race.';
  if (r.backed) return 'You are backing him already.';
  if (state.legal?.warrants.some((w) => w.state === r.body)) return `There is a warrant for your arrest in ${r.body}.`;
  if (state.cash < raceCost(state, r.body)) return 'You do not have the cash.';
  return null;
}

/** Back the railroads' man in a close race. Mutates the state. */
export function backRace(state: RailGameState, i: number, news: RailNews[]): void {
  const r = state.races![i]!;
  state.cash -= raceCost(state, r.body);
  noteSpend(state, r.body, raceCost(state, r.body), 0.5);
  r.backed = true;
  news.push({ kind: 'politics', text: `You put ${coin(raceCost(state, r.body))} behind ${r.friend} in ${r.seat}.` });
}

/** A name for a new man in this state. */
function newName(state: RailGameState, body: string, rng: Rng): string {
  const roll = rng.next();
  if (isInterest(state.scenarioId)) return MEMBER_NAMES[Math.floor(roll * MEMBER_NAMES.length)]!;
  return isWorldMap(state.scenarioId) || isJapan(state.scenarioId) ? officialName(state.scenarioId, body, roll) : NEW_NAMES[Math.floor(roll * NEW_NAMES.length)]!;
}

const ORDINAL = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];

/** How many months before a general election the close seats in Britain are known. */
const BRITISH_RACE_LEAD = 3;
const generalElectionIn = (state: RailGameState, months: number) => {
  const at = state.year * 12 + state.month + months;
  return GENERAL_ELECTIONS.some(([y, m]) => y * 12 + m === at);
};

/** The summer before: the close races in the states where you run. Mutates the state. */
function drawRaces(state: RailGameState, rng: Rng): void {
  const { network } = worldOf(state);
  state.races = [];
  for (const body of [...playerStates(state)].filter((s) => LEGISLATURES[s] && s !== CONGRESS).sort()) {
    const towns = onMapCities(network.cities.values()).filter((c) => c.state === body).sort((a, b) => b.population - a.population);
    for (let k = 0; k < RACES_PER_STATE; k++) {
      const town = towns.length ? towns[Math.floor(rng.next() * Math.min(towns.length, 8))]! : undefined;
      const seat = town && isInterest(state.scenarioId) ? town.name : town ? `the ${town.name} district` : `the ${ORDINAL[Math.floor(rng.next() * ORDINAL.length)]} district`;
      if (state.races.some((r) => r.body === body && r.seat === seat)) continue;
      const sides = racePartiesOf(state, body);
      state.races.push({ body, seat, friend: newName(state, body, rng), foe: newName(state, body, rng), ...(sides ? { friendParty: sides.friend, foeParty: sides.foe } : {}) });
    }
  }
}

/** Election day for the close races: friends seated owe you. Mutates the state; returns what you won, by state. */
function settleRaces(state: RailGameState, rng: Rng): { won: number; backed: number } {
  let won = 0;
  let backed = 0;
  for (const r of state.races ?? []) {
    const win = rng.chance(raceOdds(state, r));
    if (r.backed) backed += 1;
    if (!win) continue;
    const l = state.legislatures?.[r.body];
    if (l) l.mood = Math.min(1, l.mood + SEAT_MOOD);
    // The seat goes to the friendly man's party, against what the count would otherwise have been.
    if (r.friendParty && r.foeParty) shiftSeats(state, r.body, r.foeParty, r.friendParty, 1);
    if (r.backed) {
      won += 1;
      favours(state).ious.push({ body: r.body, member: r.friend, seat: true, ...(r.friendParty ? { party: r.friendParty } : {}), left: IOU_MONTHS });
    }
  }
  state.races = [];
  return { won, backed };
}

/** November: the votes are counted. Mutates the state. */
export function electionsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  if (isGermany(state.scenarioId)) {
    if (state.legislatures && generalElectionNow(state)) prussiaVotes(state, rng, news);
    if (state.legislatures?.[REICHSTAG] && REICHSTAG_ELECTIONS.some(([y, m]) => y === state.year && m === state.month)) {
      seatFromRecord(state, REICHSTAG, nowOf(state) + 0.05, true);
      state.legislatures[REICHSTAG]!.bought = 0;
      delete state.campaigns?.[REICHSTAG];
    }
    return;
  }
  if (isJapan(state.scenarioId)) {
    japanVotes(state, rng, news);
    return;
  }
  const britain = isBritain(state.scenarioId);
  if (state.legislatures && (britain ? isInterest(state.scenarioId) && generalElectionIn(state, BRITISH_RACE_LEAD) : state.month === RACE_MONTH && legislatureYear(state.year))) drawRaces(state, rng);
  if (!state.legislatures || (britain ? !generalElectionNow(state) : state.month !== ELECTION_MONTH || !legislatureYear(state.year))) return;
  const backedAny = Object.keys(state.campaigns ?? {}).length > 0;
  const warmer: string[] = [];
  const cooler: string[] = [];
  const reform = state.notoriety >= 50 ? (state.notoriety - 50) / 100 : 0;
  const national = !britain && !isWorldMap(state.scenarioId) && presidentYear(state.year) ? PRESIDENT_SWING[state.year] ?? 0 : 0;
  // The new members, party by party: the record's, with this game's luck and your money.
  const flips: SeatResult[] = [];
  for (const name of Object.keys(state.legislatures)) {
    const res = seatFromRecord(state, name, britain ? nowOf(state) + 0.05 : state.year + 1, true);
    if (res?.from) flips.push(res);
  }
  for (const [name, l] of Object.entries(state.legislatures)) {
    const info = LEGISLATURES[name];
    if (!info) continue;
    const before = l.mood;
    let mood = info.base * 0.5 + l.mood * 0.3 + (rng.next() - 0.5) * 0.6 + campaignLift(state, name) - reform + partyTilt(state, name) * 0.8;
    if (info.granger && state.year >= info.granger) mood -= 0.15;
    mood -= heatIn(state, name) * 0.2;
    if (name === CONGRESS) mood += national;
    l.mood = Math.max(-1, Math.min(1, mood));
    if (l.bought > 0) l.bought = 0;
    if (l.mood > before + 0.1) warmer.push(name);
    else if (l.mood < before - 0.1) cooler.push(name);
    if (!britain && name !== CONGRESS && governorYear(state.year)) {
      const o = OFFICIALS.find((x) => x.state === name && x.office === 'governor');
      if (o) {
        const backed = campaignLift(state, name) >= 0.3;
        const roll = rng.next();
        const temper: Temper = backed ? (roll < 0.6 ? 'ambitious' : 'venal') : roll < 0.4 ? 'principled' : roll < 0.75 ? 'ambitious' : 'venal';
        const party = governorParty(state, name, (roll * 7.31) % 1);
        const stranger = newName(state, name, rng);
        const risen = memberForGovernor(state, name, o.id, party, temper, (roll * 53.7) % 1);
        (state.officeholders ??= {})[o.id] = { name: risen?.name ?? stranger, temper, ...(party ? { party } : {}) };
      }
    }
  }
  state.campaigns = {};
  const seats = settleRaces(state, rng);
  if (isInterest(state.scenarioId) && state.interest) state.interest.seats = seats.won;
  const pres = !britain && !isWorldMap(state.scenarioId) && presidentYear(state.year) ? PRESIDENTS[state.year] : undefined;
  const list = (xs: string[]) => xs.map((x) => (x === CONGRESS ? CONGRESS : x)).join(', ');
  if (britain) {
    const note = isInterest(state.scenarioId) && state.sandbox?.history !== false ? ELECTION_NOTES[`${state.year}-${state.month}`] : undefined;
    news.push({
      ...(backedAny || seats.backed ? { pop: 'election' as const } : {}),
      kind: 'politics',
      text: `${note ? `The general election is over. ${note}` : `A general election. The hustings, the beer and the bribery are over, and a new Parliament is returned.${flips.length ? ` ${flipWords(flips)}` : ''}`}${seats.backed ? ` Of the ${seats.backed} railway ${seats.backed === 1 ? 'man' : 'men'} you backed, ${seats.won} ${seats.won === 1 ? 'has' : 'have'} been returned.` : ''}${warmer.length ? ` ${list(warmer)} ${warmer.length > 1 ? 'turn' : 'turns'} friendlier to the railways.` : ''}${cooler.length ? ` ${list(cooler)} ${cooler.length > 1 ? 'turn' : 'turns'} cooler.` : ''}${reform > 0.1 ? ' Candidates who ran against the railway kings did well.' : ''} Any members you had bought must be bought again.`,
    });
    return;
  }
  news.push({
    ...(backedAny ? { pop: 'election' as const } : {}),
    kind: 'politics',
    text: `Election day.${pres ? ` ${pres.name} is elected President. ${pres.note}` : ''} New legislatures${governorYear(state.year) ? ' and governors' : ''} are chosen.${flips.length ? ` ${flipWords(flips)}` : ''}${warmer.length ? ` ${list(warmer)} turn friendlier to the railroads.` : ''}${cooler.length ? ` ${list(cooler)} turn cooler.` : ''}${reform > 0.1 ? ' Reform candidates ran against your name and did well.' : ''}${seats.backed ? ` Of the ${seats.backed} candidate${seats.backed === 1 ? '' : 's'} you backed, ${seats.won} won, and owe${seats.won === 1 ? 's' : ''} you.` : ''} Any members you had bought have gone home.`,
  });
}
