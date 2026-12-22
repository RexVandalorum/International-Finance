import { journalFor, restoreJournal, type DeskEntry } from './deskJournal';
import { strategicActorActive } from './rivals';
import { strategicCount, strategicEnabled, strategicPilot, STRATEGIC_MONTH_PACE } from './strategicTrades';
// A save is untrusted JSON, not a RailGameState until checked. Version 0 is
// the raw state written by older versions; version 1 wraps the same state.
import { constructionPilot } from './constructionAccrual';
import { isOperatingPilot } from './localAccrual';
import { compareDates, dateAt, lastDate, type NewsDate } from './chronology';
import { daysIn, exchangeDay, newClock } from './calendar';
import { weekOf } from './exchange';
import { validOrderInput } from './actionValidation';
import { healFoundersBasis, RAIL_SCENARIOS, type RailGameState } from './railGame';

export const SAVE_FORMAT = 'iron-barons';
export const SAVE_VERSION = 7;
const MAX_SAVE_CHARS = 64 * 1024 * 1024;

export class SaveError extends Error {
  constructor(message: string, readonly unsupported = false) {
    super(message);
    this.name = 'SaveError';
  }
}

type Dict = Record<string, unknown>;
type Check = (value: unknown, path: string) => void;
type Fields = Record<string, Check>;

