import type { Network } from './network';
import { JAPANESE_CALENDAR } from './scenarios/japaneseCalendar';
import { inLondon, londonCost, londonMiles } from './underground';
import { buildPrice } from './prices';
import { lineInHand, lineOpened } from './contractLines';
import { BOARD, CROWN, PLAYER } from './control';
import { absorb } from './merger';
import { isGermany, isInterest, isJapan } from './era';
import { BRITISH_CALENDAR } from './scenarios/britishCalendar';
import { GERMAN_CALENDAR } from './scenarios/germanCalendar';
import { openingRate, PAR, PAYOUT, worldOf, type RailGameState, type RailNews } from './railGame';

// Railroads that keep their dates. In Germany, Japan and the Britain of the
// Railway Interest a company builds the lines it built, on the day it opened them,
// unless the road is yours, when they are yours to build. A company history
// has still to see is founded on its date, and one that history merged into
// its neighbor goes the same way. The scenario's calendar says when
// (scenarios/germanCalendar.ts, scenarios/britishCalendar.ts,
// scenarios/japaneseCalendar.ts), and germany.ts, interest.ts and japan.ts say what else happens there.

/** A line of history: the road, from, to, its miles, and the year and month its trains began. */
export type Opening = readonly [road: string, from: string, to: string, miles: number, year: number, month: number];

/** A company founded after the game begins. */
export interface Founding {
  id: string;
  name: string;
  short: string;
  at: readonly [number, number];
  stock: number;
  control: string;
  insiders: number;
  blurb: string;
  news: string;
  gauge?: 'standard' | 'broad';
  /** A state's own road. */
  crown?: string;
  /** The baron whose road it is, if he is in the game by then. */
  baron?: string;
  /** A company to dig under London, which nobody floats once you have dug there. */
  underLondon?: boolean;
}

/** A road that took up a neighbor, on its date. */
export interface DatedMerger {
  buyer: string;
  target: string;
  at: readonly [number, number];
}

/** What a scenario's dated history has done so far: kept in the state under the scenario's own name. */
export interface DatedBooks {
  /** Money signed for and not yet called, by road. */
  subscribed: Record<string, number>;
  /** Lines of history whose day is past, as road|from|to: opened, or left to you. */
  opened: string[];
  /** Foundings and the other dated acts that are done. */
  done: string[];
}

export interface DatedCalendar {
  openings: readonly Opening[];
  foundings: readonly Founding[];
  mergers: readonly DatedMerger[];
  /** What a mile of railroad costs at the prices of the opening year. */
  mileCost: number;
  /** Lines that cost so many times that, by road|from|to. */
  dear?: Readonly<Record<string, number>>;
  /** The part of a share paid down when it is signed for. */
  paidDown: number;
  /** Shares are quoted at what has been paid on them, and every call adds to that. When missing, the market deals in them as if they were paid in full. */
  partPaid?: boolean;
  /** The part of a new line's cost that comes back as bonds once the subscription is spent, and what they pay. */
  asBonds: number;
  bondRate: number;
}

/** The calendar of the scenario in hand, where it has one. */
export const calendarOf = (scenarioId: string): DatedCalendar | null => (isGermany(scenarioId) ? GERMAN_CALENDAR : isInterest(scenarioId) ? BRITISH_CALENDAR : isJapan(scenarioId) ? JAPANESE_CALENDAR : null);
/** What its history has done so far. */
export const datedBooks = (state: Pick<RailGameState, 'germany' | 'interest' | 'japan'>): DatedBooks | undefined => state.germany ?? state.interest ?? state.japan;

const same = (a: { from: string; to: string }, from: string, to: string) => (a.from === from && a.to === to) || (a.from === to && a.to === from);
export const lineKey = (o: Opening) => `${o[0]}|${o[1]}|${o[2]}`;

/** Months since year 0, for a date on a calendar. */
export function monthAt(year: number, month: number): number {
  return year * 12 + month - 1;
}
/** The scenario's own calendar, whatever a sandbox has moved it to. */
export const calendarNow = (s: Pick<RailGameState, 'year' | 'month' | 'sandbox'>) => monthAt(s.year - (s.sandbox?.shift ?? 0), s.month);

/** Dated history runs only in the scenario's own years, and only when it is asked for. */
export const historyOn = (s: RailGameState) => !s.sandbox || s.sandbox.history !== false;

/**
 * A road on paper: its subscribers have signed for the stock and paid the first part of it down. Mutates the state.
 */
export function onPaper(state: RailGameState, id: string, stock: number, part?: number): void {
  const cal = calendarOf(state.scenarioId)!;
  const paid = part ?? cal.paidDown;
  const g = datedBooks(state)!;
  const c = state.companies[id]!;
  c.founded = true;
  c.floated = state.market;
  c.invested = Math.round(cal.partPaid ? stock * paid : stock) - c.treasury;
  c.price = cal.partPaid ? Math.round(PAR * paid * 8) / 8 : PAR;
  c.priceHistory = [c.price];
  g.subscribed[id] = Math.round(stock * (1 - paid));
}

