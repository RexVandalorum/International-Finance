import { brokerWorth, freezeAccount } from './broker';
import { bankHouse, houseMarket, isHouse, type BankHouse, type Fall, type Venture } from './bankHouses';
import { PLAYER } from './control';
import { historyOn } from './datedHistory';
import { couponShare } from './endorsements';
import { inNation, isWorldMap } from './era';
import { hash } from './executives';
import { callRate, marginLoan } from './margin';
import { coin } from './money';
import { departed } from './purse';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { bondQuote, leanOnBonds } from './wrecking';

// The banking houses' books. Each house has its partners' money and its
// depositors', and puts them out on call to brokers, in loans to the barons
// on their shares, in railroad bonds, and sometimes in one great venture that
// cannot be sold in a week. A road that defaults and a baron who is ruined
// land on the houses that lent to him.
//
// A house does not fail for being poor. It fails on the day its depositors
// want more than it can lay hands on. Then its loans are called, shares and
// bonds fall, the houses that had balances with it are short, the other
// depositors come for theirs, and the next weak house is tested. So the great
// failures of history are likely here and not certain. Jay Cooke is down for
// September 1873, but he goes only if he has sunk too much in the Northern
// Pacific, and whether he takes one house with him or six is up to their books.
//
// Everything here is drawn from the seed and the date, so it disturbs no
// other chance in the game.

export interface HouseBook {
  /** In the till. */
  cash: number;
  deposits: number;
  /** Lent on call to brokers and their customers at large. */
  calls: number;
  /** Lent to the barons on their shares, and to you, by who owes it. */
  lent: Record<string, number>;
  /** Railroad bonds it holds, face value by road. */
  paper: Record<string, number>;
  /** Sunk in its venture, at cost. */
  sunk?: number;
  /** It has shut its doors: when, what it will pay on the dollar, and the month it opens them again, if it will. */
  shut?: Fall;
  /** When the Street last talked about it. */
  told?: number;
}

export interface BankBooks {
  houses: Record<string, HouseBook>;
  /** Each road's bonds when the houses last looked, to tell new ones and those paid off. */
  seen: Record<string, number>;
  /** The last run: when, who shut in it, in order, and the part of the country's deposits that was with them. */
  run?: { at: number; shut: string[]; part: number };
  /** How much of the country's lending is gone since a run, 0 to 1, fading as other houses take it up. */
  scarce?: number;
}

/** Of a road's bonds, what the house that sells them keeps on its shelf, and what it is left with of a new issue. */
const SHELF = 0.05;
const UNSOLD = 0.25;
/** No house has more than this part of its assets in railroad bonds when the books open. */
const PAPER_PART = 0.3;
/** What it pays on deposits, and what it costs to run, on its capital, where money earns what it does in New York. */
const PAYS = 0.04;
const RUNNING = 0.05;
/** What it can raise in a week on its call loans and its bonds, when everyone wants money. */
const CALLABLE = 0.45;
const SALABLE = 0.4;
/** No one man is lent more than this part of a house's deposits. What is over he owes to lenders out of town. */
const ONE_MAN = 0.2;
/** For each part of the country's deposits that shuts, the part of the others' that is asked for next. */
export const SPREADS = 1.7;
/** The part of a house's deposits that belongs to other houses. */
const BALANCES = 0.25;
/** Below this, a house's own money against its deposits is talked about. */
const TALKED = 0.07;
/** A venture this big against the deposits is talked about too. */
const DEEP = 0.5;
const TALK_AGAIN = 18;
/** What scarce lending adds to call money at its worst, a year. */
const SCARCE_RATE = 0.05;
/** The assignees sell a venture about so long after the doors shut, for what it is worth then. */
const SALE_MONTHS = 6;
/** A house that can show this part of what it owes is given time, and opens again. */
const GIVEN_TIME = 0.9;
/** How long such a house keeps its doors shut, in months. */
const SHUT_MONTHS = [2, 6] as const;

/** Months in a bold house's appetite, where history is not on its own dates. */
const WILDCAT = 96;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const sum = (r: Record<string, number>) => Object.values(r).reduce((s, x) => s + x, 0);
const monthOf = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** Dates in a house's story hold only while history keeps its own calendar, and in its own country. */
export const onDates = (state: RailGameState): boolean => historyOn(state) && !(state.sandbox?.shift ?? 0) && !isWorldMap(state.scenarioId);

const housesOf = (state: RailGameState) => houseMarket(state.scenarioId).houses;

/** How big the country's banking is against the year the houses' sums are for. */
function levelOf(state: RailGameState, back = 0): number {
  const { base, growth, span } = houseMarket(state.scenarioId);
  return clamp(growth ** (state.year + (state.month - 1 - back) / 12 - base), span[0], span[1]);
}

// ─── What a house has staked itself on ───────────────────────────

/** Where history is not on its own dates, a bold house still finds something to sink its money in, once in eight years at most. */
function wildcat(state: RailGameState, h: BankHouse): Venture | undefined {
  if (!h.broker && !h.ventures) return undefined;
  const turn = Math.floor(monthOf(state) / WILDCAT);
  const roll = (what: string) => hash(`${state.seed}|wildcat|${h.id}|${turn}|${what}`);
  if (roll('go') > 0.4) return undefined;
  const from = turn * WILDCAT + Math.floor(roll('from') * 24);
  const until = from + 24 + Math.floor(roll('long') * 24);
  const names = houseMarket(state.scenarioId).wild;
  return { name: names[Math.floor(roll('name') * names.length)]!, from, until, part: 0.65, play: 0.35, worth: [[from, 0.95], [until - 6, 0.75], [until + 6, 0.35], [(turn + 1) * WILDCAT, 0.3]] };
}

