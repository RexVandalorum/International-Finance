import { baronFx } from './baronFx';
import { eraOf, inNation, isGermany, isJapan } from './era';
import { priced } from './prices';
import { officerName } from './officerNames';
import { noteIllicit } from './illicit';
import { noteLoot } from './control';
import { cover } from './complicity';
import { difficultyOf } from './difficulty';
import type { Rng } from '../rng';
import { DEFAULT_SPEC, SHELL_MARKUPS, type Project } from './building';
import { counselFactor } from './executives';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { inquiryChance, offence, stakesWeight, statesOf } from './legal';
import { CONTRACTOR_BOND_RATE } from './building';
import { CONGRESS, LEGISLATURES } from './politics';
import { hired, lobbyTargets } from './lobbyist';
import { coin } from './money';
import { BOSSES } from './bossData';
import { control, houseOf } from './parties';
import { foundingHolders, foundingOffers, foundingSums, friendLabel, GIFT_CAP, GIFT_SHARES, type FoundingPlan, type ShellFriend } from './shellFounding';

export type { ShellFriend } from './shellFounding';

// A construction company of your own, after Crédit Mobilier. The railroads
// you run award it their contracts at a markup, and the margin comes to you.
// Every dollar taken raises the talk, and when a newspaper gets the story the
// line's shares fall, your name is in the papers and a committee of Congress
// claws the money back. Shares placed with congressmen keep the story quiet
// for longer, and make it far worse when it breaks.

/** Shares placed with members of Congress, "where they will do most good". */
export const CONGRESS_COST = 100_000;
/** What your company charges the railroad against what the work really costs. */
export const MARKUPS = SHELL_MARKUPS;
/** Each earlier exposé makes the next company this much hotter, and the reckoning this much harsher. */
export const REPEAT_SEVERITY = 0.5;
/** Each earlier exposé adds this share of the profits to what the committee takes back, as fines. */
export const REPEAT_CLAWBACK = 0.25;
/** Months the committee sits before it reports. */
export const INQUIRY_MONTHS = 6;
/** Share of the profits the committee makes you pay back to the railroads. */
export const CLAWBACK = 0.5;

export interface Shell {
  name: string;
  founded: number;
  /** Margin paid out to you so far. */
  profits: number;
  /** Margin taken from each railroad, for restitution. */
  skimmed: Record<string, number>;
  /** How much talk there is: it grows with what you take and fades slowly. */
  exposure: number;
  /** Shares have been placed with congressmen. */
  congress: boolean;
  /** Highest markup ever billed: it sets how hard the committee comes down. */
  worst?: number;
  /** The story is out and the company is finished. */
  exposed?: boolean;
  /** Year it was exposed. */
  closedYear?: number;
  /** Months until the committee reports. */
  inquiry?: number;
  /** Companies of yours exposed before this one was organized. */
  strikes?: number;
  /** Shares of the company placed with members, by body (Congress or a state): fractions of the whole. The rest is yours. */
  placed?: Record<string, number>;
  /** How much of the company you mean to place, all told. */
  allot?: number;
  /** Its officers. */
  officers?: Partial<Record<ShellRole, ShellOfficer>>;
  /** Railroad shares the company took in payment and keeps, by road. */
  stock?: Record<string, number>;
  /** Face of railroad bonds it took in payment and keeps, by road. */
  bonds?: Record<string, number>;
  /** What it has paid out to you, all told: margins, dividends, coupons and sales. */
  paid?: number;
  /** What it has paid out to the members who hold its shares. */
  paidOut?: number;
  /** The house that granted its charter. */
  charter?: string;
  /** Bosses and parties who were given shares: fractions of the whole. */
  friends?: ShellFriend[];
  /** Cash in the company's own hands. */
  treasury?: number;
  /** Capital you have paid in, less what you have drawn out. */
  capital?: number;
  /** How much of what it earns it pays out at once. */
  payout?: PayoutRule;
  /** Its books, year by year. */
  books?: Record<string, ShellYear>;
}

export type PayoutRule = 'all' | 'half' | 'none';
export const PAYOUT_RATE: Record<PayoutRule, number> = { all: 1, half: 0.5, none: 0 };
export const PAYOUT_LABEL: Record<PayoutRule, string> = { all: 'Pay out everything', half: 'Pay out half, keep half', none: 'Keep it all in the treasury' };

/** A year of the company's books. */
export interface ShellYear {
  /** What it billed the railroads for work done. */
  billed: number;
  /** What the work really cost: the gangs, the iron and the subcontractors. */
  work: number;
  /** The difference, its margin. */
  margin: number;
  /** Of the margin, what it took in the roads' bonds and shares rather than cash. */
  inPaper: number;
  /** Coupons and dividends on the paper it holds. */
  paper: number;
  /** Paper it sold, and cash from mergers. */
  sales: number;
  /** Its officers' salaries. */
  salaries: number;
  /** Salaries you paid from your own pocket when the treasury ran dry. */
  fromYou: number;
  /** Paid out to you. */
  toYou: number;
  /** Paid out to the others who hold its shares. */
  toOthers: number;
  /** Earnings kept in the treasury. */
  kept: number;
  /** Capital you paid in. */
  paidIn: number;
}

