import { WORLD_MAPS } from './worldMaps';
import { purchaseLean } from './theSale';
import { canalLean } from './canalBill';
import { HOUSE_SIZE, PARTY_RECORD, CONGRESS_BLACK } from './partyRecord';
import { CONGRESS, LEGISLATURES } from './politics';
import { campaignLift } from './elections';
import type { RailGameState, RailNews } from './railGame';
import type { StateBillId } from './stateBills';

// The parties in every house. Each legislature has its seats, party by party,
// as the record has them for the year (partyRecord.ts), moved a little by the
// luck of each game's elections, by your campaign money and close races, and
// in a sandbox of chance history by a drift of its own. The parties have their
// stands on what a railroad man cares about: state aid, rate laws and taxes,
// and charters. The house leans the way its members do: a Whig house toward
// aid acts, a Democratic one toward general laws and against state debts, a
// Granger or Populist bloc toward rate laws. A governor of the other party
// vetoes more.
//
// For a scenario that writes its own history (the Reconstruction South), a
// pack can register its record with registerPartyRecord, and an event can seat
// a house outright with seatHouse, pinned against the record if need be.

export interface PartySpec {
  /** As an adjective: "58 Republican". */
  name: string;
  /** "the Republicans". */
  plural: string;
  color: string;
  /** Friendship to the railroads in general, -1 to 1. */
  rail: number;
  /** For state aid, bond endorsements and land grants. */
  aid: number;
  /** For rate laws, railroad taxes and commissions. */
  reg: number;
  /** For general incorporation laws over special charters. */
  corp: number;
  /** Its stand, for the tooltip. */
  tip: string;
}