function fail(path: string): never {
  throw new SaveError('Damaged saved game: invalid or missing ' + path + '.');
}
const isDict = (v: unknown): v is Dict => v !== null && typeof v === 'object' && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
function dict(v: unknown, p: string): Dict { return isDict(v) ? v : fail(p); }
const obj: Check = (v, p) => { dict(v, p); };
const num: Check = (v, p) => { if (typeof v !== 'number' || !Number.isFinite(v)) fail(p); };
const nonneg: Check = (v, p) => { num(v, p); if ((v as number) < 0) fail(p); };
const positive: Check = (v, p) => { num(v, p); if ((v as number) <= 0) fail(p); };
const integer: Check = (v, p) => { if (typeof v !== 'number' || !Number.isSafeInteger(v)) fail(p); };
const count: Check = (v, p) => { integer(v, p); nonneg(v, p); };
const shareCount: Check = (v, p) => { count(v, p); positive(v, p); };
const uint32: Check = (v, p) => { count(v, p); if ((v as number) > 0xffffffff) fail(p); };
const month: Check = (v, p) => { integer(v, p); if ((v as number) < 1 || (v as number) > 12) fail(p); };
const str: Check = (v, p) => { if (typeof v !== 'string') fail(p); };
const bool: Check = (v, p) => { if (typeof v !== 'boolean') fail(p); };
const oneOf = (...values: unknown[]): Check => (v, p) => { if (!values.includes(v)) fail(p); };
const optional = (check: Check): Check => (v, p) => { if (v !== undefined) check(v, p); };
const nullable = (check: Check): Check => (v, p) => { if (v !== null) check(v, p); };
const array = (check: Check): Check => (v, p) => {
  if (!Array.isArray(v)) fail(p);
  for (let i = 0; i < v.length; i++) check(v[i], p + '[' + i + ']');
};
const record = (check: Check): Check => (v, p) => {
  for (const [k, e] of Object.entries(dict(v, p))) check(e, p + '.' + k);
};
const shape = (fields: Fields): Check => (v, p) => {
  const o = dict(v, p);
  for (const [k, check] of Object.entries(fields)) check(o[k], p + '.' + k);
};
const opts = (keys: string, check: Check): Fields => Object.fromEntries(keys.split(' ').filter(Boolean).map(k => [k, optional(check)]));
const numbers = record(num), strings = array(str);
const date = { year: integer, month };
const datePair: Check = (v, p) => {
  if (!Array.isArray(v) || v.length !== 2) fail(p);
  integer(v[0], p + '[0]'); month(v[1], p + '[1]');
};
const newsDate: Check = (v, p) => {
  shape({ ...date, day: shareCount })(v, p);
  const d = v as NewsDate;
  if (d.day > daysIn(d.year, d.month)) fail(p + '.day');
};
const news = shape({ kind: str, text: str, id: optional(str), occurred: optional(newsDate), arrival: optional(newsDate) });
const freight = oneOf('grain', 'livestock', 'coal', 'merchandise', 'passengers');
const revenues = shape({ grain: num, livestock: num, coal: num, merchandise: num, passengers: num, local: num });
const result = shape({ ...date, revenue: revenues, gross: num, runningCost: num, upkeep: num, expenses: num, interest: num, net: num, tonMiles: nonneg, passengerMiles: nonneg, renewal: optional(num), renewalWorks: optional(num) });
const half = shape({ year: integer, half: oneOf(1, 2), gross: num, expenses: num, interest: num, net: num, earningsPerShare: num, dividend: num });
const flow = shape({ from: str, to: str, freight, volume: nonneg, revenue: num });
const issue = shape({ bank: str, amount: nonneg, rate: nonneg, ...date, sinking: num });
const company = shape({
  shares: shareCount, price: positive, priceHistory: array(positive), dividend: num,
  results: array(result), accounts: array(half), rateIndex: positive, topFlows: array(flow),
  controller: str, stakes: record(count), condition: num, maintenance: oneOf('defer', 'normal', 'improve'), payout: num,
  meetingMonth: month, challenge: bool, canvassed: bool, treasury: num, bonds: nonneg, bondInterest: num,
  constructionBonds: nonneg, invested: nonneg, receivership: count,
  ...opts('split splitBuzz conditionWas disaffection looted charteredAt openMonths carried floated doubt warMonths warHold cooked strike wageLevel upkeepLevel safetyLevel equipment facilities worksBudget conditions morale parRate business legal redMonths directors repudiated printedYear milkRate milked', num),
  ...opts('defending distress founded panicked aid officerCut cutUnpaid milking', bool),
  ...opts('rivals overrides benefits cutRefused', strings),
  ...opts('lease paperShares motions injunction divEnjoined sale', obj),
  tape: optional(shape({ base: positive, net: integer, k: positive, external: optional(integer) })),
  ...opts('rivalCanvass', str),
  treasuryStock: optional(count), split: optional(positive), issues: optional(array(issue)),
  cashFlow: optional(array(num)), through: optional(record(array(num))), handed: optional(numbers),
  execs: optional(record(obj)), payScale: optional(numbers),
  armyNotes: optional(array(shape({ left: count, monthly: num }))), worksOrdered: optional(array(shape({ turn: integer, cost: num }))),
  wages: optional(oneOf('standard', 'cut')), stock: optional(oneOf('short', 'normal', 'ample')), safety: optional(oneOf('cheap', 'standard', 'thorough')),
  tech: optional(shape({ engines: positive, cars: positive, shops: positive })),
  hours: optional(oneOf(0, 1, 2)), discipline: optional(oneOf('fines', 'suspension', 'brown')), unions: optional(oneOf('blacklist', 'tolerate', 'recognize')),
});
const point: Check = (v, p) => {
  if (!Array.isArray(v) || v.length !== 2) fail(p);
  num(v[0], p + '[0]'); num(v[1], p + '[1]');
};
const segmentFields: Fields = { from: str, to: str, miles: nonneg, via: optional(array(point)), stops: optional(strings), opened: optional(num), openedOn: optional(newsDate), hamlets: optional(num), double: optional(bool),
  towns: optional(bool), rail: optional(oneOf('iron', 'steel')),
  junction: optional(shape({ on: strings, at: point, along: point })),
};
const railroad = shape({ id: str, name: str, short: str, gauge: oneOf('standard', 'broad', 'provincial'), chartered: num, control: str, stock: nonneg, bonds: nonneg, segments: array(shape(segmentFields)), blurb: str });
const project = shape({ id: str, railroad: str, from: str, to: str, miles: nonneg, cost: nonneg, spent: nonneg, stage: oneOf('charter', 'building'), monthsLeft: num, workCarry: optional(nonneg), workReview: optional(count), spec: optional(obj) });
const bond = shape({ face: nonneg, cost: num, of: optional(nonneg) });
const position = shape({ proceeds: nonneg, deposit: num, shares: shareCount });
const orderShape = shape({ id: str, market: oneOf('rail', 'exchange'), asset: str, side: oneOf('buy', 'sell', 'cover'), qty: shareCount,
  type: oneOf('limit', 'stop', 'stopLimit', 'trailing'), limit: optional(positive), stop: optional(positive), trail: optional(positive), mark: optional(positive), good: oneOf('gtc', 'month'), placed: integer });
