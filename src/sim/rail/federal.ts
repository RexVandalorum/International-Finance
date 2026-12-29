import { japaneseBills, japaneseMoves } from './japanesePolitics';
import { GERMAN_BILLS, GERMAN_MOVES } from './germanPolitics';
import type { Rng } from '../rng';
import { PLAYER } from './control';
import { offence } from './legal';
import { CONGRESS, effectiveMood, LEGISLATURES } from './politics';
import { legalChance } from './difficulty';
import { attorneyOf, pressTerms } from './agents';
import { hired, reachIn } from './lobbyist';
import { callIn, iousIn } from './favours';
import { governorOf, theHouse } from './stateBills';
import { senateFactor } from './office';
import { isGateway, isBritain, isInterest, isPacific, isSouth, onEra, refill, inNation, nationOf, isGermany, isWorldMap, isJapan } from './era';
import { worldMap } from './worldMaps';
import { newCountry } from './worldMaps/build';
import { SOUTH_LAND_GRANT_STATES } from './south';
import { WEST_LAND_GRANT_STATES } from './west';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { federalDir, swayFrom, tallyWords } from './billCount';
import { membersOf } from './members';
import { noteExposed, noteMoney, noteRollCall, polKey } from './politicians';
import { membersPush, noteDeed } from './politicalMemory';
import { markup, noteSpend } from './backlash';

// Washington. Bills that matter to the railroads come before Congress one
// after another; each has its friends and its enemies, who push it every
// month. You can testify, give dinners at Willard's, or keep a senator on
// retainer, as the Union Pacific's friends did until the Crédit Mobilier
// shares came out. When the session ends, the bill passes or it does not.

export type BillId = 'tariff' | 'landGrants' | 'mail' | 'interstate' | 'safety' | 'resumption';

export interface BillSpec {
  title: string;
  blurb: string;
  /** What happens to you if it passes. */
  ifPassed: string;
  /** Year it is first introduced. */
  from: number;
  /** Whether a railroad man wants it. */
  good: boolean;
  /** Who pushes, and which way: + for, - against, a month. */
  lobby: { who: string; push: number }[];
  /** Where it starts. */
  start: number;
}

export const BILLS: Record<BillId, BillSpec> = {
  tariff: {
    title: 'A lower duty on railroad iron',
    blurb: 'The war tariff doubled what English rails cost. The Pennsylvania ironmasters mean to keep it.',
    ifPassed: 'New track costs 7% less.',
    from: 1866, good: true, start: -0.15,
    lobby: [{ who: 'The Pennsylvania ironmasters', push: -0.03 }, { who: 'The western roads', push: 0.015 }],
  },
  landGrants: {
    title: 'Land grants for the western roads',
    blurb: 'Alternate sections along new lines in the West, as the Illinois Central had. The land reformers call it a giveaway.',
    ifPassed: 'Your roads get $1,500 for every mile they run in Illinois, Indiana, Michigan and Missouri.',
    from: 1866, good: true, start: 0.05,
    lobby: [{ who: 'The land reformers', push: -0.025 }, { who: 'The western roads', push: 0.015 }],
  },
  mail: {
    title: 'The railway mail service',
    blurb: 'Clerks sorting letters in cars on the move, and Congress paying the roads by the mile to carry them.',
    ifPassed: 'The Post Office pays each of your roads $10 a mile a month.',
    from: 1867, good: true, start: 0.1,
    lobby: [{ who: 'The express companies', push: -0.02 }, { who: 'The Postmaster General', push: 0.015 }],
  },
  resumption: {
    title: 'Resuming specie payments',
    blurb: 'Back to gold, with greenbacks redeemed at par. London likes it, and will lend more cheaply to American roads.',
    ifPassed: 'Your bonds sell for a little more, at interest a quarter point lower.',
    from: 1869, good: true, start: -0.1,
    lobby: [{ who: 'The greenbackers', push: -0.02 }, { who: 'The New York banks', push: 0.02 }],
  },
  safety: {
    title: 'An act for air brakes and automatic couplers',
    blurb: 'Brakemen lose fingers and lives on every road. The bill would make every company fit the new brakes and couplers.',
    ifPassed: 'Running costs rise 3% on every road.',
    from: 1871, good: false, start: -0.05,
    lobby: [{ who: 'The Brotherhood of Locomotive Engineers', push: 0.025 }, { who: 'The railroad presidents', push: -0.015 }],
  },
  interstate: {
    title: 'An interstate commerce bill',
    blurb: 'Reagan of Texas would forbid pools and rebates and make rates "reasonable", whatever that means.',
    ifPassed: 'No road may charge more than 95% of the tariff, anywhere.',
    from: 1874, good: false, start: -0.1,
    lobby: [{ who: 'The Grange and the shippers', push: 0.03 }, { who: 'The railroad presidents', push: -0.015 }],
  },
};

export const BILL_ORDER = Object.keys(BILLS) as BillId[];

const AMERICAN_BILLS = { ...BILLS };

