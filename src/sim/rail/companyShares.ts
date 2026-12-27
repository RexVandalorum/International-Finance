import { corpOpen, headPay, refitHeads, type CorpPost } from './corpOfficers';
import { SEVERANCE, type Executive } from './executives';
import { fx } from './officerTraits';
import { estimateYear, monthIndex, companyWorth, worksDebt, type WorksKind } from './industry';
import { firmAffords, firmAt, firmBidAsk, firmCost, firmFloat, firmKey, firmName, firmProceeds, firmTradeProblem, firmWorth, ISSUE_MOST, noteCost, payDividend, printFirm, settleShort, stockOf, tradeFirm, type Firm, type FirmKind } from './firmMarket';
import { auctionPrice, toCreditors } from './otherFirms';
import { payBaron } from './baronInterests';
import { interestLevel } from './regionMarkets';
import { coin } from './money';
import { buyCost, sellProceeds, worldOf, type RailGameState, type RailNews } from './railGame';
import { estimateLineYear, FLOATING_RATE, logLine, PAYOUTS, vesselCost, type LineKind, type Payout, type VesselClass } from './shipping';
import { companiesOf, companyById, COMPANY_BOOK_MONTHS, HEAD_POSTS, logCompany, otherCosOf, PAR, worksIn, yourPart, type CompanyMonth, type IndustryCo } from './worksCompany';

// The shares of industrial companies and shipping lines, and a company's
// month. A small firm's shares are not on the Exchange. They change hands
// privately: friends and small investors take them a little under what they are
// worth, and want a little over it to part with them. What a share is worth is
// the company's worth over the shares out, so it follows the treasury, the
// plant, the bonds and what the works earn. New money buys shares at that same
// price, so nobody's part is watered unawares. You must keep more than half of
// such a firm, for private investors come in behind the man who runs the
// company, not to fight him for it.
//
// Once a firm is listed on the Exchange (firmMarket.ts) the same deals are done
// there at the market, you may sell as much as you like, and whoever carries
// the yearly meeting runs it (firmControl.ts).

export type { Firm, FirmKind } from './firmMarket';
export { firmWorth } from './firmMarket';

/** What private investors pay for a share against its worth, and what they ask to part with one. */
export const SHARE_BID = 0.92;
export const SHARE_ASK = 1.08;
/** What they pay in a panic, against the usual bid. */
const PANIC_BID = 0.75;
/** Taken off the bid at full notoriety. */
const SHADY_BID = 0.15;
/** Months of accounts investors want to see before they buy. */
export const SHARE_RECORD = 6;
/** The least a share is reckoned at, however poor the company. */
const LEAST = 1;
/** The most others will take of a new company, and the yearly return that brings none and all of them in. */
export const MOST_OUTSIDE = 0.49;
const RETURN_NONE = 0.06;
const RETURN_ALL = 0.14;
/** Months of costs kept in the treasury when a dividend is paid. */
const RESERVE = 1;

/** A firm, yours or another man's. */
export function firmOf(state: Pick<RailGameState, 'industryCos' | 'otherCos' | 'shippingLines' | 'otherLines'>, firm: FirmKind, id: number): Firm | undefined {
  return firmAt(state, firmKey(firm, id))?.f;
}

/** A firm you run. */
export function yourFirm(state: Pick<RailGameState, 'industryCos' | 'otherCos' | 'shippingLines' | 'otherLines'>, firm: FirmKind, id: number): Firm | undefined {
  const e = firmAt(state, firmKey(firm, id));
  return e?.yours ? e.f : undefined;
}

/** What one share stands for. */
export function shareWorth(state: RailGameState, f: Firm): number {
  return Math.max(LEAST, firmWorth(state, f) / Math.max(1, f.shares ?? 1));
}

/** What investors would pay you for a share, and what they would ask. For a listed firm, the dealers' prices on the Exchange. */
export function sharePrices(state: RailGameState, f: Firm): { worth: number; bid: number; ask: number } {
  const worth = shareWorth(state, f);
  if (f.quote) return { worth, ...firmBidAsk(f) };
  const mood = (state.creditCrunch > 0 ? PANIC_BID : 1) * (1 - (state.notoriety / 100) * SHADY_BID);
  const cents = (x: number) => Math.round(x * 100) / 100;
  return { worth: cents(worth), bid: cents(worth * SHARE_BID * mood), ask: cents(worth * SHARE_ASK) };
}