const order: Check = (v, p) => { orderShape(v, p); if (!validOrderInput(v)) fail(p); };
const shell = shape({ name: str, founded: num, profits: num, skimmed: numbers, exposure: num, congress: bool,
  treasury: optional(num), capital: optional(num), stock: optional(record(count)), bonds: optional(record(nonneg)), placed: optional(numbers) });
const works = shape({ id: count, kind: str, city: str, name: str, size: count, building: num, output: str, wages: str, shipping: str, yield: num, invested: num, founded: datePair, books: array(obj), paid: num, bonds: optional(array(obj)), contracts: optional(array(obj)) });
const shipping = shape({ id: count, kind: str, name: str, home: str, calls: strings, founded: datePair, capital: num, treasury: num, fleet: array(obj), nextVessel: count, rates: str, pace: str, pay: str, care: str, insured: bool, payout: str, books: array(obj), paid: num, bonds: optional(array(obj)) });
const sandbox = shape({ startYear: integer, endYear: nullable(integer), history: bool, shift: optional(integer), closed: optional(strings), absent: optional(strings),
  madeRoads: optional(array(railroad)), newBarons: optional(array(shape({ id: str, name: str, born: integer, color: str, blurb: str }))), arrivals: optional(record(array((v, p) => { if (typeof v !== 'string') num(v, p); }))) });

