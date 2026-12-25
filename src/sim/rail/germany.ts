import { PLAYER } from './control';
import { calendarNow, datedMergers, foundCompanies, historyOn, onPaper, openLines, type DatedBooks } from './datedHistory';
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
import { PAR, worldOf, type RailGameState, type RailNews } from './railGame';
import { GERMAN_STATE_BUYS } from './scenarios/germanCalendar';

// Germany's railroads keep their dates. A company with a concession and a full
// subscription list builds its line, and a king who has voted himself a
// railroad gets it. So each line of history opens when it did, unless the road
// is yours, when it is yours to build. The subscribers of a road on paper have
// signed for their shares and paid a tenth, and pay the rest as the work needs
// it. If you come to run such a road, their calls come to you.

export interface GermanyState extends DatedBooks {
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

/** The scenario's own calendar, whatever a sandbox has moved it to. */
export { calendarNow as germanNow, historyOn } from './datedHistory';
const at = (year: number, month: number) => year * 12 + month - 1;

/** The opening books: every private road with no track yet is a road on paper. Mutates the state. */
export function seedGermany(state: RailGameState): void {
  if (!isGermany(state.scenarioId)) return;
  germanyOf(state);
  for (const rr of worldOf(state).scenario.railroads) {
    const c = state.companies[rr.id];
    if (c && !c.crown && !rr.segments.length) onPaper(state, rr.id, rr.stock);
    if (historyOn(state)) seatCrown(state, rr.id);
  }
}

export function germanyOf(state: RailGameState): GermanyState {
  return (state.germany ??= { subscribed: {}, opened: [], done: [], guarantees: {}, fund: 0, taxed: {}, coal: {} });
}

/** The subscribers of a road you run pay their calls as the work needs them. */
export function payCalls(state: RailGameState, g: DatedBooks, news: RailNews[]): void {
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
    if (g.done.includes(k) || at(...b.at) > calendarNow(state)) continue;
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

/** Baden gives up its own gauge, one track at a time, in the winter of 1854. */
const BADEN_CHANGES = at(1854, 5);
const BADEN_DONE = at(1855, 4);

function badenGauge(state: RailGameState, g: GermanyState, news: RailNews[]): void {
  const now = calendarNow(state);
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
    foundCompanies(state, news, (id) => seatCrown(state, id));
    purchases(state, g, news);
    datedMergers(state, news);
    openLines(state, news);
    badenGauge(state, g, news);
  }
  unionMonth(state, news);
  crownStockMonth(state, news);
  coalMonth(state, news);
  warsMonth(state, news);
  boomMonth(state, news);
  saleMonth(state, news);
  payCalls(state, g, news);
}
