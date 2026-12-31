import type { BondIssue } from './banks';
import { PLAYER, noteLoot } from './control';
import { isSouth } from './era';
import { hash } from './executives';
import { applyBillMove, billMoveProblem, type BillTrack, type FederalMove } from './federal';
import { noteIllicit } from './illicit';
import { offence } from './legal';
import { influence } from './lobbying';
import { coin } from './money';
import { control, houseOf, leanOn, nowOf, seatFromRecord, seatHouse } from './parties';
import { effectiveMood, LEGISLATURES, roadStates } from './politics';
import { priced } from './prices';
import { beginLine } from './rivalMind';
import { baronActive } from './rivals';
import type { Rng } from '../rng';
import { upsetPrice, writeDownBonds } from './wrecking';
import { canManage, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// State aid in the Reconstruction South. A legislature short of money but rich
// in good will lends its name: it endorses a road's bonds at so many thousand
// dollars for each mile the road builds, and with the state's name on them
// they sell in New York and London near par. The road owes the interest, and
// the state owes it if the road cannot pay.
//
// The state's word is good for as long as the men who gave it hold the house.
// Each state is redeemed in its season: the Democrats, by votes or by
// shotguns, put the Republicans out. The new house repeals the aid acts and
// names a debt commission, which goes through the endorsed bonds road by road
// and honors them, scales them down or repudiates them. A road that built
// honestly has a case to make. One that had its miles certified before they
// were laid, or whose president took a cut of the bonds, has a poor one.
//
// An endorsed road that fails belongs to the state, which has it sold.

export interface Endorser {
  /** What the state endorses for each mile, in dollars of bonds. */
  perMile: number;
  /** The year and month its aid act passed. */
  from: [number, number];
  /** The year and month its house changed hands for good. */
  redeemed: [number, number];
  /** Months from then to the debt commission's report. */
  lag: number;
  /** How the commission is disposed to the bonds, below 0 against. */
  temper: number;
  /** The most the state will endorse in all. */
  limit: number;
  /** How the state was redeemed. */
  text: string;
}

const M = 1_000_000;

/** The states that lent their names to railroads, and how it ended in each. */
export const ENDORSERS: Record<string, Endorser> = {
  Tennessee: { perMile: 10_000, from: [1866, 1], redeemed: [1869, 10], lag: 14, temper: 0.2, limit: 14 * M, text: 'Governor Senter lets the old Confederates vote, and the Conservatives sweep the Tennessee legislature.' },
  'North Carolina': { perMile: 15_000, from: [1868, 7], redeemed: [1870, 11], lag: 100, temper: -0.45, limit: 14 * M, text: 'After a year of Klan murders in the Piedmont, the Conservatives take the North Carolina assembly and move to impeach Governor Holden.' },
  'South Carolina': { perMile: 12_000, from: [1868, 9], redeemed: [1877, 4], lag: 20, temper: -0.1, limit: 6 * M, text: 'President Hayes withdraws the troops from the State House at Columbia, and Wade Hampton\'s Democrats, whose Red Shirts rode armed to the polls, take the state.' },
  Georgia: { perMile: 15_000, from: [1868, 9], redeemed: [1871, 11], lag: 9, temper: -0.5, limit: 10 * M, text: 'Governor Bullock has resigned and fled, and a Democratic assembly takes its seats at Atlanta. It sends a committee through every railroad bond he signed.' },
  Florida: { perMile: 16_000, from: [1869, 6], redeemed: [1877, 1], lag: 24, temper: -0.4, limit: 5 * M, text: 'The courts give Florida\'s disputed election to the Democrats, and George Drew becomes governor.' },
  Alabama: { perMile: 16_000, from: [1867, 2], redeemed: [1874, 11], lag: 14, temper: -0.1, limit: 14 * M, text: 'The Democrats carry Alabama. In Barbour County armed men of the White League fire on Black voters at the polls and carry off a ballot box.' },
  Mississippi: { perMile: 4_000, from: [1871, 6], redeemed: [1875, 11], lag: 12, temper: 0, limit: 2 * M, text: 'The Democrats carry Mississippi. All summer armed clubs broke up Republican meetings, and on the day Black voters were kept from the polls in county after county.' },
  Louisiana: { perMile: 12_500, from: [1868, 9], redeemed: [1877, 4], lag: 24, temper: -0.1, limit: 8 * M, text: 'President Hayes withdraws the troops from the Louisiana State House, and Francis Nicholls\'s Democrats, with the White League behind them, take over the government.' },
  Arkansas: { perMile: 15_000, from: [1868, 7], redeemed: [1874, 11], lag: 36, temper: -0.45, limit: 6 * M, text: 'After the Brooks and Baxter war, with two governors and two armies in Little Rock, a new constitution gives Arkansas to the Democrats.' },
  Texas: { perMile: 10_000, from: [1870, 8], redeemed: [1874, 1], lag: 12, temper: 0.3, limit: 6 * M, text: 'Richard Coke\'s Democrats take the Texas capitol, Governor Davis holding the ground floor for four days before he gives it up.' },
};

/** The bank id of an endorsed issue on a road's bond ledger. */
export const ENDORSED = 'endorsed';
/** The coupon on endorsed bonds. */
export const ENDORSED_RATE = 0.08;
/** Years the bonds run. */
export const ENDORSED_YEARS = 30;
/** What the bankers keep for selling them. */
export const ENDORSED_COMMISSION = 0.05;
/** The state's engineer certifies the line in sections of this many miles. */
export const SECTION_MILES = 10;
/** Miles certified before they are laid, at one bribe. */
export const AHEAD_MILES = 40;
/** The state engineer's price for it, before the times. */
export const AHEAD_COST = 6_000;
export const AHEAD_NOTORIETY = 5;
/** The cuts of the bond money a president may take. */
export const CUTS = [0, 0.1, 0.2, 0.3] as const;
/** Months a request waits before the house votes, and a refused road waits to ask again. */
export const ENDORSE_VOTE_MONTHS = 2;
export const ENDORSE_RETRY_MONTHS = 6;
/** How far the members' feeling can carry a vote either way. */
const SWING = 0.25;
/** Odds a month that a baron who needs an endorsement asks for one. */
const BARON_ASK = 0.35;
/** The debt commission sits this many months before it reports, or fewer where it reports sooner. */
export const COMMISSION_MONTHS = 12;
/** Support above this honors a road's bonds; below the second, they are repudiated; between, scaled. */
export const HONOR_AT = 0.1;
export const REPUDIATE_AT = -0.25;
/** What is left of a scaled bond. */
export const SCALED_TO = 0.5;
/** Backing the sitting Republicans puts Redemption off by so many months; backing their opponents brings it on. */
export const BACK_DELAY = 12;
export const BACK_HASTEN = 6;
/** What backing a side costs, against the price of the session. */
export const BACK_PRICE = 0.6;
export const BACK_NOTORIETY = { republicans: 2, redeemers: 5 } as const;
export type Side = keyof typeof BACK_NOTORIETY;

/** The promoters who took more of the bond money than they laid track with, and the share each took. */
const LOOTERS: Record<string, number> = { kimball: 0.15, stanton: 0.15, swepson: 0.35, littlefield: 0.3 };

/** 'open' while the act pays; 'closed' once it is repealed and the commission has not reported; then its verdict. */
export type EndorsementStatus = 'open' | 'closed' | 'honored' | 'scaled' | 'repudiated';

export interface Endorsement {
  railroad: string;
  state: string;
  /** Months since year 0 when it was voted. */
  at: number;
  status: EndorsementStatus;
  /** Bonds sold in all, at their face. */
  sold: number;
  /** Lines under way that count, by project: miles in the state, and miles certified so far. */
  jobs: Record<string, { from: string; to: string; miles: number; certified: number }>;
  /** Miles ever certified before they were laid. */
  ahead: number;
  /** The share of the bond money the president takes. */
  cut: number;
  /** What he has had. */
  taken: number;
}

/** A road's request before a house, worked like any bill. */
export interface EndorseAsk extends BillTrack {
  railroad: string;
  state: string;
  by?: string;
}

/** A state's debt commission: the case for each road's bonds, as a bill's support. */
export interface DebtCommission {
  /** Months since year 0 when it sits, and when it reports. */
  opens: number;
  reports: number;
  roads: Record<string, BillTrack>;
}

const money = (n: number) => `${coin(Math.abs(n))}`;
const monthNo = (year: number, month: number) => year * 12 + month - 1;
const monthsOf = (s: Pick<RailGameState, 'year' | 'month'>) => monthNo(s.year, s.month);
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const keyOf = (railroad: string, st: string) => `${railroad}|${st}`;

/** Whether the scenario has endorsements at all. */
export const hasEndorsements = (state: Pick<RailGameState, 'scenarioId'>) => isSouth(state.scenarioId);

export const endorsement = (state: Pick<RailGameState, 'endorsements'>, railroad: string, st: string): Endorsement | undefined => state.endorsements?.[keyOf(railroad, st)];
export const endorseAsk = (state: Pick<RailGameState, 'endorseAsks'>, railroad: string, st: string): EndorseAsk | undefined => state.endorseAsks?.[keyOf(railroad, st)];

/** Months since year 0 when a state changes hands in this game. */
export function redemptionAt(state: RailGameState, st: string): number {
  const e = ENDORSERS[st]!;
  const side = state.redemptionSides?.[st];
  // Where history is the dice's, up to two years either way.
  const chance = state.sandbox && !state.sandbox.history ? Math.round((hash(`${state.seed}|redemption|${st}`) - 0.5) * 48) : 0;
  return monthNo(...e.redeemed) + chance + (side === 'republicans' ? BACK_DELAY : side === 'redeemers' ? -BACK_HASTEN : 0);
}

export const isRedeemed = (state: Pick<RailGameState, 'redeemed'>, st: string): boolean => state.redeemed?.[st] !== undefined;

/** Whether a state is endorsing bonds now. */
export function endorsing(state: RailGameState, st: string): boolean {
  const e = ENDORSERS[st];
  return !!e && hasEndorsements(state) && !!LEGISLATURES[st] && monthsOf(state) >= monthNo(...e.from) && !isRedeemed(state, st);
}

/** The endorsed issue on a road's bond ledger. */
export function endorsedIssue(c: Pick<CompanyState, 'issues'> | undefined, st: string): BondIssue | undefined {
  return c?.issues?.find((i) => i.bank === ENDORSED && i.lender === `Endorsed by ${st}`);
}

/** Bonds out with a state's name on them. */
export function endorsedOut(state: RailGameState, st: string): number {
  return Object.values(state.companies).reduce((s, c) => s + (endorsedIssue(c, st)?.amount ?? 0), 0);
}

/** What the state's name is worth on a bond now, as a share of its face. */
export function statePrice(state: RailGameState, st: string): number {
  const e = ENDORSERS[st];
  if (!e) return 0;
  const after = isRedeemed(state, st) ? 0.18 : 0;
  return clamp(0.94 - 0.14 * Math.min(1, endorsedOut(state, st) / e.limit) - after - (state.creditCrunch > 0 ? 0.12 : 0), 0.3, 1);
}

/** The bonds of a road that a state still stands behind: their share of its debt, and what they are worth. */
export function backing(state: RailGameState, id: string): { share: number; price: number } {
  const c = state.companies[id];
  if (!c?.issues?.length || c.bonds <= 0 || !state.endorsements) return { share: 0, price: 0 };
  let sum = 0, worth = 0;
  for (const i of c.issues) {
    if (i.bank !== ENDORSED) continue;
    const st = i.lender!.replace('Endorsed by ', '');
    const a = endorsement(state, id, st);
    if (!a || a.status === 'repudiated') continue;
    sum += i.amount;
    // Bonds a commission has passed on are as good as the state can make them.
    worth += i.amount * (a.status === 'honored' || a.status === 'scaled' ? 0.9 : statePrice(state, st));
  }
  return sum > 0 ? { share: Math.min(1, sum / c.bonds), price: worth / sum } : { share: 0, price: 0 };
}

/** The share of a road's debt that a state endorsed and has since repudiated. */
export function disowned(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c?.issues?.length || c.bonds <= 0 || !state.endorsements) return 0;
  const sum = c.issues.filter((i) => i.bank === ENDORSED && endorsement(state, id, i.lender!.replace('Endorsed by ', ''))?.status === 'repudiated').reduce((s, i) => s + i.amount, 0);
  return Math.min(1, sum / c.bonds);
}