/** The bills of the Mania years at Westminster. The same levers, the British causes. Those Britain never saw are never introduced. */
const BRITISH_BILLS: Record<BillId, BillSpec> = {
  tariff: {
    title: 'Lower duties on Baltic timber',
    blurb: 'Sleepers, bridges and carriages are built of timber, and the duty on foreign timber protects the Canadian trade. Sir Robert Peel means to cut it.',
    ifPassed: 'New track costs 7% less.',
    from: 1844, good: true, start: 0.05,
    lobby: [{ who: 'The colonial shipowners', push: -0.02 }, { who: 'The free traders of the League', push: 0.02 }],
  },
  landGrants: {
    title: 'Land grants', blurb: 'Not in England.', ifPassed: 'Nothing.', from: 9999, good: true, start: 0, lobby: [],
  },
  mail: {
    title: 'Fair pay for carrying the mails',
    blurb: 'The Post Office makes every railway carry the mails at whatever price it names. The companies want an arbitrator and a fair rate.',
    ifPassed: 'The Post Office pays each of your lines £10 a mile a month.',
    from: 1844, good: true, start: 0,
    lobby: [{ who: 'The Postmaster General', push: -0.015 }, { who: 'The railway members', push: 0.02 }],
  },
  resumption: {
    title: 'Registration of joint-stock companies',
    blurb: 'Mr. Gladstone\'s bill would make every company register its directors and its accounts, so that the public can tell a railway from a bubble.',
    ifPassed: 'Your bonds sell for a little more, at interest a quarter point lower.',
    from: 1844, good: true, start: 0.05,
    lobby: [{ who: 'The promoters of bubbles', push: -0.015 }, { who: 'The banks', push: 0.015 }],
  },
  safety: {
    title: 'An act for the inspection of railways',
    blurb: 'Board of Trade inspectors to pass every new line, look into every accident and order the companies to mend their ways.',
    ifPassed: 'Running costs rise 3% on every line.',
    from: 1845, good: false, start: 0.05,
    lobby: [{ who: 'The Board of Trade', push: 0.025 }, { who: 'The railway members', push: -0.015 }],
  },
  interstate: {
    title: 'A Railway Board to fix the fares',
    blurb: 'Lord Dalhousie\'s board would report on every bill and the State would cap what the companies charge, as Mr. Gladstone wanted in 1844.',
    ifPassed: 'No line may charge more than 95% of the tariff, anywhere.',
    from: 1845, good: false, start: -0.05,
    lobby: [{ who: 'The traders and the Radicals', push: 0.025 }, { who: 'The railway members', push: -0.02 }],
  },
};

/** The same levers after the Mania, with the causes of the sixty years that followed it. */
const INTEREST_BILLS: Record<BillId, BillSpec> = {
  ...BRITISH_BILLS,
  tariff: {
    title: 'An end to the timber duties',
    blurb: 'Baltic timber still pays a duty that Canadian timber does not, and every sleeper and wagon is made of it. The free traders mean to finish what Sir Robert Peel began.',
    ifPassed: 'New track costs 7% less.',
    from: 1851, good: true, start: 0,
    lobby: [{ who: 'The colonial shipowners', push: -0.02 }, { who: 'The free traders', push: 0.025 }],
  },
  mail: { ...BRITISH_BILLS.mail, from: 1849 },
  resumption: {
    title: 'Registration of railway debentures',
    blurb: 'Nobody can tell what a railway has borrowed until it fails. The bill would have every company register its debentures at the Joint Stock Office twice a year.',
    ifPassed: 'Your bonds sell for a little more, at interest a quarter point lower.',
    from: 1862, good: true, start: 0,
    lobby: [{ who: 'The contractors with bonds to place', push: -0.02 }, { who: 'The banks', push: 0.02 }],
  },
  safety: {
    title: 'The block, the lock and the brake',
    blurb: 'The Board of Trade would make every company work its trains by the block, interlock its signals and points, and fit brakes that stop the whole train.',
    ifPassed: 'Every line must be fitted within two years and a half, and running costs rise 3%.',
    from: 1871, good: false, start: -0.05,
    lobby: [{ who: 'The Board of Trade and the coroners', push: 0.025 }, { who: 'The railway interest', push: -0.02 }],
  },
  interstate: {
    title: 'A bill to cut every maximum rate',
    blurb: 'Farmers and ironmasters say that foreign goods are carried for less than their own, and that the Railway Commissioners are too slow for them. A member for a farming county would have Parliament cut the rates down itself.',
    ifPassed: 'No line may charge more than 95% of the tariff, anywhere.',
    from: 1881, good: false, start: -0.05,
    lobby: [{ who: 'The traders and the chambers of commerce', push: 0.025 }, { who: 'The railway interest', push: -0.02 }],
  },
};