export const PARTIES: Record<string, PartySpec> = {
  D: { name: 'Democratic', plural: 'Democrats', color: '#3b5b92', rail: 0, aid: -0.5, reg: 0.2, corp: 0.5, tip: 'Against state debts and special charters, and for general laws and low taxes' },
  W: { name: 'Whig', plural: 'Whigs', color: '#c9a227', rail: 0.4, aid: 0.7, reg: -0.3, corp: -0.2, tip: 'For internal improvements, state aid and the charters that go with them' },
  NR: { name: 'National Republican', plural: 'National Republicans', color: '#b8892e', rail: 0.4, aid: 0.7, reg: -0.3, corp: -0.2, tip: 'Clay\'s men, for roads, canals and a national bank' },
  AM: { name: 'Anti-Masonic', plural: 'Anti-Masons', color: '#7a5c99', rail: 0.3, aid: 0.4, reg: 0, corp: 0.1, tip: 'Against the Lodge, and for the improvements the Whigs want' },
  FS: { name: 'Free Soil', plural: 'Free Soilers', color: '#4f8a5b', rail: 0, aid: 0, reg: 0.2, corp: 0.3, tip: 'Against slavery in the territories, and wary of corporations' },
  LP: { name: 'Liberty', plural: 'Liberty men', color: '#6a9a6f', rail: 0, aid: 0, reg: 0.2, corp: 0.3, tip: 'Abolitionists. Railroads are not their business' },
  KN: { name: 'American', plural: 'Know-Nothings', color: '#8b5a2b', rail: 0.1, aid: 0.2, reg: 0.1, corp: 0, tip: 'Against the immigrant and the Pope. New men, easily bought' },
  Opp: { name: 'Opposition', plural: 'the Opposition', color: '#c0603f', rail: 0.25, aid: 0.4, reg: 0, corp: 0.2, tip: 'Anti-Nebraska and People\'s fusion of Whigs, Free Soilers and bolting Democrats' },
  R: { name: 'Republican', plural: 'Republicans', color: '#a23b3b', rail: 0.3, aid: 0.5, reg: -0.1, corp: 0.3, tip: 'For land grants, the tariff and development, and friendly to railroads' },
  U: { name: 'Union', plural: 'Unionists', color: '#9c4f4f', rail: 0.25, aid: 0.4, reg: -0.1, corp: 0.2, tip: 'The war coalition of Republicans and War Democrats' },
  C: { name: 'Conservative', plural: 'Conservatives', color: '#556b8f', rail: 0.15, aid: 0, reg: 0.1, corp: 0.2, tip: 'Southern and border Democrats under another name, for home rule' },
  RD: { name: 'Redeemer Democratic', plural: 'Redeemers', color: '#1f3c6b', rail: 0.15, aid: -0.7, reg: -0.1, corp: 0.3, tip: 'Retrenchment. No more endorsements, sell the state\'s roads, repudiate the bonds' },
  RA: { name: 'Readjuster', plural: 'Readjusters', color: '#7c8a2e', rail: -0.1, aid: -0.2, reg: 0.4, corp: 0.2, tip: 'Scale down the state debt and tax the railroads to pay for schools' },
  G: { name: 'Greenback', plural: 'Greenbackers', color: '#3f7f3f', rail: -0.5, aid: -0.3, reg: 0.8, corp: 0.2, tip: 'Paper money and rate laws, against the bondholders and the roads' },
  AX: { name: 'Anti-Monopoly', plural: 'Anti-Monopolists', color: '#5f8f3f', rail: -0.5, aid: -0.4, reg: 0.9, corp: 0.3, tip: 'The Granger and Reform parties, for rate laws, commissions and no free passes' },
  LR: { name: 'Liberal Republican', plural: 'Liberal Republicans', color: '#b07a5a', rail: 0, aid: -0.2, reg: 0.3, corp: 0.4, tip: 'Reform, free trade and an end to the land grants' },
  P: { name: 'Populist', plural: 'Populists', color: '#2e8b74', rail: -0.7, aid: -0.2, reg: 1, corp: 0, tip: 'The farmers\' alliance, for state ownership of the railroads if it comes to that' },
  SL: { name: 'Silver', plural: 'Silverites', color: '#8a8f99', rail: -0.2, aid: 0, reg: 0.5, corp: 0.2, tip: 'Free silver first, and the roads that freight the ore second' },
  PG: { name: 'Progressive', plural: 'Progressives', color: '#5e9e9e', rail: -0.3, aid: -0.2, reg: 0.7, corp: 0.3, tip: 'Commissions, valuations and an end to the railroad machine' },
  SO: { name: 'Socialist', plural: 'Socialists', color: '#c2410c', rail: -0.8, aid: -0.5, reg: 1, corp: 0, tip: 'Public ownership of the railroads' },
  FL: { name: 'Farmer-Labor', plural: 'Farmer-Laborites', color: '#6b8e23', rail: -0.6, aid: -0.3, reg: 0.9, corp: 0, tip: 'The Nonpartisan League and its heirs, for state elevators, state banks, state rates' },
  WP: { name: 'Workingmen\'s', plural: 'Workingmen', color: '#a0522d', rail: -0.6, aid: -0.5, reg: 0.8, corp: 0, tip: 'Kearney\'s sandlot party, against the Central Pacific and the Chinese' },
  PP: { name: 'People\'s', plural: 'the People\'s Party', color: '#4a6d8c', rail: 0.1, aid: 0.2, reg: 0, corp: 0, tip: 'The Church\'s party. The bishops decide, and Brigham Young builds railroads' },
  LU: { name: 'Liberal', plural: 'Liberals', color: '#b5838d', rail: 0.2, aid: 0.3, reg: 0, corp: 0.2, tip: 'The Gentiles\' party, of the mines and the railroad men' },
  T: { name: 'Conservative', plural: 'Conservatives', color: '#2c4a7c', rail: 0.25, aid: 0, reg: 0.2, corp: 0, tip: 'The landed interest. It sits on railway boards and passes railway acts' },
  L: { name: 'Liberal', plural: 'Liberals', color: '#c07a1c', rail: 0.15, aid: 0, reg: 0.1, corp: 0.2, tip: 'Free trade and reform, friendly to railways, wary of monopolies' },
  PL: { name: 'Peelite', plural: 'Peelites', color: '#7f7fb0', rail: 0.3, aid: 0, reg: 0.2, corp: 0, tip: 'Peel\'s free-trading Conservatives. Gladstone\'s railway act is theirs' },
  RP: { name: 'Irish', plural: 'the Irish members', color: '#3d8b3d', rail: 0, aid: 0, reg: 0, corp: 0, tip: 'Repeal and Home Rule. They vote with whoever offers Ireland most' },
  LB: { name: 'Labor', plural: 'Labor', color: '#c0392b', rail: -0.4, aid: 0, reg: 0.6, corp: 0, tip: 'The railwaymen\'s unions, for nationalization' },
  CO: { name: 'Coalition', plural: 'the Great Coalition', color: '#7d6b5d', rail: 0.3, aid: 0.5, reg: 0, corp: 0, tip: 'Macdonald, Cartier and Brown together for Confederation and the Intercolonial' },
  UN: { name: 'Unionist', plural: 'Unionists', color: '#4b5d7a', rail: 0.2, aid: 0.2, reg: 0, corp: 0, tip: 'The war government, which nationalizes the bankrupt roads' },
  PR: { name: 'Progressive', plural: 'Progressives', color: '#5a8f5a', rail: -0.4, aid: -0.2, reg: 0.7, corp: 0, tip: 'The prairie farmers, for the Crow\'s Nest rates and no more' },
  X: { name: 'Independent', plural: 'Independents', color: '#9a9a9a', rail: 0, aid: 0, reg: 0.2, corp: 0, tip: 'Members of no party, or of a party of one' },
};

