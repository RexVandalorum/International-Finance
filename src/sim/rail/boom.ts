import { contractorById, GENERAL, GENERAL_CONTRACTOR, payMix, type BuildSpec, type Project } from './building';
import { PLAYER } from './control';
import { STOCK_FLOOR } from './contractPaper';
import { calendarNow, historyOn as onDates } from './datedHistory';
import { isGermany, isInterest } from './era';
import { hash } from './executives';
import { germanNow, germanyOf, historyOn } from './germany';
import { interestOf } from './interest';
import { coin } from './money';
import { shake, unopened } from './prospects';
import { parOf, worldOf, type RailGameState, type RailNews } from './railGame';

// The founders' years. From the summer of 1870 a company needs no leave to
// exist, and from 1871 five thousand million francs of French gold look for
// somewhere to go. Any prospectus sells. Dr. Strousberg's way of building is
// open to everybody. One contractor takes the whole line for a round sum, takes
// the sum in new shares at par, and sells them for what they fetch. The line
// costs the company nothing it can see. In February 1873 Eduard Lasker reads
// the contracts aloud in the Prussian chamber, and in October the shares stop
// selling, and the contractors stop building.

const at = (year: number, month: number) => year * 12 + month - 1;

/** The founders' years, month by month: how far the public will buy a road that is not built yet. Below nothing, it will not have one as a gift. */
const FOUNDERS: readonly (readonly [year: number, fever: number])[] = [
  [1870.4, 0], [1870.5, 0.3], [1870.55, 0], [1871, 0.2], [1871.5, 0.6], [1872.9, 1], [1873.1, 0.85], [1873.33, 0.6], [1873.42, 0.2], [1873.75, -0.4], [1874.5, -0.6], [1876.5, -0.5], [1879, 0],
];

/** The day the general contractors open their offices, and the day they shut them. */
export const GENERAL_FROM = at(1870, 6);
export const GENERAL_TO = at(1873, 10);
/** In Britain Peto and his friends build for shares from the revival of 1859 until Overend, Gurney and Company fails. */
export const BRITISH_GENERAL_FROM = at(1859, 6);
export const BRITISH_GENERAL_TO = at(1866, 5);
/** The commission that Lasker's speech brought about sends for contracts, and the months it waits for an answer. */
export const LASKER = at(1873, 3);
export const ANSWER_MONTHS = 2;
/** Of what the shares were given for over what the work was worth, the part that settles it. */
export const SETTLE_PART = 0.25;
/** Stand on the contracts and lose in court, and it is this many times as much, and not to your own road. */
export const COURT_TIMES = 1.5;
export const COURT_ODDS = 0.5;
export const STAND_NOTORIETY = 18;
export const SETTLE_NOTORIETY = 4;
/** The part of what was paid that the work was never worth. */
export const WATER = 1 - 1 / GENERAL_CONTRACTOR.price;
/** What each month's shares, thrown on the market, take off the price, and the most they can. */
const SELLING_WEIGHT = 0.35;
const SELLING_MOST = 0.04;

/** Shares a road has given a general contractor. */
export interface GeneralPaper {
  /** Their face value, all told. */
  face: number;
  /** The part he has had this month, and is selling. */
  fresh: number;
  /** The part you signed for. */
  mine: number;
}

export interface Inquiry {
  /** The last month you can settle in, on the scenario's calendar. */
  until: number;
  /** What would settle it, by road. */
  sums: Record<string, number>;
  /** You stood on the contracts, and the court has yet to sit. */
  stood?: boolean;
}

/** The public's hunger for new companies, from 1 at its height to below nothing after the crash. */
export function founders(state: RailGameState): number {
  if (!isGermany(state.scenarioId) || !historyOn(state)) return 0;
  const y = germanNow(state) / 12;
  const k = FOUNDERS.findIndex(([year]) => year > y);
  if (k <= 0) return 0;
  const [y0, v0] = FOUNDERS[k - 1]!;
  const [y1, v1] = FOUNDERS[k]!;
  return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
}

/** Whether a line can be let to a general contractor. */
export function generalOffered(state: RailGameState): boolean {
  if (isInterest(state.scenarioId)) return onDates(state) && calendarNow(state) >= BRITISH_GENERAL_FROM && calendarNow(state) < BRITISH_GENERAL_TO;
  return isGermany(state.scenarioId) && historyOn(state) && germanNow(state) >= GENERAL_FROM && germanNow(state) < GENERAL_TO;
}

/** Why no general contractor will build for this road, or null. */
export function generalProblem(state: RailGameState, railroad: string, spec: Pick<BuildSpec, 'contractor'>): string | null {
  if (spec.contractor !== GENERAL) return null;
  if (!generalOffered(state)) return 'No contractor builds for shares now. Choose another.';
  return generalRefuses(state, railroad);
}

