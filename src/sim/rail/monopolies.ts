import { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';
import type { WorksKind } from './industry';
import type { IndustryCo } from './worksCompany';
import { attorneyDefence } from './agents';
import { hasBlocs } from './blocs';
import { BOARD, CROWN, PLAYER } from './control';
import { counselFactor } from './executives';
import { capacityOf, WORKS_KINDS, WORKS_SPECS } from './industry';
import { influence } from './lobbying';
import { CONGRESS, effectiveMood, LEGISLATURES, roadStates } from './politics';
import { priced } from './prices';
import { competitors, lawfulStandard, poolOf, relativeRate, type Pool } from './rivals';
import { bringCombineBill, hasLaw, milesInState, theHouse } from './stateBills';
import { asWorks, companiesOf, otherCosOf, worksIn } from './worksCompany';
import { trailing, worldOf } from './railGame';
import { NAMED, outcryAgainst, outcryIn, type Outcry } from './outcry';
import { isGermany, isWorldMap, nationOf } from './era';

// Monopolies and trusts (roadmap step 7.6). The game counts how much of a
// state's railroad traffic one man's roads, or one pool, carry between them,
// and how much of a trade the works of one trust turn out. Past a line the
// public calls it a monopoly, sooner if it charges what it likes. The anger
// brings a law against joining rival roads, and with the law come suits: the
// attorney general asks a court to make the man give up a road. The federal
// act of 1890 does little until the courts find a use for it.
//
// A combination can also be built. You may propose a pool, gather the
// companies of a trade into a trust that holds up its price, and put your
// roads into a holding company, which the states find hard to reach.
//
// Only America has the laws. In Britain the outcry stops Parliament joining
// two lines that compete, as it stopped the London and North Western and the
// Lancashire and Yorkshire in 1873. In Germany and Japan it only sours the
// houses, for their courts held an agreement to be an agreement.
//
// Rolls its own dice.

/** The part of a state's traffic, or of a trade, that people call a monopoly. */
export const MONOPOLY = 0.6;
/** Where the talk begins. */
const TALK = 0.5;
/** How fast the outcry follows its cause, a month. */
export const OUTCRY_PACE = 0.05;
/** Odds a month, for each point of outcry, that a member brings in a law. */
const LAW_ODDS = 1 / 25;
/** Months a suit takes, and months of peace after one. */
export const SUIT_MONTHS = 12;
export const REST_MONTHS = 60;
/** Months a man is kept out of the chair of a road a court made him give up. */
export const PARTED_MONTHS = 60;
/** What a holding company takes off a state's case, and adds to the federal one once the courts reach it. */
export const SHIELD = 0.35;
const EVIDENCE = 0.15;
/** Before this the pools and trusts have no law against them. */
export const TRUST_LAW_FROM = 1889;
/** The federal act, by month. */
const SHERMAN = 1890 * 12 + 6;
/** The most a trust adds to the price of what it makes. */
export const TRUST_LIFT = 0.2;
/** What part of a trade you must turn out yourself before others will follow you into a trust. */
export const TRUST_LEAD = 0.3;
/** The least works there must be in a trade for anyone to combine them. */
const TRADE_FEWEST = 3;
/** Nobody has ever combined the farmers. */
const trades = (state: Pick<RailGameState, 'scenarioId'>): WorksKind[] => WORKS_KINDS.filter((k) => combines(state, k));
/** Germany's coal and steel have syndicates of their own (syndicate.ts). */
const combines = (state: Pick<RailGameState, 'scenarioId'>, k: WorksKind) => k !== 'farm' && !(isGermany(state.scenarioId) && (k === 'colliery' || k === 'rollingmill'));
/** When the works of a country began to combine: after the salt works did in England, the tariff in Germany, and the spinners in Japan. */
const COMBINE_FROM = { us: 1872, gb: 1888, de: 1879, jp: 1890 } as const;
/** What such a combination is called there. */
export const trustWord = (state: Pick<RailGameState, 'scenarioId'>): string => ({ us: 'Trust', gb: 'Combine', de: 'Cartel', jp: 'Cartel' })[nationOf(state.scenarioId)];
/** Whether a combination can be taken to court. */
export const hasTrustLaw = (state: Pick<RailGameState, 'scenarioId'>): boolean => nationOf(state.scenarioId) === 'us';
/** The federal act and its courts, which the maps of the wider world have not. */
const hasSherman = (state: Pick<RailGameState, 'scenarioId'>): boolean => hasTrustLaw(state) && !isWorldMap(state.scenarioId);
/** Who sues for a state. */
export const prosecutor = (state: Pick<RailGameState, 'scenarioId'>): string => (isWorldMap(state.scenarioId) ? 'public prosecutor' : 'attorney general');

const monthNo = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Companies of one trade under one set of trustees. */
export interface WorksTrust {
  id: number;
  kind: WorksKind;
  name: string;
  /** Who leads it: a baron, you, or a company's men by its number. */
  by: string;
  cos: number[];
  since: number;
  share: number;
  /** What it adds to the price, 0.1 for a tenth. */
  lift: number;
  heat: number;
  named?: boolean;
  rest?: number;
}

export interface TrustSuit {
  id: number;
  /** The state that sues, or Congress for the United States. */
  body: string;
  who: string;
  what: 'roads' | 'pool' | 'trade';
  /** The pool or the trust. */
  target?: string;
  left: number;
  /** The case against, -1 to 1, before counsel and evidence. */
  strength: number;
  counsel?: boolean;
  evidence?: boolean;
}

export interface Holder { who: string; pool?: Pool; share: number; roads: string[]; gross: number }

/** Every man and pool with roads in a state, by the part of its traffic they carry, largest first. */
export function holdersIn(state: RailGameState, body: string, all = traffic(state)): Holder[] {
  const rows = all[body];
  if (!rows) return [];
  const total = rows.reduce((a, r) => a + r.gross, 0);
  if (total <= 0) return [];
  const out = new Map<string, Holder>();
  const add = (who: string, r: { road: string; gross: number }, pool?: Pool) => {
    const h = out.get(who) ?? { who, share: 0, roads: [], gross: 0, ...(pool ? { pool } : {}) };
    h.gross += r.gross;
    h.share = h.gross / total;
    h.roads.push(r.road);
    out.set(who, h);
  };
  for (const r of rows) {
    const c = state.companies[r.road]!;
    // An independent board answers for its own road and no other.
    add(c.controller === BOARD ? `board:${r.road}` : c.controller, r);
    const p = poolOf(state, r.road);
    if (p) add(p.id, r, p);
  }
  for (const h of out.values()) h.roads.sort((a, b) => rows.find((r) => r.road === b)!.gross - rows.find((r) => r.road === a)!.gross);
  return [...out.values()].sort((a, b) => b.share - a.share);
}

type Traffic = Record<string, { road: string; gross: number }[]>;

/** A year's receipts of every road, laid out over the states by its miles in each. */
export function traffic(state: RailGameState): Traffic {
  const out: Traffic = {};
  for (const [id, c] of Object.entries(state.companies)) {
    const gross = trailing(c.results).gross;
    if (gross <= 0) continue;
    const at = roadStates(state, id).map((st) => [st, milesInState(state, id, st)] as const);
    const miles = at.reduce((a, [, m]) => a + m, 0);
    if (!miles) continue;
    for (const [st, m] of at) if (LEGISLATURES[st]) (out[st] ??= []).push({ road: id, gross: (gross * m) / miles });
  }
  return out;
}

/** The largest combination in a state: one man's two roads or more, or a pool. One road alone has combined with nobody, and what a government runs is nobody's monopoly. */
export function combinationIn(state: RailGameState, body: string, all?: Traffic): Holder | undefined {
  return holdersIn(state, body, all).find((h) => h.roads.length > 1 && h.who !== CROWN);
}

/** What a combination charges against the ordinary tariff, 1 for the same. */
export function chargeOf(state: RailGameState, h: Pick<Holder, 'roads'>): number {
  return h.roads.reduce((a, id) => a + relativeRate(state, id), 0) / Math.max(1, h.roads.length);
}

/** Where the outcry against a share of the trade settles: more where it charges more. */
export function outcryAt(share: number, charge: number): number {
  return clamp((share - TALK) * 1.6 * clamp(1 + (charge - 1) * 4, 0.4, 1.8));
}

export function shareWord(share: number): string {
  if (share >= MONOPOLY) return 'a monopoly';
  return share >= 0.4 ? 'strong' : 'open';
}

export function outcryWord(heat: number): string {
  if (heat >= 0.6) return 'loud';
  if (heat >= NAMED) return 'growing';
  return heat >= 0.1 ? 'low' : 'slight';
}

/** A pool or a holding company is not a man. */
const him = (state: RailGameState, who: string, he: 'he' | 'him'): string => (who.startsWith('pool') || firm(state, who) ? 'it' : he);
const firm = (state: RailGameState, who: string): boolean => !!worldOf(state).scenario.barons.find((b) => b.id === who)?.firm;

/** Whose combination it is, in words. */
export function combinerName(state: RailGameState, who: string): string {
  if (who === PLAYER) return 'you';
  if (who === CROWN) return 'the state';
  if (who.startsWith('pool')) return 'the pool';
  if (who.startsWith('board:')) return `the ${worldOf(state).network.railroads.get(who.slice(6))?.short ?? 'road'}`;
  if (who.startsWith('co:')) return companyNamed(state, Number(who.slice(3)))?.name.replace(/^The /, 'the ') ?? 'the company';
  return worldOf(state).scenario.barons.find((b) => b.id === who)?.name ?? 'a syndicate';
}

const companyNamed = (state: RailGameState, id: number): IndustryCo | undefined => [...companiesOf(state), ...otherCosOf(state)].find((c) => c.id === id);
const roadName = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

// ---- The trades -------------------------------------------------------------

export interface TradeHolder { who: string; share: number; cos: number[] }

/** Who runs a company: you, a baron, or its own men. */
const runs = (state: RailGameState, co: IndustryCo): string => (companiesOf(state).includes(co) ? PLAYER : co.baron ?? `co:${co.id}`);

/** Every company with works in a trade, and what part of the trade it turns out. */
export function tradeOf(state: RailGameState, kind: WorksKind): { works: number; cos: { co: IndustryCo; who: string; share: number }[] } {
  const books = [...companiesOf(state), ...otherCosOf(state)];
  const mine = (state.industries ?? []).filter((w) => w.kind === kind && w.building <= 0);
  const theirs = (state.rivalWorks ?? []).filter((w) => w.kind === kind && w.building <= 0).map(asWorks);
  const all = [...mine, ...theirs];
  // A strike stops a works, but not its place in the trade.
  const size = (list: typeof all) => list.reduce((a, w) => a + capacityOf({ ...w, strike: 0 }), 0);
  const total = size(all);
  if (total <= 0) return { works: all.length, cos: [] };
  return {
    works: all.length,
    cos: books.map((co) => ({ co, who: runs(state, co), share: size(worksIn(state, co.id).filter((w) => w.kind === kind && w.building <= 0)) / total })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share),
  };
}

export const trustIn = (state: Pick<RailGameState, 'trusts'>, kind: WorksKind): WorksTrust | undefined => state.trusts?.find((t) => t.kind === kind);

/** What a trust with this part of a trade adds to the price. */
export const liftAt = (share: number): number => TRUST_LIFT * clamp((share - TRUST_LEAD) / (1 - TRUST_LEAD));

/** The trades you have works in, where there are enough works to combine, or a trust. */
export function tradesFor(state: RailGameState): WorksKind[] {
  if (!hasBlocs(state)) return [];
  return trades(state).filter((k) => trustIn(state, k) || (tradeOf(state, k).works >= TRADE_FEWEST && tradeOf(state, k).cos.some((x) => x.who === PLAYER)));
}

/** Whether another company would follow a leader into a trust. A baron with his own plans may not. */
function follows(state: RailGameState, kind: WorksKind, x: { co: IndustryCo; who: string; share: number }, lead: number): boolean {
  if (x.who === PLAYER) return false;
  const mind = new Rng(((state.seed ?? 0) ^ Math.imul(x.co.id + 1, 2654435761) ^ Math.imul(WORKS_KINDS.indexOf(kind) + 1, 1597334677)) >>> 0).next();
  return mind < 0.45 + lead * 0.6 - (x.share > lead ? 0.5 : 0);
}

export const trustCost = (state: Pick<RailGameState, 'priceDrift'>): number => priced(state, 20_000);

export type TrustMove = 'form' | 'join' | 'leave';

export function trustProblem(state: RailGameState, kind: WorksKind, move: TrustMove): string | null {
  if (!hasBlocs(state) || !WORKS_SPECS[kind] || !combines(state, kind)) return 'Not here.';
  if (state.finished) return 'The game is over.';
  const t = trustIn(state, kind);
  const trade = tradeOf(state, kind);
  const mine = trade.cos.filter((x) => x.who === PLAYER);
  if (!mine.length) return 'You have no works in the trade.';
  if (move === 'leave') return t && mine.some((x) => t.cos.includes(x.co.id)) ? null : 'You are not in it.';
  if (move === 'join') return !t ? `There is no ${trustWord(state).toLowerCase()} in the trade.` : mine.every((x) => t.cos.includes(x.co.id)) ? 'You are in it.' : null;
  if (t) return `The trade has a ${trustWord(state).toLowerCase()} already.`;
  if (trade.works < TRADE_FEWEST) return 'There are too few works to combine.';
  const lead = mine.reduce((a, x) => a + x.share, 0);
  if (lead < TRUST_LEAD) return `Nobody will follow you until you turn out ${Math.round(TRUST_LEAD * 100)}% of the trade.`;
  if (!trade.cos.some((x) => follows(state, kind, x, lead)) && mine.length < 2) return 'None of the others will come in.';
  if (state.cash < trustCost(state)) return 'You do not have the cash.';
  return null;
}

function openTrust(state: RailGameState, kind: WorksKind, by: string, cos: number[]): WorksTrust {
  const id = state.nextId++;
  const share = tradeOf(state, kind).cos.filter((x) => cos.includes(x.co.id)).reduce((a, x) => a + x.share, 0);
  const t: WorksTrust = { id, kind, name: `${WORKS_SPECS[kind].label.replace(/\b[a-z]/g, (c) => c.toUpperCase())} ${trustWord(state)}`, by, cos, since: monthNo(state), share, lift: liftAt(share), heat: 0 };
  (state.trusts ??= []).push(t);
  return t;
}

/** Form, join or leave a trust with all your companies in a trade. Mutates the state; the caller checks trustProblem. */
export function moveTrust(state: RailGameState, kind: WorksKind, move: TrustMove, news: RailNews[]): void {
  const trade = tradeOf(state, kind);
  const mine = trade.cos.filter((x) => x.who === PLAYER);
  const ids = mine.map((x) => x.co.id);
  if (move === 'form') {
    state.cash -= trustCost(state);
    const lead = mine.reduce((a, x) => a + x.share, 0);
    const others = trade.cos.filter((x) => follows(state, kind, x, lead));
    const t = openTrust(state, kind, PLAYER, [...ids, ...others.map((x) => x.co.id)]);
    state.notoriety = Math.min(100, state.notoriety + 3);
    news.push({ kind: 'report', tab: 'industry', text: `You form the ${t.name}. ${others.length ? `${cap(listed(others.map((x) => x.co.name.replace(/^The /, 'the '))))} put${others.length === 1 ? 's' : ''} ${others.length === 1 ? 'its' : 'their'} ${trustWord(state) === 'Cartel' ? 'name to your price list' : 'shares in the hands of your trustees'}` : 'Only your own companies are in it'}, and between them they turn out ${pct(t.share)} of the trade.${t.lift >= 0.005 ? ` Prices go up ${pct(t.lift)}.` : ''}` });
    return;
  }
  const t = trustIn(state, kind)!;
  t.cos = move === 'join' ? [...new Set([...t.cos, ...ids])] : t.cos.filter((id) => !ids.includes(id));
  news.push({ kind: 'report', tab: 'industry', text: move === 'join' ? `Your companies go into the ${t.name}.` : `You take your companies out of the ${t.name}.` });
  settleTrust(state, t, news);
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const listed = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

function dropTrust(state: RailGameState, t: WorksTrust): void {
  state.trusts = state.trusts!.filter((x) => x !== t);
  if (!state.trusts.length) delete state.trusts;
  dropSuits(state, (s) => s.what === 'trade' && s.target === String(t.id));
}

/** Count a trust's part of the trade again, and wind it up if it no longer holds one. */
function settleTrust(state: RailGameState, t: WorksTrust, news: RailNews[]): boolean {
  const cos = tradeOf(state, t.kind).cos.filter((x) => t.cos.includes(x.co.id));
  t.cos = cos.map((x) => x.co.id);
  t.share = cos.reduce((a, x) => a + x.share, 0);
  t.lift = liftAt(t.share);
  if (cos.length && !cos.some((x) => x.who === t.by)) t.by = cos[0]!.who;
  if (t.share >= TRUST_LEAD) return true;
  dropTrust(state, t);
  news.push({ kind: 'report', tab: 'industry', text: `The ${t.name} breaks up. Too much of the trade is outside it to hold a price.` });
  return false;
}

// ---- Pools ------------------------------------------------------------------

/** The roads that would come into a pool with one of yours, and those that would not. */
export function poolAnswers(state: RailGameState, road: string): { yes: string[]; no: string[] } {
  const { scenario } = worldOf(state);
  const out = { yes: [] as string[], no: [] as string[] };
  for (const k of competitors(state, road)) {
    const c = state.companies[k.id]!;
    if (c.controller === PLAYER || poolOf(state, k.id) || c.receivership > 0) continue;
    // A road that is being hurt is readier to talk.
    const aims = scenario.barons.find((b) => b.id === c.controller)?.aims;
    const sore = relativeRate(state, k.id) < 0.95 || (c.warMonths ?? 0) > 0 ? 0.2 : 0;
    const mind = new Rng(((state.seed ?? 0) ^ hashOf(k.id) ^ Math.imul(state.year, 2246822519)) >>> 0).next();
    (mind < (aims?.pooling ?? 0.6) + sore ? out.yes : out.no).push(k.id);
  }
  out.yes = out.yes.slice(0, 3);
  return out;
}

const hashOf = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

export function proposePoolProblem(state: RailGameState, road: string): string | null {
  if (!hasBlocs(state)) return 'Not here.';
  if (state.finished) return 'The game is over.';
  if (state.companies[road]?.controller !== PLAYER) return 'You do not run that road.';
  if (state.federal?.passed.includes('interstate')) return 'The law forbids pools.';
  if (poolOf(state, road)) return 'It is in a pool already.';
  if (monthNo(state) - (state.poolAsked?.[road] ?? -99) < 12) return 'You asked them this year.';
  if (!competitors(state, road).length) return 'No road competes with it.';
  return null;
}

/** Ask the roads that compete with yours to hold their rates together. Mutates the state; the caller checks proposePoolProblem. */
export function proposePool(state: RailGameState, road: string, news: RailNews[]): void {
  (state.poolAsked ??= {})[road] = monthNo(state);
  const { yes } = poolAnswers(state, road);
  if (!yes.length) {
    news.push({ kind: 'pool', railroad: road, text: `You ask the roads that compete with your ${roadName(state, road)} to hold their rates together. None of them will.` });
    return;
  }
  const members = [road, ...yes];
  for (const m of members) state.companies[m]!.rateIndex = lawfulStandard(state, m);
  state.pools.push({ id: `pool${state.nextId++}`, members, invited: [], formed: { year: state.year, month: state.month } });
  news.push({ kind: 'pool', railroad: road, text: `${cap(listed(yes.map((id) => `the ${roadName(state, id)}`)))} agree${yes.length === 1 ? 's' : ''} to a pool with your ${roadName(state, road)}. Rates go back to the standard tariff.` });
}

// ---- The holding company ------------------------------------------------------

export const shieldCost = (state: Pick<RailGameState, 'priceDrift'>): number => priced(state, 60_000);
export const shielded = (state: Pick<RailGameState, 'shields'>, who: string): boolean => state.shields?.[who] !== undefined;
/** The house that charters holding companies: Pennsylvania by special act after the war, where it is on the map, and New Jersey for anyone from 1888. */
export function shieldState(state: Pick<RailGameState, 'year' | 'scenarioId'>): string | undefined {
  if (!hasSherman(state)) return undefined;
  if (state.year >= 1888) return 'New Jersey';
  return state.year >= 1865 && LEGISLATURES.Pennsylvania ? 'Pennsylvania' : undefined;
}

export function shieldProblem(state: RailGameState): string | null {
  if (!hasBlocs(state)) return 'Not here.';
  if (state.finished) return 'The game is over.';
  if (shielded(state, PLAYER)) return 'You have one.';
  if (Object.values(state.companies).filter((c) => c.controller === PLAYER).length < 2) return 'You need two roads to put in it.';
  const st = shieldState(state);
  if (!st) return 'No house charters such a company yet.';
  if (state.year < 1888 && effectiveMood(state, st) < 0.1 && influence(state, st) < 0.4) return `You need more friends in ${theHouse(st)}.`;
  if (state.cash < shieldCost(state)) return 'You do not have the cash.';
  return null;
}

/** Charter a company to hold the shares of your roads. Mutates the state; the caller checks shieldProblem. */
export function takeShield(state: RailGameState, news: RailNews[]): void {
  state.cash -= shieldCost(state);
  (state.shields ??= {})[PLAYER] = monthNo(state);
  news.push({ kind: 'politics', text: `${cap(theHouse(shieldState(state)!))} charters a company for you that may hold the shares of any other. It builds nothing and runs no trains. Your roads go into it, and an attorney general in another state must sue a company he cannot find.` });
}

// ---- The law ------------------------------------------------------------------

/** From Mr. Cardwell's committee of 1853, Parliament looked hard at an amalgamation. */
const AMALGAMATION_FROM = 1853;
const compete = (state: RailGameState, a: string, b: string) => competitors(state, a).some((k) => k.id === b) || competitors(state, b).some((k) => k.id === a);

/** Joining two roads that run against each other, where a state forbids it. Null when nothing stops it. */
export function joiningBarred(state: RailGameState, a: string, b: string): string | null {
  if (nationOf(state.scenarioId) === 'gb') {
    if (state.year < AMALGAMATION_FROM) return null;
    const at = roadStates(state, a).find((s) => (outcryIn(state, s)?.heat ?? 0) >= NAMED && milesInState(state, b, s) > 0);
    return at && compete(state, a, b) ? `Parliament will not join lines that compete while there is an outcry in ${at}.` : null;
  }
  if (!state.stateLaws || !hasBlocs(state)) return null;
  const st = roadStates(state, a).find((s) => LEGISLATURES[s] && (hasLaw(state, s, 'rivalRoads') || hasLaw(state, s, 'antiTrust')) && milesInState(state, b, s) > 0);
  if (!st) return null;
  return compete(state, a, b) ? `${st} forbids joining roads that compete.` : null;
}

/** How ready the federal courts are to act on the Sherman Act, by what is before them: odds a month of a suit, and the lean of the bench. */
export function shermanReach(state: Pick<RailGameState, 'year' | 'month'>, what: TrustSuit['what']): { odds: number; bench: number } {
  const now = monthNo(state);
  if (now < SHERMAN) return { odds: 0, bench: 0 };
  const y = state.year;
  // The sugar case of 1895 left the works trusts alone, the Trans-Missouri case of 1897 caught the pools, and Northern Securities in 1904 the holding companies.
  if (what === 'pool') return y < 1897 ? { odds: 1 / 240, bench: -0.4 } : { odds: 1 / 30, bench: 0.6 };
  if (what === 'trade') return y < 1899 ? { odds: 1 / 300, bench: -0.6 } : y < 1902 ? { odds: 1 / 120, bench: -0.1 } : { odds: 1 / 40, bench: 0.2 };
  return y < 1902 ? { odds: 1 / 300, bench: -0.5 } : { odds: 1 / 40, bench: 0.3 };
}

/** Whether the federal courts have learned to reach a holding company. */
const pierced = (state: Pick<RailGameState, 'year'>, body: string) => body === CONGRESS && state.year >= 1902;

/** The case as it stands, with everything done on either side: odds that the court finds against the combination. */
export function suitOdds(state: RailGameState, s: TrustSuit): number {
  let x = s.strength;
  if (shielded(state, s.who) && s.what === 'roads') x += pierced(state, s.body) ? SHIELD * 0.6 : -SHIELD;
  if (s.evidence) x += EVIDENCE;
  if (yours(state, s)) {
    if (s.counsel) x -= 0.2 + 0.3 * (1 - counselFactor(state)) + attorneyDefence(state) * 0.3;
    if ((state.judges?.[s.body] ?? 0) > 0) x -= 0.5;
  }
  return clamp(0.4 + x * 0.5, 0.03, 0.95);
}

export type SuitMove = 'counsel' | 'settle' | 'evidence';

export const suitMoveCost = (state: Pick<RailGameState, 'priceDrift'>, move: SuitMove): number => (move === 'settle' ? 0 : priced(state, move === 'counsel' ? 25_000 : 15_000));

/** Whether a suit is against you, or a pool or trust you are in. */
export function yours(state: RailGameState, s: TrustSuit): boolean {
  if (s.who === PLAYER) return true;
  if (s.what === 'pool') return !!state.pools.find((p) => p.id === s.target)?.members.some((id) => state.companies[id]?.controller === PLAYER);
  return s.what === 'trade' && !!state.trusts?.find((t) => String(t.id) === s.target)?.cos.some((id) => companiesOf(state).some((c) => c.id === id));
}

export function suitMoveProblem(state: RailGameState, id: number, move: SuitMove): string | null {
  if (state.finished) return 'The game is over.';
  const s = state.trustSuits?.find((x) => x.id === id);
  if (!s) return 'The suit is over.';
  if (move === 'evidence') {
    if (yours(state, s)) return 'The suit is against you.';
    if (s.evidence) return 'He has your papers already.';
  } else {
    if (!yours(state, s) || (move === 'settle' && s.who !== PLAYER)) return 'The suit is not yours to answer.';
    if (move === 'settle' && s.what !== 'roads') return 'There is no road to give up.';
    if (move === 'counsel' && s.counsel) return 'Your counsel is in court.';
  }
  return state.cash < suitMoveCost(state, move) ? 'You do not have the cash.' : null;
}

/** Answer a suit, or help one along. Mutates the state; the caller checks suitMoveProblem. */
export function moveSuit(state: RailGameState, id: number, move: SuitMove, news: RailNews[]): void {
  const s = state.trustSuits!.find((x) => x.id === id)!;
  state.cash -= suitMoveCost(state, move);
  if (move === 'counsel') {
    s.counsel = true;
    news.push({ kind: 'politics', text: `The best counsel in the country appears for you in ${courtOf(s.body)}, and asks for time.` });
  } else if (move === 'evidence') {
    s.evidence = true;
    news.push({ kind: 'politics', text: `The ${prosecutor(state)} receives a box of contracts and letters about ${ofWhom(state, s)}, with no name on it.` });
  } else {
    dropSuits(state, (x) => x === s);
    breakUp(state, s, news, true);
  }
}

const courtOf = (body: string) => (body === CONGRESS ? 'the federal court' : `the ${body} supreme court`);

function ofWhom(state: RailGameState, s: TrustSuit): string {
  if (s.what === 'trade') return `the ${state.trusts?.find((t) => String(t.id) === s.target)?.name ?? 'trust'}`;
  if (s.what === 'pool') return `the pool of ${listed((state.pools.find((p) => p.id === s.target)?.members ?? []).map((id) => `the ${roadName(state, id)}`))}`;
  return s.who === PLAYER ? 'your roads' : `${combinerName(state, s.who)}'s roads`;
}

export const suitTitle = ofWhom;

function dropSuits(state: RailGameState, which: (s: TrustSuit) => boolean): void {
  if (!state.trustSuits) return;
  state.trustSuits = state.trustSuits.filter((s) => !which(s));
  if (!state.trustSuits.length) delete state.trustSuits;
}

/** The road a man would lose: the court takes the largest after his own first, and a man who settles gives up the smallest. */
export function roadAtStake(state: RailGameState, s: Pick<TrustSuit, 'body' | 'who'>, settling = false): string | undefined {
  const roads = s.body === CONGRESS
    ? Object.entries(state.companies).filter(([, c]) => c.controller === s.who).map(([id, c]) => [id, trailing(c.results).gross] as const).sort((a, b) => b[1] - a[1]).map(([id]) => id)
    : holdersIn(state, s.body).find((h) => h.who === s.who)?.roads ?? [];
  // A leased line or one in a receiver's hands is not his to give up.
  const free = roads.filter((id) => !state.companies[id]!.lease && !state.companies[id]!.receivership);
  if (free.length < 2) return undefined;
  return settling ? free.at(-1) : free[1];
}

/** A combination is broken: a road goes back to its board, a pool or a trust is dissolved. Mutates the state. */
function breakUp(state: RailGameState, s: TrustSuit, news: RailNews[], settled = false): void {
  const court = cap(courtOf(s.body));
  const rest = monthNo(state) + REST_MONTHS;
  const calm = (o?: { heat: number; rest?: number; named?: boolean }) => {
    if (!o) return;
    o.heat *= 0.3;
    o.rest = rest;
    delete o.named;
  };
  if (s.what === 'pool') {
    const p = state.pools.find((x) => x.id === s.target);
    if (!p) return;
    const text = `${court} finds against ${ofWhom(state, s)} and dissolves it. Its members may charge what they please, and may not agree on it.`;
    state.pools = state.pools.filter((x) => x !== p);
    for (const id of p.members) if (state.companies[id]) state.companies[id]!.warMonths = 0;
    if (s.body !== CONGRESS) calm(state.outcries?.[s.body]);
    news.push({ ...(yours(state, s) || p.members.some((id) => state.companies[id]?.controller === PLAYER) ? { pop: 'verdict' as const } : {}), kind: 'pool', text });
    return;
  }
  if (s.what === 'trade') {
    const t = state.trusts?.find((x) => String(x.id) === s.target);
    if (!t) return;
    const mine = yours(state, s);
    dropTrust(state, t);
    news.push({ ...(mine ? { pop: 'verdict' as const } : {}), kind: 'report', tab: 'industry', text: `${court} finds the ${t.name} a combination against trade and dissolves it. Each company has its own shares back, and must find its own price.` });
    return;
  }
  const road = roadAtStake(state, s, settled);
  if (!road) return;
  const c = state.companies[road]!;
  c.controller = BOARD;
  c.directors = 0;
  (state.parted ??= {})[road] = { who: s.who, until: monthNo(state) + PARTED_MONTHS };
  if (s.body !== CONGRESS) calm(state.outcries?.[s.body]);
  const you = s.who === PLAYER;
  if (you && !settled) state.notoriety = Math.min(100, state.notoriety + 4);
  const years = PARTED_MONTHS / 12;
  news.push({
    ...(you ? { pop: 'verdict' as const } : {}), kind: 'control', railroad: road,
    text: settled
      ? `You settle with the ${prosecutor(state)} of ${s.body === CONGRESS ? 'the United States' : s.body}. The ${roadName(state, road)} goes back to its own board, and you stay out of its chair for ${years} years. Your shares are still yours.`
      : `${court} finds that ${you ? 'you hold' : `${combinerName(state, s.who)} holds`} roads that ought to compete, and orders ${you ? 'you' : him(state, s.who, 'him')} out of the ${roadName(state, road)}. Its own board takes the chair, and ${you ? 'you' : him(state, s.who, 'he')} may not have it back for ${years} years.${you ? ' Your shares are still yours.' : ''}`,
  });
}

function sue(state: RailGameState, body: string, who: string, what: TrustSuit['what'], strength: number, target: string | undefined, news: RailNews[]): void {
  const s: TrustSuit = { id: state.nextId++, body, who, what, left: SUIT_MONTHS, strength: clamp(strength, -1, 1), ...(target ? { target } : {}) };
  (state.trustSuits ??= []).push(s);
  const mine = yours(state, s);
  news.push({
    ...(mine ? { pop: 'inquiry' as const, reasons: [what === 'trade' ? 'One price for the whole trade' : 'Most of the traffic in one hand', what === 'roads' ? 'A road you may be made to give up' : 'An agreement the law forbids'] } : {}), kind: 'politics',
    text: `The ${prosecutor(state)} of ${body === CONGRESS ? 'the United States sues' : `${body} sues`} to break up ${ofWhom(state, s)}. The court will hear it in ${SUIT_MONTHS} months.`,
  });
}

/** Odds a month that an attorney general sues where he has a law. A man with friends in the house is left alone longer. */
export function suitOddsMonthly(state: RailGameState, body: string, o: Outcry): number {
  const friend = o.who === PLAYER ? clamp((effectiveMood(state, body) + influence(state, body) * 0.5) * 0.8, 0, 0.85) : shielded(state, o.who) ? 0.5 : 0.3;
  return 0.05 * o.heat * (1 - friend);
}

/** Bring an answer to a monopoly before a house: the law that fits the year. */
export const lawFor = (state: Pick<RailGameState, 'year'>): 'rivalRoads' | 'antiTrust' => (state.year >= TRUST_LAW_FROM ? 'antiTrust' : 'rivalRoads');

/** A month of the outcry, the laws and the suits. Rolls its own dice. Mutates the state. */
export function monopoliesMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasBlocs(state) || !state.legislatures) return;
  const now = monthNo(state);
  const rng = new Rng(((state.seed ?? 0) ^ Math.imul(now, 3141592653)) >>> 0);
  for (const [road, p] of Object.entries(state.parted ?? {})) if (now >= p.until || !state.companies[road]) delete state.parted![road];
  if (state.parted && !Object.keys(state.parted).length) delete state.parted;

  // The suits before the courts.
  for (const s of [...(state.trustSuits ?? [])]) {
    const gone = s.what === 'pool' ? !state.pools.some((p) => p.id === s.target) : s.what === 'trade' ? !state.trusts?.some((t) => String(t.id) === s.target) : !roadAtStake(state, s);
    if (gone) {
      dropSuits(state, (x) => x === s);
      news.push({ kind: 'politics', text: `The ${prosecutor(state)} drops his suit in ${courtOf(s.body)}${s.what === 'roads' ? ` against ${combinerName(state, s.who)}` : ''}. There is no longer anything to break up.` });
      continue;
    }
    s.left -= 1;
    if (s.left > 0) continue;
    dropSuits(state, (x) => x === s);
    const mine = yours(state, s);
    if (rng.chance(suitOdds(state, s))) breakUp(state, s, news);
    else {
      const o = s.body !== CONGRESS ? state.outcries?.[s.body] : undefined;
      if (o) o.rest = now + REST_MONTHS / 2;
      const t = state.trusts?.find((x) => String(x.id) === s.target);
      if (t) t.rest = now + REST_MONTHS / 2;
      news.push({ ...(mine ? { pop: 'verdict' as const } : {}), kind: 'politics', text: `${cap(courtOf(s.body))} throws out the suit against ${ofWhom(state, s)}. ${s.what === 'trade' ? 'Making a thing, the judges say, is not the same as trading in it.' : 'The judges cannot find where the law says how large is too large.'}` });
    }
  }

  // Who holds what, and what people say of it.
  const all = traffic(state);
  for (const body of Object.keys(LEGISLATURES)) {
    // Canada has one great road, and no attorney general who sues it.
    if (body === CONGRESS || body === 'Canada') continue;
    const h = combinationIn(state, body, all);
    let o = state.outcries?.[body];
    const mark = h ? outcryAt(h.share, chargeOf(state, h)) : 0;
    if (!o && mark < 0.02) continue;
    o ??= (state.outcries ??= {})[body] = { who: h!.who, share: h!.share, heat: 0 };
    if (h && o.who !== h.who) {
      // New hands on the same roads, and the talk starts over.
      o.who = h.who;
      o.heat *= 0.5;
      delete o.named;
    }
    o.share = Math.round((h?.share ?? 0) * 1000) / 1000;
    const quiet = (o.rest ?? 0) > now;
    if (!quiet) delete o.rest;
    o.heat = Math.round((o.heat + ((quiet ? mark * 0.3 : mark) - o.heat) * OUTCRY_PACE) * 10000) / 10000;
    if (o.heat < 0.01 && mark < 0.02 && !o.rest) {
      delete state.outcries![body];
      continue;
    }
    if (o.heat < NAMED * 0.7) delete o.named;
    if (o.heat < NAMED || o.share < MONOPOLY || quiet) continue;
    const who = combinerName(state, o.who);
    if (!o.named) {
      o.named = true;
      const mine = outcryAgainst(state, body, PLAYER) > 0;
      news.push({ kind: 'politics', text: `The ${body} papers call it a monopoly. ${cap(who)} carr${o.who === PLAYER ? 'y' : 'ies'} ${pct(o.share)} of the freight there${mine ? ', and every shipper with a grievance has your name' : ', and the shippers want to know who will stand up to him'.replace('him', him(state, o.who, 'him'))}.` });
    }
    if (!hasTrustLaw(state)) continue;
    const law = lawFor(state);
    const covered = hasLaw(state, body, 'antiTrust') || (hasLaw(state, body, 'rivalRoads') && !o.who.startsWith('pool'));
    if (!covered) {
      // The older law does not reach a pool, and is not passed twice.
      if (!hasLaw(state, body, law) && rng.chance(o.heat * LAW_ODDS)) bringCombineBill(state, body, law, news);
      continue;
    }
    if (state.trustSuits?.some((s) => s.body === body) || !rng.chance(suitOddsMonthly(state, body, o))) continue;
    const pool = o.who.startsWith('pool');
    sue(state, body, o.who, pool ? 'pool' : 'roads', o.heat * 0.6 - effectiveMood(state, body) * 0.3, pool ? o.who : undefined, news);
  }
  for (const body of Object.keys(state.outcries ?? {})) if (!LEGISLATURES[body]) delete state.outcries![body];
  if (state.outcries && !Object.keys(state.outcries).length) delete state.outcries;

  trustsMonth(state, rng, now, news);
  shermanMonth(state, rng, news);

  // A baron with a law at his heels looks for a charter to hide behind.
  for (const [body, o] of Object.entries(state.outcries ?? {})) {
    if (o.who === PLAYER || o.who.startsWith('pool') || shielded(state, o.who) || firm(state, o.who) || !shieldState(state) || !hasLaw(state, body, 'rivalRoads') || (state.baronCash[o.who] ?? 0) < shieldCost(state) * 4 || !rng.chance(1 / 30)) continue;
    state.baronCash[o.who]! -= shieldCost(state);
    (state.shields ??= {})[o.who] = now;
    news.push({ kind: 'politics', text: `${combinerName(state, o.who)} puts his roads into a holding company chartered in ${shieldState(state)}. The attorney general of ${body} will find it harder to sue him.` });
  }
}