/** The lines history has still to open for a road, soonest first. */
export function linesToCome(state: RailGameState, id: string): Opening[] {
  const cal = calendarOf(state.scenarioId);
  if (!cal || !historyOn(state)) return [];
  const gone = new Set(datedBooks(state)?.opened ?? []);
  return cal.openings.filter((o) => o[0] === id && !gone.has(lineKey(o)));
}

/** A road that someone else runs and that has this line on its calendar: its own management does not build it twice. */
export function willOpen(state: RailGameState, id: string, from: string, to: string): boolean {
  return linesToCome(state, id).some((o) => (o[1] === from && o[2] === to) || (o[1] === to && o[2] === from));
}

/** A road on paper whose own line is on the calendar. */
export function firstLineToCome(state: RailGameState, id: string): boolean {
  return !worldOf(state).network.railroads.get(id)?.segments.length && linesToCome(state, id).length > 0;
}

/** What the subscribers of a road have still to pay, if it is called. */
export function unpaidShares(state: Pick<RailGameState, 'germany' | 'interest' | 'japan'>, id: string): number {
  return datedBooks(state)?.subscribed[id] ?? 0;
}

/** What a board could borrow for its track, against its share capital. */
const TRACK_DEBT_MOST = 1.6;
const TRACK_RATE = 0.05;

/**
 * Whether a full road that is short of cash can still lay its second track. A
 * state pays for its own, and a company sells priority bonds or debentures
 * for the work, as the German and British boards did. Mutates the state.
 */
export function fundsTrack(state: RailGameState, id: string, cost: number): boolean {
  if (!calendarOf(state.scenarioId)) return false;
  const c = state.companies[id]!;
  if (c.crown) return true;
  if (c.bonds + cost > c.shares * PAR * TRACK_DEBT_MOST) return false;
  const face = Math.ceil(cost / 1000) * 1000;
  c.bonds += face;
  c.bondInterest += face * TRACK_RATE;
  c.treasury += face;
  return true;
}

/** Found the companies whose day has come. Mutates the state. */
export function foundCompanies(state: RailGameState, news: RailNews[], then?: (id: string) => void): void {
  const cal = calendarOf(state.scenarioId)!;
  const g = datedBooks(state)!;
  for (const f of cal.foundings) {
    if (g.done.includes(f.id) || monthAt(...f.at) > calendarNow(state)) continue;
    g.done.push(f.id);
    if (state.companies[f.id]) continue;
    // Nobody floats a company to dig under London where you have dug already.
    if (f.underLondon && Object.values(state.companies).some((c, i) => c.controller === PLAYER && worldOf(state).network.railroads.get(Object.keys(state.companies)[i]!)?.segments.some(inLondon))) continue;
    const shares = Math.round(f.stock / PAR);
    const stake = Math.round(shares * f.insiders);
    const baron = f.baron && state.playingAs !== f.baron && worldOf(state).scenario.barons.some((b) => b.id === f.baron) ? f.baron : undefined;
    const holder = f.crown ? CROWN : baron ?? BOARD;
    state.founded.push({ id: f.id, name: f.name, short: f.short, gauge: f.gauge ?? 'standard', chartered: state.year, control: f.control, ...(baron ? { baron } : {}), stock: f.stock, bonds: 0, insiders: f.insiders, condition: 1, segments: [], blurb: f.blurb, ...(f.crown ? { crown: f.crown } : {}) });
    state.companies[f.id] = {
      shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [], rateIndex: openingRate(state), topFlows: [], controller: holder, stakes: { [holder]: stake }, ...(f.crown ? { crown: f.crown } : {}),
      condition: 1, maintenance: 'normal', payout: PAYOUT, meetingMonth: ((state.month + 5) % 12) + 1, challenge: false, canvassed: false, treasury: Math.round(f.stock * 0.03),
      bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0,
    };
    if (!f.crown) onPaper(state, f.id, f.stock);
    then?.(f.id);
    // A game saved before the company was written of finds it already there.
    if (monthAt(...f.at) > calendarNow(state) - 24) news.push({ kind: 'building', railroad: f.id, text: f.news });
  }
}

/** The part of its capital a board keeps in the till when it pays for a line out of its cash. */
const TILL = 0.02;

/**
 * What a line on the calendar costs its company: so much a mile over the country, and by its ground in London.
 * The towns are handed in, since asking for the world while lines are opening would build it again for each.
 */
export function openingCost(state: RailGameState, o: Opening, cities: Network['cities']): number {
  const [, from, to, miles] = o;
  const cal = calendarOf(state.scenarioId)!;
  const [a, b] = [cities.get(from), cities.get(to)];
  const base = a?.inset && b?.inset ? londonCost(from, to, londonMiles(a, b), state.year) : miles * cal.mileCost * (cal.dear?.[lineKey(o)] ?? 1);
  return Math.round(base * buildPrice(state));
}

