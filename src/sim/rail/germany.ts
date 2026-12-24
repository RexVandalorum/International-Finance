import { buildPrice } from './prices';
import { BOARD, CROWN, PLAYER } from './control';
import { absorb } from './merger';
import { crownMonth, takeForCrown } from './crown';
import { isGermany } from './era';
import { crownStockMonth, seatCrown, type Guarantee } from './crownStock';
import { coalMonth } from './coalRate';
import { saleMonth, type Sale } from './theSale';
import type { Abroad } from './abroad';
import type { Canal } from './canalBill';
import type { HouseBank } from './greatBanks';
import type { LightRailway } from './lightRailways';
import type { Cartel, CartelId } from './syndicate';
import { boomMonth, type GeneralPaper, type Inquiry } from './boom';
import { unionMonth } from './germanUnion';
import { warsMonth, type GermanWar } from './germanWars';
import './germanParties';
import { coin } from './money';
import { PAR, PAYOUT, worldOf, type RailGameState, type RailNews } from './railGame';
import { GERMAN_FOUNDINGS, GERMAN_MERGERS, GERMAN_OPENINGS, GERMAN_STATE_BUYS, type Opening } from './scenarios/germanCalendar';

// Germany's railroads keep their dates. A company with a concession and a full
// subscription list builds its line, and a king who has voted himself a
// railroad gets it. So each line of history opens when it did, unless the road
// is yours, when it is yours to build. The subscribers of a road on paper have
// signed for their shares and paid a tenth, and pay the rest as the work needs
// it. If you come to run such a road, their calls come to you.

export interface GermanyState {
  /** Money signed for and not yet called, by road. */
  subscribed: Record<string, number>;
  /** Lines of history whose day is past, as road|from|to: opened, or left to you. */
  opened: string[];
  /** Foundings, state purchases and the other dated acts that are done. */
  done: string[];
  /** How far the borders have moved: 0 the old thirty-odd states, 1 after 1866, 2 the Empire (germanBorders.ts). */
  stage?: number;
  /** Interest the Crown of Prussia has promised, by road (crownStock.ts). */
  guarantees: Record<string, Guarantee>;
  /** Railroad tax waiting to be spent on railroad shares. */
  fund: number;
  /** What each road paid in railroad tax last January. */
  taxed: Record<string, number>;
  /** Roads carrying coal at the one-pfennig rate, and the month each began, on the scenario's calendar (coalRate.ts). */
  coal: Record<string, number>;
  /** Shares given to general contractors, by road, and what Lasker wants to know about them (boom.ts). */
  paper?: Record<string, GeneralPaper>;
  inquiry?: Inquiry;
  /** The state's purchase of the private railroads (theSale.ts). */
  sale?: Sale;
  /** The war in hand, or the one now looked for (germanWars.ts). */
  war?: GermanWar;
  /** The coal and steel syndicates your works belong to (syndicate.ts). */
  cartels?: Partial<Record<CartelId, Cartel>>;
  /** The house bank of each road of yours that has one, and the month before which no bank will take up a road again (greatBanks.ts). */
  houses?: Record<string, HouseBank>;
  bankRest?: Record<string, number>;
  /** Your light railways (lightRailways.ts), and the number of the last. */
  light?: LightRailway[];
  nextLight?: number;
  /** Your shares in railroads abroad (abroad.ts). */
  abroad?: Abroad;
  /** The Midland Canal, once the chamber has voted it (canalBill.ts). */
  canal?: Canal;
}

/** The part of a share paid down when it is signed for. */
const PAID_DOWN = 0.1;
/** What a mile of good Prussian railroad costs, in thalers, at the prices of 1844. */
const MILE_COST = 58_000;
/** The part of a new line's cost that comes back as priority bonds, once the subscription is spent. */
const AS_BONDS = 0.6;
const BOND_RATE = 0.045;

