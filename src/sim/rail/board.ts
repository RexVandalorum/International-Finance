import { gaugesMeet } from './network';
import { directorRepaid, isDirectorLoan } from './directorLoans';
import { baronLender, isBaronLoan } from './lenders';
import { bondQuote, writeDownBonds } from './wrecking';
import { askConsent, consentPending } from './stateBills';
import { retireBonds, bondLedger, RETIRE_PREMIUM } from './banks';
import { blockHeld, canvassCost, CANVASS_SWING, COMMITTEE_LOOT, controllerName, countVotes, inTrust, partedFrom, LOOT_FADE, lootShare, poorResults, PLAYER, BOARD } from './control';
import { barred } from './darkArts';
import { hash } from './executives';
import { offence, SUIT_MONTHS, suitVenue, statesOf } from './legal';
import { Rng } from '../rng';
import { absorb, mergerTerms, mixOf, mixProblem, mixWords, type MergerMix } from './merger';
import { baronActive } from './rivals';
import { splitWords } from './scrip';
import { closelyHeld, creditDividend, MONTH_NAMES, recordDeal, rescaleHolding, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import type { RailScenario } from './types';
import { coin } from './money';
import { joiningBarred } from './monopolies';

// The board of directors. Every road's board sits once a year, in the month
// of its annual meeting. Where you run the road, or hold a twentieth of its
// stock, you may put up your own men for its nine seats and lay the large
// questions before it: calling in the bonds, refusing to pay them, a special
// dividend, or an offer for a connecting road. With a majority of the seats
// the board does as you ask. With a few, your men must talk the rest round.

export const BOARD_SEATS = 9;
/** The share of a road's stock that gets you into its board meeting. */
export const BOARD_STAKE = 0.05;
/** What it costs you to put up a slate and solicit proxies for it. */
export const SLATE_COST = 5_000;
/** Bonds struck off when a road repudiates. */
export const REPUDIATION_CUT = 0.5;
/** Years no banking house will sell a repudiating road's bonds. */
export const REPUDIATION_YEARS = 6;
export const REPUDIATION_NOTORIETY = 12;

export type Motion = 'retireDebt' | 'repudiate' | 'convert' | 'dividend' | 'split' | 'reverseSplit' | 'merge';

/** A share must sell this high before the board will split it two for one. */
export const SPLIT_PRICE = 120;
/** No split may leave a share selling under this: SPLIT_PRICE over two. */
export const SPLIT_FLOOR = SPLIT_PRICE / 2;
/** The ratios a board may split at: new shares for each old one. */
export const SPLIT_RATIOS = [1.5, 2, 3] as const;
/** A share must sell under this before the board will consolidate it. */
export const REVERSE_SPLIT_PRICE = 25;
/** The ratios a board may consolidate at: one new share for every two, five or ten. */
export const REVERSE_RATIOS = [0.5, 0.2, 0.1] as const;
/** The parts of its bonded debt a board may offer to turn into stock: a quarter, a half, or the whole. */
export const CONVERT_PARTS = [0.25, 0.5, 1] as const;
/** Bondholders give up a sure coupon, so the new shares go to them this far under the market. */
export const CONVERT_DISCOUNT = 0.1;
/** Under this the shares are too cheap to offer: the bondholders would take the road. */
export const CONVERT_FLOOR = 5;

export const MOTIONS: Record<Motion, { label: string; blurb: string }> = {
  retireDebt: { label: 'Retire debt', blurb: 'Call in the most costly bonds with the cash the treasury can spare, at a 5% premium.' },
  convert: { label: 'Convert bonds', blurb: 'Offer the bondholders new shares for their bonds, a quarter, half or all of the debt, at 10% under the market. The interest is gone for good, the stock is spread thinner, and you take shares for any of the bonds you hold.' },
  repudiate: { label: 'Repudiate debt', blurb: 'Refuse to pay half the bonds. The interest falls at once, the bondholders sue, and no house sells the road\'s bonds for six years.' },
  dividend: { label: 'Special dividend', blurb: 'Pay out a quarter of the treasury\'s spare cash to the shareholders, you among them.' },
  split: { label: 'Split the stock', blurb: 'Give every holder more shares for each one, three for two, two for one or three for one. The price falls to match and small buyers can afford it again, the road\'s nominal capital grows, and the papers call it water.' },
  reverseSplit: { label: 'Reverse split', blurb: 'Call in the shares and give one new share for every two, five or ten. The price rises to match, the stock looks respectable again, and holders of odd shares are paid for them in cash.' },
  merge: { label: 'Offer a merger', blurb: 'Offer for a connecting road of the same gauge, at 15% over the market, in treasury cash, the proceeds of a bond issue, this road\'s shares, or a mixture. The other board must accept, and likes money better than paper.' },
};

const money = (n: number) => `${coin(n)}`;

function stake(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return c ? (state.holdings[id] ?? 0) / c.shares : 0;
}

/** Whether you have a place at this road's board at all. */
export function onBoard(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && c.receivership === 0 && (c.controller === PLAYER || stake(state, id) >= BOARD_STAKE);
}

/** Whether this road's annual meeting calls you in when it sits: every road does unless you have said otherwise. */
export function callsYou(state: RailGameState, id: string): boolean {
  return !state.uncalled?.includes(id);
}

/** Whether this road's board is sitting this month and will hear you. */
export function boardOpen(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && !state.finished && onBoard(state, id) && c.meetingMonth === state.month && !done(c, state.year, 'adjourned');
}

/** Whether you have adjourned this year's meeting: the vote is in and the board has risen. */
export function adjourned(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && done(c, state.year, 'adjourned');
}

/** Close the meeting now: the vote is held if nobody has called it, the seats are settled, and the board rises for the year. Mutates the state. */
export function adjournBoard(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  if (!voted(state, id)) electBoard(state, id, news);
  seatOne(state, id, news);
  mark(c, state.year, 'adjourned');
}

/** Seats a vote held today would leave your men, as the meeting stands: with your slate if it is up, without it if not. */
export function seatsAfterVote(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c) return 0;
  if (c.controller === PLAYER) return countVotes(state, id).winner === 'management' ? seatsFor(state, id) : Math.min(4, seatsFor(state, id));
  if (c.challenge) return seatsFor(state, id);
  return Math.min(c.directors ?? 0, 4, seatsFor(state, id));
}