/** The fewest shares that are more than half. */
export const majority = (shares: number): number => Math.floor(shares / 2) + 1;

/** The part of a new company that others will take, 0 to 0.49, by the yearly return they expect of it and your name. */
export function outsideDemand(state: Pick<RailGameState, 'creditCrunch' | 'notoriety'>, yearlyReturn: number): number {
  if (state.creditCrunch > 0) return 0;
  const keen = Math.max(0, Math.min(1, (yearlyReturn - RETURN_NONE) / (RETURN_ALL - RETURN_NONE)));
  return Math.floor(MOST_OUTSIDE * keen * (1 - (state.notoriety / 100) * 0.5) * 100) / 100;
}

/** The part others will take of a new works here. */
export function worksDemand(state: RailGameState, kind: WorksKind, city: string): number {
  const e = estimateYear(state, worldOf(state), kind, city);
  return outsideDemand(state, e.net / Math.max(1, e.cost));
}

/** The part others will take of a new line with this first boat. */
export function lineDemand(state: RailGameState, a: { kind: LineKind; home: string; calls: string[]; cls: VesselClass }): number {
  const cost = vesselCost(state, a.cls);
  const year = estimateLineYear(state, worldOf(state).network, {
    kind: a.kind, home: a.home, calls: a.calls, rates: 'usual', pace: 'usual', pay: 'fair', care: 'ordinary', insured: true, treasury: 0,
    fleet: [{ id: 1, cls: a.cls, name: '', built: monthIndex(state.year, state.month), cost }],
  });
  return outsideDemand(state, year.net / Math.max(1, cost));
}

/** Sell some of yours, sell new ones for the treasury, buy others' for yourself, or have the company buy them in. */
export type ShareDeal = 'sell' | 'issue' | 'buy' | 'retire';
export const SHARE_DEALS: ShareDeal[] = ['sell', 'issue', 'buy', 'retire'];

/** The most shares a deal may cover now. */
export function dealRoom(state: RailGameState, f: Firm, deal: ShareDeal): number {
  const shares = f.shares ?? 0;
  const mine = f.mine ?? 0;
  if (f.quote) {
    const float = firmFloat(f);
    if (deal === 'sell') return mine;
    if (deal === 'issue') return Math.floor(shares * ISSUE_MOST);
    return deal === 'buy' ? firmAffords(state, f, state.cash, float) : firmAffords(state, f, f.treasury, Math.floor(float / 2), (n) => buyCost(stockOf(f), n));
  }
  const { ask } = sharePrices(state, f);
  const most = deal === 'sell' ? mine - majority(shares) : deal === 'issue' ? 2 * mine - 1 - shares
    : Math.min(shares - mine, Math.floor((deal === 'buy' ? state.cash : f.treasury) / ask));
  return Math.max(0, most);
}

export interface ShareQuote {
  shares: number;
  price: number;
  total: number;
  /** The shares out and yours, once it is done. */
  after: { shares: number; mine: number };
}

/** What a deal in shares would come to, or why it cannot be done. */
export function shareQuote(state: RailGameState, firm: FirmKind, id: number, deal: ShareDeal, n: number, margin = false): ShareQuote | string {
  if (state.finished) return 'The game is over.';
  const f = firmOf(state, firm, id);
  if (!f?.shares) return 'It has no shares.';
  const shares = Math.round(n);
  if (f.quote) return listedQuote(state, firm, f, deal, shares, margin);
  if (margin) return 'No broker lends on shares that are not listed.';
  if (!yourFirm(state, firm, id)) return 'Its shares are not dealt in on the Exchange.';
  const mine = f.mine ?? 0;
  const selling = deal === 'sell' || deal === 'issue';
  if (selling) {
    if (f.books.length < SHARE_RECORD) return 'Investors want to see half a year of its accounts first.';
    if (firmWorth(state, f) <= 0) return 'It owes more than it is worth, so no one would buy.';
  } else if (mine >= f.shares) return 'You hold every share.';
  const room = dealRoom(state, f, deal);
  if (room < 1) return selling ? 'You must keep more than half the shares.' : deal === 'buy' ? 'You have not the cash.' : 'Its treasury has not the money.';
  if (!(shares >= 1)) return 'Name a number of shares.';
  if (shares > room) return `No more than ${room.toLocaleString('en-US')} shares.`;
  const { bid, ask } = sharePrices(state, f);
  const price = selling ? bid : ask;
  return {
    shares, price, total: Math.round(shares * price),
    after: { shares: f.shares + (deal === 'issue' ? shares : deal === 'retire' ? -shares : 0), mine: mine + (deal === 'buy' ? shares : deal === 'sell' ? -shares : 0) },
  };
}

