import { markPrice, worldOf, type Deal, type RailAction, type RailGameState } from './railGame';
import { exchangeOf, instrument } from './exchange';
import { railShortEquity, railShortValue } from './railShort';
import { borrowerShort, loansOut, RECEIVER_SETTLES } from './lending';
import { isDirectorLoan } from './directorLoans';
import { brokerWorth } from './broker';
import { ownShare, SHELL_BOND_QUOTE, shellWorth } from './shell';
import { companyWorth, monthIndex, stakeWorth, worksDebt, worksOf, worksValue } from './industry';
import { firmAt, firmEntries, firmShortEquity, stakeIn } from './firmMarket';
import { companiesOf, companyOf } from './worksCompany';
import { linesOf, lineWorth } from './shipping';
import { bondQuote } from './wrecking';
import { ITEMS, saleLots, type ItemId } from './personal';
import { backersCapital } from './backgrounds';
import { coin } from './money';
import { lotsOf, lotValue } from './townLots';
import { ABROAD, abroadHeld, abroadIds, abroadSellAt } from './abroad';
import { lightLines, lightSale } from './lightRailways';
import { SCHEMES } from './schemes';
import { cashMonth } from './yearbook';
import { PANIC_LINE } from './bankPanic';
import { HOUSE_LINE } from './familyHouse';
import { frozenWorth } from './warControls';

// The book behind the net worth in the report: what each line of your own
// account stood at as each month closed, item by item, and where your cash
// went month by month. The report sets the start of a period beside its end
// and the cash book beside both, so each line can say what changed it.

/** The lines of your own account, in the order the report prints them. */
export type PartId =
  | 'cash' | 'shares' | 'industrials' | 'exchange' | 'railShorts' | 'bonds' | 'lent' | 'broker' | 'shell' | 'works' | 'shipping' | 'light' | 'abroad' | 'lots' | 'pools' | 'possessions'
  | 'marginLoan' | 'personalLoan' | 'backers';

export const PART_ORDER: PartId[] = ['cash', 'shares', 'industrials', 'exchange', 'railShorts', 'bonds', 'lent', 'broker', 'shell', 'works', 'shipping', 'light', 'abroad', 'lots', 'pools', 'possessions', 'marginLoan', 'personalLoan', 'backers'];

/** One thing held: its worth, and for paper the count and the price. */
export interface WorthItem {
  /** What it is, as the report names it. */
  n: string;
  v: number;
  q?: number;
  p?: number;
}

export interface WorthSnap {
  year: number;
  month: number;
  parts: Partial<Record<PartId, number>>;
  items: Partial<Record<PartId, Record<string, WorthItem>>>;
}

/** Where your cash went in one month, by what moved it. */
export interface CashMonth {
  year: number;
  month: number;
  lines: Record<string, number>;
  /** Who paid you the dividends and coupons among them (yearbook.ts). */
  from?: Record<string, number>;
}

/** Enough months for a yearly report and the one before it. */
const KEEP = 14;

const add = (items: Record<string, WorthItem>, key: string, item: WorthItem) => {
  if (item.v !== 0) items[key] = item;
};
const total = (items: Record<string, WorthItem> | undefined) => Object.values(items ?? {}).reduce((s, x) => s + x.v, 0);