export function ventureOf(state: RailGameState, h: BankHouse): Venture | undefined {
  if (!onDates(state)) return wildcat(state, h);
  // It stays on the books until long after the last money has gone in.
  return h.ventures?.find((v) => monthOf(state) >= v.from);
}

/** How deep this game has it going in: 1 is what history had. */
const depthOf = (state: RailGameState, h: BankHouse, v: Venture) => 1 + v.play * (2 * hash(`${state.seed}|venture|${h.id}|${v.name}`) - 1);

/** What the venture would fetch, today or so many months on, as a part of its cost. */
export function ventureWorth(state: RailGameState, h: BankHouse, ahead = 0): number {
  const v = ventureOf(state, h);
  if (!v) return 1;
  if (v.with) {
    const shut = state.bankBooks?.houses[v.with]?.shut;
    if (shut && !shut.back) return shut.pays;
  }
  const now = monthOf(state) + ahead;
  const least = v.holds !== undefined && !ahead && !state.bankBooks?.houses[h.id]?.shut ? v.holds : 0;
  const next = v.worth.findIndex(([at]) => at > now);
  if (next <= 0) return Math.max(least, v.worth.at(next)![1]);
  const [a, x] = v.worth[next - 1]!;
  const [b, y] = v.worth[next]!;
  return Math.max(least, x + ((y - x) * (now - a)) / (b - a));
}

// ─── Reading the books ───────────────────────────────────────────

const inBusiness = (state: RailGameState, h: BankHouse) => (h.from === undefined || monthOf(state) >= h.from) && (h.until === undefined || monthOf(state) < h.until);
const isOpen = (b: HouseBook | undefined) => !!b && !b.shut;

/** What a house's bonds would fetch at the quotes. */
export const paperWorth = (state: RailGameState, b: HouseBook): number => Object.entries(b.paper).reduce((s, [id, face]) => s + face * bondQuote(state, id), 0);

/** Everything it has, at today's prices. */
export function assetsOf(state: RailGameState, h: BankHouse, b: HouseBook): number {
  return b.cash + b.calls + sum(b.lent) + paperWorth(state, b) + (b.sunk ?? 0) * ventureWorth(state, h);
}

/** What the partners would have left if everyone were paid, against what the depositors have with them. */
export const ownPart = (state: RailGameState, h: BankHouse, b: HouseBook): number => (assetsOf(state, h, b) - b.deposits) / Math.max(1, b.deposits);

/** What it could lay on the counter within a week, against its deposits. */
export function readyPart(state: RailGameState, b: HouseBook): number {
  return (b.cash + b.calls * CALLABLE + paperWorth(state, b) * SALABLE) / Math.max(1, b.deposits);
}

/** How many of its depositors come when there is trouble: more for a house with little of its own behind it. */
const fear = (own: number) => clamp(1.45 - 2.6 * own, 0.45, 1.7);

/** The run a house could meet, as a part of its deposits. The autumn of 1873 asks 0.18 to 0.33. */
export const leftIn = (state: RailGameState, h: BankHouse, b: HouseBook): number => readyPart(state, b) / fear(ownPart(state, h, b));

export type HouseWord = 'Shut' | 'Failed' | 'Weak' | 'Stretched' | 'Fair' | 'Sound';

/** How a house stands, by what it could stand. */
export function standing(state: RailGameState, h: BankHouse, b: HouseBook): { word: HouseWord; bar: number } {
  if (b.shut) return { word: b.shut.back ? 'Shut' : 'Failed', bar: 0 };
  const meets = leftIn(state, h, b);
  return { word: meets < 0.24 ? 'Weak' : meets < 0.36 ? 'Stretched' : meets < 0.55 ? 'Fair' : 'Sound', bar: clamp(meets / 0.9, 0.03, 1) };
}

/** Whether your broker is this house. */
function keepsAccount(state: RailGameState, id: string): boolean {
  const h = bankHouse(id);
  return !!h && !!state.broker && isHouse(h, state.broker.house);
}

/** What is your business with a house: your margin loan, your account, bonds of yours it sells and of your roads it holds. */
export interface Yours { loan: number; account: number; bonds: number; roads: number }

export function yoursWith(state: RailGameState, id: string, books = booksOf(state)): Yours {
  const b = books.houses[id];
  const sold = (road: string) => agentOf(state, road, books) === id || !!state.companies[road]?.issues?.some((i) => i.bank === id);
  return {
    loan: b?.lent[PLAYER] ?? 0,
    account: keepsAccount(state, id) ? Math.max(1, brokerWorth(state)) : 0,
    bonds: Object.entries(state.bondsHeld ?? {}).filter(([road]) => sold(road)).reduce((s, [, x]) => s + x.face, 0),
    roads: Object.entries(b?.paper ?? {}).filter(([road]) => state.companies[road]?.controller === PLAYER).reduce((s, [, face]) => s + face, 0),
  };
}

/** The houses that have lent to a man on his shares, the largest first. */
export function lendersTo(state: RailGameState, who: string): { h: BankHouse; owed: number }[] {
  return openHouses(state).map(({ h, b }) => ({ h, owed: b.lent[who] ?? 0 })).filter((x) => x.owed > 1).sort((a, z) => z.owed - a.owed);
}

