import { hash } from './executives';
import { consolidate } from './consolidation';
import { BOARD, PLAYER } from './control';
import { isSouth } from './era';
import { yourLines } from './trunks';
import { cur } from './money';
import { routeMiles, type Network } from './network';
import { baronActive } from './rivals';
import { beyondSaving, resumeWorks, writeDownBonds, yourBondShare } from './wrecking';
import { floatingDebt, PAYOUT, parOf, recordDeal, trailing, worldOf, type RailGameState, type RailNews } from './railGame';

// Morganization. In 1892 the Richmond Terminal fell and took its roads with
// it, and the panic of 1893 took most of the others. The committees tried to
// make plans of their own and could not agree, so they went to Drexel, Morgan
// and Company. Morgan's terms were the same for every road. The fixed charges
// come down to what the road can earn in a bad year. The bondholders take new
// five percent bonds and stock for the rest of their claim. The stockholders
// pay an assessment in cash, so much a share, or lose the share. And all the
// stock goes into a voting trust, so that for five years nobody votes it but
// Morgan's three trustees. In the summer of 1894 the roads became one, the
// Southern Railway.

/** By the scenario's own calendar: from here a road in receivership waits for a plan, the first plans, and the new company. */
export const WAIT_FROM: readonly [number, number] = [1892, 3];
export const PLANS_FROM: readonly [number, number] = [1893, 6];
export const SOUTHERN: readonly [number, number] = [1894, 6];
/** Months the stockholders have to pay. */
export const TERMS_MONTHS = 5;
/** The assessment, as a share of par: the least and the most. */
const ASSESS_LEAST = 0.05;
const ASSESS_MOST = 0.15;
/** The new bonds, and how much of its earnings in the last year a road may owe on them. */
const NEW_RATE = 0.05;
const CHARGES_SHARE = 0.75;
/** The least the bondholders are left with, and the stock they take for each dollar they give up. */
const BONDS_LEAST = 0.45;
const STOCK_FOR_BONDS = 0.5;
/** Morgan's fee, in stock. */
const FEE = 0.04;
/** The public's shares whose owners cannot or will not pay. */
const PUBLIC_LAPSE = 0.12;
/** A voting trust runs five years. */
export const TRUST_MONTHS = 60;

export interface MorganPlan {
  /** Dollars on each share. */
  assess: number;
  /** When it closes, in months since year 0. */
  until: number;
  /** Your shares the assessment is paid on. */
  paid: number;
}

export interface MorganState {
  /** Terms out, by road. */
  plans: Record<string, MorganPlan>;
  /** Roads he has reorganized. */
  done: string[];
  /** The road that became the Southern Railway, once it is formed, or '' where too few came in. */
  southern?: string;
  /** What you have paid him in assessments. */
  given: number;
}

const no = (at: readonly [number, number]) => at[0] * 12 + at[1] - 1;
const clock = (s: Pick<RailGameState, 'year' | 'month' | 'sandbox'>) => (s.year - (s.sandbox?.shift ?? 0)) * 12 + s.month - 1;
const nowOf = (s: Pick<RailGameState, 'year' | 'month'>) => s.year * 12 + s.month - 1;
const money = (n: number) => `${cur()}${Math.round(n).toLocaleString('en-US')}`;
const round8 = (n: number) => Math.round(n * 8) / 8;
const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

/** Morgan is on his way or at work, and the Southern Railway is not yet made. */
function inHand(state: RailGameState): boolean {
  if (!isSouth(state.scenarioId) || state.playingAs === 'morgan' || state.morgan?.southern !== undefined) return false;
  return worldOf(state).scenario.barons.some((b) => b.id === 'morgan');
}

