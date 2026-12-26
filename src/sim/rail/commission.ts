import { calendarNow, historyOn, monthAt } from './datedHistory';
import { PLAYER } from './control';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { roadPair } from './network';
import { priced } from './prices';
import { competition } from './rivals';
import { standardRate, trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { allied, redrawPairs, slight } from './treaties';

// The Railway Commission and the rates. From 1873 three commissioners sit at
// Westminster and hear anyone with a complaint about a rate: the traders of a
// town against your company, or your company against a neighbor that will not
// take its traffic through. In 1888 Parliament has every maximum written out
// afresh. The new ones begin on New Year's Day 1893, every company puts its
// charges up to them, and an Act of 1894 puts them back to where they were on
// the last day of 1892 and leaves them there for good.

/** Traders complain of a rate of yours, and the commissioners will hear them in this month. */
export interface RateCase { id: string; road: string; town: string; far: string; until: number }
/** Your company asks for through rates over another's line. */
export interface ThroughPlea { road: string; other: string; until: number }

export interface CommissionBooks {
  cases?: RateCase[];
  /** The month each company was last complained of. */
  heard?: Record<string, number>;
  /** Ceilings the commissioners or a settlement put on a company, as a part of the usual tariff, and the month they end. */
  orders?: Record<string, { cap: number; until: number }>;
  pleas?: ThroughPlea[];
  /** Companies ordered to carry each other's traffic through, as roadPair, until a month. */
  through?: Record<string, number>;
  /** What each company did with its rates at the New Year of 1893. Yours stay out until you choose. */
  revised?: Record<string, 'raised' | 'held'>;
  /** What each charged on the last day of 1892, which it may not pass. */
  frozen?: Record<string, number>;
  /** Prices then, to set against prices when a company says its costs have risen. */
  level?: number;
  /** The month each last asked to go higher, and requests before the commissioners now. */
  asked?: Record<string, number>;
  proofs?: { road: string; until: number }[];
}

export const COMMISSION_FROM = monthAt(1873, 7);
/** The new maximums, and the Act that took them back. */
export const REVISION = monthAt(1893, 1);
export const FREEZE = monthAt(1894, 8);

export const HEARING_MONTHS = 4;
/** Counsel, and the witnesses' hotel bills. */
export const COUNSEL_FEE = 15_000;
export const SETTLE_CAP = 0.95;
export const SETTLE_MONTHS = 12;
export const LOSE_CAP = 0.91;
export const LOSE_MONTHS = 24;
/** How much likelier the commissioners are to find against a company that sends nobody. */
const ABSENT = 0.3;
/** Traders let a company alone this long after they have been heard. */
const REST = 24;
export const THROUGH_FEE = 12_000;
export const THROUGH_MONTHS = 6;
export const THROUGH_YEARS = 10;
/** What an order for through rates saves, in equivalent miles, wherever traffic passes from one company to the other. */
export const THROUGH_SAVES = 8;
/** How far the new maximums stood over what was charged. */
export const RAISE = 0.05;
export const PROOF_FEE = 20_000;
export const PROOF_MONTHS = 5;
export const PROOF_STEP = 0.05;
const PROOF_REST = 18;

const books = (state: RailGameState): CommissionBooks => (interestOf(state).commission ??= {});
export const commissionOf = (state: Pick<RailGameState, 'interest'>): CommissionBooks => state.interest?.commission ?? {};
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const townOf = (state: RailGameState, id: string) => worldOf(state).network.cities.get(id)?.name ?? id;
const roll = (state: RailGameState, key: string) => hash(`${calendarNow(state)}|${state.seed}|${key}|commission`);
const relative = (state: RailGameState, id: string) => state.companies[id]!.rateIndex / standardRate(state, id);
const between = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Whether the commissioners are sitting. */
export const sitting = (state: RailGameState): boolean => isInterest(state.scenarioId) && historyOn(state) && calendarNow(state) >= COMMISSION_FROM;
/** Whether rates are held to where they stood at the end of 1892. */
export const ratesFrozen = (state: RailGameState): boolean => isInterest(state.scenarioId) && historyOn(state) && calendarNow(state) >= FREEZE;

/** The most a company may charge under the commissioners and the Act of 1894, as a part of this year's tariff. */
export function commissionCap(state: RailGameState, road: string): number {
  const g = state.interest?.commission;
  if (!g) return Infinity;
  const order = g.orders?.[road];
  const frozen = ratesFrozen(state) ? g.frozen?.[road] : undefined;
  return Math.min(order && order.until > calendarNow(state) ? order.cap : Infinity, frozen ? frozen / standardRate(state, road) : Infinity);
}

// --- Traders against you ----------------------------------------------------

/** The odds that the commissioners find for the traders: worse for you the more you charge. */
export function caseOdds(state: RailGameState, road: string, counsel = true): number {
  return between(0.34 + 1.4 * (relative(state, road) - 1) + (state.notoriety / 100) * 0.12 + (counsel ? 0 : ABSENT), 0.08, 0.95);
}
export const caseFor = (state: Pick<RailGameState, 'interest'>, road: string): RateCase | undefined => commissionOf(state).cases?.find((c) => c.road === road);
export const counselFee = (state: RailGameState) => priced(state, COUNSEL_FEE);

export function caseProblem(state: RailGameState, id: string, answer: 'settle' | 'fight'): string | null {
  const x = commissionOf(state).cases?.find((c) => c.id === id);
  const c = x && state.companies[x.road];
  if (!x || !c || c.controller !== PLAYER || state.finished) return 'There is no such complaint.';
  return answer === 'fight' && c.treasury < counselFee(state) ? 'The company does not have the cash.' : null;
}

function order(state: RailGameState, road: string, cap: number, months: number): void {
  const g = books(state);
  g.orders = { ...g.orders, [road]: { cap, until: calendarNow(state) + months } };
  const c = state.companies[road]!;
  c.rateIndex = Math.min(c.rateIndex, cap * standardRate(state, road));
}
const close = (g: CommissionBooks, x: RateCase) => {
  g.cases = g.cases!.filter((c) => c !== x);
  if (!g.cases.length) delete g.cases;
};

/** Come to terms, or send counsel. The caller checks caseProblem. Mutates the state. */
export function answerCase(state: RailGameState, id: string, answer: 'settle' | 'fight', news: RailNews[]): void {
  const g = books(state);
  const x = g.cases!.find((c) => c.id === id)!;
  close(g, x);
  if (answer === 'settle') {
    order(state, x.road, SETTLE_CAP, SETTLE_MONTHS);
    news.push({ kind: 'politics', railroad: x.road, text: `Your ${shortOf(state, x.road)} comes to terms with the traders of ${townOf(state, x.town)}. Its rates come down a twentieth for a year, and there will be no hearing.` });
    return;
  }
  state.companies[x.road]!.treasury -= counselFee(state);
  judge(state, x, true, news);
}

function judge(state: RailGameState, x: RateCase, counsel: boolean, news: RailNews[]): void {
  const road = shortOf(state, x.road);
  const town = townOf(state, x.town);
  if (roll(state, `case-${x.id}`) < caseOdds(state, x.road, counsel)) {
    order(state, x.road, LOSE_CAP, LOSE_MONTHS);
    news.push({ kind: 'politics', railroad: x.road, text: `The commissioners find for the traders of ${town}. The ${road} has been giving an undue preference to ${townOf(state, x.far)}, and must bring its rates down ${Math.round((1 - LOSE_CAP) * 100)}% for two years.${counsel ? '' : ' The company had sent nobody, which was remarked on.'}` });
  } else news.push({ kind: 'politics', railroad: x.road, text: `The commissioners find nothing unreasonable in the ${road}'s rates from ${town}. Counsel spoke for three days, and at the end of it one of the traders was seen to be asleep.` });
}

/** What the traders of a town say. */
function complaint(state: RailGameState, x: RateCase): string {
  const [road, town, far] = [shortOf(state, x.road), townOf(state, x.town), townOf(state, x.far)];
  const { cities } = worldOf(state).network;
  const abroad = cities.get(x.far)?.port === 'sea';
  const said = [
    `The Chamber of Commerce at ${town} has complained to the Railway Commissioners that your ${road} carries a ton from ${far} for less than it charges ${town}, which is nearer.`,
    abroad
      ? `The farmers and millers of ${town} have complained to the Railway Commissioners that your ${road} brings foreign goods up from ${far} for less than it takes their own the same way.`
      : `The ironmasters of ${town} have complained to the Railway Commissioners that your ${road} gives ${far} a rate it will not give them, and will not say why.`,
  ];
  return `${said[Math.floor(roll(state, `text-${x.road}`) * said.length)]!} They will be heard in ${HEARING_MONTHS} months.`;
}

/** Now and then the traders of a town on one of your lines find a rate they do not like. */
function complaints(state: RailGameState, g: CommissionBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0 || c.results.length < 12 || caseFor(state, id)) continue;
    const order = g.orders?.[id];
    if ((order && order.until > now) || now - (g.heard?.[id] ?? -Infinity) < REST) continue;
    const rel = relative(state, id);
    if (rel < 0.9 || roll(state, `trouble-${id}`) >= 0.012 + 0.14 * Math.max(0, rel - 1)) continue;
    const towns = [...new Set((network.railroads.get(id)?.segments ?? []).flatMap((s) => [s.from, s.to]))].map((t) => network.cities.get(t)!).filter((t) => t && !t.inset && !t.edge).sort((a, b) => b.population - a.population);
    if (towns.length < 2) continue;
    const far = towns[Math.floor(roll(state, `far-${id}`) * Math.min(3, towns.length - 1))]!;
    const rest = towns.filter((t) => t !== far).slice(0, 8);
    const town = rest[Math.floor(roll(state, `town-${id}`) * rest.length)]!;
    const x: RateCase = { id: `rc${state.nextId++}`, road: id, town: town.id, far: far.id, until: now + HEARING_MONTHS };
    (g.cases ??= []).push(x);
    g.heard = { ...g.heard, [id]: now };
    news.push({ pop: 'rateCase', kind: 'politics', railroad: id, text: complaint(state, x) });
  }
}