/** The road bonds a house holds, the most first, at their face and what they fetch, and whether the road has stopped paying. */
export function paperOf(state: RailGameState, b: HouseBook): { road: string; face: number; worth: number; bad: boolean }[] {
  return Object.entries(b.paper).filter(([id]) => state.companies[id]).map(([road, face]) => ({ road, face, worth: face * bondQuote(state, road), bad: state.companies[road]!.receivership > 0 })).sort((a, z) => z.face - a.face);
}

// ─── Opening the books ───────────────────────────────────────────

function openBook(state: RailGameState, h: BankHouse, paper: Record<string, number>): HouseBook {
  const k = levelOf(state);
  const [own, deposits] = [h.capital * k, h.deposits * k];
  const b: HouseBook = { cash: deposits * h.till, deposits, calls: 0, lent: {}, paper };
  const v = ventureOf(state, h);
  if (v) b.sunk = deposits * sinkBy(state, h, v);
  const worth = paperWorth(state, b);
  const most = (own + deposits) * PAPER_PART;
  if (worth > most) for (const id of Object.keys(paper)) paper[id] = Math.round((paper[id]! * most) / worth);
  b.calls = Math.max(0, own + deposits - b.cash - (b.sunk ?? 0) - paperWorth(state, b));
  return b;
}

/** The part of its deposits that has gone into the venture by now. */
const sinkBy = (state: RailGameState, h: BankHouse, v: Venture) => v.part * depthOf(state, h, v) * clamp((monthOf(state) - v.from) / Math.max(1, v.until - v.from), 0, 1);

/** The houses' books, drawn up from what each is known for where nobody has kept them. */
function drawUp(state: RailGameState): BankBooks {
  const books: BankBooks = { houses: {}, seen: {} };
  const now = monthOf(state);
  const { houses, agents, great, greatFrom, fell: falls } = houseMarket(state.scenarioId);
  const shelves: Record<string, Record<string, number>> = {};
  for (const [id, c] of Object.entries(state.companies)) {
    books.seen[id] = c.bonds;
    if (c.bonds <= 0) continue;
    const agent = agents[id] ?? anyAgent(state, id, books);
    (shelves[agent] ??= {})[id] = Math.round(c.bonds * SHELF);
    // The great banks lend on the bonds of every road, and are left with some.
    if (c.bonds >= greatFrom) for (const bank of great) if (bank !== agent) (shelves[bank] ??= {})[id] = Math.round(c.bonds * 0.008);
  }
  for (const h of houses) {
    if (!inBusiness(state, h)) continue;
    books.houses[h.id] = openBook(state, h, shelves[h.id] ?? {});
    // A game already past the day a house went down in history finds it gone.
    const fell = onDates(state) ? falls[h.id] : undefined;
    if (fell && now > fell.at && (!fell.back || now < fell.back)) Object.assign(books.houses[h.id]!, { calls: 0, paper: {}, shut: { ...fell } });
  }
  return books;
}

const drawn = new WeakMap<object, { at: number; books: BankBooks }>();
/** The books as they stand, kept or drawn up for the look. Changes nothing. */
export function booksOf(state: RailGameState): BankBooks {
  if (state.bankBooks) return state.bankBooks;
  // A month on, the same state wants them drawn up again.
  const had = drawn.get(state);
  if (had?.at === monthOf(state)) return had.books;
  const books = drawUp(state);
  drawn.set(state, { at: monthOf(state), books });
  return books;
}

/** The books, opened if they were not. Mutates the state. */
const keep = (state: RailGameState): BankBooks => (state.bankBooks ??= drawUp(state));

/** Houses in business today, with their books. */
export function openHouses(state: RailGameState, books = booksOf(state)): { h: BankHouse; b: HouseBook }[] {
  return housesOf(state).flatMap((h) => {
    const b = books.houses[h.id];
    return b && isOpen(b) ? [{ h, b }] : [];
  });
}

/** A house that sells bonds, for a road nobody has a claim on. */
function anyAgent(state: RailGameState, road: string, books: BankBooks): string {
  const houses = housesOf(state);
  const list = houses.filter((h) => h.sells && !h.abroad && inBusiness(state, h) && !books.houses[h.id]?.shut);
  return list.length ? list[Math.floor(hash(`${state.seed}|agent|${road}`) * list.length)]!.id : houses[0]!.id;
}

/** The house itself, or the one that has its business since it was wound up. */
function today(state: RailGameState, id: string | undefined): string | undefined {
  const h = id ? bankHouse(id) : undefined;
  return h?.heir && h.until !== undefined && monthOf(state) >= h.until ? h.heir : h?.id;
}

/** The house that has the first claim on a road's bonds. */
const agentFor = (state: RailGameState, road: string) => today(state, houseMarket(state.scenarioId).agents[road]);

/** The house that sells a road's bonds: its own, or another when that has shut. */
export function agentOf(state: RailGameState, road: string, books = booksOf(state)): string {
  const own = agentFor(state, road);
  return own && isOpen(books.houses[own]) ? own : anyAgent(state, road, books);
}

/** Whether a bond house or a broker is shut by its books today, or undefined where it keeps none. */
export function houseShut(state: RailGameState, id: string): HouseBook['shut'] | null | undefined {
  const h = bankHouse(id);
  const b = h && booksOf(state).houses[h.id];
  return b ? b.shut ?? null : undefined;
}