/** The share of a road's coupon its bondholders get: all of it, or with a receiver in, only what a state pays on its endorsement. */
export function couponShare(state: RailGameState, id: string): number {
  return state.companies[id]?.receivership ? backing(state, id).share : 1;
}

/** The share of a line between two towns that lies in a state: all, half, or none. */
function shareIn(state: RailGameState, from: string, to: string, st: string): number {
  const { cities } = worldOf(state).network;
  return ((cities.get(from)?.state === st ? 1 : 0) + (cities.get(to)?.state === st ? 1 : 0)) / 2;
}

const newLines = (state: RailGameState, railroad: string, st: string) =>
  state.projects.filter((p) => p.railroad === railroad && !p.upgrade && shareIn(state, p.from, p.to, st) > 0);

/** The endorsing states a road touches, by its track or by a line it is building. */
export function statesToAsk(state: RailGameState, railroad: string): string[] {
  const { cities } = worldOf(state).network;
  const all = new Set([...roadStates(state, railroad), ...state.projects.filter((p) => p.railroad === railroad && !p.upgrade).flatMap((p) => [cities.get(p.from)?.state ?? '', cities.get(p.to)?.state ?? ''])]);
  return Object.keys(ENDORSERS).filter((st) => all.has(st));
}

// ─── The vote ─────────────────────────────────────────────────────