/** The same for a listed firm: at the market, with the deal's own effect on the price. */
function listedQuote(state: RailGameState, firm: FirmKind, f: Firm, deal: ShareDeal, shares: number, margin: boolean): ShareQuote | string {
  const mine = f.mine ?? 0;
  const key = firmKey(firm, f.id);
  let total: number;
  if (deal === 'buy' || deal === 'sell') {
    const why = firmTradeProblem(state, key, deal, shares, margin);
    if (why) return why;
    total = deal === 'buy' ? firmCost(state, f, shares) : firmProceeds(state, f, shares);
  } else {
    if (!yourFirm(state, firm, f.id)) return 'Only the men who run it can do that.';
    if (!(shares >= 1)) return 'Name a number of shares.';
    const room = dealRoom(state, f, deal);
    if (room < 1) return deal === 'issue' ? 'It has too few shares.' : firmFloat(f) < 2 ? 'There is next to none in the public\'s hands.' : 'Its treasury has not the money.';
    if (shares > room) return `No more than ${room.toLocaleString('en-US')} shares at one time.`;
    total = deal === 'issue' ? sellProceeds(stockOf(f), shares) : buyCost(stockOf(f), shares);
  }
  return {
    shares, price: total / shares, total: Math.round(total),
    after: { shares: f.shares! + (deal === 'issue' ? shares : deal === 'retire' ? -shares : 0), mine: mine + (deal === 'buy' ? shares : deal === 'sell' ? -shares : 0) },
  };
}

function note(state: RailGameState, f: Firm, text: string): void {
  if ('fleet' in f) logLine(f, state, text);
  else logCompany(f, state, text);
}

const count = (n: number) => `${n.toLocaleString('en-US')} share${n === 1 ? '' : 's'}`;

/** Deal in a firm's shares. Mutates the state; returns false if it cannot be done. */
export function dealShares(state: RailGameState, firm: FirmKind, id: number, deal: ShareDeal, n: number, margin = false): boolean {
  const q = shareQuote(state, firm, id, deal, n, margin);
  if (typeof q === 'string') return false;
  const f = firmOf(state, firm, id)!;
  if (f.quote && (deal === 'buy' || deal === 'sell')) return tradeFirm(state, firmKey(firm, id), deal, q.shares, margin) > 0;
  if (f.quote) printFirm(f, q.shares, deal === 'issue' ? 'sell' : 'buy');
  if (deal === 'sell' || deal === 'buy') noteCost(f, deal === 'buy' ? q.shares : -q.shares, q.total);
  if (deal === 'sell') state.cash += q.total;
  else if (deal === 'buy') state.cash -= q.total;
  else if (deal === 'issue') {
    f.treasury += q.total;
    f.capital += q.total;
  } else f.treasury -= q.total;
  f.shares = q.after.shares;
  f.mine = q.after.mine;
  const at = `at ${coin(q.price, 2)}`;
  note(state, f, deal === 'sell' ? `You sell ${count(q.shares)} ${at}.` : deal === 'buy' ? `You buy ${count(q.shares)} ${at}.` : deal === 'issue' ? `Sells ${count(q.shares)} of new stock ${at}, for ${coin(q.total)}.` : `Buys in ${count(q.shares)} ${at}, for ${coin(q.total)}.`);
  return true;
}

/** The new shares you would get for a sum paid in: at par while every share is yours, else at what a share is worth, or fetches where it fetches more. */
export function sharesFor(state: RailGameState, f: Firm, amount: number): number {
  return Math.max(1, Math.round(amount / (yourPart(f) >= 1 ? PAR : Math.max(f.quote?.price ?? 0, shareWorth(state, f)))));
}

export function payInProblem(state: RailGameState, firm: FirmKind, id: number, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  if (!yourFirm(state, firm, id)) return 'No such company.';
  if (!(Math.round(amount) >= 1)) return 'Name a sum.';
  return Math.round(amount) > state.cash ? 'You have not the cash.' : null;
}