/** Add parties for a scenario of its own (keys must not collide). */
export function addParties(more: Record<string, PartySpec>): void {
  Object.assign(PARTIES, more);
}

/** The parties a railroad man counts as reformers: they bring in rate laws. */
export const REFORMERS = new Set(['G', 'AX', 'P', 'PG', 'SO', 'FL', 'WP', 'PR', 'LB']);

export interface House {
  /** Seats, party by party. */
  seats: Record<string, number>;
  /** How many of the members are Black. */
  black?: number;
  /** The year its majority (or the largest party) has held the house since. */
  since: number;
  /** The record entry it was seated from. */
  at: number;
  /** Kept as it is, against the record, until this year is out. */
  pin?: number;
}

interface Entry {
  at: number;
  shares: Record<string, number>;
  counts: boolean;
  black?: number;
}

const parsed = new Map<string, Entry[]>();

function parse(text: string): Entry[] {
  return text.split(';').map((part) => {
    const [yr, ...bits] = part.trim().split(/\s+/);
    const shares: Record<string, number> = {};
    let black: number | undefined;
    for (const b of bits) {
      const m = /^([A-Za-z]+?)(\d+)$/.exec(b);
      if (!m) continue;
      if (m[1] === 'b') black = Number(m[2]);
      else shares[m[1]!] = (shares[m[1]!] ?? 0) + Number(m[2]);
    }
    const total = Object.values(shares).reduce((a, b) => a + b, 0);
    return { at: Number(yr), shares, counts: total > 101, ...(black !== undefined ? { black } : {}) };
  }).sort((a, b) => a.at - b.at);
}

/** Records written by a scenario for its own houses, over the common one. */
const SCENARIO_RECORDS: Record<string, Record<string, string>> = {};
const SCENARIO_SIZES: Record<string, Record<string, number>> = {};

/**
 * A scenario's own party record: the same "year party share ..." strings as
 * partyRecord.ts, by house, and the size of each. Houses it leaves out keep
 * the common record.
 */
export function registerPartyRecord(scenarioId: string, record: Record<string, string>, sizes: Record<string, number> = {}): void {
  SCENARIO_RECORDS[scenarioId] = { ...(SCENARIO_RECORDS[scenarioId] ?? {}), ...record };
  SCENARIO_SIZES[scenarioId] = { ...(SCENARIO_SIZES[scenarioId] ?? {}), ...sizes };
  for (const k of [...parsed.keys()]) if (k.startsWith(`${scenarioId}|`)) parsed.delete(k);
}

// The world maps' governments, with the crown's own men where nobody was elected.
addParties({
  wGV: { name: 'Government', plural: 'the government\'s men', color: '#6b6f7d', rail: 0.15, aid: 0, reg: 0, corp: 0, tip: 'Named from above and not elected. They do as the ministers wish' },
});
for (const m of WORLD_MAPS) {
  registerPartyRecord(m.id, {
    ...Object.fromEntries(Object.entries(m.states).map(([name, s]) => [name, s.parties])),
    Congress: '1830 wGV60 T25 L15; 1890 wGV50 T28 L22; 1906 wGV40 L32 T28',
  });
}