const blankYear = (): ShellYear => ({ billed: 0, work: 0, margin: 0, inPaper: 0, paper: 0, sales: 0, salaries: 0, fromYou: 0, toYou: 0, toOthers: 0, kept: 0, paidIn: 0 });

/** This year's page of the books. */
export function bookYear(state: RailGameState, s: Shell): ShellYear {
  const b = (s.books ??= {});
  return (b[state.year] ??= blankYear());
}

export type ShellRole = 'president' | 'treasurer' | 'counsel';
export const SHELL_ROLES: ShellRole[] = ['president', 'treasurer', 'counsel'];

export interface ShellOfficer {
  name: string;
  /** 0 to 1. */
  skill: number;
  /** A month. */
  salary: number;
  /** A line about him. */
  blurb: string;
}

export const ROLE_LABEL: Record<ShellRole, string> = { president: 'President', treasurer: 'Treasurer', counsel: 'Counsel' };
export const ROLE_DUTY: Record<ShellRole, string> = {
  get president() { return isJapan(eraOf()) ? 'Sees the company\'s shares into the hands of the men who decide in Tokyo, where they will do most good. Without him none go to them.' : isGermany(eraOf()) ? 'Sees the company\'s shares into the hands of the men who decide for the Customs Union, or later in the Reichstag, where they will do most good. Without him none go to them.' : `Sees the company's shares into the hands of members of ${CONGRESS}, where they will do most good. Without him none go to ${inNation(eraOf(), 'Washington', 'Westminster', 'Berlin', 'Tokyo')}.`; },
  treasurer: 'Keeps two sets of books, so the contracts look above board and reporters find less to print. Without him the talk builds half as fast again.',
  counsel: 'Fights the suits and the committee, keeps you out of jail, and talks the fines and the clawback down. He helps with every suit against you, not only this company\'s.',
};

/** How far your company may be placed with members, all told. */
export const ALLOTS = [0, 0.1, 0.2, 0.3, 0.4];

const BLURBS: Record<ShellRole, string[]> = {
  president: ['Knows every member who boards at Willard\'s, and what each would like.', 'A former congressman, which opens doors and closes mouths.', 'A Boston shovel maker with friends on both sides of the aisle.'],
  treasurer: ['Keeps the books in a hand no auditor has ever followed.', 'Trained at a Wall Street bank that has since failed, for reasons he does not discuss.', 'Honest in his habits and careful in his omissions.'],
  counsel: ['Has argued before the Supreme Court and dined with half of it.', 'A Philadelphia lawyer in every sense the phrase allows.', 'Young, sharp and expensive, and not yet famous enough to be careful.'],
};

/** Three men who would take the post this year, fixed for the game. */
export function shellCandidates(state: RailGameState, role: ShellRole): ShellOfficer[] {
  const out: ShellOfficer[] = [];
  for (let k = 0; k < 3; k++) {
    let h = (state.seed ^ Math.imul(state.year, 2654435761) ^ (k * 40503) ^ (role.length * 97)) >>> 0;
    for (let n = 0; n < role.length; n++) h = Math.imul(h ^ role.charCodeAt(n), 16777619) >>> 0;
    const r = (salt: number) => (((Math.imul(h ^ salt, 2246822519) >>> 0) ^ (h >>> 13)) >>> 0) / 2 ** 32;
    const skill = Math.round((0.3 + 0.6 * r(1)) * 100) / 100;
    const salary = Math.round((400 + skill * 1_600) / 50) * 50 * (role === 'counsel' ? 1.25 : 1);
    out.push({ name: officerName(state.scenarioId, `${state.seed}|shell|${role}|${state.year}`, k, state.year), skill, salary: priced(state, Math.round(salary)), blurb: BLURBS[role][Math.floor(r(4) * 3)]! });
  }
  return out;
}

export function shellOfficer(state: RailGameState, role: ShellRole): ShellOfficer | undefined {
  return state.shell?.officers?.[role];
}

/** What the officers draw a month. */
export function shellSalaries(s: Shell | undefined): number {
  return Object.values(s?.officers ?? {}).reduce((a, o) => a + (o?.salary ?? 0), 0);
}

/** What the company's counsel takes off your legal troubles: 0 for none, near half for the best. */
export function shellCounselWorth(state: RailGameState): number {
  const c = state.shell?.officers?.counsel;
  return c ? 0.5 * c.skill : 0;
}

/** Shares of the company placed with members, all told. */
export function placedShare(s: Shell): number {
  return Object.values(s.placed ?? {}).reduce((a, b) => a + b, 0) + (s.congress && !(s.placed?.[CONGRESS]) ? 0.1 : 0) + friendsShare(s);
}

/** Shares given to bosses and parties, all told. */
export function friendsShare(s: Shell): number {
  return (s.friends ?? []).reduce((a, f) => a + f.share, 0);
}

