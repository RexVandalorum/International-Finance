import { nextGaussian } from './rng';
import { london1844 } from './scenarios/london1844';
import type { Action, GameState, InstrumentDef, ScenarioDef } from './types';

export const scenarios: Record<string, ScenarioDef> = {
  [london1844.id]: london1844,
};

/** Broker's commission on every trade, as a fraction of its value. */
export const COMMISSION = 0.005;

/** How much of the market's mood carries over to the next month. */
const SENTIMENT_DECAY = 0.85;

/** How strongly sentiment moves each kind of asset per month. */
const SENTIMENT_SENSITIVITY: Record<InstrumentDef['kind'], number> = {
  bond: 0.003,
  bank: 0.015,
  railway: 0.04,
  commodity: 0.005,
};

export function getScenario(id: string): ScenarioDef {
  const scenario = scenarios[id];
  if (!scenario) throw new Error(`Unknown scenario: ${id}`);
  return scenario;
}

export function newGame(scenarioId: string, seed: number): GameState {
  const scenario = getScenario(scenarioId);
  const markets: GameState['markets'] = {};
  for (const inst of scenario.instruments) {
    markets[inst.id] = { price: inst.startPrice, fundamental: inst.startPrice, history: [inst.startPrice] };
  }
  const state: GameState = {
    scenarioId,
    year: scenario.startYear,
    month: scenario.startMonth,
    cash: scenario.startingCash,
    holdings: {},
    markets,
    sentiment: 0,
    news: [],
    rngState: seed >>> 0,
    finished: false,
  };
  return applyEvents(state, scenario);
}

/** Apply one player action and return the new state. The input is never mutated. */
export function step(state: GameState, action: Action): GameState {
  if (state.finished) return state;
  switch (action.type) {
    case 'buy':
      return buy(state, action.instrumentId, action.units);
    case 'sell':
      return sell(state, action.instrumentId, action.units);
    case 'endTurn':
      return advanceMonth(state);
  }
}

export function netWorth(state: GameState): number {
  let total = state.cash;
  for (const [id, holding] of Object.entries(state.holdings)) {
    total += holding.units * (state.markets[id]?.price ?? 0);
  }
  return total;
}

function buy(state: GameState, id: string, units: number): GameState {
  const market = state.markets[id];
  if (!market || units <= 0 || !Number.isInteger(units)) return state;
  const cost = units * market.price * (1 + COMMISSION);
  if (cost > state.cash) return state;
  const held = state.holdings[id] ?? { units: 0, costBasis: 0 };
  return {
    ...state,
    cash: state.cash - cost,
    holdings: { ...state.holdings, [id]: { units: held.units + units, costBasis: held.costBasis + cost } },
  };
}

function sell(state: GameState, id: string, units: number): GameState {
  const market = state.markets[id];
  const held = state.holdings[id];
  if (!market || !held || units <= 0 || !Number.isInteger(units) || units > held.units) return state;
  const proceeds = units * market.price * (1 - COMMISSION);
  const remaining = held.units - units;
  const holdings = { ...state.holdings };
  if (remaining === 0) delete holdings[id];
  else holdings[id] = { units: remaining, costBasis: held.costBasis * (remaining / held.units) };
  return { ...state, cash: state.cash + proceeds, holdings };
}

function advanceMonth(state: GameState): GameState {
  const scenario = getScenario(state.scenarioId);

  // Pay one month of coupons and dividends on what the player holds.
  let cash = state.cash;
  for (const inst of scenario.instruments) {
    const held = state.holdings[inst.id];
    if (held) cash += (held.units * inst.annualIncome) / 12;
  }

  // Move every price: pulled toward its fundamental, pushed by mood and noise.
  let rng = state.rngState;
  const markets: GameState['markets'] = {};
  for (const inst of scenario.instruments) {
    const m = state.markets[inst.id]!;
    const [noise, nextRng] = nextGaussian(rng);
    rng = nextRng;
    const logChange =
      inst.meanReversion * Math.log(m.fundamental / m.price) +
      SENTIMENT_SENSITIVITY[inst.kind] * state.sentiment * 10 +
      inst.volatility * noise;
    const price = round2(m.price * Math.exp(logChange));
    markets[inst.id] = { ...m, price, history: [...m.history, price] };
  }

  let { year, month } = state;
  month += 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  const finished = year > scenario.endYear || (year === scenario.endYear && month > scenario.endMonth);

  const next: GameState = {
    ...state,
    year,
    month,
    cash,
    markets,
    sentiment: state.sentiment * SENTIMENT_DECAY,
    news: [],
    rngState: rng,
    finished,
  };
  return finished ? next : applyEvents(next, scenario);
}

/** Fire any scripted events dated for the current month. */
function applyEvents(state: GameState, scenario: ScenarioDef): GameState {
  const due = scenario.events.filter((e) => e.year === state.year && e.month === state.month);
  if (due.length === 0) return state;
  const markets = { ...state.markets };
  let sentiment = state.sentiment;
  for (const event of due) {
    for (const [id, factor] of Object.entries(event.fundamentalShocks ?? {})) {
      const m = markets[id];
      if (m) markets[id] = { ...m, fundamental: m.fundamental * factor };
    }
    sentiment = clamp(sentiment + (event.sentimentShift ?? 0), -1, 1);
  }
  return { ...state, markets, sentiment, news: due.map((e) => e.headline) };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