/** Seats a vote held today would give your men. Directors are chosen by cumulative voting, so a minority gets its share. */
export function seatsFor(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  const v = countVotes(state, id);
  if (c.controller === PLAYER) {
    const share = v.management / Math.max(1, v.management + v.challenger);
    return Math.max(5, Math.min(BOARD_SEATS, Math.round(BOARD_SEATS * share)));
  }
  const mine = barred(c) === PLAYER ? 0 : state.holdings[id] ?? 0;
  const votes = mine + v.publicVotes * (1 - v.loyalty);
  const share = votes / Math.max(1, mine + blockHeld(c) + v.publicVotes);
  return Math.max(0, Math.min(4, Math.round(BOARD_SEATS * share)));
}

/** Seats your men hold now. */
export function yourSeats(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c || !onBoard(state, id)) return 0;
  if (c.controller === PLAYER) return Math.max(5, c.directors ?? seatsFor(state, id));
  return Math.min(4, c.directors ?? 0);
}

function done(c: CompanyState, year: number, what: string): boolean {
  return c.motions?.year === year && c.motions.done.includes(what);
}

function mark(c: CompanyState, year: number, what: string): void {
  if (c.motions?.year !== year) c.motions = { year, done: [] };
  c.motions.done.push(what);
}

/** Whether the shareholders have voted at this year's meeting: until they have, nothing else is taken up. */
export function voted(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && done(c, state.year, 'vote');
}

/** Whether this year's vote went through on its own, with nobody standing against the sitting board. */
export function votedUnopposed(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && done(c, state.year, 'unopposed');
}

export function voteProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!c) return 'No such road.';
  if (!boardOpen(state, id)) return 'The board is not sitting.';
  if (voted(state, id)) return 'The shareholders have voted this year.';
  return null;
}

/** Chance shareholders of a road earning nothing turn out its sitting board, for a baron with a block or an independent board. */
export const OUST_CHANCE = 0.45;

/**
 * The shareholders vote: the nine seats by cumulative voting, and with them the chair. A road earning
 * nothing is apt to throw out its sitting board. Mutates the state.
 */
export function electBoard(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const { network, scenario } = worldOf(state);
  const rr = network.railroads.get(id)!;
  if (c.lease) {
    // A leased road's shareholders only collect the rental: the lessee runs the line whoever they elect.
    mark(c, state.year, 'vote');
    c.challenge = false;
    return;
  }
  const name = (who: string) => controllerName(scenario, who);
  const cap = (s: string) => s.replace(/^./, (m) => m.toUpperCase());
  mark(c, state.year, 'vote');
  const votes = countVotes(state, id);
  const tally = `${Math.round(votes.challenger).toLocaleString('en-US')} votes to ${Math.round(votes.management).toLocaleString('en-US')}`;
  const barons = () => seatTable(state, id).filter((s) => s.who !== PLAYER && s.who !== BOARD && s.who !== c.controller);
  const baronLine = () => {
    const b = barons();
    return b.length ? ` ${b.map((x) => `${cap(name(x.who))}'s men take ${x.seats}`).join(', ')}.` : '';
  };
  if (c.controller === PLAYER) {
    if (votes.winner === 'challenger') {
      const rival = standingBarons(state, id).sort((a, b) => (c.stakes[b] ?? 0) - (c.stakes[a] ?? 0))[0];
      const winner = c.rivalCanvass ?? rival ?? BOARD;
      const share = votes.management / Math.max(1, votes.management + votes.challenger);
      c.controller = winner;
      c.payout = 0.75;
      c.maintenance = 'normal';
      c.directors = Math.min(4, Math.round(BOARD_SEATS * share));
      const looted = c.looted ?? 0;
      news.push({ pop: 'lost', kind: 'control', railroad: id, text: winner === BOARD
        ? `You lose the chair of the ${rr.name}, ${tally} against you. ${poorResults(c) ? 'The road has earned nothing, and the' : 'The'} shareholders put in an independent board.`
        : c.rivalCanvass === winner
          ? `You lose the chair of the ${rr.name}. ${cap(name(winner))} brings his proxies to the annual meeting and outvotes you, ${tally}.`
          : `You lose the chair of the ${rr.name}. The shareholders vote with ${name(winner)}, ${tally}${poorResults(c) ? ', tired of a road that earns nothing' : ''}.` });
      // The new board opens the books and goes to law for what your firms took.
      if (looted > 0) {
        const rng = new Rng(Math.floor(hash(`${state.seed}|${id}|${state.year}|ousted`) * 2 ** 31) + 1);
        offence(state, rng, news, { states: [], severity: 0, cause: `what your firms took from the ${rr.short}`, suit: { railroad: id, damages: looted } });
      }
      delete c.looted;
    } else {
      c.directors = seatsFor(state, id);
      if (c.looted) c.looted = Math.round(c.looted * (1 - LOOT_FADE)) || undefined;
      news.push({ kind: 'control', railroad: id, text: `The ${rr.short} shareholders return your men to ${c.directors} of the ${BOARD_SEATS} seats, ${Math.round(votes.management).toLocaleString('en-US')} votes to ${Math.round(votes.challenger).toLocaleString('en-US')}.${baronLine()}` });
    }
  } else if (c.challenge) {
    const won = seatsFor(state, id);
    if (votes.winner === 'challenger' || won > BOARD_SEATS / 2) {
      const before = name(c.controller);
      c.controller = PLAYER;
      c.directors = Math.max(won, Math.floor(BOARD_SEATS / 2) + 1);
      news.push({ pop: 'won', kind: 'control', railroad: id, text: `Your slate carries the ${rr.short} meeting, ${tally}, and seats ${c.directors} of your men among the ${BOARD_SEATS} directors. You take the president's chair from ${before}.` });
    } else {
      c.directors = won;
      news.push({ kind: 'control', railroad: id, text: won > 0
        ? `Your slate goes before the ${rr.short} shareholders, ${tally}, and the cumulative vote seats ${won} of your men among the ${BOARD_SEATS} directors, short of a majority.${baronLine()}`
        : `Your slate goes before the ${rr.short} shareholders, ${tally}, and wins no seat.${baronLine()}` });
    }
  } else if (c.directors) {
    // Your men not standing again keep only the seats the vote would give them anyway.
    const kept = Math.min(c.directors, 4, seatsFor(state, id));
    if (kept < c.directors) news.push({ kind: 'control', railroad: id, text: `With no slate of yours standing, your men keep ${kept} of the ${BOARD_SEATS} seats on the ${rr.short} board.` });
    c.directors = kept;
  }
  // A road that earns nothing: the shareholders may turn out the sitting board.
  if (c.controller !== PLAYER && poorResults(c) && hash(`${state.seed}|${id}|${state.year}|oust`) < OUST_CHANCE) {
    const rival = standingBarons(state, id).filter((b) => b !== c.controller).sort((a, b) => (c.stakes[b] ?? 0) - (c.stakes[a] ?? 0))[0];
    const after = rival ?? (c.controller !== BOARD ? BOARD : null);
    if (after) {
      const before = name(c.controller);
      c.controller = after;
      news.push({ kind: 'control', railroad: id, text: `The ${rr.short} has earned nothing, and its shareholders turn out ${before}. ${after === BOARD ? 'An independent board takes the chair.' : `${cap(name(after))} takes the chair.`}` });
    }
  }
  c.challenge = false;
  c.canvassed = false;
  delete c.rivalCanvass;
}