// --- You against a neighbor -------------------------------------------------

export const throughFee = (state: RailGameState) => priced(state, THROUGH_FEE);
export const orderedThrough = (state: Pick<RailGameState, 'interest' | 'year' | 'month' | 'sandbox'>, a: string, b: string): boolean => (commissionOf(state).through?.[roadPair(a, b)] ?? 0) > calendarNow(state);

/** Companies whose line meets yours, and that would sooner not take your traffic: the ones that compete with it. */
export function throughNeighbors(state: RailGameState, road: string): string[] {
  if (!sitting(state) || state.companies[road]?.controller !== PLAYER) return [];
  const { network, flows } = worldOf(state);
  const mine = new Set(network.railroads.get(road)?.segments.flatMap((s) => [s.from, s.to]) ?? []);
  const rivals = competition(network, flows).get(road);
  return [...network.railroads.values()]
    .filter((r) => r.id !== road && state.companies[r.id] && state.companies[r.id]!.controller !== PLAYER && r.segments.some((s) => mine.has(s.from) || mine.has(s.to)))
    .map((r) => r.id).filter((id) => (rivals?.get(id) ?? 0) > 0 && !allied(state, road, id))
    .sort((a, b) => (rivals?.get(b) ?? 0) - (rivals?.get(a) ?? 0));
}