/** Why he will take no more of the road's shares, or null. */
export function generalRefuses(state: RailGameState, railroad: string): string | null {
  const c = state.companies[railroad];
  if (!c?.shares) return 'The company has no shares to pay in.';
  return c.price < STOCK_FLOOR * parOf(c) ? `The stock is below ${Math.round(STOCK_FLOOR * 100)}% of par, and he could not sell it.` : null;
}

/** Shares at par have gone to a general contractor. Mutates the state. */
export function noteGeneral(state: RailGameState, railroad: string, face: number, mine: boolean): void {
  if (face <= 0) return;
  const paper = ((isInterest(state.scenarioId) ? interestOf(state) : germanyOf(state)).paper ??= {});
  const p = (paper[railroad] ??= { face: 0, fresh: 0, mine: 0 });
  p.face += face;
  p.fresh += face;
  if (mine) p.mine += face;
}

/** The contractor's man stands on the Exchange with the month's shares. Mutates the state. */
function sell(state: RailGameState): void {
  const paper = (state.germany ?? state.interest)?.paper;
  if (!paper) return;
  for (const [id, p] of Object.entries(paper)) {
    const c = state.companies[id];
    if (!c || c.crown) {
      delete paper[id];
      continue;
    }
    if (p.fresh <= 0) continue;
    const hit = Math.min(SELLING_MOST, (SELLING_WEIGHT * p.fresh) / Math.max(1, c.shares * parOf(c)));
    p.fresh = 0;
    if (unopened(c)) shake(c, hit);
    else c.price = Math.max(2, Math.round(c.price * (1 - hit) * 8) / 8);
  }
}

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const nameOf = (state: RailGameState, id: string) => worldOf(state).network.cities.get(id)?.name ?? id;

/** What would settle the whole inquiry. */
export const settleSum = (q: Inquiry): number => Object.values(q.sums).reduce((a, b) => a + b, 0);

/** Lasker has your contracts too. Mutates the state. */
function openInquiry(state: RailGameState, news: RailNews[]): void {
  const g = germanyOf(state);
  const signed = Object.entries(g.paper ?? {}).filter(([, p]) => p.mine > 0);
  // Friends in the ministry are out of office, or have stopped answering letters.
  const friends = state.lobbyInfluence?.Prussia ?? 0;
  if (friends > 0) state.lobbyInfluence!.Prussia = friends / 2;
  const house = state.legislatures.Prussia;
  if (house) house.mood = Math.max(-1, house.mood - 0.2);
  if (friends >= 0.1) news.push({ kind: 'politics', text: 'Two of your friends at the ministry of trade have been sent on leave, and the others cross the street. Half of what you spent on them is wasted.' });
  if (!signed.length) return;
  g.inquiry = { until: germanNow(state) + ANSWER_MONTHS, sums: Object.fromEntries(signed.map(([id, p]) => [id, Math.max(1000, Math.round((p.mine * WATER * SETTLE_PART) / 1000) * 1000)])) };
  news.push({
    pop: 'inquiry', kind: 'scandal',
    text: 'The commission sends for your contracts. You let a line to a general contractor and paid him in shares at par, and its members have asked an engineer what the work was worth.',
    reasons: signed.map(([id, p]) => `The ${shortOf(state, id)} gave ${coin(p.mine)} in shares for work worth ${coin(Math.round((p.mine * (1 - WATER)) / 1000) * 1000)}`),
  });
}

export type InquiryAnswer = 'settle' | 'stand';

export function inquiryProblem(state: RailGameState, answer: InquiryAnswer): string | null {
  const q = state.germany?.inquiry;
  if (!q || q.stood || state.finished) return 'There is nothing to answer.';
  return answer === 'settle' && state.cash < settleSum(q) ? 'You do not have the cash.' : null;
}