/** A bill on its way through Congress or a state house, as your moves see it. */
export interface BillTrack {
  /** Over 0 it passes. */
  support: number;
  /** Months to the vote. */
  monthsLeft: number;
  /** You have already testified this session. */
  testified?: boolean;
  /** Moves that can be made once a session, already made. */
  used?: FederalMove[];
  /** Your attorney's amendments are in it: a bad law passed with them lapses. */
  amended?: boolean;
  /** You have seen the governor: what you asked of him, +1 to sign, -1 to veto. */
  governor?: 1 | -1;
  /** The government has staked itself on it: what is left of a push, and of the same push made again. */
  staked?: number;
  /** Moves already made on such a bill, again and again. */
  worn?: FederalMove[];
  /** Named members your moves brought over, by member id: +1 for the bill, -1 against (billCount.ts). */
  swayed?: Record<string, 1 | -1>;
  /** The committee chairman, seen and paid: +1 to report it favorably, -1 to keep it in committee. */
  chair?: 1 | -1;
  /** You have been to see the chairman about it, whether he agreed or not. */
  chairAsked?: boolean;
  /** Kept in committee: it dies at the month's end without a vote. */
  buried?: boolean;
  /** The side you last took on it: +1 for, -1 against. Your men vote with it. */
  side?: 1 | -1;
}

export interface Bill extends BillTrack {
  id: BillId;
}

export interface FederalState {
  bills: Bill[];
  passed: BillId[];
  /** Bills that failed, and the months before they come back. */
  waiting: Partial<Record<BillId, number>>;
  /** Senators on retainer: months left. */
  senators?: number;
  /** Laws passed with your attorney's sunset clause, and the months before they lapse. */
  sunset?: Partial<Record<BillId, number>>;
}

export type FederalMove = 'testify' | 'press' | 'dinners' | 'senator' | 'governor' | 'callIn' | 'campaign' | 'amend' | 'dirt' | 'gallery';
/** The man a move needs in your pay. */
export type MoveNeeds = 'lobby' | 'press' | 'attorney' | 'detective' | 'guards' | 'iou' | 'state';

export interface MoveSpec {
  label: string;
  /** In the national body; a state house costs less, by its price. */
  cost: number;
  push: number;
  notoriety: number;
  exposure: number;
  blurb: string;
  needs?: MoveNeeds;
  /** Once a session for each bill. */
  once?: boolean;
}

export const MOVES: Record<FederalMove, MoveSpec> = {
  testify: { label: 'Testify before the committee', cost: 0, push: 0.12, notoriety: 0, exposure: 0, once: true, blurb: 'Free, once a session. A notorious witness does more harm than good.' },
  press: { label: 'Buy space in the Washington papers', cost: 20_000, push: 0.06, notoriety: 0, exposure: 0, blurb: 'Letters and editorials. Slow but safe.' },
  dinners: { label: "Dinners at Willard's", cost: 40_000, push: 0.12, notoriety: 1, exposure: 0.03, blurb: 'Terrapin, canvasback and champagne for the committee. Your lobbyist\'s friends make them go further.' },
  senator: { label: 'Put a senator on retainer', cost: 150_000, push: 0.3, notoriety: 4, exposure: 0.15, blurb: 'Legal fees, they call it. For a year he leans every bill your way. If it is revealed, it is another Crédit Mobilier.' },
  governor: { label: 'See the governor', cost: 60_000, push: 0, notoriety: 2, exposure: 0.08, needs: 'state', once: true, blurb: 'Ask him to sign it or veto it, as you want. A venal man obliges, an ambitious one minds the public, and a principled one may tell the papers.' },
  callIn: { label: 'Call in a favor', cost: 0, push: 0.15, notoriety: 0, exposure: 0, needs: 'iou', blurb: 'A member who owes you votes your way, and brings a friend. Each favor is good once.' },
  campaign: { label: 'Have your paper take it up', cost: 15_000, push: 0.15, notoriety: 1, exposure: 0.05, needs: 'press', blurb: 'Your newspaper man runs leaders and letters for a month, at his price and his risk.' },
  amend: { label: 'Have your attorney draft amendments', cost: 10_000, push: 0.08, notoriety: 0, exposure: 0, needs: 'attorney', once: true, blurb: 'Clauses that blunt it. A bad law passed with his amendments lapses after two years. A better lawyer moves more votes.' },
  dirt: { label: 'Have your detective find something on the chairman', cost: 25_000, push: 0.25, notoriety: 2, exposure: 0.12, needs: 'detective', once: true, blurb: 'A letter, a woman, a note of hand. The chairman votes as he is told, and if it comes out, it is blackmail.' },
  gallery: { label: 'Pack the gallery', cost: 5_000, push: 0.1, notoriety: 3, exposure: 0.1, needs: 'guards', once: true, blurb: 'Your guards and their friends fill the gallery and the lobby. The members notice, and so do the papers.' },
};

export const MOVE_ORDER = Object.keys(MOVES) as FederalMove[];