export function throughOdds(state: RailGameState, road: string, other: string): number {
  const shut = (state.interest?.pairs?.[roadPair(road, other)] ?? 0) > 0;
  return between(0.55 + (shut ? 0.25 : 0) - state.notoriety / 400 - 0.4 * Math.max(0, relative(state, road) - 1), 0.1, 0.9);
}

export function throughProblem(state: RailGameState, road: string, other: string): string | null {
  const c = state.companies[road];
  if (!sitting(state) || state.finished || !c || c.controller !== PLAYER) return 'You do not run this company.';
  if (orderedThrough(state, road, other)) return 'It is under an order already.';
  if (!throughNeighbors(state, road).includes(other)) return 'The commissioners would not hear it.';
  if (commissionOf(state).pleas?.some((p) => p.road === road)) return 'They are hearing you already.';
  return c.treasury < throughFee(state) ? 'The company does not have the cash.' : null;
}

/** Ask the commissioners for through rates. The caller checks throughProblem. Mutates the state. */
export function askThrough(state: RailGameState, road: string, other: string, news: RailNews[]): void {
  const g = books(state);
  state.companies[road]!.treasury -= throughFee(state);
  (g.pleas ??= []).push({ road, other, until: calendarNow(state) + THROUGH_MONTHS });
  news.push({ kind: 'politics', railroad: road, text: `Your ${shortOf(state, road)} asks the Railway Commissioners to make the ${shortOf(state, other)} take its traffic through. The ${shortOf(state, other)} says it has never refused any, and only stops it to count it.` });
}