/** Each line of your own account as it stands, item by item. Its parts add up to railNetWorth. */
export function worthSnap(state: RailGameState, names: (railroad: string) => string = (id) => id): WorthSnap {
  const items: WorthSnap['items'] = {};
  const parts: WorthSnap['parts'] = {};
  const put = (id: PartId, value: number, list?: Record<string, WorthItem>) => {
    if (list && Object.keys(list).length) items[id] = list;
    if (value !== 0) parts[id] = value;
  };
  put('cash', state.cash);

  const shares: Record<string, WorthItem> = {};
  for (const [id, n] of Object.entries(state.holdings)) {
    const p = state.companies[id] ? markPrice(state.companies[id]!) : 0;
    if (n > 0) add(shares, id, { n: names(id), v: n * p, q: n, p });
  }
  for (const [id, co] of Object.entries(state.holdingCos ?? {})) {
    if (co.mine > 0) add(shares, `firm:${id}`, { n: worldOf(state).scenario.barons.find((b) => b.id === id)?.firm?.short ?? id, v: co.mine * co.price, q: co.mine, p: co.price });
  }
  put('shares', total(shares), shares);

  // Firms other men run, and shorts in any of them. The ones you run are under the works and the lines.
  const firms: Record<string, WorthItem> = {};
  for (const { key, f, yours } of firmEntries(state)) {
    if (!yours && (f.mine ?? 0) > 0) add(firms, key, { n: f.name, v: stakeIn(state, f), q: f.mine!, p: f.quote?.price ?? 0 });
  }
  for (const [key, s] of Object.entries(state.firmShorts ?? {})) add(firms, `short:${key}`, { n: `${firmAt(state, key)?.f.name ?? key}, sold short`, v: firmShortEquity(state, key), q: s.shares, p: firmAt(state, key)?.f.quote?.price ?? 0 });
  put('industrials', total(firms), firms);

  const x = state.exchange ? exchangeOf(state) : undefined;
  const exchange: Record<string, WorthItem> = {};
  for (const [id, lots] of Object.entries(x?.held ?? {})) {
    const i = instrument(id);
    if (i && lots > 0) add(exchange, id, { n: i.short, v: lots * i.lot * (x!.prices[id] ?? 0), q: lots, p: x!.prices[id] ?? 0 });
  }
  for (const [id, s] of Object.entries(x?.short ?? {})) {
    const i = instrument(id);
    if (i) add(exchange, `short:${id}`, { n: `${i.short}, sold short`, v: s.deposit + s.proceeds - s.lots * i.lot * (x!.prices[id] ?? 0), q: s.lots, p: x!.prices[id] ?? 0 });
  }
  put('exchange', total(exchange), exchange);

  const shorts: Record<string, WorthItem> = {};
  for (const id of Object.keys(state.railShorts ?? {})) add(shorts, id, { n: names(id), v: railShortEquity(state, id), q: state.railShorts![id]!.shares, p: state.companies[id]?.price ?? 0 });
  put('railShorts', total(shorts), shorts);

  const bonds: Record<string, WorthItem> = {};
  for (const [id, h] of Object.entries(state.bondsHeld ?? {})) add(bonds, id, { n: names(id), v: h.face * bondQuote(state, id), q: h.face, p: bondQuote(state, id) });
  put('bonds', total(bonds), bonds);

  const lent: Record<string, WorthItem> = {};
  for (const l of loansOut(state)) add(lent, `note:${l.id}`, { n: `Lent to ${borrowerShort(state, l.kind, l.borrower)}`, v: l.principal * (l.frozen ? RECEIVER_SETTLES : 1) });
  for (const [id, c] of Object.entries(state.companies)) {
    const owed = (c.issues ?? []).filter(isDirectorLoan).reduce((s, i) => s + i.amount, 0);
    if (owed > 0) add(lent, `director:${id}`, { n: `${names(id)}, a director's loan`, v: owed });
  }
  if (frozenWorth(state)) add(lent, 'frozen', { n: 'War bonds that may not be sold', v: frozenWorth(state) });
  put('lent', total(lent), lent);

  const account: Record<string, WorthItem> = {};
  const b = state.broker;
  if (b && !b.frozen) {
    if (b.cash) add(account, 'cash', { n: 'Money on deposit', v: b.cash });
    for (const [id, n] of Object.entries(b.held)) {
      const i = instrument(id);
      const p = exchangeOf(state).prices[id] ?? i?.base ?? 0;
      if (i && n > 0) add(account, id, { n: i.short, v: n * i.lot * p, q: n, p });
    }
  }
  put('broker', brokerWorth(state), account);
  const chest: Record<string, WorthItem> = {};
  const s = state.shell;
  if (s && !s.exposed) {
    const part = ownShare(s);
    if (s.treasury) add(chest, 'treasury', { n: 'Its treasury', v: s.treasury * part });
    for (const [id, n] of Object.entries(s.stock ?? {})) add(chest, `stock:${id}`, { n: `${names(id)} shares`, v: n * (state.companies[id]?.price ?? 0) * part, q: Math.round(n * part), p: state.companies[id]?.price ?? 0 });
    for (const [id, face] of Object.entries(s.bonds ?? {})) add(chest, `bonds:${id}`, { n: `${names(id)} bonds`, v: face * SHELL_BOND_QUOTE * part });
  }
  put('shell', shellWorth(state), chest);

  const works: Record<string, WorthItem> = {};
  for (const w of worksOf(state)) if (!companyOf(state, w)) add(works, String(w.id), { n: w.name, v: worksValue(w) - worksDebt(w) });
  for (const c of companiesOf(state)) add(works, `co:${c.id}`, { n: c.name, v: stakeWorth(c, companyWorth(state, c)) });
  put('works', total(works), works);

  const lines: Record<string, WorthItem> = {};
  const nowIdx = monthIndex(state.year, state.month);
  for (const l of linesOf(state)) add(lines, String(l.id), { n: l.name, v: stakeWorth(l, lineWorth(l, nowIdx)) });
  put('shipping', total(lines), lines);

  const light: Record<string, WorthItem> = {};
  for (const l of lightLines(state)) add(light, String(l.id), { n: `Light railway at ${worldOf(state).network.cities.get(l.city)?.name ?? l.city}`, v: l.building > 0 ? l.yours : lightSale(l) });
  put('light', total(light), light);
  const abroad: Record<string, WorthItem> = {};
  for (const id of abroadIds(state)) {
    const face = abroadHeld(state, id);
    if (face > 0) add(abroad, id, { n: ABROAD[id].name, v: (face * abroadSellAt(state, id)) / 100, q: face, p: abroadSellAt(state, id) / 100 });
  }
  put('abroad', total(abroad), abroad);

  const lots: Record<string, WorthItem> = {};
  for (const h of lotsOf(state)) add(lots, h.city, { n: `Lots at ${worldOf(state).network.cities.get(h.city)?.name ?? h.city}`, v: lotValue(state, h) });
  put('lots', total(lots), lots);

  const pools: Record<string, WorthItem> = {};
  for (const s of state.speculators ?? []) if (s.op?.yourStake) add(pools, String(s.id), { n: `${s.name}'s pool`, v: s.op.yourStake });
  for (const s of state.schemes ?? []) if ((s.kind === 'pool' || s.kind === 'lockup') && s.stake) add(pools, `scheme:${s.id}`, { n: SCHEMES[s.kind].label, v: s.stake });
  put('pools', total(pools), pools);

  const things: Record<string, WorthItem> = {};
  for (const l of saleLots(state)) add(things, l.key, { n: l.label, v: l.value });
  put('possessions', total(things), things);

  put('marginLoan', -(state.marginLoan ?? 0));
  put('personalLoan', -(state.personalLoan ?? 0) - (state.interest?.advance ?? 0) - (state.japan?.house?.debt ?? 0));
  put('backers', -backersCapital(state) - (state.japan?.house?.claim ?? 0));
  return { year: state.year, month: state.month, parts, items };
}

