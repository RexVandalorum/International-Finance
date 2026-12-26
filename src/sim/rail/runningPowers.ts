import { BOARD, controllerName, PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { gaugesMeet, pathOn, routeMiles } from './network';
import { TOLL_USUAL, tollKey } from './operations';
import { priced } from './prices';
import { competitors } from './rivals';
import { canManage, worldOf, type RailGameState, type RailNews } from './railGame';
import { MAN_ODDS, MEN_COUNT, yourMembers } from './railwayMembers';
import { BRITISH_POWERS, CLEARING_LATE } from './scenarios/britishTreaties';
import { allied, breakTreaty, cutRates, nowCalled, slight, slighted, treatiesOf } from './treaties';

// Running powers. A company whose own rails stop at Hitchin may run its trains
// on into London over somebody else's, and pay a part of the fares for it. It
// saves a million in brick and land, and puts its passengers at the mercy of a
// rival's signalman. The owner can ask what he likes. A company he refuses may
// go to Parliament for the same powers, where the terms are settled for both
// of them and he does not forgive it. The owner asks for more each time the
// paper is renewed, until it is cheaper to build.
//
// The Clearing House is here too, which shared out the money of a through
// ticket among the companies that had carried the passenger.

export interface Power {
  id: string;
  /** Whose trains. */
  road: string;
  /** Whose rails, and the stretch of them. */
  over: string;
  from: string;
  to: string;
  /** The part of what is earned on that stretch that goes to its owner. */
  toll: number;
  /** And at least this much a year. */
  least?: number;
  since: number;
  /** When the paper runs out. Powers by Act of Parliament do not. */
  until?: number;
  act?: boolean;
  /** What the owner was paid, month by month for a year. */
  paid?: number[];
}

/** A bill for running powers, before Parliament. */
export interface PowerBill {
  id: string;
  road: string;
  over: string;
  from: string;
  to: string;
  /** The month of the third reading. */
  until: number;
}

/** Another company asks to run over a line of yours. */
export interface PowerAsk {
  id: string;
  road: string;
  over: string;
  from: string;
  to: string;
  toll: number;
  until: number;
}

export interface PowerBooks {
  powers?: Power[];
  bills?: PowerBill[];
  asks?: PowerAsk[];
  /** When a company last asked you for powers. */
  askedAt?: number;
  /** Members of the Clearing House. */
  clearing?: string[];
  /** How many of the lines opened since the game began have been looked at for a company entering another's district. */
  looked?: number;
}

export const POWER_YEARS = 7;
/** The farthest one company's trains run on another's rails, in miles. */
export const POWER_REACH = 160;
export const TOLL_MOST = 0.8;
/** What the owner adds to the toll, and to the least it takes, at each renewal. */
export const TOLL_RISE = 0.08;
export const LEAST_RISE = 1.3;
/** The least an owner takes a year, by the mile, for a town of a hundred thousand, and the bounds of it. */
const LEAST_A_MILE = 1_500;
const LEAST_LEAST = 400;
const LEAST_MOST = 5_000;
/** The toll Parliament settles. */
export const TOLL_ACT = 0.4;
export const BILL_FEE = 30_000;
export const BILL_MONTHS = 5;
/** What the Clearing House asks of a company that joins. */
export const CLEARING_FEE = 5_000;
const ASK_MONTHS = 3;
const ASK_REST = 24;
const ASK_ODDS = 0.06;
/** A town this large, on one company's line alone, is worth fighting for. */
const DISTRICT_TOWN = 40_000;

export const powersOf = (state: Pick<RailGameState, 'interest'>): Power[] => state.interest?.powers ?? [];
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const cityName = (state: RailGameState, id: string) => worldOf(state).network.cities.get(id)?.name ?? id;
const roll = (state: RailGameState, key: string) => hash(`${state.seed}|powers|${key}|${calendarNow(state)}`);
const sameLine = (a: { from: string; to: string }, from: string, to: string) => (a.from === from && a.to === to) || (a.from === to && a.to === from);
const stops = (state: RailGameState, id: string) => new Set((worldOf(state).network.railroads.get(id)?.segments ?? []).flatMap((s) => [s.from, s.to]));

/** The tolls the month is run on, by the two companies. */
export function tollRates(state: Pick<RailGameState, 'interest'>): Record<string, number> | undefined {
  const list = powersOf(state);
  return list.length ? Object.fromEntries(list.map((p) => [tollKey(p.road, p.over), p.toll])) : undefined;
}

/** Write down what each owner was paid this month. Mutates the state. */
export function keepTolls(state: RailGameState, tolls: Record<string, number>): void {
  for (const p of powersOf(state)) {
    const with_ = powersOf(state).filter((x) => x.road === p.road && x.over === p.over);
    p.paid = [...(p.paid ?? []), Math.round((tolls[tollKey(p.road, p.over)] ?? 0) / with_.length)].slice(-12);
  }
}

// --- Asking -----------------------------------------------------------------

/** Companies whose rails yours touch and whose gauge would take your trains. */
export function powerOwners(state: RailGameState, id: string): string[] {
  const { network } = worldOf(state);
  const rr = network.railroads.get(id);
  if (!rr) return [];
  const mine = stops(state, id);
  return [...network.railroads.values()].filter((o) => o.id !== id && state.companies[o.id] && o.segments.length && gaugesMeet(rr.gauge, o.gauge) && o.segments.some((s) => mine.has(s.from) || mine.has(s.to))).map((o) => o.id);
}

/** Where a company's trains could go over another's rails: each town it does not reach by itself, from the nearest of its own. */
export function powerWays(state: RailGameState, id: string, over: string): { from: string; to: string; miles: number }[] {
  const owner = worldOf(state).network.railroads.get(over);
  if (!owner) return [];
  const mine = stops(state, id);
  const theirs = [...stops(state, over)];
  const doors = theirs.filter((c) => mine.has(c));
  const held = powersOf(state).filter((p) => p.road === id && p.over === over);
  const out: { from: string; to: string; miles: number }[] = [];
  for (const to of theirs) {
    if (mine.has(to) || held.some((p) => p.to === to || pathOn(owner, p.from, p.to)?.some((s) => s.to === to))) continue;
    let best: { from: string; to: string; miles: number } | undefined;
    for (const from of doors) {
      const path = pathOn(owner, from, to);
      const miles = path?.reduce((s, x) => s + x.miles, 0) ?? Infinity;
      if (miles <= POWER_REACH && miles < (best?.miles ?? Infinity)) best = { from, to, miles };
    }
    if (best) out.push(best);
  }
  const people = (c: string) => worldOf(state).network.cities.get(c)?.population ?? 0;
  return out.sort((a, b) => people(b.to) - people(a.to));
}

export interface PowerTerms {
  miles: number;
  toll: number;
  /** The least the owner takes, a year. */
  least: number;
  /** Why the owner will not hear of it, though Parliament might. */
  refuses: string | null;
}

/** What the owner would want for it. */
export function powerTerms(state: RailGameState, id: string, over: string, from: string, to: string): PowerTerms | null {
  const { network, scenario } = worldOf(state);
  const owner = network.railroads.get(over);
  const path = owner && pathOn(owner, from, to);
  const o = state.companies[over];
  if (!path || !o) return null;
  const miles = path.reduce((s, x) => s + x.miles, 0);
  if (o.controller === PLAYER) return { miles, toll: TOLL_USUAL, least: 0, refuses: null };
  const rival = competitors(state, over).find((k) => k.id === id)?.weight ?? 0;
  const baron = scenario.barons.find((b) => b.id === o.controller);
  const hard = baron?.aims?.aggression ?? 0.25;
  const friends = allied(state, id, over);
  const toll = Math.round(Math.max(0.4, Math.min(TOLL_MOST, 0.48 + 0.25 * rival + 0.12 * hard - (friends ? 0.1 : 0))) * 100) / 100;
  const town = network.cities.get(to)?.population ?? 0;
  const least = Math.round((priced(state, miles * Math.min(LEAST_MOST, Math.max(LEAST_LEAST, LEAST_A_MILE * Math.sqrt(town / 100_000)))) * (friends ? 0.7 : 1)) / 500) * 500;
  const who = o.controller === BOARD ? `The board of the ${owner!.short}` : controllerName(scenario, o.controller);
  const refuses = slighted(state, id, over) ? `The ${owner!.short} will not deal with you for the present.`
    : !friends && rival > 0.4 && hard >= 0.55 ? `${who} will not have your trains on the line.` : null;
  return { miles, toll, least, refuses };
}

export type PowerWay = 'agree' | 'act';
export const billFee = (state: RailGameState) => priced(state, BILL_FEE);

export function powerProblem(state: RailGameState, id: string, over: string, from: string, to: string, how: PowerWay): string | null {
  const c = state.companies[id];
  if (!state.interest || state.finished || !c || !canManage(state, id)) return 'You do not run this company.';
  if (c.receivership > 0) return 'The company is in Chancery.';
  if (!powerOwners(state, id).includes(over)) return 'Its trains could not get on to that line.';
  if (!powerWays(state, id, over).some((w) => w.from === from && w.to === to)) return 'There is nowhere to go by that line.';
  const terms = powerTerms(state, id, over, from, to);
  if (!terms) return 'There is nowhere to go by that line.';
  if (how === 'agree') return terms.refuses;
  if (state.companies[over]!.controller === PLAYER) return 'The line is yours already.';
  if (state.interest.bills?.some((b) => b.road === id && b.over === over)) return 'You have a bill before Parliament already.';
  return c.treasury < billFee(state) ? 'The company does not have the cash.' : null;
}

/** The odds that Parliament makes an owner let another company's trains in. */
export function billOdds(state: RailGameState, id: string): number {
  const mood = state.legislatures?.Parliament?.mood ?? 0;
  const mine = state.companies[id]?.controller === PLAYER;
  const men = Math.min(MEN_COUNT, yourMembers(state)) * MAN_ODDS;
  return Math.max(0.1, Math.min(0.85, 0.36 + 0.2 * mood + (mine ? men - state.notoriety / 400 : -men)));
}

export function grant(state: RailGameState, p: Omit<Power, 'id' | 'since'>): Power {
  const g = interestOf(state);
  const power = { id: `rp${state.nextId++}`, since: calendarNow(state), ...p };
  g.powers = [...powersOf(state), power];
  return power;
}

/** Sign for running powers, or take a bill to Parliament for them. The caller checks powerProblem. Mutates the state. */
export function seekPower(state: RailGameState, id: string, over: string, from: string, to: string, how: PowerWay, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  const line = `${cityName(state, from)} to ${cityName(state, to)}`;
  if (how === 'act') {
    state.companies[id]!.treasury -= billFee(state);
    g.bills = [...(g.bills ?? []), { id: `rb${state.nextId++}`, road: id, over, from, to, until: now + BILL_MONTHS }];
    news.push({ kind: 'politics', railroad: id, text: `Your ${shortOf(state, id)} has a bill before Parliament to run its trains from ${line} over the ${shortOf(state, over)}. The ${shortOf(state, over)} has engaged six counsel.` });
    return;
  }
  const t = powerTerms(state, id, over, from, to)!;
  grant(state, { road: id, over, from, to, toll: t.toll, ...(t.least ? { least: t.least } : {}), until: now + POWER_YEARS * 12 });
  news.push({ kind: 'building', railroad: id, text: `Your ${shortOf(state, id)} may run its trains from ${line} over the ${shortOf(state, over)}, for ${Math.round(t.toll * 100)}% of what they earn there${t.least ? ` and ${coin(t.least)} a year at the least` : ''}. The paper is for ${POWER_YEARS} years.` });
}

/** Give up running powers, or turn another company's trains off your line. */
export function endPowerProblem(state: RailGameState, id: string): string | null {
  const p = powersOf(state).find((x) => x.id === id);
  if (!p || state.finished) return 'There is nothing to end.';
  if (canManage(state, p.road)) return null;
  if (!canManage(state, p.over)) return 'It is not your line.';
  return p.act ? 'Parliament gave it to them, and only Parliament can take it away.' : null;
}

export function endPower(state: RailGameState, id: string, news: RailNews[]): void {
  const g = interestOf(state);
  const p = powersOf(state).find((x) => x.id === id)!;
  g.powers = powersOf(state).filter((x) => x !== p);
  const line = `${cityName(state, p.from)} to ${cityName(state, p.to)}`;
  if (state.companies[p.road]?.controller === PLAYER) {
    news.push({ kind: 'building', railroad: p.road, text: `Your ${shortOf(state, p.road)} runs no more trains from ${line} over the ${shortOf(state, p.over)}.` });
  } else {
    slight(state, p.road, p.over);
    news.push({ kind: 'building', railroad: p.over, text: `You have turned the ${shortOf(state, p.road)}'s trains off your line from ${line}. Its passengers were put down in a field.` });
  }
}

// --- Being asked ------------------------------------------------------------

export function askAnswerProblem(state: RailGameState, id: string): string | null {
  const a = state.interest?.asks?.find((x) => x.id === id);
  return !a || state.finished || !canManage(state, a.over) ? 'There is nothing to answer.' : null;
}

/** Let another company's trains in, or do not. The caller checks askAnswerProblem. Mutates the state. */
export function answerAsk(state: RailGameState, id: string, yes: boolean, news: RailNews[]): void {
  const g = interestOf(state);
  const a = g.asks!.find((x) => x.id === id)!;
  g.asks = g.asks!.filter((x) => x !== a);
  const now = calendarNow(state);
  if (yes) {
    grant(state, { road: a.road, over: a.over, from: a.from, to: a.to, toll: a.toll, until: now + POWER_YEARS * 12 });
    news.push({ kind: 'building', railroad: a.over, text: `The ${shortOf(state, a.road)} may run its trains over your ${shortOf(state, a.over)} from ${cityName(state, a.from)} to ${cityName(state, a.to)}, and will pay you ${Math.round(a.toll * 100)}% of what they earn there.` });
    return;
  }
  if (roll(state, `sue-${a.id}`) < 0.4) {
    g.bills = [...(g.bills ?? []), { id: `rb${state.nextId++}`, road: a.road, over: a.over, from: a.from, to: a.to, until: now + BILL_MONTHS }];
    news.push({ kind: 'politics', railroad: a.over, text: `You have refused the ${shortOf(state, a.road)}, and it is taking a bill to Parliament for powers to run over your ${shortOf(state, a.over)} whether you like it or not.` });
  }
}

/** A neighbor wants to reach a town of yours. Mutates the state. */
function asked(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  if (g.asks?.length || now - (g.askedAt ?? now - ASK_REST) < ASK_REST || roll(state, 'ask') >= ASK_ODDS) {
    g.askedAt ??= now - ASK_REST + 12;
    return;
  }
  const { network } = worldOf(state);
  let best: { road: string; over: string; from: string; to: string; people: number } | undefined;
  for (const over of Object.keys(state.companies)) {
    if (state.companies[over]!.controller !== PLAYER || !network.railroads.get(over)?.segments.length) continue;
    for (const road of powerOwners(state, over)) {
      const c = state.companies[road]!;
      if (c.controller === PLAYER || c.receivership > 0 || slighted(state, road, over) || routeMiles(network.railroads.get(road)!) < 40) continue;
      const way = powerWays(state, road, over)[0];
      const people = way ? network.cities.get(way.to)?.population ?? 0 : 0;
      if (way && people >= DISTRICT_TOWN && people > (best?.people ?? 0)) best = { road, over, from: way.from, to: way.to, people };
    }
  }
  if (!best) return;
  g.askedAt = now;
  g.asks = [{ id: `ra${state.nextId++}`, road: best.road, over: best.over, from: best.from, to: best.to, toll: TOLL_USUAL, until: now + ASK_MONTHS }];
  news.push({ pop: 'powers', kind: 'building', railroad: best.over, text: `The ${shortOf(state, best.road)} would like to run its trains over your ${shortOf(state, best.over)} from ${cityName(state, best.from)} to ${cityName(state, best.to)}. It offers half of what they earn on the way.` });
}

// --- Districts --------------------------------------------------------------

/** A company of one man has got into a town that was another's. The other cuts its rates, and any treaty between them is broken. Mutates the state. */
function intrude(state: RailGameState, guest: string, owner: string, town: string, news: RailNews[]): void {
  const mine = state.companies[guest]!.controller === PLAYER;
  const t = treatiesOf(state).find((x) => x.members.includes(guest) && x.members.includes(owner) && !x.dated);
  if (t) return breakTreaty(state, t, guest, `The ${shortOf(state, guest)} has gone into ${cityName(state, town)}, which was the ${shortOf(state, owner)}'s.`, news);
  if (!mine) {
    news.push({ kind: 'rivals', railroad: owner, text: `The ${shortOf(state, guest)} has got into ${cityName(state, town)}, which was your ${shortOf(state, owner)}'s alone.` });
    return;
  }
  slight(state, guest, owner, 24);
  if (allied(state, guest, owner)) return;
  cutRates(state, owner);
  news.push({ kind: 'rivals', railroad: owner, text: `Your ${shortOf(state, guest)} is in ${cityName(state, town)}, which was the ${shortOf(state, owner)}'s own. The ${shortOf(state, owner)} calls it an invasion and cuts its rates.` });
}

/** New lines are looked at for towns that had one company before. Mutates the state. */
function districts(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const from = g.looked === undefined || g.looked > state.built.length ? state.built.length : g.looked;
  g.looked = state.built.length;
  const { network } = worldOf(state);
  for (const b of state.built.slice(from)) {
    const c = state.companies[b.railroad];
    if (!c || c.receivership > 0) continue;
    for (const town of [b.from, b.to]) {
      if ((network.cities.get(town)?.population ?? 0) < DISTRICT_TOWN) continue;
      const rr = network.railroads.get(b.railroad);
      // Only the line that first brought the company there.
      if ((rr?.segments.filter((s) => s.from === town || s.to === town).length ?? 0) > 1 || (rr?.segments.length ?? 0) < 2) continue;
      const others = [...network.railroads.values()].filter((r) => r.id !== b.railroad && state.companies[r.id] && r.segments.some((s) => s.from === town || s.to === town));
      const owner = others.length === 1 ? others[0]!.id : undefined;
      if (!owner || state.companies[owner]!.controller === c.controller) continue;
      if (c.controller !== PLAYER && state.companies[owner]!.controller !== PLAYER) continue;
      const k = `in-${b.railroad}-${owner}`;
      if (g.done.includes(k)) continue;
      g.done.push(k);
      intrude(state, b.railroad, owner, town, news);
    }
  }
}

// --- The Clearing House -----------------------------------------------------

export const inClearing = (state: Pick<RailGameState, 'interest'>, id: string): boolean => !!state.interest?.clearing?.includes(id);
export const clearingFee = (state: RailGameState) => priced(state, CLEARING_FEE);

export function clearingProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!state.interest || state.finished || !c || !canManage(state, id)) return 'You do not run this company.';
  if (inClearing(state, id)) return 'It is a member.';
  if (!worldOf(state).network.railroads.get(id)?.segments.length) return 'It has no trains yet.';
  return c.treasury < clearingFee(state) ? 'The company does not have the cash.' : null;
}