/** Pay your own money into the treasury, for new shares. Mutates the state. */
export function payInto(state: RailGameState, firm: FirmKind, id: number, amount: number): boolean {
  if (payInProblem(state, firm, id, amount)) return false;
  const f = firmOf(state, firm, id)!;
  const sum = Math.round(amount);
  const n = f.shares ? sharesFor(state, f, sum) : 0;
  state.cash -= sum;
  f.treasury += sum;
  f.capital += sum;
  if (f.shares) {
    noteCost(f, n, sum);
    f.shares += n;
    f.mine = (f.mine ?? 0) + n;
  }
  note(state, f, `You pay in ${coin(sum)}${n ? ` for ${count(n)}` : ''}.`);
  return true;
}

/** Pay a dividend now, out of the treasury, besides the half-yearly one. Mutates the state. */
export function extraDividend(state: RailGameState, firm: FirmKind, id: number, amount: number): boolean {
  const f = yourFirm(state, firm, id);
  const sum = Math.round(amount);
  if (state.finished || !f?.shares || sum < 1 || sum > f.treasury) return false;
  const { mine, others } = payDividend(state, firm, f, sum);
  const book = f.books.at(-1);
  if (book) {
    book.dividend = (book.dividend ?? 0) + mine;
    if (others) book.others = (book.others ?? 0) + others;
  }
  note(state, f, `Pays an extra dividend of ${coin(sum)}, ${coin(sum / f.shares, 2)} a share.`);
  return true;
}

export function setCompanyPayout(state: RailGameState, id: number, payout: Payout): boolean {
  const co = companyById(state, id);
  if (!co || !(payout in PAYOUTS)) return false;
  co.payout = payout;
  return true;
}

// ---- One company out of two ----
//
// Two companies joined keep one board. Each top office, the president's, the
// treasurer's and counsel's, goes to one of the two men who held it, and the
// other leaves with severance. Each works keeps its own general manager. The
// company that stays pays one set of heads where there were two, on a scale
// that grows more slowly than its works (corpOfficers.ts), but its president
// spreads himself thinner. The holders of each get new shares for what theirs
// were worth, and the directors sit in proportion to the shares, so joining
// into a company where other men hold a block gives them more of the board.

/** Directors on the board of an industrial company. */
export const BOARD_SEATS = 7;

export interface BoardSeats {
  yours: number;
  /** The men who hold the block, where there is one. */
  block: number;
  /** Elected by the small shareholders. */
  public: number;
}

/** The board's seats, shared out by the shares each side holds. */
export function boardSeats(x: { shares?: number; mine?: number; block?: number }): BoardSeats {
  const shares = Math.max(1, x.shares ?? 1);
  if (!x.shares) return { yours: BOARD_SEATS, block: 0, public: 0 };
  const parts = { yours: x.mine ?? 0, block: x.block ?? 0, public: Math.max(0, shares - (x.mine ?? 0) - (x.block ?? 0)) };
  const keys = ['yours', 'block', 'public'] as const;
  const seats = Object.fromEntries(keys.map((k) => [k, Math.floor((parts[k] / shares) * BOARD_SEATS)])) as unknown as BoardSeats;
  let left = BOARD_SEATS - keys.reduce((s, k) => s + seats[k], 0);
  // The seats left over go to the largest remainders, and to you first on a tie.
  for (const k of [...keys].sort((p, q) => ((parts[q] / shares) * BOARD_SEATS) % 1 - ((parts[p] / shares) * BOARD_SEATS) % 1)) {
    if (left <= 0) break;
    seats[k] += 1;
    left -= 1;
  }
  return seats;
}

export type Keep = 'from' | 'into';
/** Which of the two men keeps each head office when two companies join. Left out, the abler one. */
export type KeepHeads = Partial<Record<CorpPost, Keep>>;

export interface HeadChoice {
  post: CorpPost;
  from?: Executive;
  into?: Executive;
  keep: Keep;
  /** Paid to the one who goes. */
  severance: number;
}

/** What a man is worth in an office, to suggest who should keep it. You keep a post you hold yourself. */
const merit = (e: Executive | undefined): number => (!e ? -1 : e.self ? 9 : e.skill * fx(e, 'revenue') * fx(e, 'running'));