const sumShape = shape({ gross: num, expenses: num, interest: num, net: num });
const reportItem = shape({ ...date, day: optional(count), text: str });
const reportShape = shape({
  months: shareCount, from: shape(date), to: shape(date),
  cash: num, shares: num, possessions: num, marginLoan: num, personalLoan: num, backers: num,
  worth: num, worthBefore: num, household: num, dividends: num, exchange: num, pools: num,
  worthLines: array(shape({ id: str, label: str, now: num, before: num, changes: nullable(array(shape({ label: str, amount: num, detail: optional(str) }))) })),
  illicit: array(shape({ label: str, amount: num })), spending: array(shape({ label: str, monthly: num, household: bool })),
  diary: array(reportItem), headlines: array(shape({ ...date, day: optional(count), text: str, kind: str, big: bool })),
  dealings: array(shape({ ...date, side: oneOf('buy', 'sell'), name: str, qty: str, amount: num, margin: bool, railroad: optional(str), pool: optional(bool), short: optional(bool) })),
  positions: array(shape({ name: str, qty: str, value: num, income: num, cost: optional(num), railroad: optional(str), asset: optional(str), kind: str, units: num, price: num, priceBefore: num, short: optional(bool) })),
  yearly: array(shape({ label: str, amount: num })),
  roads: array(shape({ id: str, name: str, short: str, miles: nonneg, now: sumShape, before: nullable(sumShape), treasury: num, bonds: num, bondInterest: num, dividend: num, condition: num, strike: bool,
    building: array(shape({ what: str, spent: num, cost: nonneg, stalled: bool, waiting: bool })),
    actions: array(shape({ id: str, label: str, items: array(reportItem) })), price: num, priceBefore: num, high: num, low: num, yours: count, shares: shareCount, income: num })),
  others: array(shape({ id: str, short: str, yours: count, shares: shareCount, price: num, priceBefore: num })),
});
const closeShape = shape({
  ...date, days: shareCount, cash: shape({ opening: nullable(num), closing: num, lines: numbers, unitemized: nullable(num) }),
  roads: record(shape({ operatingNet: num, localPosted: num, settlement: num, constructionCash: num, result })),
  reports: shape({ '1': reportShape, '3': reportShape, '12': reportShape }),
});
const stateShape = shape({
  monthClose: optional(closeShape),
  strategicLedger: optional(shape({ ...date, reviews: shareCount, accounts: record(shape({
    budget: nonneg, spent: nonneg, raid: nonneg, defense: record(nonneg), aged: optional(oneOf(true)),
  })) })),
  constructionAccrual: optional(shape({ ...date, days: shareCount, roads: record(integer) })),
  operatingAccrual: optional(shape({ ...date, days: shareCount, roads: record(shape({ revenue: nonneg, runningCost: nonneg, wear: nonneg, payable: num, posted: integer })) })),
  scenarioId: str, seed: uint32, rngState: uint32, ...date, cash: num, holdings: record(count),
  economy: positive, market: positive, costLevel: positive, companies: record(company), baronCash: numbers,
  density: record(nonneg), news: array(news), archive: array(shape({ ...date, items: array(news) })), worthHistory: array(num),
  finished: bool, projects: array(project), built: array(shape({ railroad: str, ...segmentFields })),
  legislatures: record(shape({ mood: num, lobbied: num, bought: num })), tariff: oneOf('war', 'reduced'), founded: array(railroad),
  nextId: shareCount, pools: array(shape({ id: str, members: strings, invited: strings, formed: shape(date) })),
  raids: record(shape({ target: str, months: num, reported: num })), notoriety: num, trend: nullable(shape({ economy: num, market: num, months: num })), creditCrunch: num, events: strings,
  ...opts('eraScale priceDrift priceOpen nextLine nextWorks nextRivalWorks lobbySpend bondMood bondBlockSeq nextClaim lendingEarned nextLoanOut nextScheme treasuryMan nextSpeculator nextLoanRequest nextMergerOffer backgroundYear backgroundScale patentEnds armyLots', num),
  ...opts('continued shot fled ruined routeBillsBroke', bool),
  ...opts('playingAs lobbyHire lobbyBudget', str),
  ...opts('worksDeferred advised lobbyInfluence landGrants judges bondTone bondPrev opinion campaigns partyDrift shareIncome corners specAway mergerAsked ruin aidActs routeRefused experience', numbers),
  ...opts('worthBook cashBook illicitBook upgrades regauges works worksAsks crossings bridgeWorks bridgeAsks facilities rivalWorks finds lots lobbyOrders bondBlocks roadLaws races agentJobs claims loanRequests schemes speculators bogus promoted ledger mergerOffers receiverWarnings terminals pledges', array(obj)),
  ...opts('milestones uncalled wound surveyed lobbyPresets listedBonds specGone risen rushing pledged pledgeVotes routeBillsWithdrawn defaulted', strings),
  ...opts('race legal federal stateBills favours office candidacy bosses officeholders press rebates agents agentAfter exchangeBan railCorner shortfall cycle chanceHistory backers wageWarning indiana trunks aidTally', obj),
  ...opts('lobbyGains stateLaws houses routeBills routeAsks', record(obj)),
  ...opts('cut charters stayOut', record(strings)),
  merged: optional(record(str)), gauges: optional(record(oneOf('standard', 'broad', 'provincial'))), renamed: optional(record(shape({ name: str, short: str }))),
  lobbyManual: optional(record(bool)), backgroundFlags: optional(record(bool)), bondHistory: optional(record(array(num))), roadLog: optional(record(array(obj))),
  marginLoan: optional(nonneg), personalLoan: optional(nonneg), bondsHeld: optional(record(bond)), baronBonds: optional(record(record(bond))), railShorts: optional(record(position)),
  shareBasis: optional(record(shape({ shares: count, cost: num }))), orders: optional(array(order)),
  loansOut: optional(array(shape({ id: count, kind: str, borrower: str, principal: nonneg, rate: num, months: num, made: shape(date) }))),
  exchange: optional(shape({ prices: record(positive), history: record(array(num)), held: record(count), cost: numbers, week: optional(count), short: optional(record(shape({ lots: shareCount, proceeds: nonneg, deposit: num }))) })),
  broker: optional(shape({ house: str, cash: num, held: record(count), risk: num, monthly: nonneg, paidIn: num, takenOut: num, fees: num, frozen: optional(shape({ months: num, pays: num })) })),
  personal: optional(shape({ home: str, standing: num, owned: record(bool), children: array(shape({ name: str, born: integer })) })),
  player: optional(shape({ name: str, born: integer, traits: strings, portrait: obj })),
  difficulty: optional(oneOf('clerk', 'executive', 'baron')), sandbox: optional(sandbox),
  cityGrowth: optional(shape({ index: numbers, rate: numbers, lines0: numbers })),
  shell: optional(shell), pastShells: optional(array(shell)), industries: optional(array(works)), shippingLines: optional(array(shipping)),
});

