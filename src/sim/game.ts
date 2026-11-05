import { publishReport, recordReceipts, seedHistory } from './accounts';
import { Rng } from './rng';
import { london1844 } from './scenarios/london1844';
import type {
  Action,
  GameState,
  InstrumentDef,
  MarketState,
  NewsItem,
  NewsKind,
  Region,
  RivalDef,
  RivalState,
  ScenarioDef,
  Sector,
} from './types';

export const scenarios: Record<string, ScenarioDef> = {
  [london1844.id]: london1844,
};

// ---------------------------------------------------------------------------
// Tuning. Everything a designer might want to tweak lives here.
// ---------------------------------------------------------------------------

/** Broker's commission on every trade, as a fraction of its value. */
export const COMMISSION = 0.005;
/** Buying the whole float would raise the price by e^IMPACT (about 65%). */
export const MARKET_IMPACT = 0.5;
/** How much of the market's mood carries over to the next month. */
const SENTIMENT_DECAY = 0.85;
/** How strongly market-wide sentiment moves each sector per month. */
const SENTIMENT_SENSITIVITY: Record<Sector, number> = {
  government: 0.002,
  banking: 0.006,
  railway: 0.016,
  shipping: 0.008,
  insurance: 0.004,
  commodity: 0.003,
};
/** How strongly a region's or sector's own mood moves its prices per month. */
const MOOD_WEIGHT = 0.015;
/** A defaulted bond's fundamental value falls to this share. */
const DEFAULT_HAIRCUT = 0.4;
/** A bond that resumes payment recovers by this multiple. */
const RESUMPTION_BOOST = 1.8;

export const REGIONS: Region[] = ['britain', 'france', 'spain', 'russia', 'usa'];
export const SECTORS: Sector[] = ['government', 'railway', 'banking', 'shipping', 'insurance', 'commodity'];

export const AGENT_MONTHLY_FEE = 25;
const AGENT_ACCURACY = 0.8;
const FALSE_RUMOUR_CHANCE = 0.3;
const FALSE_RUMOUR_PUSH = 0.06;

export const PROMOTION = {
  cost: 1_500,
  lastYear: 1847,
  actMonths: 4,
  decideMonths: 12,
  buildCost: 3_000,
  buildMonths: 24,
  par: 10,
  float: 20_000,
  founderShares: 1_000,
  name: 'Grand Northern Junction Railway',
  instrumentId: 'player-line',
} as const;

export const CORNER = {
  /** Owning this share of the float starts the rumour mill. */
  watchShare: 0.25,
  /** Owning this share of the float lets the player call in the shorts. */
  springShare: 0.6,
  /** The rival may issue fresh shares to break the corner above this share. */
  rivalDefenceShare: 0.4,
  lawsuitChance: 0.35,
  lawsuitShare: 0.25,
} as const;

const GAZETTE_LENGTH = 120;

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function getScenario(id: string): ScenarioDef {
  const scenario = scenarios[id];
  if (!scenario) throw new Error(`Unknown scenario: ${id}`);
  return scenario;
}

export function instrumentsOf(state: GameState): InstrumentDef[] {
  return [...getScenario(state.scenarioId).instruments, ...state.extraInstruments];
}

/** What the instrument pays a year right now: nothing while in default. */
export function currentIncome(state: GameState, inst: InstrumentDef): number {
  const m = state.markets[inst.id];
  if (!m || m.defaulted) return 0;
  return m.dividend;
}

export function rivalDef(state: GameState, id: string): RivalDef {
  const def = getScenario(state.scenarioId).rivals.find((r) => r.id === id);
  if (!def) throw new Error(`Unknown rival: ${id}`);
  return def;
}

export function netWorth(state: GameState): number {
  let total = state.cash;
  for (const [id, holding] of Object.entries(state.holdings)) {
    total += holding.units * (state.markets[id]?.price ?? 0);
  }
  return total;
}

export function rivalWorth(state: GameState, rival: RivalState): number {
  let total = rival.cash;
  for (const [id, units] of Object.entries(rival.holdings)) total += units * (state.markets[id]?.price ?? 0);
  return total;
}

/** The player's share of an instrument's float, 0..1. */
export function ownership(state: GameState, id: string): number {
  const market = state.markets[id];
  const held = state.holdings[id]?.units ?? 0;
  return market ? held / market.float : 0;
}