/** Keep the month's book beside the worth history. Call it wherever worthHistory grows. Mutates the state. */
export function keepWorthSnap(state: RailGameState, names?: (railroad: string) => string): void {
  const book = (state.worthBook ??= []);
  book.push(worthSnap(state, names));
  if (book.length > KEEP) book.splice(0, book.length - KEEP);
}

/** The book as it stood n months back, when it goes back that far. */
export function snapBefore(state: Pick<RailGameState, 'worthBook' | 'worthHistory'>, n: number): WorthSnap | undefined {
  const book = state.worthBook ?? [];
  // The book and the history grow together, but the book began later on older games.
  if (book.length < n + 1) return undefined;
  return book.at(-1 - n);
}

/** Put a sum into this month's cash book under what moved it. Mutates the state. */
export function noteCash(state: RailGameState, label: string, amount: number, when: { year: number; month: number } = state): void {
  if (Math.abs(amount) < 0.005) return;
  const m = cashMonth(state, when);
  m.lines[label] = (m.lines[label] ?? 0) + amount;
  if (Math.abs(m.lines[label]) < 0.005) delete m.lines[label];
}

/** Put part of what the British month does to your cash under a line of its own, and take it out of the one the whole month is booked under. Mutates the state. */
export function fileApart(state: RailGameState, label: string, amount: number, from = 'Calls on shares'): void {
  noteCash(state, label, amount);
  noteCash(state, from, -amount);
}

/**
 * A clerk at the month's end: each call puts whatever your cash did since the
 * last call under the label given, so the month's business is booked as it runs.
 */
export function cashClerk(state: RailGameState): (label: string) => void {
  const when = { year: state.year, month: state.month };
  let last = state.cash;
  return (label) => {
    noteCash(state, label, state.cash - last, when);
    last = state.cash;
  };
}

