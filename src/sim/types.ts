/** Money is held in pounds as a plain number in the prototype. */
export type Pounds = number;

/** What an instrument is. Each sector has its own market mood. */
export type Sector = 'government' | 'railway' | 'banking' | 'shipping' | 'insurance' | 'commodity';

/** Where an instrument's fortunes are decided. Each region has its own market mood. */
export type Region = 'britain' | 'france' | 'spain' | 'russia' | 'usa';

/** Static description of something that can be traded. */
export interface InstrumentDef {
  id: string;
  name: string;
  sector: Sector;
  region: Region;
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
  /** Units in public hands. Buying a large share of this moves the price. */
  float: number;
  /** Units other traders have sold short. Only instruments with shorts can be cornered. */
  shortInterest?: number;
  /** One line of flavour shown on the market card. */
  blurb?: string;
  /** Starts the game in default, paying nothing. */
  startsDefaulted?: boolean;
  /** Base monthly chance of suspending interest; rises when its region's mood is poor. */
  defaultRisk?: number;
  /** Monthly chance of resuming payment once in default, when its region's mood is not poor. */
  resumeChance?: number;
}

/** The part of an instrument that changes during play. */
export interface MarketState {
  price: Pounds;
  /** What the instrument is "really" worth. Hidden from the player. */
  fundamental: Pounds;
  /** Price history, oldest first, one entry per month. */
  history: Pounds[];
  float: number;
  shortInterest: number;
  /** One-off push to next month's price from rumours, as a log change. */
  rumourPush: number;
  /** Has suspended interest or dividend payments. */
  defaulted: boolean;
}

export interface Rumour {
  /** Months before the event that the rumour appears. */
  monthsBefore: number;
  text: string;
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
  /** Multiplies the fundamental value of every instrument in a sector, e.g. { railway: 0.7 }. */
  sectorShocks?: Partial<Record<Sector, number>>;
  /** Shifts the mood of regions and sectors, e.g. { france: -0.8, railway: 0.3 }. */
  moodShifts?: Partial<Record<Region | Sector, number>>;
  /** Instruments that suspend payment. */
  defaults?: string[];
  /** Instruments that resume payment. */
  resumes?: string[];
  /** A true rumour that appears ahead of the event. */
  rumour?: Rumour;
  /** A rival removed from play by this event, who dumps their holdings. */
  rivalExit?: string;
}

export interface RivalDef {
  id: string;
  name: string;
  title: string;
  startingCash: Pounds;
  /** The instrument this rival favours and defends. */
  favourite: string;
  /** The only sectors this rival trades in. */
  sectors: Sector[];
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
  rivals: RivalDef[];
  /** False rumours drawn at random. `{name}` is replaced by an instrument name. */
  falseRumours: { text: string; direction: 1 | -1 }[];
}

export interface Holding {
  units: number;
  /** Total paid for the units currently held, for showing profit and loss. */
  costBasis: Pounds;
}

export type NewsKind = 'event' | 'rumour' | 'report' | 'scandal';

export interface NewsItem {
  year: number;
  month: number;
  kind: NewsKind;
  headline: string;
  /** For rumours: whether it is true. Hidden from the player. */
  isTrue?: boolean;
  /** For rumours, when the player has an agent: the agent's opinion (right 80% of the time). */
  agentView?: 'credible' | 'doubtful';
}

export interface RivalState {
  id: string;
  cash: Pounds;
  holdings: Record<string, number>;
  active: boolean;
  /** Whether the rival has already used their defence against a corner. */
  counteredCorner: boolean;
}

export type VentureStage = 'seeking-act' | 'rejected' | 'floated' | 'building' | 'complete' | 'abandoned';

/** The player's own railway promotion. */
export interface Venture {
  stage: VentureStage;
  name: string;
  instrumentId: string;
  /** Months until the current stage resolves. */
  monthsLeft: number;
  founderShares: number;
}

export interface CornerState {
  instrumentId: string;
  /** The rumour mill has caught on; shorts have covered. */
  exposed: boolean;
  sprung: boolean;
}

export interface Reputation {
  /** Who will lend to you and dine with you, 0..100. */
  respectability: number;
  /** Who fears you, and who is watching you, 0..100. */
  notoriety: number;
}

export interface GameState {
  scenarioId: string;
  year: number;
  month: number;
  cash: Pounds;
  holdings: Record<string, Holding>;
  /** Instruments created during play, such as the player's own railway. */
  extraInstruments: InstrumentDef[];
  markets: Record<string, MarketState>;
  /** Market-wide mood, -1 (panic) .. +1 (mania). Decays toward 0. */
  sentiment: number;
  /** Mood of each region and sector, -1 .. +1. Decays toward 0. */
  moods: Record<Region | Sector, number>;
  /** This month's news, newest first. */
  news: NewsItem[];
  /** Every story printed so far, newest first. */
  gazette: NewsItem[];
  rivals: RivalState[];
  venture: Venture | null;
  corner: CornerState | null;
  /** A court award against the player, collected next month. */
  pendingFine: Pounds;
  hasAgent: boolean;
  reputation: Reputation;
  /** Net worth at the end of each month, for the ledger chart. */
  worthHistory: Pounds[];
  rngState: number;
  finished: boolean;
}

export type Action =
  | { type: 'buy'; instrumentId: string; units: number }
  | { type: 'sell'; instrumentId: string; units: number }
  | { type: 'promote' }
  | { type: 'build' }
  | { type: 'springCorner' }
  | { type: 'toggleAgent' }
  | { type: 'endTurn' };