/** Whether a house has a record of who sat in it, its scenario's own or the common one. */
export const hasPartyRecord = (scenarioId: string, body: string): boolean => !!(SCENARIO_RECORDS[scenarioId]?.[body] ?? PARTY_RECORD[body]);

function entries(scenarioId: string, body: string): Entry[] | null {
  const own = SCENARIO_RECORDS[scenarioId]?.[body];
  const text = own ?? PARTY_RECORD[body];
  if (!text) return null;
  const key = own ? `${scenarioId}|${body}` : body;
  let e = parsed.get(key);
  if (!e) parsed.set(key, (e = parse(text)));
  return e;
}

function sizeOf(scenarioId: string, body: string): number {
  return SCENARIO_SIZES[scenarioId]?.[body] ?? HOUSE_SIZE[body] ?? 100;
}

/** The time of year as a fraction, for the record's keys. */
export const nowOf = (state: Pick<RailGameState, 'year' | 'month'>) => state.year + (state.month - 1) / 12;

/** The record's entry in force at a time: the last at or before it (the first, before any). */
function entryAt(scenarioId: string, body: string, at: number): Entry | null {
  const list = entries(scenarioId, body);
  if (!list?.length) return null;
  let e = list[0]!;
  for (const x of list) if (x.at <= at + 1e-6) e = x;
  return e;
}

let leanSource: (body: string) => number | undefined = () => undefined;
/** Where a state's party lean comes from, for a house with no record (states.ts sets it, so this module need not import it). */
export function setLeanSource(f: (body: string) => number | undefined): void {
  leanSource = f;
}

/** A house with no record: two parties, the old way, from the state's lean. */
function synthetic(state: Pick<RailGameState, 'seed'>, body: string, at: number): Entry {
  const lean = leanSource(body) ?? 0;
  const y = Math.floor(at);
  const share = Math.round(50 + Math.max(-40, Math.min(40, lean * 60 + (hash(state.seed, body, y - (y % 2)) - 0.5) * 12)));
  const right = y < 1855 ? 'W' : 'R';
  return { at: y - (y % 2), shares: { [right]: share, D: 100 - share }, counts: false };
}

function hash(seed: number, name: string, n: number): number {
  let h = (seed ^ Math.imul(Math.round(n * 12), 2654435761)) >>> 0;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 2 ** 32;
}

/** Shares to whole seats by the largest remainder. */
function toSeats(shares: Record<string, number>, size: number): Record<string, number> {
  const total = Object.values(shares).reduce((a, b) => a + b, 0) || 1;
  const raw = Object.entries(shares).map(([k, v]) => [k, (v / total) * size] as const);
  const out: Record<string, number> = Object.fromEntries(raw.map(([k, v]) => [k, Math.floor(v)]));
  let left = size - Object.values(out).reduce((a, b) => a + b, 0);
  for (const [k] of [...raw].sort((a, b) => (b[1] % 1) - (a[1] % 1))) {
    if (left <= 0) break;
    out[k]! += 1;
    left -= 1;
  }
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}

/** Parties largest first. */
export function ranked(seats: Record<string, number>): [string, number][] {
  return Object.entries(seats).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Move seats from one party to another, as many as it has. */
function move(seats: Record<string, number>, from: string, to: string, n: number): void {
  const k = Math.max(0, Math.min(seats[from] ?? 0, Math.round(n)));
  if (!k || from === to) return;
  seats[from] = (seats[from] ?? 0) - k;
  seats[to] = (seats[to] ?? 0) + k;
  if (!seats[from]) delete seats[from];
}

/** The record's house at a time, before this game's luck. */
function recordHouse(state: Pick<RailGameState, 'seed' | 'scenarioId'>, body: string, at: number): { seats: Record<string, number>; black?: number; at: number } {
  const e = entryAt(state.scenarioId, body, at) ?? synthetic(state, body, at);
  const size = e.counts ? Object.values(e.shares).reduce((a, b) => a + b, 0) : sizeOf(state.scenarioId, body);
  const seats = e.counts ? { ...e.shares } : toSeats(e.shares, size);
  const black = body === CONGRESS && !SCENARIO_RECORDS[state.scenarioId]?.[body] ? CONGRESS_BLACK[e.at] : e.black;
  return { seats, ...(black ? { black } : {}), at: e.at };
}

/** When the party now leading the record took the house, walking back through it. */
function recordSince(scenarioId: string, body: string, at: number, party: string): number {
  const list = entries(scenarioId, body);
  if (!list) return Math.floor(at);
  let since = Math.floor(at);
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i]!;
    if (e.at > at + 1e-6) continue;
    if (ranked(e.shares)[0]?.[0] !== party) break;
    since = Math.floor(e.at);
  }
  return since;
}