/** Each meeting closes at the month's end: a vote nobody called is held then. Mutates the state. */
export function closeMeetings(state: RailGameState, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.meetingMonth !== state.month || c.receivership > 0 || inTrust(state, c)) continue;
    if (!voted(state, id) && (c.controller === PLAYER || c.challenge || onBoard(state, id))) electBoard(state, id, news);
    c.canvassed = false;
    c.challenge = false;
    delete c.rivalCanvass;
  }
}

/** Whether a motion, or the slate, has been put this year. */
export function motionDone(state: RailGameState, id: string, what: Motion | 'slate' | 'delegated' | 'vote'): boolean {
  const c = state.companies[id];
  return !!c && done(c, state.year, what);
}

/** A baron's men on a board: those of any baron holding a twentieth of the stock, and the management's. */
export interface SeatHolder {
  /** A baron's id, the board's own men ('board'), or you ('player'). */
  who: string;
  seats: number;
}

/** Barons who hold enough of a road to stand for its board. */
function standingBarons(state: RailGameState, id: string): string[] {
  const c = state.companies[id]!;
  const { scenario } = worldOf(state);
  return Object.entries(c.stakes)
    .filter(([who, n]) => who !== BOARD && who !== PLAYER && n >= c.shares * BOARD_STAKE && !partedFrom(state, id, who) && scenario.barons.some((b) => b.id === who && baronActive(state, b)))
    .map(([who]) => who);
}

/** Every seat on the board, by whose men hold it: you, the barons with a twentieth of the stock, and the management. */
export function seatTable(state: RailGameState, id: string): SeatHolder[] {
  const c = state.companies[id];
  if (!c) return [];
  const mine = yourSeats(state, id);
  const rest = BOARD_SEATS - mine;
  const v = countVotes(state, id);
  const myVotes = barred(c) === PLAYER ? 0 : state.holdings[id] ?? 0;
  const total = Math.max(1, myVotes + blockHeld(c) + v.publicVotes);
  const parties: { who: string; votes: number }[] = [];
  const mgmt = c.controller && c.controller !== PLAYER ? c.controller : BOARD;
  let others = 0;
  for (const b of standingBarons(state, id)) {
    if (b === mgmt) continue;
    const votes = c.stakes[b]! + (c.rivalCanvass === b ? v.publicVotes * CANVASS_SWING : 0);
    parties.push({ who: b, votes });
    others += votes;
  }
  parties.push({ who: mgmt, votes: Math.max(1, total - myVotes - others) });
  // Cumulative voting: the seats go by the largest remainders.
  const sum = parties.reduce((s, p) => s + p.votes, 0);
  const raw = parties.map((p) => ({ ...p, exact: (rest * p.votes) / sum }));
  const out = raw.map((p) => ({ who: p.who, seats: Math.floor(p.exact) }));
  let left = rest - out.reduce((s, p) => s + p.seats, 0);
  const order = raw.map((p, k) => ({ k, frac: p.exact - Math.floor(p.exact) })).sort((a, b) => b.frac - a.frac);
  for (const { k } of order) {
    if (left <= 0) break;
    out[k]!.seats += 1;
    left -= 1;
  }
  return [...(mine > 0 ? [{ who: PLAYER, seats: mine }] : []), ...out.filter((p) => p.seats > 0)];
}

/** Whether a baron's men will vote against a motion. They like money paid out; they hate debts refused, paper watered and roads they hold swallowed. */
export function opposes(state: RailGameState, baron: string, id: string, motion: Motion, target?: string): boolean {
  if (motion === 'repudiate') return true;
  if (motion === 'split') return true;
  // A baron with stock and none of the bonds sees his share of the road watered for the bondholders.
  if (motion === 'convert') return (state.companies[id]?.stakes[baron] ?? 0) > 0 && !(state.baronBonds?.[baron]?.[id]?.face);
  if (motion === 'merge') return !!target && (state.companies[target]?.stakes[baron] ?? 0) > 0 ? true : (state.companies[id]?.stakes[baron] ?? 0) > 0;
  return false;
}

/** Seats held by barons who will fight this motion. */
export function opposition(state: RailGameState, id: string, motion: Motion, target?: string): SeatHolder[] {
  return seatTable(state, id).filter((s) => s.who !== PLAYER && s.who !== BOARD && opposes(state, s.who, id, motion, target));
}

/** What a baron spends to take a fight with his fellow directors to court. */
export const INJUNCTION_COST = 25_000;

/**
 * The meetings open: barons with a stake decide whether to canvass for proxies, and the board is elected
 * before any motion is put. Mutates the state.
 */