/** Average price for trading `units` (negative to sell), including market impact. */
export function quote(market: MarketState, units: number): number {
  return market.price * Math.exp((MARKET_IMPACT * units) / market.float / 2);
}

export function canPromote(state: GameState): boolean {
  return !state.finished && state.venture === null && state.year <= PROMOTION.lastYear && state.cash >= PROMOTION.cost;
}

export function canBuild(state: GameState): boolean {
  return !state.finished && state.venture?.stage === 'floated' && state.cash >= PROMOTION.buildCost;
}

export function canSpringCorner(state: GameState): boolean {
  const c = state.corner;
  if (state.finished || !c || c.sprung || c.exposed) return false;
  const market = state.markets[c.instrumentId];
  return !!market && market.shortInterest > 0 && ownership(state, c.instrumentId) >= CORNER.springShare;
}

/** The price the shorts would have to pay if the corner were sprung now. */
export function squeezePrice(state: GameState, id: string): number {
  const market = state.markets[id];
  if (!market) return 0;
  return round2(market.price * (1 + 3 * Math.max(0, ownership(state, id) - 0.5)));
}

export interface FinalScore {
  worth: number;
  title: string;
}

export function finalScore(state: GameState): FinalScore {
  const worth = netWorth(state);
  let title =
    worth < 10_000 ? 'A ruined speculator'
    : worth < 25_000 ? 'A comfortable man of business'
    : worth < 75_000 ? 'A name in the City'
    : worth < 200_000 ? 'A merchant prince'
    : 'The new Railway King';
  if (state.reputation.notoriety >= 50) title += ', of very ill repute';
  else if (state.reputation.respectability >= 40) title += ', welcome in every drawing room';
  return { worth, title };
}

// ---------------------------------------------------------------------------
// Game setup and actions
// ---------------------------------------------------------------------------

export function newGame(scenarioId: string, seed: number): GameState {
  const scenario = getScenario(scenarioId);
  const markets: GameState['markets'] = {};
  for (const inst of scenario.instruments) {
    markets[inst.id] = {
      price: inst.startPrice,
      fundamental: inst.startPrice,
      history: [inst.startPrice],
      float: inst.float,
      shortInterest: inst.shortInterest ?? 0,
      rumourPush: 0,
      defaulted: inst.startsDefaulted ?? false,
      dividend: inst.annualIncome,
      reports: [],
      receipts: [],
      cooked: (inst.company?.cooked ?? 0) > 0,
    };
  }
  const rivals: RivalState[] = scenario.rivals.map((r) => ({
    id: r.id,
    cash: r.startingCash,
    holdings: { [r.favourite]: Math.round((markets[r.favourite]?.float ?? 0) * 0.1) },
    active: true,
    counteredCorner: false,
  }));
  const state: GameState = {
    scenarioId,
    year: scenario.startYear,
    month: scenario.startMonth,
    cash: scenario.startingCash,
    holdings: {},
    extraInstruments: [],
    markets,
    sentiment: 0,
    moods: Object.fromEntries([...REGIONS, ...SECTORS].map((k) => [k, 0])) as GameState['moods'],
    news: [],
    gazette: [],
    rivals,
    venture: null,
    corner: null,
    pendingFine: 0,
    hasAgent: false,
    reputation: { respectability: 10, notoriety: 0 },
    worthHistory: [scenario.startingCash],
    rngState: seed >>> 0,
    finished: false,
  };
  const rng = new Rng(state.rngState);
  for (const inst of scenario.instruments) seedHistory(inst, state.markets[inst.id]!, scenario.startYear, rng);
  publishMonth(state, scenario, rng);
  state.rngState = rng.state;
  return state;
}

/**
 * Apply one player action and return the new state. The input is never
 * mutated; a refused action returns the very same object.
 */
export function step(state: GameState, action: Action): GameState {
  if (state.finished) return state;
  switch (action.type) {
    case 'buy':
      return trade(state, action.instrumentId, action.units);
    case 'sell':
      return trade(state, action.instrumentId, -action.units);
    case 'promote':
      return promote(state);
    case 'build':
      return build(state);
    case 'springCorner':
      return springCorner(state);
    case 'toggleAgent':
      return { ...state, hasAgent: !state.hasAgent };
    case 'endTurn':
      return advanceMonth(state);
  }
}