/** Who keeps each head office, and what the other is paid to go. */
export function headChoices(from: IndustryCo, to: IndustryCo, keep: KeepHeads = {}): HeadChoice[] {
  return HEAD_POSTS.map((post) => {
    const [f, t] = [from.officers?.[post], to.officers?.[post]];
    const pick: Keep = f && t ? keep[post] ?? (merit(f) > merit(t) ? 'from' : 'into') : f ? 'from' : 'into';
    const out = f && t ? (pick === 'from' ? t : f) : undefined;
    return { post, ...(f ? { from: f } : {}), ...(t ? { into: t } : {}), keep: pick, severance: out && !out.self ? Math.round(out.salary * SEVERANCE) : 0 };
  });
}

export interface CombineQuote {
  /** New shares the company that stays gives for the other. */
  issue: number;
  after: { shares: number; mine: number; block: number };
  /** Paid to officers the joined company has no room for. */
  severance: number;
  heads: HeadChoice[];
  /** Saved a year on the heads' pay, against the two companies apart, with average men. */
  saving: number;
  /** Open works the president of the joined company will see to. */
  spread: number;
  seats: { before: BoardSeats; after: BoardSeats };
}

/** The block of the company that stays, after joining: the same men's shares in both, where one side has a block. */
function joinedBlock(from: IndustryCo, to: IndustryCo, issue: number): number {
  const theirs = from.block && to.block && from.baron !== to.baron ? 0 : Math.round(((from.block ?? 0) / Math.max(1, from.shares)) * issue);
  return (to.block ?? 0) + theirs;
}

/** What joining one company into another would come to, or why it cannot be done. Each side's holders keep the worth they had. */
export function combineQuote(state: RailGameState, id: number, into: number, keep: KeepHeads = {}): CombineQuote | string {
  const from = companyById(state, id);
  const to = companyById(state, into);
  if (state.finished) return 'The game is over.';
  if (!from || !to || from === to) return 'Choose two of your companies.';
  const [a, b] = [companyWorth(state, from), companyWorth(state, to)];
  if (a <= 0 || b <= 0) return `${a <= 0 ? from.name : to.name} owes more than it is worth.`;
  const issue = Math.max(1, Math.round((a / b) * to.shares));
  const mine = to.mine + Math.round(issue * yourPart(from));
  const shares = to.shares + issue;
  const block = Math.min(joinedBlock(from, to, issue), shares - mine);
  const heads = headChoices(from, to, keep);
  const level = state.costLevel ?? 1;
  const [fw, tw] = [worksIn(state, id), worksIn(state, into)];
  const saving = Math.max(0, Math.round(HEAD_POSTS.length * (headPay(fw, level) + headPay(tw, level) - headPay([...fw, ...tw], level))));
  return {
    issue, after: { shares, mine, block }, heads, saving,
    severance: heads.reduce((s, h) => s + h.severance, 0),
    spread: [...fw, ...tw].filter(corpOpen).length,
    seats: { before: boardSeats(to), after: boardSeats({ shares, mine, block }) },
  };
}

/** Join a company into another: its works, its treasury and its shareholders. Mutates the state. */
export function combineCompanies(state: RailGameState, id: number, into: number, name: string | undefined, news: RailNews[], keep: KeepHeads = {}): boolean {
  const q = combineQuote(state, id, into, keep);
  if (typeof q === 'string') return false;
  const from = companyById(state, id)!;
  const to = companyById(state, into)!;
  // One board: each office to the man chosen for it, the other paid off. The heads' pay is fitted to the joined company.
  const [before, joined] = [headPay(worksIn(state, into)), headPay(worksIn(state, id))];
  const officers: Partial<Record<CorpPost, Executive>> = { ...to.officers };
  for (const h of q.heads) {
    const e = h.keep === 'from' ? h.from : h.into;
    if (e) officers[h.post] = e;
    else delete officers[h.post];
  }
  // A block held against you in either company goes on in the one that stays, where the same men hold it. Others sell theirs.
  if (from.block && to.block && from.baron !== to.baron && from.baron) payBaron(state, from.baron, Math.round(from.block * (from.quote?.price ?? shareWorth(state, from))));
  joinFirms(state, from, to, q.issue, q.after.block);
  for (const h of q.heads) {
    const e = officers[h.post];
    if (!e || e.self) continue;
    refitHeads({ officers: { [h.post]: e } }, e === h.from ? joined : before, headPay(worksIn(state, into)));
  }
  to.officers = officers;
  if (!Object.keys(officers).length) delete to.officers;
  to.treasury -= q.severance;
  const old = to.name;
  if (name?.trim()) to.name = name.trim().slice(0, 48);
  const gone = q.heads.flatMap((h) => (h.from && h.into ? [h.keep === 'from' ? h.into : h.from] : []));
  logCompany(to, state, `${from.name} joins ${old}${to.name !== old ? ` as ${to.name}` : ''}, for ${count(q.issue)} of new stock.${gone.length ? ` ${names(gone.map((e) => e.name))} ${gone.length > 1 ? 'leave' : 'leaves'} the board.` : ''}`);
  news.push({ kind: 'personal', tab: 'industry', text: `${from.name} and ${old} become one company${to.name !== old ? `, ${to.name}` : ''}.` });
  return true;
}