function pleas(state: RailGameState, g: CommissionBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  let changed = false;
  for (const [k, until] of Object.entries(g.through ?? {})) if (until <= now || k.split('|').some((id) => !state.companies[id])) {
    delete g.through![k];
    changed = true;
  }
  for (const p of [...(g.pleas ?? [])]) {
    if (p.until > now) continue;
    g.pleas = g.pleas!.filter((x) => x !== p);
    if (!state.companies[p.road] || !state.companies[p.other]) continue;
    const other = shortOf(state, p.other);
    if (roll(state, `plea-${p.road}-${p.other}`) < throughOdds(state, p.road, p.other)) {
      g.through = { ...g.through, [roadPair(p.road, p.other)]: now + THROUGH_YEARS * 12 };
      changed = true;
      slight(state, p.road, p.other);
      news.push({ kind: 'politics', railroad: p.road, text: `The commissioners order the ${other} to take your ${shortOf(state, p.road)}'s traffic through at one rate, with no stopping it at the junction, for ${THROUGH_YEARS} years. The ${other} will appeal, and has been told what that will cost.` });
    } else news.push({ kind: 'politics', railroad: p.road, text: `The commissioners do not see that the ${other} has refused your ${shortOf(state, p.road)} anything it was bound to give. Your traffic will go on waiting at the junction.` });
  }
  if (g.pleas && !g.pleas.length) delete g.pleas;
  if (g.through && !Object.keys(g.through).length) delete g.through;
  if (changed) redrawPairs(state);
}

// --- 1893 and 1894 ----------------------------------------------------------

const runs = (state: RailGameState, road: string) => !!worldOf(state).network.railroads.get(road)?.segments.length;
/** Whether a company of yours has still to say what it does with the new maximums. */
export const revisionOpen = (state: RailGameState, road: string): boolean => {
  const g = commissionOf(state);
  return !!g.frozen && !ratesFrozen(state) && state.companies[road]?.controller === PLAYER && g.frozen[road] !== undefined && !g.revised?.[road] && runs(state, road);
};

/** Put every rate up to the new limit, or leave them. Mutates the state. */
export function reviseRates(state: RailGameState, road: string, raise: boolean, news: RailNews[]): void {
  const g = books(state);
  const c = state.companies[road]!;
  g.revised = { ...g.revised, [road]: raise ? 'raised' : 'held' };
  if (raise) c.rateIndex = Math.round(c.rateIndex * (1 + RAISE) * 10_000) / 10_000;
  else for (const l of Object.values(state.legislatures ?? {})) l.mood = Math.min(1, l.mood + HELD_MOOD);
  news.push({ kind: 'politics', railroad: road, text: raise
    ? `Your ${shortOf(state, road)} puts its rates up to the new limits with all the rest. The clerks have twenty million rates to write out, and every trader in the country is writing to his member.`
    : `Your ${shortOf(state, road)} leaves its rates where they were. The other companies would like to know what you mean by it. The traders have passed a vote of thanks.` });
}
const HELD_MOOD = 0.15;

/** How far over the usual tariff a company's own managers go, between the new maximums and the Act that took them back. */
export function revisedLift(state: RailGameState, road: string): number {
  const g = state.interest?.commission;
  return g?.revised?.[road] === 'raised' && !interestOf(state).done.includes('rates-frozen') ? 1 + RAISE : 1;
}

/** Note what every company charges on the last day of 1892, or on the day a game first looks. */
function freezeAt(state: RailGameState, g: CommissionBooks): void {
  g.frozen = Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, c.rateIndex]));
  g.level = state.priceDrift ?? 1;
}

function revision(state: RailGameState, g: CommissionBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  if (now < REVISION) return;
  if (!g.frozen) {
    freezeAt(state, g);
    if (now === REVISION) {
      for (const [id, c] of Object.entries(state.companies)) {
        if (c.controller === PLAYER) {
          if (runs(state, id)) news.push({ pop: 'rates', kind: 'politics', railroad: id, text: `The Board of Trade's new maximums come in today, after five years and more hearings than anyone cares to count. In a good many cases your ${shortOf(state, id)} may charge more than it did yesterday. Every other company is putting its rates up to the limit and calling it provisional.` });
        } else {
          c.rateIndex *= 1 + RAISE;
          g.revised = { ...g.revised, [id]: 'raised' };
        }
      }
      news.push({ kind: 'politics', text: 'New rates came in with the New Year on every railway in the country, and nearly all of them are higher than the old. The farmers, who had been promised the opposite, are holding meetings.' });
    }
  }
  const was = g.frozen!;
  // A company founded since is held to what it first charges.
  if (now >= FREEZE) for (const [id, c] of Object.entries(state.companies)) if (was[id] === undefined && c.results.length) was[id] = c.rateIndex;
  if (now < FREEZE || interestOf(state).done.includes('rates-frozen')) return;
  interestOf(state).done.push('rates-frozen');
  for (const [id, c] of Object.entries(state.companies)) {
    const old = was[id];
    if (old === undefined || c.rateIndex <= old) continue;
    const raised = g.revised?.[id] === 'raised';
    c.rateIndex = old;
    if (c.controller !== PLAYER) continue;
    const back = raised && runs(state, id) ? Math.round((trailing(c.results).gross * REPAY) / 1000) * 1000 : 0;
    c.treasury -= back;
    if (raised) state.notoriety = Math.min(100, state.notoriety + 2);
    news.push({ pop: 'rates', kind: 'politics', railroad: id, text: `The Act is through. No rate may stand higher than it did on the last day of 1892 unless the company can prove it reasonable. Your ${shortOf(state, id)} puts its charges back${back ? `, and returns ${coin(back)} to the traders who have kept their receipts` : ''}.` });
  }
}
/** What a company that raised gives back, as a part of its year. */
const REPAY = 0.004;