export function joinClearing(state: RailGameState, id: string, news: RailNews[]): void {
  const g = interestOf(state);
  state.companies[id]!.treasury -= clearingFee(state);
  g.clearing = [...(g.clearing ?? []), id];
  news.push({ kind: 'building', railroad: id, text: `Your ${shortOf(state, id)} joins the Clearing House. Its wagons may go anywhere now, and men will be sent to count them.` });
}

/** Whether a company's own board would be in it by a year. */
const clears = (id: string, year: number) => year >= (CLEARING_LATE[id] ?? 0);

/** The Clearing House at the start: everyone with trains but the Great Western and the lines south of London. */
export function seedClearing(state: RailGameState): void {
  const { network } = worldOf(state);
  interestOf(state).clearing = Object.keys(state.companies).filter((id) => network.railroads.get(id)?.segments.length && clears(id, 1848)).sort();
}

/** Companies that have opened or thought better of it come in each January. Mutates the state. */
function clearingMonth(state: RailGameState): void {
  const g = interestOf(state);
  if (!g.clearing) return seedClearing(state);
  if (state.month !== 1) return;
  const { network } = worldOf(state);
  const year = state.year - (state.sandbox?.shift ?? 0);
  const gone = g.clearing.filter((id) => !state.companies[id]);
  if (gone.length) g.clearing = g.clearing.filter((id) => !gone.includes(id));
  const more = Object.keys(state.companies).filter((id) => state.companies[id]!.controller !== PLAYER && !g.clearing!.includes(id) && network.railroads.get(id)?.segments.length && clears(id, year));
  if (more.length) g.clearing = [...g.clearing, ...more];
}