/** A sandbox whose history is the dice's. */
const chanceHistory = (state: Pick<RailGameState, 'sandbox'>) => !!state.sandbox && !state.sandbox.history;

/** How far the luck of this game's election moves a house from the record: a few seats, or in chance history a drift of its own. */
function luck(state: RailGameState, body: string, at: number): number {
  const roll = hash(state.seed, body, at) - 0.5;
  if (!chanceHistory(state)) return roll * 0.06;
  const d = (state.partyDrift ??= {});
  d[body] = (d[body] ?? 0) * 0.75 + roll * 0.18;
  return d[body]!;
}

/** The house sitting now: as this game seated it, or as the record has it. */
export function houseOf(state: RailGameState, body: string): House | null {
  if (!LEGISLATURES[body]) return null;
  const h = state.houses?.[body];
  if (h) return h;
  const now = nowOf(state);
  const r = recordHouse(state, body, now);
  const lead = ranked(r.seats)[0]?.[0] ?? 'D';
  return { seats: r.seats, ...(r.black ? { black: r.black } : {}), since: recordSince(state.scenarioId, body, now, lead), at: r.at };
}

export interface Control {
  party: string;
  seats: number;
  of: number;
  /** No party has more than half. */
  plurality: boolean;
  margin: number;
  hold: 'narrow' | 'fair' | 'safe';
  since: number;
  /** The party next in size. */
  next?: string;
}

/** Who holds a house, by how much and since when. */
export function control(house: House): Control {
  const r = ranked(house.seats);
  const of = r.reduce((a, [, n]) => a + n, 0) || 1;
  const [party, seats] = r[0] ?? ['X', 0];
  const share = seats / of;
  const margin = (seats - (r[1]?.[1] ?? 0)) / of;
  return {
    party, seats, of, plurality: share <= 0.5, margin,
    hold: share <= 0.5 || margin < 0.1 ? 'narrow' : share < 0.62 ? 'fair' : 'safe',
    since: house.since, ...(r[1] ? { next: r[1][0] } : {}),
  };
}

/** The share of a house each party holds, 0 to 1. */
function shares(house: House): [string, number][] {
  const r = ranked(house.seats);
  const of = r.reduce((a, [, n]) => a + n, 0) || 1;
  return r.map(([k, n]) => [k, n / of]);
}

const stance = (k: string, axis: 'rail' | 'aid' | 'reg' | 'corp') => PARTIES[k]?.[axis] ?? 0;

/** Where the house leans on one question, -1 to 1, by its seats. */
export function leanOn(state: RailGameState, body: string, axis: 'rail' | 'aid' | 'reg' | 'corp'): number {
  const h = houseOf(state, body);
  return h ? shares(h).reduce((a, [k, s]) => a + s * stance(k, axis), 0) : 0;
}

/** Where a house's friendliness to the railroads counts as no lean at all. */
export const PARTY_NEUTRAL = 0.15;
/** How far the parties' lean moves the house's settled mood. */
export const PARTY_WEIGHT = 0.6;

/** How the parties in a house move its feeling for the railroads. */
export function partyTilt(state: RailGameState, body: string): number {
  if (!houseOf(state, body)) return 0;
  return Math.max(-0.3, Math.min(0.3, (leanOn(state, body, 'rail') - PARTY_NEUTRAL) * PARTY_WEIGHT));
}

/** The share of a house held by the reform parties: Grangers, Greenbackers, Populists and their heirs. */
export function reformShare(state: RailGameState, body: string): number {
  const h = houseOf(state, body);
  return h ? shares(h).filter(([k]) => REFORMERS.has(k)).reduce((a, [, s]) => a + s, 0) : 0;
}

