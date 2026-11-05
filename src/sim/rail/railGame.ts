import { Rng } from '../rng';
import {
  BOARD, canCanvass, canStand, canTakeControl, canvassCost, conditionCost, controllerName, defendLines, holdMeetings,
  nextCondition, PLAYER, publicShares, STAND_COST, UPKEEP_FOR, type Maintenance,
} from './control';
import { buildNetwork, type Network } from './network';
import { operateMonth, type CarriedFlow, type MonthResult } from './operations';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { buildFlows, FREIGHTS, waterOpen, type Flow, type Rates } from './traffic';
import type { Freight, RailScenario } from './types';

// The railroad empire game loop: a month of operations on every line, then
// half-yearly accounts and dividends, then share prices. Pure and
// deterministic like the London simulation: the RNG state lives in the game.

export const PAR = 100;
export const COMMISSION = 0.005;
/** Price impact of a trade: buying a tenth of the float moves the price about 5%. */
export const MARKET_IMPACT = 0.5;
/** Share of the stock that trades; the rest sits with long-term holders. */
export const FLOAT_SHARE = 0.4;
/** Share of net earnings paid out as dividends. */
export const PAYOUT = 0.75;
/** What investors want to earn on a railroad share: price is about EPS / this, plus a speculative premium. */
export const EARNINGS_YIELD = 0.1;
export const SPECULATIVE_PREMIUM = 12;
/** Months of results kept for each company. */
const HISTORY = 36;
/** Each January, competition and cheaper working wear rates down and costs fall with postwar prices. */
export const YEARLY_RATE_DRIFT = 0.97;
export const YEARLY_COST_DRIFT = 0.98;

const SCENARIOS: Record<string, RailScenario> = { [trunkLines1865.id]: trunkLines1865 };

export function getRailScenario(id: string): RailScenario {
  const s = SCENARIOS[id];
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
}

// The network and its flows are fixed until building arrives in a later
// step, so they are worked out once per scenario and kept out of the save.
const cache = new Map<string, { network: Network; flows: Flow[] }>();
export function networkFor(scenarioId: string): { network: Network; flows: Flow[] } {
  let entry = cache.get(scenarioId);
  if (!entry) {
    const network = buildNetwork(getRailScenario(scenarioId));
    entry = { network, flows: buildFlows(network) };
    cache.set(scenarioId, entry);
  }
  return entry;
}

export interface HalfYearAccount {
  year: number;
  half: 1 | 2;
  gross: number;
  expenses: number;
  interest: number;
  net: number;
  earningsPerShare: number;
  /** Dividend declared for the half, dollars a share. */
  dividend: number;
}

export interface CompanyState {
  shares: number;
  price: number;
  priceHistory: number[];
  /** Current dividend rate, dollars a share a year. */
  dividend: number;
  results: MonthResult[];
  accounts: HalfYearAccount[];
  rateIndex: number;
  topFlows: CarriedFlow[];
  /** Who holds the chair: 'player', a baron's id, or 'board'. */
  controller: string;
  /** Blocks held by barons and sitting boards, in shares. */
  stakes: Record<string, number>;
  /** State of the track and equipment, 0 worn out to 1 first class. */
  condition: number;
  maintenance: Maintenance;
  /** Share of net earnings paid as dividends. */
  payout: number;
  /** Month of the annual meeting, 1 to 12. */
  meetingMonth: number;
  /** You have a slate of directors standing at the next meeting. */
  challenge: boolean;
  /** You have canvassed the shareholders for the next meeting. */
  canvassed: boolean;
  /** The baron has started buying to fend you off. */
  defending?: boolean;
}

export interface RailNews {
  kind: 'season' | 'dividend' | 'market' | 'report' | 'control';
  text: string;
}

export interface RailGameState {
  scenarioId: string;
  seed: number;
  year: number;
  month: number;
  rngState: number;
  cash: number;
  holdings: Record<string, number>;
  /** Business conditions: 1 normal, below 1 a slump. */
  economy: number;
  /** Market mood: multiplies fair prices. */
  market: number;
  /** Wages, coal and iron against 1865 prices. */
  costLevel: number;
  companies: Record<string, CompanyState>;
  /** Each baron's ready money for buying shares. */
  baronCash: Record<string, number>;
  /** Tons over each stretch of track last month, keyed railroad|from~to. */
  density: Record<string, number>;
  news: RailNews[];
  archive: { year: number; month: number; items: RailNews[] }[];
  worthHistory: number[];
  finished: boolean;
}

export type RailAction =
  | { type: 'buy'; railroad: string; shares: number }
  | { type: 'sell'; railroad: string; shares: number }
  | { type: 'stand'; railroad: string }
  | { type: 'canvass'; railroad: string }
  | { type: 'takeControl'; railroad: string }
  | { type: 'setRates'; railroad: string; index: number }
  | { type: 'setMaintenance'; railroad: string; policy: Maintenance }
  | { type: 'setPayout'; railroad: string; payout: number }
  | { type: 'endTurn' };