// --- The months -------------------------------------------------------------

/** Running powers of history, on their dates. Mutates the state. */
function datedPowers(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  for (const d of BRITISH_POWERS) {
    const k = `power-${d.road}-${d.over}-${d.to}`;
    if (g.done.includes(k) || monthAt(...d.at) > now) continue;
    g.done.push(k);
    if (d.until && monthAt(...d.until) <= now) continue;
    const road = nowCalled(state, d.road);
    const over = nowCalled(state, d.over);
    const [a, b] = [state.companies[road], state.companies[over]];
    // Yours to ask for, and yours to refuse.
    if (!a || !b || road === over || a.controller === PLAYER || b.controller === PLAYER || a.receivership > 0) continue;
    const owner = worldOf(state).network.railroads.get(over);
    if (!owner || !pathOn(owner, d.from, d.to) || !stops(state, road).has(d.from)) continue;
    grant(state, { road, over, from: d.from, to: d.to, toll: d.toll, ...(d.least ? { least: priced(state, d.least) } : {}), ...(d.until ? { until: monthAt(...d.until) } : {}) });
    if (d.text) news.push({ kind: 'building', railroad: road, text: d.text });
  }
}

/** Bills for running powers come to their third reading. Mutates the state. */
function billsMonth(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  for (const b of g.bills ?? []) {
    if (b.until > now) continue;
    g.bills = g.bills!.filter((x) => x !== b);
    const [a, o] = [state.companies[b.road], state.companies[b.over]];
    const owner = worldOf(state).network.railroads.get(b.over);
    if (!a || !o || !owner || !pathOn(owner, b.from, b.to)) continue;
    const mine = a.controller === PLAYER;
    if (!mine && o.controller !== PLAYER) continue;
    const line = `${cityName(state, b.from)} to ${cityName(state, b.to)}`;
    if (roll(state, `bill-${b.id}`) >= billOdds(state, b.road)) {
      news.push({ pop: mine ? 'charterLost' : 'charter', kind: 'politics', railroad: mine ? b.road : b.over, text: mine
        ? `The committee finds the preamble of your bill not proved. The ${shortOf(state, b.road)}'s trains will not run over the ${shortOf(state, b.over)}, and counsel will want paying.`
        : `The committee has thrown out the ${shortOf(state, b.road)}'s bill. It will not run over your line from ${line}.` });
      continue;
    }
    grant(state, { road: b.road, over: b.over, from: b.from, to: b.to, toll: TOLL_ACT, act: true });
    slight(state, b.road, b.over);
    cutRates(state, mine ? b.over : b.road, 0.85, 6);
    news.push({ pop: mine ? 'charter' : 'charterLost', kind: 'politics', railroad: mine ? b.road : b.over, text: mine
      ? `You have your Act. The ${shortOf(state, b.road)} may run from ${line} over the ${shortOf(state, b.over)}, for ${Math.round(TOLL_ACT * 100)}% of what its trains earn there, for as long as it likes. The ${shortOf(state, b.over)} is cutting its rates and has moved your platform.`
      : `Parliament has let the ${shortOf(state, b.road)} on to your line from ${line}, for ${Math.round(TOLL_ACT * 100)}% of what its trains earn there. You cannot turn it off.` });
  }
  if (g.bills && !g.bills.length) delete g.bills;
}