/** What a run on the houses leaves on the price of call money, a year. */
export function scarcePremium(state: RailGameState): number {
  return Math.round((state.bankBooks?.scarce ?? 0) * SCARCE_RATE * 200) / 200;
}

// ─── A house shuts, and the next is tested ───────────────────────

/** Meets what is asked across the counter, or cannot. Mutates the book. */
function meets(state: RailGameState, h: BankHouse, b: HouseBook, press: number): boolean {
  const asked = b.deposits * clamp(press * fear(ownPart(state, h, b)), 0, 0.9);
  if (asked > b.cash + b.calls * CALLABLE + paperWorth(state, b) * SALABLE) return false;
  let short = Math.max(0, asked - b.cash);
  b.cash = Math.max(0, b.cash - asked);
  b.deposits -= asked;
  const called = Math.min(b.calls, short);
  b.calls -= called;
  short -= called;
  if (short > 1) sellPaper(state, b, short);
  return true;
}

/** Sells of its bonds until it has the money, and leans on their price. Mutates the state. */
function sellPaper(state: RailGameState, b: HouseBook, need: number): void {
  const worth = paperWorth(state, b);
  if (worth <= 0) return;
  const part = Math.min(1, need / (worth * 0.95));
  for (const [id, face] of Object.entries(b.paper)) {
    const lot = Math.round(face * part);
    b.cash += lot * bondQuote(state, id) * 0.95;
    b.paper[id] = face - lot;
    leanOnBonds(state, id, -lot);
    if (b.paper[id]! < 1) delete b.paper[id];
  }
}

/** A house shuts its doors. Its loans are called, and the men who owe them must find another lender. Mutates the state. */
function shutDoors(state: RailGameState, h: BankHouse, b: HouseBook): void {
  const now = monthOf(state);
  const partner = h.partner && h.partner !== state.playingAs ? worldOf(state).scenario.barons.find((x) => x.id === h.partner) : undefined;
  let has = b.cash + b.calls * 0.96 + sum(b.lent) + paperWorth(state, b) * 0.9 + (b.sunk ?? 0) * ventureWorth(state, h, SALE_MONTHS) * 0.85;
  if (partner && !departed(state, partner)) {
    // A partner answers for the house with his own money.
    const pays = Math.min(Math.max(0, b.deposits - has), Math.max(0, state.baronCash[partner.id] ?? 0) * 0.3);
    if (pays > 0) state.baronCash[partner.id] = state.baronCash[partner.id]! - pays;
    has += pays;
  }
  // Creditors who can see nearly all of their money give a house time.
  const found = has / Math.max(1, b.deposits);
  const time = !!h.saved || (found >= GIVEN_TIME && !h.ends && !h.unlimited);
  const pays = time || h.unlimited ? 1 : Math.round(clamp(found, 0.15, 0.97) * 100) / 100;
  const [few, many] = SHUT_MONTHS;
  b.shut = { at: now, pays, ...(time ? { back: now + few + Math.floor(hash(`${state.seed}|shut|${h.id}|${now}`) * (many - few + 1)) } : {}) };
  if (keepsAccount(state, h.id)) freezeAccount(state, state.broker!.house, pays, b.shut.back ? b.shut.back - now : 6);
  for (const who of Object.keys(b.lent)) {
    if (who === PLAYER) state.marginPressed = h.id;
    else if (state.baronPurse?.[who]) state.baronPurse[who]!.pressed = h.id;
  }
  // The assignees gather in what is owed. A house that will open again keeps it in the till, and one that will not leaves its bonds to be sold.
  b.cash += b.calls * 0.96 + sum(b.lent);
  b.calls = 0;
  b.lent = {};
  // The bonds it sold are worth less with nobody to stand behind them.
  for (const [road, c] of Object.entries(state.companies)) {
    if (c.bonds <= 0) continue;
    const sold = (c.issues ?? []).filter((i) => i.bank === h.id).reduce((s, i) => s + i.amount, 0) / c.bonds;
    const own = agentFor(state, road) === h.id ? 0.5 : 0;
    const part = Math.min(1, Math.max(sold, own) + (b.paper[road] ?? 0) / c.bonds);
    if (part > 0.02) (state.bondTone ??= {})[road] = clamp((state.bondTone[road] ?? 0) - 0.12 * part * (b.shut.back ? 0.5 : 1), -0.15, 0.15);
  }
}

/** The houses at home, weakest first. */
const atHome = (state: RailGameState, books: BankBooks) => openHouses(state, books).filter(({ h }) => !h.abroad)
  .map((x) => ({ ...x, left: leftIn(state, x.h, x.b) })).sort((a, z) => a.left - z.left);

/**
 * Depositors come for their money: this part of it, more from a house they
 * doubt. The first house named shuts at once; the one to spare stands. Each one that shuts brings down prices, takes its neighbors'
 * balances with it and sends more people to the next counter, until a round
 * goes by with nobody shut. Returns who shut, in order. Mutates the state.
 */
