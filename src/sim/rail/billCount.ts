import type { Rng } from '../rng';
import { BLOC_ORDER, BLOCS, blocShares, hasBlocs, type BlocId } from './blocs';
import { memberLean, membersOf, type Member } from './members';
import { houseOf } from './parties';
import { CONGRESS } from './politics';
import { officialsOf, officialPrice } from './charters';
import { opinionIn } from './opinion';
import { legalChance } from './difficulty';
import { offence } from './legal';
import { BILLS, type BillTrack, type FederalMove } from './federal';
import type { RailGameState, RailNews } from './railGame';
import { PLAYER } from './control';
import { noteExposed, noteMoney, polKey } from './politicians';
import { memberScore, noteDeed, regard } from './politicalMemory';
import { pullWord } from './politicians';
import { heatIn, HEAT_ON_NERVE, noteSpend } from './backlash';
import { blocRail } from './blocTimes';

// Bills in stages, with a count (roadmap step 7.2). Where a house has blocs
// and named members, a bill goes first to the railroad committee, then to the
// floor, then to the vote. The chairman can keep a bill he dislikes in
// committee, and a bill nobody much wants dies there; a man who sees him can
// change his mind, if he is the kind who can be seen. The count shows how
// the house stands, bloc by bloc and member by member, and the undecided
// thin out as the vote comes on. Your moves land on someone: a dinner brings
// over an undecided member, a speech moves a bloc. Underneath, the bill's
// support still decides the vote exactly as it did, so the odds are the
// same; the count is how it looks from the gallery.

export type Stage = 'committee' | 'floor' | 'vote';

export const STAGE_TITLE: Record<Stage, string> = { committee: 'In committee', floor: 'On the floor', vote: 'To the vote' };

/** The first third of a session is the committee's. */
export function billStage(monthsLeft: number, session: number): Stage {
  if (monthsLeft <= 1) return 'vote';
  return monthsLeft > (session * 2) / 3 ? 'committee' : 'floor';
}

/** A member's vote as it stands. */
export type Vote = 'yes' | 'no' | 'open';

export interface BlocCount { bloc: BlocId; seats: number; yes: number; no: number; open: number }

export interface BillCount {
  stage: Stage;
  of: number;
  yes: number;
  no: number;
  open: number;
  blocs: BlocCount[];
  members: { member: Member; vote: Vote; swayed?: 1 | -1; /** What pulls him, and which way: 1 yours, -1 against you. */ pull?: { word: string; way: 1 | -1 } }[];
}