function trustsMonth(state: RailGameState, rng: Rng, now: number, news: RailNews[]): void {
  for (const t of [...(state.trusts ?? [])]) {
    if (!settleTrust(state, t, news)) continue;
    if ((t.rest ?? 0) <= now) delete t.rest;
    t.heat = Math.round((t.heat + (outcryAt(t.share, 1 + t.lift) * (t.rest ? 0.3 : 1) - t.heat) * OUTCRY_PACE) * 10000) / 10000;
    if (t.heat >= NAMED && !t.named) {
      t.named = true;
      news.push({ kind: 'politics', text: `${nationOf(state.scenarioId) === 'us' ? `The papers have a new word for the ${t.name}, with a drawing of an octopus.` : `The papers ask who gave the ${t.name} leave to set a price.`} It turns out ${pct(t.share)} of the trade, and prices are up ${pct(t.lift)}.` });
    }
    // Agreements wear thin, and thinnest in hard times.
    const other = t.cos.map((id) => companyNamed(state, id)).filter((c): c is IndustryCo => !!c && runs(state, c) !== PLAYER && runs(state, c) !== t.by);
    if (other.length && rng.chance(state.creditCrunch > 0 ? 1 / 40 : 1 / 100)) {
      const c = other[Math.floor(rng.next() * other.length)]!;
      t.cos = t.cos.filter((id) => id !== c.id);
      news.push({ kind: 'report', tab: 'industry', text: `${cap(c.name)} leaves the ${t.name} and cuts its price.` });
      if (!settleTrust(state, t, news)) continue;
    }
    if (!hasTrustLaw(state)) continue;
    // A state with a trust law sues where the trust has its works.
    const at = t.named && !t.rest && !state.trustSuits?.some((s) => s.target === String(t.id)) ? homeOf(state, t) : undefined;
    if (at && hasLaw(state, at, 'antiTrust') && rng.chance(0.04 * t.heat)) sue(state, at, t.by, 'trade', t.heat * 0.5 - effectiveMood(state, at) * 0.3, String(t.id), news);
    else if (at && state.year >= TRUST_LAW_FROM && !hasLaw(state, at, 'antiTrust') && rng.chance(t.heat * LAW_ODDS)) bringCombineBill(state, at, 'antiTrust', news);
  }
  // Other men combine too.
  if (state.year < COMBINE_FROM[nationOf(state.scenarioId)] || !rng.chance(1 / 36)) return;
  const open = trades(state).filter((k) => !trustIn(state, k));
  const k = open[Math.floor(rng.next() * open.length)];
  if (!k) return;
  const trade = tradeOf(state, k);
  const by = new Map<string, number>();
  for (const x of trade.cos) by.set(x.who, (by.get(x.who) ?? 0) + x.share);
  const lead = [...by].sort((a, b) => b[1] - a[1])[0];
  if (!lead || lead[0] === PLAYER || lead[1] < TRUST_LEAD || trade.works < TRADE_FEWEST) return;
  const cos = trade.cos.filter((x) => x.who === lead[0] || follows(state, k, x, lead[1]));
  if (cos.length < 2) return;
  const t = openTrust(state, k, lead[0], cos.map((x) => x.co.id));
  const asked = trade.cos.some((x) => x.who === PLAYER);
  news.push({ kind: 'report', tab: 'industry', text: `${cap(combinerName(state, lead[0]))} forms the ${t.name}, with ${pct(t.share)} of the trade in it. Prices go up ${pct(t.lift)}.${asked ? ' There is a chair at the table for you, under Politics.' : ''}` });
}