/** What a move of yours is called in the cash book. */
export function actionCashLabel(a: RailAction, names: (railroad: string) => string): string {
  switch (a.type) {
    case 'buy': return `Bought shares in the ${names(a.railroad)}`;
    case 'sell': return `Sold shares in the ${names(a.railroad)}`;
    case 'buyItem': return `Bought ${ITEMS[a.item]?.label.replace(/^(A|An) /, (x) => x.toLowerCase()) ?? 'for the household'}`;
    case 'sellItem': return a.item.startsWith('art:') ? 'Sold a painting' : `Sold ${ITEMS[a.item as ItemId]?.label.replace(/^(A|An) /, (x) => x.toLowerCase()) ?? 'a possession'}`;
    case 'buyPainting': return 'Bought Old Masters';
    case 'trip': return 'A season away';
    case 'tradeAsset': case 'exchangeWeek': case 'datedEvents': return 'Bought and sold on the Exchange';
    case 'strategicReview': return 'Orders filled by your broker';
    case 'placeOrder': case 'cancelOrder': return 'Orders with your broker';
    case 'sellShort': case 'coverShort': case 'shortRail': case 'coverRail': return 'Short sales';
    case 'tradeBonds': case 'retireBonds': case 'buyBondBlock': return 'Bought and sold railroad bonds';
    case 'repayMargin': return 'Paid down your broker\'s loan';
    case 'treaty': case 'signTreaty': case 'seekPower': case 'endPower': case 'answerPower': case 'clearing': return 'Treaties with other companies';
    case 'raceBet': return 'A bet on the race to the North';
    case 'guarantee': return 'The guarantee for Barings';
    case 'tubeActs': return 'The Acts of three tubes';
    case 'takeLine': return 'Lines you are building for other companies';
    case 'advance': return 'An advance on your shares';
    case 'answerCall': return `Paid the call on the ${names(a.railroad)}`;
    case 'committee': return `The committee on the ${names(a.railroad)}`;
    case 'takeLoan': case 'borrowPrivately': return 'Borrowed';
    case 'repayLoan': return 'Repaid your banker';
    case 'buyOutBackers': return 'Bought out your backers';
    case 'lend': case 'lendToRoad': case 'sellDirectorNote': return 'Money lent';
    case 'hireBroker': case 'brokerDeposit': case 'brokerWithdraw': case 'brokerSet': case 'brokerClose': return 'Your account with a broker';
    case 'joinPool': case 'leavePool': case 'joinSpecPool': case 'declinePool': return 'Plungers\' pools';
    case 'found': case 'buyIn': case 'issueStock': case 'resellTreasury': case 'waterStock': case 'printShares': case 'breakCorner': return 'Founding and issuing shares';
    case 'foundWorks': case 'expandWorks': case 'improveWorks': case 'sellWorks': case 'worksLevers': case 'buyRivalWorks': case 'buyLocalWorks': case 'survey': case 'companyPayIn': case 'companyPayout': case 'combineCompanies': return 'Your works';
    case 'buildLight': case 'sellLight': case 'tradeAbroad': case 'concession': case 'allotment': return 'Light railways and shares abroad';
    case 'foundLine': case 'linePayIn': case 'sellLine': case 'orderVessel': case 'sellVessel': case 'lineCalls': case 'lineLevers': case 'lineBonds': case 'retireLineBonds': return 'Your shipping lines';
    case 'firmShares': case 'firmShort': case 'firmCover': case 'firmMove': return 'Shares in industry';
    case 'firmDividend': return a.firm === 'line' ? 'Your shipping lines' : 'Your works';
    case 'buyLots': case 'buyLot': case 'buildHouses': case 'sellLots': case 'sellLot': case 'sellAllLots': return 'Town lots';
    case 'charter': case 'charterSpur': case 'charterRoute': case 'startProject': case 'upgrade': case 'orderWork': case 'shareStation': case 'regauge': case 'fundWork': case 'buildCrossing': return 'Building and charters';
    case 'charity': case 'riceRiot': case 'quakeAnswer': return 'Gifts to charity';
    case 'raidAnswer': return 'Shelters for your people';
    case 'warLetter': case 'warTaking': return 'Mergers and foreclosures';
    case 'bankAnswer': return PANIC_LINE;
    case 'familyHouse': return HOUSE_LINE;
    case 'marry': return 'Your marriage';
    case 'adopt': case 'chooseHeir': return 'Your heir';
    case 'moveHome': return 'Moving house';
    case 'stand': case 'canvass': case 'campaign': case 'boardSlate': case 'backSide': return 'Canvassing and campaigns';
    case 'takeControl': case 'callVote': case 'boardMotion': case 'boardDelegate': case 'meetingCall': case 'adjournMeeting': return 'The boardroom';
    case 'absorb': case 'stayOut': case 'answerMergerOffer': case 'spinOff': case 'foreclosureBid': return 'Mergers and foreclosures';
    case 'lobbyBudget': case 'lobbySpend': case 'lobbyPreset': case 'lobbyTarget': case 'lobbyOrder': case 'hireLobbyist': case 'buyLegislature': case 'seeMan': case 'calm': case 'holdingCharter': case 'worksTrust': case 'federal': case 'bribe': case 'endorseMove': case 'gaugeBill': case 'askBranch': case 'commissionMove': case 'certifyAhead': return 'Lobbying and bribes';
    case 'workOfficial': case 'trustSuit': case 'quashWarrant': case 'payJudgment': case 'refuseJudgment': case 'hireGuards': case 'injunction': case 'decideClaim': return 'Lawyers, judges and claims';
    case 'shellHire': case 'shellFire': case 'shellAllot': case 'shellSell': case 'organizeShell': case 'shellCongress': case 'shellPayout': case 'shellCapital': case 'shellGift': return 'Your construction company';
    case 'startScheme': case 'endScheme': case 'callCorner': case 'tradeBogus': case 'startSqueeze': case 'lockUp': case 'treasuryMan': return 'Schemes on the Street';
    case 'cookBooks': case 'sabotage': case 'breakStrike': case 'enjoinDividend': case 'milkRoad': case 'passCoupon': case 'setWages': return 'The dark arts';
    case 'hireAgent': case 'story': return 'Your press men and detectives';
    case 'rebate': case 'endRebate': case 'freightAsk': case 'freightSign': case 'freightEnd': case 'freightAnswer': case 'evenAsk': case 'evenAnswer': case 'evenLeave': return 'Rebates';
    case 'holdingStock': return 'Holding company shares';
    case 'holdingTender': return `Sold shares in the ${names(a.railroad)}`;
    case 'holdingOutbid': case 'holdingBlock': return 'Bought control of a road';
    case 'payAssessment': return 'Morgan\'s assessments';
    case 'leaseConvicts': return 'Leased convicts';
    case 'coverShortfall': return 'Covering a shortfall';
    default: return 'Other business';
  }
}