export function openMeetings(state: RailGameState, news: RailNews[]): void {
  const { network, scenario } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.meetingMonth !== state.month || c.receivership > 0) continue;
    const rr = network.railroads.get(id);
    if (!rr) continue;
    const name = (who: string) => controllerName(scenario, who);
    const cost = canvassCost(state, id);
    const v = countVotes(state, id);
    const swing = v.publicVotes * CANVASS_SWING;
    if (c.controller === PLAYER) {
      // The biggest baron on the list canvasses against you when the proxies would put him in reach.
      const rival = standingBarons(state, id).sort((a, b) => (c.stakes[b] ?? 0) - (c.stakes[a] ?? 0))[0];
      // On a road you have just chartered the shareholders give you time to build: no baron canvasses against you yet.
      if (rival && !v.grace && (state.baronCash[rival] ?? 0) >= cost * 2 && v.challenger + 2 * swing > v.management) {
        state.baronCash[rival] = (state.baronCash[rival] ?? 0) - cost;
        c.rivalCanvass = rival;
        news.push({ kind: 'control', railroad: id, tab: 'railroads', text: `${name(rival)}'s agents are going round the ${rr.short} shareholders for their proxies, to vote against you at this month's meeting. Canvass them yourself, or buy more stock, before the meeting closes.` });
      } else if (!c.rivalCanvass && lootShare(state, id) >= COMMITTEE_LOOT) {
        // With no baron to lead them, shareholders who have watched you bleed the road form a committee and gather proxies themselves.
        c.rivalCanvass = BOARD;
        news.push({ kind: 'control', railroad: id, tab: 'railroads', text: `A ${rr.short} shareholders' committee is gathering proxies to turn you out at this month's meeting.` });
      }
    } else if (c.controller && c.controller !== BOARD && (c.challenge || v.challenger > v.management - swing)) {
      // A baron in the chair canvasses to keep it when your slate comes close.
      const baron = c.controller;
      if ((state.baronCash[baron] ?? 0) >= cost && v.challenger + swing > v.management) {
        state.baronCash[baron] = (state.baronCash[baron] ?? 0) - cost;
        c.rivalCanvass = baron;
        news.push({ kind: 'control', railroad: id, tab: 'railroads', text: `${name(baron)} sends agents round the ${rr.short} shareholders for proxies, to hold the chair against you.` });
      }
    }
    // On your own road with no baron standing and the shareholders content, there is no contest: the vote goes through at once.
    if (c.controller === PLAYER && !standingBarons(state, id).length && !c.rivalCanvass && countVotes(state, id).winner === 'management') {
      mark(c, state.year, 'unopposed');
      electBoard(state, id, news);
    }
  }
}

/** Word that the boards you sit on, or may sit on, meet this month. Mutates the news. */
export function callBoards(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!boardOpen(state, id)) continue;
    const rr = network.railroads.get(id);
    if (!rr) continue;
    news.push({
      kind: 'advice', tab: 'railroads', railroad: id,
      text: c.controller === PLAYER
        ? `The board of your ${rr.short} sits this month. Your men hold ${yourSeats(state, id)} of its ${BOARD_SEATS} seats. Put up your slate and lay your motions before it adjourns.`
        : `The board of the ${rr.short} sits this month, and your ${Math.round(stake(state, id) * 100)}% of its stock entitles you to be heard. Put up directors of your own and lay your motions before it adjourns.`,
    });
  }
}

/** After the annual meeting, the seats are what the vote and your stake allow. Mutates the state. */
export function seatDirectors(state: RailGameState, scenario: RailScenario, news: RailNews[]): void {
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id];
    if (!c || c.meetingMonth !== state.month || done(c, state.year, 'adjourned')) continue;
    seatOne(state, rr.id, news);
  }
}

/** The seats on one road after its meeting: what the vote and your stake allow. Mutates the state. */
function seatOne(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const rr = worldOf(state).network.railroads.get(id)!;
  if (!onBoard(state, id)) {
    if (c.directors) news.push({ kind: 'control', railroad: id, text: `Your men leave the board of the ${rr.short}. You no longer hold stock enough to keep them there.` });
    delete c.directors;
    return;
  }
  const can = seatsFor(state, id);
  if (c.controller === PLAYER) c.directors = Math.max(5, c.directors ?? can);
  // The vote has filled the seats for the year: the canvass and the slate that won them are spent, but the men stay.
  else if (voted(state, id)) return;
  else if (c.directors) {
    const kept = Math.min(c.directors, 4, Math.max(can, 1));
    if (kept < c.directors) news.push({ kind: 'control', railroad: id, text: `Your men now hold ${kept} of the ${BOARD_SEATS} seats on the ${rr.short} board.` });
    c.directors = kept;
  }
}

export function slateProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  if (!c || !rr) return 'No such road.';
  if (c.receivership > 0) return 'A receiver answers to the court, not to a board.';
  if (!onBoard(state, id)) return `You need ${Math.round(BOARD_STAKE * 100)}% of the stock to put up directors.`;
  if (c.meetingMonth !== state.month) return `The ${rr.short} board sits in ${MONTH_NAMES[c.meetingMonth - 1]}.`;
  if (c.controller === PLAYER) return 'Your men in the chair stand at the vote without a slate.';
  if (done(c, state.year, 'vote')) return 'The shareholders have voted this year.';
  if (c.challenge) return 'Your slate stands already.';
  if (barred(c) === PLAYER) return 'A court order keeps your shares out of the vote.';
  if (state.cash < slateCost(state, id)) return `Soliciting proxies costs ${money(SLATE_COST)}.`;
  return null;
}

/** What the vote on your directors costs now: nothing when you put up your slate earlier in the year. */
export function slateCost(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return c && c.controller !== PLAYER && c.challenge ? 0 : SLATE_COST;
}

/** Put your own men up against the sitting directors, for the vote when it is called. Mutates the state; the caller checks slateProblem first. */
export function runSlate(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const rr = worldOf(state).network.railroads.get(id)!;
  state.cash -= slateCost(state, id);
  mark(c, state.year, 'slate');
  c.challenge = true;
  news.push({ kind: 'control', railroad: id, text: `You put up your own slate for the ${rr.short} board. The shareholders decide it when the vote is called. A vote today would seat ${seatsFor(state, id)} of your men.` });
}

/** Cash a road could part with and still meet its interest. */
export function spareCash(c: CompanyState): number {
  return Math.max(0, c.treasury - Math.max(50_000, c.bondInterest / 2));
}

/** Bonds the board would call in: the most costly line, with half the spare cash. */
export function retireOffer(c: CompanyState): { index: number; amount: number; rate: number } | null {
  const line = bondLedger(c).sort((a, b) => b.rate - a.rate)[0];
  if (!line) return null;
  const amount = Math.floor(Math.min(line.amount, (spareCash(c) * 0.5) / (1 + RETIRE_PREMIUM)) / 10_000) * 10_000;
  return amount >= 10_000 ? { index: line.index, amount, rate: line.rate } : null;
}

