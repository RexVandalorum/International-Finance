import { hash } from './executives';
import { isGermany } from './era';
import { germanNow, germanyOf, historyOn } from './germany';
import { bankHelps } from './greatBanks';
import { capacityOf, WORKS_SPECS, worksOf, type Works, type WorksKind } from './industry';
import { effectiveMood } from './politics';
import { MONTH_NAMES, type RailGameState, type RailNews } from './railGame';

// The syndicates. In February 1893 the pits of the Ruhr stop selling their own
// coal. One office at Essen sells it for all of them, at one price, and each
// pit has a quota of what may be sold. When trade is good the office calls for
// the whole of the quotas, and holds the price down a little so that nobody
// opens a pit at Dover. When trade is bad it calls for less and holds the
// price up. A pit that stays out sells what it likes for what it can get, and
// the office undersells it wherever they meet. In 1904 the steel mills make a
// union of the same kind at Düsseldorf. Coal a pit sends to a mill of the same
// owner is outside the quota, which is why every steel man wants a pit.

export type CartelId = 'coal' | 'steel';

export interface CartelMember {
  /** Tons a year it may sell. */
  quota: number;
  /** The year it last asked for more. */
  asked?: number;
}

export interface Cartel {
  /** Your works in it, by number. */
  members: Record<string, CartelMember>;
  /** The part of the quotas called for this quarter. */
  call: number;
}

export interface CartelSpec {
  name: string;
  /** "the Coal Syndicate". */
  the: string;
  kind: WorksKind;
  from: readonly [number, number];
  /** The months its contracts run out, when a member may leave. */
  renews: readonly (readonly [number, number])[];
  /** The towns it takes in, or all of them. */
  towns?: ReadonlySet<string>;
  /** Where its works are, for the screens. */
  where: string;
}

/** The coal towns between the Ruhr and the Lippe. */
export const RUHR: ReadonlySet<string> = new Set(['dortmund', 'bochum', 'essen', 'gelsenkirchen', 'oberhausen', 'duisburg', 'hamm']);

export const CARTELS: Readonly<Record<CartelId, CartelSpec>> = {
  coal: { name: 'The Coal Syndicate', the: 'the Coal Syndicate', kind: 'colliery', from: [1893, 2], renews: [[1904, 1]], towns: RUHR, where: 'on the Ruhr' },
  steel: { name: 'The Steelworks Union', the: 'the Steelworks Union', kind: 'rollingmill', from: [1904, 3], renews: [[1907, 7], [1912, 7]], where: 'in Germany' },
};
export const CARTEL_IDS = Object.keys(CARTELS) as CartelId[];

/** What a works that joins may sell, against what it could make at full time, and what one that comes in late may. */
export const FIRST_QUOTA = 0.9;
export const LATE_QUOTA = 0.75;
/** What the office gets over the usual price, and how much of a boom or a slump shows in it. */
export const OFFICE_PRICE = 1.08;
export const OFFICE_SWING = 0.4;
/** What a works outside gets against the open market, when trade is poor and when it is good. */
export const OUTSIDE_POOR = 0.93;
export const OUTSIDE_GOOD = 1.03;
const POOR = 0.98;
/** How much of the quotas is called for in ordinary trade, how that moves with trade, and the least. */
const CALL_USUAL = 0.94;
const CALL_SWING = 1.5;
const CALL_LEAST = 0.68;
/** What a better quota is worth when the commission grants it. */
export const MORE_QUOTA = 0.12;

const no = ([y, m]: readonly [number, number]) => y * 12 + m - 1;

/** Which syndicate a works belongs under, once there is one. */
export function cartelFor(state: RailGameState, w: Pick<Works, 'kind' | 'city'>): CartelId | null {
  if (!isGermany(state.scenarioId) || !historyOn(state)) return null;
  const now = germanNow(state);
  return CARTEL_IDS.find((id) => CARTELS[id].kind === w.kind && now >= no(CARTELS[id].from) && (!CARTELS[id].towns || CARTELS[id].towns!.has(w.city))) ?? null;
}

const cartelOf = (state: RailGameState, id: CartelId): Cartel => ((germanyOf(state).cartels ??= {})[id] ??= { members: {}, call: callNow(state) });

/** The part of the quotas the office would call for as trade stands. */
export const callNow = (state: Pick<RailGameState, 'economy'>): number => Math.round(Math.max(CALL_LEAST, Math.min(1, CALL_USUAL + CALL_SWING * (state.economy - 1))) * 100) / 100;