/** Buy (positive units) or sell (negative units) at market, with impact and commission. */
function trade(state: GameState, id: string, units: number): GameState {
  const market = state.markets[id];
  if (!market || units === 0 || !Number.isInteger(units)) return state;
  const held = state.holdings[id] ?? { units: 0, costBasis: 0 };
  if (held.units + units < 0 || held.units + units > market.float) return state;

  const avg = quote(market, units);
  if (units > 0) {
    const cost = units * avg * (1 + COMMISSION);
    if (cost > state.cash) return state;
    const s = structuredClone(state);
    moveMarket(s.markets[id]!, units);
    s.cash -= cost;
    s.holdings[id] = { units: held.units + units, costBasis: held.costBasis + cost };
    return s;
  }

  const s = structuredClone(state);
  moveMarket(s.markets[id]!, units);
  s.cash += -units * avg * (1 - COMMISSION);
  const remaining = held.units + units;
  if (remaining === 0) delete s.holdings[id];
  else s.holdings[id] = { units: remaining, costBasis: held.costBasis * (remaining / held.units) };
  return s;
}

function promote(state: GameState): GameState {
  if (!canPromote(state)) return state;
  const s = structuredClone(state);
  s.cash -= PROMOTION.cost;
  s.venture = {
    stage: 'seeking-act',
    name: PROMOTION.name,
    instrumentId: PROMOTION.instrumentId,
    monthsLeft: PROMOTION.actMonths,
    founderShares: PROMOTION.founderShares,
  };
  publish(s, 'report', `You lodge a bill in Parliament for the ${PROMOTION.name}`);
  return s;
}

function build(state: GameState): GameState {
  if (!canBuild(state)) return state;
  const s = structuredClone(state);
  const v = s.venture!;
  s.cash -= PROMOTION.buildCost;
  v.stage = 'building';
  v.monthsLeft = PROMOTION.buildMonths;
  s.markets[v.instrumentId]!.fundamental = PROMOTION.par;
  s.reputation.respectability += 5;
  publish(s, 'report', `Navvies break ground on the ${v.name}; the directors promise trains within two years`);
  return clampReputation(s);
}

function springCorner(state: GameState): GameState {
  if (!canSpringCorner(state)) return state;
  const s = structuredClone(state);
  const rng = new Rng(s.rngState);
  const corner = s.corner!;
  const id = corner.instrumentId;
  const market = s.markets[id]!;
  const held = s.holdings[id]!;
  const name = instrumentsOf(s).find((i) => i.id === id)?.name ?? id;

  const price = squeezePrice(s, id);
  const units = Math.min(market.shortInterest, held.units);
  const proceeds = units * price * (1 - COMMISSION);
  s.cash += proceeds;
  const remaining = held.units - units;
  if (remaining === 0) delete s.holdings[id];
  else s.holdings[id] = { units: remaining, costBasis: held.costBasis * (remaining / held.units) };
  market.shortInterest = 0;
  market.price = price;
  corner.sprung = true;
  s.reputation.notoriety += 25;
  s.reputation.respectability -= 15;
  publish(s, 'scandal', `The ${name} corner is sprung! The bears settle at £${price.toFixed(2)} a share`);

  if (rng.chance(CORNER.lawsuitChance)) {
    s.pendingFine = Math.round(proceeds * CORNER.lawsuitShare);
    publish(s, 'scandal', `Ruined bears take you to Chancery over the ${name} corner`);
  }
  s.rngState = rng.state;
  return clampReputation(s);
}

// ---------------------------------------------------------------------------
// The monthly turn
// ---------------------------------------------------------------------------