export function runOn(state: RailGameState, press: number, first?: string, spare?: string): string[] {
  const books = keep(state);
  const total = atHome(state, books).reduce((s, x) => s + x.b.deposits, 0);
  const shut: string[] = [];
  let lostAll = 0;
  for (let round = 0; round < 12; round++) {
    let lost = 0;
    for (const { h, b } of atHome(state, books)) {
      const force = round === 0 && h.id === first;
      // A house that history says stood this day is carried through it by the others, whatever its books.
      if (h.id === spare) continue;
      if (!force && meets(state, h, b, press)) continue;
      const had = b.deposits;
      shutDoors(state, h, b);
      shut.push(h.id);
      lost += had;
      // Other houses kept balances there.
      const others = atHome(state, books);
      const size = others.reduce((s, x) => s + x.b.deposits, 0);
      for (const o of others) {
        const hit = (had * BALANCES * (1 - b.shut!.pays) * o.b.deposits) / Math.max(1, size);
        const stuck = (had * BALANCES * b.shut!.pays * o.b.deposits) / Math.max(1, size);
        // What will be paid in time is no use across the counter today.
        o.b.cash -= Math.min(o.b.cash, hit + stuck * 0.5);
        o.b.calls += stuck * 0.5;
      }
    }
    if (!lost) break;
    const part = lost / Math.max(1, total);
    lostAll += part;
    // Its call loans are called in, and the brokers sell for what they can get.
    state.market *= 1 - 0.1 * part;
    if (part > 0.05) state.creditCrunch = Math.max(state.creditCrunch, 1);
    press = SPREADS * part;
  }
  if (shut.length) {
    const now = monthOf(state);
    const same = books.run && books.run.at === now ? books.run : undefined;
    books.run = { at: now, shut: [...(same?.shut ?? []), ...shut], part: Math.min(1, (same?.part ?? 0) + lostAll) };
    books.scarce = clamp((books.scarce ?? 0) + lostAll * 1.5, 0, 1);
  }
  return shut;
}

/** Whether these houses would shut if so much were asked, tried on a copy. */
export function wouldShut(state: RailGameState, press: number): string[] {
  return runOn(structuredClone(state), press);
}

/** A house abroad is asked for its money, or shut outright where history says it went (force). Whether it shut. Mutates the state. */
export function runAbroad(state: RailGameState, id: string, press: number, force = false): boolean {
  const books = keep(state);
  const h = bankHouse(id);
  const b = books.houses[id];
  if (!h || !b || b.shut) return false;
  if (!force && meets(state, h, b, press)) return false;
  shutDoors(state, h, b);
  return true;
}

/** Whether a house shut in the month that is open now. */
export const shutThisMonth = (state: RailGameState, id: string): boolean => state.bankBooks?.houses[id]?.shut?.at === monthOf(state);

/** Names, as a sentence has them. */
export function housesSaid(ids: string[]): string {
  const names = ids.map((id) => bankHouse(id)?.said ?? id);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '';
}

/** What you had with the houses that shut, for the papers' readers in you. */
export function caughtWord(state: RailGameState, ids: string[], was: Record<string, Yours>): string | null {
  const loans = ids.filter((id) => (was[id]?.loan ?? 0) > 0);
  const accounts = ids.filter((id) => (was[id]?.account ?? 0) > 0);
  const back = accounts.length > 0 && !!state.bankBooks?.houses[accounts[0]!]?.shut?.back;
  const bonds = ids.reduce((s, id) => s + (was[id]?.bonds ?? 0), 0);
  const said = [
    loans.length ? `${cap(housesSaid(loans))} had lent you ${coin(loans.reduce((s, id) => s + was[id]!.loan, 0))} on your shares, and it is called. Your next lender will want a full margin at the month's end` : '',
    accounts.length ? `Your account with ${housesSaid(accounts)} ${back ? 'is shut up with it until it opens again' : 'is in the assignees\' hands'}` : '',
    bonds > 0 ? `You hold ${coin(bonds)} of the bonds they sold, and there is nobody now to stand behind the price` : '',
  ].filter(Boolean);
  return said.length ? `${said.join('. ')}.` : null;
}

/** A look at your business with every house, before a run. */
export function yoursWithAll(state: RailGameState): Record<string, Yours> {
  const books = booksOf(state);
  return Object.fromEntries(Object.keys(books.houses).map((id) => [id, yoursWith(state, id, books)]));
}

/** A part of what is owed, as people there say it. */
export function partSaid(state: Pick<RailGameState, 'scenarioId'>, part: number): string {
  const [hundredth, twentieth] = [Math.round(part * 100), Math.round(part * 20)];
  return inNation(state.scenarioId, `${hundredth} cents on the dollar`, `${twentieth} shilling${twentieth === 1 ? '' : 's'} in the pound`, `${hundredth} marks in the hundred`, `${hundredth} sen on the yen`);
}

/** Where the men who deal in money stand about. */
const onTheStreet = (state: RailGameState) => inNation(state.scenarioId, 'on the Street', 'in the City', 'on the Exchange', 'in Kabutocho');

/** What a house will pay and when, in a sentence for the papers. */
export function paysSaid(state: RailGameState, id: string): string {
  const s = state.bankBooks?.houses[id]?.shut;
  if (!s) return '';
  const h = bankHouse(id);
  const name = cap(h?.said ?? id);
  if (s.back) return h?.saved ? `${name} will pay everyone. ${h.saved.replace(/\.$/, '')}` : `${name} is given time by its creditors, and means to pay everyone and open again`;
  return h?.unlimited ? `${name} will pay everyone to the last penny, out of the pockets of its shareholders, and most of them will be ruined by it` : `${name} will pay about ${partSaid(state, s.pays)}`;
}

// ─── The month ───────────────────────────────────────────────────