/** Where support for a road's request starts: the house's mind on aid, its mood, and for you your friends there. */
export function askSupport(state: RailGameState, railroad: string, st: string): number {
  let s = 0.02 + 0.2 * leanOn(state, st, 'aid') + 0.12 * effectiveMood(state, st);
  if (state.companies[railroad]?.controller === PLAYER) s += 0.05 * Math.min(3, influence(state, st)) - state.notoriety / 800;
  else s += 0.06;
  // A state near the end of its credit signs less freely.
  s -= 0.2 * Math.min(1, endorsedOut(state, st) / ENDORSERS[st]!.limit);
  return clamp(s, -0.24, 0.24);
}
export const voteOdds = (support: number) => clamp(0.5 + support / (2 * SWING), 0, 1);

export function askProblem(state: RailGameState, railroad: string, st: string): string | null {
  if (state.finished) return 'The game is over.';
  const e = ENDORSERS[st];
  if (!e || !hasEndorsements(state)) return 'It endorses no railroad bonds.';
  if (isRedeemed(state, st)) return 'The new house endorses nothing.';
  if (!endorsing(state, st)) return 'No aid act yet.';
  if (!canManage(state, railroad)) return 'Not a road you run.';
  if (endorsement(state, railroad, st)) return 'Already endorsed.';
  if (endorseAsk(state, railroad, st)) return 'Already before the house.';
  if (!statesToAsk(state, railroad).includes(st)) return 'It has no line in the state.';
  const wait = (state.endorseRefused?.[keyOf(railroad, st)] ?? 0) - monthsOf(state);
  if (wait > 0) return `Refused, so ask again in ${wait} mo.`;
  return null;
}