const same = (a: { from: string; to: string }, from: string, to: string) => (a.from === from && a.to === to) || (a.from === to && a.to === from);
const key = (o: Opening) => `${o[0]}|${o[1]}|${o[2]}`;

/** The scenario's own calendar, whatever a sandbox has moved it to. */
export const germanNow = (s: Pick<RailGameState, 'year' | 'month' | 'sandbox'>) => (s.year - (s.sandbox?.shift ?? 0)) * 12 + s.month - 1;
const at = (year: number, month: number) => year * 12 + month - 1;

/** Dated history runs only in the scenario's own years, and only when it is asked for. */
export const historyOn = (s: RailGameState) => !s.sandbox || s.sandbox.history !== false;

/**
 * A road on paper: its stock is priced on what its subscribers have signed for, and they have all but the first tenth still to pay.
 * The Exchange dealt in the receipts as if the whole were paid. Mutates the state.
 */
function onPaper(state: RailGameState, g: GermanyState, id: string, stock: number): void {
  const c = state.companies[id]!;
  c.founded = true;
  c.floated = state.market;
  c.invested = stock - c.treasury;
  c.price = PAR;
  c.priceHistory = [PAR];
  g.subscribed[id] = Math.round(stock * (1 - PAID_DOWN));
}

/** The opening books: every private road with no track yet is a road on paper. Mutates the state. */
export function seedGermany(state: RailGameState): void {
  if (!isGermany(state.scenarioId)) return;
  const g = germanyOf(state);
  for (const rr of worldOf(state).scenario.railroads) {
    const c = state.companies[rr.id];
    if (c && !c.crown && !rr.segments.length) onPaper(state, g, rr.id, rr.stock);
    if (historyOn(state)) seatCrown(state, rr.id);
  }
}

export function germanyOf(state: RailGameState): GermanyState {
  return (state.germany ??= { subscribed: {}, opened: [], done: [], guarantees: {}, fund: 0, taxed: {}, coal: {} });
}

/** What the subscribers of a road have still to pay, if it is called. */
export function unpaidShares(state: Pick<RailGameState, 'germany'>, id: string): number {
  return state.germany?.subscribed[id] ?? 0;
}

/** The lines history has still to open for a road, soonest first. */
export function linesToCome(state: RailGameState, id: string): Opening[] {
  if (!isGermany(state.scenarioId) || !historyOn(state)) return [];
  const gone = new Set(state.germany?.opened ?? []);
  return GERMAN_OPENINGS.filter((o) => o[0] === id && !gone.has(key(o)));
}

/** A road that someone else runs and that has this line on its calendar: its own management does not build it twice. */
export function willOpen(state: RailGameState, id: string, from: string, to: string): boolean {
  return linesToCome(state, id).some((o) => (o[1] === from && o[2] === to) || (o[1] === to && o[2] === from));
}

/** A road on paper whose own line is on the calendar. */
export function firstLineToCome(state: RailGameState, id: string): boolean {
  return isGermany(state.scenarioId) && !worldOf(state).network.railroads.get(id)?.segments.length && linesToCome(state, id).length > 0;
}

function found(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  for (const f of GERMAN_FOUNDINGS) {
    if (g.done.includes(f.id) || at(...f.at) > germanNow(state)) continue;
    g.done.push(f.id);
    if (state.companies[f.id]) continue;
    const shares = Math.round(f.stock / PAR);
    const stake = Math.round(shares * f.insiders);
    state.founded.push({ id: f.id, name: f.name, short: f.short, gauge: 'standard', chartered: state.year, control: f.control, stock: f.stock, bonds: 0, insiders: f.insiders, condition: 1, segments: [], blurb: f.blurb, ...(f.crown ? { crown: f.crown } : {}) });
    state.companies[f.id] = {
      shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [], rateIndex: 1, topFlows: [], controller: f.crown ? CROWN : BOARD, stakes: { [f.crown ? CROWN : BOARD]: stake }, ...(f.crown ? { crown: f.crown } : {}),
      condition: 1, maintenance: 'normal', payout: PAYOUT, meetingMonth: ((state.month + 5) % 12) + 1, challenge: false, canvassed: false, treasury: Math.round(f.stock * 0.03),
      bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0,
    };
    if (!f.crown) onPaper(state, g, f.id, f.stock);
    seatCrown(state, f.id);
    news.push({ kind: 'building', railroad: f.id, text: f.news });
  }
}