/** Your own share of the company, and of all it pays out. */
export function ownShare(s: Shell): number {
  return Math.max(0, 1 - placedShare(s));
}

/** Placed in Congress, and in the state houses. */
export function placedIn(s: Shell): { congress: number; states: number } {
  const congress = (s.placed?.[CONGRESS] ?? 0) + (s.congress && !(s.placed?.[CONGRESS]) ? 0.1 : 0) + (s.friends ?? []).filter((f) => f.body === CONGRESS).reduce((a, f) => a + f.share, 0);
  return { congress, states: placedShare(s) - congress };
}

/** Money paid out of the company: your share to you, the rest to the others who hold its shares. Mutates the state. */
export function distribute(state: RailGameState, s: Shell, amount: number): number {
  if (amount <= 0) return 0;
  const yours = Math.round(amount * ownShare(s));
  state.cash += yours;
  noteIllicit(state, 'ring', yours);
  s.paid = (s.paid ?? 0) + yours;
  s.paidOut = (s.paidOut ?? 0) + (amount - yours);
  const y = bookYear(state, s);
  y.toYou += yours;
  y.toOthers += amount - yours;
  return yours;
}

/**
 * Money the company earns: what its rule says is paid out at once, the rest kept in its treasury.
 * Booked as coupons and dividends ('paper') or as sales; margins are booked where they are taken. Mutates the state.
 */
export function payOut(state: RailGameState, s: Shell, amount: number, kind?: 'paper' | 'sales'): number {
  if (amount <= 0) return 0;
  const y = bookYear(state, s);
  if (kind) y[kind] += amount;
  const kept = Math.round(amount * (1 - PAYOUT_RATE[s.payout ?? 'all']));
  if (kept > 0) {
    s.treasury = (s.treasury ?? 0) + kept;
    y.kept += kept;
  }
  return distribute(state, s, amount - kept);
}

/** Why the treasury can't take or give so much, or null. Positive pays capital in, negative draws a dividend out. */
export function capitalProblem(state: RailGameState, amount: number): string | null {
  if (!shellActive(state)) return 'You have no construction company.';
  if (!Number.isFinite(amount) || Math.round(amount) === 0) return 'Name a sum.';
  if (amount > 0 && state.cash < amount) return 'You do not have the cash.';
  if (amount < 0 && (state.shell!.treasury ?? 0) < -amount) return 'The treasury does not hold so much.';
  return null;
}

/** Pay capital into the company, or draw a dividend from its treasury, shared among all who hold its shares. Mutates the state. */
export function moveCapital(state: RailGameState, amount: number, news: RailNews[]): void {
  const s = state.shell!;
  const n = Math.round(amount);
  if (n > 0) {
    state.cash -= n;
    s.treasury = (s.treasury ?? 0) + n;
    s.capital = (s.capital ?? 0) + n;
    bookYear(state, s).paidIn += n;
    return;
  }
  s.treasury = (s.treasury ?? 0) + n;
  s.capital = Math.max(0, (s.capital ?? 0) + n);
  const yours = distribute(state, s, -n);
  news.push({ kind: 'finance', text: `${s.name} pays a dividend of ${coin(-n)} from its treasury, ${coin(yours)} to you${yours < -n ? ', the rest to the others who hold its shares' : ''}.` });
}

/** What the company is worth to you: your share of its treasury and the paper it holds. */
export function shellWorth(state: RailGameState): number {
  const s = state.shell;
  if (!s || s.exposed) return 0;
  return (shellPortfolioWorth(state) + (s.treasury ?? 0)) * ownShare(s);
}

/** Who may still be cut in, and for how much, after the founding. */
export function giftOffers(state: RailGameState) {
  const s = state.shell;
  if (!s || s.exposed) return [];
  return foundingOffers(state, s.charter ?? '').filter((o) => !o.required || !(s.friends ?? []).some((f) => f.kind === o.kind && f.id === o.id && f.body === o.body)).map((o) => ({ ...o, required: false }));
}

export function giftProblem(state: RailGameState, key: string, share: number): string | null {
  const s = state.shell;
  if (!s || s.exposed) return 'You have no construction company.';
  const o = giftOffers(state).find((x) => x.key === key);
  if (!o) return 'They are not to be had.';
  if (!GIFT_SHARES.includes(share)) return 'Name a slice.';
  if (placedShare(s) + Math.max(0, (s.allot ?? 0) - placedShare(s)) + share > GIFT_CAP + 1e-9) return `No more than ${Math.round(GIFT_CAP * 100)}% may be in other hands.`;
  return null;
}

/** Cut a boss, a party or members in with a slice of the company, from your own share. Mutates the state. */
export function giveShares(state: RailGameState, key: string, share: number, news: RailNews[]): void {
  const s = state.shell!;
  const o = giftOffers(state).find((x) => x.key === key)!;
  if (o.kind === 'members') {
    (s.placed ??= {})[o.body] = (s.placed[o.body] ?? 0) + share;
  } else {
    const f = (s.friends ??= []).find((x) => x.kind === o.kind && x.id === o.id && x.body === o.body);
    if (f) f.share += share;
    else s.friends.push({ kind: o.kind, id: o.id, body: o.body, share, since: state.year });
  }
  news.push({ kind: 'politics', text: `${o.label} take${o.kind === 'boss' ? 's' : ''} ${Math.round(share * 1000) / 10}% of ${s.name}. You keep ${Math.round(ownShare(s) * 1000) / 10}%.` });
}

