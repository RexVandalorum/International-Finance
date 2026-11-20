import type { Rng } from '../rng';
import { PLAYER } from './control';
import { offence } from './legal';
import { CONGRESS, effectiveMood } from './politics';
import { isMania, isPacific, onEra, refill } from './era';
import { WEST_LAND_GRANT_STATES } from './west';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { cur } from './money';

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
    blurb: 'Back to gold: greenbacks redeemed at par. London likes it, and will lend more cheaply to American roads.',
    ifPassed: 'Your bonds sell for a little more: interest a quarter point lower.',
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
    ifPassed: 'Your bonds sell for a little more: interest a quarter point lower.',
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

export interface Bill {
  id: BillId;
  /** Over 0 it passes. */
  support: number;
  /** Months to the vote. */
  monthsLeft: number;
  /** You have already testified this session. */
  testified?: boolean;
}

export interface FederalState {
  bills: Bill[];
  passed: BillId[];
  /** Bills that failed, and the months before they come back. */
  waiting: Partial<Record<BillId, number>>;
  /** Senators on retainer: months left. */
  senators?: number;
}

export type FederalMove = 'testify' | 'dinners' | 'senator' | 'press';

export const MOVES: Record<FederalMove, { label: string; cost: number; push: number; notoriety: number; exposure: number; blurb: string }> = {
  testify: { label: 'Testify before the committee', cost: 0, push: 0.12, notoriety: 0, exposure: 0, blurb: 'Free, once a session. A notorious witness does more harm than good.' },
  press: { label: 'Buy space in the Washington papers', cost: 20_000, push: 0.06, notoriety: 0, exposure: 0, blurb: 'Letters and editorials. Slow but safe.' },
  dinners: { label: "Dinners at Willard's", cost: 40_000, push: 0.12, notoriety: 1, exposure: 0.03, blurb: 'Terrapin, canvasback and champagne for the committee.' },
  senator: { label: 'Put a senator on retainer', cost: 150_000, push: 0.3, notoriety: 4, exposure: 0.15, blurb: 'Legal fees, they call it. If it is revealed, it is another Crédit Mobilier.' },
};