/** Lines of history open on their dates, on every road but yours. */
function openLines(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  const now = germanNow(state);
  const due = GERMAN_OPENINGS.filter((o) => at(o[4], o[5]) <= now && !g.opened.includes(key(o)));
  if (!due.length) return;
  const { network } = worldOf(state);
  const said = new Map<string, Opening[]>();
  for (const o of due) {
    const [id, from, to, miles] = o;
    g.opened.push(key(o));
    const c = state.companies[id];
    const rr = network.railroads.get(id);
    if (!c || !rr || c.controller === PLAYER || c.receivership > 0 || !network.cities.has(from) || !network.cities.has(to)) continue;
    if (rr.segments.some((s) => same(s, from, to)) || state.built.some((b) => b.railroad === id && same(b, from, to))) continue;
    // A line its own management had begun is this line: what was spent on it goes toward the cost.
    const begun = state.projects.find((p) => p.railroad === id && same(p, from, to));
    if (begun) state.projects = state.projects.filter((p) => p !== begun);
    state.built.push({ railroad: id, from, to, miles, opened: state.year + (state.month - 1) / 12 });
    if (!c.crown) {
      const cost = Math.max(0, Math.round(miles * MILE_COST * buildPrice(state)) - (begun?.spent ?? 0));
      const paid = Math.min(cost, g.subscribed[id] ?? 0);
      if (paid > 0) g.subscribed[id]! -= paid;
      const bonds = Math.round(((cost - paid) * AS_BONDS) / 1000) * 1000;
      c.bonds += bonds;
      c.bondInterest += bonds * BOND_RATE;
      // What the subscribers signed for was in the books already.
      c.invested += cost - paid;
    }
    said.set(id, [...(said.get(id) ?? []), o]);
  }
  for (const [id, list] of said) {
    const rr = network.railroads.get(id)!;
    const name = (c: string) => network.cities.get(c)!.name;
    const miles = list.reduce((n, o) => n + o[3], 0);
    const lines = list.map((o) => `${name(o[1])} to ${name(o[2])}`);
    const where = lines.length > 1 ? `${lines.slice(0, -1).join(', ')} and ${lines.at(-1)}` : lines[0]!;
    news.push({ kind: 'building', railroad: id, text: rr.foreign ? `Trains run through from ${where}.` : `The ${rr.short} opens its line from ${where}, ${miles} miles.` });
  }
}

/** What a German board could borrow for its track, against its share capital. */
const TRACK_DEBT_MOST = 1.6;
const TRACK_RATE = 0.05;

/**
 * Whether a full road that is short of cash can still lay its second track. A
 * state pays for its own, and a company sells priority bonds for the work, as
 * the German boards did. Mutates the state.
 */
export function fundsTrack(state: RailGameState, id: string, cost: number): boolean {
  if (!isGermany(state.scenarioId)) return false;
  const c = state.companies[id]!;
  if (c.crown) return true;
  if (c.bonds + cost > c.shares * PAR * TRACK_DEBT_MOST) return false;
  const face = Math.ceil(cost / 1000) * 1000;
  c.bonds += face;
  c.bondInterest += face * TRACK_RATE;
  c.treasury += face;
  return true;
}