/** Keep each house's list of borrowers in step with what the barons and you owe, and book what came back and what never will. Mutates the state. */
function lendersMonth(state: RailGameState, books: BankBooks, news: RailNews[]): void {
  const owes: Record<string, number> = {};
  for (const [id, p] of Object.entries(state.baronPurse ?? {})) if (p.loan > 1) owes[id] = p.loan;
  if (marginLoan(state) > 1) owes[PLAYER] = marginLoan(state);
  const open = openHouses(state, books).filter(({ h }) => !h.abroad);
  // What each man had from all of them before any of it is settled.
  const lentTo: Record<string, number> = {};
  for (const { b } of open) for (const [who, had] of Object.entries(b.lent)) lentTo[who] = (lentTo[who] ?? 0) + had;
  for (const { h, b } of open) {
    for (const [who, had] of Object.entries(b.lent)) {
      const all = lentTo[who]!;
      const purse = state.baronPurse?.[who];
      const left = purse?.left;
      const now = left === undefined ? Math.min(had, ((owes[who] ?? 0) * had) / all) : 0;
      // A ruined man's debt is gone. The rest came back when his shares were sold.
      const gone = left === undefined ? 0 : Math.min(had, (left * had) / all);
      b.cash += had - now - gone;
      if (now > 1) b.lent[who] = now;
      else delete b.lent[who];
      if (gone > 10_000) news.push({ kind: 'finance', barons: [], text: `${cap(h.said)} had lent on shares to ${worldOf(state).scenario.barons.find((x) => x.id === who)?.name ?? who}, and will not see about ${coin(Math.round(gone / 1e4) * 1e4)} of it again.` });
    }
  }
  for (const p of Object.values(state.baronPurse ?? {})) delete p.left;
  const { carriers, lead: leads } = houseMarket(state.scenarioId);
  const usual = leads.find((id) => isOpen(books.houses[id])) ?? leads[0]!;
  for (const [who, sumOwed] of Object.entries(owes)) {
    let more = sumOwed - open.reduce((s, x) => s + (x.b.lent[who] ?? 0), 0);
    if (more <= 1) continue;
    const lead = today(state, who === PLAYER ? state.broker?.house : carriers[who]) ?? usual;
    const spare = (b: HouseBook) => Math.max(0, b.cash * 0.5 + b.calls * 0.6);
    const list = [...open].sort((a, z) => Number(z.h.id === lead) - Number(a.h.id === lead) || spare(z.b) - spare(a.b));
    for (const { b } of list) {
      const take = Math.min(more, spare(b), Math.max(0, b.deposits * ONE_MAN - (b.lent[who] ?? 0)));
      if (take < 1) continue;
      // It lends him what it had out on call to others, and the rest from the till.
      const from = Math.min(b.calls, take);
      b.calls -= from;
      b.cash -= take - from;
      b.lent[who] = (b.lent[who] ?? 0) + take;
      more -= take;
      if (more <= 1) break;
    }
  }
}

/** New bonds go on the shelf, paid ones come off it, and roads that are gone are settled. Mutates the state. */
function shelvesMonth(state: RailGameState, books: BankBooks): void {
  const { seen } = books;
  for (const [id, was] of Object.entries(seen)) {
    if (state.companies[id]) continue;
    const buyer = state.merged?.[id];
    const to = buyer && state.companies[buyer] ? buyer : undefined;
    if (to) seen[to] = (seen[to] ?? 0) + was;
    delete seen[id];
    for (const b of Object.values(books.houses)) {
      const face = b.paper[id];
      if (face === undefined) continue;
      delete b.paper[id];
      if (to) b.paper[to] = (b.paper[to] ?? 0) + face;
      else b.cash += face * 0.25;
    }
  }
  const now = monthOf(state);
  const easy = state.creditCrunch <= 0;
  for (const [id, c] of Object.entries(state.companies)) {
    const was = seen[id] ?? 0;
    if (c.bonds < was - 1) {
      const k = Math.max(0, c.bonds) / was;
      for (const b of Object.values(books.houses)) {
        const face = b.paper[id];
        if (!face) continue;
        b.cash += face * (1 - k);
        b.paper[id] = face * k;
      }
    } else if (c.bonds > was + 1_000) {
      const mine = (c.issues ?? []).find((i) => bankHouse(i.bank)?.sells && i.month === state.month && i.year > state.year && i.amount <= (c.bonds - was) * 1.01);
      const agent = mine && isOpen(books.houses[mine.bank]) ? mine.bank : agentOf(state, id, books);
      const b = books.houses[agent];
      if (b) {
        const face = Math.min((c.bonds - was) * UNSOLD, Math.max(0, (b.deposits * PAPER_PART - paperWorth(state, b)) / Math.max(0.3, bondQuote(state, id))));
        if (face > 1) {
          b.paper[id] = (b.paper[id] ?? 0) + face;
          b.cash -= face * bondQuote(state, id);
        }
        b.cash += (c.bonds - was) * 0.01;
      }
    }
    seen[id] = c.bonds;
    // What is over the usual shelf is sold off to the house's customers, in ordinary times.
    if (!easy || c.receivership > 0) continue;
    for (const b of Object.values(books.houses)) {
      const over = (b.paper[id] ?? 0) - c.bonds * SHELF;
      if (b.shut || over <= 1) continue;
      const lot = over * 0.08;
      b.paper[id] = b.paper[id]! - lot;
      b.cash += lot * bondQuote(state, id);
    }
  }
  for (const b of Object.values(books.houses)) {
    for (const [id, face] of Object.entries(b.paper)) if (face < 1) delete b.paper[id];
    // The assignees have a year to sell what they found. What is left by then has gone quietly.
    if (b.shut && !b.shut.back && now - b.shut.at > 12) b.paper = {};
  }
}

