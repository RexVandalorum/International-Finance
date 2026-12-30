import { priced } from './prices';
import type { Rng } from '../rng';
import { eraOf, isGermany, isBritain, nationOf, onEra, refill, isJapan, isWorldMap } from './era';
import { canalBeaten, canalPassed, canalWanted } from './canalBill';
import { BILL_CHAMBER, CHAMBER_FROM, GERMAN_BILL_DATES, GERMAN_LAW_TITLES, GERMAN_STATE_BILLS, JUNKER_PURCHASE, JUNKER_SWAY, LORDS_AGAINST, LORDS_FOR, LORDS_FROM } from './germanBills';
import { applyBillMove, billMoveProblem, SUNSET_MONTHS, type BillTrack, type FederalMove } from './federal';
import { GAINS, hasGain, influence, playerStates } from './lobbying';
import { AID_ACT_MONTHS, aidActPays, aidActPerMile, CONGRESS, effectiveMood, LEGISLATURES } from './politics';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { PLAYER } from './control';
import { absorb, MERGER_PREMIUM, mergerProblem, mergerTerms, type MergerMix } from './merger';
import { officialsOf, type Official } from './charters';
import { opinionIn } from './opinion';
import { governs } from './office';
import { saleBeaten, salePassed } from './theSale';
import { agendaOn, control, divided, houseOf } from './parties';
import { hasBlocs, minds } from './blocs';
import { keepsOf } from './baronPurse';
import { minded, quarrel } from './rivalMind';
import { billStage, buriedInCommittee, chairmanOf, chairmanProblem, seeChairman, tallyWords } from './billCount';
import { noteGovernor, noteRivalPay, noteRollCall } from './politicians';
import { governorFeels, membersPush } from './politicalMemory';
import { heatIn, markup, noteSpend } from './backlash';
import { isBroke, noteRailTax, PINCHED, strainIn } from './budgets';
import { NAMED, outcryAtYou, outcryIn } from './outcry';

// The state houses' own railroad bills. Each session a legislature where you
// run track may take one up: some you want (an aid act, a right-of-way act, a
// general railroad law), some you do not (a tax on earnings, a stock-killing
// law, an end to free passes). Every bill has its friends and enemies; you
// work it with the same moves as a bill in Congress, and your agents each
// add one of their own. You can also have a friendly member bring in a bill
// of yours, or move to repeal a law you dislike.

export type StateBillId = 'aidAct' | 'rightOfWay' | 'incorporation' | 'railTax' | 'stockLaw' | 'antiPass' | 'roadTax' | 'roadRates' | 'consolidation' | 'taxToBudget' | 'purchase' | 'canal' | CombineLaw;
/** Laws a rival baron gets passed against one road of yours. */
export type RoadLawKind = 'roadTax' | 'roadRates';
/** Laws that stand until repealed (or until a sunset clause runs out). The good ones that lapse on their own live where they always did. */
export type StateLawId = 'incorporation' | 'railTax' | 'stockLaw' | 'antiPass' | 'granger' | 'taxToBudget' | CombineLaw;
/** The laws against combinations (monopolies.ts). */
export type CombineLaw = 'rivalRoads' | 'antiTrust';

export interface StateBillSpec {
  title: string;
  blurb: string;
  ifPassed: string;
  /** Whether a railroad man wants it. */
  good: boolean;
  from: number;
  /** Where it starts, before the members' feeling for the railroads. */
  start: number;
  lobby: { who: string; push: number }[];
}

const COMMON_BILLS: Record<StateBillId, StateBillSpec> = {
  aidAct: {
    title: 'A railroad aid act', good: true, from: 1840, start: -0.05,
    blurb: 'The state to pay so much a mile toward every new line, and the towns to vote bonds.',
    ifPassed: 'For five years every new line in the state, yours and your rivals\', is paid for by the mile.',
    lobby: [{ who: 'The canal men and the tax-payers\' leagues', push: -0.02 }, { who: 'The towns without a railroad', push: 0.015 }],
  },
  rightOfWay: {
    title: 'A right-of-way act', good: true, from: 1840, start: 0,
    blurb: 'Condemnation made easy, so farmers who will not sell their land to a railroad can be made to.',
    ifPassed: 'For two years new lines into or out of the state cost 8% less.',
    lobby: [{ who: 'The farmers on the surveyed lines', push: -0.02 }, { who: 'The railroad men', push: 0.01 }],
  },
  incorporation: {
    title: 'A general railroad law', good: true, from: 1848, start: 0.05,
    blurb: 'Any company that files articles and subscribes its stock may build, without a special act of the legislature.',
    ifPassed: 'Charters in the state come more easily, to you and to your rivals.',
    lobby: [{ who: 'The members who sell special charters', push: -0.02 }, { who: 'The reformers and the boards of trade', push: 0.015 }],
  },
  railTax: {
    title: 'A tax on railroad earnings', good: false, from: 1850, start: -0.05,
    blurb: 'The farmers pay a property tax on every acre, and the railroads, the bill says, should pay on every dollar they take.',
    ifPassed: 'Every road pays a tax on each mile it runs in the state, every month.',
    lobby: [{ who: 'The farmers and the county treasurers', push: 0.025 }, { who: 'The railroad presidents', push: -0.015 }],
  },
  stockLaw: {
    title: 'A stock-killing law', good: false, from: 1853, start: -0.05,
    blurb: 'The roads to fence their lines and pay double for every cow, hog and horse their trains kill.',
    ifPassed: 'Running costs rise on the miles your roads run in the state.',
    lobby: [{ who: 'The stock farmers', push: 0.025 }, { who: 'The railroad presidents', push: -0.015 }],
  },
  consolidation: {
    title: 'A consolidation act', good: true, from: 1800, start: 0.1,
    blurb: 'Two roads would become one, and the state must consent. The members ask who gains, and the roads shut out ask loudest.',
    ifPassed: 'The roads are joined on the terms the boards agreed.',
    lobby: [],
  },
  roadTax: {
    title: 'A special tax on one road', good: false, from: 1840, start: -0.1,
    blurb: 'A rival\'s members say one road has grown fat on the state and should pay for it.',
    ifPassed: 'That road alone pays a double tax on each mile it runs in the state, every month.',
    lobby: [{ who: 'The county treasurers', push: 0.01 }],
  },
  roadRates: {
    title: 'A bill to fix one road\'s rates', good: false, from: 1840, start: -0.1,
    blurb: 'A rival\'s members would have the state fix what one road may charge, and no other.',
    ifPassed: 'That road may charge no more than 90% of the tariff anywhere it runs.',
    lobby: [{ who: 'The shippers on its line', push: 0.01 }],
  },
  antiPass: {
    title: 'An anti-pass law', good: false, from: 1866, start: -0.1,
    blurb: 'No member, judge or officer of the state to ride on a free pass. Half the capitol travels on yours.',
    ifPassed: 'Your lobbyist\'s friends there come a third slower.',
    lobby: [{ who: 'The Grange and the reform papers', push: 0.02 }, { who: 'The members who ride free', push: -0.015 }],
  },
  rivalRoads: {
    title: 'A law against joining rival roads', good: false, from: 1867, start: 0,
    blurb: 'No road to buy, lease or run another that competes with it. The shippers want two bidders for their freight.',
    ifPassed: 'Competing roads there cannot be joined, and the attorney general may sue a man who runs most of them.',
    lobby: [{ who: 'The shippers and the boards of trade', push: 0.02 }, { who: 'The railroad presidents', push: -0.02 }],
  },
  antiTrust: {
    title: 'An antitrust law', good: false, from: 1889, start: 0.1,
    blurb: 'Every pool, trust and combination to raise a price or shut out a rival made a crime.',
    ifPassed: 'The attorney general may sue pools and trusts as well as roads, and competing roads cannot be joined.',
    lobby: [{ who: 'The farmers and the small shops', push: 0.025 }, { who: 'The trusts and the railroad presidents', push: -0.015 }],
  },
  // Prussia's alone (germanBills.ts).
  taxToBudget: GERMAN_STATE_BILLS.taxToBudget!,
  purchase: GERMAN_STATE_BILLS.purchase!,
  canal: GERMAN_STATE_BILLS.canal!,
};