/** Put a road's request before the house. Mutates the state; for you, the caller checks askProblem first. */
export function askEndorsement(state: RailGameState, railroad: string, st: string, news: RailNews[], by?: string): void {
  (state.endorseAsks ??= {})[keyOf(railroad, st)] = { railroad, state: st, support: askSupport(state, railroad, st), monthsLeft: ENDORSE_VOTE_MONTHS, ...(by ? { by } : {}) };
  news.push({ kind: 'politics', railroad, text: `The ${shortOf(state, railroad)} asks the ${st} legislature to endorse its bonds at ${money(ENDORSERS[st]!.perMile)} for every mile it builds in the state. The house votes in ${ENDORSE_VOTE_MONTHS} months.` });
}

/** The house has voted it. Mutates the state. */
export function grantEndorsement(state: RailGameState, railroad: string, st: string, news: RailNews[]): Endorsement {
  const boss = state.companies[railroad]?.controller ?? '';
  const a: Endorsement = { railroad, state: st, at: monthsOf(state), status: 'open', sold: 0, jobs: {}, ahead: 0, cut: LOOTERS[boss] ?? 0, taken: 0 };
  (state.endorsements ??= {})[keyOf(railroad, st)] = a;
  news.push({ kind: 'politics', railroad, text: `${LEGISLATURES[st]?.name ?? st} votes to endorse the ${shortOf(state, railroad)}'s bonds at ${money(ENDORSERS[st]!.perMile)} a mile, as each ${SECTION_MILES} miles of new line is certified.` });
  return a;
}

/** Bills with no governor to see and nothing to amend. */
const NO_MOVES: FederalMove[] = ['governor', 'amend'];

export function askMoveProblem(state: RailGameState, railroad: string, st: string, move: FederalMove): string | null {
  if (NO_MOVES.includes(move)) return 'Not on an endorsement.';
  return billMoveProblem(state, st, endorseAsk(state, railroad, st), move);
}
export function askMove(state: RailGameState, railroad: string, st: string, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  applyBillMove(state, st, endorseAsk(state, railroad, st)!, `The ${shortOf(state, railroad)}'s endorsement`, move, side, rng, news);
}

function votes(state: RailGameState, news: RailNews[]): void {
  for (const [key, ask] of Object.entries(state.endorseAsks ?? {})) {
    const { railroad: id, state: st } = ask;
    if (!state.companies[id] || !endorsing(state, st)) { delete state.endorseAsks![key]; continue; }
    if ((state.legislatures?.[st]?.lobbied ?? 0) > 0) ask.support = clamp(ask.support + (canManage(state, id) ? 0.015 : -0.015), -1, 1);
    ask.monthsLeft -= 1;
    if (ask.monthsLeft > 0) continue;
    delete state.endorseAsks![key];
    if (ask.support + (hash(`${state.seed}|endorse|${key}|${monthsOf(state)}`) - 0.5) * 2 * SWING > 0) {
      grantEndorsement(state, id, st, news);
      // Money in sight, a baron lets his contracts.
      const b = worldOf(state).scenario.barons.find((x) => x.id === state.companies[id]!.controller);
      if (b && baronActive(state, b)) beginLine(state, b, news);
    } else {
      (state.endorseRefused ??= {})[key] = monthsOf(state) + ENDORSE_RETRY_MONTHS;
      news.push({ kind: 'politics', railroad: id, text: `The ${st} legislature refuses to endorse the ${shortOf(state, id)}'s bonds.` });
    }
  }
  if (state.endorseAsks && !Object.keys(state.endorseAsks).length) delete state.endorseAsks;
}