/** Lines of history open on their dates, on every road but yours, save those that something holds back for now, and those that somebody has had brought forward. Mutates the state. */
export function openLines(state: RailGameState, news: RailNews[], held?: (o: Opening) => boolean, early?: (o: Opening) => number): void {
  const cal = calendarOf(state.scenarioId)!;
  const g = datedBooks(state)!;
  const now = calendarNow(state);
  const due = cal.openings.filter((o) => monthAt(o[4], o[5]) - (early?.(o) ?? 0) <= now && !g.opened.includes(lineKey(o)) && !held?.(o));
  if (!due.length) return;
  const { network } = worldOf(state);
  const said = new Map<string, Opening[]>();
  for (const o of due) {
    const [id, from, to, miles] = o;
    // A contractor of yours who is behind with it keeps the trains waiting.
    const deal = lineInHand(state, lineKey(o));
    if (deal && deal.spent < deal.cost) continue;
    g.opened.push(lineKey(o));
    const c = state.companies[id];
    const rr = network.railroads.get(id);
    if (!c || !rr || (c.controller === PLAYER && !deal) || c.receivership > 0 || !network.cities.has(from) || !network.cities.has(to)) continue;
    if (rr.segments.some((s) => same(s, from, to)) || state.built.some((b) => b.railroad === id && same(b, from, to))) continue;
    // Two companies do not dig under the same London street.
    if (inLondon({ from, to }) && [...network.railroads.values()].some((r) => r.id !== id && r.segments.some((s) => same(s, from, to)))) continue;
    // A line its own management had begun is this line: what was spent on it goes toward the cost.
    const begun = state.projects.find((p) => p.railroad === id && same(p, from, to));
    if (begun) state.projects = state.projects.filter((p) => p !== begun);
    state.built.push({ railroad: id, from, to, miles, opened: state.year + (state.month - 1) / 12 });
    // He found the money, and has been paid in shares.
    if (deal) lineOpened(state, deal, news);
    else if (!c.crown) {
      let cost = Math.max(0, openingCost(state, o, network.cities) - (begun?.spent ?? 0));
      let had = 0;
      if (cal.partPaid) {
        // What the calls have already brought in lies in the till waiting for this.
        had = Math.min(cost, Math.max(0, Math.round(c.treasury - c.shares * PAR * TILL)));
        c.treasury -= had;
        c.invested += had;
        cost -= had;
      }
      // Where a call is a thing holders have to answer, it is made on its day and not here.
      const paid = cal.partPaid ? 0 : Math.min(cost, g.subscribed[id] ?? 0);
      if (paid > 0) g.subscribed[id]! -= paid;
      const bonds = Math.round(((cost - paid) * cal.asBonds) / 1000) * 1000;
      c.bonds += bonds;
      c.bondInterest += bonds * cal.bondRate;
      // Where the shares were dealt in as paid, what the subscribers signed for was in the books already.
      c.invested += cal.partPaid ? cost : cost - paid;
    }
    said.set(id, [...(said.get(id) ?? []), o]);
  }
  for (const [id, list] of said) {
    const rr = network.railroads.get(id)!;
    const name = (c: string) => network.cities.get(c)!.name;
    const miles = list.reduce((n, o) => n + o[3], 0);
    const lines = list.map((o) => `${name(o[1])} to ${name(o[2])}`);
    const where = lines.length > 1 ? `${lines.slice(0, -1).join(', ')} and ${lines.at(-1)}` : lines[0]!;
    news.push({ kind: 'building', railroad: id, text: rr.foreign ? `Trains run through from ${where}.` : `The ${rr.short} opens its line from ${where}, ${miles} ${miles === 1 ? 'mile' : 'miles'}.` });
  }
}

/** Roads that took up their neighbors, on their dates. Yours are left alone, and so is a road that has gone another way. Mutates the state. */
export function datedMergers(state: RailGameState, news: RailNews[]): void {
  const cal = calendarOf(state.scenarioId)!;
  const g = datedBooks(state)!;
  for (const m of cal.mergers) {
    const k = `join-${m.target}`;
    if (g.done.includes(k) || monthAt(...m.at) > calendarNow(state)) continue;
    g.done.push(k);
    const b = state.companies[m.buyer];
    const t = state.companies[m.target];
    if (!b || !t || b.crown || t.crown || b.controller === PLAYER || t.controller === PLAYER || b.receivership > 0 || t.receivership > 0) continue;
    // What its subscribers have still to pay goes with it.
    g.subscribed[m.buyer] = (g.subscribed[m.buyer] ?? 0) + (g.subscribed[m.target] ?? 0);
    delete g.subscribed[m.target];
    absorb(state, m.buyer, m.target, 'shares', news);
  }
}

/** Whether roads of this country are joined only when history joined them, so the barons come only for yours. */
export const mergersOnDates = (state: RailGameState) => !!calendarOf(state.scenarioId) && historyOn(state);