/** Lowest and highest rates a president can set, against the regional standard. */
export const RATE_RANGE = { min: 0.6, max: 1.4 };

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function trailing(results: MonthResult[], months = 12): { gross: number; expenses: number; interest: number; net: number } {
  const recent = results.slice(-months);
  return {
    gross: recent.reduce((s, r) => s + r.gross, 0),
    expenses: recent.reduce((s, r) => s + r.expenses, 0),
    interest: recent.reduce((s, r) => s + r.interest, 0),
    net: recent.reduce((s, r) => s + r.net, 0),
  };
}

export function operatingRatio(results: MonthResult[], months = 12): number {
  const t = trailing(results, months);
  return t.gross > 0 ? t.expenses / t.gross : 0;
}

export function earningsPerShare(company: CompanyState): number {
  return trailing(company.results).net / company.shares;
}

export function fairPrice(company: CompanyState, market: number): number {
  const eps = earningsPerShare(company);
  return Math.max(3, (Math.max(eps, 0) / EARNINGS_YIELD + SPECULATIVE_PREMIUM) * market);
}

export function railNetWorth(state: RailGameState): number {
  let worth = state.cash;
  for (const [id, n] of Object.entries(state.holdings)) worth += n * (state.companies[id]?.price ?? 0);
  return worth;
}

/** Price per share a trade would fill at, after its own impact. */
export function fillPrice(company: CompanyState, shares: number, side: 'buy' | 'sell'): number {
  const float = company.shares * FLOAT_SHARE;
  const impact = Math.exp((MARKET_IMPACT * shares) / float) - 1;
  // Average over the trade: half the full move.
  return company.price * (side === 'buy' ? 1 + impact / 2 : Math.max(0.05, 1 - impact / 2));
}

export function buyCost(company: CompanyState, shares: number): number {
  return fillPrice(company, shares, 'buy') * shares * (1 + COMMISSION);
}

export function sellProceeds(company: CompanyState, shares: number): number {
  return fillPrice(company, shares, 'sell') * shares * (1 - COMMISSION);
}

function rates(state: RailGameState): Rates {
  const out: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) out[id] = c.rateIndex;
  return out;
}

function noise(rng: Rng): Record<Freight, number> {
  const out = {} as Record<Freight, number>;
  for (const f of FREIGHTS) out[f] = Math.max(0.8, 1 + 0.04 * rng.gaussian());
  return out;
}

/** Runs one month of operations and records the results on each company. */
function operate(state: RailGameState, rng: Rng): void {
  const scenario = getRailScenario(state.scenarioId);
  const { network, flows } = networkFor(state.scenarioId);
  const traffic = operateMonth({
    network,
    flows,
    rates: rates(state),
    year: state.year,
    month: state.month,
    years: state.year - scenario.startYear + (state.month - 1) / 12,
    economy: state.economy,
    noise: noise(rng),
    costLevel: state.costLevel,
    costMultiplier: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, conditionCost(c.condition)])),
    upkeepMultiplier: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, UPKEEP_FOR[c.maintenance]])),
  });
  for (const [id, result] of Object.entries(traffic.results)) {
    const c = state.companies[id]!;
    c.results.push(roundResult(result));
    if (c.results.length > HISTORY) c.results.splice(0, c.results.length - HISTORY);
    c.topFlows = traffic.topFlows[id] ?? [];
    c.condition = nextCondition(c.condition, c.maintenance);
  }
  state.density = Object.fromEntries(Object.entries(traffic.density).map(([k, v]) => [k, Math.round(v)]));
}

/** Whole dollars keep the save small. */
function roundResult(r: MonthResult): MonthResult {
  const revenue = { ...r.revenue };
  for (const k of Object.keys(revenue) as (keyof typeof revenue)[]) revenue[k] = Math.round(revenue[k]);
  return {
    ...r,
    revenue,
    gross: Math.round(r.gross),
    runningCost: Math.round(r.runningCost),
    upkeep: Math.round(r.upkeep),
    expenses: Math.round(r.expenses),
    interest: Math.round(r.interest),
    net: Math.round(r.net),
    tonMiles: Math.round(r.tonMiles),
    passengerMiles: Math.round(r.passengerMiles),
  };
}

