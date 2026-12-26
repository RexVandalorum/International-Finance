import { PLAYER } from './control';
import { calendarNow, historyOn, lineKey, linesToCome, monthAt, openingCost, type Opening } from './datedHistory';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { unpaidEach } from './shareCalls';
import { bookYear, shellActive } from './shell';
import { PAR, worldOf, type RailGameState, type RailNews } from './railGame';
import { fileApart } from './worthBook';

// The contractors' lines. A board with an Act and no money lets the whole of
// its line to a contractor, who finds the money himself and is paid as the
// work goes on in the company's own new shares. Brassey, Peto and Savin made
// half the branch lines of Britain so between 1850 and 1866. Your own
// construction company can do the same. It pays the gangs every month in cash,
// and the board hands it shares at their face, with a tenth kept back until
// the trains run. What the shares fetch is the contractor's affair.

/** A line your company has contracted to build for somebody else's railroad. */
export interface LineContract {
  /** The line, as road|from|to on the calendar. */
  key: string;
  railroad: string;
  from: string;
  to: string;
  miles: number;
  /** What the work costs you, all told, and what you have paid of it. */
  cost: number;
  spent: number;
  /** The shares it earns, and those you have had. */
  shares: number;
  paid: number;
  since: number;
  /** The month the trains are to run. */
  due: number;
  /** Months running you have not paid the gangs. */
  missed: number;
}

export interface ContractBooks {
  /** Lines your construction company is building for other companies. */
  lines?: LineContract[];
  /** Contracts you have finished, and miles in them. */
  linesDone?: number;
}

export interface LineOffer {
  key: string;
  railroad: string;
  from: string;
  to: string;
  miles: number;
  months: number;
  cost: number;
  shares: number;
  /** What the shares would fetch at today's price. */
  worth: number;
}

/** Boards let their lines for shares from here, and nobody will take the shares after May 1866. */
export const LINES_FROM = monthAt(1848, 6);
export const LINES_TO = monthAt(1866, 5);
/** A board looks for its contractor this long before the day, and no later than this. */
const LET_MOST = 30;
const LET_LEAST = 7;
/** The part of the boards that would rather have a contractor find the money than find it themselves. */
const LET_PART = 0.55;
/** The most a board lets go for the money, over what the work costs at the shares' price that day. */
const PREMIUM = 1.22;
/** The most shares a board gives, at their face, for a pound's worth of work, and the least. */
const FACE_MOST = 2.2;
const FACE_LEAST = 1.2;
/** Kept back until the line opens. */
export const RETAINED = 0.1;
/** Months the gangs work without pay before they go home. */
export const PATIENCE = 3;
export const MOST_LINES = 4;
/** A line that would take more than this part of the company again in new shares is not let so. */
const DILUTE_MOST = 1.2;

export const linesInHand = (state: RailGameState): LineContract[] => state.interest?.lines ?? [];

/** What a share of the road is worth when all of it has been paid. */
const fullPrice = (state: RailGameState, id: string): number => state.companies[id]!.price + unpaidEach(state, id);

function offerFor(state: RailGameState, o: Opening): LineOffer | null {
  const [railroad, from, to, miles, year, month] = o;
  const c = state.companies[railroad];
  const { network } = worldOf(state);
  const months = monthAt(year, month) - calendarNow(state);
  if (!c || c.controller === PLAYER || c.crown || c.receivership > 0 || months > LET_MOST || months < LET_LEAST) return null;
  if (!network.cities.has(from) || !network.cities.has(to)) return null;
  const [a, b] = [network.cities.get(from)!, network.cities.get(to)!];
  if ((a.edge || b.edge) && !(a.inset && b.inset)) return null;
  if (hash(`${state.seed}|let|${lineKey(o)}`) > LET_PART) return null;
  const cost = Math.round(openingCost(state, o, network.cities) / 1000) * 1000;
  const price = fullPrice(state, railroad);
  const face = Math.min(FACE_MOST, Math.max(FACE_LEAST, (PREMIUM * PAR) / Math.max(1, price)));
  const shares = Math.round((cost * face) / PAR / 10) * 10;
  if (shares <= 0 || shares > c.shares * DILUTE_MOST) return null;
  return { key: lineKey(o), railroad, from, to, miles, months, cost, shares, worth: Math.round(shares * price) };
}

/** The lines whose boards want a contractor who will find the money, soonest first. */
export function lineOffers(state: RailGameState): LineOffer[] {
  if (!isInterest(state.scenarioId) || !historyOn(state) || !shellActive(state)) return [];
  const now = calendarNow(state);
  if (now < LINES_FROM || now >= LINES_TO) return [];
  const taken = new Set(linesInHand(state).map((l) => l.key));
  return Object.keys(state.companies).flatMap((id) => linesToCome(state, id))
    .filter((o) => !taken.has(lineKey(o))).flatMap((o) => offerFor(state, o) ?? []).sort((a, b) => a.months - b.months);
}

/** What the gangs must be paid this month on one line. */
export function lineBill(state: RailGameState, l: LineContract): number {
  const left = l.cost - l.spent;
  return Math.min(left, Math.ceil(left / Math.max(1, l.due - calendarNow(state))));
}

/** What your company and you could pay out this month between you. */
export const purse = (state: RailGameState): number => Math.max(0, state.shell?.treasury ?? 0) + Math.max(0, state.cash);