export function specialDividend(c: CompanyState): number {
  return Math.floor((spareCash(c) * 0.25) / 1000) * 1000;
}

/** Roads this one could offer for: joined to it at some city, of its gauge, solvent, and not the same road. */
export function mergeTargets(state: RailGameState, id: string): string[] {
  const { network } = worldOf(state);
  const a = network.railroads.get(id);
  if (!a) return [];
  const mine = new Set(a.segments.flatMap((s) => [s.from, s.to]));
  return [...network.railroads.values()]
    .filter((z) => z.id !== id && gaugesMeet(z.gauge, a.gauge) && state.companies[z.id] && state.companies[z.id]!.receivership === 0)
    .filter((z) => z.segments.some((s) => mine.has(s.from) || mine.has(s.to)))
    .filter((z) => !state.projects.some((p) => p.railroad === z.id && p.stage === 'charter'))
    .map((z) => z.id);
}

/** How likely the other road's board is to take the offer. */
export function mergerChance(state: RailGameState, buyer: string, target: string, mix?: MergerMix): number {
  const t = state.companies[target];
  if (!t) return 0;
  if (t.controller === PLAYER) return 1;
  const { scenario } = worldOf(state);
  const baron = scenario.barons.find((b) => b.id === t.controller);
  // A baron does not sell his road; a plain board listens to the price and to its largest shareholder.
  const base = t.controller === BOARD || !baron || !baronActive(state, baron) ? 0.3 : 0.04;
  const mine = stake(state, target);
  const bigger = (state.companies[buyer]?.shares ?? 0) * (state.companies[buyer]?.price ?? 0) > t.shares * t.price ? 0.1 : -0.1;
  // Money in hand persuades a board more than paper does.
  const m = mixOf(mix);
  const sweet = m.cash * 0.2 + m.bonds * 0.12;
  return Math.max(0, Math.min(0.95, base + (poorResults(t) ? 0.2 : 0) + mine * 1.5 + bigger + sweet));
}

/** How likely this board is to carry your motion. */
export function motionChance(state: RailGameState, id: string, motion: Motion): number {
  const c = state.companies[id];
  if (!c) return 0;
  const seats = yourSeats(state, id);
  if (seats >= 5) return 1;
  if (seats < 1) return 0;
  const lean = motion === 'retireDebt' ? 0.25 : motion === 'convert' ? 0.15 : motion === 'dividend' ? 0.15 : motion === 'split' ? 0.2 : motion === 'reverseSplit' ? 0.2 : motion === 'merge' ? 0.1 : c.treasury < 0 || poorResults(c) ? 0.05 : -0.15;
  const against = opposition(state, id, motion).reduce((s, x) => s + x.seats, 0);
  return Math.max(0, Math.min(0.9, (seats / BOARD_SEATS) * 1.2 + lean - 0.1 * against));
}

/** Chance a baron who loses a vote on your board takes it to court and has it stopped. */
export function injunctionChance(state: RailGameState, id: string, motion: Motion, target?: string): number {
  const opp = opposition(state, id, motion, target).filter((s) => (state.baronCash[s.who] ?? 0) >= INJUNCTION_COST);
  const seats = opp.reduce((s, x) => s + x.seats, 0);
  return Math.min(0.5, 0.12 * seats);
}

export function motionProblem(state: RailGameState, id: string, motion: Motion, target?: string, mix?: MergerMix, ratio?: number): string | null {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  if (!c || !rr) return 'No such road.';
  if (c.receivership > 0) return 'A receiver answers to the court, not to a board.';
  if (!onBoard(state, id)) return `You need ${Math.round(BOARD_STAKE * 100)}% of the stock to be heard.`;
  if (c.meetingMonth !== state.month) return `The ${rr.short} board sits in ${MONTH_NAMES[c.meetingMonth - 1]}.`;
  if (!done(c, state.year, 'vote')) return 'Call the vote first. The shareholders choose the board before it takes up any business.';
  if (yourSeats(state, id) < 1) return 'You have no director on this board. Put up a slate before the vote next year.';
  if (done(c, state.year, motion)) return 'The board has voted on this already this year.';
  if (motion === 'retireDebt') {
    if (c.bonds < 10_000) return 'The road has no bonds to call in.';
    if (!retireOffer(c)) return 'The treasury has no cash to spare for it.';
  } else if (motion === 'repudiate') {
    if (c.bonds < 10_000) return 'The road has no bonds to repudiate.';
    if (c.repudiated) return 'The road has repudiated its bonds once already.';
  } else if (motion === 'convert') {
    const k = ratio ?? 0.5;
    if (!(CONVERT_PARTS as readonly number[]).includes(k)) return 'Choose a quarter, half or all of the bonds.';
    if (c.bonds < 10_000) return 'The road has no bonds to convert.';
    if (c.price < CONVERT_FLOOR) return `The shares must sell at ${coin(CONVERT_FLOOR)} or better before bondholders will take them.`;
  } else if (motion === 'dividend') {
    if (specialDividend(c) < 5_000) return 'The treasury has no cash to spare for it.';
  } else if (motion === 'split') {
    const k = ratio ?? 2;
    if (!(SPLIT_RATIOS as readonly number[]).includes(k)) return 'Choose three for two, two for one or three for one.';
    if (done(c, state.year, 'reverseSplit')) return 'The board has consolidated the stock this year already.';
    const need = SPLIT_FLOOR * k;
    if (c.price < need) return `The shares must sell at ${coin(need, 0)} or better before a ${splitWords(k)} split is worth the printing.`;
  } else if (motion === 'reverseSplit') {
    const k = ratio ?? 0.5;
    if (!(REVERSE_RATIOS as readonly number[]).includes(k)) return 'Choose one for two, one for five or one for ten.';
    if (done(c, state.year, 'split')) return 'The board has split the stock this year already.';
    if (c.price >= REVERSE_SPLIT_PRICE) return `The shares must sell under ${coin(REVERSE_SPLIT_PRICE)} before the board will call them in.`;
    if (c.price / k >= AUTO_SPLIT_PRICE) return `That would put a share over ${coin(AUTO_SPLIT_PRICE)}, where it is split again at once.`;
  } else if (motion === 'merge') {
    if (!target) return 'Name the road to offer for.';
    if (!mergeTargets(state, id).includes(target)) return 'The offer must be for a solvent, connecting road of the same gauge.';
    if (consentPending(state, target) || consentPending(state, id)) return 'A consolidation of these roads is already before the legislature.';
    const pay = joiningBarred(state, id, target) ?? mixProblem(state, id, target, mix);
    if (pay) return pay;
  } else return 'Unknown motion.';
  return null;
}