/** After June and December: publish the half-year's accounts and declare a dividend. */
function closeHalf(state: RailGameState, news: RailNews[]): void {
  const half: 1 | 2 = state.month === 6 ? 1 : 2;
  const scenario = getRailScenario(state.scenarioId);
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id]!;
    const t = trailing(c.results, 6);
    const eps = t.net / c.shares;
    const dividend = Math.max(0, Math.floor(eps * c.payout * 2) / 2);
    c.accounts.push({ year: state.year, half, gross: t.gross, expenses: t.expenses, interest: t.interest, net: t.net, earningsPerShare: eps, dividend });
    const before = c.dividend;
    c.dividend = dividend * 2;
    const held = state.holdings[rr.id] ?? 0;
    if (held > 0 && dividend > 0) state.cash += held * dividend;
    if (state.worthHistory.length > 0 && before > 0 && Math.abs(c.dividend - before) / before >= 0.25) {
      news.push({ kind: 'dividend', text: `The ${rr.name} ${c.dividend > before ? 'raises' : 'cuts'} its dividend to $${c.dividend.toFixed(2)} a share a year, from $${before.toFixed(2)}.` });
    } else if (state.worthHistory.length > 0 && before > 0 && c.dividend === 0) {
      news.push({ kind: 'dividend', text: `The ${rr.name} passes its dividend.` });
    }
  }
}

function movePrices(state: RailGameState, rng: Rng): void {
  for (const c of Object.values(state.companies)) {
    const fair = fairPrice(c, state.market);
    const next = c.price + 0.25 * (fair - c.price) + c.price * 0.025 * rng.gaussian();
    c.price = Math.max(2, Math.round(next * 8) / 8);
    c.priceHistory.push(c.price);
    if (c.priceHistory.length > HISTORY) c.priceHistory.splice(0, c.priceHistory.length - HISTORY);
  }
}

function moveConditions(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const before = state.economy;
  state.economy = Math.min(1.15, Math.max(0.8, 1 + 0.9 * (state.economy - 1) + 0.015 * rng.gaussian()));
  state.market = Math.min(1.3, Math.max(0.7, 1 + 0.85 * (state.market - 1) + 0.03 * rng.gaussian()));
  if (state.worthHistory.length > 0) {
    if (before >= 0.95 && state.economy < 0.95) news.push({ kind: 'market', text: 'Trade is slackening. Freight offerings are down along the trunk lines.' });
    if (before <= 1.05 && state.economy > 1.05) news.push({ kind: 'market', text: 'Business is brisk. The freight houses are full and the roads short of cars.' });
  }
}

function seasonNews(month: number): RailNews[] {
  if (month === 4) return [{ kind: 'season', text: 'Navigation opens on the lakes, the Erie Canal and the Hudson. Grain turns to the boats, and the railroads lose much of their through freight until winter.' }];
  if (month === 12) return [{ kind: 'season', text: 'Ice closes the canal and the Hudson. Through freight returns to the railroads for the winter.' }];
  if (month === 9) return [{ kind: 'season', text: 'The harvest is coming in. Grain shipments will build through the autumn.' }];
  return [];
}

function advance(state: RailGameState): void {
  state.month += 1;
  if (state.month > 12) {
    state.month = 1;
    state.year += 1;
  }
}

export function newRailGame(scenarioId: string, seed: number): RailGameState {
  const scenario = getRailScenario(scenarioId);
  const state: RailGameState = {
    baronCash: Object.fromEntries(scenario.barons.map((b) => [b.id, b.cash ?? 0])),
    scenarioId,
    seed,
    year: scenario.startYear - 1,
    month: 1,
    rngState: seed >>> 0,
    cash: scenario.startingCash,
    holdings: {},
    economy: 1,
    market: 1,
    costLevel: 1,
    companies: {},
    density: {},
    news: [],
    archive: [],
    worthHistory: [],
    finished: false,
  };
  scenario.railroads.forEach((rr, i) => {
    const shares = Math.round(rr.stock / PAR);
    const holder = rr.baron ?? BOARD;
    state.companies[rr.id] = {
      controller: holder,
      stakes: { [holder]: Math.round(shares * (rr.insiders ?? 0.1)) },
      condition: rr.condition ?? 0.7,
      maintenance: 'normal',
      payout: PAYOUT,
      meetingMonth: ((i * 5) % 12) + 1,
      challenge: false,
      canvassed: false,
      shares,
      price: PAR,
      priceHistory: [],
      dividend: 0,
      results: [],
      accounts: [],
      rateIndex: rr.rateIndex ?? 1,
      topFlows: [],
    };
  });
  // Run the year before the game so every company has a record to judge it by.
  const rng = new Rng(state.rngState);
  for (let m = 1; m <= 12; m++) {
    state.month = m;
    operate(state, rng);
    if (m === 6 || m === 12) closeHalf(state, []);
  }
  for (const c of Object.values(state.companies)) {
    c.price = Math.round(fairPrice(c, 1) * 8) / 8;
    c.priceHistory = [c.price];
  }
  state.year = scenario.startYear;
  state.month = 1;
  state.rngState = rng.state;
  state.news = [{ kind: 'report', text: `January ${scenario.startYear}. The war is ending and the railroads are worn out from carrying it. ${scenario.railroads.length} companies work the lines between New York and Chicago. You have $${scenario.startingCash.toLocaleString('en-US')} and no railroad.` }];
  state.worthHistory = [railNetWorth(state)];
  return state;
}