export function takeLineProblem(state: RailGameState, key: string): string | null {
  if (!shellActive(state)) return 'You have no construction company.';
  if (linesInHand(state).length >= MOST_LINES) return `Your company has ${MOST_LINES} lines in hand, and no engineer to spare for another.`;
  const o = lineOffers(state).find((x) => x.key === key);
  if (!o) return 'The board has found somebody else.';
  const first = Math.ceil(o.cost / o.months);
  return purse(state) < first * PATIENCE ? `The board wants to see ${coin(first * PATIENCE)}, three months' wages.` : null;
}

/** Sign for a line. The caller checks takeLineProblem. Mutates the state. */
export function takeLine(state: RailGameState, key: string, news: RailNews[]): void {
  const o = lineOffers(state).find((x) => x.key === key)!;
  const now = calendarNow(state);
  (interestOf(state).lines ??= []).push({ key, railroad: o.railroad, from: o.from, to: o.to, miles: o.miles, cost: o.cost, spent: 0, shares: o.shares, paid: 0, since: now, due: now + o.months, missed: 0 });
  news.push({ kind: 'building', railroad: o.railroad, text: `${state.shell!.name} will build the ${short(state, o.railroad)} line from ${town(state, o.from)} to ${town(state, o.to)} for ${o.shares.toLocaleString('en-US')} of its shares. The board has not had to find a penny, and votes you its thanks.` });
}

const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const town = (state: RailGameState, id: string) => worldOf(state).network.cities.get(id)?.name ?? id;

/** The board hands over new shares, fully paid. Mutates the state. */
function handOver(state: RailGameState, l: LineContract, n: number): void {
  const c = state.companies[l.railroad];
  const s = state.shell;
  if (n <= 0 || !c || !s) return;
  const before = unpaidEach(state, l.railroad);
  c.shares += n;
  // Shares with nothing owing on them make the rest worth more, as a call would.
  c.price = Math.max(1, Math.round((c.price + before - unpaidEach(state, l.railroad)) * 8) / 8);
  (s.stock ??= {})[l.railroad] = (s.stock[l.railroad] ?? 0) + n;
  l.paid += n;
  const worth = Math.round(n * c.price);
  const y = bookYear(state, s);
  y.billed += worth;
  y.inPaper += worth;
}

/** Whether a line on the calendar is in a contractor's hands and not finished, so that its day waits for him. */
export const lineInHand = (state: Pick<RailGameState, 'interest'>, key: string): LineContract | undefined => state.interest?.lines?.find((l) => l.key === key);

/** The line is open, and the board pays what it kept back. Mutates the state. */
export function lineOpened(state: RailGameState, l: LineContract, news: RailNews[]): void {
  const g = interestOf(state);
  const c = state.companies[l.railroad]!;
  handOver(state, l, l.shares - l.paid);
  c.invested += l.cost;
  g.lines = g.lines!.filter((x) => x !== l);
  g.linesDone = (g.linesDone ?? 0) + 1;
  news.push({ kind: 'building', railroad: l.railroad, text: `${state.shell?.name ?? 'Your company'} hands over the line from ${town(state, l.from)} to ${town(state, l.to)}. The board gives you the last of your ${l.shares.toLocaleString('en-US')} shares, and a luncheon.` });
}

/** The contract is at an end with the line unbuilt. The board finishes it out of its own pocket. Mutates the state. */
function drop(state: RailGameState, l: LineContract, news: RailNews[], text: string): void {
  const g = interestOf(state);
  g.lines = g.lines!.filter((x) => x !== l);
  const c = state.companies[l.railroad];
  if (c) c.invested += l.spent;
  news.push({ kind: 'building', railroad: l.railroad, text });
}

/** The gangs' month on the lines in hand. Mutates the state. */
export function linesMonth(state: RailGameState, news: RailNews[]): void {
  const s = state.shell;
  for (const l of [...linesInHand(state)]) {
    const c = state.companies[l.railroad];
    const line = `line from ${town(state, l.from)} to ${town(state, l.to)}`;
    if (!s || !c || c.receivership > 0) {
      drop(state, l, news, !s || !c ? `The ${short(state, l.railroad)} is gone, and your contract for the ${line} with it.` : `The ${short(state, l.railroad)} is with a receiver, and your contract for the ${line} is so much paper. You keep the ${l.paid.toLocaleString('en-US')} shares you have had.`);
      continue;
    }
    if (state.interest!.opened.includes(l.key)) {
      // The line was opened some other way, and the board pays up and shuts the book.
      lineOpened(state, l, news);
      continue;
    }
    const bill = lineBill(state, l);
    if (bill <= 0) continue;
    if (purse(state) < bill) {
      l.missed += 1;
      if (l.missed >= PATIENCE) {
        state.notoriety = Math.min(100, state.notoriety + 6);
        drop(state, l, news, `The navvies on the ${line} have gone three months without pay, and have gone home. The ${short(state, l.railroad)} takes the work out of your hands and keeps the shares it owed you.`);
      } else news.push({ kind: 'building', railroad: l.railroad, text: `You cannot find ${coin(bill)} for the men on the ${line}. ${l.missed === 1 ? 'They will wait a month, and drink on credit.' : 'They have broken the windows of the pay office.'}` });
      continue;
    }
    l.missed = 0;
    const own = Math.min(bill, Math.max(0, s.treasury ?? 0));
    s.treasury = (s.treasury ?? 0) - own;
    state.cash -= bill - own;
    fileApart(state, 'Your construction company', own - bill);
    s.capital = (s.capital ?? 0) + bill - own;
    l.spent += bill;
    const y = bookYear(state, s);
    y.work += bill;
    y.paidIn += bill - own;
    const earned = Math.floor(l.shares * (1 - RETAINED) * (l.spent / l.cost));
    handOver(state, l, earned - l.paid);
  }
}