/** The bills as they read where this game is played. */
export const STATE_BILLS: Record<StateBillId, StateBillSpec> = { ...COMMON_BILLS };

export const STATE_BILL_ORDER = Object.keys(STATE_BILLS) as StateBillId[];

const COMMON_LAWS: Record<StateLawId, string> = {
  incorporation: 'the general railroad law',
  railTax: 'the tax on railroad earnings',
  stockLaw: 'the stock-killing law',
  antiPass: 'the anti-pass law',
  granger: 'the Granger law',
  rivalRoads: 'the law against joining rival roads',
  antiTrust: 'the antitrust law',
  taxToBudget: GERMAN_LAW_TITLES.taxToBudget!,
};

/** What a repeal bill is called, for the laws you can repeal. */
export const LAW_TITLES: Record<StateLawId, string> = { ...COMMON_LAWS };

/** On the maps of the wider world it is a public prosecutor who sues. */
const WORLD_STATE_BILLS: Record<StateBillId, StateBillSpec> = {
  ...COMMON_BILLS,
  rivalRoads: { ...COMMON_BILLS.rivalRoads, ifPassed: COMMON_BILLS.rivalRoads.ifPassed.replace('attorney general', 'public prosecutor') },
  antiTrust: { ...COMMON_BILLS.antiTrust, ifPassed: COMMON_BILLS.antiTrust.ifPassed.replace('attorney general', 'public prosecutor') },
};

onEra((id) => {
  const de = isGermany(id);
  refill(STATE_BILLS, de ? { ...COMMON_BILLS, ...GERMAN_STATE_BILLS } : isWorldMap(id) ? WORLD_STATE_BILLS : COMMON_BILLS);
  refill(LAW_TITLES, de ? { ...COMMON_LAWS, ...GERMAN_LAW_TITLES } : COMMON_LAWS);
});

/** The house that votes on a state's bills, as the papers name it. */
export function theHouse(body: string): string {
  return isJapan(eraOf()) ? `the ${body} assembly` : isGermany(eraOf()) ? `the ${body === BILL_CHAMBER ? 'Prussian' : body} chamber` : `the ${body} legislature`;
}

