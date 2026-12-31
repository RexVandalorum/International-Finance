import { journalFor, restoreJournal, type DeskEntry } from './deskJournal';
import { withCutTowns, withoutLateRoads } from './feverCutTowns';
import { packGame, unpackGame, type PackedGame } from './savePack';
import { strategicActorActive } from './rivals';
import { strategicCount, STRATEGIC_MONTH_PACE } from './strategicTrades';
// A save is untrusted JSON, not a RailGameState until checked. Only the
// current version is read. Raise SAVE_VERSION when an older save would no
// longer play, and older saves are turned away with a plain message.
import { compareDates, dateAt, lastDate, type NewsDate } from './chronology';
import { daysIn } from './calendar';
import { weekOf } from './exchange';
import { validOrderInput } from './actionValidation';
import { RAIL_SCENARIOS, worldOf, type RailGameState } from './railGame';
import { withPlant } from './worksPlant';
import { withCompanies } from './worksCompany';
import { withOtherFirms } from './otherFirms';
import { checkReferences, SaveReferenceError, withFittingMarkets } from './saveReferences';
import { houseMarket } from './bankHouses';
import { isWorldMap } from './era';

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
  throw new SaveError('This saved game is damaged. Part of it is missing or wrong (' + path + ').');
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
const freight = oneOf('grain', 'livestock', 'coal', 'iron', 'merchandise', 'passengers');
const revenues = shape({ grain: num, livestock: num, coal: num, iron: optional(num), merchandise: num, passengers: num, local: num });
const result = shape({ ...date, revenue: revenues, gross: num, runningCost: num, upkeep: num, expenses: num, interest: num, net: num, tonMiles: nonneg, passengerMiles: nonneg, renewal: optional(num), renewalWorks: optional(num) });
const greatWork = oneOf('settle', 'tay', 'severn', 'forth', 'central', 'tunnel');
const half = shape({ year: integer, half: oneOf(1, 2), gross: num, expenses: num, interest: num, net: num, earningsPerShare: num, dividend: num });
const flow = shape({ from: str, to: str, freight, volume: nonneg, revenue: num });
const issue = shape({ bank: str, amount: nonneg, rate: nonneg, ...date, sinking: num });
const tape = shape({ base: positive, net: integer, k: positive, external: optional(integer) });
const company = shape({
  shares: shareCount, price: positive, priceHistory: array(positive), dividend: num,
  results: array(result), accounts: array(half), rateIndex: positive, shippers: optional(shape({ used: positive, name: num })), topFlows: array(flow), bulk: optional(record(array(nonneg))), turned: optional(record(shape({ why: record(nonneg), went: record(nonneg) }))),
  controller: str, stakes: record(count), condition: num, maintenance: oneOf('defer', 'normal', 'improve'), payout: num,
  meetingMonth: month, challenge: bool, canvassed: bool, treasury: num, bonds: nonneg, bondInterest: num,
  constructionBonds: nonneg, invested: nonneg, receivership: count, crown: optional(str), managed: optional(str), guaranteed: optional(positive),
  ...opts('split splitBuzz conditionWas disaffection looted charteredAt openMonths carried floated doubt fever warMonths warHold cooked strike wageLevel upkeepLevel safetyLevel equipment facilities worksBudget conditions morale parRate business legal redMonths directors repudiated printedYear milkRate milked trust', num),
  ...opts('defending distress founded panicked aid officerCut cutUnpaid milking', bool),
  ...opts('rivals overrides benefits cutRefused', strings),
  ...opts('lease paperShares motions injunction divEnjoined sale', obj),
  tape: optional(tape),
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
const railroad = shape({ id: str, name: str, short: str, gauge: oneOf('standard', 'broad', 'provincial', 'mixed'), chartered: num, control: str, stock: nonneg, bonds: nonneg, segments: array(shape(segmentFields)), blurb: str });
const project = shape({ id: str, railroad: str, from: str, to: str, miles: nonneg, cost: nonneg, spent: nonneg, stage: oneOf('charter', 'building'), monthsLeft: num, workCarry: optional(nonneg), stockCarry: optional(nonneg), workReview: optional(count), spec: optional(obj) });
const bond = shape({ face: nonneg, cost: num, of: optional(nonneg) });
const position = shape({ proceeds: nonneg, deposit: num, shares: shareCount });
const orderShape = shape({ id: str, market: oneOf('rail', 'exchange', 'firm'), asset: str, side: oneOf('buy', 'sell', 'cover'), qty: shareCount,
  type: oneOf('limit', 'stop', 'stopLimit', 'trailing'), limit: optional(positive), stop: optional(positive), trail: optional(positive), mark: optional(positive), good: oneOf('gtc', 'month'), placed: integer });
const order: Check = (v, p) => { orderShape(v, p); if (!validOrderInput(v)) fail(p); };
const shell = shape({ name: str, founded: num, profits: num, skimmed: numbers, exposure: num, congress: bool,
  treasury: optional(num), capital: optional(num), stock: optional(record(count)), bonds: optional(record(nonneg)), placed: optional(numbers) });
const works = shape({ id: count, kind: str, city: str, name: str, size: count, building: num, output: str, wages: str, shipping: str, yield: num, invested: num, founded: datePair, books: array(obj), paid: num, bonds: optional(array(obj)), contracts: optional(array(obj)), plant: optional(strings), fitting: optional(shape({ item: str, months: count })), asked: optional(strings), co: optional(count) });
const holding: Fields = { quote: optional(shape({ price: positive, fair: positive, history: array(positive), tape: optional(tape), since: datePair })), block: optional(count), owner: optional(str), baron: optional(str), forced: optional(count), got: optional(count), siege: optional(count), cost: optional(num), stand: optional(bool), canvassed: optional(bool) };
const industryCo = shape({ ...holding, id: count, name: str, founded: datePair, treasury: num, capital: num, shares: count, mine: count, payout: str, paid: num, books: array(obj), log: optional(array(obj)), officers: optional(obj) });
const shipping = shape({ ...holding, id: count, kind: str, name: str, home: str, calls: strings, founded: datePair, capital: num, treasury: num, fleet: array(obj), nextVessel: count, rates: str, pace: str, pay: str, care: str, insured: bool, payout: str, books: array(obj), paid: num, bonds: optional(array(obj)), shares: optional(count), mine: optional(count) });
const billTrack = shape({ support: num, monthsLeft: num, testified: optional(bool), used: optional(strings), amended: optional(bool), governor: optional(oneOf(1, -1)), staked: optional(num), worn: optional(strings) });
const cartel = shape({ members: record(shape({ quota: nonneg, asked: optional(count) })), call: positive });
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
const goodsBook = shape({ scale: positive,
  rows: record(shape({ plant: positive, fair: positive, price: positive, stock: nonneg, opening: nonneg, made: nonneg, used: nonneg, inward: nonneg, outward: nonneg, exported: nonneg, landed: nonneg, short: nonneg, held: optional(nonneg) })),
  trades: array((v, p) => { if (!Array.isArray(v) || v.length !== 3) fail(p); str(v[0], p + '[0]'); str(v[1], p + '[1]'); nonneg(v[2], p + '[2]'); }),
  history: record(array(positive)),
  usual: optional(record(shape({ send: array(positive), take: array(positive) }))), charge: optional(record(nonneg)), waiting: optional(record(nonneg)), late: optional(record(nonneg)), norm: optional(record(array(positive))), season: optional(array(positive)), byRail: optional(nonneg), railed: optional(nonneg) });
const wageRow = shape({ works: num, building: num, mines: num, times: num, settled: num, level: positive, came: num });
const laneRow: Check = (v, p) => {
  if (!Array.isArray(v) || (v.length !== 2 && v.length !== 3)) fail(p);
  v.forEach((x, i) => (i ? num : nonneg)(x, `${p}[${i}]`));
};
const carriageShape = shape({ months: array(datePair), lanes: record(shape({ v: array(nonneg), r: array(num), c: optional(array(num)) })),
  local: optional(shape({ r: record(array(num)), c: array(num) })), since: optional(datePair),
  years: array(shape({ year: integer, months: count, revenue: revenues, gross: num, runningCost: num, upkeep: num, expenses: optional(num), interest: num, net: num, lanes: record(laneRow),
    local: optional(shape({ r: numbers, c: num })) })) });
/** Every lane has a figure for every month kept. */
const carriage: Check = (v, p) => {
  carriageShape(v, p);
  const b = v as { months: unknown[]; lanes: Record<string, { v: unknown[]; r: unknown[]; c?: unknown[] }>; local?: { r: Record<string, unknown[]>; c: unknown[] } };
  const n = b.months.length;
  for (const [k, l] of Object.entries(b.lanes)) if (l.v.length !== n || l.r.length !== n || (l.c && l.c.length !== n)) fail(p + '.lanes.' + k);
  if (b.local && [b.local.c, ...Object.values(b.local.r)].some((row) => row.length !== n)) fail(p + '.local');
};
/** A name or none, then figures. */
const ledgerRow: Check = (v, p) => {
  if (!Array.isArray(v) || v.length < 2) fail(p);
  str(v[0], p + '[0]');
  v.slice(1).forEach((x, i) => num(x, `${p}[${i + 1}]`));
};
const sales = record(record(laneRow));
/** The things you owned, by key; the first books listed them without. */
const worthRows: Check = (v, p) => (Array.isArray(v) ? array(ledgerRow) : record(ledgerRow))(v, p);
const worthPage = shape({ parts: numbers, items: record(worthRows) });
const yearbook = shape({ sales: optional(shape({ year: integer, works: sales })), start: optional(shape({ ...date, worth: worthPage })),
  pages: array(shape({ year: integer, months: count, cash: numbers, income: record(ledgerRow), worth: worthPage,
    firms: record(shape({ n: str, months: count, revenue: num, net: num, paid: num, tons: optional(num) })), sales: optional(sales), prices: optional(record(numbers)) })) });
/** Figures by the day they were taken: every row as long as the list of days. */
const series: Check = (v, p) => {
  shape({ when: array(integer), rows: record(array(nullable(num))) })(v, p);
  const { when, rows } = v as { when: number[]; rows: Record<string, unknown[]> };
  for (const [k, row] of Object.entries(rows)) if (row.length !== when.length) fail(`${p}.rows.${k}`);
};
const officeStep = shape({ k: str, id: optional(str) });
const officeView = shape({
  path: array(officeStep), split: optional(str), period: shape({ unit: oneOf('month', 'quarter', 'year', 'all', 'one'), end: optional(integer), year: optional(integer) }),
  beside: (v, p) => (typeof v === 'string' ? str : record(str))(v, p), picture: optional(oneOf('map', 'ranks')),
});
/** One thing a baron is after. */
const OBJECTIVE = shape({ kind: oneOf('through', 'roads', 'build', 'dividends', 'fortune', 'keep'), label: str, from: optional(str), to: optional(str), roads: optional(strings), target: optional(nonneg), why: optional(str) });
const stateShape = shape({
  plates: optional(array(shape({ id: count, name: str, view: officeView }))),
  managerBook: optional(shape({ matters: array(shape({ key: str, chance: optional(bool), title: str, detail: str, worth: num, since: count, mark: optional(num) })),
    said: record((v, p) => { if (!Array.isArray(v) || v.length !== 2) fail(p); count(v[0], p); num(v[1], p); }) })),
  carriage: optional(record(carriage)), yearbook: optional(yearbook), worldBook: optional(shape({ barons: series, towns: series })),
  regionMarkets: optional(shape({ ...date, goods: shape({ grain: goodsBook, coal: goodsBook, iron: goodsBook }) })),
  wages: optional(shape({ ...date, rows: record(wageRow), history: record(array(positive)), mean: positive, roads: record(positive) })),
  taxRolls: optional(array(shape({ year: integer, states: record(nonneg) }))),
  monthClose: optional(closeShape),
  strategicLedger: optional(shape({ ...date, reviews: shareCount, accounts: record(shape({
    budget: nonneg, spent: nonneg, raid: nonneg, defense: record(nonneg), aged: optional(oneOf(true)),
  })) })),
  railsLaid: optional(record(nonneg)),
  constructionAccrual: optional(shape({ ...date, days: shareCount, roads: record(integer), paper: optional(record(shape({ bonds: num, interest: num }))) })),
  operatingAccrual: optional(shape({ ...date, days: shareCount, roads: record(shape({ revenue: nonneg, runningCost: nonneg, wear: nonneg, payable: num, posted: integer })) })),
  scenarioId: str, seed: uint32, rngState: uint32, ...date, cash: num, holdings: record(count),
  economy: positive, market: positive, costLevel: positive, companies: record(company), baronCash: numbers,
  density: record(nonneg), news: array(news), archive: array(shape({ ...date, items: array(news) })), worthHistory: array(num),
  finished: bool, projects: array(project), built: array(shape({ railroad: str, ...segmentFields })),
  legislatures: record(shape({ mood: num, lobbied: num, bought: num })), tariff: oneOf('war', 'reduced'), founded: array(railroad),
  nextId: shareCount, pools: array(shape({ id: str, members: strings, invited: strings, formed: shape(date),
    assoc: optional(shape({ allot: record(nonneg), deposit: record(nonneg), carried: record(nonneg), last: record(shape({ carried: nonneg, paid: num })), barred: record(count) })) })),
  raids: record(shape({ target: str, months: num, reported: num, out: optional(bool) })), notoriety: num, trend: nullable(shape({ economy: num, market: num, months: num })), creditCrunch: num, events: strings,
  ...opts('eraScale priceDrift priceOpen nextLine nextWorks nextRivalWorks lobbySpend bondMood bondBlockSeq nextClaim lendingEarned nextLoanOut nextScheme treasuryMan nextSpeculator nextLoanRequest nextMergerOffer backgroundYear backgroundScale shortFloor patentEnds armyLots', num),
  endorsements: optional(record(shape({ railroad: str, state: str, at: count, status: oneOf('open', 'closed', 'honored', 'scaled', 'repudiated'), sold: nonneg,
    jobs: record(shape({ from: str, to: str, miles: nonneg, certified: nonneg })), ahead: nonneg, cut: nonneg, taken: nonneg }))),
  endorseAsks: optional(record(shape({ railroad: str, state: str, support: num, monthsLeft: num, by: optional(str) }))),
  redemptionSides: optional(record(oneOf('republicans', 'redeemers'))),
  debtCommissions: optional(record(shape({ opens: count, reports: count, roads: record(shape({ support: num, monthsLeft: num })) }))),
  convicts: optional(record(shape({ men: shareCount, keep: oneOf('bare', 'decent'), since: count, dead: count, part: nonneg, seen: numbers, working: count, made: num }))),
  convictDead: optional(count),
  morgan: optional(shape({ plans: record(shape({ assess: nonneg, until: count, paid: count })), done: strings, southern: optional(str), given: num })),
  cotton: optional(shape({ year: integer, crop: positive, price: positive })),
  germany: optional(shape({ subscribed: record(nonneg), opened: strings, done: strings, stage: optional(oneOf(0, 1, 2)),
    guarantees: record(shape({ advanced: nonneg, calls: count, year: nonneg, since: count })), fund: nonneg, taxed: record(nonneg), coal: record(count),
    paper: optional(record(shape({ face: nonneg, fresh: nonneg, mine: nonneg }))), inquiry: optional(shape({ until: count, sums: record(nonneg), stood: optional(bool) })),
    sale: optional(shape({ miles: nonneg, wave: count, beaten: count, until: optional(count), bill: optional(count), laid: optional(bool),
      offers: record(shape({ pct: nonneg, asked: optional(oneOf('won', 'lost')), answer: optional(oneOf('take', 'refuse')) })),
      refused: record(shape({ pct: nonneg, at: count })), sold: array(shape({ id: str, pct: nonneg, year: count, mine: bool })) })),
    war: optional(shape({ id: oneOf('denmark', 'austria', 'france'), near: count, began: optional(count), grades: record(nonneg), firsts: record(oneOf('army', 'trade')), paid: record(nonneg), wanted: strings })),
    cartels: optional(shape({ coal: optional(cartel), steel: optional(cartel) })),
    houses: optional(record(shape({ id: oneOf('deutsche', 'disconto', 'dresdner', 'handels', 'schaaffhausen'), since: count, poor: count, against: optional(count) }))), bankRest: optional(record(count)),
    light: optional(array(shape({ id: count, city: str, miles: positive, gauge: oneOf('narrow', 'standard'), cost: positive, yours: positive, building: count, opened: optional(count), last: optional(num), paid: num }))), nextLight: optional(count),
    abroad: optional(shape({ held: record(shape({ face: nonneg, cost: nonneg, paid: nonneg })), won: record(num), open: optional(shape({ id: oneOf('konya', 'gulf'), until: count })) })),
    canal: optional(shape({ kind: oneOf('whole', 'half'), opens: count })) })),
  japan: optional(shape({ subscribed: record(nonneg), opened: strings, done: strings, diet: optional(bool),
    electric: optional(record(shape({ wired: nonneg, spent: nonneg, live: optional(count), short: optional(bool), lift: optional(nonneg), next: optional(count),
      sites: optional(array(shape({ id: count, kind: oneOf('power', 'houses', 'resort', 'ground', 'store', 'subway'), city: str, cost: nonneg, building: count, opened: optional(count), opera: optional(bool), left: optional(count), price: optional(nonneg), level: optional(positive), last: num, paid: num }))) }))), wires: optional(bool),
    light: optional(array(shape({ id: count, city: str, miles: positive, gauge: oneOf('narrow', 'standard'), cost: positive, yours: positive, building: count, opened: optional(count), last: optional(num), paid: num }))), nextLight: optional(count), abroad: optional(shape({ held: record(shape({ face: nonneg, cost: nonneg, paid: nonneg })), won: record(num), open: optional(shape({ id: oneOf('konya', 'gulf'), until: count })) })),
    gauge: optional(shape({ bill: optional(billTrack), round: optional(oneOf('first', 'second')), vote: optional(count), went: record(oneOf('lost', 'won')), won: optional(count), stage: optional(oneOf('three', 'wide')) })),
    early: optional(record(count)), rice: optional(count), quake: optional(count), before: optional(num), after: optional(num), buses: optional(record(count)),
    bank: optional(shape({ until: optional(count), answer: optional(oneOf('move', 'stay', 'stand')), shown: optional(nonneg), yours: optional(nonneg), roads: optional(record(nonneg)) })),
    control: optional(shape({ frozen: optional(nonneg), letter: optional(shape({ road: str, with: str, until: count, final: optional(bool) })), held: optional(record(shape({ n: count, next: count }))), spared: optional(strings),
      taking: optional(shape({ road: str, until: count })), kept: optional(strings), taken: optional(array(shape({ name: str, miles: nonneg, each: nonneg, promise: bool }))), raid: optional(count), ready: optional(oneOf('spread', 'people', 'run')), abroad: optional(nonneg) })),
    house: optional(shape({ since: count, claim: nonneg, marks: record(shape({ n: nonneg, p: nonneg })), debt: nonneg, paid: nonneg })),
    leaves: optional(record(shape({ road: str, at: count }))), asked: optional(record(count)), served: optional(record(oneOf('time', 'late', 'jam'))), loan: optional(shape({ id: oneOf('china', 'russia'), until: count })),
    war: optional(shape({ id: oneOf('china', 'russia'), near: count, began: optional(count), grades: record(nonneg), firsts: record(oneOf('army', 'trade')), paid: record(nonneg), wanted: strings })),
    purchase: optional(shape({ roads: record(shape({ cost: nonneg, pled: optional(oneOf('won', 'lost')), asked: optional(oneOf('won', 'lost')), fate: optional(oneOf('bought', 'local', 'peers', 'yours')), due: optional(count) })),
      bill: optional(billTrack), vote: count, passed: optional(bool), amended: optional(bool), sold: array(shape({ id: str, each: nonneg, pct: nonneg, year: count, mine: bool })) })),
    aid: record(shape({ rate: optional(positive), until: optional(count), perMile: optional(positive), miles: optional(nonneg), paid: nonneg })) })),
  interest: optional(shape({ subscribed: record(nonneg), opened: strings, done: strings, called: record(count),
    due: array(shape({ railroad: str, each: nonneg, shares: shareCount, until: count })), acts: record(shape({ by: optional(str), dropped: optional(bool), dead: optional(bool) })),
    committees: record(shape({ railroad: str, reports: count, yours: optional(bool), dividends: nonneg, taken: nonneg, stood: optional(bool) })), audited: optional(record(count)), seats: optional(count),
    treaties: optional(array(shape({ id: str, name: str, members: strings, parts: record(nonneg), since: count, until: count, shut: optional(str), carried: record(nonneg), last: record(shape({ carried: nonneg, paid: num })),
      asked: optional(record(count)), award: optional(count), awarded: optional(count), leaving: optional(record(count)), dated: optional(str) }))),
    slighted: optional(record(count)), pairs: optional(record(num)),
    powers: optional(array(shape({ id: str, road: str, over: str, from: str, to: str, toll: nonneg, least: optional(nonneg), since: count, until: optional(count), act: optional(bool), paid: optional(array(num)) }))),
    bills: optional(array(shape({ id: str, road: str, over: str, from: str, to: str, until: count }))),
    asks: optional(array(shape({ id: str, road: str, over: str, from: str, to: str, toll: nonneg, until: count }))),
    askedAt: optional(count), clearing: optional(strings), looked: optional(count),
    lines: optional(array(shape({ key: str, railroad: str, from: str, to: str, miles: positive, cost: nonneg, spent: nonneg, shares: shareCount, paid: shareCount, since: count, due: count, missed: count }))), linesDone: optional(count),
    paper: optional(record(shape({ face: nonneg, fresh: nonneg, mine: nonneg }))),
    london: optional(shape({ termini: array(shape({ road: str, stop: str, name: str, since: integer })), works: optional(array(shape({ road: str, stop: str, cost: nonneg, spent: nonneg, due: count }))) })),
    commission: optional(shape({ cases: optional(array(shape({ id: str, road: str, town: str, far: str, until: count }))), heard: optional(record(count)), orders: optional(record(shape({ cap: positive, until: count }))),
      pleas: optional(array(shape({ road: str, other: str, until: count }))), through: optional(record(count)), revised: optional(record(oneOf('raised', 'held'))), frozen: optional(record(positive)), level: optional(positive),
      asked: optional(record(count)), proofs: optional(array(shape({ road: str, until: count }))) })),
    brakes: optional(shape({ fitted: record(nonneg), works: optional(record(shape({ cost: nonneg, spent: nonneg, due: count, from: nonneg, debentures: optional(bool) }))), law: optional(count), fined: optional(record(count)) })),
    great: optional(shape({ works: optional(array(shape({ id: greatWork, road: str, plan: oneOf('build', 'terms', 'light', 'stout', 'share', 'guarantee', 'borrow'), cost: nonneg, spent: nonneg, due: count, struck: optional(bool) }))),
      offers: optional(array(shape({ id: greatWork, road: str, until: count }))), light: optional(shape({ road: str, from: str, to: str, since: count })), fell: optional(count), partners: optional(strings) })),
    race: optional(shape({ year: optional(integer), until: optional(count), moves: optional(record(oneOf('race', 'keep', 'terms'))), bet: optional(shape({ side: oneOf('east', 'west'), sum: positive })),
      fame: optional(shape({ side: oneOf('east', 'west'), until: count })), fast: optional(bool) })),
    docks: optional(shape({ built: array(shape({ road: str, port: str, room: positive, since: count })), works: optional(array(shape({ road: str, port: str, room: positive, cost: nonneg, spent: nonneg, due: count }))) })),
    guarantee: optional(shape({ until: optional(count), sum: optional(positive), released: optional(bool) })),
    tubes: optional(shape({ electric: optional(strings), works: optional(record(shape({ cost: nonneg, spent: nonneg, due: count }))), acts: optional(oneOf('yours')), buses: optional(str) })),
    men: optional(shape({ ask: optional(shape({ kind: oneOf('taff', 'grades', 'strike'), until: count })), taff: optional(oneOf('sue', 'settle')), grades: optional(oneOf('recognize', 'boards', 'refuse')), strike: optional(oneOf('recognize', 'settle', 'hold')) })),
    tunnel: optional(shape({ bill: optional(count), act: optional(count), open: optional(count) })),
    lloyds: optional(record(nonneg)), advance: optional(nonneg), advanceDue: optional(count), callsPaid: optional(nonneg) })),
  gaugeDay: optional(shape({ done: optional(bool), saved: record(count), late: record(count) })),
  holdingCos: optional(record(shape({ status: oneOf('buying', 'holding', 'selling', 'failed'), shares: shareCount, price: nonneg, mine: count, cost: nonneg, bonds: nonneg,
    bid: optional(shape({ railroad: str, premium: nonneg, since: count, raises: count, hostile: optional(bool) })), sale: optional(shape({ railroad: str, discount: nonneg, until: count })),
    next: optional(str), rested: record(count), ended: optional(bool) }))),
  ...opts('continued shot fled ruined routeBillsBroke oldAge died', bool),
  warnedAge: optional(integer), lineage: optional(array(shape({ name: str, born: integer, died: integer, worth: num }))),
  ...opts('playingAs lobbyHire lobbyBudget', str),
  ...opts('worksDeferred advised lobbyInfluence landGrants judges bondTone bondPrev opinion campaigns partyDrift shareIncome corners specAway mergerAsked ruin aidActs routeRefused endorseRefused redeemed experience baronVentures', numbers),
  ...opts('worthBook cashBook illicitBook upgrades regauges works worksAsks crossings bridgeWorks bridgeAsks facilities rivalWorks finds lots lobbyOrders bondBlocks roadLaws races agentJobs claims loanRequests schemes speculators bogus promoted ledger mergerOffers receiverWarnings terminals pledges', array(obj)),
  ...opts('beyond milestones uncalled wound surveyed lobbyPresets listedBonds specGone risen rushing pledged pledgeVotes routeBillsWithdrawn defaulted fellRoads dueNoted', strings),
  ...opts('race legal federal stateBills favours office candidacy bosses officeholders press rebates agents agentAfter exchangeBan railCorner shortfall cycle chanceHistory backers wageWarning indiana trunks aidTally', obj),
  ...opts('lobbyGains stateLaws houses routeBills routeAsks', record(obj)),
  politicians: optional(record(shape({
    votes: optional(array(shape({ at: integer, what: str, aye: bool, want: optional(num), gov: optional(bool) }))),
    money: optional(array(shape({ at: integer, from: optional(integer), what: str, amount: nonneg, by: str, out: optional(bool), refused: optional(bool), secret: optional(bool) }))),
    face: optional(count), faceKey: optional(str), asked: optional(integer),
    deeds: optional(array(shape({ at: integer, kind: oneOf('favor', 'backed', 'paid', 'kept', 'refused', 'broken', 'exposed', 'dirt', 'insulted') }))),
    promise: optional(shape({ what: oneOf('depot', 'nephew', 'passes', 'tip', 'shares'), due: integer })) }))),
  budgets: optional(record(shape({ debt: nonneg, rate: nonneg, levy: nonneg, usual: nonneg, rail: nonneg, aid: nonneg, crunch: count, short: count,
    last: optional(shape({ year: integer, taxes: num, rail: num, spend: num, interest: num, aid: num })) }))),
  outcries: optional(record(shape({ who: str, share: nonneg, heat: nonneg, named: optional(bool), rest: optional(integer) }))),
  trusts: optional(array(shape({ id: count, kind: str, name: str, by: str, cos: array(count), since: integer, share: nonneg, lift: nonneg, heat: nonneg, named: optional(bool), rest: optional(integer) }))),
  trustSuits: optional(array(shape({ id: count, body: str, who: str, what: oneOf('roads', 'pool', 'trade'), target: optional(str), left: integer, strength: num, counsel: optional(bool), evidence: optional(bool) }))),
  parted: optional(record(shape({ who: str, until: integer }))), shields: optional(record(integer)), poolAsked: optional(record(integer)),
  broke: optional(record(integer)), blocFeel: optional(record(record(num))), blocSeats: optional(record(record(num))),
  backlash: optional(record(shape({ heat: nonneg, spent: nonneg, drive: optional(count), probe: optional(count), rest: optional(count), by: optional(str), stirred: optional(integer), works: optional(integer), papers: optional(integer) }))),
  members: optional(record(shape({ at: num, sig: str, next: count, list: array(shape({ id: str, name: str, party: str, bloc: oneOf('farm', 'works', 'labor', 'trade', 'money', 'reform', 'rail'), role: oneOf('leader', 'minority', 'member'), home: str, since: integer, temper: oneOf('venal', 'ambitious', 'principled'), own: num })) }))),
  ...opts('cut charters stayOut', record(strings)),
  merged: optional(record(str)), gauges: optional(record(oneOf('standard', 'broad', 'provincial', 'mixed'))), renamed: optional(record(shape({ name: str, short: str }))),
  lobbyManual: optional(record(bool)), backgroundFlags: optional(record(bool)), bondHistory: optional(record(array(num))), roadLog: optional(record(array(obj))),
  marginLoan: optional(nonneg), personalLoan: optional(nonneg), bondsHeld: optional(record(bond)), baronBonds: optional(record(record(bond))),
  baronMinds: optional(record(record(count))), baronPurse: optional(record(shape({ loan: nonneg, ruined: optional(count), stays: optional(bool), pinched: optional(count), called: optional(count), pressed: optional(str), left: optional(nonneg), short: optional(shape({ road: str, shares: count, proceeds: nonneg, deposit: nonneg, since: count })) }))),
  baronGrudges: optional(record(shape({ hurts: array(shape({ by: str, kind: oneOf('chair', 'first', 'beaten', 'raid', 'war', 'pool', 'order', 'papers', 'bear', 'refused', 'freight', 'sold', 'settled'), at: count, road: optional(str), name: optional(str) })), told: optional(record(count)) }))),
  baronWatch: optional(shape({ chairs: record(str), blocks: record(nonneg), rates: record(nonneg) })),
  baronGoals: optional(record(array(shape({ lost: str, since: count, now: optional(OBJECTIVE) })))),
  baronAims: optional(record(array(OBJECTIVE))),
  marginPressed: optional(str),
  freight: optional(shape({ next: count,
    deals: array(shape({ id: count, works: integer, railroad: str, cut: nonneg, since: count, until: count, paid: nonneg, last: optional(shape({ paid: nonneg, kept: num })), part: optional(nonneg), from: optional(str), known: optional(bool) })),
    offers: array(shape({ works: integer, railroad: str, cut: nonneg, at: count })),
    asks: array(shape({ id: count, made: count, works: integer, railroad: str, cut: nonneg, rival: optional(str), bid: optional(nonneg),
      even: optional(shape({ trade: oneOf('iron', 'coal', 'lumber', 'oil', 'flour', 'cattle'), works: array(integer), roads: strings, drawback: optional(nonneg) })) })),
    eveners: array(shape({ id: count, trade: oneOf('iron', 'coal', 'lumber', 'oil', 'flour', 'cattle'), lead: integer, works: array(integer), roads: record(nonneg), cut: nonneg, drawback: optional(nonneg), since: count, until: count, paid: nonneg, last: optional(nonneg), known: optional(bool) })),
    seen: record(count) })),
  bankBooks: optional(shape({
    houses: record(shape({ cash: num, deposits: nonneg, calls: nonneg, lent: record(nonneg), paper: record(nonneg), sunk: optional(nonneg), told: optional(count), shut: optional(shape({ at: count, pays: nonneg, back: optional(count) })) })),
    seen: record(nonneg), run: optional(shape({ at: count, shut: strings, part: nonneg })), scarce: optional(nonneg) })),
  league: optional(shape({ against: str, members: strings, since: count })), leagueRest: optional(shape({ who: str, until: count })),
  railShorts: optional(record(position)),
  shareBasis: optional(record(shape({ shares: count, cost: num }))), orders: optional(array(order)),
  loansOut: optional(array(shape({ id: count, kind: str, borrower: str, principal: nonneg, rate: num, months: num, made: shape(date) }))),
  exchange: optional(shape({ prices: record(positive), history: record(array(num)), held: record(count), cost: numbers, week: optional(count), short: optional(record(shape({ lots: shareCount, proceeds: nonneg, deposit: num }))) })),
  broker: optional(shape({ house: str, cash: num, held: record(count), risk: num, monthly: nonneg, paidIn: num, takenOut: num, fees: num, frozen: optional(shape({ months: num, pays: num })) })),
  personal: optional(shape({ home: str, standing: num, owned: record(bool), children: array(shape({ name: str, born: integer })), heir: optional(str) })),
  player: optional(shape({ name: str, born: integer, traits: strings, portrait: obj, upbringing: optional(obj) })),
  difficulty: optional(oneOf('clerk', 'executive', 'baron')), sandbox: optional(sandbox),
  cityGrowth: optional(shape({ index: numbers, rate: numbers, lines0: numbers, drawn: optional(numbers) })),
  shell: optional(shell), pastShells: optional(array(shell)), industries: optional(array(works)), industryCos: optional(array(industryCo)), otherCos: optional(array(industryCo)), otherLines: optional(array(shipping)), firmShorts: optional(record(position)), shippingLines: optional(array(shipping)),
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
  if (!scenario) throw new SaveError('This saved game uses a scenario this version does not have (' + state.scenarioId + ').');
  const all = [...scenario.railroads, ...(state.sandbox?.madeRoads ?? []), ...state.founded];
  const closed = new Set([...(state.sandbox?.closed ?? []), ...(state.wound ?? []), ...Object.keys(state.merged ?? {})]);
  const active = new Set(all.filter(r => !closed.has(r.id)).map(r => r.id));
  for (const id of active) if (!Object.hasOwn(state.companies, id)) fail('state.companies.' + id);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!active.has(id)) fail('state.companies.' + id + ' (unknown railroad)');
    if ((state.holdings[id] ?? 0) > c.shares) fail('state.holdings.' + id);
  }
  for (const [id, shares] of Object.entries(state.holdings)) if (shares && !active.has(id)) fail('state.holdings.' + id);
  shape({ day: shareCount, phase: oneOf('open', 'monthClosed'), sequence: count, events: optional(oneOf('dated')), strikeReviewed: optional(oneOf(true)), operations: optional(oneOf('daily')), construction: optional(oneOf('daily')), strategy: optional(oneOf('weekly')) })(state.clock, 'state.clock');
  if (state.clock.day > daysIn(state.year, state.month)) fail('state.clock.day');
  const week = state.exchange?.week ?? 0;
  if (week > 3) fail('state.exchange.week');
  if (state.clock.phase === 'monthClosed') {
    if (!state.finished || state.clock.day !== daysIn(state.year, state.month) || week !== 0) fail('state.clock.phase');
  } else if (week !== weekOf(state.clock.day)) fail('state.clock.day (exchange week mismatch)');
  if (state.clock.strikeReviewed && (state.clock.events !== 'dated' || state.clock.day < 15)) fail('state.clock.strikeReviewed');
  const ledger = state.operatingAccrual;
  if (ledger) {
    if (state.clock.operations !== 'daily' || state.clock.phase !== 'open' || ledger.year !== state.year ||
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
    if (state.clock.construction !== 'daily' || state.clock.phase !== 'open' ||
        construction.year !== state.year || construction.month !== state.month || construction.days !== state.clock.day - 1)
      fail('state.constructionAccrual (date mismatch)');
    for (const id of [...Object.keys(construction.roads), ...Object.keys(construction.paper ?? {})]) if (!state.companies[id]) fail('state.constructionAccrual.roads.' + id);
  } else if (state.clock.construction === 'daily') fail('state.constructionAccrual (missing daily ledger)');
  const strategy = state.strategicLedger;
  if (strategy) {
    if (state.clock.strategy !== 'weekly' || state.clock.phase !== 'open' || strategy.year !== state.year || strategy.month !== state.month ||
        strategy.reviews !== strategicCount(state.clock.day)) fail('state.strategicLedger (date mismatch)');
    const expected = new Set(worldOf(state).scenario.barons.filter(b => strategicActorActive(state, b)).map(b => b.id));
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

export interface SaveEnvelope { format: typeof SAVE_FORMAT; version: typeof SAVE_VERSION; state: PackedGame; deskJournal?: DeskEntry[] }

export function makeSave(state: RailGameState): SaveEnvelope {
  validateGame(state);
  const deskJournal = journalFor(state);
  return { format: SAVE_FORMAT, version: SAVE_VERSION, state: packGame(state), ...(deskJournal.length ? {deskJournal} : {}) };
}

/** Decode stored values as well as imported files, without mutating the input. */
export function readSave(value: unknown): RailGameState {
  const entry = dict(value, 'save');
  if (entry.format !== SAVE_FORMAT && !('companies' in entry)) throw new SaveError('That file is not an Iron Barons saved game.', true);
  const version = entry.format === SAVE_FORMAT ? entry.version : 0;
  if (version !== SAVE_VERSION) {
    throw new SaveError(typeof version === 'number' && version < SAVE_VERSION
      ? 'This game was saved by an older version of The Iron Barons and can no longer be opened.'
      : 'This game was saved by a newer version of The Iron Barons. Open it in that version.', true);
  }
  let state: RailGameState;
  try {
    const saved = withoutOldMarks(unpackGame(entry.state));
    if (saved && typeof saved === 'object') withoutLateRoads(saved as RailGameState);
    validateGame(saved);
    state = withWorldBanks(withFittingMarkets(withCutTowns(withOtherFirms(withCompanies(withPlant(saved))))));
    checkReferences(state);
  } catch (err) {
    if (err instanceof SaveReferenceError) throw new SaveError(err.message);
    if (err instanceof SaveError) throw err;
    // Anything the checks above did not foresee still gets a message, not a blank screen.
    throw new SaveError('This saved game is damaged and could not be opened (' + (err instanceof Error ? err.message : String(err)) + ').');
  }
  restoreJournal(state, entry.deskJournal);
  return state;
}

/** A world map saved while it borrowed New York's banking houses draws up the books of its own houses afresh. */
function withWorldBanks(state: RailGameState): RailGameState {
  if (!isWorldMap(state.scenarioId) || !state.bankBooks) return state;
  const houses = state.bankBooks.houses;
  const own = new Set(houseMarket(state.scenarioId).houses.map((h) => h.id));
  if (Object.keys(houses).every((id) => own.has(id))) return state;
  const { bankBooks: _, ...rest } = state;
  return rest as RailGameState;
}

/** Saves made while some months still ran on the old monthly rules say so. No month does now, and one begun without its daily books settles as a month in any case. */
function withoutOldMarks(value: unknown): unknown {
  if (!isDict(value) || !isDict(value.clock) || !Object.values(value.clock).includes('legacy')) return value;
  return { ...value, clock: Object.fromEntries(Object.entries(value.clock).filter(([k, v]) => v !== 'legacy' && k !== 'legacyMonth')) };
}

export function parseSave(raw: string): RailGameState {
  if (raw.length > MAX_SAVE_CHARS) throw new SaveError('The saved game is too large to load.');
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new SaveError('That file is not a readable saved game.'); }
  return readSave(value);
}
export function stringifySave(state: RailGameState): string {
  return JSON.stringify(makeSave(state));
}
export function saveMessage(error: unknown): string {
  return error instanceof SaveError ? error.message : 'The saved game could not be read or written.';
}