// Also check unknown/optional nested fields for non-JSON data, overflow, and
// dangerous keys. Do not silently turn NaN/Infinity into null when saving.
function jsonValues(v: unknown, p: string, depth = 0): void {
  if (depth > 64) fail(p + ' (too deeply nested)');
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return;
  if (typeof v === 'number') { num(v, p); return; }
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) jsonValues(v[i], p + '[' + i + ']', depth + 1);
    return;
  }
  for (const [key, value] of Object.entries(dict(v, p))) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') fail(p + '.' + key);
    // Optional values are omitted by JSON.stringify.
    if (value !== undefined) jsonValues(value, p + '.' + key, depth + 1);
  }
}

export function validateGame(value: unknown): asserts value is RailGameState {
  jsonValues(value, 'state');
  stateShape(value, 'state');
  const state = value as RailGameState;
  const scenario = RAIL_SCENARIOS.find(s => s.id === state.scenarioId);
  if (!scenario) throw new SaveError('This saved game uses an unknown scenario: ' + state.scenarioId + '.');
  const all = [...scenario.railroads, ...(state.sandbox?.madeRoads ?? []), ...state.founded];
  const closed = new Set([...(state.sandbox?.closed ?? []), ...(state.wound ?? []), ...Object.keys(state.merged ?? {})]);
  const active = new Set(all.filter(r => !closed.has(r.id)).map(r => r.id));
  for (const id of active) if (!Object.hasOwn(state.companies, id)) fail('state.companies.' + id);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!active.has(id)) fail('state.companies.' + id + ' (unknown railroad)');
    if ((state.holdings[id] ?? 0) > c.shares) fail('state.holdings.' + id);
  }
  for (const [id, shares] of Object.entries(state.holdings)) if (shares && !active.has(id)) fail('state.holdings.' + id);
  shape({ day: shareCount, phase: oneOf('open', 'monthClosed'), sequence: count, legacyMonth: optional(oneOf(true)), events: optional(oneOf('dated', 'legacy')), strikeReviewed: optional(oneOf(true)), operations: optional(oneOf('daily', 'legacy')), construction: optional(oneOf('daily', 'legacy')), strategy: optional(oneOf('weekly', 'legacy')) })(state.clock, 'state.clock');
  if (state.clock.day > daysIn(state.year, state.month)) fail('state.clock.day');
  const week = state.exchange?.week ?? 0;
  if (week > 3) fail('state.exchange.week');
  if (state.clock.phase === 'monthClosed') {
    if (!state.finished || state.clock.day !== daysIn(state.year, state.month) || week !== 0) fail('state.clock.phase');
  } else if (week !== weekOf(state.clock.day)) fail('state.clock.day (exchange week mismatch)');
  if (state.clock.strikeReviewed && (state.clock.events !== 'dated' || state.clock.day < 15)) fail('state.clock.strikeReviewed');
  const ledger = state.operatingAccrual;
  if (ledger) {
    if (!isOperatingPilot(state) || state.clock.operations !== 'daily' || state.clock.phase !== 'open' ||
        state.clock.legacyMonth || state.clock.events === 'legacy' || ledger.year !== state.year ||
        ledger.month !== state.month || ledger.days !== state.clock.day - 1) fail('state.operatingAccrual (date mismatch)');
    for (const rr of scenario.railroads) {
      if (state.companies[rr.id] && !ledger.roads[rr.id]) fail('state.operatingAccrual.roads.' + rr.id + ' (missing road)');
    }
    // Each amalgamated road can carry its own half-dollar rounding remainder.
    const rounding = 0.500001 * (1 + Object.keys(state.merged ?? {}).length);
    for (const [id, row] of Object.entries(ledger.roads)) {
      if (!state.companies[id] || !Number.isSafeInteger(row.posted) ||
          Math.abs(row.posted - row.payable) > rounding ||
          row.payable > row.revenue + 0.0001 || row.payable < -row.runningCost - row.wear - 0.0001)
        fail('state.operatingAccrual.roads.' + id);
    }
  } else if (state.clock.operations === 'daily') fail('state.operatingAccrual (missing daily ledger)');
  const construction = state.constructionAccrual;
  if (construction) {
    if (!constructionPilot(state) || state.clock.construction !== 'daily' || state.clock.phase !== 'open' ||
        state.clock.legacyMonth || state.clock.events === 'legacy' || state.clock.operations === 'legacy' ||
        construction.year !== state.year || construction.month !== state.month || construction.days !== state.clock.day - 1)
      fail('state.constructionAccrual (date mismatch)');
    for (const id of Object.keys(construction.roads)) if (!state.companies[id]) fail('state.constructionAccrual.roads.' + id);
  } else if (state.clock.construction === 'daily') fail('state.constructionAccrual (missing daily ledger)');
  const strategy = state.strategicLedger;
  if (strategy) {
    if (!strategicPilot(state) || state.clock.strategy !== 'weekly' || state.clock.phase !== 'open' ||
        state.clock.legacyMonth || state.clock.events === 'legacy' || state.clock.operations === 'legacy' ||
        state.clock.construction === 'legacy' || strategy.year !== state.year || strategy.month !== state.month ||
        strategy.reviews !== strategicCount(state.clock.day)) fail('state.strategicLedger (date mismatch)');
    const expected = new Set(scenario.barons.filter(b => strategicActorActive(state, b)).map(b => b.id));
    if (Object.keys(strategy.accounts).length !== expected.size) fail('state.strategicLedger.accounts (missing or extra baron)');
    for (const [id, a] of Object.entries(strategy.accounts)) {
      if (!expected.has(id) || a.spent > a.budget + 1e-6 ||
          a.raid > STRATEGIC_MONTH_PACE * strategy.reviews / 4 + 1e-10 || Object.values(a.defense).some(x => x > STRATEGIC_MONTH_PACE * strategy.reviews / 4 + 1e-10) ||
          (a.raid > 0 && !a.aged)) fail('state.strategicLedger.accounts.' + id);
    }
  } else if (state.clock.strategy === 'weekly') fail('state.strategicLedger (missing weekly ledger)');
  for (const p of state.projects) {
    if (p.workCarry !== undefined && (p.workCarry >= 1 || p.spent > p.cost)) fail('state.projects.' + p.id + '.workCarry');
    if (p.workReview !== undefined && p.workReview > state.year * 12 + state.month) fail('state.projects.' + p.id + '.workReview');
  }
  for (const b of state.built) if (b.openedOn && compareDates(b.openedOn, dateAt(state)) > 0) fail('state.built.openedOn');
  const ids = new Set<string>();
  const checkNews = (items: RailGameState['news'], latest: NewsDate, path: string) => {
    for (const n of items) {
      if (n.id === undefined && !n.occurred && !n.arrival) continue; // genuinely undated legacy item
      if (!n.id || !n.occurred || !n.arrival || ids.has(n.id) ||
          n.day !== n.arrival.day || compareDates(n.occurred, n.arrival) > 0 ||
          compareDates(n.arrival, latest) > 0) fail(path + ' (invalid event identity or chronology)');
      ids.add(n.id);
    }
  };
  checkNews(state.news, dateAt(state), 'state.news');
  for (const a of state.archive) checkNews(a.items, lastDate(a), 'state.archive');
  if (state.worthHistory.length === 0) fail('state.worthHistory');
  const close = state.monthClose;
  if (close) {
    const p = close.year * 12 + close.month;
    const now = state.year * 12 + state.month;
    if (close.days !== daysIn(close.year, close.month) || (p !== now - 1 && !(state.finished && p === now)) ||
        state.archive[0]?.year !== close.year || state.archive[0]?.month !== close.month) fail('state.monthClose (date mismatch)');
    const { opening, closing, lines, unitemized } = close.cash;
    if (opening === null ? unitemized !== null : unitemized === null || Math.abs(opening + Object.values(lines).reduce((sum, a) => sum + a, 0) + unitemized - closing) > 1e-6)
      fail('state.monthClose.cash (unreconciled)');
    for (const [id, row] of Object.entries(close.roads)) {
      if (row.result.year !== close.year || row.result.month !== close.month || Math.abs(row.operatingNet - row.localPosted - row.settlement) > 1e-6)
        fail('state.monthClose.roads.' + id);
    }
    for (const n of [1, 3, 12] as const) {
      const r = close.reports![n];
      if (r.months > n || r.to.year !== close.year || r.to.month !== close.month ||
          state.archive[r.months - 1]?.year !== r.from.year || state.archive[r.months - 1]?.month !== r.from.month || r.cash !== closing) fail('state.monthClose.reports.' + n);
    }
  }
}