const AMERICAN_MOVES = { ...MOVES };
const BRITISH_MOVES: typeof MOVES = {
  testify: { label: 'Give evidence before the committee', cost: 0, push: 0.12, notoriety: 0, exposure: 0, once: true, blurb: 'Free, once a session. A notorious witness does more harm than good.' },
  press: { label: 'Take up the railway papers', cost: 5_000, push: 0.06, notoriety: 0, exposure: 0, blurb: 'Letters and leaders in the Railway Times and Herapath\'s Journal. Slow but safe.' },
  dinners: { label: 'Dinners at the Carlton and the Reform', cost: 10_000, push: 0.12, notoriety: 1, exposure: 0.03, blurb: 'Turtle, venison and claret for the members of the committee, of both parties. Your agent\'s friends make them go further.' },
  senator: { label: 'Put a member on retainer', cost: 40_000, push: 0.3, notoriety: 4, exposure: 0.15, blurb: 'A seat on a provisional committee, with scrip allotted at par. For a year he leans every bill your way. If it is revealed, the House will have a select committee on it.' },
  governor: { label: 'See the governor', cost: 15_000, push: 0, notoriety: 2, exposure: 0.08, needs: 'state', once: true, blurb: 'Not in England.' },
  callIn: { label: 'Call in a favor', cost: 0, push: 0.15, notoriety: 0, exposure: 0, needs: 'iou', blurb: 'A member who owes you votes your way, and brings a friend. Each favor is good once.' },
  campaign: { label: 'Have your journal take it up', cost: 4_000, push: 0.15, notoriety: 1, exposure: 0.05, needs: 'press', blurb: 'Your journalist runs leaders and letters for a month, at his price and his risk.' },
  amend: { label: 'Have counsel draft amendments', cost: 2_500, push: 0.08, notoriety: 0, exposure: 0, needs: 'attorney', once: true, blurb: 'Clauses that blunt it. A bad act passed with his amendments lapses after two years. Better counsel moves more votes.' },
  dirt: { label: 'Have your inquiry agent find something on the chairman', cost: 6_000, push: 0.25, notoriety: 2, exposure: 0.12, needs: 'detective', once: true, blurb: 'A letter, a debt, a lady in St. John\'s Wood. The chairman votes as he is told, and if it comes out, it is blackmail.' },
  gallery: { label: 'Fill the committee room', cost: 1_000, push: 0.1, notoriety: 3, exposure: 0.1, needs: 'guards', once: true, blurb: 'Your men and their friends crowd the committee room and the lobby. The members notice, and so do the papers.' },
};

/** The same moves in a state house: the names change, not the work. */
const STATE_LABELS: Partial<Record<FederalMove, string>> = {
  press: 'Buy space in the state papers',
  dinners: 'Dinners for the committee',
  senator: 'Put a member on retainer',
};

/** In the West the Pacific Railway Acts have made land grants the custom: the bill would give them to every road. */
const WESTERN_BILLS: Record<BillId, BillSpec> = {
  ...AMERICAN_BILLS,
  landGrants: {
    ...AMERICAN_BILLS.landGrants,
    blurb: 'Alternate sections along every new line west of the Mississippi, as the Pacific roads have. The land reformers and the settlers call it a giveaway.',
    ifPassed: 'Your roads get $1,500 for every mile they run west of the Mississippi.',
    from: 1865,
  },
};

/** In the South the rate pool of 1875 has its twelve years: Congress takes the bill up in earnest in the eighties. */
const SOUTHERN_BILLS: Record<BillId, BillSpec> = { ...AMERICAN_BILLS, interstate: { ...AMERICAN_BILLS.interstate, from: 1886 } };

/** The same causes in the words of any country, for the world maps. The land grants go to the country lately opened. */
const worldBills = (open: string[]): Record<BillId, BillSpec> => ({
  tariff: {
    title: 'A lower duty on foreign rails',
    blurb: 'Rails, engines and bridge iron come in by sea and pay at the custom house. The treasury lives on the duty and the ironmasters shelter behind it.',
    ifPassed: 'New track costs 7% less.',
    from: 1850, good: true, start: -0.15,
    lobby: [{ who: 'The ironmasters', push: -0.03 }, { who: 'The merchants of the ports', push: 0.015 }],
  },
  landGrants: {
    title: 'Land grants for the frontier roads',
    blurb: 'Blocks of public land along every new line in the open country. The landlords want no cheap acres on the market.',
    ifPassed: open.length ? `Your roads get $1,500 for every mile they run in ${open.length > 1 ? `${open.slice(0, -1).join(', ')} and ${open[open.length - 1]}` : open[0]}.` : 'Nothing.',
    from: open.length ? 1855 : 9999, good: true, start: 0.05,
    lobby: [{ who: 'The landlords', push: -0.025 }, { who: 'The colonizing companies', push: 0.015 }],
  },
  mail: {
    title: 'A subsidy for the mails',
    blurb: 'Clerks sorting letters in cars on the move, and the post office paying the roads by the mile to carry them.',
    ifPassed: 'The post office pays each of your roads $10 a mile a month.',
    from: 1855, good: true, start: 0.1,
    lobby: [{ who: 'The coaching firms', push: -0.02 }, { who: 'The minister of posts', push: 0.015 }],
  },
  resumption: {
    title: 'A sound currency on gold',
    blurb: 'Paper redeemed at par and the state\'s debts paid in gold. London likes it, and will lend more cheaply.',
    ifPassed: 'Your bonds sell for a little more, at interest a quarter point lower.',
    from: 1869, good: true, start: -0.1,
    lobby: [{ who: 'The debtors and the exporters', push: -0.02 }, { who: 'The bankers', push: 0.02 }],
  },
  safety: {
    title: 'An act for brakes and couplers',
    blurb: 'Trainmen lose fingers and lives on every road. The bill would make every company fit the new brakes and couplers.',
    ifPassed: 'Running costs rise 3% on every road.',
    from: 1875, good: false, start: -0.05,
    lobby: [{ who: 'The trainmen\'s societies', push: 0.025 }, { who: 'The railroad presidents', push: -0.015 }],
  },
  interstate: {
    title: 'A railroad commission to fix the rates',
    blurb: 'A board of the ministers\' choosing would hear every shipper\'s complaint and set the rates the roads may charge.',
    ifPassed: 'No road may charge more than 95% of the tariff, anywhere.',
    from: 1874, good: false, start: -0.1,
    lobby: [{ who: 'The shippers', push: 0.03 }, { who: 'The railroad presidents', push: -0.015 }],
  },
});
const WORLD_MOVES: typeof MOVES = {
  ...AMERICAN_MOVES,
  press: { ...AMERICAN_MOVES.press, label: 'Buy space in the capital\'s papers' },
  dinners: { ...AMERICAN_MOVES.dinners, label: 'Dinners at the Grand Hotel', blurb: 'Oysters, game and champagne for the committee. Your lobbyist\'s friends make them go further.' },
  senator: { ...AMERICAN_MOVES.senator, label: 'Put a member on retainer', blurb: 'Legal fees, they call it. For a year he leans every bill your way. If it is revealed, it is a scandal in every paper.' },
};