/** Lay a motion before the board. Mutates the state; the caller checks motionProblem first. */
export function putMotion(state: RailGameState, id: string, motion: Motion, target: string | undefined, news: RailNews[], name?: string, mix?: MergerMix, ratio?: number): void {
  const { network, scenario } = worldOf(state);
  const c = state.companies[id]!;
  const rr = network.railroads.get(id)!;
  mark(c, state.year, motion);
  const yours = c.controller === PLAYER;
  const the = yours ? 'your' : 'the';
  const luck = (what: string) => hash(`${state.seed}|${id}|${state.year}|board|${what}`);
  const what = motion === 'retireDebt' ? 'call in bonds' : motion === 'repudiate' ? 'repudiate the bonds' : motion === 'convert' ? `turn ${partWords(ratio ?? 0.5)} of the bonds into stock` : motion === 'dividend' ? 'pay a special dividend' : motion === 'split' ? `split the stock ${splitWords(ratio ?? 2)}` : motion === 'reverseSplit' ? `consolidate the stock ${splitWords(ratio ?? 0.5)}` : 'offer for a connecting road';
  const opp = opposition(state, id, motion, target);
  if (luck(motion) >= motionChance(state, id, motion)) {
    news.push({ kind: 'control', railroad: id, text: `Your men move to ${what} at the ${rr.short} board. The other directors vote it down${opp.length ? `, ${opp.map((o) => `${controllerName(scenario, o.who)}'s men`).join(' and ')} loudest against` : ''}.` });
    return;
  }
  // Outvoted, a baron's directors may go to a friendly judge.
  if (opp.length) {
    const fighter = opp.sort((a, b) => b.seats - a.seats)[0]!;
    if ((state.baronCash[fighter.who] ?? 0) >= INJUNCTION_COST && luck(`court-${motion}`) < injunctionChance(state, id, motion, target)) {
      state.baronCash[fighter.who] = (state.baronCash[fighter.who] ?? 0) - INJUNCTION_COST;
      news.push({ kind: 'control', railroad: id, text: `The ${rr.short} board votes to ${what}, but ${controllerName(scenario, fighter.who)}'s directors go to court the same afternoon. A judge enjoins it, and the motion is dead for the year.` });
      return;
    }
    news.push({ kind: 'control', railroad: id, text: `${controllerName(scenario, fighter.who).replace(/^t/, 'T')}'s men on the ${rr.short} board vote against the motion to ${what} and enter their protest in the minutes.` });
  }
  if (motion === 'retireDebt') {
    const offer = retireOffer(c)!;
    state.cash += directorRepaid(c, offer.index, offer.amount, RETIRE_PREMIUM);
    retireBonds(c, offer.index, offer.amount);
    news.push({ kind: 'finance', railroad: id, text: `The board of ${the} ${rr.short} votes to call in ${money(offer.amount)} of its ${(offer.rate * 100).toFixed(1)}% bonds, saving ${money(offer.amount * offer.rate)} a year in interest.` });
  } else if (motion === 'convert') {
    const t = convertBonds(state, id, ratio ?? 0.5);
    news.push({ kind: 'finance', railroad: id, text: `The board of ${the} ${rr.short} turns ${money(t.face)} of its bonds into ${t.newShares.toLocaleString('en-US')} new shares at ${coin(t.perShare, 2)}, saving ${money(t.interest)} a year in interest. There are now ${c.shares.toLocaleString('en-US')} shares, quoted at ${coin(c.price, 2)}.${t.toYou > 0 ? ` ${t.toYou.toLocaleString('en-US')} of the new shares are yours, for your bonds.` : ''}` });
  } else if (motion === 'dividend') {
    const total = specialDividend(c);
    c.treasury -= total;
    const per = total / c.shares;
    const toYou = per * (state.holdings[id] ?? 0);
    state.cash += toYou;
    creditDividend(state, id, toYou);
    for (const [who, n] of Object.entries(c.stakes)) if (scenario.barons.some((b) => b.id === who)) state.baronCash[who] = (state.baronCash[who] ?? 0) + n * per;
    news.push({ kind: 'dividend', railroad: id, text: `The board of ${the} ${rr.short} votes a special dividend of ${coin(per, 2)} a share, ${money(total)} in all.${toYou >= 1 ? ` ${money(toYou)} of it comes to you.` : ''}` });
  } else if (motion === 'split') {
    const k = ratio ?? 2;
    const before = c.price;
    splitShares(state, id, k);
    if (yours) state.notoriety = Math.min(100, state.notoriety + SPLIT_NOTORIETY);
    news.push({ kind: 'finance', railroad: id, text: `The board of ${the} ${rr.short} splits the stock ${splitWords(k)}. There are now ${c.shares.toLocaleString('en-US')} shares, quoted at ${coin(c.price, 2)} against ${coin(before, 2)} before.${(state.holdings[id] ?? 0) > 0 ? ` You hold ${(state.holdings[id] ?? 0).toLocaleString('en-US')} of them.` : ''} The Herald asks what stands behind the new certificates.` });
  } else if (motion === 'reverseSplit') {
    const k = ratio ?? 0.5;
    const before = c.price;
    const paid = splitShares(state, id, k);
    const held = state.holdings[id] ?? 0;
    news.push({ kind: 'finance', railroad: id, text: `The board of ${the} ${rr.short} consolidates the stock ${splitWords(k)}. There are now ${c.shares.toLocaleString('en-US')} shares, quoted at ${coin(c.price, 2)} against ${coin(before, 2)} before.${held > 0 ? ` You hold ${held.toLocaleString('en-US')} of them, worth what your old shares were.` : ''}${paid >= 1 ? ` Your odd shares are paid off in cash, ${money(paid)}.` : ''}` });
  } else if (motion === 'repudiate') {
    const struck = Math.round((c.bonds * REPUDIATION_CUT) / 1000) * 1000;
    const keep = 1 - struck / c.bonds;
    c.bonds -= struck;
    c.bondInterest *= keep;
    c.constructionBonds *= keep;
    for (const i of c.issues ?? []) i.amount *= keep;
    c.repudiated = state.year;
    c.price = Math.max(2, Math.round(c.price * 0.88 * 8) / 8);
    state.notoriety = Math.min(100, state.notoriety + (yours ? REPUDIATION_NOTORIETY : REPUDIATION_NOTORIETY / 2));
    let suit = '';
    if (yours) {
      state.legal ??= { suits: [], warrants: [] };
      const damages = Math.round((struck * 0.3) / 1000) * 1000;
      const venue = suitVenue(state, statesOf(state, id));
      state.legal.suits.push({ railroad: id, damages, months: SUIT_MONTHS, cause: `the repudiation of the ${rr.short}'s bonds`, state: venue });
      suit = ` The bondholders' committee sues you in the ${venue} courts for ${money(damages)}.`;
    }
    news.push({ ...(yours ? { pop: 'fraud' as const } : {}), kind: 'scandal', railroad: id, text: `The board of ${the} ${rr.short} repudiates ${money(struck)} of its bonds, declaring them issued without authority. The interest falls by half and the shares fall with the road's name. No banking house will sell its bonds for ${REPUDIATION_YEARS} years.${suit}` });
  } else {
    const z = network.railroads.get(target!)!;
    const t = state.companies[target!]!;
    const terms = mergerTerms(state, id, target!, mix)!;
    if (luck(`merge-${target}`) >= mergerChance(state, id, target!, mix)) {
      news.push({ kind: 'control', railroad: id, text: `The board of ${the} ${rr.short} offers ${coin(terms.perShare, 2)} a share for the ${z.name}, ${mixWords(terms, rr.short)}. The ${z.short} board ${t.controller === BOARD ? 'declines the offer' : 'will not hear of it'}.` });
      return;
    }
    // The state must consent; where none need, they join at once.
    if (askConsent(state, id, target!, mixOf(mix), name, news)) return;
    absorb(state, id, target!, mixOf(mix), news, name);
    // Men who sat on the old board come over with their shares.
    const cc = state.companies[id]!;
    if (cc.controller !== PLAYER && (state.holdings[id] ?? 0) > cc.shares / 2) cc.controller = PLAYER;
  }
}