/** The barons with lines to build and no money ask for the state's name. */
function baronsAsk(state: RailGameState, news: RailNews[]): void {
  const { scenario, network } = worldOf(state);
  for (const b of scenario.barons) {
    if (!b.aims?.plans || !baronActive(state, b) || hash(`${state.seed}|endorseAsk|${b.id}|${monthsOf(state)}`) >= BARON_ASK) continue;
    for (const [rid, from, to] of b.aims.plans) {
      const c = state.companies[rid];
      const rr = network.railroads.get(rid);
      if (!c || !rr || c.controller !== b.id || c.receivership > 0) continue;
      if (rr.segments.some((s) => (s.from === from && s.to === to) || (s.from === to && s.to === from))) continue;
      const st = Object.keys(ENDORSERS).find((x) => endorsing(state, x) && shareIn(state, from, to, x) > 0 && !endorsement(state, rid, x) && !endorseAsk(state, rid, x) && (state.endorseRefused?.[keyOf(rid, x)] ?? 0) <= monthsOf(state));
      if (!st) continue;
      askEndorsement(state, rid, st, news, b.id);
      break;
    }
  }
}

/** What endorsements in force would put behind a line of so many miles, at today's price. */
export function promised(state: RailGameState, railroad: string, from: string, to: string, miles: number): number {
  let sum = 0;
  for (const a of Object.values(state.endorsements ?? {})) {
    if (a.railroad !== railroad || a.status !== 'open') continue;
    sum += miles * shareIn(state, from, to, a.state) * ENDORSERS[a.state]!.perMile * statePrice(state, a.state) * (1 - ENDORSED_COMMISSION);
  }
  return sum;
}

// ─── The bonds ────────────────────────────────────────────────────

/** Endorse and sell the bonds for so many miles. Mutates the state; returns the face sold. */
function sellMiles(state: RailGameState, a: Endorsement, miles: number): number {
  const c = state.companies[a.railroad]!;
  const e = ENDORSERS[a.state]!;
  const face = Math.floor(Math.min(miles * e.perMile, Math.max(0, e.limit - endorsedOut(state, a.state))) / 1000) * 1000;
  if (face <= 0) return 0;
  const proceeds = Math.round(face * statePrice(state, a.state) * (1 - ENDORSED_COMMISSION));
  const cut = Math.round(proceeds * a.cut);
  c.treasury += proceeds - cut;
  c.bonds += face;
  c.bondInterest += face * ENDORSED_RATE;
  const issue = endorsedIssue(c, a.state);
  if (issue) issue.amount += face;
  else (c.issues ??= []).push({ bank: ENDORSED, lender: `Endorsed by ${a.state}`, amount: face, rate: ENDORSED_RATE, year: state.year + ENDORSED_YEARS, month: state.month, sinking: 0 });
  a.sold += face;
  if (cut > 0) {
    a.taken += cut;
    noteLoot(state, a.railroad, cut);
    if (c.controller === PLAYER) {
      state.cash += cut;
      noteIllicit(state, 'endorsed', cut);
      state.notoriety = Math.min(100, state.notoriety + 0.5);
    } else if (c.controller in state.baronCash) state.baronCash[c.controller]! += cut;
  }
  return face;
}

/** Whether a road's own track joins two towns as one line. */
const laid = (state: RailGameState, id: string, from: string, to: string) =>
  state.built.some((s) => s.railroad === id && ((s.from === from && s.to === to) || (s.from === to && s.to === from)));

/** The state's engineer goes over each endorsed road's new line and certifies what is done. Mutates the state. */
function certify(state: RailGameState, news: RailNews[]): void {
  for (const [key, was] of Object.entries(state.endorsements ?? {})) {
    let a = was;
    // A road folded into another carries its endorsement with it.
    let id = a.railroad;
    for (let k = 0; k < 10 && state.merged?.[id]; k++) id = state.merged[id]!;
    if (!state.companies[id]) { delete state.endorsements![key]; continue; }
    if (id !== a.railroad) {
      delete state.endorsements![key];
      const there = endorsement(state, id, a.state);
      if (there) {
        there.sold += a.sold; there.ahead += a.ahead; there.taken += a.taken;
        Object.assign(there.jobs, a.jobs);
        mergeIssues(state.companies[id]!, a.state);
        continue;
      }
      a = state.endorsements![keyOf(id, a.state)] = { ...a, railroad: id };
    }
    const c = state.companies[id]!;
    // The engineer goes out the month after the vote.
    if (a.status !== 'open' || c.receivership > 0 || a.at === monthsOf(state)) continue;
    for (const p of newLines(state, id, a.state)) {
      if (p.stage !== 'building') continue;
      const miles = p.miles * shareIn(state, p.from, p.to, a.state);
      a.jobs[p.id] ??= { from: p.from, to: p.to, miles, certified: 0 };
    }
    let face = 0;
    for (const [pid, job] of Object.entries(a.jobs)) {
      const p = state.projects.find((x) => x.id === pid);
      const open = !p && laid(state, id, job.from, job.to);
      const done = open ? job.miles : p ? job.miles * Math.min(1, p.spent / Math.max(1, p.cost)) : 0;
      const due = open ? done - job.certified : Math.floor((done - job.certified) / SECTION_MILES) * SECTION_MILES;
      if (due > 0) {
        face += sellMiles(state, a, due);
        job.certified += due;
      }
      if (!p) delete a.jobs[pid];
    }
    // A looting promoter short of money has the engineer look the other way.
    if (LOOTERS[c.controller] !== undefined && c.treasury < 0) face += runAhead(state, a);
    if (face > 0) news.push({ kind: 'finance', railroad: id, text: `${a.state} endorses ${money(face)} of ${shortOf(state, id)} bonds, and they sell in New York at ${Math.round(statePrice(state, a.state) * 100)}.` });
  }
}