onEra((id) => {
  refill(BILLS, isJapan(id) ? japaneseBills() : worldMap(id) ? worldBills(newCountry(worldMap(id)!)) : isInterest(id) ? INTEREST_BILLS : isBritain(id) ? BRITISH_BILLS : isGermany(id) ? GERMAN_BILLS : isPacific(id) ? WESTERN_BILLS : isSouth(id) ? SOUTHERN_BILLS : AMERICAN_BILLS);
  refill(WESTERN_STATES, worldMap(id) ? newCountry(worldMap(id)!) : isPacific(id) ? WEST_LAND_GRANT_STATES : isGateway(id) ? [...AMERICAN_WESTERN_STATES, 'Iowa'] : isSouth(id) ? SOUTH_LAND_GRANT_STATES : AMERICAN_WESTERN_STATES);
  refill(MOVES, isWorldMap(id) ? WORLD_MOVES : inNation(id, AMERICAN_MOVES, BRITISH_MOVES, GERMAN_MOVES, japaneseMoves()));
});

export const SESSION_MONTHS = 8;
export const RETRY_MONTHS = 18;
export const MAIL_PER_MILE = 10;
export const LAND_GRANT_PER_MILE = 1_500;
export const WESTERN_STATES: string[] = ['Illinois', 'Indiana', 'Michigan', 'Missouri', 'Wisconsin'];
const AMERICAN_WESTERN_STATES = [...WESTERN_STATES];
export const SAFETY_COST = 1.03;
export const INTERSTATE_CAP = 0.95;
export const RESUMPTION_DISCOUNT = 0.0025;

export function federal(state: RailGameState): FederalState {
  return (state.federal ??= { bills: [], passed: [], waiting: {} });
}

export function passed(state: RailGameState, id: BillId): boolean {
  return id === 'tariff' ? state.tariff === 'reduced' : !!state.federal?.passed.includes(id);
}

/** What a move is called in a body. */
export function moveLabel(state: Pick<RailGameState, 'scenarioId'>, move: FederalMove, body: string = CONGRESS): string {
  return body !== CONGRESS && nationOf(state.scenarioId) === 'us' && STATE_LABELS[move] ? STATE_LABELS[move]! : MOVES[move].label;
}

/** What a move costs in a body: a state house is cheaper than Congress, by what it costs to buy. */
export function moveCost(state: RailGameState, move: FederalMove, body: string = CONGRESS): number {
  const m = MOVES[move];
  const scale = body === CONGRESS ? 1 : Math.max(0.1, (LEGISLATURES[body]?.price ?? 50_000) / (LEGISLATURES[CONGRESS]?.price ?? 250_000));
  const press = move === 'campaign' ? pressTerms(state)?.cost ?? 1 : 1;
  return Math.round((m.cost * scale * press * markup(state, body)) / 500) * 500;
}

/** How a push from you lands: a witness the papers hate does harm; the right man makes a move go further. */
export function movePush(state: RailGameState, move: FederalMove, body: string = CONGRESS): number {
  return moveBase(state, move, body) * (body === CONGRESS && move !== 'testify' ? senateFactor(state) : 1);
}

function moveBase(state: RailGameState, move: FederalMove, body: string): number {
  const m = MOVES[move];
  if (move === 'testify') return m.push * (1 - state.notoriety / 50);
  if (move === 'dinners') {
    const l = hired(state);
    return m.push * (l ? Math.min(1.8, reachIn(l, body)) : 1);
  }
  if (move === 'amend') return m.push * ((attorneyOf(state)?.power ?? 0.6) / 0.6);
  return m.push;
}