/** One house's month: what it earns, who brings money in or takes it out, what it sinks, and what it lends or calls. Mutates the state. */
function houseMonth(state: RailGameState, h: BankHouse, b: HouseBook): void {
  const k = levelOf(state);
  const rate = callRate(state);
  const coupons = Object.entries(b.paper).reduce((s, [id, face]) => {
    const c = state.companies[id];
    return s + (c && c.bonds > 0 ? couponShare(state, id) * face * (c.bondInterest / c.bonds) : 0);
  }, 0);
  b.cash += ((b.calls + sum(b.lent)) * rate + coupons - (b.deposits * PAYS + h.capital * k * RUNNING) * houseMarket(state.scenarioId).money) / 12;

  // Depositors: a sound house in good times draws them, and one they doubt loses them.
  const own = ownPart(state, h, b);
  const trust = clamp(0.8 + own, 0.6, 1.08) * (state.creditCrunch > 0 ? 0.88 : 1) * (0.7 + 0.3 * state.economy);
  const move = (h.deposits * k * trust - b.deposits) * 0.08;
  b.deposits += move;
  b.cash += move;

  // What it means to have in its venture, until the last of the money has gone in. After that it lets go a little when it can.
  const v = ventureOf(state, h);
  // Where history keeps no dates one venture is settled before the next is thought of.
  if (b.sunk && (!v || (!onDates(state) && monthOf(state) % WILDCAT === 0))) {
    b.cash += b.sunk * 0.3;
    delete b.sunk;
  }
  if (v) {
    const now = monthOf(state);
    const had = b.sunk ?? 0;
    if (now < v.until) {
      const more = Math.max(0, h.deposits * k * sinkBy(state, h, v) - had);
      b.sunk = had + more;
      b.cash -= more;
    } else if (had > 0) {
      const sold = had < 20_000 ? had : had * 0.02;
      b.sunk = had - sold;
      b.cash += sold * ventureWorth(state, h);
    }
  }
  if (own > 0.1 && houseMarket(state.scenarioId).fresh) b.cash += h.capital * Math.max(0, k - levelOf(state, 1));
  // Partners take out what they do not need, and leave it in when the house is thin.
  const extra = assetsOf(state, h, b) - b.deposits - h.capital * k;
  if (extra > 0) b.cash -= extra * 0.2;

  // The till: call loans in when it is low, more of them out when it is full.
  const till = b.deposits * h.till;
  if (b.cash < till) {
    const called = Math.min(b.calls * 0.35, till - b.cash);
    b.calls -= called;
    b.cash += called;
    if (b.cash < till * 0.4) sellPaper(state, b, till * 0.6 - b.cash);
  } else if (b.cash > till * 1.1) {
    const out = (b.cash - till * 1.1) * 0.5;
    b.calls += out;
    b.cash -= out;
  }
}

/** The Street begins to ask about a house. Mutates the state. */
function talk(state: RailGameState, h: BankHouse, b: HouseBook, news: RailNews[]): void {
  const now = monthOf(state);
  const own = ownPart(state, h, b);
  const v = ventureOf(state, h);
  const deep = !!v && (b.sunk ?? 0) > b.deposits * DEEP;
  // Once the last of the money has gone in, it is old news.
  if ((own > TALKED && !(deep && (b.told === undefined || now < v!.until))) || (b.told !== undefined && (h.abroad || now - b.told < TALK_AGAIN))) return;
  b.told = now;
  const where = onTheStreet(state);
  const round = 10 ** Math.max(3, Math.floor(Math.log10(Math.max(1, b.sunk ?? 0))) - 1);
  news.push({ kind: 'finance', text: v && (b.sunk ?? 0) > b.deposits * 0.25
    ? `They are asking ${where} how much of its depositors' money ${h.said} has put into ${v.name}. The figure most often heard is ${coin(Math.round(b.sunk! / round) * round)}, and it could not be got out in a hurry.`
    : `They are asking ${where} about ${h.said}. It has lost money this year, and there is not much of its own left behind its deposits.` });
}

/** A house comes to its last day. Its heir has what it was owed, unless it has failed and there is nothing left to have. Mutates the state. */
function windUp(state: RailGameState, books: BankBooks, h: BankHouse, news: RailNews[]): void {
  const b = books.houses[h.id]!;
  delete books.houses[h.id];
  const heir = h.heir ? bankHouse(h.heir) : undefined;
  if (heir && !books.houses[heir.id] && inBusiness(state, heir)) {
    // What the old house had sunk in its venture is written off, and the new one starts with fresh money.
    const next = openBook(state, heir, b.shut ? {} : b.paper);
    next.lent = b.shut ? {} : b.lent;
    next.calls = Math.max(0, next.calls - sum(next.lent));
    books.houses[heir.id] = next;
  }
  if (h.passes && onDates(state)) news.push({ kind: 'finance', text: h.passes });
}