// ─── The report's account of each line ───────────────────────────

export const PART_LABEL: Record<PartId, string> = {
  cash: 'Cash',
  shares: 'Shares at the market',
  industrials: 'Shares in industry',
  exchange: 'On the Exchange',
  railShorts: 'Short sales, with your broker',
  bonds: 'Railroad bonds',
  lent: 'Money you have lent',
  broker: 'With your broker',
  shell: 'Your construction company',
  works: 'Your works',
  shipping: 'Your shipping lines',
  light: 'Light railways',
  abroad: 'Railroads abroad',
  lots: 'Town lots',
  pools: 'Pools and schemes',
  possessions: 'Personal assets',
  marginLoan: 'Owed to your broker',
  personalLoan: 'Owed to your banker',
  backers: 'Your backers\' capital',
};

const usd = (x: number) => `$${Math.round(x).toLocaleString('en-US')}`;

/** What a line counts, where its figure is easy to misread. */
const PART_TIP: Partial<Record<PartId, (state: RailGameState) => string | undefined>> = {
  railShorts: (state) => {
    const all = Object.keys(state.railShorts ?? {});
    if (!all.length) return undefined;
    const deposit = all.reduce((s, id) => s + state.railShorts![id]!.deposit, 0);
    const proceeds = all.reduce((s, id) => s + state.railShorts![id]!.proceeds, 0);
    const buyBack = all.reduce((s, id) => s + railShortValue(state, id), 0);
    const gain = proceeds - buyBack;
    return `What you would get back if you bought in today. Your own ${usd(deposit)} put up with the broker, ${gain >= 0 ? 'plus' : 'less'} ${usd(Math.abs(gain))} ${gain >= 0 ? 'gained' : 'lost'} on the sale. Sold for ${usd(proceeds)}, buying back would cost ${usd(buyBack)}.`;
  },
};