/** How far prices have risen since the rates were fixed. */
export const costsSince = (state: RailGameState): number => (state.priceDrift ?? 1) / (commissionOf(state).level ?? state.priceDrift ?? 1) - 1;
/** The odds that the commissioners find a rise reasonable. They hardly ever do, until coal and wages go up. */
export function proofOdds(state: RailGameState, road: string): number {
  return between(0.12 + 4.5 * costsSince(state) + (commissionOf(state).revised?.[road] === 'held' ? 0.12 : 0) - state.notoriety / 500, 0.03, 0.8);
}
export const proofFee = (state: RailGameState) => priced(state, PROOF_FEE);

export function proofProblem(state: RailGameState, road: string): string | null {
  const c = state.companies[road];
  const g = commissionOf(state);
  if (!ratesFrozen(state) || state.finished || !c || c.controller !== PLAYER || g.frozen?.[road] === undefined) return 'You do not run this company.';
  if (g.proofs?.some((p) => p.road === road)) return 'They are hearing you already.';
  const wait = (g.asked?.[road] ?? -Infinity) + PROOF_REST - calendarNow(state);
  if (wait > 0) return `They will not hear you again for ${wait} ${wait === 1 ? 'month' : 'months'}.`;
  return c.treasury < proofFee(state) ? 'The company does not have the cash.' : null;
}

/** Go before the commissioners to have the ceiling lifted. The caller checks proofProblem. Mutates the state. */
export function askRise(state: RailGameState, road: string, news: RailNews[]): void {
  const g = books(state);
  const now = calendarNow(state);
  state.companies[road]!.treasury -= proofFee(state);
  g.asked = { ...g.asked, [road]: now };
  (g.proofs ??= []).push({ road, until: now + PROOF_MONTHS });
  news.push({ kind: 'politics', railroad: road, text: `Your ${shortOf(state, road)} asks leave to charge more, and must prove that it costs more to carry a ton than it did in 1892. Three accountants have been engaged. The traders have engaged four.` });
}

function proofs(state: RailGameState, g: CommissionBooks, news: RailNews[]): void {
  for (const p of [...(g.proofs ?? [])]) {
    if (p.until > calendarNow(state)) continue;
    g.proofs = g.proofs!.filter((x) => x !== p);
    const c = state.companies[p.road];
    if (!c || c.controller !== PLAYER || g.frozen?.[p.road] === undefined) continue;
    if (roll(state, `proof-${p.road}`) < proofOdds(state, p.road)) {
      g.frozen[p.road] = Math.round(g.frozen[p.road]! * (1 + PROOF_STEP) * 10_000) / 10_000;
      news.push({ kind: 'politics', railroad: p.road, text: `The commissioners find that coal and men do cost more than they did. Your ${shortOf(state, p.road)} may charge ${Math.round(PROOF_STEP * 100)}% over the old rates, and is the envy of every board in the country.` });
    } else news.push({ kind: 'politics', railroad: p.road, text: `The commissioners are not satisfied that your ${shortOf(state, p.road)}'s rise is reasonable. They allow that prices are higher, and do not see that it was proved of any particular ton.` });
  }
  if (g.proofs && !g.proofs.length) delete g.proofs;
}

/** A month before the Railway Commissioners. Mutates the state. */
export function commissionMonth(state: RailGameState, news: RailNews[]): void {
  if (!sitting(state)) return;
  const g = books(state);
  const now = calendarNow(state);
  for (const [id, o] of Object.entries(g.orders ?? {})) if (o.until <= now || !state.companies[id]) delete g.orders![id];
  if (g.orders && !Object.keys(g.orders).length) delete g.orders;
  for (const x of [...(g.cases ?? [])]) {
    if (state.companies[x.road]?.controller !== PLAYER) close(g, x);
    else if (x.until <= now) {
      close(g, x);
      judge(state, x, false, news);
    }
  }
  complaints(state, g, news);
  proofs(state, g, news);
  revision(state, g, news);
  pleas(state, g, news);
}