const names = (list: string[]): string => (list.length < 2 ? list[0] ?? '' : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

/**
 * The books of joining one company into another, yours or other men's: its
 * works, its treasury, its holders and its accounts go to the one that stays,
 * and it leaves its list. The officers are the caller's. Mutates the state.
 */
export function joinFirms(state: RailGameState, from: IndustryCo, to: IndustryCo, issue: number, block: number): void {
  const [fromKey, toKey] = [firmKey('company', from.id), firmKey('company', to.id)];
  for (const w of state.industries ?? []) if (w.co === from.id) w.co = to.id;
  for (const r of state.rivalWorks ?? []) if (r.co === from.id) Object.assign(r, { co: to.id, ...(to.owner ? { owner: to.owner } : {}) });
  const mine = (to.mine ?? 0) + Math.round(issue * yourPart(from));
  to.treasury += from.treasury;
  to.capital += from.capital;
  to.paid += from.paid;
  if (from.cost !== undefined || to.cost !== undefined) to.cost = (to.cost ?? 0) + (from.cost ?? 0);
  to.shares += issue;
  to.mine = Math.min(to.shares, mine);
  if (block > 0) {
    to.owner ??= from.owner;
    if (!to.block && from.block && from.baron) to.baron = from.baron;
    to.block = Math.min(block, to.shares - to.mine);
  } else delete to.block;
  // A short in the shares that are gone becomes one in the shares given for them.
  const short = state.firmShorts?.[fromKey];
  if (short) {
    const n = Math.max(1, Math.round((short.shares * issue) / Math.max(1, from.shares)));
    const was = state.firmShorts![toKey];
    state.firmShorts![toKey] = was ? { shares: was.shares + n, proceeds: was.proceeds + short.proceeds, deposit: was.deposit + short.deposit } : { ...short, shares: n };
    delete state.firmShorts![fromKey];
  }
  if (state.orders) state.orders = state.orders.filter((o) => !(o.market === 'firm' && o.asset === fromKey));
  // Their accounts run together from here, month by month.
  const books = new Map<string, CompanyMonth>();
  for (const b of [...to.books, ...from.books]) {
    const k = `${b.year}|${b.month}`;
    const x = books.get(k);
    if (!x) books.set(k, { ...b });
    else for (const f of ['revenue', 'net', 'interest', 'dividend', 'others', 'treasury'] as const) if (b[f]) x[f] = (x[f] ?? 0) + b[f]!;
  }
  to.books = [...books.values()].sort((a, b) => a.year * 12 + a.month - b.year * 12 - b.month).slice(-COMPANY_BOOK_MONTHS);
  if (state.industryCos?.includes(from)) state.industryCos = companiesOf(state).filter((c) => c !== from);
  if (state.otherCos?.includes(from)) state.otherCos = otherCosOf(state).filter((c) => c !== from);
}

/** The new shares one company would give for another, for what each is worth. */
export function joinIssue(state: RailGameState, from: IndustryCo, to: IndustryCo): number | null {
  const [a, b] = [companyWorth(state, from), companyWorth(state, to)];
  return a <= 0 || b <= 0 ? null : Math.max(1, Math.round((a / b) * to.shares));
}

// ---- The month ----

/** What is left of a company's credit in a panic. */
const PANIC_CREDIT = 0.5;

/** How far a company may run on notes before its creditors take its works. In a panic they wait half as long. */
export function companyCredit(state: RailGameState, co: IndustryCo): number {
  const calm = 25_000 + Math.max(0, worksIn(state, co.id).reduce((s, w) => s + w.invested * 0.55 - worksDebt(w), 0)) * 0.4;
  return Math.round(calm * (state.creditCrunch > 0 ? PANIC_CREDIT : 1));
}

/** Each of your companies' month, once its works have had theirs. Mutates the state. */
export function companiesMonth(state: RailGameState, news: RailNews[]): void {
  for (const co of [...companiesOf(state)]) companyMonth(state, co, true, news);
}

/** The month at companies other men run. You hear of the ones you have money in. Mutates the state. */
export function otherCompaniesMonth(state: RailGameState, news: RailNews[]): void {
  for (const co of [...otherCosOf(state)]) companyMonth(state, co, false, news);
}

/** A company's month: interest on its notes, the half-yearly dividend, its books and its creditors. Mutates the state. */
function companyMonth(state: RailGameState, co: IndustryCo, yours: boolean, news: RailNews[]): void {
  const works = worksIn(state, co.id);
  const months = works.map((w) => w.books.at(-1)).filter((b) => b && b.year === state.year && b.month === state.month);
  if (!months.length) return;
  const key = firmKey('company', co.id);
  const book: CompanyMonth = {
    year: state.year, month: state.month, revenue: months.reduce((s, b) => s + b!.revenue, 0), net: months.reduce((s, b) => s + b!.net, 0), treasury: 0,
  };
  if (co.treasury < 0) {
    const due = Math.round((-co.treasury * FLOATING_RATE * interestLevel(state)) / 12);
    book.interest = due;
    book.net -= due;
    co.treasury -= due;
  }
  if (state.month === 6 || state.month === 12) {
    const past = co.books.slice(-5);
    const half = [...past, book].reduce((s, b) => s + b.net, 0);
    const costs = [...past, book].reduce((s, b) => s + b.revenue - b.net, 0) / (past.length + 1);
    const sum = Math.round(Math.max(0, Math.min(half * PAYOUTS[co.payout].share, co.treasury - RESERVE * Math.max(0, costs))) / 100) * 100;
    if (sum > 0) {
      const { mine, others, each: per } = payDividend(state, 'company', co, sum);
      book.dividend = mine;
      if (others) book.others = others;
      const each = `${coin(per, 2)} a share`;
      if (yours) news.push({ kind: 'dividend', tab: 'industry', text: others ? `${co.name} pays a dividend of ${each}, ${coin(mine)} of it to you.` : `${co.name} pays you a dividend of ${coin(mine)}.` });
      else if (mine > 0) news.push({ kind: 'dividend', text: `${firmName(co, true)} pays a dividend of ${each}, ${coin(mine)} of it to you.` });
      logCompany(co, state, `Pays a dividend of ${coin(sum)}, ${each}.`);
    }
  }
  book.treasury = Math.round(co.treasury);
  co.books.push(book);
  if (co.books.length > COMPANY_BOOK_MONTHS) co.books.splice(0, co.books.length - COMPANY_BOOK_MONTHS);

  if (co.treasury >= 0) return;
  const limit = companyCredit(state, co);
  if (-co.treasury > limit) {
    const estate = Math.max(0, works.reduce((s, w) => s + auctionPrice(w) - worksDebt(w), 0) + co.treasury);
    const left = Math.round(estate * yourPart(co));
    if (co.baron) payBaron(state, co.baron, Math.round((estate * (co.block ?? 0)) / Math.max(1, co.shares)));
    const held = (co.mine ?? 0) > 0;
    state.cash += left;
    const over = left > 0 ? `${coin(left)} is left over for you.` : 'Nothing is left over for you.';
    const ask = works.reduce((s, w) => s + auctionPrice(w), 0);
    toCreditors(state, co);
    if (yours) state.industryCos = companiesOf(state).filter((c) => c !== co);
    else state.otherCos = otherCosOf(state).filter((c) => c !== co);
    const whose = co.baron && !yours ? `${co.owner}'s company, ${co.name},` : firmName(co, true);
    news.push({
      kind: 'finance', tab: 'industry',
      text: `${whose} cannot meet its notes, and its creditors take ${works.length === 1 ? 'the works' : 'its works'}. They will sell ${works.length === 1 ? 'it' : 'them'} for ${coin(Math.round(ask / 1000) * 1000)}.${yours || held ? ` ${over}` : ''}`,
    });
    settleShort(state, key, firmName(co), news);
  } else if (yours && -co.treasury > limit * 0.6 && state.month % 3 === 1) {
    news.push({ kind: 'finance', tab: 'industry', text: `${co.name} owes ${coin(-co.treasury)} on its notes. Past ${coin(limit)} its creditors will sell its works, so pay in money, sell bonds or cut its costs.` });
  }
}