/** A reform bloc this large brings in a rate law wherever it sits. */
export const REFORM_BLOC = 0.3;

/** Which way the parties push a bill: above 0 toward passing it. */
export function agendaOn(state: RailGameState, body: string, id: StateBillId, repeal = false): number {
  let a: number;
  switch (id) {
    case 'aidAct': a = leanOn(state, body, 'aid'); break;
    case 'rightOfWay': a = leanOn(state, body, 'rail'); break;
    case 'incorporation': a = leanOn(state, body, 'corp'); break;
    case 'consolidation': a = (leanOn(state, body, 'rail') - leanOn(state, body, 'reg')) / 2; break;
    case 'purchase': a = purchaseLean(state); break;
    case 'canal': a = canalLean(state); break;
    default: a = leanOn(state, body, 'reg');
  }
  return repeal ? -a : a;
}

/** The two leading parties' stands: the one friendlier to the roads, and the other. */
export function racePartiesOf(state: RailGameState, body: string): { friend: string; foe: string } | null {
  const h = houseOf(state, body);
  if (!h) return null;
  const top = ranked(h.seats).slice(0, 2).map(([k]) => k);
  if (top.length < 2) return top[0] ? { friend: top[0], foe: top[0] === 'D' ? 'R' : 'D' } : null;
  const [a, b] = top as [string, string];
  return stance(a, 'rail') >= stance(b, 'rail') ? { friend: a, foe: b } : { friend: b, foe: a };
}

/** The party a newly elected governor belongs to: usually the house's. */
export function governorParty(state: RailGameState, body: string, roll: number): string | undefined {
  const h = houseOf(state, body);
  if (!h) return undefined;
  const c = control(h);
  return roll < 0.7 || !c.next ? c.party : c.next;
}

/** Whether the governor is of another party than the house's majority. */
export function divided(state: RailGameState, body: string, governorParty: string | undefined): boolean {
  const h = houseOf(state, body);
  if (!h || !governorParty) return false;
  const c = control(h);
  return !c.plurality && c.party !== governorParty;
}

export interface SeatResult {
  body: string;
  /** The party that holds it after, and the one that held it before, when it changed hands. */
  to: string;
  from?: string;
}

/**
 * Seat a house from the record of a time, with this game's luck, and at an
 * election your campaign money and your name. Mutates the state.
 */
export function seatFromRecord(state: RailGameState, body: string, at: number, election: boolean): SeatResult | null {
  if (!LEGISLATURES[body]) return null;
  const before = state.houses?.[body];
  if (before?.pin && state.year <= before.pin) return null;
  const r = recordHouse(state, body, at);
  const seats = { ...r.seats };
  const of = Object.values(seats).reduce((a, b) => a + b, 0);
  const top = ranked(seats);
  const lead = top[0]?.[0];
  const runner = top[1]?.[0];
  // The luck of the count: seats between the two leading parties.
  if (lead && runner) {
    const l = luck(state, body, r.at + (election ? state.year : 0));
    if (l > 0) move(seats, lead, runner, l * of);
    else move(seats, runner, lead, -l * of);
  }
  if (election) {
    const sides = racePartiesOf({ ...state, houses: { ...state.houses, [body]: { seats, since: 0, at: r.at } } }, body);
    if (sides) {
      // Your money behind friendly candidates.
      move(seats, sides.foe, sides.friend, campaignLift(state, body) * 0.1 * of);
      // A notorious name brings out the reformers.
      const reform = state.notoriety >= 50 ? (state.notoriety - 50) / 100 : 0;
      move(seats, sides.friend, sides.foe, reform * 0.08 * of);
    }
  }
  const house: House = { seats, ...(r.black ? { black: r.black } : {}), since: 0, at: r.at };
  const now = control(house);
  const was = before ? control(before) : null;
  house.since = was && was.party === now.party ? before!.since : before ? Math.ceil(nowOf(state)) : recordSince(state.scenarioId, body, at, now.party);
  (state.houses ??= {})[body] = house;
  return was && was.party !== now.party ? { body, to: now.party, from: was.party } : { body, to: now.party };
}