const AMERICAN_MOVES = { ...MOVES };
const BRITISH_MOVES: typeof MOVES = {
  testify: { label: 'Give evidence before the committee', cost: 0, push: 0.12, notoriety: 0, exposure: 0, blurb: 'Free, once a session. A notorious witness does more harm than good.' },
  press: { label: 'Take up the railway papers', cost: 5_000, push: 0.06, notoriety: 0, exposure: 0, blurb: 'Letters and leaders in the Railway Times and Herapath\'s Journal. Slow but safe.' },
  dinners: { label: 'Dinners at the Carlton and the Reform', cost: 10_000, push: 0.12, notoriety: 1, exposure: 0.03, blurb: 'Turtle, venison and claret for the members of the committee, of both parties.' },
  senator: { label: 'Put a member on retainer', cost: 40_000, push: 0.3, notoriety: 4, exposure: 0.15, blurb: 'A seat on a provisional committee, with scrip allotted at par. If it is revealed, the House will have a select committee on it.' },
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

onEra((id) => {
  refill(BILLS, isMania(id) ? BRITISH_BILLS : isPacific(id) ? WESTERN_BILLS : AMERICAN_BILLS);
  refill(WESTERN_STATES, isPacific(id) ? WEST_LAND_GRANT_STATES : AMERICAN_WESTERN_STATES);
  refill(MOVES, isMania(id) ? BRITISH_MOVES : AMERICAN_MOVES);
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

/** How a push from you lands: a witness the papers hate does harm. */
export function movePush(state: RailGameState, move: FederalMove): number {
  const m = MOVES[move];
  if (move === 'testify') return m.push * (1 - state.notoriety / 50);
  return m.push;
}

export function federalProblem(state: RailGameState, billId: BillId, move: FederalMove): string | null {
  const b = state.federal?.bills.find((x) => x.id === billId);
  if (!b) return `That bill is not before ${CONGRESS}.`;
  if (state.finished) return 'The game is over.';
  if (move === 'testify' && b.testified) return 'You have testified this session.';
  if (state.cash < MOVES[move].cost) return 'You do not have the cash.';
  return null;
}

/** Push a bill your way. `side` is +1 for it, -1 against. Mutates the state. */
export function federalMove(state: RailGameState, billId: BillId, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  const b = state.federal!.bills.find((x) => x.id === billId)!;
  const m = MOVES[move];
  state.cash -= m.cost;
  state.notoriety = Math.min(100, state.notoriety + m.notoriety);
  const push = movePush(state, move);
  b.support = Math.max(-1, Math.min(1, b.support + push * side));
  const spec = BILLS[billId];
  if (move === 'testify') {
    b.testified = true;
    news.push({
      kind: 'politics',
      text: push >= 0
        ? `You testify ${side > 0 ? 'for' : 'against'} ${spec.title.toLowerCase()}. The committee listens.`
        : `You testify ${side > 0 ? 'for' : 'against'} ${spec.title.toLowerCase()}, and the members who read the papers vote the other way out of spite.`,
    });
  } else if (move === 'senator') {
    state.federal!.senators = 12;
  }
  if (m.exposure && rng.chance(m.exposure)) {
    b.support = Math.max(-1, Math.min(1, b.support - push * side * 2));
    state.notoriety = Math.min(100, state.notoriety + 10);
    news.push({ pop: 'inquiry', kind: 'scandal', text: `A House committee subpoenas the accounts: your money has been reaching members voting on ${spec.title.toLowerCase()}. Members who took it now vote the other way to save their seats.` });
    offence(state, rng, news, { states: [], severity: 0.3, cause: `bribing ${CONGRESS}` });
  }
}

/** Bills come up, their friends and enemies push, and the sessions end in votes. Mutates the state. */
export function federalMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const f = federal(state);
  for (const [id, m] of Object.entries(f.waiting) as [BillId, number][]) {
    if (m <= 1) delete f.waiting[id];
    else f.waiting[id] = m - 1;
  }
  if (f.senators && f.senators > 0) f.senators -= 1;
  for (const id of BILL_ORDER) {
    if (state.year < BILLS[id].from || passed(state, id) || f.waiting[id] || f.bills.some((b) => b.id === id)) continue;
    f.bills.push({ id, support: BILLS[id].start, monthsLeft: SESSION_MONTHS });
    news.push({ kind: 'politics', text: `Before ${CONGRESS}: ${BILLS[id].title.toLowerCase()}. ${BILLS[id].blurb} It comes to a vote in ${SESSION_MONTHS} months.` });
    break;
  }
  const mood = effectiveMood(state, CONGRESS);
  for (const b of f.bills) {
    const spec = BILLS[b.id];
    const drift = spec.lobby.reduce((s, l) => s + l.push, 0) + (spec.good ? 1 : -1) * mood * 0.01 + (rng.next() - 0.5) * 0.04;
    b.support = Math.max(-1, Math.min(1, b.support + drift));
    // A senator on retainer leans every bill your way, a little.
    if ((f.senators ?? 0) > 0) b.support = Math.max(-1, Math.min(1, b.support + (spec.good ? 0.01 : -0.01)));
    b.monthsLeft -= 1;
  }
  for (const b of f.bills.filter((x) => x.monthsLeft <= 0)) {
    const spec = BILLS[b.id];
    if (b.support + (rng.next() - 0.5) * 0.1 > 0) {
      if (b.id === 'tariff') state.tariff = 'reduced';
      else f.passed.push(b.id);
      news.push({ kind: 'politics', text: `${CONGRESS} passes ${spec.title.toLowerCase()}. ${spec.ifPassed}` });
      if (b.id === 'landGrants') grantLand(state, news);
    } else {
      f.waiting[b.id] = RETRY_MONTHS;
      news.push({ kind: 'politics', text: `${spec.title} fails in ${CONGRESS}. Its friends will bring it back.` });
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
  if (total) news.push({ kind: 'politics', text: `Your roads sell their new federal lands to settlers for ${cur()}${total.toLocaleString('en-US')}.` });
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
