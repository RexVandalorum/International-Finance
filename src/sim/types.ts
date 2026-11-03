/** Money is held in pounds as a plain number in the prototype. */
export type Pounds = number;

export type InstrumentKind = 'bond' | 'railway' | 'bank' | 'commodity';

/** Static description of something the player can trade. */
export interface InstrumentDef {
  id: string;
  name: string;
  kind: InstrumentKind;
  /** Price unit shown to the player, e.g. "per £100 stock" or "per quarter". */
  unit: string;
  /** Opening market price. */
  startPrice: Pounds;
  /** Annual income per unit (coupon or dividend), paid monthly. */
  annualIncome: Pounds;
  /** Monthly price volatility as a fraction of price (0.02 = 2%). */
  volatility: number;
  /** How strongly the price is pulled back toward its fundamental value each month (0..1). */
  meanReversion: number;
}

/** The part of an instrument that changes during play. */
export interface MarketState {
  price: Pounds;
  /** What the instrument is "really" worth. Hidden from the player. */
  fundamental: Pounds;
  /** Price history, oldest first, one entry per month. */
  history: Pounds[];
}

/** A dated, scripted historical event. */
export interface ScenarioEvent {
  year: number;
  /** 1 = January ... 12 = December. */
  month: number;
  headline: string;
  /** Multiplies the fundamental value of listed instruments, e.g. { 'wheat': 1.3 }. */
  fundamentalShocks?: Record<string, number>;
  /** Shifts market-wide sentiment, -1 (panic) .. +1 (mania). */
  sentimentShift?: number;
}

export interface ScenarioDef {
  id: string;
  name: string;
  city: string;
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  startingCash: Pounds;
  instruments: InstrumentDef[];
  events: ScenarioEvent[];
}

export interface Holding {
  units: number;
  /** Total paid for the units currently held, for showing profit and loss. */
  costBasis: Pounds;
}

export interface GameState {
  scenarioId: string;
  year: number;
  month: number;
  cash: Pounds;
  holdings: Record<string, Holding>;
  markets: Record<string, MarketState>;
  /** Market-wide mood, -1 (panic) .. +1 (mania). Decays toward 0. */
  sentiment: number;
  /** Headlines published this turn, newest first. */
  news: string[];
  rngState: number;
  finished: boolean;
}

export type Action =
  | { type: 'buy'; instrumentId: string; units: number }
  | { type: 'sell'; instrumentId: string; units: number }
  | { type: 'endTurn' };