/** The subscribers of a road you run pay their calls as the work needs them. */
function calls(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  for (const [id, left] of Object.entries(g.subscribed)) {
    const c = state.companies[id];
    if (!c || left <= 0 || c.receivership > 0) continue;
    if (c.controller !== PLAYER) {
      // Another man's board calls what it needs to meet its interest while the line is building.
      if (c.treasury >= 0) continue;
      const need = Math.min(left, Math.ceil(-c.treasury / 1000) * 1000);
      c.treasury += need;
      g.subscribed[id] = left - need;
      continue;
    }
    const need = state.projects.filter((p) => p.railroad === id && p.stage === 'building').reduce((t, p) => t + Math.max(0, p.cost - p.spent), 0);
    const call = Math.min(left, Math.ceil(Math.max(0, need - c.treasury) / 1000) * 1000);
    if (call <= 0) continue;
    c.treasury += call;
    c.invested -= call;
    g.subscribed[id] = left - call;
    news.push({ kind: 'building', railroad: id, text: `You call ${coin(call)} from the subscribers of the ${worldOf(state).network.railroads.get(id)?.short ?? id} for the work in hand. ${g.subscribed[id]! > 0 ? `They have ${coin(g.subscribed[id]!)} still to pay.` : 'Their shares are paid in full.'}` });
  }
}

function purchases(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  for (const b of GERMAN_STATE_BUYS) {
    const k = `buy-${b.railroad}`;
    if (g.done.includes(k) || at(...b.at) > germanNow(state)) continue;
    g.done.push(k);
    const c = state.companies[b.railroad];
    if (!c || c.crown) continue;
    const short = worldOf(state).network.railroads.get(b.railroad)?.short ?? b.railroad;
    if (c.controller === PLAYER) {
      news.push({ kind: 'politics', railroad: b.railroad, text: `The government of ${b.crown} would have liked to take up the ${short}, and finds that you do not need its help.` });
      continue;
    }
    delete g.subscribed[b.railroad];
    takeForCrown(state, b.railroad, b.crown, b.price === null ? c.price * 1.05 : (PAR * b.price) / 100 / (c.split ?? 1), news, b.text);
  }
}

/** Roads that took up their neighbors, on their dates. Yours are left alone, and so is a road that has gone another way. Mutates the state. */
function mergers(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  for (const m of GERMAN_MERGERS) {
    const k = `join-${m.target}`;
    if (g.done.includes(k) || at(...m.at) > germanNow(state)) continue;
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

/** Baden gives up its own gauge, one track at a time, in the winter of 1854. */
const BADEN_CHANGES = at(1854, 5);
const BADEN_DONE = at(1855, 4);

function badenGauge(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  const now = germanNow(state);
  if (!state.companies['baden-state']) return;
  if (now >= BADEN_CHANGES && !g.done.includes('baden-notice')) {
    g.done.push('baden-notice');
    news.push({ kind: 'building', railroad: 'baden-state', text: 'Baden gives in. After fourteen years of unloading every car at Heidelberg, the grand duchy begins to relay two hundred miles of broad track to its neighbors\' gauge.' });
  }
  if (now >= BADEN_DONE && !g.done.includes('baden-gauge')) {
    g.done.push('baden-gauge');
    state.gauges = { ...state.gauges, 'baden-state': 'standard' };
    news.push({ kind: 'building', railroad: 'baden-state', text: 'The last broad track in Baden is taken up. A car can run from Hamburg to Basel without being unloaded.' });
  }
}

/** Germany's month. Mutates the state. */
export function germanyMonth(state: RailGameState, news: RailNews[]): void {
  if (!isGermany(state.scenarioId) || state.finished) return;
  const g = germanyOf(state);
  crownMonth(state);
  if (historyOn(state)) {
    found(state, g, news);
    purchases(state, g, news);
    mergers(state, g, news);
    openLines(state, g, news);
    badenGauge(state, g, news);
  }
  unionMonth(state, news);
  crownStockMonth(state, news);
  coalMonth(state, news);
  warsMonth(state, news);
  boomMonth(state, news);
  saleMonth(state, news);
  calls(state, g, news);
}