/** A quarter, half or all, for the news. */
export function partWords(k: number): string {
  return k >= 1 ? 'all' : k >= 0.5 ? 'half' : 'a quarter';
}

/** What turning part of a road's bonds into stock would come to: the face, the new shares and their price, the interest saved, and the shares to you. */
export interface ConvertTerms {
  face: number;
  perShare: number;
  newShares: number;
  interest: number;
  /** New shares for the bonds you hold, bought on the Street or lent as a director. */
  toYou: number;
}

/** Your bonds in the road: those bought on the Street and your director's loans. */
function yourBondFace(state: RailGameState, id: string): number {
  const c = state.companies[id];
  const street = state.bondsHeld?.[id]?.face ?? 0;
  const lent = (c?.issues ?? []).filter(isDirectorLoan).reduce((s, i) => s + i.amount, 0);
  return street + lent;
}

export function convertTerms(state: RailGameState, id: string, k: number): ConvertTerms | null {
  const c = state.companies[id];
  if (!c || c.bonds < 1 || !(k > 0)) return null;
  const part = Math.min(1, k);
  const face = Math.round(c.bonds * part);
  const perShare = Math.max(1, Math.round(c.price * (1 - CONVERT_DISCOUNT) * 8) / 8);
  return {
    face, perShare,
    newShares: Math.round(face / perShare),
    interest: c.bondInterest * part,
    toYou: Math.round((yourBondFace(state, id) * part) / perShare),
  };
}

/**
 * Turn part of a road's bonds into new shares, pro rata across every issue
 * and every holder: you, the barons, your construction company and the public.
 * The price settles where the old stock and the bonds given up are worth
 * together. Mutates the state and returns the terms.
 */
export function convertBonds(state: RailGameState, id: string, k: number): ConvertTerms {
  const c = state.companies[id]!;
  const t = convertTerms(state, id, k)!;
  const part = t.face / c.bonds;
  const keep = 1 - part;
  const before = c.shares * c.price;
  const worth = t.face * bondQuote(state, id);
  // Your bonds become your shares, at what you paid for them.
  const street = state.bondsHeld?.[id];
  const lent = (c.issues ?? []).filter(isDirectorLoan).reduce((s, i) => s + i.amount, 0);
  const cost = (street ? street.cost * part : 0) + lent * part;
  if (street) street.cost *= keep;
  if (t.toYou > 0) {
    state.holdings[id] = (state.holdings[id] ?? 0) + t.toYou;
    recordDeal(state, { side: 'buy', id, qty: t.toYou, amount: Math.round(cost) });
  }
  for (const [baron, held] of Object.entries(state.baronBonds ?? {})) {
    const b = held[id];
    if (!b) continue;
    const got = Math.round((b.face * part) / t.perShare);
    if (got > 0) c.stakes[baron] = (c.stakes[baron] ?? 0) + got;
    b.cost *= keep;
  }
  // A baron who lent the road privately takes his shares the same way.
  for (const i of c.issues ?? []) {
    if (!isBaronLoan(i.bank)) continue;
    const baron = i.bank.slice(baronLender('').length);
    const got = Math.round((i.amount * part) / t.perShare);
    if (got > 0) c.stakes[baron] = (c.stakes[baron] ?? 0) + got;
  }
  const sh = state.shell;
  const shellFace = sh?.bonds?.[id] ?? 0;
  if (sh && shellFace > 0) {
    sh.bonds![id] = Math.round(shellFace * keep);
    if (sh.bonds![id]! < 1) delete sh.bonds![id];
    const got = Math.round((shellFace * part) / t.perShare);
    if (got > 0) (sh.stock ??= {})[id] = (sh.stock[id] ?? 0) + got;
  }
  writeDownBonds(state, id, keep);
  c.bonds -= t.face;
  c.bondInterest = Math.max(0, c.bondInterest * keep);
  c.constructionBonds = Math.min(c.constructionBonds * keep, c.bonds);
  for (const i of c.issues ?? []) i.amount *= keep;
  c.issues = c.issues?.filter((i) => i.amount > 0.5);
  if (c.bonds < 1) { c.bonds = 0; c.bondInterest = 0; c.constructionBonds = 0; }
  for (const h of [state.bondsHeld?.[id], ...Object.values(state.baronBonds ?? {}).map((x) => x[id])]) if (h) h.of = c.bonds;
  c.shares += t.newShares;
  c.price = Math.max(2, Math.round(((before + worth) / c.shares) * 8) / 8);
  return t;
}