function advanceMonth(state: GameState): GameState {
  const scenario = getScenario(state.scenarioId);
  const s = structuredClone(state);
  const rng = new Rng(s.rngState);
  s.news = [];
  const instruments = instrumentsOf(s);

  // Bills and income.
  if (s.pendingFine > 0) {
    s.cash -= s.pendingFine;
    publish(s, 'scandal', `The Court of Chancery awards £${s.pendingFine.toLocaleString('en-GB')} against you`);
    s.pendingFine = 0;
  }
  if (s.hasAgent) s.cash -= AGENT_MONTHLY_FEE;
  for (const inst of instruments) {
    const held = s.holdings[inst.id];
    if (held) s.cash += (held.units * currentIncome(s, inst)) / 12;
  }

  // Rivals trade, then every price moves.
  for (const rival of s.rivals) rivalTurn(s, rival, rng);
  for (const inst of instruments) {
    const m = s.markets[inst.id]!;
    const logChange =
      inst.meanReversion * Math.log(m.fundamental / m.price) +
      SENTIMENT_SENSITIVITY[inst.sector] * s.sentiment * 10 +
      MOOD_WEIGHT * (s.moods[inst.region] + s.moods[inst.sector]) +
      inst.volatility * rng.gaussian() +
      m.rumourPush;
    m.price = round2(Math.max(0.05, m.price * Math.exp(logChange)));
    m.rumourPush = 0;
    m.history.push(m.price);
  }

  // Companies publish receipts every month and accounts every half year.
  for (const inst of instruments) {
    const m = s.markets[inst.id]!;
    recordReceipts(inst, m, rng);
    if (s.month === 6 || s.month === 12) {
      const { before, after } = publishReport(inst, m, s.year, s.month === 6 ? 1 : 2, rng);
      if (before > 0 && Math.abs(after - before) / before >= 0.1) {
        const money = (n: number) => `£${n.toFixed(2)}`;
        publish(s, 'report', `${inst.name} ${after > before ? 'raises' : after === 0 ? 'passes' : 'cuts'} its dividend${after > 0 ? ` from ${money(before)} to ${money(after)} a share a year` : ''}`);
      }
    }
  }

  ventureTurn(s, rng);
  cornerTurn(s, rng);
  defaultTurn(s, rng);

  s.month += 1;
  if (s.month > 12) {
    s.month = 1;
    s.year += 1;
  }
  s.sentiment *= SENTIMENT_DECAY;
  for (const key of Object.keys(s.moods) as (Region | Sector)[]) s.moods[key] *= SENTIMENT_DECAY;
  s.finished = s.year > scenario.endYear || (s.year === scenario.endYear && s.month > scenario.endMonth);
  if (!s.finished) publishMonth(s, scenario, rng);

  s.worthHistory.push(round2(netWorth(s)));
  s.rngState = rng.state;
  return clampReputation(s);
}

/** Fire this month's scripted events and print this month's rumours. */
function publishMonth(s: GameState, scenario: ScenarioDef, rng: Rng) {
  const now = monthIndex(s.year, s.month);

  for (const event of scenario.events) {
    if (monthIndex(event.year, event.month) !== now) continue;
    for (const [id, factor] of Object.entries(event.fundamentalShocks ?? {})) {
      const m = s.markets[id];
      if (m) m.fundamental *= factor;
    }
    for (const [sector, factor] of Object.entries(event.sectorShocks ?? {})) {
      for (const inst of instrumentsOf(s)) {
        if (inst.sector === sector) s.markets[inst.id]!.fundamental *= factor;
      }
    }
    for (const [key, shift] of Object.entries(event.moodShifts ?? {})) {
      const k = key as Region | Sector;
      s.moods[k] = clamp(s.moods[k] + shift, -1, 1);
    }
    for (const id of event.defaults ?? []) setDefaulted(s, id, true, false);
    for (const id of event.resumes ?? []) setDefaulted(s, id, false, false);
    for (const id of event.exposes ?? []) {
      const m = s.markets[id];
      if (m) m.cooked = false;
    }
    s.sentiment = clamp(s.sentiment + (event.sentimentShift ?? 0), -1, 1);
    if (event.rivalExit) {
      const rival = s.rivals.find((r) => r.id === event.rivalExit);
      if (rival?.active) {
        for (const [id, units] of Object.entries(rival.holdings)) {
          const m = s.markets[id];
          if (!m || units <= 0) continue;
          rival.cash += units * quote(m, -units);
          moveMarket(m, -units);
        }
        rival.holdings = {};
        rival.active = false;
      }
    }
    publish(s, 'event', event.headline);
  }

  for (const event of scenario.events) {
    if (event.rumour && monthIndex(event.year, event.month) - event.rumour.monthsBefore === now) {
      printRumour(s, rng, event.rumour.text, true);
    }
  }

  if (rng.chance(FALSE_RUMOUR_CHANCE)) {
    const targets = instrumentsOf(s).filter((i) => ['railway', 'banking', 'shipping', 'insurance'].includes(i.sector));
    const target = rng.pick(targets);
    const template = rng.pick(scenario.falseRumours);
    printRumour(s, rng, template.text.replace('{name}', target.name), false);
    s.markets[target.id]!.rumourPush += FALSE_RUMOUR_PUSH * template.direction;
  }
}