/** Why it can't sell so many of the shares it holds, or null. */
export function shellSellProblem(state: RailGameState, railroad: string, shares: number): string | null {
  const s = state.shell;
  if (!s || s.exposed) return 'You have no construction company.';
  if (!state.companies[railroad]) return 'That road no longer exists.';
  if (!Number.isInteger(shares) || shares <= 0) return 'Name a number of shares.';
  if ((s.stock?.[railroad] ?? 0) < shares) return 'The company does not hold so many.';
  return null;
}

/** The company sells railroad shares it took in payment, and pays the money out. Mutates the state. */
export function shellSell(state: RailGameState, railroad: string, shares: number, news: RailNews[]): number {
  const s = state.shell!;
  const c = state.companies[railroad]!;
  // A block that size weighs on the price as it goes.
  const price = c.price * Math.max(0.85, 1 - (shares / Math.max(1, c.shares)) * 0.5);
  const got = Math.round(shares * price);
  s.stock![railroad] = (s.stock![railroad] ?? 0) - shares;
  if (s.stock![railroad]! <= 0) delete s.stock![railroad];
  c.price = Math.max(1, Math.round(c.price * (1 - (shares / Math.max(1, c.shares)) * 0.3) * 8) / 8);
  const yours = payOut(state, s, got, 'sales');
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  const kept = got - Math.round(got * PAYOUT_RATE[s.payout ?? 'all']);
  news.push({ kind: 'finance', text: `${s.name} sells ${shares.toLocaleString('en-US')} ${short} shares for ${coin(got)}, ${coin(yours)} to you${yours + kept < got ? ', some to the others who hold its shares' : ''}${kept > 0 ? `, ${coin(kept)} kept in its treasury` : ''}.` });
  return got;
}

/** What a contractor's bond counts for, against its face. */
export const SHELL_BOND_QUOTE = 0.9;

/** What the paper it keeps is worth at the market. */
export function shellPortfolioWorth(state: RailGameState): number {
  const s = state.shell;
  if (!s || s.exposed) return 0;
  let w = 0;
  for (const [id, n] of Object.entries(s.stock ?? {})) w += n * (state.companies[id]?.price ?? 0);
  for (const face of Object.values(s.bonds ?? {})) w += face * SHELL_BOND_QUOTE;
  return w;
}

/** Coupons on the bonds it keeps, paid each month, and paid out. Mutates the state. */
function shellCoupons(state: RailGameState, s: Shell): void {
  let due = 0;
  for (const [id, face] of Object.entries(s.bonds ?? {})) {
    const c = state.companies[id];
    if (!c || c.receivership > 0) continue;
    due += (face * CONTRACTOR_BOND_RATE) / 12;
  }
  payOut(state, s, Math.round(due), 'paper');
}

/** Dividends a road declares on the shares the company keeps. Mutates the state. */
export function shellDividend(state: RailGameState, railroad: string, perShare: number): void {
  const s = state.shell;
  const n = s && !s.exposed ? s.stock?.[railroad] ?? 0 : 0;
  if (n > 0 && perShare > 0) payOut(state, s!, Math.round(n * perShare), 'paper');
}

/** Officers are paid from the treasury, and from your pocket when it runs dry, or walk out. Mutates the state. */
function payOfficers(state: RailGameState, s: Shell, news: RailNews[]): void {
  for (const role of SHELL_ROLES) {
    const o = s.officers?.[role];
    if (!o) continue;
    const fromCo = Math.min(o.salary, Math.max(0, s.treasury ?? 0));
    const fromYou = o.salary - fromCo;
    if (state.cash >= fromYou) {
      s.treasury = (s.treasury ?? 0) - fromCo;
      state.cash -= fromYou;
      const y = bookYear(state, s);
      y.salaries += o.salary;
      y.fromYou += fromYou;
      continue;
    }
    delete s.officers![role];
    news.push({ kind: 'personal', text: `${o.name}, ${ROLE_LABEL[role].toLowerCase()} of ${s.name}, goes unpaid and resigns.` });
  }
}

/** Shares placed with members each month by the president, in Congress, and by your lobbyist, in the states he works. */
export const PLACE_PACE = { congress: 0.004, perSkill: 0.012, states: 0.006 } as const;