/** What a split adds to your name for watering stock. */
export const SPLIT_NOTORIETY = 2;
/** A cheaper share finds new buyers: the extra demand a split draws in over the next months, on a road with stock in public hands. */
export const SPLIT_BUZZ = 0.06;

/**
 * k shares for one, for every holder: two for one by default, or under one
 * for a reverse split. A reverse split pays you for the odd shares left over
 * at the new price; returns what that came to. Mutates the state.
 */
export function splitShares(state: RailGameState, id: string, k = 2): number {
  const c = state.companies[id]!;
  if (!(k > 0) || k === 1) return 0;
  const owned = closelyHeld(state, id);
  c.shares = Math.max(1, Math.round(c.shares * k));
  // The price moves on the day; after a split the new small buyers come in over the months after, not all at once.
  c.price = Math.max(2, Math.round((c.price / k) * 8) / 8);
  c.split = (c.split ?? 1) * k;
  if (k > 1 && !owned) c.splitBuzz = (c.splitBuzz ?? 0) + SPLIT_BUZZ;
  c.priceHistory = c.priceHistory.map((p) => p / k);
  c.dividend /= k;
  for (const who of Object.keys(c.stakes)) c.stakes[who] = Math.round(c.stakes[who]! * k);
  // Shares held back in the road's own treasury split with the rest, so the reserve keeps its share of the stock.
  if (c.treasuryStock) c.treasuryStock = Math.round(c.treasuryStock * k);
  const sh = state.shell;
  if (sh?.stock?.[id]) sh.stock[id] = Math.round(sh.stock[id]! * k);
  // Your ledger keeps what you paid, over the new number of shares; a short and orders follow.
  rescaleHolding(state, id, k);
  let paid = 0;
  const had = state.holdings[id] ?? 0;
  if (had) {
    const exact = had * k;
    const whole = k > 1 ? Math.round(exact) : Math.floor(exact + 1e-9);
    state.holdings[id] = whole;
    // A reverse split leaves odd shares that no new certificate covers: the road buys them for cash.
    if (exact - whole > 1e-9) {
      paid = (exact - whole) * c.price;
      state.cash += paid;
      if (whole <= 0) {
        delete state.holdings[id];
        if (state.shareIncome?.[id] !== undefined) delete state.shareIncome[id];
      }
    }
  }
  return paid;
}

/** A share quoted above this is split without waiting for a motion, as the roads did when a price grew past the small buyer. */
export const AUTO_SPLIT_PRICE = 400;

/** Split every road whose shares sell above the line, two for one until they are back under it. Mutates the state. */
export function autoSplits(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.price < AUTO_SPLIT_PRICE || c.shares <= 0 || c.crown) continue;
    const before = c.price;
    let ways = 1;
    while (c.price >= AUTO_SPLIT_PRICE && ways < 64) {
      splitShares(state, id);
      ways *= 2;
    }
    const rr = network.railroads.get(id);
    const held = state.holdings[id] ?? 0;
    news.push({ kind: 'finance', railroad: id, text: `The ${rr?.short ?? id} splits its stock ${ways} for one, its shares having run to ${coin(before, 2)}. There are now ${c.shares.toLocaleString('en-US')} shares, quoted at ${coin(c.price, 2)}.${held > 0 ? ` You hold ${held.toLocaleString('en-US')} of them, worth what your old ones were.` : ''}` });
  }
}

/** What your men would do at this meeting if you left it to them. */
export function delegatePlan(state: RailGameState, id: string): (Motion | 'slate' | 'vote')[] {
  const c = state.companies[id];
  if (!c || !boardOpen(state, id) || done(c, state.year, 'delegated')) return [];
  const plan: (Motion | 'slate' | 'vote')[] = [];
  const seats = yourSeats(state, id);
  const toVote = !done(c, state.year, 'vote');
  if (toVote && !slateProblem(state, id) && seatsFor(state, id) > seats) plan.push('slate');
  if (toVote) plan.push('vote');
  const willSit = seats >= 1 || plan.includes('slate') || c.controller === PLAYER;
  if (!willSit) return plan;
  const ok = (m: Motion) => {
    const why = motionProblem(state, id, m);
    return !why || ((why.startsWith('Call the vote') || why.startsWith('You have no director')) && toVote);
  };
  if (ok('retireDebt')) plan.push('retireDebt');
  if (ok('split')) plan.push('split');
  // Cash goes to the bondholders first; a dividend only when there are no bonds worth calling.
  if (!plan.includes('retireDebt') && ok('dividend') && (state.holdings[id] ?? 0) / c.shares >= 0.2) plan.push('dividend');
  return plan;
}

/** Leave the meeting to your men: they stand for the seats they can win and move what is plainly sound. Mutates the state. */
export function delegateBoard(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const rr = worldOf(state).network.railroads.get(id)!;
  const plan = delegatePlan(state, id);
  mark(c, state.year, 'delegated');
  if (!plan.length) {
    news.push({ kind: 'control', railroad: id, text: `You leave the ${rr.short} meeting to your men. They find nothing that needs a vote, and the board adjourns.` });
    return;
  }
  news.push({ kind: 'control', railroad: id, text: `You leave the ${rr.short} meeting to your men, with instructions to do what is plainly sound and nothing rash.` });
  for (const step of plan) {
    if (step === 'slate') {
      if (!slateProblem(state, id)) runSlate(state, id, news);
    } else if (step === 'vote') {
      if (!voted(state, id)) electBoard(state, id, news);
    } else if (!motionProblem(state, id, step)) putMotion(state, id, step, undefined, news);
  }
}

/** Whether a road's name is still too bad for any house to sell its bonds. */
export function inDisgrace(c: CompanyState, year: number): boolean {
  return c.repudiated !== undefined && year - c.repudiated < REPUDIATION_YEARS;
}