/** A road in receivership whose creditors will take nobody's plan but Morgan's: the court keeps it until he has made one. */
export function awaitsMorgan(state: RailGameState, id: string): boolean {
  const now = clock(state);
  const c = state.companies[id];
  if (!c || c.receivership <= 0 || c.sale || c.lease || now < no(WAIT_FROM) || now > no(SOUTHERN) || !inHand(state)) return false;
  if (state.morgan?.plans[id]) return true;
  return (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0 && !beyondSaving(state, id);
}

/** What he asks on each share: enough to clear the floating debt and put the road in order. */
function assessment(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  const par = parOf(c);
  const need = floatingDebt(c) + c.bonds * 0.04;
  return Math.round(Math.min(par * ASSESS_MOST, Math.max(par * ASSESS_LEAST, need / c.shares)) * 2) / 2;
}

/** Shares of yours in a road he has terms out on that are still to be paid for, and what they cost. */
export function owedOn(state: RailGameState, id: string): { shares: number; cost: number } | null {
  const p = state.morgan?.plans[id];
  if (!p) return null;
  const shares = Math.max(0, (state.holdings[id] ?? 0) - p.paid);
  return { shares, cost: Math.round(shares * p.assess) };
}

export function assessmentProblem(state: RailGameState, id: string): string | null {
  const o = owedOn(state, id);
  if (state.finished) return 'The game is over.';
  if (!o) return 'He has no terms out on this road.';
  if (!(state.holdings[id]! > 0)) return 'You have no shares of this road.';
  if (o.shares <= 0) return 'Your shares are paid up.';
  if (state.cash < o.cost) return `Takes ${money(o.cost)} in ready money.`;
  return null;
}

/** Pay the assessment on your shares. The caller checks assessmentProblem. Mutates the state. */
export function payAssessment(state: RailGameState, id: string, news: RailNews[]): void {
  const o = owedOn(state, id)!;
  const p = state.morgan!.plans[id]!;
  state.cash -= o.cost;
  state.morgan!.given += o.cost;
  p.paid += o.shares;
  // What you pay in is part of what the shares have cost you.
  const basis = state.shareBasis?.[id];
  if (basis) basis.cost += o.cost;
  // The money waits with the trustees, and goes to the road when the plan closes.
  news.push({ kind: 'finance', railroad: id, text: `You send Mr. Morgan ${money(o.cost)} for ${o.shares.toLocaleString('en-US')} ${short(state, id)} shares, ${cur()}${p.assess} on each, and take his receipts for them.` });
}

function offer(state: RailGameState, id: string, news: RailNews[]): void {
  const m = (state.morgan ??= { plans: {}, done: [], given: 0 });
  const left = no(SOUTHERN) - clock(state);
  const assess = assessment(state, id);
  m.plans[id] = { assess, until: nowOf(state) + Math.max(1, Math.min(TERMS_MONTHS, left)), paid: 0 };
  const mine = state.holdings[id] ?? 0;
  news.push({
    ...(mine > 0 ? { pop: 'morgan' as const } : {}), kind: 'finance', railroad: id,
    text: `Drexel, Morgan and Company publish their plan for the ${short(state, id)}. Every stockholder pays ${cur()}${assess} a share by ${monthName(m.plans[id]!.until)}, or his stock is canceled. What is left goes into a voting trust for five years.${mine > 0 ? ` Your ${mine.toLocaleString('en-US')} shares would cost you ${money(mine * assess)}.` : ''}`,
  });
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (n: number) => `the end of ${MONTHS[n % 12]} ${Math.floor(n / 12)}`;

/** The plan closes: unpaid shares are canceled, the debt is cut to what the road can carry, and the trustees take the chair. */
function settle(state: RailGameState, id: string, news: RailNews[]): void {
  const m = state.morgan!;
  const plan = m.plans[id]!;
  delete m.plans[id];
  const c = state.companies[id];
  if (!c || c.receivership <= 0 || c.sale) return refund(state, id, plan, news);
  const { scenario } = worldOf(state);
  const par = parOf(c);

  // Who pays and who is wiped out.
  let canceled = 0, raised = 0;
  const mine = state.holdings[id] ?? 0;
  const kept = Math.min(mine, plan.paid);
  const lost = mine - kept;
  const pub = Math.max(0, c.shares - mine - Object.values(c.stakes).reduce((s, n) => s + n, 0) - (state.shell && !state.shell.exposed ? state.shell.stock?.[id] ?? 0 : 0));
  raised += plan.paid * plan.assess;
  if (lost > 0) {
    canceled += lost;
    recordDeal(state, { side: 'sell', id, qty: lost, amount: 0 });
    if (kept > 0) state.holdings[id] = kept;
    else {
      delete state.holdings[id];
      delete state.shareBasis?.[id];
    }
  }
  for (const [who, n] of Object.entries(c.stakes)) {
    const cost = n * plan.assess;
    const purse = who === BOARD ? Infinity : state.baronCash[who] ?? 0;
    if (scenario.barons.some((b) => b.id === who) || who === BOARD) {
      if (purse < cost) {
        canceled += n;
        delete c.stakes[who];
        continue;
      }
      if (who !== BOARD) state.baronCash[who] = purse - cost;
    }
    raised += cost;
  }
  const lapse = Math.round(pub * PUBLIC_LAPSE);
  canceled += lapse;
  raised += (pub - lapse) * plan.assess;
  c.shares = Math.max(1_000, c.shares - canceled);

  // The debt: what the road could pay in a poor year, at five percent, and stock for the rest of the claim.
  c.treasury += Math.round(raised);
  if (c.treasury < 0) {
    c.bonds += -c.treasury;
    c.treasury = 0;
  }
  const net = trailing(c.results, 12);
  const old = c.bonds;
  const can = (Math.max(0, net.gross - net.expenses) * CHARGES_SHARE) / NEW_RATE;
  const face = Math.round(Math.min(old, Math.max(old * BONDS_LEAST, can)));
  const myBonds = yourBondShare(state, id);
  const forBonds = Math.round(((old - face) * STOCK_FOR_BONDS) / par);
  const k = old > 0 ? face / old : 1;
  c.bonds = face;
  c.bondInterest = face * NEW_RATE;
  c.constructionBonds = Math.min(c.constructionBonds, face);
  for (const issue of c.issues ?? []) { issue.amount *= k; issue.rate = Math.min(issue.rate, NEW_RATE); }
  if (old > 0) writeDownBonds(state, id, k);
  const fee = Math.round(c.shares * FEE);
  const mineForBonds = Math.floor(forBonds * myBonds);
  const before = c.shares;
  c.shares += forBonds + fee;
  c.stakes.morgan = (c.stakes.morgan ?? 0) + fee;
  if (mineForBonds > 0) {
    state.holdings[id] = (state.holdings[id] ?? 0) + mineForBonds;
    recordDeal(state, { side: 'buy', id, qty: mineForBonds, amount: 0 });
  }
  // A share is worth what it was, less the watering, with most of what was paid in on top.
  c.price = Math.max(2, round8((c.price * before) / c.shares + plan.assess * 0.7));

  c.receivership = 0;
  c.distress = false;
  c.redMonths = 0;
  c.payout = PAYOUT;
  c.challenge = false;
  c.canvassed = false;
  delete c.injunction;
  c.controller = 'morgan';
  c.trust = nowOf(state) + TRUST_MONTHS;
  m.done.push(id);
  resumeWorks(state, id, news);
  news.push({
    kind: 'finance', railroad: id,
    text: `Morgan's plan for the ${short(state, id)} is carried out. The stockholders pay in ${money(raised)}, its bonded debt ${face < old ? `is cut from ${money(old)} to ${money(face)}` : `stays at ${money(face)}`} at five percent, and his trustees vote the stock.${kept > 0 ? ` You keep your ${kept.toLocaleString('en-US')} shares.` : ''}${lost > 0 ? ` ${kept > 0 ? 'The' : 'Your'} ${lost.toLocaleString('en-US')} shares you did not pay on are canceled.` : ''}${mineForBonds > 0 ? ` Your bonds bring you ${mineForBonds.toLocaleString('en-US')} more.` : ''}`,
  });
}

/** The road has left his hands before the plan closed: what you paid comes back. */
function refund(state: RailGameState, id: string, plan: MorganPlan, news: RailNews[]): void {
  if (plan.paid <= 0) return;
  const back = Math.round(plan.paid * plan.assess);
  state.cash += back;
  state.morgan!.given -= back;
  const basis = state.shareBasis?.[id];
  if (basis) basis.cost = Math.max(0, basis.cost - back);
  news.push({ kind: 'finance', text: `Morgan's plan for the ${short(state, id)} falls through, and he sends back your ${money(back)}.` });
}

/** The roads he holds become one company. */
function formSouthern(state: RailGameState, news: RailNews[]): void {
  const m = (state.morgan ??= { plans: {}, done: [], given: 0 });
  const { network } = worldOf(state);
  const milesOf = (id: string) => routeMiles(network.railroads.get(id)!);
  const held = Object.keys(state.companies).filter((id) => {
    const rr = network.railroads.get(id);
    return rr && rr.segments.length && state.companies[id]!.controller === 'morgan' && !state.companies[id]!.lease && state.companies[id]!.receivership === 0;
  });
  const into = held.includes('richmond-danville') ? 'richmond-danville' : [...held].sort((a, b) => milesOf(b) - milesOf(a))[0];
  // One company runs on one gauge.
  const roads = held.filter((id) => network.railroads.get(id)!.gauge === network.railroads.get(into!)!.gauge);
  m.southern = '';
  if (!into || roads.length < 2) {
    news.push({ kind: 'finance', text: 'Morgan had meant to make one great company of the bankrupt roads of the South. Too few of them came to him, and he goes back to his Northern lines.' });
    return;
  }
  const miles = roads.reduce((s, id) => s + milesOf(id), 0);
  consolidate(state, {
    id: 'southern', year: state.year, month: state.month, into, name: 'Southern Railway', short: 'Southern', premiumIn: 'stock',
    members: roads.map((railroad) => ({ railroad, premium: 0 })),
    text: `Virginia charters the Southern Railway for Mr. Morgan, ${(Math.round(miles / 10) * 10).toLocaleString('en-US')} miles of bankrupt road made into one company with one debt and one board. Samuel Spencer is its president.`,
  }, news);
  m.southern = into;
  const c = state.companies[into]!;
  c.trust = nowOf(state) + TRUST_MONTHS;
  const mine = state.holdings[into] ?? 0;
  if (mine > 0) news.push({ pop: 'morgan', kind: 'finance', railroad: into, text: `The Southern Railway is made, and ${mine.toLocaleString('en-US')} of its ${c.shares.toLocaleString('en-US')} shares are yours, ${Math.round((mine / c.shares) * 1000) / 10}% of it. You have come through Morgan's terms with a stake.` });
}

/** The month of Morgan. Mutates the state. */
export function morganMonth(state: RailGameState, news: RailNews[]): void {
  if (!inHand(state) || state.finished) return;
  const now = clock(state);
  if (now < no(PLANS_FROM) || now > no(SOUTHERN)) return;
  const morgan = worldOf(state).scenario.barons.find((b) => b.id === 'morgan')!;
  if (!baronActive(state, morgan)) return;
  for (const [id, p] of Object.entries(state.morgan?.plans ?? {})) {
    if (nowOf(state) >= p.until || now === no(SOUTHERN)) { settle(state, id, news); continue; }
    const o = owedOn(state, id)!;
    if (o.shares > 0 && p.until - nowOf(state) === 1) news.push({ kind: 'advice', railroad: id, text: `Morgan's books on the ${short(state, id)} close next month. ${o.shares.toLocaleString('en-US')} of your shares are not paid on, and ${money(o.cost)} would save them.` });
  }
  if (now === no(SOUTHERN)) { formSouthern(state, news); return; }
  // A plan or two a month, the biggest roads first.
  const waiting = Object.keys(state.companies).filter((id) => !state.morgan?.plans[id] && awaitsMorgan(state, id))
    .sort((a, b) => state.companies[b]!.bonds - state.companies[a]!.bonds || hash(a) - hash(b));
  for (const id of waiting.slice(0, 3)) offer(state, id, news);
}

// The goals of the South.

/** Where a Southern system begins, and where it ends. */
export const SYSTEM_FROM = ['richmond-va', 'norfolk'];
export const SYSTEM_BY = 'atlanta';
export const SYSTEM_TO = ['new-orleans', 'mobile'];

/** An unbroken line of your own from Richmond or Norfolk by Atlanta to New Orleans or Mobile: how much of it you have. */
export function southernSystem(state: RailGameState, network: Network = worldOf(state).network): { from?: string; to?: string } {
  const mine = yourLines(state, network);
  const seen = new Set([SYSTEM_BY]);
  const queue = [SYSTEM_BY];
  for (let here = queue.shift(); here; here = queue.shift()) {
    for (const e of network.edges.get(here) ?? []) {
      if (!mine.has(e.railroad.id) || seen.has(e.to)) continue;
      seen.add(e.to);
      queue.push(e.to);
    }
  }
  const from = SYSTEM_FROM.find((c) => seen.has(c)), to = SYSTEM_TO.find((c) => seen.has(c));
  return { ...(from ? { from } : {}), ...(to ? { to } : {}) };
}

/** The South's two goals beside the fortune, as they stand, for the Barons page and the summing up. */
export function southGoals(state: RailGameState): { label: string; value: string; tip: string }[] {
  if (!isSouth(state.scenarioId)) return [];
  const { network } = worldOf(state);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const s = southernSystem(state, network);
  const system = s.from && s.to ? `Yes, from ${name(s.from)} by Atlanta to ${name(s.to)}`
    : s.from ? `As far as Atlanta, from ${name(s.from)}` : s.to ? `Atlanta to ${name(s.to)}, but not the north end` : 'Not yet';
  const southern = state.morgan?.southern;
  const share = southern && state.companies[southern] ? (state.holdings[southern] ?? 0) / state.companies[southern]!.shares : 0;
  const sound = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && !state.fellRoads?.includes(id) && (network.railroads.get(id)?.segments.length ?? 0) > 0);
  const tested = clock(state) > no(SOUTHERN);
  const survive = share > 0 ? `Yes, with ${Math.round(share * 1000) / 10}% of the Southern Railway`
    : sound.length ? `${tested ? 'Yes' : 'So far'}, as the ${short(state, sound[0]!)} never fell` : tested ? 'No' : 'Not yet tested';
  return [
    { label: 'A Southern system', value: system, tip: 'Control an unbroken line of your own roads, and the roads they lease, from Richmond or Norfolk to Atlanta, and on to New Orleans or Mobile, when the game ends.' },
    { label: 'Survive Morgan', value: survive, tip: 'Come out of 1894 with a stake in the new Southern Railway, or in the chair of a road that never fell into receivership.' },
  ];
}
