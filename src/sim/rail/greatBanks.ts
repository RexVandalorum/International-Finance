import { PLAYER } from './control';
import { isGermany } from './era';
import { germanNow, germanyOf } from './germany';
import { coin } from './money';
import { MONTH_NAMES, parOf, worldOf, type RailGameState, type RailNews } from './railGame';

// The great banks. A German of the nineties leaves his shares with his bank,
// and the bank votes them. Five or six houses in Berlin and Cologne so have a
// voice at every general meeting, and send a director to every board. A road
// that takes one of them for its house bank borrows for less, and sleeps
// better before its meeting. In return the bank has its fee and its chair at
// the table, and it wants to see a dividend.

export type HouseId = 'deutsche' | 'disconto' | 'dresdner' | 'handels' | 'schaaffhausen';

/** What a house can do for you beyond lending, by the door it opens. */
export type HouseHelp = 'anatolia' | 'overseas' | 'light' | 'syndicate';

export interface HouseSpec {
  name: string;
  short: string;
  city: string;
  /** Taken off the rate on the road's new bonds. */
  rate: number;
  /** The part of the public's votes its customers leave with it. */
  votes: number;
  /** A year, on the road's shares at par and its bonds. */
  fee: number;
  /** The least dividend it puts up with, a year on par. */
  wants: number;
  helps?: HouseHelp;
  /** Barons who will not work against a customer of the house. */
  friends: readonly string[];
  blurb: string;
}

export const HOUSES: Readonly<Record<HouseId, HouseSpec>> = {
  deutsche: {
    name: 'Deutsche Bank', short: 'Deutsche Bank', city: 'Berlin', rate: 0.0035, votes: 0.3, fee: 0.0012, wants: 0.035, helps: 'anatolia', friends: ['siemens', 'gwinner'],
    blurb: 'Founded in 1870 to take the bills of German trade away from London. It has the Anatolian Railway, and more small savers than any other house.',
  },
  disconto: {
    name: 'Disconto-Gesellschaft', short: 'Disconto', city: 'Berlin', rate: 0.004, votes: 0.35, fee: 0.0018, wants: 0.04, helps: 'overseas', friends: ['adolph', 'kirdorf'],
    blurb: 'The Hansemanns\' bank, the proudest in Berlin and the most costly. It leads the loans of governments, and builds in Venezuela and China.',
  },
  dresdner: {
    name: 'Dresdner Bank', short: 'Dresdner Bank', city: 'Berlin', rate: 0.002, votes: 0.2, fee: 0.0007, wants: 0.02, friends: ['stinnes'],
    blurb: 'Eugen Gutmann\'s bank, which came up from Saxony in 1881. It asks the fewest questions and the smallest fee.',
  },
  handels: {
    name: 'Berliner Handels-Gesellschaft', short: 'Handels-Gesellschaft', city: 'Berlin', rate: 0.003, votes: 0.15, fee: 0.001, wants: 0.03, helps: 'light', friends: ['furstenberg'],
    blurb: 'It has one office, no branches and Carl Fürstenberg. It found the capital for Lenz and Company, who build most of the light railways.',
  },
  schaaffhausen: {
    name: 'A. Schaaffhausen\'scher Bankverein', short: 'Schaaffhausen', city: 'Cologne', rate: 0.0025, votes: 0.25, fee: 0.0011, wants: 0.03, helps: 'syndicate', friends: ['thyssen'],
    blurb: 'The old bank of the Rhine, where the coal and steel men keep their accounts and settle their quarrels.',
  },
};
export const HOUSE_IDS = Object.keys(HOUSES) as HouseId[];

export interface HouseBank {
  id: HouseId;
  since: number;
  /** Half years running with too small a dividend. */
  poor: number;
  /** It has given you up, and votes against you until this month. */
  against?: number;
}

export const HOUSES_FROM = 1890 * 12;
/** Half years of poor dividends it puts up with, and the months it works against you afterward. */
export const PATIENCE = 3;
const GRUDGE = 12;
/** Months before another house will take up a road one has left, or that has left one. */
export const REST = 24;
/** A name this bad in the papers and no bank will be seen with it. */
export const SHUNNED = 60;

/** The house bank of a road, while it stands by it. */
export function houseOfRoad(state: Pick<RailGameState, 'germany'>, id: string): HouseBank | undefined {
  const h = state.germany?.houses?.[id];
  return h && h.against === undefined ? h : undefined;
}

/** Whether a house bank of yours opens a door for you. */
export function bankHelps(state: RailGameState, what: HouseHelp): HouseId | undefined {
  for (const [id, h] of Object.entries(state.germany?.houses ?? {})) if (h.against === undefined && HOUSES[h.id].helps === what && state.companies[id]?.controller === PLAYER) return h.id;
  return undefined;
}

/** Off the rate on a road's new bonds. */
export const houseDiscount = (state: RailGameState, id: string): number => {
  const h = houseOfRoad(state, id);
  return h ? HOUSES[h.id].rate : 0;
};