function printRumour(s: GameState, rng: Rng, headline: string, isTrue: boolean) {
  const item: NewsItem = { year: s.year, month: s.month, kind: 'rumour', headline, isTrue };
  if (s.hasAgent) {
    const right = rng.chance(AGENT_ACCURACY);
    item.agentView = right === isTrue ? 'credible' : 'doubtful';
  }
  pushNews(s, item);
}

/**
 * A rival props up their favourite line, rides the mania in other railways,
 * and sells when the mood turns. Their trades move prices like the player's.
 */
function rivalTurn(s: GameState, rival: RivalState, rng: Rng) {
  if (!rival.active) return;
  const def = rivalDef(s, rival.id);
  for (const inst of instrumentsOf(s)) {
    if (!def.sectors.includes(inst.sector) || inst.id === s.corner?.instrumentId) continue;
    const m = s.markets[inst.id]!;
    const held = rival.holdings[inst.id] ?? 0;
    let units = 0;
    if (inst.id === def.favourite) {
      if (s.sentiment > -0.2 && held < m.float * 0.15) units = Math.floor((rival.cash * 0.08) / m.price);
    } else if (s.sentiment > 0.15 && m.price < m.fundamental * 1.2) {
      units = Math.floor((rival.cash * 0.04) / m.price);
    } else if (s.sentiment < -0.15 && held > 0) {
      units = -Math.ceil(held * 0.25);
    }
    units = Math.max(-held, Math.min(units, Math.floor(m.float * 0.15) - held));
    if (units === 0) continue;
    const avg = quote(m, units);
    if (units > 0 && units * avg > rival.cash) continue;
    rival.cash -= units * avg;
    rival.holdings[inst.id] = held + units;
    moveMarket(m, units);
    if (Math.abs(units) >= m.float * 0.02 && rng.chance(0.6)) {
      publish(s, 'report', `${def.name} is said to be ${units > 0 ? 'buying' : 'selling'} ${inst.name} heavily`);
    }
  }
}

function ventureTurn(s: GameState, rng: Rng) {
  const v = s.venture;
  if (!v || v.stage === 'rejected' || v.stage === 'complete' || v.stage === 'abandoned') return;
  v.monthsLeft -= 1;
  if (v.monthsLeft > 0) return;

  if (v.stage === 'seeking-act') {
    const p = clamp(0.5 + 0.4 * s.sentiment + s.reputation.respectability / 200, 0.1, 0.95);
    if (!rng.chance(p)) {
      v.stage = 'rejected';
      publish(s, 'report', `Parliament throws out the ${v.name} bill`);
      return;
    }
    const price = round2(clamp(PROMOTION.par * (1 + 1.5 * s.sentiment), PROMOTION.par * 0.6, PROMOTION.par * 2.5));
    s.extraInstruments.push({
      id: v.instrumentId, name: v.name, sector: 'railway', region: 'britain', unit: 'per share', startPrice: price, annualIncome: 0,
      volatility: 0.06, meanReversion: 0.15, float: PROMOTION.float, blurb: 'Your own line. You hold the founder’s shares.',
    });
    s.markets[v.instrumentId] = { price, fundamental: PROMOTION.par * 0.7, history: [price], float: PROMOTION.float, shortInterest: 0, rumourPush: 0, defaulted: false, dividend: 0, reports: [], receipts: [], cooked: false };
    s.holdings[v.instrumentId] = { units: v.founderShares, costBasis: 0 };
    v.stage = 'floated';
    v.monthsLeft = PROMOTION.decideMonths;
    publish(s, 'report', `The ${v.name} Act receives royal assent; scrip opens at £${price.toFixed(2)}`);
  } else if (v.stage === 'floated') {
    v.stage = 'abandoned';
    s.markets[v.instrumentId]!.fundamental = 0.5;
    const soldOut = (s.holdings[v.instrumentId]?.units ?? 0) < v.founderShares / 2;
    if (soldOut) {
      s.reputation.notoriety += 10;
      s.reputation.respectability -= 5;
    }
    publish(s, 'scandal', `The ${v.name} is abandoned unbuilt${soldOut ? ', and its promoter has long since sold out' : ''}`);
  } else if (v.stage === 'building') {
    v.stage = 'complete';
    s.markets[v.instrumentId]!.fundamental = 13;
    const def = s.extraInstruments.find((i) => i.id === v.instrumentId);
    if (def) def.annualIncome = 0.6;
    s.markets[v.instrumentId]!.dividend = 0.6;
    s.reputation.respectability += 10;
    publish(s, 'report', `The first train runs on the ${v.name}; a dividend of 6% is declared`);
  }
}