/** Who you need in your pay for a move, if you lack him. */
export function moveNeedProblem(state: RailGameState, move: FederalMove): string | null {
  switch (MOVES[move].needs) {
    case 'lobby': return state.lobbyHire ? null : 'Hire a lobbyist first.';
    case 'press': return state.agents?.press ? null : 'Hire a newspaper man first.';
    case 'attorney': return state.agents?.attorney ? null : 'Hire an attorney first.';
    case 'detective': return state.agents?.detective ? null : 'Hire a detective first.';
    case 'guards': return state.legal?.guards ? null : 'Hire guards first.';
    default: return null;
  }
}

/** Why a move cannot be made in this body for want of someone who owes you, or null. */
function owedProblem(state: RailGameState, body: string, move: FederalMove): string | null {
  if (MOVES[move].needs === 'state' && (body === CONGRESS || nationOf(state.scenarioId) !== 'us')) return 'Only a state has a governor to sign it.';
  return MOVES[move].needs === 'iou' && iousIn(state, body) === 0 ? 'No member there owes you a favor.' : null;
}

/** Why a move cannot be made on a bill in a body just now, or null. */
export function billMoveProblem(state: RailGameState, body: string, b: BillTrack | undefined, move: FederalMove): string | null {
  if (!b || !MOVES[move]) return body === CONGRESS ? `That bill is not before ${CONGRESS}.` : 'That bill is not before the legislature.';
  if (state.finished) return 'The game is over.';
  const need = moveNeedProblem(state, move) ?? owedProblem(state, body, move);
  if (need) return need;
  if (move === 'testify' && b.testified) return 'You have testified this session.';
  if (MOVES[move].once && b.used?.includes(move)) return 'Done once this session.';
  if (move === 'senator' && (body === CONGRESS ? (state.federal?.senators ?? 0) > 0 : (state.legislatures?.[body]?.lobbied ?? 0) > 0)) return 'You have a man on retainer there already.';
  if (body !== CONGRESS && state.legal?.warrants.some((w) => w.state === body)) return `There is a warrant for your arrest in ${body}.`;
  if (state.cash < moveCost(state, move, body)) return 'You do not have the cash.';
  return null;
}

/** What is left of a move on a bill the government has staked itself on: half of it, and half of that when it is made again. */
export const stakedPart = (b: BillTrack, move: FederalMove): number => (b.staked ? b.staked ** (1 + (b.worn ?? []).filter((m) => m === move).length) : 1);