export function membership(state: RailGameState, w: Pick<Works, 'id' | 'kind' | 'city'>): { id: CartelId; cartel: Cartel; member?: CartelMember } | null {
  const id = cartelFor(state, w);
  if (!id) return null;
  const cartel = state.germany?.cartels?.[id] ?? { members: {}, call: callNow(state) };
  return { id, cartel, member: cartel.members[w.id] };
}

/** What a works could make in a year at full time, with its hands at work. */
export const yearly = (w: Works): number => capacityOf({ ...w, output: 'full', building: 0, strike: 0 }) * 12;

/** The quota it would be given today. */
export function quotaOffered(state: RailGameState, w: Works): number {
  const id = cartelFor(state, w);
  if (!id) return 0;
  const early = germanNow(state) <= no(CARTELS[id].from) + 6 || CARTELS[id].renews.some((r) => Math.abs(no(r) - germanNow(state)) <= 1);
  return Math.round(yearly(w) * (early ? FIRST_QUOTA : LATE_QUOTA));
}

export interface CartelTerms {
  /** Against the open market's price. */
  price: number;
  /** Tons it may sell this month, where it has a quota. */
  tons?: number;
}

/** What the syndicates do to each of your works, by number. */
export function cartelTerms(state: RailGameState): Map<number, CartelTerms> | undefined {
  if (!state.industries?.length || !isGermany(state.scenarioId)) return undefined;
  const out = new Map<number, CartelTerms>();
  for (const w of worksOf(state)) {
    const m = membership(state, w);
    if (!m) continue;
    if (!m.member) {
      out.set(w.id, { price: state.economy < POOR ? OUTSIDE_POOR : OUTSIDE_GOOD });
      continue;
    }
    out.set(w.id, { price: officePrice(state, w.kind), tons: (m.member.quota * m.cartel.call) / 12 });
  }
  return out.size ? out : undefined;
}

/** What the office gets, against the open market's price as trade stands. */
function officePrice(state: Pick<RailGameState, 'economy'>, kind: WorksKind): number {
  const swing = WORKS_SPECS[kind].swing;
  const open = Math.max(0.2, 1 + swing * (state.economy - 1));
  return (OFFICE_PRICE * Math.max(0.5, 1 + OFFICE_SWING * swing * (state.economy - 1))) / open;
}

/** What a new works would have from the syndicate it could join, by what it makes in a year. */
export function newcomerTerms(state: RailGameState, w: Pick<Works, 'kind' | 'city'>, year: number): { id: CartelId; terms: CartelTerms } | null {
  const id = cartelFor(state, w);
  return id && { id, terms: { price: officePrice(state, w.kind), tons: (year * LATE_QUOTA * (state.germany?.cartels?.[id]?.call ?? callNow(state))) / 12 } };
}

export type CartelAnswer = 'join' | 'leave' | 'more';

/** The next month a member may leave, or null when the contract outlasts the game. */
export function leavesAt(state: RailGameState, id: CartelId): number | null {
  return CARTELS[id].renews.map(no).find((r) => r >= germanNow(state)) ?? null;
}

/** Odds the commission raises a quota. A works much bigger than its quota has the better case. */
export function moreQuotaOdds(state: RailGameState, w: Works): number {
  const m = membership(state, w)?.member;
  if (!m) return 0;
  const room = Math.min(0.35, yearly(w) / Math.max(1, m.quota) - 1);
  return Math.max(0.05, Math.min(0.9, 0.25 + room + effectiveMood(state, 'Prussia') * 0.1 + (bankHelps(state, 'syndicate') ? 0.2 : 0)));
}

export function cartelProblem(state: RailGameState, works: number, answer: CartelAnswer): string | null {
  const w = worksOf(state).find((x) => x.id === works);
  const m = w && membership(state, w);
  if (!w || !m) return 'There is no syndicate for this works.';
  if (state.finished) return 'The game is over.';
  if (answer === 'join') return m.member ? 'It is a member.' : w.building > 0 ? 'It is not open yet.' : null;
  if (!m.member) return 'It is not a member.';
  if (answer === 'leave') {
    const next = leavesAt(state, m.id);
    return next === germanNow(state) ? null : next === null ? 'The contract runs past 1914.' : `The contract runs until ${MONTH_NAMES[next % 12]} ${Math.floor(next / 12) + (state.sandbox?.shift ?? 0)}.`;
  }
  if (m.member.asked === state.year) return 'The commission has heard you this year.';
  return m.member.quota >= yearly(w) ? 'The quota is as much as it can make.' : null;
}

