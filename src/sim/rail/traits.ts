import { difficultyOf } from './difficulty';
import { coin } from './money';
import { eraOf, isGermany, isMania } from './era';
import type { RailGameState } from './railGame';
import { standingBond, standingCharter, standingFade, standingLobby, standingLoyalty } from './personal';
import { bondBackground, buildBackground, lobbyBackground, loyaltyBackground, marginDownBackground, runningBackground } from './backgrounds';

// What kind of man the baron is. Every trait gives something and costs
// something, and the barons of history each have two. You get the two of the
// baron you play, or pick your own.

export type TraitId = 'builder' | 'pennyPincher' | 'speculator' | 'ruthless' | 'politician' | 'upright' | 'banker' | 'showman' | 'railroader' | 'paternalist' | 'litigious' | 'secretive';

export interface Trait {
  id: TraitId;
  label: string;
  /** What it gives. */
  good: string;
  /** What it costs. */
  bad: string;
}

export const TRAITS: Record<TraitId, Trait> = {
  builder: { id: 'builder', label: 'Builder', good: 'New track and line upgrades cost 10% less.', bad: 'Likes things built grandly. Running costs on your roads 3% higher.' },
  pennyPincher: { id: 'pennyPincher', label: 'Penny-Pincher', good: 'Running costs on your roads 5% lower.', bad: 'The men hate you. Strikes on your roads twice as likely.' },
  speculator: { id: 'speculator', label: 'Speculator', good: 'Your broker lends on a tenth down instead of a fifth.', bad: 'Shareholders trust a stock-jobber less at the annual meetings.' },
  ruthless: { id: 'ruthless', label: 'Ruthless', good: 'The back room costs you a third less in cash.', bad: 'You make enemies. Half again as likely to be shot.' },
  politician: { id: 'politician', get label() { return isGermany(eraOf()) ? 'Friend at the Ministry' : 'Friend of the Legislature'; }, good: 'Your lobbyist moves half again as many votes, and your charters start with friends.', bad: 'The reform papers watch you. Notoriety fades half as fast.' },
  upright: { id: 'upright', label: 'Upright', good: 'Notoriety fades twice as fast, and shareholders trust you at meetings.', bad: 'Dirty work sits badly. The back room raises half again as much notoriety.' },
  banker: { id: 'banker', label: 'Friend of the Bankers', good: 'Your roads sell bonds half a point cheaper.', bad: 'Your bankers know your affairs. A bad name costs you twice as much in the bond market.' },
  showman: { id: 'showman', label: 'Showman', good: 'The public loves a show. Its votes lean your way at annual meetings.', get bad() { return `Champagne, the opera and the theater cost you ${coin(isMania(eraOf()) ? 500 : 2_000)} a month.`; } },
  railroader: { id: 'railroader', label: 'Railroader', get good() { return `You came up through the shops and the yards. Your ${isMania(eraOf()) ? 'lines' : 'roads'} earn 3% more.`; }, bad: 'No feel for the Exchange. Every purchase and sale of shares goes a quarter point worse for you.' },
  paternalist: { id: 'paternalist', label: 'Friend of the Working Man', get good() { return `Your men are well treated. Strikes on your ${isMania(eraOf()) ? 'lines' : 'roads'} half as likely.`; }, get bad() { return `Good wages cost money. Running costs on your ${isMania(eraOf()) ? 'lines' : 'roads'} 2% higher.`; } },
  litigious: { id: 'litigious', label: 'Litigious', good: 'A lawyer at your elbow. Exposure and warrants a third less likely.', get bad() { return `The retainer costs you ${coin(isMania(eraOf()) ? 250 : 1_000)} a month.`; } },
  secretive: { id: 'secretive', label: 'Secretive', good: 'You leave no papers. The back room raises a third less notoriety.', bad: 'The press invents what you will not tell it. Notoriety fades a quarter slower.' },
};

export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];
/** Traits you may pick for a baron of your own. */
export const MAX_TRAITS = 2;