/** The president and your lobbyist see more of the company into members' hands, up to what you allot. Mutates the state. */
function spreadShares(state: RailGameState, s: Shell, news: RailNews[]): void {
  const room = () => Math.max(0, (s.allot ?? 0) - placedShare(s));
  if (room() <= 1e-6) return;
  const placed = (s.placed ??= {});
  const pres = s.officers?.president;
  if (pres) {
    const step = Math.min(room(), PLACE_PACE.congress + PLACE_PACE.perSkill * pres.skill);
    placed[CONGRESS] = (placed[CONGRESS] ?? 0) + step;
  }
  const l = hired(state);
  if (l && room() > 1e-6) {
    const states = lobbyTargets(state).filter((b) => b !== CONGRESS && LEGISLATURES[b]);
    const where = (states.length ? states : l.network.filter((b) => b !== CONGRESS && LEGISLATURES[b])).slice(0, 4);
    for (const b of where) placed[b] = (placed[b] ?? 0) + Math.min(room(), PLACE_PACE.states / where.length);
  }
  if (room() <= 1e-6) news.push({ kind: 'politics', text: `The last of the ${s.name} shares you set aside are placed. ${Math.round(placedShare(s) * 100)}% of the company is now in the hands of members, who will share in what it pays.` });
}

/** Members who hold its shares are friends of yours where they sit. Mutates the state. */
function friendsInOffice(state: RailGameState, s: Shell): void {
  const inf = (state.lobbyInfluence ??= {});
  for (const [b, f] of Object.entries(s.placed ?? {})) {
    if (f <= 0) continue;
    inf[b] = Math.max(inf[b] ?? 0, Math.min(2, f * 25));
  }
  for (const f of s.friends ?? []) {
    if (f.fell || !LEGISLATURES[f.body]) continue;
    inf[f.body] = Math.max(inf[f.body] ?? 0, Math.min(2, f.share * friendPull(state, f)));
  }
}

/** How much a friend's slice moves his house: a party that holds it most, a boss still at work, a party out of power little. */
export function friendPull(state: RailGameState, f: ShellFriend): number {
  if (f.fell) return 0;
  if (f.kind === 'boss') return state.bosses?.fallen[f.id] ? 0 : 30;
  const h = houseOf(state, f.body);
  return h && control(h).party === f.id ? 25 : 8;
}

/** Talk a fallen boss's books bring the company, for each point of it he held. */
export const FALLEN_BOSS_TALK = 0.6;

/** A boss who held shares falls, and his books name the company. Mutates the state. */
function fallenFriends(state: RailGameState, s: Shell, news: RailNews[]): void {
  for (const f of s.friends ?? []) {
    if (f.kind !== 'boss' || f.fell || !state.bosses?.fallen[f.id]) continue;
    f.fell = true;
    const b = BOSSES[f.id];
    // A boss who simply retired takes his secrets with him.
    if (b && state.bosses.fallen[f.id]! > b.to) continue;
    s.exposure += FALLEN_BOSS_TALK * f.share * 100 * severityOf(s);
    news.push({ kind: 'scandal', text: `The papers have ${b?.name ?? 'the boss'}'s books, and ${s.name} is in them, with ${Math.round(f.share * 1000) / 10}% of its shares in his name. Reporters start asking who else holds them.` });
  }
}

/** Companies of yours the papers have already exposed. */
export function strikesOf(state: RailGameState): number {
  return (state.pastShells?.length ?? 0) + (state.shell?.exposed ? 1 : 0);
}

/** How much hotter a company runs for its owner's record: 1 for a first offender. */
export function severityOf(s: Shell): number {
  return 1 + REPEAT_SEVERITY * (s.strikes ?? 0);
}

/** What organizing a company costs in cash, squaring those who must be squared with cash. A second company needs a straw man in front, and lawyers who charge for their nerve. */
export function shellCost(state: RailGameState, plan: FoundingPlan = {}): number {
  return foundingSums(state, plan, strikesOf(state)).cash;
}

/** What the committee will take back from this company, as a share of its profits. */
export function clawbackShare(s: Shell): number {
  return clawbackFor(s.worst ?? 1.2) + REPEAT_CLAWBACK * (s.strikes ?? 0);
}

export function shellActive(state: RailGameState): boolean {
  return !!state.shell && !state.shell.exposed;
}

/** Markups from older saves. */
const LEGACY_MARKUPS: Record<string, number> = { modest: 1.15, fat: 1.4, outrageous: 1.8 };

export function markupOf(name: string | undefined): number {
  return MARKUPS[name ?? ''] ?? LEGACY_MARKUPS[name ?? ''] ?? 1;
}

/** Talk each $100,000 of margin raises: a little skim goes unnoticed, a fat one is the talk of the press gallery. */
export function heatOf(markup: number): number {
  const pct = Math.round((markup - 1) * 100);
  return pct <= 5 ? 0.3 : pct <= 10 ? 1 : pct <= 20 ? 3 : 7;
}

/** Monthly chance an engineer or auditor spots the padding while contracts run, by markup. */
export function auditChance(markup: number): number {
  const pct = Math.round((markup - 1) * 100);
  return pct <= 5 ? 0.002 : pct <= 10 ? 0.006 : pct <= 20 ? 0.015 : 0.035;
}

/** Share of the profits the committee makes you repay, by the worst markup you charged. */
export function clawbackFor(worst: number): number {
  return worst <= 1.1 ? CLAWBACK : worst <= 1.2 ? 0.75 : 1;
}