/** Answer the commission. The caller checks inquiryProblem. Mutates the state. */
export function answerInquiry(state: RailGameState, answer: InquiryAnswer, news: RailNews[]): void {
  const g = germanyOf(state);
  const q = g.inquiry!;
  if (answer === 'settle') {
    const sum = settleSum(q);
    state.cash -= sum;
    for (const [id, n] of Object.entries(q.sums)) if (state.companies[id]) state.companies[id]!.treasury += n;
    state.notoriety = Math.min(100, state.notoriety + SETTLE_NOTORIETY);
    delete g.inquiry;
    news.push({ kind: 'scandal', text: `You pay ${coin(sum)} back into the ${Object.keys(q.sums).map((id) => shortOf(state, id)).join(' and the ')}, and Lasker leaves your name out of the report. He tells the chamber he wishes there were more like you, and there is some laughter on the right.` });
    return;
  }
  q.stood = true;
  state.notoriety = Math.min(100, state.notoriety + STAND_NOTORIETY);
  const house = state.legislatures.Prussia;
  if (house) house.mood = Math.max(-1, house.mood - 0.3);
  for (const id of Object.keys(q.sums)) if (state.companies[id]) shake(state.companies[id]!, 0.15);
  news.push({ kind: 'scandal', text: 'You tell the commission that a contract is a contract, and that nobody complained while the shares went up. The report prints yours in full. The state\'s attorney has asked for a copy.' });
}

/** The commission stops waiting, and the court gives its judgment three months after. Mutates the state. */
function inquiryMonth(state: RailGameState, news: RailNews[]): void {
  const g = germanyOf(state);
  const q = g.inquiry;
  if (!q) return;
  const now = germanNow(state);
  if (!q.stood) {
    if (now > q.until) answerInquiry(state, 'stand', news);
    return;
  }
  if (now < q.until + 3) return;
  delete g.inquiry;
  if (hash(`${state.seed}|lasker`) >= COURT_ODDS) {
    news.push({ pop: 'verdict', kind: 'scandal', text: 'The court finds that your contracts were a scandal and not a crime. The law of 1870 does not forbid a company to pay too much for its own railroad.' });
    return;
  }
  const fine = Math.round(settleSum(q) * COURT_TIMES);
  state.cash -= fine;
  news.push({ pop: 'verdict', kind: 'scandal', text: `The court finds that you took a profit you had no right to, as it did with Privy Councilor Wagener, and orders you to give up ${coin(fine)}. It goes to the shareholders you sold to.` });
}

/** What is left of a line, let again to local men for cash. */
export function relet(p: Project): void {
  const spec = p.spec!;
  p.cost = p.spent + Math.max(1000, Math.round((p.cost - p.spent) / contractorById(spec.contractor).price / 1000) * 1000);
  p.spec = { ...spec, contractor: 'local', payment: 'cash' };
  delete p.spec.mix;
  delete p.stockCarry;
}

/** October 1873: nobody will buy what the contractors are paid in. Mutates the state. */
function contractorsFail(state: RailGameState, news: RailNews[]): void {
  for (const p of state.projects) {
    if (p.spec?.contractor !== GENERAL) continue;
    relet(p);
    if ((p.owner ?? PLAYER) !== PLAYER || state.companies[p.railroad]?.controller !== PLAYER) continue;
    news.push({ kind: 'building', railroad: p.railroad, text: `The general contractor on the ${shortOf(state, p.railroad)} line to ${nameOf(state, p.to)} cannot sell another share, and has gone. ${p.spent > 0 ? `What he has left undone will cost ${coin(p.cost - p.spent)}` : `The line will cost ${coin(p.cost)}`} from local contractors, and they want cash.` });
  }
}

/** The British contractors sell what they are paid in, until the month nobody will buy it. Mutates the state. */
export function britishContractorsMonth(state: RailGameState, news: RailNews[]): void {
  sell(state);
  const g = interestOf(state);
  if (!onDates(state) || g.done.includes('contractors-fail') || calendarNow(state) < BRITISH_GENERAL_TO) return;
  g.done.push('contractors-fail');
  contractorsFail(state, news);
}

/** The founders' years, by the month. Mutates the state. */
export function boomMonth(state: RailGameState, news: RailNews[]): void {
  const g = germanyOf(state);
  sell(state);
  const fever = founders(state);
  for (const c of Object.values(state.companies)) {
    if (fever && unopened(c)) c.fever = Math.round(fever * 1000) / 1000;
    else delete c.fever;
  }
  if (!historyOn(state)) return;
  const once = (key: string, when: number, run: () => void) => {
    if (g.done.includes(key) || germanNow(state) < when) return;
    g.done.push(key);
    run();
  };
  once('lasker', LASKER, () => openInquiry(state, news));
  inquiryMonth(state, news);
  once('contractors-fail', GENERAL_TO, () => contractorsFail(state, news));
}

/** New shares a general contractor would be given for a line. */
export const generalShares = (state: RailGameState, railroad: string, cost: number): number => {
  const c = state.companies[railroad];
  return c ? Math.round(cost / parOf(c)) : 0;
};

/** Whether the contract is one he holds, and paid as he is paid. */
export const isGeneral = (spec: Pick<BuildSpec, 'contractor'> | undefined): boolean => spec?.contractor === GENERAL && payMix(spec).stock === 1;