/** A month of running powers. Mutates the state. */
export function powersMonth(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  // What only looks at the map comes first, and what changes it last, so that the traffic is planned afresh once and not twice.
  districts(state, news);
  for (const a of g.asks ?? []) if (a.until <= now || !state.companies[a.road] || state.companies[a.over]?.controller !== PLAYER) {
    if (state.companies[a.road] && state.companies[a.over]?.controller === PLAYER) answerAsk(state, a.id, false, news);
    else g.asks = g.asks!.filter((x) => x !== a);
  }
  if (g.asks && !g.asks.length) delete g.asks;
  asked(state, news);
  for (const p of powersOf(state)) {
    const [a, o] = [state.companies[p.road], state.companies[p.over]];
    const { network } = worldOf(state);
    const owner = network.railroads.get(p.over);
    if (!a || !o || !owner || !pathOn(owner, p.from, p.to)) {
      g.powers = powersOf(state).filter((x) => x !== p);
      continue;
    }
    // A company that has built its own way there has no more use for another's.
    if (a.controller !== PLAYER && network.railroads.get(p.road)?.segments.some((s) => sameLine(s, p.from, p.to))) {
      g.powers = powersOf(state).filter((x) => x !== p);
      continue;
    }
    if (p.least) {
      const short = Math.max(0, Math.round(p.least / 12 - (p.paid?.at(-1) ?? 0)));
      a.treasury -= short;
      o.treasury += short;
    }
    if (p.until === undefined || p.until > now) continue;
    if (a.controller === PLAYER && o.controller !== PLAYER) {
      p.toll = Math.min(TOLL_MOST, Math.round((p.toll + TOLL_RISE) * 100) / 100);
      if (p.least) p.least = Math.round((p.least * LEAST_RISE) / 500) * 500;
      p.until = now + POWER_YEARS * 12;
      news.push({ pop: 'toll', kind: 'building', railroad: p.road, text: `The paper that lets your ${shortOf(state, p.road)} run from ${cityName(state, p.from)} to ${cityName(state, p.to)} is up for renewal. The ${shortOf(state, p.over)} wants ${Math.round(p.toll * 100)}% of the takings now${p.least ? ` and ${coin(p.least)} a year at the least` : ''}, and points out that you have no line of your own.` });
    } else if (o.controller === PLAYER) p.until = now + POWER_YEARS * 12;
    else g.powers = powersOf(state).filter((x) => x !== p);
  }
  if (g.powers && !g.powers.length) delete g.powers;
  billsMonth(state, news);
  if (historyOn(state)) datedPowers(state, news);
  clearingMonth(state);
}

/** One company has gone into another: its powers go with it, and powers between the two are of no use. Mutates the state. */
export function powersJoined(state: RailGameState, buyer: string, target: string): void {
  const g = state.interest;
  if (!g) return;
  const move = <T extends { road: string; over: string }>(list: T[] | undefined): T[] | undefined => {
    if (!list) return undefined;
    for (const p of list) {
      if (p.road === target) p.road = buyer;
      if (p.over === target) p.over = buyer;
    }
    const kept = list.filter((p) => p.road !== p.over);
    return kept.length ? kept : undefined;
  };
  for (const k of ['powers', 'bills', 'asks'] as const) {
    const kept = move(g[k] as Power[] | undefined);
    if (kept) (g as unknown as Record<string, unknown>)[k] = kept;
    else delete g[k];
  }
  if (g.clearing?.includes(target)) {
    g.clearing = g.clearing.filter((x) => x !== target);
    if (!g.clearing.includes(buyer) && state.companies[buyer]?.controller !== PLAYER) g.clearing.push(buyer);
  }
}