/** How much talk there is, in words. */
export function exposureWord(exposure: number): string {
  if (exposure < 1) return 'Nobody is asking questions.';
  if (exposure < 4) return 'There is talk in the press gallery.';
  if (exposure < 8) return 'Reporters are asking questions about your contracts.';
  return 'A newspaper is digging through your books.';
}

/** Monthly chance a newspaper breaks the story. */
export function exposeChance(state: RailGameState): number {
  const s = state.shell;
  if (!s || s.exposed) return 0;
  // Talk builds up across contracts and fades slowly; padding on work still running can be spotted any month.
  const running = state.projects.filter((p) => p.spec?.contractor === 'shell' && p.stage === 'building' && !p.held).map((p) => markupOf(p.spec?.markup));
  const audit = running.length ? auditChance(Math.max(...running)) * (1.2 - 0.7 * (s.officers?.treasurer?.skill ?? 0)) : 0;
  const base = s.exposure * 0.004 + (s.exposure > 1 ? state.notoriety * 0.0003 : 0) + audit;
  return Math.min(0.3, base * quietFactor(s) * severityOf(s) * difficultyOf(state).legal);
}

/** How much the members who hold its shares keep the story down: 1 for none, as low as 0.3. */
export function quietFactor(s: Shell): number {
  const { congress, states } = placedIn(s);
  return 1 - Math.min(0.5, congress * 4) - Math.min(0.25, states * 2);
}

/** How fast the talk builds for the books it keeps: a good treasurer slows it, none at all speeds it. */
export function booksFactor(s: Shell): number {
  return 1.4 - 0.8 * (s.officers?.treasurer?.skill ?? 0);
}

export function shellProblem(state: RailGameState, name: string, plan: FoundingPlan = {}): string | null {
  const s = state.shell;
  if (s && !s.exposed) return 'You already own a construction company.';
  if (!name.trim()) return 'Give it a name.';
  return foundingSums(state, plan, strikesOf(state)).problem;
}

/** Organize the company: pay the lawyers, the fee and those squared in cash, cut the rest in, and pay in its capital. Mutates the state. */
export function organizeShell(state: RailGameState, name: string, plan: FoundingPlan, news: RailNews[]): void {
  const strikes = strikesOf(state);
  const sums = foundingSums(state, plan, strikes);
  const { friends, placed } = foundingHolders(state, plan, sums.charter);
  state.cash -= sums.cash;
  if (state.shell) (state.pastShells ??= []).push(state.shell);
  const s: Shell = {
    name: name.trim().slice(0, 48), founded: state.year, profits: 0, skimmed: {}, exposure: 0, congress: false, charter: sums.charter,
    treasury: sums.capital, capital: sums.capital,
    ...(friends.length ? { friends } : {}), ...(Object.keys(placed).length ? { placed } : {}), ...(strikes ? { strikes } : {}),
  };
  state.shell = s;
  if (sums.capital > 0) bookYear(state, s).paidIn += sums.capital;
  const names = [...friends.map(friendLabel), ...Object.keys(placed).map((b) => `members of ${b}`)];
  news.push({ kind: 'personal', text: `${s.name} is organized under ${sums.charter === 'England' ? 'an English' : `a ${sums.charter}`} charter${sums.squaring > 0 ? `, after ${coin(sums.squaring)} changes hands in the right rooms` : ''}.${names.length ? ` Shares go to ${names.join(', ')}. You keep ${Math.round(ownShare(s) * 1000) / 10}%.` : ''}${sums.capital > 0 ? ` You pay in ${coin(sums.capital)} of capital.` : ''}` });
}

export function congressProblem(state: RailGameState): string | null {
  if (!shellActive(state)) return 'You have no construction company.';
  if (state.shell!.congress) return 'The shares are already placed.';
  if (state.cash < priced(state, CONGRESS_COST)) return 'You do not have the cash.';
  return null;
}

/** Your company's margin on a month's work: paid to you. Mutates the state. */
export function takeMargin(state: RailGameState, p: Project, spend: number): void {
  takeMarginOn(state, p.railroad, p.spec?.markup, spend);
}

/**
 * Your company's margin on any contract it holds for a railroad: track, works or a change of gauge. Mutates the state.
 * Paid in cash, the margin is paid straight out. Paid in the road's bonds or new shares, the company sells
 * what it needs to pay the gangs and keeps its margin in the paper, for you to hold or sell.
 */