/** The houses' month. Mutates the state. */
export function housesMonth(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  const books = keep(state);
  const now = monthOf(state);
  const houses = housesOf(state);
  for (const h of houses) if (h.until !== undefined && now >= h.until && books.houses[h.id]) windUp(state, books, h, news);
  for (const h of houses) if (!books.houses[h.id] && inBusiness(state, h)) books.houses[h.id] = openBook(state, h, {});
  lendersMonth(state, books, news);
  shelvesMonth(state, books);
  if (books.scarce) {
    books.scarce *= 0.94;
    if (books.scarce < 0.02) delete books.scarce;
  }
  const was = yoursWithAll(state);
  for (const h of houses) {
    const b = books.houses[h.id];
    if (!b) continue;
    if (b.shut) {
      if (b.shut.back === undefined || now < b.shut.back) continue;
      // It opens again smaller, with the friends it has left.
      const own = Math.max(h.capital * levelOf(state) * 0.5, assetsOf(state, h, b) - b.deposits);
      b.deposits *= 0.5;
      b.cash = Math.max(b.deposits * h.till, b.deposits + own - paperWorth(state, b) - (b.sunk ?? 0) * ventureWorth(state, h));
      delete b.shut;
      news.push({ kind: 'finance', text: `${cap(h.said)} ${h.saved ? 'is open under new management' : 'opens its doors again and pays whoever asks'}.` });
      continue;
    }
    houseMonth(state, h, b);
    talk(state, h, b, news);
  }
  // A partner's ruin is his house's, and half of what was his in it goes to his own creditors.
  const ruined = houses.filter((h) => h.partner && isOpen(books.houses[h.id]) && partnerGone(state, h.partner));
  const fell: string[] = [];
  for (const h of ruined) {
    books.houses[h.id]!.cash -= h.capital * levelOf(state) * 0.5;
    fell.push(...runOn(state, 0, h.id));
  }
  // A house that has run through its till is done. One that owes more than it has goes on until it is found out, which comes sooner the worse it is.
  const dry = atHome(state, books).find(({ h, b }) => b.cash < 0 || (b.told !== undefined && b.told < now && hash(`${state.seed}|known|${h.id}|${now}`) < clamp((-0.04 - ownPart(state, h, b)) * 1.5, 0, 0.4)));
  if (dry) fell.push(...runOn(state, 0.02, dry.h.id));
  // For a season after a run they are quick to take fright again.
  if (books.run && now > books.run.at && now - books.run.at <= 3) fell.push(...runOn(state, 0.12 * books.run.part));
  for (const { h, b } of openHouses(state, books)) if (h.abroad && b.cash < 0) b.cash = 0;
  if (fell.length) news.push(shutNews(state, fell, was));
}

/** A partner ruined this month, by his broker or by the calendar. */
function partnerGone(state: RailGameState, id: string): boolean {
  const b = worldOf(state).scenario.barons.find((x) => x.id === id);
  if (!b || state.playingAs === id) return false;
  const p = state.baronPurse?.[id];
  if (p?.ruined !== undefined) return monthOf(state) - p.ruined <= 1;
  return !!b.broke && !p?.stays && onDates(state) && departed(state, b) && monthOf(state) - (b.leaves! * 12 + (b.leavesMonth ?? 8) - 1) <= 1;
}

/** Houses shut in a month with no panic about: who, what they will pay, and what of yours was with them. */
export function shutNews(state: RailGameState, ids: string[], was: Record<string, Yours>): RailNews {
  const first = bankHouse(ids[0]!)!;
  const v = ventureOf(state, first);
  const why = v && (state.bankBooks!.houses[first.id]!.sunk ?? 0) > first.deposits * 0.2 ? ` It had put too much into ${v.name}.` : '';
  const rest = ids.length > 1 ? ` ${cap(housesSaid(ids.slice(1)))} ${ids.length > 2 ? 'go' : 'goes'} with it.` : '';
  const caught = caughtWord(state, ids, was);
  return { ...(caught ? { pop: 'houses' as const } : {}), kind: 'finance', text: `${cap(first.said)} shuts its doors.${why}${rest} ${ids.map((id) => paysSaid(state, id)).join('. ')}.${caught ? ` ${caught}` : ''}` };
}

/** Bonds a failed house left behind, for its assignees to offer: the house and the face it held of this road's. */
export function assigneesHold(state: RailGameState, road: string): { name: string; face: number } | undefined {
  for (const h of housesOf(state)) {
    const b = state.bankBooks?.houses[h.id];
    if (b?.shut && !b.shut.back && (b.paper[road] ?? 0) > 0) return { name: h.name, face: b.paper[road]! };
  }
  return undefined;
}

/** They have been put out to the market. Mutates the state. */
export function assigneesSold(state: RailGameState, road: string): void {
  for (const b of Object.values(state.bankBooks?.houses ?? {})) if (b.shut && !b.shut.back) delete b.paper[road];
}

/** A foreclosure writes a road's bonds down by this share in every house's hands. Mutates the state. */
export function writeDownPaper(state: RailGameState, road: string, k: number): void {
  const books = state.bankBooks;
  if (!books) return;
  for (const b of Object.values(books.houses)) if (b.paper[road]) b.paper[road] = b.paper[road]! * k;
  books.seen[road] = state.companies[road]?.bonds ?? 0;
}

/** A road sold at the courthouse: the houses get their share of the price, in money or, where the bondholders took it, partly in the new bonds. Mutates the state. */
export function paperForeclosed(state: RailGameState, road: string, paid: number, old: number, held: number, out: number): void {
  const books = state.bankBooks;
  if (!books || old <= 0) return;
  for (const b of Object.values(books.houses)) {
    const face = b.paper[road];
    if (!face) continue;
    b.paper[road] = (face * held) / old;
    b.cash += Math.max(0, (face * (paid - held)) / old);
    if (b.paper[road]! < 1) delete b.paper[road];
  }
  books.seen[road] = out;
}