/** Two endorsed issues of one state on a merged road become one. */
function mergeIssues(c: CompanyState, st: string): void {
  const same = (c.issues ?? []).filter((i) => i.bank === ENDORSED && i.lender === `Endorsed by ${st}`);
  if (same.length < 2) return;
  same[0]!.amount = same.reduce((s, i) => s + i.amount, 0);
  c.issues = c.issues!.filter((i) => !same.includes(i) || i === same[0]);
}

/** Certify miles not yet laid, up to one bribe's worth. */
function runAhead(state: RailGameState, a: Endorsement): number {
  let left = AHEAD_MILES;
  let face = 0;
  for (const job of Object.values(a.jobs)) {
    const n = Math.min(left, job.miles - job.certified);
    if (n <= 0) continue;
    const sold = sellMiles(state, a, n);
    if (!sold) break;
    face += sold;
    job.certified += n;
    a.ahead += n;
    left -= n;
  }
  return face;
}

/** Miles that could be certified ahead now. */
export const milesAhead = (a: Endorsement) => Math.min(AHEAD_MILES, Object.values(a.jobs).reduce((s, j) => s + j.miles - j.certified, 0));
export const aheadCost = (state: RailGameState) => priced(state, AHEAD_COST);

export function aheadProblem(state: RailGameState, railroad: string, st: string): string | null {
  const a = endorsement(state, railroad, st);
  if (!a || a.status !== 'open') return 'No endorsement in force.';
  if (!canManage(state, railroad)) return 'Not a road you run.';
  if (milesAhead(a) <= 0) return 'No line under way with miles to certify.';
  if (endorsedOut(state, st) >= ENDORSERS[st]!.limit) return 'The state has endorsed all it may.';
  if (state.cash < aheadCost(state)) return 'You do not have the cash.';
  return null;
}

/** Have the state's engineer certify miles that are not there. Mutates the state; the caller checks aheadProblem. */
export function certifyAhead(state: RailGameState, railroad: string, st: string, news: RailNews[]): void {
  const a = endorsement(state, railroad, st)!;
  state.cash -= aheadCost(state);
  state.notoriety = Math.min(100, state.notoriety + AHEAD_NOTORIETY);
  const face = runAhead(state, a);
  news.push({ kind: 'finance', railroad, text: `The state's engineer certifies track the ${shortOf(state, railroad)} has not laid. ${money(face)} of bonds go to New York with ${st}'s name on them.` });
}

export function cutProblem(state: RailGameState, railroad: string, st: string, cut: number): string | null {
  const a = endorsement(state, railroad, st);
  if (!a || a.status !== 'open') return 'No endorsement in force.';
  if (!canManage(state, railroad)) return 'Not a road you run.';
  return (CUTS as readonly number[]).includes(cut) && cut !== a.cut ? null : 'No change.';
}

// ─── Redemption ───────────────────────────────────────────────────

export const backCost = (state: RailGameState, st: string) => priced(state, Math.round(((LEGISLATURES[st]?.price ?? 0) * BACK_PRICE) / 1000) * 1000);

export function backProblem(state: RailGameState, st: string): string | null {
  if (state.finished) return 'The game is over.';
  if (!ENDORSERS[st] || !hasEndorsements(state)) return 'No such contest there.';
  if (isRedeemed(state, st)) return 'The contest is over.';
  if (state.redemptionSides?.[st]) return 'You have taken your side.';
  if (monthsOf(state) < monthNo(...ENDORSERS[st]!.from)) return 'The contest has not begun.';
  if (monthsOf(state) >= redemptionAt(state, st)) return 'It is too late.';
  if (state.legal?.warrants.some((w) => w.state === st)) return `There is a warrant for your arrest in ${st}.`;
  if (state.cash < backCost(state, st)) return 'You do not have the cash.';
  return null;
}

/** Put your money behind one side in a state. Mutates the state; the caller checks backProblem. */
export function backSide(state: RailGameState, st: string, side: Side, news: RailNews[]): void {
  state.cash -= backCost(state, st);
  state.notoriety = Math.min(100, state.notoriety + BACK_NOTORIETY[side]);
  (state.redemptionSides ??= {})[st] = side;
  news.push({ kind: 'politics', text: side === 'republicans'
    ? `You give to the ${st} Republicans, for speakers, printed tickets and guards at their meetings.`
    : `You give to the opposition in ${st}, who call themselves the taxpayers' friends. You do not ask what the rifle clubs are for.` });
}