export function takeMarginOn(state: RailGameState, railroad: string, markupName: string | undefined, spend: number, paper?: { bonds: number; shares: number }): void {
  const s = state.shell;
  if (!s || s.exposed) return;
  const markup = markupOf(markupName);
  const keep = 1 - 1 / markup;
  const margin = Math.round(spend * keep);
  const bonds = Math.round((paper?.bonds ?? 0) * keep);
  const shares = Math.round((paper?.shares ?? 0) * keep);
  const c = state.companies[railroad];
  const inPaper = bonds + shares * (c?.price ?? 0) * 0.75;
  const y = bookYear(state, s);
  y.billed += Math.round(spend);
  y.work += Math.round(spend) - margin;
  y.margin += margin;
  y.inPaper += Math.min(margin, Math.round(inPaper));
  payOut(state, s, Math.max(0, margin - Math.round(inPaper)));
  if (bonds > 0) (s.bonds ??= {})[railroad] = (s.bonds[railroad] ?? 0) + bonds;
  if (shares > 0) (s.stock ??= {})[railroad] = (s.stock[railroad] ?? 0) + shares;
  s.profits += margin;
  s.skimmed[railroad] = (s.skimmed[railroad] ?? 0) + margin;
  noteLoot(state, railroad, margin);
  s.exposure += (margin / 100_000) * heatOf(markup) * severityOf(s) * booksFactor(s) * cover(state, railroad, 'ring');
  s.worst = Math.max(s.worst ?? 1, markup);
}

/** Whether an exposé brings a committee: members named in the books always do; otherwise only a sum big enough beside the roads. */
export function shellHearing(state: RailGameState, s: Shell, rng: Rng): boolean {
  const { congress, states } = placedIn(s);
  return congress > 0 || states > 0 || rng.chance(inquiryChance(state, Object.keys(s.skimmed), s.profits));
}

/** How hard the exposé lands, by what was taken against the size of the roads. Members named in the books make it full weight. */
export function shellWeight(state: RailGameState, s: Shell): number {
  const { congress, states } = placedIn(s);
  const w = stakesWeight(state, Object.keys(s.skimmed), s.profits);
  return congress > 0 || states > 0 ? Math.max(1, w) : w;
}

/** The charges a committee on a construction company puts to you. */
export function shellReasons(s: Shell, lines: string): string[] {
  const { congress, states } = placedIn(s);
  return [
    `${coin(s.profits)} skimmed through ${s.name}${lines ? ` (${lines})` : ''}`,
    ...(congress > 0 ? [inNation(eraOf(), 'Congressmen held its shares', 'Members of Parliament held its shares', 'Officials held its shares', 'Officials held its shares')] : []),
    ...(states - friendsShare(s) > 1e-9 ? [isJapan(eraOf()) ? 'Governors and assemblymen held its shares' : isGermany(eraOf()) ? 'Councilors held its shares' : 'State legislators held its shares'] : []),
    ...(s.friends ?? []).map((f) => `${friendLabel(f)} held ${Math.round(f.share * 1000) / 10}% of it`),
    ...(s.strikes ? ['A repeat offense'] : []),
  ];
}

function expose(state: RailGameState, news: RailNews[], hearing: boolean): void {
  const s = state.shell!;
  const { network } = worldOf(state);
  s.exposed = true;
  s.closedYear = state.year;
  if (hearing) s.inquiry = INQUIRY_MONTHS;
  else if ((s.treasury ?? 0) > 0) {
    // No committee sits: the company is wound up and its treasury shared among its owners.
    const left = s.treasury!;
    s.treasury = 0;
    distribute(state, s, left);
  }
  const { congress, states } = placedIn(s);
  const weight = shellWeight(state, s);
  state.notoriety = Math.min(100, state.notoriety + Math.round((15 + ((s.worst ?? 1.2) - 1) * 50 + (congress > 0 ? 15 : 0) + (states > 0 ? 8 : 0)) * severityOf(s) * weight * baronFx(state, 'shellNotoriety')));
  // The members who held its shares go quiet and stay away.
  const inf = state.lobbyInfluence ?? {};
  for (const b of [...Object.keys(s.placed ?? {}), ...(s.friends ?? []).map((f) => f.body)]) if (inf[b]) inf[b] = inf[b]! * 0.3;
  for (const id of Object.keys(s.skimmed)) {
    const c = state.companies[id];
    if (c) c.price = Math.max(2, Math.round(c.price * (1 - 0.2 * Math.min(1, weight)) * 8) / 8);
  }
  // The work goes on with honest contractors, at what it really costs.
  for (const p of state.projects) {
    if (p.spec?.contractor !== 'shell') continue;
    p.cost = Math.round(p.spent + (p.cost - p.spent) / markupOf(p.spec.markup));
    p.spec = { ...p.spec, contractor: DEFAULT_SPEC.contractor, markup: undefined };
  }
  for (const w of [...(state.works ?? []), ...(state.regauges ?? [])]) {
    if (!w.markup) continue;
    w.cost = Math.round(w.spent + (w.cost - w.spent) / markupOf(w.markup));
    delete w.markup;
  }
  const lines = Object.keys(s.skimmed).map((id) => network.railroads.get(id)?.short).filter(Boolean).join(', ');
  news.push({
    ...(hearing ? { pop: 'inquiry' as const, reasons: shellReasons(s, lines) } : { pop: 'exposed' as const }),
    kind: 'scandal',
    text: `${inNation(state.scenarioId, 'The Sun', 'The Times', 'The Cologne Gazette', 'The Jiji Shimpo')} prints the books of ${s.name} and names you as its owner${s.strikes ? `, behind a straw man. It is the ${s.strikes === 1 ? 'second' : s.strikes === 2 ? 'third' : 'latest'} such company of yours, and the editors are merciless` : ''}. You have taken ${coin(s.profits)} out of the ${lines || 'railroads you run'} through padded construction contracts. ${congress > 0 ? inNation(state.scenarioId, 'Worse, it names the congressmen who took shares, and the House orders an inquiry. ', 'Worse, it names the members who took shares, and the House orders an inquiry. ', 'Worse, it names the officials who took shares, and the minister orders an inquiry. ', 'Worse, it names the officials who took shares, and the minister orders an inquiry. ') : hearing ? inNation(state.scenarioId, 'Congress orders an inquiry. ', 'Parliament orders an inquiry. ', 'The minister orders an inquiry. ', 'The minister orders an inquiry. ') : `It is a sharp practice the papers enjoy for a week, but too small a sum for ${inNation(state.scenarioId, 'Congress', 'Parliament', 'the ministers', 'the ministers')} to sit over. `}${(s.friends ?? []).length ? `${friendLabel(s.friends![0]!)}${s.friends!.length > 1 ? ' and others' : ''} are named among its owners. ` : states > 0 ? inNation(state.scenarioId, 'State legislators are on the list too. ', 'Committee members are on the list too. ', 'Councilors are on the list too. ', 'Governors are on the list too. ') : ''}${hearing ? 'The shares fall and the shareholders want their money back.' : 'The shares dip.'}`,
  });
}