/** Push a bill in a body your way. `side` is +1 for it, -1 against. Mutates the state; the caller checks billMoveProblem. */
export function applyBillMove(state: RailGameState, body: string, b: BillTrack, title: string, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[], count?: { dir: 1 | -1; session: number }): void {
  const m = MOVES[move];
  const paid = moveCost(state, move, body);
  state.cash -= paid;
  noteSpend(state, body, paid);
  state.notoriety = Math.min(100, state.notoriety + m.notoriety);
  b.side = side;
  const push = movePush(state, move, body) * stakedPart(b, move);
  if (b.staked) (b.worn ??= []).push(move);
  b.support = Math.max(-1, Math.min(1, b.support + push * side));
  if (m.once && move !== 'testify') (b.used ??= []).push(move);
  const before = news.length;
  let debtor: string | undefined;
  const where = body === CONGRESS ? CONGRESS : theHouse(body);
  // A title that names a road keeps its capitals.
  const what = /^(The|Honoring) /.test(title) ? title.charAt(0).toLowerCase() + title.slice(1) : title.toLowerCase();
  switch (move) {
    case 'testify':
      b.testified = true;
      news.push({
        kind: 'politics',
        text: push >= 0
          ? `${isGermany(state.scenarioId) ? 'You send in a memorandum' : isJapan(state.scenarioId) ? 'You send in a petition' : 'You testify'} ${side > 0 ? 'for' : 'against'} ${what}. The ${isGermany(state.scenarioId) ? 'delegates read it' : isJapan(state.scenarioId) ? 'ministers read it' : 'committee listens'}.`
          : `${isGermany(state.scenarioId) ? 'You send in a memorandum' : isJapan(state.scenarioId) ? 'You send in a petition' : 'You testify'} ${side > 0 ? 'for' : 'against'} ${what}, and the members who read the papers vote the other way out of spite.`,
      });
      break;
    case 'senator':
      if (body === CONGRESS) federal(state).senators = 12;
      else if (state.legislatures?.[body]) state.legislatures[body]!.lobbied = 12;
      break;
    case 'amend':
      b.amended = true;
      news.push({ kind: 'politics', text: `Your attorney's amendments to ${what} go before ${where}. Some members who could not vote for it as it stood can vote for it now, and the rest will not read them.` });
      break;
    case 'governor':
      b.governor = side;
      news.push({ kind: 'politics', text: `You call on the governor of ${body} about ${what}, and ask him to ${side > 0 ? 'sign it' : 'veto it'} if it passes.` });
      break;
    case 'callIn':
      debtor = callIn(state, body)?.memberId;
      news.push({ kind: 'politics', text: `You call in a favor on ${what}. A member who owes you votes your way, and brings a friend.` });
      break;
    case 'campaign':
      news.push({ kind: 'politics', text: `Your paper takes up ${what} with leaders, letters from "A ${isGermany(state.scenarioId) ? 'Patriot' : 'Farmer'}" and "A Taxpayer", and a cartoon.` });
      break;
    case 'dirt':
      news.push({ kind: 'politics', text: `Your detective calls on the committee chairman in ${body === CONGRESS ? inNation(state.scenarioId, 'Washington', 'Westminster', 'Berlin', 'Tokyo') : body} with copies of some letters. He finds he sees ${what} quite differently now.` });
      break;
    case 'gallery':
      news.push({ kind: 'politics', text: `Your guards and their friends fill the gallery for the debate on ${what}. The members speak with one eye on them.` });
      break;
  }
  // Where the house has named members, the move reaches one of them, or a bloc.
  const sway = count && push > 0 ? swayFrom(state, body, b, move, side, count.dir, count.session, debtor) : { text: '' };
  if (move === 'dirt' && sway.id) {
    const c = membersOf(state, body).find((x) => x.id === sway.id);
    if (c) noteDeed(state, polKey(c.id, c.name), 'dirt');
  }
  if (sway.text) {
    const last = news.at(-1);
    if (last && news.length > before && last.kind === 'politics') last.text = `${last.text} ${sway.text}`;
    else news.push({ kind: 'politics', text: sway.text });
  }
  const gov = move === 'governor' ? governorOf(state, body) : undefined;
  const temper = gov?.temper;
  // What he took goes on his record.
  const man = gov ?? ((move === 'dinners' || move === 'senator') && sway.id ? membersOf(state, body).find((x) => x.id === sway.id) : undefined);
  if (man && man.temper !== 'principled') noteMoney(state, polKey(man.id, man.name), { what: move === 'dinners' ? `Dinners, over ${what}` : move === 'senator' ? 'A year\'s retainer' : `For ${what}`, amount: paid, by: PLAYER });
  if (man) noteDeed(state, polKey(man.id, man.name), man.temper === 'principled' ? 'insulted' : 'paid');
  const exposure = m.exposure * (move === 'campaign' ? pressTerms(state)?.exposure ?? 1 : move === 'dinners' ? hired(state)?.exposure ?? 1 : temper === 'principled' ? 3 : temper === 'venal' ? 0.5 : 1);
  if (exposure && rng.chance(legalChance(state, exposure))) {
    b.support = Math.max(-1, Math.min(1, b.support - push * side * 2));
    state.notoriety = Math.min(100, state.notoriety + 10);
    if (sway.id) delete b.swayed![sway.id];
    if (man) noteExposed(state, polKey(man.id, man.name));
    if (move === 'governor') b.governor = undefined;
    const text = move === 'governor'
      ? `The governor of ${body} tells the papers you came to him about ${what}. He will do the opposite now, he says, and the members who were wavering agree with him.`
      : move === 'dirt'
      ? `The chairman goes to the papers himself. Your detective tried to blackmail him over ${what}. Members who were wavering vote the other way to show they cannot be frightened.`
      : move === 'gallery'
        ? `A fight breaks out in the gallery during the debate on ${what}, and the papers trace the roughs to your pay. The members vote the other way to show they cannot be bullied.`
        : move === 'campaign'
          ? `A rival paper prints who paid for the leaders on ${what}. Members who were moved by them now vote the other way.`
          : body === CONGRESS
            ? `${inNation(state.scenarioId, 'A House committee subpoenas the accounts.', 'A select committee calls for the accounts.', 'A dismissed clerk sends copies of the accounts to the ministers.', 'A dismissed clerk sends copies of the accounts to the newspapers.')} Your money has been reaching members voting on ${what}. Members who took it now vote the other way to save their seats.`
            : `A clerk ${isGermany(state.scenarioId) ? 'of the chamber' : isJapan(state.scenarioId) ? 'in the governor\'s office' : `in the ${body} capitol`} talks. Your money has been reaching members voting on ${what}. Those who took it now vote the other way to save their seats.`;
    news.push({ ...(body === CONGRESS && (move === 'senator' || move === 'dinners') ? { pop: 'inquiry' as const, reasons: [move === 'senator' ? 'A member on retainer' : 'Dinners for the committee', `Money to members voting on ${what}`] } : {}), kind: 'scandal', text });
    offence(state, rng, news, {
      states: body === CONGRESS ? [] : [body],
      body,
      severity: move === 'dirt' ? 0.4 : 0.3,
      cause: move === 'dirt' ? 'blackmail' : move === 'gallery' ? 'intimidating the legislature' : body === CONGRESS ? `bribing ${CONGRESS}` : 'corrupting the legislature',
    });
  }
}

export function federalProblem(state: RailGameState, billId: BillId, move: FederalMove): string | null {
  return billMoveProblem(state, CONGRESS, state.federal?.bills.find((x) => x.id === billId), move);
}

/** Push a bill before Congress your way. `side` is +1 for it, -1 against. Mutates the state. */
export function federalMove(state: RailGameState, billId: BillId, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  const b = state.federal!.bills.find((x) => x.id === billId)!;
  applyBillMove(state, CONGRESS, b, BILLS[billId].title, move, side, rng, news, { dir: federalDir(billId), session: SESSION_MONTHS });
}