/** Share of the house still undecided: wide when a bill comes in, a few at the vote. */
export function undecided(monthsLeft: number, session: number): number {
  return 0.04 + 0.3 * Math.max(0, monthsLeft - 1) / Math.max(1, session - 1);
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/**
 * How a house stands on a bill. `dir` is +1 for a bill the railroads want
 * and -1 for one against them: a friendly bloc leans to vote for the one and
 * against the other. The blocs' leanings are set about the house's whole
 * support, so the count adds up to what the meter shows.
 */
export function billCount(state: RailGameState, body: string, b: BillTrack, dir: 1 | -1, session: number): BillCount | null {
  if (!hasBlocs(state, body)) return null;
  const house = houseOf(state, body);
  if (!house) return null;
  const of = Object.values(house.seats).reduce((a, n) => a + n, 0);
  const shares = blocShares(state, body);
  const mean = BLOC_ORDER.reduce((a, k) => a + shares[k] * blocRail(state, body, k), 0);
  const p = 0.5 + b.support / 2;
  const u = undecided(b.monthsLeft, session);
  const blocs: BlocCount[] = BLOC_ORDER.map((k) => {
    const seats = Math.round(shares[k] * of);
    const pb = clamp(p + (blocRail(state, body, k) - mean) * dir * 0.3, u / 2, 1 - u / 2);
    const yes = Math.max(0, Math.round(seats * (pb - u / 2)));
    const no = Math.max(0, Math.min(seats - yes, Math.round(seats * (1 - pb - u / 2))));
    return { bloc: k, seats, yes, no, open: seats - yes - no };
  }).filter((x) => x.seats > 0);
  const yes = blocs.reduce((a, x) => a + x.yes, 0);
  const no = blocs.reduce((a, x) => a + x.no, 0);
  const members = membersOf(state, body).map((member) => {
    const s = b.swayed?.[member.id];
    const score = memberScore(state, body, member, b.support, b.side ?? dir, dir);
    const pull = pullWord(state, body, member);
    const edge = 0.05 + u / 2;
    const vote: Vote = s ? (s === 1 ? 'yes' : 'no') : score > edge ? 'yes' : score < -edge ? 'no' : 'open';
    return { member, vote, ...(s ? { swayed: s } : {}), ...(pull ? { pull } : {}) };
  });
  return { stage: billStage(b.monthsLeft, session), of, yes, no, open: Math.max(0, of - yes - no), blocs, members };
}

/** The tally at the vote, from the bill's support and the luck of the day. */
export function tally(of: number, final: number): [number, number] {
  const yes = clamp(Math.round(of * (0.5 + final / 2)), 0, of);
  // A bill that passes has more ayes than noes, however close.
  const ayes = final > 0 ? Math.max(yes, Math.floor(of / 2) + 1) : Math.min(yes, Math.floor(of / 2));
  return [ayes, of - ayes];
}

/** ", 61 to 39" for a house with a count, or '' elsewhere. */
export function tallyWords(state: RailGameState, body: string, final: number): string {
  if (!hasBlocs(state, body)) return '';
  const house = houseOf(state, body);
  if (!house) return '';
  const [ayes, noes] = tally(Object.values(house.seats).reduce((a, n) => a + n, 0), final);
  return `, ${ayes} to ${noes}`;
}

/** The railroad committee's chairman, as a member of the house. */
export function chairmanOf(state: RailGameState, body: string): Member | undefined {
  return membersOf(state, body).find((m) => m.role === 'chairman');
}

/** How the chairman stands on a bill: above 0 for it. */
export function chairFor(state: RailGameState, body: string, dir: 1 | -1, side: 1 | -1 = dir): number {
  const c = chairmanOf(state, body);
  return c ? memberScore(state, body, c, 0, side, dir) / 0.6 : 0;
}

/** Support at which the members take a bill out of a hostile chairman's hands. */
export const DISCHARGE = 0.4;
/** Where a chairman sets himself against a bill. */
export const CHAIR_HOSTILE = -0.2;
/** Under this a bill nobody much wants dies in a hostile committee. */
export const BURY_UNDER = 0.1;
/** What the chairman's report adds to a bill he favors after you saw him. */
export const CHAIR_REPORT = 0.06;

function hash(...parts: (string | number)[]): number {
  let x = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

/**
 * The committee reports. A chairman you saw does as he was paid to, unless
 * the members have the votes to take the bill out of his hands; otherwise a
 * hostile chairman keeps a weak bill in a drawer, the more surely the more he
 * dislikes it. Returns true when the bill dies in committee. Drawn from the
 * game's seed, not its dice, so the month's luck is unchanged.
 */
export function buriedInCommittee(state: RailGameState, body: string, b: BillTrack & { id: string }, dir: 1 | -1): boolean {
  if (body === CONGRESS || !chairmanOf(state, body)) return false;
  if (b.chair === 1) return false;
  if (b.chair === -1) return b.support < DISCHARGE;
  const f = chairFor(state, body, dir, b.side);
  if (f >= CHAIR_HOSTILE || b.support >= BURY_UNDER) return false;
  return hash(state.seed, body, b.id, state.year, state.month, 'committee') < Math.min(0.9, -f + 0.2);
}

/** What seeing the chairman costs: his price, as the officials' bribes are priced. */
export function chairmanCost(state: RailGameState, body: string): number {
  const o = officialsOf(body, state).find((x) => x.office === 'chairman');
  return o ? officialPrice(state, o) : 0;
}

/** Why you cannot see the chairman about a bill just now, or null. */
export function chairmanProblem(state: RailGameState, body: string, b: BillTrack | undefined, session: number): string | null {
  if (!b) return 'That bill is not before the legislature.';
  if (!hasBlocs(state, body) || body === CONGRESS) return 'There is no committee chairman to see.';
  const c = chairmanOf(state, body);
  if (!c) return 'There is no committee chairman to see.';
  if (billStage(b.monthsLeft, session) !== 'committee') return 'The bill is out of committee.';
  if (b.chair || b.chairAsked) return 'You have seen him on this bill.';
  if (c.temper === 'principled') return `${c.name} will not be seen about a bill.`;
  if (state.legal?.warrants.some((w) => w.state === body)) return `There is a warrant for your arrest in ${body}.`;
  if (state.cash < chairmanCost(state, body)) return 'You do not have the cash.';
  return null;
}

/** Odds a chairman agrees: a venal one always, an ambitious one when the public would not mind. */
export function chairmanOdds(state: RailGameState, body: string, side: 1 | -1, dir: 1 | -1): number {
  const c = chairmanOf(state, body);
  if (!c || c.temper === 'principled') return 0;
  if (c.temper === 'venal') return 1;
  // Asked to favor the railroads, he looks to the public's mood.
  return clamp(0.6 - heatIn(state, body) * HEAT_ON_NERVE + opinionIn(state, body) * 0.4 * side * dir + regard(state, { key: polKey(c.id, c.name) }) * 0.4, 0.1, 0.95);
}

/** Exposure of a visit to the chairman, before the difficulty. */
export const CHAIR_EXPOSURE = 0.06;

/**
 * See the chairman: pay him to report the bill favorably (side +1) or keep it
 * in committee (side -1). An ambitious man may refuse, and keeps nothing; a
 * paid one may talk. Mutates the state; the caller checks chairmanProblem.
 */
export function seeChairman(state: RailGameState, body: string, b: BillTrack, title: string, side: 1 | -1, dir: 1 | -1, rng: Rng, news: RailNews[]): void {
  const c = chairmanOf(state, body)!;
  b.chairAsked = true;
  b.side = side;
  const what = title.charAt(0).toLowerCase() + title.slice(1);
  if (!rng.chance(chairmanOdds(state, body, side, dir))) {
    news.push({ kind: 'politics', text: `${c.name} hears you out on ${what} and promises nothing. He has his own career to think of.` });
    return;
  }
  const cost = chairmanCost(state, body);
  state.cash -= cost;
  noteSpend(state, body, cost);
  state.notoriety = Math.min(100, state.notoriety + 3);
  b.chair = side;
  noteMoney(state, polKey(c.id, c.name), { what: side === 1 ? `To report ${what}` : `To bury ${what}`, amount: cost, by: PLAYER });
  noteDeed(state, polKey(c.id, c.name), 'paid');
  if (side === 1) b.support = clamp(b.support + CHAIR_REPORT, -1, 1);
  news.push({ kind: 'politics', text: side === 1
    ? `${c.name}, chairman of the railroad committee, will report ${what} favorably.`
    : `${c.name}, chairman of the railroad committee, will keep ${what} in his drawer, unless the members take it from him.` });
  if (rng.chance(legalChance(state, CHAIR_EXPOSURE))) {
    b.chair = undefined;
    noteExposed(state, polKey(c.id, c.name));
    b.support = clamp(b.support - 0.1 * side, -1, 1);
    state.notoriety = Math.min(100, state.notoriety + 10);
    news.push({ kind: 'scandal', text: `${c.name}'s clerk tells the papers what you paid the chairman over ${what}. The committee sends it to the floor with a report against you.` });
    offence(state, rng, news, { states: [body], severity: 0.3, cause: 'corrupting the legislature' });
  }
}

/** Moves that bring over one member, and those that move a bloc. */
const ONE_MAN: FederalMove[] = ['dinners', 'callIn', 'senator', 'dirt'];
const A_BLOC: FederalMove[] = ['testify', 'campaign', 'press', 'gallery'];

/**
 * After a move, name who it reached: an undecided member who comes over to
 * your side, or the bloc that listened. The bill's support has already moved;
 * this records the man (so the count shows him with you) and tells the papers.
 * Returns the words to add to the move's news, and the member it reached.
 */
export function swayFrom(state: RailGameState, body: string, b: BillTrack, move: FederalMove, side: 1 | -1, dir: 1 | -1, session: number, debtor?: string): { text: string; id?: string } {
  const none = { text: '' };
  const count = billCount(state, body, b, dir, session);
  if (!count) return none;
  const want: Vote = side === 1 ? 'yes' : 'no';
  if (ONE_MAN.includes(move)) {
    // A debt is called in from the man who owes it.
    const pick = (debtor && count.members.find((x) => x.member.id === debtor)) || count.members
      .filter((x) => x.vote !== want && !x.swayed && (move === 'dirt' ? x.member.role === 'chairman' : x.member.temper !== 'principled'))
      // The nearest to your side first: an undecided man before an opponent.
      .sort((x, y) => (x.vote === 'open' ? 0 : 1) - (y.vote === 'open' ? 0 : 1) || side * dir * (memberLean(state, body, y.member) - memberLean(state, body, x.member)))[0];
    if (!pick) return none;
    (b.swayed ??= {})[pick.member.id] = side;
    const home = pick.member.home !== body ? ` for ${pick.member.home}` : '';
    return { text: `${pick.member.name}${home} comes over to your side.`, id: pick.member.id };
  }
  if (A_BLOC.includes(move)) {
    const bloc = [...count.blocs].filter((x) => x.open > 0).sort((x, y) => y.open - x.open)[0];
    return bloc ? { text: `The ${BLOCS[bloc.bloc].plural.toLowerCase().replace(/s?$/, (s) => (s ? 's\'' : '\'s'))} members are listening.` } : none;
  }
  return none;
}

/** Which way a bill before Congress runs for the railroads. */
export const federalDir = (id: string): 1 | -1 => (BILLS[id as keyof typeof BILLS]?.good ? 1 : -1);