/** The state where most of a trust's works stand. */
function homeOf(state: RailGameState, t: WorksTrust): string | undefined {
  const { network } = worldOf(state);
  const by: Record<string, number> = {};
  for (const id of t.cos) for (const w of worksIn(state, id)) if (w.kind === t.kind) {
    const st = network.cities.get(w.city)?.state ?? '';
    if (LEGISLATURES[st]) by[st] = (by[st] ?? 0) + w.invested;
  }
  return Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** The attorney general of the United States, who has an act and little idea what to do with it. */
function shermanMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  if (!hasSherman(state) || monthNo(state) < SHERMAN || state.trustSuits?.some((s) => s.body === CONGRESS)) return;
  const trust = [...(state.trusts ?? [])].filter((t) => t.named && !t.rest).sort((a, b) => b.heat - a.heat)[0];
  const [, o] = Object.entries(state.outcries ?? {}).filter(([, x]) => x.named && !x.rest).sort((a, b) => b[1].heat - a[1].heat)[0] ?? [];
  const pool = o?.who.startsWith('pool') ?? false;
  const cases = [
    ...(trust ? [{ what: 'trade' as const, who: trust.by, target: String(trust.id), heat: trust.heat }] : []),
    ...(o ? [{ what: pool ? 'pool' as const : 'roads' as const, who: o.who, target: pool ? o.who : undefined, heat: o.heat }] : []),
  ];
  for (const c of cases) {
    const { odds, bench } = shermanReach(state, c.what);
    if (!rng.chance(odds * (0.5 + c.heat))) continue;
    if (c.what === 'roads' && !roadAtStake(state, { body: CONGRESS, who: c.who })) continue;
    sue(state, CONGRESS, c.who, c.what, bench + c.heat * 0.2, c.target, news);
    return;
  }
}