/** Trades on your ledger from one month to another, each as year times twelve plus the month. */
export const dealsFrom = (state: Pick<RailGameState, 'ledger'>, from: number, to: number): Deal[] =>
  (state.ledger ?? []).filter((d) => d.year * 12 + d.month >= from && d.year * 12 + d.month <= to);

/** What came in, went out or was marked up or down, and why. */
export interface WorthChange {
  label: string;
  amount: number;
  /** The thing it happened to, by its key in the book. */
  key?: string;
  /** A word more: the count, the prices. */
  detail?: string;
}

export interface WorthLine {
  id: PartId;
  label: string;
  now: number;
  before: number;
  /** What changed the line over the period, largest first: null when the books do not go back that far. */
  changes: WorthChange[] | null;
  /** A word on what the line counts, for its tooltip. */
  tip?: string;
}

/** How each kind of thing comes and goes, in words. */
const VERBS: Partial<Record<PartId, { came: string; went: string; moved: string }>> = {
  shares: { came: 'came into your hands', went: 'went out of your hands', moved: 'at the market' },
  industrials: { came: 'came into your hands', went: 'went out of your hands', moved: 'at the market' },
  exchange: { came: 'taken up', went: 'closed out', moved: 'at the market' },
  railShorts: { came: 'sold short', went: 'bought back', moved: 'at the market' },
  bonds: { came: 'bought', went: 'sold or paid off', moved: 'at the market' },
  lent: { came: 'lent', went: 'repaid', moved: 'more lent, paid down or written down' },
  works: { came: 'founded', went: 'sold or closed', moved: 'valued on its plant and earnings' },
  lots: { came: 'bought', went: 'sold', moved: 'valued again as the town grew' },
  pools: { came: 'put in', went: 'paid out', moved: 'stake changed' },
  possessions: { came: 'bought', went: 'sold or lost', moved: 'valued again' },
};

const price = (p: number) => (p >= 1 ? (Math.round(p * 8) / 8).toString() : p.toFixed(2));

/** For each line of your own account, where it stood n months ago, where it stands, and what moved it. */
export function worthLines(state: RailGameState, n: number, names: (railroad: string) => string = (id) => id, through?: { year: number; month: number }): WorthLine[] {
  const now = worthSnap(state, names);
  const then = snapBefore(state, n);
  const from = then ? then.year * 12 + then.month : Infinity;
  const end = through ? through.year * 12 + through.month : Infinity;
  const deals = dealsFrom(state, from, end);
  const lines: WorthLine[] = [];
  for (const id of PART_ORDER) {
    const v1 = now.parts[id] ?? 0;
    const v0 = then?.parts[id] ?? 0;
    if (Math.abs(v1) < 0.5 && Math.abs(v0) < 0.5) continue;
    const tip = PART_TIP[id]?.(state);
    lines.push({ id, label: PART_LABEL[id], now: v1, before: then ? v0 : v1, changes: then ? changesOf(id, then, now, deals, state, end) : null, ...(tip ? { tip } : {}) });
  }
  return lines;
}

function changesOf(id: PartId, then: WorthSnap, now: WorthSnap, deals: Deal[], state: RailGameState, end: number): WorthChange[] {
  if (id !== 'cash') return partChanges(id, then, now, deals);
  const out: WorthChange[] = [];
  const lines: Record<string, number> = {};
  for (const m of state.cashBook ?? []) {
    if (m.year * 12 + m.month < then.year * 12 + then.month || m.year * 12 + m.month > end) continue;
    for (const [k, a] of Object.entries(m.lines)) lines[k] = (lines[k] ?? 0) + a;
  }
  for (const [label, amount] of Object.entries(lines)) if (Math.abs(amount) >= 0.5) out.push({ label, amount });
  const rest = (now.parts.cash ?? 0) - (then.parts.cash ?? 0) - out.reduce((s, c) => s + c.amount, 0);
  if (Math.abs(rest) >= 1) out.push({ label: 'Not itemized', amount: rest });
  return sorted(out);
}

/** What a line of the account stands at, and each thing under it: a month's book or a year's page. */
export type Standing = Pick<WorthSnap, 'parts' | 'items'>;