export function railStep(state: RailGameState, action: RailAction): RailGameState {
  if (state.finished) return state;
  switch (action.type) {
    case 'buy': {
      const c = state.companies[action.railroad];
      const n = Math.floor(action.shares);
      if (!c || n <= 0 || n > publicShares(state, action.railroad)) return state;
      const cost = buyCost(c, n);
      if (cost > state.cash) return state;
      const next = structuredClone(state);
      next.cash -= cost;
      next.holdings[action.railroad] = (next.holdings[action.railroad] ?? 0) + n;
      const nc = next.companies[action.railroad]!;
      nc.price = Math.round(fillPrice(c, n, 'buy') * 8) / 8;
      return next;
    }
    case 'sell': {
      const c = state.companies[action.railroad];
      const held = state.holdings[action.railroad] ?? 0;
      const n = Math.min(Math.floor(action.shares), held);
      if (!c || n <= 0) return state;
      const next = structuredClone(state);
      next.cash += sellProceeds(c, n);
      next.holdings[action.railroad] = held - n;
      if (next.holdings[action.railroad] === 0) delete next.holdings[action.railroad];
      next.companies[action.railroad]!.price = Math.round(fillPrice(c, n, 'sell') * 8) / 8;
      return next;
    }
    case 'stand': {
      if (!canStand(state, action.railroad)) return state;
      const next = structuredClone(state);
      next.cash -= STAND_COST;
      next.companies[action.railroad]!.challenge = true;
      return next;
    }
    case 'canvass': {
      if (!canCanvass(state, action.railroad)) return state;
      const next = structuredClone(state);
      next.cash -= canvassCost(state, action.railroad);
      next.companies[action.railroad]!.canvassed = true;
      return next;
    }
    case 'takeControl': {
      if (!canTakeControl(state, action.railroad)) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      const scenario = getRailScenario(state.scenarioId);
      const rr = scenario.railroads.find((r) => r.id === action.railroad)!;
      next.news.push({ kind: 'control', text: `With a majority of the shares you call a special meeting of the ${rr.name} and take the chair from ${controllerName(scenario, c.controller)}.` });
      c.controller = PLAYER;
      c.challenge = false;
      c.canvassed = false;
      return next;
    }
    case 'setRates':
    case 'setMaintenance':
    case 'setPayout': {
      const c = state.companies[action.railroad];
      if (!c || c.controller !== PLAYER || state.finished) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.type === 'setRates') nc.rateIndex = Math.min(RATE_RANGE.max, Math.max(RATE_RANGE.min, action.index));
      if (action.type === 'setMaintenance') nc.maintenance = action.policy;
      if (action.type === 'setPayout') nc.payout = Math.min(1, Math.max(0, action.payout));
      return next;
    }
    case 'endTurn':
      return endTurn(state);
  }
}

function endTurn(state: RailGameState): RailGameState {
  const next = structuredClone(state);
  const rng = new Rng(next.rngState);
  const news: RailNews[] = [];
  operate(next, rng);
  if (next.month === 6 || next.month === 12) closeHalf(next, news);
  const scenario0 = getRailScenario(next.scenarioId);
  defendLines(next, scenario0, news, (id, shares) => {
    const c = next.companies[id]!;
    const cost = fillPrice(c, shares, 'buy') * shares;
    c.price = Math.round(fillPrice(c, shares, 'buy') * 8) / 8;
    return cost;
  });
  movePrices(next, rng);
  holdMeetings(next, scenario0, news);
  moveConditions(next, rng, news);

  const scenario = getRailScenario(next.scenarioId);
  if (next.year === scenario.endYear && next.month === 12) {
    next.finished = true;
  } else {
    advance(next);
    news.unshift(...seasonNews(next.month));
    if (next.month === 1) {
      for (const c of Object.values(next.companies)) c.rateIndex *= YEARLY_RATE_DRIFT;
      next.costLevel *= YEARLY_COST_DRIFT;
    }
  }
  next.archive.unshift({ year: state.year, month: state.month, items: state.news });
  if (next.archive.length > 36) next.archive.length = 36;
  next.news = news;
  next.worthHistory.push(railNetWorth(next));
  next.rngState = rng.state;
  return next;
}

/** Whether the boats are running this month, for the dateline. */
export function navigationOpen(state: RailGameState): boolean {
  return waterOpen(state.month);
}