function cornerTurn(s: GameState, rng: Rng) {
  const candidates = instrumentsOf(s).filter((i) => (s.markets[i.id]?.shortInterest ?? 0) > 0);
  if (!s.corner) {
    const target = candidates.find((i) => ownership(s, i.id) >= CORNER.watchShare);
    if (target) s.corner = { instrumentId: target.id, exposed: false, sprung: false };
    return;
  }
  const c = s.corner;
  if (c.sprung || c.exposed) return;
  const own = ownership(s, c.instrumentId);
  if (own < CORNER.watchShare) {
    s.corner = null;
    return;
  }
  const m = s.markets[c.instrumentId]!;
  const name = instrumentsOf(s).find((i) => i.id === c.instrumentId)?.name ?? c.instrumentId;

  // A rival may water the stock to break the corner.
  const rival = s.rivals.find((r) => r.active && !r.counteredCorner);
  if (rival && own >= CORNER.rivalDefenceShare && rng.chance(0.2)) {
    const fresh = Math.round(m.float * 0.4);
    m.float += fresh;
    m.fundamental *= 0.85;
    m.price = round2(m.price * 0.85);
    rival.counteredCorner = true;
    publish(s, 'scandal', `${rivalDef(s, rival.id).name}, scenting a corner, persuades the ${name} board to issue ${fresh.toLocaleString('en-GB')} fresh shares`);
    return;
  }

  // The longer and larger the position, the likelier the Exchange notices.
  const p = clamp((own - CORNER.watchShare) * 0.4 + s.reputation.notoriety / 400, 0, 0.5);
  if (rng.chance(p)) {
    c.exposed = true;
    moveMarket(m, m.shortInterest);
    m.shortInterest = 0;
    s.reputation.notoriety += 10;
    publish(s, 'scandal', `Your buying of ${name} is the talk of the Exchange; the bears scramble to cover`);
  }
}

/**
 * Governments in poor odour may suspend interest; those in default may
 * resume once their region recovers.
 */
function defaultTurn(s: GameState, rng: Rng) {
  for (const inst of instrumentsOf(s)) {
    const m = s.markets[inst.id]!;
    const mood = s.moods[inst.region];
    if (!m.defaulted && inst.defaultRisk) {
      if (rng.chance(inst.defaultRisk * (1 + 4 * Math.max(0, -mood)))) setDefaulted(s, inst.id, true, true);
    } else if (m.defaulted && inst.resumeChance && mood >= -0.1) {
      if (rng.chance(inst.resumeChance)) setDefaulted(s, inst.id, false, true);
    }
  }
}

/** Put an instrument into default or out of it, adjusting its value. */
function setDefaulted(s: GameState, id: string, on: boolean, announce: boolean) {
  const m = s.markets[id];
  const inst = instrumentsOf(s).find((i) => i.id === id);
  if (!m || !inst || m.defaulted === on) return;
  m.defaulted = on;
  m.fundamental *= on ? DEFAULT_HAIRCUT : RESUMPTION_BOOST;
  if (announce) {
    publish(s, on ? 'scandal' : 'event', on ? `${inst.name}: interest payments are suspended` : `${inst.name}: payment of interest is to resume`);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Shift a price for a trade of `units` (negative to sell). */
function moveMarket(m: MarketState, units: number) {
  m.price = round2(Math.max(0.05, m.price * Math.exp((MARKET_IMPACT * units) / m.float)));
}

function publish(s: GameState, kind: NewsKind, headline: string) {
  pushNews(s, { year: s.year, month: s.month, kind, headline });
}

function pushNews(s: GameState, item: NewsItem) {
  s.news.unshift(item);
  s.gazette.unshift(item);
  if (s.gazette.length > GAZETTE_LENGTH) s.gazette.length = GAZETTE_LENGTH;
}

function clampReputation(s: GameState): GameState {
  s.reputation.respectability = clamp(s.reputation.respectability, 0, 100);
  s.reputation.notoriety = clamp(s.reputation.notoriety, 0, 100);
  return s;
}

function monthIndex(year: number, month: number): number {
  return year * 12 + month - 1;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