/** Months a bad law passed with your attorney's amendments stands. */
export const SUNSET_MONTHS = 24;

/** A bill's title inside a sentence, with its proper names kept. */
const billInText = (id: BillId) => BILLS[id].title.toLowerCase().replace(/\benglish\b/, 'English').replace(/\bbaltic\b/, 'Baltic').replace(/\bhokkaido\b/, 'Hokkaido');

/** Bills come up, their friends and enemies push, and the sessions end in votes. Mutates the state. */
export function federalMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const f = federal(state);
  for (const [id, m] of Object.entries(f.waiting) as [BillId, number][]) {
    if (m <= 1) delete f.waiting[id];
    else f.waiting[id] = m - 1;
  }
  if (f.senators && f.senators > 0) f.senators -= 1;
  for (const [id, m] of Object.entries(f.sunset ?? {}) as [BillId, number][]) {
    if (m > 1) {
      f.sunset![id] = m - 1;
      continue;
    }
    delete f.sunset![id];
    f.passed = f.passed.filter((x) => x !== id);
    f.waiting[id] = RETRY_MONTHS;
    news.push({ kind: 'politics', text: `${BILLS[id].title} lapses under the sunset clause your attorney wrote into it.` });
  }
  for (const id of BILL_ORDER) {
    if (state.year < BILLS[id].from || passed(state, id) || f.waiting[id] || f.bills.some((b) => b.id === id)) continue;
    f.bills.push({ id, support: BILLS[id].start, monthsLeft: SESSION_MONTHS });
    news.push({ kind: 'politics', text: `Now before ${CONGRESS} is ${billInText(id)}. ${BILLS[id].blurb} It comes to a vote in ${SESSION_MONTHS} months.` });
    break;
  }
  const mood = effectiveMood(state, CONGRESS);
  for (const b of f.bills) {
    const spec = BILLS[b.id];
    const drift = spec.lobby.reduce((s, l) => s + l.push, 0) + (spec.good ? 1 : -1) * mood * 0.01 + (rng.next() - 0.5) * 0.04;
    b.support = Math.max(-1, Math.min(1, b.support + drift));
    // A senator on retainer leans every bill your way, a little.
    if ((f.senators ?? 0) > 0) b.support = Math.max(-1, Math.min(1, b.support + (spec.good ? 0.01 : -0.01)));
    membersPush(state, CONGRESS, b, federalDir(b.id));
    b.monthsLeft -= 1;
  }
  for (const b of f.bills.filter((x) => x.monthsLeft <= 0)) {
    const spec = BILLS[b.id];
    const final = b.support + (rng.next() - 0.5) * 0.1;
    const vote = tallyWords(state, CONGRESS, final);
    noteRollCall(state, CONGRESS, spec.title, final, federalDir(b.id), { want: federalDir(b.id), ...(b.side ? { side: b.side } : {}), ...(b.swayed ? { swayed: b.swayed } : {}) });
    if (final > 0) {
      if (b.id === 'tariff') state.tariff = 'reduced';
      else f.passed.push(b.id);
      if (b.amended && !spec.good) (f.sunset ??= {})[b.id] = SUNSET_MONTHS;
      news.push({ kind: 'politics', text: `${CONGRESS.charAt(0).toUpperCase()}${CONGRESS.slice(1)} passes ${billInText(b.id)}${vote}. ${spec.ifPassed}` });
      if (b.id === 'landGrants') grantLand(state, news);
    } else {
      f.waiting[b.id] = RETRY_MONTHS;
      news.push({ kind: 'politics', text: `${spec.title} fails in ${CONGRESS}${vote}. Its friends will bring it back.` });
    }
  }
  f.bills = f.bills.filter((x) => x.monthsLeft > 0);
  if (f.passed.includes('mail')) {
    const { network } = worldOf(state);
    for (const [id, c] of Object.entries(state.companies)) {
      if (c.controller !== PLAYER) continue;
      const miles = (network.railroads.get(id)?.segments ?? []).reduce((s, x) => s + x.miles, 0);
      c.treasury += miles * MAIL_PER_MILE;
    }
  }
}

function grantLand(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  let total = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    const miles = (network.railroads.get(id)?.segments ?? []).filter((s) => [s.from, s.to].some((x) => WESTERN_STATES.includes(network.cities.get(x)?.state ?? ''))).reduce((s, x) => s + x.miles, 0);
    c.treasury += miles * LAND_GRANT_PER_MILE;
    total += miles * LAND_GRANT_PER_MILE;
  }
  if (total) news.push({ kind: 'politics', text: `Your roads sell their new federal lands to settlers for ${coin(total)}.` });
}

/** Running costs under federal law. */
export function federalCostFactor(state: RailGameState): number {
  return state.federal?.passed.includes('safety') ? SAFETY_COST : 1;
}

/** The highest rate federal law allows. */
export function federalRateCap(state: RailGameState): number {
  return state.federal?.passed.includes('interstate') ? INTERSTATE_CAP : Infinity;
}

/** Bond interest saved under federal law. */
export function federalBondDiscount(state: RailGameState): number {
  return state.federal?.passed.includes('resumption') ? RESUMPTION_DISCOUNT : 0;
}