/** Republicans hold the house, or at any rate no Democrat or Conservative leads it. */
const heldBy = (state: RailGameState, st: string) => { const h = houseOf(state, st); return h ? control(h).party : 'D'; };
const REDEEMERS = new Set(['D', 'C', 'RD', 'RA']);

/**
 * The states change hands on their day. It runs before the houses are seated,
 * and keeps a record that would seat the new house too soon from doing so.
 * Mutates the state.
 */
export function redemptionMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasEndorsements(state) || !state.legislatures) return;
  const now = monthsOf(state);
  const first = !state.redeemed;
  const redeemed = (state.redeemed ??= {});
  for (const [st, e] of Object.entries(ENDORSERS)) {
    if (redeemed[st] !== undefined || !LEGISLATURES[st]) continue;
    const at = redemptionAt(state, st);
    if (now < at) {
      const h = state.houses?.[st];
      // From the year the record gives it up, a house still Republican sits on until its day comes.
      if (h && state.year >= e.redeemed[0] && !REDEEMERS.has(control(h).party)) h.pin = state.year;
      continue;
    }
    redeemed[st] = now;
    // A game begun after the day has only its laws to go by.
    if (first && now > at) continue;
    const h = state.houses?.[st];
    if (h) delete h.pin;
    if (!REDEEMERS.has(heldBy(state, st))) {
      seatFromRecord(state, st, nowOf(state), false);
      if (!REDEEMERS.has(heldBy(state, st))) seatHouse(state, st, { D: 62, R: 38 }, { black: Math.round((h?.black ?? 0) * 0.6), pin: Math.max(state.year, e.redeemed[0]) });
    }
    const l = state.legislatures[st];
    if (l) l.mood = Math.max(-1, l.mood - 0.25);
    closeActs(state, st, now, news, e.text);
  }
}