/** The same body in fewer words, for a tile or a tooltip. */
export function houseWords(body: string): string {
  return body === CONGRESS ? CONGRESS : isGermany(eraOf()) || isJapan(eraOf()) ? theHouse(body) : `the ${body} house`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Whether this body takes up railroad bills of its own: every American legislature, and the Prussian chamber once there is one. */
export function takesBills(state: Pick<RailGameState, 'scenarioId' | 'year' | 'sandbox'>, body: string): boolean {
  if (body === CONGRESS || !LEGISLATURES[body]) return false;
  if (nationOf(state.scenarioId) === 'us') return true;
  return isGermany(state.scenarioId) && body === BILL_CHAMBER && state.year - (state.sandbox?.shift ?? 0) >= CHAMBER_FROM;
}

/** A bill or law aimed at one road, and the baron behind it. */
export interface Aim {
  railroad: string;
  /** The road's short name, for the papers. */
  road: string;
  /** The baron who brought it in; missing on your own repeal. */
  by?: string;
  byName?: string;
}

/** A law against one road in one state: months left, or -1 until repealed. */
export interface RoadLaw {
  body: string;
  kind: RoadLawKind;
  railroad: string;
  road: string;
  left: number;
}

export interface StateBill extends BillTrack {
  id: StateBillId;
  body: string;
  /** Aimed at one road. */
  aim?: Aim;
  /**
   * A consolidation the state must consent to: the roads and the terms. The
   * price is fixed the day the boards agree, and the cash part of it is held
   * in escrow out of the buyer's treasury until the house decides.
   */
  merger?: { buyer: string; target: string; mix: MergerMix; name?: string; title: string; price?: number; escrow?: number };
  /** Rival barons whose roads run here, against a consolidation. */
  against?: string[];
  /** A bill to repeal a law: its id. */
  repeal?: StateLawId;
  /** A friendly member brought it in for you. */
  mine?: boolean;
  /** Railroads the state would buy (theSale.ts). */
  roads?: string[];
}

export interface StateBills {
  open: StateBill[];
  /** Bills waiting for the house to be free of the one before it. */
  queue?: StateBill[];
  /** Bills that failed or were just decided, by `${body}:${id}`, and the months before they may come back. */
  waiting: Record<string, number>;
}

export const STATE_SESSION_MONTHS = 6;
export const STATE_RETRY_MONTHS = 18;
/** Odds a legislature where you run track takes up a railroad bill in a month, when none is before it. */
export const BILL_CHANCE = 1 / 24;
/** Tax on earnings, a mile a month. */
export const RAIL_TAX_PER_MILE = 12;
/** What the stock law adds to running costs on the miles it covers. */
export const STOCK_LAW_COST = 0.04;
/** The general railroad law's lift to charter odds. */
export const INCORPORATION_BONUS = 0.08;
/** What the anti-pass law leaves of your lobbyist's monthly gain in friends. */
export const ANTI_PASS_FACTOR = 0.67;
/** What a friendly member asks to bring in a bill, as a share of the legislature's price. */
export const INTRODUCE_SHARE = 0.05;
/** How far the parties' platforms move a bill where it starts, and a month. */
export const PARTY_START = 0.1;
export const PARTY_PUSH = 0.012;
/** What a governor of the other party adds to his odds of vetoing a bill the house's parties want. */
export const DIVIDED_VETO = 0.12;

export function stateBills(state: RailGameState): StateBills {
  return (state.stateBills ??= { open: [], waiting: {} });
}

/** Months left on a standing law in a state: -1 stands until repealed, 0 is no law. */
export function lawLeft(state: Pick<RailGameState, 'stateLaws' | 'legislatures'>, st: string, law: StateLawId): number {
  if (law === 'granger') return state.legislatures?.[st]?.granger ? -1 : 0;
  return state.stateLaws?.[st]?.[law] ?? 0;
}

export const hasLaw = (state: Pick<RailGameState, 'stateLaws' | 'legislatures'>, st: string, law: StateLawId) => lawLeft(state, st, law) !== 0;

/** What you want of a bill: +1 for it to pass, -1 to fail. Your own you always want. */
export function wantOf(b: Pick<StateBill, 'id' | 'repeal' | 'mine'>): 1 | -1 {
  return b.repeal || b.mine || STATE_BILLS[b.id].good ? 1 : -1;
}

/** What a law against one road is called. */
export function roadLawTitle(kind: RoadLawKind, road: string): string {
  return kind === 'roadTax' ? `the special tax on the ${road}` : `the ${road} rate law`;
}

export function billTitle(b: Pick<StateBill, 'id' | 'repeal' | 'aim'> & { merger?: StateBill['merger'] }): string {
  if (b.merger) return b.merger.title;
  if (b.aim && (b.id === 'roadTax' || b.id === 'roadRates')) {
    return b.repeal ? `A bill to repeal ${roadLawTitle(b.id, b.aim.road)}` : b.id === 'roadTax' ? `A special tax on the ${b.aim.road}` : `A bill to fix the ${b.aim.road}'s rates`;
  }
  return b.repeal ? `A bill to repeal ${LAW_TITLES[b.repeal]}` : STATE_BILLS[b.id].title;
}

export function billEffect(b: Pick<StateBill, 'id' | 'repeal' | 'aim'>): string {
  if (b.aim && b.repeal) return 'The law goes off the books.';
  if (b.aim) return STATE_BILLS[b.id].ifPassed.replace('That road', `The ${b.aim.road}`);
  return b.repeal ? `${LAW_TITLES[b.repeal].charAt(0).toUpperCase()}${LAW_TITLES[b.repeal].slice(1)} goes off the books.` : STATE_BILLS[b.id].ifPassed;
}

/** Laws against one road in force in a state. */
export function roadLawsIn(state: Pick<RailGameState, 'roadLaws'>, body: string): RoadLaw[] {
  return (state.roadLaws ?? []).filter((l) => l.body === body);
}

/** Whether a rate law aimed at it binds a road anywhere. */
export function roadRateLaw(state: Pick<RailGameState, 'roadLaws'>, railroad: string): boolean {
  return !!state.roadLaws?.some((l) => l.kind === 'roadRates' && l.railroad === railroad);
}

/** Whether a bill would do anything in a state just now. */
export function billApplies(state: RailGameState, st: string, id: StateBillId): boolean {
  if (state.year < STATE_BILLS[id].from) return false;
  switch (id) {
    case 'taxToBudget': return isGermany(state.scenarioId) && hasLaw(state, st, 'railTax') && !hasLaw(state, st, id);
    case 'antiPass': return !isGermany(state.scenarioId) && !hasLaw(state, st, id);
    case 'aidAct': return (state.aidActs?.[st] ?? 0) <= 0 && !isBroke(state, st);
    case 'rightOfWay': return !hasGain(state, st, 'rightOfWay');
    case 'rivalRoads':
    case 'antiTrust': return minds(state, st) && !hasLaw(state, st, id) && !hasLaw(state, st, 'antiTrust') && (outcryIn(state, st)?.heat ?? 0) >= NAMED;
    case 'roadTax':
    case 'roadRates':
    case 'purchase':
    case 'canal':
    case 'consolidation': return false;
    default: return !hasLaw(state, st, id);
  }
}

/** The bodies whose bills you hear about: where your roads run and where your charters are pending. */
function watched(state: RailGameState): string[] {
  const out = new Set(playerStates(state));
  for (const p of state.projects) if (p.stage === 'charter' && (p.owner ?? PLAYER) === PLAYER) for (const st of p.states ?? []) out.add(st);
  return [...out].filter((s) => s !== CONGRESS && LEGISLATURES[s] && state.legislatures?.[s]);
}

const key = (body: string, id: StateBillId | StateLawId) => `${body}:${id}`;

/** How a state's treasury tells on a money bill: one in want votes no aid, and looks kindly on a tax. An outcry against a monopoly carries a law against one. */
function treasuryOn(state: RailGameState, body: string, id: StateBillId): number {
  if (id === 'rivalRoads' || id === 'antiTrust') return (outcryIn(state, body)?.heat ?? 0) * 0.35;
  if (id !== 'aidAct' && id !== 'railTax') return 0;
  const want = Math.max(0, strainIn(state, body) - PINCHED);
  return id === 'aidAct' ? -want * 0.5 : want * 0.2;
}

function start(state: RailGameState, body: string, id: StateBillId, extra = 0): number {
  return Math.max(-0.9, Math.min(0.9, STATE_BILLS[id].start + effectiveMood(state, body) * 0.3 * (STATE_BILLS[id].good ? 1 : -1) + agendaOn(state, body, id) * PARTY_START + extra + treasuryOn(state, body, id)));
}

/** The bills you could have a friendly member bring in: good ones that would do something, and repeals of laws in force. */
export function introducible(state: RailGameState, body: string): { id: StateBillId; repeal?: StateLawId; railroad?: string; title: string }[] {
  if (!takesBills(state, body)) return [];
  // A law against a monopoly is welcome when it is another man's.
  const good = STATE_BILL_ORDER.filter((id) => (STATE_BILLS[id].good || ((id === 'rivalRoads' || id === 'antiTrust') && !outcryAtYou(state, body))) && billApplies(state, body, id)).map((id) => ({ id, title: STATE_BILLS[id].title }));
  const repeals = (Object.keys(LAW_TITLES) as StateLawId[]).filter((law) => hasLaw(state, body, law)).map((law) => ({
    // A repeal carries the law's own bill id where there is one; the Granger law never came through here.
    id: (law === 'granger' ? 'railTax' : law) as StateBillId, repeal: law, title: billTitle({ id: 'railTax', repeal: law }),
  }));
  const aimed = roadLawsIn(state, body).map((l) => ({ id: l.kind as StateBillId, repeal: l.kind as StateLawId, railroad: l.railroad, title: `A bill to repeal ${roadLawTitle(l.kind, l.road)}` }));
  return [...good, ...repeals, ...aimed];
}

export function introduceCost(state: Pick<RailGameState, 'priceDrift' | 'backlash'>, body: string): number {
  return priced(state, Math.round(((LEGISLATURES[body]?.price ?? 50_000) * INTRODUCE_SHARE * markup(state, body)) / 500) * 500);
}

export function introduceProblem(state: RailGameState, body: string, id: StateBillId, repeal?: StateLawId, railroad?: string): string | null {
  if (state.finished) return 'The game is over.';
  if (isBritain(state.scenarioId)) return 'Private bills go before Parliament by petition.';
  if (isJapan(state.scenarioId)) return 'The governor acts by order, and takes no bills from you.';
  if (isGermany(state.scenarioId) && !takesBills(state, body)) return 'The government here acts by decree, and takes no bills from you.';
  if (!LEGISLATURES[body] || body === CONGRESS) return 'Choose a state.';
  if (!introducible(state, body).some((x) => x.id === id && x.repeal === repeal && x.railroad === railroad)) return repeal ? 'There is no such law there.' : 'That would do nothing there just now.';
  if (state.stateBills?.open.some((b) => b.body === body)) return 'The legislature has a railroad bill before it already.';
  if ((state.stateBills?.waiting[key(body, repeal ?? id)] ?? 0) > 0) return 'It was voted on lately. The members will not hear it again so soon.';
  if (state.legal?.warrants.some((w) => w.state === body)) return `There is a warrant for your arrest in ${body}.`;
  if (!state.lobbyHire && influence(state, body) < 0.2 && effectiveMood(state, body) < 0.3) return 'You need a friend in the house, either a lobbyist or friends there.';
  if (state.cash < introduceCost(state, body)) return 'You do not have the cash.';
  return null;
}

/** A friendly member brings in your bill. Mutates the state; the caller checks introduceProblem. */
export function introduceBill(state: RailGameState, body: string, id: StateBillId, repeal: StateLawId | undefined, news: RailNews[], railroad?: string): void {
  const paid = introduceCost(state, body);
  state.cash -= paid;
  noteSpend(state, body, paid);
  const friends = Math.min(0.2, influence(state, body) * 0.1);
  const support = repeal
    ? Math.max(-0.9, Math.min(0.9, -0.15 + effectiveMood(state, body) * 0.3 + friends))
    : start(state, body, id, friends);
  const law = railroad ? roadLawsIn(state, body).find((l) => l.railroad === railroad && l.kind === id) : undefined;
  const b: StateBill = { id, body, support, monthsLeft: STATE_SESSION_MONTHS, mine: true, ...(repeal ? { repeal } : {}), ...(law ? { aim: { railroad: law.railroad, road: law.road } } : {}) };
  stateBills(state).open.push(b);
  news.push({ kind: 'politics', text: `A friendly member brings ${billTitle(b).toLowerCase()} before ${theHouse(body)}. It comes to a vote in ${STATE_SESSION_MONTHS} months.` });
}

/** The reformers bring in a bill against the railroads, if the house is free to hear one. Mutates the state. */
export function reformBill(state: RailGameState, body: string, rng: Rng, news: RailNews[]): void {
  const sb = stateBills(state);
  if (!takesBills(state, body) || sb.open.some((b) => b.body === body) || sb.queue?.some((b) => b.body === body)) return;
  const pool = STATE_BILL_ORDER.filter((id) => !STATE_BILLS[id].good && billApplies(state, body, id) && !sb.waiting[key(body, id)]);
  const id = pool[Math.floor(rng.next() * pool.length)];
  if (!id) return;
  sb.open.push({ id, body, support: start(state, body, id, 0.1), monthsLeft: STATE_SESSION_MONTHS });
  news.push({ kind: 'politics', text: `The reformers bring ${STATE_BILLS[id].title.charAt(0).toLowerCase()}${STATE_BILLS[id].title.slice(1)} before ${theHouse(body)}. It comes to a vote in ${STATE_SESSION_MONTHS} months.` });
}

/** The state treasurer has a tax on railroad earnings brought in, if the house is free to hear one. Returns whether it was. Mutates the state. */
export function treasurersBill(state: RailGameState, body: string, extra: number): boolean {
  const sb = stateBills(state);
  if (!takesBills(state, body) || !billApplies(state, body, 'railTax') || sb.waiting[key(body, 'railTax')] || sb.open.some((b) => b.body === body) || sb.queue?.some((b) => b.body === body)) return false;
  sb.open.push({ id: 'railTax', body, support: start(state, body, 'railTax', extra), monthsLeft: STATE_SESSION_MONTHS });
  return true;
}

/** A member brings in a law against a combination, if the house is free to hear one. Mutates the state. */
export function bringCombineBill(state: RailGameState, body: string, id: CombineLaw, news: RailNews[], extra = 0): boolean {
  const sb = stateBills(state);
  if (!takesBills(state, body) || state.year < STATE_BILLS[id].from || sb.waiting[key(body, id)] || sb.open.some((b) => b.body === body) || sb.queue?.some((b) => b.body === body)) return false;
  sb.open.push({ id, body, support: start(state, body, id, extra), monthsLeft: STATE_SESSION_MONTHS });
  news.push({ kind: 'politics', text: `Now before ${theHouse(body)} is ${STATE_BILLS[id].title.toLowerCase()}. ${STATE_BILLS[id].blurb} It comes to a vote in ${STATE_SESSION_MONTHS} months.` });
  return true;
}

/** The railroad bill before a state house, if any: there is never more than one. */
export function billBefore(state: Pick<RailGameState, 'stateBills'>, body: string): StateBill | undefined {
  return state.stateBills?.open.find((b) => b.body === body);
}

export function stateMoveProblem(state: RailGameState, body: string, move: FederalMove): string | null {
  return billMoveProblem(state, body, billBefore(state, body), move);
}

export function stateMove(state: RailGameState, body: string, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  const b = billBefore(state, body)!;
  applyBillMove(state, body, b, billTitle(b), move, side, rng, news, { dir: wantOf(b), session: STATE_SESSION_MONTHS });
}

/** Why you cannot see the committee chairman about the bill before a house, or null. */
export function stateChairmanProblem(state: RailGameState, body: string): string | null {
  if (state.finished) return 'The game is over.';
  const b = billBefore(state, body);
  if (b && (b.merger || b.id === 'purchase' || b.id === 'canal')) return 'This bill does not go through his committee.';
  return chairmanProblem(state, body, b, STATE_SESSION_MONTHS);
}

/** See the chairman about the bill before a house. Mutates the state; the caller checks stateChairmanProblem. */
export function stateChairman(state: RailGameState, body: string, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  const b = billBefore(state, body)!;
  seeChairman(state, body, b, billTitle(b), side, wantOf(b), rng, news);
}

/** Miles a railroad runs in a state, counting a division that crosses the line as half in each. */
export function milesInState(state: RailGameState, railroad: string, st: string): number {
  const { network } = worldOf(state);
  return (network.railroads.get(railroad)?.segments ?? []).reduce((a, s) => a + (s.miles * [s.from, s.to].filter((x) => network.cities.get(x)?.state === st).length) / 2, 0);
}

/** Running costs under the states' stock laws, for a railroad: the law's share on the miles it covers. */
export function stateLawCostFactor(state: RailGameState, railroad: string): number {
  if (!state.stateLaws) return 1;
  const states = Object.keys(state.stateLaws).filter((st) => hasLaw(state, st, 'stockLaw'));
  if (!states.length) return 1;
  const all = (worldOf(state).network.railroads.get(railroad)?.segments ?? []).reduce((a, s) => a + s.miles, 0);
  if (!all) return 1;
  const covered = states.reduce((a, st) => a + milesInState(state, railroad, st), 0);
  return 1 + (STOCK_LAW_COST * covered) / all;
}

/** The road a company now is, after any joinings since. */
function survivor(state: RailGameState, id: string): string {
  for (let i = 0; i < 20 && !state.companies[id] && state.merged?.[id]; i++) id = state.merged[id]!;
  return id;
}

/** Give the cash held for a consolidation back to the buyer's treasury. Returns what came back. Mutates the state. */
export function releaseEscrow(state: RailGameState, m: NonNullable<StateBill['merger']>): number {
  const held = m.escrow ?? 0;
  if (held <= 0) return 0;
  m.escrow = 0;
  const co = state.companies[survivor(state, m.buyer)];
  if (co) co.treasury += held;
  return held;
}

const dollars = (n: number) => `${coin(n)}`;

/** The legislature will not have it: the escrow goes back, and the word comes as a picture. Mutates the state. */
function refuseConsolidation(state: RailGameState, b: StateBill, how: string, news: RailNews[], released = 0): void {
  const m = b.merger!;
  const back = released + releaseEscrow(state, m);
  news.push({ pop: 'unconsolidated', kind: 'control', railroad: m.buyer, text: `${how}${back > 0 ? ` The ${dollars(back)} held in escrow goes back to the ${roadShort(state, m.buyer)}'s treasury.` : ''}` });
}

const roadShort = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(survivor(state, id))?.short ?? id;

function pass(state: RailGameState, b: StateBill, news: RailNews[]): void {
  const st = b.body;
  if (b.merger) {
    const m = b.merger;
    // The escrow goes back into the treasury, and the deal pays out of it at the price agreed.
    const back = releaseEscrow(state, m);
    const why = mergerProblem(state, m.buyer, m.target, m.mix, { price: m.price });
    if (why) {
      refuseConsolidation(state, b, `${cap(theHouse(st))} consents to ${m.title.toLowerCase()}, but it falls through. ${why}`, news, back);
      return;
    }
    news.push({ pop: 'consolidated', kind: 'politics', railroad: m.buyer, text: `${cap(theHouse(st))} passes the act for ${m.title.toLowerCase()}.${back > 0 ? ` The ${dollars(back)} held in escrow is paid over to the ${roadShort(state, m.target)}'s shareholders.` : ''}` });
    absorb(state, m.buyer, m.target, m.mix, news, m.name, undefined, MERGER_PREMIUM, m.price);
    const cc = state.companies[m.buyer];
    if (cc && cc.controller !== PLAYER && (state.holdings[m.buyer] ?? 0) > cc.shares / 2) cc.controller = PLAYER;
    return;
  }
  if (b.aim && (b.id === 'roadTax' || b.id === 'roadRates')) {
    const aim = b.aim;
    if (b.repeal) {
      state.roadLaws = (state.roadLaws ?? []).filter((l) => !(l.body === st && l.kind === b.id && l.railroad === aim.railroad));
      news.push({ kind: 'politics', text: `${cap(theHouse(st))} repeals ${roadLawTitle(b.id, aim.road)}.` });
    } else {
      (state.roadLaws ??= []).push({ body: st, kind: b.id, railroad: aim.railroad, road: aim.road, left: b.amended ? SUNSET_MONTHS : -1 });
      news.push({ kind: 'politics', railroad: aim.railroad, text: `${cap(theHouse(st))} passes ${billTitle(b).replace(/^A /, 'a ')}${aim.byName ? `, ${aim.byName}'s work` : ''}. ${billEffect(b)}${b.amended ? ' Your attorney\'s sunset clause ends it in two years.' : ''}` });
    }
    return;
  }
  if (b.repeal) {
    if (b.repeal === 'granger') {
      const l = state.legislatures[st];
      if (l) {
        l.granger = false;
        l.stalled = 12;
      }
    } else if (state.stateLaws?.[st]) delete state.stateLaws[st]![b.repeal];
    news.push({ kind: 'politics', text: `${cap(theHouse(st))} repeals ${LAW_TITLES[b.repeal]}.` });
    return;
  }
  switch (b.id) {
    case 'aidAct':
      (state.aidActs ??= {})[st] = AID_ACT_MONTHS;
      news.push({ kind: 'politics', text: aidActPays(state, st)
        ? `${cap(theHouse(st))} passes a railroad aid act. For five years every new line in ${st} gets ${coin(aidActPerMile(state))} a mile from the state.`
        : `${cap(theHouse(st))} passes a township aid law, so its towns may vote more in bonds for anyone's road.` });
      return;
    case 'rightOfWay':
      ((state.lobbyGains ??= {})[st] ??= {}).rightOfWay = GAINS.rightOfWay.months;
      break;
    case 'roadTax':
    case 'roadRates':
    case 'consolidation':
      return;
    case 'purchase':
      salePassed(state, b, news);
      return;
    case 'canal':
      canalPassed(state, news);
      return;
    default:
      ((state.stateLaws ??= {})[st] ??= {})[b.id] = b.amended && !STATE_BILLS[b.id].good ? SUNSET_MONTHS : -1;
  }
  news.push({ kind: 'politics', text: `${cap(theHouse(st))} passes ${STATE_BILLS[b.id].title.toLowerCase()}. ${STATE_BILLS[b.id].ifPassed}${b.amended && !STATE_BILLS[b.id].good ? ' Your attorney\'s sunset clause ends it in two years.' : ''}` });
}

/**
 * The state houses' month: laws do their work and sunset clauses run down;
 * a legislature where you run track may take up a bill; friends, enemies and
 * your retained members push the bills before them; sessions end in votes.
 * Mutates the state.
 */
export function stateBillsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  // Laws in force.
  for (const [st, laws] of Object.entries(state.stateLaws ?? {})) {
    // Prussia's tax is on the year's profit, and falls due in January (crownStock.ts).
    if ((laws.railTax ?? 0) !== 0 && !isGermany(state.scenarioId)) {
      for (const id of Object.keys(state.companies)) {
        const tax = Math.round(milesInState(state, id, st) * RAIL_TAX_PER_MILE);
        if (tax > 0) {
          state.companies[id]!.treasury -= tax;
          noteRailTax(state, st, tax);
        }
      }
    }
    for (const law of Object.keys(laws) as StateLawId[]) {
      const left = laws[law as Exclude<StateLawId, 'granger'>] ?? 0;
      if (left <= 0) continue;
      if (left > 1) laws[law as Exclude<StateLawId, 'granger'>] = left - 1;
      else {
        delete laws[law as Exclude<StateLawId, 'granger'>];
        news.push({ kind: 'politics', text: `${LAW_TITLES[law].charAt(0).toUpperCase()}${LAW_TITLES[law].slice(1)} in ${st} lapses under your attorney's sunset clause.` });
      }
    }
    if (!Object.keys(laws).length) delete state.stateLaws![st];
  }
  // Laws against one road.
  for (const l of state.roadLaws ?? []) {
    if (l.kind === 'roadTax' && state.companies[l.railroad]) {
      const tax = Math.round(milesInState(state, l.railroad, l.body) * RAIL_TAX_PER_MILE * 2);
      state.companies[l.railroad]!.treasury -= tax;
      noteRailTax(state, l.body, tax);
    }
    if (l.left > 0) {
      l.left -= 1;
      if (l.left === 0) news.push({ kind: 'politics', text: `${roadLawTitle(l.kind, l.road).replace(/^./, (c) => c.toUpperCase())} in ${l.body} lapses under your attorney's sunset clause.` });
    }
  }
  if (state.roadLaws) state.roadLaws = state.roadLaws.filter((l) => l.left !== 0 && state.companies[l.railroad]);
  if (nationOf(state.scenarioId) !== 'us' && !isGermany(state.scenarioId)) return;
  const sb = stateBills(state);
  for (const [k, m] of Object.entries(sb.waiting)) {
    if (m <= 1) delete sb.waiting[k];
    else sb.waiting[k] = m - 1;
  }
  // Bills waiting on a busy house go before it once it is free.
  for (const q of [...(sb.queue ?? [])]) {
    const before = sb.open.find((b) => b.body === q.body);
    // An act of consolidation goes ahead of a public bill (one queued behind one in an older save included).
    if (before && (!q.merger || before.merger)) continue;
    sb.queue = sb.queue!.filter((x) => x !== q);
    if (before) {
      sb.open = sb.open.filter((x) => x !== before);
      sb.queue.unshift(before);
    }
    sb.open.push(q);
    news.push({ kind: 'politics', text: `${billTitle(q)} goes before ${theHouse(q.body)}. It comes to a vote in ${q.monthsLeft} months.` });
  }
  datedBills(state, sb, news);
  // New bills, one at a time in each house.
  for (const st of watched(state)) {
    if (!takesBills(state, st)) continue;
    if (sb.open.some((b) => b.body === st) || !rng.chance(BILL_CHANCE)) continue;
    const mood = effectiveMood(state, st);
    const pool = STATE_BILL_ORDER.filter((id) => billApplies(state, st, id) && !sb.waiting[key(st, id)]);
    if (!pool.length) continue;
    // A sour house takes up bills against the railroads; a friendly one, bills for them.
    // And the parties bring in the bills of their platforms.
    const weights = pool.map((id) => Math.max(0.1, 1 + (STATE_BILLS[id].good ? mood : -mood) * 1.5 + agendaOn(state, st, id) * 1.5));
    let r = rng.next() * weights.reduce((a, w) => a + w, 0);
    let id = pool[0]!;
    for (let i = 0; i < pool.length; i++) if ((r -= weights[i]!) <= 0) { id = pool[i]!; break; }
    const b: StateBill = { id, body: st, support: start(state, st, id), monthsLeft: STATE_SESSION_MONTHS };
    sb.open.push(b);
    news.push({ kind: 'politics', text: `Now before ${theHouse(st)} is ${STATE_BILLS[id].title.toLowerCase()}. ${STATE_BILLS[id].blurb} It comes to a vote in ${STATE_SESSION_MONTHS} months.` });
  }
  if (!isGermany(state.scenarioId)) rivalBills(state, rng, news);
  // Friends and enemies push; a member on your retainer leans your way.
  for (const b of sb.open) {
    const spec = STATE_BILLS[b.id];
    let lobby = b.repeal ? -0.01 : spec.lobby.reduce((s, l) => s + l.push, 0);
    // Barons shut out of a consolidation work against it.
    if (b.merger) lobby -= CONSOLIDATION_OPPOSITION * (b.against?.length ?? 0);
    // The baron behind a bill aimed at you pays his members by the month, while he has the money.
    if (b.aim?.by && !b.repeal) {
      const cost = rivalPushCost(b.body);
      if ((state.baronCash[b.aim.by] ?? 0) >= cost * 4) {
        state.baronCash[b.aim.by]! -= cost;
        lobby += RIVAL_PUSH;
        noteRivalPay(state, b.body, b.aim.by, `For ${billTitle(b).replace(/^A /, 'a ')}`, cost);
      }
    }
    // The baron a law is meant for pays to stop it.
    const at = !b.repeal && (b.id === 'rivalRoads' || b.id === 'antiTrust') ? outcryIn(state, b.body)?.who : undefined;
    if (at && (state.baronCash[at] ?? 0) >= rivalPushCost(b.body) * 4) {
      state.baronCash[at]! -= rivalPushCost(b.body);
      lobby -= RIVAL_PUSH * 0.7;
      noteRivalPay(state, b.body, at, `Against ${billTitle(b).replace(/^A/, 'a')}`, rivalPushCost(b.body));
    }
    const mood = effectiveMood(state, b.body);
    const retained = (state.legislatures?.[b.body]?.lobbied ?? 0) > 0 ? 0.015 * wantOf(b) : 0;
    // The parties whip their members.
    const party = agendaOn(state, b.body, b.id, !!b.repeal) * PARTY_PUSH;
    b.support = Math.max(-1, Math.min(1, b.support + lobby + (b.repeal || spec.good ? 1 : -1) * mood * 0.01 + retained + party + (rng.next() - 0.5) * 0.04));
    membersPush(state, b.body, b, wantOf(b));
    const was = billStage(b.monthsLeft, STATE_SESSION_MONTHS);
    b.monthsLeft -= 1;
    // Out of committee, or into the chairman's drawer. Consolidations and the state's own purchases go by their own rules.
    if (was === 'committee' && billStage(b.monthsLeft, STATE_SESSION_MONTHS) !== 'committee' && !b.merger && b.id !== 'purchase' && b.id !== 'canal' && hasBlocs(state, b.body)) {
      if (buriedInCommittee(state, b.body, b, wantOf(b))) {
        b.buried = true;
        b.monthsLeft = 0;
      } else if (b.chair === -1) {
        const c = chairmanOf(state, b.body)!;
        news.push({ kind: 'politics', text: `The members take ${billTitle(b).replace(/^A /, 'a ')} out of ${c.name}'s committee by a petition of the house. It goes to the floor.` });
      }
    }
  }
  for (const b of sb.open.filter((x) => x.monthsLeft <= 0)) {
    sb.waiting[key(b.body, b.repeal ?? b.id)] = STATE_RETRY_MONTHS;
    if (b.buried) {
      news.push({ kind: 'politics', text: `${billTitle(b)} dies in committee in ${theHouse(b.body)}. ${chairmanOf(state, b.body)?.name ?? 'The chairman'} never let it come to the floor.` });
      continue;
    }
    const final = b.support + (rng.next() - 0.5) * 0.1;
    const vote = tallyWords(state, b.body, final);
    noteRollCall(state, b.body, billTitle(b), final, wantOf(b), { want: wantOf(b), ...(b.side ? { side: b.side } : {}), ...(b.swayed ? { swayed: b.swayed } : {}) });
    if (final > 0) {
      if (isGermany(state.scenarioId) && rng.chance(lordsChance(state, b))) {
        if (b.id === 'purchase') {
          saleBeaten(state, news, true);
          continue;
        }
        news.push({ kind: 'politics', text: `${billTitle(b)} passes the Prussian chamber, and the lords throw it out${wantOf(b) === -1 && state.player?.background === 'junker' ? '. You spoke against it from your own bench' : ''}.` });
        continue;
      }
      const gov = governorOf(state, b.body);
      if ((gov || governs(state, b.body)) && b.support < OVERRIDE && rng.chance(vetoChance(state, b))) {
        const text = `${billTitle(b)} passes ${theHouse(b.body)}${vote}, and ${governs(state, b.body) ? 'you veto it' : `Governor ${gov!.name} vetoes it`}. The members have not the votes to override him.`;
        if (gov) noteGovernor(state, b.body, billTitle(b), false, wantOf(b));
        if (b.merger) refuseConsolidation(state, b, text, news);
        else news.push({ kind: 'politics', text });
        continue;
      }
      const over = !!gov && b.support >= OVERRIDE && rng.chance(vetoChance(state, b));
      if (gov) noteGovernor(state, b.body, billTitle(b), !over, wantOf(b));
      if (over) news.push({ kind: 'politics', text: `Governor ${gov!.name} vetoes ${billTitle(b).toLowerCase()}, and ${theHouse(b.body)} passes it over his veto.` });
      const at = news.length;
      pass(state, b, news);
      if (vote && news[at]) news[at]!.text += ` The vote is ${vote.slice(2)}.`;
    }
    else if (b.merger) refuseConsolidation(state, b, `${cap(theHouse(b.body))} refuses its consent to ${b.merger.title.toLowerCase()}. The roads stay as they were.`, news);
    else if (b.id === 'purchase') saleBeaten(state, news);
    else if (b.id === 'canal') canalBeaten(state, news);
    else news.push({ kind: 'politics', text: `${billTitle(b)} fails in ${theHouse(b.body)}${vote}.` });
  }
  sb.open = sb.open.filter((x) => x.monthsLeft > 0);
}

/** The bills the Prussian ministry and its enemies bring in on their own dates. Mutates the state. */
function datedBills(state: RailGameState, sb: StateBills, news: RailNews[]): void {
  if (!isGermany(state.scenarioId) || (state.sandbox && state.sandbox.history === false)) return;
  for (const d of GERMAN_BILL_DATES) {
    if (state.year - (state.sandbox?.shift ?? 0) !== d.at[0] || state.month !== d.at[1] || !(d.id === 'canal' ? canalWanted(state) : billApplies(state, BILL_CHAMBER, d.id))) continue;
    // The ministry's bill goes to the head of the day's business.
    sb.open = sb.open.filter((b) => b.body !== BILL_CHAMBER);
    sb.open.push({ id: d.id, body: BILL_CHAMBER, monthsLeft: d.months, support: Math.max(-0.9, Math.min(0.9, d.support + effectiveMood(state, BILL_CHAMBER) * 0.15 * (STATE_BILLS[d.id].good ? 1 : -1))) });
    news.push({ kind: 'politics', text: `${d.brings} ${theHouse(BILL_CHAMBER)}. ${d.blurb ?? STATE_BILLS[d.id].blurb} It comes to a vote in ${d.months} months.` });
  }
}

/** Odds the Prussian house of lords throws out a bill the deputies have passed. */
export function lordsChance(state: RailGameState, b: Pick<StateBill, 'id' | 'repeal'>): number {
  if (state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12 < LORDS_FROM) return 0;
  // The lords do not cross Bismarck, unless one of their own asks them to.
  if (b.id === 'purchase') return state.player?.background === 'junker' ? JUNKER_PURCHASE : 0;
  const wanted = wantOf(b) === 1;
  const seat = state.player?.background === 'junker' ? JUNKER_SWAY : 0;
  return wanted ? Math.max(0, LORDS_AGAINST - seat) : LORDS_FOR + seat;
}

/** Odds a rival baron who runs track beside yours in a state brings in a bill against your road there, a month. */
export const RIVAL_BILL_CHANCE = 1 / 72;
/** What his members add to the bill a month. */
export const RIVAL_PUSH = 0.03;
/** What he pays them a month: a share of the legislature's price. */
export const rivalPushCost = (body: string) => Math.round((LEGISLATURES[body]?.price ?? 50_000) * 0.04);

/**
 * Rival barons lobby too. A baron whose roads run in a state beside yours
 * may have his members bring in a bill aimed at your biggest road there: a
 * special tax, or a rate law for it alone. The more notorious you are, the
 * readier the house is to hear it. Mutates the state.
 */
function rivalBills(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { network, scenario } = worldOf(state);
  const sb = stateBills(state);
  const mine = Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER && !c.lease).map(([id]) => id);
  if (!mine.length) return;
  for (const baron of scenario.barons) {
    if (baron.firm || (state.baronCash[baron.id] ?? 0) < 200_000) continue;
    const his = Object.entries(state.companies).filter(([, c]) => c.controller === baron.id).map(([id]) => id);
    const where = new Set(his.flatMap((id) => (network.railroads.get(id)?.segments ?? []).flatMap((s) => [s.from, s.to].map((x) => network.cities.get(x)?.state ?? ''))));
    for (const st of where) {
      if (!LEGISLATURES[st] || st === CONGRESS || sb.open.some((b) => b.body === st)) continue;
      const target = mine.map((id) => ({ id, miles: milesInState(state, id, st) })).filter((x) => x.miles > 0).sort((a, b) => b.miles - a.miles)[0];
      if (!target) continue;
      const kind: RoadLawKind = rng.chance(0.5) ? 'roadTax' : 'roadRates';
      if ((state.roadLaws ?? []).some((l) => l.body === st && l.kind === kind && l.railroad === target.id) || sb.waiting[key(st, kind)]) continue;
      // Where the rivals choose their moves he does it the sooner, the more he has against your road.
      const cause = minded(state) ? quarrel(state, baron, target.id, his) : undefined;
      if (cause && state.baronCash[baron.id]! < keepsOf(state, baron)) continue;
      if (!rng.chance(RIVAL_BILL_CHANCE * (cause?.score ?? 1) * (1 + state.notoriety / 50 + heatIn(state, st)))) continue;
      const road = network.railroads.get(target.id)?.short ?? target.id;
      const b: StateBill = {
        id: kind, body: st, monthsLeft: STATE_SESSION_MONTHS,
        support: Math.max(-0.9, Math.min(0.9, -0.1 - effectiveMood(state, st) * 0.2 + state.notoriety / 400)),
        aim: { railroad: target.id, road, by: baron.id, byName: baron.name },
      };
      sb.open.push(b);
      news.push({ kind: 'politics', railroad: target.id, text: `${baron.name}'s men in ${theHouse(st)} bring in ${billTitle(b).replace(/^A /, 'a ')}. It comes to a vote in ${STATE_SESSION_MONTHS} months, and he will be paying for votes until then.${cause ? ` ${cause.why}` : ''}` });
      break;
    }
  }
}

/** Months a consolidation act is before the house. */
export const CONSOLIDATION_MONTHS = 4;
/** What each rival baron with track in the state takes off its support, a month. */
export const CONSOLIDATION_OPPOSITION = 0.015;

/** The state that must consent to joining two roads: where the road taken in runs most. */
export function consentState(state: RailGameState, target: string): string | undefined {
  const { network } = worldOf(state);
  const states = [...new Set((network.railroads.get(target)?.segments ?? []).flatMap((s) => [s.from, s.to].map((x) => network.cities.get(x)?.state ?? '')))].filter((st) => LEGISLATURES[st] && st !== CONGRESS);
  return states.sort((a, b) => milesInState(state, target, b) - milesInState(state, target, a))[0];
}

/** Whether joining these roads is waiting on a legislature now. */
export function consentPending(state: Pick<RailGameState, 'stateBills'>, target: string): boolean {
  const all = [...(state.stateBills?.open ?? []), ...(state.stateBills?.queue ?? [])];
  return all.some((b) => b.merger && (b.merger.target === target || b.merger.buyer === target));
}

/**
 * Two roads' boards agree to join: the state where the road taken in runs
 * must pass an act for it. You need not run both roads; the buyer's board
 * made the offer and the target's took it. The cash part of the price is
 * held in escrow out of the buyer's treasury until the vote. Mutates the state; returns false if no
 * legislature need consent (Britain, or a road with no state), and the
 * caller joins them at once.
 */
export function askConsent(state: RailGameState, buyer: string, target: string, mix: MergerMix, name: string | undefined, news: RailNews[]): boolean {
  if (nationOf(state.scenarioId) !== 'us') return false;
  const st = consentState(state, target);
  if (!st) return false;
  const { network, scenario } = worldOf(state);
  const a = network.railroads.get(buyer)!;
  const z = network.railroads.get(target)!;
  const against = scenario.barons.filter((bn) => Object.entries(state.companies).some(([id, c]) => c.controller === bn.id && milesInState(state, id, st) > 0)).map((bn) => bn.id);
  // The price is fixed today, and the cash part of it leaves the buyer's treasury for escrow until the house decides.
  const terms = mergerTerms(state, buyer, target, mix);
  const escrow = Math.max(0, Math.min(terms?.cash ?? 0, state.companies[buyer]?.treasury ?? 0));
  if (escrow > 0) state.companies[buyer]!.treasury -= escrow;
  const b: StateBill = {
    id: 'consolidation', body: st, monthsLeft: CONSOLIDATION_MONTHS, mine: true,
    support: Math.max(-0.9, Math.min(0.9, STATE_BILLS.consolidation.start + effectiveMood(state, st) * 0.3 + opinionIn(state, st) * 0.2 - against.length * 0.05)),
    merger: { buyer, target, mix, ...(name ? { name } : {}), title: `The consolidation of the ${z.short} with the ${a.short}`, ...(terms ? { price: terms.price } : {}), ...(escrow > 0 ? { escrow } : {}) },
    ...(against.length ? { against } : {}),
  };
  const sb = stateBills(state);
  // Your act goes ahead of a public bill, which waits its turn; only another consolidation keeps it waiting.
  const before = sb.open.find((x) => x.body === st);
  const busy = !!before?.merger;
  if (busy) (sb.queue ??= []).push(b);
  else {
    if (before) {
      sb.open = sb.open.filter((x) => x !== before);
      (sb.queue ??= []).unshift(before);
    }
    sb.open.push(b);
  }
  news.push({ kind: 'control', railroad: buyer, text: `The ${a.short} and ${z.short} boards agree to join, and ask ${theHouse(st)} for an act of consolidation${escrow > 0 ? `. The ${a.short} puts ${dollars(escrow)}, the cash part of the price, in escrow until the vote` : ''}${busy ? ', which will take it up when it has done with the act before it' : `, and it votes in ${CONSOLIDATION_MONTHS} months${before ? `, and ${billTitle(before).replace(/^A /, 'the ')} waits until it has` : ''}`}. Work it under Before the Legislatures.${against.length ? ` ${against.map((id) => scenario.barons.find((x) => x.id === id)?.name).join(' and ')} will fight it.` : ''}` });
  return true;
}

/** Pass every consolidation waiting on a legislature at once, as though the members had all said aye. For tests. Mutates the state. */
export function passConsents(state: RailGameState, news: RailNews[] = state.news): RailGameState {
  const sb = state.stateBills;
  if (!sb) return state;
  const all = [...sb.open, ...(sb.queue ?? [])].filter((b) => b.merger);
  sb.open = sb.open.filter((b) => !b.merger);
  sb.queue = (sb.queue ?? []).filter((b) => !b.merger);
  for (const b of all) pass(state, b, news);
  return state;
}

/** Support at which a legislature overrides a veto: two members in three. */
export const OVERRIDE = 0.34;

/** The governor of a state, as he is now. */
export function governorOf(state: RailGameState, st: string): Official | undefined {
  if (nationOf(state.scenarioId) !== 'us') return undefined;
  return officialsOf(st, state).find((o) => o.office === 'governor');
}

/**
 * Odds the governor vetoes a bill that passes. A venal man does as he was
 * asked, if he was asked; an ambitious one goes with the public; a
 * principled one stands against the railroads when the people do.
 */
export function vetoChance(state: RailGameState, b: StateBill): number {
  // In the chair yourself, you sign what you want and veto what you do not.
  if (governs(state, b.body)) return wantOf(b) === 1 ? 0 : 1;
  const gov = governorOf(state, b.body);
  if (!gov) return 0;
  const forRoads = wantOf(b) === 1;
  // A governor you pay needs no telling, and one who remembers you leans as he feels.
  const his = governorFeels(state, b.body, b.side ?? wantOf(b));
  const asked = b.governor ?? his.asked;
  const public_ = opinionIn(state, b.body);
  let p: number;
  if (gov.temper === 'venal') p = asked ? (asked === -1 ? 0.75 : 0) : forRoads ? 0.05 : 0.1;
  else if (gov.temper === 'ambitious') {
    p = forRoads ? (public_ < -0.15 ? 0.45 : 0.08) : public_ > 0.1 ? 0.35 : 0.05;
    if (asked) p = asked === -1 ? Math.min(0.9, p + 0.25) : p / 2;
  } else p = forRoads ? (public_ < 0 ? 0.4 : 0.12) : 0.05;
  // A governor of the other party stands against what the majority wants.
  const h = houseOf(state, b.body);
  if (h && divided(state, b.body, gov.party) && agendaOn(state, b.body, b.id, !!b.repeal) > 0.05 && !control(h).plurality) p = Math.min(0.95, p + DIVIDED_VETO);
  return Math.max(0, Math.min(0.95, p - his.sign * 0.3));
}

/** Your lobbyist's friends in a house lean its bills your way. Mutates the state. */
export function leanStateBills(state: RailGameState, body: string, friends: number): void {
  for (const b of state.stateBills?.open ?? []) {
    if (b.body !== body) continue;
    b.support = Math.max(-1, Math.min(1, b.support + wantOf(b) * Math.min(0.04, friends * 0.02)));
  }
}