/** The talk grows or fades; the story may break; the committee reports. Mutates the state. */
export function shellMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  for (const old of state.pastShells ?? []) inquiryMonth(state, old, news);
  const s = state.shell;
  if (!s) return;
  if (s.exposed) {
    inquiryMonth(state, s, news);
    return;
  }
  if (rng.chance(exposeChance(state))) {
    expose(state, news, shellHearing(state, s, rng));
    const s2 = state.shell!;
    const weight = Math.min(1, shellWeight(state, s2));
    for (const [id, amount] of Object.entries(s2.skimmed)) {
      offence(state, rng, news, { states: statesOf(state, id), severity: (0.2 + ((s2.worst ?? 1.2) - 1) + 0.2 * (s2.strikes ?? 0)) * weight, cause: `the ${s2.name} contracts`, suit: { railroad: id, damages: amount * 0.5 * severityOf(s2) } });
    }
    return;
  }
  s.exposure *= 0.995;
  // Paper in a road that no longer exists, from before mergers paid the company: written off.
  for (const book of [s.stock, s.bonds]) for (const id of Object.keys(book ?? {})) if (!state.companies[id]) delete book![id];
  fallenFriends(state, s, news);
  shellCoupons(state, s);
  payOfficers(state, s, news);
  spreadShares(state, s, news);
  friendsInOffice(state, s);
}

/** The committee sits on an exposed company, and in time reports. Mutates the state. */
function inquiryMonth(state: RailGameState, s: Shell, news: RailNews[]): void {
  if (s.inquiry && s.inquiry > 0) {
    s.inquiry -= 1;
    if (s.inquiry === 0) {
      const total = Object.values(s.skimmed).reduce((a, b) => a + b, 0);
      const owed = Math.round(s.profits * clawbackShare(s) * counselFactor(state));
      // The company's own treasury is seized first; you make up the rest.
      const fromCo = Math.min(owed, Math.max(0, s.treasury ?? 0));
      s.treasury = (s.treasury ?? 0) - fromCo;
      const paid = fromCo + Math.min(owed - fromCo, Math.max(0, state.cash));
      state.cash -= paid - fromCo;
      // What is left in its treasury is wound up and shared among its owners.
      if ((s.treasury ?? 0) > 0) {
        const left = s.treasury!;
        s.treasury = 0;
        distribute(state, s, left);
      }
      for (const [id, amount] of Object.entries(s.skimmed)) {
        const c = state.companies[id];
        if (c && total > 0) c.treasury += (paid * amount) / total;
      }
      const lines = Object.keys(s.skimmed).map((id) => worldOf(state).network.railroads.get(id)?.short).filter(Boolean).join(', ');
      news.push({ pop: 'inquiry', reasons: shellReasons(s, lines), kind: 'scandal', text: `The committee reports on ${s.name}. ${placedIn(s).congress > 0 ? 'Two congressmen are censured and ' : ''}You are ordered to repay ${coin(owed)} to the railroads${paid < owed ? `, and hand over the ${coin(paid)} you have` : ''}. ${s.strikes ? 'The fines are heavier for a man who has done it before. ' : ''}${s.officers?.counsel ? `${s.officers.counsel.name} argues the sum down and keeps you out of the dock. ` : ''}No one goes to prison.` });
    }
  }
}

/** A man who knew of the construction contracts talks: the reporters have their story half written. Mutates the state. */
export function ringTalk(state: RailGameState): void {
  const s = state.shell;
  if (s && !s.exposed) s.exposure += 4;
}
