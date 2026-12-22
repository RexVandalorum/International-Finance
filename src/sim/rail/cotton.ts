import { CROPS, cropFigures, cropYear, harvest, type Crop } from './economy';
import { isSouth } from './era';
import { exchangeOf, instrument, trueValue } from './exchange';
import type { City } from './types';
import type { RailGameState, RailNews } from './railGame';

// Cotton. It was what the South had to sell, and most of what its railroads
// carried. The bales come out of the gins in September, crowd the depots
// until February, and by summer the cotton cars stand idle. What a crop is
// worth depends on the weather and on the price in Liverpool, and what is
// planted next spring depends on what the last one brought. When cotton is
// low the country merchants shut their books, and the towns stop growing.

/** The states that plant it. */
const BELT = new Set(['North Carolina', 'South Carolina', 'Georgia', 'Alabama', 'Mississippi', 'Louisiana', 'Arkansas', 'Texas', 'Tennessee', 'Florida']);
/** North of this, and in Florida south of the panhandle, other crops are grown. */
const NORTH = 36.2;
const SOUTH_OF_BELT = 29.6;
/** How far planting follows last season's price against the usual, and how far a town's trade and growth follow the crop's money. */
const PLANTING = 0.35;
const TRADE_PULL = 0.4;
const GROWTH_PULL = 0.5;

const cotton = (): Crop => CROPS.find((c) => c.id === 'cotton')!;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** A town that lives by the cotton of the country round it. */
export function cottonTown(c: City): boolean {
  return BELT.has(c.state) && c.lat < NORTH && c.lat > SOUTH_OF_BELT && !c.hilly && (c.ships?.grain ?? 0) > 0;
}

export interface CottonSeason {
  /** The year its picking began. */
  year: number;
  /** The crop against an ordinary one for the year: 1.1 is a tenth over. */
  crop: number;
  /** The price it brings against the usual for the year. */
  price: number;
}

/** The price now against what the year would usually bring, in ordinary times. */
function priceAgainstUsual(state: RailGameState): number {
  const i = instrument('cotton');
  const now = state.exchange?.prices.cotton;
  if (!i || !now) return 1;
  // The usual price is the path of the record, before the weather and the times.
  const usual = trueValue({ ...state, economy: 1, market: 1 }, i) / (1 - 0.5 * (harvest(state, cotton(), cropYear(state.year, state.month)) - 1));
  return clamp(now / usual, 0.5, 2);
}

/** The season in hand, or none outside the South. */
export function cottonNow(state: Pick<RailGameState, 'scenarioId' | 'cotton'>): CottonSeason | undefined {
  return isSouth(state.scenarioId) ? state.cotton : undefined;
}

/** What the crop brings in money against an ordinary year. */
export const cottonMoney = (s: CottonSeason): number => s.crop * s.price;

/** A cotton town's freight of cotton and its merchandise trade, against ordinary years. */
export function cottonMix(state: Pick<RailGameState, 'scenarioId' | 'cotton'>, c: City): { grain: number; merchandise: number } | undefined {
  const s = cottonNow(state);
  if (!s || !cottonTown(c)) return undefined;
  return { grain: s.crop, merchandise: clamp(cottonMoney(s) ** TRADE_PULL, 0.75, 1.3) };
}

/** How the cotton money speeds or slows the newcomers to a cotton town. */
export function cottonDraw(state: Pick<RailGameState, 'scenarioId' | 'cotton'>, c: City): number {
  const s = cottonNow(state);
  return s && cottonTown(c) ? clamp(cottonMoney(s) ** GROWTH_PULL, 0.6, 1.4) : 1;
}

const cents = (p: number) => `${(Math.round(p * 1000) / 10).toLocaleString('en-US')} cents`;

/** The season's month: the crop is made in September, and the price is watched until the next. Mutates the state. */
export function cottonMonth(state: RailGameState, news: RailNews[]): void {
  if (!isSouth(state.scenarioId)) return;
  const price = priceAgainstUsual(state);
  const old = state.cotton;
  if (!old) {
    state.cotton = { year: cropYear(state.year, state.month), crop: harvest(state, cotton(), cropYear(state.year, state.month)), price };
    return;
  }
  // The price a season is judged by settles over its months.
  const settled = Math.round((old.price + (price - old.price) * 0.25) * 1000) / 1000;
  if (state.month !== 8) {
    state.cotton = { ...old, price: settled };
    return;
  }
  const h = harvest(state, cotton(), state.year);
  const crop = Math.round(h * clamp(settled ** PLANTING, 0.8, 1.2) * 1000) / 1000;
  state.cotton = { year: state.year, crop, price: settled };
  const bales = Math.round((cropFigures({ ...state, month: 9 }, cotton(), state.year).production * (crop / h)) / 1e5) / 10;
  const at = exchangeOf(state).prices.cotton;
  const size = crop > 1.06 ? 'A big crop' : crop < 0.94 ? 'A short crop' : 'An ordinary crop';
  const planted = settled > 1.1 ? ', planted on the strength of last winter\'s prices' : settled < 0.9 ? ', for the farmers planted less after last winter\'s prices' : '';
  news.push({ kind: 'season', text: `The first bales are at the depots. ${size} of about ${bales} million is making in the South${planted}. ${at ? `Cotton is ${cents(at)} a pound in New York. ` : ''}The cotton cars will be full until February.` });
}