/** The new house repeals the aid acts and, where there are bonds out, names a commission. */
function closeActs(state: RailGameState, st: string, now: number, news: RailNews[], lead: string): void {
  const out: string[] = [];
  for (const [key, a] of Object.entries(state.endorsements ?? {})) {
    if (a.state !== st || a.status !== 'open') continue;
    if (!endorsedIssue(state.companies[a.railroad], st)) { delete state.endorsements![key]; continue; }
    a.status = 'closed';
    a.jobs = {};
    out.push(a.railroad);
  }
  for (const [key, ask] of Object.entries(state.endorseAsks ?? {})) if (ask.state === st) delete state.endorseAsks![key];
  if (out.length) {
    const reports = now + ENDORSERS[st]!.lag;
    (state.debtCommissions ??= {})[st] = { opens: Math.max(now, reports - COMMISSION_MONTHS), reports, roads: {} };
  }
  news.push({ kind: 'politics', text: `${lead} The new house will endorse no more railroad bonds${out.length ? `, and ${money(endorsedOut(state, st))} already out with the state's name on them must wait on its pleasure` : ''}.` });
}

// ─── The debt commissions ─────────────────────────────────────────

/** Where the case for a road's bonds starts, and why. */
export function commissionCase(state: RailGameState, railroad: string, st: string): { support: number; why: string[] } {
  const a = endorsement(state, railroad, st);
  const c = state.companies[railroad];
  if (!a || !c) return { support: -1, why: [] };
  const why: string[] = [];
  let s = ENDORSERS[st]!.temper;
  if (a.ahead > 0) { s -= Math.min(0.4, 0.15 + a.ahead / 200); why.push(`${Math.round(a.ahead)} miles certified before they were laid`); }
  else { s += 0.2; why.push('Every mile certified was laid'); }
  if (a.taken > 0) { s -= Math.min(0.35, 0.1 + a.taken / Math.max(1, a.sold)); why.push(`${money(a.taken)} of the bond money went to its president`); }
  if (c.receivership > 0 || c.distress) { s -= 0.15; why.push('It cannot pay its interest'); }
  else if (c.dividend > 0) { s += 0.05; why.push('It pays its way'); }
  if (c.controller === PLAYER) {
    const side = state.redemptionSides?.[st];
    if (side === 'redeemers') { s += 0.2; why.push('You backed the men now in power'); }
    if (side === 'republicans') { s -= 0.1; why.push('You backed the men they put out'); }
    s += 0.05 * Math.min(3, influence(state, st));
  }
  return { support: clamp(s, -1, 1), why };
}

export function commissionMoveProblem(state: RailGameState, railroad: string, st: string, move: FederalMove): string | null {
  if (NO_MOVES.includes(move)) return 'Not before a commission.';
  return billMoveProblem(state, st, state.debtCommissions?.[st]?.roads[railroad], move);
}
export function commissionMove(state: RailGameState, railroad: string, st: string, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  applyBillMove(state, st, state.debtCommissions![st]!.roads[railroad]!, `Honoring the ${shortOf(state, railroad)} bonds`, move, side, rng, news);
}

/** What a commission would find on this support, were it to report today. */
export const verdictOn = (support: number): 'honored' | 'scaled' | 'repudiated' => (support > HONOR_AT ? 'honored' : support > REPUDIATE_AT ? 'scaled' : 'repudiated');

function commissions(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const now = monthsOf(state);
  for (const [st, k] of Object.entries(state.debtCommissions ?? {})) {
    if (now < k.opens) continue;
    const roads = Object.values(state.endorsements ?? {}).filter((a) => a.state === st && a.status === 'closed' && endorsedIssue(state.companies[a.railroad], st)).map((a) => a.railroad);
    if (!roads.length) { delete state.debtCommissions![st]; continue; }
    const fresh = !Object.keys(k.roads).length;
    for (const id of Object.keys(k.roads)) if (!roads.includes(id)) delete k.roads[id];
    for (const id of roads) k.roads[id] ??= { support: commissionCase(state, id, st).support, monthsLeft: 0 };
    for (const t of Object.values(k.roads)) t.monthsLeft = Math.max(0, k.reports - now);
    if (fresh) news.push({ kind: 'politics', text: `${st} names a commission on its railroad debt. It will go through the bonds of the ${roads.map((r) => shortOf(state, r)).join(', the ')} and report in ${Math.max(1, k.reports - now)} months.` });
    if (now < k.reports) continue;
    for (const id of roads) report(state, st, id, k.roads[id]!.support + (hash(`${state.seed}|commission|${st}|${id}`) - 0.5) * 0.2, rng, news);
    delete state.debtCommissions![st];
  }
}

/** The commission's verdict on one road's bonds. Mutates the state. */
function report(state: RailGameState, st: string, id: string, support: number, rng: Rng, news: RailNews[]): void {
  const a = endorsement(state, id, st)!;
  const c = state.companies[id]!;
  const issue = endorsedIssue(c, st)!;
  const short = shortOf(state, id);
  const face = issue.amount;
  const verdict = verdictOn(support);
  a.status = verdict;
  if (verdict === 'honored') {
    news.push({ kind: 'finance', railroad: id, text: `The ${st} debt commission finds the ${short}'s ${money(face)} of endorsed bonds honestly issued, and the state will stand behind them.` });
  } else if (verdict === 'scaled') {
    const gone = Math.min(c.bonds, Math.round(face * (1 - SCALED_TO)));
    const before = c.bonds;
    c.bonds -= gone;
    c.bondInterest = Math.max(0, c.bondInterest - gone * issue.rate);
    c.constructionBonds = Math.min(c.constructionBonds, c.bonds);
    issue.amount -= gone;
    writeDownBonds(state, id, before > 0 ? c.bonds / before : 1);
    news.push({ kind: 'finance', railroad: id, text: `The ${st} debt commission scales the ${short}'s ${money(face)} of endorsed bonds to ${Math.round(SCALED_TO * 100)} cents on the dollar. The holders take new bonds for half of what they lent, or nothing.` });
  } else {
    c.repudiated = state.year;
    news.push({ kind: 'finance', railroad: id, text: `The ${st} debt commission finds the ${short}'s ${money(face)} of endorsed bonds a fraud on the state, and ${st} repudiates its name on them. The road owes them still, alone, and no banking house will touch its paper.` });
  }
  if (c.controller === PLAYER && (a.ahead > 0 || a.taken > 0)) {
    offence(state, rng, news, { states: [st], severity: verdict === 'repudiated' ? 0.7 : 0.4, cause: `the ${short}'s endorsed bonds`, ...(a.taken > 0 ? { suit: { railroad: id, damages: a.taken } } : {}) });
  }
}

/** A state that endorsed a road now in a receiver's hands has it put up for sale. */
function seize(state: RailGameState, news: RailNews[]): void {
  for (const a of Object.values(state.endorsements ?? {})) {
    const c = state.companies[a.railroad];
    if (!c || c.receivership <= 0 || c.sale || a.status === 'repudiated' || !endorsedIssue(c, a.state)) continue;
    if (!worldOf(state).network.railroads.get(a.railroad)?.segments.length) continue;
    c.sale = { upset: upsetPrice(state, a.railroad, false), friendly: false };
    news.push({ pop: 'foreclosure', kind: 'finance', railroad: a.railroad, text: `${a.state} takes possession of the ${shortOf(state, a.railroad)} for its interest, and the court orders the road sold when the receivership ends, at an upset price of ${money(c.sale.upset)}.` });
  }
}

/** A month of state aid. Mutates the state. */
export function endorsementsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  if (!hasEndorsements(state)) return;
  // A road sold up or paid off is quit of its endorsement.
  for (const [key, a] of Object.entries(state.endorsements ?? {})) if (a.status !== 'open' && !endorsedIssue(state.companies[a.railroad], a.state) && !state.merged?.[a.railroad]) delete state.endorsements![key];
  votes(state, news);
  baronsAsk(state, news);
  certify(state, news);
  seize(state, news);
  commissions(state, rng, news);
}