/** The part of the public's votes a bank casts at a road's meeting, and for whom. */
export function depositVotes(state: Pick<RailGameState, 'germany'>, id: string): { part: number; friendly: boolean } | null {
  const h = state.germany?.houses?.[id];
  return h ? { part: HOUSES[h.id].votes, friendly: h.against === undefined } : null;
}

/** Whether a baron's bank keeps him from buying into this road of yours. */
export function peaceWith(state: RailGameState, baron: string, id: string): boolean {
  const h = houseOfRoad(state, id);
  return !!h && state.companies[id]?.controller === PLAYER && HOUSES[h.id].friends.includes(baron);
}

/** What the bank costs a road in a year. */
export function houseFee(state: RailGameState, id: string, bank: HouseId): number {
  const c = state.companies[id];
  return c ? Math.round(((c.shares * parOf(c) + c.bonds) * HOUSES[bank].fee) / 100) * 100 : 0;
}

export function houseProblem(state: RailGameState, id: string, bank: HouseId | null): string | null {
  const c = state.companies[id];
  if (!isGermany(state.scenarioId) || !c || c.controller !== PLAYER) return 'You do not run this road.';
  if (state.finished) return 'The game is over.';
  const h = houseOfRoad(state, id);
  if (bank === null) return h ? null : 'It has no house bank.';
  if (!HOUSES[bank]) return 'No such bank.';
  if (germanNow(state) < HOUSES_FROM) return 'The banks do not take up railroads in this way yet.';
  if (h?.id === bank) return 'It is the road\'s bank already.';
  if (h) return 'Leave the other bank first.';
  const until = state.germany?.bankRest?.[id];
  if (until !== undefined && germanNow(state) < until) return `No bank will take it up before ${MONTH_NAMES[until % 12]} ${Math.floor(until / 12) + (state.sandbox?.shift ?? 0)}.`;
  if (c.receivership > 0) return 'It is in a receiver\'s hands.';
  if (state.notoriety >= SHUNNED) return 'No bank will be seen with you.';
  const half = c.accounts.at(-1);
  if (half && half.net < 0) return 'The banks want to see a road that earns its interest.';
  return null;
}

/** Take a house bank for a road, or leave the one it has. The caller checks houseProblem. Mutates the state. */
export function setHouse(state: RailGameState, id: string, bank: HouseId | null, news: RailNews[]): void {
  const g = germanyOf(state);
  const short = worldOf(state).network.railroads.get(id)?.short ?? id;
  if (bank === null) {
    const h = g.houses![id]!;
    delete g.houses![id];
    (g.bankRest ??= {})[id] = germanNow(state) + REST;
    news.push({ kind: 'finance', railroad: id, text: `The ${short} parts from the ${HOUSES[h.id].name}. Its director takes his hat from the boardroom, and his customers' shares go back to voting as they please.` });
    return;
  }
  (g.houses ??= {})[id] = { id: bank, since: germanNow(state), poor: 0 };
  if (g.bankRest) delete g.bankRest[id];
  news.push({ kind: 'finance', railroad: id, text: `The ${HOUSES[bank].name} becomes house bank to the ${short}, at ${coin(houseFee(state, id, bank))} a year, and sends a director to its board.` });
}

/** The banks, by the month: fees, dividends looked at each half year, and customers given up. Mutates the state. */
export function housesMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.germany;
  if (!g?.houses) return;
  const now = germanNow(state);
  for (const [id, h] of Object.entries(g.houses)) {
    const c = state.companies[id];
    const spec = HOUSES[h.id];
    const short = worldOf(state).network.railroads.get(id)?.short ?? id;
    if (!c || c.crown || c.controller !== PLAYER || c.receivership > 0 || (h.against !== undefined && now >= h.against)) {
      delete g.houses[id];
      if (c && h.against !== undefined) (g.bankRest ??= {})[id] = now + REST;
      continue;
    }
    if (h.against !== undefined) continue;
    c.treasury -= Math.round(houseFee(state, id, h.id) / 12);
    const drop = (why: string) => {
      h.against = now + GRUDGE;
      news.push({ pop: 'bankLeaves', kind: 'finance', railroad: id, text: `The ${spec.name} gives up the ${short}. ${why} Its customers' shares will vote against you at the next meeting.` });
    };
    if (state.notoriety >= SHUNNED) {
      drop('Its directors read about you at breakfast once too often.');
      continue;
    }
    // The half year's accounts come out in January and July.
    if (state.month % 6 !== 1 || now - h.since < 6) continue;
    const half = c.accounts.at(-1);
    if (!half) continue;
    if ((half.dividend * 2) / parOf(c) >= spec.wants) {
      h.poor = 0;
      continue;
    }
    h.poor += 1;
    if (h.poor >= PATIENCE) drop('It has waited a year and a half for a proper dividend.');
    else news.push({ kind: 'finance', railroad: id, text: `The ${spec.name} is not content with the ${short}'s dividend. Its customers look for ${Math.round(spec.wants * 1000) / 10} percent.${h.poor === PATIENCE - 1 ? ' It will not wait much longer.' : ''}` });
  }
  if (!Object.keys(g.houses).length) delete g.houses;
}