export interface SaveEnvelope { format: typeof SAVE_FORMAT; version: typeof SAVE_VERSION; state: RailGameState; deskJournal?: DeskEntry[] }

// A live v6 state past its first review must not lose both the ledger and
// the mode marker. Low-level legacy ticks without the two daily ledgers are
// still valid; older envelope versions are migrated before enforcing this.
function validateLiveStrategy(state: RailGameState): void {
  if (strategicEnabled(state) && strategicCount(state.clock.day) > 0 &&
      state.operatingAccrual && state.constructionAccrual && !state.strategicLedger)
    fail('state.strategicLedger (missing live weekly ledger)');
}

export function makeSave(state: RailGameState): SaveEnvelope {
  validateGame(state);
  validateLiveStrategy(state);
  const deskJournal = journalFor(state);
  return { format: SAVE_FORMAT, version: SAVE_VERSION, state, ...(deskJournal.length ? {deskJournal} : {}) };
}

// The exact day was never recorded in v0/v1. The exchange week is the
// earliest day that can be recovered without repeating already committed work.
function migrateClock(value: unknown): RailGameState {
  jsonValues(value, 'state');
  stateShape(value, 'state');
  const old = value as RailGameState;
  if (old.operatingAccrual) fail('state.operatingAccrual (not part of a legacy save)');
  if (old.strategicLedger) fail('state.strategicLedger (not part of a legacy save)');
  const week = old.exchange?.week ?? 0;
  if (week > 3) fail('state.exchange.week');
  const migrated = { ...structuredClone(old), clock: { ...newClock(), day: exchangeDay(week), legacyMonth: true as const, events: 'legacy' as const } };
  validateGame(migrated);
  return migrated;
}