/** What changed one line of your account other than the cash between two times, thing by thing, or for one thing alone. */
export function partChanges(id: PartId, then: Standing, now: Standing, deals: Deal[], only?: string): WorthChange[] {
  const v1 = now.parts[id] ?? 0;
  const v0 = then.parts[id] ?? 0;
  const out: WorthChange[] = [];
  const verbs = VERBS[id];
  if (!verbs) {
    const d = only === undefined ? v1 - v0 : (now.items[id]?.[only]?.v ?? 0) - (then.items[id]?.[only]?.v ?? 0);
    if (Math.abs(d) < 0.5) return [];
    const word: Partial<Record<PartId, [string, string]>> = {
      marginLoan: ['Paid down your broker', 'Borrowed more from your broker'],
      personalLoan: ['Paid down your banker', 'Borrowed more from your banker'],
      backers: ['Paid back to your backers', 'Your backers put in more'],
      broker: ['Gains, deposits and coupons', 'Losses, fees and withdrawals'],
      shell: ['The company\'s paper rose, or it bought more', 'The company\'s paper fell, or it sold'],
    };
    const [up, down] = word[id] ?? ['Rose', 'Fell'];
    out.push({ label: d > 0 ? up : down, amount: d });
    return out;
  }
  const a = then.items[id] ?? {};
  const b = now.items[id] ?? {};
  const unit = id === 'shares' || id === 'industrials' || id === 'railShorts' ? 'shares' : 'lots';
  for (const key of only === undefined ? new Set([...Object.keys(a), ...Object.keys(b)]) : [only]) {
    const x0 = a[key];
    const x1 = b[key];
    const name = (x1 ?? x0)?.n ?? '';
    const w0 = x0?.v ?? 0;
    const w1 = x1?.v ?? 0;
    // Trades on the ledger split what you paid or got from what the market did.
    const mine = deals.filter((d) => !d.pool && d.id === key && !d.short && (id === 'shares' ? !d.exchange : id === 'industrials' ? !!d.firm : id === 'exchange' && !!d.exchange));
    let traded = 0;
    let q = x0?.q ?? 0;
    let paid: number | undefined;
    for (const side of ['buy', 'sell'] as const) {
      const ds = mine.filter((d) => d.side === side);
      if (!ds.length) continue;
      const qty = ds.reduce((s, d) => s + d.qty, 0);
      const amt = ds.reduce((s, d) => s + d.amount, 0);
      const k = side === 'buy' ? 1 : -1;
      traded += k * amt;
      q += k * qty;
      if (side === 'buy' && qty > 0) paid = amt / qty / (id === 'exchange' ? (instrument(key)?.lot ?? 1) : 1);
      out.push({ key, label: `${side === 'buy' ? 'Bought' : 'Sold'} ${name}`, amount: k * amt, detail: `${qty.toLocaleString('en-US')} ${qty === 1 ? unit.slice(0, -1) : unit} for ${coin(Math.abs(amt))}` });
    }
    const rest = w1 - w0 - traded;
    if (Math.abs(rest) < 0.5) continue;
    if (!x0 && !mine.length) out.push({ key, label: `${name}, ${verbs.came}`, amount: rest, ...(id === 'possessions' ? { detail: 'at what it would fetch if sold' } : {}) });
    else if (!x1 && !mine.length) out.push({ key, label: `${name}, ${verbs.went}`, amount: rest });
    else {
      // Bought fresh this period: the market's doing runs from the price you paid.
      const p0 = x0?.p ?? (paid !== undefined ? Math.round(paid * 8) / 8 : undefined);
      const p1 = x1?.p;
      const recount = x1?.q !== undefined && Math.abs(x1.q - q) >= 0.5 && (id === 'shares' || id === 'industrials' || id === 'exchange');
      const move = p0 !== undefined && p1 !== undefined ? (Math.abs(p0 - p1) < 1e-9 ? `steady at ${price(p1)}` : `${x0 ? '' : 'bought at '}${price(p0)} to ${price(p1)}`) : '';
      const extra = recount ? `${Math.round(x1!.q! - q).toLocaleString('en-US')} ${unit} by a split, scrip or merger` : '';
      const detail = [move, extra].filter(Boolean).join(', and ');
      out.push({ key, label: `${name}, ${verbs.moved}`, amount: rest, ...(detail ? { detail } : {}) });
    }
  }
  return sorted(out);
}

const sorted = (xs: WorthChange[]) => xs.sort((p, q) => Math.abs(q.amount) - Math.abs(p.amount));