/** Join, leave, or ask the commission for a bigger quota. The caller checks cartelProblem. Mutates the state. */
export function answerCartel(state: RailGameState, works: number, answer: CartelAnswer, news: RailNews[]): void {
  const w = worksOf(state).find((x) => x.id === works)!;
  const id = cartelFor(state, w)!;
  const spec = CARTELS[id];
  const c = cartelOf(state, id);
  const tons = (n: number) => `${Math.round(n / 100) * 100 >= 1000 ? (Math.round(n / 100) * 100).toLocaleString('en-US') : Math.round(n)} tons`;
  if (answer === 'join') {
    const quota = quotaOffered(state, w);
    c.members[w.id] = { quota };
    news.push({ kind: 'personal', tab: 'industry', text: `${w.name} signs with ${spec.the}, which will sell for it as much as ${tons(quota)} a year.` });
    return;
  }
  if (answer === 'leave') {
    delete c.members[w.id];
    news.push({ kind: 'personal', tab: 'industry', text: `${w.name} does not renew with ${spec.the}. It will sell for itself, and the office will undersell it where it can.` });
    return;
  }
  const m = c.members[w.id]!;
  const won = hash(`${state.seed}|quota|${w.id}|${germanNow(state)}`) < moreQuotaOdds(state, w);
  m.asked = state.year;
  if (won) m.quota = Math.round(Math.min(yearly(w), m.quota * (1 + MORE_QUOTA)));
  news.push({ kind: 'personal', tab: 'industry', text: won ? `The quota commission measures ${w.name} again and allows it ${tons(m.quota)} a year.` : `The quota commission hears ${w.name} for two hours, and leaves its quota at ${tons(m.quota)} a year. Every other works had asked for more as well.` });
}

/** The syndicates, by the month. Mutates the state. */
export function syndicateMonth(state: RailGameState, news: RailNews[]): void {
  if (!historyOn(state)) return;
  const now = germanNow(state);
  const g = germanyOf(state);
  for (const id of CARTEL_IDS) {
    const spec = CARTELS[id];
    if (now < no(spec.from)) continue;
    const mine = worksOf(state).filter((w) => cartelFor(state, w) === id);
    if (!g.done.includes(`cartel-${id}`)) {
      g.done.push(`cartel-${id}`);
      const wanted = mine.filter((w) => w.building <= 0);
      news.push({
        ...(wanted.length ? { pop: 'syndicate' as const, works: wanted[0]!.id } : {}), kind: 'market',
        text: id === 'coal'
          ? `Nearly a hundred mining companies of the Ruhr sign one contract at Essen. From this month the Rhenish-Westphalian Coal Syndicate sells the coal of all of them, at one price, and each has a quota. Emil Kirdorf of the Gelsenkirchen mine is in the chair.${wanted.length ? ` He would like to have ${wanted.map((w) => w.name).join(' and ')} in it.` : ''}`
          : `The steelmakers have quarreled for thirty years, and now more than two dozen of them sign. The Steelworks Union at Düsseldorf will sell all their rails, sleepers and beams, by quotas. Its banks had to push some of them to the table.${wanted.length ? ` It has a place for ${wanted.map((w) => w.name).join(' and ')}.` : ''}`,
      });
    }
    const c = g.cartels?.[id];
    if (!c) continue;
    for (const k of Object.keys(c.members)) if (!mine.some((w) => String(w.id) === k)) delete c.members[k];
    if (!Object.keys(c.members).length) {
      c.call = callNow(state);
      continue;
    }
    const last = spec.renews.map(no).find((r) => r === now + 1);
    if (last !== undefined) news.push({ kind: 'personal', tab: 'industry', text: `${spec.name}'s contract runs out at the end of the month and is to be renewed. ${mine.filter((w) => c.members[w.id]).map((w) => w.name).join(' and ')} may leave it next month, or stay.` });
    // The office meets each quarter.
    if (state.month % 3 !== 1) continue;
    const call = callNow(state);
    if (Math.abs(call - c.call) < 0.03) continue;
    const down = call < c.call;
    c.call = call;
    news.push({ kind: 'personal', tab: 'industry', text: `${spec.name} calls for ${Math.round(call * 100)} percent of the quotas this quarter. ${down ? 'Trade is slack, and it would sooner sell less than sell for less.' : 'It cannot get enough.'}` });
  }
}