/**
 * Seat a house outright, by party shares (per cent) or counts: a Redemption
 * by the shotgun, a party switch, a contested count settled. With pin, the
 * record does not reseat it until that year is out; the elections after go on
 * from the record. Mutates the state; returns the party that holds it.
 */
export function seatHouse(state: RailGameState, body: string, comp: Record<string, number>, opts: { black?: number; pin?: number; news?: RailNews[]; text?: string } = {}): string | null {
  if (!LEGISLATURES[body]) return null;
  const before = houseOf(state, body);
  const total = Object.values(comp).reduce((a, b) => a + b, 0);
  const size = total > 101 ? total : sizeOf(state.scenarioId, body);
  const seats = total > 101 ? { ...comp } : toSeats(comp, size);
  const house: House = { seats, ...(opts.black ? { black: opts.black } : {}), since: 0, at: before?.at ?? nowOf(state), ...(opts.pin ? { pin: opts.pin } : {}) };
  const now = control(house);
  house.since = before && control(before).party === now.party ? before.since : state.year;
  (state.houses ??= {})[body] = house;
  if (opts.news && opts.text) opts.news.push({ kind: 'politics', text: opts.text });
  return now.party;
}

/** Move seats in a house from one party to another, as a close race or a bolt does. Mutates the state. */
export function shiftSeats(state: RailGameState, body: string, from: string, to: string, n: number): void {
  const h = houseOf(state, body);
  if (!h) return;
  const next: House = { ...h, seats: { ...h.seats } };
  const was = control(h).party;
  move(next.seats, from, to, n);
  if (control(next).party !== was) next.since = state.year + (state.month > 10 ? 1 : 0);
  (state.houses ??= {})[body] = next;
}

/** Seat every house that has none yet, as the record has it. Mutates the state. */
export function ensureHouses(state: RailGameState): void {
  for (const body of Object.keys(LEGISLATURES)) if (!state.houses?.[body]) seatFromRecord(state, body, nowOf(state), false);
  for (const body of Object.keys(state.houses ?? {})) if (!LEGISLATURES[body]) delete state.houses![body];
}

/**
 * January: where the record has a house elected since the game last seated
 * it (the states that vote in odd years, the new territories, a general
 * election in Britain), the new members take their seats. Mutates the state.
 */
export function partiesMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.legislatures) return;
  const fresh = !state.houses;
  ensureHouses(state);
  if (fresh || state.month !== 1) return;
  const flips: SeatResult[] = [];
  for (const body of Object.keys(LEGISLATURES)) {
    const h = state.houses![body]!;
    const e = entryAt(state.scenarioId, body, nowOf(state));
    if (!e || e.at === h.at) continue;
    const res = seatFromRecord(state, body, nowOf(state), false);
    if (res?.from) flips.push(res);
  }
  if (flips.length) news.push({ kind: 'politics', text: `New members take their seats. ${flipWords(flips)}` });
}

/** "The Democrats take Ohio and Indiana; the Whigs take Kentucky." */
export function flipWords(flips: SeatResult[]): string {
  const by = new Map<string, string[]>();
  for (const f of flips) by.set(f.to, [...(by.get(f.to) ?? []), f.body]);
  const list = (xs: string[]) => (xs.length < 2 ? xs[0]! : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  // A national landslide is told by a few of its names.
  const told = (xs: string[]) => (xs.length > 10 ? `${xs.slice(0, 6).join(', ')} and ${xs.length - 6} more` : list(xs));
  return [...by.entries()].map(([p, bodies]) => `The ${PARTIES[p]?.plural ?? p} take ${told(bodies)}`).join('. ') + '.';
}

/** "58 Republican, 41 Democratic, 9 Greenback". */
export function seatWords(house: House): string {
  return ranked(house.seats).map(([k, n]) => `${n} ${PARTIES[k]?.name ?? k}`).join(', ');
}

/** "Republican, 58 of 108, since 1879" or "No majority: Republicans 70 of 150". */
export function controlWords(house: House): string {
  const c = control(house);
  const p = PARTIES[c.party];
  return c.plurality ? `No majority, the ${p?.plural ?? c.party} leading with ${c.seats} of ${c.of}` : `${p?.name ?? c.party}, ${c.seats} of ${c.of}, since ${c.since}`;
}