/** Decode stored values as well as imported files, without mutating the input. */
export function readSave(value: unknown): RailGameState {
  const entry = dict(value, 'save');
  if ('format' in entry || 'version' in entry) {
    if (entry.format !== SAVE_FORMAT) throw new SaveError('That file is not an Iron Barons saved game.', true);
    if (entry.version === 1) return migrateClock(entry.state);
    if (entry.version === 2) {
      validateGame(entry.state);
      const old = entry.state;
      if (old.strategicLedger || old.clock.strategy === 'weekly') fail('state.strategicLedger (not part of v2)');
      if (old.operatingAccrual || old.clock.operations === 'daily') fail('state.operatingAccrual (not part of v2)');
      return { ...old, clock: { ...old.clock, events: 'legacy', strikeReviewed: undefined } };
    }
    if (entry.version === 3) {
      validateGame(entry.state);
      const old = entry.state;
      if (old.strategicLedger || old.clock.strategy === 'weekly') fail('state.strategicLedger (not part of v3)');
      if (old.operatingAccrual || old.clock.operations === 'daily') fail('state.operatingAccrual (not part of v3)');
      // Exact dates and already committed 3D events survive. An elapsed
      // month without a local ledger cannot be reconstructed safely.
      return isOperatingPilot(old) && old.clock.day > 1
        ? { ...old, clock: { ...old.clock, operations: 'legacy' } }
        : old;
    }
    if (entry.version === 4) {
      validateGame(entry.state);
      const old = entry.state;
      if (old.strategicLedger || old.clock.strategy === 'weekly') fail('state.strategicLedger (not part of v4)');
      if (old.constructionAccrual || old.clock.construction === 'daily') fail('state.constructionAccrual (not part of v4)');
      // Preserve the exact Step 3E ledger and all cash. Only construction
      // waits until the next opening; never backfill earlier paid work.
      return constructionPilot(old) && old.clock.day > 1 && old.clock.phase === 'open'
        ? { ...old, clock: { ...old.clock, construction: 'legacy' } }
        : old;
    }
    if (entry.version === 5) {
      validateGame(entry.state);
      const old = entry.state;
      if (old.strategicLedger || old.clock.strategy === 'weekly') fail('state.strategicLedger (not part of v5)');
      // Preserve existing local/construction ledgers. An earlier monthly
      // AI decision cannot be safely reconstructed within an elapsed month.
      return strategicPilot(old) && old.clock.day > 1 && old.clock.phase === 'open'
        ? { ...old, clock: { ...old.clock, strategy: 'legacy' } } : old;
    }
    if (entry.version === 6) {
      validateGame(entry.state);
      validateLiveStrategy(entry.state);
      if (entry.state.monthClose) fail('state.monthClose (not part of v6)');
      return entry.state;
    }
    if (entry.version !== SAVE_VERSION) throw new SaveError('This saved game was written in an unsupported version (' + String(entry.version) + '). Use a compatible game build.', true);
    const state = entry.state;
    validateGame(state);
    validateLiveStrategy(state);
    restoreJournal(state, entry.deskJournal);
    return state;
  }
  // Raw v0 saves also need the historical founder-basis repair. A raw
  // current state can be read for compatibility with previous export tools.
  const candidate = 'clock' in entry ? entry : migrateClock(entry);
  validateGame(candidate);
  const migrated = healFoundersBasis(structuredClone(candidate));
  if (!migrated.clock.events && migrated.clock.day > 1) migrated.clock.events = 'legacy';
  if (isOperatingPilot(migrated) && !migrated.operatingAccrual && migrated.clock.day > 1 && migrated.clock.events !== 'legacy') migrated.clock.operations = 'legacy';
  if (constructionPilot(migrated) && !migrated.constructionAccrual && migrated.clock.day > 1 && migrated.clock.phase === 'open' && migrated.clock.events !== 'legacy' && migrated.clock.operations !== 'legacy') migrated.clock.construction = 'legacy';
  if (strategicPilot(migrated) && !migrated.strategicLedger && migrated.clock.day > 1 && migrated.clock.phase === 'open' &&
      migrated.clock.events !== 'legacy' && migrated.clock.operations !== 'legacy' && migrated.clock.construction !== 'legacy') migrated.clock.strategy = 'legacy';
  validateGame(migrated);
  return migrated;
}

export function legacyDateNotice(state: RailGameState): string | undefined {
  return state.clock.legacyMonth ? 'Older save: the exact day was not recorded. Restored the earliest day consistent with its completed exchange week; this month uses the existing settlement rules.' : state.clock.events === 'legacy' ? 'Older save: this month retains its original event schedule; dated events begin next month.' : state.clock.operations === 'legacy' ? 'Older save: this month settles operations as before; daily local receipts begin next month.' : state.clock.construction === 'legacy' ? 'Older save: construction keeps its original monthly schedule for this month; daily cash-funded projects begin next month.' : state.clock.strategy === 'legacy' ? 'Older save: rivals keep their original monthly stock reviews for this month; weekly reviews begin next month.' : undefined;
}

export function parseSave(raw: string): RailGameState {
  if (raw.length > MAX_SAVE_CHARS) throw new SaveError('The saved game is too large to load.');
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new SaveError('That saved game is not valid JSON.'); }
  return readSave(value);
}
export function stringifySave(state: RailGameState): string {
  return JSON.stringify(makeSave(state));
}
export function saveMessage(error: unknown): string {
  return error instanceof SaveError ? error.message : 'The saved game could not be read or written.';
}