/** The historical barons' traits. */
export const BARON_TRAITS: Record<string, TraitId[]> = {
  vanderbilt: ['pennyPincher', 'ruthless'],
  richmond: ['politician', 'upright'],
  drew: ['speculator', 'ruthless'],
  thomson: ['builder', 'upright'],
  garrett: ['politician', 'builder'],
  lockwood: ['speculator', 'banker'],
  forbes: ['banker', 'upright'],
  gould: ['speculator', 'ruthless'],
  fisk: ['showman', 'speculator'],
  scott: ['politician', 'builder'],
  hudson: ['showman', 'speculator'],
  glyn: ['banker', 'upright'],
  moss: ['pennyPincher', 'banker'],
  russell: ['politician', 'builder'],
  chaplin: ['pennyPincher', 'politician'],
  pease: ['upright', 'pennyPincher'],
  peto: ['builder', 'politician'],
  denison: ['politician', 'ruthless'],
  'wh-vanderbilt': ['pennyPincher', 'banker'],
  // Railroad Fever.
  lanier: ['banker', 'upright'],
  fletcher: ['upright', 'politician'],
  fowler: ['builder', 'pennyPincher'],
  hartpence: ['showman', 'ruthless'],
  // The Gateway to Chicago.
  ogden: ['builder', 'politician'],
  litchfield: ['builder', 'speculator'],
  // The New York Central.
  corning: ['politician', 'banker'],
  sage: ['pennyPincher', 'speculator'],
  ramsdell: ['builder', 'speculator'],
  schuyler: ['showman', 'politician'],
  // The Reconstruction South.
  mahone: ['builder', 'politician'],
  guthrie: ['banker', 'upright'],
  kimball: ['showman', 'speculator'],
  swepson: ['politician', 'ruthless'],
  littlefield: ['showman', 'ruthless'],
  stanton: ['speculator', 'politician'],
  sloss: ['builder', 'pennyPincher'],
  huntington: ['pennyPincher', 'politician'],
  'joe-brown': ['politician', 'pennyPincher'],
  plant: ['railroader', 'secretive'],
  'milton-smith': ['railroader', 'litigious'],
  flagler: ['builder', 'banker'],
  inman: ['banker', 'speculator'],
  morgan: ['banker', 'secretive'],
  // The German states.
  hansemann: ['politician', 'banker'],
  mevissen: ['banker', 'builder'],
  harkort: ['paternalist', 'builder'],
  borsig: ['railroader', 'pennyPincher'],
  krupp: ['paternalist', 'secretive'],
  bleichroder: ['banker', 'secretive'],
  strousberg: ['builder', 'showman'],
  adolph: ['banker', 'politician'],
};

export function hasTrait(state: RailGameState, t: TraitId): boolean {
  return !!state.player?.traits.includes(t);
}

/** Multiplier on the cost of new track and upgrades, with the difficulty level's. */
export const buildCostTrait = (s: RailGameState) => (hasTrait(s, 'builder') ? 0.9 : 1) * buildBackground(s) * difficultyOf(s).build;
/** Multiplier on running costs for your roads. */
export const runningTrait = (s: RailGameState) => (hasTrait(s, 'builder') ? 1.03 : 1) * (hasTrait(s, 'pennyPincher') ? 0.95 : 1) * (hasTrait(s, 'paternalist') ? 1.02 : 1) * runningBackground(s);
/** Multiplier on the chance of a strike on your roads. */
export const strikeTrait = (s: RailGameState) => (hasTrait(s, 'pennyPincher') ? 2 : 1) * (hasTrait(s, 'paternalist') ? 0.5 : 1);
/** Shareholder loyalty at meetings: added to the share of the public voting with you. */
export const loyaltyTrait = (s: RailGameState) => standingLoyalty(s) + (hasTrait(s, 'upright') ? 0.05 : 0) + (hasTrait(s, 'showman') ? 0.05 : 0) - (hasTrait(s, 'speculator') ? 0.05 : 0) + loyaltyBackground(s);
/** Multiplier on the cash cost of the back room. */
export const darkCashTrait = (s: RailGameState) => (hasTrait(s, 'ruthless') ? 2 / 3 : 1);
/** Multiplier on the notoriety the back room raises. */
export const darkNotorietyTrait = (s: RailGameState) => (hasTrait(s, 'upright') ? 1.5 : 1) * (hasTrait(s, 'secretive') ? 2 / 3 : 1);
/** Multiplier on the chance someone shoots you. */
export const shotTrait = (s: RailGameState) => (hasTrait(s, 'ruthless') ? 1.5 : 1);
/** Multiplier on your lobbyist's effect. */
export const lobbyTrait = (s: RailGameState) => (hasTrait(s, 'politician') ? 1.5 : 1) * lobbyBackground(s) * standingLobby(s);
/** Support your charters start with. */
export const charterTrait = (s: RailGameState) => (hasTrait(s, 'politician') ? 0.15 : 0) + standingCharter(s);
/** Multiplier on how fast notoriety fades. */
export const fadeTrait = (s: RailGameState) => standingFade(s) * (hasTrait(s, 'upright') ? 2 : 1) * (hasTrait(s, 'politician') ? 0.5 : 1) * (hasTrait(s, 'secretive') ? 0.75 : 1);
/** Change in your roads' bond rate, before notoriety. */
export const bondTrait = (s: RailGameState) => (hasTrait(s, 'banker') ? -0.005 : 0) + standingBond(s) + bondBackground(s);
/** Multiplier on the bond premium for a bad name. */
export const premiumTrait = (s: RailGameState) => (hasTrait(s, 'banker') ? 2 : 1);
/** Share of the price you put up when buying on margin. */
export const marginDownTrait = (s: RailGameState) => Math.min(hasTrait(s, 'speculator') ? 0.1 : 0.2, marginDownBackground(s));
/** Monthly cost of your amusements. */
export const showmanCost = (s: RailGameState) => (hasTrait(s, 'showman') ? (isMania(s.scenarioId) ? 500 : 2_000) : 0);
/** Monthly retainer to a litigious man's lawyers. */
export const retainerCost = (s: RailGameState) => (hasTrait(s, 'litigious') ? (isMania(s.scenarioId) ? 250 : 1_000) : 0);
/** Multiplier on the earnings of your roads. */
export const revenueTrait = (s: RailGameState) => (hasTrait(s, 'railroader') ? 1.03 : 1);
